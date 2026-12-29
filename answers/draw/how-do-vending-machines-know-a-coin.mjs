// "How do vending machines know a coin?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do vending machines know a coin?', title = 'THE COIN TEST';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Most machines measure a coin\'s size and metal, then match them to the coins they know. So they can tell a pound from a 10p without looking at the picture.',
  'A coin too wide or too thick won\'t fit the slot, and one too small can drop straight to the return cup. The right size rolls on.',
  'Then it rolls past an electrical sensor, rather like a metal detector at the beach. Its metal makes tiny swirling currents, strong or weak by type.',
  'The machine compares those currents with the pattern it has stored for each coin it accepts. A close match means the size and metal are right together.',
  'If all is right, it adds the coin\'s value towards your drink. If not, it drops the coin into the return cup below.',
  'That\'s why a washer or foreign coin is nearly always turned down, even when the slot fits. Looking right isn\'t enough; it has to measure right too.'
];
export const seconds = [7.2, 7.8, 8.6, 8.2, 7, 7.9];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, SK = '#e0a878', SK2 = '#bd8052', BR = '#8f5a38', BR2 = '#6d4128';
  const rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  /** A thick bent line, such as an arm, its joints round. */
  function limb(points, w, c) { points.forEach((p, i) => { px.ellipse(p[0], p[1], w / 2, w / 2, c); const q = points[i + 1]; if (!q) return; const a = Math.atan2(q[1] - p[1], q[0] - p[0]), u = -Math.sin(a) * w / 2, v = Math.cos(a) * w / 2; px.poly([[p[0] + u, p[1] + v], [q[0] + u, q[1] + v], [q[0] - u, q[1] - v], [p[0] - u, p[1] - v]], c); }); }
  /** Somebody from the front, head and shoulders, x and y the middle of the face. o.look moves the eyes, o.shut closes them, o.mouth is smile, flat, sad, oh or grin. */
  function face(x, y, k, o = {}) {
    const s = o.skin ?? SK, s2 = o.shade ?? SK2, h = o.hair ?? '#4a2f24', h1 = o.hair1 ?? '#6b4838', top = o.top ?? '#3f9482', top1 = o.top1 ?? '#6fc0ae', P = (u, v) => [x + u * k, y + v * k], S = (L, c) => px.poly(L.map(([u, v]) => P(u, v)), c), el = (u, v, a, b, c) => px.ellipse(x + u * k, y + v * k, a * k, b * k, c);
    if (o.style === 'long') px.outlined(() => { el(0, -3, 18, 17, h); S([[-18, -3], [18, -3], [19, 22], [-19, 22]], h); });
    if (o.style === 'afro') px.outlined(() => { el(0, -7, 20, 17, h); });
    if (!o.bare) { px.outlined(() => { S([[-5, 13], [5, 13], [6, 21], [-6, 21]], s2); S([[-6, 18], [6, 18], [20, 23], [25, 44], [-25, 44], [-20, 23]], top); }); S([[-20, 24], [-15, 22], [-20, 44], [-25, 44]], top1); S([[-5, 17], [5, 17], [0, 22]], s2); }
    px.outlined(() => { el(-15, 1, 2.6, 4, s); el(15, 1, 2.6, 4, s); el(0, 0, 14.4, 16, s); }); el(-15, 1, 1, 2, s2); el(15, 1, 1, 2, s2);
    if (o.style === 'afro') { px.outlined(() => { el(0, -13, 15, 6, h); }); el(-6, -17, 6, 2.4, h1); }
    else if (o.style === 'long') { px.outlined(() => { S([[-15, -4], [-13, -13], [-4, -17], [6, -17], [13, -12], [15, -4], [11, -8], [2, -11], [-8, -8]], h); }); el(-5, -14, 5, 1.4, h1); }
    else if (o.style === 'bun') { px.outlined(() => { el(0, -20, 6, 5, h); }); px.outlined(() => { S([[-15, -3], [-14, -12], [-6, -17], [6, -17], [14, -12], [15, -3], [11, -9], [0, -11], [-11, -9]], h); }); el(-5, -14, 5, 1.4, h1); }
    else if (o.style !== 'bald') { px.outlined(() => { S([[-15.4, -2], [-15, -11], [-8, -18], [5, -19], [13, -14], [15.4, -9], [15.4, -2], [12.4, -8], [4, -10], [-6, -8], [-12.4, -8]], h); }); el(-3, -15, 6, 1.6, h1); }
    const shut = o.shut ?? 0, [lx, ly] = o.look ?? [0, 0];
    for (const e of [-1, 1]) {
      if (shut > 0.7) { const a = P(e * 6.4 - 3, 2.4), b = P(e * 6.4 + 3, 2.4); px.rect(R(a[0]), R(a[1]), R(b[0]) - R(a[0]) + 1, 1, K); px.set(R(a[0]) - 1, R(a[1]) - 1, K); px.set(R(b[0]) + 1, R(b[1]) - 1, K); }
      else { const v = (o.wide ? 4 : 2.9) * (1 - 0.8 * shut), pw = Math.max(2, R((o.wide ? 3 : 3.6) * k)), ph = Math.max(1, R(Math.min((o.wide ? 3.4 : 4.6) * k, v * 2 * k))), g = P(e * 6.4 + lx * 1.4, 1 + ly * 1.1), gx = R(g[0] - pw / 2), gy = R(g[1] - ph / 2); el(e * 6.4, 1, 3.3, v, '#ffffff'); px.rect(gx, gy, pw, ph, K); if (ph > 2) px.set(gx, gy, '#ffffff'); }
      const up = o.wide ? -2 : 0, a = P(e * 3, -5 + up + (o.cross ? 2 : 0)), b = P(e * 9.6, -5.4 + up); px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), o.brow ?? h, k > 1 ? 2 : 1);
      if (o.glasses) { const c = P(e * 6.4, 1); for (let q = 0; q < 28; q++) px.set(R(c[0] + 5.4 * k * Math.cos(q * 0.2244)), R(c[1] + 5 * k * Math.sin(q * 0.2244)), '#5b6780'); }
    }
    S([[-0.6, 3], [1.4, 3], [2.4, 7], [-1.6, 7]], s2); const m = P(0, 11), w = R(4 * k), mx = R(m[0]), my = R(m[1]), mouth = o.mouth ?? 'smile';
    if (mouth === 'flat') px.rect(mx - w + 1, my, 2 * w - 1, 1, K);
    if (mouth === 'smile') { px.rect(mx - w + 1, my, 2 * w - 1, 1, K); px.set(mx - w, my - 1, K); px.set(mx + w, my - 1, K); }
    if (mouth === 'sad') { px.rect(mx - w + 1, my, 2 * w - 1, 1, K); px.set(mx - w, my + 1, K); px.set(mx + w, my + 1, K); }
    if (mouth === 'oh') { px.ellipse(mx, my + 0.6, 2.4 * k, 3 * k, K); px.ellipse(mx, my + 1.6, 1.4 * k, 1.4 * k, '#c4504e'); }
    if (mouth === 'grin') { px.outlined(() => px.poly([[mx - w - 1, my - 2], [mx + w + 1, my - 2], [mx + w - 1, my + 2], [mx - w + 1, my + 2]], '#ffffff')); }
  }
  /** A hand from the side d (1 the right, -1 the left), thumb and fingers closed on what is at x, y. */
  const RED = '#d8433e', RED1 = '#ef7a68', RED2 = '#a82c2f', IN = '#cbd7e4', IN2 = '#a9b9cb', ST = '#aab5c2', ST1 = '#e8edf2', ST2 = '#76838f', GO = '#e6b23a', GO1 = '#ffe08a', GO2 = '#a97a1f', SI = '#c9d1da', SI1 = '#f1f5f8', SI2 = '#8d99a6', CU = '#cf7a3c', CU1 = '#f0ad70', CU2 = '#8f4a20', ZAP = '#1597d4', ZAP1 = '#bdf0ff', GR = '#3fae5a', GR1 = '#a5ecae', BAD = '#ff5a4a';

  const turn = (x, y, a, L) => L.map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]);
  const many = (n, r, off = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos((i + off) * 6.2832 / n), r * Math.sin((i + off) * 6.2832 / n)]);
  /** A pound coin: twelve sides, a gold ring round a silver middle, with its head on it where o is above 0. */
  function pound(x, y, r, a = 0, o = 1) { px.outlined(() => px.poly(turn(x, y, a, many(12, r + 0.4, 0.5)), GO)); px.ellipse(x - r * 0.12, y - r * 0.12, r * 0.8, r * 0.8, GO1); px.ellipse(x, y, r * 0.76, r * 0.76, GO2); px.ellipse(x, y, r * 0.68, r * 0.68, SI); px.ellipse(x - r * 0.1, y - r * 0.1, r * 0.5, r * 0.5, SI1); if (o > 0.5 && r > 7) { const q = r / 16; px.poly(turn(x, y, a, [[-3, -7], [2, -8], [5, -5], [5, 1], [3, 4], [7, 8], [-4, 8], [-2, 4], [-4, 3], [-4, 1], [-6, 0], [-4, -3]].map(([u, v]) => [u * q, v * q])), SI2); } }
  function washer(x, y, r, hole = '#2b1a26') { px.outlined(() => px.ellipse(x, y, r, r, SI2)); px.ellipse(x - r * 0.1, y - r * 0.1, r * 0.82, r * 0.82, '#b4bec9'); px.outlined(() => px.ellipse(x, y, r * 0.4, r * 0.4, hole)); }
  /** Somebody else's coin: round, silver round gold, and stars on it. */
  function foreign(x, y, r) { px.outlined(() => px.ellipse(x, y, r, r, SI)); px.ellipse(x - 1, y - 1, r * 0.8, r * 0.8, SI1); px.ellipse(x, y, r * 0.66, r * 0.66, GO2); px.ellipse(x, y, r * 0.56, r * 0.56, GO1); if (r > 6) for (const [u, v] of many(8, r * 0.82)) px.set(R(x + u), R(y + v), GO2); }
  function twenty(x, y, r) { px.outlined(() => px.poly(turn(x, y, 0, many(7, r + 0.6, -0.25)), SI)); px.ellipse(x - 1, y - 1, r * 0.55, r * 0.55, SI1); }
  /** The current going round in a coin's metal: n rings of it, always this blue. */
  function swirl(x, y, r, n, show = 1) { for (let i = 0; i < n; i++) { const q = r * (0.9 - i * 0.27), m = R(q * 6.4), from = sec * (2.2 - i * 0.3) + i * 2; for (let j = 0; j < m * 0.8 * show; j++) { const a = from + j * 6.2832 / m, w = j > m * 0.6 ? 2 : 1; px.rect(R(x + q * Math.cos(a)), R(y + q * Math.sin(a)), w, w, j > m * 0.7 ? ZAP1 : ZAP); } } }
  /** Two steel jaws on a bar, closed on what lies between a and b. */
  function jaws(a, b, y, down) { px.outlined(() => { px.rect(a - 12, y, b - a + 24, 4, ST); px.poly([[a - 6, y], [a, y], [a, y + down], [a - 3, y + down - 6], [a - 6, y + 8]], ST); px.poly([[b + 6, y], [b, y], [b, y + down], [b + 3, y + down - 6], [b + 6, y + 8]], ST); }); px.rect(R(a - 11), R(y), R(b - a + 22), 1, ST1); for (let u = a + 2; u < b - 1; u += 3) px.rect(R(u), R(y + 2), 1, 2, ST2); }
  function lamp(x, y, c, r = 3) { px.outlined(() => px.ellipse(x, y, r, r, c)); px.set(R(x - 1), R(y - 1), '#ffffff'); }
  function coil(x, y, r) { px.outlined(() => px.ellipse(x, y, r, r, CU)); px.outlined(() => px.ellipse(x, y, r - 6, r - 6, '#5b6675'), CU2); for (let i = 0; i < 3; i++) { const q = r - 1.4 - i * 1.8, m = R(q * 7); for (let j = 0; j < m; j++) px.set(R(x + q * Math.cos(j * 6.2832 / m)), R(y + q * Math.sin(j * 6.2832 / m)), i % 2 ? CU2 : CU1); } }

  if (scene === 0) {
    // your coin's picture rubs away; the jaws close on it, then go across to a real one and fit that too
    px.rect(0, 0, 107, 61, IN); px.rect(0, 17, 107, 4, IN2); const come = E(0, 0.16), rub = E(0.18, 0.32), shut = E(0.32, 0.46), go = E(0.58, 0.76), r = 15, A = 28, B = 79, Y = 39; px.outlined(() => px.rect(-2, 55, 112, 8, ST)); px.rect(0, 55, 107, 1, ST1);
    px.outlined(() => { px.rect(51, 38, 6, 18, '#5b6675'); px.rect(48, 34, 12, 11, '#2f3a4c'); }); lamp(54, 39, t > 0.78 ? GR : '#7a4a4a', 3.4); if (t > 0.78) px.rect(53, 38, 2, 2, GR1);
    px.outlined(() => px.poly([[B - 21, 55], [B - 18, 46], [B + 18, 46], [B + 21, 55]], '#3f5fa8')); px.rect(B - 19, 53, 39, 2, '#2f4a8a'); pound(B, Y, r, 0, 1); const x = A - 46 * (1 - come); pound(x, Y, r, (x - A) / r, rub < 0.5 ? 1 : 0);
    if (rub > 0 && rub < 1) for (let i = 0; i < 9; i++) px.rect(R(A - 8 + 18 * rnd(i) + 6 * rub), R(Y - 6 + 14 * rnd(i + 9) + 16 * rub * rub), 1, 1, SI2); const on = E(0.46, 0.56); if (on > 0) { swirl(A, Y, r, 3, on); swirl(B, Y, r, 3, on * go); } const at = A + (B - A) * go, wide = r + 1 + 9 * (1 - shut); if (t > 0.2) jaws(at - wide, at + wide, 20 - 10 * (1 - E(0.2, 0.32)) - 32 * Math.sin(go * Math.PI), 22);  px.rect(0, 0, 107, 17, '#1f3f66'); return;
  }
  if (scene === 1) {
    // two steel guides a pound apart: a wide coin sits on top and is pushed off, a small one slips out at the gap, and a pound just fits
    px.rect(0, 0, 107, 61, IN); px.rect(0, 0, 107, 2, IN2); const G0 = 66, G1 = 90, CX = 78, slide = (x0, y0, x1, y1) => { px.outlined(() => px.poly([[x0, y0], [x1, y1], [x1, y1 + 3], [x0, y0 + 3]], ST)); px.line(x0, y0, x1, y1, ST1); }; slide(66, 21, 30, 38); slide(66, 42, 36, 52); px.outlined(() => px.rect(2, 34, 42, 27, RED2));
    const plain = (x, y, r) => { px.outlined(() => px.ellipse(x, y, r, r, CU)); px.ellipse(x - r * 0.1, y - r * 0.1, r * 0.8, r * 0.8, CU1); px.ellipse(x, y, r * 0.66, r * 0.66, CU); }, wall = (x) => { px.outlined(() => px.rect(x, 21, 5, 42, ST)); px.rect(x, 21, 1, 42, ST1); px.rect(x + 4, 22, 1, 41, ST2); };
    const w0 = E(0.4, 0.48), w1 = E(0.54, 0.68), s0 = E(0.68, 0.75), s1 = E(0.76, 0.86); if (w0 > 0) { const x = CX - 59 * w1; plain(x, w1 < 0.2 ? -18 + 25 * w0 : 7 + 34 * (w1 - 0.2) / 0.8, 14); } if (s0 > 0) plain(CX - 4 * s0 - 40 * s1, -10 + 45 * s0 + 13 * s1, 6);
    wall(G0 - 5); wall(G1); px.rect(G0 - 6, 28, 7, 14, IN); px.rect(G0 - 6, 27, 7, 1, K); px.rect(G0 - 6, 42, 7, 1, K);
    const a = E(0.02, 0.24), b = E(0.3, 0.4), c = E(0.86, 0.95), first = t < 0.42; pound(CX, first ? -14 + 63 * a + 28 * b : -14 + 63 * c, 11); if (first ? a > 0.97 && b < 0.1 : c > 0.97) for (const x of [G0 - 4, G1 + 1]) { px.rect(x, 45, 3, 8, GR); px.rect(x, 45, 1, 8, GR1); }
    const ax = R(114 - 21 * E(0.48, 0.54) * (1 - E(0.6, 0.68))); px.outlined(() => { px.rect(ax, 5, 30, 4, ST2); px.rect(ax - 2, 1, 4, 12, ST); });
    px.outlined(() => px.poly([[0, 47], [46, 47], [43, 64], [3, 64]], RED)); px.rect(2, 48, 42, 1, RED1); if (t > 0.6) px.label('sent back', 23, 55); return;
  }
  if (scene === 2) {
    // a metal detector finds a coin under the sand; the machine's coils do the same to a pound, strongly, and to a washer, weakly
    px.rect(0, 0, 45, 61, '#b5e0f2'); px.rect(0, 20, 45, 6, '#4a9fc8'); px.rect(0, 25, 45, 40, '#efd08c'); px.rect(0, 33, 45, 30, '#d9ae62'); px.rect(0, 33, 45, 1, '#b98a42'); for (let i = 0; i < 12; i++) px.set(R(2 + 40 * rnd(i)), R(37 + 22 * rnd(i + 30)), '#b98a42'); const sw = 24 + 5 * Math.sin(sec * 1.3) * (1 - E(0.25, 0.4)), hit = E(0.3, 0.42);
    px.outlined(() => px.line(R(sw), 30, 12, 7, '#3a4152', 2)); px.outlined(() => px.ellipse(sw, 30, 10, 2.4, '#e8742e')); px.rect(R(sw) - 7, 29, 9, 1, '#ffb27a'); px.outlined(() => { limb([[-4, 14], [8, 10]], 8, '#3f6fb5'); }); px.outlined(() => { px.ellipse(12, 9, 5, 4.6, SK); px.poly([[12, 13], [17, 11], [18, 13], [14, 15]], SK); }); for (const y of [7, 9, 11]) px.line(12, y, 16, y - 1, SK2); px.outlined(() => px.rect(9, 3, 5, 3, '#3a4152'));
    for (let i = 0; i < 3; i++) { const v = 35 + i * 3, w = 7 - i; if (hit > i / 3) for (let u = -w; u <= w; u++) if (Math.abs(u) > 1) px.set(R(24 + u), R(v - (u * u) / 18), ZAP); } pound(24, 50, 7, 0, 0); if (hit > 0.5) swirl(24, 50, 7, 2, 1); px.rect(45, 0, 1, 61, K);
    px.rect(46, 0, 61, 61, IN); px.rect(46, 0, 61, 3, IN2); px.outlined(() => px.rect(47, 47, 62, 5, ST)); px.rect(47, 47, 60, 1, ST1); for (const x of [62, 92]) { px.line(x - 5, 18, x - 8, 0, '#a82c2f'); px.line(x + 5, 18, x + 2, 0, '#3a4152'); } coil(62, 31, 15); coil(92, 31, 15); const p = E(0.42, 0.6), q = E(0.66, 0.8), a = 34 + 58 * p, b = 34 + 28 * q; if (a > 46) { pound(a, 35, 11, (a - 92) / 11, 1); if (p > 0.98) swirl(92, 35, 11, 3, E(0.6, 0.68)); } if (b > 40 && q > 0) { washer(b, 35, 11, '#5b6675'); if (q > 0.98) swirl(62, 35, 11, 1, E(0.8, 0.86) * 0.7); }
    px.rect(0, 0, 45, 0, K); for (let y = 0; y < 61; y++) { px.set(45, y, K); } if (t > 0.64) px.label('strong', 91, 56); if (t > 0.82) px.label('weak', 62, 56); return;
  }
  if (scene === 3) {
    // every coin it takes has its own stripes on a card; yours goes along under them until the stripes run on
    px.rect(0, 0, 107, 61, '#1d4460'); px.rect(0, 0, 107, 1, '#2a5c7e'); const X = [3, 38, 73], ST3 = [[[2, 2], [8, 5], [18, 2], [25, 3]], [[1, 5], [10, 2], [15, 6], [25, 2]], [[3, 3], [9, 2], [14, 2], [19, 6], [27, 2]]], y1 = E(0.3, 0.38), y2 = E(0.56, 0.64), up = E(0.02, 0.1), x = 3 + 35 * y1 + 35 * y2, on = y2 > 0.99 ? 2 : y1 > 0.99 && y2 < 0.01 ? 1 : up > 0.99 && y1 < 0.01 ? 0 : -1, yes = on === 2;
    X.forEach((u, i) => { const good = yes && i === 2; px.outlined(() => px.rect(u, 2, 31, 30, good ? '#d5f3dc' : '#e8edf2')); if (i === 0) twenty(u + 15.5, 12, 7); if (i === 1) { px.outlined(() => px.ellipse(u + 15.5, 12, 8, 8, GO)); px.ellipse(u + 15, 11.4, 6.4, 6.4, GO1); px.outlined(() => px.ellipse(u + 15.5, 12, 4.4, 4.4, SI1), GO2); } if (i === 2) pound(u + 15.5, 12, 7, 0, 0); for (const [a, w] of ST3[i]) px.rect(u + a, 22, w, 10, good ? '#3fae5a' : '#3f7fc0'); });
    const Y = 34 + 30 * (1 - up); px.outlined(() => px.rect(x, Y, 31, 26, yes ? '#d5f3dc' : '#fff3c8')); for (const [a, w] of ST3[2]) px.rect(R(x + a), R(Y), w, 9, yes ? '#3fae5a' : '#e8792f'); pound(x + 15.5, Y + 17, 7, 0, 0); if (on === 0 || on === 1) for (let i = -4; i <= 4; i++) { px.rect(X[on] + 15 + i, 11 + i, 2, 2, '#d8433e'); px.rect(X[on] + 15 + i, 11 - i, 2, 2, '#d8433e'); }
    if (yes) { const g = E(0.66, 0.74); if (g > 0) px.outlined(() => px.poly([[42, 47], [46, 43], [50, 47], [60, 35], [65, 39], [50, 56]], '#3fae5a')); } px.label('your coin', on < 1 && y1 < 0.2 ? 58 : 21, 47); return;
  }
  if (scene === 4) {
    // a pound goes in and a can comes down; a washer goes in and drops into the cup
    px.rect(0, 0, 107, 61, RED); px.rect(0, 0, 107, 1, RED1); px.rect(57, 0, 1, 61, RED2); px.outlined(() => px.rect(3, 3, 51, 36, '#24466b')); px.rect(4, 4, 49, 1, '#3a6896'); for (const y of [20, 37]) { px.rect(3, y, 51, 2, ST); px.rect(3, y, 51, 1, ST1); }
    const CAN = ['#f2a23a', '#4fb59a', '#8f6ac9', '#f2d14a', '#4f9ad8'], can = (x, y, c) => { px.outlined(() => px.poly([[x - 3, y - 14], [x + 3, y - 14], [x + 5, y - 12], [x + 5, y - 2], [x + 3, y], [x - 3, y], [x - 5, y - 2], [x - 5, y - 12]], c)); px.rect(x - 3, y - 14, 6, 2, ST1); px.rect(x - 3, y - 1, 6, 1, ST2); px.rect(x - 4, y - 11, 1, 9, '#ffffff'); px.rect(x - 5, y - 9, 10, 4, '#ffffff'); px.rect(x - 1, y - 8, 3, 2, c); }; const got = E(0.2, 0.27), out = E(0.26, 0.46);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) if (j === 0 || i !== 2) can(10 + i * 12, j ? 36 : 19, CAN[(i + j * 2) % 5]); if (out < 0.3) can(34, 36 + 14 * out, CAN[4]); px.rect(3, 39, 51, 3, RED); px.rect(3, 39, 51, 1, K); px.outlined(() => px.rect(7, 44, 43, 14, '#2b1a26'));
    if (out > 0.3) { const f = (out - 0.3) / 0.7, y = R(51 - 9 * (1 - f)); px.outlined(() => px.poly([[20, y - 3], [22, y - 5], [37, y - 5], [39, y - 3], [39, y + 3], [37, y + 5], [22, y + 5], [20, y + 3]], CAN[4])); px.rect(37, y - 4, 2, 8, ST1); px.rect(20, y - 3, 1, 6, ST2); px.rect(23, y - 4, 13, 1, '#ffffff'); px.rect(28, y - 5, 4, 10, '#ffffff'); px.rect(29, y - 1, 2, 3, CAN[4]); } px.rect(7, 42, 43, 2, RED2);
    px.outlined(() => px.rect(61, 3, 40, 22, ST)); px.rect(61, 3, 40, 1, ST1); px.outlined(() => px.rect(84, 5, 2, 13, '#2b1a26')); const col = t < 0.2 || (t > 0.46 && t < 0.66) ? ST2 : t < 0.5 ? GR : BAD; lamp(70, 9, col, 3); px.outlined(() => px.rect(63, 15, 15, 8, '#12281c')); if (got > 0.5 && t < 0.6) px.sprite(['..##...#', '.#..#.##', '.#.....#', '###....#', '.#.....#', '####..###'], 66, 16, { '#': GR1 }); else if (t > 0.66) for (let i = 0; i < 4; i++) { px.set(69 + i, 17 + i, BAD); px.set(72 - i, 17 + i, BAD); }
    px.outlined(() => px.rect(66, 43, 30, 16, '#2b1a26')); const w = E(0.68, 0.82); if (w > 0) washer(81, 38 + 13 * w, 6.4); px.rect(58, 27, 49, 15, RED); px.rect(65, 41, 32, 2, RED2); for (let i = 0; i < 6; i++) px.outlined(() => px.rect(69 + (i % 3) * 9, 29 + (i > 2 ? 6 : 0), 6, 3, ST1)); px.outlined(() => px.poly([[65, 56], [97, 56], [95, 63], [67, 63]], RED1));
    const h1 = E(0, 0.1), h2 = E(0.48, 0.58), in1 = E(0.1, 0.18), in2 = E(0.58, 0.65), one = t < 0.4, k = one ? in1 : in2, hx = 85 + 30 * (1 - (one ? h1 : h2)) + 40 * (one ? E(0.18, 0.26) : E(0.65, 0.74)); if (k < 1 && (one ? h1 : h2) > 0) { const x = hx + 7 * (1 - k); for (let v = -6; v <= 6; v++) { const c = one ? (Math.abs(v) > 4 ? GO : SI) : SI2; px.rect(R(x), 11 + v, 3, 1, c); } px.rect(R(x) - 1, 5, 1, 13, K); px.rect(R(x) + 3, 5, 1, 13, K); px.rect(R(x), 4, 3, 1, K); px.rect(R(x), 18, 3, 1, K); }
    if (hx < 107) { const x = hx + 3 + 7 * (1 - k); px.outlined(() => limb([[x + 26, 40], [x + 14, 21]], 11, '#e0a02f')); px.outlined(() => { px.ellipse(x + 9, 14, 6, 5.4, BR); limb([[x + 7, 10], [x + 1, 9]], 3.4, BR); limb([[x + 7, 16], [x + 1, 14]], 3.4, BR); }); px.line(R(x + 7), 13, R(x + 11), 14, BR2); px.line(R(x + 8), 17, R(x + 12), 17, BR2); } return;
  }
  // a washer goes in at the slot, which it fits; the machine is not taken in, and back it comes, and somebody else's coin after it
  px.rect(0, 0, 107, 61, '#f3dfba'); px.rect(0, 0, 107, 2, '#e2c48e'); const a = E(0.02, 0.2), fall = E(0.24, 0.44), b = E(0.5, 0.62), fall2 = E(0.65, 0.82), two = t > 0.46, sad = fall > 0.8;
  px.outlined(() => px.rect(63, -2, 50, 66, RED)); px.rect(63, 0, 2, 61, RED1); px.outlined(() => { px.rect(67, 23, 15, 20, ST); px.rect(67, 40, 37, 22, ST); }); px.rect(69, 23, 11, 22, '#2b1a26'); px.rect(69, 42, 33, 20, '#2b1a26'); px.rect(67, 23, 1, 38, ST1); px.rect(80, 23, 1, 17, ST1);
  const drop = (f, thing) => { if (f <= 0) return; thing(74 + 8 * Math.max(0, f - 0.7) / 0.3, 16 + 36 * f); }; drop(fall, (x, y) => washer(R(x + 14 * E(0.36, 0.44)), y, 6)); drop(fall2, (x, y) => foreign(R(x), y, 6)); px.outlined(() => px.rect(68, 5, 34, 15, ST)); px.rect(68, 5, 34, 1, ST1); px.outlined(() => px.rect(73, 7, 2, 11, '#2b1a26')); lamp(92, 12, (sad && !two) || fall2 > 0.3 ? BAD : ST2, 4); px.rect(66, 21, 39, 1, RED); px.outlined(() => px.poly([[65, 57], [106, 57], [104, 64], [67, 64]], RED1));
  face(27, 26, 1.12, { style: 'afro', skin: BR, shade: BR2, hair: '#2a1c1a', hair1: '#4a3230', top: '#3f6fb5', top1: '#7aa3dd', look: [1, sad ? 1 : 0], mouth: sad ? (two && fall2 < 0.9 ? 'flat' : 'oh') : 'smile', wide: sad });
  const reach = two ? b * (1 - E(0.66, 0.74)) : a * (1 - E(0.24, 0.34)), hx = 46 + 25 * reach, hy = 44 - 30 * reach, hold = two ? fall2 === 0 && t > 0.48 : fall === 0; px.outlined(() => { limb([[44, 62], [48, 52], [hx - 5, hy + 3]], 9, '#3f6fb5'); }); if (hold) (two ? foreign : washer)(hx + 1, hy, reach > 0.9 ? 4 : 6, '#f3dfba'); px.outlined(() => { px.ellipse(hx - 4, hy + 2, 5, 4.6, BR); px.poly([[hx - 5, hy - 2], [hx + 1, hy - 4], [hx + 3, hy - 2], [hx - 1, hy + 1]], BR); px.poly([[hx - 5, hy + 5], [hx + 1, hy + 4], [hx + 2, hy + 2], [hx - 2, hy + 1]], BR); }); px.line(R(hx - 6), R(hy + 2), R(hx - 2), R(hy + 2), BR2);
}
