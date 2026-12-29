// The end of the reel of a letter somebody was sent: the letter itself, its small print too small to read, and on it a yellow note with the one thing it comes to, in big letters. Before it there was
// black, and that line small under it (25 Dec 2026). Nobody is in it and nothing in it jokes. The line is the one that was judged by itself against the letter (endJudged, service/facts.mjs), and
// never one the page made up. DOM-free, so test/ draws it.
import { H, W } from '../../src/kit.js';
import { skyWords } from './making.js';

const INK = '#141b2d', PAPER = '#fffcf2', PRINT = '#c8c6bb', HEAD = '#9aa3ad', DESK = '#3a2a22', BOARD = '#46342a', DARK = '#241812', NOTE = '#ffe06a', STUCK = '#f2cc4d', SHADE = '#d9d5c4';
/** When the note begins to come down, and how long it takes, in seconds. */
const FROM_S = 0.2, IN_S = 0.45;
/** The letter's left edge and width, the note [x, y, w, h] on it, and the room for words on that; the page's buttons are under it (.reel-end in site.css, from line 128, as in the bow). */
const LEFT = 24, WIDE = 272, NOTE_AT = [52, 26, 216, 86], ROOM = [196, 66], CORNER = 12;
/** How long each word of its print is, a line each, gone round again down the page. */
const LINES = [[22, 14, 40, 18, 30, 12, 26, 34, 16], [12, 34, 20, 44, 10, 28, 40, 24], [18, 40, 10, 26, 34, 16, 44, 20], [30, 12, 36, 24, 14, 46, 18, 32], [44, 16, 22, 38, 12, 30, 26], [26, 34, 14, 20, 48, 12, 36, 18]];

/** Whether all of `words` goes on the note: a line cut short may say something else. */
export const fitsNote = (px, words) => Boolean(words) && !skyWords(px, words, ...ROOM).lines.some((line) => line.endsWith('\u2026') && !words.endsWith('\u2026'));

/** Draws it on pixel kit `px`, `t` seconds after the last picture, `words` on the note; `still` for whoever has asked for less motion. */
export function paintLetterEnd(px, { t = 0, words, still = false }) {
  const [x, foot, w, h] = NOTE_AT, y = Math.round(px.lerp(-h - 10, foot, still ? 1 : px.EASE.out(px.clamp((t - FROM_S) / IN_S, 0, 1))));
  px.rect(DESK, 0, 0, W, H);
  for (let board = 14; board < H; board += 26) px.rect(BOARD, 0, board, W, 2);
  px.rect(DARK, LEFT + 4, 6, WIDE, H);
  px.rect(PAPER, LEFT, 0, WIDE, H);
  px.rect(HEAD, LEFT + 16, 8, 44, 5);
  for (const [from, top, long] of [[LEFT + 16, 16, 60], [LEFT + WIDE - 70, 8, 54], [LEFT + WIDE - 70, 14, 40]]) px.rect(PRINT, from, top, long, 3);
  for (let top = 27, i = 0; top < 134; top += 8, i++) for (let n = 0, from = LEFT + 16, line = LINES[i % LINES.length]; n < line.length; from += line[n] + 4, n++) px.rect(PRINT, from, top, line[n], 3);
  px.rect(SHADE, x + 4, y + 6, w, h);
  px.rect(NOTE, x, y, w, h);
  px.rect(STUCK, x, y, w, 9);
  // its corner, turned up
  const cx = x + w - CORNER, cy = y + h - CORNER;
  px.rect(STUCK, cx, cy, CORNER - 1, CORNER - 1);
  for (let i = 0; i < CORNER; i++) { px.rect(PAPER, cx + i, y + h - 1 - i, CORNER - i, 1); px.rect(PAPER, x + w - i, cy + i, i, 1); }
  const { size, lines } = skyWords(px, words, ...ROOM), first = y + 13 + Math.round((ROOM[1] - lines.length * (size - 1)) / 2);
  lines.forEach((line, i) => px.text(line, x + w / 2, first + i * (size - 1), size, INK, 'center'));
}

/** That end with `words` on the note, as the player takes it (show.after), or null where they do not all go on it. */
export const letterEnd = (px, words) => (fitsNote(px, words) ? { lasts: FROM_S + IN_S, room: 0.28, draw: (t, kit, still) => paintLetterEnd(kit, { t, words, still }) } : null);
