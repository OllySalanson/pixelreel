// "How does a small debt grow so big?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a small debt grow so big?', title = 'DEBT GROWS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A debt grows big because interest adds to itself. Fees pile on, and small payments barely touch the amount owed.',
  'Interest is charged on what you owe. Then you pay interest on that interest too, like a snowball rolling downhill.',
  'Paying only the minimum covers interest first, not the debt itself. So the balance falls very slowly, month after month.',
  'Miss a payment, and a late fee may be added at once. Another fee can follow if that payment bounces.',
  'Fall behind, and you may lose a cheap rate. A higher penalty rate then makes every month cost more.',
  'Owe one hundred pounds at high interest, with fees added. A year later, you may owe far more than that.',
  'Pay more than the minimum, pay on time, and ask early for help. Then the balance falls instead of growing.'
];
export const seconds = [7.5, 6.1, 8.3, 6.4, 6.3, 6.3, 6.4];

export function draw(scene, t, px) {
  const WET1 = '#cfeaf5', DUE = '#f0bcb4', K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SKY = '#bfe3f5', SKY1 = '#e2f3fb', GR = '#7fbf6a', GR1 = '#a3d68c', WALL = '#f3e9d8', GOLD = '#ffc93e', GOLD1 = '#ffe48a', OK = '#2fa866', NO = '#e0443f', RED = '#d9483b', BLU = '#3f7fd6', TEAL = '#3f9482', SK = '#d9a072', SK1 = '#8f5a3c', HAIR = '#4a2f24', HAIR1 = '#2a2430', LEG = '#3a4358', GREY = '#8d99a8', PAPER = '#fffaf0', WOOD = '#a8703e', WOOD1 = '#cf9a5e', ORG = '#f0842f', WET = '#5aaee0', SNOW = '#f4f9fd', SNOW1 = '#cfe0ee';

  function cross(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y - 3 * k, x + 3 * k, y + 3 * k, NO, 2); px.line(x + 3 * k, y - 3 * k, x - 3 * k, y + 3 * k, NO, 2); }); }
  function arrow(x, y, a, len, c, w = 1.5, head = 5) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c)); }
  /** A pound sign, seven cells high, its middle at x, y. */
  function pound(x, y, c) { for (const [v, row] of ['0110', '1001', '1000', '1110', '1000', '1000', '1111'].entries()) for (let u = 0; u < 4; u++) if (row[u] === '1') px.set(R(x) - 1 + u, R(y) - 3 + v, c); }
  function coin(x, y, r = 3) { px.outlined(() => px.ellipse(x, y, r, r, GOLD)); px.ellipse(x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.5, GOLD1); if (r > 5) pound(x, y, '#7a4a10'); }
  /** Coins in a stack standing on y, n of them, w wide; cs is the colour of each if they are not all gold. */
  function stack(x, y, n, w = 11, h = 3, cs = []) { for (let i = 0; i < n; i++) { const c = cs[i] ?? GOLD, v = y - (i + 1) * h; px.outlined(() => px.rect(R(x - w / 2), v, w, h - 1, c)); px.rect(R(x - w / 2) + 1, v, 2, 1, c === GOLD ? GOLD1 : '#ffffff'); } }
  /** Somebody, feet at x, y; hand is where a hand is, from the shoulder; o.d is which way they face. */
  function man(x, y, k, hand, o = {}) { const d = o.d ?? 1, top = o.top ?? RED, hair = o.hair ?? HAIR, skin = o.skin ?? SK; px.outlined(() => { px.rect(R(x - 3 * k), R(y - 9 * k), Math.max(2, R(2.6 * k)), R(9 * k), LEG); px.rect(R(x + 0.6 * k), R(y - 9 * k), Math.max(2, R(2.6 * k)), R(9 * k), LEG); px.rect(R(x - 4 * k), R(y - 19 * k), R(8 * k), R(11 * k), top); px.ellipse(x, y - 24 * k, 4.6 * k, 4.8 * k, skin); }); px.poly([[x - 5 * k, y - 23 * k], [x - 4.6 * k, y - 28 * k], [x, y - 30 * k], [x + 4.8 * k, y - 27.6 * k], [x + 5 * k, y - 25 * k], [x, y - 26 * k]], hair); px.rect(R(x + d * 2 * k), R(y - 24.4 * k), 1, Math.max(1, R(1.6 * k)), K); if (!hand) return [x, y]; const s = [x + d * 3 * k, y - 17 * k]; px.outlined(() => { px.line(R(s[0]), R(s[1]), R(s[0] + hand[0] * k), R(s[1] + hand[1] * k), top, k > 0.7 ? 2 : 1); px.ellipse(s[0] + hand[0] * k, s[1] + hand[1] * k, 1.8 * k, 1.8 * k, skin); }); return [s[0] + hand[0] * k, s[1] + hand[1] * k]; }
  function sack(x, y, k) { px.outlined(() => { px.ellipse(x, y - 9 * k, 9 * k, 9 * k, WOOD1); px.rect(R(x - 7 * k), R(y - 4 * k), R(14 * k), R(4 * k), WOOD1); px.poly([[x - 5 * k, y - 21 * k], [x + 5 * k, y - 21 * k], [x + 2.6 * k, y - 16 * k], [x - 2.6 * k, y - 16 * k]], WOOD1); }); px.rect(R(x - 3 * k), R(y - 17 * k), R(6 * k), Math.max(1, R(1.4 * k)), RED); if (k > 0.5) pound(x, y - 8 * k, '#6b4526'); }

  /** A sheet of what is owed, n of them on y, each in its own colour. */
  /** A bill with a pound sign on it, x and y its middle. */
  function bill(x, y) { px.outlined(() => px.rect(R(x) - 5, R(y) - 6, 11, 13, '#ffffff'), NO); pound(x, y, NO); }
  function owed(x, y, n, w, cs) { for (let i = 0; i < n; i++) { const c = cs[i % cs.length], u = R(x - w / 2 + 1.4 * Math.sin(i * 2.3)); px.outlined(() => px.rect(u, y - (i + 1) * 3, w, 2, c)); px.rect(u + 2, y - (i + 1) * 3 + 1, R(w * 0.4), 1, c === PAPER ? GREY : '#ffffff'); } bill(x, y - Math.min(n * 3, 16) / 2 - 1); }
  if (scene === 0) {
    // one coin paid at the foot of a pile that keeps growing
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 54, 107, 7, '#c9a878'); const n = 3 + Math.floor(7.99 * E(0.06, 0.8)); owed(74, 58, n, 40, [PAPER, PAPER, DUE]); const f = E(0.3, 0.5), h = man(22, 59, 1.05, [10, 2 - 3 * f], { top: BLU }); px.outlined(() => px.poly([[38, 53], [51, 53], [48, 57], [41, 57]], GREY)); if (f < 1) coin(h[0] + 3 + (44 - h[0] - 3) * f, h[1] - 2 + (50 - h[1] + 2) * f - 5 * Math.sin(PI * f), 3); else coin(44, 50, 3); if (t > 0.5) px.label('paid', 44, 42); if (t > 0.1) px.label('owed', 74, Math.max(21, 53 - n * 3)); px.rect(0, 0, 107, 17, '#7a2f3a'); return;
  }
  if (scene === 1) {
    // a snowball of money, gathering more of itself all the way down
    px.rect(0, 0, 107, 61, SKY); const top = (x) => 15 + x * 0.36; for (const [x, k] of [[99, 1.2]]) { const y = top(x) + 1; px.outlined(() => { px.rect(R(x - 1), R(y - 5), 3, 6, WOOD); px.poly([[x - 7 * k, y - 4], [x, y - 24 * k], [x + 7 * k, y - 4]], '#2f7d5a'); }); px.poly([[x - 2.4 * k, y - 17 * k], [x, y - 24 * k], [x + 2.4 * k, y - 17 * k]], SNOW); } for (let x = 0; x < 107; x++) { const y = R(top(x)); px.rect(x, y, 1, 61 - y, SNOW); px.rect(x, y, 1, 1, SNOW1); }
    const f = E(0.05, 0.86), r = 4 + 13 * f, x = 9 + 62 * f, y = top(x) - r * 0.93, g = x / 11; px.poly([[6, top(6) + 1], [x, top(x) + 1], [x - 2, top(x) + 3], [6, top(6) + 3]], SNOW1); px.outlined(() => px.ellipse(x, y, r, r, SNOW)); px.ellipse(x + r * 0.2, y + r * 0.24, r * 0.72, r * 0.7, SNOW1); px.ellipse(x - r * 0.1, y - r * 0.08, r * 0.74, r * 0.74, SNOW); for (let i = 0; i < 2 + Math.floor(5 * f); i++) { const a = g + i * 1.26, q = r * (i ? 0.7 : 0); coin(x + q * Math.cos(a), y + q * Math.sin(a), i ? 1.2 + 1.3 * f : 2 + 4.4 * f); } if (t > 0.3) px.label('interest', 26, 7); if (t > 0.5) px.label('on interest', 28, 16); return;
  }
  if (scene === 2) {
    // of five coins paid, four go on interest; only one comes off what is owed
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 52, 107, 9, '#c9a878'); const b = E(0.5, 0.68), n = b >= 1 ? 13 : 14; sack(18, 58, 1.5); owed(89, 58, n, 26, [PAPER, PAPER, DUE]);  man(53, 59, 1.1, [8, 1], { top: BLU }); px.outlined(() => px.line(49, 41, 44, 40, BLU, 2)); px.outlined(() => px.ellipse(43, 40, 1.8, 1.8, SK)); px.rect(50, 32, 1, 2, K); arrow(44, 27, PI, 14 * E(0.1, 0.24), ORG, 2.6, 7); arrow(63, 27, 0, 9 * E(0.46, 0.54), OK, 0.8, 4);
    for (let i = 0; i < 4; i++) { const f = E(0.14 + i * 0.08, 0.3 + i * 0.08); if (f > 0 && f < 1) coin(43 - 24 * f, 36 - 14 * Math.sin(PI * f) - 8 * f, 3); } for (const [i, [u, v]] of [[14, 24], [22, 24], [18, 19.5]].entries()) if (t > 0.3 + i * 0.08) coin(u, v, 3); if (b > 0 && b < 1) coin(64 + 10 * b, 37, 3); px.label('interest', 18, 7); if (t > 0.5) px.label('debt', 89, 7); return;
  }
  if (scene === 3) {
    // the day to pay goes by, and a fee lands on the pile; then another
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 54, 107, 7, '#c9a878'); px.outlined(() => px.rect(5, 6, 43, 44, PAPER)); px.outlined(() => px.rect(5, 6, 43, 8, RED)); for (const u of [13, 39]) px.outlined(() => px.rect(u, 3, 2, 6, GREY)); const day = Math.floor(17.99 * E(0.04, 0.4)); for (let i = 0; i < 25; i++) { const u = 8 + (i % 5) * 8, v = 17 + Math.floor(i / 5) * 6.5; px.rect(u, R(v), 6, 5, i < day ? '#c9ced6' : i === 12 ? GOLD : '#e6e9ef'); } if (day > 12) { px.outlined(() => { px.line(24, 30, 29, 35, NO, 1); px.line(29, 30, 24, 35, NO, 1); }); }
    const drop = (a, y) => { const f = E(a, a + 0.12); if (f <= 0) return; const v = R(y - 40 * (1 - f)); px.outlined(() => px.rect(62, v, 36, 7, ORG)); px.rect(64, v + 1, 6, 1, '#ffffff'); if (f >= 1) px.label('+ fee', 80, v + 3); }; owed(80, 58, 8, 34, [PAPER, PAPER, DUE]); drop(0.42, 26); drop(0.64, 17); return;
  }
  if (scene === 4) {
    // three cheap months, and then the rate goes up and every month costs more
    px.rect(0, 0, 53, 61, SKY1); px.rect(53, 0, 54, 61, '#f7dcd2'); px.rect(0, 49, 107, 12, '#d5c4a4'); px.rect(0, 49, 107, 1, WOOD); for (let i = 0; i < 6; i++) { const n = R((i < 3 ? 2 : 8) * E(0.06 + i * 0.12, 0.16 + i * 0.12)); if (i !== 2) stack(10 + i * 17.4, 49, n, 13, 4, Array(8).fill(i < 3 ? GOLD : ORG)); else for (let u = 0; u < 14; u += 2) { px.set(R(38.4 + u), 40, '#8a93a5'); px.set(R(38.4 + u), 48, '#8a93a5'); if (u < 9) { px.set(38, 40 + u, '#8a93a5'); px.set(51, 40 + u, '#8a93a5'); } } { const u = R(6 + i * 17.4); px.outlined(() => px.rect(u, 51, 9, 9, '#ffffff'), i < 3 ? BLU : RED); const M = '1000111011101011000110001', L = ['111010010010110', '111100110100100', M, '111101111101101', M, '111010010010110'][i], z = L.length / 5; for (let q = 0; q < L.length; q++) if (L[q] === '1') px.set(u + (z > 3 ? 2 : 3) + (q % z), 53 + Math.floor(q / z), K); } } px.rect(53, 0, 1, 61, K); if (t > 0.3) cross(45, 44, 1.5); arrow(36, 32, -PI / 4, 18 * E(0.4, 0.5), NO, 1.6, 6); px.label('cheap rate', 26, 8); if (t > 0.4) { px.label('high rate', 80, 8);  } return;
  }
  if (scene === 5) {
    // the same person, a year apart: one bill in the hand, and a pile that takes a whole back
    px.rect(0, 0, 45, 61, SKY); px.rect(45, 0, 62, 61, '#f3dccb'); px.rect(0, 52, 107, 9, GR); px.rect(0, 52, 107, 1, GR1); { const h = man(16, 58, 1.1, [9, 0], { top: BLU }); bill(h[0] + 5, h[1] - 2); } px.rect(45, 0, 1, 61, K); px.label('owes £100', 22, 9);
    const f = E(0.22, 0.8), n = 1 + R(8 * f), b = R(0.6 * Math.sin(sec * 5)); if (t > 0.18) { px.outlined(() => { px.line(66, 45, 63, 56, LEG, 3); px.line(70, 45, 74, 56, LEG, 3); px.poly([[62, 41], [84, 41 + b], [84, 47 + b], [70, 49], [62, 48]], BLU); px.ellipse(90, 42 + b, 5, 5.2, SK); }); px.poly([[85, 41 + b], [86, 36 + b], [92, 35 + b], [95, 39 + b], [89, 39 + b]], HAIR); px.rect(93, 42 + b, 1, 2, K); px.outlined(() => { px.line(81, 45 + b, 77, 50, BLU, 2); px.ellipse(76, 51, 2, 2, SK); }); owed(73, 40 + b, n, 24, [PAPER, PAPER, DUE]); px.label('a year later', 76, 6); } return;
  }
  // on the same hill: paid extra, on time and with somebody's help, it stops and shrinks
  px.rect(0, 0, 107, 61, SKY); { const top = (x) => 15 + x * 0.36; for (let x = 0; x < 107; x++) { const y = R(top(x)); px.rect(x, y, 1, 61 - y, SNOW); px.rect(x, y, 1, 1, SNOW1); } px.outlined(() => px.ellipse(95, 11, 7, 7, GOLD)); for (let i = 0; i < 10; i++) { const a = (i * PI) / 5 + sec * 0.1; px.line(R(95 + 9 * Math.cos(a)), R(11 + 9 * Math.sin(a)), R(95 + 11 * Math.cos(a)), R(11 + 11 * Math.sin(a)), GOLD); }
    const f = E(0.2, 0.86), r = 12.4 - 6.6 * f, x = 46 - r, y = top(x) - r * 0.93; px.outlined(() => px.ellipse(x, y, r, r, SNOW)); px.ellipse(x + r * 0.2, y + r * 0.24, r * 0.72, r * 0.7, SNOW1); px.ellipse(x - r * 0.1, y - r * 0.08, r * 0.74, r * 0.74, SNOW); for (let i = 0; i < 2 + R(5 * (1 - f)); i++) { const a = i * 2.4 - f * 2, q = r * (i ? 0.58 : 0); coin(x + q * Math.cos(a), y + q * Math.sin(a), 2.2); } if (f > 0.1) for (let q = 0; q < 34 * f; q++) px.rect(R(x + q), R(top(x + q)) + 2 + R(0.6 * Math.sin(q * 0.8 - sec * 5)), 1, 2, q % 5 ? WET : WET1); if (f > 0.1) for (let i = 0; i < 4; i++) { const q = (sec * 0.5 + i / 4) % 1; px.rect(R(x - r * 0.6 + i * r * 0.4), R(y + r * 0.5 + 4 * q), 1, 2, WET); }
    man(61, R(top(61)) + 1, 1, [-10, -1], { d: -1, top: BLU }); man(83, R(top(83)) + 1, 1, [-9, 1], { d: -1, top: TEAL, hair: HAIR1, skin: SK1 }); } if (t > 0.4) coin(69, 34, 2.6); if (t > 0.24) px.label('pay extra', 22, 53); if (t > 0.44) px.label('ask for help', 58, 57 - 2);
}
