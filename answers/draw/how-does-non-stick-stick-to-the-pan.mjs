// "How does non-stick stick to the pan?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does non-stick stick to the pan?', title = 'NON-STICK';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'It sticks because the pan underneath is rough. Tiny pits in the metal give the coating something to grip.',
  'Food slips off because the top coat is very slippery. The egg hardly clings to it at all.',
  'First the pan is blasted until its surface feels gritty. That roughness gives the coating its grip.',
  'A sticky primer goes into those pits and bakes hard. It holds like mud pressed into a boot tread.',
  'More coats are sprayed on and heated until they melt together. Primer and top layers become one skin, locked into the pits.',
  'Scratching breaks that skin, even if cooking seems fine. Once flakes lift, food catches there instead.',
  'So use gentle utensils and wash the pan kindly. Then eggs keep sliding out, just as they should.'
];
export const seconds = [5.8, 5.1, 6, 5.8, 8.2, 7, 6.2];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI, C = Math.cos, S = Math.sin;
  /** Points turned by a, made k times as big and put at x, y. */
  const at = (x, y, k, a, L) => L.map(([u, v]) => [x + k * (u * C(a) - v * S(a)), y + k * (u * S(a) + v * C(a))]);
  /** The points of an oval, to turn as anything else. */
  const oval = (u, v, a, b, n = 22) => Array.from({ length: n }, (_, i) => [u + a * C((i * 2 * PI) / n), v + b * S((i * 2 * PI) / n)]);
  const rnd = (i) => { const h = S(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  /** A round glass that makes what is under it big: shows() draws it, and only the round of it is kept. */
  function lens(x, y, r, shows, a = 0.85) { const old = []; px.outlined(() => px.line(R(x + (r + 2) * C(a)), R(y + (r + 2) * S(a)), R(x + (r + 13) * C(a)), R(y + (r + 13) * S(a)), WOOD, 3)); px.outlined(() => px.ellipse(x, y, r + 2, r + 2, STEEL)); for (let v = 0; v < 61; v++) for (let u = 0; u < 107; u++) if ((u - x) ** 2 + (v - y) ** 2 > r * r) old.push([u, v, px.get(u, v)]); shows(); for (const [u, v, c] of old) if (c) px.set(u, v, c); }
  /** A hand closed round something, its fingers to us: x, y its middle, a the way its arm goes, sl the sleeve. */
  function fist(x, y, k, a, sk, sk2, sl) { px.outlined(() => { px.poly(at(x, y, k, a, [[5, -3], [26, -4.4], [52, -5], [52, 5], [26, 4.4], [5, 3]]), sl); px.poly(at(x, y, k, a, [[-4, -4], [4, -4.4], [7, -3], [7, 3], [4, 4.4], [-4, 4]]), sk); }); for (const v of [-2, 0, 2]) { const [p, q] = at(x, y, k, a, [[-4, v], [0.6, v]]); px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), sk2); } }
  /** A face from the front: o has sk, sk2, hair, hair1, top; long hair; look, how far the eyes go to the side; shut, from 0 to 1; mouth smile, open or flat; glad cheeks. */
  /** A head from the side, looking the way d goes (1 right, -1 left), tipped by a: o as for a face. */
  /** A smell: a thin line that sways as it goes, h high from x, y, leaning by lean as it rises. */
  /** A smell as a ribbon: from x0, y0 to x1, y1, bowed upward by bend, f of its way along; it sways as it goes. */
  /** A small round speck, its middle on a cell so that it stays round. */
  /** A number in cells, each figure 3 by 5, its left top corner at x, y. */
  /** Sound going out from x, y the way a goes: n curved lines, the first r away. */
  /** A thin line from a word to the thing it names. */
  /** Draws something and keeps only the part of it where keeps(u, v) is true. */
  const WALL = '#e8dfce', WALL1 = '#f3ecdf', TAB = '#c98d52', TAB1 = '#e3ad70', STEEL = '#aab5c2', ST1 = '#e3e9f0', ST2 = '#7d8a99', COAT = '#3a3f52', CO1 = '#5c6480', CO2 = '#2a2d3c', PRI = '#e08a3c', PRI1 = '#f5b36c', WHITE = '#ffffff', EGG = '#fdf8ea', EGG2 = '#dcd3b8', YOLK = '#ffb52e', YOLK1 = '#ffe08a', WOOD = '#b87a42', WOOD1 = '#d9a064', GRIT = '#d9a441', HOT = '#ff6a3c', HOT1 = '#ffc24d', SK = '#8d5a3a', SK2 = '#6b4029', SK3 = '#e8b48c', SK4 = '#c48a62', SLEEVE = '#3f9482', SLEEVE2 = '#c4503f', BLUE = '#5fa8d8', BLUE1 = '#c4e6f8', PLATE = '#f4f8fc', PLATE2 = '#b8c6d6', MUD = '#7a5233', MUD1 = '#99693f';

  /** A fried egg lying on something seen from a little above, turned by a. */
  function egg(x, y, k, a = 0) { px.outlined(() => { px.poly(at(x, y, k, a, oval(0, 0, 12, 4.4)), EGG); px.poly(at(x, y, k, a, oval(-6, 1.4, 6, 3.4)), EGG); px.poly(at(x, y, k, a, oval(7, -1, 6.4, 3.4)), EGG); }, '#a99f84'); px.outlined(() => px.poly(at(x, y, k, a, oval(0.6, -1.4, 4.8, 3.2)), YOLK), '#d98a1c'); px.poly(at(x, y, k, a, oval(-1, -2.6, 1.8, 1)), YOLK1); }
  /** The frying pan, seen from a little above: x, y the middle of its rim, a its tilt, its handle to the right. */
  function pan(x, y, k, a = 0) { px.outlined(() => { px.poly(at(x, y, k, a, [[24, -1.6], [58, -7], [60, -3], [26, 4]]), CO2); px.poly(at(x, y, k, a, [[-27, 0], [-20, 11], [-14, 12.6], [14, 12.6], [20, 11], [27, 0]]), STEEL); px.poly(at(x, y, k, a, oval(0, 0, 27, 7.6)), ST1); }); px.poly(at(x, y, k, a, [[-18, 9.6], [18, 9.6], [14, 12], [-14, 12]]), ST2); px.poly(at(x, y, k, a, oval(0, 0.5, 24.6, 6.2)), COAT); px.poly(at(x, y, k, a, oval(1, 2, 19, 4)), CO1); px.poly(at(x, y, k, a, oval(1.6, 2.5, 18, 3.6)), COAT); const [p, q] = at(x, y, k, a, [[30, -1.2], [56, -5.4]]); px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), CO1); }
  /** The top of rough metal cut through: how high it stands at column x, in pits amp deep. */
  const rough = (x, amp, w = 1) => amp * (0.5 + 0.5 * S(x * 0.95 * w + 1.5 * S(x * 0.41 * w + 1)));
  function table(y) { px.rect(0, 0, 107, 61, WALL); for (let x = 6; x < 107; x += 16) px.rect(x, 0, 1, y, WALL1); px.rect(0, y, 107, 61 - y, TAB); px.rect(0, y, 107, 1, TAB1); }

  /** Heat coming down from y: short straight arrows of one colour. */
  function heat(xs, y, n) { for (const x of xs) { const v = y + R(1.4 * (0.5 + 0.5 * S(sec * 2.4 + x))); px.rect(x, v, 1, n - 3, HOT); px.rect(x - 2, v + n - 3, 5, 1, HOT); px.rect(x - 1, v + n - 2, 3, 1, HOT); px.set(x, v + n - 1, HOT); } }
  /** Metal very close, its pits wider at the bottom than at the top, so that what sets in them cannot come out. */
  const PITS = [[-3, 26], [4, 26], [2, 34], [6, 40], [13, 39], [15, 33], [11, 27], [19, 24], [23, 26], [20, 36], [25, 44], [32, 42], [34, 35], [30, 27], [37, 25], [42, 27], [41, 36], [47, 39], [53, 35], [50, 26], [58, 24], [64, 27], [61, 37], [67, 44], [75, 42], [76, 34], [71, 26], [80, 25], [84, 27], [83, 35], [88, 40], [95, 37], [95, 31], [91, 26], [99, 24], [112, 26]];
  function metal(dy = 0) { px.outlined(() => px.poly([...PITS.map(([x, y]) => [x, y + dy]), [112, 70], [-3, 70]], STEEL)); for (let i = 0; i < 26; i++) { const x = (i * 37) % 107, y = 47 + dy + (i * 13) % 14; px.rect(x, y, 3, 1, i % 2 ? ST1 : ST2); } }

  if (scene === 0) {
    // the pan and its egg; in the round glass the dark coat runs down into the pits of the metal
    table(52); pan(37, 33, 0.98); egg(29, 33, 0.95); const f = E(0.04, 0.6);
    lens(72, 42, 16, () => { px.rect(54, 17, 40, 44, WALL1); for (let x = 54; x < 92; x++) { const top = 39 + R(rough(x, 9, 0.62)); px.rect(x, 31, 1, top - 31, WALL1); const fill = 31 - 2 * f; px.rect(x, R(fill), 1, 39 - R(fill), COAT); px.rect(x, 39, 1, Math.max(0, R((top - 39) * Math.min(1, f * 1.3))), COAT); px.set(x, R(fill), CO1); px.rect(x, top, 1, 61 - top, STEEL); px.set(x, top, ST1); } for (let i = 0; i < 9; i++) px.rect(56 + ((i * 17) % 34), 51 + (i * 5) % 7, 3, 1, ST2); }, 0.3);
    px.rect(0, 0, 107, 17, '#3d4a6b'); return;
  }
  if (scene === 1) {
    // the pan is tipped and the egg slides out of it on to a plate
    table(54); const f = E(0.2, 0.62), a = -0.42 * E(0.02, 0.26), g = E(0.5, 0.78), X = 60, Y = 24;
    px.outlined(() => { px.poly(oval(20, 52, 21, 4.6), PLATE); px.rect(12, 55, 17, 2, PLATE2); }); px.poly(oval(20, 51.6, 14, 2.6), PLATE2); px.poly(oval(20, 52, 13, 2), PLATE);
    fist(...at(X, Y, 1, a, [[45, -4.6]])[0], 1, a - 0.1, SK, SK2, SLEEVE); pan(X, Y, 1, a); fist(...at(X, Y, 1, a, [[45, -4.6]])[0], 0.9, a + 1.2, SK, SK2, SLEEVE);
    const [u, v] = at(X, Y, 1, a, [[2 - 27 * f, 1]])[0], ex = u + (20 - u) * g, ey = v + (50 - v) * g * g; egg(ex, ey, 1.05, g < 1 ? a * (1 - g) : 0); if (t > 0.3) px.label('slippery', 66, 53); return;
  }
  if (scene === 2) {
    // the pan cut through: a jet of grit goes along its floor, and leaves it all pits
    px.rect(0, 0, 107, 61, '#cfd8e2'); for (let y = 8; y < 61; y += 12) px.rect(0, y, 107, 1, '#dde4ec'); const f = E(0.08, 0.78), X = 20 + 54 * f, top = 41;
    px.outlined(() => { px.poly([[86, 24], [110, 17], [110, 25], [87, 31]], CO2); px.poly([[2, 21], [7, 20], [14, top], [79, top], [86, 20], [91, 21], [84, 53], [80, 56], [13, 56], [9, 53]], STEEL); }); px.rect(14, 53, 66, 2, ST2); for (let x = 14; x < 80; x++) { const done = x < X - 1 && (x > 17 || f > 0.02); if (done) { const d = R(rough(x, 4.4, 1.15)); px.rect(x, top - 1, 1, d + 1, '#cfd8e2'); px.set(x, top + d, K); px.set(x, top + d + 1, ST1); } else px.rect(x, top, 1, 1, WHITE); }
    px.poly([[X - 1.4, 21], [X + 1.4, 21], [X + 4, top], [X - 4, top]], '#f3dfae'); for (let i = 0; i < 26; i++) { const q = (i * 0.618 + sec * 4) % 1, w = (rnd(i) - 0.5) * (2 + 6 * q); px.rect(R(X + w), R(21 + (top - 25) * q), 1, 4, i % 3 ? GRIT : '#a87420'); } for (let i = 0; i < 18; i++) { const q = (i * 0.37 + sec * 2.6) % 1, e = i % 2 ? 1 : -1, u = X + e * (4 + 19 * q); if (u > 17 && u < 80) px.rect(R(u), R(top - 2 - 26 * q * (1 - 0.6 * q) * (0.5 + rnd(i))), 2, 1, i % 3 ? GRIT : '#a87420'); }
    px.outlined(() => { for (let q = 0; q <= 1; q += 0.04) px.ellipse(X + 9 + 26 * q, 3 - 7 * q + 5 * S(q * PI), 2.4, 2.4, '#4a5268'); }); px.outlined(() => { px.poly([[X - 5, -2], [X + 9, -2], [X + 9, 6], [X + 4, 9], [X - 5, 9]], STEEL); px.poly([[X - 3, 9], [X + 3, 9], [X + 2, 20], [X - 2, 20]], CO2); }); px.rect(R(X - 4), 0, 1, 7, WHITE); px.outlined(() => px.poly([[X + 5, 6], [X + 11, 4], [X + 15, 17], [X + 10, 19]], SLEEVE2)); fist(X + 11, 12, 1, -0.24, SK, SK2, SLEEVE);
    if (t > 0.25) px.label('gritty', 47, 50); return;
  }
  if (scene === 3) {
    // very close: the orange primer runs into the pits and is baked hard; beside it a boot comes up out of the mud with its tread full
    px.rect(0, 0, 107, 61, '#dfe5ec'); const f = E(0.04, 0.4), hot = E(0.36, 0.5), b = E(0.5, 0.68), shk = t > 0.7 && t < 0.98 ? 1.6 * S(sec * 14) : 0, wide = 56; px.rect(0, 0, wide, 61, '#f0e4d2');
    { const low = 45 - 25 * f; if (f > 0) { px.rect(0, R(low), wide, 60, PRI); } if (f > 0 && f < 1) for (let i = 0; i < 7; i++) { const q = (i * 0.37 + sec * 1.2) % 1; px.outlined(() => px.ellipse(5 + i * 8, -2 + (low + 2) * q, 1.4, 2, PRI1), PRI); } px.rect(0, R(low), wide, 1, PRI1); }
    metal(0); if (f > 0) for (let y = R(45 - 25 * f); y < 46; y++) for (let x = 0; x < wide; x++) if (px.get(x, y) === '#f0e4d2') px.set(x, y, PRI); if (hot > 0) heat([5, 14, 23, 32, 41, 50], 7, 8);
    if (hot > 0) { px.rect(0, 0, wide, 4, HOT); px.rect(0, 1, wide, 1, HOT1); } if (t > 0.42) px.label('baked hard', 28, 55);
    px.rect(wide, 0, 51, 61, '#cfe6f2'); px.rect(wide, 53, 51, 8, MUD); px.rect(wide, 53, 51, 1, MUD1); if (b > 0.1) for (let i = 0; i < 6; i++) px.rect(61 + i * 8, 53, 3, 3, '#5a3a22'); { const y = 52 - 21 * b, x = R(62 + shk); px.outlined(() => { px.poly([[x + 4, -4], [x + 20, -4], [x + 21, y - 21], [x + 35, y - 15], [x + 40, y - 9], [x + 40, y - 4], [x, y - 4], [x + 2, y - 22]], WOOD); px.rect(x - 1, R(y - 5), 43, 3, CO2); for (let i = 0; i < 6; i++) px.rect(x - 1 + i * 8, R(y - 3), 3, 5, CO2); }); px.poly([[x + 5, 0], [x + 9, 0], [x + 7, y - 20], [x + 4, y - 20]], WOOD1); for (let i = 0; i < 4; i++) px.rect(x + 15 + i * 3, R(y - 24 + i * 2.2), 5, 1, '#fff2cf'); { for (let i = 0; i < 5; i++) { const n = R(4 * b); px.outlined(() => px.rect(x + 2 + i * 8, R(y - 2), 5, 5 + n, MUD), '#4f3320'); px.rect(x + 3 + i * 8, R(y), 2, 1, MUD1); } if (shk) for (const [u, v, w] of [[59, 26, 58], [59, 34, 58], [105, 26, 106], [105, 34, 106]]) px.line(u, v, w, v + (v > 30 ? 3 : -3), '#e08a1c', 2); } } px.rect(wide, 0, 1, 61, K); return;
  }
  if (scene === 4) {
    // two more coats are sprayed over it, the heat comes on, and all of it runs together into one dark skin, right down into the pits
    px.rect(0, 0, 107, 61, '#f0e4d2'); const p1 = E(0.03, 0.22), p2 = E(0.24, 0.42), hot = E(0.44, 0.52), m = E(0.5, 0.8), A = '#5b86b8', B = '#8a6cb8', base = 27; px.rect(0, base, 107, 24, PRI); metal(5); const X = p1 < 1 ? 107 * p1 : 107 * (1 - p2);
    for (let x = 0; x < 107; x++) { if (x < 107 * p1) px.rect(x, base - 4, 1, 5, A); if (p2 > 0 && x >= 107 * (1 - p2) - 0.5) px.rect(x, base - 9, 1, 5, B); } if (m > 0) for (let x = 0; x < 107; x++) { const low = base - 9 + 34 * m; for (let y = base - 9; y < low; y++) { const c = px.get(x, y); if (c === A || c === B) px.set(x, y, COAT); else if (c === PRI) { const d = y - base + 1.5 * S(x * 0.7); px.set(x, y, d < 1 ? COAT : d < 7 && rnd(x * 7 + y * 13) > (d - 1) / 7 ? COAT : '#a85f2a'); } } px.set(x, base - 9, CO1); }
    if (p2 < 1) { for (let i = 0; i < 24; i++) { const q = (i * 0.618 + sec * 2) % 1; px.rect(R(X + (rnd(i) - 0.5) * 20 * q), R(12 + (p1 < 1 ? 11 : 6) * q), 1, 1, p1 < 1 ? A : B); } px.outlined(() => { px.rect(R(X - 7), 0, 14, 7, p1 < 1 ? A : B); px.poly([[X - 5, 7], [X + 5, 7], [X + 2, 12], [X - 2, 12]], STEEL); }); px.rect(R(X - 6), 1, 12, 1, WHITE); }
    if (hot > 0) { px.outlined(() => px.rect(4, 1, 99, 3, hot > 0.6 ? HOT : ST2)); if (hot > 0.6) { px.rect(6, 2, 95, 1, HOT1); heat([9, 20, 31, 42, 53, 64, 75, 86, 97], 5, 6); } } if (m > 0.6) px.label('one skin', 53, 24); return;
  }
  if (scene === 5) {
    // a steel fork tears the skin down to the bare metal, and the next egg is caught by the flakes
    px.rect(0, 0, 107, 61, WALL); const f = E(0.06, 0.38), X = 26 + 32 * f, top = 38, lay = E(0.5, 0.6), up = E(0.68, 0.88); px.outlined(() => px.rect(-2, top, 111, 30, COAT)); px.rect(0, top, 107, 1, CO1); for (let x = 0; x < 107; x++) { const d = top + 8 + R(rough(x, 5, 0.6)); px.rect(x, d, 1, 61 - d, STEEL); px.set(x, d, ST1); }
    if (f > 0) { for (let x = 26; x < X; x++) { const d = top + 8 + R(rough(x, 5, 0.6)); px.rect(x, top - 1, 1, d - top + 1, WALL); px.set(x, d, K); if (rnd(x) > 0.75) px.rect(x, d - 1, 1, 1, COAT); } px.outlined(() => px.poly([[27, top + 2], [26, top - 1], [17, top - 7], [16, top - 5], [24, top + 1]], COAT)); if (f > 0.9) px.outlined(() => px.poly([[58, top + 2], [59, top - 1], [68, top - 7], [69, top - 5], [61, top + 1]], COAT)); for (const [x, y, s] of [[34, 3, 0.1], [45, 5, 0.5], [52, 2, 0.9]]) if (X > x + 4) px.outlined(() => px.poly(at(x, top - y + 6, 1, s, [[-3, 0], [0, -2], [4, 0], [1, 1.4]]), CO1)); }
    if (t < 0.5) { const g = E(0.4, 0.5), a = -0.95; const Q = (L) => at(X + 1, top + 3 - 40 * g, 1, a, L); px.outlined(() => { for (const v of [-7.5, -2.5, 2.5, 7.5]) px.poly(Q([[0, v - 0.7], [19, v - 1.1], [19, v + 1.1], [0, v + 0.7]]), ST1); px.poly(Q([[18, -8.6], [24, -7], [29, -2], [70, -2], [70, 2], [29, 2], [24, 7], [18, 8.6]]), STEEL); }); }
    if (lay > 0) { const y = top - 3 - 24 * (1 - lay) - 11 * up, tilt = 0; if (lay > 0.9) { for (let x = 27; x < 58; x++) { const d = top + 7 + R(rough(x, 5, 0.6)), y0 = top - 1 + R(1.4 * S(x * 0.8)); px.rect(x, y0, 1, d - y0, EGG2); px.rect(x, d - 3 - (x % 3), 1, 3 + (x % 3), '#b5702c'); if (x % 7 < 2) px.rect(x, y0 + 2, 1, 2, '#d99a4a'); } if (up > 0) for (const [i, x] of [30, 35, 41, 47, 53].entries()) { const n = 3 + (i * 3) % 4; px.outlined(() => { px.poly([[x - 3, top], [x + 3, top], [x + 1, top - n], [x - 1, top - n + 1]], EGG); }, '#a99f84'); if (up > 0.15) px.outlined(() => px.poly([[x - 3, y + 1], [x + 3, y + 1], [x, y + 2 + n]], EGG), '#a99f84'); } } px.outlined(() => { px.poly(at(44, y, 1, tilt, [[-26, 0], [-24, -4], [-10, -6], [12, -6], [24, -4], [27, 0], [20, 2], [-20, 2]]), EGG); }, '#a99f84'); px.outlined(() => px.poly(at(44, y - 6, 1, tilt, [[-9, 0], [-7, -5], [0, -7], [7, -5], [9, 0]]), YOLK), '#d98a1c'); px.poly(at(41, y - 10, 1, 0, oval(0, 0, 2.6, 1.2)), YOLK1); if (up > 0) { px.outlined(() => px.poly([[52, y + 2], [74, y + 1], [104, y - 11], [105, y - 7], [76, y + 5], [54, y + 5]], WOOD)); px.line(56, R(y + 3), 73, R(y + 2), WOOD1); fist(94, y - 5, 1.15, -0.35, SK, SK2, SLEEVE); } } if (t > 0.72) px.label('stuck', 42, 55); return;
  }
  // a wooden slice eases the egg out; a soft sponge washes the pan
  px.rect(0, 0, 107, 61, WALL); px.rect(0, 53, 107, 8, TAB); px.rect(0, 53, 107, 1, TAB1); { const a = -0.3, X = 34, Y = 24;
    px.outlined(() => { px.poly(oval(15, 51, 15, 4), PLATE); }); px.poly(oval(15, 51.4, 9, 2), PLATE2); px.poly(oval(15, 51.8, 8.4, 1.6), PLATE); pan(X, Y, 0.74, a); const [u, v] = at(X, Y, 0.74, a, [[4 - 29 * E(0.5, 0.72), 1]])[0], h = E(0.68, 0.86), ex = u + (15 - u) * h, ey = v + (49 - v) * h * h; fist(...at(X, Y, 0.74, a, [[36, -3]])[0], 0.8, 1.1, SK3, SK4, SLEEVE2); egg(ex, ey, 0.76, a * (1 - h)); const push = at(X, Y, 0.74, a, [[17 - 24 * E(0.5, 0.72), 0]])[0]; px.outlined(() => { px.poly(at(push[0], push[1], 1, -0.95, [[-2, -4], [9, -4.6], [11, -1.4], [34, -1.4], [34, 1.4], [11, 1.4], [9, 4.6], [-2, 4]]), WOOD); }); const h2 = at(push[0], push[1], 1, -0.95, [[24, 0]])[0]; fist(h2[0], h2[1], 0.8, -0.5, SK3, SK4, SLEEVE2); }
  px.rect(63, 0, 44, 61, '#d3e8ee'); for (let x = 63; x < 107; x += 9) px.rect(x, 0, 1, 61, '#e6f3f6'); for (let y = 6; y < 61; y += 9) px.rect(63, y, 44, 1, '#e6f3f6'); { const w = E(0.2, 0.3), x = 84 + 7 * S(sec * 2.4), y = 32 + 3 * C(sec * 2.4); px.outlined(() => { px.poly([[95, 46], [99, 42], [112, 58], [108, 62]], CO2); px.ellipse(85, 32, 19, 19, STEEL); }); px.ellipse(85, 32, 16.6, 16.6, COAT); px.ellipse(79, 27, 4, 2.4, CO1); px.outlined(() => { for (let i = 0; i < 15; i++) { const q = i * 2.4, d = 2.6 + 0.62 * i, r = 1.8 + 1.8 * rnd(i + 9) + 0.3 * S(sec * 2 + i); px.ellipse(83 + d * C(q), 34 + d * 0.9 * S(q), r, r, WHITE); } }, BLUE); for (let i = 0; i < 9; i++) { const q = i * 2.1, d = 3 + i; px.rect(R(83 + d * C(q)), R(34 + d * 0.8 * S(q)), 2, 1, BLUE1); } for (const [u, v] of [[72, 23], [97, 27], [79, 47]]) { px.outlined(() => px.ellipse(u, v + S(sec * 2 + u), 2.6, 2.6, BLUE1), BLUE); px.set(u - 1, R(v + S(sec * 2 + u)) - 1, WHITE); } if (w > 0) { px.outlined(() => px.poly(at(x, y, 1, 0.1, [[-9, -5], [8, -5], [9, 5], [-8, 5]]), HOT1)); for (let i = 0; i < 6; i++) px.set(R(x - 6 + i * 2.6), R(y + 3 - (i % 2) * 6), '#e09a2c'); fist(x + 1, y - 4, 1, -0.9, SK3, SK4, SLEEVE2); } } px.rect(62, 0, 1, 61, K); if (t > 0.3) px.label('soft sponge', 85, 56);
}
