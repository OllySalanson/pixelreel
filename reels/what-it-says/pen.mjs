// What this film is drawn with: little sheets of cells that can be flipped, squashed, turned and laid on the picture, thick
// letters, words that turn into things cell by cell, and people who can walk, reach and look. The picture itself is draw.mjs.
export const INK = '#1a1a24';

/** A sheet of cells, `w` by `h`, empty until something is drawn on it. */
export function sheet(w, h, drawIt = null) {
  const cells = new Array(w * h).fill(null);
  const pen = {
    w, h, cells,
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) cells[y * w + x] = c; },
    get(x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h ? cells[y * w + x] : null; },
    rect(x, y, a, b, c) { for (let j = Math.round(y); j < Math.round(y + b); j++) for (let i = Math.round(x); i < Math.round(x + a); i++) pen.set(i, j, c); },
    /** A rectangle with its corners off. */
    slab(x, y, a, b, c, r = 1) { for (let j = 0; j < b; j++) { const cut = Math.max(0, r - Math.min(j, b - 1 - j)); pen.rect(x + cut, y + j, a - 2 * cut, 1, c); } },
    oval(cx, cy, rx, ry, c) { for (let j = Math.floor(cy - ry); j <= cy + ry + 1; j++) for (let i = Math.floor(cx - rx); i <= cx + rx + 1; i++) if (((i - cx) / (rx + 0.3)) ** 2 + ((j - cy) / (ry + 0.3)) ** 2 <= 1) pen.set(i, j, c); },
    line(x0, y0, x1, y1, c, wide = 1) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), off = (wide - 1) / 2;
      for (let k = 0; k <= n; k++) for (let j = 0; j < wide; j++) for (let i = 0; i < wide; i++) pen.set(x0 + ((x1 - x0) * k) / n - off + i, y0 + ((y1 - y0) * k) / n - off + j, c);
    },
    poly(points, c) {
      const ys = points.map((p) => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
        const xs = [];
        points.forEach((a, k) => { const b = points[(k + 1) % points.length]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
        xs.sort((m, n) => m - n);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x <= Math.round(xs[k + 1]); x++) pen.set(x, y, c);
      }
    },
    /** Rows of letters, one a cell, "." see-through; `colours` says what each stands for, and k is the outline. */
    rows(rows, x, y, colours) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') pen.set(x + i, y + j, colours[ch] ?? (ch === 'k' ? INK : '#ff00ff')); })); },
    /** Another sheet laid on this one. */
    lay(other, x, y) { for (let j = 0; j < other.h; j++) for (let i = 0; i < other.w; i++) if (other.cells[j * other.w + i]) pen.set(x + i, y + j, other.cells[j * other.w + i]); },
    /** An outline one cell wide round all that is on the sheet. */
    edge(c = INK) {
      const was = cells.slice(), on = (i, j) => i >= 0 && j >= 0 && i < w && j < h && was[j * w + i];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!was[j * w + i] && (on(i + 1, j) || on(i - 1, j) || on(i, j + 1) || on(i, j - 1))) cells[j * w + i] = c;
      return pen;
    }
  };
  drawIt?.(pen);
  return pen;
}

/** Lays sheet `s` on the picture with its anchor (`ax`, `ay`, its foot unless said) at x, y: flipped, stretched by sx and sy, turned by `turn` (radians). */
export function stamp(px, s, x, y, { flip = false, sx = 1, sy = 1, turn = 0, ax = (s.w - 1) / 2, ay = s.h - 1, tone = null } = {}) {
  const co = Math.cos(-turn), si = Math.sin(-turn), reach = Math.ceil(Math.hypot(s.w * sx, s.h * sy)) + 1;
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
    const u = (i * co - j * si) / sx, v = (i * si + j * co) / sy, a = Math.round(ax + (flip ? -u : u)), b = Math.round(ay + v);
    if (a < 0 || b < 0 || a >= s.w || b >= s.h) continue;
    const c = s.cells[b * s.w + a];
    if (c) px.set(Math.round(x) + i, Math.round(y) + j, tone ? tone(c) : c);
  }
}

/** The cells that are on a sheet, as [x, y, colour], where they stand when it is stamped with its anchor at x, y. */
export function dots(s, x, y, { flip = false, ax = (s.w - 1) / 2, ay = s.h - 1 } = {}) {
  const all = [];
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) if (s.cells[j * s.w + i]) all.push([Math.round(x + (flip ? ax - i : i - ax)), Math.round(y + j - ay), s.cells[j * s.w + i]]);
  return all;
}

export const chance = (a, b = 0, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
export const clamp = (k, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, k));
export const mix = (a, b, k) => a + (b - a) * k;
/** 0 to 1 over the time from `a` to `b`, straight, slow at both ends, quickening, or slowing. */
export const over = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t, a, b) => { const k = over(t, a, b); return k * k * (3 - 2 * k); };
export const quicken = (t, a, b) => over(t, a, b) ** 2;
export const settle = (t, a, b) => 1 - (1 - over(t, a, b)) ** 2;
/** A ball's bounce: 1 where it lands, three smaller hops after. */
export const bounce = (t, a, b) => { const k = over(t, a, b); if (k < 0.45) return (k / 0.45) ** 2; if (k < 0.8) return 1 - 0.18 * (1 - ((k - 0.625) / 0.175) ** 2); return 1 - 0.05 * (1 - ((k - 0.9) / 0.1) ** 2); };

/** One thing turned into another, cell by cell, `k` of the way: every cell flies from where it was to where it goes, some before others. */
export function swarm(px, from, to, k, { lift = 10, seed = 1 } = {}) {
  if (k <= 0) { for (const [x, y, c] of from) px.set(x, y, c); return; }
  if (k >= 1) { for (const [x, y, c] of to) px.set(x, y, c); return; }
  const n = Math.max(from.length, to.length);
  for (let i = 0; i < n; i++) {
    const a = from[Math.floor((i * from.length) / n)], b = to[Math.floor((i * to.length) / n)], wait = chance(i, seed) * 0.45, q = clamp((k - wait) / 0.55), e = q * q * (3 - 2 * q);
    px.set(mix(a[0], b[0], e), mix(a[1], b[1], e) - Math.sin(Math.PI * e) * lift * (0.5 + chance(i, seed, 2)), q < 0.5 ? a[2] : b[2]);
  }
}

const LETTERS = {
  A: ['.####.', '##..##', '##..##', '##..##', '######', '##..##', '##..##', '##..##'], B: ['#####.', '##..##', '##..##', '#####.', '##..##', '##..##', '##..##', '#####.'],
  C: ['.####.', '##..##', '##....', '##....', '##....', '##....', '##..##', '.####.'], D: ['#####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '#####.'],
  E: ['######', '##....', '##....', '#####.', '##....', '##....', '##....', '######'], F: ['######', '##....', '##....', '#####.', '##....', '##....', '##....', '##....'],
  G: ['.####.', '##..##', '##....', '##....', '##.###', '##..##', '##..##', '.#####'], H: ['##..##', '##..##', '##..##', '######', '##..##', '##..##', '##..##', '##..##'],
  I: ['####', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '####'], K: ['##..##', '##..##', '##.##.', '####..', '####..', '##.##.', '##..##', '##..##'],
  L: ['##....', '##....', '##....', '##....', '##....', '##....', '##....', '######'], M: ['##...##', '###.###', '#######', '#######', '##.#.##', '##...##', '##...##', '##...##'],
  N: ['##..##', '###.##', '###.##', '######', '##.###', '##.###', '##..##', '##..##'], O: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'],
  P: ['#####.', '##..##', '##..##', '##..##', '#####.', '##....', '##....', '##....'], R: ['#####.', '##..##', '##..##', '##..##', '#####.', '##.##.', '##..##', '##..##'],
  S: ['.####.', '##..##', '##....', '.###..', '..###.', '....##', '##..##', '.####.'], T: ['######', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..', '..##..'],
  U: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'], V: ['##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.', '..##..'],
  W: ['##...##', '##...##', '##...##', '##.#.##', '#######', '#######', '###.###', '##...##'], Y: ['##..##', '##..##', '##..##', '.####.', '..##..', '..##..', '..##..', '..##..'],
  '?': ['.####.', '##..##', '....##', '...##.', '..##..', '..##..', '......', '..##..'], '!': ['##', '##', '##', '##', '##', '##', '..', '##'], ' ': ['...', '...', '...', '...', '...', '...', '...', '...'],
  4: ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.', '...##.'], 0: ['.####.', '##..##', '##..##', '##..##', '##..##', '##..##', '##..##', '.####.'], ',': ['..', '..', '..', '..', '..', '..', '##', '.#']
};
/** A word in thick letters, eight cells tall, lit from above, with an outline: a sheet of its own. */
export function word(text, face = '#fff6dc', foot = '#d9b98a') {
  const all = [...text].map((ch) => LETTERS[ch]), wide = all.reduce((n, l) => n + l[0].length + 1, 1);
  return sheet(wide + 1, 11, (p) => {
    let x = 1;
    for (const l of all) { l.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') { p.set(x + i, 2 + j, foot); } })); x += l[0].length + 1; }
    x = 1;
    for (const l of all) { l.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') p.set(x + i, 1 + j, face); })); x += l[0].length + 1; }
    p.edge();
  });
}

/** What people are made of: shade, base and light of each. */
export const SKIN = { light: ['#cf8a62', '#f2bd94', '#ffdcbc'], medium: ['#8f5a3c', '#c08558', '#dba678'], deep: ['#4a2c1e', '#774a32', '#96643f'] };

/**
 * Somebody, on a sheet 60 by 52 whose foot is at (30, 50). They look and lean the way `dir` says (1 right, -1 left).
 * `walk` is how many steps they have taken (null: standing); a hand is where it is, from its shoulder; `look` moves their eyes;
 * `hair`, `hat` and `over` draw on them, given the pen, the middle of the head and its top.
 */
export function person({ dir = 1, skin = SKIN.light, top = ['#2b5f8a', '#3c82b8'], legs = ['#3a3f5c', '#515880'], shoes = '#3b2a26', walk = null, near = [3, 9], far = [-3, 9], look = [1, 0], eyes = 'open', mouth = 'flat',
  hair = null, hat = null, over: extra = null, bob = 0, crouch = 0, small = 0, coat = 0, held = null, heldFar = null, blush = false } = {}) {
  const s = sheet(60, 56), cx = 30, step = walk === null ? 0 : Math.sin(walk * Math.PI * 2), rise = walk === null ? 0 : Math.abs(Math.cos(walk * Math.PI * 2)) * 1.4;
  const leg = 9 - small * 2 - crouch, hip = 50 - leg - rise + bob, trunk = 11 - small * 2, neck = hip - trunk, d = dir;
  const part = (drawIt, at = [0, 0]) => { const p = sheet(60, 56, drawIt).edge(); s.lay(p, ...at); };
  const armOf = (hand, front, holds) => {
    const sx = cx + d * (front ? -1 : 2) + (front ? -d : d) * 2, sy = neck + 3, hx = sx + d * hand[0], hy = sy + hand[1], far2 = Math.hypot(hand[0], hand[1]), bend = Math.max(0, 11 - far2) * 0.45, mx = (sx + hx) / 2 - d * bend * 0.9, my = (sy + hy) / 2 + bend * 0.5;
    if (holds) s.lay(holds(hx, hy), 0, 0);
    part((p) => { p.line(sx, sy, mx, my, front ? top[1] : top[0], 3); p.line(mx, my, hx, hy, front ? top[1] : top[0], 3); p.oval(hx, hy, 1.4, 1.4, skin[1]); });
  };
  const legOf = (k, front) => part((p) => {
    const fx = cx + (front ? -2 : 2) * d + k * 5 * d, lift = walk === null ? 0 : Math.max(0, front ? step : -step) * 1.5, fy = 50 - lift;
    p.line(cx + (front ? -2 : 2) * d, hip, fx, fy - 2, front ? legs[1] : legs[0], 4);
    p.rect(fx - 2 + (d > 0 ? 0 : -1), fy - 1, 5, 2, shoes);
  });
  armOf(far, false, heldFar);
  legOf(-step, false); legOf(step, true);
  part((p) => {
    p.slab(cx - 5, neck, 11, trunk + 1 + coat, top[1], 2); p.rect(d > 0 ? cx - 5 : cx + 4, neck + 2, 2, trunk - 2 + coat, top[0]); extra?.body?.(p, cx, neck, trunk);
  });
  // the head: eleven wide, as big as the body, as faces are what is looked at
  const hx = cx + d, ht = neck - 11;
  part((p) => {
    p.slab(hx - 5, ht, 11, 12, skin[1], 2); p.rect(d > 0 ? hx - 5 : hx + 4, ht + 3, 2, 7, skin[0]); p.set(d > 0 ? hx - 4 : hx + 4, ht + 6, skin[2]);
    hair?.(p, hx, ht, d);
  });
  const ex = hx + d * 1 + look[0] * (d > 0 ? 1 : 1), ey = ht + 6 + look[1];
  for (const e of [ex - 2, ex + 2]) {
    if (eyes === 'shut') s.rect(e - (e < ex ? 1 : 0), ey + 1, 2, 1, INK);
    else if (eyes === 'wide') { s.rect(e - 1, ey - 1, 3, 3, '#ffffff'); s.set(e + Math.sign(look[0]) * 0, ey + Math.sign(look[1]), INK); }
    else s.rect(e, ey - 0, 1, 2, INK);
  }
  if (blush) for (const e of [ex - 4, ex + 4]) s.set(e, ey + 2, '#e88a7a');
  const my = ht + 9 + (look[1] > 0 ? 1 : 0);
  if (mouth === 'flat') s.rect(ex - 1, my, 3, 1, skin[0]);
  if (mouth === 'smile') { s.rect(ex - 1, my + 1, 3, 1, '#7a2f2a'); s.set(ex - 2, my, '#7a2f2a'); s.set(ex + 2, my, '#7a2f2a'); }
  if (mouth === 'grin') { s.rect(ex - 2, my, 5, 1, '#ffffff'); s.rect(ex - 1, my + 1, 3, 1, '#7a2f2a'); }
  if (mouth === 'o') { s.rect(ex - 0, my, 2, 2, '#7a2f2a'); }
  if (mouth === 'roar') { s.rect(ex - 2, my - 1, 5, 4, INK); s.rect(ex - 1, my, 3, 2, '#c8453c'); s.rect(ex - 1, my - 1, 3, 1, '#ffffff'); }
  if (hat) s.lay(hat(hx, ht, d), 0, 0);
  armOf(near, true, held);
  s.foot = [30, 50]; s.crown = [hx, ht]; s.hand = [cx - d + -d * 2 + d * near[0], neck + 3 + near[1]];
  return s;
}
/** Lays a person on the picture with their feet at x, y. */
export const stand = (px, s, x, y, how = {}) => stamp(px, s, x, y, { ax: 30, ay: 50, ...how });
