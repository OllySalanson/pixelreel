// Writes the pictures of the website's drawn reels (reels/<name>/reel.json) from the programs that draw them (reels/<name>/draw.mjs):
// npm run drawn-reels, or npm run drawn-reels -- the-big-bang for some of them. A program gives `title`, which its first scene has over it (or none), and
// draw(scene, t, px), as an answer's does (scripts/answers.mjs); and where its pictures go on once a line is read, `after`, for how many seconds, and `pace`, how many moments a second. The words are kept in reel.json, and changed there. Never edit the
// written pictures: change the program, and run this again (test/drawn-reels.test.js asks).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MIN_SCENE_MS } from '../src/timing.js';
import { pictureOf } from './answers.mjs';

const REELS = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'reels');

/** Every reel there is a program for. */
export const drawnReels = () => readdirSync(REELS).filter((name) => existsSync(join(REELS, name, 'draw.mjs'))).sort();

/** How long each line of reel `name` lasts, as it is read: what paces the drawing. */
function secondsOf(name, scenes) {
  const { clips } = JSON.parse(readFileSync(join(REELS, name, 'audio', 'manifest.json'), 'utf8'));
  return scenes.map(({ say }) => {
    const clip = clips.find(({ text }) => text === say);
    if (!clip) throw new Error(`${name}: nobody has read "${say}" yet`);
    return clip.seconds;
  });
}

/** Reel `name` as it is kept, with its pictures from its program. */
export async function drawnReel(name) {
  const reel = JSON.parse(readFileSync(join(REELS, name, 'reel.json'), 'utf8')), seconds = secondsOf(name, reel.scenes);
  const { title = null, draw, after = 0, pace } = await import(pathToFileURL(join(REELS, name, 'draw.mjs')).href);
  const lasts = (i) => (after ? Math.round((Math.max(seconds[i], MIN_SCENE_MS / 1000) + after) * 100) / 100 : seconds[i]);
  // and each told how long its line lasts: with nothing said the player goes through it in six seconds (src/drawn.js), and it stood still for the rest (26 Dec 2026)
  return { ...reel, scenes: reel.scenes.map((scene, i) => ({ ...scene, picture: { ...pictureOf(draw, i, lasts(i), !after && i === 0 ? title : null, pace), seconds: lasts(i) } })) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2);
  for (const name of asked.length ? asked : drawnReels()) {
    const text = `${JSON.stringify(await drawnReel(name), null, 1)}\n`;
    writeFileSync(join(REELS, name, 'reel.json'), text);
    console.log(`${name}: ${Math.round(text.length / 1024)} KB`);
  }
}
