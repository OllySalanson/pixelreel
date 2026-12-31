// Every new line is as fast as whoever read it, but for one that races, which is eased (31 Dec 2026), and one of a reel whose lines were brought to a calm pace (scripts/pace.mjs) is brought to that too, and as deep as it was.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALMEST, easedBy, paceOf, QUICKEST, RACES, slowed, slowedBy, wordsSaid } from '../scripts/pace.mjs';
import { audioSeconds, calmed as paced, clipFile, everyName, main as record, namesBefore, ownPace, planClips } from '../scripts/voices.mjs';
import { staticFile } from '../service/static.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PETER = { engine: 'pocket', voice: 'peter_yearsley' };
const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0 ? 'ffmpeg' : null;
/** Every recording kept in the repository: [{ name, clips, ...who read them }]. */
const kept = [...readdirSync(join(ROOT, 'reels')).map((name) => `reels/${name}`), 'answers/voice'].filter((name) => existsSync(join(ROOT, name, 'audio', 'manifest.json')))
  .map((name) => ({ name, ...JSON.parse(readFileSync(join(ROOT, name, 'audio', 'manifest.json'), 'utf8')) }));

/** Whether what `manifest` lists is at the calm pace: what was made since is at its reader's own. */
const calmed = (manifest) => paced(manifest) && !ownPace(manifest);
const NATURAL = { ...PETER, pace: 'natural' };

/** The last line of "How does a compass know where north is?", which Peter read in 6.64 seconds after one he read in 7.6 (26 Dec 2026). */
const GABBLED = 'Iron and steel nearby pull the needle too, so a bridge or a car can send it wrong. That\'s why sailors correct their compass for the ship.';

describe('the pace of a line', () => {
  it('is counted in the words it is said in', () => {
    assert.deepEqual(['Call 999.', 'In 1866.', 'It cost £212.40.', 'Don\'t.', ''].map(wordsSaid), [4, 4, 8, 1, 0]);
    assert.equal(Math.round(paceOf('One two three four five.', 2)), 150);
  });
  it('is brought between the calmest and the quickest, and a line that is slow already is left alone', () => {
    const by = slowedBy(GABBLED, 6.64), pace = paceOf(GABBLED, 6.64 * by);
    assert.ok(by > 1.3 && pace >= CALMEST - 0.1 && pace <= QUICKEST + 0.1, `${by} times as long is ${pace} words a minute`);
    assert.equal(slowedBy(GABBLED, 6.64 * by), 1, 'and never slowed twice');
    assert.equal(slowedBy('Seventy-nine. Eighty. Eighty-one.', 5), 1);
    assert.equal(slowedBy(GABBLED, 3), 2, 'nor further than ffmpeg can: a line that broke off is kept as it is, and not the whole reel lost');
    assert.deepEqual([slowedBy('', 2), slowedBy('Hello.', 0)], [1, 1]);
  });
  it('is slower in words for a line of long ones, which would be a gabble at the same count', () => {
    const [short, long] = ['The cat sat on the mat and had a nap in the sun all day.', 'Extraordinary mathematical investigations repeatedly demonstrate remarkable consistency.'].map((text) => paceOf(text, 2 * slowedBy(text, 2)));
    assert.ok(short > long + 10, `${short} and ${long}`);
  });
  it('is its reader\'s own in a new reel, slow or not, and only one that races is eased, and never below that', () => {
    const line = 'one two three four five six seven eight nine ten', at = (pace) => (10 / pace) * 60;
    assert.deepEqual([120, 150, 190, RACES, 210].map((pace) => easedBy(line, at(pace))), [1, 1, 1, 1, 1], 'a slow line, and a normal one, are exactly as they were read');
    for (const pace of [215, 250, 300]) assert.ok(Math.abs(paceOf(line, at(pace) * easedBy(line, at(pace))) - RACES) < 0.01, `${pace} words a minute`);
    assert.equal(easedBy(line, at(1000)), 2, 'nor further than ffmpeg can');
    assert.deepEqual([easedBy('', 2), easedBy('Hello.', 0)], [1, 1]);
  });
  it('takes every time that is known of a recording with it', () => {
    assert.deepEqual(slowed({ text: 'a b', seconds: 2, said: [0.25, 1] }, 1.2), { text: 'a b', seconds: 2.4, said: [0.3, 1.2] });
    const clip = { text: 'a', seconds: 2 };
    assert.equal(slowed(clip, 1), clip);
  });
  it('is the narrator\'s own where they have a speed to set, read another language, or are yours', () => {
    assert.deepEqual([PETER, { engine: 'speechify', voice: 'imogen_32', model: 'simba-3.5' }, { ...PETER, lang: 'french' }, { voice: 'bm_george', speed: 0.92, lang: 'en-gb', engine: 'kokoro' }, { voice: 'command: say', speed: 1, lang: 'any' }].map(calmed), [true, true, false, false, false]);
  });
});

describe('every recording that is kept here', () => {
  it('is no gabble: not a line of Peter\'s, or of anybody to choose from, is over the quickest', () => {
    const quick = kept.filter(calmed).flatMap(({ name, clips }) => clips.filter(({ text, seconds }) => paceOf(text, seconds) > QUICKEST + 2).map(({ text, seconds }) => `${name}: ${Math.round(paceOf(text, seconds))} words a minute: ${text}`));
    assert.deepEqual(quick, [], 'npm run voices <reel> slows what was recorded before, and reads nothing again');
  });
  it('is at its reader\'s own pace, and no line of it races, but for what was first read while lines were slowed (docs/voices.md)', () => {
    const own = kept.filter(ownPace), races = own.flatMap(({ name, clips }) => clips.filter(({ text, seconds }) => easedBy(text, seconds) > 1.01).map(({ text }) => `${name}: ${text}`));
    assert.deepEqual(races, [], 'npm run voices <reel> eases it, and reads nothing again');
    assert.ok(kept.filter((reel) => calmed(reel)).length <= 16, 'a new one is never slowed');
  });
  it('jumps nowhere: no line of a film is a third as quick again as the one before it', () => {
    // a line somebody takes slowly for its rests is no jump, so only one that is quick itself is looked at
    const jumps = kept.filter((reel) => calmed(reel) && reel.name !== 'answers/voice').flatMap(({ name, clips }) => clips.slice(1).filter(({ text, seconds }, i) => paceOf(text, seconds) > 160 && paceOf(text, seconds) > paceOf(clips[i].text, clips[i].seconds) * 1.34).map(({ text }) => `${name}: ${text}`));
    assert.deepEqual(jumps, []);
  });
  it('lasts as long as its manifest says, so that its words and its pictures keep to it', { skip: !ffmpeg && 'needs ffmpeg' }, async () => {
    const some = kept.filter(paced).filter((_, i) => i % 9 === 0).flatMap(({ name, clips }) => clips.slice(0, 1).map((clip) => ({ ...clip, file: join(ROOT, name, 'audio', clip.file) })));
    assert.ok(some.length > 5);
    for (const { file, seconds } of some) { const lasts = await audioSeconds(ffmpeg, file); assert.ok(Math.abs(lasts - seconds) < 0.12, `${file}: ${lasts}, not ${seconds}`); }
  });
  it('is found by every name it had or may have, for a page that was open as it was read again', () => {
    const { clips, ...by } = kept.find(({ name }) => name === 'reels/pension-letter');
    for (const { text, file } of clips) for (const before of [...namesBefore(text, by), ...everyName(text, by)]) assert.equal(staticFile(`/reels/pension-letter/audio/${before}`)?.tag, staticFile(`/reels/pension-letter/audio/${file}`).tag, text);
  });
});

describe('a line that is recorded', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-pace-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const hum = (file, seconds) => assert.equal(spawnSync(ffmpeg, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=110:duration=${seconds}`, file]).status, 0);
  /** How many times a second the sound at `file` goes up through nothing: how deep it is. */
  const depth = (file) => {
    const { stdout } = spawnSync(ffmpeg, ['-loglevel', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1e8 }), at = (i) => stdout.readInt16LE(i * 2);
    let ups = 0;
    const n = stdout.length / 2, from = Math.floor(n * 0.2), to = Math.floor(n * 0.8);
    for (let i = from; i < to; i++) if (at(i - 1) < 0 && at(i) >= 0) ups++;
    return ups / ((to - from) / 8000);
  };
  const manifest = (reel) => JSON.parse(readFileSync(join(reel, 'audio', 'manifest.json'), 'utf8')).clips;
  /** Has somebody read `reel`, whose every line takes `seconds`, and gives which lines they were asked for. */
  const readBy = async (reel, seconds = 6.64, args = []) => {
    const asked = [];
    await record([reel, ...args], { log: () => {}, speaker: async (lines, _settings, _threads, onWav) => { for (const { text, wav } of lines) { asked.push(text); hum(join(dir, 'a.wav'), seconds); renameSync(join(dir, 'a.wav'), wav); await onWav(wav, seconds); } } });
    return asked;
  };
  const write = (name) => { const reel = join(dir, name); mkdirSync(join(reel, 'audio'), { recursive: true }); writeFileSync(join(reel, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: [{ title: 'A', caption: 'Iron.', say: GABBLED }] })); return reel; };

  /** `reel` with `lines` to say, and a recording of each of `had` at the calm pace. */
  const slowReel = (name, lines, had) => {
    const reel = write(name), clips = had.map((text) => ({ text, file: clipFile(text, PETER), seconds: 9 }));
    writeFileSync(join(reel, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: lines.map((say) => ({ title: 'A', caption: 'Iron.', say })) }));
    for (const { file } of clips) hum(join(reel, 'audio', file), 9);
    writeFileSync(join(reel, 'audio', 'manifest.json'), JSON.stringify({ ...PETER, clips }));
    return reel;
  };
  /** How long GABBLED takes at 190 words a minute, and one that races as that did, once it is eased. */
  const OWN = 8.53, EASED = Math.round(6.64 * easedBy(GABBLED, 6.64) * 100) / 100;
  const FIRST = 'A compass needle is a small magnet, and the Earth is a very big one.';

  it('is as long as it was read, and as deep', async () => {
    const reel = write('new');
    await readBy(reel, OWN);
    const [clip] = manifest(reel), file = join(reel, 'audio', clip.file);
    assert.deepEqual([clip.file, clip.seconds, ownPace({ ...PETER, clips: [clip] })], [clipFile(GABBLED, NATURAL), OWN, true]);
    assert.ok(Math.abs((await audioSeconds(ffmpeg, file)) - OWN) < 0.12);
    assert.ok(Math.abs(depth(file) - 110) < 3, `${depth(file)} a second, not 110`);
    assert.deepEqual(await readBy(reel), [], 'and is not read again');
    const slow = write('slow');
    await readBy(slow, 11);
    assert.equal(manifest(slow)[0].seconds, 11, 'nor is a slow one hurried, or made slower');
  });

  it('is eased where it races, and as deep, whoever reads it', async () => {
    for (const [name, ...args] of [['races'], ['races-too', '--voice', 'stuart_bell']]) {
      const reel = write(name);
      await readBy(reel, 6.64, args);
      const [clip] = manifest(reel), file = join(reel, 'audio', clip.file);
      assert.ok(Math.abs(paceOf(GABBLED, clip.seconds) - RACES) < 0.5, `${paceOf(GABBLED, clip.seconds)} words a minute`);
      assert.ok(Math.abs((await audioSeconds(ffmpeg, file)) - clip.seconds) < 0.12);
      assert.ok(Math.abs(depth(file) - 110) < 3, `${depth(file)} a second, not 110`);
      assert.deepEqual(await readBy(reel), [], 'once');
      assert.deepEqual(manifest(reel), [clip]);
    }
  });

  it('is brought to no calm pace where it was recorded before either: only as loud as the rest, and eased where it races, and nobody reads it again', async () => {
    for (const before of namesBefore(GABBLED, PETER)) {
      const reel = write(`before-${before}`);
      hum(join(reel, 'audio', before), 6.64);
      writeFileSync(join(reel, 'audio', 'manifest.json'), JSON.stringify({ ...PETER, clips: [{ text: GABBLED, file: before, seconds: 6.64 }] }));
      assert.deepEqual(await readBy(reel), []);
      const [clip] = manifest(reel);
      assert.deepEqual([clip, readdirSync(join(reel, 'audio')).sort()], [{ text: GABBLED, file: clipFile(GABBLED, NATURAL), seconds: EASED }, [clip.file, 'manifest.json'].sort()]);
    }
  });

  it('is brought to the pace of the rest in a reel whose lines were slowed, and those are left as they are', async () => {
    const reel = slowReel('one-changed', [FIRST, GABBLED], [FIRST]), was = readFileSync(join(reel, 'audio', clipFile(FIRST, PETER)));
    assert.deepEqual(await readBy(reel), [GABBLED], 'one line read');
    const [first, changed] = manifest(reel);
    assert.deepEqual([first.file, first.seconds, changed.file], [clipFile(FIRST, PETER), 9, clipFile(GABBLED, PETER)]);
    assert.deepEqual(readFileSync(join(reel, 'audio', first.file)), was);
    assert.ok(paceOf(GABBLED, changed.seconds) <= QUICKEST + 0.1, `${changed.seconds} seconds`);
    assert.ok(Math.abs((await audioSeconds(ffmpeg, join(reel, 'audio', changed.file))) - changed.seconds) < 0.12);
    assert.ok(Math.abs(depth(join(reel, 'audio', changed.file)) - 110) < 3);
  });

  it('is at one pace with every other of its reel, whichever each was read at', async () => {
    const reel = slowReel('both', [FIRST, GABBLED], [FIRST]), quick = clipFile(GABBLED, NATURAL);
    hum(join(reel, 'audio', quick), 6.64);
    writeFileSync(join(reel, 'audio', 'manifest.json'), JSON.stringify({ ...PETER, clips: [...manifest(reel), { text: GABBLED, file: quick, seconds: 6.64 }] }));
    assert.deepEqual(await readBy(reel), []);
    assert.ok(manifest(reel).every(({ text, file, seconds }) => file === clipFile(text, PETER) && paceOf(text, seconds) <= QUICKEST + 0.1));
  });

  it('is as it was read once all of a slowed reel is read again, or by somebody else', async () => {
    const all = slowReel('all', [FIRST, GABBLED], [FIRST, GABBLED]);
    assert.deepEqual(await readBy(all, OWN, ['--all']), [FIRST, GABBLED]);
    assert.deepEqual(manifest(all).map(({ seconds }) => seconds), [OWN, OWN]);
    const other = slowReel('other', [FIRST, GABBLED], [FIRST, GABBLED]);
    assert.deepEqual(await readBy(other, OWN, ['--voice', 'stuart_bell']), [FIRST, GABBLED]);
    assert.deepEqual(manifest(other).map(({ seconds }) => seconds), [OWN, OWN]);
  });

  it('goes by the recordings a list has, though their files are not there: a line changed on its page is read by itself', () => {
    const pace = (clips) => planClips([{ say: GABBLED }], PETER, { manifest: { clips } }).by.pace;
    assert.deepEqual([[], [{ text: FIRST, file: clipFile(FIRST, PETER), seconds: 9 }], [{ text: FIRST, file: clipFile(FIRST, NATURAL), seconds: 5 }], [{ text: FIRST, file: clipFile(FIRST, PETER, null), seconds: 5 }], [{ text: FIRST, file: 'my-own.mp3', seconds: 5 }]].map(pace), ['natural', 'calm', 'natural', 'natural', 'natural']);
  });
});
