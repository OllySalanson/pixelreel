// A narrator who does not say when each word is said (Peter, the free voices) is listened to: his rests tell it (scripts/heard.mjs).
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { heardTimes, stretchesOf } from '../scripts/heard.mjs';
import { findFfmpeg, main as record } from '../scripts/voices.mjs';
import { spokenAt, spokenWords } from '../src/said.js';

/** Sound that is loud between each [from, to] of `loud` and nearly quiet elsewhere, `seconds` long, as 16-bit samples. */
const soundOf = (loud, seconds, { rate = 8000, high = 6000, hiss = 12 } = {}) => {
  const b = Buffer.alloc(Math.round(seconds * rate) * 2);
  for (let i = 0; i < b.length / 2; i++) b.writeInt16LE(Math.round((loud.some(([from, to]) => i >= from * rate && i < to * rate) ? high : hiss) * Math.sin(i * 0.9)), i * 2);
  return b;
};
const wavOf = (sound, rate = 8000) => {
  const b = Buffer.alloc(44);
  b.write('RIFF', 0); b.writeUInt32LE(36 + sound.length, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(sound.length, 40);
  return Buffer.concat([b, sound]);
};
let ffmpeg = null;
try { ffmpeg = findFfmpeg(); } catch { /* those that need it are skipped */ }

describe('listening for when each word is said', () => {
  it('finds where there is speech, and takes no notice of a click, a stop in a word or a hiss', () => {
    assert.deepEqual(stretchesOf(soundOf([[0.25, 1.4], [1.46, 1.9], [2.5, 2.52], [2.8, 4]], 4.4)), [[0.25, 1.9], [2.8, 4]]);
    for (const high of [900, 20000]) assert.deepEqual(stretchesOf(soundOf([[0.3, 1], [1.5, 2]], 2.3, { high })), [[0.3, 1], [1.5, 2]], 'a quiet narrator and a loud one alike');
  });

  it('says nothing where there is nothing to hear', () => {
    for (const nothing of [Buffer.alloc(0), Buffer.alloc(16000), soundOf([], 2, { hiss: 3 })]) assert.equal(stretchesOf(nothing), null);
    assert.equal(heardTimes('One two.', null), null);
    assert.equal(heardTimes('', [[0, 1]]), null);
  });

  it('starts each sentence where the sound does, however long the rest before it', () => {
    // as Peter reads: a quarter of a second in, and most of a second between the sentences, where the letters allow for a third
    const say = 'Boil the kettle. Properly boiling.', at = heardTimes(say, [[0.25, 1.15], [2.05, 3.05]]);
    assert.equal(at.length, spokenWords(say).length);
    assert.equal(at[0], 0.25);
    assert.equal(at[3], 2.05);
    assert.ok(at[2] < 1.15 && at[4] > 2.05 && at[4] < 3.05, at.join(' '));
    const cue = (said) => spokenAt(['Properly boiling'], say, 3.4, { inOrder: false, said })[0], guess = cue(null);
    assert.equal(cue(at), 2.05);
    assert.ok(guess < 1.8, `by the letters alone it came at ${guess}`);
  });

  it('is not led astray by a breath, or by a comma he does not rest at', () => {
    const say = 'Fresh water, always, and a warm pot. Then wait three whole minutes.', first = 'Freshwateralwaysandawarmpot'.length, last = 'Thenwaitthreewholeminutes'.length;
    // one breath in the middle of the last sentence, none at either comma
    const at = heardTimes(say, [[0.2, 0.2 + first * 0.08], [3.2, 3.2 + last * 0.04], [3.35 + last * 0.04, 3.35 + last * 0.08]]), words = spokenWords(say).map(({ word }) => word);
    assert.equal(at[words.indexOf('then')], 3.2, at.join(' '));
    assert.ok(at.every((t, i) => !i || t > at[i - 1]), 'and each word comes after the one before');
  });
});

describe('a reel read by a narrator who does not say', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-heard-'));
  after(() => rmSync(dir, { recursive: true, force: true }));

  it('has when each word is said kept with its recording, and goes without where there is nothing to hear', async () => {
    const reel = join(dir, 'reel'), lines = ['Boil the kettle. Properly boiling.', 'Not a sound.'];
    mkdirSync(reel);
    writeFileSync(join(reel, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: lines.map((say) => ({ title: 'A', caption: 'A.', say })) }));
    const speaker = async (todo, _settings, _threads, onWav) => {
      for (const [i, { wav }] of todo.entries()) { writeFileSync(wav, wavOf(i ? Buffer.alloc(16000) : soundOf([[0.25, 1.15], [2.05, 3.05]], 3.4))); await onWav(wav, i ? 1 : 3.4); }
    };
    await record([reel], { log: () => {}, speaker });
    const { clips } = JSON.parse(readFileSync(join(reel, 'audio', 'manifest.json'), 'utf8'));
    assert.equal(clips[0].said.length, 5);
    assert.ok(Math.abs(clips[0].said[3] - 2.05) < 0.03, clips[0].said.join(' '));
    assert.equal('said' in clips[1], false);
  });
});
