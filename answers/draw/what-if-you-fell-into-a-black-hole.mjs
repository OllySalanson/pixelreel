// "What if you fell into a black hole?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'What if you fell into a black hole?', title = 'BLACK HOLE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'You\'d be stretched long and thin by gravity, and once past its edge you could never get out or tell anyone.',
  'A black hole packs a star\'s mass into a tiny space, so its pull becomes fierce very close by.',
  'Your feet are nearer, so gravity pulls them harder than your head. You stretch longer and thinner as you fall.',
  'Cross the event horizon, that edge, and not even light can escape. Nothing inside can return or send a message out.',
  'Gravity slows time there, so your clock runs slower than distant clocks. Watchers would see you freeze, seeming to stop, at the edge.',
  'At the centre, everything is crushed to a point where physics breaks down. Nobody knows exactly what happens there, because our rules stop working.',
  'So bigger black holes might let you cross more calmly, but no message returns. That\'s it: stretched, trapped, and silenced at the edge.'
];
export const seconds = [7.1, 5.7, 5.8, 7.6, 7.4, 8.2, 8.2];

export function draw(scene, t, px) {
  const K = '#0b0c16', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SP = '#1b1f3f', SP1 = '#2a3060', STAR = '#cfd8ff', HOLE = '#05060c', RING = '#ff9a3c', RING1 = '#ffd48a', RING2 = '#d9573a', PULL = '#ffd23e', SUIT = '#f2f5fa', SUIT1 = '#c3cede', VIS = '#5fb4e8', VIS1 = '#c9ecff', PACK = '#8a97ab', RED = '#e0443f', LIGHT = '#8ff0ff', SUN = '#ffcf4a';
  const rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  function space(n = 40) { px.rect(0, 0, 107, 61, SP); for (let i = 0; i < n; i++) px.rect(R(rnd(i) * 106), R(rnd(i + 60) * 60), 1, 1, i % 4 ? SP1 : STAR); }
  /** The hole: a black ball nothing comes out of, with glowing gas going round it. */
  function hole(x, y, r, flat = 0.3) { const ring = (front) => { for (let q = 0; q < 150; q++) { const a = (q / 150) * PI * 2; if ((Math.sin(a) > 0) !== front) continue; for (const [d, c] of [[1.95, RING2], [1.7, RING], [1.45, RING1]]) { const w = Math.sin(a * 3 - sec * 2 + d * 4); px.rect(R(x + d * r * Math.cos(a)), R(y + d * r * flat * Math.sin(a)), 2, 1, w > 0.5 ? RING1 : c); } } }; ring(false); px.ellipse(x, y, r + 1.4, r + 1.4, RING1); px.ellipse(x, y, r, r, HOLE); ring(true); }
  function arrow(x, y, a, len, c, w = 1.5, head = 5) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c), K); }
  /** Somebody in a space suit, feet down, the middle of the head at x, y. k is the size, s how far they are stretched, n how thin they have got. */
  function diver(x, y, k, s = 1, n = 1, o = {}) { const P = (L) => L.map(([u, v]) => (o.flat ? [x + v * k * s, y - u * k * n] : [x + u * k * n, y + v * k * s])), arm = (e, hand) => P([[e * 4.4, 5], [e * (4.4 + 5.6 / n), 1 + hand], [e * (4.4 + 6.6 / n), 4 + hand], [e * 4.6, 9]]), ball = (u, v, a, b, c) => { const [p] = P([[u, v / s]]); px.ellipse(p[0], p[1], o.flat ? b : a, o.flat ? a : b, c); }, wave = o.still ? 0 : 1.4 * Math.sin(sec * 3); px.outlined(() => { px.poly(P([[-7, 6], [-4, 5], [-4, 17], [-7, 17]]), PACK); px.poly(P([[-4.4, 4], [4.4, 4], [5, 16], [-5, 16]]), SUIT); px.poly(arm(-1, wave), SUIT); px.poly(arm(1, -wave), SUIT); px.poly(P([[-5, 15], [-1.3, 15], [-1.4, 27], [-5, 27]]), SUIT); px.poly(P([[1.3, 15], [5, 15], [5, 27], [1.4, 27]]), SUIT); }, K); px.poly(P([[2.6, 4.6], [4.4, 4.6], [5, 15.6], [3, 15.6]]), SUIT1); px.poly(P([[-5, 25], [-1.4, 25], [-1.4, 27], [-5, 27]]), SUIT1); px.poly(P([[1.4, 25], [5, 25], [5, 27], [1.4, 27]]), SUIT1); px.poly(P([[-2, 9], [2, 9], [2, 11], [-2, 11]]), RED); const w = k * Math.max(0.55, n), h = k * (1 + (s - 1) * 0.25); px.outlined(() => ball(0, 0, 6.4 * w, 6 * h, SUIT), K); ball(0.6, 0.4, 4.6 * w, 3.8 * h, VIS); ball(-1, -1, 1.6 * w, 1.2 * h, VIS1); }
  /** A clock with one hand; what has gone by since the start is filled in. */
  function clock(x, y, r, turns) { px.outlined(() => px.ellipse(x, y, r, r, '#ffffff'), K); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (Math.hypot(u, v) < r - 1.4 && (Math.atan2(u, -v) + PI * 2) % (PI * 2) < turns * PI * 2) px.set(R(x + u), R(y + v), PULL); for (let q = 0; q < 4; q++) px.rect(R(x + (r - 1) * Math.cos(q * PI / 2)), R(y + (r - 1) * Math.sin(q * PI / 2)), 1, 1, K); const a = turns * PI * 2 - PI / 2; px.line(R(x), R(y), R(x + (r - 2) * Math.cos(a)), R(y + (r - 2) * Math.sin(a)), RED, 1); px.set(R(x), R(y), K); }
  /** A torch, its light end at x, y and pointing up. */
  function torch(x, y) { px.outlined(() => { px.poly([[x - 4, y], [x + 4, y], [x + 2, y + 4], [x - 2, y + 4]], PACK); px.rect(x - 2, y + 4, 5, 7, SUIT1); }, '#3a3f66'); px.rect(x - 3, y, 7, 1, SUN); px.rect(x, y + 6, 1, 2, RED); }

  if (scene === 0) {
    // somebody falls towards the hole feet first, longer and thinner the nearer they are
    space(); const f = E(0.06, 0.86); hole(84, 42, 11); const s = 0.8 + 0.6 * f, n = 1.05 - 0.3 * f; diver(12 + 4 * f, 42, 0.95, s, n, { flat: true }); for (const y of [28, 56]) arrow(24 + 1.2 * Math.sin(sec * 3 + y), y, 0, 24 * E(0.14, 0.36), PULL, 1, 4); px.rect(0, 0, 107, 17, '#3a2f78'); return;
  }
  if (scene === 1) {
    // a great star squeezed into a little ball: far out its pull is what it was, close in it is fierce
    space(); const g = E(0.16, 0.5), r = 24 - 17 * g; for (const a of [0, PI]) { const d = 50 - 2 * ((sec * 0.8) % 1); arrow(53 + d * Math.cos(a), 31 + d * Math.sin(a), a + PI, 9, PULL, 1, 4); } if (g < 0.96) { px.outlined(() => px.ellipse(53, 31, r, r, '#8fc1ff'), '#3f7fe0'); px.ellipse(53 - r * 0.2, 31 - r * 0.2, r * 0.6, r * 0.6, '#e4f1ff'); } else hole(53, 31, 7, 0.32);
    const p = E(0.54, 0.72); if (p > 0) for (let q = 0; q < 4; q++) { const a = q * PI / 2, d = (q % 2 ? 29 : 35) - 2 * ((sec * 1.2 + q * 0.3) % 1); arrow(53 + d * Math.cos(a), 31 + d * Math.sin(a), a + PI, 18 * p, PULL, 3.4, 9); } if (t < 0.5) px.label('huge star', 53, 57 - 2); return;
  }
  if (scene === 2) {
    // a little pull on the head, a great one on the feet, and so they are drawn out like a noodle
    space(); px.outlined(() => px.ellipse(53, 99, 60, 48, HOLE), RING1); for (let q = -40; q <= 40; q += 4) px.rect(53 + q + R(Math.sin(sec * 2 + q)), R(99 - 47 * Math.sqrt(1 - (q / 60) ** 2)) - 3, 3, 1, q % 8 ? RING : RING1);
    const g = E(0.14, 0.76); diver(53, 8, 0.84, 1 + 0.62 * g, 1.05 - 0.33 * g); const b = Math.sin(sec * 3); for (const s of [-1, 1]) { arrow(53 + s * 18, 5 + b * 0.6, PI / 2, 9 * E(0.1, 0.24), PULL, 1, 4); arrow(53 + s * 18, 24 + b, PI / 2, 23 * E(0.22, 0.42), PULL, 3, 8); } if (t > 0.3) { px.label('small pull', 85, 10); px.label('big pull', 87, 36); } return;
  }
  if (scene === 3) {
    // light from outside the edge gets away; inside, wherever the torch points, light only goes further in
    space(24); px.ellipse(53, 74, 74, 46, RING1); px.ellipse(53, 75, 74, 46, HOLE); const edge = (x) => 74 - 46 * Math.sqrt(1 - ((x - 53) / 74) ** 2); for (let i = -1; i < 18; i++) { const x = i * 6 + (sec * 2) % 6; px.rect(R(x), R(edge(x + 1)) - 1, 3, 2, RING); }
    const g = E(0.1, 0.34); torch(18, 20); for (const a of [-2.1, -1.57, -1.04]) for (let d = 3; d < 26 * g; d += 1) if ((d + 30 - R(sec * 8) % 5) % 5 < 3) px.rect(R(18 + d * Math.cos(a)), R(19 + d * Math.sin(a)), 2, 1, '#ffe88a');
    const h = E(0.36, 0.72); torch(72, 38); for (const u of [-17, -8, 8, 17]) for (let q = 0; q < h; q += 0.02) { const x = 72 + Math.sign(u) * 4 + u * q ** 0.7, y = 38 + 24 * q ** 1.3; if (R(q * 50 + 60 - sec * 7) % 5 < 3 && y < 60) px.rect(R(x), R(y), 2, 1, '#ffe88a'); }
    if (t > 0.3) px.label('gets away', 52, 8); if (t > 0.72) px.label('cannot get out', 28, 52); return;
  }
  if (scene === 4) {
    // far off, a clock runs as it always does; near the edge it hardly moves, and the faller seems to hang there
    space(); hole(100, 32, 12, 0.22); diver(60, 14, 0.7, 1.05, 0.95, { still: true }); clock(60, 49, 9, 0.02 + 0.13 * t); px.rect(44, 0, 1, 61, STAR); px.rect(0, 0, 44, 61, SP1); for (let i = 0; i < 12; i++) px.rect(R(rnd(i + 9) * 42), R(rnd(i + 90) * 60), 1, 1, STAR);
    px.outlined(() => { px.poly([[3, 23], [19, 19], [20, 25], [4, 29]], SUIT); px.poly([[19, 17.6], [26, 16], [27, 25.6], [20, 27]], PACK); }, K); px.outlined(() => { px.line(11, 27, 6, 39, SUIT1, 1); px.line(11, 27, 16, 39, SUIT1, 1); }, K); clock(31, 49, 9, 0.02 + 0.86 * t); if (t > 0.1) { px.label('far away', 22, 7); px.label('near', 84, 7); } return;
  }
  if (scene === 5) {
    // everything that fell in, squeezed from all sides to a dot; and nobody knows what the dot is
    space(24); px.ellipse(53, 33, 64, 46, HOLE); const g = E(0.1, 0.56), q = E(0.6, 0.76), r = 18 * (1 - g) + 1.6, cy = 30 + 18 * q; if (g < 1) { px.outlined(() => px.ellipse(53, cy, r, r, '#8a7f9c'), K); for (let i = 0; i < 12; i++) { const a = rnd(i) * PI * 2, d = r * 0.76 * Math.sqrt(rnd(i + 30)); px.ellipse(53 + d * Math.cos(a), cy + d * Math.sin(a), r * 0.22, r * 0.18, [SUN, RING, '#5fb85a', VIS, SUIT1][i % 5]); } }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, d = r + 5 + (i % 2 ? 5.5 : 13) + 1.2 * Math.sin(sec * 4); if (q <= 0) arrow(53 + d * Math.cos(a), cy + d * Math.sin(a), a + PI, i % 2 ? 9 : 16, PULL, i % 2 ? 1.6 : 2.4, i % 2 ? 5 : 7); } if (g >= 1) { for (let i = 0; i < 8; i++) { const a = i * PI / 4 + sec * 0.5; for (let d = 5; d < 8; d++) px.set(R(53 + d * Math.cos(a)), R(cy + d * Math.sin(a)), RING1); } px.outlined(() => px.rect(51, R(cy) - 2, 5, 5, '#ffffff'), RING); }
    if (q > 0) { const h = R(30 * q), D = ['0111110', '1100011', '0000011', '0000110', '0001100', '0001100']; px.outlined(() => { for (const [j, row] of D.entries()) for (let i = 0; i < 7; i++) if (row[i] === '1') px.rect(43 + i * 3, R(cy - 10 - h + j * h / 6), 3, Math.max(1, R(h / 6)), PULL); }, K); } return;
  }
  // a very big hole pulls gently at its edge, so they cross in one piece; but no call for home comes out
  space(24); px.ellipse(128, 34, 76, 62, RING1); px.ellipse(129, 34, 76, 62, HOLE); const edge = (y) => 129 - 76 * Math.sqrt(Math.max(0, 1 - ((y - 34) / 62) ** 2)); for (let i = -1; i < 11; i++) { const y = i * 6 + (sec * 2) % 6; px.rect(R(edge(y + 1)) - 1, R(y), 2, 3, RING); } const f = E(0.06, 0.4); diver(20 + 64 * f, 17, 0.95, 1, 1);
  const m = E(0.46, 0.7); if (m > 0) for (const [i, r] of [14, 18, 22].entries()) { if (r > 23 * m) continue; for (let q = -5; q <= 5; q++) { const a = PI + q * 0.14; px.rect(R(82 + (r + 0.6 * Math.sin(sec * 3 + i)) * Math.cos(a)), R(16 + r * Math.sin(a)), 1, 1, LIGHT); } } if (m >= 1) px.outlined(() => { px.line(42, 11, 50, 21, RED, 2); px.line(50, 11, 42, 21, RED, 2); }, K);
  px.outlined(() => px.ellipse(9, 50, 3, 3, '#3f8fd6'), K); px.rect(8, 49, 2, 1, '#5fb85a'); px.rect(10, 51, 1, 1, '#5fb85a'); if (t > 0.7) px.label('no message', 27, 32);
}
