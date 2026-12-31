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
import { slowed } from '../scripts/pace.mjs';
import { asItWas, calmed, clipFile, evened, isAt, longerBy } from '../scripts/voices.mjs';
import { lastingOf } from './lasting.mjs';
import { MENDS } from './mends.mjs';

/** The answers whose film was first read by somebody else: Peter has nothing of those but what is here, so all of each is. */
export const WHOLE = ['how-do-fireflies-glow', 'why-do-songs-get-stuck-in-your-head', 'why-do-traffic-jams-come-from-nowhere', 'why-does-popcorn-pop'];

const HERE = new URL('../answers/voice/audio/', import.meta.url), SLOWED = new URL('../answers/voice/slowed/', import.meta.url);
const listIn = (folder) => { try { return JSON.parse(readFileSync(new URL('manifest.json', folder), 'utf8')); } catch { return { clips: [] }; } };   // none kept: each is read as it is first asked for

/** Every line Peter is to have read for here, once each: but for those there is only a slowed recording of (answers/voice/slowed), whose films stay slow until one is taken out of there and read again. */
export const spokenLines = () => {
  const slowed = new Set(listIn(SLOWED).clips.map(({ text }) => text));
  return [...new Set([...MENDS.map(({ say }) => say), ...WHOLE.flatMap((name) => lastingOf(name).scenes.map(({ say }) => say))])].filter((say) => say && !slowed.has(say));
};

/**
 * The recordings kept in `folders`: { manifest, sound(file) }, whose voice they are and the `clips` of them all, as in the manifest.json of each, and the bytes of one of them, or null where there is none of that name.
 */
export function spoken(...folders) {
  const from = folders.length ? folders : [HERE, SLOWED], lists = from.map(listIn), at = new Map(lists.flatMap(({ clips }, i) => clips.map(({ file }) => [file, from[i]])));
  return { manifest: { ...lists[0], clips: lists.flatMap(({ clips }) => clips) }, sound: async (file) => (at.has(file) ? readFile(new URL(file, at.get(file))).catch(() => null) : null) };
}

/** The paces a kept film may be at, the best first: its narrator's own (31 Dec 2026), and the calm one of 26 to 31 Dec 2026, for one with a line that there is no other recording of (scripts/pace.mjs). */
export const PACES = ['natural', 'calm'];

/**
 * The clips of `manifest` as they are at the loudness of today and at `pace`, no film being at two: 'natural', where a line that was kept only slowed is left out, or 'calm', where each of
 * the others is slowed as those were. One that has to be made so has the name its recording is kept under as `was`, and how many times as long it is to last as `by`: Peter's from before every narrator was
 * as loud as the next (scripts/loudness.mjs) are a third as loud (`quiet`), and one that races is eased. At 'read' they are as at 'natural', and each as fast as it was read, for whoever cannot wait for that.
 */
export const evenly = (manifest, pace = 'natural') => (manifest?.clips ?? []).flatMap((clip) => {
  if (clip && calmed(manifest) && isAt(clip, manifest, 'calm')) return pace === 'calm' ? [clip] : [];
  // and named so whether or not its plain numbers were given in words, as one that was not is no recording of today's
  const plain = clip?.file ? [true, 'numbers', false].find((how) => asItWas(clip.text, manifest, how).includes(clip.file) || (pace === 'calm' && clip.file === clipFile(clip.text, { ...manifest, pace: 'natural' }, undefined, how))) : undefined;
  if (plain === undefined) return [clip];
  const quiet = clip.file === clipFile(clip.text, manifest, null, plain), at = { ...manifest, pace }, by = pace === 'read' ? 1 : longerBy(at, clip.text, clip.seconds);
  return pace === 'read' && !quiet ? [clip] : [{ ...slowed(clip, by), file: clipFile(clip.text, at, undefined, plain, pace !== 'read'), was: clip.file, by, quiet }];
});

/** The recording `bytes`, as loud as the rest and `by` times as long. Throws where how loud it is cannot be told, as with too many at it at once: a quiet one kept for a loud one would be quiet for good. */
export async function evener(bytes, by = 1) {
  const dir = await mkdtemp(join(tmpdir(), 'pixelreel-even-')), [was, now] = ['was.mp3', 'now.mp3'].map((name) => join(dir, name));
  try {
    await writeFile(was, bytes);
    if ((await evened(was, now, by)) === null) throw new Error('how loud it is could not be told');
    return await readFile(now);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
