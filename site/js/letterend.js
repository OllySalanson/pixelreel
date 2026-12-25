// Three ends for a letter's reel, drawn on the site's own kit. DOM-free.
import { H, W } from '../../src/kit.js';
import { skyWords } from './making.js';
const INK = '#141b2d', PAPER = '#fffcf2', CREAM = '#fdf6e3', LINE = '#c8c6bb';
const lines = (px, words, [x, y, w, h], ink, shadow = null) => {
  const { size, lines: all } = skyWords(px, words, w, h), step = size - 1, first = y + Math.round((h - all.length * step) / 2);
  all.forEach((line, i) => px.text(line, x + w / 2, first + i * step, size, ink, 'center', shadow));
};
/** The answer on a note, held to the fridge by a magnet: it comes down on to the door, and stays. */
export function paintFridge(px, { t = 0, words, still = false }) {
  const k = px.EASE.out(px.clamp((still ? 9 : t) / 0.5, 0, 1)), DOOR = '#2f8f8b', DARK = '#1f6f6c', LIGHT = '#57b0a8';
  px.rect(DOOR, 0, 0, W, H);
  px.rect(LIGHT, 0, 0, W, 3); px.rect(DARK, 0, 124, W, 4); px.rect(LIGHT, 0, 128, W, 2);   // the fridge above, the freezer below
  px.rect(DARK, 296, 24, 10, 78); px.rect('#dfe7ea', 294, 22, 8, 78); px.rect(PAPER, 294, 22, 3, 78); px.rect('#8fa3ad', 294, 97, 8, 3);   // its handle
  // what else is on it
  px.rect(DARK, 17, 25, 34, 40); px.rect(CREAM, 15, 22, 34, 40); px.rect('#8ccff5', 18, 25, 28, 18); px.rect('#6ec04a', 18, 43, 28, 8); px.rect('#ffcb47', 38, 27, 5, 5); px.rect('#d93c3c', 24, 36, 10, 9); px.rect('#7b2f2f', 22, 34, 14, 3); px.rect('#d93c3c', 30, 19, 5, 5);
  for (const [i, c] of ['#ffcb47', '#d93c3c', '#fdf6e3'].entries()) { px.rect(DARK, 20 + i * 11, 83, 8, 8); px.rect(c, 19 + i * 11, 82, 8, 8); }
  const x = 66, w = 212, h = 100, y = Math.round(px.lerp(-h - 8, 14, k));
  px.rect(DARK, x + 3, y + 4, w, h); px.rect(PAPER, x, y, w, h); px.rect('#e5e0cd', x, y + h - 3, w, 3);
  px.poly?.([[x + w - 10, y + h], [x + w, y + h - 10], [x + w, y + h]], DOOR); px.rect('#e5e0cd', x + w - 10, y + h - 10, 9, 9);
  if (k === 1) { px.rect(INK, x + w / 2 - 7, y - 6, 15, 13); px.rect('#ffcb47', x + w / 2 - 6, y - 5, 13, 11); px.rect(PAPER, x + w / 2 - 4, y - 3, 4, 2); }
  lines(px, words, [x + 10, y + 12, w - 20, h - 22], INK);
}
/** The letter itself, its small print unread, and one line of it under the marker. */
export function paintMarked(px, { t = 0, words, still = false }) {
  const at = still ? 9 : t, k = px.EASE.inOut(px.clamp((at - 0.25) / 0.7, 0, 1)), x = 24, w = 272;
  px.rect('#3a2a22', 0, 0, W, H); for (let y = 14; y < H; y += 26) px.rect('#46342a', 0, y, W, 2);
  px.rect('#241812', x + 4, 6, w, H); px.rect(PAPER, x, 0, w, H);
  px.rect('#9aa3ad', x + 16, 8, 44, 5); px.rect(LINE, x + 16, 16, 60, 3); px.rect(LINE, x + w - 70, 8, 54, 3); px.rect(LINE, x + w - 70, 14, 40, 3);
  const small = (y, long) => { let at = x + 16; for (const [i, n] of long.entries()) { px.rect(LINE, at, y, n, 3); at += n + 4; if (i > 12) break; } };
  small(27, [22, 14, 40, 18, 30, 12, 26, 34, 16]); small(34, [12, 34, 20, 44, 10, 28, 40, 24]);
  small(114, [30, 12, 36, 24, 14, 46, 18, 32]); small(121, [18, 40, 10, 26, 34, 16, 44]);
  const box = [x + 10, 43, w - 20, 64], long = Math.round((w - 12) * k);
  if (k > 0) { px.rect('#ffe06a', x + 6, 45, long, 60); px.rect('#ffe06a', x + 9, 42, Math.max(0, long - 8), 66); px.rect('#ffcb47', x + 6, 101, long, 4); }
  if (long > 0) px.clip([[x + 6, 40, long, 70]], () => lines(px, words, box, INK));
}
/** The letter, its small print unread, and on it a yellow note with what it comes to. */
export function paintSticky(px, { t = 0, words, still = false }) {
  const at = still ? 9 : t, k = px.EASE.out(px.clamp((at - 0.2) / 0.45, 0, 1)), x = 24, w = 272, YELLOW = '#ffe06a';
  px.rect('#3a2a22', 0, 0, W, H); for (let y = 14; y < H; y += 26) px.rect('#46342a', 0, y, W, 2);
  px.rect('#241812', x + 4, 6, w, H); px.rect(PAPER, x, 0, w, H);
  px.rect('#9aa3ad', x + 16, 8, 44, 5); px.rect(LINE, x + 16, 16, 60, 3); px.rect(LINE, x + w - 70, 8, 54, 3); px.rect(LINE, x + w - 70, 14, 40, 3);
  const rows = [[22, 14, 40, 18, 30, 12, 26, 34, 16], [12, 34, 20, 44, 10, 28, 40, 24], [18, 40, 10, 26, 34, 16, 44, 20], [30, 12, 36, 24, 14, 46, 18, 32], [44, 16, 22, 38, 12, 30, 26], [26, 34, 14, 20, 48, 12, 36, 18]];
  for (let y = 27, i = 0; y < 134; y += 8, i++) { let from = x + 16; for (const n of rows[i % rows.length]) { px.rect(LINE, from, y, n, 3); from += n + 4; } }
  const nx = 52, nw = 216, nh = 86, ny = Math.round(px.lerp(-nh - 10, 26, k));
  px.rect('#d9d5c4', nx + 4, ny + 6, nw, nh); px.rect(YELLOW, nx, ny, nw, nh); px.rect('#f2cc4d', nx, ny, nw, 9);   // where it sticks
  for (let i = 0; i < 12; i++) { px.rect(PAPER, nx + nw - 12 + i, ny + nh - 1 - i, 12 - i, 1); } px.rect('#f2cc4d', nx + nw - 12, ny + nh - 12, 11, 11); for (let i = 0; i < 12; i++) px.rect(PAPER, nx + nw - i, ny + nh - 12 + i, i, 1);
  lines(px, words, [nx + 10, ny + 13, nw - 20, nh - 20], INK);
}
