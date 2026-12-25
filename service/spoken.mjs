// What Peter has read of the answers' films to be kept here, with their drawings (answers/voice): every line of one that has been put right since it was
// recorded (mends.mjs), so that nobody who presses it waits for a line to be read. On 25 Dec 2026 the first press of "Why does honey never go off?" stood on
// "This line is still being recorded" for 15 seconds, and 60 of the 80 films had a line that nobody had read.
//
// A line put right, or a new name in WHOLE, is read by `npm run voices answers/voice`, which reads only what is new and takes away what is said no more
// (docs/voices.md, "The answers' own lines"). test/spoken.test.js fails until it has been, so no release goes out with a line to wait for.
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { lastingOf } from './lasting.mjs';
import { MENDS } from './mends.mjs';

/** The answers whose film was first read by somebody else: Peter has nothing of those but what is here, so all of each is. */
export const WHOLE = ['how-do-fireflies-glow', 'why-do-songs-get-stuck-in-your-head', 'why-do-traffic-jams-come-from-nowhere', 'why-does-popcorn-pop'];

/** Every line to be kept here, once each. */
export const spokenLines = () => [...new Set([...MENDS.map(({ say }) => say), ...WHOLE.flatMap((name) => lastingOf(name).scenes.map(({ say }) => say))])].filter(Boolean);

const HERE = new URL('../answers/voice/audio/', import.meta.url);

/** The recordings kept in `folder`: { manifest, sound(file) }, its manifest.json (whose voice it is, and its `clips`), and the bytes of one of them, or null where there is none of that name. */
export function spoken(folder = HERE) {
  let manifest = { clips: [] };
  try { manifest = JSON.parse(readFileSync(new URL('manifest.json', folder), 'utf8')); } catch { /* none kept: each is read as it is first asked for */ }
  const files = new Set(manifest.clips.map(({ file }) => file));
  return { manifest, sound: async (file) => (files.has(file) ? readFile(new URL(file, folder)).catch(() => null) : null) };
}
