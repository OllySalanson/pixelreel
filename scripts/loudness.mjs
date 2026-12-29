// Brings recordings to one loudness, so that no narrator is quieter than the next.
// Peter was recorded at about -30 LUFS and Imogen at -15, so a reel of the site's own was a third as loud as the one somebody then
// made of theirs, and hard to hear on a phone at all (24 Dec 2026). A recording gets one steady gain; only a peak that would go over
// the top is held down. npm run voices does this as it records, and to what was recorded before. A downloaded video is brought to the same (scripts/video.mjs).
import { spawn } from 'node:child_process';

/** What a recording is brought to, in LUFS: about what phones, podcasts and video sites expect. */
export const LOUD = -16;
/** The highest a peak may go, as a share of the most there is: -1.5 dB. */
const TOP = 0.84;
/** The most a recording is turned up or down, in dB: one that needs more is nearly silent, and has only its hiss to turn up. */
const MOST = 24;
/** What is near enough, in dB: nobody hears it. */
const NEAR = 1;

/** The longest ffmpeg may take over one recording, in ms: it needs under a second, and one that never ended kept its reel, and all waiting behind it, for good. */
export const FFMPEG_MS = 60_000;
/** What to start ffmpeg with, so that it is stopped after `within` ms. One that was stopped closes with no code. */
export const ending = (within) => ({ timeout: within, killSignal: 'SIGKILL' });

/** How loud the recording at `file` is, in LUFS, or null for one with nothing to hear in it, or that cannot be told `within` its time. Never throws. */
export const loudnessOf = (ffmpeg, file, within = FFMPEG_MS) => new Promise((ok) => {
  const child = spawn(ffmpeg, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'], ...ending(within) });
  let said = '';
  child.stderr.on('data', (data) => { said = (said + data).slice(-4000); });   // what it comes to is said at the end
  child.on('error', () => ok(null));
  child.on('close', () => {
    const loud = Number([...said.matchAll(/^\s+I:\s+(-?[\d.]+) LUFS/gm)].at(-1)?.[1] ?? NaN);
    ok(loud > -69 ? loud : null);
  });
});

/** The ffmpeg filter that brings a recording as loud as `now` (loudnessOf) to LOUD, or null for one that is, or cannot be. */
export function levelled(now) {
  const gain = now === null ? 0 : LOUD - now;
  if (Math.abs(gain) < NEAR || Math.abs(gain) > MOST) return null;
  return `volume=${gain.toFixed(1)}dB,alimiter=limit=${TOP}:attack=5:release=50:level=disabled`;
}
