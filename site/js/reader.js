// Reads a line of print on a photo, here on the visitor's own device, for the black pen to know a name and an address when it sees one (whose.js). It is a very small reader, a network
// of 90,000 numbers made for this alone (docs/service.md, "The black pen"): it is given one line at a time, cut out and put straight (stripOf), and nothing it reads leaves the page.

/** Where its numbers are: asked for only as a photo goes in the box. */
export const NUMBERS = '/site/art/reader.bin';

/**
 * The reader in `buffer`, the bytes at NUMBERS: read({ width, cells }) gives { text, at, sure }, `at` how far along each of its letters stands, in the strip's own
 * columns, and `sure` how far the likeliest letter was ahead of the next, in the middle of them.
 */
export function readerOf(buffer) {
  const long = new DataView(buffer).getUint32(0, true), { rows, chars, ops } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long))), convs = ops.filter(({ op }) => op === 'conv');
  let float = 4 + long, byte = float + 8 * convs.reduce((sum, { out }) => sum + out, 0);
  for (const one of convs) {
    const size = new Float32Array(buffer.slice(float, float += 4 * one.out)), many = (one.dw ? 1 : one.in) * one.k[0] * one.k[1], from = new Int8Array(buffer, byte, one.out * many);
    one.add = new Float32Array(buffer.slice(float, float += 4 * one.out));
    one.by = Float32Array.from(from, (value, i) => value * size[Math.floor(i / many)]);
    byte += one.out * many;
  }
  /** One layer over `x`, { c, h, w, v }: v is c pictures, one after another, each h rows of w. */
  function over({ c, h, w, v }, { out, k: [kh, kw], s: [sh, sw], dw, relu, by, add }) {
    const H = Math.ceil(h / sh), W = Math.ceil(w / sw), to = new Float32Array(out * H * W), up = kh >> 1, side = kw >> 1, inner = dw ? 1 : c;
    for (let o = 0; o < out; o++) {
      const at = o * H * W;
      to.fill(add[o], at, at + H * W);
      for (let i = 0; i < inner; i++) {
        const from = (dw ? o : i) * h * w;
        for (let a = 0; a < kh; a++) for (let b = 0; b < kw; b++) {
          const much = by[((o * inner + i) * kh + a) * kw + b];
          if (!much) continue;
          for (let y = 0; y < H; y++) {
            const row = y * sh + a - up;
            if (row < 0 || row >= h) continue;
            const base = from + row * w + b - side, line = at + y * W, first = Math.max(0, Math.ceil((side - b) / sw)), last = Math.min(W, Math.floor((w - 1 + side - b) / sw) + 1);
            if (sw === 1) for (let x = first; x < last; x++) to[line + x] += much * v[base + x];
            else for (let x = first; x < last; x++) to[line + x] += much * v[base + x * sw];
          }
        }
      }
      if (relu) for (let i = at; i < at + H * W; i++) if (to[i] < 0) to[i] = 0;
    }
    return { c: out, h: H, w: W, v: to };
  }
  /** The same for a layer that only mixes its pictures, place by place, which is nine tenths of the work: four at a time, or a phone takes three times as long over a page. */
  function mixed({ c, h, w, v }, { out, relu, by, add }) {
    const size = h * w, to = new Float32Array(out * size);
    for (let o = 0; o < out; o++) {
      const at = o * size, row = o * c;
      to.fill(add[o], at, at + size);
      for (let i = 0; i < c; i += 4) {
        const n0 = by[row + i], n1 = by[row + i + 1], n2 = by[row + i + 2], n3 = by[row + i + 3], v0 = i * size, v1 = v0 + size, v2 = v1 + size, v3 = v2 + size;
        for (let x = 0; x < size; x++) to[at + x] += n0 * v[v0 + x] + n1 * v[v1 + x] + n2 * v[v2 + x] + n3 * v[v3 + x];
      }
      if (relu) for (let x = at; x < at + size; x++) if (to[x] < 0) to[x] = 0;
    }
    return { c: out, h, w, v: to };
  }
  return ({ width, cells }) => {
    const wide = width + (width % 2), v = new Float32Array(rows * wide);
    for (let x = 0; x < width; x++) for (let y = 0; y < rows; y++) v[y * wide + x] = cells[x * rows + y] / 255;
    let on = { c: 1, h: rows, w: wide, v }, kept = null;
    for (const one of ops) {
      if (one.op === 'conv') on = !one.dw && one.k[0] * one.k[1] === 1 && on.c % 4 === 0 ? mixed(on, one) : over(on, one);
      else if (one.op === 'flat') on = { c: on.c * on.h, h: 1, w: on.w, v: on.v };
      else if (one.op === 'keep') kept = on.v;
      else on.v.forEach((value, i) => { on.v[i] = value + kept[i]; });
    }
    // the likeliest letter in each column: one that goes on is one letter, and 0 is none
    let text = '', last = 0;
    const at = [], ahead = [];
    for (let x = 0; x < on.w; x++) {
      let best = 0;
      for (let c = 1; c < on.c; c++) if (on.v[c * on.w + x] > on.v[best * on.w + x]) best = c;
      if (best && best !== last) {
        text += chars[best - 1]; at.push(x * 2 + 1);
        let next = -Infinity;
        for (let c = 0; c < on.c; c++) if (c !== best && on.v[c * on.w + x] > next) next = on.v[c * on.w + x];
        ahead.push(on.v[best * on.w + x] - next);
      }
      last = best;
    }
    return { text, at, sure: ahead.sort((a, b) => a - b)[ahead.length >> 1] ?? 0 };
  };
}

let ready = null;
/** The reader, asked for once and kept while the page is open: null where it cannot be had, or has not come in `most` ms, and it is asked for again the next time. */
export function letterReader({ get = globalThis.fetch, most = 6000 } = {}) {
  ready ??= Promise.resolve(get(NUMBERS)).then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(new Error('no reader')))).then(readerOf).catch(() => { ready = null; return null; });
  return Promise.race([ready, new Promise((done) => { setTimeout(() => done(null), most).unref?.(); })]);
}
