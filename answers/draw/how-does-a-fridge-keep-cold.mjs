// "How does a fridge keep cold?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a fridge keep cold?', title = 'THE FRIDGE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A fridge keeps things cold by moving heat outside. Inside heat ends up as warm air in your kitchen.',
  'A pump squeezes the gas coming back from inside. Squeezing makes it hot, like air in a bike pump.',
  'The hot gas travels through coils at the back. It gives heat to your kitchen, cools, and turns to liquid.',
  'Through a tiny hole, the liquid sprays out and turns very cold. Then it soaks up heat and dries into gas, like water drying off skin.',
  'Inside, those cold coils pull warmth from the air and food. Warmed gas returns to the pump, ready to repeat.',
  'Insulation keeps kitchen warmth from leaking back in. A thermostat switches the pump on and off to stay chilly.',
  'That\'s why a fridge\'s back feels warm to touch. It\'s dumping the heat it stole from your food.'
];
export const seconds = [6.3, 5.9, 6.8, 8.9, 7.1, 6.9, 5.7];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const KIT = '#f7e3c0', KIT1 = '#eed4a6', FL = '#b98a62', FL1 = '#d3a67c', SH = '#eef3f8', SH1 = '#ffffff', SH2 = '#c5cfdb', FOAM = '#f2cf73', FOAM1 = '#dfb550', COOL = '#d3ecf9', COOL1 = '#e9f7fd';
  const HOT = '#e0443f', WARM = '#f2962e', MILD = '#a876c9', LIQ = '#3f7fd0', ICE = '#7fd4f5', PUMP = '#3a4152', PUMP1 = '#5d6880', HEAT = '#f26a1f', HEAT1 = '#ffd9a0', ST = '#aab5c2', ST1 = '#e3e9f0', ST2 = '#76838f', GO = '#ffd23e';
  const SK = '#c98a5e', SK1 = '#e2ab82', SK2 = '#a56a42', SLV = '#3f9482', SLV1 = '#6fc0ae';

  const mix = (a, b, g, f = R(g * 7) / 7) => '#' + [1, 3, 5].map((i) => R(parseInt(a.substr(i, 2), 16) + (parseInt(b.substr(i, 2), 16) - parseInt(a.substr(i, 2), 16)) * f).toString(16).padStart(2, '0')).join('');
  /** One bit of heat: wherever it is drawn, it is the same thing. */
  function heat(x, y) { x = R(x); y = R(y); px.rect(x, y - 1, 2, 4, HEAT); px.rect(x - 1, y, 4, 2, HEAT); px.rect(x, y, 2, 2, HEAT1); }
  function arrow(x, y, a, len, c, w = 1.5, head = 4) { const P = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; if (len < head + 1) return; px.outlined(() => px.poly([P(-len, -w), P(-head, -w), P(-head, -w - 2.4), P(0, 0), P(-head, w + 2.4), P(-head, w), P(-len, w)], c)); }

  // the one pipe that goes all the way round, in the fridge's own measure: from the pump up to the top of the coils, down through them, by the thin pipe to the inside, down there, home to the pump
  const COIL = [[71, 48], [74, 48], [74, 8], [61, 8], [61, 13], [70, 13], [70, 18], [61, 18], [61, 23], [70, 23], [70, 28], [61, 28], [61, 33], [70, 33], [70, 38], [62, 38]], THIN = [[58, 38], [58, 5], [50, 5]], IN = [[45, 5], [45, 11], [47, 11], [47, 15], [40, 15], [40, 20], [47, 20], [47, 25], [40, 25], [40, 30], [47, 30], [47, 35], [44, 35], [44, 43], [57.6, 43], [57.6, 48], [60, 48]];
  const LOOP = [...COIL, ...THIN, ...IN], LEN = [0]; LOOP.forEach((p, i) => { if (i) LEN.push(LEN[i - 1] + Math.abs(p[0] - LOOP[i - 1][0]) + Math.abs(p[1] - LOOP[i - 1][1])); });
  const LAST = LEN[COIL.length - 1], HOLE = LEN[COIL.length + THIN.length - 1], END = LEN[LEN.length - 1], along = (s) => { let i = 1; while (i < LOOP.length - 1 && LEN[i] < s) i++; const f = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1] || 1), a = LOOP[i - 1], b = LOOP[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const tint = (s) => (s < LAST * 0.5 ? mix(HOT, WARM, s / LAST / 0.5) : s < HOLE ? mix(WARM, MILD, Math.min(1, (s / LAST - 0.5) / 0.45)) : mix(ICE, '#9fc3e6', (s - HOLE) / (END - HOLE)));
  /** An open hand on its arm, its wrist at x, y and its fingers pointing the way d goes. */
  function open(x, y, d) { const S = (L, c) => px.poly(L.map(([u, v]) => [x + d * u, y + v]), c), B = (u, v, w, h, c) => px.rect(d > 0 ? x + u : x - u - w, y + v, w, h, c); px.outlined(() => { S([[-90, -6], [-8, -5], [2, -7], [2, 7], [-8, 5], [-90, 6]], SK); S([[0, -7], [6, -8], [17, -8], [18, 7], [6, 8], [0, 7]], SK); }); px.outlined(() => S([[2, -6], [8, -11], [16, -12], [17, -9], [9, -5]], SK)); for (const [k, w] of [13, 16, 15, 11].entries()) { px.outlined(() => B(17, -8 + k * 4, w, 3, SK)); B(17, -8 + k * 4, w - 1, 1, SK1); } B(12, -7, 6, 14, SK); for (const k of [1, 2, 3]) B(15, -9 + k * 4, 3, 1, SK2); }
function milk(x, y, k) { px.outlined(() => { px.poly([[x, y], [x, y - 10 * k], [x + 2.4 * k, y - 13 * k], [x + 2.4 * k, y - 16 * k], [x + 5.6 * k, y - 16 * k], [x + 5.6 * k, y - 13 * k], [x + 8 * k, y - 10 * k], [x + 8 * k, y]], '#ffffff'); }); px.outlined(() => px.rect(R(x + 2 * k), R(y - 17.4 * k), R(4.4 * k), Math.max(2, R(2 * k)), '#3fae6a')); px.rect(R(x), R(y - 8 * k), R(8 * k), R(4 * k), '#4a86c9'); }
  function apple(x, y, k) { px.outlined(() => px.ellipse(x, y - 3.6 * k, 4 * k, 3.6 * k, '#d9483b')); px.ellipse(x - 1.4 * k, y - 5 * k, k, k, '#ff9c8c'); px.rect(R(x), R(y - 9 * k), 1, R(2 * k), '#5a3a28'); }
  function cheese(x, y, k) { px.outlined(() => px.poly([[x, y], [x, y - 6 * k], [x + 11 * k, y - 3 * k], [x + 11 * k, y]], '#ffc93e')); px.poly([[x, y - 6 * k], [x + 11 * k, y - 3 * k], [x, y - 4 * k]], '#ffe07a'); for (const [a, b] of [[2, 2], [6, 1.6]]) px.ellipse(x + a * k + k, y - b * k, k, k, '#d99a1e'); }
  /** A fridge cut in half from the side: its door on the left, its back on the right. on says whether the pump runs. */
  function fridge(x, y, k, o = {}) {
    const P = (u, v) => [x + u * k, y + v * k], box = (a, b, c, d, col) => { const p = P(a, b), q = P(c, d); px.rect(R(p[0]), R(p[1]), R(q[0]) - R(p[0]), R(q[1]) - R(p[1]), col); }, thick = Math.max(2, R(2 * k));
    px.outlined(() => { box(11, 2, 56, 54, SH); box(7, 17, 11, 19, ST); box(7, 30, 11, 32, ST); box(7, 17, 9, 32, ST); }); box(12, 3, 55, 53, FOAM); for (let i = 0; i < 40; i++) { const u = 12.5 + (i * 7.3) % 42, v = 4 + (i * 11.9) % 48; if (u < 16 || u > 51 || v < 7 || v > 49) box(u, v, u + 1.2, v + 1.2, FOAM1); }
    px.outlined(() => box(16, 8, 51, 48, o.air ?? COOL)); box(16, 8, 51, 10, COOL1); box(11, 2, 12, 54, SH1); for (const v of [27, 47]) box(16, v, 38, v + 1, ST2);
    if (!o.bare) { const m = P(18, 27), a = P(32, 27), c = P(18.4, 47), n = P(35, 47); milk(m[0], m[1], k * 0.86); apple(a[0], a[1], k * 0.86); cheese(c[0], c[1], k); apple(n[0], n[1], k * 0.86); }
    // the pipe, drawn a step at a time in the colour of how hot it is there
    const draw1 = (s0, s1) => { px.outlined(() => { for (let s = s0; s < s1; s += 0.5) { const p = P(...along(s)); px.rect(R(p[0] - thick / 2), R(p[1] - thick / 2), thick, thick, tint(s)); } }); };
    px.outlined(() => { for (let s = LAST; s < HOLE; s += 0.5) { const p = P(...along(s)); px.rect(R(p[0]), R(p[1]), 1, 1, MILD); } }); draw1(0, LAST); draw1(HOLE, END);
    const c = P(66, 51), shake = o.on ? R(0.5 + 0.5 * Math.sin(sec * 26)) * 0.4 : 0; px.outlined(() => { px.ellipse(c[0] + shake, c[1] - 2 * k, 7 * k, 4 * k, PUMP); px.rect(R(c[0] - 7 * k + shake), R(c[1] - 2 * k), R(14 * k), R(5 * k), PUMP); }); px.rect(R(c[0] - 4 * k + shake), R(c[1] - 4 * k), R(5 * k), Math.max(1, R(k)), PUMP1);
    const f = P(0, 54); px.rect(0, R(f[1]) + 1, 107, 61, FL); px.rect(0, R(f[1]) + 1, 107, 1, FL1);
  }
  /** Heat on its way from the food, round in the pipe, and out into the kitchen; f from 0 to 1. */
  const START = [[27, 22], [34, 24], [26, 43], [36, 43]], WAY = (i, f) => { const a = START[i % 4], q = 0.12, r = 0.8; if (f < q) { const p = along(HOLE + 28 + (i % 4) * 12), g = f / q; return [a[0] + (p[0] - a[0]) * g, a[1] + (p[1] - a[1]) * g]; } const s0 = HOLE + 28 + (i % 4) * 12, out = 48 + ((i * 37) % 5) * 18, total = END - s0 + out; if (f < r) { const s = ((f - q) / (r - q)) * total; return along(s < END - s0 ? s0 + s : s - (END - s0)); } const p = along(out), g = (f - r) / (1 - r); return [p[0] + 26 * g, p[1] - 5 * g + 2 * Math.sin(g * 9 + i)]; };

  if (scene === 0) {
    // heat out of the food, round and out at the back, until the kitchen is a little warmer
    px.rect(0, 0, 107, 61, KIT); for (let y = 24; y < 57; y += 9) px.rect(0, y, 107, 1, KIT1); const X = 5, Y = 17.6, Z = 0.75; fridge(X, Y, Z, { on: true });
    const go = E(0.04, 0.1); if (go > 0) for (let i = 0; i < 16; i++) { const f = (i / 16 + t * 1.5) % 1; if (t * 1.5 < 1 && f > t * 1.5 + 0.08) continue; const p = WAY(i, f); heat(X + p[0] * Z, Y + p[1] * Z); }
    px.rect(0, 0, 107, 17, '#24567a'); const a = E(0.35, 0.5); if (a > 0) arrow(74 + 26 * a, 44, 0, 20 * a, GO, 2, 6); return;
  }
  if (scene === 1) {
    // a cylinder cut open: the piston comes down on the gas, and what was cool and spread out is squashed and hot
    px.rect(0, 0, 107, 61, '#dfe6ee'); const q = E(0.18, 0.5), out = E(0.64, 0.84), top = 13 + 25 * q, c = mix('#9fc3e6', HOT, q), n = 16;
    px.outlined(() => { px.rect(16, 6, 38, 48, ST); }); px.rect(16, 6, 3, 48, ST1); px.outlined(() => px.rect(21, 6, 28, 43, mix('#cfe3f5', '#f7b3a4', q))); px.rect(21, 6, 28, Math.max(0, R(top) - 13), '#eef3f8'); px.outlined(() => px.rect(0, 40, 17, 6, '#cfe3f5')); px.rect(14, 41, 7, 4, '#cfe3f5'); px.outlined(() => px.rect(53, 40, 16, 6, out > 0 ? '#f7b3a4' : '#dfe6ee')); px.rect(49, 41, 7, 4, out > 0 ? '#f7b3a4' : '#dfe6ee');
    px.outlined(() => { px.rect(33, 0, 4, R(top) - 4, ST1); px.rect(21, R(top) - 7, 28, 7, PUMP); }); px.rect(22, R(top) - 6, 26, 1, PUMP1); if (q > 0.1) px.outlined(() => px.rect(18, 40, 2, 6, PUMP)); if (out <= 0) px.outlined(() => px.rect(50, 40, 2, 6, PUMP));
    for (let i = 0; i < n; i++) { const u = 23 + ((i * 6.7 + 2 * Math.sin(sec * (2 + 3 * q) + i)) % 22 + 22) % 22, room = 47 - top, v = top + 2 + ((i * 0.618) % 1) * (room - 3); const gone = out > 0 && i % 3 === 0; const x = gone ? 48 + 20 * ((out + i / n) % 1) : u, y = gone ? 42 + (i % 2) : v; px.rect(R(x), R(y), 3, 3, K); px.rect(R(x), R(y), 2, 2, c); }
    if (q <= 0.1) for (let i = 0; i < 4; i++) px.rect(R(1 + (i * 5 + sec * 9) % 17), 42 + (i % 2), 2, 2, '#6f9fd0'); const a = 0.8 * Math.sin(sec * 3); if (q < 1) arrow(8, 30 + a, Math.PI / 2, 18, GO, 1.5, 5); else for (let i = 0; i < 3; i++) heat(8, 20 + i * 7 + a);
    // and a bike pump, warm at the bottom after a few goes
    px.rect(70, 0, 37, 61, '#dcefdc'); const b = R(12 * (0.5 - 0.5 * Math.cos(sec * 3.4))), w = E(0.2, 0.7); px.outlined(() => px.ellipse(98, 46, 8, 8, PUMP)); px.outlined(() => px.ellipse(98, 46, 5.6, 5.6, '#ffffff')); for (let k = 0; k < 6; k++) { const q = (k * Math.PI) / 6; px.line(R(98 - 5 * Math.cos(q)), R(46 - 5 * Math.sin(q)), R(98 + 5 * Math.cos(q)), R(46 + 5 * Math.sin(q)), ST); } px.ellipse(98, 46, 1, 1, PUMP);
    px.outlined(() => { for (let k = 0; k <= 12; k++) { const f = k / 12; px.rect(R(88 + 8 * f), R(50 - 5 * Math.sin(f * 1.6) + 9 * f), 2, 1, HOT); } }); px.outlined(() => { px.rect(81, 12 + b, 3, 22, ST1); px.rect(71, 9 + b, 23, 4, PUMP); }); px.outlined(() => px.rect(77, 26, 11, 28, '#4a86c9')); px.rect(77, 26, 2, 28, '#8fbcf5'); for (let y = 40; y < 54; y++) px.rect(77, y, 11, 1, mix('#4a86c9', HOT, w * (y - 38) / 16)); px.outlined(() => { px.rect(73, 54, 19, 3, PUMP); });
    for (const s of [-1, 1]) { const x = s < 0 ? 73 : 84; px.outlined(() => px.poly(s < 0 ? [[x + 1, 7 + b], [x + 6, 7 + b], [x + 1, -8], [x - 6, -8]] : [[x + 1, 7 + b], [x + 6, 7 + b], [x + 13, -8], [x + 6, -8]], SK)); px.outlined(() => { px.ellipse(x + 3.5, 10 + b, 4, 4, SK); px.ellipse(x + 3.5 - s * 4.4, 8 + b, 1.6, 2.4, SK); }); for (const v of [1, 3, 5]) px.rect(x + v, 10 + b, 1, 4, SK2); } px.rect(69, 0, 1, 61, K);
    if (w > 0.6) { heat(73, 44 + a); heat(93, 34 - a); } return;
  }
  if (scene === 2) {
    // the coils on the back: hot gas in at the top; drops of it gather as it cools, and it runs out at the bottom a liquid; the heat goes off into the room
    px.rect(0, 0, 107, 61, KIT); px.rect(0, 0, 80, 61, SH); px.rect(80, 0, 2, 61, SH2); px.rect(82, 0, 1, 61, K); for (let i = 0; i < 5; i++) px.rect(10 + i * 14, 0, 1, 61, SH2);
    const Q = [[-4, 6], [70, 6], [70, 18], [8, 18], [8, 30], [70, 30], [70, 42], [8, 42], [8, 54], [70, 54], [70, 66]], L = [0]; Q.forEach((p, i) => { if (i) L.push(L[i - 1] + Math.abs(p[0] - Q[i - 1][0]) + Math.abs(p[1] - Q[i - 1][1])); }); const T = L[L.length - 1], on = (s) => { let i = 1; while (i < Q.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1]); return [Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * f, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * f]; };
    const g = E(0.04, 0.5) * T, tone = (f) => (f < 0.4 ? mix(HOT, WARM, f / 0.4) : mix(WARM, MILD, Math.min(1, (f - 0.4) / 0.3)));
    px.outlined(() => { for (let s = 0; s < T; s += 1) { const p = on(s); px.rect(R(p[0]) - 3, R(p[1]) - 3, 7, 7, ST1); } }); for (let s = 0; s < g; s += 1) { const p = on(s); px.rect(R(p[0]) - 2, R(p[1]) - 2, 5, 5, mix('#ffffff', tone(s / T), 0.42)); }
    for (let i = 0; i < 40; i++) { const s = (i * T / 40 + sec * 16) % T, f = s / T; if (s > g || f > 0.74) continue; const p = on(s), o = [(i * 7) % 3 - 1, (i * 5) % 3 - 1]; px.rect(R(p[0]) + o[0], R(p[1]) + o[1], 2, 2, tone(f)); }
    for (let s = R(T * 0.5); s < g; s += 1) { const p = on(s), f = s / T, n = Math.min(5, Math.floor((f - 0.52) * 24 + 0.8 * Math.sin(s * 0.5))); if (n > 0) { px.rect(R(p[0]) - (p[1] % 12 === 6 ? 0 : 2), R(p[1]) + 3 - n, p[1] % 12 === 6 ? 1 : 5, n, MILD); if (n > 3 && (s + R(-sec * 14)) % 9 < 3) px.set(R(p[0]), R(p[1]) - 1, '#d9bdec'); } }
    for (let i = 0; i < 16; i++) { const lane = i % 4, f = ((i * 5 % 16) / 16 + sec * 0.13) % 1; if (g < (lane + 1) * 74) continue; heat(12 + 92 * f, 12 + lane * 12 + 1.2 * Math.sin(f * 14 + i)); }
    return;
  }
  if (scene === 3) {
    // liquid squeezed through a hole too small for it, bursting out the far side as a cold gas that soaks up heat
    px.rect(0, 0, 107, 61, COOL1); const g = E(0.05, 0.3), s = E(0.24, 0.5); px.outlined(() => { px.rect(-4, 7, 50, 20, ST); px.rect(46, 2, 70, 30, ST); }); px.rect(0, 7, 46, 1, ST1); px.rect(47, 2, 60, 1, ST1); px.outlined(() => px.rect(-4, 10, 46, 14, '#dfe6ee')); px.rect(-1, 10, R(43 * g), 14, MILD); px.rect(-1, 11, R(43 * g), 1, '#d9bdec'); for (let i = 0; i < 9; i++) { const u = (i * 5 + sec * 12) % 41; if (u < 41 * g) px.rect(R(u), 13 + (i * 5) % 9, 3, 1, '#c9a3e2'); }
    px.outlined(() => px.poly([[52, 16], [60, 5], [112, 5], [112, 29], [60, 29], [52, 18]], '#eefaff')); px.rect(42, 16, 11, 2, s > 0 ? MILD : '#dfe6ee'); px.rect(42, 15, 10, 1, K); px.rect(42, 18, 10, 1, K);
    if (s > 0) for (let i = 0; i < 70; i++) { const f = (i * 0.618 + sec * 0.55) % 1; if (f > s * 1.05) continue; const h = Math.sin(i * 127.1) * 43758.5, v = ((h - Math.floor(h)) - 0.5) * 2, x = 53 + 56 * f, y = 17 + v * Math.min(11, 2 + 26 * f); px.rect(R(x), R(y), f < 0.25 ? 2 : 1, 1, i % 3 ? '#4fb4e0' : LIQ); }
    const h = E(0.42, 0.56); if (h > 0) for (const x of [64, 82, 100]) arrow(x, 26 + Math.sin(sec * 3), -Math.PI / 2, 9 * h, HEAT, 1, 4); if (h > 0) for (let i = 0; i < 6; i++) { const f = (i * 0.618 + sec * 0.3) % 1; heat(58 + i * 9, 35 - 18 * f); }
    // the same thing on a wet arm: the drops shrink, and go up off it as wisps
    px.rect(0, 37, 107, 24, '#dcefdc'); px.rect(0, 36, 107, 1, K); open(68, 52, 1); px.outlined(() => px.poly([[-4, 44], [10, 45], [10, 60], [-4, 61]], SLV));
    for (let i = 0; i < 7; i++) { const x = [17, 25, 32, 41, 49, 58, 77][i], y = [50, 54, 49, 53, 50, 54, 50][i], dry = E(0.5 + (i % 3) * 0.06, 0.86); if (dry < 0.9) { const r = (i % 2 ? 1.6 : 2.4) * (1 - dry); px.outlined(() => px.ellipse(x, y, r * 1.2, r, '#a5dbf7'), '#5a9cc9'); px.set(R(x - r * 0.4), R(y - r * 0.4), '#ffffff'); } if (t > 0.5 && i < 6) { const f = (sec * 0.35 + i * 0.37) % 1; for (let q = 0; q < 6; q++) px.set(R(x + 1.4 * Math.sin(q * 1.1 + i)), R(45 - 5 * f - q), f < 0.75 ? '#5fb0e0' : '#a9d6ee'); } }
    return;
  }
  if (scene === 4) {
    // close on the inside: heat out of the milk and the apple into the cold coil, and away down the pipe to the pump
    const X = -7, Y = -25.5, Z = 1.5; px.rect(0, 0, 107, 61, KIT); fridge(X, Y, Z, { on: true }); const go = E(0.04, 0.14);
    if (go > 0) for (let i = 0; i < 12; i++) { const f = (i / 12 + t * 1.4) % 1; if (t * 1.4 < 1 && f > t * 1.4 + 0.05) continue; const a = [[27, 20], [36, 22], [25, 41], [39, 42], [20, 34], [33, 32]][i % 6], s0 = HOLE + 34 + (i % 4) * 14, q = 0.4, p = along(s0), g = f < q ? f / q : 1, o = f < q ? [a[0] + (p[0] - a[0]) * g, a[1] + (p[1] - a[1]) * g + Math.sin(g * 6 + i)] : along(s0 + (END - s0) * (f - q) / (1 - q)); heat(X + o[0] * Z - 1, Y + o[1] * Z - 1); }
    return;
  }
  if (scene === 5) {
    // thick walls turn the kitchen's heat away, and a thermometer tells the pump when to stop and start
    px.rect(0, 0, 107, 61, KIT); const on = t < 0.3 || (t > 0.6 && t < 0.92), lv = t < 0.3 ? 1 - E(0.04, 0.3) : on ? 1 - E(0.62, 0.9) : t < 0.6 ? E(0.34, 0.6) : 0; fridge(3, 5, 1, { on });
    for (let i = 0; i < 9; i++) { const f = (i / 9 + sec * 0.28) % 1, d = f < 0.5 ? f * 2 : 2 - f * 2; if (i % 3 === 0) heat(19 + i * 5 + 8 * f, -3 + 7 * d); else heat(-3 + 11 * d, (i % 3 === 1 ? 10 : 34) + (i % 2) * 5 + 8 * f); }
    px.rect(79, 0, 28, 61, '#dcefdc'); px.rect(78, 0, 1, 61, K); const top = 15, h = 25, y = R(top + h - 5 - 16 * lv); px.outlined(() => { px.rect(84, top - 3, 5, h, '#ffffff'); px.ellipse(86.5, top + h, 5, 5, HOT); }); px.rect(85, y, 3, top + h - y, HOT); px.rect(82, top + h - 10, 9, 1, '#2f7cb3'); px.label('inside', 92, 6);
    px.line(76, 55, 99, 55, K); px.line(99, 50, 99, 55, K); px.outlined(() => px.rect(95, 34, 9, 17, ST1)); px.outlined(() => px.rect(97, on ? 36 : 42, 5, 7, on ? '#3fae6a' : HOT)); px.label(on ? 'on' : 'off', 99, 27); return;
  }
  // a hand held to the warm back, and inside the food gone cold
  px.rect(0, 0, 107, 61, KIT); const X = -3, Y = 1; fridge(X, Y, 1, { on: true }); const near = E(0.1, 0.36), hx = R(145 - 40 * near);
  for (let i = 0; i < 14; i++) { const f = (i / 14 + t * 1.2) % 1; if (t * 1.2 < 1 && f > t * 1.2 + 0.1) continue; const p = WAY(i, f); if (near < 0.5 || X + p[0] < 72 || Math.abs(Y + p[1] - 27) > 14) heat(X + p[0] - 1, Y + p[1] - 1); }
  open(hx, 27, -1); px.outlined(() => px.poly([[hx + 8, 18], [hx + 90, 16], [hx + 90, 38], [hx + 8, 36]], SLV)); px.poly([[hx + 8, 18], [hx + 90, 16], [hx + 90, 18], [hx + 8, 20]], SLV1);
}
