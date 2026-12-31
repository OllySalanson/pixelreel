// The lines Peter has read of the answers' films that are kept here (service/spoken.mjs, answers/voice), so that nobody who presses one waits for a line of it to be read.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { LOUD } from '../scripts/loudness.mjs';
import { easedBy } from '../scripts/pace.mjs';
import { clipFile } from '../scripts/voices.mjs';
import { LASTING, lastingOf } from '../service/lasting.mjs';
import { MENDS, mends } from '../service/mends.mjs';
import { NARRATORS, readerOf, Reels } from '../service/reels.mjs';
import { keyOf, Saved } from '../service/saved.mjs';
import { evener, evenly, spoken, spokenLines, WHOLE } from '../service/spoken.mjs';
import { DiskStore } from '../service/store.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-spoken-'));
after(() => rmSync(tmp, { recursive: true, force: true }));
const PETER = { engine: 'pocket', voice: 'peter_yearsley' }, IMOGEN = { engine: 'speechify', voice: NARRATORS.imogen.voice, model: 'simba-3.5' };
const again = 'after a line is put right: npm run voices answers/voice (docs/voices.md)';

describe('what Peter has read of the answers, kept with their drawings', () => {
  const { manifest, sound } = spoken(), folder = new URL('../answers/voice/audio/', import.meta.url);

  it('is every line of a film on the wall that was put right since it was recorded, so no release goes out with one to wait for', async () => {
    const has = new Set(manifest.clips.map(({ text }) => text)), said = new Set(MENDS.map(({ say }) => say).filter(Boolean));
    assert.deepEqual([...MENDS.map(({ say }) => say).filter(Boolean), ...spokenLines()].filter((line) => !has.has(line)), [], again);
    for (const name of LASTING) for (const { say } of lastingOf(name).scenes) assert.ok(has.has(say) || !(said.has(say) || WHOLE.includes(name)), `${name}: ${say}\n${again}`);
    for (const { text, file, seconds } of manifest.clips) {
      assert.ok(seconds / text.length > 0.035 && seconds / text.length < 0.12, `${text}: ${seconds} seconds is not how long that takes to say`);
      assert.ok((await sound(file))?.length > seconds * 3000, `${file}: ${text}`);
    }
  });

  it('is Peter, as loud as every narrator is now, and nothing that is said no more', () => {
    assert.equal(readerOf(manifest), 'peter');
    const mine = evenly(manifest), slow = manifest.clips.filter((clip) => !mine.includes(clip)), slowed = new URL('../slowed/', folder);
    assert.deepEqual(mine.filter(({ text, file }) => file !== clipFile(text, { ...manifest, pace: 'natural' })), []);
    assert.deepEqual([mine.length, readdirSync(folder).length], [spokenLines().length, spokenLines().length + 1], again);
    assert.deepEqual(mine.filter(({ text, seconds }) => easedBy(text, seconds) > 1.01), [], 'and none of them races');
    // those there is only a slowed recording of: ten, and never more, as whatever is read now is read at his own pace
    assert.deepEqual([slow.filter(({ text, file }) => file !== clipFile(text, manifest)), readdirSync(slowed).length], [[], slow.length + 1]);
    assert.ok(slow.length <= 10, `${slow.length} lines are only slowed`);
    const bytes = [folder, slowed].flatMap((at) => readdirSync(at).map((file) => statSync(new URL(file, at)).size)).reduce((sum, size) => sum + size, 0);
    assert.ok(bytes < 16_000_000, `${bytes} bytes go up with every release`);
  });

  it('is none of anything else', async () => {
    assert.equal(await sound('0000000000000000.mp3'), null);
    assert.equal(await sound('../reel.js'), null);
    const none = spoken(new URL('./nowhere/', import.meta.url));
    assert.deepEqual([none.manifest.clips, await none.sound('a.mp3')], [[], null]);
  });
});

describe('a film on the wall whose lines were put right', () => {
  const question = 'Why is the sky blue?', now = ['Sunlight is every colour at once.', 'Air scatters the blue about.', 'So blue comes from all over.'], was = now.with(1, 'Air soaks the blue up.');
  const film = (lines) => ({ format: 'pixelreel/1', title: 'Blue sky', scenes: lines.map((say, i) => ({ title: `Part ${i + 1}`, caption: 'Look up.', say, picture: { type: 'big', text: 'BLUE' } })) });
  const clips = (lines, who, loud) => lines.map((text) => ({ text, file: clipFile(text, { ...who, pace: loud === 'slowed' ? 'calm' : 'natural' }, ...(loud === 'quick' ? [LOUD, true, false] : loud ? [] : [null])), seconds: loud === 'quick' ? 1 : 3 }));

  /** The film kept as `own` read it, with what else has been `read` of it as it is now, and what Peter has read of it `here`. */
  async function onTheWall(name, { own = PETER, read = [], here = now.slice(1, 2), usual = 'imogen', as = was, loud: kept = false, reads = true, only = true } = {}) {
    const store = new DiskStore(join(tmp, name)), key = keyOf(question), at = `saved/${key}/1`, mended = mends([{ was: was[1], say: now[1] }]), mark = mended.mark(film(as)), said = [], recorded = [], louder = [];
    const put = async (to, lines, who, loud) => {
      const reel = film(lines), list = clips(lines, who, loud);
      await store.put(`${to}/reel.json`, JSON.stringify(reel));
      for (const { file, text } of list) await store.put(`${to}/audio/${file}`, `${who.voice}${loud ? '' : ', quiet'}: ${text}`);
      await store.put(`${to}/audio/manifest.json`, JSON.stringify({ ...who, clips: list }));
    };
    await put(at, as, own, kept);
    for (const who of read) { await put(`${at}${mark}.${readerOf(who)}`, now, who, reads); await store.put(`${at}${mark}.${readerOf(who)}/reading.json`, JSON.stringify({ title: 'Blue sky', scenes: 3, seconds: 9 })); }
    await store.put(`saved/${key}/entry.json`, JSON.stringify({ key, at: '1', print: 'p', example: true, question, title: 'Blue sky', scenes: 3, seconds: 9, topic: 'science', facts: 'passed' }));
    const ours = { manifest: { ...PETER, clips: clips(here, PETER, only) }, sound: async (file) => { const clip = ours.manifest.clips.find((one) => one.file === file); return clip ? Buffer.from(`kept here: ${clip.text}`) : null; } };
    const reels = new Reels({ store, record: async () => { recorded.push(1); throw new Error('nobody is to read a word'); }, video: async () => {}, picture: async () => Buffer.from('card'), narrators: ['imogen', 'hugh'], usual, videoAfterVoice: false });
    reels.mended = mended;
    const saved = new Saved({ reels, examples: [question], print: 'p', every: 2, ours, even: async (bytes) => { louder.push(String(bytes)); return Buffer.from(String(bytes).replace(', quiet', '')); }, log: (line) => said.push(line) });
    const heard = async (id) => { const { clips: list } = await reels.manifest(id); return Promise.all((await reels.reel(id)).scenes.map(async ({ say }) => String(await reels.file(id, `audio/${list.find(({ text }) => text === say).file}`)))); };
    return { store, reels, saved, recorded, louder, heard, said, at, mark };
  }
  const BY_PETER = [`peter_yearsley: ${now[0]}`, `kept here: ${now[1]}`, `peter_yearsley: ${now[2]}`];

  it('plays whole at the first press of its own page, each line as loud as the next', async () => {
    const { store, saved, recorded, louder, at } = await onTheWall('page');
    assert.equal(await saved.voiceOf(question, now), null);
    const voice = await saved.voiceSoFar(question, now);
    assert.deepEqual([voice.who, voice.whole, voice.id, voice.clips.map(({ text }) => text)], ['peter', true, null, now]);
    const hear = () => Promise.all(voice.clips.map(async ({ file }) => String(await saved.soundOf(voice, file))));
    assert.deepEqual(await hear(), BY_PETER);
    await saved.settled();
    assert.deepEqual(await hear(), BY_PETER);
    assert.deepEqual(louder.toSorted(), [now[0], now[2]].map((line) => `peter_yearsley, quiet: ${line}`).toSorted(), 'each was made louder once, and is kept so, whichever was done first');
    assert.match(String(await store.get(`${at}/audio/${clipFile(now[0], PETER, null)}`)), /quiet/, 'beside what every reel handed out so far plays');
    assert.equal(await saved.readRest(question, now), true);
    assert.deepEqual(recorded, []);
  });

  it('is given at once, and nothing is read, to whoever chose no voice: in Imogen\'s only where she has read every line of it', async () => {
    const one = await onTheWall('unasked'), given = await one.saved.give(question, { chosen: false });
    assert.deepEqual([given.state, given.narrator, given.title], ['ready', undefined, 'Blue sky']);
    assert.deepEqual([await one.heard(given.id), one.recorded], [BY_PETER, []], one.said.join('\n'));
    const next = await one.saved.give(question, { chosen: false }), louder = one.louder.length;
    assert.deepEqual([next.state, await one.heard(next.id), one.louder.length], ['ready', BY_PETER, louder], 'and the next is given the same');
    const kept = JSON.parse(await one.store.get(`${one.at}${one.mark}.peter.natural/reading.json`));
    assert.deepEqual([kept.topic, kept.facts, kept.scenes, kept.seconds > 9], ['science', 'passed', 3, true]);
    await one.saved.settled();

    const hers = await onTheWall('unasked-hers', { read: [IMOGEN] }), by = await hers.saved.give(question, { chosen: false });
    assert.deepEqual([by.state, by.narrator, await hers.heard(by.id)], ['ready', 'imogen', now.map((line) => `${IMOGEN.voice}: ${line}`)]);
    // somebody nearer home, whom nobody chose: she has read none of it, and Imogen has read it all
    const near = await hers.saved.give(question, { narrator: 'hugh', chosen: false });
    assert.deepEqual([near.state, near.narrator, hers.recorded], ['ready', 'imogen', []]);

    // kept as Imogen read it at first, before a line was put right: hers with one line of his would be two voices, so it is his from end to end
    const first = await onTheWall('unasked-was-hers', { own: IMOGEN, here: now }), his = await first.saved.give(question, { chosen: false });
    assert.deepEqual([his.state, his.narrator, await first.heard(his.id), first.recorded], ['ready', undefined, now.map((line) => `kept here: ${line}`), []]);
    assert.equal((await first.saved.voiceSoFar(question, now)).who, 'peter');
  });

  // its picture said 0:50, as it was first recorded, and it was 0:54 as it played (25 Dec 2026)
  it('is as long as its picture on the wall says', async () => {
    const { saved, store, reels } = await onTheWall('length'), says = async () => (await saved.lengths()).get(question);
    assert.equal(await says(), 9);
    await saved.review();
    await says();   // as last read, at once, while it is read afresh
    const given = await saved.give(question, { chosen: false }), { seconds } = await reels.status(given.id), long = await says();
    assert.deepEqual([long, long > 9], [seconds, true]);
    const entry = async () => JSON.parse(await store.get((await store.list('saved')).find((file) => file.endsWith('/entry.json')))), noted = await entry();
    assert.deepEqual([noted.seconds, noted.at, noted.question], [9, '1', question], 'and the rest of what is known of it is as it was');
    reels.mended = { mark: () => '', respoken: (raw) => raw };
    await saved.review();
    assert.deepEqual((await entry()).lasts, { mark: '.natural', seconds: 16 }, 'with nothing put right too, as its lines are slowed');
    const { saved: again, store: same } = await onTheWall('length-none', { as: now, here: [] }), puts = [];
    await again.review();
    same.put = async (key) => { puts.push(key); };
    await again.review();
    assert.deepEqual(puts.filter((key) => key.endsWith('/entry.json')), [], 'and it is noted once');
  });

  it('is Peter\'s at once for whoever chose him, and is read afresh for whoever chose somebody else', async () => {
    const { saved, heard, recorded, reels } = await onTheWall('chosen');
    const his = await saved.give(question, { narrator: 'peter' });
    assert.deepEqual([his.state, await heard(his.id), recorded], ['ready', BY_PETER, []]);
    const hers = await saved.give(question, { narrator: 'imogen' });
    assert.deepEqual([hers.state, hers.narrator], ['queued', 'imogen']);
    await reels.idle();
    await saved.settled();
    assert.equal(recorded.length, 1);
  });

  it('is as loud as the rest where none of its lines was put right too: it was handed out for good a third as loud as its own page plays it', async () => {
    const whole = now.map((line) => `peter_yearsley: ${line}`), { store, saved, heard, recorded, louder, at } = await onTheWall('whole', { as: now, here: [] });
    const given = await saved.give(question, { chosen: false }), his = await saved.give(question, { narrator: 'peter' });
    assert.deepEqual([given.state, given.narrator, await heard(given.id), await heard(his.id), recorded, louder.length], ['ready', undefined, whole, whole, [], 3], 'and each line is made louder once');
    assert.ok(await store.get(`${at}.peter.natural/reading.json`));

    // where it cannot be made louder just now it is given as it was: nobody waits, and nothing is read for it, which is paid for
    const cannot = await onTheWall('whole-cannot', { as: now, here: [] });
    cannot.saved.even = async () => { throw new Error('no ffmpeg'); };
    const quiet = await cannot.saved.give(question, { chosen: false });
    assert.deepEqual([quiet.state, await cannot.heard(quiet.id), cannot.recorded], ['ready', now.map((line) => `peter_yearsley, quiet: ${line}`), []]);
  });

  it('is given at once as it was read where it is only quicker than today\'s, and calm at the next press: nobody waits as its lines are slowed (29 Dec 2026)', async () => {
    const lines = now.map((line) => `peter_yearsley: ${line}`), one = await onTheWall('quick', { as: now, here: [], loud: 'quick' });
    let go; const held = new Promise((done) => { go = done; }), even = one.saved.even;
    one.saved.even = async (...what) => { await held; return even(...what); };
    const first = await one.saved.give(question, { narrator: 'peter' }), long = (await one.reels.status(first.id)).seconds;
    assert.deepEqual([first.state, await one.heard(first.id), one.louder.length], ['ready', lines, 0], 'while not a line of it is slowed yet');
    go();
    await one.saved.settled();
    assert.ok(await one.store.get(`${one.at}.peter.natural/reading.json`));
    const next = await one.saved.give(question, { narrator: 'peter' });
    assert.deepEqual([next.state, one.louder.length, one.recorded], ['ready', 3, []]);
    assert.ok((await one.reels.status(next.id)).seconds > long);

    // and so where a line of it was put right, and he has read it all since
    const right = await onTheWall('quick-right', { read: [IMOGEN], reads: 'quick' }), hers = await right.saved.give(question, { narrator: 'imogen' });
    assert.deepEqual([hers.state, await right.heard(hers.id), right.recorded], ['ready', now.map((line) => `${IMOGEN.voice}: ${line}`), []]);
    await right.saved.settled();
    const after = await right.saved.give(question, { narrator: 'imogen' });
    assert.ok((await right.reels.status(after.id)).seconds > (await right.reels.status(hers.id)).seconds);
    assert.deepEqual([right.louder.length, right.recorded], [3, []]);
  });

  it('is never at two paces: with a line there is only a slowed recording of, the whole of it is as slow (31 Dec 2026)', async () => {
    for (const [name, only, end, other] of [['one-slowed', 'slowed', 'calm', 'natural'], ['none-slowed', true, 'natural', 'calm']]) {
      const { saved, store, at, mark, heard, recorded } = await onTheWall(name, { only }), given = await saved.give(question, { chosen: false });
      assert.deepEqual([given.state, await heard(given.id), recorded], ['ready', BY_PETER, []]);
      assert.ok(await store.get(`${at}${mark}.peter.${end}/reading.json`), name);
      assert.equal(await store.get(`${at}${mark}.peter.${other}/reading.json`), null);
      const { clips: list } = JSON.parse(await store.get(`${at}${mark}.peter.${end}/audio/manifest.json`));
      assert.deepEqual(list.map(({ text, file }) => file === clipFile(text, { ...PETER, pace: end })), [true, true, true]);
      assert.deepEqual([await saved.evened(), (await saved.voiceOf(question, now, ['peter'])).at], [0, `${at}${mark}.peter.${end}`], 'and its own page plays the same');
      assert.equal((await saved.voiceSoFar(question, now)).whole, true);
    }
  });

  it('has only the line that is new read, and paid for, where the rest is kept only slowed (31 Dec 2026)', async () => {
    const { saved, store, at, mark } = await onTheWall('hers-slowed', { here: [] }), hers = `${at}.imogen.calm`, asked = [];
    await store.put(`${hers}/audio/manifest.json`, JSON.stringify({ ...IMOGEN, clips: clips(was, IMOGEN, 'slowed') }));
    await store.put(`${hers}/reel.json`, JSON.stringify(film(was)));
    await store.put(`${hers}/reading.json`, JSON.stringify({ title: 'Blue sky', scenes: 3, seconds: 9 }));
    const adopt = saved.reels.adopt.bind(saved.reels);
    saved.reels.adopt = async (from, of, how) => { asked.push([from, how.had]); return adopt(from, of, how); };
    const best = await saved.leastLeft(JSON.parse(await store.get(`${at.slice(0, -2)}/entry.json`)), now, ['imogen']);
    assert.deepEqual([best.pace, best.clips.map(Boolean)], ['calm', [true, false, true]]);
    await saved.give(question, { narrator: 'imogen' });
    assert.deepEqual(asked, [[hers, hers]], 'what she has read goes with it');
    assert.deepEqual([...saved.reading.keys()].filter((key) => !key.startsWith(`${at}${mark}.imogen.calm`)), [], 'and it is kept as slow as they are');
  });

  it('goes back to his own pace where it was slowed and every line has a recording from before, with nothing read, and what was slowed is still there', async () => {
    const { saved, store, at, mark, heard, recorded } = await onTheWall('back'), slow = `${at}${mark}.peter.calm`;
    for (const text of now) await store.put(`${slow}/audio/${clipFile(text, PETER)}`, `slowed: ${text}`);
    await store.put(`${slow}/audio/manifest.json`, JSON.stringify({ ...PETER, clips: clips(now, PETER, 'slowed') }));
    await store.put(`${slow}/reel.json`, JSON.stringify(film(now)));
    await store.put(`${slow}/reading.json`, JSON.stringify({ title: 'Blue sky', scenes: 3, seconds: 9 }));
    const given = await saved.give(question, { narrator: 'peter' });
    assert.deepEqual([given.state, await heard(given.id), recorded], ['ready', BY_PETER, []]);
    assert.ok(await store.get(`${slow}/reading.json`), 'as reels handed out go on being played from it');
    // and a page that was open as that changed asks by the names of before
    assert.equal(String(await saved.soundBefore(question, clipFile(now[0], PETER))), `peter_yearsley: ${now[0]}`);
  });

  it('is given at once, and nothing is read or paid for, where a line of it cannot be slowed, whoever chose what (29 Dec 2026)', async () => {
    for (const how of [{ narrator: 'peter' }, { chosen: false }]) {
      const one = await onTheWall(`cannot-slow-${how.narrator ?? 'nobody'}`, { loud: 'quick', here: [now[1]] }), waits = [];
      one.saved.even = async () => { waits.push(1); throw new Error('no ffmpeg'); };
      for (let press = 1; press <= 2; press++) {
        const given = await one.saved.give(question, how);
        assert.deepEqual([given.state, given.narrator, await one.heard(given.id), one.recorded], ['ready', undefined, BY_PETER, []], `press ${press}`);
        await one.saved.settled();
      }
      assert.ok(waits.length > 0 && one.said.some((said) => /is as it was read: no ffmpeg/.test(said)));
      assert.equal(await one.store.get(`${one.at}${one.mark}.peter.natural/reading.json`), null, 'and is not kept as calm');
    }
  });

  it('is played by a page that was open as its voice changed, under the names that page has for it', async () => {
    const { saved } = await onTheWall('open', { own: IMOGEN, here: now }), voice = await saved.voiceSoFar(question, now);
    assert.equal(voice.who, 'peter');
    const [old, wrong] = [now[0], was[1]].map((line) => clipFile(line, IMOGEN, null));
    assert.deepEqual([await saved.soundBefore(question, old), await saved.soundBefore(question, wrong)].map(String), [now[0], was[1]].map((line) => `${IMOGEN.voice}: ${line}`), 'the reader it had then, and the line as that page shows it');
    // and Peter's own by its name of before he was as loud as the rest, kept in the store or, since, with the drawings
    const his = await onTheWall('open-his', { here: now.slice(0, 1) });
    assert.deepEqual([String(await his.saved.soundBefore(question, clipFile(now[0], PETER, null))), String(await his.saved.soundBefore(question, clipFile(now[2], PETER, null)))], [`kept here: ${now[0]}`, `peter_yearsley: ${now[2]}`]);
    // nor is a line with a number in it lost, which Peter was given in figures then (as-read.mjs)
    const line = 'Popcorn bursts at 180 degrees.', figures = await onTheWall('open-figures', { as: now.with(0, line), here: [line] });
    assert.equal(String(await figures.saved.soundBefore(question, clipFile(line, PETER, undefined, false))), `kept here: ${line}`);
    assert.deepEqual([await his.saved.soundBefore(question, '0123456789abcdef.mp3'), await his.saved.soundBefore('What nobody asked?', old)], [null, null]);
  });

  it('is read afresh, and never written again, where it cannot be kept as it is put together: a new reel for one of our own films is paid for', async () => {
    const { store, saved, said } = await onTheWall('unkept'), put = store.put.bind(store);
    store.put = async (key, ...rest) => { if (/\.peter\.(natural|calm)\//.test(key)) throw new Error('the store is away'); return put(key, ...rest); };
    assert.equal((await saved.give(question, { chosen: false })).state, 'queued');
    assert.match(said.join('\n'), /could not be put together: the store is away/);
  });

  it('is given as it was, and no new reel is written, where the store cannot say just now what has been read of it (29 Dec 2026)', async () => {
    const { saved, recorded, said } = await onTheWall('unlisted', { as: now, here: [] });
    saved.readings = async () => { throw new Error('the store is away'); };
    assert.equal((await saved.give(question, { narrator: 'peter' })).state, 'ready');
    assert.deepEqual(recorded, []);
    assert.match(said.join('\n'), /could not be looked up: the store is away/);
  });

  it('is as quiet as it was, and never lost, where it cannot be made louder', async () => {
    const { saved, said } = await onTheWall('quiet');
    saved.even = async () => { throw new Error('no ffmpeg'); };
    const voice = await saved.voiceSoFar(question, now);
    assert.equal(String(await saved.soundOf(voice, voice.clips[0].file)), `peter_yearsley, quiet: ${now[0]}`);
    assert.match(said.join('\n'), /is as it was read: no ffmpeg/);
  });

  it('is put together once however many press it together: each made it all over again, and the bucket turned them away', async () => {
    const { store, saved, louder, heard, recorded, at, mark } = await onTheWall('rush'), wrote = [], put = store.put.bind(store);
    store.put = (key, ...rest) => { if (key.startsWith(at)) wrote.push(key); return put(key, ...rest); };
    const given = await Promise.all(Array.from({ length: 30 }, () => saved.give(question, { chosen: false })));
    await saved.settled();
    assert.deepEqual([given.every((one) => one?.state === 'ready'), new Set(given.map(({ id }) => id)).size, recorded], [true, 30, []]);
    assert.deepEqual(await heard(given[29].id), BY_PETER);
    assert.equal(louder.length, 2, 'each quiet line of his was made louder once');
    assert.deepEqual(wrote.filter((key, i) => wrote.indexOf(key) !== i), [], 'and nothing was kept twice');
    assert.ok(wrote.includes(`${at}${mark}.peter.natural/handed.json`));
  });

  it('is never kept with a line of it quiet: where one cannot be made louder just now, that is tried again at the next press', async () => {
    const { store, saved, heard, reels, at, mark } = await onTheWall('uneven'), { even } = saved;
    saved.even = async (bytes) => { if (String(bytes).includes(now[2])) throw new Error('how loud it is could not be told'); return even(bytes); };
    await saved.give(question, { chosen: false });
    await reels.idle();
    await saved.settled();
    assert.equal(await store.get(`${at}${mark}.peter.natural/reading.json`), null);
    saved.even = even;
    const next = await saved.give(question, { narrator: 'peter' });
    assert.deepEqual([next.state, await heard(next.id)], ['ready', BY_PETER]);
  });

  it('is a fault of its own where how loud a recording is cannot be told, never a quiet one given for a loud one', async () => {
    await assert.rejects(evener(Buffer.from('this is no recording')));
  });

  it('lists each line as long as the recording of it that is played, where he has read it more than once', async () => {
    const { store, saved, at, mark } = await onTheWall('twice', { read: [PETER] }), list = `${at}${mark}.peter/audio/manifest.json`, his = JSON.parse(await store.get(list));
    await store.put(list, JSON.stringify({ ...his, clips: his.clips.map((clip) => ({ ...clip, seconds: 8 })) }));
    const voice = await saved.voiceOf(question, now, ['peter']), { file } = voice.clips[1];
    assert.deepEqual([voice.clips.map(({ seconds }) => seconds), String(await saved.soundOf(voice, file))], [[8, 3, 8], BY_PETER[1]]);
  });

  it('is put together at the calm pace of today in a quiet moment after a start, so no press waits for it, and only once', async () => {
    const { store, saved, reels, heard, louder, recorded, said, at, mark } = await onTheWall('calmed'), waits = [];
    const wait = saved.wait.bind(saved), job = { id: 'somebody\'s', kind: 'voice' };
    reels.active.add(job);
    saved.wait = async (ms) => { waits.push(ms); reels.active.delete(job); return wait(0); };
    assert.equal(await saved.evened(), 1);
    assert.deepEqual([waits.length, recorded, louder.length], [1, [], 2], 'after the reel somebody was waiting for, with nothing read');
    assert.match(said.join('\n'), /1 reading of what is kept put together at the pace of today/);
    const kept = JSON.parse(await store.get(`${at}${mark}.peter.natural/reading.json`));
    await saved.measure();
    assert.equal((await saved.lengths()).get(question), kept.seconds, 'and the wall says how long it is now');
    assert.deepEqual([await saved.evened(), louder.length], [0, 2], 'the next start only looks');
    const given = await saved.give(question, { chosen: false });
    assert.deepEqual([given.state, await heard(given.id), louder.length], ['ready', BY_PETER, 2], 'and the press makes nothing');

    const away = await onTheWall('calmed-away');
    away.store.list = async () => { throw new Error('the store is away'); };
    assert.equal(await away.saved.evened(), 0);
    assert.match(away.said.join('\n'), /could not all be put together at the pace of today: .*the store is away/);
  });

  it('plays what he has read since of a line, where what he read before it is in the store: he had 206 bones as 26', async () => {
    const line = 'There are 206 bones in you.', { saved } = await onTheWall('figures', { here: [line] }), before = clipFile(line, PETER, null, false);
    assert.notEqual(before, clipFile(line, PETER, null), 'it was given in figures then');
    const [quiet] = evenly({ ...PETER, clips: [{ text: line, file: before, seconds: 2 }] });
    assert.deepEqual([quiet.was, quiet.file === clipFile(line, PETER)], [before, false], 'known for a quiet one, and never taken for the new');
    assert.deepEqual(saved.played({ ...PETER, clips: [{ text: line, file: before, seconds: 2 }] }), clips([line], PETER, true));
    assert.equal(saved.played({ ...IMOGEN, clips: [{ text: line, file: 'hers.mp3', seconds: 2 }] })[0].file, 'hers.mp3', 'and hers is hers');
  });

  it('has only the recordings of before under another name', () => {
    const old = { ...PETER, clips: clips(now, PETER, false) }, today = { ...PETER, clips: clips(now, PETER, true) };
    assert.deepEqual(evenly(old).map(({ file, was }) => [file, was]), today.clips.map(({ file }, i) => [file, old.clips[i].file]));
    assert.deepEqual(evenly(today), today.clips);
    assert.deepEqual([evenly(null), evenly({ ...PETER, clips: [{ text: 'By hand.', file: 'mine.mp3', seconds: 2 }] })], [[], [{ text: 'By hand.', file: 'mine.mp3', seconds: 2 }]]);
  });
});
