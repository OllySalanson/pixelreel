// "How do banks make money from savings?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do banks make money from savings?', title = 'HOW BANKS EARN';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Banks lend savers\' money out for more interest than they pay savers. They keep the difference as profit.',
  'Your deposit doesn\'t just sit in a vault. The bank keeps some handy, then lends out most of the rest to earn money.',
  'Borrowers pay higher rates than savers earn. The extra covers bad loans and running costs, and what\'s left is profit.',
  'A shop buys cheap and sells dear, keeping the gap. Banks buy savings cheap and lend dear, keeping theirs too.',
  'Savers take a low rate for safety and easy access. The bank finds borrowers and chases repayments for them.',
  'Savers don\'t earn all their money makes. Compare accounts, because a higher rate returns more of that gap to you.'
];
export const seconds = [6.1, 6.3, 7.8, 7.3, 7, 6.8];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SKY = '#bfe3f5', SKY1 = '#e2f3fb', GR = '#7fbf6a', GR1 = '#a3d68c', WALL = '#f3e9d8', GOLD = '#ffc93e', GOLD1 = '#ffe48a', GOLD2 = '#d99a1e', OK = '#2fa866', NO = '#e0443f', RED = '#d9483b', BLU = '#3f7fd6', TEAL = '#3f9482', SK = '#d9a072', SK1 = '#8f5a3c', HAIR = '#4a2f24', HAIR1 = '#2a2430', LEG = '#3a4358', STONE = '#e9e2d2', STONE1 = '#c9bfa8', DARK = '#3a3f52', GREY = '#8d99a8', PAPER = '#fffaf0', WOOD = '#a8703e', WOOD1 = '#cf9a5e', ORG = '#f0842f', WET = '#5aaee0', WET1 = '#b5dcf6';

  function arrow(x, y, a, len, c, w = 1.5, head = 5) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c)); }
  function tick(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y, x - k, y + 2 * k, OK, 2); px.line(x - k, y + 2 * k, x + 4 * k, y - 4 * k, OK, 2); }); }
  /** A pound sign, seven cells high, its middle at x, y. */
  function pound(x, y, c) { for (const [v, row] of ['0110', '1001', '1000', '1110', '1000', '1000', '1111'].entries()) for (let u = 0; u < 4; u++) if (row[u] === '1') px.set(R(x) - 1 + u, R(y) - 3 + v, c); }
  function coin(x, y, r = 3) { px.outlined(() => px.ellipse(x, y, r, r, GOLD)); px.ellipse(x - r * 0.25, y - r * 0.25, r * 0.5, r * 0.5, GOLD1); if (r > 5) pound(x, y, '#7a4a10'); }
  /** Coins in a stack standing on y, n of them, w wide; cs is the colour of each if they are not all gold. */
  function stack(x, y, n, w = 11, h = 3, cs = []) { for (let i = 0; i < n; i++) { const c = cs[i] ?? GOLD, v = y - (i + 1) * h; px.outlined(() => px.rect(R(x - w / 2), v, w, h - 1, c)); px.rect(R(x - w / 2) + 1, v, 2, 1, c === GOLD ? GOLD1 : '#ffffff'); } }
  /** Somebody, feet at x, y; hand is where a hand is, from the shoulder; o.d is which way they face. */
  function man(x, y, k, hand, o = {}) { const d = o.d ?? 1, top = o.top ?? RED, hair = o.hair ?? HAIR, skin = o.skin ?? SK; px.outlined(() => { px.rect(R(x - 3 * k), R(y - 9 * k), Math.max(2, R(2.6 * k)), R(9 * k), LEG); px.rect(R(x + 0.6 * k), R(y - 9 * k), Math.max(2, R(2.6 * k)), R(9 * k), LEG); px.rect(R(x - 4 * k), R(y - 19 * k), R(8 * k), R(11 * k), top); px.ellipse(x, y - 24 * k, 4.6 * k, 4.8 * k, skin); }); px.poly([[x - 5 * k, y - 23 * k], [x - 4.6 * k, y - 28 * k], [x, y - 30 * k], [x + 4.8 * k, y - 27.6 * k], [x + 5 * k, y - 25 * k], [x, y - 26 * k]], hair); px.rect(R(x + d * 2 * k), R(y - 24.4 * k), 1, Math.max(1, R(1.6 * k)), K); if (!hand) return [x, y]; const s = [x + d * 3 * k, y - 17 * k]; px.outlined(() => { px.line(R(s[0]), R(s[1]), R(s[0] + hand[0] * k), R(s[1] + hand[1] * k), top, k > 0.7 ? 2 : 1); px.ellipse(s[0] + hand[0] * k, s[1] + hand[1] * k, 1.8 * k, 1.8 * k, skin); }); return [s[0] + hand[0] * k, s[1] + hand[1] * k]; }
  function house(x, y, k, roof = RED) { px.outlined(() => { px.rect(R(x - 9 * k), R(y - 12 * k), R(18 * k), R(12 * k), WALL); px.poly([[x - 12 * k, y - 12 * k], [x, y - 22 * k], [x + 12 * k, y - 12 * k]], roof); }); px.rect(R(x - 6 * k), R(y - 9 * k), Math.max(2, R(4 * k)), Math.max(2, R(4 * k)), WET); px.rect(R(x + 1.6 * k), R(y - 8 * k), Math.max(2, R(4 * k)), R(8 * k), WOOD); }
  /** A bank: steps, four pillars and a gable. */
  function bank(x, y, k) { px.outlined(() => { px.rect(R(x - 16 * k), R(y - 18 * k), R(32 * k), R(16 * k), STONE1); px.rect(R(x - 20 * k), R(y - 3 * k), R(40 * k), R(3 * k), STONE); px.rect(R(x - 19 * k), R(y - 22 * k), R(38 * k), R(4 * k), STONE); px.poly([[x - 21 * k, y - 22 * k], [x, y - 32 * k], [x + 21 * k, y - 22 * k]], STONE); }); px.rect(R(x - 4 * k), R(y - 14 * k), R(8 * k), R(11 * k), DARK); for (const u of [-14, -7, 7, 14]) { px.rect(R((x + u * k) - 1.6 * k), R(y - 18 * k), R(3.2 * k), R(15 * k), '#fbf7ec'); px.rect(R((x + u * k) + 0.8 * k), R(y - 18 * k), 1, R(15 * k), '#a99f88'); } px.outlined(() => px.ellipse(x, y - 25.6 * k, 2.2 * k, 2.2 * k, GOLD), GOLD2); }
  function field(y) { px.rect(0, 0, 107, 61, SKY); px.rect(0, y - 12, 107, 12, SKY1); px.rect(0, y, 107, 61 - y, GR); px.rect(0, y, 107, 1, GR1); }

  if (scene === 0) {
    // a lot comes in from somebody who borrowed, a little goes out to somebody who saved, and the rest stays
    field(50); bank(53, 57, 1.02); const a = E(0.08, 0.3), b = E(0.34, 0.5), c = E(0.54, 0.74); man(8, 58, 0.9, [5, 2], { top: BLU }); man(99, 58, 0.9, [5, 2], { d: -1, top: ORG, hair: HAIR1, skin: SK1 }); stack(87, 58, R(7 * a), 9); arrow(83, 40, PI, 14 * a, ORG, 2.6, 7); stack(20, 58, R(2 * b), 9); arrow(32, 40, PI, 10 * b, BLU, 1, 4); stack(53, 57, R(5 * c), 11); if (t > 0.16) px.label('borrower pays', 89, 24); if (t > 0.36) px.label('saver gets', 15, 24); px.rect(0, 0, 107, 17, '#2f5d50'); return;
  }
  if (scene === 1) {
    // the great safe stands open: a few coins stay in it, and most go out to buy a house and a car
    px.rect(0, 0, 47, 61, '#7f8ba0'); px.rect(47, 0, 60, 61, SKY1); px.rect(47, 47, 60, 14, GR); px.rect(47, 47, 60, 1, GR1); for (const [u, v] of [[4, 4], [42, 4], [4, 56], [42, 56]]) px.rect(u, v, 2, 2, '#c3ccd9'); px.outlined(() => px.ellipse(21, 29, 18, 18, '#b9c4d2')); px.outlined(() => px.ellipse(21, 29, 14, 14, DARK)); stack(21, 41, 7 - R(4 * E(0.12, 0.6)), 13, 3); px.outlined(() => { px.poly([[36, 12], [45, 8], [45, 50], [36, 46]], '#b9c4d2'); }); px.outlined(() => { px.line(41, 24, 41, 34, '#5a6478', 1); px.line(38, 29, 44, 29, '#5a6478', 1); });
    if (t > 0.34) house(66, 53, 0.95); if (t > 0.5) { px.outlined(() => { px.rect(82, 47, 22, 6, RED); px.poly([[86, 47], [89, 41], [98, 41], [101, 47]], RED); }); px.poly([[88, 46], [90, 43], [93, 43], [93, 46]], WET1); px.poly([[95, 46], [95, 43], [97.5, 43], [99.4, 46]], WET1); for (const u of [87, 99]) px.outlined(() => px.ellipse(u, 53, 2.6, 2.6, GREY)); }
    for (let i = 0; i < 10; i++) { const f = E(0.12 + i * 0.05, 0.34 + i * 0.05), to = i % 2 ? 92 : 66; if (f <= 0 || f >= 1) continue; coin(26 + (to - 26) * f, 30 + 6 * f - 26 * Math.sin(PI * f), 2.6); } if (t > 0.2) px.label('some stays', 21, 56); if (t > 0.5) px.label('most is lent', 78, 7); return;
  }
  if (scene === 2) {
    // everything a borrower pays, coin on coin, and where each part of it goes
    px.rect(0, 0, 107, 61, WALL); const n = 2 + Math.floor(10.99 * E(0.04, 0.8)), cs = [BLU, BLU, BLU, BLU, '#c98a8a', '#c98a8a', '#c98a8a', GREY, GREY, GREY, OK, OK]; stack(22, 58, n, 30, 4, cs); const to = (y) => { for (let x = 40; x < 50; x++) if (x % 3 < 2) px.rect(x, y, 1, 1, K); };
    if (n >= 4) { to(49); man(57, 59, 0.45, [6, 2], { top: BLU }); coin(63, 51, 2.2); } if (n >= 7) { to(36); px.outlined(() => px.rect(52, 30, 13, 13, PAPER)); for (const v of [32, 34]) px.rect(54, v, 7, 1, GREY); px.outlined(() => { px.line(55, 34, 62, 41, NO, 1); px.line(62, 34, 55, 41, NO, 1); }); }
    if (n >= 10) { to(23); px.outlined(() => px.rect(52, 17, 12, 8, DARK)); px.rect(53, 18, 10, 6, '#6fa8e0'); px.outlined(() => { px.rect(56, 25, 4, 2, GREY); px.ellipse(70, 19, 3, 3, GOLD1); px.rect(69, 22, 3, 3, GREY); }); } if (n >= 12) { to(12); bank(58, 14, 0.34); }
    if (n >= 7) px.label('unpaid loans', 84, 37); if (n >= 12) px.label('profit', 78, 9); return;
  }
  if (scene === 3) {
    // a shop pays a little for an apple and sells it for more; the bank does the same with savings
    px.rect(0, 0, 53, 61, WALL); px.rect(53, 0, 54, 61, SKY1); const apple = (x, y) => { px.outlined(() => { px.ellipse(x - 1, y, 3, 3.2, RED); px.ellipse(x + 1.4, y, 3, 3.2, RED); }); px.rect(R(x), R(y - 5), 1, 2, WOOD); px.rect(R(x) + 1, R(y - 5), 2, 1, OK); };
    px.outlined(() => px.rect(6, 7, 41, 12, WOOD1)); for (let i = 0; i < 5; i++) apple(11 + i * 8, 13); px.outlined(() => { px.rect(4, 20, 2, 32, WOOD); px.rect(47, 20, 2, 32, WOOD); }); px.outlined(() => px.rect(4, 16, 45, 4, WOOD)); px.outlined(() => { for (let i = 0; i < 8; i++) px.rect(3 + i * 6, 1, 6, 5, i % 2 ? '#ffffff' : RED); }); bank(80, 52, 1.05); px.rect(0, 51, 107, 10, '#d5c4a4'); px.rect(0, 51, 107, 1, WOOD); px.rect(53, 0, 1, 61, K);
    const a = E(0.06, 0.18), b = E(0.2, 0.46), c = E(0.48, 0.6), d = E(0.62, 0.84), G = [GOLD, GOLD, OK, OK, OK], who = (x, flip, o, on) => { if (on) man(x, 59, 0.7, [6, 0], { ...o, d: flip }); }; stack(16, 51, R(2 * a), 11); if (a > 0.5) apple(16, 40); stack(37, 51, R(5 * b), 11, 3, G); if (b >= 1) apple(37, 31); who(58, 1, { top: BLU }, c > 0); stack(70, 57, R(2 * c), 9); stack(89, 57, R(5 * d), 9, 3, G); who(101, -1, { top: ORG, hair: HAIR1, skin: SK1 }, d > 0); px.label('shop', 26, 56); px.label('bank', 80, 7); return;
  }
  if (scene === 4) {
    // a saver sits back with the money safe; it is the bank that runs after whoever has to pay
    px.rect(0, 0, 47, 61, WALL); px.rect(0, 50, 47, 11, '#c9a878'); px.rect(47, 0, 60, 61, SKY); px.rect(47, 38, 60, 12, SKY1); px.rect(47, 50, 60, 11, GR); px.rect(47, 50, 60, 1, GR1);
    px.outlined(() => px.poly([[1, 26], [10.5, 19], [20, 26]], STONE)); px.rect(9, 22, 3, 3, GOLD); px.outlined(() => px.rect(3, 26, 15, 17, '#7f8ba0')); px.outlined(() => px.ellipse(10.5, 34, 4, 4, '#c3ccd9')); px.rect(10, 31, 1, 7, DARK); px.rect(7, 34, 7, 1, DARK); px.outlined(() => px.rect(1, 43, 19, 8, WOOD));
    px.outlined(() => { px.rect(23, 27, 6, 26, TEAL); px.rect(25, 41, 19, 12, TEAL); }); px.outlined(() => { px.rect(28, 32, 7, 12, BLU); px.rect(30, 40, 13, 4, LEG); px.rect(40, 42, 4, 12, LEG); px.rect(40, 53, 5, 2, HAIR1); px.ellipse(32, 27, 4.4, 4.6, SK); }); px.poly([[27, 28], [27, 23], [32, 21], [36, 23], [36, 25], [30, 25]], HAIR); px.rect(33, 27, 2, 1, K); const s = R(Math.sin(sec * 1.4)); px.outlined(() => { px.line(33, 35, 38, 33 + s, BLU, 1); px.rect(38, 30 + s, 4, 4, '#ffffff'); }); px.rect(39, 26 + s, 1, 2, '#ffffff');
    const run = (x, y, c, h, skin, paper) => { const g = Math.sin(sec * 9 + x), b = R(Math.abs(g)); px.outlined(() => { px.line(R(x), y - 9 - b, R(x + 5 * g), y - 1, LEG, 2); px.line(R(x), y - 9 - b, R(x - 5 * g), y - 1, LEG, 2); px.poly([[x - 3, y - 19 - b], [x + 5, y - 20 - b], [x + 3, y - 8 - b], [x - 4, y - 8 - b]], c); px.ellipse(x + 3, y - 24 - b, 4.2, 4.4, skin); }); px.poly([[x - 2, y - 23 - b], [x - 1.6, y - 28 - b], [x + 3, y - 29.6 - b], [x + 7, y - 27 - b], [x + 2, y - 26 - b]], h); px.rect(R(x + 5), y - 25 - b, 1, 2, K); px.outlined(() => { if (paper) { px.line(R(x + 2), y - 17 - b, R(x + 9), y - 18 - b, c, 1); px.rect(R(x + 9), y - 27 - b, 9, 12, PAPER); } else { px.line(R(x + 1), y - 17 - b, R(x + 3 + 4 * g), y - 13 - b, c, 1); px.ellipse(x + 4 + 4 * g, y - 13 - b, 1.4, 1.4, skin); } }); if (paper) { px.rect(R(x + 11), y - 25 - b, 5, 1, GREY); px.rect(R(x + 11), y - 23 - b, 5, 1, GREY); coin(x + 13.4, y - 19 - b, 1.8); } };
    const f = E(0.1, 0.9); run(55 + 5 * f, 58, DARK, HAIR1, SK, true); run(89 + 6 * f, 58, ORG, HAIR, SK1, false); px.rect(47, 0, 1, 61, K); px.label('safe', 11, 12); px.label('bank', 60, 19); return;
  }
  // the same hundred coins in two places, a year on: one more, or four more
  px.rect(0, 0, 107, 61, WALL); px.rect(0, 54, 107, 7, WOOD); px.rect(0, 54, 107, 1, WOOD1); const g = E(0.14, 0.62), jar = (x, n) => { px.outlined(() => { px.rect(x - 16, 14, 33, 43, '#eef7fb'); px.rect(x - 13, 10, 27, 4, GREY); }); for (let i = 0; i < 100; i++) px.rect(x - 14 + (i % 10) * 3, 54 - Math.floor(i / 10) * 3, 2, 2, (i + Math.floor(i / 10)) % 2 ? GOLD : GOLD2); for (let i = 0; i < 4; i++) { const f = E(0.14 + i * 0.12, 0.3 + i * 0.12); if (i < n && f > 0) px.outlined(() => px.rect(x - 11 + i * 6, R(15 + 7 * f), 4, 3, OK)); } }; jar(20, 1); jar(58, 4); px.label('1 more', 20, 5); px.label('4 more', 58, 5); man(94, 59, 1.1, g > 0.7 ? [-9, -5] : [4, 6], { d: -1, top: BLU }); if (t > 0.66) tick(82, 12, 1.4);
}
