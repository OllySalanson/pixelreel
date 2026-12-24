// "What actually is the cloud?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'What actually is the cloud?', title = 'THE CLOUD';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'The cloud is other people\'s computers working for you online. Your photos live on their machines, not in the sky.',
  'Early diagrams drew the internet as a cloud, because what went on inside it didn\'t matter. The name stuck, even though the machines are firmly on the ground.',
  'Saving a photo sends it over the internet to a server room. Powerful computers there store it safely, day or night.',
  'Because it\'s online, you can open it anywhere there\'s a connection. Phone, laptop, or tablet can all fetch that same file.',
  'It isn\'t saved just once. Firms copy it onto several machines, so if one breaks, another still has it.',
  'Sometimes the cloud does the thinking, not just storing. Streaming and smart apps run remotely, then send you the result.',
  'So remember whose computers hold your things, and keep backups of what matters. Without internet, that cloud is just out of reach.'
];
export const seconds = [5.7, 10.5, 6.9, 6.7, 6.1, 7.1, 7.4];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SKY = '#bfe3f5', SKY1 = '#e2f3fb', GR = '#7fbf6a', GR1 = '#a3d68c', WALL = '#f3e9d8', GOLD = '#ffc93e', GOLD1 = '#ffe48a', OK = '#2fa866', NO = '#e0443f', RED = '#d9483b', BLU = '#3f7fd6', TEAL = '#3f9482', SK = '#d9a072', HAIR = '#4a2f24', LEG = '#3a4358', DARK = '#3a3f52', GREY = '#8d99a8', PAPER = '#fffaf0', CASE = '#3a4152', SCR = '#1d2a4d', SCR1 = '#4b5a80', ORG = '#f0842f';

  function tick(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y, x - k, y + 2 * k, OK, 2); px.line(x - k, y + 2 * k, x + 4 * k, y - 4 * k, OK, 2); }); }
  function cross(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y - 3 * k, x + 3 * k, y + 3 * k, NO, 2); px.line(x + 3 * k, y - 3 * k, x - 3 * k, y + 3 * k, NO, 2); }); }
  /** Somebody, feet at x, y; hand is where a hand is, from the shoulder; o.d is which way they face. */
  function man(x, y, k, hand, o = {}) { const d = o.d ?? 1, top = o.top ?? RED, hair = o.hair ?? HAIR, skin = o.skin ?? SK; px.outlined(() => { px.rect(R(x - 3 * k), R(y - 9 * k), Math.max(2, R(2.6 * k)), R(9 * k), LEG); px.rect(R(x + 0.6 * k), R(y - 9 * k), Math.max(2, R(2.6 * k)), R(9 * k), LEG); px.rect(R(x - 4 * k), R(y - 19 * k), R(8 * k), R(11 * k), top); px.ellipse(x, y - 24 * k, 4.6 * k, 4.8 * k, skin); }); px.poly([[x - 5 * k, y - 23 * k], [x - 4.6 * k, y - 28 * k], [x, y - 30 * k], [x + 4.8 * k, y - 27.6 * k], [x + 5 * k, y - 25 * k], [x, y - 26 * k]], hair); px.rect(R(x + d * 2 * k), R(y - 24.4 * k), 1, Math.max(1, R(1.6 * k)), K); if (!hand) return [x, y]; const s = [x + d * 3 * k, y - 17 * k]; px.outlined(() => { px.line(R(s[0]), R(s[1]), R(s[0] + hand[0] * k), R(s[1] + hand[1] * k), top, k > 0.7 ? 2 : 1); px.ellipse(s[0] + hand[0] * k, s[1] + hand[1] * k, 1.8 * k, 1.8 * k, skin); }); return [s[0] + hand[0] * k, s[1] + hand[1] * k]; }
  function field(y) { px.rect(0, 0, 107, 61, SKY); px.rect(0, y - 12, 107, 12, SKY1); px.rect(0, y, 107, 61 - y, GR); px.rect(0, y, 107, 1, GR1); }
  /** A computer that serves others: shelves with little lamps. */
  function rack(x, y, w, h, on = true) { px.outlined(() => px.rect(x, y, w, h, on ? CASE : '#6d7280')); for (let v = y + 2, i = 0; v + 4 <= y + h; v += 5, i++) { px.rect(x + 2, v, w - 4, 3, on ? SCR1 : '#8d929e'); for (let u = 0; u < 3; u++) px.set(x + 4 + u * 2, v + 1, on ? ((Math.floor(sec * 1.5 + i * 1.7 + u) % 3) ? '#6fe39a' : GOLD) : '#5a5f6c'); px.rect(x + w - 7, v + 1, 3, 1, on ? '#9db0dd' : '#6d7280'); } }
  /** The holiday photo that is being kept: sea, sand and a red boat. */
  function photo(x, y, w, h, on = 1) { const c = (hue, grey) => (on ? hue : grey); px.outlined(() => px.rect(R(x), R(y), w, h, '#ffffff')); const X = R(x) + 1, Y = R(y) + 1, W = w - 2, H = h - 2, a = R(H * 0.45), b = R(H * 0.75); px.rect(X, Y, W, a, c('#9fd8f5', '#c3c7cf')); px.rect(X, Y + a, W, b - a, c('#3f8fd6', '#888e9a')); px.rect(X, Y + b, W, H - b, c('#f0d79a', '#aab0ba')); const s = Math.max(2, R(H * 0.18)); px.rect(X + W - s - 1, Y + 1, s, s, c(GOLD, '#e4e6ea')); const q = Math.max(1, R(H * 0.12)), cx = X + R(W * 0.36); px.poly([[cx, Y + a - q * 3], [cx, Y + a], [cx + q * 2.4, Y + a]], '#ffffff'); px.rect(cx - q * 2, Y + a, q * 4 + 1, q, c(NO, '#4c525e')); }
  function cloud(x, y, k, c = '#ffffff') { px.outlined(() => { px.ellipse(x - 11 * k, y + 2 * k, 8 * k, 6 * k, c); px.ellipse(x + 11 * k, y + 2 * k, 9 * k, 6 * k, c); px.ellipse(x - 2 * k, y - 4 * k, 10 * k, 8 * k, c); px.ellipse(x, y + 4 * k, 14 * k, 4.6 * k, c); }); }

  if (scene === 0) {
    // the cloud lifts, and under it are computers in a big shed; a copy of the photo goes there
    field(50); const up = E(0.1, 0.36), h = E(0.12, 0.3); if (h > 0) { px.outlined(() => { px.poly([[48, 54 - 27 * h], [76, 54 - 35 * h], [104, 54 - 27 * h]], GREY); px.rect(50, R(54 - 27 * h), 52, R(27 * h), '#c3ccd9'); }); } if (h >= 1) { px.rect(52, 29, 48, 24, '#55617c'); for (let i = 0; i < 4; i++) rack(54 + i * 12, 31, 9, 22); } if (up < 1) cloud(75, 39 - 44 * up, 1.35);
    px.outlined(() => px.rect(9, 21, 19, 36, CASE)); px.rect(11, 25, 15, 26, SCR); px.rect(16, 23, 5, 1, GREY); px.ellipse(18, 54, 1.4, 1.4, GREY); photo(12, 31, 13, 12); const f = E(0.46, 0.7); if (f > 0) photo(12 + 52 * f, 31 + 5 * f - 9 * Math.sin(PI * f), 13, 12); if (up > 0.9) px.label('computers', 76, 56); px.rect(0, 0, 107, 17, '#3a5a96'); return;
  }
  if (scene === 1) {
    // an old drawing: the computers outside, and a cloud for everything between them; and the real thing, on the ground
    px.rect(0, 0, 107, 61, '#8a6a48'); px.outlined(() => px.rect(3, 3, 66, 55, PAPER)); const g = E(0.06, 0.4), h = E(0.42, 0.56), P = []; for (const [x, y, r, a, b] of [[27, 31, 7, 1.6, 4.4], [34, 23, 8, 3.4, 5.9], [44, 26, 7.4, 4.6, 7.2], [44, 33, 5, 0, 1.6]]) for (let i = 0; i <= 14; i++) { const q = a + ((b - a) * i) / 14; P.push([x + r * Math.cos(q), y + r * Math.sin(q)]); } P.push(P[0]); const n = Math.floor((P.length - 1) * g); for (let i = 0; i < n; i++) px.line(R(P[i][0]), R(P[i][1]), R(P[i + 1][0]), R(P[i + 1][1]), BLU, 2);
    if (h > 0) for (const [x, y, u, v] of [[12, 13, 24, 24], [60, 13, 51, 22], [12, 46, 23, 38], [60, 46, 49, 38]]) { px.line(x, y, R(x + (u - x) * h), R(y + (v - y) * h), BLU, 1); px.outlined(() => px.rect(x - 5, y - 4, 11, 7, SKY1), BLU); px.rect(x - 1, y + 4, 3, 1, BLU); px.rect(x - 4, y + 5, 9, 1, BLU); }
    if (g < 1) { const p = P[n]; px.outlined(() => { px.poly([[p[0], p[1]], [p[0] + 3, p[1] - 5], [p[0] + 10, p[1] - 12], [p[0] + 13, p[1] - 9], [p[0] + 6, p[1] - 2]], GOLD); }); px.rect(R(p[0]), R(p[1]) - 2, 2, 2, K); }
    px.rect(72, 0, 35, 61, SKY); px.rect(72, 48, 35, 13, GR); px.rect(72, 48, 35, 1, GR1); px.rect(71, 0, 1, 61, K); if (t > 0.56) { const d = R(14 * (1 - E(0.56, 0.66))); rack(80, 17 - d, 19, 36); px.label('real', 89, 8); } px.label('drawing', 36, 53); return;
  }
  if (scene === 2) {
    // from the phone, along a cable under the road, to a room of computers that never sleeps
    const n = E(0.55, 0.8), night = n > 0.5; px.rect(0, 0, 107, 61, night ? '#27345e' : SKY); if (night) for (let i = 0; i < 12; i++) px.set((i * 41) % 104, (i * 17) % 26, '#ffffff'); if (night) { px.ellipse(47, 8, 4, 4, '#f4f0d0'); px.ellipse(45.6, 7.4, 3.4, 3.4, '#27345e'); } else px.outlined(() => px.ellipse(47, 8 + 20 * n, 4, 4, GOLD));
    px.rect(0, 40, 107, 21, '#8a6a48'); px.rect(0, 40, 107, 2, night ? '#3f7a5a' : GR); for (let i = 0; i < 16; i++) px.rect((i * 23) % 105, 44 + ((i * 7) % 15), 2, 1, '#6f5236'); px.outlined(() => { px.rect(58, 12, 47, 29, '#c3ccd9'); px.rect(56, 9, 51, 4, GREY); }); px.rect(60, 14, 43, 26, '#f4ead0'); for (let i = 0; i < 3; i++) rack(62 + i * 14, 16, 11, 24);
    const way = [[36, 40], [36, 51], [76, 51], [76, 40]], at = (q) => { const L = [11, 40, 11]; let d = q * 62; for (let i = 0; i < 3; i++) { if (d <= L[i] || i === 2) { const f = Math.min(1, d / L[i]); return [way[i][0] + (way[i + 1][0] - way[i][0]) * f, way[i][1] + (way[i + 1][1] - way[i][1]) * f]; } d -= L[i]; } }; px.outlined(() => { for (let i = 0; i < 3; i++) px.line(way[i][0], way[i][1], way[i + 1][0], way[i + 1][1], GREY, 2); });
    px.outlined(() => { px.line(36, 14, 32, 39, GREY, 1); px.line(36, 14, 40, 39, GREY, 1); px.line(34, 26, 38, 26, GREY, 1); px.line(33, 33, 39, 33, GREY, 1); }); px.outlined(() => px.ellipse(36, 12, 2, 2, RED)); man(9, 40, 0.95, [9, -5], { top: TEAL }); px.outlined(() => px.rect(16, 12, 10, 15, CASE)); px.rect(17, 14, 8, 10, SCR); photo(17, 15, 8, 8); for (let k = 0; k < 3; k++) { const r = 3 + k * 3; if (t > 0.08 && (R(sec * 4) + 3 - k) % 4) for (let a = -0.75; a < 0.76; a += 0.1) px.rect(R(25 + r * Math.cos(a)), R(16 + r * Math.sin(a)), 1, 1, night ? GOLD1 : '#1f4f9a'); }
    for (let i = 0; i < 3; i++) { const q = E(0.16 + i * 0.12, 0.46 + i * 0.12); if (q > 0 && q < 1) { const p = at(q); photo(p[0] - 5, p[1] - 4, 10, 9); } } if (E(0.16, 0.46) >= 1) photo(71, 21, 12, 11); if (t > 0.3) px.label('server room', 81, 5); return;
  }
  if (scene === 3) {
    // the same photo, asked for by a phone, a laptop and a tablet
    px.rect(0, 0, 107, 61, '#dfe8f2'); rack(41, 1, 25, 21); photo(47, 5, 13, 12); const at = [[13, 0.08], [53, 0.26], [92, 0.44]]; for (const [x, a] of at) { const g = E(a, a + 0.18); for (let q = 0; q < g; q += 0.001) { const d = Math.abs(x - 53), L = 8 + d, z = q * L; if (R(z) % 4 > 1) continue; if (z < 4) px.rect(53, R(22 + z), 2, 1, BLU); else if (z < 4 + d) px.rect(R(53 + Math.sign(x - 53) * (z - 4)), 26, 1, 2, BLU); else px.rect(x, R(26 + z - 4 - d), 2, 1, BLU); } }
    px.outlined(() => px.rect(5, 30, 17, 28, CASE)); px.rect(7, 33, 13, 20, SCR); px.ellipse(13, 56, 1, 1, GREY); px.outlined(() => { px.rect(34, 30, 38, 23, CASE); px.poly([[33, 54], [72, 54], [75, 58], [30, 58]], GREY); }); px.rect(36, 32, 34, 19, SCR); px.rect(42, 55, 22, 1, CASE); px.outlined(() => px.rect(81, 30, 23, 29, CASE)); px.rect(83, 32, 19, 23, SCR); px.ellipse(92, 57, 1, 1, GREY); for (const [i, [x, y, w, h]] of [[8, 38, 11, 10], [41, 33, 24, 17], [84, 36, 17, 14]].entries()) if (t > at[i][1] + 0.18) photo(x, y, w, h); return;
  }
  if (scene === 4) {
    // three machines have it; one breaks, and two still do
    px.rect(0, 0, 107, 61, '#dfe8f2'); px.rect(0, 53, 107, 8, '#aeb9ca'); const bad = t > 0.46; for (let i = 0; i < 3; i++) { const x = 6 + i * 35; rack(x, 14, 25, 41, i !== 1 || !bad); if (t > 0.08 + i * 0.1) photo(x + 4, 24, 17, 15); }
    if (bad) { px.outlined(() => { px.poly([[45, 14], [52, 24], [49, 27], [58, 39], [53, 40], [59, 55], [62, 55], [57, 42], [62, 41], [53, 28], [56, 24], [49, 14]], K); });  } if (t > 0.58) cross(53, 7, 1.4); if (t > 0.68) { tick(18, 8, 1.4); tick(88, 8, 1.4); } return;
  }
  if (scene === 5) {
    // an old grey photo goes off to the far computer, which does the work and sends it back in colour
    px.rect(0, 0, 47, 61, WALL); px.rect(47, 0, 60, 61, '#55617c'); px.rect(0, 53, 47, 8, '#c9a878'); const g = E(0.12, 0.3), w = E(0.3, 0.62), b = E(0.62, 0.8), done = b >= 1; px.outlined(() => px.rect(5, 14, 36, 42, CASE)); px.rect(8, 17, 30, 34, SCR); px.ellipse(23, 53, 1.2, 1.2, GREY); if (t < 0.12) photo(10, 22, 26, 22, 0); else if (done) photo(10, 22, 26, 22); else for (let i = 0; i < 3; i++) px.rect(17 + i * 5, 33, 2, 2, i === Math.floor(sec * 3) % 3 ? '#ffffff' : BLU);
    rack(56, 12, 47, 45); px.outlined(() => px.rect(60, 17, 39, 35, '#dfe8f2')); const spin = Math.max(0, t - 0.28) * 9 * (t < 0.66 ? 1 : 0) + (t >= 0.66 ? 3.4 : 0), cog = (x, y, r, a, c) => { px.outlined(() => { for (let i = 0; i < 8; i++) { const v = a + (i * PI) / 4; px.poly([[x + r * Math.cos(v - 0.2), y + r * Math.sin(v - 0.2)], [x + (r + 2.4) * Math.cos(v - 0.14), y + (r + 2.4) * Math.sin(v - 0.14)], [x + (r + 2.4) * Math.cos(v + 0.14), y + (r + 2.4) * Math.sin(v + 0.14)], [x + r * Math.cos(v + 0.2), y + r * Math.sin(v + 0.2)]], c); } px.ellipse(x, y, r, r, c); }); px.outlined(() => px.ellipse(x, y, r * 0.3, r * 0.3, '#dfe8f2')); }; cog(89, 26, 5, spin, ORG); cog(90, 42, 5, -spin + 0.3, BLU); px.rect(47, 0, 1, 61, K);
    if (g > 0 && b < 1) { const q = b > 0 ? 1 - b : g, x = 15 + 49 * q; photo(x, 27 - 3 * Math.sin(PI * q), 18, 15, w >= 0.5 ? 1 : 0); } else if (done) photo(64, 27, 18, 15); if (t > 0.3) px.label('thinks here', 80, 7); if (t > 0.8) px.label('comes back', 23, 7); return;
  }
  // the line is cut, and the machines are out of reach; a copy at home still opens
  px.rect(0, 0, 107, 61, SKY); px.rect(0, 46, 107, 15, GR); px.rect(0, 46, 107, 1, GR1); px.outlined(() => { px.poly([[70, 19], [87, 12], [104, 19]], GREY); px.rect(72, 19, 30, 28, '#c3ccd9'); }); rack(77, 21, 20, 25); photo(81, 27, 12, 11); const cut = t > 0.2; px.outlined(() => { px.line(48, 52, cut ? 55 : 60, cut ? 55 : 52, BLU, 1); px.line(cut ? 65 : 60, cut ? 55 : 52, 74, 52, BLU, 1); px.line(74, 52, 74, 46, BLU, 1); }); if (cut) cross(60, 52, 1.2); if (t > 0.28) px.label('out of reach', 84, 6);
  px.outlined(() => { px.line(41, 49, 39, 43, DARK, 1); px.line(47, 49, 49, 43, DARK, 1); px.rect(38, 49, 13, 6, '#ffffff'); }); for (let i = 0; i < 3; i++) px.rect(41 + i * 3, 52, 2, 1, cut ? NO : OK);
  man(15, 59, 1.25, [10, -4], { top: TEAL }); px.outlined(() => px.rect(26, 21, 21, 19, DARK)); px.rect(36, 37, 2, 2, GREY); px.rect(28, 23, 17, 13, SCR); if (t > 0.5) { photo(28, 23, 17, 13); px.label('your own copy', 34, 14); } else for (let i = 0; i < 3; i++) px.rect(32 + i * 4, 29, 2, 2, (R(sec * 3) + 3 - i) % 3 ? '#5a6fa8' : '#ffffff'); if (t > 0.6) tick(54, 27, 1.2);
}
