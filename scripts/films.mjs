// The stills on the examples' wall (service/examples.mjs) and beside the home page's things to try, site/art/film-<answer>.png, and the picture for a link to the wall: npm run films, after an
// answer is drawn (npm run answers) or another scene of one is chosen (TRY_FILMS in service/tries.mjs). Each is one scene of that answer's own
// film as it ends, a pixel to a cell of the drawing, with no words on it: what is over a question is what is watched when it is pressed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';
import { drawn, DRAWN } from '../src/drawn.js';
import { momentsOf } from '../answers/grid.mjs';
import { FILM, filmName, filmOf } from '../service/tries.mjs';
import { drawLetter } from './letter-film.mjs';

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
  const rows = inflateSync(parts.IDAT), wide = parts.IHDR.readUInt32BE(0), high = parts.IHDR.readUInt32BE(4), cells = new Uint8Array(wide * high);
  for (let y = 0; y < high; y++) cells.set(rows.subarray(y * (wide + 1) + 1, (y + 1) * (wide + 1)), y * wide);
  return { cells, colours: parts.PLTE.toString('hex').match(/.{6}/g).map((c) => `#${c}`) };
}

/** The letter's own picture, as the others are. */
export function letterStill() {
  const cells = momentsOf(drawLetter, 0, 1).at(-1).cells, colours = [...new Set(cells)];
  return { cells: Uint8Array.from(cells, (colour) => colours.indexOf(colour)), colours };
}

/** The drawn picture that `film` (filmOf) is a still of. */
export const pictureFor = ({ name, scene }) => JSON.parse(readFileSync(new URL(`answers/${name}.json`, ROOT), 'utf8')).scenes[scene];
export const fileOf = ({ name }) => new URL(`site/art/film-${name}.png`, ROOT);
export const isDrawn = (words) => existsSync(new URL(`answers/${filmName(words)}.json`, ROOT));

/** The films round the empty frame in the picture for a link to the examples, from the top left: chosen so that nobody's head is off the edge of it. */
const LINK_FILMS = ['Why do traffic jams come from nowhere?', 'Why do eggs go hard when you boil them?', 'Why does popcorn pop?', 'What does a candle flame actually burn?', 'Why do songs get stuck in your head?',
  'Why does toothpaste ruin orange juice?', 'Why does chilli feel hot?', 'How do you open a stuck jar?', 'Why does shaken cola explode?', 'Why do flamingos stand on one leg?', 'Why does your tummy rumble?', 'Why does honey never go off?'];

/** The picture shown where a link to the examples is sent: some of the wall, side to side, with its empty frame in the middle, where a chat's small square shows it. */
export async function linkPicture() {
  const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas');
  GlobalFonts.registerFromPath(fileURLToPath(new URL('fonts/orange-kid.woff2', ROOT)), 'Orange Kid');
  const W = 1200, H = 630, SCALE = 3, GAP = 6, across = wide * SCALE + GAP, down = high * SCALE + GAP, left = (W + GAP - across * 4) / 2, top = -24;
  const canvas = createCanvas(W, H), g = canvas.getContext('2d');
  g.fillStyle = '#0b1322'; g.fillRect(0, 0, W, H);
  const places = [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1], [0, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]];
  for (const [i, words] of LINK_FILMS.entries()) {
    const { cells, colours } = stillOf(pictureFor(filmOf(words))), [x, y] = places[i];
    cells.forEach((c, n) => { g.fillStyle = colours[c]; g.fillRect(left + x * across + (n % wide) * SCALE, top + y * down + Math.floor(n / wide) * SCALE, SCALE, SCALE); });
  }
  g.strokeStyle = '#ffcc4d'; g.lineWidth = 9; g.strokeRect(left + across + 4.5, top + down + 4.5, across * 2 - GAP - 9, down * 2 - GAP - 9);
  g.font = "90px 'Orange Kid'"; g.textBaseline = 'middle';
  const said = 'What about you?', long = g.measureText(said).width, from = (W - long - 54) / 2, middle = top + down * 2 - GAP / 2;
  g.fillStyle = '#f8f7dd'; g.fillText(said, from, middle);
  g.fillStyle = '#ffcc4d'; g.fillRect(from + long + 18, middle - 33, 36, 60);
  return canvas.toBuffer('image/png');
}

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
  writeFileSync(new URL('site/art/film-letter.png', ROOT), pngOf(letterStill()));
  writeFileSync(new URL('site/art/share-examples.png', ROOT), await linkPicture());
  console.log(`${n} pictures, ${Math.round(all / 1024)} KB in all, ${(all / n / 1024).toFixed(1)} KB each`);
}
