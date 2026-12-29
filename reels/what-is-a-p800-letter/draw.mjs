// "What is a P800 letter from HMRC?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// After a change here: npm run drawn-reels -- what-is-a-p800-letter.
import { BLUE, BROWN, CARD, GOLD, GREEN, GREY, HAIR, K, letterKit, ORANGE, PAPER, RED, SKIN, STEEL, TEAL } from '../../answers/letter-kit.mjs';

export const title = 'P800';

const WALL = '#4a5f8c', UNDER = '#41547d', WARM = '#7a5a4e', WARM2 = '#6b4e43', SKA = SKIN.light, SKB = SKIN.dark;

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  const him = (x, y, how) => { kit.torso(x, y, GREEN, SKA); kit.head(x, y, SKA, { hair: HAIR.grey, cut: 'bald', glasses: true, ...how }); };
  /** A pay packet: a brown envelope with a coin on it. */
  const pay = (cx, y) => { kit.envelope(cx, y, 24, 16); kit.coin(cx, y + 9, 5.4); };

  // ================= 0: a letter, and the sum in it, done by somebody else =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    him(21, 33, { lx: t > 0.55 ? 1 : 0, ly: t > 0.55 ? 0 : 1, mood: 'flat' });
    kit.table();
    // the adding machine: figures come up on it, and the paper out of its top
    const x = 63, y = 27, n = E(0.1, 0.8), roll = R(3 + 7 * n);
    px.outlined(() => px.rect(x + 8, y - roll, 17, roll, PAPER[2]));
    for (let i = 0; i < roll; i += 3) px.rect(x + 11, y - roll + 1 + i, i % 2 ? 8 : 11, 1, GREY[1]);
    px.rect(x - 2, 54, 38, 1, BROWN[1]);
    px.outlined(() => kit.rr(x, y, 34, 27, 3, STEEL[1])); px.rect(x + 2, y + 1, 29, 1, STEEL[2]);
    px.rect(x + 3, y + 4, 28, 9, '#cfe8c6'); px.rect(x + 3, y + 4, 28, 1, '#a9c79f');
    const shown = Math.min(4, Math.floor(E(0.05, 0.6) * 4.99));
    kit.big('2571'.slice(0, shown), x + 29 - kit.wide('2571'.slice(0, shown)), y + 5, 1, '#24402a');
    const down = t < 0.85 ? Math.floor(S * 3) % 8 : -1;
    for (let i = 0; i < 8; i++) { const u = x + 3 + (i % 4) * 7, v = y + 15 + Math.floor(i / 4) * 6; px.rect(u, v + 1, 6, 4, STEEL[0]); px.rect(u, v + (down === i ? 1 : 0), 6, down === i ? 4 : 3, i % 4 === 3 ? ORANGE[1] : PAPER[1]); }
    const hands = kit.holding(21, 62, 49, 23, GREEN, SKA);
    kit.letter(10, 43, 23, 24, { head: BLUE, rows: [16, 12, 15, 9, 14] });
    hands();
    if (t > 0.45) px.label('last year', 45, 24);
    return;
  }

  // ================= 1: two pay packets in one month, or a pension on top =================
  if (scene === 1) {
    kit.room(WARM, WARM2);
    const c = E(0.78, 0.88), a = E(0.32, 0.44) - E(0.74, 0.79), b = E(0.46, 0.58) - E(0.74, 0.79);
    him(53, 31, { lx: t < 0.32 ? 0 : t < 0.46 ? -1 : t < 0.7 ? 1 : 0, ly: c > 0 ? 1 : 0, mood: b > 0.9 ? 'oh' : c > 0.9 ? 'smile' : 'flat' });
    if (a > 0) { const u = -14 + 34 * a; px.outlined(() => kit.limb(u - 34, 43, 4.6, u - 14, 39, 4, TEAL)); pay(u, 27); kit.hand('g', u - 15, 33, SKB); if (a >= 1) px.label('old job', 20, 19); }
    if (b > 0) { const u = 121 - 34 * b; px.outlined(() => kit.limb(u + 34, 43, 4.6, u + 14, 39, 4, RED)); pay(u, 27); kit.hand('g', u + 9, 33, SKIN.tan, true); if (b >= 1) px.label('new job', 87, 19); }
    kit.table();
    if (b >= 1) px.label('the same month', 53, 7);
    if (c > 0) {
      const v = R(46 + 20 * (1 - c));
      px.outlined(() => { kit.rr(42, v, 23, 13, 4, BLUE[1]); px.rect(41, v - 2, 25, 3, BLUE[2]); }); px.rect(61, v + 2, 3, 8, BLUE[0]); px.rect(43, v + 2, 1, 7, BLUE[2]);
      if (c >= 1) { for (const [u, w] of [[47, 43], [54, 42], [60, 43]]) kit.coin(u, w, 2.6); px.outlined(() => px.rect(41, v - 2, 25, 3, BLUE[2])); px.label('pension', 53.5, v + 6.5); }
    }
    return;
  }

  // ================= 2: a glass finds the one line, and the two ways it can go =================
  if (scene === 2) {
    kit.room(WALL, UNDER, 61);
    px.poly([[70, 0], [107, 0], [107, 30]], UNDER);
    kit.letter(5, 4, 48, 60, { head: BLUE, rows: [40, 36, 41, 30, 0, 0, 0, 0, 38, 41, 33, 39, 22], from: 12, fold: false });
    const found = E(0.3, 0.42);
    px.outlined(() => px.rect(9, 27, 38, 7, found > 0.5 ? '#ffe08a' : PAPER[1]), found > 0.5 ? GOLD[0] : PAPER[0]);
    px.rect(12, 30, 22, 1, K); px.rect(36, 30, 7, 1, K);
    const go = E(0.08, 0.38), gx = 14 + 21 * go, gy = 14 + 16 * go;
    kit.glass(gx, gy, 11, () => {
      if (go < 0.95) { for (let i = -2; i < 3; i++) px.rect(R(gx) - 7, R(gy) + i * 4, i % 2 ? 11 : 14, 2, GREY[1]); return; }
      px.rect(R(gx) - 9, R(gy) - 4, 19, 9, '#ffe08a'); kit.big('£', R(gx) - 6, R(gy) - 3, 1, K); kit.big('?', R(gx) + 2, R(gy) - 3, 1, K);
    });
    if (t < 0.46) { const v = R(33 + 50 * E(0.38, 0.46)); him(82, v, { lx: -1, ly: 1, mood: 'flat' }); }
    // a signpost with two boards
    if (t > 0.46) {
      const up = E(0.46, 0.56), v = R(60 * (1 - up));
      px.outlined(() => px.rect(80, 6 + v, 4, 60, BROWN[2])); px.rect(83, 6 + v, 1, 60, BROWN[1]);
      px.outlined(() => px.poly([[64, 11 + v], [98, 11 + v], [104, 17 + v], [98, 23 + v], [64, 23 + v]], GREEN[1])); px.rect(64, 11 + v, 34, 1, GREEN[2]);
      px.outlined(() => px.poly([[100, 30 + v], [66, 30 + v], [60, 36 + v], [66, 42 + v], [100, 42 + v]], ORANGE[1])); px.rect(66, 30 + v, 34, 1, ORANGE[2]);
      if (up >= 1) { px.label('too much', 81, 17); px.label('too little', 82, 36); }
    }
    return;
  }

  // ================= 3: the two ways it comes: ask for it, or wait for it =================
  if (scene === 3) {
    px.rect(0, 0, 54, 61, WALL); px.rect(0, 47, 54, 14, UNDER); px.rect(54, 0, 53, 61, WARM); px.rect(54, 53, 53, 8, WARM2);
    const pressed = E(0.42, 0.5), sent = E(0.56, 0.74), post = E(0.82, 0.96);
    kit.phone(7, 6, 26, 47);
    px.rect(9, 10, 22, 6, BLUE[1]); kit.lines(11, 20, [16, 12, 15]);
    px.outlined(() => kit.rr(11, 31, 18, 9, 2, pressed > 0.5 ? GREEN[0] : GREEN[1])); if (pressed <= 0.5) px.rect(13, 31, 14, 1, GREEN[2]);
    px.label('claim', 20, 35.6);
    // the finger that asks for it
    const hx = 25 + 18 * (1 - E(0.3, 0.44)) + 8 * E(0.52, 0.6), hy = 38 + 10 * (1 - E(0.3, 0.44)) + 14 * E(0.52, 0.6);
    if (t > 0.28 && t < 0.62) { px.outlined(() => kit.limb(hx + 34, hy + 16, 4.6, hx + 13, hy + 6, 4, GREEN)); kit.hand('p', hx, hy, SKA); }
    if (sent > 0) { for (let i = 0; i < 4; i++) { const k = Math.min(1, Math.max(0, sent * 4 - i)); if (k > 0) kit.coin(43, 16 + (34 - i * 6) * k, 4.4, i < 3 && sent * 4 > i + 1.9); } }
    if (t > 0.6) px.label('5 days', 43, 8);
    px.rect(54, 0, 1, 61, K);
    // the front door, its letterbox and its mat
    px.outlined(() => px.rect(62, 5, 37, 49, TEAL[1])); px.rect(62, 5, 37, 1, TEAL[2]); px.rect(96, 6, 3, 47, TEAL[0]);
    for (const [u, v, h] of [[66, 9, 12], [82, 9, 12], [66, 36, 13], [82, 36, 13]]) { px.rect(u, v, 12, h, TEAL[0]); px.rect(u + 1, v + 1, 11, h - 1, '#2a7f88'); }
    if (post > 0) { const f = Math.min(1, post / 0.35), d = Math.max(0, (post - 0.35) / 0.65); kit.envelope(80, R(27 + 24 * d * d), R(6 + 12 * f), R(3 + 5 * f), [GREY[1], PAPER[2], '#ffffff']); }
    px.outlined(() => px.rect(72, 26, 17, 5, GOLD[1])); px.rect(74, 28, 13, 1, K);
    px.outlined(() => px.rect(64, 57, 33, 5, CARD[0]));
    if (post >= 1) { kit.envelope(80, 48, 19, 11, [GREY[1], PAPER[2], '#ffffff']); }
    if (t > 0.74) px.label('or a cheque', 80, 15);
    return;
  }

  // ================= 4: twelve months, and a small coin out of each =================
  if (scene === 4) {
    kit.room(WALL, UNDER, 36);
    const go = E(0.36, 0.86) * 12, n = Math.floor(go + 0.001);
    him(17, 23, { lx: 1, ly: t > 0.36 ? 1 : 0, mood: t > 0.84 ? 'smile' : t < 0.3 ? 'worry' : 'flat' });
    px.rect(0, 45, 107, 1, K); px.rect(0, 46, 107, 1, BROWN[3]); px.rect(0, 47, 107, 14, BROWN[2]); px.rect(0, 58, 107, 3, BROWN[1]);
    for (let i = 0; i < 12; i++) {
      const x = 3 + i * 8.6;
      px.outlined(() => px.rect(x, 49, 7, 9, PAPER[2])); px.rect(x, 49, 7, 2, i < n ? GREEN[1] : RED[1]);
      if (i < n) px.sprite(['....g', 'g..g.', '.gg..'], x + 1, 53, { g: GREEN[0] }); else for (const v of [53, 55]) for (const u of [1, 3, 5]) px.set(R(x) + u, v, GREY[1]);
      if (i < n) kit.coin(x + 3, 42, 2.6);
    }
    // the pay packet goes along over them, and drops one in each
    const at = Math.min(11, n), x = 6 + at * 8.6, over = Math.max(47, Math.min(93, x));
    if (n < 12 && t > 0.36) { const f = go % 1; if (at * 8.6 > 36) kit.coin(x, 30 + 12 * f * f, 2.6); }
    if (t > 0.2) pay(over, 13);
    if (t < 0.36) px.label('under £3,000', 78, 7); else px.label('a bit each month', 74, 7);
    return;
  }

  // ================= 5: a figure ringed in red, and a text nobody should answer =================
  px.rect(0, 0, 54, 61, WALL); px.rect(0, 47, 54, 14, UNDER); px.rect(54, 0, 53, 61, WARM); px.rect(54, 47, 53, 14, WARM2);
  kit.letter(7, 13, 40, 52, { head: BLUE, rows: [0, 0, 0, 0, 0, 0, 0, 31, 34, 24, 30], from: 9, fold: false });
  kit.big('2571', 16, 24, 1, K);
  const ring = E(0.05, 0.2);
  for (let q = 0; q < 6.6 * ring; q += 0.05) px.rect(R(27.5 + 16 * Math.cos(q - 2)), R(27 + 7 * Math.sin(q - 2)), 2, 2, RED[1]);
  if (ring > 0 && t < 0.28) { const q = 6.6 * ring - 2, off = 40 * E(0.21, 0.27), u = R(28 + 16 * Math.cos(q) + off / 2), v = R(28 + 7 * Math.sin(q) + off); px.outlined(() => px.line(u + 1, v + 1, u + 10, v + 14, BLUE[1], 3)); px.set(u, v, K); kit.hand('f', u + 7, v + 11, SKA); px.outlined(() => kit.limb(u + 24, v + 36, 4.6, u + 13, v + 19, 4, GREEN)); }
  if (t > 0.18) px.label('tell HMRC', 27, 6);
  px.rect(54, 0, 1, 61, K);
  kit.phone(67, 5, 27, 58);
  if (t > 0.42) {
    if (t > 0.47) { px.outlined(() => kit.rr(62, 15, 37, 12, 3, PAPER[2])); px.poly([[66, 26], [72, 26], [65, 31]], PAPER[2]); px.label('tax refund!', 80.5, 21); }
    if (t > 0.57) { px.outlined(() => kit.rr(62, 33, 37, 12, 3, PAPER[2])); px.label('bank details?', 80.5, 39); }
    // "don't answer it", and once more, bigger, for "and don't open any link"
    if (t > 0.7) kit.cross(80, 53, R(5 * E(0.7, 0.75) + 2 * (E(0.86, 0.89) - E(0.92, 0.95))), 3);
  }
}
