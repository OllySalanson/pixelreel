// The hundred little reels (site/js/films.js): npm run wall, after an answer is drawn (npm run answers) or another
// scene is chosen (service/wall.mjs). Each is one scene of a drawn answer, a pixel to a cell of the drawing and no words on it, some
// moments of it one under another: the first three, which are the biggest at any price, have more of them. They go in three packs
// (site/art/wall-<n>.films, `unpack` in films.js), so that a page asks for three files and not a hundred, and what it plays first is here first.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { drawn, DRAWN } from '../src/drawn.js';
import { FILM, PACKS } from '../site/js/films.js';
import { pngOf } from '../service/still.mjs';
import { momentsOf, WALL } from '../service/wall.mjs';

const ROOT = new URL('../', import.meta.url), { wide, high } = FILM;

/** `frames` moments of the drawn picture `picture`, one under another: { cells, colours }, the number of each pixel's colour. */
export function stripOf(picture, frames) {
  const cells = new Uint8Array(wide * high * frames);
  for (let k = 0; k < frames; k++) {
    drawn(k / (frames - 1), { grid: (now) => { for (let y = 0; y < high; y++) cells.set(now.subarray(y * DRAWN.cols, y * DRAWN.cols + wide), (k * high + y) * wide); }, text: () => {} }, { ...picture, seconds: 1 });
  }
  return { cells, colours: picture.colours };
}

/** A pack of films ([{ words, png }]), as `unpack` (site/js/films.js) takes it apart. */
export function packed(films) {
  const list = Buffer.from(JSON.stringify(films.map(({ words, png }) => [words, png.length]))), long = Buffer.alloc(4);
  long.writeUInt32BE(list.length);
  return Buffer.concat([long, list, ...films.map(({ png }) => png)]);
}

/** The strip of film `i` of the wall, from its answer as that is drawn now. */
export const stripAt = (i) => stripOf(JSON.parse(readFileSync(new URL(`answers/${WALL[i].name}.json`, ROOT), 'utf8')).scenes[WALL[i].scene], momentsOf(i));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const films = WALL.map(({ words }, i) => ({ words, png: pngOf({ wide, ...stripAt(i) }) }));
  for (const [k, last] of PACKS.entries()) {
    const pack = packed(films.slice(PACKS[k - 1] ?? 0, last));
    writeFileSync(new URL(`site/art/wall-${last}.films`, ROOT), pack);
    console.log(`wall-${last}.films: ${Math.round(pack.length / 1024)} KB`);
  }
}
