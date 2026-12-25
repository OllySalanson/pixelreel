// The film of a reel for a phone held upright (scripts/upright.mjs), and how the service comes to have one: made with its voice where the
// reel was begun on a phone, else as a phone first plays it, and once for everybody who is given the same kept reel.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { createKit, H, W } from '../src/kit.js';
import { between, contrast, drawUpright, roomOf, sizeFor, typedOf, uprightLayout, writtenOn } from '../scripts/upright.mjs';
import { drawCaption, frameLayout, wrapLines } from '../scripts/video.mjs';
import { Reels, UPRIGHT_SIZE } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { filmHere } from '../site/js/video.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-upright-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const lib = await import('@napi-rs/canvas').catch(() => null);

const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1';
const LAPTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

describe('a film for a phone held upright', () => {
  it('is as wide as it is told, and of a shape a phone is, in whole even pixels as a film must be', () => {
    const { width, height, top, picture, foot, end } = uprightLayout(3);
    assert.deepEqual([width, height], [960, 1706]);
    assert.deepEqual(UPRIGHT_SIZE, { width, height });
    assert.ok(Math.abs(width / height - 9 / 16) < 0.001);
    for (let scale = 1; scale <= 6; scale++) for (const rows of [uprightLayout(scale).height, uprightLayout(scale).top]) assert.equal(rows % 2, 0, 'two rows of a film share their colours: a scene begins on the first of two');
    // what an app lays over the foot of a film (its bar, and what it says of who sent it) is over nothing
    assert.ok(top > 0 && foot > top + picture && foot <= height * 0.9);
    assert.equal(end.picture + end.band, height, 'and its end fills it from top to foot');
  });

  it('can be read on any colour a scene has', () => {
    for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) {
      const colour = `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`, { on, words } = writtenOn(colour);
      assert.ok(contrast(on, words) >= 7, `${words} on ${on}, for ${colour}: ${contrast(on, words).toFixed(1)}`);
    }
    assert.equal(writtenOn('#13203a').on, '#13203a', 'one that can be written on as it is, is left as it is');
  });

  it('goes from one scene to the next a step at a time, the writing on it the new one\'s', () => {
    const a = { sky: '#000000', over: '#000000', ground: '#000000', under: '#000000', title: '#111111', words: '#111111' };
    const b = { sky: '#ffffff', over: '#ffffff', ground: '#ffffff', under: '#ffffff', title: '#222222', words: '#222222' };
    assert.deepEqual(between(a, b, 0.5), { sky: '#808080', over: '#808080', ground: '#808080', under: '#808080', title: '#222222', words: '#222222' });
    assert.equal(between(a, b, 1), b);
    assert.equal(between(undefined, b, 0.2), b, 'the first has none before it');
  });

  it('holds every word of every reel of ours, big, and above its foot', { skip: !lib && 'needs @napi-rs/canvas (npm install)' }, () => {
    lib.GlobalFonts.registerFromPath('fonts/orange-kid.woff2', 'Orange Kid');
    lib.GlobalFonts.registerFromPath('site/fonts/lexend.woff2', 'Lexend');
    const layout = uprightLayout(3), drawn = lib.createCanvas(W * 3, H * 3), g = drawn.getContext('2d'), frame = lib.createCanvas(layout.width, layout.height).getContext('2d');
    let seen = 0;
    for (const name of readdirSync('reels')) {
      let raw;
      try { raw = JSON.parse(readFileSync(join('reels', name, 'reel.json'), 'utf8')); } catch { continue; }
      const { scenes } = reelFromData(raw);
      scenes.forEach((scene, index) => {
        g.setTransform(3, 0, 0, 3, 0, 0);
        g.clearRect(0, 0, W, H);
        scene.draw(4, Object.assign(createKit(g), { still: true }), scene);
        const room = roomOf(g, layout), { words, bottom } = drawUpright(frame, layout, { scenes, index, shown: scene.caption.length, room, wrap: wrapLines, font: (size) => `bold ${size}px Lexend, 'DejaVu Sans', sans-serif` });
        // on a phone 390 wide these are 20 pixels and more: the wide film's were 13
        assert.ok(words * (390 / 960) >= 20, `${name}, scene ${index + 1}: ${words}`);
        assert.ok(bottom <= layout.foot + 1, `${name}, scene ${index + 1}: its words end at ${bottom}, past ${layout.foot}`);
        assert.ok(contrast(room.words, room.under) >= 7 && contrast(room.title, room.over) >= 3, `${name}, scene ${index + 1}: ${JSON.stringify(room)}`);
        seen++;
      });
    }
    assert.ok(seen > 100, `${seen} scenes`);
  });
});

describe('the words of a film, as they are typed', () => {
  // letters of one width, `wide` of a pixel for each of a size, on a canvas that keeps what is written on it
  const canvas = () => { const said = []; return { said, font: '', measureText(text) { return { width: text.length * 0.6 * Number(/(\d+)px/.exec(this.font)[1]) }; }, fillText(text) { said.push(text); }, setTransform() {}, fillRect() {} }; };
  const room = { sky: '#000000', over: '#000000', ground: '#000000', under: '#000000', title: '#ffffff', words: '#ffffff' }, squashed = (text) => text.replace(/\s/g, '');
  const LETTERS = ['Challenge it at www.gov.uk/council-tax-appeals or ring 0115 914 8533', 'Ask at citizensadvice.org.uk', 'Government-approved or super-heavyweight gold', 'Email housing.appeals@nottingham-city-council.example.org by 3 May', 'Tea.\nThen  milk.'];

  it('are all there once all are typed, though a word was too long for its line: a number to ring ended three figures short', () => {
    for (const caption of LETTERS) for (const scale of [1, 3]) {
      const scenes = [{ title: 'One', caption }], tall = canvas(), wide = canvas();
      drawUpright(tall, uprightLayout(scale), { scenes, index: 0, shown: caption.length, room, wrap: wrapLines, font: (size) => `bold ${size}px Lexend` });
      drawCaption(wide, frameLayout(scale), scenes, 0, caption.length);
      for (const [of, { said }] of [['tall', tall], ['wide', wide]]) assert.ok(squashed(said.join('')).endsWith(squashed(caption)), `${of} at ${scale}: ${said.join(' / ')}`);
    }
  });

  it('come one by one, and never before their turn', () => {
    const caption = LETTERS[0], g = canvas();
    g.font = '40px a';
    const lines = wrapLines(g, caption, 300);
    assert.ok(lines.some((line) => !caption.split(' ').some((word) => line.endsWith(word))), 'one of its words is broken');
    for (let shown = 0; shown <= caption.length; shown++) assert.equal(typedOf(lines, caption, shown).join('').replace(/\s/g, ''), squashed(caption.slice(0, shown)));
  });

  it('are whole wherever a smaller size has room for them, and an address too long for any is broken at a mark of its own, as big as it goes', () => {
    const g = canvas(), at = (text, more) => sizeFor(g, wrapLines, text, (size) => `${size}px a`, { most: 100, least: 30, room: 600, high: 900, lead: 1.3, ...more });
    assert.deepEqual(at('A government-approved plan').lines, ['A', 'government-approved', 'plan'], 'and not "government-appr" "oved"');
    const long = at('www.gov.uk/council-tax-appeals-and-refunds', { least: 30 });
    assert.equal(long.lines.join(''), 'www.gov.uk/council-tax-appeals-and-refunds');
    assert.deepEqual([long.size, long.lines[0]], [100, 'www.gov.'], JSON.stringify(long));
    assert.equal(g.font, `${long.size}px a`, 'and it is written in the size it was measured at');
  });
});

describe('which film a reel has', () => {
  let made = 0;
  const tea = { title: 'Tea', scenes: [{ title: 'Tea', caption: 'Put the kettle on.', picture: { type: 'title', text: 'TEA' } }, { title: 'Milk', caption: 'Milk goes in last.', picture: { type: 'big', text: 'MILK' } }] };
  const fakeRecord = async (dir) => {
    const { scenes } = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
    mkdirSync(join(dir, 'audio'), { recursive: true });
    const clips = scenes.map((scene, i) => {
      writeFileSync(join(dir, 'audio', `clip${i}.mp3`), 'a voice');
      return { text: scene.say ?? scene.caption, file: `clip${i}.mp3`, seconds: 6 };
    });
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  };
  /** A service of its own, with what each film it drew was: its reel's title, and whether it was upright. */
  const service = ({ hold = async () => {}, ...options } = {}) => {
    const store = new DiskStore(join(tmp, `${++made}`)), drawn = [];
    const video = async (dir, out, _progress, { upright = false } = {}) => {
      const { title } = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
      drawn.push([title, upright ? 'upright' : 'wide']);
      await hold();
      writeFileSync(out, `${upright ? 'upright' : 'wide'} film of ${title}`);
    };
    return { store, drawn, reels: new Reels({ store, record: fakeRecord, video, picture: async () => Buffer.from('a png'), ...options }) };
  };
  const written = async (reels, made) => {
    const { id } = await reels.begin('Your reel', { notes: ['how do I make tea'], made });
    await reels.write(id, tea);
    await reels.idle();
    return id;
  };
  const films = async (reels, id) => { const { video, upright } = await reels.status(id); return [video, upright]; };

  it('is one alone, in the shape of what the reel was begun on, and the other once somebody asks', async () => {
    const { reels, drawn } = service();
    const laptop = await written(reels, { way: 'website', place: 'GB' });
    assert.deepEqual([await films(reels, laptop), drawn], [['ready', undefined], [['Tea', 'wide']]]);
    const phone = await written(reels, { way: 'website', place: 'GB', phone: true });
    assert.deepEqual([await films(reels, phone), drawn.slice(1)], [['none', 'ready'], [['Tea', 'upright']]], 'one film, as before');
    assert.equal(String(await reels.file(phone, 'upright.mp4')), 'upright film of Tea');
    assert.deepEqual((await reels.status(phone)).made, { way: 'website', place: 'GB' }, 'the day book is told nothing new');

    await reels.requestVideo(laptop, 'upright');
    await reels.requestVideo(phone);
    await reels.idle();
    assert.deepEqual([await films(reels, laptop), await films(reels, phone), drawn.length], [['ready', 'ready'], ['ready', 'ready'], 4]);
    await reels.requestVideo(laptop, 'upright');
    await reels.idle();
    assert.equal(drawn.length, 4, 'one that is made is not made again');
  });

  it('says so where one could not be drawn, and leaves the other as it was', async () => {
    const { reels } = service({ hold: async () => { if (fails) throw new Error('no ffmpeg'); } });
    let fails = false;
    const id = await written(reels, { way: 'website' });
    fails = true;
    await reels.requestVideo(id, 'upright');
    await reels.idle();
    assert.deepEqual(await films(reels, id), ['ready', 'failed']);
    fails = false;
    await reels.requestVideo(id, 'upright');
    await reels.idle();
    assert.deepEqual(await films(reels, id), ['ready', 'ready'], 'asked for again, it is');
  });

  it('is finished by the service that takes over from one stopped half way through', async () => {
    let let_ = () => {}, begun = () => {};
    const drawing = new Promise((ok) => { begun = ok; }), held = new Promise((ok) => { let_ = ok; });
    const { store, reels } = service({ hold: async () => { begun(); await held; } });
    const { id } = await reels.begin('Your reel', { notes: ['tea'], made: { way: 'website', phone: true } });
    await reels.write(id, tea);
    await drawing;
    assert.equal((await reels.status(id)).upright, 'making');
    const next = new Reels({ store, record: fakeRecord, picture: async () => Buffer.from('a png'), video: async (_dir, out, _progress, { upright }) => writeFileSync(out, `${upright} again`) });
    await next.resume();
    await next.idle();
    assert.equal((await next.status(id)).upright, 'ready');
    assert.equal(String(await next.file(id, 'upright.mp4')), 'true again');
    let_();
    await reels.idle();
  });

  it('comes from a kept reel where that has one, and else is drawn, and once though forty phones press at the same time', async () => {
    const { store, reels, drawn } = service();
    const first = await written(reels, { way: 'website' }), of = await reels.lend(first, 'saved/tea/1');
    assert.equal((await store.list('saved/tea/1')).some((key) => key.endsWith('upright.mp4')), false);
    const laptop = await reels.adopt('saved/tea/1', of, { made: { way: 'website' } });
    assert.deepEqual([laptop.video, laptop.upright], ['ready', undefined]);

    // the copy is given the film as Saved.addVideo gives it, once the first of them has it; those behind it draw nothing
    drawn.length = 0;
    const many = await Promise.all(Array.from({ length: 40 }, () => reels.adopt('saved/tea/1', of, { made: { way: 'website', phone: true } })));
    assert.ok(many.every((one) => one.video === 'ready' && one.upright === 'queued'));
    await Promise.race(many.map(async ({ id }) => { if (await reels.filmed(id, 'upright')) await store.put('saved/tea/1/upright.mp4', await reels.file(id, 'upright.mp4')); }));
    await reels.idle();
    assert.ok(drawn.length <= 3, `${drawn.length} films drawn`);
    for (const { id } of many) {
      assert.equal((await reels.status(id)).upright, 'ready');
      assert.equal(String(await reels.file(id, 'upright.mp4')), 'upright film of Tea');
    }
    const after = await reels.adopt('saved/tea/1', of, { made: { way: 'website', phone: true } });
    assert.deepEqual([after.video, after.upright], ['ready', 'ready'], 'there at once from then on');

    // one handed out before the copy had it says nothing of it, and never plays another's by its address alone
    assert.equal(await reels.file(laptop.id, 'upright.mp4'), null);
  });

  it('is never a kept one for a reel with its maker\'s own name at the end, nor kept from one', async () => {
    const { store, reels, drawn } = service();
    const first = await written(reels, { way: 'website', phone: true }), of = await reels.lend(first, 'saved/tea/1');
    assert.ok(await store.get('saved/tea/1/upright.mp4'), 'the copy has it');
    drawn.length = 0;
    const theirs = await reels.adopt('saved/tea/1', of, { made: { way: 'website', phone: true }, own: { end: { name: 'Hilltop School' } } });
    assert.equal(theirs.upright, 'queued');
    assert.equal(await reels.file(theirs.id, 'upright.mp4'), null, 'not the one with our name on it while its own is drawn');
    await reels.idle();
    assert.deepEqual(drawn, [['Tea', 'upright']]);
    assert.equal(await reels.lendVideo(theirs.id, 'upright'), null, 'and nobody else is given it');
    await reels.lend(theirs.id, 'saved/tea/2');
    assert.equal(await store.get('saved/tea/2/upright.mp4'), null);
  });

  it('is asked for by the page of a reel, on a phone as it begins, and served to it', async () => {
    const { reels, drawn } = service({ momentOf: async () => 'ordinary' }), server = createService({ reels, baseUrl: 'https://reels.example' });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    try {
      const at = `http://127.0.0.1:${server.address().port}`, id = await written(reels, { way: 'website' }), origin = { origin: 'https://reels.example' };
      const play = async () => (await fetch(`${at}/r/${id}/play.json`)).json();
      assert.equal((await play()).uprightState, 'none');
      assert.equal((await fetch(`${at}/r/${id}/upright.mp4`)).status, 404);
      assert.equal((await fetch(`${at}/r/${id}/upright?ahead`, { method: 'POST' })).status, 403, 'only from our own page');
      const res = await fetch(`${at}/r/${id}/upright?ahead`, { method: 'POST', headers: origin });
      assert.deepEqual([res.status, (await res.json()).uprightState], [200, 'queued']);
      await reels.idle();
      assert.equal((await play()).upright, `https://reels.example/r/${id}/upright.mp4`);
      const film = await fetch(`${at}/r/${id}/upright.mp4`);
      assert.deepEqual([film.headers.get('content-type'), await film.text()], ['video/mp4', 'upright film of Tea']);
      assert.equal(await (await fetch(`${at}/r/${id}/video.mp4`)).text(), 'wide film of Tea', 'and the wide one is there for a computer');
      assert.equal(drawn.length, 2);
      // a link's preview has the wide one, beside words, and the upright one where that is all there is
      const phone = await written(reels, { way: 'website', phone: true }), head = async (one) => (await fetch(`${at}/r/${one}`)).text();
      assert.match(await head(id), /og:video" content="https:\/\/reels\.example\/r\/[^"]+\/video\.mp4">[\s\S]*og:video:width" content="1280"/);
      assert.match(await head(phone), /og:video" content="https:\/\/reels\.example\/r\/[^"]+\/upright\.mp4">[\s\S]*og:video:width" content="960">[\s\S]*og:video:height" content="1706"/);
    } finally {
      server.close();
    }
  });

  it('waits behind everything somebody is waiting for where nobody has pressed Send it', async () => {
    let let_ = () => {};
    const held = new Promise((ok) => { let_ = ok; });
    const { reels } = service({ hold: () => held }), ids = [];
    for (let i = 0; i < 3; i++) {
      const { id } = await reels.begin('Your reel', { notes: ['tea'], made: { way: 'website' } });
      await reels.write(id, tea);
      ids.push(id);
    }
    while ((await Promise.all(ids.map((id) => reels.status(id)))).some(({ state }) => state !== 'ready')) await new Promise((ok) => setTimeout(ok, 5));
    await reels.requestVideo(ids[0], 'upright', { waiting: false });
    await reels.requestVideo(ids[1], 'upright');
    const line = reels.queue.map(({ id, kind }) => `${ids.indexOf(id)} ${kind}`);
    assert.equal(line[0], '1 upright', `the one that was pressed for is first: ${line}`);
    assert.equal(line.at(-1), '0 upright', 'and the one that nobody has, last');
    await reels.requestVideo(ids[0], 'upright');
    assert.deepEqual(reels.queue.slice(0, 2).map(({ id }) => ids.indexOf(id)), [1, 0], 'pressed for in its turn, it is next');
    let_();
    await reels.idle();
  });
});

describe('which film a page is for', () => {
  it('is the upright one on a phone, and the wide one on a tablet and a computer', () => {
    assert.equal(filmHere({ userAgent: PHONE }), 'upright');
    assert.equal(filmHere({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' }), 'upright');
    assert.equal(filmHere({ userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-X900) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' }), 'video');
    assert.equal(filmHere({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 }), 'video', 'an iPad');
    assert.equal(filmHere({ userAgent: LAPTOP }), 'video');
    assert.equal(filmHere(null), 'video');
  });
});
