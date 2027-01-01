import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { Linter } from 'eslint';
import { bankOnceAsked, createBank, fill, keptBank, shrunk, STAND_IN } from '../service/bank.mjs';
import { campaignDays, CLAUDE_ADDRESSES, dayFullSays, inRanges, LIMITS, limitProblems, limitSet, peterMs, RateLimit, reelMs, REELS_EACH_PER_DAY, SearchAllowance, slipProblems } from '../service/limits.mjs';
import { ONLY } from '../src/library.js';
import { lastingOf } from '../service/lasting.mjs';
import { createMcpServer, EXAMPLE_REEL, EXAMPLE_STAGE_REEL, formatGuide, playerHtml, reelId, toolList } from '../service/mcp.mjs';
import { promptList, promptMessages } from '../service/prompts.mjs';
import { typedDanger } from '../service/moment.mjs';
import { helpOf, helpSent } from '../service/official.mjs';
import { BusyError, byAccent, CRITIC_WAIT, GOING, GOING_AGAIN_MS, isId, languageName, NARRATORS, newId, Reels, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { checkedLine } from '../site/js/checked.js';
import { reelFromData } from '../src/format.js';
import { ICON_NAMES } from '../src/pictures.js';
import { DRAWN_MAX, PLACE_SIZE, PLACES } from '../src/stage.js';
import { markdownHtml, robotsTxt, SITE_PAGES, SITE_POLICY, WATCH } from '../service/site.mjs';
import { bareCss, bareJs, codeVersion, staticFile } from '../service/static.mjs';
import { checkKey, DiskStore, S3Store, signRequest } from '../service/store.mjs';
import { fakeS3 } from './fake-s3.js';
import { INTRO, QUIET_INTRO, ReelError } from '../src/reel.js';
import { APP_WORDS, filled, LANG_CODES, WORDS, wordsFor } from '../src/words.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-service-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
let stores = 0;
const freshStore = () => new DiskStore(join(tmp, `store-${++stores}`));

const tea = {
  format: 'pixelreel/1',
  title: 'Tea',
  scenes: [
    { title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } },
    { title: 'Cup', caption: 'Pour it.', picture: { type: 'icons', items: [{ icon: 'cup', label: 'Tea' }] } }
  ]
};

/** Stands in for npm run voices: a manifest and a small file for each line, each 6 seconds long. */
async function fakeRecord(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
}

/**
 * A stand-in recorder that, like npm run voices, names each recording after its words and
 * leaves alone the lines the folder already has recordings of. `recorded` is told each line it does record.
 */
const thriftyRecord = (recorded = []) => async (dir) => {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const path = join(dir, 'audio', 'manifest.json');
  const had = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).clips.filter((c) => existsSync(join(dir, 'audio', c.file))) : [];
  const clips = reel.scenes.map((s) => {
    const text = s.say ?? s.caption, kept = had.find((c) => c.text === text);
    if (kept) return kept;
    recorded.push(text);
    const file = `${createHash('sha256').update(text).digest('hex').slice(0, 16)}.mp3`;
    writeFileSync(join(dir, 'audio', file), `said: ${text}`);
    return { text, file, seconds: 6 };
  });
  writeFileSync(path, JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
};

/**
 * A stand-in recorder that records a line each time it is let go, the way the real one hands
 * them over: the recording is in the folder, then onLine is told of it. `hold()` in the
 * returned pair resolves when it is waiting; `letGo()` lets it record the next line (or finish).
 */
function steppedRecord(seconds = 6, saidIn = () => null) {
  const held = [];
  let arrived = () => {};
  const hold = () => new Promise((ok) => { held.push(ok); arrived(); });
  const letGo = async () => {
    while (!held.length) await new Promise((ok) => { arrived = ok; });
    held.shift()();
  };
  const record = async (dir, _log, onLine) => {
    const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
    mkdirSync(join(dir, 'audio'), { recursive: true });
    const clips = [];
    for (const [i, scene] of reel.scenes.entries()) {
      await hold();
      const clip = { text: scene.say ?? scene.caption, file: `${createHash('sha256').update(scene.say ?? scene.caption).digest('hex').slice(0, 16)}.mp3`, seconds, ...(saidIn(scene.say) ? { said: saidIn(scene.say) } : {}) };
      writeFileSync(join(dir, 'audio', clip.file), `said: ${clip.text}`);
      clips.push(clip);
      onLine(i + 1, reel.scenes.length, clip);
    }
    await hold();
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  };
  return { record, letGo };
}

const fakeVideo = async (dir, out) => writeFileSync(out, `video of ${JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8')).title}`);

/** Stands in for the card drawer (service/card.mjs, which test/card.test.js tries for real). */
const fakePicture = async (raw) => Buffer.from(`picture of ${raw.title}`);


describe('the store', () => {
  let s3;
  before(async () => { s3 = await fakeS3(); });
  after(() => s3.close());
  const kinds = { 'on disk': freshStore, 'in an S3-style bucket': () => { s3.objects.clear(); return new S3Store(s3.options); } };
  for (const [kind, fresh] of Object.entries(kinds)) {
    it(`keeps bytes under keys, lists and deletes them (${kind})`, async () => {
      const store = fresh();
      await store.put('reels/a/reel.json', '{}');
      await store.put('reels/a/audio/x.mp3', Buffer.from([1, 2, 3]));
      await store.put('reels/a/audio/y.mp3', 'y');
      await store.put('reels/b/reel.json', '{}');
      await store.put('reels/c/reel.json', '{}');
      await store.put('reels/ab/reel.json', '{}');
      assert.equal(String(await store.get('reels/a/reel.json')), '{}');
      assert.equal(await store.size('reels/a/audio/x.mp3'), 3);
      assert.equal(await store.get('reels/a/nothing'), null);
      assert.equal(await store.size('reels/a/nothing'), null);
      assert.deepEqual((await store.list('reels/a')).sort(), ['reels/a/audio/x.mp3', 'reels/a/audio/y.mp3', 'reels/a/reel.json']);
      assert.deepEqual((await store.folders('reels')).sort(), ['a', 'ab', 'b', 'c']);
      await store.remove('reels/a');
      assert.deepEqual(await store.list('reels/a'), []);
      assert.deepEqual((await store.list('reels/ab')), ['reels/ab/reel.json']);
      assert.deepEqual(await store.folders('nowhere'), []);
      await store.remove('nowhere');
    });
  }

  it('removes a folder that is still being written to (on disk)', async () => {
    // a reel deleted while it is being recorded: a file that lands while its folder is being
    // emptied used to stop the folder being removed ("directory not empty"), now and then
    for (let round = 0; round < 40; round++) {
      const store = freshStore();
      await store.put('reels/a/reel.json', '{}');
      // a write that loses its footing to the removal fails, as it should: it is the removal that must not
      const writing = (async () => { for (let n = 0; n < 4; n++) await store.put('reels/a/status.json', `{"n":${n}}`).catch(() => {}); })();
      await new Promise((soon) => setImmediate(soon));
      await store.remove('reels/a');
      await writing;
      await store.remove('reels/a');
      assert.deepEqual(await store.list('reels/a'), []);
    }
  });

  it('tries again when the bucket fails for a moment, and says so when it keeps failing', async () => {
    s3.objects.clear();
    const store = new S3Store(s3.options);
    s3.failNext = 2;
    await store.put('reels/a/reel.json', '{}');
    assert.equal(String(await store.get('reels/a/reel.json')), '{}');
    s3.failNext = 10;
    await assert.rejects(store.get('reels/a/reel.json'), /could not read reels\/a\/reel.json: 503/);
    s3.failNext = 0;
  });

  it('gives up a call the bucket never answers within its time, tries again, and fails cleanly if it stays stuck', async () => {
    // outside services hunt F7, 18 Dec 2026: a stuck bucket held a reel's play.json 301 s a try, and four tries were made
    s3.objects.clear();
    const live = new S3Store(s3.options);
    await live.put('reels/a/reel.json', '{"title":"Tea"}');
    let stuck = 0;   // how many calls from now never answer at all, even when told to stop
    const calls = [];
    const fetch = (url, init) => {
      calls.push(init.method);
      if (stuck-- > 0) return new Promise(() => {});
      return globalThis.fetch(url, init);
    };
    const store = new S3Store({ ...s3.options, fetch, waitMs: 50, retryMs: 1 });
    stuck = 1;
    assert.equal(String(await store.get('reels/a/reel.json')), '{"title":"Tea"}', 'the next try is answered');
    stuck = 100;
    calls.length = 0;   // the answer above may have taken more than one more try, on a busy computer
    const started = Date.now();
    await assert.rejects(store.get('reels/a/reel.json'), /the store did not answer GET reels\/a\/reel\.json in 0 s/);
    assert.ok(Date.now() - started < 4 * 50 + 3000, `given up after four tries within their time (${Date.now() - started} ms)`);
    assert.equal(calls.length, 4);
    await assert.rejects(store.put('reels/a/x.json', '{}'), /did not answer PUT/);
    await assert.rejects(store.list('reels/a'), /did not answer GET listing/);
    stuck = 0;
    assert.equal(await store.size('reels/a/reel.json'), 15, 'a look that is answered says the size');
    // a bucket that starts to answer and then stops part of the way through is given up the same way
    const halfway = () => Promise.resolve(new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"ti')); } }), { status: 200, headers: { 'content-length': '15' } }));
    await assert.rejects(new S3Store({ ...s3.options, fetch: halfway, waitMs: 50, retryMs: 1, retries: 1 }).get('reels/a/reel.json'), /did not answer GET/);
  });

  it('is refused by a bucket that does not know its secret', async () => {
    const store = new S3Store({ ...s3.options, secretKey: 'wrong' });
    await assert.rejects(store.put('reels/a/reel.json', '{}'), /could not save reels\/a\/reel.json: 403/);
  });

  it('signs requests the way AWS documents', () => {
    // the GET Object example in the S3 docs (Authenticating Requests: AWS Signature Version 4)
    const headers = signRequest({
      method: 'GET', url: 'https://examplebucket.s3.amazonaws.com/test.txt', headers: { Range: 'bytes=0-9' }, region: 'us-east-1',
      accessKey: 'AKIAIOSFODNN7EXAMPLE', secretKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', date: new Date('2013-05-24T00:00:00Z')
    });
    assert.equal(headers.authorization, 'AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, ' +
      'SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41');
    assert.equal(headers.host, undefined);
  });

  it('refuses keys that could reach outside it', () => {
    for (const bad of ['../x', 'reels/../../x', '/etc/passwd', 'reels//x', '', 'a\\b', 'reels/./x', '.hidden']) {
      assert.throws(() => checkKey(bad), /is not a key the store takes/, bad);
    }
    assert.equal(checkKey('reels/abc_DEF-1/audio/clip.mp3'), 'reels/abc_DEF-1/audio/clip.mp3');
  });
});

describe('reel ids', () => {
  it('are long and random, so nobody can guess a link', () => {
    const ids = new Set(Array.from({ length: 200 }, newId));
    assert.equal(ids.size, 200);
    for (const id of ids) assert.ok(isId(id), id);
    assert.equal(isId('../../etc'), false);
    assert.equal(isId('short'), false);
  });
});

describe('the reels service', () => {
  it('checks a reel, records it in the background, and says when it is ready', async () => {
    let clock = Date.parse('2026-11-22T10:00:00Z');
    const reels = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, now: () => clock });
    const made = await reels.create(tea);
    assert.ok(isId(made.id));
    assert.deepEqual({ ...made, id: '' }, {
      id: '', title: 'Tea', scenes: 2, state: 'recording', seconds: 10,
      created: '2026-11-22T10:00:00.000Z', video: 'none', made: { way: 'connector', place: 'unknown' }
    });
    await reels.idle();
    const ready = await reels.status(made.id);
    assert.equal(ready.state, 'ready');
    assert.equal(ready.seconds, 14, 'the length from the recordings, with a 1.2 second pause after each');
    assert.deepEqual((await reels.manifest(made.id)).clips.map((c) => c.text), ['Boil the kettle.', 'Pour it.']);
    const timed = await reels.reel(made.id);
    assert.deepEqual(timed.scenes[1].picture, { type: 'icons', items: [{ icon: 'cup', label: 'Tea' }], start: 0.6, every: 1.4 }, 'its pictures are timed to the recording');
    assert.deepEqual({ ...timed, scenes: [timed.scenes[0], tea.scenes[1]] }, tea, 'and nothing else about it is changed');

    // kept until whoever made it deletes it, however long that is
    clock += 5 * 365 * 86400000;
    assert.equal((await reels.status(made.id)).state, 'ready', 'still there years later');
    assert.equal(reels.sweep, undefined, 'nothing deletes reels by time');
    assert.ok(await reels.remove(made.id));
    assert.equal(await reels.status(made.id), null, 'until it is deleted');
    assert.equal(await reels.reel(made.id), null);
  });

  it("times each of a stage's moves to its own words once the voice is recorded, whatever order they are listed in", async () => {
    // the Tube reel of 15 December 2026: its writer listed the count to 1863 after a pulse cued to the line's last words,
    // and the kept reel had the clock counting only in the last second and a half of the scene
    const say = 'So in 1863, the first line opened, running under the ground between Paddington and Farringdon. The trains were pulled by steam engines.';
    const tube = {
      format: 'pixelreel/1',
      title: 'The London Underground',
      scenes: [{
        title: '1863', caption: 'The first line opened in 1863.', say,
        picture: {
          type: 'stage', place: 'station',
          things: [{ id: 'train', is: 'train', spot: 'left', label: 'Steam train' }, { id: 'clock', is: 'clock', spot: 'middle', up: true }, { id: 'crowd', is: 'person', spot: 'right', label: 'Passenger' }],
          moves: [{ do: 'arrive', who: 'train', cue: 'the first line opened' }, { do: 'pulse', on: 'train', cue: 'steam engines' }, { do: 'count', on: 'clock', to: 1863, cue: 'in 1863' }]
        }
      }]
    };
    // Peter took 8.08 seconds over the line
    const record = async (dir) => {
      await fakeRecord(dir);
      const path = join(dir, 'audio', 'manifest.json'), manifest = JSON.parse(readFileSync(path, 'utf8'));
      writeFileSync(path, JSON.stringify({ ...manifest, clips: manifest.clips.map((c) => ({ ...c, seconds: 8.08 })) }));
    };
    const reels = new Reels({ store: freshStore(), record, video: fakeVideo });
    const made = await reels.create(tube);
    await reels.idle();
    const [arrive, pulse, count] = (await reels.reel(made.id)).scenes[0].picture.moves;
    assert.ok(count.at < 1, `the clock counts to 1863 as Peter says it, at the start of the line: ${count.at}`);
    assert.ok(arrive.at > count.at && arrive.at < 1.5, `the train comes in as "the first line opened" is said: ${arrive.at}`);
    assert.ok(pulse.at > 5.5, `and steams at the end, as "steam engines" is said: ${pulse.at}`);
    assert.deepEqual([arrive.do, pulse.do, count.do], ['arrive', 'pulse', 'count'], 'the moves are kept in the order they were written');
  });

  it('keeps a reel made when reels were deleted after 30 days, and never hands on the day it was to go', async () => {
    const store = freshStore(), reels = new Reels({ store, record: fakeRecord, video: fakeVideo, now: () => Date.parse('2027-06-01T10:00:00Z') });
    const id = newId();
    await store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: 'Tea', scenes: 2, state: 'ready', seconds: 14, created: '2026-11-22T10:00:00.000Z', expires: '2026-12-22T10:00:00.000Z', video: 'none' }));
    const status = await reels.status(id);
    assert.equal(status.state, 'ready', 'long past its old day');
    assert.equal('expires' in status, false);
  });

  it('plays a reel kept from before the service mended where things stand: its page, its picture and its video', async () => {
    // "How bees make honey" as it was written on 11 Dec 2026, by a service from before a walk could not end where something
    // stands (#177): the player since turned it away, so its page showed nothing and its picture and video could not be made
    const bees = JSON.parse(readFileSync(new URL('./fixtures/bees-11-dec.json', import.meta.url), 'utf8'));
    assert.throws(() => reelFromData(bees), /"bee" walks to middle, where "hive" stands/);
    const videos = [], store = freshStore();
    const video = async (dir, out) => { videos.push(JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'))); await fakeVideo(dir, out); };
    const reels = new Reels({ store, record: fakeRecord, video, picture: async (raw) => { reelFromData(raw); return Buffer.from('a png'); } });
    const id = newId(), clips = bees.scenes.map((scene, i) => ({ text: scene.say, file: `clip${i}.mp3`, seconds: 6 }));
    await store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: bees.title, scenes: bees.scenes.length, state: 'ready', seconds: 46, created: '2026-12-11T00:42:25.579Z', video: 'none' }));
    await store.put(`reels/${id}/reel.json`, JSON.stringify(bees));
    await store.put(`reels/${id}/audio/manifest.json`, JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
    for (const clip of clips) await store.put(`reels/${id}/audio/${clip.file}`, 'ID3');
    const { createService } = await import('../service/server.mjs');
    const server = createService({ reels, baseUrl: 'https://reels.example' });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    after(() => { server.close(); server.closeAllConnections(); });
    const local = `http://127.0.0.1:${server.address().port}`;
    const play = await (await fetch(`${local}/r/${id}/play.json`)).json();
    const scene = reelFromData(play.reel).scenes[2];
    assert.deepEqual(play.reel.scenes[2].picture.moves[0], { ...bees.scenes[2].picture.moves[0], to: 'left' }, 'the bee flies to the hive\'s side, not onto it');
    assert.equal(scene.say, bees.scenes[2].say, 'every word as it was, so each line finds its recording');
    assert.equal((await fetch(`${local}/r/${id}/card.png`, { redirect: 'manual' })).status, 200, 'its own picture, not the plain card');
    await reels.requestVideo(id);
    await reels.idle();
    assert.equal((await reels.status(id)).video, 'ready');
    assert.doesNotThrow(() => reelFromData(videos[0]), 'and its video is drawn from the mended reel');
    assert.deepEqual(JSON.parse(await store.get(`reels/${id}/reel.json`)), bees, 'nothing is written: it is mended as it is read');
  });

  it('plays a reel made before 23 Dec 2026 in the weather it is about, and leaves the one kept as it was made', async () => {
    const stage = (place, things, moves = [{ do: 'pulse', on: 't0' }]) => ({ type: 'stage', place, things: things.map((th, i) => ({ id: `t${i}`, spot: ['left', 'right'][i], ...th })), moves });
    const scene = (caption, picture) => ({ title: 'Now', caption, say: `${caption} So it is.`, picture });
    const old = {
      format: 'pixelreel/1', title: 'Penguin feet', scenes: [
        { title: 'Penguin feet', caption: 'They stay warm.', say: 'Their feet stay warm.', picture: stage('plain', [{ is: 'person' }]) },
        scene('Happy on ice.', stage('outside', [{ is: 'person', label: 'Penguin' }])),
        scene('A drip from the ice box.', stage('home', [{ is: 'person', label: 'You' }, { is: 'phone', label: 'Ice box' }], [{ do: 'fall', what: 'rain' }])),
        scene('A sunny day.', stage('outside', [{ is: 'person', label: 'You' }]))
      ]
    };
    assert.doesNotThrow(() => reelFromData(old));
    const store = freshStore(), id = newId(), key = `reels/${id}/reel.json`;
    await store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: old.title, scenes: old.scenes.length, state: 'ready', created: '2026-12-18T10:00:00.000Z' }));
    await store.put(key, JSON.stringify(old));
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank()) }), raw = await reels.reel(id);
    assert.deepEqual(raw.scenes.map((one) => one.picture.place), ['plain', 'snowfield', 'home', 'outside'], 'the ice has snow, and a sunny day its sun');
    assert.equal(raw.scenes[2].picture.moves[0].on, 't1', 'it drips from the box, not from the ceiling');
    assert.doesNotThrow(() => reelFromData(raw), 'with the snow it stands in, so it plays');
    assert.deepEqual(raw.scenes.map((one) => one.say), old.scenes.map((one) => one.say), 'every word as it was, so each line finds its recording');
    assert.deepEqual(JSON.parse(await store.get(key)), old, 'nothing is written: the reel kept is as it was made');
    await store.put(key, JSON.stringify(raw));
    assert.deepEqual(await reels.reel(id), raw, 'one put right already is left alone');
    // a reel that lets no more drawings in, one that would not play, or a bank that breaks: played as it is
    const own = Object.fromEntries(Array.from({ length: DRAWN_MAX.count }, (_, i) => [`thing-${i}`, { rows: ['kkk', 'kwk', 'kkk'] }]));
    await store.put(key, JSON.stringify({ ...old, drawings: own }));
    assert.equal((await reels.reel(id)).scenes[1].picture.place, 'outside');
    const broken = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: { findPlace: () => { throw new Error('gone'); } } });
    await store.put(key, JSON.stringify(old));
    assert.deepEqual(await broken.reel(id), old);
  });

  it('says how far the recording has got, line by line, and that a reel behind another is waiting', async () => {
    // the stand-in recorder stops before each line until it is let go, so nothing here depends on how fast the machine is
    const held = [];
    let arrived = () => {};
    const hold = () => new Promise((ok) => { held.push(ok); arrived(); });
    const letGo = async () => {
      while (!held.length) await new Promise((ok) => { arrived = ok; });
      held.shift()();
    };
    const record = async (dir, _log, onLine) => {
      for (let done = 1; done <= 2; done++) {
        await hold();
        onLine(done, 2);
      }
      await hold();
      await fakeRecord(dir);
    };
    const reels = new Reels({ store: freshStore(), record, video: fakeVideo });
    const until = async (id, check) => {
      for (;;) {
        const status = await reels.status(id);
        if (check(status)) return status;
        await new Promise((ok) => setImmediate(ok));
      }
    };
    const first = await reels.create(tea), second = await reels.create(tea);
    assert.equal(first.state, 'recording', 'with nothing else in hand, it is being recorded already');
    assert.equal(second.state, 'queued', 'the one behind it waits its turn');
    assert.equal((await until(first.id, (s) => s.state === 'recording')).recorded, undefined, 'nothing is said until a line is done');
    await letGo();
    assert.deepEqual((({ recorded, lines }) => [recorded, lines])(await until(first.id, (s) => s.recorded === 1)), [1, 2]);
    await letGo();
    assert.equal((await until(first.id, (s) => s.recorded === 2)).state, 'recording');
    assert.equal((await reels.status(second.id)).state, 'queued');
    await letGo();
    const ready = await until(first.id, (s) => s.state === 'ready');
    assert.deepEqual([ready.recorded, ready.lines], [undefined, undefined], 'once it is ready there is nothing left to count');
    for (let i = 0; i < 3; i++) await letGo();
    await reels.idle();
    assert.equal((await reels.status(second.id)).state, 'ready');
  });

  it('records only the lines that changed when a reel improves on an earlier one', async () => {
    const recorded = [], record = thriftyRecord(recorded);
    const store = freshStore();
    const reels = new Reels({ store, record, video: fakeVideo });
    const first = await reels.create(tea);
    await reels.idle();
    assert.deepEqual(recorded, ['Boil the kettle.', 'Pour it.']);

    const changed = { ...tea, scenes: [tea.scenes[0], { ...tea.scenes[1], caption: 'Pour it out.' }, { title: 'Drink', caption: 'Drink it.' }] };
    const second = await reels.create(changed, { improves: first.id });
    assert.equal(second.kept, 1, 'it says how many lines kept their recordings');
    assert.notEqual(second.id, first.id, 'it is a new reel, with a link of its own');
    await reels.idle();
    assert.deepEqual(recorded.slice(2), ['Pour it out.', 'Drink it.'], 'the line that did not change is not recorded again');
    assert.equal((await reels.status(second.id)).state, 'ready');
    const clips = (await reels.manifest(second.id)).clips;
    assert.deepEqual(clips.map((c) => c.text), ['Boil the kettle.', 'Pour it out.', 'Drink it.']);
    assert.equal(String(await store.get(`reels/${second.id}/audio/${clips[0].file}`)), 'said: Boil the kettle.', 'the recording it kept is its own copy');
    assert.equal((await store.list(`reels/${second.id}/audio`)).length, 4, 'three recordings and the list of them: none it has no use for');
    await reels.remove(first.id);
    assert.ok(await store.get(`reels/${second.id}/audio/${clips[0].file}`), 'so deleting the earlier reel takes nothing from it');

    for (const from of [newId(), 'nonsense', second.id.slice(1)]) {
      const alone = await reels.create(tea, { improves: from });
      assert.equal(alone.kept, undefined, `improving on ${from}, which is not a reel, is just making a reel`);
    }
    await reels.idle();
  });

  it('keeps the lines of an earlier reel that is still being recorded when the change is asked for', async () => {
    // someone asks for a change before the first reel has finished: by the change's turn, the first is recorded
    let letGo;
    const held = new Promise((ok) => { letGo = ok; }), recorded = [], thrifty = thriftyRecord(recorded);
    const reels = new Reels({ store: freshStore(), record: async (dir) => { await held; await thrifty(dir); }, video: fakeVideo });
    const first = await reels.create(tea);
    const second = await reels.create({ ...tea, scenes: [...tea.scenes, { title: 'Drink', caption: 'Drink it.' }] }, { improves: first.id });
    assert.deepEqual([first.state, second.state, second.kept], ['recording', 'queued', 2], 'two of its three lines are the first reel\'s');
    letGo();
    await reels.idle();
    assert.deepEqual(recorded, ['Boil the kettle.', 'Pour it.', 'Drink it.'], 'each line was recorded once');
    const done = await reels.status(second.id);
    assert.deepEqual([done.state, done.kept, done.improves], ['ready', 2, undefined]);

    const failing = new Reels({ store: freshStore(), record: async () => { throw new Error('no voice'); }, video: fakeVideo });
    const lost = await failing.create(tea), after = await failing.create(tea, { improves: lost.id });
    await failing.idle();
    assert.equal((await failing.status(after.id)).kept, undefined, 'an earlier reel that could not be recorded has nothing to give');
  });

  it('says in how many seconds a reel recorded slowly may be played', async () => {
    let clock = Date.parse('2026-11-22T10:00:00Z');
    const { record, letGo } = steppedRecord(6), store = freshStore();
    const reels = new Reels({ store, record, video: fakeVideo, now: () => clock });
    const three = { ...tea, scenes: [...tea.scenes, { title: 'Drink', caption: 'Drink it.', say: 'Drink it, and then sit down for a while with a biscuit or two.', picture: { type: 'big', text: 'AH' } }] };
    const { id } = await reels.create(three);
    while ((await reels.status(id))?.state !== 'recording') await new Promise((ok) => setImmediate(ok));
    clock += 60_000;   // a minute for a six-second line: ten seconds a second of speech
    await letGo();
    while ((await reels.status(id)).recorded !== 1) await new Promise((ok) => setImmediate(ok));
    const slow = await reels.early(id);
    assert.equal(slow.playable, false);
    assert.ok(Number.isInteger(slow.readyIn) && slow.readyIn > 30, String(slow.readyIn));
    clock += 4000;
    assert.equal((await reels.early(id)).readyIn, slow.readyIn - 4, 'four seconds on, four seconds less');
    for (let line = 2; line <= 4; line++) await letGo();   // the other two lines, and the recorder's last word
    await reels.idle();
    // the next, before its first line: as long as the last few reels' first lines took, less the wait so far
    const next = await reels.create(three);
    while ((await reels.status(next.id))?.since === undefined) await new Promise((ok) => setImmediate(ok));
    assert.equal(reels.firstLineIn(await reels.status(next.id)), 60, 'the one before took a minute');
    clock += 45_000;
    assert.equal(reels.firstLineIn(await reels.status(next.id)), 15);
    clock += 20_000;
    assert.equal(reels.firstLineIn(await reels.status(next.id)), null, 'longer than that, and nothing is promised');
    clock += 1000;
    await letGo();
    while ((await reels.status(next.id)).recorded !== 1) await new Promise((ok) => setImmediate(ok));
    assert.equal(reels.firstLineIn(await reels.status(next.id)), null, 'nor once it has a line of its own');
    assert.deepEqual(reels.firstLines, [60, 66]);
    for (let line = 2; line <= 4; line++) await letGo();
    await reels.idle();
    assert.equal(new Reels({ store, record, video: fakeVideo }).firstLineIn({ state: 'recording', since: clock }), null, 'with none gone before, none is said');
  });

  it('times each picture by when its words are said, where the voice says so, from the first line played', async () => {
    const say = 'Warm the pot, then the cups, and milk.', said = [0, 0.3, 0.5, 2.9, 3.2, 3.4, 5.1, 5.3];   // "cups" at 3.4: they linger over the pot
    const { record, letGo } = steppedRecord(8, (line) => (line === say ? said : null)), reels = new Reels({ store: freshStore(), record, video: fakeVideo });
    const { id } = await reels.create({ ...tea, scenes: [{ title: 'Pot', caption: 'Warm it.', say, picture: { type: 'list', items: ['The pot', 'The cups', 'The milk'] } }, tea.scenes[1]] });
    await letGo();
    while ((await reels.status(id)).recorded !== 1) await new Promise((ok) => setImmediate(ok));
    const times = ({ picture: p }) => p.items.map((_, i) => p.times?.[i] ?? p.start + i * p.every), wanted = [0.3, 3.2, 5.1];
    const near = (scene, when) => times(scene).forEach((t, i) => assert.ok(Math.abs(t - wanted[i]) < 0.11, `${when}: ${times(scene)}`));
    near((await reels.early(id)).reel.scenes[0], 'while the rest is read');
    await letGo(); await letGo();
    await reels.idle();
    near((await reels.reel(id)).scenes[0], 'once it is ready');
  });

  it('has each line ready to play as soon as it is recorded, and says when a player may start', async () => {
    let clock = Date.parse('2026-11-22T10:00:00Z');
    const { record, letGo } = steppedRecord(6), store = freshStore();
    const reels = new Reels({ store, record, video: fakeVideo, now: () => clock });
    const until = async (id, check) => {
      for (;;) {
        const status = await reels.status(id);
        if (!status || check(status)) return status;
        await new Promise((ok) => setImmediate(ok));
      }
    };
    const { id } = await reels.create(tea);
    await until(id, (s) => s.state === 'recording');
    assert.equal(await reels.early(id), null, 'nothing to play until a line is recorded');

    clock += 3000;   // the first line took three seconds to record, and lasts six
    await letGo();
    const one = await until(id, (s) => s.recorded === 1);
    assert.deepEqual([one.spoken, one.spokenAt - one.since], [6, 3000], 'it keeps how fast the lines are coming');
    const early = await reels.early(id);
    assert.deepEqual(early.clips.map((c) => [c.text, c.seconds]), [['Boil the kettle.', 6]]);
    assert.equal(String(await store.get(`reels/${id}/audio/${early.clips[0].file}`)), 'said: Boil the kettle.', 'the recording is there to be played');
    assert.deepEqual(early.guesses, [{ text: 'Pour it.', seconds: 1.34, readyIn: 2.9 }], 'with a guess at the line still to come, and at when it will be there');
    assert.deepEqual(early.reel.scenes[1].picture, { type: 'icons', items: [{ icon: 'cup', label: 'Tea' }], start: 0.4, every: 1.4 }, 'and its pictures timed to that guess for now');
    assert.equal(early.playable, true, 'half a second a second of speech: the recorder will stay well ahead');
    assert.equal(early.readyIn, undefined, 'and needs no time to say when');
    clock += 2000;
    const overdue = await reels.early(id);
    assert.deepEqual([overdue.playable, overdue.readyIn, overdue.guesses], [false, undefined, [{ text: 'Pour it.', seconds: 1.34 }]], 'two seconds on, that short line is overdue: its pace cannot be trusted, nor any time');
    assert.deepEqual(await reels.reel(id), tea, 'the kept reel is not changed until the voice is done');

    await letGo();
    await until(id, (s) => s.recorded === 2);
    assert.equal((await reels.early(id)).clips.length, 2);
    assert.equal((await reels.early(id)).playable, true, 'every line is recorded');
    await letGo();
    await reels.idle();
    const ready = await reels.status(id);
    assert.deepEqual([ready.state, ready.since, ready.spoken, ready.spokenAt], ['ready', undefined, undefined, undefined]);
    assert.equal(await reels.early(id), null, 'once it is ready there is nothing early about it');
    assert.equal((await reels.manifest(id)).voice, 'peter_yearsley', "the recorder's own list of its recordings is the one kept");
    assert.equal(await reels.early(newId()), null);
  });

  it('puts nothing back for a reel deleted while a line was being recorded', async () => {
    const { record, letGo } = steppedRecord(), store = freshStore();
    const reels = new Reels({ store, record, video: fakeVideo });
    const { id } = await reels.create(tea);
    await letGo();
    while (!(await reels.status(id))?.recorded) await new Promise((ok) => setImmediate(ok));
    assert.equal((await store.list(`reels/${id}/audio`)).length, 2, 'a recording and the list of them');
    await reels.remove(id);
    for (let i = 0; i < 2; i++) await letGo();
    await reels.idle();
    assert.deepEqual(await store.list(`reels/${id}`), [], 'the lines recorded after it was deleted are not kept');
  });

  describe('a reel deleted during a deploy, through the new copy of the service, while the old one is at work on it', () => {
    /** Two copies on one store: the old one's video, or its next line, is held until `letGo`. */
    const during = async (held) => {
      const store = freshStore(), stepped = steppedRecord();
      let drawn, begun;
      const drawing = new Promise((ok) => { begun = ok; }), hold = new Promise((ok) => { drawn = ok; });
      const old = new Reels({ store, record: held === 'video' ? fakeRecord : stepped.record, video: async (...all) => { begun(); await hold; return fakeVideo(...all); } });
      const fresh = new Reels({ store, record: fakeRecord, video: fakeVideo });
      const { id } = await old.create(tea);
      if (held === 'video') await drawing;
      else {
        await stepped.letGo();
        while (!(await old.status(id))?.recorded) await new Promise((ok) => setImmediate(ok));
      }
      const letGo = async () => {
        drawn();
        if (held !== 'video') for (let i = 0; i < 2; i++) await stepped.letGo();
        await old.idle();
      };
      return { store, old, fresh, id, letGo };
    };

    for (const held of ['video', 'line']) {
      it(`leaves nothing of it in the store, where its ${held} was in hand`, async () => {
        const { store, fresh, id, letGo } = await during(held);
        assert.equal(await fresh.remove(id), true);
        await letGo();
        assert.deepEqual(await store.list(`reels/${id}`), [], 'its maker was told that it had gone');
        assert.deepEqual(await store.list(`making/${id}`), []);
      });
    }

    it('takes away a status the old copy was writing at that very moment, once that copy has gone', async () => {
      const { store, old, fresh, id, letGo } = await during('video');
      let gone;
      const waking = fresh.wake(new Promise((ok) => { gone = ok; })), status = await old.status(id);
      await fresh.remove(id);
      await old.save(status);   // read before the delete, and written after it
      await letGo();
      gone();
      assert.deepEqual(await waking, { queued: 0, failed: 0 });
      assert.deepEqual([await store.list(`reels/${id}`), await store.list(`making/${id}`)], [[], []]);
    });

    it('leaves every other reel as it is, and the old copy finishes one that nobody deleted', async () => {
      const { store, fresh, id, letGo } = await during('video');
      const other = await fresh.create(tea);
      await fresh.idle();
      await fresh.remove(other.id);
      await letGo();
      await fresh.wake(0);
      assert.equal((await fresh.status(id)).video, 'ready');
      assert.ok(await store.get(`reels/${id}/video.mp4`));
      assert.deepEqual(await store.list(`reels/${other.id}`), []);
    });
  });

  it('records a reel in another language when that language is switched on, and only then', async () => {
    const asked = [];
    const record = async (dir, log, onLine, options) => { asked.push(options); await fakeRecord(dir); };
    const french = { ...tea, title: 'Le thé', scenes: [{ title: 'La bouilloire', caption: "Faites bouillir l'eau.", picture: { type: 'big', text: 'CHAUFFEZ' } }] };
    const ends = [], video = async (dir, out, progress, options) => { ends.push(options); await fakeVideo(dir, out); };
    const reels = new Reels({ store: freshStore(), record, video, languages: ['french', 'spanish'] });
    const made = await reels.create(french, { language: 'french' });
    assert.equal(made.language, 'french');
    const plain = await reels.create(tea, { language: 'english' });
    assert.equal(plain.language, undefined, 'English is what a reel is in unless it says otherwise');
    await reels.idle();
    assert.deepEqual(asked.map((options) => options.language), ['french', null], 'the recorder is told which language to read in');
    assert.deepEqual(ends, [{ language: 'french' }, { language: null }], "and the video which its end is in, as the reel does not say");
    assert.equal((await reels.status(made.id)).language, 'french');
    await assert.rejects(reels.create(french, { language: 'german' }),
      (err) => err instanceof ReelError && err.problems[0] === 'language: Peter reads English, French, Spanish here, not "german". Write the reel in English, and tell the person so.');
    const english = new Reels({ store: freshStore(), record, video: fakeVideo });
    await assert.rejects(english.create(french, { language: 'french' }), /Peter reads English here, not "french"/, 'with none switched on, English it is');
    assert.equal(languageName('portuguese'), 'Portuguese');
  });

  it('has another narrator read a reel when one is asked for, where that narrator is offered', async () => {
    const asked = [], record = async (dir, log, onLine, options) => { asked.push(options); await thriftyRecord()(dir); };
    const reels = new Reels({ store: freshStore(), record, video: fakeVideo, narrators: ['anna', 'stuart'] });
    const made = await reels.create(tea, { narrator: 'stuart' });
    assert.equal(made.narrator, 'stuart');
    const usual = await reels.create(tea, { narrator: 'peter' });
    assert.equal(usual.narrator, undefined, 'Peter reads unless someone else is asked for');
    await reels.idle();
    assert.deepEqual(asked, [{ language: null, voice: { engine: 'pocket', voice: 'stuart_bell' } }, { language: null, voice: null }], 'the recorder is told whose voice to use');
    await assert.rejects(reels.create(tea, { narrator: 'vera' }),
      (err) => err instanceof ReelError && err.problems[0] === 'narrator: the narrators here are Peter, Anna, Stuart, not "vera". Leave it out for Peter.');
    await assert.rejects(new Reels({ store: freshStore(), record, video: fakeVideo }).create(tea, { narrator: 'anna' }), /the narrators here are Peter, not "anna"/, 'with none offered, Peter it is');
    await assert.rejects(new Reels({ store: freshStore(), record, video: fakeVideo, narrators: ['nobody'] }).create(tea, { narrator: 'nobody' }), ReelError, 'a name that is no narrator cannot be asked for');
    assert.deepEqual(Object.keys(NARRATORS), ['anna', 'vera', 'stuart', 'charles', 'paul', ...SPEECHIFY_NARRATORS]);

    // a change to a reel in another voice keeps none of its recordings: they are not in the new voice
    const changed = await reels.create(tea, { improves: made.id, narrator: 'anna' });
    assert.equal(changed.kept, undefined);
    const same = await reels.create(tea, { improves: made.id, narrator: 'stuart' });
    assert.equal(same.kept, 2, 'in the same voice it keeps them');
    await reels.idle();
  });

  it('has Imogen read every reel where Speechify reads, unless someone chooses another, and Peter any Speechify cannot', async () => {
    assert.deepEqual(SPEECHIFY_NARRATORS, ['imogen', 'hugh', 'benjamin', 'beatrice', 'edmund', 'wren', 'harper', 'dominic', 'lexi', 'wyatt', 'claudette', 'catriona', 'hamish', 'senga', 'linda', 'kim', 'mihika', 'rohit', 'elijah', 'isabelle', 'augustin', 'katharina', 'benedikt', 'ines', 'unai', 'gabi', 'fidel', 'rosanna', 'salvatore', 'leticia', 'thiago', 'madalena', 'gaspar', 'merel', 'wout', 'iga', 'kajetan', 'ebba', 'arvid', 'vasilisa', 'vladimir', 'aseel', 'ismail', 'zeynep', 'mustafa', 'tsumugi', 'saku', 'yunseul', 'doyun', 'thoa', 'trinh', 'mayumi', 'bayani'], 'Imogen first, then the man nearest to Peter');
    assert.deepEqual(byAccent([...SPEECHIFY_NARRATORS, 'peter']).map(([accent, names]) => `${accent} ${names.length}`), ['British 7', 'American 5', 'Scottish 3', 'Australian 2', 'Indian 2', 'Nigerian 1', 'French 2', 'German 2', 'Spanish 2', 'Mexican 2', 'Italian 2', 'Brazilian 2', 'Portuguese 2', 'Dutch 2', 'Polish 2', 'Swedish 2', 'Russian 2', 'Arabic 2', 'Turkish 2', 'Japanese 2', 'Korean 2', 'Vietnamese 2', 'Filipino 2'], 'each accent together, Peter with the British');
    const asked = [];
    let refuse = false;
    // the recorder as recordWith is, Speechify turning it away when told to: Peter reads instead, and it says so
    const record = async (dir, log, onLine, options) => {
      asked.push(options);
      await thriftyRecord()(dir);
      return options.voice?.engine === 'speechify' && refuse ? { peter: true } : { characters: 120 };
    };
    const reels = new Reels({ store: freshStore(), record, video: fakeVideo, narrators: SPEECHIFY_NARRATORS, usual: 'imogen', languages: ['french'] });
    assert.equal(reels.usual, 'imogen');
    // each is recorded before the next is asked for: side by side, they reach the recorder in any order
    const usual = await reels.create(tea);
    await reels.idle();
    assert.equal(usual.narrator, 'imogen', 'Imogen reads when nobody chooses, and the reel says so');
    assert.equal((await reels.create(tea, { narrator: 'benjamin' })).narrator, 'benjamin');
    await reels.idle();
    assert.equal((await reels.create(tea, { narrator: 'peter' })).narrator, undefined, 'Peter, chosen by name');
    await reels.idle();
    assert.equal((await reels.create(tea, { language: 'french' })).narrator, undefined, 'Speechify reads English here: Peter reads French');
    await assert.rejects(reels.create(tea, { narrator: 'anna' }),
      (err) => err instanceof ReelError && err.problems[0] === 'narrator: the narrators here are Imogen, Peter, Hugh, Benjamin, Beatrice, Edmund, Wren, Harper, Dominic, Lexi, Wyatt, Claudette, Catriona, Hamish, Senga, Linda, Kim, Mihika, Rohit, Elijah, Isabelle, Augustin, Katharina, Benedikt, Ines, Unai, Gabi, Fidel, Rosanna, Salvatore, Leticia, Thiago, Madalena, Gaspar, Merel, Wout, Iga, Kajetan, Ebba, Arvid, Vasilisa, Vladimir, Aseel, Ismail, Zeynep, Mustafa, Tsumugi, Saku, Yunseul, Doyun, Thoa, Trinh, Mayumi, Bayani, not "anna". Leave it out for Imogen.');
    await reels.idle();
    assert.deepEqual(asked.map((o) => o.voice), [NARRATORS.imogen, NARRATORS.benjamin, null, null]);
    assert.deepEqual([reels.reader(null), reels.reader('anna'), reels.reader('peter'), reels.reader('wren'), reels.reader('wren', 'french')], ['imogen', 'imogen', 'peter', 'wren', 'peter']);
    // Speechify cannot read it (its allowance used up, say): Peter reads it, and the reel no longer says Imogen
    refuse = true;
    const fell = await reels.create(tea);
    await reels.idle();
    const after = await reels.status(fell.id);
    assert.deepEqual([after.state, after.narrator], ['ready', undefined]);
    // and without Speechify, Peter is the usual narrator, as he always was
    assert.equal(new Reels({ store: freshStore(), record, video: fakeVideo, usual: 'imogen' }).usual, 'peter', 'a usual narrator who is not offered is not the usual one');
  });

  it('refuses a reel with problems, saying every one, and keeps nothing', async () => {
    const store = freshStore();
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo });
    await assert.rejects(reels.create({ ...tea, format: 'nope', scenes: [{ title: 'A' }] }), (err) => err instanceof ReelError && err.problems.length === 2);
    assert.deepEqual(await store.folders('reels'), []);
  });

  it('makes the video as soon as the voice is ready, once, saying how much is drawn as it goes', async () => {
    let made = 0;
    const store = freshStore(), parts = [], put = store.put.bind(store);
    store.put = async (key, bytes) => {   // every part of the video the status ever said was drawn
      const part = key.endsWith('/status.json') ? JSON.parse(bytes).videoPart : undefined;
      if (part !== undefined) parts.push(part);
      return put(key, bytes);
    };
    const reels = new Reels({ store, record: fakeRecord, video: async (dir, out, progress) => {
      made++;
      for (const part of [0, 0.05, 0.25, 0.5, 0.95, 1]) progress(part);
      await fakeVideo(dir, out);
    } });
    const { id } = await reels.create(tea);
    await reels.idle();
    assert.equal(made, 1, 'nobody asked: it is made with the voice');
    assert.deepEqual(parts, [0, 0.2, 0.5, 0.9], 'a tenth at a time, never more, and all of them kept before it says it is made');
    const status = await reels.status(id);
    assert.equal(status.video, 'ready');
    assert.equal(status.videoPart, undefined, 'and once made, no part');
    assert.equal(String(await reels.store.get(`reels/${id}/video.mp4`)), 'video of Tea');
    assert.equal((await reels.requestVideo(id)).video, 'ready', 'asked for, it is there');
    await reels.idle();
    assert.equal(made, 1, 'a made video is not made again');
  });

  it('puts a reel being recorded before every video waiting', async () => {
    const order = [];
    let open;
    const gate = new Promise((ok) => { open = ok; });
    const reels = new Reels({ store: freshStore(), record: async (dir) => { order.push('voice'); await gate; await fakeRecord(dir); }, video: async (dir, out) => { order.push('video'); await fakeVideo(dir, out); } });
    await reels.create(tea);
    await reels.create(tea);
    open();
    await reels.idle();
    assert.deepEqual(order, ['voice', 'voice', 'video', 'video'], 'the second reel\'s voice did not wait for the first one\'s video');
  });

  it('makes the video only when asked, where it is not made with the voice', async () => {
    let made = 0;
    const reels = new Reels({ store: freshStore(), record: fakeRecord, video: async (dir, out) => { made++; await fakeVideo(dir, out); }, videoAfterVoice: false });
    const { id } = await reels.create(tea);
    await reels.idle();
    assert.equal(made, 0);
    assert.equal((await reels.requestVideo(id)).video, 'queued');
    assert.equal((await reels.requestVideo(id)).video, 'queued', 'asking twice queues it once');
    await reels.idle();
    assert.equal((await reels.status(id)).video, 'ready');
    assert.equal(String(await reels.store.get(`reels/${id}/video.mp4`)), 'video of Tea');
    await reels.requestVideo(id);
    await reels.idle();
    assert.equal(made, 1, 'a made video is not made again');
  });

  it('draws a reel\'s own picture the first time it is asked for, and keeps it with the reel once its length is known', async () => {
    const drawn = [];
    let letGo;
    const held = new Promise((ok) => { letGo = ok; });
    const reels = new Reels({ store: freshStore(), record: async (dir) => { await held; return fakeRecord(dir); }, video: fakeVideo, picture: async (raw, { seconds }) => { drawn.push(seconds); return fakePicture(raw); } });
    const { id } = await reels.create(tea);
    assert.equal(String(await reels.card(id)), 'picture of Tea', 'before the voice is recorded: a link is often sent at once');
    await reels.card(id);
    assert.deepEqual(drawn, [null], 'drawn once, however many ask');
    assert.equal(await reels.store.get(`reels/${id}/link-2.png`), null, 'and that one is not kept with the reel, as it cannot say how long it lasts');
    letGo();
    await reels.idle();
    await reels.card(id);
    assert.equal(String(await reels.card(id)), 'picture of Tea');
    assert.deepEqual(drawn, [null, (await reels.status(id)).seconds], 'a drawn picture is not drawn again');
    assert.equal(await reels.card('AAAAAAAAAAAAAAAAAAAAAA'), null, 'no reel, no picture');
    await reels.remove(id);
    assert.equal(await reels.store.get(`reels/${id}/link-2.png`), null, 'it goes when the reel does');
    assert.equal(await reels.card(id), null);
  });

  it('says so, and gives nothing, when a picture cannot be drawn', async () => {
    const said = [];
    const reels = new Reels({ store: freshStore(), record: () => new Promise(() => {}), video: fakeVideo, picture: async () => { throw new Error('no canvas'); }, log: (l) => said.push(l) });
    const { id } = await reels.create(tea);
    assert.equal(await reels.card(id), null);
    assert.match(said.join('\n'), /its picture could not be drawn: Error: no canvas/);
    assert.equal(await reels.store.get(`reels/${id}/link-2.png`), null);
  });

  it('waits for the voice before making a video', async () => {
    const reels = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo });
    const { id } = await reels.create(tea);
    assert.equal((await reels.requestVideo(id)).video, 'none', 'not until the voice is recorded');
  });

  it('is ready where its mark in the store will not go just then', async () => {
    // written ready, and then said to have failed (25 Dec 2026)
    const store = freshStore(), remove = store.remove.bind(store), said = [];
    let fails = 1;
    store.remove = async (key) => { if (fails && key.startsWith('making/')) { fails -= 1; throw new Error('503'); } return remove(key); };
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, log: (l) => said.push(l) });
    const { id } = await reels.create(tea);
    await reels.idle();
    const { state, video } = await reels.status(id);
    assert.deepEqual([state, video, fails], ['ready', 'ready', 0]);
    assert.ok(said.some((l) => l.includes('its mark could not be taken away')));
  });

  it('says plainly when recording fails, and logs why', async () => {
    const said = [], failed = [];
    const reels = new Reels({ store: freshStore(), record: async () => { throw new Error('model missing'); }, video: fakeVideo, log: (l) => said.push(l), failed: (why, { title }) => failed.push([why, title]) });
    const { id } = await reels.create(tea);
    await reels.idle();
    const status = await reels.status(id);
    assert.equal(status.state, 'failed');
    assert.deepEqual(failed, [['voice', tea.title]], 'and the site\'s owner has it counted, once (numbers.mjs)');
    assert.equal(status.error, 'The voice could not be recorded. Try again in a while.');
    assert.ok(said.some((l) => l.includes('model missing')), 'the reason goes to the log, not the person');
    // and one that has its voice is told of too, once: only then is whatever kept the last from being made over (Owner.voiced)
    const voiced = [], well = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, log: () => {}, failed: () => voiced.push('failed'), voiced: () => voiced.push('read') });
    await well.create(tea);
    assert.deepEqual(voiced, [], 'not as it is written');
    await well.idle();
    assert.deepEqual(voiced, ['read']);
  });

  // the page of a reel that failed lets go of its key, and nothing goes by time: the first of what was pasted was kept for good, with nobody left who could delete it (25 Dec 2026)
  it('keeps nothing of what a reel that could not be made was asked with, nor the scenes written of it', async () => {
    const behind = [], letter = 'Dear Ms Okafor, your tenancy ends on 3 May.', store = freshStore(), kept = async (id) => (await store.list(`reels/${id}`)).map((key) => key.split('/').slice(2).join('/')).sort();
    const reels = new Reels({ store, record: async () => { throw new Error('model missing'); }, video: fakeVideo, log: () => {}, during: (_, work) => { behind.push(work); } }), done = async () => { await reels.idle(); await Promise.all(behind); };
    const one = await reels.begin('Your reel', { notes: [letter], owned: true });
    assert.deepEqual(await kept(one.id), ['notes.json', 'owner.txt', 'status.json'], 'as it is written, they are there');
    await reels.fail(one.id, 'That did not work. Try again in a minute.');
    await done();
    assert.deepEqual([await kept(one.id), await reels.notesOf(one.id)], [['owner.txt', 'status.json'], []], 'what its page says, and what deletes it');
    // written, and never heard: its scenes say the letter again
    const two = await reels.begin('Your reel', { notes: [letter], owned: true });
    await reels.write(two.id, tea);
    await done();
    assert.equal((await reels.status(two.id)).state, 'failed');
    assert.deepEqual([await kept(two.id), (await reels.status(two.id)).title], [['owner.txt', 'status.json'], 'Your reel'], 'nor is it called what the letter was about');
    // none could be made for anybody: its page still offers the one kept ready that is nearest, though the store has nothing
    const three = await reels.begin('Your reel', { notes: [letter], owned: true });
    await reels.fail(three.id, 'No more reels just now.', { paused: true });
    await done();
    assert.deepEqual([await kept(three.id), await reels.notesOf(three.id)], [['owner.txt', 'status.json'], [letter]]);
    // a paper by itself, with nothing typed beside it: no notes, and its scenes say what it said
    const paper = await reels.begin('Your reel', { from: { what: 'document' }, owned: true });
    await reels.write(paper.id, tea);
    await done();
    assert.deepEqual([(await reels.status(paper.id)).state, await kept(paper.id)], ['failed', ['owner.txt', 'status.json']]);
    // nor which website it was made from, nor the country it was asked in, but where its page says who to ring, as that is another number in another country
    const kinds = async (question, from) => {
      const { id } = await reels.begin('Your reel', { notes: [question], from, made: { way: 'website', place: 'IE' }, owned: true }), help = async () => helpOf(await reels.status(id)), before = await help();
      await reels.fail(id, 'That did not work. Try again in a minute.');
      await done();
      const status = await reels.status(id);
      assert.deepEqual([await help(), status.made.way, status.state, status.error], [before, 'website', 'failed', 'That did not work. Try again in a minute.']);
      return [Boolean(before), status.from, status.made.place];
    };
    assert.deepEqual(await kinds('https://clinic.example/tests', { what: 'page', sites: ['clinic.example'] }), [false, { what: 'page' }, 'unknown']);
    assert.deepEqual(await kinds('why is the sky blue', { what: 'question' }), [false, { what: 'question' }, 'unknown']);
    assert.deepEqual(await kinds('I am in debt and cannot pay my rent', { what: 'question' }), [true, { what: 'question' }, 'IE']);
    // one Claude sent is as it was: whoever asked for it there has its key still, and its words to send again
    const four = await reels.create(tea, { owned: true });
    await done();
    assert.ok((await kept(four.id)).includes('reel.json'));
  });

  it('says who to ring just as before on the page of a reel that could not be made, and lets go of all else its status had', async () => {
    const behind = [], store = freshStore(), told = [], reels = new Reels({ store, record: async () => { throw new Error('model missing'); }, video: fakeVideo, log: () => {}, during: (_, work) => { behind.push(work); } });
    const unheard = reels.unheard.bind(reels), helps = (status) => [helpOf(status), helpSent(status)];
    reels.unheard = async (id) => { told.push(helps(await reels.status(id))); return unheard(id); };
    const checked = { on: '2026-12-25', from: [{ site: 'nhs.uk', url: 'https://www.nhs.uk/x' }] };
    const left = async (question, topic, more = {}) => {
      const { id } = await reels.begin('Your reel', { notes: [question], from: { what: 'question' }, made: { way: 'website', place: 'GB' }, owned: true, ...more });
      await reels.write(id, { ...tea, topic, checked });
      await reels.idle(); await Promise.all(behind);
      const status = await reels.status(id);
      assert.deepEqual(helps(status), told.at(-1), question);
      return Object.keys(status).filter((name) => !['id', 'title', 'state', 'scenes', 'seconds', 'created', 'video', 'error', 'plain', 'made', 'from'].includes(name)).sort();
    };
    assert.deepEqual(await left('why is the bank rate 4 percent', 'money', { end: { name: 'Ann Lee', web: 'annlee.example' } }), [], 'nor a member\'s own ending');
    assert.ok((await left('I am in debt and cannot pay my rent', 'money')).includes('help'));
    assert.ok((await left('why do paper cuts hurt so much', 'health')).includes('topic'), 'and what is told to somebody only sent it');
    // one made again has no notes of its own, and was left whole
    const { id } = await reels.begin('Tea', { from: { what: 'question' }, again: 'A'.repeat(22), made: { way: 'website', place: 'GB' }, owned: true });
    await reels.write(id, tea);
    await reels.idle(); await Promise.all(behind);
    assert.deepEqual([(await reels.status(id)).title, await store.get(`reels/${id}/reel.json`)], ['Your reel', null]);
  });

  it('opens on 999 for danger typed beside a photo, also where it is heard after its reel could not be made', async () => {
    const reels = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, log: () => {} });
    for (const [notes, typed] of [[['my son ate this'], true], [['https://heart-attack.example/x'], false]]) {
      const { id } = await reels.begin('Your reel', { notes, from: { what: 'picture' }, owned: true }), beside = async () => typedDanger({ asked: 'danger' }, await reels.status(id), await reels.notesOf(id));
      assert.equal(await beside(), typed);
      await reels.fail(id, 'That did not work.');
      await reels.forget(id, await reels.status(id));
      assert.deepEqual([await reels.notesOf(id), await beside()], [[], typed]);
    }
  });

  it('puts nothing back once a reel could not be read aloud, and a new copy takes away what a stopped one had not', async () => {
    // a picture put right just after the voice failed wrote the whole letter again
    const store = freshStore(), behind = [], look = Promise.withResolvers?.() ?? (() => { const one = {}; one.promise = new Promise((ok) => { one.resolve = ok; }); return one; })();
    const reels = new Reels({ store, record: async () => { throw new Error('model missing'); }, video: fakeVideo, log: () => {}, during: (_, work) => { behind.push(work); },
      critic: async (raw) => { await look.promise; return { raw: { ...raw, title: 'Tea, looked at' } }; } });
    const one = await reels.begin('Your reel', { notes: ['Dear Ms Okafor'], from: { what: 'writing' }, owned: true });
    await reels.write(one.id, tea);
    await reels.idle(); await Promise.all(behind);
    look.resolve();
    for (let i = 0; i < 20; i++) await new Promise((ok) => { setTimeout(ok, 5); });
    assert.equal(await store.get(`reels/${one.id}/reel.json`), null);
    // stopped between the two: said to have failed, and its letter still there
    const two = await reels.begin('Your reel', { notes: ['Dear Ms Okafor'], from: { what: 'writing' }, owned: true });
    reels.forget = () => new Promise(() => {});
    await reels.fail(two.id, 'That did not work.');
    assert.notEqual(await store.get(`reels/${two.id}/notes.json`), null);
    const next = new Reels({ store, record: fakeRecord, video: fakeVideo, log: () => {} });
    await next.resume();
    await next.resume();
    assert.deepEqual([await store.get(`reels/${two.id}/notes.json`), await store.get(`making/${two.id}`)], [null, null]);
  });

  it('keeps no film of a reel that failed after its film was lined up', async () => {
    const store = freshStore(), behind = [], put = store.put.bind(store);
    let refuses = 1;
    store.put = async (key, bytes) => { if (key.endsWith('status.json') && /"state": "ready"/.test(String(bytes)) && refuses-- > 0) throw new Error('store away'); return put(key, bytes); };
    const film = async (dir, out) => { await new Promise((ok) => { setTimeout(ok, 60); }); writeFileSync(out, 'a film of the letter'); };
    const reels = new Reels({ store, record: fakeRecord, video: film, log: () => {}, during: (_, work) => { behind.push(work); } });
    const { id } = await reels.begin('Your reel', { notes: ['Dear Ms Okafor'], from: { what: 'writing' }, owned: true });
    await reels.write(id, tea);
    await reels.idle(); await Promise.all(behind); await reels.idle();
    const { state, video } = await reels.status(id);
    assert.deepEqual([state, video, await store.get(`reels/${id}/video.mp4`), await store.get(`making/${id}`)], ['failed', 'none', null, null]);
  });

  it('goes on with the others at a start where the store will not do one of them, and tries that one again', async () => {
    const store = freshStore(), old = new Reels({ store, record: fakeRecord, video: fakeVideo, log: () => {} });
    await store.put('making/since.json', '{}');   // not its first start ever: it goes by the marks
    old.forget = async () => {};
    old.enqueue = () => {};
    const stuck = await old.begin('Your reel', { notes: ['Dear Ms Okafor'], from: { what: 'writing' }, owned: true });
    await old.fail(stuck.id, 'That did not work.');
    const waiting = await old.begin('Tea', { owned: true });
    await old.write(waiting.id, tea);
    const next = new Reels({ store, record: fakeRecord, video: fakeVideo, log: () => {} }), forget = next.forget.bind(next);
    next.forget = async () => { throw new Error('store away'); };
    await assert.rejects(next.resume(), /store away/);
    await next.idle();
    assert.equal((await next.status(waiting.id)).state, 'ready');
    next.forget = forget;
    await next.resume();
    assert.equal(await store.get(`reels/${stuck.id}/notes.json`), null);
  });

  it('leaves the line of a reel that failed nameless in the day book, though it was to be named', async () => {
    const store = freshStore(), reels = new Reels({ store, record: fakeRecord, video: fakeVideo, log: () => {} });
    const { id } = await reels.begin('Your reel', { notes: ['Dear Ms Okafor'], from: { what: 'writing' }, owned: true }), entry = { title: 'Your tenancy ends', topic: 'law', things: ['house'], own: [], wishes: [], how: 'website' };
    reels.momentOf = async () => null;
    reels.bookable = async () => true;
    const name = await reels.bookNew(id, entry, {});
    reels.forget = async () => {};
    reels.want = () => reels.fail(id, 'That did not work.');   // it fails as the pictures it lacked are noted
    await name();
    const [line] = await store.list('daybook');
    assert.deepEqual((({ title, topic, things }) => ({ title, topic, things }))(JSON.parse(await store.get(line))), { title: '', topic: 'other', things: [] });
  });

  it('takes away what a reel that failed was asked with once the store can, where it cannot just then', async () => {
    const store = freshStore(), remove = store.remove.bind(store), reels = new Reels({ store, record: fakeRecord, video: fakeVideo, log: () => {} });
    const { id } = await reels.begin('Your reel', { notes: ['my own letter'] });
    let times = 0;
    store.remove = async (key) => { if (key.endsWith('notes.json') && times++ < 2) throw new Error('503'); return remove(key); };
    reels.againMs = 5;
    await reels.fail(id, 'That did not work. Try again in a minute.');
    for (let i = 0; i < 400 && await store.get(`reels/${id}/notes.json`); i++) await new Promise((ok) => { setTimeout(ok, 5); });
    assert.deepEqual([await store.get(`reels/${id}/notes.json`), times], [null, 3]);
    // stopped half way, and not able to say whether there are notes at all: the scenes go too
    const two = await reels.begin('Your reel', { notes: ['my own letter'] }), get = store.get.bind(store);
    await store.put(`reels/${two.id}/reel.json`, JSON.stringify(tea));
    let gone = 0, asks = 0;
    store.remove = async (key) => { if (key.endsWith('/reel.json') && gone++ < 1) throw new Error('503'); return remove(key); };
    store.get = async (key) => { if (key.endsWith(`${two.id}/notes.json`) && asks++ < 1) throw new Error('503'); return get(key); };
    await reels.fail(two.id, 'That did not work. Try again in a minute.');
    for (let i = 0; i < 400 && (await store.list(`reels/${two.id}`)).length > 1; i++) await new Promise((ok) => { setTimeout(ok, 5); });
    assert.deepEqual((await store.list(`reels/${two.id}`)).map((key) => key.split('/').at(-1)), ['status.json']);
  });

  it('says the reel failed when the store fails as its job begins, rather than leaving it waiting for ever', async () => {
    // a bucket that fails once, after its own retries, as the job copies the reel's files out
    const store = freshStore(), list = store.list.bind(store);
    let blip = true;
    store.list = async (prefix) => { if (blip) { blip = false; throw new Error('the store could not list: 503'); } return list(prefix); };
    const said = [];
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, videoAfterVoice: false, log: (l) => said.push(l) });
    const failed = await reels.create(tea);
    await reels.idle();
    assert.deepEqual(await reels.status(failed.id).then((s) => [s.state, s.error]), ['failed', 'The voice could not be recorded. Try again in a while.']);
    assert.ok(said.some((l) => l.includes('could not list: 503')), 'and why goes to the log');

    // and a video the same, or its Download video panel would wait for ever
    const { id } = await reels.create(tea);
    await reels.idle();
    assert.equal((await reels.status(id)).state, 'ready');
    blip = true;
    assert.equal((await reels.requestVideo(id)).video, 'queued');
    await reels.idle();
    assert.equal((await reels.status(id)).video, 'failed');
    assert.equal((await reels.status(id)).state, 'ready', 'and the reel itself still plays');
  });

  describe('with the store out of reach as a reel ends', () => {
    /** Reels whose store refuses everything from trouble() on, until well(), and what they said. */
    const troubled = (more = {}) => {
      const store = freshStore(), said = [], held = [];
      let out = false;
      for (const how of ['get', 'put', 'list', 'remove']) {
        const right = store[how].bind(store);
        store[how] = async (...given) => { if (out) throw new Error(`the store could not ${how}: 503`); return right(...given); };
      }
      const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, videoAfterVoice: false, log: (l) => said.push(l), during: (what, work) => { held.push(what); return work; }, againMs: 5, ...more });
      const ended = async (id, of = 'state') => { for (let i = 0; i < 400; i++) { const now = (await reels.status(id))[of]; if (now === 'failed') return now; await new Promise((ok) => setTimeout(ok, 5)); } return 'waited for ever'; };
      return { store, reels, said, held, ended, trouble: () => { out = true; }, well: () => { out = false; } };
    };
    const aWhile = () => new Promise((ok) => setTimeout(ok, 60));
    /** What `work` resolves with, with Node kept awake for it meanwhile, as a service that listens is. */
    const awake = (work) => { const on = setInterval(() => {}, 1000); return work.finally(() => clearInterval(on)); };

    it('says that one being written failed as soon as the store can be told, and is kept awake till then', async () => {
      const { reels, said, held, ended, trouble, well } = troubled(), { id } = await reels.begin('A cup of tea');
      trouble();
      await reels.fail(id, 'Something went wrong. Try again in a while.');   // and nobody waits for the store
      await aWhile();
      assert.deepEqual(held.filter((what) => what === 'how a reel ended'), ['how a reel ended'], 'once, however often it is tried');
      well();
      assert.equal(await ended(id), 'failed');
      assert.equal((await reels.status(id)).error, 'Something went wrong. Try again in a while.');
      await aWhile();
      assert.equal(said.filter((l) => l.includes('how it ended')).length, 2, 'one line as it begins and one as it is done');
    });

    it('says that one being recorded failed, and a film', async () => {
      const at = {}, { reels, ended, trouble, well } = troubled({ record: async (dir) => { if (at.voice) { trouble(); throw new Error('no voice'); } await fakeRecord(dir); }, video: async () => { trouble(); throw new Error('no film'); } });
      at.voice = true;
      const { id } = await reels.create(tea);
      await reels.idle();
      await aWhile();
      well();
      assert.equal(await ended(id), 'failed');
      at.voice = false;
      const played = await reels.create(tea);
      await reels.idle();
      await reels.requestVideo(played.id);
      await reels.idle();
      await aWhile();
      well();
      assert.equal(await ended(played.id, 'video'), 'failed');
      assert.equal((await reels.status(played.id)).state, 'ready', 'and it still plays');
    });

    it('leaves alone one that the same press has begun again meanwhile', async () => {
      for (const again of ['writing', 'beside']) {   // by itself, or beside another written for the same question
        const { reels, trouble, well } = troubled(), { id } = await reels.begin('A cup of tea');
        trouble();
        await reels.fail(id, 'Something went wrong.');
        reels[again].set(id, {});
        well();
        await aWhile();
        assert.equal((await reels.status(id)).state, 'writing', again);
      }
    });

    it('picks up what the copy before left once it can, and gives up at once on what no wait can mend', async () => {
      const { store, reels: old, trouble, well } = troubled(), { id } = await old.begin('A cup of tea');
      const fresh = new Reels({ store, record: fakeRecord, video: fakeVideo, againMs: 5 });
      trouble();
      const waking = awake(fresh.wake(0));
      await aWhile();
      well();
      assert.deepEqual(await waking, { queued: 0, failed: 1 });
      assert.equal((await fresh.status(id)).state, 'failed');
      const { id: broken } = await old.begin('Another');
      await store.put(`reels/${broken}/status.json`, '<html>');
      await assert.rejects(new Reels({ store, record: fakeRecord, video: fakeVideo, againMs: 60_000 }).wake(0), SyntaxError);
    });

    it('stops telling it as the service stops: the next copy looks at every reel that is not finished', async () => {
      const { reels, said, trouble } = troubled(), { id } = await reels.begin('A cup of tea');
      trouble();
      await reels.fail(id, 'Something went wrong.');
      await reels.stop();
      await aWhile();
      assert.ok(said.some((l) => l.includes('was not told how it ended')));
    });
  });

  it('deletes a reel straight away when asked, even mid-recording', async () => {
    let release;
    const gate = new Promise((ok) => { release = ok; });
    const reels = new Reels({ store: freshStore(), record: async (dir) => { await gate; await fakeRecord(dir); }, video: fakeVideo });
    const { id } = await reels.create(tea);
    await new Promise((ok) => setImmediate(ok));
    assert.equal(await reels.remove(id), true);
    release();
    await reels.idle();
    assert.equal(await reels.status(id), null);
    assert.deepEqual(await reels.store.list(`reels/${id}`), [], 'the finished recording is not saved back');
    assert.equal(await reels.remove(id), false);
  });

  it('deletes a reel for good at any moment of its video being made, which once came back with its page', async () => {
    // four of the live check's own, deleted on 11 and 12 Dec 2026 as their video was drawn, were there again as it was kept, with that and a status and nothing else
    for (const when of ['drawn', 'video.mp4', 'status.json']) {
      const store = freshStore(), put = store.put.bind(store), seen = [];
      let id = null, filming = false;
      const gone = async (at) => { if (at === when && filming && !seen.length) { seen.push(at); assert.equal(await reels.remove(id), true); } };
      const video = async (...given) => { filming = true; await fakeVideo(...given); await gone('drawn'); };
      const reels = new Reels({ store, record: fakeRecord, video, log: () => {} });
      store.put = async (key, bytes) => { await gone(key.split('/').at(-1)); return put(key, bytes); };
      ({ id } = await reels.create(tea));
      await reels.idle();
      assert.deepEqual([seen, await reels.status(id), await store.list(`reels/${id}`)], [[when], null, []], when);
      // and through a copy of the service that never heard of the delete, as the next one is
      assert.equal(await new Reels({ store, record: fakeRecord, video: fakeVideo }).status(id), null, when);
    }
  });

  it('deletes a reel for good even when the delete lands as its job is writing to it, and never brings it back failed', async () => {
    // the job reads the reel's status to say it is recording, and the delete comes in just then, before it writes it back:
    // on a busy machine this happened by itself (main's CI, 13 Dec 2026), leaving a reel nobody could delete, failed
    const store = freshStore(), get = store.get.bind(store), said = [], read = [];
    const record = async (dir, log, onLine, { voice } = {}) => { read.push(voice?.voice ?? 'peter'); await fakeRecord(dir); };
    const reels = new Reels({ store, record, video: fakeVideo, log: (l) => said.push(l) });
    const checkOut = reels.checkOut.bind(reels);
    let job = null;
    reels.checkOut = async (id) => { const dir = await checkOut(id); job = id; return dir; };
    store.get = async (key) => {
      const bytes = await get(key);
      if (job && key === `reels/${job}/status.json`) { const id = job; job = null; assert.equal(await reels.remove(id), true); }
      return bytes;
    };
    const { id } = await reels.create(tea);
    await reels.idle();
    assert.equal(await reels.status(id), null);
    assert.deepEqual(await store.list(`reels/${id}`), [], 'nothing of it is written back');
    assert.equal(await reels.remove(id), false);
    assert.deepEqual(said.filter((l) => l.includes('failed')), [], 'and nothing says it failed');
    assert.deepEqual(read, [], 'nor is it read for nobody: gone, it once looked like a reel nobody had chosen a voice for, so Peter read the whole of it');

    // nor anything that lands while the delete is under way: a ready reel's picture for a link, say
    const ready = await reels.create(tea);
    await reels.idle();
    reels.picture = async () => { assert.equal(await reels.remove(ready.id), true); return new Uint8Array([1]); };
    await reels.card(ready.id);
    assert.deepEqual(await store.list(`reels/${ready.id}`), []);
  });

  it('deletes all of a reel, even when the store will not give one file up just then, or the service stops half way', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const store = freshStore(), said = [], remove = store.remove.bind(store);
    let stuck = '';
    store.remove = async (key) => {
      if (stuck && key.startsWith('reels/') && !key.endsWith(stuck)) {   // all but one of its files go, as a bucket's do
        for (const each of await store.list(key)) if (!each.endsWith(stuck)) await remove(each);
        if ((await store.list(key)).length) throw new Error('slow down');
        return;
      }
      if (stuck && key.endsWith(stuck)) throw new Error('slow down');
      await remove(key);
    };
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, log: (l) => said.push(l) });
    const make = async () => { const { id } = await reels.create(tea); await reels.idle(); await store.put(`reels/${id}/video.mp4`, 'x'); return id; };

    // one file will not go: the reel is gone for everybody at once all the same, and that file when it is asked for again
    const id = await make();
    stuck = 'video.mp4';
    assert.equal(await reels.remove(id), true);
    assert.equal(await reels.status(id), null, 'nobody can open it');
    assert.deepEqual(await store.list(`reels/${id}`), [`reels/${id}/video.mp4`]);
    assert.deepEqual(await store.list(GOING), [`${GOING}/${id}`], 'and the store itself says there is more to do');
    assert.ok(said.some((l) => l.startsWith(`${id}: deleted, but not all of it`)));
    stuck = '';
    t.mock.timers.tick(GOING_AGAIN_MS);
    while ((await store.list(GOING)).length) await new Promise((ok) => setImmediate(ok));
    assert.deepEqual(await store.list(`reels/${id}`), [], 'nothing of it is left');

    // the service stops before that: the next copy finishes it, its status too, if that was what would not go
    for (const file of ['video.mp4', 'status.json']) {
      const next = await make();
      stuck = file;
      assert.equal(await reels.remove(next), true);
      stuck = '';
      const after = new Reels({ store, record: fakeRecord, video: fakeVideo });
      await after.wake(Promise.resolve());
      assert.deepEqual([await store.list(`reels/${next}`), await store.list(GOING), await after.status(next)], [[], [], null], file);
    }

    // where not even its mark can be put, nothing is begun, and whoever asked may ask again
    const last = await make(), put = store.put.bind(store);
    store.put = async (key, bytes) => { if (key.startsWith(GOING)) throw new Error('slow down'); await put(key, bytes); };
    await assert.rejects(reels.remove(last), /slow down/);
    assert.equal((await reels.status(last)).state, 'ready');
    store.put = put;
    assert.equal(await reels.remove(last), true);
    assert.deepEqual(await store.list(`reels/${last}`), []);
  });

  it('carries on after a restart with the jobs that were waiting', async () => {
    const store = freshStore();
    const before = new Reels({ store, record: () => new Promise(() => {}), video: fakeVideo });
    const { id } = await before.create(tea);   // its recording never finishes: the service stopped
    while ((await before.status(id)).state !== 'recording') await new Promise((ok) => setImmediate(ok));
    const after = new Reels({ store, record: fakeRecord, video: fakeVideo });
    assert.deepEqual(await after.resume(), { queued: 1, failed: 0 }, 'it says how many it picked up');
    await after.idle();
    assert.equal((await after.status(id)).state, 'ready');
    const again = new Reels({ store, record: fakeRecord, video: fakeVideo });
    assert.deepEqual(await again.resume(), { queued: 0, failed: 0 }, 'and that nothing was cut short when nothing was');
  });

  it('leaves alone the reels begun since it started, as it answers while it picks up the rest', async () => {
    const store = freshStore();
    const after = new Reels({ store, record: fakeRecord, video: fakeVideo });
    const writing = await after.begin('Being written');   // a visitor's, begun before resume() reached it
    const quiet = await after.begin('Kept ready', { quiet: true });
    await after.resume();
    assert.equal((await after.status(writing.id)).state, 'writing', 'not failed as one a restart cut short');
    assert.equal((await after.status(quiet.id)).state, 'writing', 'nor removed as one the service was making before it stopped');
    const later = new Reels({ store, record: fakeRecord, video: fakeVideo });
    assert.deepEqual(await later.resume(), { queued: 0, failed: 1 }, 'the one being written counts as failed; the quiet one is made again, not counted');
    assert.equal((await later.status(writing.id)).state, 'failed', 'after another restart it is one that was cut short');
  });

  it('picks up a reel a deploy left waiting by reading only the reels not finished, however many are kept (scale hunt F1)', async () => {
    const store = freshStore();
    const first = new Reels({ store, record: fakeRecord, video: fakeVideo });
    await first.resume();   // a start once the marks are kept: every unfinished reel has one from now on
    for (let i = 0; i < 50; i++) {
      await Promise.all(Array.from({ length: 100 }, () => {
        const id = newId();
        return store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: 'Done', scenes: 1, state: 'ready', seconds: 9, created: '2026-12-01T00:00:00.000Z', video: 'ready' }));
      }));
    }
    const left = new Reels({ store, record: () => new Promise(() => {}), video: fakeVideo });
    const { id } = await left.create(tea);   // its recording never finishes: a deploy stopped the copy
    while ((await left.status(id)).state !== 'recording') await new Promise((ok) => setImmediate(ok));
    const read = [], get = store.get.bind(store), folders = store.folders.bind(store);
    store.get = async (key) => { read.push(key); return get(key); };
    store.folders = async (prefix) => { read.push(`folders ${prefix}`); return folders(prefix); };
    const after = new Reels({ store, record: fakeRecord, video: fakeVideo });
    assert.deepEqual(await after.resume(), { queued: 1, failed: 0 });
    const others = read.filter((key) => !key.includes(id));
    assert.deepEqual(others, ['making/since.json'], `of the others, it read ${others.length}: ${others.slice(0, 5).join(', ')}`);
    await after.idle();
    assert.equal((await after.status(id)).state, 'ready');
    assert.deepEqual(await store.list('making'), ['making/since.json'], 'once it is ready, its mark goes');
  });

  it('looks at every reel at the first start with the marks, as a copy before them left none, and marks what it picks up', async () => {
    const store = freshStore();
    const id = newId(), video = newId();
    await store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: 'Left', scenes: 1, state: 'queued', seconds: 0, created: '2026-12-18T00:00:00.000Z', video: 'none' }));
    await store.put(`reels/${id}/reel.json`, JSON.stringify(tea));
    await store.put(`reels/${video}/status.json`, JSON.stringify({ id: video, title: 'Filmed', scenes: 1, state: 'ready', seconds: 9, created: '2026-12-18T00:00:00.000Z', video: 'queued' }));
    await store.put(`reels/${video}/reel.json`, JSON.stringify(tea));
    const first = new Reels({ store, record: () => new Promise(() => {}), video: () => new Promise(() => {}) });
    assert.deepEqual(await first.resume(), { queued: 2, failed: 0 }, 'neither has a mark, and both are found');
    assert.deepEqual((await store.list('making')).sort(), [`making/${id}`, `making/${video}`, 'making/since.json'].sort(), 'each picked up is marked, so a stop before it is done leaves it for the next');
    const second = new Reels({ store, record: fakeRecord, video: fakeVideo });
    const folders = store.folders;
    store.folders = async () => assert.fail('the next start reads the marks alone');
    assert.deepEqual(await second.resume(), { queued: 2, failed: 0 });
    store.folders = folders;
    await second.idle();
    assert.equal((await second.status(id)).state, 'ready');
    assert.equal((await second.status(video)).video, 'ready');
    assert.deepEqual(await store.list('making'), ['making/since.json'], 'and once both are done, nothing is marked');
  });

  it('marks a reel while it is not finished, and clears a mark whose reel is done or deleted', async () => {
    const store = freshStore();
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo });
    await reels.resume();
    const writing = await reels.begin('Being written');
    assert.deepEqual((await store.list('making')).sort(), [`making/${writing.id}`, 'making/since.json'].sort(), 'marked before its status says it is being written');
    await reels.remove(writing.id);
    const kept = await reels.create(tea);
    await reels.idle();
    assert.equal((await reels.status(kept.id)).video, 'ready');
    assert.deepEqual(await store.list('making'), ['making/since.json'], 'deleted, or done with its video, it has no mark');
    // a mark left over, by a copy stopped between a reel's last status and taking its mark away, is cleared at the next start
    await store.put(`making/${kept.id}`, '1');
    const gone = newId();
    await store.put(`making/${gone}`, '1');
    assert.deepEqual(await new Reels({ store, record: fakeRecord, video: fakeVideo }).resume(), { queued: 0, failed: 0 });
    assert.deepEqual(await store.list('making'), ['making/since.json']);
  });

  it('never asks Hugging Face for anything at run time: the image has every model built in', () => {
    const docker = readFileSync(new URL('../Dockerfile', import.meta.url), 'utf8');
    const offline = docker.search(/^ENV HF_HUB_OFFLINE=1 /m);
    assert.ok(offline > 0, 'the image sets HF_HUB_OFFLINE=1');
    assert.ok(offline > docker.lastIndexOf('\nRUN '), 'after the last step that runs, so the builds that download still can');
    assert.match(docker.slice(offline), /^ENV HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 /m);
  });
});

describe('a reel\'s pictures from the picture bank', () => {
  const BEE = ['..WW....', '.WWWkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'];
  const TEA_BAG = ['...kk...', '...kk...', '..kkkk..', '.kwwwwk.', 'kwwnnwwk', 'kwnnnnwk', 'kwwnnwwk', 'kkkkkkkk'];
  const bee = { name: 'bee', says: 'a bee', words: ['honeybee'], rows: BEE, colours: { W: '#dff3ff' } };
  const bees = (things, moves = [{ do: 'pulse', on: things[0].id, cue: 'bee' }]) => ({
    format: 'pixelreel/1',
    title: 'Bees',
    scenes: [
      { title: 'A bee', caption: 'A bee at work.', say: 'The bee is busy today.', picture: { type: 'stage', place: 'park', things, moves } },
      { title: 'Honey', caption: 'It makes honey.', picture: { type: 'big', text: 'HONEY' } }
    ]
  });
  /** A service with a bank that has a bee, and a drawer that draws as `draws` says: { name: what the drawer gives, or a function that resolves to it }. */
  const service = (draws = null, more = {}) => {
    const store = freshStore(), asked = [];
    const drawer = draws && (async (name, options) => { asked.push(name); const made = draws[name]; return typeof made === 'function' ? made(options) : made ?? null; });
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank([bee])), drawer, ...more });
    return { store, reels, asked };
  };
  const teaBag = { picture: { name: 'tea-bag', says: 'a tea bag', rows: TEA_BAG }, known: true, seen: 'a tea bag' };

  it('hands a reel the bank\'s picture for a thing it names, and draws nothing', async () => {
    const { reels, asked } = service({});
    const made = await reels.create(bees([{ id: 'b', is: 'Honeybees', spot: 'left', label: 'Worker bee' }, { id: 'k', is: 'kettle', spot: 'right' }]));
    assert.equal(made.drawing, undefined);
    const kept = await reels.reel(made.id);
    assert.deepEqual(kept.drawings, { bee: { rows: BEE, colours: { W: '#dff3ff' } } });
    assert.deepEqual(kept.scenes[0].picture.things.map((th) => th.is), ['bee', 'kettle']);
    await reels.idle();
    const ready = await reels.status(made.id);
    assert.deepEqual([ready.state, ready.drawing, ready.missing], ['ready', undefined, undefined]);
    assert.deepEqual((await reels.reel(made.id)).drawings, kept.drawings, 'the finished reel carries its bee, so it plays anywhere');
    assert.deepEqual(asked, []);
  });

  it('shows a reel made before the bank the pictures it wished for, once the bank has them, and writes nothing', async () => {
    // "How bees make honey" as a build from before the bank wrote it on 11 Dec 2026: lacking a bee, it stood a person
    // labelled "Bee" in for one, and a house labelled "Hive", and said it wished for a bee, honeycomb and a nectar drop
    const old = JSON.parse(readFileSync(new URL('./fixtures/bees-11-dec.json', import.meta.url), 'utf8'));
    const wideBee = { name: 'bee', says: 'a bee', words: ['honeybee'], rows: Array.from({ length: 14 }, () => 'k'.repeat(20)) };
    const hive = { name: 'beehive', says: 'a beehive', words: ['hive'], rows: TEA_BAG };
    const store = freshStore(), id = newId();
    await store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: old.title, scenes: old.scenes.length, state: 'ready', created: '2026-12-11T00:42:25.579Z', missing: ['bee', 'honeycomb', 'nectar drop'] }));
    await store.put(`reels/${id}/reel.json`, JSON.stringify(old));
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank([wideBee, hive])) });
    const raw = await reels.reel(id), things = raw.scenes.flatMap((scene) => scene.picture.things ?? []);
    assert.deepEqual([...new Set(things.filter((th) => /bee/i.test(th.label)).map((th) => th.is))], ['bee'], 'every bee a bee, "Other bee" and "House bee" too');
    assert.deepEqual([...new Set(things.filter((th) => th.label === 'Hive').map((th) => th.is))], ['house'], 'it never asked for a hive');
    assert.ok(Math.max(...raw.drawings.bee.rows.map((row) => row.length)) < 20, 'drawn narrower, to fly up to the hive\'s side');
    assert.doesNotThrow(() => reelFromData(raw));
    assert.deepEqual(JSON.parse(await store.get(`reels/${id}/reel.json`)), old, 'nothing is written: it is shown as it is read');
    const cards = new Reels({ store, record: fakeRecord, video: fakeVideo, pictures: 'cards', bank: keptBank(store, createBank([wideBee, hive])) });
    assert.equal((await cards.reel(id)).drawings, undefined, 'with the cards back, as before');
  });

  it("shows a reel made with the wrong flag of Ukraine the right one, and writes nothing", async () => {
    const store = freshStore(), id = newId(), bank = createBank(), real = bank.find('Ukrainian flag');
    const black = { rows: real.rows.map((row) => row.replaceAll('f', 'k')), colours: { a: '#0057b8' } };   // as it was from 16 to 24 Dec 2026
    const old = { ...bees([{ id: 'f', is: 'flag-ukraine', spot: 'left', label: 'Ukraine' }, { id: 'p', is: 'person', spot: 'right' }]), drawings: { 'flag-ukraine': black } };
    await store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: old.title, scenes: old.scenes.length, state: 'ready' }));
    await store.put(`reels/${id}/reel.json`, JSON.stringify(old));
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, bank) });
    assert.deepEqual((await reels.reel(id)).drawings['flag-ukraine'], { rows: real.rows, colours: { a: '#0057b8', f: '#ffd700' } });
    assert.deepEqual(JSON.parse(await store.get(`reels/${id}/reel.json`)), old);
  });

  it('shows somebody named by what they do as that person, asking nobody, and in a reel kept from before too', async () => {
    // "Speeding notice" (21 Dec 2026) stood a blank card labelled "Police" beside the car
    const looks = [], { reels, store } = service(null, { matcher: async (asked) => { looks.push(asked); return null; } });
    const made = await reels.create(bees([{ id: 'c', is: 'car', spot: 'left' }, { id: 'p', is: 'police', spot: 'right', label: 'Police' }]));
    const now = await reels.reel(made.id), police = { id: 'p', is: 'person', spot: 'right', label: 'Police', wears: 'police' };
    assert.deepEqual([made.missing, looks, now.drawings, now.scenes[0].picture.things[1]], [undefined, [], undefined, police], 'nothing is lacking, and no Claude is asked');
    await reels.idle();
    const id = newId(), old = bees([{ id: 'c', is: 'car', spot: 'left' }, { id: 'p', is: 'police', spot: 'right', label: 'Police' }]);
    await store.put(`reels/${id}/status.json`, JSON.stringify({ id, title: old.title, scenes: old.scenes.length, state: 'ready', missing: ['police'] }));
    await store.put(`reels/${id}/reel.json`, JSON.stringify({ ...old, drawings: { police: STAND_IN } }));
    const kept = await reels.reel(id);
    assert.deepEqual([kept.drawings, kept.scenes[0].picture.things[1]], [undefined, police]);
  });

  it('shows the kind of thing a reel means where it names a general one, and says so in the log', async () => {
    // 18 Dec 2026: "Earth" was a ringed purple planet, as the writer named it "planet"
    const said = [], planet = { name: 'planet', says: 'a planet', words: [], rows: BEE }, earth = { name: 'earth', says: 'the Earth seen from space', words: ['planet earth'], rows: TEA_BAG };
    const reels = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, bank: keptBank(freshStore(), createBank([bee, planet, earth])), log: (line) => said.push(line) });
    const made = await reels.create(bees([{ id: 'e', is: 'planet', spot: 'left', label: 'Earth' }, { id: 'm', is: 'moon', spot: 'right' }]));
    assert.deepEqual((await reels.reel(made.id)).scenes[0].picture.things.map((th) => th.is), ['earth', 'moon']);
    assert.ok(said.includes(`${made.id}: the kind the reel means, not a general picture: planet as earth`), said.join('\n'));
    await reels.idle();
  });

  it('hands a thing the bank lacks a picture of the same thing under another name, and draws only what has none', async () => {
    const looks = [];
    const matcher = async (asked) => { looks.push(asked); return { pairs: new Map([['flying-bee', 'bee']]), cents: 0.01 }; };
    const { reels, asked } = service({}, { matcher });
    const made = await reels.create(bees([{ id: 'f', is: 'Flying bee', spot: 'left', label: 'Busy bee' }, { id: 'w', is: 'plane wing', spot: 'right' }]));
    assert.deepEqual(looks.length, 1, 'one look for the whole reel');
    assert.deepEqual(looks[0].map((thing) => [thing.name, thing.about]), [['flying-bee', 'Busy bee, in a scene called A bee, where Peter says "The bee is busy today."'], ['plane-wing', 'Plane wing, in a scene called A bee, where Peter says "The bee is busy today."']]);
    assert.deepEqual(looks[0][0].pictures.map((picture) => picture.name), ['bee'], 'each set beside the pictures named in its own words');
    assert.ok(looks[0][1].pictures.some((picture) => picture.name === 'plane'), 'the library\'s own things among them');
    assert.deepEqual(made.drawing, { names: ['plane-wing'] });
    assert.deepEqual(made.missing, ['plane wing'], 'only what has no picture is counted as lacking');
    const kept = await reels.reel(made.id);
    assert.deepEqual(kept.scenes[0].picture.things.map((th) => [th.is, th.label]), [['bee', 'Busy bee'], ['plane-wing', 'Plane wing']]);
    assert.deepEqual(kept.drawings.bee, { rows: BEE, colours: { W: '#dff3ff' } });
    await reels.idle();
    assert.deepEqual(asked, ['plane-wing']);
  });

  it('draws nothing while a visitor waits: a fair picture there is stands in under the thing\'s own label, any other keeps its card, and both are wanted', async () => {
    const store = freshStore(), picked = [], looks = [];
    const picker = async (asked) => { picked.push(asked); return { picks: new Map([['wyvern', [{ name: 'bee', says: 'a bee' }]]]), cents: 0.2 }; };
    const matcher = async (asked) => { looks.push(asked); return { pairs: new Map([['flying-bee', 'bee']]), standIns: new Map([['wyvern', 'bee'], ['honey-drop', 'bee']]), cents: 0.3 }; };
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank([bee])), matcher, picker, now: () => Date.UTC(2026, 11, 17, 9) });
    const made = await reels.create(bees([{ id: 'w', is: 'Wyvern', spot: 'left' }, { id: 'f', is: 'flying bee', spot: 'middle' }, { id: 'n', is: 'nectar drop', spot: 'right' }, { id: 'h', is: 'honey drop', spot: 'far-right', label: 'Sticky drop' }]));
    assert.deepEqual(picked[0].map((thing) => thing.name), ['wyvern', 'flying-bee', 'nectar-drop', 'honey-drop'], 'the picker is asked of every thing the bank lacks');
    assert.deepEqual(looks[0].find((thing) => thing.name === 'wyvern').pictures.map((picture) => picture.name), ['bee'], 'and the look is shown what it picked');
    assert.equal(made.drawing, undefined, 'nothing to wait for');
    const kept = await reels.reel(made.id);
    assert.deepEqual(kept.scenes[0].picture.things.map((th) => [th.is, th.label]), [['bee', 'Wyvern'], ['bee', undefined], ['nectar-drop', 'Nectar drop'], ['bee', 'Sticky drop']], 'a stand-in says what it stands for, as its card would; the same thing needs no label');
    assert.deepEqual(Object.keys(kept.drawings).sort(), ['bee', 'nectar-drop']);
    assert.deepEqual(kept.drawings['nectar-drop'], STAND_IN);
    assert.deepEqual(made.missing, ['nectar drop', 'wyvern', 'honey drop'], 'what it lacked is counted, stand-ins too');
    assert.deepEqual(JSON.parse(await store.get('bank/wanted.json')), {
      'nectar-drop': { asked: 1, first: '2026-12-17', last: '2026-12-17' },
      wyvern: { asked: 1, first: '2026-12-17', last: '2026-12-17', as: 'bee' },
      'honey-drop': { asked: 1, first: '2026-12-17', last: '2026-12-17', as: 'bee' }
    }, 'the same thing is not wanted, the rest are, with what stood in for them');
    await reels.idle();
    assert.equal((await reels.status(made.id)).state, 'ready');

    // the website's reels are noted the same way, and each reel counts once more
    const begun = await reels.begin('Bees');
    const wrote = await reels.write(begun.id, bees([{ id: 'n', is: 'Nectar drop', spot: 'left' }]));
    assert.deepEqual(wrote.missing, ['nectar drop'], 'only what this reel lacked, whatever the look says of others');
    assert.deepEqual(JSON.parse(await store.get('bank/wanted.json'))['nectar-drop'], { asked: 2, first: '2026-12-17', last: '2026-12-17' });
  });

  it('notes nothing wanted for a reel that is turned away, nor for one that lacks nothing', async () => {
    const store = freshStore();
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank([bee])) });
    const bad = bees([{ id: 'n', is: 'nectar drop', spot: 'left' }]);
    bad.scenes[0].say = '';
    await assert.rejects(reels.create(bad), ReelError);
    await reels.create(bees([{ id: 'b', is: 'bee', spot: 'left' }]));
    assert.equal(await store.get('bank/wanted.json'), null);
    await reels.idle();
  });

  it('draws as before, with no stand-ins and no picker asked, where the service draws while a visitor waits (PIXELREEL_DRAW=1)', async () => {
    let picks = 0;
    const matcher = async () => ({ pairs: new Map(), standIns: new Map([['flying-bee', 'bee']]), cents: 0.01 });
    const { reels, asked } = service({}, { matcher, picker: async () => { picks += 1; return null; } });
    const made = await reels.create(bees([{ id: 'f', is: 'Flying bee', spot: 'left' }]));
    assert.deepEqual(made.drawing, { names: ['flying-bee'] });
    await reels.idle();
    assert.deepEqual(asked, ['flying-bee']);
    assert.equal(picks, 0);
  });

  it('draws as before when the look matches nothing or cannot be made, and makes none for a reel that lacks nothing', async () => {
    let looks = 0;
    for (const answer of [{ pairs: new Map(), cents: 0.01 }, null]) {
      const { reels, asked } = service({}, { matcher: async () => { looks += 1; return answer; } });
      const made = await reels.create(bees([{ id: 'f', is: 'Flying bee', spot: 'left' }]));
      assert.deepEqual(made.drawing, { names: ['flying-bee'] });
      await reels.idle();
      assert.deepEqual(asked, ['flying-bee']);
    }
    const { reels } = service({}, { matcher: async () => { looks += 1; return null; } });
    await reels.create(bees([{ id: 'b', is: 'bee', spot: 'left' }]));
    await reels.idle();
    assert.equal(looks, 2);
  });

  it('stands a stage in a place from the bank, and one nobody has drawn in the plain, noting it for the lists', async () => {
    const FIELD = Array.from({ length: PLACE_SIZE.rows }, (_, i) => (i < 49 ? 'b' : i === 49 ? 'k' : 'g').repeat(PLACE_SIZE.cols));
    const store = freshStore(), lines = [];
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank([bee, { name: 'farmyard', group: 'places', says: 'a farm', words: ['farm'], rows: FIELD }])), log: (line) => lines.push(line) });
    const at = (place) => { const raw = bees([{ id: 'b', is: 'bee', spot: 'left' }]); raw.scenes[0].picture.place = place; return raw; };
    const made = await reels.create(at('Farm'));
    const kept = await reels.reel(made.id);
    assert.equal(kept.scenes[0].picture.place, 'farmyard');
    assert.deepEqual(kept.drawings, { farmyard: { rows: FIELD }, bee: { rows: BEE, colours: { W: '#dff3ff' } } }, 'the reel carries its place, so it plays anywhere');
    assert.equal(made.missing, undefined);
    const lost = await reels.create(at('moon base'));
    assert.equal((await reels.reel(lost.id)).scenes[0].picture.place, 'plain');
    assert.deepEqual(lost.missing, ['moon base'], 'a place nobody has drawn is counted with what the bank lacked');
    assert.ok(lines.includes(`${lost.id}: no place called moon-base, so its stage is plain`), lines.join('\n'));
    await reels.idle();
  });

  it('draws a thing the bank lacks while the reel is recorded, and keeps it for the next reel', async () => {
    const { record, letGo } = steppedRecord(6);
    let drawn;
    const { store, reels, asked } = service({ 'tea-bag': () => new Promise((ok) => { drawn = () => ok(teaBag); }) }, { record });
    const until = async (id, check) => {
      for (;;) {
        const status = await reels.status(id);
        if (!status || check(status)) return status;
        await new Promise((ok) => setImmediate(ok));
      }
    };
    const made = await reels.create(bees([{ id: 't', is: 'Tea bag', spot: 'left' }, { id: 'b', is: 'bee', spot: 'right' }], [{ do: 'send', what: 'tea bag', from: 't', to: 'b', cue: 'busy' }]));
    assert.deepEqual(made.drawing, { names: ['tea-bag'] });
    assert.deepEqual(made.missing, ['tea bag'], 'what the bank lacked is counted, and noted in the day book');
    const written = await reels.reel(made.id);
    assert.deepEqual(written.drawings['tea-bag'], STAND_IN, 'a plain card stands for it until it is drawn');
    assert.deepEqual(written.scenes[0].picture.things[0], { id: 't', is: 'tea-bag', spot: 'left', label: 'Tea bag' });

    await letGo();
    await until(made.id, (s) => s.recorded === 1);
    assert.equal((await reels.early(made.id)).playable, false, 'a reel whose pictures are still being drawn is not played yet');
    assert.deepEqual(asked, ['tea-bag']);
    drawn();
    await until(made.id, (s) => !s.drawing);
    await letGo();
    await until(made.id, (s) => s.recorded === 2);
    const early = await reels.early(made.id);
    assert.deepEqual(early.reel.drawings['tea-bag'], { rows: TEA_BAG }, 'drawn, it is in the reel a player is handed');
    assert.equal(early.playable, true);
    await letGo();
    await reels.idle();
    assert.equal((await reels.status(made.id)).state, 'ready');
    assert.deepEqual((await reels.reel(made.id)).drawings, { 'tea-bag': { rows: TEA_BAG }, bee: { rows: BEE, colours: { W: '#dff3ff' } } });
    assert.equal(JSON.parse(await store.get('bank/drawn/tea-bag.json')).seen, 'a tea bag');

    const next = await reels.create(bees([{ id: 't', is: 'teabags', spot: 'left' }]));
    assert.equal(next.drawing, undefined, 'the next reel that names it has it at once');
    assert.deepEqual((await reels.reel(next.id)).drawings, { 'tea-bag': { rows: TEA_BAG } });
    assert.equal(asked.length, 1);
    for (let line = 0; line < 3; line++) await letGo();
    await reels.idle();
  });

  it('uses a drawing nobody knew without its name in that reel, and keeps it out of the bank', async () => {
    const { store, reels } = service({ 'radiator-key': { picture: { name: 'radiator-key', says: 'a radiator key', rows: TEA_BAG }, known: false, seen: 'a small house' } });
    const made = await reels.create(bees([{ id: 'r', is: 'radiator key', spot: 'left' }]));
    await reels.idle();
    assert.deepEqual((await reels.reel(made.id)).drawings, { 'radiator-key': { rows: TEA_BAG } });
    assert.deepEqual(await store.list('bank/drawn'), []);
    const next = await reels.create(bees([{ id: 'r', is: 'radiator key', spot: 'left' }]));
    assert.deepEqual(next.drawing, { names: ['radiator-key'] }, 'so the next reel has it drawn again');
    await reels.idle();
  });

  it('shows a person nobody can draw as the outline of a person, and leaves a card where nothing could be drawn', async () => {
    const said = [];
    const { reels } = service({ beadle: { person: true }, 'famous-cola': null, cloth: () => { throw new Error('the drawer fell over'); } }, { log: (line) => said.push(line) });
    const made = await reels.create(bees([{ id: 'f', is: 'beadle', spot: 'left' }, { id: 'c', is: 'famous cola', spot: 'right' }, { id: 'x', is: 'cloth', spot: 'middle' }]));
    await reels.idle();
    const kept = await reels.reel(made.id);
    assert.deepEqual(kept.scenes[0].picture.things.map((th) => [th.is, th.label]), [['person', 'Beadle'], ['famous-cola', 'Famous cola'], ['cloth', 'Cloth']]);
    assert.deepEqual(kept.drawings, { 'famous-cola': STAND_IN, cloth: STAND_IN });
    assert.equal((await reels.status(made.id)).state, 'ready', 'a picture that could not be drawn never fails a reel');
    assert.ok(said.some((line) => line.includes('cloth could not be drawn: Error: the drawer fell over')));
    assert.ok(said.some((line) => line.endsWith('not drawn in time, or not at all: famous-cola, cloth')));
  });

  it('draws nothing where there is no drawer, and only so many pictures a reel', async () => {
    const { reels } = service({ 'tea-bag': teaBag });
    const none = service(null);
    const made = await none.reels.create(bees([{ id: 't', is: 'tea bag', spot: 'left' }, { id: 'b', is: 'bee', spot: 'right' }]));
    assert.equal(made.drawing, undefined);
    assert.deepEqual(Object.keys((await none.reels.reel(made.id)).drawings), ['tea-bag', 'bee'], 'the bank is still used');
    await none.reels.idle();

    const things = (from) => ['far-left', 'left', 'middle', 'right'].map((spot, i) => ({ id: `t${i}`, is: `gadget ${from + i}`, spot }));
    const big = bees(things(100));
    big.scenes.push({ title: 'More', caption: 'More gadgets.', picture: { type: 'stage', place: 'park', things: things(104), moves: [{ do: 'pulse', on: 't0' }] } });
    const many = await reels.create(big);
    assert.deepEqual([many.drawing.names.length, many.missing.length], [6, 5], 'six pictures a reel (and the day book keeps five names)');
    await reels.idle();
  });

  it('lets a reel be played once it has waited long enough, and still puts in a picture that comes late', async () => {
    const { record, letGo } = steppedRecord(6);
    let drawn, waited, told;
    const { reels } = service({ 'tea-bag': (options) => new Promise((ok) => { told = options; drawn = () => ok(teaBag); }) }, { record, wait: (ms) => new Promise((ok) => { waited = () => ok(ms); }) });
    const until = async (id, check) => {
      for (;;) {
        const status = await reels.status(id);
        if (!status || check(status)) return status;
        await new Promise((ok) => setImmediate(ok));
      }
    };
    const made = await reels.create(bees([{ id: 't', is: 'tea bag', spot: 'left' }]));
    await letGo();
    await letGo();
    await until(made.id, (s) => s.recorded === 2);
    assert.equal((await reels.early(made.id)).playable, false);
    assert.equal(told.given(), false, 'the drawer may draw again while the reel waits');
    waited();
    await until(made.id, (s) => !s.drawing);
    assert.equal(told.given(), true, 'and is told once it waits no more, so it draws nothing more for it');
    const early = await reels.early(made.id);
    assert.equal(early.playable, true, 'it has waited as long as the drawing allows');
    assert.deepEqual(early.reel.drawings['tea-bag'], STAND_IN, 'with the card still standing for what is not drawn yet');
    drawn();
    await letGo();
    await reels.idle();
    assert.deepEqual((await reels.reel(made.id)).drawings, { 'tea-bag': { rows: TEA_BAG } }, 'the finished reel has it');
  });

  it('plays a reel only once each picture has been checked, never its first drawing before anybody has looked at it', async () => {
    // an ion drawn first was taken for "a lion", and was shown as one while the reel played, until the finished reel had
    // the one drawn again (flow round 1216c)
    const { record, letGo } = steppedRecord(6);
    let better;
    // the drawer is still having its drawing looked at, and drawn again
    const { store, reels } = service({ 'tea-bag': () => new Promise((ok) => { better = () => ok(teaBag); }) },
      { record, wait: () => new Promise(() => {}) });
    const until = async (id, check) => {
      for (;;) {
        const status = await reels.status(id);
        if (!status || check(status)) return status;
        await new Promise((ok) => setImmediate(ok));
      }
    };
    const made = await reels.create(bees([{ id: 't', is: 'tea bag', spot: 'left' }]));
    await letGo();
    await letGo();
    await until(made.id, (s) => s.recorded === 2);
    for (let i = 0; i < 20; i++) await new Promise((ok) => setImmediate(ok));
    const waiting = await reels.early(made.id);
    assert.deepEqual([waiting.playable, waiting.drawing], [false, 1], 'it waits for its picture to be looked at, and drawn again if need be');
    better();
    await until(made.id, (s) => !s.drawing);
    const early = await reels.early(made.id);
    assert.equal(early.playable, true);
    assert.deepEqual(early.reel.drawings['tea-bag'], { rows: TEA_BAG }, 'the one somebody knew, never the first drawing');
    await letGo();
    await reels.idle();
    assert.deepEqual((await reels.reel(made.id)).drawings, { 'tea-bag': { rows: TEA_BAG } });
    assert.ok(await store.get('bank/drawn/tea-bag.json'), 'and the bank keeps it');
  });

  it('plays a reel with a picture nobody knew once it has been drawn again', async () => {
    const { record, letGo } = steppedRecord(6);
    const AGAIN = ['kwwk', 'kkkk', 'kkkk', 'kwwk'];
    // taken for a lion, and drawn again, told so: still not named, but checked
    const { reels } = service({ ion: { picture: { name: 'ion', says: 'an ion', rows: AGAIN }, known: false, seen: 'an atom' } },
      { record, wait: () => new Promise(() => {}) });
    const made = await reels.create(bees([{ id: 'i', is: 'ion', spot: 'left' }]));
    await letGo();
    await letGo();
    for (;;) {
      const status = await reels.status(made.id);
      if (status.recorded === 2 && !status.drawing) break;
      await new Promise((ok) => setImmediate(ok));
    }
    const early = await reels.early(made.id);
    assert.deepEqual([early.playable, early.reel.drawings.ion], [true, { rows: AGAIN }]);
    await letGo();
    await reels.idle();
  });

  it('plays a fair picture of a thing nobody names from a picture alone, and never keeps it for the next reel', async () => {
    // only a name somebody not told it said by themselves is kept, so a name that was somebody's own never is (docs/bank.md);
    // a fair picture's looker was told it (flow round 1216e)
    const { record, letGo } = steppedRecord(6);
    const ION = ['kwwk', 'kkkk', 'kkkk', 'kwwk'];
    const { store, reels } = service({ ion: { picture: { name: 'ion', says: 'an ion', rows: ION }, known: true, seen: 'Yes', fair: true } },
      { record, wait: () => new Promise(() => {}) });
    const made = await reels.create(bees([{ id: 'i', is: 'ion', spot: 'left' }]));
    await letGo();
    await letGo();
    for (;;) {
      const status = await reels.status(made.id);
      if (status.recorded === 2 && !status.drawing) break;
      await new Promise((ok) => setImmediate(ok));
    }
    assert.deepEqual((await reels.early(made.id)).reel.drawings.ion, { rows: ION }, 'in its reel');
    await letGo();
    await reels.idle();
    assert.deepEqual((await reels.reel(made.id)).drawings, { ion: { rows: ION } });
    assert.equal(await store.get('bank/drawn/ion.json').catch(() => null), null, 'and not kept');
  });

  it('plays a reel with its card when the wait for its picture is up, and puts the picture in the finished reel once known', async () => {
    const { record, letGo } = steppedRecord(6);
    let better, waited;
    const { reels } = service({ 'tea-bag': () => new Promise((ok) => { better = () => ok(teaBag); }) },
      { record, wait: (ms) => new Promise((ok) => { waited = () => ok(ms); }) });
    const until = async (id, check) => {
      for (;;) {
        const status = await reels.status(id);
        if (!status || check(status)) return status;
        await new Promise((ok) => setImmediate(ok));
      }
    };
    const made = await reels.create(bees([{ id: 't', is: 'tea bag', spot: 'left' }]));
    await letGo();
    await letGo();
    await until(made.id, (s) => s.recorded === 2);
    waited();
    await until(made.id, (s) => !s.drawing);
    const early = await reels.early(made.id);
    assert.deepEqual([early.playable, early.reel.drawings['tea-bag']], [true, STAND_IN], 'its card, not a drawing nobody has looked at');
    better();
    await letGo();
    await reels.idle();
    assert.deepEqual((await reels.reel(made.id)).drawings, { 'tea-bag': { rows: TEA_BAG } }, 'the finished reel has the one that was known');
  });

  it('draws a thing as it is by itself, never for its scene, and keeps it for the next reel', async () => {
    // High once drew a thing for its scene ("Used tea bag, in a scene called A bee"), and kept none of those for the next reel
    const { store, reels, asked } = service({ 'tea-bag': teaBag });
    const things = [{ id: 't', is: 'tea bag', spot: 'left', label: 'Used tea bag' }, { id: 'b', is: 'bee', spot: 'right' }];
    const made = await reels.create(bees(things));
    assert.deepEqual(made.drawing, { names: ['tea-bag'] });
    await reels.idle();
    assert.deepEqual(asked, ['tea-bag']);
    assert.deepEqual((await reels.reel(made.id)).drawings['tea-bag'], { rows: TEA_BAG }, 'the reel has it');
    assert.ok(await store.get('bank/drawn/tea-bag.json'), 'and so does the bank');
  });

  it('says how many pictures a reel that could be played is still waiting for', async () => {
    const { record, letGo } = steppedRecord(6);
    let drawn;
    const { reels } = service({ 'tea-bag': () => new Promise((ok) => { drawn = () => ok(teaBag); }) }, { record, wait: () => new Promise(() => {}) });
    const until = async (id, check) => {
      for (;;) {
        const status = await reels.status(id);
        if (!status || check(status)) return status;
        await new Promise((ok) => setImmediate(ok));
      }
    };
    const made = await reels.create(bees([{ id: 't', is: 'tea bag', spot: 'left' }]));
    await letGo();
    await letGo();
    await until(made.id, (s) => s.recorded === 2);
    const waiting = await reels.early(made.id);
    assert.deepEqual([waiting.playable, waiting.drawing], [false, 1], 'recorded, and held only for its picture');
    drawn();
    await until(made.id, (s) => !s.drawing);
    const early = await reels.early(made.id);
    assert.deepEqual([early.playable, early.drawing], [true, undefined]);
    await letGo();
    await reels.idle();
  });

  // A drawing comes in wider than the card that stood for it (a space capsule 26 wide, a lunar lander 20, 12 Dec 2026):
  // two cards that stood side by side no longer fit, and a reel put together so would never play
  const wide = (cols, rows) => ({ picture: { rows: Array.from({ length: rows }, () => 'k'.repeat(cols)) }, known: false, seen: 'something else' });
  const drawsWide = { 'space-capsule': wide(26, 22), 'lunar-lander': wide(20, 17) };

  it('moves a thing a spot when a drawing comes in too wide to stand beside it, so the reel still plays', async () => {
    const said = [];
    const { reels } = service(drawsWide, { log: (line) => said.push(line) });
    const made = await reels.create(bees([{ id: 'c', is: 'space capsule', spot: 'left' }, { id: 'l', is: 'lunar lander', spot: 'middle' }]));
    await reels.idle();
    assert.equal((await reels.status(made.id)).state, 'ready');
    const kept = await reels.reel(made.id);
    assert.doesNotThrow(() => reelFromData(kept));
    assert.deepEqual(kept.drawings, { 'space-capsule': drawsWide['space-capsule'].picture, 'lunar-lander': drawsWide['lunar-lander'].picture }, 'both drawings are in');
    assert.deepEqual(kept.scenes[0].picture.things.map((th) => [th.id, th.spot]), [['c', 'left'], ['l', 'right']], 'the lander stepped aside a spot, away from the edge');
    assert.ok(said.some((line) => line.includes('moved l from middle to right, to make room for lunar-lander')));
  });

  it('takes a reel whose bee walks to where the kettle stands, and has it stop beside the kettle instead', async () => {
    const said = [];
    const { reels } = service(null, { log: (line) => said.push(line) });
    const made = await reels.create(bees([{ id: 'b', is: 'bee', spot: 'far-left' }, { id: 'k', is: 'kettle', spot: 'middle' }], [{ do: 'walk', who: 'b', to: 'middle', cue: 'bee' }]));
    await reels.idle();
    assert.equal((await reels.status(made.id)).state, 'ready', 'not sent back to whoever wrote it');
    assert.deepEqual((await reels.reel(made.id)).scenes[0].picture.moves.map(({ at: _at, ...move }) => move), [{ do: 'walk', who: 'b', to: 'left', cue: 'bee' }], 'the bee stops short of the kettle, beside it');
    assert.ok(said.includes(`${made.id}: laid out by the service: scene 1: a walk ends left, not middle`));
    await assert.rejects(reels.create(bees([{ id: 'b', is: 'bee', spot: 'far-left' }, { id: 'k', is: 'kettle', spot: 'middle' }], [{ do: 'walk', who: 'b', to: 'nowhere' }])), /picture.moves\[0\].to must be a spot/, 'what it cannot mend is still sent back');
  });

  it('draws narrower a drawing too wide to stand where it is when nothing can step aside, rather than leave its card', async () => {
    const said = [];
    const { reels } = service(drawsWide, { log: (line) => said.push(line) });
    const made = await reels.create(bees([
      { id: 'c', is: 'space capsule', spot: 'far-left' }, { id: 'l', is: 'lunar lander', spot: 'left' },
      { id: 'b', is: 'bee', spot: 'middle' }, { id: 'k', is: 'kettle', spot: 'right' }, { id: 'h', is: 'house', spot: 'far-right' }
    ]));
    await reels.idle();
    assert.equal((await reels.status(made.id)).state, 'ready', 'the reel is not lost for one drawing');
    const kept = await reels.reel(made.id);
    assert.doesNotThrow(() => reelFromData(kept));
    assert.deepEqual([kept.drawings['space-capsule'], kept.drawings['lunar-lander']], [drawsWide['space-capsule'].picture, shrunk(drawsWide['lunar-lander'].picture, 19)], 'the capsule as drawn; the lander 19 across, as much room as the capsule leaves it');
    assert.deepEqual(kept.scenes[0].picture.things.map((th) => th.spot), ['far-left', 'left', 'middle', 'right', 'far-right'], 'and nothing moved');
    assert.ok(said.some((line) => line.endsWith('lunar-lander is drawn 19 across, not 20, to fit where it stands')));
    assert.ok(!said.some((line) => line.includes('keeps what stood for it')));
  });

  it('has the critic look at the reel once its pictures are drawn, and keeps them in what it mends', async () => {
    const looked = [];
    const critic = async (raw) => {
      looked.push(structuredClone(raw));
      return { raw: { ...raw, scenes: raw.scenes.map((scene, i) => (i ? scene : { ...scene, picture: { ...scene.picture, place: 'kitchen' } })) }, faults: ['scene 1: a tea bag belongs in a kitchen'], wishes: [] };
    };
    const { reels } = service({ 'tea-bag': teaBag }, { critic });
    const made = await reels.create(bees([{ id: 't', is: 'tea bag', spot: 'left' }]));
    await reels.idle();
    assert.deepEqual(looked[0].drawings, { 'tea-bag': { rows: TEA_BAG } }, 'the critic sees the tea bag, not the card');
    const kept = await reels.reel(made.id);
    assert.equal(kept.scenes[0].picture.place, 'kitchen');
    assert.deepEqual(kept.drawings, { 'tea-bag': { rows: TEA_BAG } });
  });

  it('puts a wrong picture right before the critic looks, and keeps it right where the critic is late or there is none', async () => {
    const asPlace = (raw, place) => ({ ...raw, scenes: raw.scenes.map((scene, i) => (i ? scene : { ...scene, picture: { ...scene.picture, place } })) });
    const swapper = async (raw, { id }) => {
      ids.push(id);
      const right = structuredClone(raw);
      right.scenes[0].picture.things[0].is = 'kettle';
      return { raw: right, swaps: [{ scene: 0, picture: 0, from: 'tea-bag', to: 'kettle' }] };
    };
    const ids = [], seen = [], honey = bees([{ id: 't', is: 'tea bag', spot: 'left' }]);
    const critic = async (raw) => { seen.push(raw.scenes[0].picture.things[0].is); return { raw: asPlace(raw, 'kitchen'), faults: [], wishes: [] }; };
    const both = service({ 'tea-bag': teaBag }, { swapper, critic }).reels, first = await both.create(honey);
    await both.idle();
    const scene = (await both.reel(first.id)).scenes[0].picture;
    assert.deepEqual([scene.things[0].is, scene.place, seen, ids], ['kettle', 'kitchen', ['kettle'], [first.id]], 'the critic looks at the reel as it will play');

    // the wait is a short one, not none: with none, on a busy machine, it was over before the picture had been put right
    const soon = () => new Promise((ok) => setTimeout(ok, 200));
    for (const others of [{ critic: () => new Promise(() => {}), wait: soon }, { critic: async () => { throw new Error('no answer'); } }, {}]) {
      const { reels } = service({ 'tea-bag': teaBag }, { swapper, ...others }), made = await reels.create(honey);
      await reels.idle();
      assert.equal((await reels.reel(made.id)).scenes[0].picture.things[0].is, 'kettle', Object.keys(others).join());
      assert.equal((await reels.status(made.id)).state, 'ready');
    }
  });

  it('never lets either of them take a still picture out of a dark scene, which would leave words alone there', async () => {
    const say = 'Thousands of people were murdered, and others fled with one suitcase.', things = [{ id: 'c', is: 'candle', spot: 'left', label: 'Remembered' }, { id: 's', is: 'suitcase', spot: 'right', label: 'Families fled' }];
    const dark = { format: 'pixelreel/1', title: 'The massacre', scenes: [{ title: 'It', caption: say, say, picture: { type: 'stage', place: 'plain', things, moves: [{ do: 'pulse', on: 'c', cue: 'murdered' }] } }] };
    const into = (n, is) => async (raw) => { const right = structuredClone(raw); right.scenes[0].picture.things[n].is = is; return { raw: right, swaps: [], faults: [], wishes: [] }; };
    const shows = async (options) => { const { reels } = service({}, options), { id } = await reels.create(dark); await reels.idle(); return (await reels.reel(id)).scenes[0].picture.things.map((thing) => thing.is); };
    assert.deepEqual(await shows({ swapper: into(1, 'bus') }), ['candle', 'suitcase'], 'the swapper');
    assert.deepEqual(await shows({ critic: into(0, 'kettle') }), ['candle', 'suitcase'], 'the critic');
    assert.deepEqual(await shows({ swapper: into(1, 'house'), critic: into(0, 'kettle') }), ['candle', 'house'], 'a house stands there as quietly, so that one stays');
  });

  it('leaves room for a dark reel\'s own drawings, given back, by letting go what no scene shows any more', async () => {
    const say = 'Thousands of people were murdered there, one after another.', of = (things, moves) => ({ title: 'It', caption: 'It was so.', say, picture: { type: 'stage', place: 'plain', things, moves } });
    const names = Array.from({ length: 24 }, (_, i) => `own-${i}`), rows = ['kkk', 'kwk', 'kkk'], home = [{ id: 'a', is: 'house', spot: 'left', label: 'Home' }, { id: 'b', is: 'person', spot: 'right', label: 'Refugee' }];
    const scenes = [of(home, [{ do: 'send', what: names[0], from: 'a', to: 'b', at: 1 }])];
    for (let i = 1; i < 24; i += 3) scenes.push(of(names.slice(i, i + 3).map((is, n) => ({ id: `t${n}`, is, spot: ['far-left', 'middle', 'far-right'][n] })), [{ do: 'pulse', on: 't0', at: 1 }]));
    const swapper = async (raw) => { const next = structuredClone(raw); next.scenes[0].picture = of([{ ...home[0], is: 'new-bus' }, home[1]], [{ do: 'pulse', on: 'a', at: 1 }]).picture; next.drawings = { ...next.drawings, 'new-bus': { rows } }; delete next.drawings[names[0]]; return { raw: next, swaps: [] }; };
    const { reels } = service({}, { swapper }), { id } = await reels.create({ format: 'pixelreel/1', title: 'The massacre', drawings: Object.fromEntries(names.map((name) => [name, { rows }])), scenes });
    await reels.idle();
    assert.deepEqual([(await reels.status(id)).state, Object.keys((await reels.reel(id)).drawings).length], ['ready', 24]);
  });

  // the looks take six seconds and the fact check twelve, so what is put right is often for words that are going (25 Dec 2026)
  it('shows with the words the fact check put right what went with them as it read them, whenever each comes back', async () => {
    const say = 'Pour the kettle on it straight away.', right = 'Hold it under cool water.', of = (what, label) => ({ type: 'stage', place: 'plain', things: [{ id: 'a', is: what, spot: 'middle', label }], moves: [{ do: 'pulse', on: 'a', cue: 'it' }] });
    const burn = { format: 'pixelreel/1', title: 'A burn', scenes: [{ title: 'It', caption: 'A burn.', say, picture: of('letter', 'Within 28 days') }, { title: 'Then', caption: 'Rest.', say: 'Then rest, and look at it later.', picture: of('bee', 'Rest') }, { title: 'It mends', caption: 'Nine days.', say: 'It takes nine days.', picture: of('letter', 'Better') }] };
    const into = async (raw) => { const next = structuredClone(raw); const [thing] = next.scenes[0].picture.things; Object.assign(thing, { is: 'kettle', label: thing.label.replace('Within ', '') }); next.scenes[1].picture.things[0].is = next.scenes[2].picture.things[0].is = 'clock'; return { raw: next, swaps: [], faults: [], wishes: [] }; };
    for (const first of ['the looks', 'the fact check']) {
      const waits = {}, back = { looks: new Promise((ok) => { waits.looks = ok; }), facts: new Promise((ok) => { waits.facts = ok; }) }, seen = [];
      const swapper = async (raw) => { seen.push(raw.scenes[0].say); if (first !== 'the looks') await back.looks; const got = await into(raw); setTimeout(waits.facts, 50); return got; };
      const facts = async () => { if (first === 'the looks') await back.facts; setTimeout(waits.looks, 50); return { words: [{ scene: 1, say: right, shows: { 'Within 28 days': 'Within 14 days' } }, { scene: 3, say: 'It takes eight days.', caption: 'Eight days.' }], refused: 0, taught: null, questioned: 1, cents: 1 }; };
      const { reels } = service({}, { swapper, facts });
      const { id } = await reels.begin('A burn');
      await reels.write(id, structuredClone(burn), { asked: 'a burnt hand' });
      await reels.idle();
      const { scenes } = await reels.reel(id), [thing] = scenes[0].picture.things;
      assert.deepEqual([scenes[0].say, thing.label, (await reels.status(id)).facts], [right, seen[0] === say ? 'Within 14 days' : '14 days', 'mended'], first);
      assert.equal(thing.is, seen[0] === say ? 'letter' : 'kettle', `${first}: what was put right for the words that went goes with them`);
      assert.deepEqual([scenes[1].picture.things[0].is, scenes[2].say, scenes[2].picture.things[0].is], ['clock', 'It takes eight days.', 'clock'], 'and the rest is put right, where the words that went said nothing of it');
    }
  });

  it('notes in the day book only what the critic itself mended', async () => {
    const swapper = async (raw) => { const right = structuredClone(raw); right.scenes[0].picture.things[0].is = 'kettle'; return { raw: right, swaps: [] }; };
    for (const mends of [false, true]) {
      const critic = async (raw) => ({ raw: mends ? structuredClone(raw) : raw, faults: ['scene 1: a kettle in a park'], wishes: [] });
      const { reels, store } = service({}, { swapper, critic });
      const { id } = await reels.create(bees([{ id: 'b', is: 'bee', spot: 'left' }]));
      await reels.idle();
      const day = (await reels.status(id)).created.slice(0, 10);
      assert.deepEqual(JSON.parse(await store.get(`daybook/${day}/${id}.json`)).critic, { faults: 1, mended: mends, wishes: [] });
    }
  });

  it('shows a picture put right as soon as it is, to whoever plays the reel while it is still being recorded', async () => {
    const swapper = async (raw) => { const right = structuredClone(raw); right.scenes[0].picture.things[0].is = 'kettle'; return { raw: right, swaps: [] }; };
    let answer = null;
    const { reels } = service({}, { swapper, critic: (raw) => new Promise((ok) => { answer = () => ok({ raw, faults: [], wishes: [] }); }) });
    const { id } = await reels.create(bees([{ id: 'b', is: 'bee', spot: 'left' }]));
    const first = async () => (await reels.reel(id)).scenes[0].picture.things[0].is;
    for (const by = Date.now() + 2000; (!answer || (await first()) !== 'kettle') && Date.now() < by;) await new Promise((ok) => setTimeout(ok, 5));
    assert.deepEqual([await first(), (await reels.status(id)).state], ['kettle', 'recording'], 'before the critic has answered');
    answer();
    await reels.idle();
    assert.deepEqual([await first(), (await reels.status(id)).state], ['kettle', 'ready']);
  });

  it('does not hold the next reel in line for a critic that never answers', async () => {
    const waits = [];
    let release = null;
    // the first wait (for the critic) is held until let go; any later one is over at once
    const wait = (ms) => { waits.push(ms); return waits.length === 1 ? new Promise((ok) => { release = ok; }) : Promise.resolve(); };
    const { reels } = service({}, { critic: () => new Promise(() => {}), videoAfterVoice: false, wait });
    const first = await reels.create(bees([{ id: 'b', is: 'bee', spot: 'left' }]));
    const second = await reels.create(bees([{ id: 'b', is: 'bee', spot: 'right' }]));
    for (const by = Date.now() + 2000; !release && Date.now() < by;) await new Promise((ok) => setTimeout(ok, 5));
    assert.ok(release, 'the reel waits a while for the critic, not for ever');
    assert.equal(waits[0], CRITIC_WAIT * 1000);
    for (const by = Date.now() + 2000; (await reels.status(second.id)).state !== 'ready' && Date.now() < by;) await new Promise((ok) => setTimeout(ok, 5));
    assert.deepEqual([(await reels.status(first.id)).state, (await reels.status(second.id)).state], ['recording', 'ready'], 'the voice of the first is done, so the second is read while the critic has its time');
    release();
    await reels.idle();
    assert.deepEqual([(await reels.status(first.id)).state, (await reels.status(second.id)).state], ['ready', 'ready'], 'both made, the critic\'s look dropped');
    assert.equal((await reels.reel(first.id)).scenes[0].picture.place, 'park', 'the first plays as it was written');
  });

  it('gives the scenes of a reel being written their pictures as they come, for its page to draw while it waits', async () => {
    const { reels } = service({ 'tea-bag': teaBag });
    const begun = await reels.begin('Bees');
    const reel = bees([{ id: 'b', is: 'bees', spot: 'right' }]);
    assert.equal(await reels.sketches(begun.id, 'writing'), null, 'none written whole yet');
    reels.note(begun.id, { title: 'Bees', scenes: 1, done: reel.scenes });
    await new Promise((done) => setTimeout(done, 20));
    const sketch = await reels.sketches(begun.id, 'writing');
    assert.deepEqual(sketch.drawings, { bee: { rows: BEE, colours: { W: '#dff3ff' } } }, "the bank's bee, as the written reel will have it");
    assert.equal(sketch.scenes[0].picture.things[0].is, 'bee');
    assert.deepEqual(Object.keys(sketch.scenes[0]), ['title', 'caption', 'picture'], 'and nothing of a scene but its picture and the words on it');
    assert.match(sketch.mark, /^[\w-]{12}$/);
    // a walk onto the kettle is drawn as it will play, the bee stopping beside it, never on it and then mended
    const walking = await reels.begin('Bees');
    reels.note(walking.id, { title: 'Bees', scenes: 1, done: bees([{ id: 'b', is: 'bee', spot: 'far-left' }, { id: 'k', is: 'kettle', spot: 'middle' }], [{ do: 'walk', who: 'b', to: 'middle' }]).scenes });
    await new Promise((done) => setTimeout(done, 20));
    assert.equal((await reels.sketches(walking.id, 'writing')).scenes[0].picture.moves[0].to, 'left');
    await reels.write(begun.id, reel);
    const written = await reels.sketches(begun.id, 'queued');
    assert.deepEqual([written.scenes.length, written.drawings.bee.rows], [reel.scenes.length, BEE], 'once it is written, from the reel itself');
    await reels.idle();
    assert.equal(await reels.sketches(begun.id, 'ready'), null, 'and none once it is made: it plays');
  });

  it('gives a reel being written the pictures Claude chose for what was asked, for its page to show until there is a scene to draw', async () => {
    const lines = [], { reels } = service(null, { log: (line) => lines.push(line) });
    const begun = await reels.begin('Tea'), beside = await reels.begin('Tea', { beside: begun.id });
    await reels.pick(begun.id, ['kettle', 'bee', 'electric-kettle', 'zorblax', 'woman', 'house', 'sun', 'moon', 'car', 'tree']);
    const picks = await reels.sketches(begun.id, 'writing');
    assert.deepEqual(picks.things, ['kettle', 'bee', 'house', 'sun', 'moon', 'car'], 'the first six: none that shares a word with one before it, none there is no picture of, and nobody');
    assert.deepEqual(picks.drawings, { bee: { rows: BEE, colours: { W: '#dff3ff' } } }, "and the drawing of the bank's: the player has its own");
    assert.deepEqual(picks.scenes, []);
    assert.match(picks.mark, /^[\w-]{12}$/);
    assert.equal((await reels.sketches(beside.id, 'writing')).mark, picks.mark, 'one begun beside it, for the same question, shows them too');
    // another writer starting again keeps them, and the first scene takes their place
    reels.unnote(begun.id);
    assert.equal((await reels.sketches(begun.id, 'writing')).mark, picks.mark);
    const reel = bees([{ id: 'k', is: 'kettle', spot: 'right' }]);
    reels.note(begun.id, { title: 'Tea', scenes: 1, done: reel.scenes });
    await new Promise((done) => setTimeout(done, 20));
    const sketch = await reels.sketches(begun.id, 'writing');
    assert.deepEqual([sketch.things, sketch.scenes.length], [undefined, reel.scenes.length]);
    assert.notEqual(sketch.mark, picks.mark);
    await reels.write(begun.id, reel);
    await reels.idle();
    assert.equal(reels.picks.size, 0, 'and none is kept once it is written');
    // chosen too late, for none, or not to be found: never a fault
    await reels.pick(begun.id, ['kettle']);
    const next = await reels.begin('Tea');
    await reels.pick(next.id, []);
    await reels.pick(next.id, ['zorblax']);
    assert.deepEqual([reels.picks.size, await reels.sketches(next.id, 'writing')], [0, null]);
    reels.bank.find = async () => { throw new Error('the store is away'); };
    await reels.pick(next.id, ['bee']);
    assert.match(lines.at(-1), /the pictures that fit it could not be found for its page: the store is away/);
    await reels.remove(next.id);
  });

  it('gives the drawing place of a thing that turns out to be a person to the next thing in line, and tells each how wide it may be', async () => {
    // the castle of run e7 in the effort lab of 15 Dec 2026, as its writer wrote it but for its archer, whom the player draws by
    // that name now, so a beadle stands in their place: eight things the bank lacked, and six drawing places. The beadle is a person, never drawn, and used up a place: the trebuchet and
    // the battering ram were plain cards (test/fixtures/white-cards.json has the reel, the bank's pictures and the lab's drawings)
    const { places } = JSON.parse(readFileSync(new URL('./fixtures/white-cards.json', import.meta.url), 'utf8'), (_, value) => (value === 'archer' ? 'beadle' : value));
    const store = freshStore(), asked = [];
    const drawer = async (name, { room } = {}) => {
      asked.push(room ? [name, room] : [name]);
      return name === 'beadle' ? { person: true } : { picture: { name, says: `a ${name}`, ...places.drawn[name] }, known: true, seen: name };
    };
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank(places.bank, [])), drawer });
    const begun = await reels.begin('A castle');
    const written = await reels.write(begun.id, places.written);
    assert.deepEqual(written.drawing.names, ['moat', 'drawbridge', 'arrow-slit', 'castle-battlements', 'beadle', 'arrow'], 'six places, as many as its page says are being drawn');
    assert.deepEqual(written.drawing.more, ['trebuchet', 'battering-ram'], 'and the next in line');
    await reels.idle();
    assert.deepEqual(asked, [
      ['moat', 22], ['drawbridge', 22], ['arrow-slit', 22], ['castle-battlements', 22], ['beadle', 22], ['arrow'],
      ['trebuchet']
    ], 'the beadle\'s place goes to the trebuchet; the moat and the drawbridge, side by side by the castle, are each told the room they share');
    const kept = await reels.reel(begun.id);
    assert.doesNotThrow(() => reelFromData(kept));
    assert.deepEqual(Object.keys(kept.drawings).filter((name) => JSON.stringify(kept.drawings[name]) === JSON.stringify(STAND_IN)), ['battering-ram'], 'only the eighth is a plain card: six things are drawn, and no more');
    assert.deepEqual(kept.drawings.trebuchet, places.drawn.trebuchet);
    assert.ok(kept.scenes.every((scene) => !(scene.picture.things ?? []).some((th) => th.is === 'archer')), 'the archer is the outline of a person');
  });

  it('gives a reel written on the website its pictures too, and leaves the cards alone', async () => {
    const { reels, asked } = service({ 'tea-bag': teaBag });
    const begun = await reels.begin('Bees');
    const written = await reels.write(begun.id, { ...bees([{ id: 't', is: 'tea bag', spot: 'left' }, { id: 'b', is: 'bees', spot: 'right' }]), topic: 'nature', wishes: ['teapot'] });
    assert.deepEqual(written.drawing, { names: ['tea-bag'] });
    assert.deepEqual(written.missing, ['tea bag', 'teapot']);
    await reels.idle();
    assert.deepEqual((await reels.reel(begun.id)).drawings, { 'tea-bag': { rows: TEA_BAG }, bee: { rows: BEE, colours: { W: '#dff3ff' } } });
    const quiet = await reels.begin('Bees');
    // "improves" is the connector's: said of a reel written here, it is dropped and the reel is taken (the writer said it of one reel in twelve it put right, 11 Dec 2026)
    assert.deepEqual((await reels.write(quiet.id, { ...bees([{ id: 't', is: 'cloth', spot: 'left' }]), improves: 'abcdefghijklmnopqrstuv' })).drawing, { names: ['cloth'] });
    assert.equal((await reels.reel(quiet.id)).improves, undefined);
    assert.equal((await reels.status(quiet.id)).improves, undefined);
    await reels.idle();
    assert.deepEqual(asked, ['tea-bag', 'cloth']);

    const store = freshStore();
    const cards = new Reels({ store, record: fakeRecord, video: fakeVideo, pictures: 'cards', bank: keptBank(store, createBank([bee])), drawer: async () => teaBag });
    const plain = await cards.create(tea);
    assert.deepEqual(await cards.reel(plain.id), tea);
    await cards.idle();
  });

  it('takes a thing by any plain name from Claude in a chat, and hands the reel back as it was written', async () => {
    const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
    const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
    const { reels } = service({ 'tea-bag': teaBag });
    const server = createMcpServer({ reels, baseUrl: 'https://reels.example' });
    const [ours, theirs] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test', version: '1' });
    await Promise.all([server.connect(theirs), client.connect(ours)]);
    const written = bees([{ id: 'b', is: 'bee', spot: 'left', label: 'Worker bee' }, { id: 't', is: 'tea bag', spot: 'right' }]);
    delete written.format;
    const made = await client.callTool({ name: 'make_reel', arguments: written });
    assert.equal(made.isError, undefined, made.content[0].text);
    const { id } = made.structuredContent;
    await reels.idle();
    assert.deepEqual(Object.keys((await reels.reel(id)).drawings), ['bee', 'tea-bag'], 'the kept reel carries its pictures');
    const got = await client.callTool({ name: 'get_reel', arguments: { id } });
    assert.equal(got.structuredContent.reel.drawings, undefined, 'Claude is handed the names, not the pictures');
    assert.ok(!got.content[0].text.includes('"drawings"'));
    assert.deepEqual(got.structuredContent.reel.scenes[0].picture.things.map((th) => th.is), ['bee', 'tea-bag']);
    const again = await client.callTool({ name: 'make_reel', arguments: { ...got.structuredContent.reel, improves: id } });
    assert.equal(again.isError, undefined, again.content[0].text);
    assert.deepEqual(Object.keys((await reels.reel(again.structuredContent.id)).drawings), ['bee', 'tea-bag'], 'sent again, it is handed them afresh');
    await reels.idle();
    await client.close();
  });
});

describe('when something breaks on the service\'s side', () => {
  it('a tool says what happened and what to do, never a bare internal error, and the detail goes to the log', async () => {
    const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
    const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
    const logged = [];
    const broken = { status: async () => { throw new Error('the bucket is unreachable'); } };
    const server = createMcpServer({ reels: broken, baseUrl: 'https://reels.example', log: (line) => logged.push(line) });
    const [ours, theirs] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test', version: '1' });
    await Promise.all([server.connect(ours), client.connect(theirs)]);
    const result = await client.callTool({ name: 'get_reel', arguments: { id: 'abcdefghijklmnopqrstuv' } });
    assert.equal(result.isError, true);
    assert.equal(result.content[0].text, 'Something went wrong on Pixel Reel\'s side, so this was not done. Try again in a minute. If it keeps happening, Pixel Reel may be down for a while.');
    assert.equal(logged.length, 1);
    assert.match(logged[0], /^mcp: get_reel: Error: the bucket is unreachable/);
    await client.close();
  });
});

describe('the service limits', () => {
  const scene = (extra = {}) => ({ title: 'A', caption: 'Short.', ...extra });
  const problems = (raw) => limitProblems(reelFromData(raw), raw);

  it('lets an ordinary reel through', () => {
    assert.deepEqual(problems(tea), []);
  });

  it('says what is too big, and how to fix it', () => {
    const big = { ...tea, images: { cat: 'https://example.com/cat.png' }, scenes: Array.from({ length: 13 }, () => scene()) };
    big.scenes[0] = scene({ say: 'word '.repeat(71).trim(), caption: 'x'.repeat(161), picture: { type: 'list', items: Array(9).fill('item') } });
    assert.deepEqual(problems(big), [
      `scenes: 13 is too many; a reel here has at most ${LIMITS.scenes}. Explain one thing, or make two reels.`,
      'images: a reel made here cannot carry pictures from elsewhere; use the icons, or a sprite of your own',
      'scene 1: say has 71 words; keep it to 70, or split the scene in two',
      'scene 1: caption has 161 characters; keep it to 160',
      'scene 1: picture.items has 9; keep it to 8'
    ]);
    const long = { ...tea, scenes: Array.from({ length: 12 }, () => scene({ say: 'word '.repeat(70).trim() })) };
    assert.deepEqual(problems(long), ['the reel would run about 4:07; keep it under 4:00, with fewer or shorter scenes']);
    assert.deepEqual(problems({ ...long, scenes: long.scenes.slice(0, 11) }), [], 'eleven such scenes fit');
    const wordy = { ...tea, scenes: Array.from({ length: 12 }, () => scene({ say: `${'words '.repeat(64)}`.trim().slice(0, 326) })) };
    assert.deepEqual(problems(wordy), [], 'nor is one turned away that has always been let in');
  });

  it("guesses how long Peter takes over a line from how long he took over the site's own", () => {
    // [letters, seconds] of each as he read it, before those kept here were slowed (26 Dec 2026): what is made now is as quick (docs/voices.md, "How fast it is")
    const read = JSON.parse(readFileSync(new URL('./fixtures/peters-own-pace.json', import.meta.url), 'utf8')), lines = read.length;
    let off = 0, over = 0;
    for (const [letters, seconds] of read) {
      const guess = peterMs('a'.repeat(letters)) / 1000;
      off += Math.abs(guess - seconds);
      over += guess - seconds;
    }
    assert.ok(lines >= 75, `${lines} lines of his to go by`);
    assert.ok(off / lines < 0.75, `on average ${(off / lines).toFixed(2)} seconds out a line`);
    assert.ok(Math.abs(over / lines) < 0.25, `and neither long nor short overall: ${(over / lines).toFixed(2)} seconds a line`);
    assert.equal(peterMs('  Boil the kettle.  '), 920 + 53 * 16, 'spaces round a line are not said');
    // and a line with a figure in it, by what he says and not by what is written: as it stood, two seconds short
    const figures = JSON.parse(readFileSync(new URL('./fixtures/peters-own-figures.json', import.meta.url), 'utf8')), short = figures.reduce((sum, [text, seconds]) => sum + peterMs(text) / 1000 - seconds, 0) / figures.length;
    assert.ok(figures.length > 20 && Math.abs(short) < 0.6, `the ${figures.length} with a figure in them: ${short.toFixed(2)} seconds a line`);
    assert.equal(peterMs('It is £30,000, or 5%.'), peterMs('It is thirty thousand pounds, or five per cent.'));
    // a reel of six ordinary lines is told to Claude as about what it will really run
    const six = reelFromData({ ...tea, scenes: Array.from({ length: 6 }, () => scene({ say: 'First, find it. Gas meters often live in a box outside, in the hall, or under the stairs.' })) });
    assert.equal(Math.round(reelMs(six) / 1000), 41);
  });

  it('counts each caller by the hour, and everyone by the day', () => {
    let clock = 0;
    const limit = new RateLimit({ perHour: 2, perDay: 3, now: () => clock });
    assert.equal(limit.hit('a'), null);
    assert.equal(limit.hit('a'), null);
    assert.equal(limit.hit('a'), 'That is 2 in the last hour from here. Try again in 60 minutes.');
    clock += 3599000;
    assert.equal(limit.hit('a'), 'That is 2 in the last hour from here. Try again in a minute.', 'not "1 minutes" (seen on live, 5 Dec 2026)');
    clock -= 3599000;
    assert.equal(limit.hit('b'), null);
    assert.equal(limit.hit('c'), 'Pixel Reel has made as many reels as it can today. Try again in 24 hours, after midnight UTC.');
    clock += 86400001;
    assert.equal(limit.hit('a'), null, 'a new day, a new hour');
  });

  it('says how long it really is where more than the hour\'s number were made from one place', () => {
    // those whom the hour does not hold are counted in it too: told 40 minutes, somebody came back and was turned away again (25 Dec 2026)
    let clock = 0;
    const limit = new RateLimit({ perHour: 2, perDay: 100, now: () => clock });
    for (const minute of [0, 10, 20]) { clock = minute * 60_000; limit.count('a'); }
    assert.equal(limit.check('a'), 'That is 2 in the last hour from here. Try again in 50 minutes.');
    clock += 50 * 60_000;
    assert.equal(limit.check('a'), null);
  });

  it('gives one address its share of a day and no more, however long it goes on asking, and leaves the rest for others', () => {
    // ten an hour all day was 240 of everybody's 300, each with a voice that is paid for (30 Dec 2026)
    let clock = 0;
    const HOUR = 3_600_000, limit = new RateLimit({ perHour: 10, perDay: 300, eachDay: REELS_EACH_PER_DAY, shared: { ranges: CLAUDE_ADDRESSES, perHour: 60 }, now: () => clock });
    let made = 0, first = null;
    for (clock = 0; clock < 24 * HOUR; clock += 5 * 60_000) {
      const no = limit.hit('2001:db8:1:2::1');
      if (!no) made++; else if (made === 30) first ??= [clock / HOUR, no];
    }
    assert.deepEqual([REELS_EACH_PER_DAY, made], [30, 30]);
    assert.match(first[1], /^That is (30 today|10 in the last hour) from here\. Try again in /);
    clock = 23.5 * HOUR;
    assert.equal(limit.check('2001:db8:1:2:ffff::9'), 'That is 30 today from here. Try again in 30 minutes, after midnight UTC.', 'another address of the same connection is no way round it');
    assert.equal(limit.check('203.0.113.7'), null, 'somebody else has their own');
    for (let i = 0; i < 50; i++) assert.equal(limit.hit('160.79.104.5'), null, 'everybody using Claude has one address, and is not held to one person\'s');
    clock = 24 * HOUR;
    const begun = limit.count('2001:db8:1:2::1');
    limit.undo(begun);
    limit.undo(begun);
    for (let i = 0; i < 30; i++) { assert.equal(limit.hit('2001:db8:1:2::1'), null, 'a new day, and one that made no reel does not count'); clock += 10 * 60_000; }
    assert.match(limit.check('2001:db8:1:2::1'), /^That is 30 today from here/);
    assert.equal(new RateLimit({ perHour: 10, perDay: 300, eachDay: 0, now: () => 0 }).hit('a'), 'Pixel Reel has made as many reels as it can today. Try again in 24 hours, after midnight UTC.', 'set to none');
  });

  it('reads a limit set to 0 as none, and gives nobody any, by the hour or by the day', () => {
    // launch day F4, 23 Dec 2026: read as not set, a 0 was the usual number
    const said = [], of = (value) => limitSet({ LIMIT: value }, 'LIMIT', 30, (line) => said.push(line));
    assert.deepEqual([undefined, '', ' ', '0', ' 0 ', '-1', '400', '7.9'].map(of), [30, 30, 30, 0, 0, 0, 400, 7]);
    assert.deepEqual([said.length, of('none'), said[0]], [0, 30, 'LIMIT must be a whole number, not "none": it stays 30']);
    const midnight = 'Pixel Reel has made as many reels as it can today. Try again in 24 hours, after midnight UTC.';
    for (const how of [{ perHour: 0, perDay: 300 }, { perHour: 10, perDay: 0 }]) assert.equal(new RateLimit({ ...how, now: () => 0 }).hit('a'), midnight, JSON.stringify(how));
    const claude = new RateLimit({ perHour: 10, perDay: 300, shared: { ranges: CLAUDE_ADDRESSES, perHour: 0 }, now: () => 0 });
    assert.deepEqual([claude.hit(CLAUDE_ADDRESSES[0].split('/')[0]), claude.hit('192.0.2.1')], [midnight, null], 'none for everyone using Claude, and as many as ever for the rest');
  });

  it('says when the day\'s are all made, and counts only the hour for what costs nothing', () => {
    const limit = new RateLimit({ perHour: 2, perDay: 2, now: () => 0 });
    assert.equal(limit.full(), false);
    assert.equal(limit.hit('a', { daily: false }), null);
    assert.equal(limit.made(), 0, 'not counted towards the day');
    limit.hit('b');
    limit.hit('c');
    assert.equal(limit.full(), true);
    assert.equal(limit.check('a', { daily: false }), null, 'what costs nothing is not turned away by a full day');
    const counted = limit.count('a', { daily: false });
    assert.match(limit.hit('a', { daily: false }), /^That is 2 in the last hour from here\./, 'but the hour is the hour');
    limit.undo(counted, { daily: false });
    assert.equal(limit.made(), 2, 'and taking it back leaves the day as it was');
    assert.equal(limit.hit('a', { daily: false }), null);
  });

  it('reads campaign days as they are set, and says what is wrong with them', () => {
    assert.equal(campaignDays(undefined, undefined), null, 'nothing set, nothing changes');
    assert.equal(campaignDays('', ' '), null);
    const one = campaignDays('2026-12-20', '200');
    assert.deepEqual([one.perDay, one.days], [200, '2026-12-20']);
    assert.equal(one.on(Date.parse('2026-12-20T00:00:00Z')), true);
    assert.equal(one.on(Date.parse('2026-12-20T23:59:59Z')), true);
    assert.equal(one.on(Date.parse('2026-12-21T00:00:00Z')), false, 'a day in UTC, as the day book\'s');
    assert.equal(one.on(Date.parse('2026-12-19T23:59:59Z')), false);
    const many = campaignDays(' 2026-12-20..2026-12-22 , 2027-01-05 ', '150');
    assert.equal(many.days, '2026-12-20 to 2026-12-22, 2027-01-05');
    for (const day of ['2026-12-20', '2026-12-21', '2026-12-22', '2027-01-05']) assert.equal(many.on(Date.parse(`${day}T12:00:00Z`)), true, day);
    for (const day of ['2026-12-23', '2027-01-04', '2027-01-06']) assert.equal(many.on(Date.parse(`${day}T12:00:00Z`)), false, day);
    for (const [days, most, wrong] of [
      ['2026-12-20', 'lots', /whole number/], ['2026-12-20', '0', /whole number/], ['2026-12-20', '-5', /whole number/], ['2026-12-20', '2.5', /whole number/],
      ['', '200', /PIXELREEL_CAMPAIGN_DAYS \(the days it is for\) is not/], ['20/12/2026', '200', /"20\/12\/2026" is not a day/],
      ['2026-02-30', '200', /is not a day/], ['2026-12-22..2026-12-20', '200', /is not a day/], ['2026-12-20..2026-12-21..2026-12-22', '200', /is not a day/], [',', '200', /names no days/]
    ]) assert.throws(() => campaignDays(days, most), wrong, `${days} ${most}`);
    assert.throws(() => campaignDays('2026-12-20', undefined), /whole number/, 'days with no number');
  });

  it('lets everyone make the campaign\'s number on its days, and the day after starts afresh', () => {
    let clock = Date.parse('2026-12-19T20:00:00Z');
    const limit = new RateLimit({ perHour: 1000, perDay: 2, campaign: campaignDays('2026-12-20', '4'), now: () => clock });
    assert.equal(limit.allowance(), 2);
    limit.hit('a');
    limit.hit('a');
    assert.equal(limit.full(), true, 'the day before is an ordinary day');
    clock = Date.parse('2026-12-20T09:00:00Z');
    assert.equal(limit.allowance(), 4);
    assert.equal(limit.full(), false, 'what was made the evening before does not use up the campaign');
    for (let i = 0; i < 4; i++) assert.equal(limit.hit('b'), null);
    assert.equal(limit.hit('b'), 'Pixel Reel has made as many reels as it can today. Try again in 15 hours, after midnight UTC.');
    clock = Date.parse('2026-12-21T08:00:00Z');
    assert.equal(limit.allowance(), 2);
    assert.equal(limit.made(), 0, 'nor the campaign the morning after, though it was in the last 24 hours');
    assert.equal(limit.hit('c'), null);
    assert.equal(limit.hit('c'), null);
    assert.equal(limit.full(), true);
    // with no campaign, every day is the same: the calendar day in UTC
    const plain = new RateLimit({ perHour: 1000, perDay: 2, now: () => clock });
    plain.hit('a');
    plain.hit('a');
    clock = Date.parse('2026-12-21T23:59:59Z');
    assert.equal(plain.full(), true);
    clock = Date.parse('2026-12-22T00:00:00Z');
    assert.equal(plain.full(), false);
  });

  it('counts the day\'s reels and searches by the calendar day in UTC, so a day filled late opens again at midnight', () => {
    // filled at 23:58 UTC, the day stayed shut until 23:58 the next, saying "for today" all day (time hunt, 18 Dec 2026)
    let clock = Date.parse('2026-12-18T23:58:00Z');
    const limit = new RateLimit({ perHour: 1000, perDay: 6, now: () => clock });
    for (let i = 0; i < 6; i++) assert.equal(limit.hit(`203.0.113.${i}`), null);
    assert.equal(limit.full(), true);
    assert.equal(limit.check('203.0.113.9'), 'Pixel Reel has made as many reels as it can today. Try again in 2 minutes, after midnight UTC.');
    clock = Date.parse('2026-12-19T00:01:00Z');
    assert.equal(limit.full(), false, 'a new day at midnight');
    assert.equal(limit.made(), 0);
    clock = Date.parse('2026-12-19T22:30:00Z');
    assert.equal(limit.check('203.0.113.9'), null);
    // the web searches the same: 100 used at 23:30 leave all 100 at 00:30
    clock = Date.parse('2026-12-18T23:30:00Z');
    const searches = new SearchAllowance({ perDay: 100, now: () => clock });
    searches.spent(searches.take(100), 100);
    assert.equal(searches.left(), 0);
    clock = Date.parse('2026-12-19T00:30:00Z');
    assert.equal(searches.left(), 100);
    clock = Date.parse('2026-12-19T23:29:00Z');
    assert.equal(searches.left(), 100);
    // and Claude's connector is told when, by the hour, as a chat knows nothing of the visitor's clock
    assert.equal(dayFullSays(Date.parse('2026-12-19T23:00:00Z')), 'Pixel Reel has made as many reels as it can today. Try again in an hour, after midnight UTC.');
    assert.equal(dayFullSays(Date.parse('2026-12-19T23:59:30Z')), 'Pixel Reel has made as many reels as it can today. Try again in a minute, after midnight UTC.');
  });

  it('checks without counting, so only what is made is counted', () => {
    const limit = new RateLimit({ perHour: 1, perDay: 5, now: () => 0 });
    assert.equal(limit.check('a'), null);
    assert.equal(limit.check('a'), null, 'asking does not use anything up');
    limit.count('a');
    assert.match(limit.check('a'), /^That is 1 in the last hour from here\./);
  });

  it('counts an address as its connection: IPv4 as it is, IPv6 by its /64, and anything else as it is', () => {
    const limit = new RateLimit({ perHour: 1, perDay: 100, now: () => 0 });
    assert.equal(limit.check('2a02:c7c:1234:5600::1'), null);
    const counted = limit.count('2a02:c7c:1234:5600::1');
    for (const same of ['2a02:c7c:1234:5600::2', '2A02:0C7C:1234:5600:FFFF::9', '2a02:c7c:1234:5600:1:2:3:4']) {
      assert.match(limit.hit(same) ?? '', /^That is 1 in the last hour from here\./, same);
    }
    assert.equal(limit.hit('2a02:c7c:1234:5601::1'), null, 'the next /64 is another home');
    assert.equal(limit.hit('203.0.113.9'), null);
    assert.match(limit.hit('::ffff:203.0.113.9') ?? '', /^That is 1/, 'an IPv4 address however it is written');
    assert.equal(limit.hit('203.0.113.10'), null, 'each IPv4 address is its own');
    assert.equal(limit.hit('account Abc'), null);
    assert.equal(limit.hit('account abc'), null, 'an account is counted as it is named');
    limit.undo(counted);
    assert.equal(limit.hit('2a02:c7c:1234:5600::77'), null, 'and once it is taken back, any address of the connection may have it');
  });

  it('knows which addresses are in a range', () => {
    for (const address of ['160.79.104.0', '160.79.111.255', '153.61.208.1', '153.61.223.255', '::ffff:160.79.105.9', ' 160.79.106.1 ']) {
      assert.equal(inRanges(address, CLAUDE_ADDRESSES), true, address);
    }
    for (const address of ['160.79.112.0', '160.79.103.255', '153.61.224.0', '8.8.8.8', '2607:6bc0::1', 'unknown', '', '160.79.104', '999.79.104.1']) {
      assert.equal(inRanges(address, CLAUDE_ADDRESSES), false, address);
    }
    assert.equal(inRanges('192.0.2.7', ['192.0.2.7']), true, 'one address is a range of one');
    assert.equal(inRanges('192.0.2.8', ['192.0.2.7', 'nonsense/99']), false);
    assert.equal(inRanges('203.0.113.9', ['0.0.0.0/0']), true);
  });

  it('counts everyone behind shared addresses together, with more room, and says so', () => {
    let clock = 0;
    const limit = new RateLimit({ perHour: 1, perDay: 100, shared: { ranges: CLAUDE_ADDRESSES, perHour: 3 }, now: () => clock });
    assert.equal(limit.hit('160.79.104.5'), null);
    assert.equal(limit.hit('160.79.110.9'), null, 'a second person on Claude, from another of its addresses');
    assert.equal(limit.hit('153.61.209.1'), null);
    clock += 20 * 60000;
    assert.equal(limit.hit('160.79.104.5'), 'People using Claude have made 3 in the last hour between them, which is as many as Pixel Reel can make. Try again in 40 minutes.');
    assert.equal(limit.hit('203.0.113.7'), null, 'someone elsewhere still has their own hour');
    assert.equal(limit.hit('203.0.113.7'), 'That is 1 in the last hour from here. Try again in 60 minutes.');
    clock += 41 * 60000;
    assert.equal(limit.hit('153.61.209.1'), null, 'room again once the hour has moved on');
  });

  it('sends back a drawing with a row of the wrong length, before anything is recorded', async () => {
    const drawn = (rows) => ({ ...tea, scenes: [scene(), scene({ say: 'And here it is, drawn.', picture: { type: 'sprite', rows } })] });
    assert.deepEqual(slipProblems(tea), []);
    assert.deepEqual(slipProblems(drawn(['.kk.', 'kyyk', '.kk.'])), []);
    // the slip a real session made: a space typed into two rows of a rainbow, each pushing the rest of its row along
    assert.deepEqual(slipProblems(drawn(['..rrrr..', '.rroo rr.', 'rroyyorr', 'rroy yorr', 'rroyyorr'])),
      ['scene 2: picture.rows must all be the same length, or the drawing breaks where one is not: rows[1] has 9, rows[3] has 9, where the others have 8. A space counts as a pixel. Mend each row where it went wrong, so the drawing lines up: adding "." to its end only hides it.']);
    // and a compare with one picture on both its cards: "Two folders" and "One folder", each a sheet of paper (programmers F9, 23 Dec 2026)
    const compared = { ...tea, scenes: [scene(), scene({ picture: { type: 'compare', bad: { icon: 'document', label: 'Two folders' }, good: { icon: 'document', label: 'One folder' } } })] };
    assert.match(slipProblems(compared).join('\n'), /^scene 2: both cards of the compare show the same picture \(document\), so it compares nothing\./);
    assert.deepEqual(limitProblems(reelFromData(compared), compared), [], 'nor is that one of the format\'s: a reel made with one still plays');
    assert.match(slipProblems(drawn(['k', 'kk', 'kkk', 'kkkk']))[0], /they run from 1 to 4\./, 'with no usual length to name, it says how far they run');
    assert.deepEqual(limitProblems(reelFromData(drawn(['kk', 'k'])), drawn(['kk', 'k'])), [], 'it is not a limit, and not part of the format: the player draws such a sprite as given');

    let recorded = 0;
    const reels = new Reels({ store: freshStore(), record: async () => { recorded++; return {}; }, video: fakeVideo });
    await assert.rejects(reels.create(drawn(['kk', 'kk', 'k'])), (err) => err instanceof ReelError && /rows\[2\] has 1, where the others have 2/.test(err.problems[0]));
    assert.equal(recorded, 0);
    // a reel written for a visitor to the site is not sent back for it: a second go there costs money and their time
    const begun = await reels.begin();
    assert.ok(await reels.write(begun.id, drawn(['kk', 'kk', 'k'])));
    await reels.idle();
    assert.equal(recorded, 1);
  });

  it('refuses a reel past the limits, and when too many are waiting', async () => {
    const reels = new Reels({ store: freshStore(), record: () => new Promise(() => {}), video: fakeVideo, maxQueue: 1 });
    await assert.rejects(reels.create({ ...tea, scenes: Array.from({ length: 13 }, () => scene()) }), (err) => err instanceof ReelError && /too many/.test(err.problems[0]));
    await reels.create(tea);   // starts at once, its recording never ends
    await reels.create(tea);   // waits
    await assert.rejects(reels.create(tea), BusyError);
  });

  it('refuses one that holds many times more than a reel can as it stands, and says what is wrong with any less', async () => {
    const reels = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo }), many = (n, one) => Array.from({ length: n }, () => one);
    const says = async (raw) => { let problems = null; await assert.rejects(reels.create(raw), (err) => { problems = err.problems; return err instanceof ReelError; }); return problems[0]; };
    const staged = (picture) => ({ ...tea, scenes: [{ ...scene(), picture: { type: 'stage', place: 'street', ...picture } }] });
    const thing = (i) => ({ id: `t${i}`, is: 'cat' });
    for (const [what, raw] of [
      ['scenes', { ...tea, scenes: many(25, scene()) }],
      ['things', staged({ things: Array.from({ length: 13 }, (_, i) => thing(i)) })],
      ['moves', staged({ things: [thing(1)], moves: many(13, { do: 'arrives', who: 't1' }) })],
      ['rows', { ...tea, scenes: [{ ...scene(), picture: { type: 'list', items: many(201, 'tea') } }] }],
      ['letters', { ...tea, scenes: [{ ...scene(), say: 'tea '.repeat(5_001) }] }],
      ['one name', staged({ things: [{ id: 'cat', is: 'c'.repeat(2_001) }] })]
    ]) assert.match(await says(raw), /^This holds far more than a reel can: /, what);
    for (const [what, raw] of [['scenes', { ...tea, scenes: many(24, scene()) }], ['things', staged({ things: Array.from({ length: 12 }, (_, i) => thing(i)) })]]) assert.doesNotMatch(await says(raw), /far more/, what);
  });

  it('says which part holds far too much, how long it is, and that a reel is never sent as text', async () => {
    const reels = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo }), long = 'tea '.repeat(600), drawn = { type: 'sprite', rows: ['.y.'] };
    const says = async (raw) => { let problems = null; await assert.rejects(reels.create(raw), (err) => { problems = err.problems; return err instanceof ReelError; }); return problems.join('\n'); };
    for (const [raw, where] of [
      [{ ...tea, scenes: JSON.stringify([{ ...scene(), caption: long }]) }, /: scenes is one text of 2\d\d\d letters, and none may pass 2000\. Scenes, pictures and drawings are sent as lists and objects, never as text\.$/],
      [{ ...tea, source: long }, /: source is one text of 2400 letters/],
      [{ ...tea, scenes: [scene(), { ...scene(), picture: { ...drawn, rows: long } }] }, /: scene 2, picture, rows is one text of 2400 letters/],
      [{ ...tea, scenes: [{ ...scene(), picture: { type: 'list', items: ['tea', long] } }] }, /: scene 1, picture, items, number 2 is one text of 2400 letters/],
      [{ ...tea, scenes: [{ ...scene(), picture: { type: 'list', items: Array.from({ length: 201 }, () => 'tea') } }] }, /: scene 1 has 201 items: at most 12 scenes/],
      [{ ...tea, scenes: Array.from({ length: 25 }, () => scene()) }, /: it has 25 scenes: at most 12 scenes/]
    ]) assert.match(await says(raw), where);
    assert.ok(await reels.create({ ...tea, tone: long, real: [long] }), 'a slip in the tone or the names is left out, however long, and is no reason to write a reel again');
  });
});

describe('the site pages', () => {
  it('turns the Markdown they use into HTML, escaping everything else', () => {
    assert.equal(markdownHtml('<!-- a note -->\n# Hi <b>\n\nOne\nline, **bold**, *soft* and [a link](/x).\n\n- `code`\n- `https://a.example/mcp`\n  more\n\n1. first\n2. second'),
      '<h1>Hi &lt;b&gt;</h1>\n<p>One line, <strong>bold</strong>, <em>soft</em> and <a href="/x">a link</a>.</p>\n' +
      '<ul><li><code>code</code></li><li><code class="address" translate="no">https:/<wbr>/<wbr>a.example/<wbr>mcp</code> more</li></ul>\n<ol><li>first</li><li>second</li></ol>');
  });

  it('has a page for each address', () => {
    assert.deepEqual(Object.keys(SITE_PAGES), ['/', '/examples', '/how', '/yours', '/claude', '/app', '/press', '/privacy', '/terms', '/credits', '/bank', '/blog/a-file-that-stops-a-server', '/blog/two-tabs-one-list', '/offline']);
  });
});

describe('the service over HTTP', async () => {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { StreamableHTTPClientTransport } = await import('@modelcontextprotocol/sdk/client/streamableHttp.js');
  const { callerOf, createService, MAX_BODY } = await import('../service/server.mjs');
  const reels = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, picture: fakePicture });
  const limits = { reels: new RateLimit({ perHour: 1000, perDay: 1000 }), videos: new RateLimit({ perHour: 1000, perDay: 1000 }) };
  const server = createService({ reels, baseUrl: 'https://reels.example/', limits, trustProxy: true });
  server.keepAliveTimeout = 60_000;   // a busy machine pausing the tests must not close a connection the next one reuses
  let local;
  before(async () => {
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    local = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => { server.close(); server.closeAllConnections(); });

  const connect = async () => {
    const client = new Client({ name: 'test', version: '1' });
    await client.connect(new StreamableHTTPClientTransport(new URL(`${local}/mcp`)));
    return client;
  };
  const words = (result) => result.content.map((c) => c.text).join('\n');

  it('tells browsers to come back only over https, on every answer, where the service is at an https address', async () => {
    for (const path of ['/', '/health', '/how', '/nowhere', '/version']) {
      assert.equal((await fetch(`${local}${path}`)).headers.get('strict-transport-security'), 'max-age=31536000; includeSubDomains', path);
    }
    const plain = createService({ reels, baseUrl: 'http://localhost:8787' });
    await new Promise((ok) => plain.listen(0, '127.0.0.1', ok));
    try {
      assert.equal((await fetch(`http://127.0.0.1:${plain.address().port}/health`)).headers.get('strict-transport-security'), null, 'never over plain http on this machine');
    } finally {
      plain.close();
      plain.closeAllConnections();
    }
  });

  it("says under a reel's link what it is and that it is free, whoever reads it", async () => {
    reels.narrators.push('anna');
    try {
      const { id } = await reels.create({ format: 'pixelreel/1', title: 'Owls', scenes: [{ title: 'Hoot', caption: 'Owls hoot at night.' }] }, { narrator: 'anna' });
      const html = await (await fetch(`${local}/r/${id}`)).text();
      for (const meta of ['name="description"', 'property="og:description"']) {
        assert.ok(html.includes(`<meta ${meta} content="Press to watch. Free, and no need to sign in.">`), `${meta}: what somebody sent it wants to know, and nobody they have never heard of. Nothing is known of whose trouble this one may be, so it is not named`);
      }
      assert.doesNotMatch(html, /Peter will read it/);
    } finally { reels.narrators.pop(); }
  });

  it('lists its tools, each titled and marked read-only or destructive', async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name), ['reel_format', 'make_reel', 'get_reel', 'get_reel_video', 'delete_reel']);
    // Claude Code puts an answer over 50,000 characters in a file and shows Claude its first 2,000, unless the tool names a
    // greater length (code.claude.com/docs/en/mcp): 6 of 15 reels were written without the guide (programmers F11, 23 Dec 2026)
    const longest = formatGuide(['french', 'german', 'spanish', 'italian', 'portuguese', 'dutch'], Object.keys(NARRATORS)).length;
    const room = tools[0]._meta['anthropic/maxResultSizeChars'];
    assert.ok(longest * 1.2 < room && room <= 500_000, `the guide is ${longest} characters at its longest, and Claude Code shows ${room} of it`);
    for (const t of tools) {
      assert.ok(t.title && t.annotations.title, `${t.name} has a title`);
      assert.equal(typeof t.annotations.readOnlyHint, 'boolean', `${t.name} says if it only reads`);
      if (!t.annotations.readOnlyHint) assert.equal(typeof t.annotations.destructiveHint, 'boolean', `${t.name} says if it destroys`);
      assert.ok(t.name.length <= 64);
    }
    assert.equal(tools.find((t) => t.name === 'delete_reel').annotations.destructiveHint, true);
    assert.match(tools.find((t) => t.name === 'delete_reel').description, /only in the chat where the reel was made, and it can be deleted there\./, 'a Claude with no key never calls it, so it says where to go before it is called');
    const guide = words(await client.callTool({ name: 'reel_format', arguments: {} }));
    assert.match(guide, /Icons, by what they are about:\n- Paperwork and money: letter, document, money, card, bank/);
    for (const name of ICON_NAMES) assert.match(guide, new RegExp(`[ ,]${name}[,.]`), `the guide offers ${name}`);
    await client.close();
  });

  it('says who it is, with its picture, and when to use it', async () => {
    const client = await connect();
    assert.deepEqual(client.getServerVersion(), {
      name: 'pixelreel', title: 'Pixel Reel', version: '0.1.0', websiteUrl: 'https://reels.example',
      description: 'Turns anything wordy into a short pixel-art cartoon, read aloud by a warm recorded narrator: for anyone who would rather watch than read.',
      icons: [{ src: `data:image/png;base64,${readFileSync(new URL('../site/art/icon-128.png', import.meta.url)).toString('base64')}`, mimeType: 'image/png', sizes: ['128x128'] },
        { src: 'https://reels.example/site/art/icon-192.png', mimeType: 'image/png', sizes: ['192x192'] },
        { src: 'https://reels.example/site/art/icon-512.png', mimeType: 'image/png', sizes: ['512x512'] }]
    });
    assert.ok(readFileSync(new URL('../site/art/icon-128.png', import.meta.url)).length < 10 * 1024, 'the icon carried inline is under 10 KB, as Claude\'s directory asks');
    for (const size of [128, 192, 512]) assert.ok(staticFile(`/site/art/icon-${size}.png`), 'the picture is there to be shown');
    assert.match(client.getInstructions(), /^Pixel Reel makes short pixel-art explainers/);
    assert.match(client.getInstructions(), /answer in one or two short sentences/);
    await client.close();
  });

  it('tells Claude how to write a good reel where it will read it: in make_reel itself', async () => {
    const client = await connect();
    const make = (await client.listTools()).tools.find((t) => t.name === 'make_reel');
    assert.match(make.description, /6 to 8 scenes, 110 to 150 spoken words, about 45 to 60 seconds/);
    assert.match(make.description, /or the number or length the person asked for/, 'and what the person asked for comes first');
    assert.match(make.description, /a letter, a bill, a document, a web page, how something works, or the chat so far/);
    assert.ok(make.description.length < 2000, 'short enough for clients that cut a long description off');
    // Claude's directory: a description says what the tool does, not how Claude should behave; that is in the result
    assert.doesNotMatch(make.description, /answer in one or two short sentences|Do not list the scenes|Do not wait/);
    const { properties, $defs } = make.inputSchema;
    assert.equal(properties.format.const, 'pixelreel/1');
    assert.equal(properties.images, undefined, 'no pictures from elsewhere, so none are offered');
    assert.match($defs.scene.properties.say.description, /two plain sentences, 15 to 20 words together/);
    const pictures = $defs.picture.oneOf;
    assert.deepEqual(pictures.map((p) => p.title), ['title', 'list', 'terminal', 'code', 'chat', 'big', 'icons', 'flow', 'compare', 'table', 'ways', 'waves', 'squeeze', 'tosses', 'sprite', 'stage']);
    for (const picture of pictures) {
      assert.equal(picture.properties.every ?? picture.properties.start, undefined, `${picture.title}: the service does the timing, so Claude is not asked to guess it`);
    }
    // where an icon is picked, it says what an icon is for
    const icons = pictures.find((p) => p.title === 'icons'), compare = pictures.find((p) => p.title === 'compare');
    assert.match(icons.description, /Only for things that each have an icon of their own/);
    for (const slot of [icons.properties.items, pictures.find((p) => p.title === 'flow').properties.items, compare.properties.bad, compare.properties.good]) {
      assert.match(slot.description, /^An icon must show the very thing its label names/);
    }
    assert.equal(icons.properties.items.items.properties.icon.enum.length, ICON_NAMES.length, 'and every icon is still offered');
    // a stage is in one of the player's places or one of the picture bank's, which the service hands the reel
    const place = pictures.find((p) => p.title === 'stage').properties.place;
    assert.deepEqual(place.enum.slice(0, Object.keys(PLACES).length - 1), Object.keys(PLACES).filter((name) => name !== 'plain'));
    assert.ok(['laboratory', 'sports-stadium', 'courtroom'].every((name) => place.enum.includes(name)), 'the bank\'s places among them');
    assert.equal(place.enum.at(-1), 'plain', 'and plain last, for what happens nowhere in particular');
    assert.match(place.description, /laboratory: A science laboratory: benches of flasks and test tubes, and shelves of bottles\./);
    await client.close();
  });

  it('gives a guide with a finished reel in it, which is itself a good reel', async () => {
    // with the stage, its example is a stage reel, within the limits here
    const staged = formatGuide(), stageExample = JSON.parse(staged.slice(staged.indexOf('{"format"')));
    assert.match(staged, /^- place: where it happens, one of: home \(.*; laboratory \(A science laboratory: benches of flasks and test tubes, and shelves of bottles\);.*; plain \(A plain dark blue, for things that have no place\)\.$/m, 'the bank\'s places are offered beside the player\'s');
    assert.deepEqual(stageExample, EXAMPLE_STAGE_REEL);
    // a library thing whose name says more than its picture shows says what it is (21 Dec 2026: the player's piano
    // keyboard stood in two things to try on typing, and its envelope for a letter of the alphabet)
    assert.match(staged, /Post and paperwork: letter \(in its envelope\), /);
    assert.match(staged, /Music and festivals: [^.]*keyboard \(a piano's\)/);
    for (const [name, note] of Object.entries(ONLY)) assert.ok(staged.includes(` ${name} (${note})`), `${name} is a library thing, and says what it is`);
    assert.match(staged, /A thing with a note is only that: name any other kind plainly \("computer keyboard", "letter A"/);
    assert.doesNotMatch(formatGuide([], [], { pictures: 'cards' }), /a piano's/, 'the cards are told what they always were');
    // it names places and things the bank has, as a writer does, and plays with what the bank hands it
    const { raw: played, missing, unplaced } = fill(stageExample, bankOnceAsked());
    assert.deepEqual([missing, unplaced], [[], []]);
    assert.deepEqual(limitProblems(reelFromData(played), stageExample), []);
    assert.ok(stageExample.scenes.filter((s) => s.picture.type === 'stage').length >= stageExample.scenes.length / 2, 'most of its scenes are a stage');
    for (const scene of stageExample.scenes) for (const m of scene.picture.moves ?? []) assert.ok(scene.say.includes(m.cue), `"${m.cue}" is said in scene "${scene.title}"`);
    // and with the cards alone, the cards' example, as before the stage
    const guide = formatGuide([], [], { pictures: 'cards' });
    const example = JSON.parse(guide.slice(guide.indexOf('{"format"')));
    assert.deepEqual(example, EXAMPLE_REEL);
    assert.deepEqual(limitProblems(reelFromData(example), example), []);
    assert.ok(example.scenes.length >= 5 && example.scenes.length <= 7);
    for (const scene of example.scenes) {
      const said = scene.say.split(/\s+/).length;
      assert.ok(said >= 12 && said <= 25, `"${scene.say}" is ${said} words`);
      assert.ok(scene.caption.split(/\s+/).length <= 12, scene.caption);
      assert.notEqual(scene.say, scene.caption);
      assert.equal(scene.picture.every ?? scene.picture.start, undefined);
    }
    assert.equal(new Set(example.scenes.map((s) => s.picture.type)).size, example.scenes.length, 'every scene has a different picture');
    assert.equal(new Set(example.scenes.at(-1).picture.rows.map((r) => r.length)).size, 1, "the sprite's rows are all one length");
    assert.doesNotMatch(guide, /\bevery\b.*\bstart\b/, 'the guide does not offer timing fields');
    // a table, for what is set out in rows and columns: said plainly, with its shape and what not to do instead
    assert.match(guide, /^- table: A small table for things set out in rows and columns \(a timetable, a bill, prices, dates\): rows arrive one by one, the newest lit\. Fields: rows, columns \(optional\), heading \(optional\)\.$/m);
    assert.match(guide, /"rows" is 1 to 5 rows, each a list of 2 to 4 short cells, every row the same length, such as \[\["High Street", "9:05"\], \["Station", "9:20"\]\]/);
    assert.match(guide, /Do not make icons stand for days, times or amounts: put them in a table\./);
    // people are drawn as who they are, never a man (or white) by default (26 November 2026)
    assert.match(guide, /woman, man, girl and boy are one person each, and an item can give them "skin" \(light, medium, deep\) and "hair" \(black, brown, blonde, ginger, grey\)/);
    assert.match(guide, /A woman, or anyone called she, is a woman/);
    assert.match(guide, /When you do not know who someone is, do not make them a man: use person/);
    assert.match(guide, /s S d skin \(light, medium, deep\)/);
    // the big word is for once in a reel, not the usual second scene (22 November 2026)
    assert.match(guide, /If the person asks for a number of scenes or a length \("three scenes", "under half a minute"\), give them that, not more\./);
    assert.match(guide, /A big picture is for the one number or word the whole reel turns on \(the amount to pay, the date\): use it once at most, where that number is said, and not as the usual second scene\./);
    assert.equal(example.scenes.filter((s) => s.picture.type === 'big').length, 1, 'and the example does as it says');
    assert.doesNotMatch(guide, /a big word or a sprite instead/, 'nor is it the thing to fall back on when no icon fits');
    const timetable = { ...example, title: 'Sunday buses', scenes: [example.scenes[0], { title: 'The times', caption: 'Two buses each Sunday morning.', say: 'On Sundays the first bus leaves the High Street at five past nine, and reaches the station at twenty past.', picture: { type: 'table', columns: ['Stop', '1st bus', '2nd bus'], rows: [['High Street', '9:05', '9:35'], ['Station', '9:20', '9:50']] } }] };
    assert.deepEqual(limitProblems(reelFromData(timetable), timetable), [], 'and a reel with one is within the limits here');
  });

  it('gives a reel of the website\'s to a chat without the line that says it was checked, as nothing changed there has been', async () => {
    // "It is £15 an hour" ended "Checked on 24 December 2026. From: GOV.UK.", whose page says £12.21 (25 Dec 2026)
    const client = await connect(), checked = { on: '2026-12-24', from: [{ site: 'GOV.UK', url: 'https://www.gov.uk/national-minimum-wage-rates' }] };
    const [first, last] = tea.scenes, line = checkedLine(checked, 'english'), { id } = await reels.create({ ...tea, scenes: [first, { ...last, say: 'It is £12.21 an hour. That is the law.', caption: line }] });
    await reels.idle();
    const took = async () => (await client.callTool({ name: 'get_reel', arguments: { id } })).structuredContent.reel.scenes.at(-1);
    assert.match(line, /^Checked on 24 December.* From: GOV\.UK\.$/);
    assert.equal((await took()).caption, line, 'its own words are left as they are where nobody checked it');
    await reels.update(id, { checked });
    const scene = await took();
    assert.deepEqual([scene.caption, scene.say], ['It is £12.21 an hour.', 'It is £12.21 an hour. That is the law.']);
  });

  it('says how soon a reel can be played: in half a minute in another language, and once its turn comes where others are before it', async (t) => {
    // the third of three French reels was still not to be played after 105 seconds, and each had been told "within seconds" (25 Dec 2026)
    const client = await connect(), { record } = reels, before = reels.languages;
    let done = null;
    t.after(async () => { done?.(); Object.assign(reels, { record, languages: before }); await reels.idle(); });
    reels.languages = ['french'];
    const held = new Promise((ok) => { done = ok; });
    reels.record = async (...given) => { await held; return record(...given); };
    const said = [];
    for (const title of ['Un', 'Deux']) said.push(words(await client.callTool({ name: 'make_reel', arguments: { ...tea, title, language: 'french' } })));
    assert.match(said[0], /its voice is being added now\. It can be played in about half a minute, in the chat where the player shows or at https:/);
    assert.match(said[1], /waiting its turn: another reel is being recorded first\. It plays by itself, in the chat where the player shows or at https:\S+, once its turn comes and its first lines are read\./);
    for (const one of said) assert.doesNotMatch(one, /within seconds/);
  });

  it('makes a reel, shows it, makes its video and deletes it', async (t) => {
    const client = await connect();
    reels.momentOf = async () => 'ordinary';   // nobody's trouble, so its link is drawn with its own name and picture (mayName, moment.mjs)
    t.after(() => { reels.momentOf = null; });
    const made = await client.callTool({ name: 'make_reel', arguments: tea });
    assert.equal(made.isError, undefined);
    const { id, watch } = made.structuredContent;
    assert.equal(watch, `https://reels.example/r/${id}`, 'links use the address people reach the service at');
    assert.match(words(made), /^"Tea" is made \(2 scenes, about 0:10\) and its voice is being added now\. It can be played within seconds, in the chat where the player shows or at https:\/\/reels\.example\/r\/[\w-]{22}, while the rest is recorded\./, 'it says truly how long the wait is: none to speak of, in the chat or at the link');
    assert.match(words(made), /answer in one or two short sentences, with the link on a line of its own\. Do not list the scenes\. There is no need to check on it\./);
    const one = await client.callTool({ name: 'make_reel', arguments: { ...tea, scenes: tea.scenes.slice(0, 1) } });
    assert.match(words(one), /^"Tea" is made \(1 scene, about 0:05\)/, 'one scene is not "1 scenes"');
    assert.equal(made.structuredContent.message, words(made), 'the same words for a client that shows Claude only the data');

    const waiting = await fetch(`${local}/r/${id}`);
    await reels.idle();
    const ready = await client.callTool({ name: 'get_reel', arguments: { id } });
    assert.match(words(ready), /^"Tea" is ready: 2 scenes, 0:14\. Watch it at https:\/\/reels\.example\/r\//);
    const waitingHtml = await waiting.text();
    assert.match(waitingHtml, /<h1 class="sr-only" id="watch-title">Tea<\/h1>/, 'the page is there at once, and waits for the voice itself');

    const page = await fetch(`${local}/r/${id}`);
    const html = await page.text();
    assert.equal(page.status, 200);
    assert.equal(page.headers.get('content-security-policy'), SITE_POLICY, "a reel's page loads only the service's own files");
    assert.equal(page.headers.get('cache-control'), 'no-store');
    assert.match(html, /<title>Pixel Reel<\/title>/);
    assert.match(html, new RegExp(`<div class="wrap watch-in" id="watch" data-watch="${id}" data-state="ready" data-named data-here="off" data-mic="off">`), 'the player on the page asks the service for this reel, and the page says it is made, so it keeps no room for the words of one still being made');
    assert.match(waitingHtml, /id="watch" data-watch="[A-Za-z0-9_-]{22}" data-state="(writing|queued|recording)"/, 'which one still being made does');
    assert.match(html, new RegExp(`<meta property="og:image" content="https://reels\\.example/r/${id}/card\\.png">`), 'a link sent in a message shows the reel\'s own picture');
    assert.match(html, /<meta property="og:image:alt" content="Tea: a pixel reel\. Press Play\.">/);
    // and its MP4, made with the voice, which reels.idle() waited for: an app that plays a video in a link's preview plays the reel there
    assert.match(html, new RegExp(`<meta property="og:type" content="video\\.other">\\n[\\s\\S]*<meta property="og:image:alt" [^>]+>\\n<meta property="og:video" content="https://reels\\.example/r/${id}/video\\.mp4">\\n<meta property="og:video:secure_url" content="https://reels\\.example/r/${id}/video\\.mp4">\\n<meta property="og:video:type" content="video/mp4">\\n<meta property="og:video:width" content="1280">\\n<meta property="og:video:height" content="1080">\\n<meta name="twitter:card"`));
    assert.doesNotMatch(waitingHtml, /og:video/, 'never before it is made: an app keeps the first preview it draws');
    assert.match(waitingHtml, /<meta property="og:type" content="website">/);
    // our storyteller, not Peter, a name nobody who is sent a reel has met (flow round, 15 Dec 2026)
    assert.match(html, /<meta property="og:description" content="A short cartoon with voice and captions\. Free, and no need to sign in\.">/);
    const card = await fetch(`${local}/r/${id}/card.png`);
    assert.equal(card.status, 200);
    assert.equal(card.headers.get('content-type'), 'image/png');
    assert.equal(card.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(await card.text(), 'picture of Tea');
    assert.match(html, new RegExp(`<link rel="canonical" href="https://reels\\.example/r/${id}">`));
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.doesNotMatch(html, /Boil the kettle|Boil it\./, 'the page names the reel, but holds none of its words');
    assert.match(html, /<h2 id="own-title">Want one of your own\?<\/h2>/, 'whoever is sent a reel can find out what made it');
    const audio = await fetch(`${local}/r/${id}/audio/clip0.mp3`, { headers: { range: 'bytes=1-2' } });
    assert.equal(audio.status, 206);
    assert.equal(await audio.text(), 'D3');

    const video = await client.callTool({ name: 'get_reel_video', arguments: { id } });   // made with the voice, which reels.idle() waited for
    assert.equal(video.structuredContent.video, `https://reels.example/r/${id}/video.mp4`);
    assert.equal(await (await fetch(`${local}/r/${id}/video.mp4`)).text(), 'video of Tea');

    // having its link is enough to watch it, never to delete it: only the key it was made with will do
    const { key } = made.structuredContent;
    assert.match(key, /^[\w-]{32}$/);
    assert.match(words(made), new RegExp(`\\(reel id ${id}; its delete key, for delete_reel, is ${key}; kept until whoever made it deletes it, and only people with the link can watch\\.\\)$`));
    for (const wrong of [undefined, '', 'x'.repeat(32)]) {
      const refused = await client.callTool({ name: 'delete_reel', arguments: { id, key: wrong } });
      assert.equal(refused.isError, true);
      assert.match(words(refused), /^Only whoever made "Tea" can delete it, with the key make_reel gave them, and that is not it\. It has not been deleted\. The key is only in the chat where the reel was made, .* Your reels .* hello@pixelreel\.pro\.$/);
    }
    assert.equal((await fetch(`${local}/r/${id}`)).status, 200, 'and it is still there');
    assert.match(words(await client.callTool({ name: 'delete_reel', arguments: { id, key } })), /^Deleted\./);
    assert.equal((await fetch(`${local}/r/${id}`)).status, 404);
    assert.equal((await fetch(`${local}/r/${id}/card.png`)).status, 404, 'its picture goes with it');
    assert.equal((await client.callTool({ name: 'get_reel', arguments: { id } })).isError, true);
    await client.close();
  });

  it('gives each of the site\'s own reels a page to send, with its own picture for a message', async () => {
    const page = await fetch(`${local}/watch/gas-meter`);
    const html = await page.text();
    assert.equal(page.status, 200);
    assert.equal(page.headers.get('content-security-policy'), SITE_POLICY);
    assert.match(html, /<title>How to read your gas meter: a short cartoon - Pixel Reel<\/title>/);
    assert.match(html, /<meta property="og:image" content="https:\/\/reels\.example\/watch\/gas-meter\/card\.png">/);
    assert.equal((await fetch(`${local}/watch/gas-meter`, { headers: { 'if-none-match': page.headers.get('etag') } })).status, 304);
    const card = await fetch(`${local}/watch/gas-meter/card.png`);
    assert.equal(card.status, 200);
    assert.equal(card.headers.get('content-type'), 'image/png');
    assert.equal(await card.text(), 'picture of How to read your gas meter');
    for (const path of ['/watch/site-what', '/watch/nothing', '/watch/gas-meter/x', '/watch/gas-meter/card.png/', '/watch/../service']) {
      assert.equal((await fetch(`${local}${path}`)).status, 404, `${path} is not a page`);
    }
    const slashed = await fetch(`${local}/watch/gas-meter/`);
    assert.deepEqual([slashed.status, new URL(slashed.url).pathname], [200, '/watch/gas-meter'], 'typed with a slash on the end, it is sent to the page that was meant');
  });

  it('shows the card every reel can share when a reel\'s own picture cannot be drawn', async () => {
    const plain = new Reels({ store: freshStore(), record: () => new Promise(() => {}), video: fakeVideo, picture: async () => { throw new Error('no canvas'); } });
    const other = createService({ reels: plain, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    try {
      const { id } = await plain.create(tea);
      const card = await fetch(`http://127.0.0.1:${other.address().port}/r/${id}/card.png`, { redirect: 'manual' });
      assert.equal(card.status, 302);
      assert.equal(card.headers.get('location'), '/site/art/reel-card.png');
      assert.ok(staticFile('/site/art/reel-card.png'), 'which is there to be shown');
      const ours = await fetch(`http://127.0.0.1:${other.address().port}/watch/volcano/card.png`, { redirect: 'manual' });
      assert.equal(ours.status, 302);
      assert.equal(ours.headers.get('location'), '/site/art/share.png', 'and the site\'s own card for one of its own reels');
      assert.ok(staticFile('/site/art/share.png'));
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('gives Claude every problem in a reel at once, as a tool error to fix', async () => {
    const client = await connect();
    const result = await client.callTool({ name: 'make_reel', arguments: { ...tea, scenes: [{ title: 'A', picture: { type: 'icons', items: [] } }] } });
    assert.equal(result.isError, true);
    assert.match(words(result), /^This reel has problems\. Fix them all, then call make_reel again:\n- scene 1: needs a caption\n- scene 1: picture\.items must be/);
    // a slip in a drawing is sent back the same way, and costs none of the caller's reels
    const slipped = await client.callTool({ name: 'make_reel', arguments: { ...tea, scenes: [{ ...tea.scenes[0], picture: { type: 'sprite', rows: ['.kk.', 'k yyk', '.kk.'] } }] } });
    assert.equal(slipped.isError, true);
    assert.match(words(slipped), /^This reel has problems\. Fix them all, then call make_reel again:\n- scene 1: picture\.rows must all be the same length, or the drawing breaks where one is not: rows\[1\] has 5, where the others have 4\./);
    await client.close();
  });

  it('takes a reel that does not say its format, as there is only the one here', async () => {
    const client = await connect();
    const { format, ...bare } = tea;
    assert.deepEqual((await client.listTools()).tools.find((t) => t.name === 'make_reel').inputSchema.required, ['title', 'scenes']);
    const made = await client.callTool({ name: 'make_reel', arguments: bare });
    assert.equal(made.isError, undefined);
    assert.equal((await reels.reel(made.structuredContent.id)).format, format);
    const wrong = await client.callTool({ name: 'make_reel', arguments: { ...tea, format: 'pixelreel/9' } });
    assert.match(words(wrong), /format: this player reads "pixelreel\/1", not "pixelreel\/9"/, 'but one that names another format is told so');
    await reels.idle();
    await client.close();
  });

  it('takes a reel sent whole under "reel", as Claude sends it before it has seen the schema', async () => {
    const client = await connect();
    // as a JSON string (what a real session sent, 5 Dec 2026), and as an object, with the fields beside it kept
    const asText = await client.callTool({ name: 'make_reel', arguments: { reel: JSON.stringify(tea) } });
    assert.equal(asText.isError, undefined, words(asText));
    assert.deepEqual((await reels.reel(asText.structuredContent.id)).scenes, tea.scenes);
    const asObject = await client.callTool({ name: 'make_reel', arguments: { reel: tea, language: 'english' } });
    assert.equal(asObject.isError, undefined, words(asObject));
    assert.equal((await reels.reel(asObject.structuredContent.id)).title, tea.title);
    // a "reel" that is not one is still sent back, saying what a reel has
    const broken = await client.callTool({ name: 'make_reel', arguments: { reel: '{"title": "Tea"' } });
    assert.equal(broken.isError, true);
    assert.match(words(broken), /reel: a reel has format, title/);
    await reels.idle();
    await client.close();
  });

  it('gives Claude the scenes of one of the site\'s own examples to start from, and the chat\'s player plays it', async () => {
    const client = await connect();
    const got = await client.callTool({ name: 'get_reel', arguments: { id: 'https://reels.example/watch/volcano' } });
    assert.equal(got.isError, undefined, words(got));
    assert.match(words(got), /^"How a volcano works" is one of Pixel Reel's own examples, at https:\/\/reels\.example\/watch\/volcano\. It cannot be changed, but its scenes can start a new reel: send them to make_reel with your changes \(without "improves"\):\n\{/);
    assert.equal(got.structuredContent.example, 'volcano', 'by which the player in the chat finds it');
    assert.equal(got.structuredContent.reel.scenes.length, JSON.parse(readFileSync(new URL('../reels/volcano/reel.json', import.meta.url), 'utf8')).scenes.length);
    assert.equal((await client.callTool({ name: 'get_reel', arguments: { id: '(https://reels.example/watch/volcano).' } })).structuredContent.example, 'volcano', 'as it stands in a sentence');
    assert.equal((await client.callTool({ name: 'get_reel', arguments: { id: 'https://reels.example/watch/nothing-here' } })).isError, true, 'a page that is not an example is no reel');
    const video = await client.callTool({ name: 'get_reel_video', arguments: { id: 'https://reels.example/watch/volcano' } });
    assert.equal(video.isError, true);
    assert.equal(words(video), '"How a volcano works" is one of Pixel Reel\'s own examples, at https://reels.example/watch/volcano, and it has no video. For one, make a reel from its scenes (get_reel gives them), then ask for that reel\'s video.', 'not "there is no reel with the id https://..."');
    const deleted = await client.callTool({ name: 'delete_reel', arguments: { id: 'https://reels.example/watch/volcano', key: 'anything' } });
    assert.equal(deleted.isError, true);
    assert.equal(words(deleted), '"How a volcano works" is one of Pixel Reel\'s own examples, at https://reels.example/watch/volcano. It is part of the website, so it cannot be deleted.');

    const play = await fetch(`${local}/watch/volcano/play.json`);
    assert.equal(play.headers.get('access-control-allow-origin'), '*', 'read from the chat\'s frame');
    const state = await play.json();
    assert.equal(state.state, 'ready');
    assert.equal(state.watch, 'https://reels.example/watch/volcano');
    assert.ok(state.clips.length && state.clips.every((c) => c.file.startsWith('https://reels.example/reels/volcano/audio/')), 'its recordings, where the site serves them');
    assert.equal((await fetch(`${local}/watch/nothing-here/play.json`)).status, 404);
    await reels.idle();
    await client.close();
  });

  it('gives Claude the words of a lasting page to start from, where its link "may have been deleted"', async () => {
    const client = await connect(), name = 'why-does-popcorn-pop', { question, scenes } = lastingOf(name);
    const got = await client.callTool({ name: 'get_reel', arguments: { id: `https://reels.example/watch/${name}` } });
    assert.equal(got.isError, undefined, words(got));
    assert.ok(words(got).startsWith(`"${question}" is one of Pixel Reel's own examples, at https://reels.example/watch/${name}. It cannot be changed, but its scenes can start a new reel: send them to make_reel with your changes (without "improves"), and with a picture you choose for each scene that has none here, as its own was drawn for it alone:`), words(got).slice(0, 400));
    assert.deepEqual([got.structuredContent.example, got.structuredContent.reel.title, got.structuredContent.reel.scenes], [name, question, scenes]);
    const made = await client.callTool({ name: 'make_reel', arguments: got.structuredContent.reel });
    assert.equal(made.isError, undefined, words(made));
    for (const tool of ['get_reel_video', 'delete_reel']) assert.match(words(await client.callTool({ name: tool, arguments: { id: `https://reels.example/watch/${name}`, ...(tool === 'delete_reel' ? { key: 'anything' } : {}) } })), /^"Why does popcorn pop\?" is one of Pixel Reel's own examples/);
    await reels.idle();
    await client.close();
  });

  it('gives Claude the words Pixel Reel\'s own page plays, where there is a till: not that it is free', async () => {
    const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
    const said = async (till) => {
      const server = createMcpServer({ reels, baseUrl: 'https://reels.example', till }), client = new Client({ name: 'test', version: '1' }), [ours, theirs] = InMemoryTransport.createLinkedPair();
      await Promise.all([server.connect(ours), client.connect(theirs)]);
      const got = await client.callTool({ name: 'get_reel', arguments: { id: 'https://reels.example/watch/pixel-reel' } });
      await client.close();
      return got.structuredContent.reel.scenes.map(({ say }) => say).join(' ');
    };
    const own = (name) => JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8')).scenes.map(({ say }) => say).join(' ');
    assert.deepEqual([await said(false), await said(true)], [own('pixel-reel'), own('pixel-reel-till')]);
  });

  it('is over with an answer once its tool is, though whoever asked has hung up: it was held for, and paid for, for twenty minutes', async () => {
    const work = [], slow = Object.create(reels, { status: { value: async (id) => { await new Promise((done) => { setTimeout(done, 300); }); return reels.status(id); } } });
    const awake = { on: true, during: (what, job) => job, client: (one) => one, answer: (req, res, answer) => { const one = { over: false }; work.push(one); return Promise.resolve(answer(req, res)).finally(() => { one.over = true; }); }, start() {}, stop() {} };
    const other = createService({ reels: slow, baseUrl: 'https://reels.example', limits, keepAwake: awake });
    await new Promise((ok) => { other.listen(0, '127.0.0.1', ok); });
    try {
      const ask = (signal) => fetch(`http://127.0.0.1:${other.address().port}/mcp`, { method: 'POST', signal, headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_reel', arguments: { id: 'AAAAAAAAAAAAAAAAAAAAAA' } } }) });
      assert.match(await (await ask()).text(), /There is no reel with the id/, 'whoever waits has it');
      await assert.rejects(ask(AbortSignal.timeout(100)), { name: 'TimeoutError' });
      for (let i = 0; i < 100 && !work.every(({ over }) => over); i++) await new Promise((done) => { setTimeout(done, 50); });
      assert.deepEqual(work, [{ over: true }, { over: true }]);
      // and one sent in a list, whatever comes beside it
      const list = [{ jsonrpc: '2.0', id: 2, method: 'tools/list' }, { jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 2 } }];
      const res = await fetch(`http://127.0.0.1:${other.address().port}/mcp`, { method: 'POST', signal: AbortSignal.timeout(5000), headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(list) });
      assert.match(await res.text(), /"name":"get_reel"/);
      assert.ok(work.every(({ over }) => over));
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('makes a reel of every example as it gives it to Claude, with every picture in it: six of them were plain cards, as only an example had them (24 Dec 2026)', async () => {
    const store = freshStore(), bank = createBank(), mine = new Reels({ store, record: fakeRecord, video: fakeVideo, picture: fakePicture, bank: keptBank(store, bank), maxQueue: 100 });
    const other = createService({ reels: mine, baseUrl: 'https://reels.example', limits });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const client = new Client({ name: 'test', version: '1' });
    try {
      await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${other.address().port}/mcp`)));
      for (const name of WATCH) {
        const got = await client.callTool({ name: 'get_reel', arguments: { id: `https://reels.example/watch/${name}` } });
        assert.equal(got.structuredContent.reel.drawings, undefined, 'the pictures it carries are not what Claude writes');
        assert.ok(JSON.stringify(got.structuredContent.reel).length < 30_000, `${name}: no more than anybody would write, though each scene is drawn whole, as the hard ones are`);
        const made = await client.callTool({ name: 'make_reel', arguments: got.structuredContent.reel });
        assert.equal(made.isError, undefined, `${name}: ${words(made)}`);
        const { drawings = {} } = await mine.written(made.structuredContent.id), own = JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8')).drawings ?? {};
        for (const [drawn, { rows }] of Object.entries(drawings)) assert.notDeepEqual(rows, STAND_IN.rows, `${name}: ${drawn} has a picture, not a plain card`);
        const said = JSON.stringify(got.structuredContent.reel.scenes);
        for (const drawn of Object.keys(own).filter((one) => said.includes(`:"${one}"`) && !bank.find(one) && !bank.findPlace(one))) assert.deepEqual(drawings[drawn]?.rows, own[drawn].rows, `${name}: ${drawn} is the example's own`);
      }
      await mine.idle();
    } finally {
      await client.close();
      other.close();
      other.closeAllConnections();
    }
  });

  it('answers five requests sent as one list, each of them, and no more than five', async () => {
    const ask = (n) => fetch(`${local}/mcp`, {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify(Array.from({ length: n }, (_, id) => ({ jsonrpc: '2.0', id, method: 'tools/list', params: {} })))
    });
    const five = await ask(5), six = await ask(6);
    assert.deepEqual([five.status, (await five.json()).map(({ id }) => id).sort()], [200, [0, 1, 2, 3, 4]]);
    assert.deepEqual([six.status, (await six.json()).error.message], [400, 'Send at most 5 requests at once.']);
  });

  it('makes no more for one caller than its limit, however they are asked for: thirty at one moment were all made (24 Dec 2026)', async () => {
    const mine = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, picture: fakePicture, maxQueue: 100 }), limit = new RateLimit({ perHour: 10, perDay: 300 });
    const other = createService({ reels: mine, baseUrl: 'https://reels.example', limits: { reels: limit, videos: new RateLimit({ perHour: 10, perDay: 300 }) } });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    try {
      const ask = async (scenes, i) => { const res = await fetch(`http://127.0.0.1:${other.address().port}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: i, method: 'tools/call', params: { name: 'make_reel', arguments: { ...tea, title: `Tea ${i}`, scenes } } }) }); return !(await res.text()).includes('"isError":true'); };
      assert.deepEqual(await Promise.all([1, 2, 3].map((i) => ask([], i))), [false, false, false], 'one sent back to be fixed does not count');
      const made = await Promise.all(Array.from({ length: 30 }, (_, i) => ask(tea.scenes, i)));
      assert.equal(made.filter(Boolean).length, 10);
      await mine.idle();
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('looks for the pictures of so many reels it then sends back, and past that asks for a reel that is right before it looks', async () => {
    const looks = [], matcher = async (asked) => { looks.push(asked); return { pairs: new Map([['old-lady', 'person'], ['flying-bee', 'bee']]), cents: 0.01 }; };
    const picture = { name: 'bee', says: 'a bee', words: ['honeybee'], rows: ['..WW....', '.WWWkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'], colours: { W: '#dff3ff' } }, store = freshStore();
    const bees = (things) => ({ format: 'pixelreel/1', title: 'Bees', scenes: [{ say: 'The bee is busy today.', title: 'A bee', caption: 'A bee at work.', picture: { type: 'stage', place: 'park', things, moves: [{ do: 'pulse', on: things[0].id, cue: 'bee' }] } }] });
    const reels = new Reels({ store, record: fakeRecord, video: fakeVideo, bank: keptBank(store, createBank([picture])), matcher }), counts = () => new RateLimit({ perHour: 100, perDay: 100 }), limits = { reels: counts(), videos: counts(), looks: new RateLimit({ perHour: 2, perDay: 100 }) };
    const other = createService({ reels, baseUrl: 'https://reels.example', limits, log: () => {} });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const client = new Client({ name: 'test', version: '1' });
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${other.address().port}/mcp`)));
    const make = async (things, more = {}) => { const before = looks.length, { isError, content } = await client.callTool({ name: 'make_reel', arguments: { ...bees(things), ...more } }); return [isError ? content[0].text : 'made', looks.length - before]; };
    const lady = { id: 'a', is: 'old-lady', spot: 'left', wears: 'winter-coat' }, flying = { id: 'b', is: 'flying-bee', spot: 'right' }, twice = { ...flying, id: 'a', spot: 'left' };
    try {
      assert.deepEqual(await make([lady, flying]), ['made', 1], 'nobody has a picture under that name until it is looked for, and a plain card wears no coat');
      assert.equal(limits.looks.made(), 0, 'and a reel that is made uses up none');
      const [narrator, first] = await make([lady, flying], { narrator: 'Nobody' });
      assert.match(narrator, /narrator: the narrators here are/);
      assert.equal(first, 0, 'who is to read it can be said without a look');
      for (let i = 0; i < 2; i++) { const [said, looked] = await make([lady, twice]); assert.match(said, /This reel has problems/); assert.equal(looked, 1); }
      const [said, looked] = await make([lady, twice]);
      assert.match(said, /This reel has problems/);
      assert.match(said, /cannot look for new names just now, so "is" has to be a name from reel_format/, 'and says why a good one may be');
      assert.equal(looked, 0, 'the third is sent back without one');
      assert.deepEqual(await make([{ id: 'k', is: 'kettle', spot: 'left' }, flying]), ['made', 1], 'and one that is right is looked for as ever');
    } finally {
      await client.close();
      other.close();
      other.closeAllConnections();
      await reels.idle();
    }
  });

  it('lets Claude change a reel it made, keeping the lines it leaves alone', async () => {
    const mine = new Reels({ store: freshStore(), record: thriftyRecord(), video: fakeVideo, picture: fakePicture });
    const other = createService({ reels: mine, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const client = new Client({ name: 'test', version: '1' });
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${other.address().port}/mcp`)));
    try {
      const make = (await client.listTools()).tools.find((t) => t.name === 'make_reel');
      assert.match(make.inputSchema.properties.improves.description, /^To change a reel: the id of that reel, or its link\./);
      assert.match(make.description, /send the whole reel again with "improves" set to its id/);
      assert.ok(make.description.length < 2000);
      const first = await client.callTool({ name: 'make_reel', arguments: tea });
      await mine.idle();
      const second = await client.callTool({ name: 'make_reel', arguments: { ...tea, title: 'Tea, again', improves: first.structuredContent.id } });
      assert.equal(second.isError, undefined, 'improves is not taken for part of the reel');
      assert.equal(second.structuredContent.kept, 2);
      assert.match(words(second), /\n2 of its lines keep their recordings from the earlier reel, so it will be ready sooner\.\nThe earlier reel, "Tea", is still at its own link, https:\/\/reels\.example\/r\/[\w-]{22}\. delete_reel removes it/);
      await mine.idle();
      assert.equal((await mine.reel(second.structuredContent.id)).improves, undefined, 'and is not kept in it');
      assert.doesNotMatch(words(await client.callTool({ name: 'get_reel', arguments: { id: second.structuredContent.id } })), /keep their recordings/, 'once it is ready there is no more to say about it');
      // every line of it said another way: a private letter's first reel was still up when Claude said the letter's reel was gone (24 Dec 2026)
      const simpler = await client.callTool({ name: 'make_reel', arguments: { ...tea, scenes: tea.scenes.map((scene) => ({ ...scene, say: `Now, ${scene.say}` })), improves: `https://reels.example/r/${first.structuredContent.id}.` } });
      assert.equal(simpler.structuredContent.kept, undefined);
      assert.match(words(simpler), /\nThe earlier reel, "Tea", is still at its own link/);
      assert.equal(JSON.stringify({ ...simpler.structuredContent, message: '' }).includes(first.structuredContent.id), false);
      await mine.idle();
      // and it is said again as that one is deleted, to whoever has its key and nobody else, until the first has gone too
      const link = await client.callTool({ name: 'get_reel', arguments: { id: simpler.structuredContent.id } }), page = await (await fetch(`http://127.0.0.1:${other.address().port}/r/${simpler.structuredContent.id}/play.json`)).text();
      for (const told of [JSON.stringify(link), page]) assert.equal(told.includes(first.structuredContent.id), false, 'a link never tells which reel it was made from');
      const gone = async ({ id, key }) => words(await client.callTool({ name: 'delete_reel', arguments: { id, key } }));
      assert.match(await gone(simpler.structuredContent), new RegExp(`^Deleted\\. .*\\nThe earlier reel, "Tea", is still at its own link, https://reels\\.example/r/${first.structuredContent.id}\\.`));
      assert.match(await gone(first.structuredContent), /no longer work\. Pixel Reel's last spare copy of it, its recordings and its video goes 7 days later\.$/);
      assert.match(await gone(second.structuredContent), /goes 7 days later\.$/, 'the first has gone, so there is nothing more to say');
      const lost = await client.callTool({ name: 'make_reel', arguments: { ...tea, improves: 'no-such-reel' } });
      assert.doesNotMatch(words(lost), /The earlier reel/);
      assert.equal(lost.isError, undefined, 'an earlier reel that has gone does not stop the new one');
      assert.equal(lost.structuredContent.kept, undefined);
      await mine.idle();
      await client.close();
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('offers other languages to Claude only where Peter can read them', async () => {
    const client = await connect();
    const make = (await client.listTools()).tools.find((t) => t.name === 'make_reel');
    assert.equal(make.inputSchema.properties.language, undefined, 'none is switched on here, so none is offered');
    assert.match(words(await client.callTool({ name: 'reel_format', arguments: {} })), /- Peter reads English only\. If the person asked in another language, write the reel in English, and tell the person so in their own language\./);
    const refused = await client.callTool({ name: 'make_reel', arguments: { ...tea, language: 'french' } });
    assert.equal(refused.isError, true);
    assert.match(words(refused), /language: Peter reads English here, not "french"/);
    await client.close();

    const asked = [];
    const mine = new Reels({ store: freshStore(), video: fakeVideo, picture: fakePicture, languages: ['french', 'german'], record: async (dir, log, onLine, options) => { asked.push(options.language); await fakeRecord(dir); } });
    const other = createService({ reels: mine, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const speaking = new Client({ name: 'test', version: '1' });
    await speaking.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${other.address().port}/mcp`)));
    try {
      const tool = (await speaking.listTools()).tools.find((t) => t.name === 'make_reel');
      assert.deepEqual(tool.inputSchema.properties.language.enum, ['english', 'french', 'german']);
      assert.match(words(await speaking.callTool({ name: 'reel_format', arguments: {} })), /- Peter can also read French, German\. For a reel in one of those, write every word of it in that language/);
      const made = await speaking.callTool({ name: 'make_reel', arguments: { ...tea, title: 'Le thé', language: 'french' } });
      assert.equal(made.isError, undefined);
      assert.match(words(made), /^"Le thé" is made \(2 scenes, about 0:10, in French\)/);
      assert.equal(made.structuredContent.language, 'french');
      await mine.idle();
      assert.deepEqual(asked, ['french']);
      assert.equal((await mine.reel(made.structuredContent.id)).language, undefined, 'the language is the service\'s to know, not part of the reel');
      // its page says its title is French, for a screen reader; and play.json says so, for the rest of its words
      const local = `http://127.0.0.1:${other.address().port}`;
      assert.match(await (await fetch(`${local}/r/${made.structuredContent.id}`)).text(), /<h1 class="sr-only" id="watch-title" lang="fr">Le thé<\/h1>/);
      assert.equal((await (await fetch(`${local}/r/${made.structuredContent.id}/play.json`)).json()).language, 'french');
      assert.equal((await speaking.callTool({ name: 'make_reel', arguments: { ...tea, language: 'english' } })).structuredContent.language, undefined);
      // the language's code, as Claude often writes it, is taken for its name
      for (const code of ['de', 'de-DE', 'German']) assert.equal((await speaking.callTool({ name: 'make_reel', arguments: { ...tea, language: code } })).structuredContent.language, 'german', code);
      assert.equal((await speaking.callTool({ name: 'make_reel', arguments: { ...tea, language: 'en' } })).structuredContent.language, undefined);
      assert.match(words(await speaking.callTool({ name: 'make_reel', arguments: { ...tea, language: 'es' } })), /language: Peter reads English, French, German here, not "spanish"/, 'one not read here is still turned away');
      await mine.idle();
      await speaking.close();
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('offers a choice of narrator to Claude only where there is one', async () => {
    const client = await connect();
    assert.equal((await client.listTools()).tools.find((t) => t.name === 'make_reel').inputSchema.properties.narrator, undefined);
    assert.doesNotMatch(words(await client.callTool({ name: 'reel_format', arguments: {} })), /different voice/);
    // past one accent, whose is whose, for somebody who asks for an American
    assert.match(formatGuide([], ['imogen', 'hugh', 'harper', 'hamish'], { usual: 'imogen' }), /they can have Hugh, Peter \(British\); Harper \(American\); Hamish \(Scottish\): set "narrator"\./);
    const make = toolList([], ['imogen', 'hugh', 'harper'], { usual: 'imogen' }).find((tool) => tool.name === 'make_reel');
    assert.match(make.inputSchema.properties.narrator.description, / By accent: British: imogen, peter, hugh; American: harper\.$/);
    await client.close();

    const mine = new Reels({ store: freshStore(), video: fakeVideo, picture: fakePicture, narrators: ['anna', 'stuart'], record: () => new Promise(() => {}) });
    const other = createService({ reels: mine, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const at = `http://127.0.0.1:${other.address().port}`;
    const choosing = new Client({ name: 'test', version: '1' });
    await choosing.connect(new StreamableHTTPClientTransport(new URL(`${at}/mcp`)));
    try {
      const tool = (await choosing.listTools()).tools.find((t) => t.name === 'make_reel');
      assert.deepEqual(tool.inputSchema.properties.narrator.enum, ['peter', 'anna', 'stuart']);
      assert.match(words(await choosing.callTool({ name: 'reel_format', arguments: {} })),
        /- The narrator is Peter\. If the person asks for a different voice, they can have Anna, Stuart: set "narrator"\. Do not offer the choice unless they ask about the voice\./);
      const made = await choosing.callTool({ name: 'make_reel', arguments: { ...tea, narrator: 'anna' } });
      assert.equal(made.isError, undefined);
      assert.match(words(made), /and Anna's voice is being added now/);
      assert.equal(made.structuredContent.narrator, 'anna');
      assert.equal((await (await fetch(`${at}/r/${made.structuredContent.id}/play.json`)).json()).narrator, 'Anna', 'the player is told who is reading');
      // a name as Claude writes it, with its capital, is the same narrator
      assert.equal((await choosing.callTool({ name: 'make_reel', arguments: { ...tea, narrator: ' Stuart ' } })).structuredContent.narrator, 'stuart');
      assert.equal((await choosing.callTool({ name: 'make_reel', arguments: { ...tea, narrator: 'Peter' } })).structuredContent.narrator, undefined);
      const refused = await choosing.callTool({ name: 'make_reel', arguments: { ...tea, narrator: 'paul' } });
      assert.match(words(refused), /narrator: the narrators here are Peter, Anna, Stuart, not "paul"/);
      await choosing.close();
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('takes a reel by its link as well as its id, and gives its scenes, so it can be changed from another chat', async () => {
    const id = 'AbCdEfGhIjKlMnOpQrStUv';
    for (const given of [id, `https://reels.example/r/${id}`, `  https://pixelreel.pro/r/${id}/video.mp4 `, `http://localhost:8787/r/${id}?x=1`, `/r/${id}#top`]) {
      assert.equal(reelId(given), id, given);
    }
    // as it stands in a sentence: a reel that was there "may have been deleted" (24 Dec 2026)
    for (const given of [`https://reels.example/r/${id}.`, `(https://reels.example/r/${id})`, `<https://reels.example/r/${id}>`, `"https://reels.example/r/${id}",`, `${id}.`]) assert.equal(reelId(given), id, given);
    assert.equal(reelId(`https://reels.example/r/${id}x`), `https://reels.example/r/${id}x`, 'something that only looks like a link is left as it is, to be found not to be a reel');
    assert.equal(reelId(undefined), '');

    const mine = new Reels({ store: freshStore(), record: thriftyRecord(), video: fakeVideo, picture: fakePicture });
    const other = createService({ reels: mine, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const client = new Client({ name: 'test', version: '1' });
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${other.address().port}/mcp`)));
    try {
      const first = (await client.callTool({ name: 'make_reel', arguments: tea })).structuredContent;
      await mine.idle();
      assert.equal((await mine.reel(first.id)).scenes[1].picture.start, 0.6, 'the kept reel has its pictures timed');

      // another chat: all there is to go on is the link
      const got = await client.callTool({ name: 'get_reel', arguments: { id: first.watch } });
      assert.equal(got.isError, undefined);
      assert.deepEqual(got.structuredContent.reel, tea, 'its scenes come back as they were written, without the timings the service gave them');
      assert.match(words(got), new RegExp(`\\nTo change it, send these scenes to make_reel with your changes and "improves": "${first.id}":\\n\\{"format":"pixelreel/1","title":"Tea"`));
      assert.equal(got.structuredContent.message, words(got));

      const changed = { ...got.structuredContent.reel, scenes: [got.structuredContent.reel.scenes[0], { title: 'Cup', caption: 'Pour it out.' }] };
      const second = await client.callTool({ name: 'make_reel', arguments: { ...changed, improves: first.watch } });
      assert.equal(second.structuredContent.kept, 1, 'and the change keeps the line that was left alone, found by the link');
      await mine.idle();

      assert.match(words(await client.callTool({ name: 'get_reel_video', arguments: { id: `${first.watch}/video.mp4` } })), /is ready: https:/);
      await mine.idle();
      assert.equal(got.structuredContent.key, undefined, 'a reel\'s delete key is given once, when it is made, and never again');
      assert.doesNotMatch(words(got), new RegExp(first.key));
      assert.match(words(await client.callTool({ name: 'delete_reel', arguments: { id: first.watch, key: first.key } })), /^Deleted\./);
      const gone = await client.callTool({ name: 'get_reel', arguments: { id: first.watch } });
      assert.equal(gone.isError, true);
      assert.match(words(gone), new RegExp(`^There is no reel with the id "${first.id}"`));

      const writing = await mine.begin('Being written');
      const early = await client.callTool({ name: 'get_reel', arguments: { id: writing.id } });
      assert.equal(early.structuredContent.reel, undefined, 'a reel with no scenes yet has none to give');

      // one made on the website, asked after by whoever was sent its link: what it says, never what was typed for it, nor the link of
      // the reel it was made from, nor what the service notes of it for itself (real-life F34 and F35, 24 Dec 2026)
      const bed = await mine.begin('Dry nights', { notes: ['why does Bea wet the bed?'], from: { what: 'question' }, cannot: 'logo', made: { way: 'website', place: 'GB' } });
      const trip = await mine.begin('Packing for a trip', { follows: bed.id, sameMaker: true, notes: ['can Bea go?'], from: { what: 'question' }, cannot: 'logo', made: { way: 'website', place: 'GB' } });
      await mine.write(trip.id, { ...tea, title: 'Packing for a trip', topic: 'family', general: false, reach: 'uk' }, { careful: () => true });
      await mine.idle();
      const sent = await client.callTool({ name: 'get_reel', arguments: { id: trip.id } });
      assert.deepEqual(Object.keys(sent.structuredContent).sort(), ['created', 'id', 'message', 'reel', 'scenes', 'seconds', 'state', 'title', 'topic', 'video', 'watch']);
      assert.doesNotMatch(JSON.stringify(sent), new RegExp(`${bed.id}|Dry nights|Bea|logo`));
      await mine.fail(bed.id, 'Claude will not say why Bea wets the bed.', { plain: false });
      const failed = await client.callTool({ name: 'get_reel', arguments: { id: bed.id } });
      assert.doesNotMatch(JSON.stringify(failed), /Bea|wets/);
      assert.match(words(failed), /could not be made\. Claude could not make a reel about that\. Try something else\.$/m);
      await client.close();
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('offers a player to show inside the chat, allowed to reach only the service', async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    for (const name of ['make_reel', 'get_reel']) assert.equal(tools.find((t) => t.name === name)._meta.ui.resourceUri, 'ui://pixelreel/player.html');
    const { resources } = await client.listResources();
    assert.deepEqual(resources.map((r) => [r.uri, r.mimeType]), [['ui://pixelreel/player.html', 'text/html;profile=mcp-app']]);
    const [player] = (await client.readResource({ uri: 'ui://pixelreel/player.html' })).contents;
    assert.equal(player.mimeType, 'text/html;profile=mcp-app');
    assert.deepEqual(player._meta.ui.csp, { connectDomains: ['https://reels.example'], resourceDomains: ['https://reels.example'] });
    assert.match(player.text, /<body class="embed app" data-service="https:\/\/reels\.example">/);
    assert.match(player.text, /function startPixelreel\(\) \{/);
    assert.match(player.text, /'ui\/initialize'/);
    assert.doesNotMatch(player.text, /id="reel-data"/, 'the reel arrives later, from the tool result');
    assert.match(player.text, /body\[data-opens="title"\] \.bigplay, body\[data-opens="card"\] \.bigplay \{ top: 72%; \}/, "the big Play button sits under a title's words, not on them");
    assert.match(player.text, /\.bigplay \{[^}]*width: max-content; max-width: calc\(100% - 16px\); \}/, 'and is as wide as its words, so "Play again" stays on one line on a phone');
    assert.match(player.text, /document\.body\.dataset\.opens = reel\.opens;/);
    await assert.rejects(client.readResource({ uri: 'ui://pixelreel/other.html' }));
    await client.close();
  });

  it('offers ready-made things to ask for, in the words a person would use', async () => {
    const client = await connect();
    const { prompts } = await client.listPrompts();
    assert.deepEqual(prompts.map((p) => [p.name, p.title]), [
      ['reel_about', 'A reel about...'], ['reel_of_a_letter', 'A reel of a letter or bill'],
      ['reel_of_a_document', 'A reel of a document or web page'], ['reel_of_this_chat', 'A reel of this chat']
    ]);
    for (const p of prompts) assert.ok(p.description && !('words' in p), `${p.name} says what it is for`);
    assert.deepEqual(prompts[0].arguments, [{ name: 'about', description: 'What you want explained, in a few words.', required: true }]);

    const text = async (name, args) => {
      const { messages } = await client.getPrompt({ name, arguments: args });
      assert.deepEqual(messages.map((m) => [m.role, m.content.type]), [['user', 'text']]);
      return messages[0].content.text;
    };
    assert.equal(await text('reel_about', { about: '  how a mortgage\n works ' }), 'Make me a pixel reel about this: how a mortgage works');
    assert.equal((await text('reel_about', { about: 'x'.repeat(5000) })).length, 'Make me a pixel reel about this: '.length + 5000, 'whole, however long: it goes to their own Claude, and costs nothing here');
    await assert.rejects(client.getPrompt({ name: 'reel_about', arguments: {} }), /needs about/);
    const letter = await text('reel_of_a_letter');
    assert.match(letter, /what I have to do, if anything; by when; what happens if I do not/);
    assert.match(letter, /Leave out names, addresses, and account or reference numbers/);
    assert.match(letter, /If I have not given you one yet, ask me for it/);
    assert.match(await text('reel_of_a_document', { link: 'https://example.com/a' }), /^Make me a pixel reel of the web page at https:\/\/example\.com\/a\. If you cannot read it/);
    assert.match(await text('reel_of_a_document'), /^Make me a pixel reel of the document I have given you in this chat\./);
    assert.match(await text('reel_of_this_chat'), /what we worked out, what was decided, and what happens next/);
    await assert.rejects(client.getPrompt({ name: 'nothing' }), /There is no prompt called nothing/);

    const guide = words(await client.callTool({ name: 'reel_format', arguments: {} }));
    assert.match(guide, /What to put in, by what you are given:\n- A question, or how something works: [^\n]+\n- A letter, bill or form: who it is from/, 'the same advice is in the guide, for someone who asks in their own words');
    await client.close();
  });

  it('offers the voice and the language on every ready-made prompt, where there is a choice', async () => {
    const offered = { narrators: ['anna', 'stuart'], languages: ['french'] };
    const about = promptList(offered).find((p) => p.name === 'reel_about');
    assert.deepEqual(about.arguments.map((a) => [a.name, a.required]), [['about', true], ['voice', false], ['language', false]]);
    assert.equal(about.arguments[1].description, 'Who reads it aloud: Peter, Anna or Stuart. Leave it empty for Peter.');
    assert.equal(about.arguments[2].description, 'The language to make it in: English or French. Leave it empty for English.');
    for (const prompt of promptList(offered)) assert.deepEqual(prompt.arguments.slice(-2).map((a) => a.name), ['voice', 'language'], prompt.name);
    const text = (name, given, on = offered) => promptMessages(name, given, on).messages[0].content.text;
    assert.equal(text('reel_about', { about: 'how tides work', voice: ' Anna ', language: 'French' }), 'Make me a pixel reel about this: how tides work\nHave it read by Anna. Make it in French.');
    assert.equal(text('reel_about', { about: 'how tides work' }), 'Make me a pixel reel about this: how tides work', 'left empty, nothing is said of either');
    assert.match(text('reel_of_this_chat', { voice: 'Stuart' }), /can watch\.\nHave it read by Stuart\.$/);
    assert.equal(text('reel_about', { about: 'x', voice: 'v'.repeat(500) }).length, 'Make me a pixel reel about this: x\nHave it read by .'.length + 40, 'what is typed is kept short');
    assert.equal(text('reel_about', { about: 'x', voice: 'Anna', language: 'French' }, {}), 'Make me a pixel reel about this: x', 'where there is no choice, none is passed on');
    assert.deepEqual(promptList({ narrators: ['anna'] })[0].arguments.map((a) => a.name), ['about', 'voice']);
    assert.deepEqual(promptList()[0].arguments.map((a) => a.name), ['about']);

    // over the connector, a service with narrators and languages offers them
    const mine = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, picture: fakePicture, narrators: ['anna'], languages: ['french'] });
    const other = createService({ reels: mine, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const client = new Client({ name: 'test', version: '1' });
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${other.address().port}/mcp`)));
    try {
      const letter = (await client.listPrompts()).prompts.find((p) => p.name === 'reel_of_a_letter');
      assert.deepEqual(letter.arguments.map((a) => a.name), ['voice', 'language']);
      const { messages } = await client.getPrompt({ name: 'reel_of_a_letter', arguments: { voice: 'Anna' } });
      assert.match(messages[0].content.text, /do not guess\.\nHave it read by Anna\.$/);
      await client.close();
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('gives the player its own words in every language a reel can be in', async () => {
    const languages = ['english', 'french', 'german', 'spanish', 'italian', 'portuguese', 'dutch'];
    for (const table of [WORDS, APP_WORDS]) {
      assert.deepEqual(Object.keys(table), languages);
      for (const language of languages) {
        assert.deepEqual(Object.keys(table[language]), Object.keys(table.english), `${language} has every word English has`);
        for (const [key, words] of Object.entries(table[language])) {
          assert.ok(typeof words === 'string' && words.trim() === words && words.length > 1, `${language}.${key}`);
          assert.deepEqual(words.match(/\{\w+\}/g) ?? [], table.english[key].match(/\{\w+\}/g) ?? [], `${language}.${key} names the same things to fill in`);
        }
      }
    }
    assert.equal(WORDS.english.intro, INTRO, 'English is word for word what the player has always said');
    assert.equal(WORDS.english.quiet, QUIET_INTRO);
    for (const language of languages) {
      const { play, pause, replay, soundOn, soundOff } = WORDS[language];
      assert.equal(new Set([play, pause, replay]).size, 3, `${language}: the Play button's three words are told apart by what they say`);
      assert.notEqual(soundOn, soundOff);
    }
    assert.deepEqual(Object.keys(LANG_CODES), languages, 'and a code for each, for the page and the browser\'s voice');
    assert.equal(wordsFor('french').back, 'Retour');
    assert.equal(wordsFor('klingon'), WORDS.english, 'a language it has no words for gets English');
    assert.equal(wordsFor(undefined), WORDS.english);
    assert.equal(filled(WORDS.german.scene, { n: 2, of: 6 }), 'Szene 2 von 6');
    assert.equal(filled('{who} and {nobody}', { who: 'Anna' }), 'Anna and {nobody}');

    // the page in the chat carries its own words, and is told which language a reel is in
    const page = playerHtml('https://reels.example');
    assert.match(page, /window\.pixelreelAppWords = \{"english":\{"recording":"Adding the voice"/);
    assert.match(page, /"french":\{"recording":"Ajout de la voix"/);
    assert.match(page, /window\.pixelreelLangCodes = \{"english":"en","french":"fr"/, 'and the code of each language, which it tells a screen reader');
    assert.match(page, /if \(code\) document\.documentElement\.lang = code;/);
    assert.match(page, /const language = reel\.language \?\? document\.body\.dataset\.language, words = wordsFor\(language\);/, 'a reel that names its own language comes first');
    const speaking = new Reels({ store: freshStore(), record: () => new Promise(() => {}), video: fakeVideo, picture: fakePicture, languages: ['french'] });
    const other = createService({ reels: speaking, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    try {
      const french = await speaking.create(tea, { language: 'french' }), english = await speaking.create(tea);
      const at = `http://127.0.0.1:${other.address().port}`;
      assert.equal((await (await fetch(`${at}/r/${french.id}/play.json`)).json()).language, 'french');
      assert.equal((await (await fetch(`${at}/r/${english.id}/play.json`)).json()).language, undefined, 'English is not named');
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('tells whoever is waiting how many lines are recorded so far', async () => {
    let carryOn;
    const slow = new Reels({
      store: freshStore(), video: fakeVideo, picture: fakePicture,
      record: async (dir, _log, onLine) => { onLine(1, 2); await new Promise((ok) => { carryOn = ok; }); await fakeRecord(dir); }
    });
    const other = createService({ reels: slow, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const at = `http://127.0.0.1:${other.address().port}`;
    try {
      const client = new Client({ name: 'test', version: '1' });
      await client.connect(new StreamableHTTPClientTransport(new URL(`${at}/mcp`)));
      const { id } = (await client.callTool({ name: 'make_reel', arguments: tea })).structuredContent;
      let play;
      do { play = await (await fetch(`${at}/r/${id}/play.json`)).json(); } while (!play.lines);
      assert.deepEqual([play.state, play.recorded, play.lines], ['recording', 1, 2]);
      assert.match(words(await client.callTool({ name: 'get_reel', arguments: { id } })), /and its voice is being added now \(1 of 2 lines done\)/);
      carryOn();
      await slow.idle();
      const ready = await (await fetch(`${at}/r/${id}/play.json`)).json();
      assert.deepEqual([ready.state, ready.recorded, ready.lines], ['ready', undefined, undefined]);
      await client.close();
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('lets a player start before the last line is recorded, with what there is so far', async () => {
    const { record, letGo } = steppedRecord(6);
    const slow = new Reels({ store: freshStore(), record, video: fakeVideo, picture: fakePicture });
    const other = createService({ reels: slow, baseUrl: 'https://reels.example' });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const at = `http://127.0.0.1:${other.address().port}`;
    const play = async (id) => (await fetch(`${at}/r/${id}/play.json`)).json();
    try {
      const { id } = await slow.create(tea);
      assert.deepEqual(Object.keys(await play(id)).filter((k) => ['reel', 'clips', 'guesses', 'playable'].includes(k)), [], 'nothing to play before the first line');
      await letGo();
      let early;
      do { early = await play(id); } while (!early.clips || !early.recorded);
      assert.deepEqual([early.state, early.recorded, early.lines, early.clips.length], ['recording', 1, 2, 1]);
      assert.equal(typeof early.playable, 'boolean');
      assert.equal(early.reel.title, 'Tea');
      assert.deepEqual(early.guesses.map((g) => g.text), ['Pour it.']);
      assert.match(early.clips[0].file, new RegExp(`^https://reels\\.example/r/${id}/audio/[0-9a-f]{16}\\.mp3$`));
      const heard = await fetch(early.clips[0].file.replace('https://reels.example', at));
      assert.equal(await heard.text(), 'said: Boil the kettle.', 'the first line can be played while the second is recorded');
      for (let i = 0; i < 2; i++) await letGo();
      await slow.idle();
      const ready = await play(id);
      assert.deepEqual([ready.state, ready.clips.length, ready.playable, ready.guesses], ['ready', 2, undefined, undefined]);
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('writes a line in the log when a page had no recording to play, by the scene\'s number, and nothing for anything else', async () => {
    const log = [], mine = new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, picture: fakePicture });
    const limits = { unheard: new RateLimit({ perHour: 3, perDay: 100 }) };
    const other = createService({ reels: mine, baseUrl: 'https://reels.example', limits, log: (line) => log.push(line) });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    try {
      const { id } = await mine.create(tea);
      await mine.idle();
      const tell = async (body, of = id) => (await fetch(`http://127.0.0.1:${other.address().port}/r/${of}/unheard`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })).status;
      const lines = () => log.filter((line) => line.startsWith('unheard:'));
      for (const wrong of ['', 'null', '{', 'x'.repeat(5000), { scene: 1 }, { scene: 1, how: 'constructor' }, { scene: 1, how: 'asked' }, { scene: '1', how: 'device' }, { scene: 0, how: 'device' }]) assert.equal(await tell(wrong), 204);
      assert.deepEqual(lines(), []);
      await tell({ scene: 2, how: 'device', words: 'Pour it.' });
      await tell({ scene: 1, how: 'unsaid' });
      await tell({ scene: 3, how: 'found' });   // it has two
      assert.deepEqual(lines(), [`unheard: ${id} scene 2 of 2 was read in the device's own voice`, `unheard: ${id} scene 1 of 2 went unsaid, with its words on the screen: its recording could not be had`]);
      await tell({ scene: 1, how: 'found' });
      assert.equal(lines().length, 2, 'no more than the hour allows');
    } finally {
      other.close();
      other.closeAllConnections();
    }
  });

  it('starts the player in the chat as soon as it may, and hands it the later lines as they come', async () => {
    const bridge = readFileSync(new URL('../service/app-bridge.js', import.meta.url), 'utf8');
    assert.match(bridge, /state\.playable && state\.reel && state\.clips/, 'it starts when the service says a player would stay behind the recorder');
    assert.match(bridge, /if \(started\) hand\(state\.clips, false, \[\], state\.reel\); else play\(state\);/, 'and when the last line is in, says there are no more to wait for');
    assert.match(bridge, /window\.pixelreelClips = \{ clips, more, guesses, reel \};/, 'each time with the reel as it is by then, as its words may have been put right');
    const page = playerHtml('https://reels.example');
    assert.match(page, /document\.addEventListener\('pixelreel:clips', takeClips\);/, 'which the player takes');
    assert.match(page, /expecting: \(scene\) => coming && !clipNow\(scene\)/, 'waiting for a line that is on its way, rather than reading it in another voice');
  });

  it('shows the count in the player in the chat, and does not say a new reel is waiting when it is not', async () => {
    const bridge = readFileSync(new URL('../service/app-bridge.js', import.meta.url), 'utf8');
    // as the voice being added to the reel, by nobody: "Peter has read", a name nobody had met, was in every language, and
    // "our storyteller has read" a person reading into a microphone there and then (flow rounds, 15 and 16 Dec 2026)
    assert.match(bridge, /if \(state\.lines\) return \[t\('recording'\), t\('read', \{ done: state\.recorded, of: state\.lines \}\)\];/);
    assert.equal(APP_WORDS.english.recording, 'Adding the voice');
    assert.equal(APP_WORDS.english.read, 'Voice: {done} of {of} lines. The reel plays here in a moment.');
    for (const [language, said] of Object.entries(APP_WORDS)) {
      assert.doesNotMatch(`${said.recording} ${said.read}`, /\{who\}|Peter|storyteller/i, `${language}: nobody is named reading it`);
    }
    assert.match(bridge, /waiting\(\{ state: 'recording' \}\)/, 'a reel just made is shown as being recorded until the service says otherwise');
    assert.match(bridge, /className: 'lines'/, 'with a square for each line');
    assert.match(bridge, /if \(heading \+ words\[0\] !== announced\)/, 'and says each thing that happens once to a screen reader, not every line');
    assert.match(playerHtml('https://reels.example'), /id="cap-live" aria-live="polite"/, 'through the part of the page that is read aloud');
    assert.match(playerHtml('https://reels.example'), /\.lines i\.on \{ background: var\(--gold\); \}/, 'which the page knows how to draw');
  });

  it('tells the player in the chat when a reel is ready, from any origin', async () => {
    const { id } = await reels.create(tea);
    const early = await fetch(`${local}/r/${id}/play.json`);
    assert.equal(early.headers.get('access-control-allow-origin'), '*');
    assert.match((await early.json()).state, /queued|recording/);
    await reels.idle();
    const ready = await (await fetch(`${local}/r/${id}/play.json`)).json();
    assert.equal(ready.state, 'ready');
    assert.equal(ready.watch, `https://reels.example/r/${id}`);
    assert.deepEqual(ready.reel, await reels.reel(id), 'the reel as it is kept, its pictures timed to the voice');
    assert.equal(ready.reel.scenes[1].picture.start, 0.6);
    assert.deepEqual(ready.clips.map((c) => c.file), [`https://reels.example/r/${id}/audio/clip0.mp3`, `https://reels.example/r/${id}/audio/clip1.mp3`]);
    assert.equal('expires' in ready, false, 'it names no day it goes: it is kept until whoever made it deletes it');
    assert.equal(ready.video, `https://reels.example/r/${id}/video.mp4`, 'its video is made with the voice');
    assert.equal(ready.videoState, undefined);
    const gone = await fetch(`${local}/r/${newId()}/play.json`);
    assert.equal(gone.status, 404);
    assert.deepEqual(await gone.json(), { state: 'gone' });
  });

  it('makes the video of a reel made before videos came with the voice, when its page asks, and says how it is getting on', async () => {
    let open;
    const gate = new Promise((ok) => { open = ok; });
    const older = new Reels({ store: freshStore(), record: fakeRecord, video: async (dir, out, progress) => { progress(0.45); await gate; await fakeVideo(dir, out); }, videoAfterVoice: false });
    const videos = new RateLimit({ perHour: 1, perDay: 10 });
    const service = createService({ reels: older, baseUrl: 'https://reels.example', limits: { reels: videos, videos } });
    await new Promise((ok) => service.listen(0, '127.0.0.1', ok));
    try {
      const at = `http://127.0.0.1:${service.address().port}`, origin = 'https://reels.example';
      const ask = (id, from = origin) => fetch(`${at}/r/${id}/video`, { method: 'POST', headers: { origin: from } });
      const { id } = await older.create(tea);
      assert.equal((await ask(id)).status, 409, 'not before the voice is made');
      await older.idle();
      const play = async () => (await fetch(`${at}/r/${id}/play.json`)).json();
      assert.equal((await play()).videoState, 'none');
      assert.equal((await ask(id, 'https://elsewhere.example')).status, 403, 'only the website\'s own page may ask');
      const asked = await ask(id);
      assert.equal(asked.status, 200);
      assert.deepEqual(await asked.json(), { videoState: 'queued' });
      for (let i = 0; i < 50 && (await play()).videoPart !== 0.4; i++) await new Promise((ok) => setTimeout(ok, 10));
      assert.deepEqual([(await play()).videoState, (await play()).videoPart], ['making', 0.4], 'how much is drawn, a tenth at a time');
      assert.deepEqual(await (await ask(id)).json(), { videoState: 'making' }, 'asked again, it is made once, and counted once');
      open();
      await older.idle();
      assert.equal((await play()).video, `https://reels.example/r/${id}/video.mp4`);
      assert.deepEqual(await (await ask(id)).json(), { video: `https://reels.example/r/${id}/video.mp4` });
      const other = (await older.create(tea)).id;
      await older.idle();
      const refused = await ask(other);
      assert.equal(refused.status, 429, 'a new one counts against the caller, as one asked for through Claude does');
      assert.match((await refused.json()).error, /^No more videos for now\./);
      assert.equal((await ask(newId())).status, 404);
    } finally {
      open();
      service.close();
      service.closeAllConnections();
    }
  });

  it('stops a caller who asks for too many, as a tool error Claude can pass on', async () => {
    limits.reels = new RateLimit({ perHour: 1, perDay: 100 });
    const asking = (from) => {
      const client = new Client({ name: 'test', version: '1' });
      return client.connect(new StreamableHTTPClientTransport(new URL(`${local}/mcp`), { requestInit: { headers: { 'x-forwarded-for': from } } })).then(() => client);
    };
    const one = await asking('203.0.113.7'), two = await asking('198.51.100.9');
    assert.equal((await one.callTool({ name: 'make_reel', arguments: tea })).isError, undefined);
    const again = await one.callTool({ name: 'make_reel', arguments: tea });
    assert.equal(again.isError, true);
    assert.match(words(again), /^No more reels for now\. That is 1 in the last hour from here\. Try again in 60 minutes\.$/);
    assert.equal((await two.callTool({ name: 'make_reel', arguments: tea })).isError, undefined, 'each caller has their own hour');
    await Promise.all([one.close(), two.close()]);
    limits.reels = new RateLimit({ perHour: 1000, perDay: 1000 });
    await reels.idle();
  });

  it('does not count a reel sent back to be fixed against the caller', async () => {
    limits.reels = new RateLimit({ perHour: 1, perDay: 100 });
    const client = await connect();
    const wrong = await client.callTool({ name: 'make_reel', arguments: { ...tea, scenes: [] } });
    assert.equal(wrong.isError, true);
    assert.match(words(wrong), /^This reel has problems/);
    assert.equal((await client.callTool({ name: 'make_reel', arguments: tea })).isError, undefined, 'the try that failed used nothing up');
    assert.match(words(await client.callTool({ name: 'make_reel', arguments: tea })), /^No more reels for now\./);
    await client.close();
    limits.reels = new RateLimit({ perHour: 1000, perDay: 1000 });
    await reels.idle();
  });

  it('takes a caller to be who the proxy in front saw, not who the caller says they are', async () => {
    const said = [];
    const req = (forwarded) => ({ headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded }, socket: { remoteAddress: '10.0.0.1' } });
    assert.equal(callerOf(req('203.0.113.7'), 1), '203.0.113.7');
    assert.equal(callerOf(req('1.2.3.4, 203.0.113.7'), 1), '203.0.113.7', 'an address the caller wrote in front is not believed');
    assert.equal(callerOf(req('1.2.3.4, 203.0.113.7, 198.51.100.1'), 2), '203.0.113.7', 'two proxies in front: the second from the end');
    assert.equal(callerOf(req('203.0.113.7'), 2), '203.0.113.7', 'fewer than expected: the first there is');
    assert.equal(callerOf(req('1.2.3.4'), 0), '10.0.0.1', 'no proxy trusted: the connection itself');
    assert.equal(callerOf(req(undefined), 1), '10.0.0.1');

    // over HTTP: someone who writes a new address in front each time is still one caller
    const strict = { reels: new RateLimit({ perHour: 1, perDay: 100 }), videos: new RateLimit({ perHour: 100, perDay: 100 }) };
    const other = createService({ reels, baseUrl: 'https://reels.example', limits: strict, trustProxy: 1, log: (line) => said.push(line) });
    await new Promise((ok) => other.listen(0, '127.0.0.1', ok));
    const asking = async (forwarded) => {
      const client = new Client({ name: 'test', version: '1' });
      await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${other.address().port}/mcp`), { requestInit: { headers: { 'x-forwarded-for': forwarded } } }));
      return client;
    };
    try {
      const one = await asking('9.9.9.9, 203.0.113.7'), two = await asking('8.8.8.8, 203.0.113.7');
      assert.equal((await one.callTool({ name: 'make_reel', arguments: tea })).isError, undefined);
      assert.match(words(await two.callTool({ name: 'make_reel', arguments: tea })), /^No more reels for now\. That is 1 in the last hour from here\./);
      await Promise.all([one.close(), two.close()]);
      assert.deepEqual(said.filter((line) => line.startsWith('callers:')), [
        'callers: X-Forwarded-For came with 2 addresses, but PIXELREEL_TRUST_PROXY is 1. If 2 proxies are in front, set it to 2, or callers are told apart wrongly'
      ], 'it says once how many addresses arrive, and never what they are');
      const plain = await asking('203.0.113.7');
      await plain.close();
      assert.equal(said.filter((line) => line.startsWith('callers:')).at(-1), 'callers: X-Forwarded-For came with 1 address, as PIXELREEL_TRUST_PROXY=1 expects');
    } finally {
      other.close();
      other.closeAllConnections();
      await reels.idle();
    }
  });

  it("keeps a reel's title as words, whatever is in it", async () => {
    const { id } = await reels.create({ ...tea, title: 'Tea & <b>cake</b> "now"' });
    await reels.idle();
    const html = await (await fetch(`${local}/r/${id}`)).text();
    assert.match(html, /<h1 class="sr-only" id="watch-title">Tea &amp; &lt;b&gt;cake&lt;\/b&gt; &quot;now&quot;<\/h1>/);
    assert.match(html, /<title>Pixel Reel<\/title>/);   // and none of it in the tab or the history, whatever it is
    assert.doesNotMatch(html, /<b>cake/);
  });

  it('says so, on its own page, when a reel is not there', async () => {
    const res = await fetch(`${local}/r/${newId()}`);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.match(await res.text(), /<h1 id="lost-title">No reel here<\/h1>/);
    // a link that was meant for a reel but is not the shape of one is told the same, not "Nothing here"
    for (const path of ['/r/abc', '/r/', '/r', `/r/${newId()}x`, `/R/${newId().slice(1)}`]) {
      const lost = await fetch(`${local}${path}`);
      assert.equal(lost.status, 404, path);
      assert.equal(lost.headers.get('x-robots-tag'), 'noindex, nofollow', path);
      assert.match(await lost.text(), /<h1 id="lost-title">No reel here<\/h1>\s*<p class="lead"><span class="whole">Wrong link, or it was deleted\.<\/span> <span class="whole">Ask whoever sent it\.<\/span><\/p>/, path);
    }
    assert.match(await (await fetch(`${local}/nothing-like-this`)).text(), /<title>Nothing here - Pixel Reel<\/title>/, 'anything else is still just not there');
  });

  it('sends an address that is nearly right to the one that was meant', async () => {
    const { id } = await reels.create(tea);
    await reels.idle();
    const to = async (path) => {
      const res = await fetch(`${local}${path}`, { redirect: 'manual' });
      return [res.status, res.headers.get('location')];
    };
    // a reel's link copied with what came after it in a sentence, or typed with a slash on the end
    for (const tail of ['.', ',', ')', ').', '!', '%20', '%22', '/', '_', '...']) assert.deepEqual(await to(`/r/${id}${tail}`), [302, `/r/${id}`], tail);
    assert.deepEqual(await to(`/R/${id}`), [302, `/r/${id}`]);
    assert.deepEqual(await to(`/r/${id}.?from=a-letter`), [302, `/r/${id}?from=a-letter`], 'what was asked with it goes too');
    const played = await fetch(`${local}/r/${id}.`);
    assert.deepEqual([played.status, new URL(played.url).pathname], [200, `/r/${id}`], 'and the reel is there to watch');
    // a page typed with a capital, with a slash or a full stop on the end, or as a file
    for (const [typed, meant] of [['/Claude', '/claude'], ['/claude/', '/claude'], ['/APP', '/app'], ['/press.', '/press'], ['/privacy.html', '/privacy'],
      ['/index.html', '/'], ['/watch/Volcano/', '/watch/volcano'], ['/Add', '/add'], ['/add/', '/add']]) {
      assert.deepEqual(await to(typed), [302, meant], typed);
    }
    const sent = await fetch(`${local}/Claude`, { redirect: 'manual' });
    assert.deepEqual([sent.headers.get('cache-control'), sent.headers.get('x-robots-tag')], ['no-store', 'noindex, nofollow'], 'the answer is not kept, or listed');
    // and one joined up with a slash too many, which was read as another site's address: "//" was an error, and "//how" the home page
    for (const [typed, meant] of [['//', '/'], ['//how', '/how'], [`//r/${id}?from=a-letter`, `/r/${id}?from=a-letter`], ['///claude', '/claude'], ['//elsewhere.example', '/elsewhere.example'], ['/\\\\elsewhere.example', '/elsewhere.example']]) {
      const sent = await new Promise((done, failed) => { request({ host: '127.0.0.1', port: new URL(local).port, path: typed }, (res) => { res.resume(); done([res.statusCode, res.headers.location]); }).on('error', failed).end(); });
      assert.deepEqual(sent, [302, meant], `${typed}: and only ever to this site`);
    }
    // nothing is guessed at: these are still not there
    for (const path of ['/claud', '/claude/x', '/added', '/watch/nope/', `/r/${id}x`, `/r/${id}/play.json.`]) assert.equal((await to(path))[0], 404, path);
    // a link the right shape for a reel that is not there is tidied all the same, and then says so
    const lost = await fetch(`${local}/r/${newId()}.`);
    assert.equal(lost.status, 404);
    assert.match(await lost.text(), /<h1 id="lost-title">No reel here<\/h1>/);
    // and only someone reading is sent on
    assert.notEqual((await fetch(`${local}/Claude`, { method: 'POST', redirect: 'manual' })).status, 302);
    assert.notEqual((await fetch(`${local}/r/${id}.`, { method: 'DELETE', redirect: 'manual' })).status, 302);
    assert.equal((await fetch(`${local}/r/${id}`)).status, 200, 'which deletes nothing');
  });

  it('answers odd requests plainly, and serves nothing it should not', async () => {
    assert.equal((await fetch(`${local}/mcp`)).status, 405);
    // opened in a browser, the connector's address leads to the page that says what to do with it
    const opened = await fetch(`${local}/mcp`, { headers: { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }, redirect: 'manual' });
    assert.equal(opened.status, 302);
    assert.equal(opened.headers.get('location'), '/claude');
    assert.equal((await fetch(`${local}/mcp`, { headers: { accept: 'text/event-stream' } })).status, 405, 'a client asking for a stream is answered as before');
    assert.equal((await fetch(`${local}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{oops' })).status, 400);
    assert.equal((await fetch(`${local}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'x'.repeat(MAX_BODY + 1) })).status, 413);
    assert.equal((await fetch(`${local}/r/${newId()}`)).status, 404);
    assert.equal((await fetch(`${local}/r/../../package.json`)).status, 404);
    const { id } = await reels.create(tea);
    await reels.idle();
    for (const bad of ['audio/manifest.json', 'reel.json', 'status.json', 'audio/..%2Freel.json', 'audio/clip0.wav']) {
      assert.equal((await fetch(`${local}/r/${id}/${bad}`)).status, 404, bad);
    }
    assert.equal(await (await fetch(`${local}/health`)).text(), 'ok');
    // which commit it was made from, for the live check after a deploy: none from a checkout, which has no deployed.json
    const version = await fetch(`${local}/version`);
    assert.equal(version.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await version.json(), { commit: null });
  });

  it('serves the picture bank to its page in three goes: every name first, the words that find them, and a group\'s pictures as the page comes to it', async () => {
    const index = await fetch(`${local}/bank/names.json`);
    assert.equal(index.status, 200);
    assert.match(index.headers.get('content-type'), /^application\/json/);
    assert.equal(index.headers.get('x-robots-tag'), 'noindex, nofollow');
    const { drawn, groups } = await index.json();
    assert.ok(drawn > 0 && groups.length > 0);
    assert.equal(JSON.stringify(groups).includes('"rows"'), false, 'no picture in the names');
    const { group, names: [name] } = groups[0];
    const words = await fetch(`${local}/bank/words.json`);
    assert.equal(words.status, 200);
    assert.equal(typeof (await words.json()).words[name], 'string', 'the words that find each picture, by its name');
    const pictures = await fetch(`${local}/bank/${group}.json`);
    assert.equal(pictures.status, 200);
    const tag = pictures.headers.get('etag');
    const picture = (await pictures.json()).pictures[name];
    assert.ok(Array.isArray(picture.rows), 'and each group\'s pictures by name');
    assert.equal(typeof picture.says, 'string', 'with what each is, for the picture large');
    assert.equal((await fetch(`${local}/bank/${group}.json`, { headers: { 'if-none-match': tag } })).status, 304, 'once, for a browser that has them');
    assert.equal((await fetch(`${local}/bank/no-such-group.json`)).status, 404);
    assert.equal((await fetch(`${local}/bank/../package.json`)).status, 404);
  });

  it('serves its own pages, with the connector address filled in', async () => {
    for (const path of Object.keys(SITE_PAGES)) {
      const res = await fetch(`${local}${path}`);
      assert.equal(res.status, 200, path);
      assert.equal(res.headers.get('content-security-policy'), SITE_POLICY);
      const html = await res.text();
      assert.equal(html.match(/<h1[ >]/g)?.length, 1, `${path} has one main heading`);
      assert.doesNotMatch(html, /\{\{|<!--/, `${path} has no placeholders or notes left in it`);
      assert.match(html, /<meta name="robots" content="noindex, nofollow">/, `${path} asks not to be listed, until PIXELREEL_LISTED is set`);
    }
    const claude = await (await fetch(`${local}/claude`)).text();
    assert.match(claude, /<code class="address" id="address" translate="no">https:\/\/reels\.example<wbr>\/mcp<\/code>/);
    assert.ok(claude.includes('href="https://claude.ai/customize/connectors?modal=add-custom-connector&amp;connectorName=Pixel%20Reel&amp;connectorUrl=https%3A%2F%2Freels.example%2Fmcp"'), 'the big button opens Claude with the name and address filled in');
  });

  it('has a short address that goes straight to adding it in Claude', async () => {
    const res = await fetch(`${local}/add`, { redirect: 'manual' });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), 'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Pixel%20Reel&connectorUrl=https%3A%2F%2Freels.example%2Fmcp');
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal((await fetch(`${local}/added`, { redirect: 'manual' })).status, 404, 'only that address (one typed with a slash or a capital is sent to it)');
  });

  it('sends a page compressed, and not at all to a browser that has it', async () => {
    const plain = await fetch(`${local}/`, { headers: { 'accept-encoding': 'identity' } });
    const small = await fetch(`${local}/`, { headers: { 'accept-encoding': 'br' } });
    assert.equal(small.headers.get('content-encoding'), 'br');
    assert.equal(small.headers.get('vary'), 'accept-encoding');
    assert.equal(await small.text(), await plain.text(), 'fetch unpacks it to the same page');
    assert.ok(Number(small.headers.get('content-length')) < Number(plain.headers.get('content-length')) / 3);
    const again = await fetch(`${local}/`, { headers: { 'if-none-match': plain.headers.get('etag') } });
    assert.equal(again.status, 304);
  });

  it('answers an address it does not know with its own page, and 404', async () => {
    const res = await fetch(`${local}/no-such-page`);
    assert.equal(res.status, 404);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.match(await res.text(), /<h1 id="lost-title">There is no page here\.<\/h1>/);
  });

  it("sends the site's styles without their notes, and nothing else changed", () => {
    assert.equal(bareCss('a { color: red; }   /* a note */\n\n/* another,\n   over lines */\nb { margin: 0; }\n'), 'a { color: red; }\nb { margin: 0; }\n');
    assert.equal(bareCss('.a/* x */.b { }'), '.a .b { }', 'a note between two words leaves them two');
    assert.equal(bareCss('.a { content: "/* not a note */"; } .b::after { content: \'it\\\'s /* still */\'; }'), '.a { content: "/* not a note */"; } .b::after { content: \'it\\\'s /* still */\'; }', 'quoted words are left as they are');
    assert.equal(bareCss('a { b: c; } /* never closed'), 'a { b: c; }');
  });

  it("sends the site's scripts without their notes, each line where it was", () => {
    assert.equal(bareJs('const a = 1;   // one\n/** What it\n * does. */\nlet b;\n  // two\n'), 'const a = 1;\n\n\nlet b;\n\n');
    assert.equal(bareJs('return/* x */a'), 'return a', 'a note between two words leaves them two');
    assert.equal(bareJs('return /* over\nlines */ a'), 'return\n a', 'and between two lines, two');
    for (const kept of ["const a = '// not a note', b = \"it's /* still */\";", 'const at = /https?:\\/\\/[/*"]+/g.exec(b);', 'const half = (a + b) / 2, c = d[0] / e / 3;', 'x = y ? /a\\/\\/b/ : z;',
      'const s = `// ${a ? `/* ${{ b: "}" }.b} */   \n   \n` : c / 2} // ${d}`;', 'if (a) return /[/]/.test(b);', 'yield { clock: n++ / fps };   a--/2']) assert.equal(bareJs(kept), kept);
    assert.equal(bareJs('a(); // never ended'), 'a();');
    assert.equal(bareJs('a(); /* never closed'), 'a();');
  });

  // it reads for six seconds on a slow machine, and with no breath between the files a line the service had shut after five was still taken for open by the next ask
  it('sends every script it serves as the very same program, word for word', async () => {
    const linter = new Linter(), read = (js) => { linter.verify(js, []); return linter.getSourceCode().ast; }, said = ({ type, value, loc }) => `${loc.start.line} ${type} ${value}`;
    let all = 0;
    for (const folder of ['site/js', 'src']) for (const name of readdirSync(new URL(`../${folder}/`, import.meta.url)).filter((name) => name.endsWith('.js'))) {
      await new Promise(setImmediate);
      const file = staticFile(`/${folder}/${name}`), whole = readFileSync(new URL(`../${folder}/${name}`, import.meta.url), 'utf8'), sent = file.bytes.toString('utf8');
      const was = read(whole), is = read(sent);
      assert.deepEqual([is.tokens.map(said), is.comments.length], [was.tokens.map(said), 0], `${folder}/${name}: bareJs (service/static.mjs) took a / for the wrong thing`);
      all++;
    }
    assert.ok(all > 90, `${all} scripts`);
  });

  it('sends one of its own reels to the player inside a chat squeezed, and nothing again to whoever has it', async () => {
    const at = `${local}/watch/volcano/play.json`, packed = await fetch(at, { headers: { 'accept-encoding': 'br' } }), plain = await fetch(at, { headers: { 'accept-encoding': 'identity' } });
    assert.deepEqual([packed.headers.get('content-encoding'), plain.headers.get('content-encoding'), packed.headers.get('vary'), packed.headers.get('access-control-allow-origin')], ['br', null, 'accept-encoding', '*']);
    const whole = Number(plain.headers.get('content-length')), sent = Number(packed.headers.get('content-length'));
    assert.ok(sent < whole / 2, `${sent} of ${whole} bytes`);
    assert.deepEqual(await packed.json(), await plain.json());
    const again = await fetch(at, { headers: { 'if-none-match': packed.headers.get('etag') } });
    assert.deepEqual([again.status, await again.text()], [304, '']);
  });

  it("serves the site's files, and nothing else in the project", async () => {
    const css = await fetch(`${local}/site/css/site.css`, { headers: { 'accept-encoding': 'gzip' } });
    assert.equal(css.status, 200);
    assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');
    assert.equal(css.headers.get('content-encoding'), 'gzip');
    assert.equal(css.headers.get('cache-control'), 'no-cache');
    assert.equal((await fetch(`${local}/site/css/site.css`, { headers: { 'if-none-match': css.headers.get('etag') } })).status, 304);
    const styles = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), sent = await css.text();
    assert.equal(sent, bareCss(styles), 'the styles are sent without their notes');
    assert.ok(sent.length < styles.length * 0.7 && !sent.includes('/*'));
    for (const [path, type] of [['/site/js/main.js', 'text/javascript; charset=utf-8'], ['/src/kit.js', 'text/javascript; charset=utf-8'],
      ['/reels/pixel-reel/reel.json', 'application/json; charset=utf-8'], ['/reels/pixel-reel/audio/manifest.json', 'application/json; charset=utf-8'],
      ['/site/art/favicon.svg', 'image/svg+xml'], ['/favicon.ico', 'image/x-icon'], ['/site/art/site.webmanifest', 'application/manifest+json']]) {
      const res = await fetch(`${local}${path}`);
      assert.equal(res.status, 200, path);
      assert.equal(res.headers.get('content-type'), type, path);
    }
    const art = await fetch(`${local}/site/art/favicon.svg`);
    assert.equal(art.headers.get('cache-control'), 'public, max-age=86400', 'a picture is checked again after a day');
    const font = await fetch(`${local}/site/fonts/lexend.woff2`);
    assert.equal(font.headers.get('content-type'), 'font/woff2');
    assert.equal(font.headers.get('cache-control'), 'public, max-age=31536000, immutable', 'a font never changes under the same name');
    const { clips } = await (await fetch(`${local}/reels/pixel-reel/audio/manifest.json`)).json();
    const clip = await fetch(`${local}/reels/pixel-reel/audio/${clips[0].file}`, { headers: { range: 'bytes=0-9' } });
    assert.equal(clip.status, 206, 'a recording can be asked for a part at a time, to seek');
    assert.equal(clip.headers.get('content-type'), 'audio/mpeg');
    assert.equal((await clip.arrayBuffer()).byteLength, 10);
    for (const bad of ['/package.json', '/site/layout.html', '/site/pages/home.html', '/site/pages/privacy.md', '/reels/showreel/reel.js', '/service/main.mjs',
      '/src/../package.json', '/site/js/..%2F..%2Fpackage.json', '/site/css/', '/src/pixelreel.css', '/reels/pixel-reel/', '/.gitignore', '/site/art/.hidden.png']) {
      assert.equal((await fetch(`${local}${bad}`)).status, 404, bad);
    }
  });

  it('tells whoever takes nothing squeezed in a few words that nothing is there, and every browser with the whole page', async () => {
    for (const [path, words] of [['/no-such-page', 'There is no page here'], ['/wp-login.php', 'There is no page here'], ['/r/not-a-reel', 'No reel here']]) {
      const ask = async (coding) => { const res = await fetch(`${local}${path}`, { headers: { 'accept-encoding': coding } }); return { res, page: await res.text() }; };
      const [script, browser, older] = await Promise.all(['identity', 'gzip, deflate, br, zstd', 'gzip'].map(ask));
      for (const { res, page } of [script, browser, older]) { assert.equal(res.status, 404, path); assert.ok(page.includes(words), path); assert.equal(res.headers.get('vary'), 'accept-encoding', path); }
      assert.ok(script.page.length < 1_500, `${path}: ${script.page.length} letters`);
      assert.ok(browser.page.length > 20_000 && older.page.length === browser.page.length, path);
    }
    assert.ok((await (await fetch(`${local}/`, { headers: { 'accept-encoding': 'identity' } })).text()).length > 20_000, 'a page that is there is sent whole to anybody');
  });

  it('has every page ask for its scripts and styles by their version, kept for good, so that it never runs with those of another', async () => {
    // named the same from one version to the next, a new page ran an old script twice: the Your country key did nothing when
    // pressed (16 Dec 2026), and then the Sign in button (23 Dec 2026)
    const page = await (await fetch(`${local}/`)).text(), code = codeVersion(), files = /(?:href|src)="(\/[^"]+\.(?:js|css))"/g;
    assert.match(page, new RegExp(`<html lang="en-GB" data-code="${code}"`), 'and it says which it is of');
    const named = [...page.matchAll(files)].map(([, file]) => file).filter((file) => file !== '/bottle/bottle.js');
    for (const file of named) assert.ok(file.startsWith(`/v/${code}/`), file);
    for (const file of ['/site/js/boot.js', '/site/js/main.js', '/site/js/place.js', '/src/kit.js', '/site/css/site.css']) assert.ok(named.includes(`/v/${code}${file}`), `${file}: every one it runs is named ahead`);
    for (const path of named) {
      const res = await fetch(`${local}${path}`), plain = await fetch(`${local}${path.slice(`/v/${code}`.length)}`);
      assert.deepEqual([res.status, res.headers.get('cache-control')], [200, 'public, max-age=31536000, immutable'], path);
      assert.equal(await res.text(), await plain.text(), `${path}: and the same as at its plain address, which a page from before still asks for`);
    }
    const gone = `/v/${'x'.repeat(12)}`, boot = await fetch(`${local}${gone}/site/js/boot.js`);
    assert.deepEqual([boot.status, boot.headers.get('cache-control')], [200, 'no-store'], 'the first script of a page of a version that is gone');
    assert.match(await boot.text(), /^globalThis\.pixelreelGone = true;/, 'has it loaded anew');
    for (const file of ['/site/js/door.js', '/src/kit.js', '/site/css/site.css']) assert.equal((await fetch(`${local}${gone}${file}`)).status, 404, `${file}: never this version's in its place`);
    for (const bad of [`/v/${code}/site/art/logo.png`, `/v/${code}/site/pages/home.html`, `/v/${code}/package.json`, `/v/${code}/src/pixelreel.css`, `/v/${code}`]) assert.equal((await fetch(`${local}${bad}`)).status, 404, bad);
  });

  it('has a browser check every page, and what a reel is made of, with the service each time', async () => {
    for (const path of ['/', '/how', '/watch/gas-meter', '/site/js/main.js', '/site/css/site.css', '/sw.js', '/reels/pixel-reel/reel.json', '/reels/pixel-reel/audio/manifest.json']) {
      const res = await fetch(`${local}${path}`);
      assert.equal(res.headers.get('cache-control'), 'no-cache', path);
      assert.equal((await fetch(`${local}${path}`, { headers: { 'if-none-match': res.headers.get('etag') } })).status, 304, `${path}: and a browser that has it is only told so`);
    }
  });

  it('offers the narrators it has on How it works, each to hear and to choose, and none where it has only Peter', async () => {
    assert.doesNotMatch(await (await fetch(`${local}/how`)).text(), /id="voices"/);
    const voiced = createService({ reels: new Reels({ store: freshStore(), record: fakeRecord, video: fakeVideo, picture: fakePicture, narrators: ['anna', 'stuart'] }), baseUrl: 'https://reels.example' });
    await new Promise((ok) => voiced.listen(0, '127.0.0.1', ok));
    try {
      const page = await (await fetch(`http://127.0.0.1:${voiced.address().port}/how`)).text();
      assert.deepEqual([...page.matchAll(/name="narrator-british" value="([a-z]+)"/g)].map(([, value]) => value), ['peter', 'anna', 'stuart']);
      assert.match(page, /unless you choose Anna or Stuart\./);
    } finally {
      voiced.close();
    }
  });

  it('sends something shared from a phone on to the make-one box, without reading it', async () => {
    // the page's own service worker takes what is shared, on the phone: this is for when it was not there to
    const form = new FormData();
    form.set('text', 'my gas bill');
    form.set('file', new File(['x'.repeat(300_000)], 'bill.pdf', { type: 'application/pdf' }));
    const res = await fetch(`${local}/share`, { method: 'POST', body: form, redirect: 'manual' });
    assert.deepEqual([res.status, res.headers.get('location'), res.headers.get('cache-control')], [303, '/#make', 'no-store']);
    assert.equal((await fetch(`${local}/share`, { redirect: 'manual' })).status, 303, 'and the same for anyone who simply goes there');
  });

  it('sends a link to the old make page to the box on the home page, with what it asked for', async () => {
    // the box came back to the home page (11 December 2026): a link to /make, kept, printed or sent, still works
    const res = await fetch(`${local}/make`, { redirect: 'manual' });
    assert.deepEqual([res.status, res.headers.get('location'), res.headers.get('cache-control')], [301, '/#make', 'public, max-age=86400'], 'for a day, so it can change');
    assert.equal((await fetch(`${local}/make?shared`, { redirect: 'manual' })).headers.get('location'), '/?shared#make', 'what a phone shared, from a service worker that still sends it there');
    assert.equal((await fetch(`${local}/make`)).status, 200, 'and the box is there');
  });

  it('keeps search engines out, and never lets them near a reel', async () => {
    assert.equal(await (await fetch(`${local}/robots.txt`)).text(), robotsTxt('https://reels.example'));
    assert.equal((await fetch(`${local}/sitemap.xml`)).status, 404);
    const { id } = await reels.create(tea);
    await reels.idle();
    for (const path of [`/r/${id}`, `/r/${id}/play.json`, `/r/${id}/audio/clip0.mp3`, `/r/${newId()}`]) {
      assert.equal((await fetch(`${local}${path}`)).headers.get('x-robots-tag'), 'noindex, nofollow', path);
    }
  });

  it('lets search engines list the site, but still not the reels, once it is listed', async () => {
    const open = createService({ reels, baseUrl: 'https://reels.example', listed: true });
    await new Promise((ok) => open.listen(0, '127.0.0.1', ok));
    const at = `http://127.0.0.1:${open.address().port}`;
    try {
      assert.match(await (await fetch(`${at}/`)).text(), /<meta name="robots" content="index, follow">/);
      // an address with nothing there, and somebody's reel, say so themselves
      for (const path of ['/sign-in', '/no-such-page', '/watch/no-such-reel', `/r/${newId()}`]) {
        const res = await fetch(`${at}${path}`);
        assert.equal(res.status, 404, path);
        assert.match(await res.text(), /<meta name="robots" content="noindex, nofollow">/, path);
      }
      assert.equal(await (await fetch(`${at}/robots.txt`)).text(), robotsTxt('https://reels.example', true));
      const map = await (await fetch(`${at}/sitemap.xml`)).text();
      // every page but the one shown when there is no internet and Your reels, empty for whoever comes from a search: neither is any use to them
      for (const path of Object.keys(SITE_PAGES)) assert.equal(map.includes(`<loc>https://reels.example${path}</loc>`), !['/offline', '/yours'].includes(path), path);
    } finally {
      open.close();
    }
  });
});
