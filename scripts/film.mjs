#!/usr/bin/env node
// Makes the film the press page gives away (site/art/what-is-pixel-reel.mp4) and the still it stands on, from the reel that
// says what Pixel Reel is as the live site is (reels/pixel-reel-till): npm run film
// A film is a copy, so it goes on saying what was so when it was made: it told writers "It's free" and "just ask Claude" for a
// month after neither was so (24 Dec 2026). So it carries the print of the reel it was made from, and test/press.test.js
// fails until it is made again after that reel changes. Needs ffmpeg and @napi-rs/canvas, as npm run video does.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { clipLookup } from '../src/reel.js';
import { GAP_MS, narrationMs, timeline } from '../src/timing.js';
import { readReel } from './reel-file.mjs';
import { renderVideo } from './video.mjs';
import { findFfmpeg } from './voices.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FILM = 'site/art/what-is-pixel-reel.mp4', FILM_STILL = 'site/art/film-poster.jpg', FILM_REEL = 'reels/pixel-reel-till';
/** The scene its still is from (from 1): the one that shows what can be asked, not a title, so the still says something by itself. */
const STILL_SCENE = 4;

/** The print of the reel the film is made from: its words and pictures, and how each line was read. */
export const filmPrint = (dir = join(ROOT, FILM_REEL)) => `from ${createHash('sha256').update(readFileSync(join(dir, 'reel.json'))).update(readFileSync(join(dir, 'audio', 'manifest.json'))).digest('hex').slice(0, 24)}`;

async function main() {
  const dir = join(ROOT, FILM_REEL), out = join(ROOT, FILM), tmp = mkdtempSync(join(tmpdir(), 'pixelreel-film-')), ffmpeg = findFfmpeg();
  const run = (...args) => {
    const { status, stderr } = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8' });
    if (status !== 0) throw new Error(`ffmpeg failed: ${stderr.trim()}`);
  };
  try {
    const made = join(tmp, 'film.mp4');
    const { seconds } = await renderVideo(dir, made, { scale: 3, log: console.log });
    run('-i', made, '-c', 'copy', '-movflags', '+faststart', '-metadata', `comment=${filmPrint()}`, out);
    const reel = await readReel(dir), clipFor = clipLookup(JSON.parse(readFileSync(join(dir, 'audio', 'manifest.json'), 'utf8')), join(dir, 'audio') + '/');
    const lengths = reel.scenes.map((s) => narrationMs(s, clipFor(s))), { starts } = timeline(lengths, GAP_MS);
    run('-ss', String((starts[STILL_SCENE - 1] + lengths[STILL_SCENE - 1] - 150) / 1000), '-i', made, '-frames:v', '1', '-q:v', '3', join(ROOT, FILM_STILL));
    console.log(`Wrote ${FILM} (${Math.round(seconds)} seconds) and ${FILM_STILL}`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err.message); process.exitCode = 1; });
}
