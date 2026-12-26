// More tools for whoever draws a film on the grid (answers/grid.mjs): letters made of cells, for the plain words on a thing itself, and a picture
// drawn once and then put into another at any size, for going in close.
import { DRAWN } from '../src/drawn.js';
import { moment } from './grid.mjs';

const { cols: W, rows: H } = DRAWN;

/** Five cells by seven, as rows of bits from the left. */
const BIG = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '111 010 010 010 010 010 111', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10001 10001 10001 10001 01110', 1: '010 110 010 010 010 010 111', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 00100 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  '?': '01110 10001 00001 00110 00100 00000 00100', '!': '1 1 1 1 1 0 1', '.': '0 0 0 0 0 0 1', ',': '00 00 00 00 00 01 10', "'": '1 1 0 0 0 0 0', '%': '11001 11010 00010 00100 01000 01011 10011', '£': '00110 01001 01000 11110 01000 01000 11111', '-': '000 000 000 111 000 000 000'
};
/** Three cells by five, for the small print. */
const SMALL = {
  A: '010 101 111 101 101', B: '110 101 110 101 110', C: '011 100 100 100 011', D: '110 101 101 101 110', E: '111 100 110 100 111', F: '111 100 110 100 100', G: '011 100 101 101 011', H: '101 101 111 101 101', I: '1 1 1 1 1',
  J: '001 001 001 101 010', K: '101 101 110 101 101', L: '100 100 100 100 111', M: '10001 11011 10101 10001 10001', N: '1001 1101 1011 1001 1001', O: '010 101 101 101 010', P: '110 101 110 100 100', Q: '010 101 101 110 011',
  R: '110 101 110 101 101', S: '011 100 010 001 110', T: '111 010 010 010 010', U: '101 101 101 101 111', V: '101 101 101 101 010', W: '10001 10001 10101 11011 10001', X: '101 101 010 101 101', Y: '101 101 010 010 010', Z: '111 001 010 100 111',
  0: '111 101 101 101 111', 1: '01 11 01 01 01', 2: '110 001 010 100 111', 3: '110 001 010 001 110', 4: '101 101 111 001 001', 5: '111 100 110 001 110', 6: '011 100 111 101 111', 7: '111 001 010 010 010', 8: '111 101 111 101 111', 9: '111 101 111 001 110',
  '?': '110 001 010 000 010', '!': '1 1 1 0 1', '.': '0 0 0 0 1', "'": '1 1 0 0 0', '£': '011 010 111 010 111', '%': '101 001 010 100 101', '-': '000 000 111 000 000', ':': '0 1 0 1 0'
};

/** How many cells wide `text` is, `size` times as big as its letters are drawn. */
export function wide(text, { small = false, size = 1 } = {}) {
  const font = small ? SMALL : BIG;
  return [...text.toUpperCase()].reduce((n, ch) => n + (ch === ' ' ? (small ? 2 : 3) : font[ch].indexOf(' ')) + 1, -1) * size;
}

/** `text` in cells, its top left at x, y (or its middle, `middle`), as many letters of it as `upTo`. */
export function words(px, text, x, y, colour, { small = false, size = 1, middle = false, upTo = Infinity } = {}) {
  const font = small ? SMALL : BIG;
  let at = Math.round(middle ? x - wide(text, { small, size }) / 2 : x);
  [...text.toUpperCase()].forEach((ch, i) => {
    if (ch === ' ') { at += (small ? 3 : 4) * size; return; }
    if (!font[ch]) throw new Error(`there is no ${ch} among the letters made of cells`);
    const rows = font[ch].split(' ');
    if (i < upTo) rows.forEach((row, j) => [...row].forEach((bit, k) => { if (bit === '1') px.rect(at + k * size, Math.round(y) + j * size, size, size, colour); }));
    at += (rows[0].length + 1) * size;
  });
}

/** A whole picture by itself, to be put() into another: what `draw(t, px)` draws at `t`. */
export const picture = (draw, t = 0, seconds = 1) => moment((_, k, px) => draw(k, px), 0, t, seconds).cells;

/** `cells` (picture()) with its top left at x, y and `w` cells wide, `h` high: the nearest cell of it for each, and none where it is `clear`. */
export function put(px, cells, x, y, w, h = (w * H) / W, clear = null) {
  const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(W, Math.round(x + w)), y1 = Math.min(H, Math.round(y + h));
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    const a = Math.min(W - 1, Math.max(0, Math.floor(((i + 0.5 - x) / w) * W))), b = Math.min(H - 1, Math.max(0, Math.floor(((j + 0.5 - y) / h) * H)));
    if (cells[b * W + a] !== clear) px.set(i, j, cells[b * W + a]);
  }
}
