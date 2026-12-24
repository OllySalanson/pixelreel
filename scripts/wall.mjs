// The hundred films on the prices page's wall (site/js/wall.js): npm run wall, after an answer is drawn (npm run answers) or another
// scene is chosen (service/wall.mjs). Each is one scene of a drawn answer, a pixel to a cell of the drawing and no words on it, some
// moments of it one under another: the first three, which are the biggest at any price, have more of them.
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { drawn, DRAWN } from '../src/drawn.js';
import { FILM } from '../site/js/wall.js';
import { momentsOf, stripName, WALL } from '../service/wall.mjs';

const ROOT = new URL('../', import.meta.url), { wide, high } = FILM;

/** `frames` moments of the drawn picture `picture`, one under another: { cells, colours }, the number of each pixel's colour. */
export function stripOf(picture, frames) {
  const cells = new Uint8Array(wide * high * frames);
  for (let k = 0; k < frames; k++) {
    drawn(k / (frames - 1), { grid: (now) => { for (let y = 0; y < high; y++) cells.set(now.subarray(y * DRAWN.cols, y * DRAWN.cols + wide), (k * high + y) * wide); }, text: () => {} }, { ...picture, seconds: 1 });
  }
  return { cells, colours: picture.colours };
}

const chunk = (name, data) => {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

/** A picture `wide` across as a PNG of its own few colours. */
export function pngOf({ cells, colours }) {
  const deep = cells.length / wide, head = Buffer.alloc(13), rows = Buffer.alloc((wide + 1) * deep);
  head.writeUInt32BE(wide, 0); head.writeUInt32BE(deep, 4); head[8] = 8; head[9] = 3;   // eight bits a pixel, each the number of a colour
  for (let y = 0; y < deep; y++) rows.set(cells.subarray(y * wide, (y + 1) * wide), y * (wide + 1) + 1);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('PLTE', Buffer.from(colours.map((c) => c.slice(1)).join(''), 'hex')), chunk('IDAT', deflateSync(rows, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const art = new URL('site/art/', ROOT), made = new Set();
let all = 0;
for (const [i, film] of WALL.entries()) {
  const picture = JSON.parse(readFileSync(new URL(`answers/${film.name}.json`, ROOT), 'utf8')).scenes[film.scene], file = `${stripName(film)}.png`;
  const png = pngOf(stripOf(picture, momentsOf(i)));
  writeFileSync(new URL(file, art), png); made.add(file);
  all += png.length;
}
for (const file of readdirSync(art)) if (/^wall-/.test(file) && !made.has(file)) unlinkSync(new URL(file, art));
console.log(`${WALL.length} strips, ${Math.round(all / 1024)} KB in all`);
