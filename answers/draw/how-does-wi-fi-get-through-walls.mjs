// "How does Wi-Fi get through walls?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does Wi-Fi get through walls?', title = 'WI-FI';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Wi-Fi passes through walls because radio waves go through many materials. They arrive weaker, especially through thick or solid walls.',
  'Your router sends Wi-Fi out in every direction, not one device. It is like a lamp shining through frosted glass.',
  'Some energy is lost in the wall as waves pass through. Dry walls let most through, damp brick far less.',
  'Metal is the big blocker, because it reflects and absorbs the waves. Foil-backed walls and steel cabinets can stop them.',
  'Waves bounce off floors and furniture, reaching round corners. That is why signals vary in stronger and weaker spots.',
  'Each wall takes a bite, and distance spreads it thin. A bedroom two rooms away often gets a faint remainder.',
  'So put the router somewhere open, central and up off the floor. Fewer walls between means a stronger signal.'
];
export const seconds = [8.5, 7.4, 6.5, 6.7, 6.7, 7.4, 6.6];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const WALL = '#f3e6c8', FLOOR = '#c98d52', FLOOR1 = '#e3ad70', CUT = '#8a7a70', CUT1 = '#a8988c', BRICK = '#c4614a', BRICK1 = '#dd8a70', MORT = '#e9d3c0', WOOD = '#c49a62';
  const W = '#0f9a58', W1 = '#4cc98a', BOX = '#ffffff', BOX1 = '#cfd8e4', BOX2 = '#8e9bb0', DARK = '#3a4152', SCR = '#22304f', OFF = '#5d6b88', ON = '#4fe08c', RED = '#e0443f', DROP = '#3f8fd0', DROP1 = '#bfe6fb';
  const ST = '#aab5c2', ST1 = '#e3e9f0', ST2 = '#76838f', LAMP = '#ffd23e', SOFA = '#7a5fc4', SOFA1 = '#a08be0', BED = '#4f8fd0', BED1 = '#9cc6ee', GREEN = '#5fae5c', GREEN1 = '#8fd07f', SKY = '#bfe3f5';

  const rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  /** A phone whose screen shows how strong the signal is, out of four. */
  function phone(x, y, bars, k = 1) { const w = R(13 * k), h = R(20 * k), n = Math.round(bars); x = R(x - w / 2); y = R(y - h / 2); px.outlined(() => px.rect(x, y, w, h, DARK)); px.rect(x + 1, y + 1, w - 2, h - 3, SCR); for (let i = 0; i < 4; i++) { const g = k > 0.8 ? 3 : 2, b = R((3 + i * 3) * k), u = x + R(w / 2 - 2 * g + 0.5) + i * g; px.rect(u, y + h - 4 - b, g - 1, b, i < n ? ON : OFF); } }
  /** A shelf on the wall, its top at y, on one bracket. */
  function ledge(x, y, w) { px.outlined(() => { px.rect(R(x - w / 2), y, w, 2, WOOD); px.poly([[x - 3, y + 2], [x + 3, y + 2], [x, y + 6]], BOX2); }); }
  function table(x, y, w, foot = 55) { px.outlined(() => { px.rect(R(x - w / 2), y, w, 3, WOOD); px.rect(R(x - w / 2) + 2, y + 3, 3, foot - y - 3, WOOD); px.rect(R(x + w / 2) - 5, y + 3, 3, foot - y - 3, WOOD); }); }
  /** The box that sends it, with its feet on y. */
  function router(x, y, k = 1) { px.outlined(() => { for (const e of [-1, 1]) px.poly([[x + e * 5 * k - 1, y - 5 * k], [x + e * 5 * k + 1, y - 5 * k], [x + e * 7 * k + 1, y - 14 * k], [x + e * 7 * k - 1, y - 14 * k]], BOX2); px.rect(R(x - 8 * k), R(y - 6 * k), R(16 * k), R(6 * k), BOX); }); px.rect(R(x - 8 * k), R(y - 2), R(16 * k), 2, BOX1); for (let i = 0; i < 3; i++) px.rect(R(x - 5 * k + i * 3), R(y - 4 * k), 2, 1, W); }
  /** Rings of signal going out from x, y. power(X, Y) from 0 to 1 says how much is left there: a thick line, a thin one, a dotted one, none. */
  function waves(x, y, r0, r1, a0, a1, power, gap = 9, speed = 11) { for (let r = r0 + ((sec * speed) % gap); r < r1; r += gap) { const n = Math.ceil((a1 - a0) * r * 1.3); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, X = x + r * Math.cos(a), Y = y + r * Math.sin(a), p = power(X, Y); if (p <= 0.06) continue; if (p > 0.6) px.rect(R(X), R(Y), 2, 2, W); else if (p > 0.3) px.rect(R(X), R(Y), 1, 1, W); else if (Math.floor(a * r / 3) % 2 === 0) px.rect(R(X), R(Y), 1, 1, W); } } }
  function bricks(x, y, w, h, C = [BRICK, BRICK1, MORT]) { px.outlined(() => px.rect(x, y, w, h, C[2])); for (let r = 0; r * 5 < h; r++) for (let c = -1; c * 9 < w; c++) { const u = x + c * 9 + (r % 2 ? 4 : 0), a = Math.max(x, u), b = Math.min(x + w, u + 8), v = y + r * 5; if (b > a && v + 4 <= y + h) { px.rect(a, v, b - a, 4, C[0]); px.rect(a, v, b - a, 1, C[1]); } } }
  function drops(x, y) { for (let i = 0; i < 6; i++) { const X = x + 5 + (i % 3) * 11 + (i > 2 ? 3 : 0), Y = y + (i > 2 ? 22 : 3) + (i % 2) * 2; px.outlined(() => { px.ellipse(X, Y + 1, 1.4, 1.4, DROP); px.set(R(X), R(Y) - 1, DROP); }); px.set(R(X), R(Y), DROP1); } }

  if (scene === 0) {
    // strong before the wall, weak after it, and still there
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 51, 107, 10, FLOOR); px.rect(0, 51, 107, 1, FLOOR1); const out = 12 + 96 * E(0.02, 0.4); waves(20, 34, 10, out, -1.1, 1.0, (X, Y) => (Y > 50 ? 0 : X < 50 ? 1 : X < 62 ? 0 : 0.45)); bricks(50, 14, 12, 39); px.rect(48, 52, 16, 3, FLOOR); table(20, 44, 24); router(20, 43, 1); table(90, 44, 24); phone(90, 33, 2 * E(0.38, 0.56), 1); if (t > 0.2) px.label('strong', 33, 22); if (t > 0.45) px.label('weak', 73, 23); px.rect(0, 0, 107, 17, '#1f5d52'); return;
  }
  if (scene === 1) {
    // out every way at once, to all of them; as a lamp behind frosted glass lights the whole pane
    px.rect(0, 0, 65, 61, WALL); px.rect(0, 52, 65, 9, FLOOR); px.rect(0, 52, 65, 1, FLOOR1); const out = 9 + 46 * E(0.02, 0.3), got = E(0.3, 0.4); waves(32, 30, 13, out, 0, 2 * PI, (X, Y) => (X > 63 || Y > 51 ? 0 : 1)); px.outlined(() => px.rect(1, 3, 21, 13, DARK)); px.rect(2, 4, 19, 11, got > 0.5 ? '#6fb7e8' : SCR); if (got > 0.5) { px.ellipse(8, 9, 2, 2, LAMP); px.rect(2, 12, 19, 3, GREEN); } table(32, 42, 22); router(32, 41, 0.9); ledge(8, 45, 14); phone(8, 37, 4 * got, 0.7); ledge(55, 19, 14); phone(55, 11, 4 * got, 0.7); px.outlined(() => { px.rect(49, 42, 13, 8, DARK); px.poly([[47, 51], [64, 51], [64, 53], [47, 53]], ST); }); px.rect(50, 43, 11, 6, got > 0.5 ? '#8fd0f4' : SCR); if (got > 0.5) { px.rect(52, 45, 7, 1, '#ffffff'); px.rect(52, 47, 4, 1, '#ffffff'); }
    px.rect(65, 0, 42, 61, '#33405f'); px.rect(65, 52, 42, 9, '#232c46'); const g = E(0.42, 0.62), cx = 75, cy = 28, GLOW = ['#fff3b8', '#f4dc8e', '#d9c07a', '#a99c74', '#747571', '#4d5768']; for (let y = 0; y < 52; y++) for (let x = 66; x < 107; x++) { const far = x > 92, d = (far ? 0.62 + Math.hypot((x - 92) / 26, (y - cy) / 40) * 1.5 : Math.hypot((x - cx) / 24, (y - cy) / 30) * 1.25) + 0.07 * (((x * 7 + y * 13) % 5) / 4), n = Math.floor((d / Math.max(0.05, g)) * 4.2); if (n < 6) px.set(x, y, GLOW[n]); }
    px.outlined(() => { px.rect(74, 36, 2, 14, '#a9a4aa'); px.rect(70, 50, 10, 2, '#a9a4aa'); px.poly([[72, 24], [78, 24], [82, 36], [68, 36]], g > 0.4 ? '#fffbe0' : '#6f7b9a'); }); px.outlined(() => px.poly([[87, 9], [94, 4], [94, 57], [87, 52]], g > 0.4 ? '#f1ead0' : '#c4d6e6')); for (let y = 6; y < 56; y++) for (let x = 87; x < 95; x++) if (rnd(x * 3 + y * 17) > 0.72 && px.get(x, y) !== K) px.set(x, y, '#ffffff'); px.rect(65, 0, 1, 61, K); px.label('frosted glass', 86, 55); return;
  }
  if (scene === 2) {
    // one wave through two walls: a dry one takes a little, a damp one takes nearly all
    px.rect(0, 0, 107, 61, SKY); px.rect(0, 30, 107, 1, K); const run = (y, w, left, front) => { let last = null; for (let x = 0; x < Math.min(107, front); x++) { const f = Math.min(1, Math.max(0, (x - 36) / w)), A = 9.5 * (1 - (1 - left) * f), v = R(y + A * Math.sin(x * 0.42 - sec * 5)); const lo = last === null ? v : Math.min(v, last), hi = last === null ? v : Math.max(v, last); px.rect(x, lo - 1, 1, hi - lo + 3, K); px.rect(x, lo, 1, hi - lo + 1, left < 0.4 && f >= 1 ? W1 : W); last = v; } };
    px.rect(0, 31, 107, 30, '#a9bccb'); bricks(36, -5, 34, 34, ['#e0b08a', '#f0cdaa', '#f6ead8']); run(14.5, 34, 0.74, E(0.02, 0.36) * 112); bricks(36, 32, 34, 33, ['#8f4334', '#a85a48', '#b89a88']); run(46, 34, 0.14, E(0.4, 0.78) * 112); drops(36, 33); px.label('dry', 90, 24); px.label('damp', 90, 36); return;
  }
  if (scene === 3) {
    // foil in a wall, a steel cupboard: it comes back off both, and the phone behind has nothing
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 30, 107, 1, K); px.rect(0, 53, 107, 8, FLOOR); px.rect(0, 53, 107, 1, FLOOR1); const hit = (y, x1, a, b) => { const g = E(a, b); for (let i = 0; i < 5; i++) { const f = (i / 5 + sec * 0.22) % 1; if (f > g) continue; const there = f < 0.5, d = there ? f * 2 : 2 - f * 2, x = 24 + (x1 - 30) * d, v = y + (there ? -5 : 6), n = there ? 6 : 5; for (let q = -n; q <= n; q++) { const u = (there ? 1 : -1) * (3 - (q * q) / 11); px.rect(R(x + u), R(v + q * 0.9), 2, 1, there ? W : W1); } } };
    bricks(58, -5, 12, 34); px.outlined(() => px.rect(54, -3, 3, 32, ST1)); for (let y = 0; y < 29; y++) for (let x = 54; x < 57; x++) px.set(x, y, (y + 2 * (x - 54)) % 12 < 3 ? '#ffffff' : (y + 2 * (x - 54)) % 12 < 8 ? ST1 : ST); ledge(11, 20, 18); router(11, 19, 0.8); hit(15, 54, 0.02, 0.3); ledge(89, 25, 18); phone(89, 14, 0, 1); px.label('foil', 47, 24); px.rect(0, 30, 107, 1, K);
    px.outlined(() => px.rect(48, 33, 24, 23, ST)); px.rect(48, 33, 24, 2, ST1); for (const y of [35, 42, 49]) { px.outlined(() => px.rect(50, y, 20, 5, ST1), ST2); px.rect(57, y + 2, 6, 1, ST2); } px.rect(48, 33, 2, 23, ST1); table(11, 49, 18, 57); router(11, 48, 0.8); hit(43, 48, 0.3, 0.56); table(89, 51, 18, 57); phone(89, 42, 0, 0.8); px.label('steel', 38, 55); for (const y of [15, 43]) { const on = E(y < 30 ? 0.24 : 0.5, y < 30 ? 0.36 : 0.62); if (on > 0.5) px.outlined(() => { px.line(98, y - 3, 103, y + 2, RED, 2); px.line(103, y - 3, 98, y + 2, RED, 2); }); } return;
  }
  if (scene === 4) {
    // a wall in the way: the straight road is shut, so it goes down through the doorway, off the floor, and up to the phone
    px.rect(0, 0, 107, 61, WALL); px.rect(58, 0, 49, 52, '#e8dff2'); px.rect(0, 52, 107, 9, FLOOR); px.rect(0, 52, 107, 1, FLOOR1); px.outlined(() => px.rect(50, -3, 8, 30, CUT)); px.rect(51, 0, 2, 26, CUT1); px.rect(50, 27, 8, 25, '#d8c7a6'); px.outlined(() => { px.rect(47, 25, 14, 2, WOOD); px.rect(48, 27, 2, 25, WOOD); px.rect(58, 27, 2, 25, WOOD); });
    sofa(5, 47); px.outlined(() => { px.rect(94, 46, 8, 8, WOOD); px.ellipse(98, 38, 6, 7, GREEN); }); px.ellipse(96, 36, 3, 4, GREEN1);
    const S = [24, 17], B = [54, 50], Q = [89, 17], g = E(0.04, 0.46), L = Math.hypot(30, 33); for (let i = 0; i < 9; i++) { const f = (i / 9 + sec * 0.15) % 1; if (f > g) continue; const d = f * 2 * L, down = d < L, A = down ? S : B, Z = down ? B : Q, q = (down ? d : d - L) / L, x = A[0] + (Z[0] - A[0]) * q, y = A[1] + (Z[1] - A[1]) * q, a = Math.atan2(Z[1] - A[1], Z[0] - A[0]), h = down ? 5 : 4.4; for (let r = -h; r <= h; r += 0.5) { const u = 2 - (r * r) / 8, X = x + u * Math.cos(a) - r * Math.sin(a), Y = y + u * Math.sin(a) + r * Math.cos(a); if (Y < 51 && !(Y < 28 && X > 48 && X < 59)) px.rect(R(X), R(Y), down ? 2 : 1, down ? 2 : 1, W); } }
    if (g > 0.5) { const b = 1 + 0.5 * Math.sin(sec * 5); for (const e of [-1, 0, 1]) px.line(R(54 + e * 6), 50 - (e ? 2 : 4), R(54 + e * (8 + b)), R(50 - (e ? 4 : 6) - b), LAMP); px.label('bounce', 54, 56 - 1); } px.label('doorway', 54, 8); ledge(16, 21, 22); router(16, 20, 0.9); ledge(95, 21, 16); phone(95, 12, 3 * E(0.4, 0.52), 0.8); ledge(75, 21, 14); phone(75, 13, E(0.6, 0.7), 0.7); return;
  }
  function sofa(x, y) { px.outlined(() => { px.rect(x + 3, y - 9, 19, 10, SOFA1); px.rect(x, y - 5, 4, 12, SOFA); px.rect(x + 21, y - 5, 4, 12, SOFA); px.rect(x + 4, y, 17, 6, SOFA); }); px.rect(x + 12, y - 8, 1, 8, SOFA); px.rect(x + 12, y, 1, 5, SOFA1); }
  function bed() { px.outlined(() => { px.rect(76, 45, 30, 7, BED); px.rect(76, 42, 9, 4, '#ffffff'); px.rect(74, 38, 3, 17, WOOD); }); px.rect(85, 45, 21, 2, BED1); }
  // a house cut open from the front, three rooms in a row, for the last two
  const COL = ['#f6e3c0', '#dcebf5', '#e8dff2'], X = [2, 38, 73]; for (let i = 0; i < 3; i++) px.rect(X[i], 0, 36, 61, COL[i]); px.rect(0, 52, 107, 9, FLOOR); px.rect(0, 52, 107, 1, FLOOR1);
  const moved = scene === 6 && t > 0.3 ? 1 : 0, rx = scene === 6 ? 11 + 42.5 * moved : 18, ry = scene === 6 ? 51 - 24 * moved : 40, through = (x) => [36, 71].filter((w) => (rx < w && x > w + 2) || (rx > w + 2 && x < w)).length, left = (x, y) => Math.max(0.2, 1.12 - 0.42 * through(x) - Math.hypot(x - rx, y - ry) * 0.0055);
  if (scene === 5) { table(18, 41, 22); 
    waves(rx, ry - 6, 11, 11 + 96 * E(0.02, 0.44), -PI, 0.5, (x, y) => (y > 51 || y < 0 || (Math.abs(x - 37) < 2) || Math.abs(x - 72) < 2 ? 0 : left(x, y))); sofa(42, 47); bed(); for (const x of [35, 70]) { px.outlined(() => px.rect(x, -3, 4, 58, CUT)); px.rect(x, 0, 1, 52, CUT1); } router(18, 40, 0.9); for (const [i, x, y] of [[0, 25, 11], [1, 54, 11], [2, 90, 11]]) { ledge(x, y + 9, 16); phone(x, y, [4, 2, 1][i] * E(0.1 + 0.16 * i, 0.22 + 0.16 * i), 0.8); } if (t > 0.25) px.label('strong', 18, 55); if (t > 0.6) px.label('faint', 90, 34); return; }
  // on the floor in a corner; then up on a shelf in the middle, and every room has more
   
  waves(rx, ry - 6, 16, moved > 0 && moved < 1 ? 9 : moved ? 16 + 54 * E(0.32, 0.6) : 80, 0, 2 * PI, (x, y) => (y > 51 || y < 0 || (Math.abs(x - 37) < 2) || Math.abs(x - 72) < 2 ? 0 : moved ? left(x, y) : left(x, y) - (y < 40 && x < 35 ? 0.2 : 0.1))); bed(); for (const x of [35, 70]) { px.outlined(() => px.rect(x, -3, 4, 58, CUT)); px.rect(x, 0, 1, 52, CUT1); }
  ledge(53.5, 28, 20); router(rx, ry, 0.86); const b = E(0.5, 0.7); ledge(20, 21, 16); phone(20, 12, 3 + 0.4 * b, 0.8); table(54, 50, 14, 56); phone(54, 43, 2 + 2 * b, 0.62); ledge(92, 21, 16); phone(92, 12, 1 + 2 * b, 0.8); if (moved < 0.1) px.label('low corner', 24, 55); if (b > 0.5) px.label('high middle', 54, 6);
}
