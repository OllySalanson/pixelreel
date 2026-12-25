import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Reels, recordWith } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';
import { findFfmpeg, speakSpeechify, SpeechifyTurns } from '../scripts/voices.mjs';
import { toneWav } from './tone.js';

const ffmpeg = (() => { try { return findFfmpeg(); } catch { return null; } })();
const LINES = ['Line one is about the salt in rocks.', 'Line two is about the rain on them.', 'Line three is about the long rivers.', 'Line four is about the warm sun.', 'Line five is about the salty sea.', 'Line six is about the whole of it.'];
const line = (text) => LINES.indexOf(text) + 1;

/** A reel of six lines whose voice stops for good at line `from`, its words checked by the time `check` lines are read (null: nobody checks them, 0: not until it is read): who read each line in turn, and what it is at the end. */
async function read({ from, check }) {
  const dir = mkdtempSync(join(tmpdir(), 'half-read-')), order = [], turns = new SpeechifyTurns({ gap: 1 });
  let answer;
  const answered = new Promise((ok) => { answer = ok; });
  const speaker = async (todo, settings, threads, onDone) => {
    if (settings.engine === 'speechify') {
      return speakSpeechify(todo, settings, onDone, {
        key: 'k3y', patience: 40, turns,
        fetch: (url, { body, signal }) => {
          const { input } = JSON.parse(body);
          if (line(input) >= from) return new Promise((ok, fail) => signal.addEventListener('abort', () => fail(signal.reason)));
          return Promise.resolve(Response.json({ audio_data: toneWav(input.length * 0.06).toString('base64'), billable_characters_count: input.length }));
        }
      });
    }
    for (const { text, wav } of todo) { writeFileSync(wav, toneWav(text.length * 0.06)); await onDone(wav); }
  };
  const real = recordWith(speaker);
  const reels = new Reels({
    store: new DiskStore(dir), narrators: ['imogen'], usual: 'imogen', videoAfterVoice: false, video: async (d, out) => writeFileSync(out, 'x'), log: () => {},
    wait: (ms) => new Promise((ok) => { setTimeout(ok, ms / 100); }),
    ...(check === null ? {} : { facts: async () => { await answered; return { words: [], refused: 0, taught: null, questioned: 0, cents: 0 }; } }),
    record: (folder, log, onLine, more) => real(folder, log, (done, of, clip, characters) => {
      order.push(`${characters ? 'Imogen' : 'Peter'} ${line(clip.text)}`);
      if (order.length === check) answer();
      return onLine(done, of, clip, characters);
    }, more)
  });
  try {
    const { id } = await reels.begin('Why is the sea salty', { narrator: 'imogen' });
    await reels.write(id, { format: 'pixelreel/1', title: 'Why is the sea salty', scenes: LINES.map((say, i) => ({ title: `Part ${i + 1}`, caption: `Part ${i + 1}.`, say, picture: { type: 'big', text: `PART ${i + 1}` } })) }, { asked: 'Why is the sea salty?' });
    await reels.idle();
    const { state, narrator, stoodFor } = await reels.status(id), { voice, clips } = await reels.manifest(id);
    const sounds = new Set(clips.map(({ file }) => readFileSync(join(dir, 'reels', id, 'audio', file)).length > 500));
    return { order: order.join(', '), end: { state, narrator, stoodFor, voice, lines: clips.map((c) => line(c.text)), heard: [...sounds] } };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// a reel begins with its fact check out, and its lines are read one at a time until that is back: whoever listened had lines 1 to 3 in one voice, and then silence as Peter read all three again (25 Dec 2026)
describe('a voice that gives up half way', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
  const END = { state: 'ready', narrator: undefined, stoodFor: 'imogen', voice: 'peter_yearsley', lines: [1, 2, 3, 4, 5, 6], heard: [true] };

  it('is followed by Peter from the line nobody has heard, and he reads the rest again at the end, however long the check of its words takes', async () => {
    const whole = 'Imogen 1, Imogen 2, Imogen 3, Peter 4, Peter 5, Peter 6, Peter 1, Peter 2, Peter 3';
    for (const check of [null, 0, 2, 5]) {
      const { order, end } = await read({ from: 4, check });
      assert.equal(order, whole, `checked by line ${check}`);
      assert.deepEqual(end, END, `checked by line ${check}`);
    }
  });
});
