// The pictures beside the home page's things to try, site/art/film-<answer>.png: npm run films, after an answer is drawn (npm run
// answers) or another scene of one is chosen (TRY_FILMS in service/tries.mjs). Each is one scene of that answer's own film as it
// ends, a pixel to a cell of the drawing, with no words on it: what is beside a question is what is watched when it is pressed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';
import { drawn, DRAWN } from '../src/drawn.js';
import { FILM, filmName, filmOf } from '../service/tries.mjs';

const ROOT = new URL('../', import.meta.url), { wide, high } = FILM;

/** A drawn picture as it ends: { cells, colours }, the number of each pixel's colour, row by row. */
export function stillOf(picture) {
  const cells = new Uint8Array(wide * high);
  drawn(0, { still: true, grid: (now) => { for (let y = 0; y < high; y++) cells.set(now.subarray(y * DRAWN.cols, y * DRAWN.cols + wide), y * wide); }, text: () => {} }, picture);
  return { cells, colours: picture.colours };
}

const chunk = (name, data) => {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

/** One as a PNG of its own few colours, a third the size of one with every colour there is. */
export function pngOf({ cells, colours }) {
  const head = Buffer.alloc(13), rows = Buffer.alloc((wide + 1) * high);
  head.writeUInt32BE(wide, 0); head.writeUInt32BE(high, 4); head[8] = 8; head[9] = 3;   // eight bits a pixel, each the number of a colour
  for (let y = 0; y < high; y++) rows.set(cells.subarray(y * wide, (y + 1) * wide), y * (wide + 1) + 1);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('PLTE', Buffer.from(colours.map((c) => c.slice(1)).join(''), 'hex')), chunk('IDAT', deflateSync(rows, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** The same back from its file, for a test: how small it is squeezed may differ from one machine to the next, its pixels never. */
export function readFilm(png) {
  const parts = {};
  for (let at = 8; at < png.length;) { const size = png.readUInt32BE(at), name = png.toString('latin1', at + 4, at + 8); parts[name] = png.subarray(at + 8, at + 8 + size); at += size + 12; }
  const rows = inflateSync(parts.IDAT), cells = new Uint8Array(wide * high);
  for (let y = 0; y < high; y++) cells.set(rows.subarray(y * (wide + 1) + 1, (y + 1) * (wide + 1)), y * wide);
  return { cells, colours: parts.PLTE.toString('hex').match(/.{6}/g).map((c) => `#${c}`) };
}

/** The drawn picture that `film` (filmOf) is a still of. */
export const pictureFor = ({ name, scene }) => JSON.parse(readFileSync(new URL(`answers/${name}.json`, ROOT), 'utf8')).scenes[scene];
export const fileOf = ({ name }) => new URL(`site/art/film-${name}.png`, ROOT);
export const isDrawn = (words) => existsSync(new URL(`answers/${filmName(words)}.json`, ROOT));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { TRY_ONE, TRY_MORE } = await import('../service/site.mjs');
  let all = 0, n = 0;
  for (const words of [...TRY_ONE, ...TRY_MORE]) {
    const film = filmOf(words);
    if (!film) { if (isDrawn(words)) console.log(`"${words}" is drawn, and has no scene chosen for it in TRY_FILMS (service/tries.mjs)`); continue; }
    const png = pngOf(stillOf(pictureFor(film)));
    writeFileSync(fileOf(film), png);
    all += png.length; n += 1;
  }
  console.log(`${n} pictures, ${Math.round(all / 1024)} KB in all, ${(all / n / 1024).toFixed(1)} KB each`);
}
