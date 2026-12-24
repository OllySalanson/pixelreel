// "How does a phone charge with no wire?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a phone charge with no wire?', title = 'WIRELESS CHARGING';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Your phone charges without a wire. Magnetic fields carry energy from the pad through the air into it.',
  'Inside the pad is a flat coil of wire. Power switching back and forth makes its magnetic field keep changing.',
  'A phone made for this has a coil too. Each time the field changes, it pushes electricity round that coil, one way and then the other.',
  'That electricity arrives as alternating current, back and forth. Inside the phone it\'s changed to the steady kind your battery can store.',
  'So the coils need to line up fairly closely. Move the phone too far, and the field weakens, so charging slows or stops.',
  'That\'s why a wireless pad works through a thin case, but is usually slower than a cable. Some of the power is lost on the way, as heat.'
];
export const seconds = [6.5, 6.4, 8.9, 7.7, 7.4, 9];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SKY1 = '#e2f3fb', WALL = '#f3e9d8', GOLD = '#ffc93e', GOLD1 = '#ffe48a', GOLD2 = '#d99a1e', OK = '#2fa866', NO = '#e0443f', DARK = '#3a3f52', GREY = '#8d99a8', WOOD = '#a8703e', WOOD1 = '#cf9a5e', CASE = '#3a4152', SCR = '#1d2a4d', LINE = '#8a5fe0', ORG = '#f0842f';

  function arrow(x, y, a, len, c, w = 1.5, head = 5) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c)); }
  function tick(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y, x - k, y + 2 * k, OK, 2); px.line(x - k, y + 2 * k, x + 4 * k, y - 4 * k, OK, 2); }); }
  function cross(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y - 3 * k, x + 3 * k, y + 3 * k, NO, 2); px.line(x + 3 * k, y - 3 * k, x - 3 * k, y + 3 * k, NO, 2); }); }
  /** A pound sign, seven cells high, its middle at x, y. */
  function pound(x, y, c) { for (const [v, row] of ['0110', '1001', '1000', '1110', '1000', '1000', '1111'].entries()) for (let u = 0; u < 4; u++) if (row[u] === '1') px.set(R(x) - 1 + u, R(y) - 3 + v, c); }
  function coin(x, y, r = 3) { px.outlined(() => px.ellipse(x, y, r, r, GOLD)); px.ellipse(x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.5, GOLD1); if (r > 5) pound(x, y, GOLD2); }
  function battery(x, y, w, h, f, c = OK) { px.outlined(() => { px.rect(x, y, w, h, '#ffffff'); px.rect(x + w, y + R(h * 0.3), 2, Math.max(2, h - 2 * R(h * 0.3)), '#ffffff'); }); px.rect(x + 1, y + 1, Math.max(1, R((w - 2) * f)), h - 2, c); }

  /** One long wire wound flat, n times round, seen from above or aslant; sy is how squashed it looks. */
  function coil(x, y, r, sy, n = 4, c = '#d9823f') { const m = n * 90; for (let i = 0; i < m; i++) { const q = i / m, a = q * n * PI * 2, v = r * (1 - 0.72 * q); px.set(R(x + v * Math.cos(a)), R(y + v * sy * Math.sin(a)), c); } }

  if (scene === 0) {
    // the pad is plugged in; the phone just lies on it, joined by nothing but the pull of a magnet, and fills up
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 50, 107, 11, WOOD); px.rect(0, 50, 107, 1, WOOD1); px.outlined(() => px.rect(92, 26, 11, 13, '#ffffff')); px.outlined(() => { px.line(72, 55, 88, 55, '#5a6478', 1); px.line(88, 55, 97, 44, '#5a6478', 1); px.rect(94, 29, 7, 8, '#5a6478'); px.line(97, 37, 97, 45, '#5a6478', 1); }); px.outlined(() => px.ellipse(44, 54, 31, 5, '#5a6478')); px.ellipse(44, 53, 28, 3.4, '#7f8ba0');
    const g = E(0.06, 0.2); for (let k = 0; k < 3; k++) for (const u of [-1, 1]) for (let q = 0; q < 1; q += 0.03) { if ((R(q * 40) - R(sec * 9) + 400) % 5 > 2.4 || q > g) continue; const a = PI * q; px.rect(R(44 + u * (8 + k * 7 + (13 + k * 3) * Math.sin(a))), R(54 - 34 * q), 2, 1, LINE); }
    px.outlined(() => px.poly([[20, 32], [72, 32], [67, 49], [15, 49]], CASE)); px.poly([[27, 34], [69, 34], [65, 47], [23, 47]], SCR); px.rect(21, 40, 1, 3, GREY); battery(33, 36, 22, 9, 0.12 + 0.84 * E(0.14, 0.84)); px.rect(0, 0, 107, 17, '#4a3f8a'); return;
  }
  if (scene === 1) {
    // the lid is off the pad: one wire wound flat, power going one way and then the other, and the field growing and shrinking with it
    px.rect(0, 0, 107, 61, WOOD); for (let v = 6; v < 61; v += 11) px.rect(0, v, 107, 1, WOOD1); const f = Math.sin(sec * 1.7), n = Math.abs(f); for (let k = 0; k < 3; k++) { const r = 23 + (k + 1) * 3.4 * (0.35 + 0.65 * n); for (let i = 0; i < 44; i++) if (i % 4 < 3 && n > k * 0.25) px.rect(R(37 + r * Math.cos((i * PI) / 22)), R(31 + r * 0.92 * Math.sin((i * PI) / 22)), 2, 2, '#c9a4ff'); }
    px.outlined(() => px.ellipse(37, 31, 22, 20.4, '#5a6478')); px.ellipse(37, 31, 20, 18.4, DARK); px.outlined(() => px.line(56, 31, 107, 31, '#ffffff', 1)); for (const k of [0, 0.6]) coil(37, 31, 18 - k, 0.92, 4); px.line(55, 31, 58, 31, '#d9823f', 1); for (let i = 0; i < 7; i++) { const a = (i * PI * 2) / 7 + 1.1 * f; px.rect(R(37 + 14.6 * Math.cos(a)), R(31 + 13.4 * Math.sin(a)), 2, 2, GOLD1); }
    if (t > 0.1) { const s = f > 0 ? 1 : -1; arrow(86 - 11 * s, 20, s > 0 ? 0 : PI, 10 + 12 * n, GOLD, 2, 7); } px.label('coil', 37, 31); if (t > 0.2) px.label('back and forth', 88, 41); return;
  }
  if (scene === 2) {
    // the pad's coil below, the phone's coil above: each time the field swings, it pushes the power in the phone's coil that way too
    px.rect(0, 0, 107, 61, SKY1); const f = Math.sin(sec * 1.7), n = Math.abs(f), s1 = f > 0 ? 1 : -1, g = E(0.1, 0.3); px.outlined(() => px.ellipse(53, 50, 40, 9, '#5a6478')); px.ellipse(53, 49, 37, 7.4, DARK); for (const k of [0, 0.8]) coil(53, 49, 34 - k, 0.2, 3); px.outlined(() => px.poly([[24, 8], [96, 8], [84, 26], [12, 26]], CASE)); for (const k of [0, 0.8]) coil(54, 17, 29 - k, 0.26, 3);
    for (let i = 0; i < 7; i++) { const u = 53 + (i - 3) * 9.6; for (let v = 28; v < 42; v++) if ((v + (s1 > 0 ? R(sec * 12) : 600 - R(sec * 12))) % 5 < 1 + 3 * n) px.rect(R(u + (i - 3) * 1.2 * Math.sin(((v - 28) / 14) * PI)), v, 2, 1, LINE); }
    for (let i = 0; i < 7; i++) { const a = (i * PI * 2) / 7 + 1.1 * f; coin(53 + 28 * Math.cos(a), 49 + 5.4 * Math.sin(a), 1.4); if (g > 0.9) coin(54 + 24 * Math.cos(a), 17 + 6 * Math.sin(a), 1.4); } for (const [x, y, rx, ry, on] of [[54, 17, 33, 6.4, g > 0.9], [53, 49, 37, 7, true]]) { if (!on || n < 0.2) continue; const a0 = PI * 0.5 - 0.62 * s1, l = 1.24 * s1 * (0.3 + 0.7 * n); px.outlined(() => { for (let q = 0; q <= 1; q += 0.04) px.rect(R(x + rx * Math.cos(a0 + l * q)), R(y + ry * Math.sin(a0 + l * q)), 2, 2, GOLD); const u = x + rx * Math.cos(a0 + l), v = y + ry * Math.sin(a0 + l) + 1; px.poly([[u - 5 * s1, v - 1], [u + 1 * s1, v - 4], [u + 1 * s1, v + 4]], GOLD); }); } px.label('phone', 14, 6); px.label('pad', 9, 39); return;
  }
  if (scene === 3) {
    // inside the phone: what comes in swings up and down, a small chip straightens it, and the battery takes it
    px.rect(0, 0, 107, 61, CASE); px.outlined(() => px.rect(3, 4, 101, 53, '#27324f')); const g = E(0.04, 0.24), h = E(0.36, 0.52); for (let x = 5; x < 5 + 31 * g; x++) { const A = (u) => 11 * Math.min(1, Math.max(0, (33 - u) / 6)), y = 30 + A(x) * Math.sin(x * 0.42 - sec * 5), y1 = 30 + A(x + 1) * Math.sin((x + 1) * 0.42 - sec * 5); px.line(x, R(y), x + 1, R(y1), GOLD, 2); } px.outlined(() => px.rect(40, 20, 18, 21, '#6d7892')); px.rect(43, 23, 12, 15, DARK); for (let i = 0; i < 3; i++) for (const u of [37, 59]) px.rect(u, 22 + i * 7.5, 3, 2, GREY); for (let i = 0; i < 3; i++) px.rect(45 + i * 3, 30, 2, 2, h > 0.3 ? OK : GREY); for (let x = 62; x < 62 + 12 * h; x++) px.rect(x, 29, 1, 3, (x - R(sec * 12) + 400) % 5 < 4 ? GOLD : GOLD1);
    px.outlined(() => { px.rect(75, 14, 25, 34, '#ffffff'); px.rect(83, 10, 9, 4, '#ffffff'); }); const f = R(30 * E(0.42, 0.86)); px.rect(77, 46 - f, 21, f, OK); for (const v of [38, 30, 22]) px.rect(77, v, 21, 1, '#ffffff'); if (g > 0.6) px.label('swings', 21, 50); if (h > 0.6) px.label('steady', 64, 50); return;
  }
  if (scene === 4) {
    // coil over coil it fills; slid off to one side, the pull hardly reaches
    px.rect(0, 0, 53, 61, WALL); px.rect(53, 0, 54, 61, '#e6d8c0'); const go = E(0.3, 0.56); for (const [i, x] of [25, 73].entries()) { const off = i ? 17 * go : 0, X = x + off; px.outlined(() => px.ellipse(x, 32, 16, 16, '#7f8ba0')); coil(x, 37, 9, 1, 3); for (let j = 0; j < 2; j++) for (let k = 0; k < 40; k++) { const a = (k * PI) / 20, r = 17 + ((sec * 4 + j * 4) % 8); if (k % 4 < 3) px.rect(R(x + r * Math.cos(a)), R(32 + r * Math.sin(a)), 1, 1, LINE); } px.outlined(() => px.rect(R(X - 9), 14, 19, 36, CASE)); px.rect(R(X - 7), 17, 15, 30, SCR); px.ellipse(X, 37, 7, 7, CASE); coil(X, 37, 7, 1, 2, '#eaa468'); battery(R(X - 6), 19, 12, 6, 0.3 + (i ? 0.14 * E(0.06, 0.3) : 0.66 * E(0.06, 0.84)), i && go > 0.4 ? NO : OK); }
    px.rect(53, 0, 1, 61, K); if (t > 0.36) tick(45, 9, 1.2); if (t > 0.6) cross(61, 9, 1.2); px.label('lined up', 22, 7); if (t > 0.5) px.label('too far', 84, 7); return;
  }
  // a race: in its case on a round pad, and on a cable; both fill, and the cable is quicker
  px.rect(0, 0, 53, 61, SKY1); px.rect(53, 0, 54, 61, WALL); px.rect(0, 54, 107, 7, WOOD); px.rect(0, 54, 107, 1, WOOD1); const g = E(0.06, 0.84); px.outlined(() => { px.poly([[14, 58], [18, 50], [36, 50], [40, 58]], '#5a6478'); px.ellipse(27, 31, 22, 21, '#5a6478'); }); px.ellipse(27, 31, 20, 19, '#7f8ba0'); for (let j = 0; j < 2; j++) { const r = 12 + ((sec * 4 + j * 5) % 9); for (let k = 0; k < 40; k++) if (k % 4 < 3) px.set(R(27 + r * Math.cos((k * PI) / 20)), R(31 + r * 0.95 * Math.sin((k * PI) / 20)), '#c9a4ff'); }
  px.outlined(() => px.rect(17, 13, 21, 38, ORG)); px.rect(19, 15, 17, 34, CASE); px.rect(20, 17, 15, 30, SCR); px.outlined(() => px.line(0, 57, 14, 57, '#5a6478', 1)); px.outlined(() => px.poly([[66, 58], [71, 42], [90, 42], [95, 58]], '#7f8ba0')); px.outlined(() => px.rect(70, 10, 21, 38, CASE)); px.rect(72, 12, 17, 33, SCR); px.outlined(() => { px.rect(78, 48, 5, 5, '#ffffff'); px.line(80, 53, 80, 57, '#ffffff', 1); px.line(80, 57, 106, 57, '#ffffff', 1); }); for (let i = 0; i < 3; i++) px.set(104 - R((sec * 10 + i * 8) % 24), 57, GOLD2);
  for (const [x, y, f, w] of [[22, 20, 0.5 * g, 11], [74, 15, 0.96 * Math.min(1, g * 1.1), 13]]) { const h = 25, v = R((h - 2) * f); px.outlined(() => { px.rect(x, y, w, h, '#ffffff'); px.rect(x + R(w / 2) - 2, y - 2, 4, 2, '#ffffff'); }); px.rect(x + 1, y + h - 1 - v, w - 2, v, OK); } px.rect(53, 0, 1, 61, K); px.label('in its case', 27, 5); if (g > 0.9) px.label('faster', 80, 5);
}
