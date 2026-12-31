// Writes the drawn answers (answers/<name>.json, answers/index.json) from the programs that draw them: npm run answers, or
// npm run answers -- why-does-popcorn-pop for some of them. Each is answers/draw/<name>.mjs, which gives `question`, `title`
// (what its first scene has over it, where that is not the question), `says` (the line said over each scene, or null where the scene keeps the picture it has), `seconds` (about how long each lasts) and
// draw(scene, t, px). Never edit the written files: change the program, and run this again (test/answers.test.js asks).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { momentsOf } from '../answers/grid.mjs';
import { DRAWN, written } from '../src/drawn.js';
import { pictureProblems } from '../src/pictures.js';

const FOLDER = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'answers'), DRAW = join(FOLDER, 'draw');
const round = (n) => Math.round(n * 1000) / 1000;

/** A mark of what an answer is written from: its program, and what draws and writes it. */
export const markOf = (name) => {
  const hash = createHash('sha256');
  for (const file of [join(DRAW, `${name}.mjs`), join(FOLDER, 'grid.mjs')]) hash.update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
  return hash.digest('hex').slice(0, 16);
};

/** Each label of a scene's `moments` once, with the share of the line it is there for; one that moves is written as often as it stands somewhere else. */
export function labelsOf(moments) {
  const last = moments.length - 1, open = new Map(), all = [];
  moments.forEach(({ labels }, i) => {
    const now = new Set();
    for (const { text, x, y } of labels) {
      const key = `${text}|${Math.round(x)}|${Math.round(y)}`;
      now.add(key);
      if (!open.has(key)) { const label = { text, x: Math.round(x), y: Math.round(y), from: i, to: i }; open.set(key, label); all.push(label); }
      open.get(key).to = i;
    }
    for (const key of open.keys()) if (!now.has(key)) open.delete(key);
  });
  // a share half a moment either side, so that a label is there for exactly its moments however the share is rounded
  return all.map(({ text, x, y, from, to }) => ({ text, x, y, ...(from ? { from: round((from - 0.5) / last) } : {}), ...(to < last ? { to: round((to + 0.49) / last) } : {}) }));
}

const apart = (a, b) => [1, 3, 5].reduce((sum, at) => sum + (parseInt(a.slice(at, at + 2), 16) - parseInt(b.slice(at, at + 2), 16)) ** 2, 0);
/**
 * The colours of `moments` and the place of each: where there are more than a picture may have, those least used are drawn as the nearest of the rest. One fewer than it may have, as a
 * page left open since before 26 Dec 2026 has no letter for the last, and would not play it.
 */
export function coloursOf(moments, most = DRAWN.colours - 1) {
  const used = new Map();
  for (const { cells } of moments) for (const c of cells) used.set(c, (used.get(c) ?? 0) + 1);
  const all = [...used.keys()], kept = new Set([...all].sort((a, b) => used.get(b) - used.get(a)).slice(0, most)), colours = all.filter((c) => kept.has(c));
  return { colours, place: new Map(all.map((c) => [c, colours.indexOf(kept.has(c) ? c : colours.reduce((best, one) => (apart(one, c) < apart(best, c) ? one : best)))])) };
}

/** One scene as a drawn picture (src/drawn.js), checked, drawn at `pace` moments a second, and `timed` as momentsOf has it. */
export function pictureOf(draw, scene, seconds, title = null, pace = undefined, timed = null) {
  const moments = momentsOf(draw, scene, seconds, pace, timed), { colours, place } = coloursOf(moments);
  const cells = moments.map((m) => Uint8Array.from(m.cells, (c) => place.get(c))), labels = labelsOf(moments);
  const picture = { type: 'drawn', colours, moments: cells.map((now, i) => written(now, cells[i - 1] ?? null)), ...(labels.length ? { labels } : {}), ...(title ? { title } : {}) };
  const problems = pictureProblems(picture);
  if (problems.length) throw new Error(`scene ${scene + 1}: ${problems.join('; ')}`);
  return picture;
}

/** Answer `name` as it is kept, from its program. */
export async function answerOf(name) {
  const { question, title = question, says, seconds, draw } = await import(pathToFileURL(join(DRAW, `${name}.mjs`)).href);
  return { question, from: markOf(name), scenes: says.map((say, i) => (say === null ? null : pictureOf(draw, i, seconds[i], i === 0 ? title : null))), says };
}

/** Every answer there is a program for. */
export const answerNames = () => readdirSync(DRAW).filter((file) => file.endsWith('.mjs')).map((file) => file.slice(0, -4)).sort();

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2), index = {};
  for (const name of answerNames()) {
    const file = join(FOLDER, `${name}.json`);
    let says;
    if (!asked.length || asked.includes(name)) {
      const { says: lines, ...answer } = await answerOf(name);
      says = lines;
      writeFileSync(file, `${JSON.stringify(answer)}\n`);
      console.log(`${name}: ${answer.scenes.filter(Boolean).length} scenes, ${Math.round(readFileSync(file).length / 1024)} KB`);
    } else says = (await import(pathToFileURL(join(DRAW, `${name}.mjs`)).href)).says;
    index[name] = { from: markOf(name), says };
  }
  writeFileSync(join(FOLDER, 'index.json'), `${JSON.stringify(index, null, 1)}\n`);
}
