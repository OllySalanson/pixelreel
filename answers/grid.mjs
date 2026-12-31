// What a drawn answer is drawn on: 107 cells by 61 (DRAWN in src/drawn.js), and the few tools its program is given. A program
// (answers/draw/<name>.mjs) gives `draw(scene, t, px)`, where t runs from 0 as the scene's line starts to 1 as it ends; momentsOf()
// asks it for every moment of a scene, and `npm run answers` writes them down as the player reads them.
import { DRAWN } from '../src/drawn.js';

const { cols: W, rows: H } = DRAWN;
/** The colour of every main thing's outline. */
export const INK = '#1a1a24';
const COLOUR = /^#[0-9a-f]{6}$/;

/** Throws at a place or size that is not a number, which would otherwise draw nothing and say nothing. */
function sure(...all) {
  if (!all.every(Number.isFinite)) throw new Error('a place or a size here is not a number');
}

/** Scene `scene` at share `t` of its line, which lasts `seconds`: { cells: W * H colours, labels: [{ text, x, y }] }. */
export function moment(draw, scene, t, seconds) {
  const cells = new Array(W * H).fill(INK), labels = [], layers = [];
  const put = (x, y, c) => {
    x = Math.round(x); y = Math.round(y);
    if (!(x >= 0 && y >= 0 && x < W && y < H)) return;
    const colour = String(c).toLowerCase(), layer = layers.at(-1);
    if (!COLOUR.test(colour)) throw new Error(`${c} is not a colour such as #1a2b3c`);
    if (layer) layer.set(y * W + x, colour); else cells[y * W + x] = colour;
  };
  const px = {
    W, H, INK, seconds: t * seconds,
    set: (x, y, c) => { sure(x, y); put(x, y, c); },
    get(x, y) {
      const at = Math.round(y) * W + Math.round(x), layer = layers.findLast((l) => l.has(at));
      return layer ? layer.get(at) : cells[at] ?? null;
    },
    rect(x, y, w, h, c) {
      sure(x, y, w, h);
      for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) put(i, j, c);
    },
    ellipse(cx, cy, rx, ry, c) {
      sure(cx, cy, rx, ry);
      for (let j = Math.floor(cy - ry); j <= cy + ry + 1; j++) for (let i = Math.floor(cx - rx); i <= cx + rx + 1; i++) if (((i - cx) / (rx + 0.3)) ** 2 + ((j - cy) / (ry + 0.3)) ** 2 <= 1) put(i, j, c);
    },
    poly(points, c) {
      points.forEach(([x, y]) => sure(x, y));
      const ys = points.map(([, y]) => y);
      for (let y = Math.max(-1, Math.floor(Math.min(...ys))); y <= Math.min(H, Math.max(...ys)); y++) {
        const xs = [];
        points.forEach((a, k) => {
          const b = points[(k + 1) % points.length];
          if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        });
        xs.sort((m, n) => m - n);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(-1, Math.round(xs[k])); x <= Math.min(W, Math.round(xs[k + 1])); x++) put(x, y, c);
      }
    },
    line(x0, y0, x1, y1, c, wide = 1) {
      sure(x0, y0, x1, y1, wide);
      const n = Math.min(2000, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1))), off = wide > 1 ? (wide - 1) / 2 : 0;
      for (let k = 0; k <= n; k++) for (let j = 0; j < Math.max(1, wide); j++) for (let i = 0; i < Math.max(1, wide); i++) put(x0 + ((x1 - x0) * k) / n - off + i, y0 + ((y1 - y0) * k) / n - off + j, c);
    },
    /** Rows of letters, one a cell, "." see-through: `colours` says what each stands for, and k is the outline. */
    sprite(rows, x, y, colours, flip = false) {
      sure(x, y);
      rows.forEach((row, j) => [...(flip ? [...row].reverse() : row)].forEach((ch, i) => { if (ch !== '.' && ch !== ' ') put(Math.round(x) + i, Math.round(y) + j, ch === 'k' && !colours?.k ? INK : colours[ch]); }));
    },
    /** Everything `drawIt` draws as one thing, with an outline one cell wide round the whole of it. */
    outlined(drawIt, c = INK) {
      const layer = new Map(), edge = [];
      layers.push(layer);
      try { drawIt(); } finally { layers.pop(); }
      for (const at of layer.keys()) {
        const x = at % W, y = (at - x) / W;
        for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (i >= 0 && j >= 0 && i < W && j < H && !layer.has(j * W + i)) edge.push([i, j]);
      }
      for (const [x, y] of edge) put(x, y, c);
      for (const [at, colour] of layer) put(at % W, Math.floor(at / W), colour);
    },
    label: (text, x, y) => { sure(x, y); labels.push({ text: String(text), x, y }); },
    ease(from, to) {
      const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
      return k * k * (3 - 2 * k);
    }
  };
  draw(scene, t, px);
  return { cells, labels };
}

/** How many moments a second of a line is drawn at. */
export const PACE = 8;

/**
 * Every moment of a scene whose line lasts `seconds`, evenly over it, the first and the last among them. Where its drawing was timed to another reading of the line, `timed` is
 * { seconds, at }: how long that one lasted, and when in it what is said at a moment of this one was said (wordFor in scripts/drawn-reels.mjs).
 */
export function momentsOf(draw, scene, seconds, pace = PACE, timed = null) {
  const n = Math.min(DRAWN.moments, Math.max(2, Math.round(seconds * pace) + 1));
  return Array.from({ length: n }, (_, i) => (timed ? moment(draw, scene, timed.at((i / (n - 1)) * seconds) / timed.seconds, timed.seconds) : moment(draw, scene, i / (n - 1), seconds)));
}
