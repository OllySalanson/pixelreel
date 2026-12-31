// Writes the pictures of the website's drawn reels (reels/<name>/reel.json) from the programs that draw them (reels/<name>/draw.mjs):
// npm run drawn-reels, or npm run drawn-reels -- the-big-bang for some of them. A program gives `title`, which its first scene has over it, and
// draw(scene, t, px), as an answer's does (scripts/answers.mjs). One that is a `film` goes on moving through the pause after each line, so t is a
// share of all the time its scene is seen, and may say its own `pace`, in drawings a second; its title may be null, where its first picture has words of its own. The words are kept in reel.json, and changed there. Never edit the
// written pictures: change the program, and run this again (test/drawn-reels.test.js asks).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GAP_MS, MIN_SCENE_MS } from '../src/timing.js';
import { moment, momentsOf } from '../answers/grid.mjs';
import { pictureOf } from './answers.mjs';

const REELS = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'reels');

/** Every reel there is a program for. */
export const drawnReels = () => readdirSync(REELS).filter((name) => existsSync(join(REELS, name, 'draw.mjs'))).sort();

/**
 * When, in the reading `was` of a line, whatever is said at second `t` of the reading `now` was said, each { seconds, said }: word by word, and evenly between two words. After the last word
 * both run on alike to the end of the line, and beyond it second for second.
 */
export function wordFor(was, now) {
  const both = was.said && now.said && was.said.length === now.said.length, points = [[0, 0]];
  if (both) now.said.forEach((t, i) => { const [a, b] = points.at(-1); if (t > a && was.said[i] > b && t < now.seconds && was.said[i] < was.seconds) points.push([t, was.said[i]]); });
  points.push([now.seconds, was.seconds]);
  return (t) => {
    if (t >= now.seconds) return was.seconds + t - now.seconds;
    const i = points.findIndex(([at]) => at > t), [a, b] = points[i - 1], [c, d] = points[i];
    return b + ((t - a) * (d - b)) / (c - a);
  };
}

/** Every moment of a scene whose line lasts `seconds`, as momentsOf() has them, each as it was drawn for what is said then: `timed` is how long the reading it was timed to lasted, and wordFor() from this one to that. */
const wordsOf = (draw, scene, seconds, pace, timed) => momentsOf(() => {}, scene, seconds, pace).map((_, i, all) => moment(draw, scene, timed.at((i / (all.length - 1)) * seconds) / timed.seconds, timed.seconds));

/** The recordings of reel `name` that its drawing was timed to, where they are not those it has now (reels/<name>/timed.json, { text, seconds, said } each): a new reading of a line has a rhythm of its own, and its picture is to come on the same word. */
const timedTo = (name) => { const file = join(REELS, name, 'timed.json'); return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []; };

/** The recording of each line of reel `name`, as it is read: what paces the drawing. */
function clipsOf(name, scenes) {
  const { clips } = JSON.parse(readFileSync(join(REELS, name, 'audio', 'manifest.json'), 'utf8'));
  return scenes.map(({ say }) => {
    const clip = clips.find(({ text }) => text === say);
    if (!clip) throw new Error(`${name}: nobody has read "${say}" yet`);
    return clip;
  });
}

/** Reel `name` as it is kept, with its pictures from its program. */
export async function drawnReel(name) {
  const reel = JSON.parse(readFileSync(join(REELS, name, 'reel.json'), 'utf8')), clips = clipsOf(name, reel.scenes), seconds = clips.map((clip) => clip.seconds), before = timedTo(name);
  const { title, draw, pace, film = false } = await import(pathToFileURL(join(REELS, name, 'draw.mjs')).href);
  const seen = (said) => (film ? Math.round(Math.max(MIN_SCENE_MS, said * 1000) + GAP_MS) / 1000 : said);
  const timed = clips.map((clip) => { const was = before.find(({ text }) => text === clip.text); return was ? { seconds: seen(was.seconds), at: wordFor(was, clip) } : null; });
  seconds.forEach((said, i) => { seconds[i] = seen(said); });
  // and each told how long its line lasts: with nothing said the player goes through it in six seconds (src/drawn.js), and it stood still for the rest (26 Dec 2026)
  return { ...reel, scenes: reel.scenes.map((scene, i) => ({ ...scene, picture: { ...pictureOf(draw, i, seconds[i], i === 0 ? title : null, pace, timed[i] ? wordsOf(draw, i, seconds[i], pace, timed[i]) : undefined), seconds: seconds[i] } })) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2);
  for (const name of asked.length ? asked : drawnReels()) {
    const text = `${JSON.stringify(await drawnReel(name), null, 1)}\n`;
    writeFileSync(join(REELS, name, 'reel.json'), text);
    console.log(`${name}: ${Math.round(text.length / 1024)} KB`);
  }
}
