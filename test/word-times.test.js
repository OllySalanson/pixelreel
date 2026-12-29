// A narrator who says when each word is said (Speechify's speech_marks) has every picture timed by it, not by a guess from the letters.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findFfmpeg, main as record, speakSpeechify } from '../scripts/voices.mjs';
import { paceReel } from '../service/pacing.mjs';
import { spokenAt, spokenWords, wordTimes } from '../src/said.js';

/** What Speechify gives with a line whose words each take `each` ms, but for those named in `slow`. */
const marksOf = (say, each = 300, slow = {}) => {
  let at = 0;
  return [...say.matchAll(/\S+/g)].map((m) => { const start = at; at += slow[m[0]] ?? each; return { type: 'word', start: m.index, end: m.index + m[0].length, start_time: start, end_time: at, value: m[0] }; });
};
/** A hum, as a WAV: silence is no voice, and is not kept (noVoiceIn). */
const wavOf = (seconds, rate = 8000) => {
  const n = Math.round(seconds * rate), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(i % 40 < 20 ? 3000 : -3000, 44 + i * 2);
  return b;
};
let ffmpeg = null;
try { ffmpeg = findFfmpeg(); } catch { /* those that need it are skipped */ }

describe('when each word is said', () => {
  it('is taken from the narrator, one moment for each word of the line', () => {
    const say = "Pay £212.40 by 10 January, or it's late.";
    const times = wordTimes(say, marksOf(say, 300, { '£212.40': 2100 }));
    assert.equal(times.length, spokenWords(say).length);
    assert.deepEqual(times, [0, 0.3, 2.4, 2.7, 3, 3.3, 3.6, 3.9]);
    // a mark that holds several words is shared out between them
    const ring = 'Ring 0800 111 999, now.', whole = [{ start: 0, end: 4, start_time: 0, end_time: 1000 }, { start: 5, end: 18, start_time: 1000, end_time: 3600 }, { start: 19, end: 23, start_time: 3600, end_time: 4000 }];
    assert.deepEqual(wordTimes(ring, whole), [0, 1, 2, 2.8, 3.6]);
  });

  it('is left to be worked out where the narrator says nothing of it, or not of the whole line', () => {
    const say = 'One two three.', marks = marksOf(say);
    for (const bad of [undefined, null, 'no', [], marks.slice(1), marks.slice(0, 2), marks.map((m, i) => ({ ...m, start_time: 900 - i * 300 })), marks.map(({ start_time: _, ...m }) => m)]) assert.equal(wordTimes(say, bad), null, JSON.stringify(bad));
    assert.equal(wordTimes('', marks), null);
    assert.deepEqual(spokenAt(['three'], say, 2, { said: [0, 1] }), spokenAt(['three'], say, 2), 'times for some other line are not used');
  });

  it('sets a picture going on its word, however long the word before it took', () => {
    // she lingers over the sum: by the letters alone, the bailiff came in more than a second before he was spoken of
    const say = 'Pay £212.40 by Friday, or the bailiff may come.', said = wordTimes(say, marksOf(say, 300, { '£212.40': 2600 }));
    const things = [{ id: 'you', is: 'person', spot: 'left' }, { id: 'him', is: 'man', spot: 'right' }], stage = { type: 'stage', place: 'room', things, moves: [{ do: 'arrive', who: 'him', cue: 'bailiff' }] };
    const rows = [['Friday', '£212.40'], ['Bailiff', 'After that']];
    const raw = { format: 'pixelreel/1', title: 'T', scenes: [{ title: 'A', caption: 'A.', say, picture: stage }] }, clip = { text: say, file: 'a.mp3', seconds: 5 };
    const [exact, guess] = [{ ...clip, said }, clip].map((one) => paceReel(raw, { clips: [one] }).scenes[0].picture.moves[0].at);
    assert.equal(exact, 3.9, 'a quarter of a second before "bailiff", which is said at 4.1');
    assert.ok(guess < 3.3, `by the letters: ${guess}`);
    const table = paceReel({ ...raw, scenes: [{ ...raw.scenes[0], picture: { type: 'table', rows } }] }, { clips: [{ ...clip, said }] }).scenes[0].picture;
    assert.ok(Math.abs((table.times?.[1] ?? table.start + table.every) - 3.85) < 0.11, JSON.stringify(table));
  });
});

describe('keeping when each word is said', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-words-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const lines = ['Hello there.', 'Pay £9 now.'], reel = join(dir, 'reel');
  mkdirSync(reel);
  writeFileSync(join(reel, 'reel.json'), JSON.stringify({ format: 'pixelreel/1', title: 'T', scenes: lines.map((say) => ({ title: 'A', caption: say, say })) }));
  const clips = () => JSON.parse(readFileSync(join(reel, 'audio', 'manifest.json'), 'utf8')).clips;

  it('has the times Speechify sends kept with each recording, and still there when nothing is read again', async () => {
    const asked = [], told = [];
    const fetch = async (_url, { body }) => {
      const { input } = JSON.parse(body);
      asked.push(input);
      return Response.json({ audio_data: wavOf(1).toString('base64'), billable_characters_count: input.length, speech_marks: { type: 'sentence', chunks: marksOf(input) } });
    };
    const speaker = (given, settings, _threads, onDone) => speakSpeechify(given, settings, onDone, { key: 'k3y', fetch });
    const run = () => record([reel, '--engine', 'speechify'], { log: () => {}, onClip: (clip) => told.push(clip.said), speaker });
    await run();
    assert.deepEqual(clips().map((c) => [c.text, c.said]), [['Hello there.', [0, 0.3]], ['Pay £9 now.', [0, 0.51, 1.03]]]);
    assert.deepEqual(told, [[0, 0.3], [0, 0.51, 1.03]], 'and whoever is waiting for each line is told');
    const before = clips();
    await run();
    assert.deepEqual([clips(), asked.length], [before, 2]);
  });
});
