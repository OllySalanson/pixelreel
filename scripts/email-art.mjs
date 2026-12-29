// The picture at the top of each email (letter, service/letters.mjs), so that which one it is shows before a word is read: a door and its
// key to sign in, the lights going down for a new account, a gold ticket for money paid. Each is a small stage at night, drawn from the
// bank's own pictures. npm run site-art saves them as site/art/email-<name>.png.
import { PALETTE } from '../src/palette.js';

/** How wide and high one is, in its own pixels, and how many real ones each of those is saved as. */
export const EMAIL_ART = { w: 128, h: 44, scale: 8 };
const { w: W, h: H } = EMAIL_ART, FLOOR = 34, INK = '#141b2d', GOLD = '#ffcc4d';
const RED = ['#a52c38', '#8c2330', '#7d1f2b', '#8c2330', '#b8323f', '#a52c38'];   // a curtain's folds

/** What the scenes are drawn with, on the canvas `g`: `bank` is the bank's pictures by name. */
function kitFor(g, bank) {
  const box = (colour, x, y, w, h) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };
  const put = (name, x, y, from = 0, to = Infinity) => {
    const { rows, colours = {} } = bank.get(name);
    rows.slice(from, to).forEach((row, j) => [...row].forEach((ch, i) => { if (!'. '.includes(ch)) box(colours[ch] ?? PALETTE[ch], x + i, y + j, 1, 1); }));
  };
  return {
    box, put,
    /** A picture in the middle, `dx` to the right of it, standing at `foot`. */
    middle(name, foot, dx = 0) {
      const { rows } = bank.get(name);
      put(name, Math.round((W - Math.max(...rows.map((row) => row.length))) / 2) + dx, foot - rows.length);
    },
    /** A night, a glow of `low` on it, and its `floor`. */
    night(top, low, floor, stars = '#f3efe0') {
      box(top, 0, 0, W, H);
      for (let y = 16; y < FLOOR; y++) for (let x = y % 2; x < W; x += 2) if (y > 16 + ((x * 7) % 5)) box(low, x, y, 1, 1);
      for (let i = 0; i < 26; i++) box(stars, (i * 47 + 9) % W, (i * 29 + 3) % 26, 1, 1);
      box(floor, 0, FLOOR, W, H - FLOOR);
      box('#0a0f1c', 0, FLOOR, W, 1);
    },
    /** Light on the floor, `wide` across. */
    pool(colour, wide) { for (let j = 0; j < 4; j++) box(colour, (W - wide) / 2 + j * 3, FLOOR + 2 + j, wide - j * 6, 1); },
    /** Light falling from above at `x`. */
    beam(colour, x, wide) {
      for (let y = 0; y < FLOOR + 2; y++) {
        const half = Math.round(1 + ((wide - 1) * y) / (FLOOR + 2));
        for (let i = x - half; i <= x + half; i++) if ((i + y) % 2 === 0) box(colour, i, y, 1, 1);
      }
    },
    /** A stage, and its curtain drawn over it from `x` for `wide`, under the gold fringe. */
    stage() { box('#5a2f1c', 0, 38, W, 6); box('#7a4428', 0, 38, W, 1); },
    curtain(x, wide, high = 37) { for (let i = x; i < x + wide; i++) box(RED[i % RED.length], i, 0, 1, high); },
    fringe() { for (let x = 0; x < W; x += 8) { box(GOLD, x, 0, 8, 3); box('#c8901b', x + 1, 3, 6, 2); box('#c8901b', x + 3, 5, 2, 1); } },
    /** Frames of film along the floor, from `x`. */
    film(x, frames) { for (let i = x; i < x + frames * 6; i += 6) { box(INK, i, FLOOR, 6, 5); for (const y of [FLOOR + 1, FLOOR + 3]) box('#f3efe0', i + 2, y, 2, 1); } }
  };
}

/** Each email's picture, by its name in letters.mjs, drawn with kitFor's kit. */
export const EMAIL_SCENES = {
  signin(k) {
    k.night('#13203a', '#1b2d50', '#22304d');
    k.pool('#3a4d74', 60);
    k.middle('arched-door', 37);
    k.put('old-key', 84, 22);
    k.put('crescent-moon', 10, 5);
  },
  welcome(k) {
    k.box('#1a1220', 0, 0, W, H);
    k.put('cinema-hall', 10, 0, 4, 48);
    for (const x of [0, W - 10]) k.curtain(x, 10, H);
  },
  used(k) {
    k.night('#12283a', '#17364b', '#24384a');
    k.beam('#1f4a63', 64, 22);
    k.pool('#3b6076', 56);
    k.middle('film-reel', 37);
    k.film(73, 9);
  },
  news(k) {
    k.night('#2a1840', '#3d2358', '#3a2350');
    k.beam('#5a3a72', 64, 26);
    k.pool('#7a4f96', 60);
    k.middle('gift-bag', 37);
  },
  paid(k) {
    k.night('#2a1840', '#3d2358', '#8c2330', GOLD);
    for (const x of [30, 98]) k.beam('#5a3a72', x, 14);
    k.middle('golden-ticket', 33);
    k.box('#b8323f', 0, 36, W, 6);
    for (const y of [35, 42]) k.box(GOLD, 0, y, W, 1);
  },
  // a page of a calendar, one day of it marked
  remind(k) {
    k.night('#12283a', '#17364b', '#24384a');
    k.beam('#1f4a63', 64, 26);
    k.pool('#3b6076', 56);
    k.box(INK, 48, 6, 32, 32);
    k.box('#b8323f', 49, 7, 30, 7);
    k.box('#8c2330', 49, 13, 30, 1);
    k.box('#f3efe0', 49, 14, 30, 23);
    for (const x of [55, 71]) { k.box(INK, x, 4, 3, 6); k.box('#d9d3bd', x + 1, 4, 1, 5); }
    for (let row = 0; row < 3; row++) for (let day = 0; day < 5; day++) k.box('#a9b3c4', 52 + day * 5, 17 + row * 7, 3, 3);
    k.box('#b8323f', 66, 23, 5, 5);
    k.box(GOLD, 67, 24, 3, 3);
  },
  failed(k) {
    k.night('#231420', '#3a1a24', '#2c1d28', '#8c5560');
    k.pool('#5a2a34', 50);
    k.middle('card-machine', 37, -8);
    k.put('swipe-card', 66, 22);
    for (const [colour, dx, w, h] of [[INK, 0, 4, 3], ['#ff5a4d', 1, 2, 2]]) {
      for (let i = 0; i < 9; i++) for (const x of [71 + i, 79 - i]) k.box(colour, x + dx, 7 + i, w, h);
    }
  },
  asks(k) {
    k.night('#13203a', '#1b2d50', '#22304d');
    k.pool('#3a4d74', 60);
    k.middle('bank-building', 37);
    // and what it asks, beside its roof
    k.box(INK, 77, 3, 18, 16);
    k.box('#f3efe0', 78, 4, 16, 14);
    k.box(INK, 77, 19, 5, 2);
    k.box('#f3efe0', 78, 17, 3, 3);
    for (const [x, y, w, h] of [[84, 6, 4, 2], [83, 7, 2, 2], [87, 7, 2, 3], [86, 10, 2, 2], [85, 11, 2, 2], [85, 15, 2, 2]]) k.box('#1f4ea8', x, y, w, h);
  },
  stopped(k) {
    k.night('#13203a', '#1b2d50', '#22304d');
    k.put('crescent-moon', 58, 9);
    k.stage();
    for (const x of [0, W - 44]) k.curtain(x, 44);
    k.fringe();
  },
  // the curtain of the last, open again
  again(k) {
    k.night('#2a1840', '#3d2358', '#3a2350', GOLD);
    k.beam('#5a3a72', 64, 26);
    k.stage();
    k.middle('film-reel', 39);
    for (const x of [0, W - 16]) k.curtain(x, 16);
    k.fringe();
  },
  ended(k) {
    k.stage();
    k.curtain(0, W);
    k.box(INK, W / 2 - 1, 6, 1, 31);
    k.fringe();
  }
};

/** Draws email picture `name` on the canvas `g`, EMAIL_ART's size, with the bank's pictures `bank` by name. */
export function drawEmailArt(g, name, bank) {
  EMAIL_SCENES[name](kitFor(g, bank));
}
