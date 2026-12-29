// Writes the pictures of the website's drawn reels (reels/<name>/reel.json) from the programs that draw them (reels/<name>/draw.mjs):
// npm run drawn-reels, or npm run drawn-reels -- the-big-bang for some of them. A program gives `title`, which its first scene has over it, and
// draw(scene, t, px), as an answer's does (scripts/answers.mjs). One that is a `film` goes on moving through the pause after each line, so t is a
// share of all the time its scene is seen, and may say its own `pace`, in drawings a second; its title may be null, where its first picture has words of its own. The words are kept in reel.json, and changed there. Never edit the
// written pictures: change the program, and run this again (test/drawn-reels.test.js asks).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GAP_MS, MIN_SCENE_MS } from '../src/timing.js';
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
  const { title, draw, pace, film = false } = await import(pathToFileURL(join(REELS, name, 'draw.mjs')).href);
  if (film) seconds.forEach((said, i) => { seconds[i] = Math.round(Math.max(MIN_SCENE_MS, said * 1000) + GAP_MS) / 1000; });
  // and each told how long its line lasts: with nothing said the player goes through it in six seconds (src/drawn.js), and it stood still for the rest (26 Dec 2026)
  return { ...reel, scenes: reel.scenes.map((scene, i) => ({ ...scene, picture: { ...pictureOf(draw, i, seconds[i], i === 0 ? title : null, pace), seconds: seconds[i] } })) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2);
  for (const name of asked.length ? asked : drawnReels()) {
    const text = `${JSON.stringify(await drawnReel(name), null, 1)}\n`;
    writeFileSync(join(REELS, name, 'reel.json'), text);
    console.log(`${name}: ${Math.round(text.length / 1024)} KB`);
  }
}
