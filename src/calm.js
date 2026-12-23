// A place drawn quietly, so that what stands in it is seen first. The rule of cartoons: only what the
// story is about has an outline. A place full of small, sharp, bright bits (shelves of books, a tiled
// wall, a row of windows) was as loud as the things in front of it, and hard work above all for
// somebody easily pulled away by what they see. Pure: it works on a grid of colours, not on a canvas.

/**
 * How quiet, each 0 to 1. Every shape stays exactly where it was drawn and only its colour changes, so a library is still
 * shelves of books: shapes smoothed away by machine left blots.
 *   ink   how much of an outline goes: it takes the colour of what it goes round
 *   bits  how far a line or a small piece goes towards what is round it; a piece of `big` cells or more does not
 *   flat  how far everything goes towards the middle colour of its rows, and `low` how much further where things stand and are named
 *   pale  how much paler all of it is; a dark place less, so night stays night
 */
export const CALM = { ink: 0.86, bits: 0.72, flat: 0.25, low: 0.12, pale: 0.12 };

/** A piece this big, in cells, is no detail; how far round a piece counts as round it, in cells; and how unlike its own a colour may be and still count half. */
const BIG = 140, REACH = 4, ALIKE = 60;
/** An outline is a line of a colour darker than this, of 255, and this much darker than the place it is in; and a dark piece smaller than so many cells is a knot in one, where a bigger one, such as a window at night, is a piece like any other. */
const DARK = { under: 60, by: 30 }, KNOT = 45;
/** The colour a pale place is paler towards. */
const PALEST = 244;
/** What stands in a place and has no outline (somebody's trousers) must not be lost in it: a place with more than this `share` of what is behind it this `near` it, of 255, is made paler, or a dark one darker, all of it alike, by the least of these that will do. */
const LOST = { near: 41, share: 0.3, by: [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42] };

const light = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
const mix = (a, b, k) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k);
const parsed = (hex) => (hex.length === 4 ? [1, 2, 3].map((i) => parseInt(hex[i] + hex[i], 16)) : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const written = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** Which cells are in a block of their own colour `n` by `n`: what is not is a line, or a speck. */
function inBlocks(cells, w, h, n) {
  const N = w * h, out = new Uint8Array(N), below = new Uint16Array(w);   // how far down each column there have been `n` of a colour along the row
  let run = 0;
  for (let p = N - 1; p >= 0; p--) {   // a block's top left corner, from the bottom up
    const x = p % w;
    run = x < w - 1 && cells[p + 1] === cells[p] ? run + 1 : 1;
    below[x] = run < n ? 0 : p + w < N && cells[p + w] === cells[p] ? below[x] + 1 : 1;
    if (below[x] >= n) out[p] = n;
  }
  // and the rest of the block, to the right of its corner and then under it
  for (let p = 0; p < N; p++) if (p % w && out[p - 1] > out[p]) out[p] = out[p] === n ? n : out[p - 1] - 1;
  const left = new Uint8Array(w);
  for (let p = 0; p < N; p++) { const x = p % w; left[x] = out[p] ? n : Math.max(0, left[x] - 1); out[p] = left[x] ? 1 : 0; }
  return out;
}

/** The connected pieces of one colour: which piece each cell is in, and each piece's cells, one after another in `order` from `starts`. */
function piecesOf(cells, w, h) {
  const of = new Int32Array(w * h).fill(-1), order = new Int32Array(w * h), starts = [0];
  let end = 0;
  for (let s = 0; s < w * h; s++) {
    if (of[s] >= 0) continue;
    const piece = starts.length - 1;
    let next = end;
    of[s] = piece; order[end++] = s;
    for (; next < end; next++) {
      const p = order[next], x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < w * h && of[q] < 0 && cells[q] === cells[s]) { of[q] = piece; order[end++] = q; }
    }
    starts.push(end);
  }
  return { of, order, starts };
}

/**
 * The colours of a place drawn quietly: `grid` is { w, h, cells, colours }, each cell a number in `colours` (#rgb or #rrggbb).
 * `unit` is how many cells make one pixel of its drawing, things stand on its row `ground`, and `worn` are the colours people's legs
 * may be (LOST). The same kind of grid comes back.
 * Its colours are kept as one long list of numbers, three to a colour, as it is worked out while a reel plays.
 */
export function calmed({ w, h, cells, colours }, { unit = 1, ground = h, worn = [], how = CALM } = {}) {
  const N = w * h, own = Float32Array.from(colours.flatMap(parsed)), lights = colours.map((_, c) => light(own.subarray(c * 3, c * 3 + 3)));
  const drawn = inBlocks(cells, w, h, 2 * unit), solid = inBlocks(cells, w, h, 3 * unit), ink = new Uint8Array(N);
  let middle = 0;
  for (let p = 0; p < N; p++) middle += lights[cells[p]] / N;
  const dark = lights.map((l) => l < Math.min(DARK.under, middle - DARK.by));
  const { of, order, starts } = piecesOf(cells, w, h), pieces = starts.length - 1;
  for (let i = 0; i < pieces; i++) {   // all of a dark piece that is mostly lines or small, the knots in it too; of any other, such as a blackboard, only its lines
    if (!dark[cells[order[starts[i]]]]) continue;
    const size = starts[i + 1] - starts[i];
    let solids = 0;
    for (let s = starts[i]; s < starts[i + 1]; s++) solids += solid[order[s]];
    const all = solids < size * 0.4 || size < KNOT * unit ** 2;
    for (let s = starts[i]; s < starts[i + 1]; s++) if (all || !drawn[order[s]]) ink[order[s]] = 1;
  }
  const isLine = new Uint8Array(pieces), quiet = new Float32Array(pieces * 3), sum = [0, 0, 0];

  // each piece goes towards what is round it, a line and a speck most, and most towards colours like its own; the big ones
  // first, so a line between two doors goes towards the doors as they now are
  for (let i = 0; i < pieces; i++) for (let j = 0; j < 3; j++) quiet[i * 3 + j] = own[cells[order[starts[i]]] * 3 + j];
  for (const i of Array.from({ length: pieces }, (_, n) => n).sort((a, b) => starts[b + 1] - starts[b] - starts[a + 1] + starts[a])) {
    const from = starts[i], size = starts[i + 1] - from, mine = cells[order[from]] * 3, r = own[mine], g = own[mine + 1], b = own[mine + 2];
    let blocks = 0, inked = 0, all = 0;
    for (let s = from; s < from + size; s++) { blocks += drawn[order[s]]; inked += ink[order[s]]; }
    isLine[i] = inked > size / 2 ? 1 : 0;
    const k = isLine[i] ? 0 : how.bits * (blocks < size * 0.3 ? 1 : Math.max(0, 1 - (size / unit ** 2 / BIG) ** 2)), reach = REACH * unit;
    sum.fill(0);
    if (k) {
      for (let s = from; s < from + size; s += Math.ceil(size / 24)) {   // a few of its cells are enough to tell
        const x = order[s] % w, y = (order[s] / w) | 0;
        for (let v = y - reach; v <= y + reach; v += unit) {
          if (v < 0 || v >= h) continue;
          for (let u = x - reach; u <= x + reach; u += unit) {
            const q = v * w + u, c = cells[q] * 3;
            if (u < 0 || u >= w || ink[q] || c === mine) continue;
            const counts = 1 / (1 + ((own[c] - r) ** 2 + (own[c + 1] - g) ** 2 + (own[c + 2] - b) ** 2) / ALIKE ** 2);
            const now = of[q] * 3;
            sum[0] += quiet[now] * counts; sum[1] += quiet[now + 1] * counts; sum[2] += quiet[now + 2] * counts; all += counts;
          }
        }
      }
    }
    if (all) for (let j = 0; j < 3; j++) quiet[i * 3 + j] = own[mine + j] + (sum[j] / all - own[mine + j]) * k;
  }

  // then everything closer together, by its rows so that a sky stays a sky, and paler
  const rows = new Float32Array(h * 3), whole = [0, 0, 0], near = new Float32Array(pieces * 3), low = new Float32Array(pieces);
  for (let y = 0; y < h; y++) {
    let n = 0;
    sum.fill(0);
    for (let p = y * w; p < y * w + w; p++) { const q = of[p] * 3; if (!isLine[of[p]]) { n++; sum[0] += quiet[q]; sum[1] += quiet[q + 1]; sum[2] += quiet[q + 2]; } }
    for (let j = 0; j < 3; j++) { rows[y * 3 + j] = n ? sum[j] / n : y ? rows[y * 3 - 3 + j] : own[cells[0] * 3 + j]; whole[j] += rows[y * 3 + j] / h; }
    const down = Math.max(0, Math.min(1, (y - ground + 26 * unit) / (8 * unit)));   // from over a person's head to the bottom
    for (let p = y * w; p < y * w + w; p++) { const q = of[p] * 3; near[q] += rows[y * 3]; near[q + 1] += rows[y * 3 + 1]; near[q + 2] += rows[y * 3 + 2]; low[of[p]] += down; }
  }
  const pale = how.pale * Math.min(1, 0.35 + middle / 200);
  for (let i = 0; i < pieces; i++) {
    const size = starts[i + 1] - starts[i], k = how.flat + (how.low * low[i]) / size;
    for (let j = 0; j < 3; j++) { const q = i * 3 + j, to = (near[q] / size) * 0.65 + whole[j] * 0.35, c = quiet[q] + (to - quiet[q]) * k; quiet[q] = c + (PALEST - c) * pale; }
  }

  // no nearer the colour of somebody's legs than can be helped, where legs are
  const behind = new Float32Array(pieces), legs = worn.map(parsed), top = Math.max(0, Math.round(ground - 8 * unit)), foot = Math.min(h, Math.round(ground));
  for (let p = top * w; p < foot * w; p++) behind[of[p]] += 1 / ((foot - top) * w);
  const lifted = (v, by) => (by < 0 ? v * (1 + by) : v + (PALEST - v) * by), lost = (by) => Math.max(0, ...legs.map((leg) => {
    let share = 0;
    for (let i = 0; i < pieces; i++) if (behind[i] && leg.reduce((n, v, j) => n + (v - lifted(quiet[i * 3 + j], by)) ** 2, 0) < LOST.near ** 2) share += behind[i];
    return share;
  }));
  const way = middle < 90 ? -1 : 1, by = [...LOST.by.map((k) => k * way), ...LOST.by.map((k) => -k * way)].find((one) => lost(one) <= LOST.share) ?? 0;
  if (by) for (let q = 0; q < quiet.length; q++) quiet[q] = lifted(quiet[q], by);

  // and last its outlines, each cell the colour of what it goes round
  const found = new Map(), out = new Int32Array(N), names = [];
  const numbered = (r, g, b) => {
    const key = (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
    if (!found.has(key)) { found.set(key, names.length); names.push(`#${key.toString(16).padStart(6, '0')}`); }
    return found.get(key);
  };
  const plain = Int32Array.from({ length: pieces }, (_, i) => numbered(quiet[i * 3], quiet[i * 3 + 1], quiet[i * 3 + 2]));
  for (let p = 0; p < N; p++) {
    out[p] = plain[of[p]];
    if (!ink[p]) continue;
    const x = p % w, y = (p / w) | 0, mine = of[p] * 3;
    let n = 0;
    sum.fill(0);
    for (let r = unit; r <= 4 * unit && !n; r += unit) {
      for (let v = Math.max(0, y - r); v <= Math.min(h - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(w - 1, x + r); u++) {
        const q = v * w + u, c = of[q] * 3;
        if (!ink[q]) { n++; sum[0] += quiet[c]; sum[1] += quiet[c + 1]; sum[2] += quiet[c + 2]; }
      }
    }
    if (n) out[p] = numbered(...sum.map((v, j) => quiet[mine + j] + (v / n - quiet[mine + j]) * how.ink));
  }
  return { w, h, cells: out, colours: names };
}

/**
 * Two grids of one size as the fewest plain boxes: [colour in the first, colour in the second, x, y, w, h], each
 * stretch of a row joined to the same one under it, as they are drawn every frame.
 */
export function boxesOf(one, other) {
  const { w, h } = one, boxes = [];
  let open = new Map();
  for (let y = 0; y < h; y++) {
    const now = new Map();
    for (let x = 0; x < w;) {
      const p = y * w + x, a = one.cells[p], b = other.cells[p];
      let end = x + 1;
      while (end < w && one.cells[y * w + end] === a && other.cells[y * w + end] === b) end++;
      const key = `${x} ${end} ${a} ${b}`, over = open.get(key);
      if (over) over[5]++;
      else boxes.push([one.colours[a], other.colours[b], x, y, end - x, 1]);
      now.set(key, over ?? boxes.at(-1));
      x = end;
    }
    open = now;
  }
  return boxes;
}

/** Part of the way from colour `a` to colour `b` (both #rgb or #rrggbb): k = 0 gives a, k = 1 gives b. */
export const between = (a, b, k) => written(mix(parsed(a), parsed(b), k));
