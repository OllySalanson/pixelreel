// How a letter turns into its cartoon on the home page (first.js): Reelie, who is a film reel, rolls over it, and what is behind him is the film. Only drawing, so
// that scripts/first-film.mjs draws the very same moments into the moving picture that is there before any script has come.
import { paintReelie, SIZE } from './letter.js';
import { H, W } from '../../src/kit.js';

/** How long the letter stands before he starts, how long he takes over it, and what of the film there is before he is through: the film's clock starts as he does. */
export const WAITS_MS = 1000, ROLLS_MS = 1400, TURNED_MS = WAITS_MS + ROLLS_MS;
const clamp = (v) => Math.max(0, Math.min(1, v)), smooth = (v) => (v < 0.5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2);
/** How long the picture that comes ahead of the scripts goes on: what is after it is drawn on the page, whose first word and box it would only hold up. */
export const BAKED_MS = TURNED_MS + 2200;
/** How much of the letter is film, `t` ms in: 0 to 1. */
export const seamAt = (t) => smooth(clamp((t - WAITS_MS) / ROLLS_MS));
/** How far into the film it is, `t` ms in. */
export const filmAt = (t) => Math.max(0, t - WAITS_MS);

const S = 2;   // each of his pixels, in the picture's own

/** `t` ms in, over a letter that is the page's own picture: `film(g)` draws the film's picture, all of it, as the kit does (320 by 180), and `small` is a canvas of his own size. */
export function paintRoll(g, t, film, small) {
  const seam = seamAt(t), x = seam * (W + SIZE * S) - (SIZE * S) / 2;
  if (seam > 0) {
    g.save();
    if (seam < 1) { g.beginPath(); g.rect(0, 0, Math.max(0, x), H); g.clip(); }
    film(g);
    g.restore();
  }
  if (seam >= 1) return;
  // the edge of the paper, lifted where he presses on it
  if (x > 0) { g.fillStyle = '#141a2e'; g.fillRect(Math.round(x), 0, 1.5, H); g.fillStyle = 'rgba(20, 26, 46, 0.18)'; g.fillRect(Math.round(x) + 1.5, 0, 6, H); }
  paintReelie(small.getContext('2d'), { turn: (x / (15 * S)), look: [1, 0] });
  g.imageSmoothingEnabled = false;
  g.drawImage(small, 0, 0, SIZE, 33, Math.round(x - (SIZE * S) / 2), H - 33 * S, SIZE * S, 33 * S);
}

/** Whether a line under the film would be three on a phone: it is set smaller. */
export const isLong = (line) => line.length > 62;
