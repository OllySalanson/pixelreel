// Drawn answers: how a picture that is drawn cell by cell is written and read (src/drawn.js), what the ones the service has are
// written from (answers/, scripts/answers.mjs), and where they are put in (service/answers.mjs).
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { drawn, DRAWN, drawnProblems, LETTERS, written } from '../src/drawn.js';
import { createKit } from '../src/kit.js';
import { drawPicture, pictureProblems } from '../src/pictures.js';
import { reelFromData, REEL_FORMAT } from '../src/format.js';
import { answerNames, labelsOf, markOf, pictureOf } from '../scripts/answers.mjs';
import { drawnAnswers } from '../service/answers.mjs';
import { Reels } from '../service/reels.mjs';
import { Saved } from '../service/saved.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { fakeContext } from './fake-canvas.js';

const FIXTURES = new URL('./fixtures/answers', import.meta.url).pathname;
const CELLS = DRAWN.cols * DRAWN.rows, FOLDER = new URL('../answers/', import.meta.url);
const cells = (of) => Uint8Array.from({ length: CELLS }, (_, i) => of(i % DRAWN.cols, Math.floor(i / DRAWN.cols)));
const picture = (more = {}) => ({ type: 'drawn', colours: ['#112233', '#ffcc4d'], moments: [`A${CELLS}`], ...more });
/** What a drawn picture shows at `t`, a cell a letter: read back off the canvas, not out of the data. */
function shown(p, t, still = false) {
  const g = fakeContext(), px = Object.assign(createKit(g, {}), { still }), out = new Array(CELLS).fill(null);
  drawn(t, px, p);
  for (const { x, y, w, c } of g.rects) for (let i = 0; i < w / DRAWN.cell; i++) out[((y - DRAWN.off) / DRAWN.cell) * DRAWN.cols + (x - DRAWN.off) / DRAWN.cell + i] = c;
  return { cells: out, words: g.texts.map((x) => x.str) };
}

describe('a drawn picture', () => {
  it('shows, cell for cell, what was written, whatever changes from one moment to the next', () => {
    const all = [cells(() => 0), cells((x, y) => (x > 20 && y > 10 ? 1 : 0)), cells((x, y) => (x + y) % 3), cells((x, y) => (x + y) % 3), cells((x, y) => (y === 60 ? 2 : (x + y) % 3))];
    const colours = ['#112233', '#ffcc4d', '#d63a3a'], p = { type: 'drawn', colours, moments: all.map((now, i) => written(now, all[i - 1] ?? null)), seconds: 4 };
    assert.deepEqual(pictureProblems(p), []);
    assert.equal(p.moments[3], '', 'one that changes nothing is nothing');
    all.forEach((now, i) => assert.deepEqual(shown(p, i).cells, [...now].map((c) => colours[c]), `moment ${i}`));
  });

  it('has its reel\'s name in gold with a dark line all round it, as a pale sky is as light as gold', () => {
    // 24 Dec 2026: 15 of the ready answers had one with a shadow on one side only, over what was nearly its own colour
    const g = fakeContext();
    drawPicture(picture({ title: 'HONEY' }), 9, createKit(g), {});
    const name = g.texts.filter(({ str }) => str === 'HONEY'), last = name.at(-1);
    assert.equal(last.c, '#ffcc4d', 'the gold goes on last');
    for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) if (x || y) assert.ok(name.some((one) => one.c === '#1a1a1a' && one.x === last.x + x && one.y === last.y + y), `dark ${x} across and ${y} down`);
  });

  it('holds its last moment after the line, and for whoever has asked for less motion', () => {
    const p = picture({ moments: [`A${CELLS}`, `B${CELLS}`], seconds: 5 });
    assert.equal(shown(p, 0).cells[0], '#112233');
    assert.equal(shown(p, 99).cells[0], '#ffcc4d');
    assert.equal(shown(p, 0, true).cells[0], '#ffcc4d');
  });

  it('is painted once a moment and laid down whole, the same picture to the pixel as drawn box by box', () => {
    const shows = JSON.parse(readFileSync(new URL('why-does-popcorn-pop.json', FOLDER), 'utf8')).scenes[3], of = shows.moments.length;
    const page = () => { const c = createCanvas(640, 360), g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; return { c, g }; };
    const boxes = page(), whole = page(), byBox = createKit(boxes.g), atOnce = createKit(whole.g);
    let painted = 0, laid = 0;
    const lay = whole.g.drawImage.bind(whole.g); whole.g.drawImage = (...a) => { laid++; lay(...a); };
    const Sheet = class { constructor(w, h) { const c = createCanvas(w, h), g = c.getContext('2d'), put = g.putImageData.bind(g); g.putImageData = (...a) => { painted++; put(...a); }; return c; } };
    for (let f = 0; f <= 60; f++) {
      drawn(f / 60 * 6, byBox, shows);
      globalThis.OffscreenCanvas = Sheet;
      try { drawn(f / 60 * 6, atOnce, shows); } finally { delete globalThis.OffscreenCanvas; }
      if (f % 10 === 0) assert.ok(Buffer.from(boxes.g.getImageData(0, 0, 640, 360).data).equals(Buffer.from(whole.g.getImageData(0, 0, 640, 360).data)), `the same at frame ${f}`);
    }
    assert.equal(laid, 61);
    assert.ok(painted <= of, `${painted} paintings of ${of} moments`);
  });

  it('is drawn in the nearest of its colours where a scene has too many, and in one fewer than it may have, for a page left open', () => {
    const grey = (i) => `#${(i * 2).toString(16).padStart(2, '0').repeat(3)}`, p = pictureOf((scene, t, px) => { for (let y = 0; y < px.H; y++) for (let x = 0; x < px.W; x++) px.set(x, y, grey(x === 50 ? 100 : x % 95)); }, 0, 1);
    assert.equal(p.colours.length, DRAWN.colours - 1);
    assert.deepEqual(drawnProblems(p), []);
    const row = shown(p, 0).cells.slice(0, DRAWN.cols), far = row.map((c, x) => Math.abs(parseInt(c.slice(1, 3), 16) - (x === 50 ? 200 : (x % 95) * 2)));
    assert.ok(Math.max(...far) <= 24, 'and none is far from what it was');
  });

  it('shows each label for its share of the line', () => {
    const p = picture({ seconds: 10, labels: [{ text: 'Steam', x: 50, y: 30, from: 0.4, to: 0.8 }] });
    assert.deepEqual([1, 5, 9].map((t) => shown(p, t).words.includes('Steam')), [false, true, false]);
  });

  it('has a letter for every colour, none a digit, a quote, a backslash or the mark for "as it was"', () => {
    assert.equal(new Set(LETTERS).size, LETTERS.length);
    assert.equal(LETTERS.length, DRAWN.colours);
    const colours = Array.from({ length: DRAWN.colours }, (_, i) => `#${(i * 1000).toString(16).padStart(6, '0')}`), cells = Uint8Array.from({ length: CELLS }, (_, i) => i % DRAWN.colours);
    assert.deepEqual(shown({ type: 'drawn', colours, moments: [written(cells)] }, 1).cells, [...cells].map((c) => colours[c]), 'the last of them too, which had none and could not be read back (26 Dec 2026)');
    assert.doesNotMatch(LETTERS, /[\d"\\~\s]/);
  });

  it('is refused where it is not whole, or says what no picture can', () => {
    const wrong = (more) => pictureProblems(picture(more)).join();
    assert.match(wrong({ moments: ['A20'] }), /the first moment has 20 cells, not 6527/);
    assert.match(wrong({ moments: [`A${CELLS}`, `A${CELLS + 1}`] }), /more cells than there are/);
    assert.match(wrong({ moments: [`C${CELLS}`] }), /uses "C", which is no colour of it/);
    assert.match(wrong({ moments: [`~${CELLS}`] }), /uses "~"/);
    assert.match(wrong({ moments: ['9A'] }), /starts with a colour/);
    assert.match(wrong({ colours: ['red'] }), /picture\.colours must be 1 to/);
    assert.match(wrong({ labels: [{ text: 'Steam', x: 500, y: 3 }] }), /picture\.labels\[0\]/);
    assert.match(wrong({ labels: [{ text: 'Steam', x: 5, y: 3, colour: 'red' }] }), /picture\.labels\[0\]/);
    assert.deepEqual(drawnProblems(picture()), []);
  });

  it('opens a reel as a title does, with its name over it', () => {
    const raw = { format: REEL_FORMAT, title: 'Popcorn', scenes: [{ title: 'Pop', caption: 'It pops.', picture: picture({ title: 'Why does popcorn pop?' }) }] };
    assert.equal(reelFromData(raw).opens, 'title');
  });
});

describe('the drawn answers', () => {
  const index = JSON.parse(readFileSync(new URL('index.json', FOLDER), 'utf8')), names = answerNames();

  it('are written from their programs as they are now: npm run answers after changing one', () => {
    assert.deepEqual(Object.keys(index).sort(), names);
    assert.deepEqual(readdirSync(FOLDER).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => f.slice(0, -5)).sort(), names);
    for (const name of names) {
      const answer = JSON.parse(readFileSync(new URL(`${name}.json`, FOLDER), 'utf8'));
      assert.equal(answer.from, markOf(name), name);
      assert.equal(index[name].from, answer.from, name);
      assert.equal(answer.scenes.length, index[name].says.length, name);
      answer.scenes.forEach((p, i) => { assert.equal(p === null, index[name].says[i] === null, `${name}, scene ${i + 1}`); if (p) assert.deepEqual(pictureProblems(p), [], `${name}, scene ${i + 1}`); });
    }
  });

  it('are put in by the words that are said, timed to the recording, and nowhere else', () => {
    const answers = drawnAnswers(FIXTURES), first = { title: 'A', caption: 'a', say: 'It pops.', picture: { type: 'title', text: 'Pop' } };
    const raw = { title: 'Popcorn', scenes: [first, { title: 'B', caption: 'b', say: 'It pops, then.', picture: { type: 'big', text: '1' } }] };
    assert.ok(answers.has(raw));
    assert.equal(answers.mark(raw), 'a1.-');
    const over = answers.over(raw, { clips: [{ text: 'It pops.', file: 'a.mp3', seconds: 7.5 }] });
    assert.equal(over.scenes[0].picture.type, 'drawn');
    assert.equal(over.scenes[0].picture.seconds, 7.5);
    assert.equal(over.scenes[0].caption, 'a');
    assert.equal(over.scenes[1], raw.scenes[1], 'a line said in other words keeps its own picture');
    assert.equal(raw.scenes[0], first, 'and the reel it was given is as it was');
    const other = { title: 'Tea', scenes: [{ title: 'A', caption: 'a', say: 'Tea.' }] };
    assert.equal(answers.has(other), false);
    assert.equal(answers.mark(other), null);
    assert.equal(answers.over(other), other);
  });

  it('leaves the reel\'s own drawings behind once no stage is left to name one', () => {
    const answers = drawnAnswers(FIXTURES);
    const drawings = { bee: { rows: ['k'], colours: { k: '#000000' } } }, scene = (say) => ({ title: 'A', caption: 'a', say, picture: { type: 'big', text: 'A' } });
    assert.deepEqual(answers.over({ drawings, scenes: [scene('It pops.'), scene('And cools.')] }).drawings, drawings);
    assert.equal('drawings' in answers.over({ drawings, scenes: [scene('It pops.')] }), false);
  });
});

describe('a kept reel with a drawn answer', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-answers-'));
  after(() => rmSync(tmp, { recursive: true, force: true }));
  const store = new DiskStore(tmp);
  const record = async (dir) => {
    const clips = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).scenes.map((s, i) => ({ text: s.say, file: `clip${i}.mp3`, seconds: 6 }));
    mkdirSync(join(dir, 'audio'), { recursive: true });
    clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), c.text));
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  };
  // a video and a picture that say what was drawn in them
  const kinds = (raw) => raw.scenes.map((s) => s.picture.type).join(' ');
  const video = async (dir, out) => writeFile(out, kinds(JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')))), picture = async (raw) => Buffer.from(kinds(raw));
  const before = new Reels({ store, record, video, picture, answers: drawnAnswers(join(FIXTURES, 'none')) }), now = new Reels({ store, record, video, picture, answers: drawnAnswers(FIXTURES) });
  const raw = { format: REEL_FORMAT, title: 'Popcorn', topic: 'science', scenes: [{ title: 'A', caption: 'a', say: 'It pops.', picture: { type: 'big', text: 'POP' } }, { title: 'B', caption: 'b', say: 'And cools.', picture: { type: 'big', text: '1' } }] };

  it('is watched with it, filmed with it once, and kept as it was written', async () => {
    const first = await before.begin('Your reel', { owned: true });
    await before.write(first.id, raw);
    await before.idle();
    await before.card(first.id);
    const of = await before.lend(first.id, 'saved/pop/1'), entry = { key: 'pop', at: '1', question: 'why does popcorn pop', ...of };
    await store.put('saved/pop/entry.json', JSON.stringify(entry));
    assert.equal(String(await store.get('saved/pop/1/video.mp4')), 'big big');
    const kept = String(await store.get('saved/pop/1/reel.json'));

    const mine = await now.adopt('saved/pop/1', of, { owned: true });
    assert.equal(mine.video, 'queued', 'the video there is shows the pictures there were');
    assert.equal(await now.file(mine.id, 'video.mp4'), null);
    const watched = await now.reel(mine.id);
    assert.deepEqual([kinds(watched), watched.scenes[0].picture.seconds], ['drawn big', 6]);
    assert.equal(kinds(await now.written(mine.id)), 'big big');
    assert.equal(kinds(await now.cast(mine.id)), 'big big', 'who was in it before it was drawn again, for the bow at its end');
    assert.equal(await before.cast(mine.id), null, 'one with no drawn answer says so itself');
    assert.equal(String(await now.card(mine.id)), 'big big', 'its picture for a link is of the reel as it was written, whose things it can show one of (card.mjs)');
    await now.idle();
    assert.equal(String(await now.file(mine.id, 'video.mp4')), 'drawn big');

    await new Saved({ reels: now }).addVideo(mine.id, entry);
    const yours = await now.adopt('saved/pop/1', of, { owned: true });
    assert.equal(yours.video, 'ready', 'and the next is given that one');
    assert.equal(String(await now.file(yours.id, 'video.mp4')), 'drawn big');
    assert.equal(String(await store.get('saved/pop/1/reel.json')), kept);
    assert.equal(kinds(await before.reel(yours.id)), 'big big', 'taken out again, the pictures before it are back');

    // and it is sent squeezed to whoever can take it so, as a drawn reel is a hundred times the size of another
    const server = createService({ reels: now, baseUrl: 'https://reels.example', log: () => {} });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    after(() => { server.close(); server.closeAllConnections(); });
    for (const [takes, coding] of [['gzip, br', 'br'], ['gzip', 'gzip'], ['identity', null]]) {
      const answer = await fetch(`http://127.0.0.1:${server.address().port}/r/${yours.id}/play.json`, { headers: { 'accept-encoding': takes } });
      assert.equal(answer.headers.get('content-encoding'), coding);
      assert.equal(kinds((await answer.json()).reel), 'drawn big');
    }
  });
});

describe('writing a drawn answer', () => {
  it('writes a label once for as long as it stands still, and again where it moves', () => {
    const at = (...labels) => ({ labels: labels.map(([text, x]) => ({ text, x, y: 9 })) });
    assert.deepEqual(labelsOf([at(), at(['Steam', 5]), at(['Steam', 5]), at(['Steam', 9]), at(['Steam', 9])]), [{ text: 'Steam', x: 5, y: 9, from: 0.125, to: 0.623 }, { text: 'Steam', x: 9, y: 9, from: 0.625 }]);
  });

  it('draws a program at every moment of its line', () => {
    const p = pictureOf((scene, t, px) => { px.rect(0, 0, px.W, px.H, '#13203a'); px.outlined(() => px.ellipse(50, 30, 4 + 10 * t, 8, '#ffcc4d')); if (t > 0.5) px.label('Steam', 50, 12); }, 0, 4);
    assert.equal(p.moments.length, 33);
    assert.deepEqual(p.colours, ['#13203a', '#1a1a24', '#ffcc4d']);
    assert.ok(existsSync(FOLDER));
    assert.equal(p.labels.length, 1);
  });
});
