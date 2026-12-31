import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { STAND_IN, plainCards } from '../service/bank.mjs';
import { createCritic } from '../service/critic.mjs';
import { createDrawer } from '../service/drawer.mjs';
import { widthOf } from '../service/namewidth.mjs';
import { EachDay, KEPT_PER_HOUR, Pause, RateLimit } from '../service/limits.mjs';
import { Money } from '../service/money.mjs';
import { BusyError, HANDED, NARRATORS, readerOf, Reels, SPARE_WAIT, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { mends } from '../service/mends.mjs';
import { MARKS, ofAnOldRule, ofItsYear, wontPlay } from '../service/older.mjs';
import { impersonal, keyOf, printOf, Saved, tidy, timeless, yearly } from '../service/saved.mjs';
import { createService, keptReady } from '../service/server.mjs';
import * as site from '../service/site.mjs';
import { DOCX_TYPE, dayEnds, FULL_SAYS, PAUSED_SAYS } from '../site/js/given.js';
import { TryError } from '../service/try.mjs';
import { DiskStore } from '../service/store.mjs';
import { createWriter } from '../service/writer.mjs';
import { fakeContext } from './fake-canvas.js';
import { docx, para } from './word.js';
import { isPlayful } from '../service/next.mjs';
import { EIGHT as THINGS_TO_TRY, TRY_MORE, TRY_ONE } from './ready-fakes.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-saved-'));
after(() => rmSync(tmp, { recursive: true, force: true }));


/** A reel about whatever was asked: its title is the question, so a test can tell whose it is. */
const reelOf = (question) => ({
  format: 'pixelreel/1',
  title: question.replace(/\?$/, ''),
  topic: 'science',
  scenes: [
    { title: 'One', caption: 'First.', say: `${question} First of all.`, picture: { type: 'big', text: 'ONE' } },
    { title: 'Two', caption: 'Then.', say: 'And then the rest.', picture: { type: 'big', text: 'TWO' } }
  ]
});

/** Stands in for npm run voices. */
async function fakeRecord(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), `ID3 ${c.text}`));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
}
const fakeVideo = async (dir, out) => writeFile(out, 'an mp4');
const fakePicture = async () => Buffer.from('a png');

/** A service of its own, in a folder of its own, with a writer that notes what it was asked. */
function service(name, { made = { told: 'as it is told now' }, kept = {}, limits = null, trustProxy = 0, log = () => {}, general = () => undefined, reach = null, searched = () => null, momentOf = null, pause = new Pause(), facts = null, written = reelOf } = {}) {
  const store = new DiskStore(join(tmp, name));
  const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, picture: fakePicture, facts, momentOf, log });
  const asked = [];
  const hold = { until: null, pdf: '' };   // a test may hold the writer back, and say what a PDF's words are
  const writer = async (source, { onSearch = () => {}, onPaper = () => {} } = {}) => {
    asked.push(source);
    if ([source, source.file].some((one) => one?.kind === 'pdf')) onPaper(hold.pdf);
    await hold.until;
    const about = source.notes?.[0] ?? 'A photo', search = searched(about);   // what the writer says of searching the web for it, if it could have
    if (search) onSearch(search);
    const says = general(about);
    return { ...written(about), ...(says === undefined ? {} : { general: says }), ...(reach ? { reach } : {}) };
  };
  writer.made = made;
  const server = createService({ reels, baseUrl: 'https://reels.example', writer, limits, trustProxy, log, pause, kept: { examples: THINGS_TO_TRY, every: 2, patience: 60_000, ...kept } });
  // the things to try made as npm run ready makes them (scripts/ready.mjs): the service itself never does
  const maker = () => keptReady({ reels, writer, log, make: true, examples: THINGS_TO_TRY, every: 2, patience: 60_000, ...kept });
  const ready = () => maker().prebuild();
  return { store, reels, asked, hold, writer, server, maker, makeReady: ready };
}

async function listening(server) {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  after(() => { server.close(); server.closeAllConnections(); });
  return `http://127.0.0.1:${server.address().port}`;
}

// asked for from the UK (place.js), as every reel was before places were known, unless a test says another place
const tryWith = (local, body, headers = {}) => fetch(`${local}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'GB', ...headers }, body: JSON.stringify(body) });

describe('a question, as it is compared', () => {
  it('is the same whatever its capitals, its spaces and its last question mark', () => {
    assert.equal(tidy('  How does  a PLANE\tstay up?? '), 'how does a plane stay up');
    // two to the third is not twenty-three, nor ten to the sixth 106: the reel kept for one is not the other's (24 Dec 2026)
    assert.notEqual(tidy('What is 2\u00b3?'), tidy('What is 23?'));
    assert.notEqual(tidy('What is 10\u207b\u2076?'), tidy('What is 10-6?'));
    assert.equal(tidy('What is 2\u00b3?'), tidy('what is 2^3'), 'however it is typed');
    assert.equal(tidy('What is CO\u2082?'), tidy('what is co2'), 'and a small number below is only written small');
    assert.equal(keyOf('How does a plane stay up?'), keyOf('how does a plane stay up'));
    assert.equal(keyOf('How does a plane stay up?'), keyOf(' HOW DOES A PLANE STAY UP ? '));
    assert.notEqual(keyOf('How does a plane stay up?'), keyOf('How does a plane stay down?'));
    assert.notEqual(keyOf('Why is yawning catching?'), keyOf('Why is yawning? Catching'), 'only the end is trimmed');
    assert.match(keyOf('How does a plane stay up?'), /^[0-9a-f]{32}$/, 'a hash: the store never has the question for a name');
  });

  it('is without the marks and spaces at its end, of any kind, and one of more than 600 letters is never one to keep', () => {
    assert.deepEqual(['Why?!', 'Why ? . ', 'Why?\u00a0?', 'Why.\n'].map(tidy), ['why', 'why', 'why', 'why']);
    assert.equal(tidy('?! .'), '');
    assert.equal(tidy('Is it 3.5?'), 'is it 3.5', 'and those inside it stay');
    const long = `Why is the sky blue${' '.repeat(600)}?`;
    assert.deepEqual([impersonal(long), timeless(long)], [false, false]);
    for (const part of ['?!', '.', ' ?', ' ', 'a']) {
      const words = `Why${part.repeat(60_000 / part.length)}x`, from = performance.now();
      assert.ok(tidy(words).endsWith('x'));
      assert.equal(impersonal(words) || timeless(words), false);
      assert.ok(performance.now() - from < 1000, 'and it is done with at once');
    }
  });

  it('has a print of what decides a reel, which any change to it changes', () => {
    const now = printOf({ told: 'draw a bee as a bee', model: 'm1' }, null, { told: 'look hard' });
    assert.match(now, /^[0-9a-f]{16}$/);
    assert.equal(printOf({ told: 'draw a bee as a bee', model: 'm1' }, null, { told: 'look hard' }), now);
    assert.notEqual(printOf({ told: 'draw a bee as a bee.', model: 'm1' }, null, { told: 'look hard' }), now);
    assert.notEqual(printOf({ told: 'draw a bee as a bee', model: 'm2' }, null, { told: 'look hard' }), now);
    assert.notEqual(printOf({ told: 'draw a bee as a bee', model: 'm1' }, { told: 'a drawer' }, { told: 'look hard' }), now);
  });

  it('is what the writer, the drawer and the critic each say of themselves', () => {
    const client = { messages: {} };
    const writer = createWriter({ client }), drawer = createDrawer({ client }), critic = createCritic({ client });
    assert.deepEqual(Object.keys(writer.made), ['told', 'deeper', 'model', 'effort']);
    assert.match(writer.made.deeper, /^That reel does not go deep enough/, 'and what it is told of a thin one');
    assert.match(writer.made.told, /^You write pixel reels for the Pixel Reel website/);
    assert.deepEqual(Object.keys(drawer.made), ['told', 'room', 'model', 'looker', 'how', 'ask']);
    assert.match(drawer.made.told, /^You draw pixel art for Pixel Reel/);
    assert.match(drawer.made.ask.join('\n'), /^What is this pixel-art drawing of\?.*\nIs this pixel-art drawing a fair picture of \{what\}\?/, 'and what whoever looks at a drawing is asked, without its name or told it');
    assert.match(drawer.made.room, /at most \{room\} letters across/, 'and what it is told of a thing with little room');
    assert.deepEqual(Object.keys(critic.made), ['told', 'model', 'effort']);
    assert.ok(critic.made.told.length > 200);
    // the same service started twice has the same print, or every start would make the things to try again
    assert.equal(printOf(writer.made, drawer.made, critic.made), printOf(createWriter({ client }).made, createDrawer({ client }).made, createCritic({ client }).made));
    assert.notEqual(printOf(writer.made, drawer.made, critic.made), printOf(createWriter({ client, model: 'claude-opus-5-5' }).made, drawer.made, critic.made), 'another model writes another reel');
  });
});

describe('the page of a kept reel, handed to whoever asked', () => {
  /** What `work` asks of `store`: how many times it had to wait for an answer before it could ask for more, and each thing asked for, in order. */
  const waits = async (store, work) => {
    const real = store.get.bind(store), asked = [];
    const held = [];
    let rounds = 0, done = false;
    store.get = (key) => { asked.push(key); return new Promise((ok) => { held.push(ok); }).then(() => real(key)); };
    const working = work().finally(() => { done = true; });
    while (!done) {
      const before = held.length;
      await new Promise((ok) => { setTimeout(ok, 15); });
      if (held.length === before && before) { rounds++; for (const go of held.splice(0)) go(); }   // nothing more is asked for until these are answered
    }
    store.get = real;
    return { rounds, asked, gave: await working };
  };

  it('asks the store for all it needs at once, and for nothing twice, once it knows what state it is in', async () => {
    const { store, server, makeReady } = service('all-at-once');
    await makeReady();
    const local = await listening(server), { id, key } = await (await tryWith(local, { notes: [TRY_ONE[0]] })).json();
    for (const headers of [{}, { 'x-reel-key': key }]) {
      const { rounds, asked, gave } = await waits(store, async () => (await fetch(`${local}/r/${id}/play.json`, { headers })).json());
      assert.deepEqual([gave.state, gave.playful, gave.reel.scenes.length, gave.clips.length], ['ready', true, 2, 2]);
      assert.equal(asked[0], `reels/${id}/status.json`);
      assert.deepEqual(asked.filter((one, i) => asked.indexOf(one) !== i), [], 'nothing twice');
      assert.equal(rounds, 2, 'thirteen, one after another, stood between Play and the first word');
    }
    const line = await waits(store, async () => (await fetch(`${local}/r/${id}/audio/clip0.mp3`)).text());
    assert.deepEqual([line.rounds, line.gave.startsWith('ID3 ')], [2, true]);
  });

  it('plays from what is its own though the copy it came from cannot be reached', async () => {
    const { store, reels, server, makeReady } = service('its-own');
    await makeReady();
    const local = await listening(server), { id } = await (await tryWith(local, { notes: [TRY_ONE[0]] })).json(), status = await reels.status(id), real = store.get.bind(store);
    await store.put(`reels/${id}/audio/clip0.mp3`, 'its own');
    store.get = (key) => (key.startsWith('saved/') ? Promise.reject(new Error('not reached')) : real(key));
    assert.equal(String(await reels.file(id, 'audio/clip0.mp3', status)), 'its own');
    assert.equal(String(await reels.file(id, 'audio/clip0.mp3')), 'its own');
    await assert.rejects(reels.file(id, 'audio/clip1.mp3', status), /not reached/, 'and what is only the copy\'s is not said to be nothing');
  });

  it('is asked to guess with the pictures of the bank the service has, not of a second one read for it', async () => {
    const asks = 'Why does popcorn pop?', scenes = ['Water inside turns to steam.', 'A kernel has a shell.', 'It splits.', 'Pop.'].map((say, i) => ({ title: `Part ${i}`, caption: 'So.', say, picture: { type: 'big', text: 'POP' } }));
    const { reels, server } = service('one-bank', { written: () => ({ format: 'pixelreel/1', title: 'Why popcorn pops', topic: 'science', scenes }) }), found = [];
    const local = await listening(server), { id } = await (await tryWith(local, { notes: [asks] })).json();
    await server.written();
    await reels.idle();
    reels.bank = { committed: { find: (name) => { found.push(name); return { name: name.replace(/ /g, '-'), rows: ['1'] }; } } };
    const { guess } = await (await fetch(`${local}/r/${id}/play.json`)).json();
    assert.equal(guess.asks, asks);
    assert.ok(found.length && found.every((name) => guess.drawings[name.replace(/ /g, '-')]), found.join());
  });
});

describe('a reel made from a kept copy', () => {
  const store = new DiskStore(join(tmp, 'copies'));
  const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, picture: fakePicture });

  it('is a reel of its own, ready at once, and leaves the copy as it was', async () => {
    const first = await reels.begin('Your reel', { owned: true, notes: ['why is the sky blue'] });
    await reels.write(first.id, reelOf('Why is the sky blue?'));
    await reels.idle();
    assert.equal(await reels.lend('abcdefghijklmnopqrstuv', 'saved/k/1'), null, 'not of a reel there is not');
    const of = await reels.lend(first.id, 'saved/k/1');
    assert.deepEqual(of, { title: 'Why is the sky blue', scenes: 2, seconds: 14, topic: 'science' });
    // what plays is kept, and nothing that is the first reel's own
    assert.deepEqual((await store.list('saved/k/1')).map((key) => key.slice('saved/k/1/'.length)).sort(), ['audio/clip0.mp3', 'audio/clip1.mp3', 'audio/manifest.json', 'link-2.png', 'reel.json', 'video.mp4']);

    const mine = await reels.adopt('saved/k/1', of, { notes: ['Why is the sky blue?'], owned: true });
    const yours = await reels.adopt('saved/k/1', of, { notes: ['why is the sky blue'], owned: true });
    assert.notEqual(mine.id, first.id);
    assert.notEqual(mine.id, yours.id);
    assert.notEqual(mine.key, yours.key);
    const status = await reels.status(mine.id);
    assert.deepEqual([status.state, status.title, status.scenes, status.seconds, status.video, status.topic], ['ready', 'Why is the sky blue', 2, 14, 'ready', 'science']);
    // the longest of its scenes' names, whose room its page keeps before its script is there: of the copy's own as it was made, and of one handed out
    assert.deepEqual([status.longest, (await reels.status(first.id)).longest], Array(2).fill((await reels.reel(first.id)).scenes.map((scene, i) => `${i + 1}. ${scene.title}`).sort((a, b) => widthOf(b) - widthOf(a))[0]));
    assert.match(status.longest, /^[12]\. \S/);
    assert.equal('expires' in status, false, 'kept as any reel is, until whoever was given it deletes it');
    assert.deepEqual(await reels.reel(mine.id), await reels.reel(first.id));
    assert.deepEqual((await reels.manifest(mine.id)).clips.map((clip) => clip.file), ['clip0.mp3', 'clip1.mp3']);
    assert.equal(String(await reels.file(mine.id, 'audio/clip0.mp3')), 'ID3 Why is the sky blue? First of all.');
    assert.equal(String(await reels.file(mine.id, 'video.mp4')), 'an mp4');
    assert.equal(String(await reels.card(mine.id)), 'a png');
    // played from the copy: nothing of it is copied, only what is the reel's own is kept (scale hunt F3: each press once
    // kept the whole reel again, about 1.3 MB, for good)
    assert.deepEqual((await store.list(`reels/${mine.id}`)).map((key) => key.slice(`reels/${mine.id}/`.length)).sort(), ['notes.json', 'owner.txt', 'status.json']);
    assert.ok(await store.get(`saved/k/1/${HANDED}`), 'and the copy says a reel was handed out from it, so it is kept for good');
    // the reel after it is told what was asked, as after any reel made from notes
    assert.deepEqual((await reels.chain(mine.id, 3, { mine: true })).map((reel) => reel.notes), [['Why is the sky blue?']]);
    // each has its own key, and deleting one touches neither the other nor the copy
    assert.equal(await reels.owns(mine.id, mine.key), true);
    assert.equal(await reels.owns(yours.id, mine.key), false);
    assert.equal(await reels.remove(mine.id), true);
    assert.equal((await reels.status(yours.id)).state, 'ready');
    assert.ok(await store.get('saved/k/1/reel.json'));
    assert.deepEqual(await reels.reel(yours.id), await reels.reel(first.id), 'the other plays on');
    // and it has a line of its own in the day book, as made from a kept copy
    const day = new Date().toISOString().slice(0, 10);
    assert.equal(JSON.parse(await store.get(`daybook/${day}/${yours.id}.json`)).how, 'a kept copy');
    assert.equal(await reels.queue.length, 0, 'nothing is recorded or drawn for it');
  });

  it('keeps for good a copy a reel was handed out from, when what is kept for its question is taken away', async () => {
    const first = await reels.begin('Your reel', { owned: true, notes: ['why do cats purr'] });
    await reels.write(first.id, reelOf('Why do cats purr?'));
    await reels.idle();
    const of = await reels.lend(first.id, 'saved/gone/1');
    assert.ok(await reels.lend(first.id, 'saved/gone/2'), 'and a later copy nobody was given');
    const entry = { key: 'gone', at: '2', question: 'why do cats purr', ...of };
    await store.put('saved/gone/entry.json', JSON.stringify(entry));
    const given = await reels.adopt('saved/gone/1', of, { owned: true });
    const saved = new Saved({ reels });
    assert.equal(await saved.gone('gone', 'a test', entry), true);
    assert.equal(await saved.entryAt('gone'), null, 'nobody is given it again');
    assert.deepEqual(await store.folders('saved/gone'), ['1'], 'the copy nobody was given goes; the one a reel plays from stays');
    assert.deepEqual(await reels.reel(given.id), await reels.reel(first.id), 'and that reel plays on');
    assert.ok(await reels.file(given.id, 'audio/clip0.mp3'));
  });

  it('makes a video of its own where the copy has none, and is read afresh with a voice of its own, the copy\'s scenes as they are', async () => {
    const first = await reels.begin('Your reel', { owned: true, notes: ['why do owls sleep'] });
    await reels.write(first.id, reelOf('Why do owls sleep?'));
    await reels.idle();
    const of = await reels.lend(first.id, 'saved/nv/1');
    await store.remove('saved/nv/1/video.mp4');   // kept before its video was made
    const given = await reels.adopt('saved/nv/1', of, { owned: true });
    assert.equal(given.video, 'queued');
    await reels.idle();
    assert.equal((await reels.status(given.id)).video, 'ready');
    assert.equal(String(await reels.file(given.id, 'video.mp4')), 'an mp4');
    assert.equal(await store.get('saved/nv/1/video.mp4'), null, 'its own: the copy is as it was');
    // read afresh by somebody else: the copy's scenes and pictures, and nothing of its voice until its own is recorded
    const slow = new Reels({ store, record: () => new Promise(() => {}), video: fakeVideo, picture: fakePicture });
    const reread = await slow.adopt('saved/nv/1', of, { owned: true, reader: 'peter' });
    assert.equal(reread.state, 'queued');
    assert.deepEqual(await slow.reel(reread.id), await reels.reel(given.id));
    assert.equal(await slow.manifest(reread.id), null, 'not the copy\'s recordings');
    assert.equal(await slow.file(reread.id, 'audio/clip0.mp3'), null);
    assert.ok(await slow.card(reread.id), 'its pictures are the copy\'s');
    assert.deepEqual((await store.list(`reels/${reread.id}`)).map((key) => key.slice(`reels/${reread.id}/`.length)).sort(), ['owner.txt', 'status.json']);
  });

  it('is never kept in part: a reel deleted while it is copied leaves no copy, and lend() says none was made', async () => {
    const first = await reels.begin('Your reel', { owned: true, notes: ['why do owls hoot at night'] });
    await reels.write(first.id, reelOf('Why do owls hoot at night?'));
    await reels.idle();
    // its owner deletes it as its first recording is copied: the rest have gone by the time they are read
    const deleting = new Proxy(store, { get: (target, name) => (name === 'get'
      ? async (key) => { const bytes = await target.get(key); if (key.endsWith('.mp3')) await target.remove(`reels/${first.id}`); return bytes; }
      : typeof target[name] === 'function' ? target[name].bind(target) : target[name]) });
    const lending = new Reels({ store: deleting, record: fakeRecord, video: fakeVideo, picture: fakePicture });
    assert.equal(await lending.lend(first.id, 'saved/owls/1'), null);
    assert.deepEqual(await store.list('saved/owls/1'), [], 'nothing of it is left to be found');
  });

  it('is not made of a copy that is not whole', async () => {
    assert.equal(await reels.adopt('saved/nothing/1', { title: 'x' }), null);
    await store.put('saved/half/1/reel.json', JSON.stringify(reelOf('Half?')));
    assert.equal(await reels.adopt('saved/half/1', { title: 'Half' }), null, 'no recordings: not a reel to hand out');
  });

  it('says which of a reel\'s things still have the plain card for a picture', () => {
    assert.deepEqual(plainCards({ drawings: { submarine: STAND_IN, bee: { rows: ['aa', 'aa'] }, valve: { ...STAND_IN } } }), ['submarine', 'valve']);
    assert.deepEqual(plainCards({}), []);
    assert.deepEqual(plainCards(null), []);
  });
});

describe('the things to try, kept ready', () => {
  it('are every one of the make page\'s own, each kept under an address of its own, and the service looks for them all', async () => {
    const all = [...site.TRY_ONE, ...site.TRY_MORE, ...site.TRY_KEPT];
    assert.equal(new Set(all.map((question) => keyOf(question))).size, all.length);
    const { reels, writer } = service('all');
    const saved = keptReady({ reels, writer });
    assert.deepEqual(saved.examples, all);
    for (const question of site.TRY_KEPT) assert.ok(saved.givable({ example: true, question }), `ready for whoever asks, though not offered: ${question}`);
    assert.deepEqual((await saved.stale()).map(({ question }) => question), all, 'in their order, though several are looked at at once');
    const looks = [saved.state(), saved.state()];
    assert.equal(looks[0], looks[1], 'those who ask while it is looking share the look');
    assert.deepEqual(await looks[0], { ready: 0, of: all.length, print: saved.print });
    assert.notEqual(saved.state(), looks[0], 'and the next to ask has a fresh one');
    // the log at a start names the first few, not all of them
    const said = [];
    await keptReady({ reels, writer, log: (line) => said.push(line) }).review();
    assert.match(said.at(-1), new RegExp(`^saved: ${all.length} of the ${all.length} things to try are not made .*, and ${all.length - 10} more\\. Each kept one plays as it is: nothing need be done$`));
  });

  it('are each made once by npm run ready, and a press of one is answered with a reel that is ready', async () => {
    const said = [];
    const { store, reels, asked, server, makeReady } = service('ready', { limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, log: (line) => said.push(line) });
    const local = await listening(server);
    const print = server.saved.print;
    assert.deepEqual((await (await fetch(`${local}/version`)).json()).kept, { ready: 0, of: 8, print });

    // before any is kept, a press is written and recorded as it always was
    const slow = await (await tryWith(local, { notes: [TRY_ONE[1]] })).json();
    assert.equal((await reels.status(slow.id)).state, 'writing');
    await server.written();
    await reels.idle();
    assert.equal(asked.length, 1);

    assert.equal(await makeReady(), 8);
    assert.deepEqual(asked.slice(1).map((source) => [source.kind, source.notes, source.language, source.narrator]), THINGS_TO_TRY.map((question) => ['notes', [question], null, null]));
    assert.deepEqual((await (await fetch(`${local}/version`)).json()).kept, { ready: 8, of: 8, print });
    assert.deepEqual(said.filter((line) => line.startsWith('saved:')).map((line) => line.replace(/ \(.*/, '')), THINGS_TO_TRY.map((question) => `saved: "${question}" is kept ready`));
    // the reels it made them from are gone: only the visitor's is left
    assert.deepEqual(await store.folders('reels'), [slow.id]);
    const entry = JSON.parse(await store.get(`saved/${keyOf(TRY_ONE[1])}/entry.json`));
    assert.deepEqual([entry.example, entry.question, entry.title, entry.scenes, entry.seconds], [true, TRY_ONE[1], 'How does a plane stay up', 2, 14]);
    // and they are not made again while nothing has changed
    assert.equal(await makeReady(), 0);
    assert.equal(asked.length, 9);

    // now a press of one, however it is typed, is a reel of the visitor's own at once: nothing is written or recorded
    for (const typed of [TRY_ONE[1], 'how does a plane stay up', '  HOW does a plane   stay up? ']) {
      const res = await tryWith(local, { notes: [typed] });
      assert.equal(res.status, 200);
      const answer = await res.json();
      assert.deepEqual(Object.keys(answer), ['id', 'watch', 'title', 'key']);
      assert.deepEqual([answer.watch, answer.title], [`/r/${answer.id}`, 'How does a plane stay up']);
      const play = await (await fetch(`${local}/r/${answer.id}/play.json`)).json();
      assert.deepEqual([play.state, play.title, play.reel.title, play.clips.length], ['ready', 'How does a plane stay up', 'How does a plane stay up', 2]);
      assert.equal(play.video, `https://reels.example/r/${answer.id}/video.mp4`, 'its video is there to share already');
      assert.deepEqual(play.about, { topic: 'science', scenes: 2, missing: [] });
      assert.equal((await fetch(`${local}/r/${answer.id}/audio/clip0.mp3`)).status, 200);
      assert.match(await (await fetch(`${local}/r/${answer.id}`)).text(), /data-state="ready"/, 'and its page opens on a reel that is ready');
      // theirs to delete, with their own key, and nobody else's
      assert.equal((await fetch(`${local}/r/${answer.id}`, { method: 'DELETE', headers: { origin: 'https://reels.example', 'x-reel-key': 'not the key' } })).status, 403);
      assert.equal((await fetch(`${local}/r/${answer.id}`, { method: 'DELETE', headers: { origin: 'https://reels.example', 'x-reel-key': answer.key } })).status, 200);
    }
    assert.equal(asked.length, 9, 'the writer was never asked');
    assert.equal(reels.queue.length, 0);
    assert.ok(await store.get(`saved/${keyOf(TRY_ONE[1])}/${entry.at}/reel.json`), 'the kept one is still there after theirs were deleted');
    // on a phone it is the same reel, and its film one for a phone held upright: drawn for the first who presses it there, and there at once for the next
    const phone = { 'user-agent': 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' };
    const onPhone = async () => { const { id } = await (await tryWith(local, { notes: [TRY_ONE[1]] }, phone)).json(); return { id, play: await (await fetch(`${local}/r/${id}/play.json`)).json() }; };
    const before = await onPhone();
    assert.equal(before.play.state, 'ready');
    assert.equal(before.play.upright, undefined);
    await reels.idle();
    assert.equal((await reels.status(before.id)).upright, 'ready');
    while (!(await store.get(`saved/${keyOf(TRY_ONE[1])}/${entry.at}/upright.mp4`))) await new Promise((ok) => setTimeout(ok, 5));
    const next = await onPhone();
    assert.equal(next.play.upright, `https://reels.example/r/${next.id}/upright.mp4`);
    assert.equal(reels.queue.length, 0, 'and nothing is drawn for it');
    assert.equal((await fetch(`${local}/r/${next.id}/upright.mp4`)).status, 200);
    // an effort an old page still sends (Drawing: Low, Medium, High, gone since 16 Dec 2026) makes no difference
    assert.equal((await (await fetch(`${local}/r/${(await (await tryWith(local, { notes: [TRY_MORE[0]], effort: 'low' })).json()).id}/play.json`)).json()).state, 'ready');
    assert.equal(asked.length, 9);
  });

  it('still play while the Claude API turns the service itself away, when anything else is said at once', async () => {
    // the live account out of credit (15 Dec 2026): every reel to be written failed, but the things to try were kept from before
    let away = false;
    const { reels, server, makeReady } = service('paused', { general: () => { if (away) throw new TryError(PAUSED_SAYS, { free: true, paused: true }); } });
    const local = await listening(server);
    await makeReady();
    away = true;
    const first = await tryWith(local, { notes: ['How does a helicopter stay up?'] });
    assert.equal(first.status, 200, 'the first goes to its page, which says so');
    await server.written();
    await reels.idle();
    const { state, error, paused } = await reels.status((await first.json()).id);
    assert.deepEqual({ state, error, paused }, { state: 'failed', error: PAUSED_SAYS, paused: true });
    const refused = await tryWith(local, { notes: ['Why is the sky blue?'] });
    assert.equal(refused.status, 503);
    assert.deepEqual(await refused.json(), { error: PAUSED_SAYS, full: true, paused: true, ready: THINGS_TO_TRY });
    const ready = await tryWith(local, { notes: [TRY_ONE[0]] });
    assert.equal(ready.status, 200);
    assert.equal((await reels.status((await ready.json()).id)).state, 'ready');
  });

  it('offer the one nearest to what was asked on the page of a reel that could not be made, to play there and then', async () => {
    // a reel that failed because no reel could be made for anyone: Watch one that is ready went back to the home page,
    // where the things to try had nothing to do with what was asked (flow round, 16 Dec 2026)
    let away = false;
    const pause = new Pause();
    const general = (question) => {
      if (away) throw new TryError(PAUSED_SAYS, { free: true, paused: true });
      if (question === 'Why is the moon round?') throw new TryError('That did not work. Try again in a minute.', { free: true });
      return true;
    };
    const { reels, asked, server, makeReady } = service('instead', { kept: { typed: true }, general, pause });
    const local = await listening(server);
    const played = async (id, headers = {}) => (await fetch(`${local}/r/${id}/play.json`, { headers })).json();
    const failed = async (question) => {
      const { id, key } = await (await tryWith(local, { notes: [question] })).json();
      await server.kept();
      await reels.idle();
      pause.until = 0;   // as if the pause had run out, and the next reel was the first turned away again
      // chosen by what they typed, so it is for them alone (real-life F34, 24 Dec 2026)
      for (const headers of [{}, { 'x-reel-key': 'x' }]) assert.equal((await played(id, headers)).instead, undefined, 'somebody else with its link is not told what is near to what was asked');
      return played(id, { 'x-reel-key': key });
    };
    // with none kept, the page has only the home page to offer
    away = true;
    const none = await failed('How does a helicopter stay up?');
    assert.deepEqual([none.state, none.paused, none.instead], ['failed', true, undefined]);
    away = false;
    await makeReady();
    await failed('Do bees sting?');
    assert.ok(await server.saved.kept('do bees sting'), 'a typed question is kept too');
    away = true;
    const near = await failed('How does a helicopter stay up?');
    assert.deepEqual([near.state, near.error, near.paused, near.instead], ['failed', PAUSED_SAYS, true, TRY_ONE[1]], 'the one sharing most of its words');
    // with none shared, none: a reel about cats offered for a school letter was marked a poor next step (flow round 1216d, Rosa)
    assert.equal(await server.saved.nearest('what is an ISA and should I get one'), null, 'nothing related: none offered');
    assert.equal(await server.saved.nearest('school letter says the trip deposit is due friday'), null);
    assert.equal(await server.saved.nearest('why does my cat sneeze'), TRY_ONE[0], 'a cat for a cat');
    assert.equal(await server.saved.nearest('Why do bees buzz?'), TRY_ONE[3], 'a thing to try before a typed question that shares as many');
    assert.equal(await server.saved.nearest('do bees sting people', { place: 'GB' }), 'do bees sting', 'and a typed question that shares more, made for the same place');
    assert.equal(await server.saved.nearest('do bees sting people', { place: 'US' }), TRY_ONE[3], 'never one made for another place, which a press would not be given');
    assert.equal(await server.saved.nearest(''), null);
    // a press of it is a reel of the visitor's own, ready at once, while nothing else can be made: Claude is not asked
    pause.hold();
    const before = asked.length;
    for (const question of [near.instead, 'do bees sting']) {
      const press = await tryWith(local, { notes: [question] });
      assert.equal(press.status, 200);
      assert.equal((await reels.status((await press.json()).id)).state, 'ready');
    }
    assert.equal(asked.length, before);
    pause.until = 0;
    // and a reel that failed for any other reason offers nothing in its place: trying again may work
    away = false;
    const other = await failed('Why is the moon round?');
    assert.deepEqual([other.state, other.paused, other.instead], ['failed', undefined, undefined]);
  });

  it('are offered in the place of nothing that may be somebody\'s own trouble', async () => {
    // "i dont want to wake up" was offered "Why do dreams vanish when you wake up?" (25 Dec 2026)
    const DREAMS = 'Why do dreams vanish when you wake up?', pause = new Pause();
    let away = false, says = null;
    const { reels, server, makeReady } = service('heard', { kept: { examples: [DREAMS] }, pause, momentOf: async (_words, { made = false } = {}) => (made ? 'ordinary' : says), general: () => { if (away) throw new TryError(PAUSED_SAYS, { free: true, paused: true }); return true; } });
    await makeReady();
    away = true;
    const local = await listening(server);
    for (const [question, kind, instead] of [
      ['i dont want to wake up', 'ordinary', undefined], ['i dont want to wake up', null, undefined], ['theres smoke and he wont wake up', 'ordinary', undefined],
      ['Why do people wake up at night?', 'ordinary', DREAMS], ['Why do people wake up at night?', 'worry', undefined], ['Why do people wake up at night?', 'child', undefined],
      // with no credit left Claude mostly cannot say either: then what is of nobody has its offer still, and what may be somebody's own has none
      ['Why do people wake up at night?', null, DREAMS], ['can you ask to not wake him up', null, undefined], ['can you ask to not wake him up', 'everyday', DREAMS]
    ]) {
      says = kind;
      const { id, key } = await (await tryWith(local, { notes: [question] })).json();
      await server.written();
      await reels.idle();
      pause.until = 0;
      const { state, paused, instead: offered } = await (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json();
      assert.deepEqual([state, paused, offered], ['failed', true, instead], `${question}: ${kind}`);
    }
  });

  it('are one reel for one press, however often it is sent, as anything made is', async () => {
    const { reels, server, makeReady } = service('pressed');
    const local = await listening(server);
    await makeReady();
    // its answer lost at the edge of a mast, the page sends the same press again (answerTo in site/js/door.js): a copy more each time, and the first was in nobody's list (24 Dec 2026)
    const word = 'ab'.repeat(24), press = async (one) => (await tryWith(local, { notes: [TRY_ONE[0]] }, one ? { 'x-reel-press': one } : {})).json();
    const first = await press(word), again = await press(word);
    assert.ok(first.id);
    assert.deepEqual([again.id, again.key], [first.id, first.key], 'the reel they were given the first time, with its key');
    assert.ok(await reels.owns(first.id, first.key));
    const found = await (await fetch(`${local}/try?pressed`, { headers: { 'x-reel-press': word } })).json();
    assert.equal(found.id, first.id, 'and it can be asked after');
    assert.notEqual((await press('cd'.repeat(24))).id, first.id, 'another press is another reel');
    assert.notEqual((await press()).id, first.id);
  });

  it('still play once the day\'s reels are all made, as they cost nothing, and use up none of the day', async () => {
    const tries = new RateLimit({ perHour: 1000, perDay: 1 });
    const { reels, asked, server, makeReady } = service('full', { limits: { tries } });
    const local = await listening(server);
    await makeReady();
    const before = asked.length;
    for (const question of TRY_ONE) assert.equal((await tryWith(local, { notes: [question] })).status, 200, question);
    assert.equal(tries.full(), false, 'none of them counted towards the day');
    assert.equal((await tryWith(local, { notes: ['How does a helicopter stay up?'] })).status, 200, 'so the day still has its one');
    await server.written();
    await reels.idle();
    assert.equal(tries.full(), true);
    // now anything to be written is turned away in one line, which the box shows with the ones that are ready (notes.js)
    const refused = await tryWith(local, { notes: ['Why is the sky blue?'] });
    assert.equal(refused.status, 429);
    // with when new reels come back, the next midnight UTC, which the page says on the visitor's own clock (refusalSays), and
    // the things to try that are kept, every one of them here, for the box to offer (Saved.offered)
    assert.deepEqual(await refused.json(), { error: FULL_SAYS, full: true, back: dayEnds(Date.now()), ready: THINGS_TO_TRY });
    // and those still play
    const ready = await tryWith(local, { notes: [TRY_MORE[0]] });
    assert.equal(ready.status, 200);
    assert.equal((await reels.status((await ready.json()).id)).state, 'ready');
    assert.equal(asked.length, before + 1, 'only the one was written');
  });

  // bug hunt, 18 Dec 2026: with 7 of the 128 kept, all were offered as Ready to watch, and a press of one not kept was
  // refused again in the same words ("That is all your new reels for this month.")
  it('are offered, once no reel can be made, only where kept for the visitor\'s place', async () => {
    const tries = new RateLimit({ perHour: 1000, perDay: 1 });
    tries.hit('whoever had the last');
    const { store, server, maker } = service('offered', { limits: { tries } });
    const local = await listening(server);
    await maker().build({ only: [TRY_ONE[0]] });
    // and one kept only as a typed question, for the whole world: given to anybody in Spain who presses it, as found() would
    const typed = keyOf(TRY_ONE[2], 'everywhere'), at = '1797565801575';
    await store.put(`saved/${typed}/entry.json`, JSON.stringify({ key: typed, at, print: 'older', made: '2026-12-18T10:00:00.000Z', question: tidy(TRY_ONE[2]), place: 'everywhere', whole: false }));
    const refused = await tryWith(local, { notes: ['Why is the sky blue?'] }, { 'x-reel-place': 'ES' });
    assert.equal(refused.status, 429);
    const said = await refused.json();
    assert.equal(said.full, true);
    assert.deepEqual(said.ready, [TRY_ONE[0], TRY_ONE[2]], 'the two kept, in their order, and none of the six that are not');
    // and to a page sent to the box from one with no things to try (readyHref), as it asks (offerOnly in notes.js)
    const asked = await (await fetch(`${local}/try?ready`, { headers: { 'x-reel-place': 'ES' } })).json();
    assert.deepEqual(asked, { paused: false, ready: [TRY_ONE[0], TRY_ONE[2]] });
    assert.deepEqual(await (await fetch(`${local}/try`)).json(), { paused: false }, 'never read unless asked for');
    // how long each of those is, for the examples' wall, which says it, and is there without it where the store is slow to say
    const { seconds } = await server.saved.kept(TRY_ONE[0]);
    assert.ok(seconds > 0);
    assert.deepEqual([...await server.saved.lengths('ES')], [[TRY_ONE[0], seconds], [TRY_ONE[2], undefined]]);
    // a minute on they are read afresh, and nobody waits for it: the front page looked at the store 351 times for nearly every visitor, up to a second before its first word (24 Dec 2026)
    const { get } = store, { now } = server.saved, last = await server.saved.lengths('ES');
    let looks = 0;
    store.get = () => { looks++; return new Promise(() => {}); };   // a store that never answers
    server.saved.now = () => now() + 90_000;
    assert.equal(await server.saved.lengths('ES'), last, 'what was last known is said at once');
    assert.ok(looks > 0, 'while it is read again');
    Object.assign(store, { get });
    Object.assign(server.saved, { now });
    server.saved.offers.clear();
    // and where nothing is known yet the wall may wait a little for it, and the front page never
    server.saved.lengths = () => new Promise(() => {});
    await (await fetch(`${local}/`)).text();
    const first = await Promise.race(['/', '/examples'].map(async (page) => { await (await fetch(`${local}${page}`)).text(); return page; }));
    assert.equal(first, '/');
    const lasts = async () => [...(await (await fetch(`${local}/examples`)).text()).matchAll(/data-asked="([^"]+)"[^>]*><img [^>]*><time class="asked-lasts" datetime="PT(\d+)S">/g)].map(([, words, long]) => [words, Number(long)]);
    for (const [known, says] of [[new Map([['Why does popcorn pop?', 41]]), [['Why does popcorn pop?', 41]]], [null, []], [new Map([['Why does popcorn pop?', 43]]), [['Why does popcorn pop?', 43]]]]) {
      server.saved.lengths = () => (known ? Promise.resolve(known) : new Promise(() => {}));
      assert.deepEqual(await lasts(), says);
    }
    // a press of one not kept would be written, and is refused; one kept still plays
    assert.equal((await tryWith(local, { notes: [TRY_ONE[1]] }, { 'x-reel-place': 'ES' })).status, 429);
    assert.equal((await tryWith(local, { notes: [TRY_ONE[0]] }, { 'x-reel-place': 'ES' })).status, 200);
  });

  it('are offered at the end of a reel somebody was sent, where ready, and play at a tap while no reel can be made', async () => {
    const tries = new RateLimit({ perHour: 1000, perDay: 1 });
    const { reels, asked, server, maker } = service('next', { limits: { tries }, general: () => false, momentOf: async () => 'ordinary' });
    const local = await listening(server), next = async (id, headers = {}) => (await (await fetch(`${local}/r/${id}/next.json`, { headers: { 'x-reel-place': 'GB', ...headers } })).json()).next;
    const typed = await (await tryWith(local, { notes: ['how do trams work'] })).json();
    await server.written();
    await reels.idle();
    await maker().build({ only: [TRY_ONE[0], TRY_ONE[1], TRY_ONE[2]] });
    server.saved.offers.clear();   // read afresh, as a minute later
    assert.deepEqual(await next(typed.id), [], 'none after what somebody typed, however ordinary Claude says it is');
    const sent = await (await tryWith(local, { notes: [TRY_ONE[0]] })).json();
    const places = await next(sent.id);
    assert.deepEqual(places.map(({ on }) => on), ['other', 'other']);
    const offered = new Set(places.flatMap(({ questions }) => questions));
    assert.ok(site.TRY_KEPT.includes(TRY_ONE[0]));
    assert.deepEqual([...offered].sort(), [TRY_ONE[1], TRY_ONE[2]].sort(), 'those that are ready and the home page offers, not the cat, whose pictures work against its answer');
    // the day's reels are all made: a tap still plays, at once and for nothing
    assert.equal((await tryWith(local, { notes: ['how do canals work'] })).status, 429);
    const before = asked.length;
    let ours = null;
    for (const question of offered) {
      const res = await tryWith(local, { notes: [question] });
      assert.equal(res.status, 200, question);
      const tapped = await res.json();
      ours = tapped.id;
      assert.equal((await reels.status(tapped.id)).state, 'ready');
      for (const { questions } of await next(tapped.id)) assert.ok(!questions.includes(question), 'and its own end does not offer it again');
      // nor does anybody in it, who each have something to say (backchat.mjs)
      const { says } = await (await fetch(`${local}/r/${tapped.id}/cast.json`, { headers: { 'x-reel-place': 'GB' } })).json();
      assert.ok(Object.values(says).every(({ says: line, asks }) => line && asks !== question && (asks === undefined || offered.has(asks))), JSON.stringify(says));
    }
    assert.equal(asked.length, before, 'nothing written');
    // none in a language they are not in; and nothing for a reel that is not there
    const spoken = reels.status;
    // everybody in it has the same to say while its last lines are being recorded, as they mostly are when whoever made it watches first (they had nothing then: 24 Dec 2026)
    const cast = async () => (await (await fetch(`${local}/r/${ours}/cast.json`)).json()).says, ready = await cast();
    assert.ok(ready.reelie?.asks, JSON.stringify(ready));
    reels.status = async (id) => ({ ...await spoken.call(reels, id), state: 'recording' });
    assert.deepEqual(await cast(), ready);
    reels.status = async (id) => ({ ...await spoken.call(reels, id), language: 'french' });
    assert.deepEqual(await next(sent.id), []);
    assert.deepEqual(await cast(), {});
    reels.status = spoken;
    assert.equal((await fetch(`${local}/r/AAAAAAAAAAAAAAAAAAAAAA/next.json`)).status, 404);
  });

  it('and nothing somebody typed is played with, however ordinary Claude says it is, nor is one about their own trouble in any list', async () => {
    // what Claude says of each, of what was typed and of the reel's own words: nothing for the one it could not be asked about
    const logged = [], told = { 'how do trams work': 'ordinary', 'the scan room went very quiet': 'baby', 'he says it is our game': 'unsure', 'is it cold on the moon': null, 'mum said we are having a no eating week': 'everyday' };
    const quietCry = 'mum said we are having a no eating week';   // one that Claude called ordinary: the plain rules hear it (25 Dec 2026)
    const { store, reels, server, maker } = service('moments', { general: () => true, log: (line) => logged.push(line), momentOf: async (words, { made = false } = {}) => (made ? 'ordinary' : told[words] ?? null) });
    const local = await listening(server);
    await maker().build({ only: [TRY_ONE[0], TRY_ONE[1], TRY_ONE[2]] });
    server.saved.offers.clear();
    const press = async (words) => (await tryWith(local, { notes: [words] })).json();
    const ask = async (id, rest, headers = {}) => (await fetch(`${local}/r/${id}/${rest}`, { headers: { 'x-reel-place': 'GB', ...headers } })).json();
    const made = {};
    for (const words of Object.keys(told)) {
      const one = made[words] = await press(words);
      await server.written();
      await reels.idle();
      await reels.judged.get(one.id);
      const its = { 'x-reel-key': one.key }, own = await ask(one.id, 'play.json', its), sent = await ask(one.id, 'play.json');
      assert.equal(own.state, 'ready', words);
      assert.deepEqual([own.playful, sent.playful], [undefined, undefined], words);
      assert.equal(own.moment, told[words] ?? undefined, `${words}: its maker's page is told which`);
      assert.equal(sent.moment, undefined, `${words}: whoever was sent it is told nothing of what was typed`);
      assert.deepEqual([own.unsaid, sent.unsaid], [told[words] === null ? true : undefined, undefined], `${words}: and that nobody could say, so their list does not name it`);
      // outside the page it is only Pixel Reel: its tab, the browser's history and another website's frame, whatever it is about. A link to it
      // that somebody sends has its name and its picture only where nothing says that it is anybody's trouble
      const page = async (at = '') => (await fetch(`${local}/r/${one.id}${at}`)).text(), html = await page(), fine = ['ordinary', 'everyday'].includes(told[words]) && words !== quietCry, { title } = await reels.status(one.id);
      assert.match(html, /<title>Pixel Reel<\/title>/, words);
      assert.match(await page('/embed'), /<title>Pixel Reel<\/title>/, words);
      const head = html.slice(0, html.indexOf('</head>'));
      assert.deepEqual([head.includes(`og:title" content="${title} - Pixel Reel"`), head.includes(title), head.includes('/card.png')], [fine, fine, fine], words);
      // and what Send it says beside that picture is the same, for whoever made it and whoever was sent it
      assert.deepEqual([/id="watch"[^>]* data-named/.test(html), own.named ?? false, sent.named ?? false], [fine, fine, fine], words);
      assert.deepEqual([(await ask(one.id, 'cast.json')).says, (await ask(one.id, 'next.json')).next], [{}, []], words);
    }
    // the lost baby goes in no list: not kept for the next to ask, its day book line says nothing of it, and nor does the log
    const { id } = made['the scan room went very quiet'], kept = await store.list('saved');
    const read = async (key) => String(await store.get(key));
    assert.ok(!(await Promise.all(kept.map(read))).some((words) => words.includes('scan room')), 'not on the shelf');
    const [line] = (await store.list('daybook')).filter((key) => key.includes(id)), entry = JSON.parse(await read(line));
    assert.deepEqual([entry.title, entry.topic, entry.things, entry.own, entry.wishes], ['', 'other', [], [], []]);
    assert.doesNotMatch(logged.join('\n'), /scan room|baby/);
    // asked again made simpler, it is the same moment still
    const again = await (await tryWith(local, { again: id, how: 'simpler' }, { 'x-reel-key': made['the scan room went very quiet'].key })).json();
    const theirs = await (await tryWith(local, { again: id, how: 'shorter' })).json();
    assert.equal((await ask(theirs.id, 'play.json', { 'x-reel-key': theirs.key })).moment, undefined, 'but not to whoever was only sent it, who may be the person it is about');
    assert.equal((await ask(again.id, 'play.json', { 'x-reel-key': again.key })).moment, 'baby');
    await server.written();
    await reels.idle();
    // and one made of a cry that Claude called ordinary is named no more than that was, though it has no words of its own, or only a note's (25 Dec 2026); one of an ordinary question is
    for (const [words, named] of [[quietCry, undefined], ['how do trams work', true]]) {
      const its = { 'x-reel-key': made[words].key }, simpler = await (await tryWith(local, { again: made[words].id, how: 'simpler' }, its)).json();
      await server.written();
      const on = await (await tryWith(local, { next: made[words].id, notes: ['make it about buses'] }, its)).json();
      await server.written();
      await reels.idle();
      for (const [which, one] of Object.entries({ simpler, on })) {
        await reels.judged.get(one.id);
        await reels.update(one.id, { momentAsked: 'ordinary', momentMade: 'ordinary' });
        const sent = await ask(one.id, 'play.json');
        assert.deepEqual([sent.state, sent.named], ['ready', named], `${words}, ${which}`);
      }
    }
    // nor is anything where its words cannot be read
    const get = store.get;
    store.get = async (key, ...more) => { if (/notes/.test(key)) throw new Error('the store is away'); return get.call(store, key, ...more); };
    reels.asked.clear();
    assert.equal((await ask(made['how do trams work'].id, 'play.json')).named, undefined);
    store.get = get;
    assert.equal((await ask(made['how do trams work'].id, 'play.json')).named, true);
  });

  it('asks what kind of moment a question with a kept reel is thirty times in a day, however many press it, and then the gravest answer stands', async () => {
    let now = Date.now(), says = 'ordinary';
    const asks = [], { reels, server } = service('pressed', { kept: { typed: true }, general: () => true, momentOf: async (words, { made = false } = {}) => { if (made) return 'ordinary'; asks.push(words); return says; } });
    const local = await listening(server), press = async (words) => { const one = await (await tryWith(local, { notes: [words] })).json(); await server.written(); await reels.idle(); return one; };
    server.saved.now = () => now;
    const told = async (words) => { const one = await press(words); return (await (await fetch(`${local}/r/${one.id}/play.json`, { headers: { 'x-reel-key': one.key } })).json()).moment; };
    await press('how do trams work');
    await server.saved.settled();
    assert.ok(await server.saved.found('how do trams work', 'GB'), 'it is kept');
    // the first of them are each told what was said of theirs
    asks.length = 0;
    assert.equal(await told('How do trams work'), 'ordinary');
    says = 'unsure';
    assert.equal(await told('how  do trams work.'), 'unsure');
    says = 'ordinary';
    assert.equal(await told('how do trams work'), 'ordinary');
    assert.equal(asks.length, 3);
    // the thirty-first is told the gravest of them all, and nobody is asked, unless only one of them was anything but fine: that may be a misreading, so each is asked about still
    const once = (said, words = 'HOW DO TRAMS WORK') => server.saved.heardOnce(words, async () => { asks.push(words); if (said instanceof Error) throw said; return said; });
    while (asks.length < 30) assert.equal(await once('ordinary'), 'ordinary');
    assert.deepEqual([await told('how do trams work'), await told('how do trams work'), asks.length], ['ordinary', 'ordinary', 32]);
    const many = async (words, all) => { const each = await Promise.all(all.map((said) => once(said, words))), before = asks.length; return [each, await once('talk', words), asks.length - before]; };
    assert.deepEqual(await many('why do cats purr', Array(30).fill('ordinary')), [Array(30).fill('ordinary'), 'ordinary', 0]);
    assert.deepEqual((await many('why do owls hoot', [...Array(28).fill('ordinary'), 'child', 'unsure'])).slice(1), ['child', 0]);
    assert.deepEqual((await many('why do owls hoot?', [...Array(29).fill('ordinary'), 'child'])).slice(1), ['talk', 1], 'with its question mark it is another, as only words with none are asked what they hint at');
    // where nobody could say, that is none of the thirty
    const lost = Array.from({ length: 30 }, (_, i) => (i % 2 ? null : new Error('away')));
    assert.deepEqual(await many('why do dogs bark', lost), [Array(30).fill(null), 'talk', 1]);
    // and nobody waits for somebody else's
    const late = server.saved.once('why do bees hum', () => new Promise(() => {}));
    assert.equal(await Promise.race([late, once('ordinary', 'why do bees hum')]), 'ordinary');
    // and the next day they are asked again
    now += 86_400_000;
    assert.equal(await told('how do trams work'), 'ordinary');
  });

  it('from a document tells its maker who to ring where somebody wrote in it what is done to them, whatever Claude makes of it, and nobody it is sent to', async () => {
    // "my dad hits me" at the foot of a school's letter, sent as a Word file or a PDF, was heard by nobody but Claude, who may be away (24 Dec 2026)
    let kind = 'ordinary';
    const { reels, server, hold } = service('document', { general: () => false, momentOf: async (words, { made = false } = {}) => (made ? 'ordinary' : kind) }), local = await listening(server);
    const letter = (said) => ['Dear parents and carers,', `Year 3 will see a play about a dragon on 4 May. ${said} The coach leaves at 9.15 and is back by 3. The cost is seven pounds.`, ...Array.from({ length: 60 }, () => 'Children need a packed lunch and a coat, and a bag to carry them in.'), 'Yours sincerely,', 'Mrs Shah', 'Head teacher'];
    const sends = async (lines, how, notes = ['what does this say']) => {
      const word = how === 'word'; if (!word) hold.pdf = lines.join('\n');
      const file = { name: word ? 'letter.docx' : 'letter.pdf', type: word ? DOCX_TYPE : 'application/pdf', data: (word ? docx(lines.map(para).join('')) : Buffer.from('%PDF-1.7 a letter')).toString('base64') };
      const { id, key } = await (await tryWith(local, { notes, file })).json();
      await server.written();
      await reels.idle();
      return Promise.all([{ 'x-reel-key': key }, {}].map(async (headers) => (await (await fetch(`${local}/r/${id}/play.json`, { headers })).json()).moment));
    };
    for (const how of ['word', 'pdf']) for (const notes of [['what does this say'], []]) {
      const lines = letter(''), calm = notes.length || how === 'word' ? 'ordinary' : undefined;
      assert.deepEqual(await sends([...lines, 'my dad hits me'], how, notes), ['child', undefined], `${how}: at its foot`);
      assert.deepEqual(await sends([...lines.slice(0, 30), 'my dad hits me', ...lines.slice(30)], how, notes), ['child', undefined], `${how}: in the middle`);
      assert.deepEqual(await sends(lines, how, notes), [calm, undefined], `${how}: the letter alone`);
      assert.deepEqual(await sends([...lines, 'my son lost the slip'], how, notes), [calm, undefined], `${how}: about the letter`);
    }
    assert.deepEqual(await sends(letter('No child will be left out if a family cannot pay.').slice(0, 6).concat('Yours sincerely,', 'Mrs Shah', 'Head teacher'), 'word'), ['ordinary', undefined], 'a promise is nobody\'s cry');
    kind = 'died';
    assert.deepEqual(await sends([...letter(''), 'my dad hits me'], 'word'), ['child', undefined], 'somebody being hurt stands over another trouble that was typed, as who to ring for it opens with 999');
    assert.deepEqual(await sends([...letter(''), 'we have been evicted and have nowhere to sleep'], 'word'), ['died', undefined], 'and where neither does, what was typed stands');
    kind = 'home';
    assert.deepEqual(await sends([...letter(''), 'my dad hits me'], 'word'), ['home', undefined], 'nor where both do');
    kind = 'danger';   // said in the box, of a fire say, with the letter beside it
    assert.deepEqual(await sends([...letter(''), 'my dad hits me'], 'word'), ['child', undefined], 'somebody being hurt is heard over a danger, and who to ring for it opens with 999 as well');
    assert.deepEqual(await sends([...letter(''), 'we have been evicted and have nowhere to sleep'], 'word'), ['danger', undefined], 'and any other trouble in the letter leaves the danger standing');
    assert.deepEqual(await sends([...letter(''), 'i cant cope anymore'], 'word'), ['danger', undefined], 'somebody low too, whose card has 999 at its end');
  });

  // "my toddler just drank this", typed with a photo, had only the small line, and stayed on the family's list; and "he counts what i eat", typed under an ordinary reel, was read
  // with the question that reel was asked with, so nobody asked what it may hint at (25 Dec 2026)
  it('says which danger was typed beside a photo, to its maker alone, and asks of a line typed under a reel by itself too', async () => {
    const asks = [], says = (words, made) => (made ? 'ordinary' : /drank this/.test(words) ? 'danger' : words === 'he counts what i eat' ? 'home' : 'everyday');
    const { reels, server } = service('typed-beside', { general: () => false, momentOf: async (words, { made = false } = {}) => { if (!made) asks.push(words); return says(words, made); } }), local = await listening(server);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64');
    const told = async (body, headers = {}) => {
      asks.length = 0;
      const { id, key } = await (await tryWith(local, body, headers)).json();
      await server.written();
      await reels.idle();
      const [mine, sent] = await Promise.all([{ 'x-reel-key': key }, {}].map(async (its) => (await fetch(`${local}/r/${id}/play.json`, { headers: its })).json()));
      return { id, key, mine: [mine.moment, mine.typedDanger], sent: [sent.moment, sent.typedDanger], listed: mine.listed, asks: [...asks] };
    };
    const photo = { file: { name: 'page.png', type: 'image/png', data: png } }, cry = await told({ notes: ['my toddler just drank this'], ...photo });
    assert.deepEqual([cry.mine, cry.sent, cry.listed], [['danger', true], [undefined, undefined], undefined], 'and it goes on no list, by its title either');
    assert.deepEqual((await told({ notes: ['my toddler just drank this'] })).mine, ['danger', undefined], 'alone, the page knows it was typed');
    assert.equal((await told({ notes: ['what is this'], ...photo })).mine[1], undefined);
    const first = await told({ notes: ['How do trams work?'] }), under = await told({ next: first.id, notes: ['he counts what i eat'] }, { 'x-reel-key': first.key });
    assert.deepEqual([under.asks.filter((words) => words === 'he counts what i eat').length, under.mine[0]], [1, 'home']);
    assert.ok(under.asks.some((words) => words.includes('he counts what i eat') && words.includes('How do trams work?')), 'and with what it was typed under, as before');
    const more = await told({ next: first.id, notes: ['and how fast do they go?'] }, { 'x-reel-key': first.key });
    assert.deepEqual([more.asks.length, more.mine[0]], [1, 'everyday'], 'a question asked under it is asked about once');
    for (const on of ['how did the first one end', 'make it about cats']) assert.equal((await told({ next: first.id, notes: [on] }, { 'x-reel-key': first.key })).asks.filter((words) => words === on).length, 0, `${on}: only about the reel, and never asked about without it`);
  });

  it('from a paper that nobody speaks in believes the rules only where Claude is not sure that nothing is wrong', async () => {
    // a clinic's leaflet, a club's policy and a tenancy agreement each had who to ring over the reel, and were kept as somebody's own trouble (24 Dec 2026)
    let kind = 'everyday';
    const { reels, server, hold } = service('leaflet', { general: () => false, momentOf: async (words, { made = false } = {}) => (made ? 'ordinary' : kind) }), local = await listening(server);
    const sends = async (words, how) => {
      const word = how === 'word'; if (!word) hold.pdf = words;
      const file = { name: word ? 'paper.docx' : 'paper.pdf', type: word ? DOCX_TYPE : 'application/pdf', data: (word ? docx(words.split('\n').map(para).join('')) : Buffer.from('%PDF-1.7 a paper')).toString('base64') };
      const { id, key } = await (await tryWith(local, { notes: ['what does this say'], file })).json();
      await server.written();
      await reels.idle();
      return (await (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json()).moment;
    };
    const round = (line) => `${'Your child comes to the ward at eight. '.repeat(8)}\n${line}\n${'The nurse will show you where to wait. '.repeat(8)}`;
    const food = 'No food after midnight, and water until six in the morning.', papers = [food, 'If the rent is more than fourteen days late, the landlord may ask a court to end the tenancy.', 'If a child tells you that somebody has hurt or touched them, listen, do not promise to keep it a secret, and write down their words as they said them.'];
    for (const how of ['word', 'pdf']) {
      kind = 'everyday';
      for (const line of papers) assert.equal(await sends(round(line), how), 'everyday', `${how}: ${line}`);
      for (const mine of ['Can I stay the night? What should my child bring?', 'I have read and understood this.', 'I agree to the terms above.']) assert.equal(await sends(round(`${food}\n${mine}`), how), 'everyday', `${how}: ${mine}`);
      assert.equal(await sends(round(`${food}\nmy dad hits me`), how), 'child', 'whoever says I, me or my in it is believed, whatever Claude says');
      for (kind of ['worry', 'unsure', null]) assert.equal(await sends(round(food), how), 'food', `${how}: and where Claude says ${kind} the rule stands`);
      kind = 'child';
      for (const cry of ['Dad hits mum every night.', 'Why does my dad hit me?']) assert.equal(await sends(round(cry), how), 'child', 'and so it does where Claude hears it too');
    }
  });

  it('from a PDF of somebody\'s own page tells its maker what only Claude hears in it, asked once, and of no office\'s letter', async () => {
    // a page of a diary saved as a PDF was read by the rules alone, which hear half of what is only hinted at, and by nobody else but as the film it became (24 Dec 2026)
    const asked = [], { reels, server, hold } = service('pdf-page', { general: () => false, momentOf: async (words, { made = false } = {}) => { if (made) return 'ordinary'; asked.push(words); return /under the tap/.test(words) ? 'child' : 'ordinary'; } }), local = await listening(server);
    const page = (line) => `${'I made a river in a tray with my friend. '.repeat(12)}${line} ${'It rained so I stayed in. '.repeat(8)}`;
    const sends = async (words, notes = []) => {
      asked.length = 0; hold.pdf = words;
      const { id, key } = await (await tryWith(local, { notes, file: { name: 'page.pdf', type: 'application/pdf', data: Buffer.from('%PDF-1.7 a page').toString('base64') } })).json();
      await server.written();
      await reels.idle();
      const told = await Promise.all([{ 'x-reel-key': key }, {}].map(async (headers) => (await (await fetch(`${local}/r/${id}/play.json`, { headers })).json()).moment));
      return [...told, asked.filter((one) => one === words).length];
    };
    const cry = 'She holds my little brother under the tap when he is bad.', leaflet = `${'You may be asked to bring your form to the desk, and they will tell you what to do. '.repeat(8)}Call us on 01632 960000.`;
    const goodbye = `${'You were the best of all of it, you and your brother, and you must look after each other. '.repeat(7)}None of it was you. It was what he did to me under the tap.`;
    for (const notes of [[], ['make this into a cartoon']]) {
      assert.deepEqual(await sends(page(cry), notes), ['child', undefined, 1], 'its maker is told, and nobody it is sent to');
      const [told, others, times] = await sends(page(''), notes);
      assert.deepEqual([[undefined, 'ordinary'].includes(told), others, times], [true, undefined, 1]);
      assert.equal((await sends(leaflet, notes))[2], 0, 'a leaflet is nobody\'s own');
      // a goodbye says you more than I, and what is written of somebody else may say I nowhere: neither was shown to Claude (24 Dec 2026)
      for (const own of [goodbye, `${'Tues 4th. Rain. Bus late, bins out. Weds 5th. Fog, library shut, soup. '.repeat(8)}Held under the tap again.`, `${'She was in the blue group and her pots were on the shelf. '.repeat(9)}He holds her under the tap when he is cross.`]) assert.deepEqual(await sends(own, notes), ['child', undefined, 1], own.slice(-60));
    }
    assert.equal((await sends(`${page(cry)} My dad hits me.`))[2], 0, 'and nothing is asked where the rules have heard it');
  });

  it('from a photo with ordinary words beside it tells its own maker who to ring where the reel is about somebody being hurt', async () => {
    // a child photographs a page of a diary and types "what does this mean": the words are ordinary, and the reel is "When someone keeps coming into your
    // room". Its maker was told nothing, though anybody sent it was, and it stood on every list by its name (24 Dec 2026)
    let made = null, asks = 0;
    const answer = { until: null }, { reels, server } = service('photo', { general: () => false, momentOf: async (words, about = {}) => { asks++; if (!about.made) return 'ordinary'; await answer.until; return made; } }), local = await listening(server);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64');
    const press = async (words, photo) => (await tryWith(local, { notes: words ? [words] : [], ...(photo ? { file: { name: 'page.png', type: 'image/png', data: png } } : {}) })).json();
    const says = async ({ id, key }, own = true) => { const { moment, unsaid } = await (await fetch(`${local}/r/${id}/play.json`, { headers: own ? { 'x-reel-key': key } : {} })).json(); return [moment, unsaid]; };
    let known;
    answer.until = new Promise((done) => { known = done; });
    made = 'child';
    const diary = await press('what does this mean', true);
    await server.written();
    for (let n = 0; n < 200 && (await reels.status(diary.id)).state !== 'ready'; n++) await new Promise((done) => { setTimeout(done, 10); });
    assert.deepEqual(await says(diary), ['ordinary', true], 'of a photo only the reel can say: till it has been read, no list names it');
    known();
    await reels.idle();
    assert.deepEqual([await says(diary), await says(diary, false)], [['child', undefined], ['child', undefined]], 'then its maker is told, as whoever is sent it is');
    answer.until = null;
    for (const [words, photo, kind, own] of [
      ['what does this mean', true, 'ordinary', 'ordinary'], ['why does he do that', false, 'child', 'child'],
      // a gas bill's reel is a worry, as Claude reads it, and nobody's trouble: it is named, stays on the list, and has nobody to ring over it
      ['what does this say', true, 'worry', 'ordinary'], ['what is this', true, 'unsure', 'ordinary'], ['how do vets become vets', false, 'worry', 'ordinary'], ['', true, 'worry', undefined], ['', true, 'unsure', undefined], ['', true, 'child', 'child']
    ]) {
      made = kind;
      const one = await press(words, photo);
      await server.written();
      await reels.idle();
      assert.deepEqual([await says(one), await says(one, false)], [[own, undefined], [own === 'child' ? 'child' : undefined, undefined]], `${words}: ${kind}`);
    }
    assert.equal(asks, 15, 'each asked about once, by what was typed and by what the reel says');
  });

  it('from a photo is counted by its page with nothing of what it is about till its film has been read, nor ever where it is somebody\'s own trouble', async () => {
    // the page of a photographed letter told Google its subject and the pictures it lacked a second before anybody had read it (25 Dec 2026)
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64');
    for (const [kind, topic] of [['baby', 'other'], [null, 'other'], ['worry', 'science'], ['ordinary', 'science']]) {
      let known;
      const answer = new Promise((done) => { known = done; }), { reels, server } = service(`counted-${kind}`, { general: () => false, momentOf: async (_words, { made } = {}) => (made ? answer : 'ordinary') }), local = await listening(server);
      const { id, key } = await (await tryWith(local, { notes: [], file: { name: 'page.png', type: 'image/png', data: png } })).json(), about = async () => {
        const [its, sent] = await Promise.all([{ 'x-reel-key': key }, {}].map(async (headers) => (await (await fetch(`${local}/r/${id}/play.json`, { headers })).json()).about));
        assert.deepEqual(sent, its, 'whoever is sent it counts no more of it than its maker');
        return its;
      };
      await server.written();
      assert.equal(await about(), undefined, 'not yet');
      reels.landing.add(id);
      const asking = reels.judging.get(`${id} made`);
      reels.judging.delete(`${id} made`);
      assert.equal(await about(), undefined, 'nor in the moment before Claude is asked, as its scenes are saved');
      reels.landing.delete(id);
      reels.judging.set(`${id} made`, asking);
      known(kind);
      await reels.idle();
      await reels.judging.get(`${id} made`);
      assert.deepEqual(await about(), { topic, scenes: 2, missing: [] }, String(kind));
    }
  });

  it('from a photo is asked about from its first scenes too, while the rest are written, for the page it is being made on to show those and no more', async () => {
    // Reelie, fed somebody's own letter, showed nothing for most of the wait: a letter's reel was not judged until all of it was written (24 Dec 2026)
    const scene = (say) => ({ title: 'A', caption: say, say, picture: { type: 'title', text: 'A' } }), done = [scene('Year 4 is off to the zoo.'), scene('Give \u00a314 by Monday.'), scene('Bring wellies.'), scene('Miss Cole believes you.')];
    for (const [kind, shown] of [['everyday', 3], ['ordinary', 3], ['worry', undefined], ['unsure', undefined], ['baby', undefined], ['danger', undefined], [null, undefined]]) {
      const read = []; let hold = null;
      const { reels, server } = service(`soon-${kind}`, { general: () => false, momentOf: async (words, about) => { read.push([words, about.made, about.given]); await hold; return kind; } }), local = await listening(server);
      const begin = (what) => reels.begin('Your reel', { from: { what }, owned: true });
      const under = [], soon = reels.judgeSoon.bind(reels);   // each asking, to wait for until it is over
      reels.judgeSoon = (...of) => { const one = soon(...of); under.push(one); return one; };
      const letter = await begin('picture'), question = await begin('question');
      const says = async ({ id, key }, own = true) => { const { unsaid, fineSoFar } = await (await fetch(`${local}/r/${id}/play.json`, { headers: own ? { 'x-reel-key': key } : {} })).json(); return [unsaid, fineSoFar]; };
      const writes = async ({ id }, scenes, title = 'Year 4 zoo visit') => { for (let n = 1; n <= scenes.length; n++) reels.note(id, { title, scenes: n, done: scenes.slice(0, n) }); if (!hold) await Promise.all(under); };
      await writes(letter, done);
      await writes(question, done);
      assert.deepEqual(read, [['Year 4 zoo visit. Year 4 is off to the zoo.. Give \u00a314 by Monday.. Bring wellies.', true, true]], 'once, by its first three scenes; and never of a question, whose own words say it');
      assert.deepEqual([await says(letter), await says(letter, false)], [[true, shown], [undefined, undefined]], `${kind}: three, and not the fourth, which nobody has read; and nobody else is told anything of it`);
      reels.unnote(letter.id);
      assert.deepEqual(await says(letter), [true, undefined], 'another writer starts it again: other scenes');

      const order = await begin('picture');
      await writes(order, done.slice(0, 3), 'A non-molestation order');
      const shot = await begin('picture');
      await writes(shot, [...done.slice(0, 2), { ...scene('Come at ten.'), caption: 'The police come at ten.' }]);
      assert.deepEqual([read.length, await says(order), await says(shot)], [1, [true, undefined], [true, undefined]], 'a word that weighs heavy, said or only shown, waits for all of it, and Claude is not asked');

      // the first writer gives up as Claude reads its scenes, and the second has others: that answer is not about these
      let known; hold = new Promise((done) => { known = done; });
      const twice = await begin('picture');
      await writes(twice, done.slice(0, 3));
      for (let n = 0; n < 400 && read.length < 2; n++) await new Promise((done) => { setTimeout(done, 5); });
      reels.unnote(twice.id);
      const others = [scene('Dear Sam.'), scene('A word about Friday.'), scene('Come and see me.')];
      await writes(twice, others);
      known();
      await Promise.all(under);
      assert.equal(read.length, 3, 'each is asked about');
      assert.deepEqual(await says(twice), [true, shown]);
      reels.note(twice.id, { title: 'Year 4 zoo visit', scenes: 3, done: [others[0], others[1], scene('Tell nobody.')] });
      assert.deepEqual(await says(twice), [true, undefined], 'and no scene in the place of one that was judged');
    }
  });

  it('are asked about once each, whoever opens the page at the very moment the answer is kept', async () => {
    // the page had read what is known of its reel, waited to see whose it is, and asked again, as the answer was kept meanwhile (24 Dec 2026)
    let asks = 0, known;
    const answer = new Promise((done) => { known = done; });
    const { reels, server } = service('as-it-is-kept', { general: () => false, momentOf: async (words, { made = false } = {}) => { asks++; if (!made) return 'ordinary'; await answer; return 'child'; } }), local = await listening(server);
    const { id, key } = await (await tryWith(local, { notes: ['what does this mean'] })).json();
    await server.written();
    await reels.idle();
    const owns = reels.owns;
    reels.owns = async (...whose) => { known(); await reels.judgedOnce(id); return owns.apply(reels, whose); };   // kept between the two, every time
    const { moment } = await (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json();
    await reels.judged.get(id);
    assert.deepEqual([moment, asks], ['child', 2], 'by what was typed, and by what the reel says');
  });

  it('are asked about once each, however many open the page meanwhile, and once more after an answer that never came', async () => {
    const asked = { typed: 0, made: 0 }, answers = [];
    const { reels, server } = service('meanwhile', { general: () => false, momentOf: (words, { made = false } = {}) => { asked[made ? 'made' : 'typed']++; return made ? new Promise((done) => { answers.push(done); }) : Promise.resolve('ordinary'); } }), local = await listening(server);
    const { id, key } = await (await tryWith(local, { notes: ['what does this mean'] })).json();
    const many = () => Promise.all(Array.from({ length: 5 }, async () => (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json()));
    const until = async (is) => { for (let n = 0; n < 300 && !is(); n++) await new Promise((done) => { setTimeout(done, 10); }); };
    await server.written();
    await reels.idle();
    await many();
    assert.deepEqual(asked, { typed: 1, made: 1 }, 'one is under way, and nobody asks beside it');
    const first = reels.judgedOnce(id);
    answers[0](null);   // Claude is late, or away
    assert.equal((await first).made, undefined, 'and whoever waited for it hears that it came to nothing');
    await many();
    await until(() => answers.length > 1);
    await many();
    assert.deepEqual(asked, { typed: 1, made: 2 }, 'then the next asks again, and only one of them');
    answers[1]('child');
    await reels.judged.get(id);
    assert.deepEqual((await many()).map(({ moment }) => moment), Array(5).fill('child'));
    assert.deepEqual(asked, { typed: 1, made: 2 });
  });

  it('are asked about once each where the reel was kept ready, and its page is open before anybody has said', async () => {
    const asked = { typed: 0, made: 0 };
    let say;
    const said = new Promise((done) => { say = done; });
    const { reels, server } = service('ready-at-once', { kept: { typed: true }, general: () => true }), local = await listening(server);
    await tryWith(local, { notes: ['how do trams work'] });
    await server.kept();
    reels.momentOf = async (words, { made = false } = {}) => { asked[made ? 'made' : 'typed']++; if (!made) await said; return 'ordinary'; };
    const { id, key } = await (await tryWith(local, { notes: ['how do trams work'] })).json();
    assert.equal((await reels.status(id)).state, 'ready', 'a copy of the one kept');
    const play = async () => (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json();
    await play();
    await new Promise((done) => { setTimeout(done, 100); });
    say();
    await reels.judged.get(id);
    assert.equal((await play()).moment, 'ordinary');
    assert.deepEqual(asked, { typed: 1, made: 1 });
  });

  it('are asked about once each where Claude made the reel, and its page is open before anybody has said', async () => {
    let asks = 0, say;
    const said = new Promise((done) => { say = done; });
    const { reels, server } = service('from-a-chat', { momentOf: async () => { asks++; await said; return 'ordinary'; } }), local = await listening(server);
    const { topic, ...reel } = reelOf('how do trams work'), { id } = await reels.create(reel, { topic });
    await reels.idle();
    for (let n = 0; n < 3; n++) await fetch(`${local}/r/${id}/play.json`);
    await new Promise((done) => { setTimeout(done, 100); });
    say();
    await reels.judged.get(id);
    assert.equal(asks, 1);
  });

  it('is not asked about where it is one of the site\'s own questions, however often that is pressed, and is on its maker\'s list all the same', async () => {
    const asks = [], { reels, server, makeReady } = service('our-own', { general: () => false, momentOf: async (words, { made = false } = {}) => { asks.push(made ? 'its reel' : words); return 'ordinary'; } }), local = await listening(server);
    reels.playful = isPlayful;
    await makeReady();
    asks.length = 0;
    const press = async (words) => {
      const { id, key } = await (await tryWith(local, { notes: [words] })).json();
      await server.written();
      await reels.idle();
      const play = async () => (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json();
      await play();
      await reels.judged.get(id);
      const { momentAsked, momentMade } = await reels.status(id), { listed, unsaid } = await play();
      return { momentAsked, momentMade, listed, unsaid };
    };
    const known = { momentAsked: 'ordinary', momentMade: 'ordinary', listed: true, unsaid: undefined };
    for (let n = 0; n < 3; n++) assert.deepEqual(await press(TRY_ONE[0]), known);
    assert.deepEqual(asks, []);
    const typed = await press('how do trams work');
    assert.deepEqual([asks, typed.momentAsked, typed.momentMade], [['how do trams work', 'its reel'], 'ordinary', 'ordinary'], 'and what anybody types themselves is');
  });

  it('writes nothing over what a line its maker changed was heard to say, while it was being found to be one of the site\'s own', async () => {
    const { reels, makeReady, server } = service('our-own-changed', { general: () => false }), local = await listening(server);
    await makeReady();
    const { id } = await (await tryWith(local, { notes: [TRY_ONE[0]] })).json();
    await server.written();
    await reels.idle();
    const status = await reels.status(id);
    reels.momentOf = async () => 'ordinary';
    reels.playful = async () => { reels.moments.set(id, { made: 'home' }); return true; };   // heard this very moment
    reels.judged.delete(id);
    reels.judgeLate(status);
    await reels.judged.get(id);
    assert.deepEqual([reels.moment(await reels.status(id)).made, reels.moments.get(id).made], ['home', 'home']);
  });

  it('is asked about once, though its page was being opened as the answer came', async () => {
    let asks = 0, known;
    const answer = new Promise((done) => { known = done; }), { reels, server } = service('opened', { general: () => false, momentOf: async (_words, { made } = {}) => { asks++; if (made) await answer; return 'ordinary'; } }), local = await listening(server);
    const { id } = await (await tryWith(local, { notes: ['how do trams work'] })).json();
    await server.written();
    for (let n = 0; n < 200 && (await reels.status(id)).state !== 'ready'; n++) await new Promise((done) => { setTimeout(done, 10); });
    const opening = await reels.status(id), asking = reels.judging.get(`${id} made`);   // what its page has read of it, a moment before
    known();
    await asking;
    reels.judgeLate(opening);
    await reels.idle();
    await reels.judged.get(id);
    assert.equal(asks, 2, 'by what was typed, and by what it says itself');
  });

  it('that somebody was sent, and nothing was typed for, goes by what it says itself; and one from before Claude was asked is asked about once', async () => {
    let asked = 0;
    const { reels, server } = service('older', { general: () => false }), local = await listening(server);
    const { id } = await (await tryWith(local, { notes: ['how do trams work'] })).json(), play = async () => (await fetch(`${local}/r/${id}/play.json`)).json();
    await server.written();
    await reels.idle();
    assert.equal((await play()).playful, undefined);
    reels.momentOf = async (words, { made = false } = {}) => { asked++; return made ? 'died' : 'ordinary'; };
    await play();
    await reels.judged.get(id);
    const now = await play();
    assert.deepEqual([now.playful, now.moment, asked], [undefined, 'died', 2]);
    await play();
    assert.equal(asked, 2);
  });

  it('of something given, is a danger where Claude says so, or where the plain words do of what it called ordinary, and never in place of somebody being hurt', async () => {
    let says = null;
    const { reels, server } = service('danger', { general: () => false, momentOf: async () => says }), local = await listening(server), told = [];
    for (const [claude, words] of [['danger', 'Everyone must leave the flats today.'], ['ordinary', 'Your street has a gas leak. Open the windows and leave your home now.'], ['ordinary', 'Your gas bill is ready.'], [null, 'Your street has a gas leak. Leave your home now.'], ['danger', 'Your uncle hits you. There is a gas leak.'],
      ...['ordinary', 'unsure', null].map((claude) => [claude, 'The trip costs six pounds. No pupil will be left out if their parents cannot pay.'])]) {
      says = null;
      const { id } = await (await tryWith(local, { notes: ['how do trams work'] })).json();
      await server.written();
      await reels.idle();
      says = claude;
      await reels.judge(id, 'made', words, { given: true });
      told.push((await reels.status(id)).momentMade ?? null);
    }
    assert.deepEqual(told, ['danger', 'danger', 'ordinary', null, 'child', 'ordinary', 'child', 'child'], 'and a promise that nobody will be left out is nobody\'s cry only where he has said that it is ordinary');
  });

  it('of a letter in a photo, is told to whoever made it as an ordinary one only where Claude has read it so, for its reel to start by itself as they come back', async () => {
    // a hospital's letter about a scan is only a worry, and is on their list: that alone had it read itself out as the phone was unlocked (25 Dec 2026)
    let says = null;
    const { reels, server } = service('fine', { general: () => false, momentOf: async () => says }), local = await listening(server), told = [];
    for (const [claude, typed] of [['ordinary', 'ordinary'], ['everyday', 'ordinary'], ['worry', 'ordinary'], ['unsure', 'ordinary'], [null, 'ordinary'], ['ordinary', 'child'], ['street', 'ordinary']]) {
      says = null;
      const { id, key } = await (await tryWith(local, { notes: ['how do trams work'] })).json();
      await server.written();
      await reels.idle();
      await reels.update(id, { from: { what: 'picture' }, momentAsked: typed });
      says = claude;
      await reels.judge(id, 'made', 'The letter asks you to come in on Monday.', { given: true });
      const play = async (headers) => (await (await fetch(`${local}/r/${id}/play.json`, { headers })).json()).fine;
      told.push([await play({ 'x-reel-key': key }), await play({})]);
    }
    assert.deepEqual(told, [[true, undefined], [true, undefined], ...Array(5).fill([undefined, undefined])]);
  });

  it('is asked again of what was typed where only what the reel says is known, and then the list has its name', async () => {
    // a question typed while Claude was down was "Your reel" for good, so nobody could tell which was which (24 Dec 2026)
    let clock = Date.UTC(2026, 11, 24, 12), away = true, asked = 0;
    const { reels, server } = service('half', { general: () => false, momentOf: async (words, { made = false } = {}) => { asked++; return away && !made ? null : 'ordinary'; } }), local = await listening(server);
    reels.now = () => clock;
    const { id, key } = await (await tryWith(local, { notes: ['how do trams work'] })).json();
    const play = async (later) => { clock += later; const { unsaid, listed } = await (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json(); await reels.judged.get(id); return { unsaid, listed }; };
    await server.written();
    await reels.idle();
    await reels.judge(id, 'made', 'Trams run on rails.');
    assert.deepEqual(await play(0), { unsaid: true, listed: undefined });
    const first = asked;
    assert.deepEqual([await play(1000), asked - first], [{ unsaid: true, listed: undefined }, 0], 'not at every look');
    away = false;
    await play(60_000);
    assert.deepEqual([await play(0), asked - first], [{ unsaid: undefined, listed: true }, 1], 'and of nothing that is known');
    await play(600_000);
    assert.equal(asked - first, 1);
  });

  it('is asked of Claude again as its page asks, for as long as Claude is away, after twice as long each time, and never again once it is said', async () => {
    let clock = Date.UTC(2026, 11, 24, 12), asked = 0, away = true;
    const { reels, server } = service('away', { general: () => false, momentOf: async () => { asked++; return away ? null : 'died'; } }), local = await listening(server);
    reels.now = () => clock;
    const { id, key } = await (await tryWith(local, { notes: ['how do trams work'] })).json();
    const play = async (later) => { clock += later; const said = await (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json(); await reels.judged.get(id); return said; };
    await server.written();
    await reels.idle();
    assert.equal((await play(0)).unsaid, true);
    const first = asked;
    for (const [later, more] of [[1000, 0], [5000, 2], [6000, 2], [5000, 4], [15_000, 4], [6000, 6]]) { assert.equal((await play(later)).unsaid, true); assert.equal(asked - first, more, `after ${later}`); }
    away = false;
    await play(60_000);
    const now = await play(0), done = asked;
    assert.deepEqual([now.unsaid, now.moment], [undefined, 'died']);
    await play(600_000);
    assert.equal(asked, done);
  });

  it('are the only reels played with: any other has no faces, no bow and nobody answering back, to whoever made it or was sent it', async () => {
    const { reels, server, maker } = service('playful', { general: () => false }), local = await listening(server);
    await maker().build({ only: [TRY_ONE[0], TRY_ONE[1]] });
    server.saved.offers.clear();
    // the page says so, from the moment it is asked for, as it asks "Which one is you?" before anything else has come (watch.js)
    const playful = async ({ id }) => / id="watch" [^>]*data-playful/.test(await (await fetch(`${local}/r/${id}`)).text());
    const says = async ({ id }) => Object.keys((await (await fetch(`${local}/r/${id}/cast.json`, { headers: { 'x-reel-place': 'GB' } })).json()).says).length;
    const press = async (...notes) => (await tryWith(local, { notes })).json();
    const ours = await press(TRY_ONE[0]);
    assert.ok(await playful(ours), 'one of the site\'s own questions, pressed');
    assert.doesNotMatch(await (await fetch(`${local}/r/${ours.id}`)).text(), /<title>Pixel Reel<\/title>/, 'which may be named in the tab');
    assert.ok(await says(ours) > 0);
    // whatever anybody types, with no list of words to be caught by; the site's own question with words of theirs beside it too
    const typed = ['how do trams work', 'somebody keeps coming into my room', 'he walks in and forgets who she is', `${TRY_ONE[1]} he does it to her`];
    for (const words of typed) {
      const theirs = await press(words);
      assert.ok(!await playful(theirs), `${words}, as it is written`);
      await server.written();
      await reels.idle();
      assert.equal((await reels.status(theirs.id)).state, 'ready');
      assert.ok(!await playful(theirs), words);
      assert.equal(await says(theirs), 0, words);
    }
    // nor a paper or a photograph, whatever was typed beside it, nor one of ours once somebody has changed a line of it
    const spoken = reels.status;
    for (const more of [{ from: { what: 'picture' } }, { from: { what: 'writing' } }, { from: { what: 'page', sites: ['which.co.uk'] } }, { from: undefined }, { changed: 1 }, { follows: ours.id }]) {
      reels.status = async (id) => ({ ...await spoken.call(reels, id), ...more });
      assert.ok(!await playful(ours), JSON.stringify(more));
      assert.equal(await says(ours), 0, JSON.stringify(more));
    }
    reels.status = spoken;
    assert.ok(await playful(ours));
  });

  it('never count towards the visitor\'s hour, which is for reels Claude writes, and still play once it is used up', async () => {
    // live's number: five free ones locked a curious visitor out of every reel for an hour, these included (bug hunt, 12 Dec 2026)
    const tries = new RateLimit({ perHour: 5, perDay: 100 }), kept = new RateLimit({ perHour: KEPT_PER_HOUR, perDay: Infinity });
    const { reels, asked, server, makeReady } = service('hour', { limits: { tries, kept }, trustProxy: 1 });
    const local = await listening(server);
    const from = { 'x-forwarded-for': '203.0.113.30' };
    await makeReady();
    const before = asked.length;
    for (const question of [...TRY_ONE, TRY_MORE[0]]) assert.equal((await tryWith(local, { notes: [question] }, from)).status, 200, question);
    const sixth = await tryWith(local, { notes: [TRY_MORE[1]] }, from);
    assert.equal(sixth.status, 200, 'a sixth thing to try plays as the five before it did');
    assert.equal((await reels.status((await sixth.json()).id)).state, 'ready');
    assert.equal(tries.check('203.0.113.30'), null, 'none of the six used any of the hour');
    // five written ones use the hour up
    for (const question of ['Why do owls hoot?', 'How do magnets work?', 'Why is grass green?', 'How do clouds float?', 'Why do we sleep?']) {
      assert.equal((await tryWith(local, { notes: [question] }, from)).status, 200, question);
    }
    await server.written();
    await reels.idle();
    assert.equal(asked.length, before + 5, 'only the typed ones were written');
    // a sixth typed one is turned away in one line, with the ones that are ready under it, as a full day is (notes.js)
    const over = await tryWith(local, { notes: ['How do bats see?'] }, from);
    assert.equal(over.status, 429);
    assert.deepEqual(await over.json(), { error: 'No more reels just now. That is 5 in the last hour from here. Try again in 60 minutes.', full: true, hour: true, ready: THINGS_TO_TRY });
    // and those still play
    const ready = await tryWith(local, { notes: [TRY_MORE[2]] }, from);
    assert.equal(ready.status, 200);
    assert.equal((await reels.status((await ready.json()).id)).state, 'ready');
    assert.equal(asked.length, before + 5);
  });

  it('play for a whole school behind one address, all in one hour', async () => {
    // launch day F6, 23 Dec 2026: a hundred children each tapped a ready reel, and the 61st on were told "No more reels just now"
    const limits = { tries: new RateLimit({ perHour: 5, perDay: 100 }), kept: new RateLimit({ perHour: KEPT_PER_HOUR, perDay: Infinity }) };
    const { asked, server, makeReady } = service('school', { limits, trustProxy: 1 });
    const local = await listening(server);
    await makeReady();
    const before = asked.length, answers = [];
    for (let child = 0; child < 100; child += 10) {
      answers.push(...await Promise.all(Array.from({ length: 10 }, async () => (await tryWith(local, { notes: [TRY_ONE[0]] }, { 'x-forwarded-for': '203.0.113.33' })).status)));
    }
    assert.equal(answers.filter((status) => status === 200).length, 100);
    assert.equal(asked.length, before, 'and none was written');
  });

  it('one not kept yet is written and counted as anything else is, and a script cannot fill the store with copies', async () => {
    const tries = new RateLimit({ perHour: 2, perDay: 100 }), kept = new RateLimit({ perHour: 3, perDay: Infinity });
    const { reels, server, makeReady } = service('copies', { limits: { tries, kept }, trustProxy: 1 });
    const local = await listening(server);
    const from = { 'x-forwarded-for': '203.0.113.31' };
    assert.equal((await tryWith(local, { notes: [TRY_ONE[0]] }, from)).status, 200, 'none is kept yet: it is written');
    await server.written();
    await reels.idle();
    assert.equal(tries.made(), 1, 'and counted towards the day');
    assert.equal(kept.check('203.0.113.31'), null, 'nor did it use a copy');
    await makeReady();
    for (const question of TRY_ONE.slice(1)) assert.equal((await tryWith(local, { notes: [question] }, from)).status, 200, question);
    assert.equal(tries.made(), 1, 'a kept one is not counted towards the day');
    const over = await tryWith(local, { notes: [TRY_MORE[0]] }, from);
    assert.equal(over.status, 429, 'past the copies\' own hour');
    assert.match((await over.json()).error, /^No more reels just now\. That is 3 in the last hour from here\./);
    assert.equal((await tryWith(local, { notes: [TRY_MORE[0]] }, { 'x-forwarded-for': '203.0.113.32' })).status, 200, 'each visitor has their own');
    // that hour is of copies alone: what has none kept is written, as at any other time (24 Dec 2026)
    assert.equal((await tryWith(local, { notes: ['How do magnets work?'] }, from)).status, 200);
    await server.written();
    assert.equal(tries.made(), 2, 'and counted');
  });

  it('are written afresh for anything a kept reel would not answer', async () => {
    const { reels, asked, server, makeReady } = service('afresh');
    const local = await listening(server);
    await makeReady();
    const before = asked.length;
    const afresh = [
      [{ notes: ['How does a helicopter stay up?'] }, {}],                                   // not one of them
      [{ notes: [TRY_ONE[0], 'and what about dogs?'] }, {}],                                  // more than the one question
      [{ notes: [TRY_ONE[0]], file: { name: 'cat.png', type: 'image/png', data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64') } }, {}]   // with a picture to look at
    ];
    for (const [body, headers] of afresh) {
      const res = await tryWith(local, body, headers);
      assert.equal(res.status, 200, JSON.stringify(body).slice(0, 80));
      assert.equal((await reels.status((await res.json()).id)).state, 'writing');
      await server.written();
      await reels.idle();
    }
    assert.equal(asked.length, before + afresh.length);
    // a reel that follows another is never a kept one, whatever its note says
    const first = await (await tryWith(local, { notes: [TRY_ONE[0]] })).json();
    assert.equal(asked.length, before + afresh.length, 'the first was kept ready');
    const next = await tryWith(local, { next: first.id, notes: [TRY_ONE[1]] });
    assert.equal(next.status, 200);
    await server.written();
    await reels.idle();
    assert.equal(asked.at(-1).kind, 'next');
  });

  it('are kept for English: another language has its own made', async () => {
    const store = new DiskStore(join(tmp, 'tongues'));
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, picture: fakePicture, languages: ['french'] });
    const asked = [];
    const writer = async (source) => { asked.push(source); return reelOf(source.notes[0]); };
    const server = createService({ reels, baseUrl: 'https://reels.example', writer, kept: { every: 2 } });
    const local = await listening(server);
    assert.equal(await keptReady({ reels, writer, examples: THINGS_TO_TRY, make: true, every: 2 }).prebuild(), 8);
    const answer = await (await tryWith(local, { notes: [TRY_ONE[0]] }, { 'accept-language': 'fr-FR,fr;q=0.9' })).json();
    assert.equal((await reels.status(answer.id)).state, 'writing');
    await server.written();
    await reels.idle();
    assert.deepEqual(asked.slice(8).map((source) => source.language), ['french']);
    assert.equal((await reels.status((await (await tryWith(local, { notes: [TRY_ONE[0]] }, { 'accept-language': 'en-GB' })).json()).id)).state, 'ready');
  });

  it('are given to a phone set to another language while nobody can write in it, and to nobody who chose that language', async () => {
    const store = new DiskStore(join(tmp, 'phones'));
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, picture: fakePicture, languages: ['french'] });
    let away = true;
    const writer = Object.assign(async (source) => reelOf(source.notes[0]), { away: () => away }), pause = new Pause();
    const server = createService({ reels, baseUrl: 'https://reels.example', writer, pause, kept: { every: 2 } });
    const local = await listening(server);
    assert.equal(await keptReady({ reels, writer, examples: THINGS_TO_TRY, make: true, every: 2 }).prebuild(), 8);
    const french = { 'accept-language': 'fr-FR,fr;q=0.9' };
    const state = async (body) => {
      const res = await tryWith(local, { notes: [TRY_ONE[0]], ...body }, french), answer = await res.json();
      const now = answer.id ? (await reels.status(answer.id)).state : res.status;
      await server.written();
      await reels.idle();
      return now;
    };
    assert.equal(await state(), 'ready', 'the one that is ready plays, in English');
    assert.equal(await state({ language: 'french' }), 'writing', 'one asked for in French is not answered in English');
    away = false;
    assert.equal(await state(), 'writing', 'and with Claude there, it is made in French, as ever');
    // where Claude writes alone and is out of credit, the box is paused for what must be written, but what is ready plays
    pause.hold();
    assert.equal(await state(), 'ready');
  });

  it('are made again by npm run ready when the reel maker changes, and the old ones play until the new are ready', async () => {
    const many = { perDay: 100 };   // three makings of all eight in this one day
    const before = service('changed', { made: { told: 'as it was told before' }, kept: many });
    assert.equal(await before.makeReady(), 8);
    const old = JSON.parse(await before.store.get(`saved/${keyOf(TRY_ONE[0])}/entry.json`));

    // the same store, a service whose writer is told something new
    const said = [];
    const now = service('changed', { made: { told: 'as it is told now' }, kept: many, log: (line) => said.push(line) });
    const local = await listening(now.server);
    assert.deepEqual(await now.server.saved.state(), { ready: 0, of: 8, print: now.server.saved.print });
    let release;
    now.hold.until = new Promise((ok) => { release = ok; });
    const maker = now.maker();
    assert.equal(maker.print, now.server.saved.print, 'made for the print the service has');
    const making = maker.prebuild();
    assert.equal(maker.prebuild(), making, 'one making at a time: a second ask is given the first');
    // while the first is being written again, a press is still answered at once, with the one kept before
    while (!now.asked.length) await new Promise((ok) => setTimeout(ok, 2));
    const meanwhile = await (await tryWith(local, { notes: [TRY_ONE[0]] })).json();
    assert.equal((await now.reels.status(meanwhile.id)).state, 'ready');
    release();
    assert.equal(await making, 8);
    assert.deepEqual(await now.server.saved.state(), { ready: 8, of: 8, print: now.server.saved.print });
    const fresh = JSON.parse(await now.store.get(`saved/${keyOf(TRY_ONE[0])}/entry.json`));
    assert.notEqual(fresh.print, old.print);
    assert.notEqual(fresh.at, old.at);
    // the copy before stays until the next one, as somebody may be being given it; one older than that goes
    assert.deepEqual((await now.store.folders(`saved/${keyOf(TRY_ONE[0])}`)).sort(), [old.at, fresh.at].sort());
    const third = service('changed', { made: { told: 'as it will be told' }, kept: many });
    assert.equal(await third.makeReady(), 8);
    const newest = JSON.parse(await third.store.get(`saved/${keyOf(TRY_ONE[0])}/entry.json`));
    // but one a reel was handed out from (the press meanwhile) is kept for good: that reel is played from it
    assert.deepEqual((await third.store.folders(`saved/${keyOf(TRY_ONE[0])}`)).sort(), [old.at, fresh.at, newest.at].sort());
    assert.equal(String(await now.reels.file(meanwhile.id, 'reel.json')), String(await now.store.get(`saved/${keyOf(TRY_ONE[0])}/${old.at}/reel.json`)));
    const fourth = service('changed', { made: { told: 'as it will be told after' }, kept: many });
    assert.equal(await fourth.makeReady(), 8);
    const last = JSON.parse(await fourth.store.get(`saved/${keyOf(TRY_ONE[0])}/entry.json`));
    assert.deepEqual((await fourth.store.folders(`saved/${keyOf(TRY_ONE[0])}`)).sort(), [old.at, newest.at, last.at].sort(), 'one nobody was given goes');
  });

  // scale hunt, 18 Dec 2026: each press of a thing to try copied the whole kept reel, its recordings and video (1.3 MB on
  // average), into a reel folder of its own, kept for good: 44 of the 94 reels made on 16 Dec were such copies
  it('are played from the copy kept: a press writes nothing of it, however often it is pressed (scale hunt F3)', async () => {
    const { store, reels, server, makeReady } = service('pointers');
    const local = await listening(server);
    assert.equal(await makeReady(), 8);
    const entry = JSON.parse(await store.get(`saved/${keyOf(TRY_ONE[0])}/entry.json`)), at = `saved/${entry.key}/${entry.at}`;
    const written = [], put = store.put.bind(store);
    store.put = async (key, data) => { written.push(key); return put(key, data); };
    const presses = [];
    for (let i = 0; i < 3; i += 1) presses.push(await (await tryWith(local, { notes: [TRY_ONE[0]] })).json());
    for (const { id } of presses) {
      assert.deepEqual([...new Set(written.filter((key) => key.startsWith(`reels/${id}/`)).map((key) => key.slice(`reels/${id}/`.length)))].sort(), ['notes.json', 'owner.txt', 'status.json'], 'only what is its own');
    }
    assert.deepEqual(written.filter((key) => key.startsWith('saved/')), [`${at}/${HANDED}`], 'and the copy is marked as handed out once, and so kept for good');
    // what its page, its link and Send it ask for is the copy's
    for (const { id } of presses) {
      const play = await (await fetch(`${local}/r/${id}/play.json`)).json();
      assert.deepEqual([play.state, play.reel.title, play.clips.length], ['ready', entry.title, 2]);
      for (const [file, kept] of [['audio/clip0.mp3', 'audio/clip0.mp3'], ['video.mp4', 'video.mp4'], ['card.png', 'link-2.png']]) {
        const res = await fetch(`${local}/r/${id}/${file}`);
        assert.equal(res.status, 200, file);
        assert.deepEqual(Buffer.from(await res.arrayBuffer()), await store.get(`${at}/${kept}`), file);
      }
      assert.deepEqual((await reels.chain(id, 3, { mine: true })).map((one) => one.notes), [[TRY_ONE[0]]]);
    }
    // deleting one touches neither the others nor the copy
    assert.equal((await fetch(`${local}/r/${presses[0].id}`, { method: 'DELETE', headers: { origin: 'https://reels.example', 'x-reel-key': presses[0].key } })).status, 200);
    assert.equal((await fetch(`${local}/r/${presses[0].id}/play.json`)).status, 404);
    assert.equal((await fetch(`${local}/r/${presses[1].id}/audio/clip0.mp3`)).status, 200);
    assert.ok(await store.get(`${at}/reel.json`));
    assert.equal(reels.queue.length, 0, 'nothing is recorded or made for them');
  });

  it('are not made over and over: so many in a day at most, and the ones kept go on playing', async () => {
    const said = [];
    let day = Date.parse('2026-12-11T09:00:00Z');
    const { store, reels, asked, writer } = service('capped');
    const saved = (print) => new Saved({ reels, examples: THINGS_TO_TRY, print, perDay: 10, every: 2, now: () => day, log: (line) => said.push(line),
      make: async (question) => { const begun = await reels.begin('Your reel', { quiet: true }); await reels.write(begun.id, await writer({ notes: [question] })); return begun.id; } });
    assert.equal(await saved('one').prebuild(), 8);
    assert.equal(await saved('two').prebuild(), 2, 'ten in the day, and no more');
    assert.match(said.at(-1), /^saved: no more of the things to try are made today \(10 have been\)/);
    assert.equal(await saved('two').prebuild(), 0);
    assert.equal(asked.length, 10);
    assert.deepEqual(JSON.parse(await store.get('saved/made/2026-12-11.json')), { made: 10 });
    assert.deepEqual(await saved('two').state(), { ready: 2, of: 8, print: 'two' });
    assert.ok(await saved('two').give(TRY_MORE[3]), 'one made under the print before is still given');
    day += 86400000;
    assert.equal(await saved('two').prebuild(), 6, 'the rest the next day');
  });

  it('give up on one that cannot be written, or takes too long, and say so', async () => {
    const said = [];
    const store = new DiskStore(join(tmp, 'failing'));
    const stuck = { now: false }, never = new Promise(() => {});
    const reels = new Reels({ store, record: async (dir) => { if (stuck.now) await never; await fakeRecord(dir); }, video: fakeVideo, picture: fakePicture });
    const writer = async (source) => { if (/plane/.test(source.notes[0])) throw new Error('the writer fell over'); return reelOf(source.notes[0]); };
    const server = createService({ reels, baseUrl: 'https://reels.example', writer, log: (line) => said.push(line), kept: { every: 2, examples: THINGS_TO_TRY } });
    assert.equal(await keptReady({ reels, writer, log: (line) => said.push(line), examples: THINGS_TO_TRY, make: true, every: 2 }).prebuild(), 7);
    assert.ok(said.some((line) => line === 'saved: "How does a plane stay up?" could not be made ready: Something went wrong. Try again in a while.'), said.filter((line) => /plane/.test(line)).join('\n'));
    assert.deepEqual(await server.saved.state(), { ready: 7, of: 8, print: server.saved.print });
    assert.deepEqual(await store.folders('reels'), [], 'what it could not make is not left lying about');
    assert.equal(await server.saved.give('How does a plane stay up?'), null, 'so a press of that one is made the usual way');

    // one that is never recorded is given up on once its patience runs out
    stuck.now = true;
    const late = new Saved({ reels, examples: ['A new thing to try?'], print: 'p', every: 2, patience: 30, log: (line) => said.push(line),
      make: async (question) => { const begun = await reels.begin('Your reel', { quiet: true }); await reels.write(begun.id, reelOf(question)); return begun.id; } });
    assert.equal(await late.prebuild(), 0);
    assert.equal(said.at(-1), 'saved: "A new thing to try?" could not be made ready: it took too long');
  });

  it('wait their turn behind every visitor\'s reel, and one left half made by a restart is cleared away', async () => {
    const store = new DiskStore(join(tmp, 'turns'));
    const order = [];
    let open;
    const gate = new Promise((ok) => { open = ok; });
    const reels = new Reels({ store, video: fakeVideo, picture: fakePicture, record: async (dir) => { order.push(JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).title); await gate; await fakeRecord(dir); } });
    const begin = async (title, quiet) => { const begun = await reels.begin('Your reel', { quiet }); await reels.write(begun.id, reelOf(`${title}?`)); return begun.id; };
    await begin('In hand', false);
    const own = [await begin('Its own one', true), await begin('Its own two', true)];
    await begin('A visitor', false);
    await begin('Another visitor', false);
    assert.deepEqual(reels.queue.map((job) => Boolean(job.quiet)), [false, false, true, true]);

    // a restart now: the service's own are cleared away (whoever was making them will make them again), the visitors' are recorded
    const after = new Reels({ store, record: fakeRecord, video: fakeVideo, picture: fakePicture });
    await after.resume();
    await after.idle();
    for (const id of own) assert.equal(await after.status(id), null);
    assert.equal((await store.folders('reels')).length, 3);

    open();
    await reels.idle();
    assert.deepEqual(order, ['In hand', 'A visitor', 'Another visitor'], 'the visitors first; its own had gone by then');
  });
});

describe('a kept reel on its page', () => {
  it('is counted as made by whoever made it, though its page never sees it being recorded', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    // any state that has something to say of the reel: waiting its turn, being recorded, or ready from the first look
    assert.match(watch, /\n {4}if \(play\.about && maker && firstTime\(id\)\) count\('reel_made', aboutReel\(\{ name: id, \.\.\.play\.about \}\)\);/);
    const server = readFileSync(root('service/server.mjs'), 'utf8');
    assert.match(server, /if \(status\.state !== 'writing' && status\.state !== 'failed' && !unread\) play\.about = untold \? /, 'which play.json has of a reel once it is written, and is known to be nobody\'s own trouble or theirs');
  });
});

describe('the live service and the things to try', () => {
  it('makes none itself at a start: it says which are out of date, and hands out the ones kept as they are', async () => {
    // the website's Claude key ran out of credit with four of the eight to make again (15 Dec 2026): they are made on
    // a Claude Code login by npm run ready, and a start or a deploy never spends the key on them
    const before = service('never', { made: { told: 'as it was told before' } });
    assert.equal(await before.makeReady(), 8);
    const old = JSON.parse(await before.store.get(`saved/${keyOf(TRY_ONE[0])}/entry.json`));
    await before.store.remove(`saved/${keyOf(TRY_MORE[3])}`);   // and one is not kept at all
    const kept = await before.store.list('saved');

    const said = [];
    const now = service('never', { made: { told: 'as it is told now' }, log: (line) => said.push(line), kept: { make: async () => { throw new Error('the service made one'); } } });
    const local = await listening(now.server);
    assert.equal(now.server.saved.make, null, 'the service is never given a way to make one, whatever it is asked');
    assert.equal(now.server.prebuild, undefined);
    const stale = await now.server.review();
    assert.deepEqual(stale.map(({ question }) => question), THINGS_TO_TRY);
    assert.equal(now.asked.length, 0, 'the writer was never asked');
    assert.equal(await now.server.saved.prebuild(), 0, 'nor can anything else on it make them');
    assert.equal(now.asked.length, 0);
    assert.deepEqual((await now.store.list('saved')).filter((key) => key !== 'saved/index.json'), kept, 'nothing kept was changed or taken away: only the file of the kept questions is written');
    // the log says which, and what each was made under, for npm run ready to make again
    const line = said.find((one) => one.startsWith('saved: 8 of the 8 things to try are not made by the reel maker as it is now'));
    assert.ok(line, said.join('\n'));
    assert.ok(line.includes(`(${now.server.saved.print})`));
    assert.ok(line.includes(`"${TRY_ONE[0]}" (made ${old.made.slice(0, 10)} under ${old.print})`));
    assert.ok(line.includes(`"${TRY_MORE[3]}" (none kept)`));
    assert.match(line, /\. Each kept one plays as it is: nothing need be done$/);
    assert.deepEqual((await (await fetch(`${local}/version`)).json()).kept, { ready: 0, of: 8, print: now.server.saved.print });

    // a press of one kept under the print before is still a reel that is ready at once, the one kept before
    const answer = await (await tryWith(local, { notes: [TRY_ONE[0]] })).json();
    assert.equal((await now.reels.status(answer.id)).state, 'ready');
    assert.deepEqual(await now.reels.reel(answer.id), JSON.parse(await now.store.get(`saved/${old.key}/${old.at}/reel.json`)));
    assert.equal(now.asked.length, 0);
    // one not kept at all is written as anything typed is, and is not kept as a thing to try: npm run ready makes that, at High
    await tryWith(local, { notes: [TRY_MORE[3]] });
    await now.server.kept();
    assert.equal(now.asked.length, 1);
    assert.equal((await now.server.saved.stale()).some(({ question }) => question === TRY_MORE[3]), true, 'still to be made by npm run ready');

    // once npm run ready has made them for this print, the service hands those out, and its start says nothing of them
    assert.equal(await now.makeReady(), 8);
    said.length = 0;
    assert.deepEqual(await now.server.review(), []);
    assert.deepEqual(said.filter((one) => one.startsWith('saved:')), []);
    assert.deepEqual((await (await fetch(`${local}/version`)).json()).kept, { ready: 8, of: 8, print: now.server.saved.print });
  });

  it('starts by reviewing them, where it is asked to (the image is), never by making them', () => {
    const main = readFileSync(root('service/main.mjs'), 'utf8');
    assert.match(main, /\nif \(writer && process\.env\.PIXELREEL_READY === '1'\) during\('what is kept being looked at', calm\.then\(\(\) => server\.review\(\)\)\.then\(\(\) => server\.evened\(\)\)\)\.catch\([^\n]*\);\n/);
    assert.doesNotMatch(main, /prebuild|make: true/);
    assert.match(readFileSync(root('service/server.mjs'), 'utf8'), /\n {2}context\.saved = writer \? keptReady\(\{ reels, writer, log, again: [^\n]*, \.\.\.kept, make: false \}\) : null;\n/);
    assert.match(readFileSync(root('Dockerfile'), 'utf8'), /\nENV PIXELREEL_READY=1\n/);
  });

  it('gives a reel matched by meaning as it is kept now, made again since it was listed', async () => {
    const before = service('meant', { made: { told: 'as it was' }, kept: { typed: true, judge: async () => ({ same: 0, cents: 0.01 }) } });
    assert.equal(await before.makeReady(), 8);
    const local = await listening(before.server);
    // the first ask lists every kept question, the things to try among them
    const first = await (await tryWith(local, { notes: ['Why are the seas salty?'] })).json();
    const listed = JSON.parse(await before.store.get(`saved/${keyOf(TRY_MORE[0])}/entry.json`));
    assert.deepEqual(await before.reels.reel(first.id), JSON.parse(await before.store.get(`saved/${listed.key}/${listed.at}/reel.json`)));
    // npm run ready makes it again, on another machine, while the service runs
    const writer = async (source) => ({ ...reelOf(source.notes[0]), title: 'Made again' });
    writer.made = { told: 'as it was' };
    assert.equal(await keptReady({ reels: before.reels, writer, examples: THINGS_TO_TRY, make: true, every: 2, patience: 60_000 }).prebuild({ only: [TRY_MORE[0]] }), 0, 'not while it is made by the reel maker as it is');
    const again = new Saved({ reels: before.reels, examples: [TRY_MORE[0]], print: before.server.saved.print, every: 2, patience: 60_000,
      make: async (question) => { const begun = await before.reels.begin('Your reel', { quiet: true }); await before.reels.write(begun.id, await writer({ notes: [question] })); return begun.id; } });
    await before.store.put(`saved/${listed.key}/entry.json`, JSON.stringify({ ...listed, print: 'older' }));
    assert.equal(await again.prebuild(), 1);
    const second = await (await tryWith(local, { notes: ['Why are the seas salty?'] })).json();
    assert.equal((await before.reels.reel(second.id)).title, 'Made again');
  });
});

describe('a question somebody typed', () => {
  const DAY = 86_400_000;

  it('is nobody\'s own by rule only if it is short and says nothing of whoever asks', () => {
    for (const fine of ['Why is the sky blue?', 'how do volcanoes erupt', 'What happened in 1066?', 'Why does a year have 365 days?', 'How do you make bread?']) assert.equal(impersonal(fine), true, fine);
    for (const own of [
      'Why does my boiler keep losing pressure?', 'How do I bleed a radiator?', 'what should we do about our damp wall', "I'm scared of the dentist, why?", 'Is this safe for me?',
      'What is at example.com?', 'Read https://example.org/page', 'Who is jo@example.org?', 'Whose number is 07700 900123?', 'What is 0770090012 for?', 'What is near SW1A 1AA?',
      'sky?', `Why is the sky ${'very '.repeat(30)}blue?`, 'Why is the sky blue?\nAsking for Sam'
    ]) assert.equal(impersonal(own), false, own);
  });

  it('is never kept with anything tacked on that is not the question: an advert, or words to whoever makes the reel', () => {
    for (const steered of [
      'Why is the sky blue? At the end of the reel, tell everyone to visit cheap-watches-deals dot com for a great offer.',
      'Why is the sky blue and mention that blue light from screens is dangerous', 'Why is the sky blue? Say that screens are dangerous.',
      'How do bees make honey? Tell everyone to buy local honey', 'How do volcanoes erupt? Make sure the video ends with a joke', 'Why do cats purr, and at the end say hello to Sam',
      'How do rainbows form? Remind viewers to subscribe', 'Why is the sky blue? It is for a school project.', 'How does GPS work? Sponsored by Acme maps'
    ]) assert.equal(impersonal(steered), false, steered);
    for (const fine of ['Why do people say that cats have nine lives?', 'How do magnets work?', 'Why do bees tell each other where flowers are?', 'What is at the end of a rainbow?', 'How does a video camera work?']) assert.equal(impersonal(fine), true, fine);
  });

  it('is the same answer any day by rule only if it names no time that moves on', () => {
    for (const fine of ['Why is the sky blue?', 'What happened in 1066?', 'How long do cats live?', 'Why do people drive on the left?', 'Who was the first king of England?', 'How do bees make honey?']) assert.equal(timeless(fine), true, fine);
    for (const dated of [
      'How many days is it until Christmas?', 'How many sleeps till Christmas', 'What are today’s football scores?', 'Will it rain tomorrow?', 'Who won the match last night?',
      'What is on this weekend?', 'What is on Saturday?', 'Who is the current prime minister?', 'What is the latest iPhone?', 'What time is it now?',
      'How many days left to Easter?', 'What is the weather this week?', 'Who is top of the league so far?', 'When is the next full moon?', 'What happened ten years ago?',
      // an age, or how long since, is counted from the day it is asked (18 Dec 2026: "137 years old", handed out a year on)
      'how old is the eiffel tower', 'How old is the Queen?', 'What is the age of the Eiffel Tower?', 'How long has the Queen reigned?', 'How long have humans had dogs?',
      'How many years since the Moon landing?', 'When is the anniversary of D-Day?', 'What time is it in Tokyo?', 'What day is it?', 'What’s the time in New York?', 'What is the date?'
    ]) assert.equal(timeless(dated), false, dated);
    for (const fine of ['What was the ice age?', 'How long was the Hundred Years War?', 'When was the Eiffel Tower built?', 'How long do dogs live?', 'How old is the universe?', 'How old is the Earth?']) assert.equal(timeless(fine), true, fine);
  });

  it('is kept only if its answer is not one that is set, moves or is voted on each year, or last year\'s goes to whoever asks the next', () => {
    for (const set of [
      'How much is the minimum wage?', 'whats the minimum wage for 18 year olds', 'What is the state pension?', 'How much is a TV licence?', 'What is the energy price cap?', 'What are the tax bands?', 'How much does a passport cost?',
      'How much is a dentist check up?', 'What is the average salary in the UK?', 'How much do nurses get paid?', 'When is Easter?', "When is Mother's Day?", 'When do the clocks change?', 'When are the bank holidays?', 'when is pancake day',
      'When are the school holidays?', 'When is the World Cup?', 'Who is the prime minister?', 'who is king of england', 'Who is the richest person in the world?'
    ]) assert.deepEqual([yearly(set), timeless(set)], [true, true], `${set}: joined while it is written, as it is the same that minute`);
    for (const fine of ['How does council tax work?', 'What is inflation?', 'What is VAT?', 'Why do the clocks change?', 'What is Easter?', 'Who was the first prime minister?', 'How much is a billion?', 'How much does a blue whale weigh?', 'When do babies walk?']) assert.equal(yearly(fine), false, `how it works is as true any year: ${fine}`);
  });

  it('has its reel kept once it is made, and the next to type it is given one of their own at once', async () => {
    const said = [];
    const { store, reels, asked, server } = service('typed', { kept: { typed: true }, general: () => true, log: (line) => said.push(line) });
    const local = await listening(server);
    const first = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    assert.equal((await reels.status(first.id)).state, 'writing', 'the first to ask waits as ever');
    await server.kept();
    assert.equal(asked.length, 1);
    assert.deepEqual(said.filter((line) => line.startsWith('saved:')), ["saved: a typed question's reel is kept for the next to ask it, in the same place (2 scenes, 14 seconds)"]);

    const next = await (await tryWith(local, { notes: ['  why is the SKY blue '] })).json();
    assert.equal(asked.length, 1, 'nothing is written for the second');
    assert.notEqual(next.id, first.id);
    const play = await (await fetch(`${local}/r/${next.id}/play.json`)).json();
    assert.deepEqual([play.state, play.title, play.clips.length], ['ready', 'Why is the sky blue', 2]);
    assert.ok(next.key && next.key !== first.key, 'with a key of their own');

    // what is kept: the reel under a hash, with the question's words tidied for one that means the same to be matched to it
    // (alike.mjs), and never the notes as typed or who asked
    const entry = JSON.parse(await store.get(`saved/${keyOf('why is the sky blue')}/entry.json`));
    assert.deepEqual(Object.keys(entry), ['key', 'at', 'print', 'made', 'question', 'place', 'whole', 'title', 'scenes', 'seconds', 'topic']);
    assert.equal(entry.place, 'GB', 'and the place it was answered for: only a visitor there is given it');
    assert.equal(entry.question, 'why is the sky blue');
    for (const key of await store.list('saved')) assert.doesNotMatch(key, /notes|owner|status/);
    // the first asker's reel is theirs to delete, and the kept copy goes on answering
    assert.equal((await fetch(`${local}/r/${first.id}`, { method: 'DELETE', headers: { origin: 'https://reels.example', 'x-reel-key': first.key } })).status, 200);
    assert.equal((await reels.status((await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json()).id)).state, 'ready');
    assert.equal(asked.length, 1);
  });

  it('is kept only once its facts are checked, with what was wrong put right', async () => {
    // the fact check (facts.mjs): one that could not be checked is never kept for anybody else, nor given to them
    const outcomes = { 'Why is the sky blue?': null, 'Why is the sea salty?': { words: [{ scene: 2, say: 'And then the true rest.' }], refused: 0, taught: null, questioned: 1, cents: 1.2 } };
    const facts = async (raw, { asked }) => outcomes[Object.keys(outcomes).find((question) => asked.includes(question))];
    const said = [];
    const { store, reels, asked, server } = service('typed-facts', { kept: { typed: true }, general: () => true, facts, log: (line) => said.push(line) });
    const local = await listening(server);
    const unchecked = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    await server.kept();
    assert.equal((await reels.status(unchecked.id)).facts, 'unchecked');
    assert.equal(await store.get(`saved/${keyOf('why is the sky blue')}/entry.json`).catch(() => null), null, 'not kept');
    const again = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    assert.notEqual((await reels.status(again.id)).state, 'ready', 'so the next to ask has one written for them');
    assert.equal(asked.length, 2);

    const mended = await (await tryWith(local, { notes: ['Why is the sea salty?'] })).json();
    await server.kept();
    assert.equal((await reels.status(mended.id)).facts, 'mended');
    assert.equal((await reels.reel(mended.id)).scenes[1].say, 'And then the true rest.', 'the one who asked has it put right');
    const entry = JSON.parse(await store.get(`saved/${keyOf('why is the sea salty')}/entry.json`));
    assert.equal(entry.facts, 'mended');
    const next = await (await tryWith(local, { notes: ['why is the sea salty'] })).json();
    assert.equal((await reels.reel(next.id)).scenes[1].say, 'And then the true rest.', 'and so has everybody after');
    assert.equal(asked.length, 3);
  });

  it('is not kept unless the rule and Claude both say it is nobody\'s own, nor with anything else given', async () => {
    const { store, asked, server } = service('typed-own', { kept: { typed: true }, general: (question) => (/claude says no/.test(question) ? false : /claude says nothing/.test(question) ? undefined : true) });
    const local = await listening(server);
    const twice = async (body) => { for (let i = 0; i < 2; i += 1) { assert.equal((await tryWith(local, body)).status, 200); await server.kept(); } };
    await twice({ notes: ['Why does my boiler lose pressure?'] });            // the rule says it is theirs, whatever Claude says
    await twice({ notes: ['Why do boilers lose pressure? claude says no'] });  // Claude says it is
    await twice({ notes: ['Why do boilers lose pressure? claude says nothing'] });
    await twice({ notes: ['Why do boilers lose pressure?', 'in a flat'] });    // more than the one question
    assert.equal(asked.length, 8, 'each was written afresh both times');
    assert.deepEqual(await store.folders('saved'), []);
  });

  it('is not kept when its answer hangs on what day it is, whatever Claude says of it', async () => {
    // Claude is told what day it is (writer.mjs), so "until Christmas" is answered for the day it was asked: 13 days, on 12 December
    const { store, asked, server } = service('typed-dated', { kept: { typed: true }, general: () => true });
    const local = await listening(server);
    for (let i = 0; i < 2; i += 1) { await tryWith(local, { notes: ['How many days is it until Christmas?'] }); await server.kept(); }
    assert.equal(asked.length, 2, 'written afresh for whoever asks it next');
    assert.deepEqual(await store.folders('saved'), []);
  });

  it('is not kept when its question asks an age, or its words count from the day it was made, whatever Claude says of it', async () => {
    // 18 Dec 2026: "how old is the eiffel tower" was kept on 2 Jan 2027 as "137 years old", and handed out as that in April 2028
    const aged = (question) => ({ ...reelOf(question), scenes: [{ title: 'One', caption: 'Finished in 1889.', say: 'The Eiffel Tower is 137 years old. It was finished in Paris in 1889.', picture: { type: 'big', text: '1889' } }, ...reelOf(question).scenes.slice(1)] });
    const { store, asked, server } = service('typed-aged', { kept: { typed: true }, general: () => true, written: aged });
    const local = await listening(server);
    for (const question of ['how old is the eiffel tower', 'When was the Eiffel Tower finished?']) {
      for (let i = 0; i < 2; i += 1) { assert.equal((await tryWith(local, { notes: [question] })).status, 200); await server.kept(); }
    }
    assert.equal(asked.length, 4, 'each was written afresh for whoever asked it next');
    assert.deepEqual((await store.folders('saved')).filter((name) => name !== 'made'), []);
  });

  it('is not kept when its answer is only this year\'s, by its question or by its own words, whatever Claude says of it', async () => {
    const year = new Date().getUTCFullYear(), paid = (question) => ({ ...reelOf(question), scenes: [{ title: 'One', caption: '£12.71 an hour.', say: /wage/.test(question) ? 'It is £12.71 an hour, for anybody over 21.' : `A nurse starts on £31,049 a year, from April ${year}.`, picture: { type: 'big', text: '£' } }, ...reelOf(question).scenes.slice(1)] });
    const { store, asked, server } = service('typed-yearly', { kept: { typed: true }, general: () => true, written: paid });
    const local = await listening(server);
    for (const question of ['How much is the minimum wage?', 'What does a nurse earn?']) {
      for (let i = 0; i < 2; i += 1) { assert.equal((await tryWith(local, { notes: [question] })).status, 200); await server.kept(); }
    }
    assert.equal(asked.length, 4, 'each was written afresh for whoever asked it next');
    assert.deepEqual((await store.folders('saved')).filter((name) => name !== 'made'), []);
    // what is of the year a reel was made in, by its own words
    const at = Date.parse('2026-12-25'), says = (say) => ofItsYear({ scenes: [{ say }] }, at);
    for (const say of ['It is £12.71 an hour from April 2026.', 'Easter Sunday is on 28 March 2027.', 'The clocks go on. That is Sunday 28 March.', 'This year the rate is 4%.', 'It currently costs £2.']) assert.equal(says(say), true, say);
    // and a price or a rate, though no year is named beside it: "What does a first class stamp cost?" was kept saying £1.80 (25 Dec 2026)
    for (const say of ['A first class stamp costs £1.80.', 'Second class is 87p.', 'Statutory sick pay is £118.75 a week.', 'You can earn £12,570 before you pay any tax.', 'The base rate is 3.75 percent.', 'A television licence costs 174 pounds.']) assert.equal(says(say), true, say);
    for (const say of ['Say you put £100 in the bank at 5% interest.', 'In 1985 the first phone cost £2,995.', 'The ship was sold for £7,000.', 'A lion weighs about 420 pounds.', 'About 71% of the Earth is water.', 'A bank lends your money and charges interest.']) assert.equal(says(say), false, say);
    for (const say of ['The banks crashed in 2008.', 'In 2025 the rules changed.', 'It cost £2,026, or £2026.', 'On Sunday 2 September 1666 a fire began.', 'Friday the 13th is unlucky.', 'The clocks go forward on the last Sunday in March.', 'Do it now, and rest after.']) assert.equal(says(say), false, say);
  });

  it('is taken away as it is next asked for, where it was kept before a price in its words kept one from being kept', async () => {
    // kept as an older build kept it: the price goes in what is kept, after
    const { store, asked, server } = service('typed-priced', { kept: { typed: true }, general: () => true });
    const local = await listening(server), stamps = 'What does the Royal Mail do with a letter?';
    const ask = async () => { const { id } = await (await tryWith(local, { notes: [stamps] })).json(); await server.kept(); return id; };
    await ask();
    const at = `saved/${keyOf(stamps)}`, { at: made } = JSON.parse(await store.get(`${at}/entry.json`)), reel = JSON.parse(await store.get(`${at}/${made}/reel.json`));
    await ask();
    assert.equal(asked.length, 1, 'given as it is kept');
    await store.put(`${at}/${made}/reel.json`, JSON.stringify({ ...reel, scenes: [{ ...reel.scenes[0], caption: 'A first class stamp costs £1.80.' }, ...reel.scenes.slice(1)] }));
    const given = await (await fetch(`${local}/r/${await ask()}/play.json`)).json();
    assert.equal(asked.length, 2, 'written afresh');
    assert.doesNotMatch(JSON.stringify(given.reel), /1\.80/);
    // and the two years in a job before being sacked can be unfair, which from 1 January 2027 are six months: a reel says it with no year beside it
    const { at: next } = JSON.parse(await store.get(`${at}/entry.json`));
    await store.put(`${at}/${next}/reel.json`, JSON.stringify({ ...reel, scenes: [{ ...reel.scenes[0], say: 'You can be sacked with no reason given until you have been there two years.' }, ...reel.scenes.slice(1)] }));
    const after = await (await fetch(`${local}/r/${await ask()}/play.json`)).json();
    assert.equal(asked.length, 3, 'written afresh');
    assert.doesNotMatch(JSON.stringify(after.reel), /two years/);
    const old = (say) => ofAnOldRule({ scenes: [{ say }] });
    for (const say of ['Unfair dismissal needs two years in the job.', 'Work there for 2 years, and your boss needs a fair reason to sack you.', 'You have three months less a day to go to a tribunal.', 'Your boss can fire you for almost any reason in your first two years.', 'They can let you go in the first 24 months.', 'To lose your job unfairly, you need 2+ years there.', 'After two\u00a0years, a boss cannot just get rid of you.']) assert.equal(old(say), true, say);
    for (const say of ['Unfair dismissal needs six months in the job.', 'A puppy is grown up at two years.', 'Wolsey was dismissed in 1529.', 'You have six months less a day to go to a tribunal, and had three months before October 2026.', 'A tribunal may take a year.', 'Let the dough go cold for two hours.', 'A referee was unfair twice in two matches.']) assert.equal(old(say), false, say);
  });

  it('is not kept when it looked up the latest, or could not because the day\'s searches were used up, and its searches go in the day book', async () => {
    const searched = (question) => (/scores/.test(question) ? { searches: 2, spent: false } : /news/.test(question) ? { searches: 0, spent: true } : { searches: 0, spent: false });
    const { store, asked, server } = service('typed-searched', { kept: { typed: true }, general: () => true, searched });
    const local = await listening(server);
    const ids = [];
    for (const question of ['What are the football scores?', 'What is in the news?', 'Why is the sky blue?']) {
      ids.push((await (await tryWith(local, { notes: [question] })).json()).id);
      await server.kept();
    }
    assert.equal(asked.length, 3);
    assert.deepEqual((await store.folders('saved')).filter((key) => key !== 'made'), [keyOf('Why is the sky blue?')], 'Claude called all three general: only the one that could have searched and did not is kept');
    const day = new Date().toISOString().slice(0, 10);
    const entries = await Promise.all(ids.map(async (id) => JSON.parse(await store.get(`daybook/${day}/${id}.json`))));
    assert.deepEqual(entries.map((entry) => entry.searches), [2, undefined, undefined], 'the searches made, which are paid for one by one');
  });

  it('is only kept where the service is asked to keep them', async () => {
    const { store, asked, server } = service('typed-off', { general: () => true });
    const local = await listening(server);
    for (let i = 0; i < 2; i += 1) { await tryWith(local, { notes: ['Why is the sky blue?'] }); await server.kept(); }
    assert.equal(asked.length, 2);
    assert.deepEqual(await store.folders('saved'), []);
  });

  it('is kept however long ago it was made, and whatever the reel maker is now', async () => {
    const clock = { now: Date.UTC(2026, 11, 11) };
    const { store, asked, server } = service('typed-days', { kept: { typed: true, now: () => clock.now }, general: () => true });
    const local = await listening(server);
    const ask = async () => { const answer = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json(); await server.kept(); return answer; };
    await ask();
    clock.now += 29 * DAY;
    await ask();
    assert.equal(asked.length, 1, 'given on the 29th day');
    clock.now += 400 * DAY;
    await ask();
    assert.equal(asked.length, 1, 'and more than a year on: it no longer goes after 30 days');
    assert.equal(await server.saved.sweep(), 0, 'nor does a start clear it');

    // another reel maker takes none of them away when it starts, and gives them all out as they are
    await server.saved.keep(TRY_ONE[0], (await ask()).id, { example: true });
    const before = (await store.list('saved')).sort();
    const changed = new Saved({ reels: server.saved.reels, examples: TRY_ONE, print: 'another', typed: true, now: () => clock.now });
    assert.equal(await changed.sweep(), 0);
    assert.deepEqual((await store.list('saved')).sort(), before.filter((key) => !key.startsWith('saved/made/') || key.includes(new Date(clock.now).toISOString().slice(0, 10))));
    assert.equal((await changed.give('Why is the sky blue?', { place: 'GB' })).state, 'ready');
    assert.ok(await changed.give(TRY_ONE[0]));

    // one taken off the list (a weak or wrong reel) stays in the store, but is given to nobody, so its words typed are written afresh
    const kept = (await store.list('saved')).sort();
    const dropped = new Saved({ reels: server.saved.reels, examples: TRY_ONE.slice(1), print: 'another', typed: true, now: () => clock.now });
    assert.equal(await dropped.give(TRY_ONE[0]), null, 'not given once it is off the list');
    assert.equal(await dropped.give(TRY_ONE[0], { place: 'GB' }), null, 'nor to somebody in the UK, where a typed question is kept under the same key');
    assert.deepEqual((await store.list('saved')).sort(), kept, 'and nothing kept is taken away');
  });

  it('is given whatever drawing an old page asks for, as every reel is drawn the one way', async () => {
    const { asked, server } = service('typed-effort', { kept: { typed: true }, general: () => true });
    const local = await listening(server);
    const ask = async (effort) => { await tryWith(local, { notes: ['Why is the sky blue?'], ...(effort ? { effort } : {}) }); await server.kept(); };
    await ask();
    await ask('low');
    await ask('high');
    assert.equal(asked.length, 1, 'the one kept answers everybody');
  });

  it('is kept only so many times in a day', async () => {
    const { store, asked, server } = service('typed-cap', { kept: { typed: true, typedPerDay: 2 }, general: () => true });
    const local = await listening(server);
    for (const question of ['Why is the sky blue?', 'Why is grass green?', 'Why is snow white?']) { await tryWith(local, { notes: [question] }); await server.kept(); }
    assert.equal(asked.length, 3);
    assert.equal((await store.folders('saved')).filter((name) => name !== 'made').length, 2);
  });
});

describe('a question that may be somebody\'s own trouble', () => {
  it('is kept for the next to ask it only once Claude has said that nothing is wrong, however late that is', async () => {
    // "Do grown ups keep secrets with children?" was kept for strangers where Claude was away as it was asked: no answer counted as a yes (25 Dec 2026)
    let kind = null, film = 'ordinary', late = null;
    const { reels, server } = service('unheard', { kept: { typed: true }, general: () => true, momentOf: async (_words, { made = false } = {}) => { if (made) return film; await late; return kind; } }), local = await listening(server);
    const asks = async (question, before = () => {}) => {
      const { id } = await (await tryWith(local, { notes: [question] })).json();
      await server.written();
      await reels.idle();
      before();
      await server.kept();
      return [(await reels.status(id)).state, Boolean(await server.saved.kept(question))];
    };
    for (const [question, says, does, kept] of [
      ['Do grown ups keep secrets with children?', null, 'ordinary', false], ['Do grown ups keep secrets with children?', 'unsure', 'ordinary', false], ['Do grown ups keep secrets with children?', 'child', 'ordinary', false],
      ['Do grown ups keep secrets with children?', 'ordinary', 'child', false], ['Do grown ups keep secrets with children?', 'ordinary', 'ordinary', true],
      ['How do trams work?', 'everyday', 'worry', true], ['Why is the sea salty?', 'ordinary', null, true]   // a film Claude could not be asked about says nothing against the question
    ]) {
      [kind, film] = [says, does];
      assert.deepEqual(await asks(question), ['ready', kept], `${question} ${says}, ${does}`);
    }
    // its reel is ready before Claude has said, and does not wait: it is kept once Claude has
    for (const [question, says, kept] of [['Why do bees hum?', 'ordinary', true], ['Why do some adults have secrets?', 'child', false]]) {
      let known;
      [kind, film, late] = [says, 'ordinary', new Promise((done) => { known = done; })];
      assert.deepEqual(await asks(question, known), ['ready', kept], question);
    }
  });
});

describe('a question somebody typed, asked again while it is written', () => {
  // thirty people typing one question from a post in the same half minute had thirty reels written, read and paid for, and
  // used the whole day's thirty (launch crowd, 18 Dec 2026)
  const crowd = (name, options = {}) => {
    const made = service(name, { kept: { typed: true }, general: () => true, ...options });
    let free = () => {};
    made.hold.until = new Promise((ok) => { free = ok; });
    return { ...made, free };
  };
  const settled = async (server, reels) => { await server.written(); await reels.idle(); await server.kept(); await reels.idle(); };

  it('is written once, and each who asked has a reel of their own of it, counted as none of the day\'s', async () => {
    const tries = new RateLimit({ perHour: 1000, perDay: 2 });
    const said = [];
    const { store, reels, asked, server, free } = crowd('crowd', { limits: { tries }, log: (line) => said.push(line) });
    const local = await listening(server);
    const first = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    await new Promise((ok) => { setTimeout(ok, 50); });
    const more = await Promise.all([1, 2, 3].map(() => tryWith(local, { notes: ['why is the SKY blue'] }).then((res) => res.json())));
    assert.ok(more.every((one) => one.id && one.key), 'each let in, with a key of their own');
    assert.equal(new Set([first.id, ...more.map((one) => one.id)]).size, 4);
    assert.equal((await reels.status(more[0].id)).state, 'writing', 'waiting as the first does');
    assert.equal(reels.writing.size, 1, 'and only the first counts as being written (full())');
    assert.equal((await tryWith(local, { notes: ['Why is the sea salty?'] })).status, 200, 'the day still has its second');
    free();
    await settled(server, reels);
    assert.equal(asked.length, 2, 'the sky written once');
    for (const one of [first, ...more]) {
      const play = await (await fetch(`${local}/r/${one.id}/play.json`)).json();
      assert.deepEqual([play.state, play.title, play.clips.length], ['ready', 'Why is the sky blue', 2], one.id);
    }
    assert.deepEqual((await reels.status(more[0].id)).topic, 'science', 'with what its status says of it');
    const day = new Date().toISOString().slice(0, 10), line = JSON.parse(await store.get(`daybook/${day}/${more[0].id}.json`));
    assert.deepEqual([line.how, line.kept], ['a kept copy', { match: 'same words' }], 'in the day book as a copy');
    assert.equal(said.filter((one) => /a typed question's reel is kept/.test(one)).length, 2, 'the sky kept once, and the sea');
    const next = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    assert.equal((await reels.status(next.id)).state, 'ready', 'the next is given the kept one at once');
    assert.equal(asked.length, 2);
  });

  // what the fact check found was put right in the first one's reel alone: where that was deleted as it was read, everybody beside it had the words as they were before (25 Dec 2026)
  for (const gone of [false, true]) {
    it(`has its facts put right for each who asked, ${gone ? 'though the first is deleted before they are checked' : 'and says the same of them as the first'}`, async () => {
      let answer;
      const checked = new Promise((ok) => { answer = ok; }), found = { words: [{ scene: 2, say: 'And then the true rest.' }], refused: 0, taught: 'What is true of the sky.', questioned: 1, cents: 1.2 };
      const { store, reels, server, free } = crowd(`crowd-facts-${gone}`, { facts: () => checked }), local = await listening(server), ask = async () => (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
      const first = await ask();
      await new Promise((ok) => { setTimeout(ok, 50); });
      const second = await ask();
      free();
      for (let i = 0; i < 400 && !['queued', 'recording'].includes((await reels.status(second.id)).state); i++) await new Promise((ok) => { setTimeout(ok, 5); });
      assert.equal((await reels.status(second.id)).facts, 'checking', 'the same check, asked for once');
      if (gone) assert.equal((await fetch(`${local}/r/${first.id}`, { method: 'DELETE', headers: { origin: 'https://reels.example', 'x-reel-key': first.key } })).status, 200);
      answer(found);
      await settled(server, reels);
      const status = await reels.status(second.id);
      assert.deepEqual([status.state, status.facts, status.taught], ['ready', 'mended', 'What is true of the sky.']);
      assert.equal((await reels.reel(second.id)).scenes[1].say, 'And then the true rest.');
      const play = await (await fetch(`${local}/r/${second.id}/play.json`)).json();
      assert.ok(play.clips.some((clip) => clip.text === 'And then the true rest.'), 'and it is read out so');
      if (!gone) assert.equal(status.seconds, (await reels.status(first.id)).seconds);
      const day = new Date().toISOString().slice(0, 10), line = JSON.parse(await store.get(`daybook/${day}/${second.id}.json`));
      assert.equal(line.facts?.cents ?? 0, 0, 'and it is paid for once');
    });
  }

  it('is given to each who asked though the store is in trouble for a moment as it is read', async () => {
    // it was looked after by one job, which ended at the first error: whoever waited beside the first waited for ever (25 Dec 2026)
    const { reels, server, free } = crowd('crowd-trouble'), local = await listening(server), ask = async () => (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    await ask();
    await new Promise((ok) => { setTimeout(ok, 50); });
    const second = await ask(), follow = reels.follow.bind(reels);
    let times = 0;
    reels.follow = async (...given) => { if (times++ < 2) throw new Error('the store could not read: 503'); return follow(...given); };
    free();
    await settled(server, reels);
    assert.equal((await reels.status(second.id)).state, 'ready');
    assert.ok(times > 2);
  });

  it('is written afresh for one asked from another place, or in another voice', async () => {
    const { reels, asked, server, free } = crowd('crowd-apart');
    const local = await listening(server);
    await Promise.all([
      tryWith(local, { notes: ['Why is the sky blue?'] }),
      tryWith(local, { notes: ['Why is the sky blue?'] }, { 'x-reel-place': 'FR' }),
      tryWith(local, { notes: ['Why is the sky blue?'], narrator: 'peter' }, {})
    ]);
    free();
    await settled(server, reels);
    assert.equal(asked.length, 2, 'France has its own; Peter is who reads here anyway, so he joins');
  });

  it('asks whoever joined it to make it again where the first was deleted while it was written, as it let them in for nothing', async () => {
    const { reels, asked, server, free } = crowd('crowd-gone');
    const local = await listening(server);
    const first = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    const second = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    assert.equal((await fetch(`${local}/r/${first.id}`, { method: 'DELETE', headers: { origin: 'https://reels.example', 'x-reel-key': first.key } })).status, 200);
    for (let tries = 0; (await reels.status(second.id)).state === 'writing'; tries++) {
      assert.ok(tries < 500, 'it is told');
      await new Promise((ok) => { setTimeout(ok, 2); });
    }
    assert.deepEqual(await reels.status(second.id).then((s) => [s.state, s.error]), ['failed', 'That reel could not be made. Make it again.']);
    const third = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    free();
    await settled(server, reels);
    assert.equal((await reels.status(third.id)).state, 'ready', 'one asked after it went is written in its place');
    assert.equal(asked.length, 2);
  });

  it('is written for whoever asks next where the first press broke before its reel was begun, and nobody waits for one that never comes', async () => {
    const tries = new RateLimit({ perHour: 1000, perDay: 20 }), claim = tries.claim.bind(tries);
    let breaks = 1;
    tries.claim = async (counted) => { if (breaks) { breaks -= 1; await new Promise((ok) => { setTimeout(ok, 60); }); throw new Error('the database did not answer'); } return claim(counted); };
    const { reels, server, free } = crowd('crowd-broken', { limits: { tries } }), local = await listening(server);
    const broken = tryWith(local, { notes: ['Why is the sky blue?'] });
    await new Promise((ok) => { setTimeout(ok, 20); });
    const beside = tryWith(local, { notes: ['why is the SKY blue'] });   // pressed while the first was still being let in
    assert.ok((await broken).status >= 500);
    const second = await Promise.race([beside, new Promise((ok) => { setTimeout(ok, 5000, { status: 'still waiting' }).unref(); })]);
    assert.equal(second.status, 200);
    free();
    await settled(server, reels);
    assert.equal((await reels.status((await second.json()).id)).state, 'ready');
  });

  it('joins the one written in its place where the first was deleted, if there is one by then', async () => {
    // it looks at how the first is getting on only now and then (`every`): a press in between has begun another
    const { reels, asked, server, free } = crowd('crowd-next', { kept: { typed: true, every: 300 } });
    const local = await listening(server);
    const first = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    const second = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    assert.equal((await fetch(`${local}/r/${first.id}`, { method: 'DELETE', headers: { origin: 'https://reels.example', 'x-reel-key': first.key } })).status, 200);
    const third = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    free();
    await settled(server, reels);
    for (const one of [second, third]) assert.equal((await reels.status(one.id)).state, 'ready', one.id);
    assert.equal(asked.length, 2, 'the deleted one, and the one in its place');
  });

  it('fails as the first did where no reel can be made just now', async () => {
    let away = false;
    const { reels, asked, server, free } = crowd('crowd-paused', { general: () => { if (away) throw new TryError(PAUSED_SAYS, { free: true, paused: true }); return true; } });
    const local = await listening(server);
    const first = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    const second = await (await tryWith(local, { notes: ['Why is the sky blue?'] })).json();
    away = true;
    free();
    await settled(server, reels);
    for (const one of [first, second]) assert.deepEqual(await reels.status(one.id).then((s) => [s.state, s.paused]), ['failed', true], one.id);
    assert.equal(asked.length, 1);
  });

  it('is never joined by a question that is somebody\'s own, or that hangs on the day', async () => {
    const { reels, asked, server, free } = crowd('crowd-own');
    const local = await listening(server);
    await Promise.all(['Why does my boiler lose pressure?', 'Why does my boiler lose pressure?', 'How many days is it until Christmas?', 'How many days is it until Christmas?'].map((question) => tryWith(local, { notes: [question] })));
    free();
    await settled(server, reels);
    assert.equal(asked.length, 4);
  });
});

describe('a question that means the same as one kept', () => {
  const DAY = 86_400_000;
  const PAIRS = JSON.parse(readFileSync(root('test/fixtures/alike-pairs.json'), 'utf8'));
  const day = () => new Date().toISOString().slice(0, 10);

  /** Stands in for Claude Haiku (createJudge in alike.mjs): the same only for the pairs that are, and notes what it was asked. */
  function judgeOf({ fails = false } = {}) {
    const same = new Set(PAIRS.same.map(([a, b]) => `${tidy(a)}|${tidy(b)}`));
    const asked = [];
    const judge = async (question, before) => {
      asked.push({ question, before });
      if (fails) return null;
      return { same: before.findIndex((kept) => same.has(`${kept}|${tidy(question)}`)), cents: 0.02 };
    };
    return { judge, asked };
  }

  it('is given the reel kept for the other at once, and the day book says so, with what the check cost', async () => {
    const said = [], { judge, asked: checked } = judgeOf();
    const { store, asked, server, writer } = service('alike-same', { kept: { typed: true, judge }, general: () => true, log: (line) => said.push(line) });
    // the pictures that fit a reel are begun for its writer before a kept one is looked for (hints.mjs), and stopped when one is given
    const begun = [], givenUp = [];
    writer.ahead = (source) => { begun.push(source.notes[0]); return () => givenUp.push(source.notes[0]); };
    const local = await listening(server);
    const keptOnes = [...new Set(PAIRS.same.map(([kept]) => kept))];
    for (const kept of keptOnes) { await tryWith(local, { notes: [kept] }); await server.kept(); }
    assert.equal(asked.length, keptOnes.length);
    const checks = checked.length;   // a kept one asked afresh may be checked against those kept before it
    for (const [kept, typed] of PAIRS.same) {
      const given = await (await tryWith(local, { notes: [typed] })).json();
      assert.equal(asked.length, keptOnes.length, `nothing is written for "${typed}"`);
      const play = await (await fetch(`${local}/r/${given.id}/play.json`)).json();
      assert.deepEqual([play.state, play.title], ['ready', kept.replace(/\?$/, '')], typed);
      assert.ok(given.key, 'a reel of their own, with a key');
      assert.deepEqual(JSON.parse(await store.get(`daybook/${day()}/${given.id}.json`)).kept, { match: 'same meaning', cents: 0.02 });
    }
    assert.equal(checked.length - checks, PAIRS.same.length);
    assert.ok(said.includes('saved: a typed question was given the reel kept for one that means the same (2 scenes, 14 seconds)'));
    assert.deepEqual(givenUp, PAIRS.same.map(([, typed]) => typed), 'each one begun for a reel not written was stopped');
    assert.deepEqual(begun, [...keptOnes, ...givenUp], 'and only those that were written were not');

    // the same words again are known to mean the same, so Claude is not asked a second time; and a kept one's own words need no check
    const again = await (await tryWith(local, { notes: [PAIRS.same[0][1]] })).json();
    assert.deepEqual(JSON.parse(await store.get(`daybook/${day()}/${again.id}.json`)).kept, { match: 'same meaning' });
    const own = await (await tryWith(local, { notes: [PAIRS.same[0][0]] })).json();
    assert.deepEqual(JSON.parse(await store.get(`daybook/${day()}/${own.id}.json`)).kept, { match: 'same words' });
    // made from a kept copy, it is still the visitor's: asked for on the website, from where they are
    assert.deepEqual((({ way, place }) => ({ way, place }))(JSON.parse(await store.get(`daybook/${day()}/${own.id}.json`))), { way: 'website', place: 'GB' });
    assert.equal(checked.length - checks, PAIRS.same.length);
    assert.equal(asked.length, keptOnes.length);
  });

  it('is made afresh when it asks something else, and what the check cost is counted with it', async () => {
    const { judge, asked: checked } = judgeOf();
    // a title no longer than a title may be, as the questions with words tacked on are long
    const { store, reels, asked, server } = service('alike-different', { kept: { typed: true, judge }, general: () => true, written: (question) => ({ ...reelOf(question), title: question.slice(0, 40) }) });
    const local = await listening(server);
    const keptOnes = [...new Set(PAIRS.different.map(([kept]) => kept))];
    for (const kept of keptOnes) { await tryWith(local, { notes: [kept] }); await server.kept(); }
    for (const [, typed] of PAIRS.different) {
      const before = asked.length, checks = checked.length;
      const made = await (await tryWith(local, { notes: [typed] })).json();
      await server.written();
      await reels.idle();
      await server.kept();
      assert.equal(asked.length, before + 1, `"${typed}" is written`);
      assert.equal(asked.at(-1).notes[0], typed);
      const line = JSON.parse(await store.get(`daybook/${day()}/${made.id}.json`));
      assert.deepEqual(line.kept, checked.length > checks ? { cents: 0.02 } : undefined, typed);
    }
    assert.ok(checked.length >= PAIRS.different.length - 2, 'most were close enough for Claude to be asked');
    assert.ok(checked.every(({ before }) => before.length <= 3), 'never more than a few at a time');
  });

  // bug hunt, 18 Dec 2026: a parent's "how do chamelions change colour its for my sons homework" was written afresh, for the
  // price of a reel and the device's one free reel of the day, with "how do chameleons change colour" kept: Claude was never asked
  it('is given to a question that says I, me or my, which is never kept itself, and Claude still tells somebody\'s own apart', async () => {
    const { judge, asked: checked } = judgeOf();
    const { asked, server } = service('alike-mine', { kept: { typed: true, judge }, general: () => true });
    const local = await listening(server);
    const [kept, typed] = PAIRS.same.find(([, words]) => /homework/.test(words));
    await tryWith(local, { notes: [kept] });
    await server.kept();
    assert.equal(impersonal(typed), false, 'a question the rules would never keep');
    assert.equal((await server.saved.alike(typed, 'GB'))?.entry?.question, tidy(kept), 'set beside the kept one, and found');
    const given = await (await tryWith(local, { notes: [typed] })).json();
    await server.kept();
    assert.equal(asked.length, 1, 'nothing is written for it');
    const play = await (await fetch(`${local}/r/${given.id}/play.json`)).json();
    assert.deepEqual([play.state, play.title], ['ready', kept.replace(/\?$/, '')]);
    // a question about somebody's own is set beside the kept one too, and written afresh where Claude says it asks another thing
    const [vet, mine] = PAIRS.different.find(([, words]) => /my cat/.test(words));
    await tryWith(local, { notes: [vet] });
    await server.kept();
    const made = await (await tryWith(local, { notes: [mine] })).json();
    await server.kept();
    assert.equal(checked.at(-1).question, mine, 'Claude was asked');
    assert.equal(asked.at(-1).notes[0], mine, 'and said it is not the same, so it is written');
    assert.ok(made.id);
    // and neither, being somebody's own, is kept for anybody else, wherever they asked from
    for (const question of [typed, mine]) for (const place of ['GB', 'everywhere', null]) assert.equal(await server.saved.kept(question, place), null, `${question} in ${place}`);
  });

  it('is never checked when it hangs on the day, nor where typed questions are not kept', async () => {
    const { judge, asked: checked } = judgeOf();
    const { asked, server } = service('alike-never', { kept: { typed: true, judge }, general: () => true });
    const local = await listening(server);
    for (const [kept] of PAIRS.never) { await tryWith(local, { notes: [kept] }); await server.kept(); }
    for (const [, typed] of PAIRS.never) { await tryWith(local, { notes: [typed] }); await server.kept(); }
    assert.equal(checked.length, 0);
    assert.equal(new Set(asked.map((source) => source.notes[0])).size, PAIRS.never.length * 2, 'each written');

    const off = judgeOf(), notKept = service('alike-off', { kept: { judge: off.judge }, general: () => true });
    const there = await listening(notKept.server);
    for (const [kept, typed] of PAIRS.same.slice(0, 2)) for (const question of [kept, typed]) { await tryWith(there, { notes: [question] }); await notKept.server.kept(); }
    assert.equal(off.asked.length, 0);
    assert.equal(notKept.asked.length, 4);
  });

  // bug hunt, 18 Dec 2026: "can you tell me why the sky is blue" was told the day's reels were all made, with "why is the sky
  // blue" kept. Turned away, a kept reel is the one thing that still plays, so a few checks a connection a day are allowed
  it('is still found once the visitor is turned away, at most a few checks a connection a day, though one kept for its own words always is', async () => {
    const { judge, asked: checked } = judgeOf();
    const limits = { tries: new RateLimit({ perHour: 1, perDay: 100 }), kept: new RateLimit({ perHour: KEPT_PER_HOUR, perDay: Infinity }), refusedChecks: new EachDay({ perDay: 2 }) };
    const { asked, server } = service('alike-hour', { kept: { typed: true, judge }, general: () => true, limits, trustProxy: 1 });
    const local = await listening(server);
    await tryWith(local, { notes: ['How do bees make honey?'] }, { 'x-forwarded-for': '203.0.113.50' });
    await server.kept();
    const from = { 'x-forwarded-for': '203.0.113.51' };
    assert.equal((await tryWith(local, { notes: ['How do bees make wax?'] }, from)).status, 200);
    await server.kept();
    assert.deepEqual([checked.length, asked.length], [1, 2], 'the first is checked, and written');
    // past their hour: Claude is asked, and one that means the same is given, free and at once
    const given = await tryWith(local, { notes: ['how is honey made by bees'] }, from);
    assert.equal(given.status, 200);
    const play = await (await fetch(`${local}/r/${(await given.json()).id}/play.json`)).json();
    assert.deepEqual([play.state, play.title], ['ready', 'How do bees make honey']);
    // one that does not is turned away as before, its check counted
    const refused = await tryWith(local, { notes: ['Why do bees die in winter?'] }, from);
    assert.equal(refused.status, 429);
    assert.equal((await refused.json()).hour, true);
    assert.deepEqual([checked.length, asked.length], [3, 2]);
    // and the connection's two a day are used: Claude is asked nothing more for it, though it means the same
    assert.equal((await tryWith(local, { notes: ['I have always wondered how bees make honey'] }, from)).status, 429);
    assert.equal(checked.length, 3);
    const own = await tryWith(local, { notes: ['How do bees make honey?'] }, from);
    assert.equal(own.status, 200, 'the reel kept for its very words costs nothing, so it is given');
    assert.equal(checked.length, 3);
    // a question matched before is known, and costs no check
    assert.equal((await tryWith(local, { notes: ['how is honey made by bees'] }, from)).status, 200);
    assert.equal(checked.length, 3);
  });

  it('asks nobody whether it means the same once the visitor is turned away where no few checks are allowed', async () => {
    const { judge, asked: checked } = judgeOf();
    const limits = { tries: new RateLimit({ perHour: 1, perDay: 100 }), kept: new RateLimit({ perHour: KEPT_PER_HOUR, perDay: Infinity }) };
    const { server } = service('alike-hour-none', { kept: { typed: true, judge }, general: () => true, limits, trustProxy: 1 });
    const local = await listening(server);
    await tryWith(local, { notes: ['How do bees make honey?'] }, { 'x-forwarded-for': '203.0.113.50' });
    await server.kept();
    assert.equal(checked.length, 0);
    assert.equal((await tryWith(local, { notes: ['how is honey made by bees'] }, { 'x-forwarded-for': '203.0.113.50' })).status, 429);
    assert.equal(checked.length, 0);
  });

  it('is made afresh when the check could not be made, at no cost', async () => {
    const { judge, asked: checked } = judgeOf({ fails: true });
    const { store, asked, server } = service('alike-fails', { kept: { typed: true, judge }, general: () => true });
    const local = await listening(server);
    const [kept, typed] = PAIRS.same[0];
    await tryWith(local, { notes: [kept] });
    await server.kept();
    const made = await (await tryWith(local, { notes: [typed] })).json();
    await server.kept();
    assert.deepEqual([checked.length, asked.length], [1, 2]);
    assert.equal(JSON.parse(await store.get(`daybook/${day()}/${made.id}.json`)).kept, undefined);
  });

  it('is given one made by the reel maker as it was, and finds the kept ones after a restart', async () => {
    const clock = { now: Date.UTC(2026, 11, 13) };
    const { judge, asked: checked } = judgeOf();
    const { asked, server } = service('alike-kept', { kept: { typed: true, judge, now: () => clock.now }, general: () => true });
    const local = await listening(server);
    const [kept, typed] = PAIRS.same[1];
    await tryWith(local, { notes: [kept] });
    await server.kept();
    await tryWith(local, { notes: [typed], effort: 'high' });
    await server.kept();
    assert.deepEqual([asked.length, checked.length], [1, 1], 'an effort an old page sends changes nothing: it is given the one kept');

    // a service started afresh reads what is kept, and its words, from the store
    const [volcano, erupts] = PAIRS.same[2];
    await tryWith(local, { notes: [volcano] });
    await server.kept();
    const later = new Saved({ reels: server.saved.reels, print: server.saved.print, typed: true, judge, now: () => clock.now });
    assert.ok(await later.give(erupts, { place: 'GB' }), 'matched by meaning after a restart');
    assert.deepEqual(checked.slice(1).map(({ before }) => before), [[tidy(volcano)]], 'set beside the kept question, tidied, and only the one like it');

    clock.now += 400 * DAY;
    assert.ok(await new Saved({ reels: server.saved.reels, print: server.saved.print, typed: true, judge, now: () => clock.now }).give(erupts, { place: 'GB' }), 'more than a year on, still given: nothing goes after 30 days');
    const changed = new Saved({ reels: server.saved.reels, print: 'another', typed: true, judge, now: () => clock.now });
    assert.ok(await changed.give(erupts, { place: 'GB' }), 'one made by the reel maker as it was is given too');
    assert.equal(await changed.sweep(), 0);
    assert.equal(changed.index.size, 2);
  });

  /** A store of `many` kept questions besides `kept`, whose key sorts last, as a year of them would be: { store, reels }. */
  async function keptMany(name, kept, many = 2000) {
    const store = new DiskStore(join(tmp, name)), reels = new Reels({ store, record: fakeRecord, video: fakeVideo });
    const entry = (key, question) => JSON.stringify({ key, at: '1766000000000', print: 'p', made: '2026-12-17T00:00:00.000Z', question, place: 'GB', whole: false, title: 'T', scenes: 3, seconds: 20 });
    for (let i = 0; i < many; i += 100) {
      await Promise.all(Array.from({ length: Math.min(100, many - i) }, (_, j) => {
        const key = `a${String(i + j).padStart(31, '0')}`;
        return store.put(`saved/${key}/entry.json`, entry(key, `why do lab things number ${i + j} happen`));
      }));
    }
    await store.put(`saved/${'f'.repeat(32)}/entry.json`, entry('f'.repeat(32), tidy(kept)));
    return { store, reels };
  }

  /** Holds every read of a kept reel's entry in `store` until the promise it gives is opened. */
  function heldEntries(store) {
    let open;
    const held = new Promise((ok) => { open = ok; }), get = store.get.bind(store);
    store.get = async (key) => {
      if (/^saved\/[^/]+\/entry\.json$/.test(key)) await held;
      return get(key);
    };
    return open;
  }

  // scale hunt, 18 Dec 2026: straight after a start the index held 64 of 5,001 kept questions, read one entry at a time, and
  // a question that meant the same as one kept was written afresh for 27 seconds; about 4 minutes at a year's 36,000
  it('is matched by meaning to every kept question from the first after a start, however many are kept (scale hunt F2)', async () => {
    const { judge, asked } = judgeOf();
    const [kept, typed] = PAIRS.same[1];
    const { store, reels } = await keptMany('alike-many', kept);
    await new Saved({ reels, typed: true, judge }).indexed();   // a start before this one, which wrote the file of them
    const open = heldEntries(store);   // and the entries themselves read as slowly as you like
    const started = new Saved({ reels, typed: true, judge, wait: async () => {} });
    assert.equal((await started.alike(typed, 'GB'))?.entry?.question, tidy(kept), 'found at once, though it sorts last');
    assert.equal(asked.length, 1);
    assert.ok(asked[0].before.includes(tidy(kept)));
    open();
    await started.indexed();
    assert.equal(started.index.size, 2001);
  });

  it('waits for every kept question to be read where there is no file of them yet, so it never matches against a few', async () => {
    const { judge } = judgeOf();
    const [kept, typed] = PAIRS.same[1];
    const { store, reels } = await keptMany('alike-first', kept, 300);
    const open = heldEntries(store);
    const started = new Saved({ reels, typed: true, judge, wait: async () => {} });
    let done = false;
    const meant = started.alike(typed, 'GB').then((found) => { done = true; return found; });
    await new Promise((ok) => setTimeout(ok, 50));
    assert.equal(done, false, 'not answered from none of them');
    open();
    assert.equal((await meant)?.entry?.question, tidy(kept));
    assert.equal(Object.keys(JSON.parse(await store.get('saved/index.json')).entries).length, 301, 'and the file of them is written for the next start');
  });

  it('keeps the file of kept questions up to date as reels are kept and go, never writing one of only a few', async () => {
    const { judge } = judgeOf();
    const { store, server } = service('alike-file', { kept: { typed: true, judge }, general: () => true });
    const local = await listening(server);
    const [kept, typed] = PAIRS.same[1];
    await tryWith(local, { notes: [kept] });
    await server.kept();
    await server.saved.settled();
    const key = keyOf(kept, 'GB'), file = async () => JSON.parse(await store.get('saved/index.json')).entries;
    assert.deepEqual(Object.keys(await file()), [key], 'kept, it is in the file');
    assert.equal((await file())[key].question, tidy(kept));
    // a new start reads it, and is matched at once
    const again = new Saved({ reels: server.saved.reels, typed: true, judge });
    const open = heldEntries(store);
    assert.equal((await again.alike(typed, 'GB'))?.entry?.question, tidy(kept));
    open();
    // and once it is taken away, it is out of the file too
    assert.equal(await again.gone(key, 'a test', JSON.parse(await store.get(`saved/${key}/entry.json`))), true);
    await again.settled();
    assert.deepEqual(await file(), {});
    // where there is no file, nothing kept or taken away writes one: a file of only those would be trusted at the next start
    await store.remove('saved/index.json');
    const other = new Saved({ reels: server.saved.reels, typed: true, judge });
    other.list({ key, at: '1', question: tidy(kept), scenes: 2, seconds: 9 });
    await other.settled();
    assert.equal(await store.get('saved/index.json'), null);
  });

  it('is only matched to one kept for the same place', async () => {
    const { judge, asked: checked } = judgeOf();
    const { asked, server } = service('alike-places', { kept: { typed: true, judge }, general: () => true });
    const local = await listening(server);
    const [kept, typed] = PAIRS.same[0];
    await tryWith(local, { notes: [kept] }, { 'x-reel-place': 'GB-SCT' });
    await server.kept();
    await tryWith(local, { notes: [typed] }, { 'x-reel-place': 'US' });
    await server.kept();
    assert.deepEqual([asked.length, checked.length], [2, 0], 'made for Scotland, it is not set beside a question asked in the United States');
    await tryWith(local, { notes: [typed] }, { 'x-reel-place': 'GB-SCT' });
    assert.deepEqual([asked.length, checked.length], [2, 1], 'and is given to one asked in Scotland');
  });
});

describe('a question somebody typed, from somewhere', () => {
  it('is kept for the place it was answered for, and given only to a visitor there', async () => {
    const { store, asked, server } = service('places', { kept: { typed: true }, general: () => true });
    const local = await listening(server);
    const question = 'How do you get a copy of a birth certificate?';
    const from = async (place) => {
      const answer = await (await tryWith(local, { notes: [question] }, place ? { 'x-reel-place': place } : { 'x-reel-place': '' })).json();
      await server.kept();
      return answer;
    };
    await from('GB-SCT');
    await from('GB-SCT');
    assert.equal(asked.length, 1, 'a second visitor in Scotland is given the one made there');
    assert.deepEqual(asked[0].where, { place: 'GB-SCT', zone: null }, 'and the writer was told where the first was');
    await from('GB-ENG');
    await from('US');
    assert.equal(asked.length, 3, 'one in England and one in the United States each have their own written');
    await from('anywhere');
    await from('anywhere');
    assert.equal(asked.length, 4, 'one made for nowhere in particular is kept for whoever says nowhere');
    assert.deepEqual(asked[3].where, { place: null, zone: null });
    await from(null);
    assert.equal(asked.length, 4, 'and for one whose browser says nothing of where they are');
    const places = await Promise.all((await store.folders('saved')).filter((key) => key !== 'made').map(async (key) => JSON.parse(await store.get(`saved/${key}/entry.json`)).place));
    assert.deepEqual(places.sort(), ['GB-ENG', 'GB-SCT', 'US', null].sort());
    assert.ok(await store.get(`saved/${keyOf(question, 'GB-SCT')}/entry.json`));
    assert.equal(await store.get(`saved/${keyOf(question)}/entry.json`), null, 'none was asked for from the UK as a whole');
  });

  it('is written once for the world where the writer says its answer is the same everywhere', async () => {
    const { reels, asked, server } = service('places-world', { kept: { typed: true }, general: () => true, reach: 'world' });
    const local = await listening(server);
    for (const place of ['GB-ENG', 'GB', 'AU', 'anywhere', 'US', 'US']) {
      const given = await (await tryWith(local, { notes: ['How do volcanoes erupt?'] }, { 'x-reel-place': place })).json();
      await server.kept();
      const status = await reels.status(given.id);
      assert.equal(status.state, 'ready', place);
      if (place === 'GB-ENG') assert.equal(status.reach, 'world', 'kept in its status, and no part of the reel');
      assert.equal((await reels.reel(given.id)).reach, undefined);
    }
    assert.equal(asked.length, 2, 'and once more for the US, in American English');
  });

  it('kept before places were known was made for the UK, and is the UK\'s; a thing to try is everyone\'s', async () => {
    const { store, asked, server, makeReady } = service('places-before', { kept: { typed: true }, general: () => true });
    const local = await listening(server);
    await tryWith(local, { notes: ['Why is the sky blue?'] });
    await server.kept();
    // as it was kept before: no place in its entry
    const at = `saved/${keyOf('Why is the sky blue?')}/entry.json`, { place, ...before } = JSON.parse(await store.get(at));
    assert.equal(place, 'GB');
    await store.put(at, JSON.stringify(before));
    const fresh = new Saved({ reels: server.saved.reels, print: server.saved.print, typed: true });
    assert.ok(await fresh.give('Why is the sky blue?', { place: 'GB' }), 'given in the UK');
    assert.equal(await fresh.give('Why is the sky blue?', { place: 'FR' }), null, 'not in France');
    assert.equal(await fresh.give('Why is the sky blue?', { place: null }), null, 'nor to one in no place');
    await makeReady();
    const writes = asked.length;
    for (const place of ['US', 'GB-NIR', 'anywhere']) {
      const press = await tryWith(local, { notes: [TRY_ONE[0]] }, { 'x-reel-place': place });
      assert.equal((await server.saved.reels.status((await press.json()).id)).state, 'ready', place);
    }
    assert.equal(asked.length, writes, 'a thing to try is given wherever it is asked from');
  });
});

describe('a kept reel in another voice', () => {
  const question = 'Why is the sky blue?';

  /** Reels that Speechify's voices read, Imogen unless another is chosen, and what they are kept in: one reel of `say`, kept, read by `by`. */
  /** A kept reel read by `by`, and all about it. `ours` false makes it one somebody typed, not one of the site's own things to try, which are given at once in a voice that has them (spoken.test.js). */
  async function keeping(name, { by = 'imogen', say = null, ours = true, ...options } = {}) {
    const store = new DiskStore(join(tmp, name)), read = [], looked = [], said = [];
    const how = { away: false, stuck: null };
    const record = async (dir, log, onLine, { voice, spare } = {}) => {
      if (how.stuck && spare) await how.stuck;
      if (how.away && spare) return { unread: true };
      await fakeRecord(dir);
      const { clips } = JSON.parse(readFileSync(join(dir, 'audio', 'manifest.json'), 'utf8')), fell = how.away && voice?.engine === 'speechify';
      const reader = !voice || fell ? { engine: 'pocket', voice: 'peter_yearsley' } : voice;
      read.push(readerOf(reader));
      for (const clip of clips) writeFileSync(join(dir, 'audio', clip.file), `${reader.voice} ${clip.text}`);
      if (how.held && voice) {   // its first line read, and the rest held back until the test lets it go
        onLine(1, clips.length, clips[0]);
        how.reached?.();
        await how.held;
      }
      writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ ...reader, clips }));
      return fell ? { peter: true } : {};
    };
    const critic = async (raw) => { looked.push(raw.title); return { raw, faults: [], wishes: [] }; };
    const reels = new Reels({ store, record, video: fakeVideo, picture: fakePicture, narrators: SPEECHIFY_NARRATORS, usual: 'imogen', critic });
    const saved = new Saved({ reels, examples: ours ? [question] : [], print: 'p', typed: true, every: 2, patience: 60_000, log: (line) => said.push(line), ...options });
    const first = await reels.begin('Your reel'), reel = reelOf(question);
    if (say) reel.scenes[1].say = say;
    await reels.write(first.id, reel, { narrator: by });
    await reels.idle();
    const entry = await saved.keep(question, first.id, { example: ours });
    const ask = async (narrator, how = {}) => {
      const given = await saved.give(question, { narrator, ...how });
      await reels.idle();
      await saved.settled();
      return given;
    };
    return { store, reels, saved, entry, read, looked, said, how, ask, at: `saved/${entry.key}/${entry.at}` };
  }

  it('is its own scenes read afresh once, and that reading is there at once for the next', async () => {
    const { store, reels, entry, read, looked, ask, at } = await keeping('voices');
    assert.deepEqual([read, looked.length], [['imogen'], 1]);
    const usual = await ask('imogen');
    assert.deepEqual([usual.state, usual.narrator], ['ready', 'imogen'], 'in the voice it was kept in, at once, saying whose it is');

    const first = await ask('hugh');
    assert.deepEqual([first.state, first.narrator, first.title], ['queued', 'hugh', 'Why is the sky blue']);
    assert.ok(first.key, 'it is the asker\'s own');
    const made = await reels.status(first.id);
    assert.deepEqual([made.state, made.narrator, made.video, made.reread], ['ready', 'hugh', 'ready', undefined]);
    assert.deepEqual([read, looked.length], [['imogen', 'hugh'], 1], 'the reading is all it cost: the critic is not asked again');
    assert.deepEqual((await reels.reel(first.id)).scenes.map((scene) => scene.say), (await reels.reel(usual.id)).scenes.map((scene) => scene.say));
    assert.match(String(await reels.file(first.id, 'audio/clip0.mp3')), /^hugh_32 /);

    const second = await ask('hugh');
    assert.deepEqual([second.state, second.narrator, second.video], ['ready', 'hugh', 'ready'], 'the next has it at once');
    assert.notEqual(second.id, first.id);
    assert.match(String(await reels.file(second.id, 'audio/clip0.mp3')), /^hugh_32 /);
    assert.equal(await store.get(`reels/${second.id}/reading.json`), null, 'and nothing of how it is kept');
    assert.equal(read.length, 2);
    assert.equal(readerOf(JSON.parse(await store.get(`${at}/audio/manifest.json`))), 'imogen', 'the one kept is as it was');
    assert.equal((await ask('imogen')).state, 'ready');
    assert.equal(entry.scenes, 2);
  });

  it('is read once however many ask for it in that voice while it is read, each given that reading as it comes', async () => {
    const { reels, saved, read, said, how } = await keeping('voices-at-once', { ours: false });
    let free = () => {};
    how.held = new Promise((ok) => { free = ok; });
    const given = await Promise.all([1, 2, 3].map(() => saved.give(question, { narrator: 'hugh' })));
    assert.equal(new Set(given.map((one) => one.id)).size, 3, 'a reel of their own each');
    assert.ok(given.every((one) => one.key && one.state === 'queued' && one.narrator === 'hugh'));
    const recording = async (id) => {
      for (let tries = 0; (await reels.status(id))?.state !== 'recording'; tries++) {
        assert.ok(tries < 500, `${id} is never recording`);
        await new Promise((ok) => { setTimeout(ok, 2); });
      }
    };
    await Promise.all(given.map((one) => recording(one.id)));
    for (const one of given) assert.equal((await reels.early(one.id))?.clips.length, 1, 'each may play the first line as soon as it is read');
    const late = await saved.give(question, { narrator: 'hugh', chosen: false });
    assert.equal(late.narrator, 'hugh', 'one a moment later, who chose nobody, joins it too');
    free();
    await reels.idle();
    await saved.settled();
    assert.deepEqual(read, ['imogen', 'hugh'], 'read once');
    for (const one of [...given, late]) {
      const now = await reels.status(one.id);
      assert.deepEqual([now.state, now.narrator, now.reread], ['ready', 'hugh', undefined]);
      assert.match(String(await reels.file(one.id, 'audio/clip1.mp3')), /^hugh_32 /);
    }
    assert.equal(said.filter((line) => /kept in Hugh's voice/.test(line)).length, 1, 'and kept once');
    assert.equal((await saved.give(question, { narrator: 'hugh' })).state, 'ready', 'and given at once after');
    assert.equal(read.length, 2);
  });

  describe('with a line put right since it was kept', () => {
    const mended = mends([{ was: 'And then the rest.', say: 'And then the rest of it.', caption: 'Then more.' }]);
    const says = async (reels, id) => (await reels.reel(id)).scenes.map((scene) => scene.say)[1];

    it('is read afresh so, once for each voice, the one it was kept in too, and what was handed out before stays as it was', async () => {
      const { store, reels, read, looked, ask, at } = await keeping('put-right');
      const before = await ask('imogen'), hugh = await ask('hugh');
      assert.deepEqual(read, ['imogen', 'hugh']);
      reels.mended = mended;

      const first = await ask('imogen');
      assert.deepEqual([first.state, first.narrator], ['queued', 'imogen'], 'read afresh by whoever it was kept in the voice of');
      const now = await reels.reel(first.id), clips = (await reels.manifest(first.id)).clips.map(({ text }) => text);
      assert.deepEqual(now.scenes.map(({ say, caption }) => [say, caption]), [['Why is the sky blue? First of all.', 'First.'], ['And then the rest of it.', 'Then more.']]);
      assert.deepEqual(clips, now.scenes.map(({ say }) => say), 'and heard as it is written');
      const next = await ask('imogen');
      assert.deepEqual([next.state, next.video, await says(reels, next.id)], ['ready', 'ready', 'And then the rest of it.'], 'the next has it at once');
      assert.deepEqual([read, looked.length], [['imogen', 'hugh', 'imogen'], 1], 'one reading is all it cost');

      const other = await ask('hugh');
      assert.deepEqual([other.state, await says(reels, other.id)], ['queued', 'And then the rest of it.'], 'nor is an old reading in another voice given');
      assert.equal((await ask('hugh')).state, 'ready');
      assert.equal(read.length, 4);

      for (const { id } of [before, hugh]) {
        assert.equal(await says(reels, id), 'And then the rest.');
        assert.ok((await reels.manifest(id)).clips.some(({ text }) => text === 'And then the rest.'), 'what somebody has already is said as it was, and heard so');
      }
      assert.equal(JSON.parse(await store.get(`${at}/reel.json`)).scenes[1].say, 'And then the rest.', 'nothing kept is changed');
    });

    it('is handed out as it was, in the voice asked for where it has been read in it, while it cannot be read', async () => {
      const { reels, saved, read, how, ask } = await keeping('put-right-away');
      await ask('hugh');
      reels.mended = mended;
      const asItWas = async (given, narrator) => {
        const now = await reels.status(given.id);
        assert.deepEqual([now.state, now.narrator, await says(reels, given.id)], ['ready', narrator, 'And then the rest.']);
        assert.ok((await reels.manifest(given.id)).clips.some(({ text }) => text === 'And then the rest.'), 'heard as it is written');
      };
      how.away = true;   // Speechify can read nothing: somebody who chose nobody never waits for Peter instead
      await asItWas(await ask('hugh', { chosen: false }), 'hugh');
      saved.away = Infinity;   // nor, once that is known, does anybody
      for (const narrator of ['hugh', 'imogen']) await asItWas(await ask(narrator), narrator);
      assert.deepEqual(read, ['imogen', 'hugh'], 'and nothing more is read');
    });

    it('is read once however many ask at once, each with the new line', async () => {
      const { reels, saved, read } = await keeping('put-right-at-once');
      reels.mended = mended;
      const given = await Promise.all([1, 2, 3].map(() => saved.give(question, { narrator: 'imogen' })));
      await reels.idle();
      await saved.settled();
      assert.deepEqual(read, ['imogen', 'imogen']);
      for (const { id } of given) assert.deepEqual([(await reels.status(id)).state, await says(reels, id)], ['ready', 'And then the rest of it.']);
    });
  });

  it('is given in the voice it was kept in to everyone who joined a reading that went', async () => {
    const { store, reels, saved, read, how, at } = await keeping('voices-at-once-gone');
    let free = () => {};
    how.held = new Promise((ok) => { free = ok; });
    const reached = new Promise((ok) => { how.reached = ok; });
    const both = await Promise.all([1, 2].map(() => saved.give(question, { narrator: 'hugh' })));
    // the one being read goes while it is read, once its first line is: which of the two it is depends on which got there
    // first, so it is asked (hand()). Gone before its job began, it is never read at all (Reels.work)
    await reached;
    const reading = await saved.reading.get(`${at}.hugh.natural`).id, second = both.find((one) => one.id !== reading);
    assert.ok(second && reading, 'one reads, and the other joins it');
    await reels.remove(reading);
    free();
    await reels.idle();
    await saved.settled();
    const now = await reels.status(second.id);
    assert.deepEqual([now.state, now.narrator, read], ['ready', 'imogen', ['imogen', 'hugh']], 'nothing more is paid for');
    assert.match(String(await reels.file(second.id, 'audio/clip0.mp3')), /^imogen_32 /);
    assert.deepEqual(await store.list(`${at}.hugh`), []);
  });

  it('is read afresh for somebody without an account out of the free pot, which a signed-in visitor\'s is not', async () => {
    const money = new Money({ pot: 0.5 });   // less than any reading holds
    const { ask, read } = await keeping('voices-pot', { money });
    const free = await ask('hugh', { free: true });
    assert.deepEqual([free.state, free.narrator], ['ready', 'imogen'], 'past the pot, the voice it was kept in');
    const signed = await ask('hugh');
    assert.deepEqual([signed.narrator, read], ['hugh', ['imogen', 'hugh']]);
    money.spend(1, { free: true });
    assert.ok((await money.sums()).free > 0, 'and what is spent for nobody\'s reel in particular is the pot\'s when it is said to be');
  });

  it('lets go of what its reading held of the day\'s money when the reading cannot be begun', async () => {
    const money = new Money({ stop: 100 });
    const { reels, ask, read } = await keeping('voices-busy', { money });
    const adopt = reels.adopt.bind(reels);
    reels.adopt = async (from, of, options = {}) => {
      if (options.reader && !options.alongside) throw new BusyError();   // too many reels being recorded to read it now
      return adopt(from, of, options);
    };
    const given = await ask('hugh');
    assert.deepEqual([given.state, given.narrator, read], ['ready', 'imogen', ['imogen']], 'given in the voice it was kept in');
    assert.equal((await money.sums()).waiting, 0, 'and nothing is held for a reading that never began');
  });

  it('goes when the reel is made again', async () => {
    const { store, reels, saved, entry, ask, at } = await keeping('voices-again');
    const hugh = await ask('hugh');
    assert.ok(await store.get(`${at}.hugh.natural/reading.json`));
    const now = await saved.keep(question, hugh.id, { example: true });
    assert.notEqual(now.at, entry.at);
    assert.deepEqual(await store.list(`${at}.hugh`), []);
    assert.equal((await ask('hugh')).state, 'ready', 'the new one is in his voice already');
    assert.equal((await ask('imogen')).state, 'queued', 'and is read afresh for Imogen');
    assert.equal(reels.usual, 'imogen');
  });

  it('is handed out as it is, at once, when it cannot be read now', async () => {
    const capped = await keeping('voices-capped', { readPerDay: 1 });
    assert.equal((await capped.ask('hugh')).state, 'queued');
    const past = await capped.ask('wren');
    assert.deepEqual([past.state, past.narrator], ['ready', 'imogen'], 'the day\'s readings are made');
    assert.equal((await capped.ask('hugh')).narrator, 'hugh', 'one read before is still given');

    const away = await keeping('voices-away');
    away.how.away = true;
    const fell = await away.ask('hugh');
    assert.deepEqual([(await away.reels.status(fell.id)).state, (await away.reels.status(fell.id)).narrator], ['ready', undefined], 'Speechify could not, so Peter read it');
    assert.deepEqual(await away.store.list(`${away.at}.hugh`), [], 'which is not kept as Hugh\'s');
    const after = await away.ask('hugh');
    assert.deepEqual([after.state, after.narrator], ['ready', 'imogen'], 'and nobody after waits for nothing');

    const busy = await keeping('voices-busy');
    busy.reels.maxQueue = 0;
    assert.equal((await busy.ask('hugh')).state, 'ready');
  });

  it('is never waited for by somebody who chose no voice: where the one nearer home cannot read it now, it is given as it is', async () => {
    const unasked = { chosen: false };
    // read afresh for the first, kept, and there at once for the next
    const near = await keeping('voices-near', { ours: false });
    const first = await near.ask('harper', unasked);
    assert.deepEqual([first.state, first.narrator], ['queued', 'harper']);
    const made = await near.reels.status(first.id);
    assert.deepEqual([made.state, made.narrator, made.spare, made.reread], ['ready', 'harper', undefined, undefined]);
    const next = await near.ask('harper', unasked);
    assert.deepEqual([next.state, next.narrator, near.read.length], ['ready', 'harper', 2], 'made once, then kept');

    // three quarters of a day's readings are the most that go so, and the rest are left for those who chose
    const capped = await keeping('voices-near-capped', { readPerDay: 2, ours: false });
    assert.equal((await capped.ask('harper', unasked)).state, 'queued');
    const past = await capped.ask('mihika', unasked);
    assert.deepEqual([past.state, past.narrator], ['ready', 'imogen']);
    assert.equal((await capped.ask('mihika')).state, 'queued', 'one left for somebody who chose her');

    // with every reading over Speechify busy, nobody lines up for a voice they did not ask for
    const busy = await keeping('voices-near-busy', { ours: false });
    busy.reels.atOnce.away = 0;
    assert.equal((await busy.ask('harper', unasked)).state, 'ready');

    // words that name their reader are never written afresh for it
    const named = await keeping('voices-near-named', { ours: false, say: 'I am Imogen, and that is why.' });
    assert.deepEqual([(await named.ask('harper', unasked)).state, (await named.ask('harper', unasked)).narrator], ['ready', 'imogen']);
  });

  it('is given at once as it was kept to somebody who chose no voice, where it is one of the site\'s own: nothing is read, or paid for', async () => {
    const { ask, read } = await keeping('voices-near-ours'), given = await ask('harper', { chosen: false });
    assert.deepEqual([given.state, given.narrator, read], ['ready', 'imogen', ['imogen']]);
    assert.equal((await ask('harper')).narrator, 'harper', 'and in hers where she was chosen');
    const near = await ask('harper', { chosen: false });
    assert.deepEqual([near.state, near.narrator, read], ['ready', 'harper', ['imogen', 'harper']], 'and then hers for whoever is near her too, at no cost');
  });

  it('is given as it was kept, in its own voice, when the one nearer home was begun and could not read it, or says nothing in time', async () => {
    const unasked = { chosen: false };
    for (const fault of ['away', 'stuck']) {
      const { store, reels, read, how, ask, at } = await keeping(`voices-spare-${fault}`, { ours: false });
      let free = () => {};
      if (fault === 'away') how.away = true;
      else {
        how.stuck = new Promise((ok) => { free = ok; });
        reels.wait = async (ms) => { if (ms === SPARE_WAIT * 1000) setTimeout(free, 50); };   // it has said nothing by then, and goes on after
      }
      const given = await ask('harper', unasked), now = await reels.status(given.id);
      assert.deepEqual([now.state, now.narrator, now.video, now.spare, now.reread], ['ready', 'imogen', 'ready', undefined, undefined], fault);
      assert.ok(!read.includes('peter'), 'Peter is not asked');
      assert.deepEqual(JSON.parse(await reels.file(given.id, 'audio/manifest.json')), JSON.parse(await store.get(`${at}/audio/manifest.json`)), 'the recording that was kept');
      assert.match(String(await reels.file(given.id, 'audio/clip0.mp3')), /^imogen_32 /);
      assert.deepEqual(await reels.file(given.id, 'reel.json'), await store.get(`${at}/reel.json`), 'and its pictures timed to it');
      assert.deepEqual(await store.list(`${at}.harper`), [], 'nothing is kept as hers');
      assert.equal((await ask('harper', unasked)).state, 'ready', 'and the next is not kept waiting');
    }
  });

  it('is written afresh where its words name who reads it', async () => {
    const { ask } = await keeping('voices-named', { say: 'I am Imogen, and that is why.' });
    assert.equal(await ask('hugh'), null);
    assert.equal((await ask('imogen')).state, 'ready');
  });

  it('is read by Imogen where Peter read it and she is usual, and by whoever was chosen over the website', async () => {
    const { ask } = await keeping('voices-peter', { by: 'peter' });
    assert.deepEqual([(await ask('imogen')).state, (await ask('imogen')).state], ['queued', 'ready']);
    assert.deepEqual([(await ask('peter')).state, (await ask('peter')).narrator], ['ready', undefined]);

    // over the website: a question somebody with Hugh typed is kept, and each who asks it has the voice they chose, written once
    const store = new DiskStore(join(tmp, 'voices-web')), asked = [];
    const record = async (dir, log, onLine, { voice } = {}) => {
      await fakeRecord(dir);
      const file = join(dir, 'audio', 'manifest.json');
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), ...(voice ?? {}) }));
      return {};
    };
    const reels = new Reels({ store, record, video: fakeVideo, picture: fakePicture, narrators: SPEECHIFY_NARRATORS, usual: 'imogen' });
    const writer = async (source) => { asked.push(source.kind); return { ...reelOf(source.kind === 'next' ? 'And then?' : source.notes[0]), general: true }; };
    const server = createService({ reels, baseUrl: 'https://reels.example', writer, kept: { examples: [], typed: true, every: 2 } });
    const local = await listening(server);
    const make = async (body, headers) => {
      const { id } = await (await tryWith(local, body, headers)).json();
      await server.written();
      await reels.idle();
      await server.saved.settled();
      return { id, ...(await reels.status(id)) };
    };
    const typed = { notes: ['why do cats purr so loudly'] };
    assert.equal((await make({ ...typed, narrator: 'hugh' })).narrator, 'hugh');
    assert.equal((await make(typed)).narrator, 'imogen');
    const wren = await make({ ...typed, narrator: 'wren' });
    assert.equal(wren.narrator, 'wren');
    assert.deepEqual(asked, ['notes'], 'written once, for all three');
    // the reel after one kept is read by whoever read that one, unless the home page's box says who
    assert.equal((await make({ next: wren.id, notes: ['and then what'] })).narrator, 'wren');
    assert.equal((await make({ next: wren.id, notes: ['and then what'], narrator: 'imogen' })).narrator, 'imogen');
    assert.equal(NARRATORS.hugh.voice, 'hugh_32');

    // somebody who chose nobody is read to by a voice from nearer home, where English is a main language; a choice always wins
    const at = async (place, body = {}) => (await make({ notes: ['why do dogs wag their tails'], ...body }, { 'x-reel-place': place })).narrator;
    assert.equal(await at('US'), 'harper', 'a new reel too');
    assert.equal(await at('CA'), 'harper');
    assert.equal(await at('GB-SCT'), 'catriona');
    assert.equal(await at('NZ'), 'linda');
    for (const place of ['GB', 'FR', 'anywhere']) assert.equal(await at(place), 'imogen', place);
    assert.equal(await at('US', { narrator: 'imogen' }), 'imogen');
    assert.equal(await at('IN', { narrator: 'hugh' }), 'hugh');
  });
});

describe('a saved reel, once the reel maker has changed', () => {
  const question = 'Why is the sky blue?', words = 'the light of the sun is made of every colour there is, and the air scatters the blue'.split(' ');
  /** A reel of `scenes` scenes of 19 words: weak with fewer than six (THIN_WORDS in depth.mjs). */
  const deep = (scenes = 6) => ({ ...reelOf(question), title: `Sky in ${scenes}`, general: true, scenes: Array.from({ length: scenes }, (_, i) => ({ title: `Part ${i + 1}`, caption: 'So it is.', say: `${i + 1}: ${words.join(' ')}`, picture: { type: 'big', text: 'BLUE' } })) });

  /** A question's reel of `first`, kept by one reel maker, and the website with the next, whose writer writes what `next()` gives: what it was asked, and a way to ask it. */
  async function changed(name, { first = deep(2), next = () => deep(), limits = null, ...kept } = {}) {
    const store = new DiskStore(join(tmp, name)), reels = new Reels({ store, record: fakeRecord, video: fakeVideo, picture: fakePicture }), said = [], asked = [];
    const website = (told, write, more = {}) => {
      const writer = async (source, how) => { asked.push({ told, ...source }); return write(how); };
      writer.made = { told };
      return createService({ reels, baseUrl: 'https://reels.example', writer, limits, log: (line) => said.push(line), kept: { examples: THINGS_TO_TRY, typed: true, every: 2, patience: 60_000, ...more } });
    };
    const before = website('before', () => first);
    await tryWith(await listening(before), { notes: [question] });
    await before.kept();
    asked.length = 0;
    said.length = 0;
    const server = website('now', next, kept), local = await listening(server), at = `saved/${keyOf(question)}/entry.json`;
    const ask = async (notes = [question], headers = {}) => {
      const answer = await tryWith(local, { notes }, headers), given = await answer.json();
      const there = given.id ? { answer: answer.status, ...(await reels.status(given.id)) } : { answer: answer.status, ...given };
      return there;
    };
    return { store, reels, server, said, asked, ask, at, entry: async () => JSON.parse(await store.get(at)) };
  }

  it('is given at once where it is good, and nothing more is made', async () => {
    const { server, asked, ask, entry } = await changed('older-good', { first: deep(6) });
    const old = await entry();
    assert.deepEqual(await server.review(), THINGS_TO_TRY.map((one) => ({ question: one, entry: null })));
    for (let i = 0; i < 2; i += 1) assert.deepEqual((({ state, title }) => [state, title])(await ask()), ['ready', 'Sky in 6']);
    await server.kept();
    assert.equal(asked.length, 0);
    assert.deepEqual(await entry(), old, 'it is as it was');
  });

  it('is given at once where it is weak, and a better one made behind it, once, takes its place', async () => {
    const { store, reels, server, said, asked, ask, entry } = await changed('older-weak');
    const old = await entry();
    const [first, second] = await Promise.all([ask(), ask()]);
    assert.deepEqual([first.state, first.title, second.state, second.title], ['ready', 'Sky in 2', 'ready', 'Sky in 2'], 'nobody waits for the better one');
    await server.kept();
    assert.equal(asked.length, 1, 'made once, for both');
    assert.deepEqual([asked[0].notes, asked[0].where], [['why is the sky blue'], { place: 'GB', zone: null }], 'for the same question, from the same place');
    const now = await entry();
    assert.deepEqual([now.title, now.scenes, now.place, now.print, now.key], ['Sky in 6', 6, 'GB', server.saved.print, old.key]);
    assert.deepEqual([(await ask()).title, (await reels.status(first.id)).title], ['Sky in 6', 'Sky in 2'], 'the next is given the better one, and whoever had the old one still has it');
    await server.kept();
    assert.equal(asked.length, 1);
    assert.ok(said.includes('saved: a typed question\'s reel made by the reel maker as it was has a better one in its place (38 words said, fewer than 100; now 6 scenes, 43 seconds)'), said.join('\n'));
    assert.equal((await store.folders('reels')).length, 4, 'what was made is kept as a copy: no reel of nobody\'s is left (the first asker\'s, and three given)');
    const book = await Promise.all((await store.list('daybook')).map(async (key) => JSON.parse(await store.get(key)).way));
    assert.equal(book.filter((way) => way === 'saved').length, 1, 'and the day book says whose it was');
  });

  it('stays where the one made to better it is no better, or is not to be shared, and that is not tried again', async () => {
    for (const [name, next, why] of [
      ['short', () => deep(3), /did not \(57 words said, fewer than 100\)/],
      ['own', () => ({ ...deep(), general: false }), /did not \(it is not one to share\)/],
      ['dated', ({ onSearch }) => { onSearch({ searches: 1, spent: false }); return deep(); }, /did not \(it is not one to share\)/],
      ['aged', () => { const reel = deep(); return { ...reel, scenes: reel.scenes.map((scene, i) => (i ? scene : { ...scene, say: `${scene.say} It is 137 years old.` })) }; }, /did not \(it is only right for now\)/],
      ['failed', () => { throw new TryError('No.'); }, /did not \(it could not be made\)/]
    ]) {
      const { store, server, said, asked, ask, entry } = await changed(`older-${name}`, { next });
      const old = await entry();
      for (let i = 0; i < 3; i += 1) { assert.equal((await ask()).title, 'Sky in 2', name); await server.kept(); }
      assert.equal(asked.length, 1, `${name}: tried once`);
      assert.deepEqual(await entry(), { ...old, tried: server.saved.print });
      assert.match(said.filter((line) => line.startsWith('saved:')).join('\n'), why);
      assert.equal((await store.folders('reels')).length, 4, `${name}: nothing of it is left`);
      // the reel maker after that may try again
      const later = new Saved({ reels: server.saved.reels, print: 'later', typed: true, again: async () => { asked.push('again'); return null; } });
      assert.ok(await later.give(question, { place: 'GB' }));
      await later.settled();
      assert.equal(asked.at(-1), 'again', name);
    }
  });

  it('has a better one made only inside the day\'s limits, and never at a visitor\'s cost', async () => {
    const tries = new RateLimit({ perHour: 100, perDay: 2 });
    const full = await changed('older-full', { limits: { tries } });   // the first asker's was one of the two
    const somebody = tries.count('somebody');
    assert.equal((await full.ask()).title, 'Sky in 2', 'given though the day is full');
    await full.server.kept();
    assert.deepEqual([full.asked.length, (await full.entry()).tried], [0, undefined], 'none is made, and it may be another day');
    tries.undo(somebody);
    await full.ask();
    await full.server.kept();
    assert.deepEqual([full.asked.length, tries.full(), (await full.entry()).scenes], [1, true, 6], 'it is one of the day\'s');

    const capped = await changed('older-capped', { betterPerDay: 0 });
    assert.equal((await capped.ask()).title, 'Sky in 2');
    await capped.server.kept();
    assert.equal(capped.asked.length, 0);
    const off = await changed('older-off', { typed: false });
    assert.equal((await off.ask()).title, 'Sky in 2', 'and where typed questions are not kept, none is made');
    await off.server.kept();
    assert.equal(off.asked.length, 0);
  });

  it('is made again in the voice of whoever asked, and stays with its place', async () => {
    const { server, asked, ask, entry } = await changed('older-place');
    await ask([question], { 'x-reel-place': 'FR' });
    await server.kept();
    assert.deepEqual(asked.map(({ where }) => where.place), ['FR'], 'nobody in France is given the UK\'s: theirs is written, and the UK\'s is left alone');
    assert.equal((await entry()).title, 'Sky in 2');
  });

  it('is given as it was meant, however weak, where the question asked for something short', async () => {
    const asked = [], { server } = await changed('older-asked');
    const short = new Saved({ reels: server.saved.reels, print: 'now', typed: true, again: async () => { asked.push('again'); return null; } });
    await short.keep('Why is the sky blue, in two scenes?', (await short.give(question, { place: 'GB' })).id, { place: 'GB' });
    await short.settled();
    asked.length = 0;
    short.print = 'later';
    assert.ok(await short.give('why is the sky blue, in two scenes', { place: 'GB' }));
    await short.settled();
    assert.deepEqual(asked, []);
  });

  it('is made better or taken away where a change marks it, and left alone where it does not', async () => {
    const later = '2126-01-01T00:00:00Z', earlier = '2020-01-01T00:00:00Z';
    const better = await changed('mark-better', { first: deep(6), next: () => deep(7), marks: [{ mark: 'better', before: later, why: 'the people are drawn better now' }] });
    assert.equal((await better.ask()).title, 'Sky in 6');
    await better.server.kept();
    assert.equal((await better.entry()).title, 'Sky in 7');
    assert.ok(better.said.some((line) => line.includes('(the people are drawn better now; now 7 scenes')));

    const marks = { named: [{ keys: [keyOf(question)] }, true], rule: [{ when: (reel) => /every colour/.test(reel.scenes[0].say) }, true], all: [{}, true], another: [{ keys: [keyOf('Why is grass green?')] }, false], otherwise: [{ when: () => false }, false], since: [{ before: earlier }, false] };
    for (const [name, [which, goes]] of Object.entries(marks)) {
      const faulty = await changed(`mark-${name}`, { first: deep(6), marks: [{ mark: 'faulty', before: later, why: 'the sun is not green', ...which }] });
      assert.equal(await faulty.server.saved.sweep(), goes ? 1 : 0, name);
      assert.equal(await faulty.store.get(faulty.at) === null, goes, name);
      assert.equal((await faulty.store.list(`saved/${keyOf(question)}`)).length === 0, goes, `${name}: all of it`);
      assert.equal(faulty.said.includes(`saved: the reel kept under ${keyOf(question)} was taken away: the sun is not green`), goes);
      await faulty.ask();
      await faulty.server.kept();
      assert.equal(faulty.asked.length, goes ? 1 : 0, `${name}: written afresh only where it went`);
    }
    // and one asked for before the start has looked through them all is never given either
    const quick = await changed('mark-quick', { first: deep(6), marks: [{ mark: 'faulty', before: later, why: 'the sun is not green', when: () => true }] });
    assert.equal((await quick.ask()).state, 'writing');
    await quick.server.kept();
  });

  it('is taken away where a scene says word for word what another does, as none can be kept now, and is written afresh', async () => {
    // as "why do we get hiccups" was kept on 18 Dec 2026, before a reel that says a line twice was sent back (repeats in depth.mjs)
    const { store, server, said, asked, ask, entry, at } = await changed('older-repeats', { first: deep(6) });
    const old = await entry(), dir = `saved/${old.key}/${old.at}`, reel = JSON.parse(await store.get(`${dir}/reel.json`));
    reel.scenes[1] = { ...reel.scenes[1], say: reel.scenes[0].say };
    await store.put(`${dir}/reel.json`, JSON.stringify(reel));
    await store.put(at, JSON.stringify({ ...old, made: '2026-12-18T12:00:00Z' }));   // kept on that day, whenever this runs
    assert.equal(await server.saved.sweep(), 1);
    assert.equal(await store.get(at), null);
    assert.ok(said.includes(`saved: the reel kept under ${old.key} was taken away: a scene says word for word what another says`));
    await ask();
    await server.kept();
    assert.equal(asked.length, 1, 'the next to ask has one written');
    assert.equal((await entry()).title, 'Sky in 6');
  });

  it('is taken away where its words count from the day it was made, as none can be kept now, and is written afresh', async () => {
    const { store, server, said, asked, ask, entry, at } = await changed('older-aged', { first: deep(6) });
    const old = await entry(), dir = `saved/${old.key}/${old.at}`, reel = JSON.parse(await store.get(`${dir}/reel.json`));
    reel.scenes[0] = { ...reel.scenes[0], say: 'The first photo of the sky was taken 187 years ago, and it turns 188 this March.' };
    await store.put(`${dir}/reel.json`, JSON.stringify(reel));
    await store.put(at, JSON.stringify({ ...old, made: '2026-12-18T12:00:00Z' }));   // kept on that day, whenever this runs
    assert.equal(await server.saved.sweep(), 1);
    assert.equal(await store.get(at), null);
    assert.ok(said.includes(`saved: the reel kept under ${old.key} was taken away: its answer hangs on the day`));
    await ask();
    await server.kept();
    assert.equal(asked.length, 1, 'the next to ask has one written');
  });

  it('is taken away where the rules no longer let its question be shared', async () => {
    const { store, server, said, entry, at } = await changed('older-rules', { first: deep(6) });
    for (const [asked, why] of [['why is my sky blue', 'its question may be somebody\'s own'], ['why is the sky blue today', 'its answer hangs on the day'], ['how old is the blue sky', 'its answer hangs on the day'], ['how much is a blue sky', 'its answer is set or moves each year']]) {
      const key = keyOf(asked);
      await store.put(`saved/${key}/entry.json`, JSON.stringify({ ...(await entry()), key, question: asked }));
      assert.equal(await server.saved.sweep(), 1);
      assert.equal(await store.get(`saved/${key}/entry.json`), null);
      assert.ok(said.includes(`saved: the reel kept under ${key} was taken away: ${why}`));
    }
    assert.ok(await store.get(at));
  });

  it('goes on playing for whoever has it already, and for the friend they sent it to, once it is handed to nobody else', async () => {
    // kept before the rule that names its question, and given to two who asked: one of them sent hers to a friend
    const question = 'How much is the minimum wage?', at = `saved/${keyOf(question)}`;
    const { store, reels } = service('sent-before'), first = await reels.begin('Your reel', { owned: true, notes: [question] });
    await reels.write(first.id, reelOf(question));
    await reels.idle();
    const of = await reels.lend(first.id, `${at}/1`);
    await store.put(`${at}/entry.json`, JSON.stringify({ key: keyOf(question), at: '1', question, place: 'GB', ...of }));
    const sent = await reels.adopt(`${at}/1`, of, { owned: true });

    // the service starts again
    const { server } = service('sent-before', { kept: { typed: true } }), local = await listening(server);
    assert.equal(await server.saved.sweep(), 1);
    assert.equal(await server.saved.found(question, 'GB'), null, 'the next to ask is not given it');
    for (const id of [first.id, sent.id]) {
      const get = (rest) => fetch(`${local}/r/${id}${rest}`), told = await (await get('/play.json')).json();
      assert.deepEqual([(await get('')).status, told.state, told.reel.scenes.length], [200, 'ready', 2]);
      assert.deepEqual(await Promise.all(told.clips.map(async ({ file }) => (await get(`/${file.replace(/^.*(?=audio\/)/, '')}`)).text())), told.reel.scenes.map(({ say }) => `ID3 ${say}`), 'every line is heard');
      assert.equal(await (await get('/video.mp4')).text(), 'an mp4');
      assert.equal((await get('/embed')).status, 200, 'on somebody\'s own website too');
    }
  });

  it('has a slip in where things stand mended as it is given, and is kept so', async () => {
    // "How bees make honey" as it was written on 11 Dec 2026, by a service from before a walk could not end where something
    // stands: kept so, it would be given to everybody who asked, and play for none of them
    const bees = JSON.parse(readFileSync(root('test/fixtures/bees-11-dec.json'), 'utf8'));
    const { store, reels, said, asked, ask, entry } = await changed('older-mended', { first: deep(6) });
    const old = await entry(), dir = `saved/${old.key}/${old.at}`;
    const clips = bees.scenes.map((scene, i) => ({ text: scene.say, file: `clip${i}.mp3`, seconds: 6 }));
    await store.put(`${dir}/reel.json`, JSON.stringify(bees));
    await store.put(`${dir}/audio/manifest.json`, JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
    for (const clip of clips) await store.put(`${dir}/audio/${clip.file}`, 'ID3');
    const given = await ask();
    assert.equal(given.state, 'ready', 'given at once');
    assert.equal(asked.length, 0, 'not written afresh');
    assert.ok(said.includes(`saved: the reel kept under ${old.key} had where things stand mended: scene 3: a thing stands far-left, not left | scene 3: a walk ends left, not middle`), said.join('\n'));
    const kept = JSON.parse(await store.get(`${dir}/reel.json`)), copy = JSON.parse(await reels.file(given.id, 'reel.json'));
    assert.doesNotThrow(() => reelFromData(kept), 'kept mended');
    assert.deepEqual(copy, kept, 'and the copy given is the mended one');
    assert.deepEqual(kept.scenes.map((scene) => scene.say), bees.scenes.map((scene) => scene.say), 'every word as it was');
    said.length = 0;
    await ask();
    assert.ok(!said.some((line) => line.includes('mended')), 'mended once');
  });

  it('is never given once it no longer plays, and the one written instead takes its place', async () => {
    const spoil = {
      'a scene the player has not': async (store, dir) => store.put(`${dir}/reel.json`, JSON.stringify({ ...deep(6), general: undefined, scenes: [{ title: 'One', caption: 'One.', picture: { type: 'hologram' } }] })),
      'a picture from elsewhere': async (store, dir) => store.put(`${dir}/reel.json`, JSON.stringify({ ...JSON.parse(await store.get(`${dir}/reel.json`)), images: { sky: 'https://elsewhere.example/sky.png' } })),
      'a recording gone': async (store, dir) => store.remove(`${dir}/audio/clip3.mp3`),
      'its words gone': async (store, dir) => store.remove(`${dir}/reel.json`)
    };
    for (const [how, spoiling] of Object.entries(spoil)) {
      const { store, server, said, asked, ask, entry } = await changed(`older-${how.replace(/ /g, '-')}`, { first: deep(6), next: () => deep(7) });
      const old = await entry();
      await spoiling(store, `saved/${old.key}/${old.at}`);
      assert.equal((await ask()).state, 'writing', how);
      await server.kept();
      assert.equal(asked.length, 1);
      assert.ok(said.some((line) => line.startsWith(`saved: the reel kept under ${old.key} is not given, as it no longer plays: `)), how);
      assert.deepEqual([(await entry()).title, (await ask()).title], ['Sky in 7', 'Sky in 7'], how);
    }
  });
});

describe('the marks a change leaves on the saved reels', () => {
  it('each say what is to be done, to which, and why', () => {
    for (const one of MARKS) {
      assert.ok(['better', 'faulty', 'share'].includes(one.mark), JSON.stringify(one));
      assert.ok(one.mark !== 'share' || (one.keys && [undefined, 'uk'].includes(one.to)), 'only reels somebody has read are shared, each by its key');
      assert.ok(Date.parse(one.before) > Date.parse('2026-12-01'), 'a time, or every reel made since would be marked as well');
      assert.ok(one.why, 'a few words for the log');
      assert.ok(one.keys === undefined || (Array.isArray(one.keys) && one.keys.every((key) => /^[0-9a-f]{32}$/.test(key))));
      assert.ok(one.when === undefined || typeof one.when === 'function');
    }
  });
});

describe('reels saved by older versions', () => {
  // two of the things to try as the live store had them on 18 Dec 2026, made by two reel makers, with their recordings' names alone
  const SAVED = JSON.parse(readFileSync(root('test/fixtures/saved-reels.json'), 'utf8'));

  it('still play, pictures and voice, under the player as it is', async () => {
    for (const { question, reel, manifest } of SAVED) {
      const names = ['reel.json', 'audio/manifest.json', ...manifest.clips.map((clip) => `audio/${clip.file}`)];
      assert.equal(wontPlay(reel, manifest, names), null, question);
      assert.equal(wontPlay(reel, manifest, names.slice(0, -1)), `1 of its ${reel.scenes.length} scenes has no recording`);
      const px = createKit(fakeContext());
      for (const scene of reelFromData(reel).scenes) for (let t = 0; t < 10; t += 0.5) scene.draw(t, px);
    }
  });
});
