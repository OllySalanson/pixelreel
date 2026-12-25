// "How does a toilet flush with no power?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a toilet flush with no power?', title = 'NO POWER';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Most toilets flush without power because water high in the tank falls by gravity. No motor or electricity is needed.',
  'In many toilets, pressing the handle lifts a flap at the tank\'s bottom, like pulling a bath plug. In older British ones, it heaves the water up and over into a pipe instead.',
  'Tank water rushes down through jets round the bowl. That push drives the water up and over the trap bend.',
  'In some toilets, water pouring over that bend pulls the rest behind it, with a gulp. In most British ones, the rush alone washes it through.',
  'When the tank is empty, the flow stops. By now the flap has dropped shut, ready for the next flush.',
  'Fresh water enters through a valve, pushed by mains pressure. A float rises and switches it off at the right level.',
  'So in a power cut, that toilet can flush again if water still refills it. One with an electric pump won\'t work, so leave it until the power is back.'
];
export const seconds = [7, 5.2, 6.4, 7, 7.5, 6.9, 6.4];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const WALL = '#cfe6e0', WALL1 = '#b9d6cf', FLOOR = '#a9825f', FLOOR1 = '#c49c76', DK = '#26304e', DK1 = '#303c60', DFL = '#3a3350', DFL1 = '#4a4264';
  const POR = '#ffffff', POR1 = '#dfe6ee', IN = '#aebfcb', WA = '#4a9fd4', WA1 = '#a9defa', PIPE = '#8d99a6', FLAP = '#e0443f', ORB = '#f2962e', ORB1 = '#ffc978', ST = '#aab5c2', ST2 = '#76838f', SK = '#a8704a', SK1 = '#c98f66', SK2 = '#86552f', SLV = '#7a5fc4', SLV1 = '#a08be0', SEAT = '#c98a4a', SEAT1 = '#e3ad70', GO = '#ffd23e';

  // the toilet cut in half from the side, in its own measure: the tank on the left, the bowl on the right, and the pipe that bends up behind the bowl and down through the floor
  const TANK = [10, 6, 36, 25], BOWL = [[43, 20], [91, 20], [89, 33], [82, 41], [72, 49], [60, 50], [54, 42], [46, 34], [43, 29]], WAY = [[63, 45], [54, 51], [44, 50], [34, 42], [29, 39], [24, 42], [22, 50], [22, 80]], RAD = 3.8, FULL = 9, REST = 42.6;
  const LEN = []; { let s = 0; WAY.forEach((p, i) => { if (i) s += Math.hypot(p[0] - WAY[i - 1][0], p[1] - WAY[i - 1][1]); LEN.push(s); }); }
  const CREST = LEN[4];
  const at = (s) => { let i = 1; while (i < WAY.length - 1 && LEN[i] < s) i++; const f = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1]), a = WAY[i - 1], b = WAY[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  /** How far a point is from the middle of the pipe, and how far along it. */
  function near(u, v) { let best = [99, 0]; for (let i = 1; i < WAY.length; i++) { const [a, b] = WAY[i - 1], [c, d] = WAY[i], dx = c - a, dy = d - b, f = Math.max(0, Math.min(1, ((u - a) * dx + (v - b) * dy) / (dx * dx + dy * dy))), g = Math.hypot(u - a - f * dx, v - b - f * dy); if (g < best[0]) best = [g, LEN[i - 1] + f * (LEN[i] - LEN[i - 1])]; } return best; }
  function inside(poly, u, v) { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) odd = !odd; } return odd; }
  const BODY = [[40, 26], [94.5, 26], [93, 36], [84, 46], [76, 56], [14, 56], [14, 28], [40, 28]];

  /** x, y and k place it. o.tank is the row its water is at, o.lift how far the flap is up, o.bowl the row the bowl's water is at, o.run whether water runs from tank to bowl, o.past how far water has got beyond the bend (0 to 1), o.gulp air in the bend, o.press the handle, o.fill water coming in. */
  function toilet(x, y, k, o) {
    const g = [], tank = o.tank ?? FULL, bowl = o.bowl ?? REST, past = o.past ?? 0, end = CREST + past * (LEN[7] - CREST), P = (u, v) => [x + u * k, y + v * k];
    const what = (i, j) => { const u = (i + 0.5 - x) / k, v = (j + 0.5 - y) / k; if (u < 0 || v < -2 || u > 96) return 0; if (u > 39 && v < 20) return 0; if (u < 13 && v > 30) return 0;
      if (u > TANK[0] && u < TANK[2] && v > TANK[1] && v < TANK[3]) return v > tank ? 3 : 2;
      if (u > 27 && u < 33 && v >= 25 && v < 32.4) return o.run ? 3 : 2; if (u >= 27 && u < 47 && v > 28 && v < 32.4) return o.run && v > 29 ? 3 : 2;
      if (u > 42 && v > 19 && v < 51 && inside(BOWL, u, v)) return v > bowl ? 3 : v > 26 ? 2 : 0;
      const [d, s] = u < 68 && v > 34 ? near(u, v) : [99, 0]; if (d < RAD) { if (o.gulp && s > 4) { const b = Math.sin(s * 0.9 - sec * 9) + Math.sin(s * 0.37 + 1) * 0.6; if (b > 0.9 - o.gulp) return s < CREST && v > REST ? 3 : 2; } if (s < CREST) return v > bowl || past > 0.6 ? 3 : 2; return s < end && (past > 0.6 || d < 2.4) ? 3 : 2; }
      if (u < 30 && d < RAD + 1.6 && v > 55) return 4;
      if (u > 7 && u < 39 && v > 1 && v < 29) return 1; return inside(BODY, u, v) ? 1 : 0; };
    for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) g.push(what(i, j)); const G = (i, j) => (i < 0 || j < 0 || i > 106 || j > 60 ? -1 : g[j * 107 + i]);
    for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) { const c = G(i, j); if (!c) { if ([G(i - 1, j), G(i + 1, j), G(i, j - 1), G(i, j + 1)].some((q) => q === 1 || q === 4)) px.set(i, j, K); continue; }
      const edge = c === 1 || c === 4 ? [G(i - 1, j), G(i + 1, j), G(i, j - 1), G(i, j + 1)].some((q) => q === 2 || q === 3) : false; if (edge) { px.set(i, j, K); continue; }
      if (c === 1) px.set(i, j, G(i - 2, j) === 0 || G(i, j + 2) === 0 ? POR1 : POR); else if (c === 4) px.set(i, j, PIPE); else if (c === 2) px.set(i, j, IN); else px.set(i, j, G(i, j - 1) === 2 || G(i, j - 1) === 0 ? WA1 : WA); }
    // the lid of the tank, and the seat
    px.outlined(() => px.poly([P(5, -1), P(41, -1), P(41, 2.6), P(5, 2.6)], POR)); px.poly([P(5, 1.4), P(41, 1.4), P(41, 2.6), P(5, 2.6)], POR1);
    px.outlined(() => px.poly([P(41, 23.4), P(96, 23.4), P(96, 25.6), P(41, 25.6)], SEAT)); px.poly([P(41, 23.4), P(96, 23.4), P(96, 24.3), P(41, 24.3)], SEAT1);
    // the pipe that brings water, its valve, and the float on its arm
    const level = Math.min(tank, 20.4), fy = Math.max(level, 9.4); px.outlined(() => { px.poly([P(-30, 7.6), P(12, 7.6), P(12, 10.2), P(-30, 10.2)], ST); px.poly([P(11, 6.6), P(15, 6.6), P(15, 11.6), P(11, 11.6)], ST2); });
    if (o.fill) { for (let q = 0; q < 40; q++) { const v = 11.6 + q * 0.5; if (v < tank) px.rect(R(P(12.2, 0)[0]), R(P(0, v)[1]), Math.max(2, R(1.7 * k)), 1, (q + R(sec * 14)) % 4 ? WA1 : WA); } }
    { const a = P(14, 8.4), b = P(21, fy); px.outlined(() => px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), ST, k > 1.4 ? 2 : 1)); px.outlined(() => px.ellipse(b[0], b[1], 2.9 * k, 2.7 * k, ORB)); px.ellipse(b[0] - k, b[1] - k, k, 0.8 * k, ORB1); }
    // the flap over the way out, its chain, and the handle that pulls it
    const lift = o.lift ?? 0, press = o.press ?? lift, a = -lift * 1.05, tip = [26.6 + 7.2 * Math.cos(a), 24.4 + 7.2 * Math.sin(a)], arm = [31, 9 - 4 * press * 0.5], q = P(...tip), m = P(...arm), w = P(38, 9), z = P(o.short ? 43 : 49, 9 + 5 * press);
    for (let f = 0; f <= 1; f += 0.5 / Math.max(6, (tip[1] - arm[1]) * k)) { const cy = m[1] + (q[1] - m[1]) * f; if (R(cy) % 3 || f > 0.9) px.set(R(m[0] + (q[0] - m[0]) * f), R(cy), K); }
    px.outlined(() => px.line(R(w[0]), R(w[1]), R(m[0]), R(m[1]), ST2, k > 1.4 ? 2 : 1)); const h = P(26.6, 24.4); px.outlined(() => px.line(R(h[0]), R(h[1]), R(q[0]), R(q[1]), FLAP, k > 1.4 ? 3 : 2));
    if (!o.close) px.outlined(() => px.line(R(w[0]), R(w[1]), R(z[0]), R(z[1]), ST, k > 1.4 ? 3 : 2)); if (o.hand) hand(z[0] - 6, z[1] - 4 - (o.up ?? 0));
  }
  /** Little light dashes carried along the pipe from s0 to s1. */
  function dashes(x, y, k, s0, s1, n, speed, c = '#ffffff') { for (let i = 0; i < n; i++) { const s = s0 + (((i / n) * (s1 - s0) + sec * speed) % (s1 - s0)), p = at(s), q = at(s + 2.4); px.line(R(x + p[0] * k), R(y + p[1] * k), R(x + q[0] * k), R(y + q[1] * k), c, 1); } }
  function hand(x, y) { x = R(x); y = R(y); px.outlined(() => px.poly([[x + 11, y - 1], [x + 13, y + 8], [x + 17, y + 7], [x + 46, y - 32], [x + 32, y - 38], [x + 12, y - 4]], SLV)); px.poly([[x + 11, y - 1], [x + 13, y - 1], [x + 35, y - 37], [x + 32, y - 38], [x + 12, y - 4]], SLV1); px.outlined(() => { px.rect(x + 4, y - 1, 8, 9, SK); for (const q of [0, 1, 2]) px.rect(x + (q === 2 ? 1 : 0), y - 1 + q * 3, 6, 3, SK); }); px.outlined(() => px.poly([[x + 11, y - 1], [x + 8, y - 4], [x + 2, y - 4], [x + 2, y - 2], [x + 6, y - 1]], SK)); px.rect(x + 3, y - 4, 5, 1, SK1); for (const q of [1, 2]) px.rect(x, y - 1 + q * 3, 7, 1, SK2); }
  function room(dark, floor) { px.rect(0, 0, 107, 61, dark ? DK : WALL); for (let y = 6; y < floor; y += 12) px.rect(0, y, 107, 1, dark ? DK1 : WALL1); for (let x = 8; x < 107; x += 14) px.rect(x, 0, 1, floor, dark ? DK1 : WALL1); px.rect(0, floor, 107, 61 - floor, dark ? DFL : FLOOR); px.rect(0, floor, 107, 1, dark ? DFL1 : FLOOR1); }
  function arrow(x, from, to, c, w = 1, head = 4) { const d = Math.sign(to - from), len = Math.abs(to - from); if (len < head + 2) return; px.outlined(() => { for (let i = 0; i < len - head; i++) px.rect(R(x) - w, R(from + d * i), 2 * w + 1, 1, c); for (let i = 0; i <= head; i++) px.rect(R(x) - i - (w > 1 ? w - 1 : 0), R(to - d * i), 2 * i + 1 + (w > 1 ? 2 * (w - 1) : 0), 1, c); }); }
  function bolt(x, y, k, c) { px.outlined(() => px.poly([[2, 0], [8, 0], [5, 6], [9, 6], [1, 16], [3, 9], [-1, 9]].map(([a, b]) => [x + a * k, y + b * k]), c)); }
  /** Water runs round the rim, under the seat, and falls from holes in it down the sides of the bowl. */
  function jets(x, y, k, n) {
    if (n <= 0) return; const L = [[47, 32], [54, 42], [60, 49]], M = [[90, 29], [82, 40], [72, 48]]; px.rect(R(x + 44 * k), R(y + 26.6 * k), R(47 * k * n), Math.max(2, R(1.6 * k)), WA); px.rect(R(x + 44 * k), R(y + 26.6 * k), R(47 * k * n), 1, WA1);
    for (let q = 0; q < 8; q++) { const u = 48 + q * 5.6; if (u > 44 + 47 * n) continue; for (let i = 0; i < 2; i++) { const f = (i / 2 + q * 0.37 + sec * 2) % 1; px.rect(R(x + u * k), R(y + (28.8 + 5 * f) * k), 1, 2, i ? '#ffffff' : WA1); } }
    for (const side of [L, M]) for (let i = 0; i < 18 * n; i++) { const f = ((i * 0.618 + sec * 1.3) % 1) * 1.98, a = side[Math.floor(f)], b = side[Math.floor(f) + 1], g = f % 1, u = a[0] + (b[0] - a[0]) * g + (side === L ? 1 : -1) * (0.6 + (i % 3) * 0.8), v = a[1] + (b[1] - a[1]) * g; px.rect(R(x + u * k), R(y + v * k), 2, 2, i % 3 ? '#8fd0f2' : '#ffffff'); }
  }

  if (scene === 0) {
    // the handle goes down and the water in the tank falls through the bowl and away, with nothing plugged in
    const X = 8, Y = 19, Z = 0.74; room(false, 60); const p = E(0.08, 0.2) * (1 - E(0.66, 0.74)), f = E(0.14, 0.62), run = t > 0.13 && t < 0.64, past = E(0.22, 0.34) * (1 - E(0.64, 0.78));
    toilet(X, Y, Z, { tank: FULL + 15.5 * f, lift: p, run, bowl: REST - 4 * E(0.16, 0.28) + 9 * E(0.34, 0.62) - 5 * E(0.68, 0.84), past, hand: t < 0.8, up: 26 * E(0.7, 0.8) });
    if (run) jets(X, Y, Z, 1); if (past > 0.4) dashes(X, Y, Z, 0, LEN[7], 9, 30);
    px.rect(0, 0, 107, 17, '#24647a'); if (run) arrow(62, 41, 41 + 13 * E(0.16, 0.3), GO, 1, 3);
    bolt(90, 38, 1.15, '#ffd23e'); const no = E(0.02, 0.1); if (no > 0) px.outlined(() => { px.line(86, 58, R(86 + 15 * no), R(58 - 19 * no), '#d9362f', 2); px.line(86, 39, R(86 + 15 * no), R(39 + 19 * no), '#d9362f', 2); }); return;
  }
  if (scene === 1) {
    // inside the tank: the handle pulls the chain and the chain pulls up the flap; beside it a bath with its plug pulled
    room(false, 61); const p = E(0.14, 0.34), f = E(0.36, 1), run = p > 0.5; toilet(-17, 3, 1.62, { tank: FULL + 10 * f, lift: p, run, hand: true });
    if (p > 0.6) for (let i = 0; i < 12; i++) { const u = 27.6 + (i * 3.7) % 5, v = 21 + ((i * 0.31 + sec * 1.4) % 1) * 7; px.rect(R(-17 + u * 1.62), R(3 + v * 1.62), 1, 3, WA1); }
    px.rect(68, 0, 39, 61, '#f3dfae'); px.rect(67, 0, 1, 61, K); const up = E(0.42, 0.56), lv = R(25 + 9 * E(0.52, 1));
    for (const q of [73, 97]) px.outlined(() => px.poly([[q, 44], [q + 5, 44], [q + 4, 51], [q + 1, 51]], ST2)); px.outlined(() => px.rect(85, 44, 6, 17, PIPE)); px.rect(86, 44, 4, 17, up > 0.3 ? WA : IN); px.outlined(() => { px.poly([[70, 21], [105, 21], [104, 36], [99, 45], [76, 45], [71, 36]], POR); px.rect(68, 19, 39, 3, POR); }); px.rect(68, 21, 39, 1, POR1); px.outlined(() => px.poly([[73, 22], [102, 22], [101, 35], [97, 42], [78, 42], [74, 35]], IN)); px.poly([[73.4, lv], [101.6, lv], [101, 35], [97, 42], [78, 42], [74, 35]], WA); px.rect(74, lv, 28, 1, WA1); px.outlined(() => { px.rect(100, 9, 3, 10, ST); px.rect(95, 9, 6, 3, ST); px.rect(95, 9, 3, 5, ST); px.rect(99, 6, 5, 3, ST2); });
    if (up > 0.3) { for (let i = 0; i < 6; i++) px.rect(86 + (i * 3) % 4, R(45 + ((i * 0.23 + sec * 1.5) % 1) * 13), 1, 3, WA1); for (let i = 0; i < 9; i++) { const a = i * 0.7 + sec * 5, r = 1 + i * 0.7; px.set(R(88 + r * Math.cos(a)), R(39 - i * 0.3 + r * 0.3 * Math.sin(a)), '#ffffff'); } }
    const py = R(39 - 13 * up); for (let y = 0; y < py; y++) if (y % 3) px.set(88, y, K); px.outlined(() => { px.poly([[84, py], [92, py], [91, py + 3], [85, py + 3]], '#3a4152'); }); px.rect(85, py, 6, 1, '#6b7488');
    const hy = R(11 - 9 * up); px.outlined(() => px.poly([[83, hy], [93, hy], [95, -20], [81, -20]], SLV)); px.outlined(() => px.rect(83, hy, 10, 6, SK)); px.rect(83, hy, 10, 1, SK1); for (const q of [85, 88, 91]) px.rect(q, hy + 3, 1, 3, SK2);
    return;
  }
  const X = -13, Y = -16, Z = 1.26;   // close on the bowl and the bend
  /** The way the water goes, down the bowl, along, up and over. */
  function way(n, from = 1) { if (n - from < 4) return; const p = at(n), q = at(n - 3), a = Math.atan2(p[1] - q[1], p[0] - q[0]), c = [X + p[0] * Z, Y + p[1] * Z], T = (r, b) => [c[0] + r * Math.cos(a + b), c[1] + r * Math.sin(a + b)]; px.outlined(() => { for (let s = from; s <= n - 2; s += 1) { const w = at(s); px.rect(R(X + w[0] * Z) - 1, R(Y + w[1] * Z) - 1, 2, 2, GO); } px.poly([T(5, 0), T(5, 2.2), T(5, -2.2)], GO); }); }
  if (scene === 2) {
    room(false, 55); const go = E(0.06, 0.2), rise = E(0.2, 0.55), past = E(0.24, 0.72); toilet(X, Y, Z, { close: true, tank: FULL + 2 + 9 * E(0.1, 1), lift: 1, run: go > 0.3, bowl: REST - 8 * rise, past: past * 0.58 }); jets(X, Y, Z, go);
    if (go > 0.3) for (let i = 0; i < 5; i++) { const u = 28 + ((i * 4 + sec * 26) % 18); px.rect(R(X + u * Z), R(Y + 30.6 * Z), 3, 1, '#ffffff'); }
    // the way it is pushed: down the bowl, along, up and over
    const g = E(0.4, 0.78); if (g > 0) way((LEN[5] + 5) * g);
    return;
  }
  if (scene === 3) {
    room(false, 55); const e = E(0.12, 0.72); toilet(X, Y, Z, { close: true, tank: 20 + 4.8 * E(0, 0.5), lift: 1, run: t < 0.5, bowl: REST - 8 + 14 * e, past: 1 }); jets(X, Y, Z, 1 - E(0.4, 0.54)); dashes(X, Y, Z, 0, LEN[7] - 20, 12, 34);
    way(LEN[5] + 5, 8);
    return;
  }
  if (scene === 4) {
    // the flap has dropped, air gets in at the bottom of the bowl and the stream falls apart, and a little fresh water settles in the bend
    room(false, 58); const shut = E(0, 0.12), air = E(0.12, 0.32), stop = E(0.4, 0.56), back = E(0.6, 0.92), x = 5, y = 2; toilet(x, y, 1, { tank: 24.8 - 5 * E(0.1, 1), lift: 1 - shut, press: 0, bowl: 49 - 6.4 * back, past: 1 - stop, gulp: air * (1 - stop) * 1.3, fill: true });
    if (stop < 1) for (let i = 0; i < 8; i++) { const s = ((i / 8) * CREST + sec * 16) % CREST, p = at(s), r = i % 2 ? 1.6 : 1; if (air > i / 8) { const u = x + p[0] + Math.sin(i * 2.3) * 1.8, v = y + p[1] + Math.cos(i * 3.1) * 1.6; px.ellipse(u, v, r, r, '#eaf8ff'); } } if (back > 0 && back < 1) jets(x, y, 1, 0.99);
    if (air > 0 && stop < 1) { const a = 0.8 * Math.sin(sec * 4); arrow(68, 31 + a, 45 + a, '#ffffff', 1, 4); }
    return;
  }
  if (scene === 5) {
    // the tank fills, and the float shuts the valve as it comes up
    room(false, 61); const f = E(0.06, 0.74), x = 8, y = 3, k = 2.05; toilet(x, y, k, { tank: 23 - 14 * f, lift: 0, fill: f < 1, short: true });
    if (f < 1) for (let i = 0; i < 5; i++) px.rect(R(-4 + ((i * 7 + sec * 22) % 34)), R(y + 8.8 * k), 4, 1, WA1); else px.outlined(() => px.rect(R(x + 11 * k), R(y + 6.6 * k), R(4 * k), R(5 * k), '#d9362f'));
    const a = R(1.2 * Math.sin(sec * 3)); if (f < 1) { px.outlined(() => { px.poly([[1 + a, 27], [8 + a, 27], [8 + a, 24], [14 + a, 29], [8 + a, 34], [8 + a, 31], [1 + a, 31]], GO); }); const v = y + (23 - 14 * f) * k; arrow(41, Math.min(52, v + 14), v + 4, GO, 1, 3); }
    return;
  }
  // the lights are off all down the street, and it flushes and fills as it always does
  const p = E(0.08, 0.2) * (1 - E(0.42, 0.48)), f = E(0.14, 0.42), again = E(0.5, 0.86), run = t > 0.13 && t < 0.44, past = E(0.2, 0.28) * (1 - E(0.42, 0.52)), x = -3, y = 11, k = 0.84; room(true, 57);
  px.outlined(() => px.rect(80, 1, 25, 14, '#6d5a78')); px.rect(82, 3, 21, 10, '#141a33'); px.ellipse(97, 7, 3, 3, '#f4efcf'); px.ellipse(95.6, 6.4, 2.4, 2.4, '#141a33'); px.rect(91, 3, 1, 10, '#6d5a78'); for (const [a, b] of [[84, 5], [87, 10], [100, 11]]) px.set(a, b, '#ffffff');
  px.rect(69, 0, 1, 5, '#aab4cc'); px.outlined(() => px.ellipse(69.5, 13, 3, 3, '#56607f')); px.outlined(() => px.poly([[67, 5], [72, 5], [76, 11], [63, 11]], '#8a93ad')); px.outlined(() => { px.line(63, 3, 76, 16, '#e0443f', 1); px.line(76, 3, 63, 16, '#e0443f', 1); });
  toilet(x, y, k, { tank: FULL + 15 * f - 15 * again, lift: p, run, bowl: REST - 4 * E(0.16, 0.24) + 9 * E(0.26, 0.42) - 5 * E(0.46, 0.6), past, fill: again > 0 && again < 1, hand: t < 0.56, up: 0 }); if (run) jets(x, y, k, 1); if (past > 0.4) dashes(x, y, k, 0, LEN[7], 9, 30);
}
