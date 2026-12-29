// Every line is read at an even, calm pace, and as deep as it was (scripts/pace.mjs), as it is recorded, and where it was recorded before.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALMEST, paceOf, QUICKEST, slowed, slowedBy, wordsSaid } from '../scripts/pace.mjs';
import { audioSeconds, calmed, clipFile, main as record, namesBefore } from '../scripts/voices.mjs';
import { staticFile } from '../service/static.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PETER = { engine: 'pocket', voice: 'peter_yearsley' };
const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0 ? 'ffmpeg' : null;
/** Every recording kept in the repository: [{ name, clips, ...who read them }]. */
const kept = [...readdirSync(join(ROOT, 'reels')).map((name) => `reels/${name}`), 'answers/voice'].filter((name) => existsSync(join(ROOT, name, 'audio', 'manifest.json')))
  .map((name) => ({ name, ...JSON.parse(readFileSync(join(ROOT, name, 'audio', 'manifest.json'), 'utf8')) }));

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
  it('jumps nowhere: no line of a film is a third as quick again as the one before it', () => {
    // a line somebody takes slowly for its rests is no jump, so only one that is quick itself is looked at
    const jumps = kept.filter((reel) => calmed(reel) && reel.name !== 'answers/voice').flatMap(({ name, clips }) => clips.slice(1).filter(({ text, seconds }, i) => paceOf(text, seconds) > 160 && paceOf(text, seconds) > paceOf(clips[i].text, clips[i].seconds) * 1.34).map(({ text }) => `${name}: ${text}`));
    assert.deepEqual(jumps, []);
  });
  it('lasts as long as its manifest says, so that its words and its pictures keep to it', { skip: !ffmpeg && 'needs ffmpeg' }, async () => {
    const some = kept.filter(calmed).filter((_, i) => i % 9 === 0).flatMap(({ name, clips }) => clips.slice(0, 1).map((clip) => ({ ...clip, file: join(ROOT, name, 'audio', clip.file) })));
    assert.ok(some.length > 5);
    for (const { file, seconds } of some) { const lasts = await audioSeconds(ffmpeg, file); assert.ok(Math.abs(lasts - seconds) < 0.12, `${file}: ${lasts}, not ${seconds}`); }
  });
  it('is found by the name it had before, for a page that was open as it was slowed', () => {
    const { clips, ...by } = kept.find(({ name }) => name === 'reels/pension-letter');
    for (const { text, file } of clips) for (const before of namesBefore(text, by)) assert.equal(staticFile(`/reels/pension-letter/audio/${before}`)?.tag, staticFile(`/reels/pension-letter/audio/${file}`).tag, text);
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
  const write = (name) => { const reel = join(dir, name); mkdirSync(join(reel, 'audio'), { recursive: true }); writeFileSync(join(reel, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: [{ title: 'A', caption: 'Iron.', say: GABBLED }] })); return reel; };

  it('is slowed to a calm pace, no deeper and no higher', async () => {
    const reel = write('new');
    await record([reel], { log: () => {}, speaker: async (lines, _settings, _threads, onWav) => { for (const { wav } of lines) { hum(join(dir, 'a.wav'), 6.64); renameSync(join(dir, 'a.wav'), wav); await onWav(wav, 6.64); } } });
    const [clip] = manifest(reel), file = join(reel, 'audio', clip.file);
    assert.ok(paceOf(GABBLED, clip.seconds) <= QUICKEST + 0.1, `${clip.seconds} seconds`);
    assert.ok(Math.abs((await audioSeconds(ffmpeg, file)) - clip.seconds) < 0.12);
    assert.ok(Math.abs(depth(file) - 110) < 3, `${depth(file)} a second, not 110`);
  });
  it('is slowed where it was recorded before, and not read again', async () => {
    const reel = write('before'), [before] = namesBefore(GABBLED, PETER);
    hum(join(reel, 'audio', before), 6.64);
    writeFileSync(join(reel, 'audio', 'manifest.json'), JSON.stringify({ ...PETER, clips: [{ text: GABBLED, file: before, seconds: 6.64 }] }));
    await record([reel], { log: () => {}, speaker: async () => { throw new Error('nobody is to read a word'); } });
    const [clip] = manifest(reel);
    assert.deepEqual([clip.file, readdirSync(join(reel, 'audio')).sort()], [clipFile(GABBLED, PETER), [clip.file, 'manifest.json'].sort()]);
    assert.ok(Math.abs((await audioSeconds(ffmpeg, join(reel, 'audio', clip.file))) - clip.seconds) < 0.12 && clip.seconds > 8);
  });
});
