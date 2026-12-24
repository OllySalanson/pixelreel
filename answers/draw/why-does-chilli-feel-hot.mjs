// "Why does chilli feel hot?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does chilli feel hot?', title = 'CHILLI HEAT';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Chilli feels hot because capsaicin fools your tongue\'s heat alarm, making burning pain when there is no burn at all.',
  'Your tongue has heat sensors that normally fire only when hot food or a real burn touches them dangerously.',
  'Capsaicin fits those sensors and turns them on, like a key in a lock. The signal says heat.',
  'Your brain trusts it and reads it as burning pain. So you sweat, your mouth waters, you reach for water.',
  'Most capsaicin sits in the pale ribs holding the seeds, not in the pepper\'s flesh. It builds up as the chilli grows.',
  'Water spreads capsaicin around, but milk helps wash it away because its fat and casein can carry it off.',
  'Eating chillies often makes those alarms tire, which is why keen eaters cope better. Chilli heat is pain, not real heat.'
];
export const seconds = [6.3, 6.2, 5.9, 5.8, 7.7, 5.7, 7.4];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const RED = '#d9342f', RED1 = '#f2776a', GRN = '#4f9d3f', RIB = '#fbe3c4', SEED = '#f2d98a', KEY = '#8a3fd1', KEY1 = '#c9a0f2';
  const TON = '#ee8797', TON1 = '#f9b3bd', TON2 = '#c95f73', SK = '#d9a06f', SK2 = '#ad7547', HAIR = '#4a2f24', MOU = '#6b1f2a', OFF = '#9aa7b8', OFF1 = '#c7d1dd', ON = '#ff8a2b', ON1 = '#ffd28a', SIG = '#ffd23e', WA = '#4a9fd4', WA1 = '#bfe6fb', WALL = '#e6eff0', WALL1 = '#d3e0e2', ST = '#aab5c2', TOP = '#3f9482';
  const rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  const mix = (a, b, f) => { f = Math.round(Math.max(0, Math.min(1, f)) * 6) / 6; return '#' + [1, 3, 5].map((i) => R(parseInt(a.substr(i, 2), 16) * (1 - f) + parseInt(b.substr(i, 2), 16) * f).toString(16).padStart(2, '0')).join(''); };
  function wall() { px.rect(0, 0, 107, 61, WALL); for (let x = 8; x < 107; x += 15) px.rect(x, 0, 1, 61, WALL1); }
  /** What makes a chilli hot is a little purple key all the way through. */
  function key(x, y) { x = R(x); y = R(y); px.outlined(() => { px.rect(x, y, 3, 3, KEY); px.rect(x + 3, y + 1, 4, 1, KEY); px.rect(x + 6, y + 2, 1, 1, KEY); px.rect(x + 4, y + 2, 1, 1, KEY); }); px.set(x + 1, y + 1, KEY1); }
  /** A whole chilli, its stalk at x, y and its point to the right and down. */
  /** The same key, near enough to see that it is one: a ring, a stem and two teeth. */
  function bigkey(x, y) { x = R(x); y = R(y); px.outlined(() => { px.ellipse(x + 2, y + 2, 2.6, 2.6, KEY); px.rect(x + 4, y + 1, 9, 2, KEY); px.rect(x + 8, y + 3, 2, 2, KEY); px.rect(x + 11, y + 3, 2, 2, KEY); }); px.rect(x + 1, y + 1, 2, 2, '#ffffff'); }
  function chilli(x, y, k, c = RED, c1 = RED1, up = 1) { const P = (L) => L.map(([u, v]) => [x + u * k, y + v * k * up]); px.outlined(() => px.poly(P([[0, -3], [8, -4.4], [18, -2], [26, 4], [31, 11], [22, 8], [12, 5], [3, 4]]), c)); px.poly(P([[3, -2.4], [9, -3.2], [18, -0.6], [17, 0.6], [9, -1.6], [3, -1]]), c1); px.outlined(() => { px.poly(P([[1, -3.4], [3, 0.4], [1, 4], [-3, 1.6], [-3, -1.4]]), GRN); px.poly(P([[-3, -1], [-8, -4], [-9, -2.4], [-3, 1]]), GRN); }); }
  /** A heat alarm in the tongue: a lock with a keyhole, grey when it is quiet, orange when it is going. */
  function lock(x, y, r, on) { if (on > 0.5) for (let q = 0; q < 8; q++) { const a = q * PI / 4 + 0.2, d = r + 3 + 0.6 * Math.sin(sec * 4 + q); px.rect(R(x + d * Math.cos(a)), R(y + d * Math.sin(a)), 2, 2, ON); } px.outlined(() => px.ellipse(x, y, r, r, mix(OFF, ON, on))); px.ellipse(x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.3, mix(OFF1, ON1, on)); px.ellipse(x, y, r * 0.3, r * 0.3, K); }
  /** The top of the tongue, cut across, from row y down. */
  function tongue(y, x0 = 0, x1 = 107) { for (let x = x0; x < x1; x++) { const v = R(y - 1.6 * Math.abs(Math.sin(x * 0.42))); px.rect(x, v, 1, 61 - v, TON); px.rect(x, v - 1, 1, 1, K); px.rect(x, v, 1, 2, TON1); px.rect(x, y + 17, 1, 61, TON2); } }
  function bell(x, y, k, ring, c = SIG) { const a = ring * 0.32 * Math.sin(sec * 9), C = Math.cos(a), S = Math.sin(a), P = (L) => L.map(([u, v]) => [x + (u * C - v * S) * k, y + (u * S + v * C) * k]); px.outlined(() => px.ellipse(...P([[0, 14]])[0], 2.6 * k, 2.4 * k, '#c98a1e')); px.outlined(() => px.poly(P([[-2, 0], [2, 0], [6, 4], [7, 10], [10, 13], [-10, 13], [-7, 10], [-6, 4]]), c)); px.poly(P([[-2, 1.6], [0, 1.6], [-3, 5], [-4, 10], [-6, 10], [-5, 5]]), '#fff0ae'); if (ring > 0.3) for (const s of [-1, 1]) for (const r of [12, 15.5]) for (let q = -3; q <= 3; q++) { const b = q * 0.16; px.set(R(x + s * r * k * Math.cos(b)), R(y + (7 + r * Math.sin(b)) * k), ON); } }
  /** A head from the front. o.red how hot it looks, o.mouth open 0 to 1, o.sad, o.eyes shut. */
  function head(x, y, k, o = {}) { const c = mix(SK, '#e8604a', (o.red ?? 0) * 0.6); px.outlined(() => { px.ellipse(x - 13 * k, y + 1 * k, 2.6 * k, 3.4 * k, c); px.ellipse(x + 13 * k, y + 1 * k, 2.6 * k, 3.4 * k, c); px.ellipse(x, y, 12.6 * k, 14 * k, c); }); px.outlined(() => px.poly([[-13, -2], [-12, -11], [-6, -16], [4, -17], [12, -11], [13, -2], [10, -7], [2, -10], [-8, -8]].map(([u, v]) => [x + u * k, y + v * k]), o.hair ?? HAIR));
    for (const s of [-1, 1]) { const ex = x + s * 5 * k, ey = y - 2 * k; if (o.shut) px.rect(R(ex - 2 * k), R(ey), R(4 * k), 1, K); else { px.ellipse(ex, ey, 2.6 * k, 2.6 * k, '#ffffff'); px.ellipse(ex, ey + 0.3 * k, 1.4 * k, 1.5 * k, K); } } px.rect(R(x - 1), R(y + 2 * k), 2, 1, SK2);
    const m = o.mouth ?? 0; if (m > 0.05) px.outlined(() => px.ellipse(x, y + 7.4 * k, (3 + 3 * m) * k, 4 * m * k, MOU)); else for (let q = -4; q <= 4; q++) px.set(R(x + q * k), R(y + (7.6 - (o.sad ? -1 : 1) * q * q * 0.12) * k), K); }
  function sweat(x, y, i) { const f = (sec * 0.5 + i * 0.37) % 1; px.outlined(() => { px.ellipse(x, y + 5 * f, 1.5, 1.7, WA); px.rect(R(x), R(y + 5 * f - 3), 1, 2, WA); }); }
  function flame(x, y, k) { const w = Math.sin(sec * 5); px.outlined(() => px.poly([[-6, 0], [-8, -6], [-5, -10], [-3 + w, -17], [1, -12], [4, -15 - w], [8, -7], [6, 0]].map(([u, v]) => [x + u * k, y + v * k]), ON)); px.poly([[-3, 0], [-4, -4], [-1, -9 - w], [2, -5], [4, -4], [3, 0]].map(([u, v]) => [x + u * k, y + v * k]), SIG); }

  if (scene === 0) {
    // a chilli on a tongue sets the heat alarm ringing, and there is no fire
    wall(); const g = E(0.1, 0.3), n = E(0.46, 0.6); px.outlined(() => px.poly([[8, 62], [14, 54], [42, 54], [48, 62]], TOP)); head(28, 37, 1.05, { mouth: 1, red: g }); px.outlined(() => px.poly([[24, 45], [32, 45], [33, 52], [30, 55], [26, 55], [23, 52]], TON)); chilli(23 - 30 * (1 - g), 49, 0.36); if (g > 0.9) { sweat(14, 38, 0); sweat(43, 38, 1); }
    bell(66, 24, 1.15, g > 0.9 ? 1 : 0); flame(93, 57, 1); if (n > 0) px.outlined(() => { px.line(84, 39, R(84 + 18 * n), R(39 + 18 * n), RED, 2); px.line(102, 39, R(102 - 18 * n), R(39 + 18 * n), RED, 2); }); px.rect(0, 0, 107, 17, '#8c2b3a'); return;
  }
  if (scene === 1) {
    // a bit of hot food touches the tongue, and the alarms in it go
    wall(); const d = E(0.12, 0.36), on = E(0.38, 0.5), y = R(41 * d - 19); tongue(32); for (const [i, x] of [18, 53, 88].entries()) lock(x, 41, 6, on * (i === 1 ? 1 : E(0.44, 0.56)));
    { const o = y - 22, P = (L) => L.map(([u, v]) => [u, v + o]); px.outlined(() => { px.poly(P([[30, 30], [76, 12], [80, 28], [34, 32]]), '#ffd05a'); px.poly(P([[75, 10], [82, 9], [87, 27], [80, 30]]), '#c98a3c'); }); px.poly(P([[33, 30.4], [79, 26.6], [80, 28.6], [35, 31.6]]), '#e8a13c'); for (const [u, v] of [[68, 19], [71, 25], [57, 25], [47, 28]]) px.outlined(() => px.ellipse(u, v + o, 2.6, 1.8, RED), '#a82a22'); for (const x of [46, 57, 68]) for (let q = 0; q < 9; q++) px.set(R(x + 1.5 * Math.sin(q * 0.8 + sec * 3)), R(20 - (x - 46) * 0.4 + o - q), '#ffffff'); }
    px.label('heat sensors', 53, 55); return;
  }
  if (scene === 2) {
    // the purple key fits the slot in the sensor, and the alarm goes though nothing is hot
    px.rect(0, 0, 107, 61, TON); for (let i = 0; i < 40; i++) px.ellipse(rnd(i) * 107, rnd(i + 50) * 61, 2, 1.4, i % 2 ? TON1 : '#e67788'); const g = E(0.08, 0.44), on = E(0.46, 0.58), y = 26; if (on > 0.5) for (let q = 0; q < 14; q++) { const a = q * PI / 7 + 0.2, d = 22 + 0.7 * Math.sin(sec * 4 + q); px.rect(R(62 + d * Math.cos(a)), R(28 + d * Math.sin(a)), 2, 2, ON); }
    px.outlined(() => px.ellipse(62, 28, 18, 18, mix(OFF, ON, on))); px.ellipse(66, 17, 7, 4, mix(OFF1, ON1, on)); px.rect(43, y - 1, 29, 5, K); for (const u of [59, 66]) px.rect(u, y + 4, 5, 6, K);
    const x = R(-50 + 47 * g); px.outlined(() => { px.ellipse(x + 26, y + 1, 9, 9, KEY); px.rect(x + 34, y - 1, 40, 5, KEY); for (const u of [62, 69]) px.rect(x + u, y + 4, 5, 6, KEY); }); px.ellipse(x + 26, y + 1, 3.6, 3.6, TON); px.rect(x + 35, y, 37, 1, KEY1); if (g > 0.9) px.label('capsaicin', 24, 47);
    // the thermometer never moves
    px.outlined(() => { px.rect(93, 4, 5, 38, '#ffffff'); px.ellipse(95.5, 45, 5, 5, '#ffffff'); }); px.ellipse(95.5, 45, 3.4, 3.4, WA); px.rect(95, 32, 2, 12, WA); for (let q = 0; q < 6; q++) px.rect(93, 8 + q * 5, 2, 1, ST); if (on > 0.9) px.label('not hot', 92, 55); return;
  }
  if (scene === 3) {
    // the alarm runs up to the brain, the brain believes it, and out come the sweat and the hand for the water
    wall(); const s = E(0.08, 0.3), b = E(0.28, 0.4), w = E(0.46, 0.7), hot = mix(SK, '#e8604a', b * 0.6), br = mix('#f2a3b1', ON, b), br1 = mix('#c96f82', RED, b); px.outlined(() => px.poly([[15, 62], [21, 53], [53, 53], [60, 62]], TOP)); head(37, 34, 1.42, { mouth: 0.9, red: b }); px.outlined(() => px.poly([[34, 45], [40, 45], [41, 51], [37, 54], [33, 51]], TON)); chilli(34, 48, 0.24);
    px.outlined(() => px.ellipse(37, 15, 18, 12, HAIR)); px.outlined(() => px.ellipse(37, 15, 14, 8, br)); px.rect(37, 8, 1, 14, br1); for (const [u, v] of [[-10, 0], [-6, -4], [-6, 3], [4, -4], [8, 0], [4, 4]]) { px.rect(37 + u, 15 + v, 3, 1, br1); px.rect(39 + u, 16 + v, 2, 1, br1); }
    { const L = [[42, 46], [49, 43], [52, 35], [51, 27], [46, 20]]; let left = 36 * s; for (let i = 1; i < L.length && left > 0; i++) { const [a, c] = L[i - 1], [e, f] = L[i], n = Math.hypot(e - a, f - c), q = Math.min(1, left / n); px.line(R(a), R(c), R(a + (e - a) * q), R(c + (f - c) * q), SIG, 2); left -= n; } if (s >= 1) { const f = (sec * 0.7) % 1 * 4, i = Math.floor(f), q = f - i; px.ellipse(L[i][0] + (L[i + 1][0] - L[i][0]) * q + 0.5, L[i][1] + (L[i + 1][1] - L[i][1]) * q + 0.5, 1.6, 1.6, '#ffffff'); } }
    if (b > 0.9) { bell(84, 3, 0.9, 1); for (const [i, [x, y]] of [[15, 39], [59, 39]].entries()) sweat(x, y, i); }
    if (w > 0) { const x = R(70 + 10 * w), y = R(36 - 6 * w); px.outlined(() => px.poly([[x, y], [x + 15, y], [x + 13, y + 24], [x + 2, y + 24]], '#eef8fd')); px.poly([[x + 1, y + 6], [x + 14, y + 6], [x + 13, y + 23], [x + 3, y + 23]], WA); px.rect(x + 1, y + 6, 14, 1, WA1); px.outlined(() => px.poly([[50, 58], [55, 53], [x - 4, y + 13], [x - 3, y + 20], [58, 64], [50, 64]], TOP)); px.outlined(() => { px.rect(x - 4, y + 11, 6, 10, hot); for (const q of [0, 1, 2]) px.rect(x + 1, y + 11 + q * 3, 6, 3, hot); }); for (const q of [1, 2]) px.rect(x + 1, y + 10 + q * 3, 6, 1, SK2); } return;
  }
  if (scene === 4) {
    // a chilli cut open from end to end: as it grows more and more of the keys gather in the pale ribs, not in the flesh
    wall(); const r = E(0.06, 0.5), z = 0.66 + 0.34 * r, P = (L) => L.map(([u, v]) => [12 + (u - 12) * z, 30 + (v - 30) * z]), S = [[12, 14], [40, 8], [70, 14], [90, 28], [103, 48], [84, 45], [60, 48], [30, 50], [12, 44]]; px.outlined(() => { px.poly([[13, 30 - 12 * z], [4, 30 - 9 * z], [-6, 14], [-6, 22], [4, 30 + 3 * z], [13, 30 + 11 * z]], GRN); }); px.outlined(() => px.poly(P(S), RED)); px.poly(P([[14, 17], [40, 11], [69, 17], [87, 29], [84, 30], [66, 20], [40, 14], [15, 20]]), RED1);
    px.poly(P([[17, 21], [40, 15.6], [66, 21], [83, 32], [91, 42], [80, 41], [58, 43], [31, 45], [17, 40]]), '#f0958a'); for (const p of P([[23, 20.6], [33, 21], [44, 21.6], [55, 23], [66, 25.6], [26, 40.2], [37, 39.6], [62, 39]])) px.outlined(() => px.ellipse(p[0], p[1], 2.6, 2, SEED), SK2); px.outlined(() => px.poly(P([[15, 24], [20, 22.6], [44, 24], [66, 27], [84, 36], [66, 37], [44, 37], [20, 38], [15, 37]]), RIB), SK2);
    for (let i = 0; i < 4; i++) if (E(0.14 + i * 0.13, 0.2 + i * 0.13) > 0.5) { const [x, y] = P([[18 + i * 16, 27 + (i % 2) * 3 + i]])[0]; bigkey(x, y + 0.5 * Math.sin(sec * 2 + i)); } if (t > 0.62) { px.label('most is here', 47, 56); px.outlined(() => { px.rect(46, 45, 2, 6, '#ffffff'); px.poly([[43, 45], [47, 40], [51, 45]], '#ffffff'); }); } return;
  }
  if (scene === 5) {
    // water only pushes the keys about; the fat in milk takes hold of them and carries them away
    wall(); const g = E(0.1, 0.3), m = E(0.4, 0.84); tongue(43); px.rect(0, 60, 107, 1, TON2);
    for (const [i, x0] of [2, 56].entries()) { const milk = i === 1, c = milk ? '#ffffff' : WA, c1 = milk ? '#dfe6ec' : WA1, ed = milk ? '#8fa0ad' : '#2f6fa3', sx = x0 + 18; if (g > 0) { px.outlined(() => { for (let y = 14; y < 14 + 28 * g; y++) px.rect(R(sx + 0.7 * Math.sin(y * 0.5 - sec * 7) + Math.min(1.6, (y - 14) * 0.3)), y, y < 21 ? 2 : 3, 1, c); }, ed); }
      px.outlined(() => px.poly([[x0 + 3, 1], [x0 + 20, 5], [x0 + 17, 15], [x0, 11]], '#eef8fd')); px.poly([[x0 + 2, 6], [x0 + 19, 9], [x0 + 17, 15], [x0, 11]], c); px.line(x0 + 20, 5, x0 + 17, 15, '#ffffff', 1);
      const lev = R(42 - 8 * E(0.24, 0.4)); if (lev < 42) for (let x = x0 - 2; x < x0 + 50; x++) { const v = lev + R(Math.sin(x * 0.4 + sec * 3)); for (let y = v; y < 45; y++) if (px.get(x, y) === WALL || px.get(x, y) === WALL1) px.set(x, y, y === v ? c1 : c); }
      for (let q = 0; q < 2; q++) { const off = milk ? (q ? 40 * m : 1.4 * Math.sin(sec * 2)) : 4 * Math.sin(sec * 2 + q * 2) * E(0.3, 0.44), x = x0 + 5 + q * 23 + off, y = 38 - (milk && q ? 2 * Math.sin(m * PI) : 0); if (x > x0 + 48) continue; if (milk && m > 0 && q) px.outlined(() => { for (const [u, v] of [[0, -1.6], [6, -2.4], [12, -1], [3, 5.4], [9, 6]]) px.ellipse(x + u, y + v, 2.8, 2.4, '#ffe9a3'); }, '#c9ab5a'); bigkey(x, y); }
      for (let q = 0; q < 2; q++) lock(x0 + 13 + q * 23, 53, 5, milk && q ? 1 - 0.85 * E(0.6, 0.84) : 1); }
    px.rect(53, 0, 1, 61, K); px.label('water', 38, 9); px.label('milk', 92, 9); return;
  }
  // somebody new to it, and somebody who eats them every day: the same chilli, and an alarm that has got tired
  wall(); const g = E(0.1, 0.26), q = E(0.4, 0.66), eat = (x, y, c, top) => { px.outlined(() => px.poly([[x - 4, 62], [x - 2, y + 4], [x + 5, y + 4], [x + 6, 62]], top)); chilli(x - 7, y + 1, 0.52, RED, RED1, -1); px.outlined(() => { for (const u of [-2, 1, 4]) px.rect(x + u, y - 1 - (u + 2) * 0.3, 2, 5, c); }); };
  px.outlined(() => px.poly([[8, 62], [13, 53], [40, 53], [45, 62]], TOP)); head(28, 37, 1.12, { mouth: 0.5 * g, red: g, sad: true }); eat(14, 51, mix(SK, '#e8604a', g * 0.6), TOP); if (g > 0.5) { sweat(13, 38, 0); sweat(44, 38, 1); } bell(28, 1, 0.9, g > 0.5 ? 1 : 0);
  px.outlined(() => px.poly([[62, 62], [67, 53], [94, 53], [99, 62]], '#4a7fc4')); head(82, 37, 1.12, { hair: '#1f1a1a' }); eat(68, 51, SK, '#4a7fc4'); bell(82, 1 + 5 * q, 0.9 - 0.4 * q, g > 0.5 ? 1 - 0.5 * q : 0); px.rect(53, 0, 1, 61, K); px.label('new to it', 32, 56); px.label('used to it', 87, 56);
}
