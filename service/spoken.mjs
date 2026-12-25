// What Peter has read of the answers' films to be kept here, with their drawings (answers/voice): every line of one that has been put right since it was
// recorded (mends.mjs), so that nobody who presses it waits for a line to be read. On 25 Dec 2026 the first press of "Why does honey never go off?" stood on
// "This line is still being recorded" for 15 seconds, and 66 of the 117 kept films had a line that nobody had read.
//
// A line put right, or a new name in WHOLE, is read by `npm run voices answers/voice`, which reads only what is new and takes away what is said no more
// (docs/voices.md, "The answers' own lines"). test/spoken.test.js fails until it has been, so no release goes out with a line to wait for.
import { readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clipFile, evened } from '../scripts/voices.mjs';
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

/**
 * The clips of `manifest` under the names they have at the loudness of today. One made before every narrator was as loud as the next (scripts/loudness.mjs)
 * has the name its recording is kept under as `quiet`: Peter's of then are a third as loud, so one of his lines beside one of today would make anybody jump.
 */
export const evenly = (manifest) => (manifest?.clips ?? []).map((clip) => {
  const plain = clip?.file ? [true, false].find((how) => clip.file === clipFile(clip.text, manifest, null, how)) : undefined;   // and named so whether or not its plain numbers were given in words
  return plain === undefined ? clip : { ...clip, file: clipFile(clip.text, manifest, undefined, plain), quiet: clip.file };
});

/** The recording `bytes`, as loud as the rest. Throws where that cannot be told of it, as with too many at it at once: a quiet one kept for a loud one would be quiet for good. */
export async function louder(bytes) {
  const dir = await mkdtemp(join(tmpdir(), 'pixelreel-loud-')), [was, now] = ['was.mp3', 'now.mp3'].map((name) => join(dir, name));
  try {
    await writeFile(was, bytes);
    if ((await evened(was, now)) === null) throw new Error('how loud it is could not be told');
    return await readFile(now);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
