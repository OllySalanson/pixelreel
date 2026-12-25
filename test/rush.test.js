// Many visitors at once: what is done side by side, in what order, and who is turned away (service/reels.mjs, AT_ONCE).
// scripts/rush.mjs plays a whole hour of them; docs/service.md, "A rush of visitors".
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { AT_ONCE, BusyError, Reels, SPEECHIFY_NARRATORS, videosAtOnce, videoWith } from '../service/reels.mjs';
import { Saved } from '../service/saved.mjs';
import { DiskStore } from '../service/store.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-rush-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const reelOf = (title) => ({ format: 'pixelreel/1', title, scenes: [{ title: 'One', caption: 'First.', say: `${title}, first.`, picture: { type: 'big', text: 'ONE' } }] });
const titleIn = (dir) => JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).title;
const soon = async (so) => { for (const by = Date.now() + 5000; !(await so());) { if (Date.now() > by) throw new Error('it never came'); await new Promise((ok) => setTimeout(ok, 2)); } };
const moment = () => new Promise((ok) => setTimeout(ok, 30));

/** Reels whose voices and videos each wait to be let go, by title: `reading` and `drawing` are those begun, in order. */
function rush(options = {}) {
  const reading = [], drawing = [], gates = new Map(), store = options.store ?? new DiskStore(mkdtempSync(join(tmp, 'store-')));
  const gate = (key) => { if (!gates.has(key)) { let open; const shut = new Promise((ok) => { open = ok; }); gates.set(key, { open, shut }); } return gates.get(key); };
  const record = async (dir, _log, _onLine, { voice = null, onAway = () => {} } = {}) => {
    const title = titleIn(dir);
    reading.push(title);
    if (voice?.engine === 'speechify' && options.refused?.(title)) onAway({ account: true });
    await gate(`voice ${title}`).shut;
    mkdirSync(join(dir, 'audio'), { recursive: true });
    writeFileSync(join(dir, 'audio', 'clip0.mp3'), 'ID3');
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ ...(voice ?? { engine: 'pocket', voice: 'peter_yearsley' }), clips: [{ text: `${title}, first.`, file: 'clip0.mp3', seconds: 6 }] }));
    return options.fails?.(title) ? { peter: true } : {};
  };
  const video = async (dir, out) => { const title = titleIn(dir); drawing.push(title); await gate(`video ${title}`).shut; writeFileSync(out, `video of ${title}`); };
  const reels = new Reels({ store, record, video, picture: async () => 'a png', narrators: SPEECHIFY_NARRATORS, usual: 'imogen', ...options });
  return { reels, store, reading, drawing, read: (...titles) => titles.forEach((title) => gate(`voice ${title}`).open()), draw: (...titles) => titles.forEach((title) => gate(`video ${title}`).open()) };
}

describe('a rush of visitors', () => {
  it('never turns a reel away, or has it wait, for videos nobody is waiting for', async () => {
    const { reels, reading, drawing, read, draw } = rush({ maxQueue: 2 });
    const names = Array.from({ length: 12 }, (_, i) => `Reel ${i}`);
    read(...names);
    const made = [];
    for (const name of names) { made.push(await reels.create(reelOf(name))); await soon(async () => (await reels.status(made.at(-1).id)).state === 'ready'); }
    assert.equal(drawing.length, 1, 'one video is being drawn all the while');
    assert.equal(reels.queue.length, 11, 'and eleven wait, far more than may wait to be read');
    assert.equal((await reels.create(reelOf('One more'))).state, 'recording', 'the next is let in, and read at once');
    await soon(() => reading.includes('One more'));
    read('One more');
    draw(...names, 'One more');
    await reels.idle();
    assert.equal(drawing.length, 13, 'and every video is made in the end');
  });

  it('says who reads a reel as soon as that changes, not once they have read it all', async () => {
    // "Pixel Reel is adding Harper's voice", said its page, all the while Peter read it (25 Dec 2026)
    const { reels, reading, read, draw } = rush({ refused: (title) => title === 'Away', fails: (title) => title === 'Away' });
    const [away, well] = [await reels.create(reelOf('Away'), { narrator: 'harper' }), await reels.create(reelOf('Well'), { narrator: 'harper' })];
    const who = async ({ id }) => { const { state, narrator, stoodFor } = await reels.status(id); return [state, narrator, stoodFor]; };
    await soon(() => reading.length === 2);
    await soon(async () => (await reels.status(away.id)).stoodFor);
    assert.deepEqual(await who(away), ['recording', undefined, 'harper'], 'while it is read');
    assert.deepEqual(await who(well), ['recording', 'harper', undefined]);
    const beside = await reels.begin('Writing it', { notes: ['why is tea brown'], narrator: 'harper', beside: away.id });
    read('Away', 'Well');
    draw('Away', 'Well');
    await reels.idle();
    assert.deepEqual([await who(away), await who(well)], [['ready', undefined, 'harper'], ['ready', 'harper', undefined]]);
    await reels.asKept(beside.id, `reels/${away.id}`);
    assert.deepEqual(await who(beside), ['ready', undefined, 'harper'], 'and one that somebody else asked for just then, given the same reading');
  });

  it('has a reel\'s video lined up before anyone can read that the reel is ready', async () => {
    // asked for the moment it reads ready, a video not lined up yet was not found, and was made last instead of next (requestVideo)
    const store = new DiskStore(mkdtempSync(join(tmp, 'store-'))), put = store.put.bind(store), found = [];
    const made = rush({ store }), { reels } = made;
    store.put = async (key, data) => {
      const status = key.endsWith('/status.json') ? JSON.parse(data) : null;
      if (status?.state === 'ready' && status.video === 'queued') found.push([...reels.queue, ...reels.active].some((job) => job.id === status.id && job.kind === 'video'));
      return put(key, data);
    };
    const names = ['A', 'B', 'C'];
    for (const name of names) await reels.create(reelOf(name));
    made.read(...names);
    await soon(() => found.length === names.length);
    assert.deepEqual(found, [true, true, true]);
    made.draw(...names);
    await reels.idle();
  });

  it('reads three at once where Speechify reads, one at a time on this machine, and draws one video', () => {
    assert.deepEqual(AT_ONCE, { here: 1, away: 3, video: 1 });
    assert.deepEqual([1, 2, 3, 4, 8].map(videosAtOnce), [1, 1, 1, 2, 2], 'and a second video only on a machine twice the size');
  });

  it('keeps a line for each reader, and says how many are before each reel in its own', async () => {
    const { reels, reading, read, draw } = rush();
    const made = {};
    for (const name of ['A', 'B', 'C', 'D', 'E']) made[name] = await reels.create(reelOf(name));
    for (const name of ['P', 'Q']) made[name] = await reels.create(reelOf(name), { narrator: 'peter' });
    await soon(() => reading.length === 4);
    await moment();
    assert.deepEqual([...reading].sort(), ['A', 'B', 'C', 'P']);
    assert.deepEqual([made.C.state, made.D.state, made.P.state, made.Q.state], ['recording', 'queued', 'recording', 'queued']);
    assert.deepEqual(['D', 'E', 'Q'].map((name) => reels.progress(made[name].id)), [{ ahead: 1 }, { ahead: 2 }, { ahead: 1 }]);
    read('B');
    await soon(() => reading.includes('D'));
    assert.ok(!reading.includes('Q'), 'a place free at Speechify is none at Peter\'s');
    read('A', 'C', 'D', 'E', 'P', 'Q');
    draw('A', 'B', 'C', 'D', 'E', 'P', 'Q');
    await reels.idle();
  });

  it('turns a visitor away only when as many wait for their reader as it can soon get through', async () => {
    const { reels, read, draw } = rush({ maxQueue: 1 });
    const names = Array.from({ length: 6 }, (_, i) => `Imogen ${i}`);
    for (const name of names) await reels.create(reelOf(name));   // three read, three waiting: one for each she reads at once
    await assert.rejects(reels.create(reelOf('Too many')), BusyError);
    await assert.rejects(reels.begin('Your reel', { narrator: 'imogen' }), BusyError);
    const peters = await reels.begin('Your reel', { narrator: 'peter' });   // nobody waits for Peter
    assert.equal(peters.state, 'writing');
    const own = await reels.write(peters.id, reelOf('Peter 0'), { narrator: 'peter' });
    assert.equal(own.narrator, undefined);
    read(...names, 'Peter 0');
    draw(...names, 'Peter 0');
    await reels.idle();
    // the service's own reels wait behind everybody's, and keep nobody out
    const quiet = rush({ maxQueue: 1 });
    for (let i = 0; i < 8; i++) await quiet.reels.write((await quiet.reels.begin('Its own', { quiet: true })).id, reelOf(`Own ${i}`));
    assert.equal((await quiet.reels.begin('Your reel')).state, 'writing');
    quiet.read(...Array.from({ length: 8 }, (_, i) => `Own ${i}`));
    quiet.draw(...Array.from({ length: 8 }, (_, i) => `Own ${i}`));
    await quiet.reels.idle();
  });

  it('draws the videos somebody asked for first, in the order they asked, and still does after a restart', async () => {
    const { reels, store, drawing, read, draw } = rush();
    const id = {};
    for (const name of ['A', 'B', 'C', 'D', 'E']) { read(name); id[name] = (await reels.create(reelOf(name))).id; await soon(async () => (await reels.status(id[name])).state === 'ready'); }
    await soon(() => drawing.length === 1);
    assert.equal((await reels.requestVideo(id.D)).video, 'queued');
    await reels.requestVideo(id.C);
    await reels.requestVideo(id.D);   // asked again, it keeps its place
    assert.deepEqual(reels.queue.map((job) => Object.keys(id).find((name) => id[name] === job.id)), ['D', 'C', 'B', 'E']);
    assert.equal((await reels.status(id.D)).videoAsked, true);

    const next = rush({ store });
    await next.reels.resume();
    next.draw('A', 'B', 'C', 'D', 'E');
    await next.reels.idle();
    assert.ok(Math.max(next.drawing.indexOf('C'), next.drawing.indexOf('D')) <= 2, `asked for, before the others but any already begun: ${next.drawing}`);
    assert.deepEqual([(await next.reels.status(id.D)).video, (await next.reels.status(id.D)).videoAsked], ['ready', undefined]);
    draw('A', 'B', 'C', 'D', 'E');
    await reels.idle();
  });

  it('leaves this machine to Peter while he reads, but for a video somebody asked for', async () => {
    const { reels, drawing, reading, read, draw } = rush();
    const peter = await reels.create(reelOf('Peter'), { narrator: 'peter' });
    read('A', 'B');
    const a = await reels.create(reelOf('A')), b = await reels.create(reelOf('B'));
    await soon(async () => (await reels.status(a.id)).state === 'ready' && (await reels.status(b.id)).state === 'ready');
    await moment();
    assert.deepEqual([reading.includes('Peter'), drawing], [true, []]);
    await reels.requestVideo(b.id);
    await soon(() => drawing.length === 1);
    assert.deepEqual(drawing, ['B']);
    read('Peter');
    draw('A', 'B', 'Peter');
    await reels.idle();
    assert.equal((await reels.status(peter.id)).video, 'ready');
  });

  it('lines reels up for Peter while Speechify cannot read, as he reads them all', async () => {
    let now = Date.parse('2026-12-18T12:00:00Z'), down = true;
    const { reels, reading, read, draw } = rush({ now: () => now, fails: () => down, videoAfterVoice: false });
    read('A');
    const { id } = await reels.create(reelOf('A'));
    await reels.idle();
    assert.equal((await reels.status(id)).narrator, undefined, 'Peter read it');
    for (const name of ['B', 'C']) await reels.create(reelOf(name));
    await moment();
    assert.deepEqual(reading, ['A', 'B'], 'one at a time now');
    down = false;
    read('B');
    await soon(() => reading.includes('C'));
    await reels.create(reelOf('D'));
    await soon(() => reading.includes('D'));   // Speechify read B, so they are read side by side again
    now += 1;
    read('C', 'D');
    draw('A', 'B', 'C', 'D');
    await reels.idle();
  });

  it('lines reels up for Peter the moment Speechify turns its account away, not once he has read one', async () => {
    // its letters gone for the month: until Peter had read a whole reel the rest were still lined up for Speechify, three begun
    // at once on his one voice, and 60 let in to wait where he has 20 (launch day F10, 23 Dec 2026)
    let now = Date.parse('2026-12-23T12:00:00Z'), gone = true;
    const { reels, reading, read } = rush({ now: () => now, refused: () => gone, fails: () => gone, videoAfterVoice: false, maxQueue: 2 });
    await reels.create(reelOf('A'));
    await soon(() => reading.includes('A'));
    const b = await reels.create(reelOf('B')), c = await reels.create(reelOf('C'));
    await moment();
    assert.deepEqual(reading, ['A'], 'Peter reads one at a time');
    assert.deepEqual([reels.progress(b.id), reels.progress(c.id)], [{ ahead: 1 }, { ahead: 2 }], 'nobody knows how long yet');
    await assert.rejects(reels.create(reelOf('D')), (err) => err instanceof BusyError && err.message === 'Pixel Reel is busy recording other reels. Try again in a few minutes.', 'as many wait as Peter gets through');
    now += 14 * 60_000;
    assert.equal(reels.slotOf({ kind: 'voice', narrator: 'imogen' }), 'here', 'not tried by three at once again in a minute');
    // each is still asked of Speechify first, so the first it reads brings it back
    gone = false;
    read('A', 'B', 'C');
    await reels.idle();
    assert.equal(reels.slotOf({ kind: 'voice', narrator: 'imogen' }), 'away');
  });

  it('says how long the line will take, once a few reels have been read, and when to come back to somebody turned away', async () => {
    let now = Date.parse('2026-12-23T12:00:00Z');
    const { reels, reading, read } = rush({ now: () => now, narrators: ['peter'], usual: null, videoAfterVoice: false, maxQueue: 12 });
    const made = {}, names = Array.from({ length: 13 }, (_, i) => `R${i}`);
    for (const name of names) made[name] = await reels.create(reelOf(name));
    for (const [i, name] of names.slice(0, 3).entries()) {
      await soon(() => reading.includes(name));
      assert.equal(reels.progress(made.R12.id).readyIn, undefined, `not by ${i} alone`);
      now += [80, 50, 50][i] * 1000;
      read(name);
      await soon(async () => (await reels.status(made[name].id)).state === 'ready');
    }
    await soon(() => reading.includes('R3'));
    assert.deepEqual([reels.progress(made.R4.id), reels.progress(made.R12.id)], [{ ahead: 1, readyIn: 60 }, { ahead: 9, readyIn: 540 }], 'a minute each, as the last three took');
    for (let i = 0; i < 3; i++) await reels.create(reelOf(`S${i}`));
    reels.maxQueue = 8;   // twelve wait where eight may
    await assert.rejects(reels.create(reelOf('Late')), (err) => err instanceof BusyError && err.message === 'Pixel Reel is busy recording other reels. Try again in about 5 minutes.');
    read(...names, 'S0', 'S1', 'S2');
    await reels.idle();
  });

  it('records a change to a reel only once that reel is, though others are read side by side', async () => {
    const { reels, reading, read } = rush({ videoAfterVoice: false });
    const first = await reels.create(reelOf('First'));
    await reels.create({ ...reelOf('First'), title: 'Change' }, { improves: first.id });   // it says a line of the first's, so it borrows that recording
    await reels.create(reelOf('Another'));
    await soon(() => reading.length === 2);
    await moment();
    assert.deepEqual([...reading].sort(), ['Another', 'First']);
    read('First');
    await soon(() => reading.includes('Change'));
    assert.equal((await reels.status(first.id)).state, 'ready');
    read('Change', 'Another');
    await reels.idle();
  });

  it('never loses one change to a reel\'s status under another', async () => {
    const { reels, read } = rush({ videoAfterVoice: false });
    read('A');
    const { id } = await reels.create(reelOf('A'));
    await reels.idle();
    await Promise.all(Array.from({ length: 20 }, (_, i) => reels.update(id, { [`n${i}`]: i })));
    const status = await reels.status(id);
    assert.equal(Object.keys(status).filter((key) => /^n\d+$/.test(key)).length, 20);
    assert.equal(reels.turns.size, 0, 'and nothing is kept of it');
  });

  it('hands out a typed question\'s reel as soon as it can be played, and adds its video once that is made', async () => {
    const { reels, store, read, draw } = rush(), question = 'Why is the sky blue?';
    const saved = new Saved({ reels, examples: [], print: 'p', typed: true, every: 2 });
    read('Sky', 'Other');
    const other = await reels.create(reelOf('Other'));
    await soon(async () => (await reels.status(other.id)).video === 'making');
    const { id } = await reels.create(reelOf('Sky'));
    saved.later(question, id, { general: true, place: 'GB' });
    await soon(async () => saved.kept(question));
    const given = await saved.give(question, { place: 'GB' });
    assert.deepEqual([given.state, given.video], ['ready', 'queued'], 'it plays at once, and its own video is lined up');
    draw('Other', 'Sky');
    await saved.settled();
    await reels.idle();
    const { key, at } = await saved.kept(question);
    assert.equal(String(await store.get(`saved/${key}/${at}/video.mp4`)), 'video of Sky');
    assert.equal((await saved.give(question, { place: 'GB' })).video, 'ready', 'and from then on it comes with the reel');
  });
});

describe('a video, drawn in a program of its own', () => {
  const worker = (name, code) => { const file = join(tmp, `${name}.mjs`); writeFileSync(file, code); return pathToFileURL(file); };
  const dir = mkdtempSync(join(tmp, 'job-'));

  it('says how far it has got, and when it is done', async () => {
    const told = [], out = join(dir, 'video.mp4');
    const draw = videoWith({ named: false, worker: worker('good', `
      import { writeFileSync } from 'node:fs';
      import { tmpdir } from 'node:os';
      process.on('message', ({ out, fps, scale, named, language }) => { writeFileSync(out, [fps, scale, named, language, tmpdir()].join(' ')); process.send({ part: 0.5 }); process.send({ done: true }); });`) });
    await draw(dir, out, (part) => told.push(part), { language: 'french' });
    assert.deepEqual(told, [0.5]);
    assert.equal(readFileSync(out, 'utf8'), `20 4 false french ${dir}`, 'and keeps what it works on in the job\'s own folder');
  });

  it('is given up when it fails, stops or goes quiet, and says why', async () => {
    const fails = (name, code, why, options) => assert.rejects(videoWith({ worker: worker(name, code), ...options })(dir, join(dir, 'no.mp4')), why);
    await fails('bad', 'process.on("message", () => process.send({ error: "scene 2 could not draw" }));', /scene 2 could not draw/);
    await fails('dead', 'process.exit(3);', /the video's program stopped \(exit code 3\)/);
    await fails('quiet', 'process.on("message", () => {});', /nothing more of the video was drawn in 0 seconds/, { patience: 300 });
    assert.equal(existsSync(join(dir, 'no.mp4')), false);
  });
});
