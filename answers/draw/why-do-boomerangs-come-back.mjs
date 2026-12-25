// "Why do boomerangs come back?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do boomerangs come back?', title = 'BOOMERANG';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'It comes back because its spinning arms lift unevenly as it flies. The stronger pull bends its flight round, back towards you.',
  'Each arm is shaped like a small aeroplane wing, curved on top and flatter underneath. Air rushing over it pushes that arm towards its curved side.',
  'You throw it spinning fast, nearly upright like a wheel. As it turns, one arm sweeps forward into the wind much faster than the other.',
  'That faster arm catches more air and lifts harder, while the slower arm lifts less. The difference keeps twisting the boomerang\'s spin.',
  'A spinning thing resists falling over, like a bicycle wheel rolling upright. Push it sideways and it leans and turns, instead of simply toppling.',
  'So the unequal lift keeps turning the boomerang to face a little further round. Its pull always points in towards the middle, curving the path right round.',
  'Throw it almost upright, spinning fast, and it circles back towards you. Throw it flat, and it can shoot up and crash down. And some boomerangs are made to fly straight on.'
];
export const seconds = [8.1, 9.7, 7.9, 8.3, 7.8, 10.3, 10];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SKY = '#bfe3f5', SKY1 = '#e2f3fb', GR = '#7fbf6a', GR1 = '#a3d68c', GR2 = '#64a452', WOOD = '#c8803f', WOOD1 = '#e8ab68', BAND = '#fff3d0', GO = '#ffd23e', FAST = '#2fa866', SLOW = '#f0642f', AIR = '#6fb4dc', SK = '#d9a072', HAIR = '#4a2f24', TOP = '#d9483b', LEG = '#3a4358', PALE = '#eef4fa', ST = '#8d99a8', TYRE = '#3a4152', BAD = '#e0443f';

  /** A boomerang, its bend at the middle of its spin: x, y, how big, how far round, and how squashed it looks from here across (sx) and down (sy); tip leans the lot. */
  function boom(x, y, k, a, sx = 1, sy = 1, tip = 0) { const P = (L) => L.map(([u, v]) => { const p = (u * Math.cos(a) - v * Math.sin(a)) * k * sx, q = (u * Math.sin(a) + v * Math.cos(a)) * k * sy; return [x + p * Math.cos(tip) - q * Math.sin(tip), y + p * Math.sin(tip) + q * Math.cos(tip)]; }); px.outlined(() => px.poly(P([[-11, 6], [-10, 2.6], [-2, -4.6], [2, -4.6], [10, 2.6], [11, 6], [8.4, 7], [1, 0.4], [-1, 0.4], [-8.4, 7]]), WOOD)); px.poly(P([[-9, 3], [-2, -3.4], [2, -3.4], [9, 3], [8, 4], [1.4, -1.8], [-1.4, -1.8], [-8, 4]]), WOOD1); if (k * Math.min(sx, sy) > 0.55) for (const e of [-1, 1]) px.poly(P([[e * 7.2, 1], [e * 8.6, 2.4], [e * 7, 5], [e * 5.6, 3.8]]), BAND); }
  function arrow(x, y, a, len, c, w = 1.5, head = 5) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c)); }
  /** An arrow bent round x, y, from a0 to a1, noughts at the top; sy squashes it flat. */
  function field(y) { px.rect(0, 0, 107, 61, SKY); px.rect(0, y - 9, 107, 9, SKY1); px.rect(0, y, 107, 61 - y, GR); px.rect(0, y, 107, 1, GR1); for (let i = 0; i < 14; i++) { const u = (i * 37) % 105, v = y + 3 + ((i * 11) % Math.max(1, 56 - y)); px.rect(u, v, 1, 2, GR2); px.rect(u + 1, v - 1, 1, 3, GR2); } }
  /** Somebody small, feet at x, y; hand is where the throwing hand is, from the shoulder. */
  function man(x, y, k, hand, d = 1) { px.outlined(() => { px.rect(R(x - 3 * k), R(y - 9 * k), R(2.6 * k), R(9 * k), LEG); px.rect(R(x + 0.6 * k), R(y - 9 * k), R(2.6 * k), R(9 * k), LEG); px.rect(R(x - 4 * k), R(y - 19 * k), R(8 * k), R(11 * k), TOP); px.ellipse(x, y - 24 * k, 4.6 * k, 4.8 * k, SK); }); px.poly([[x - 5 * k, y - 23 * k], [x - 4.6 * k, y - 28 * k], [x, y - 30 * k], [x + 4.8 * k, y - 27.6 * k], [x + 5 * k, y - 25 * k], [x, y - 26 * k]], HAIR); px.rect(R(x + d * 2 * k), R(y - 24.4 * k), 1, Math.max(1, R(1.6 * k)), K); const s = [x + d * 3 * k, y - 17 * k]; px.outlined(() => { px.line(R(s[0]), R(s[1]), R(s[0] + hand[0] * k), R(s[1] + hand[1] * k), TOP, k > 0.7 ? 2 : 1); px.ellipse(s[0] + hand[0] * k, s[1] + hand[1] * k, 1.8 * k, 1.8 * k, SK); }); return [s[0] + hand[0] * k, s[1] + hand[1] * k]; }
  function tick(x, y) { px.outlined(() => { px.line(x - 3, y, x, y + 3, FAST, 2); px.line(x, y + 3, x + 6, y - 4, FAST, 2); }); }
  function cross(x, y) { px.outlined(() => { px.line(x - 3, y - 3, x + 3, y + 3, BAD, 2); px.line(x + 3, y - 3, x - 3, y + 3, BAD, 2); }); }
  /** The way it goes from p to q, a head with no stalk. */
  function chevron(p, q) { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), C = Math.cos(a), S = Math.sin(a); px.outlined(() => px.poly([[4.4, 0], [-3, -4], [-3, 4]].map(([u, v]) => [p[0] + u * C - v * S, p[1] + u * S + v * C]), GO)); }
  /** Round a loop over the field: out to the right, across at the back, and home. */
  function loop(x, y, rx, ry, f) { const a = PI * 0.86 - f * PI * 2; return [x + rx * Math.cos(a), y + ry * Math.sin(a), 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(a))]; }

  if (scene === 0) {
    // out it goes, all the way round, and back to the hand
    field(38); const f = E(0.08, 0.84), at = (q) => loop(60, 40, 33, 13, q); man(14, 59, 0.95, [9, -3]); for (let q = 0; q < f; q += 0.012) { const p = at(q); if (R(q / 0.012) % 3 < 2) px.rect(R(p[0]), R(p[1]), 2, 1, GO); } for (const q of [0.24, 0.66]) if (f > q + 0.08) chevron(at(q), at(q + 0.02)); const p = at(f), q0 = Math.min(1, f / 0.07); boom(30 + (p[0] - 30) * q0, 37 + (p[1] - 37) * q0, 0.8 * p[2] + 0.15, f > 0 && f < 1 ? sec * 6 : -PI / 2, 1, 0.75); px.rect(0, 0, 107, 17, '#7a4a1f'); return;
  }
  if (scene === 1) {
    // cut across, an arm is a little wing: round on top, flat below, and the air over it pushes it up
    px.rect(0, 0, 107, 61, PALE); boom(17, 27, 1.4, -0.9); const c = E(0.08, 0.2), g = E(0.2, 0.4), W = [[45, 40], [48, 33], [56, 27], [67, 25], [80, 29], [93, 36], [100, 40]]; if (g > 0) { for (const [u, v, a, b] of [[27, 13, 48, 33], [21, 25, 45, 40]]) for (let q = 0; q < g; q += 0.08) px.rect(R(u + (a - u) * q), R(v + (b - v) * q), 1, 1, ST); px.outlined(() => px.poly(W.map(([u, v]) => [45 + (u - 45) * g, 40 + (v - 40) * g]), WOOD)); if (g >= 1) for (let i = 2; i < W.length - 1; i++) px.line(R(W[i - 1][0]), R(W[i - 1][1]) + 2, R(W[i][0]), R(W[i][1]) + 2, WOOD1); } if (c > 0) for (let i = 0; i < 18 * c; i++) if (i % 3 < 2) px.rect(R(28.5 - i * 0.46), 10 + i, 2, 1, BAD);
    const a = E(0.42, 0.56); if (a > 0) for (const h of [5, 9, 13]) for (let x = 42; x < 42 + 64 * a; x++) { const up = Math.exp(-(((x - 67) / 17) ** 2)) * 14, y = 38 - up - h + (x > 84 ? (x - 84) * 0.28 : 0); if ((x - R(sec * 22) + 400 + h) % 8 < 5) px.rect(x, R(y), 1, 1, AIR); } if (a > 0) for (let x = 42; x < 42 + 64 * a; x++) if (((x - R(sec * 14) + 400) % 8 < 5) && (x < 77 || x > 91)) px.rect(x, 52, 1, 1, AIR); arrow(84, 58, -PI / 2, 15 * E(0.58, 0.74), GO, 2.4, 7); if (g >= 1) { px.label('curved top', 70, 34); px.label('flat below', 58, 46); } return;
  }
  if (scene === 2) {
    // let go upright like a wheel, and spinning: the arm at the top goes the way it flies, the one at the bottom goes back against it
    field(52); px.rect(0, 0, 37, 61, SKY1); px.rect(0, 52, 37, 9, GR); px.rect(0, 52, 37, 1, GR1); { const w = E(0.06, 0.24), h = man(13, 58, 1.05, [7 + 4 * w, -9 + 3 * w]); if (w < 0.9) boom(h[0], h[1] - 7, 0.72, PI / 2, 0.55, 1); } px.rect(37, 0, 1, 61, K);
    const g = E(0.26, 0.4); if (g > 0) { for (let i = 0; i < 9; i++) { const x = 107 - ((sec * 40 + i * 23) % 80); if (x > 38) px.rect(R(x), 7 + ((i * 17) % 44), 6, 1, i % 2 ? '#ffffff' : AIR); } const a = sec * 5; boom(70, 31, 1.35, a); for (let q = 0; q < 26; q++) { const b = a - q * 0.05; px.set(R(70 + 17 * Math.cos(b)), R(31 + 17 * Math.sin(b)), '#ffffff'); px.set(R(70 - 17 * Math.cos(b)), R(31 - 17 * Math.sin(b)), '#ffffff'); } } arrow(47, 8, 0, 44 * E(0.42, 0.56), FAST, 2, 7); arrow(64, 53, 0, 15 * E(0.58, 0.68), SLOW, 1.4, 5); if (t > 0.5) px.label('fast', 98, 18); if (t > 0.64) px.label('slow', 91, 53); return;
  }
  if (scene === 3) {
    // from behind whoever threw it: the push on the fast side is great and on the slow side small, and that turns it to face round to the left
    px.rect(0, 0, 107, 61, SKY); px.rect(0, 0, 107, 14, SKY1); const g = E(0.1, 0.3), h = E(0.32, 0.46), w = E(0.54, 0.86), wide = 0.26 + 0.34 * w, x = 63 - 3 * w; px.outlined(() => px.ellipse(x, 27, 24 * wide, 24, '#dbe9f4'), '#7fa9c4'); boom(x, 27, 2, PI / 2 + 0.6 * Math.sin(sec * 7), wide, 1);
    px.outlined(() => { px.poly([[86, 62], [88, 54], [104, 54], [106, 62]], TOP); px.rect(94, 50, 5, 5, SK); }); px.outlined(() => { for (const e of [-1, 1]) px.ellipse(96 + e * 6, 45, 1.4, 2, SK); px.ellipse(96, 44, 6, 6.6, HAIR); });
    arrow(56 - 7 * w, 11, PI, 36 * g, FAST, 3.4, 9); arrow(56 - 7 * w, 39, PI, 14 * h, SLOW, 1.4, 5); if (g > 0.9) px.label('big push', 28 - 4 * w, 22); if (h > 0.9) px.label('small push', 24 - 7 * w, 39);
    if (w > 0) { const e = 0.35 + 2.1 * w, P = (b) => [x + 19 * Math.cos(b), 53 + 4 * Math.sin(b)]; px.outlined(() => { for (let b = 0.35; b < e; b += 0.05) { const p = P(b); px.ellipse(p[0], p[1], 1, 1, GO); } const p = P(e), q = P(e + 0.4); px.poly([[q[0] - 1.6, q[1]], [p[0], p[1] - 3.4], [p[0], p[1] + 3.4]], GO); }); } return;
  }
  if (scene === 4) {
    // a wheel stood still falls flat; one that is rolling leans, and rolls round a bend
    px.rect(0, 0, 107, 61, SKY1); px.rect(0, 34, 107, 27, '#d9cdb4'); px.rect(0, 34, 107, 1, '#eee3cb'); const wheel = (x, y, r, sx, lean, spin) => { const P = (a, q) => [x + q * Math.cos(a) * sx * Math.cos(lean) + q * Math.sin(a) * Math.sin(lean), y - q * Math.sin(a) * Math.cos(lean) + q * Math.cos(a) * sx * Math.sin(lean)], ring = (q) => Array.from({ length: 22 }, (_, i) => P((i * PI) / 11, q)); px.outlined(() => px.poly(ring(r), TYRE)); px.poly(ring(r - 2.6), '#f4f8fc'); for (let i = 0; i < 6; i++) { const a = spin + (i * PI) / 6, p = P(a, r - 2.6), q = P(a + PI, r - 2.6); px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), ST); } px.ellipse(x, y, 1.6, 1.6, K); };
    const f = E(0.28, 0.48) ** 2, push = E(0.04, 0.14) * (1 - E(0.36, 0.42)), l = f * PI / 2; wheel(17 + 11 * Math.sin(l), 58 - 18 * Math.cos(l) - 8 * Math.sin(l), 18, 0.44, l, 0.3);
    const g = E(0.3, 0.86), way = (q) => [70 + 25 * Math.sin(q * 2.2), 57 - 17 * q]; for (let q = 0; q < g; q += 0.02) { const p = way(q); px.rect(R(p[0]), R(p[1]), 2, 1, '#a8916a'); } const p = way(g), k = 16 - 5 * g; wheel(p[0], p[1] - k * 0.96, k, 0.8 - 0.3 * g, -0.3 * E(0.26, 0.46), -sec * 5); if (push > 0) { arrow(0, 30, 0, 9 * push, GO, 1.2, 5); arrow(54, 32, 0, 9 * push, GO, 1.2, 5); } px.rect(52, 0, 1, 61, K); px.label('still', 22, 8); if (t > 0.36) px.label('spinning', 80, 8); return;
  }
  if (scene === 5) {
    // from above, thin at first as it is thrown upright, and flatter as it comes: all the way round, the pull points in at the middle, and so the path is a ring
    px.rect(0, 0, 107, 61, GR); for (let i = 0; i < 30; i++) px.rect((i * 47) % 105, (i * i * 13 + i * 5) % 60, 2, 1, i % 2 ? GR1 : GR2); const f = E(0.06, 0.86), at = (q) => { const a = PI / 2 - 0.36 - q * PI * 1.8; return [54 + 40 * Math.cos(a), 25 + 21 * Math.sin(a)]; }; for (let q = 0; q < f; q += 0.008) { const p = at(q); px.rect(R(p[0]), R(p[1]), 2, 2, '#ffffff'); }
    px.outlined(() => { px.line(61, 55, 66, 49, TOP, 3); px.ellipse(67, 48, 1.8, 1.8, SK); px.line(46, 55, 43, 51, TOP, 3); px.ellipse(43, 50, 1.8, 1.8, SK); }); px.outlined(() => px.ellipse(54, 56, 9, 3.4, TOP)); px.outlined(() => { px.rect(53, 51, 3, 2, SK); px.ellipse(54, 55, 3.6, 3.6, HAIR); });
    for (const q of [0.16, 0.33, 0.5, 0.67, 0.84]) if (f > q + 0.05) { const p = at(q), a = Math.atan2(25 - p[1], 54 - p[0]); arrow(p[0] + 4 * Math.cos(a), p[1] + 4 * Math.sin(a), a, 12, GO, 1.4, 5); } const p = at(f); { const q = at(Math.min(1, f + 0.01)), v = at(Math.max(0, f - 0.01)); boom(p[0], p[1], 0.85, sec * 7, 1, 0.28 + 0.6 * f, Math.atan2(q[1] - v[1], q[0] - v[0])); } return;
  }
  // a good throw comes home, one thrown flat shoots up and crashes down, and one made for it flies straight on
  field(40); const f = E(0.06, 0.4), at = (q) => loop(23, 41, 10, 6, q); man(5, 59, 0.72, [7, -3]); for (let q = 0; q < f; q += 0.03) { const p = at(q); if (R(q / 0.03) % 3 < 2) px.rect(R(p[0]), R(p[1]), 2, 1, GO); } { const d = E(0.4, 0.46), p = f <= 0 ? [14, 38, 1.1] : f < 1 ? at(f) : [15 + 2 * d, 44 + 13 * d, 1]; boom(p[0], p[1], 0.5 * p[2], f <= 0 ? PI / 2 : f < 1 ? sec * 7 : 0.2, f <= 0 ? 0.6 : 1, f < 1 ? 0.8 : 0.5); } if (f >= 1) tick(16, 14);
  px.rect(35, 0, 1, 61, K); const g = E(0.42, 0.7), up = (q) => [52 + 11 * q, 42 - 35 * Math.sin(PI * q) + 14 * q ** 3]; man(41, 59, 0.72, [7, -3]); for (let q = 0.06; q < g; q += 0.035) { const p = up(q); if (R(q / 0.035) % 3 < 2) px.rect(R(p[0]), R(p[1]), 1, 2, GO); } { const p = up(g); boom(p[0], p[1], 0.5, g > 0 && g < 1 ? sec * 7 : 0.3, 1, 0.45); } if (g >= 1) cross(46, 14); px.rect(71, 0, 1, 61, K);
  const h = E(0.76, 0.96); man(77, 59, 0.72, h > 0.06 ? [7, -5] : [5, -9]); for (let x = 86; x < 86 + 22 * h; x++) if (x % 4 < 2) px.rect(x, R(39 - (x - 86) * 0.42), 1, 1, GO); { const x = 89 + 8 * h, y = 33 - 4 * h, P = (u, v) => [x + u * 0.9 + v * 0.4, y - u * 0.4 + v * 0.9]; px.outlined(() => px.poly([P(-8, 2.6), P(-7, 0.6), P(1, -1.6), P(8, -1), P(8, 1), P(1, 1), P(-7, 3.4)], WOOD)); } if (h > 0.9) { px.label('made to', 90, 9); px.label('go straight', 89, 17); }
}
