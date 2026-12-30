// A drawn answer: a scene as one big picture that fills the frame and changes from moment to moment while its line is read
// (answers/, docs/scenes.md "Drawn answers"). Plain data, never code: a grid as big as a place of the bank's (PLACE_SIZE in
// stage.js), three picture pixels to a cell, its colours, and a run of moments, each only what is different from the one before.
import { PALETTE } from './palette.js';

export const DRAWN = { cols: 107, rows: 61, cell: 3, off: -1, colours: 88, moments: 200, labels: 200, letters: 20 };

const CELLS = DRAWN.cols * DRAWN.rows, INK = PALETTE.k, LIGHT = '#fffdf2';

/**
 * A colour's letter, by its place in the picture's `colours`: every sign on a keyboard that is no digit (a digit says how
 * many), no quote or backslash (JSON writes those as two) and no "~" (a run of cells left as they were).
 */
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-./:;<=>?@[]^_`{|}\u00a1\u00a2\u00a3\u00a4\u00a5\u00a6\u00a7\u00a9';
const SAME = '~';

/**
 * A moment as text: runs of cells, left to right and top to bottom, each its colour's letter and how many (none for one), or
 * "~" and how many are as they were. What is left at the end is as it was. `cells` and `before` hold places in `colours`.
 */
export function written(cells, before = null) {
  let out = '';
  for (let i = 0; i < cells.length;) {
    const same = before !== null && before[i] === cells[i];
    let n = 1;
    while (i + n < cells.length && (same ? before[i + n] === cells[i + n] : cells[i + n] === cells[i] && !(before !== null && before[i + n] === cells[i + n]))) n++;
    i += n;
    if (same && i >= cells.length) break;
    out += (same ? SAME : LETTERS[cells[i - 1]]) + (n > 1 ? n : '');
  }
  return out;
}

/** The cells of a moment written(), over those `before` it. Throws where it is not one. */
function read(text, before, colours) {
  const cells = before ? before.slice() : new Uint8Array(CELLS), run = /(\D)(\d*)/gy;
  let at = 0;
  while (run.lastIndex < text.length) {
    const found = run.exec(text);
    if (!found) throw new Error('a moment starts with a colour, not a number');
    const n = found[2] ? Number(found[2]) : 1, colour = LETTERS.indexOf(found[1]);
    if (at + n > CELLS) throw new Error('a moment has more cells than there are');
    if (found[1] === SAME ? !before : colour < 0 || colour >= colours) throw new Error(`a moment uses "${found[1]}", which is no colour of it`);
    if (found[1] !== SAME) cells.fill(colour, at, at + n);
    at += n;
  }
  if (!before && at !== CELLS) throw new Error(`the first moment has ${at} cells, not ${CELLS}`);
  return cells;
}

const isShare = (v) => typeof v === 'number' && v >= 0 && v <= 1;

/** Everything wrong with a drawn picture beyond its fields' being there. */
export function drawnProblems(p) {
  if (p.colours.length < 1 || p.colours.length > DRAWN.colours || p.colours.some((c) => !/^#[0-9a-f]{6}$/i.test(c))) return [`picture.colours must be 1 to ${DRAWN.colours} colours, such as "#336699"`];
  if (p.moments.length < 1 || p.moments.length > DRAWN.moments) return [`picture.moments must be 1 to ${DRAWN.moments} moments`];
  const labels = (p.labels ?? []).findIndex((l) => l === null || typeof l !== 'object' || typeof l.text !== 'string' || !l.text.trim() || [...l.text].length > DRAWN.letters
    || !(l.x >= 0 && l.x < DRAWN.cols && l.y >= 0 && l.y < DRAWN.rows) || !isShare(l.from ?? 0) || !isShare(l.to ?? 1) || Object.keys(l).some((k) => !['text', 'x', 'y', 'from', 'to'].includes(k)));
  if (labels >= 0) return [`picture.labels[${labels}] must be { text, x, y, from, to }: a few words, the cell they stand over, and the share of the line they are there for`];
  if ((p.labels ?? []).length > DRAWN.labels) return [`picture.labels must be ${DRAWN.labels} at most`];
  try { cellsOf(p); } catch (err) { return [`picture.moments: ${err.message}`]; }
  return [];
}

const drawings = new WeakMap();
/** Every moment of a drawn picture as its cells, worked out once. */
function cellsOf(p) {
  if (!drawings.has(p)) {
    const all = [];
    for (const text of p.moments) all.push(text === '' && all.length ? all.at(-1) : read(text, all.at(-1) ?? null, p.colours.length));
    drawings.set(p, all);
  }
  return drawings.get(p);
}

/** How long a line is taken to last where nobody has said (pacePicture in service/pacing.mjs says, once it is read). */
const USUAL = 6;

/**
 * A drawn answer `t` seconds into its scene: its moments go by evenly while the line is read, and the last stays. Held still
 * (less motion asked for, or before Play), it is the last, which shows the whole of it.
 */
export function drawn(t, px, p) {
  const all = cellsOf(p), share = px.still ? 1 : Math.min(1, Math.max(0, t / (p.seconds > 0 ? p.seconds : USUAL))), cells = all[Math.round(share * (all.length - 1))];
  const { cols, cell, off } = DRAWN;
  px.grid(cells, cols, p.colours, off, off, cell);
  const pale = palesOf(p);
  (p.labels ?? []).forEach((l, i) => { if (share >= (l.from ?? 0) && share <= (l.to ?? 1)) label(px, l.text, l.x * cell + 1, l.y * cell, pale[i]); });
}

/** How bright a colour looks, 0 to 1, as the rules for reading on a screen have it. */
const brightness = (c) => [[1, 0.2126], [3, 0.7152], [5, 0.0722]].reduce((sum, [at, part]) => { const v = parseInt(c.slice(at, at + 2), 16) / 255; return sum + part * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);

const pales = new WeakMap();
/**
 * Which labels of a drawn picture stand on something so pale, such as a cream card, that white letters stand out from it less than 1.6 to 1 (30 Dec 2026): those are dark. Each is
 * asked once, of all the moments it is there for, so that a word never changes colour while it is read.
 */
export function palesOf(p) {
  if (!pales.has(p)) {
    const all = cellsOf(p), last = all.length - 1, { cols, rows } = DRAWN, bright = p.colours.map((c) => brightness(c) > 0.6);
    pales.set(p, (p.labels ?? []).map((l) => {
      const half = [...l.text].length * 1.25, left = Math.max(0, Math.round(l.x - half)), right = Math.min(cols - 1, Math.round(l.x + half)), top = Math.max(0, l.y - 2), foot = Math.min(rows - 1, l.y + 2);
      let on = 0, of = 0;
      for (let m = Math.min(last, Math.ceil((l.from ?? 0) * last)); m <= Math.max(Math.floor((l.to ?? 1) * last), Math.ceil((l.from ?? 0) * last)) && m <= last; m++) {
        for (let y = Math.round(top); y <= foot; y++) for (let x = left; x <= right; x++) { on += bright[all[m][y * cols + x]]; of++; }
      }
      return on > of * 0.75;
    }));
  }
  return pales.get(p);
}

/** As big as a label can be and still go beside what it names: 23 pixels on a phone's screen. */
const LABEL = 20;

/** A word in the reel's own letters, edged all round so it reads over anything, its middle at x, y: white with a dark edge, or on something `pale` dark with a light one. */
function label(px, text, x, y, pale = false) {
  const top = y - LABEL / 2, ink = pale ? INK : LIGHT, edge = pale ? LIGHT : INK;
  for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2]]) px.text(text, x + i, top + j, LABEL, edge, 'center');
  px.text(text, x, top, LABEL, ink, 'center');
}
