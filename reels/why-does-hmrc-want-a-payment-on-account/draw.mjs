// "Why does HMRC want a payment on account?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// A bar of coins is £500 all through it: gold for the bill of the year that is over, green for money towards the next one. After a change here: npm run drawn-reels -- why-does-hmrc-want-a-payment-on-account.
import { BLUE, BROWN, GOLD, GREEN, GREY, HAIR, K, letterKit, PAPER, RED, SKIN, STEEL, TEAL, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#5a5078', UNDER = '#4e456a', WARM = '#5f6b52', WARM2 = '#535e48', SKA = SKIN.tan;

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  const them = (x, y, how) => { kit.torso(x, y, TEAL, SKA); kit.head(x, y, SKA, { hair: HAIR.red, cut: 'curly', ...how }); };
  /** A leaf of a calendar with a day on it, and the month over it. */
  const day = (x, y, month, c = RED) => { px.outlined(() => px.rect(x, y, 21, 18, PAPER[2])); px.rect(x, y, 21, 5, c[1]); px.rect(x, y, 21, 1, c[2]); kit.big('31', x + 5, y + 8, 1, K); if (month) px.label(month, x + 10.5, y - 5); };
  /** `n` bars of £500 each on each other, `y` under the lowest. */
  const bars = (x, y, n, k = GOLD, w = 24) => {
    if (n < 1) return;
    px.outlined(() => px.rect(x, y - 5 * n, w, 5 * n, k[1]));
    for (let i = 0; i < n; i++) { const v = y - 5 * i - 5; px.rect(x, v, w, 1, k[2]); px.rect(x, v + 4, w, 1, k[0]); px.rect(x + w - 3, v + 1, 3, 3, k[0]); for (let u = 3; u < w - 4; u += 4) px.rect(x + u, v + 2, 2, 1, k[0]); }
  };
  /** Where bars are to go: an empty one, dashed round. */
  const empty = (x, y, n, w = 24) => { const h = 5 * n; for (let u = 0; u < w; u += 4) { px.rect(x + u, y - h - 1, 2, 1, GREY[2]); px.rect(x + u, y, 2, 1, GREY[2]); } for (let v = 0; v < h; v += 4) { px.rect(x - 1, y - h + v, 1, 2, GREY[2]); px.rect(x + w, y - h + v, 1, 2, GREY[2]); } };

  // ================= 0: the next bill, cut in half, and each half to its day =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    const cut = E(0.36, 0.44), apart = E(0.44, 0.58);
    const half = (side) => {
      const x = side < 0 ? 53 - 24 - 14 * apart : 53 + 14 * apart, y = 15 - 4 * apart;
      px.outlined(() => px.rect(x, y, 24, 34, PAPER[2])); px.rect(x, y + 33, 24, 1, PAPER[0]);
      if (side < 0) { px.rect(x + 3, y + 3, 5, 3, BLUE[1]); px.rect(x + 9, y + 3, 10, 1, BLUE[1]); }
      for (let i = 0; i < 4; i++) px.rect(x + (side < 0 ? 4 : 0), y + 10 + i * 3, side < 0 ? 20 : [14, 9, 16, 11][i], 1, GREY[1]);
      if (apart < 0.6) px.outlined(() => px.rect(side < 0 ? x + 6 : x, y + 23, 18, 7, '#ffe08a'), GOLD[0]);
      else { px.outlined(() => px.rect(x + 3, y + 22, 18, 9, GREEN[2]), GREEN[0]); kit.big('£', x + 9, y + 23, 1, K); }
    };
    half(1); half(-1);
    // whole until the scissors have been: the cut goes only as far down as they have
    if (apart <= 0) { const v = 15 + R(34 * cut); if (v < 49) { px.rect(52, v, 2, 49 - v, PAPER[2]); for (let i = 0; i < 4; i++) if (25 + i * 3 >= v) px.rect(52, 25 + i * 3, 2, 1, GREY[1]); if (v < 38) { px.rect(52, 38, 2, 7, '#ffe08a'); px.rect(52, 37, 2, 1, GOLD[0]); px.rect(52, 45, 2, 1, GOLD[0]); } px.rect(52, 48, 2, 1, PAPER[0]); } }
    kit.table();
    if (t > 0.26 && apart < 0.15) {
      // the scissors go down the middle
      const v = R(6 + 40 * cut), open = cut > 0 && cut < 1 ? R(2 + 2 * Math.sin(S * 14)) : 4;
      px.outlined(() => { px.line(53 - open, v + 7, 53 + open, v - 5, STEEL[2], 2); px.line(53 + open, v + 7, 53 - open, v - 5, STEEL[2], 2); }); px.outlined(() => { kit.disc(53 - open, v - 8, 3, RED[1]); kit.disc(53 + open, v - 8, 3, RED[1]); }); px.set(53 - open, v - 8, K); px.set(53 + open, v - 8, K);
    }
    if (t < 0.34) px.label('next bill', 84, 10); else if (apart >= 1) { px.label('January', 27, 6); px.label('July', 79, 6); }
    if (t > 0.74) px.label('not a fine', 53.5, 57);
    return;
  }

  // ================= 1: last year's bill, and half as much again on top =================
  if (scene === 1) {
    kit.room(WARM, WARM2);
    const a = Math.floor(E(0.24, 0.42) * 6.99), b = Math.floor(E(0.64, 0.76) * 3.99), all = t > 0.86;
    them(19, 32, { lx: 1, ly: 0, mood: all ? 'oh' : b > 0 ? 'worry' : 'flat' });
    kit.table();
    bars(42, 53, a); if (b > 0) { bars(42, 53 - 30, b, GREEN); }
    if (t < 0.24) px.label('the first time', 75, 24);
    if (a >= 6) px.label('last year', 83, 42), px.label('£3,000', 83, 34);
    if (b >= 3) px.label('+ £1,500', 83, 15);
    if (t > 0.46 && b < 1) day(73, 9, 'January');
    if (all) { px.outlined(() => px.rect(66, 21, 34, 7, '#ffe08a'), GOLD[0]); px.label('= £4,500', 83, 24.8); }
    return;
  }

  // ================= 2: July, and the next bill is already full =================
  if (scene === 2) {
    kit.room(WALL, UNDER);
    const n = 3 + Math.floor(E(0.26, 0.46) * 3.99);
    them(19, 32, { lx: 1, ly: 0, mood: t > 0.75 ? 'smile' : 'flat' });
    kit.table();
    empty(47, 53, 6); bars(47, 53, n, GREEN);
    px.label('next bill', 59, 15);
    if (n < 6 || t < 0.56) { day(80, 24, 'July'); if (t > 0.16 && t < 0.28) px.label('+ £1,500', 90, 48); }
    else { px.label('£3,000', 89, 31); px.label('paid', 89, 39); kit.tick(89, 20, 7, E(0.6, 0.7)); }
    return;
  }

  // ================= 3: the bill beside what is paid: more to pay, or some to come back =================
  if (scene === 3) {
    px.rect(0, 0, 54, 61, WARM); px.rect(0, 47, 54, 14, WARM2); px.rect(54, 0, 53, 61, WALL); px.rect(54, 47, 53, 14, UNDER);
    px.rect(0, 53, 107, 1, K); px.rect(0, 54, 107, 7, BROWN[2]); px.rect(0, 54, 107, 1, BROWN[3]);
    const pay = Math.floor(E(0.56, 0.66) * 2.99), back = E(0.82, 0.94), one = t > 0.42, two = t > 0.7;
    // too little: the bill is eight high, and six are paid
    bars(3, 53, 8, GOLD, 21); empty(29, 53, 8, 21); bars(29, 53, 6, GREEN, 21); if (pay > 0) bars(29, 23, pay, GOLD, 21);
    px.label('bill', 13.5, 6); px.label('paid', 40, 6);
    px.rect(54, 0, 1, 61, K);
    // too much: the bill is four high, and two come back
    bars(58, 53, 4, GOLD, 21); bars(83, 53, back > 0 ? 4 : 6, GREEN, 21); if (back > 0) bars(R(83 + 30 * Math.max(0, back - 0.5) * 2), R(33 - 8 * Math.min(1, back * 2)), 2, GREEN, 21);
    px.label('bill', 68.5, 6); px.label('paid', 94, 6);
    if (one && t < 0.7) px.label('pay the rest', 27, 57.5);
    if (two) px.label('money back', 80, 57.5);
    return;
  }

  // ================= 4: a slide pulled down to make them smaller; too far, and there is interest =================
  if (scene === 4) {
    kit.room(WARM, WARM2);
    const down = E(0.3, 0.42), more = E(0.66, 0.76), low = R(8 * down + 8 * E(0.5, 0.58));
    if (t < 0.62) {
      them(19, 33, { lx: 1, ly: 0, mood: 'flat' });
      kit.table();
      px.outlined(() => { kit.rr(43, 6, 58, 39, 2, '#30384c'); px.poly([[40, 51], [103, 51], [100, 45], [44, 45]], STEEL[1]); }); px.rect(45, 8, 54, 34, PAPER[2]); px.rect(45, 8, 54, 4, BLUE[1]); px.rect(47, 9, 12, 1, WHITE);
      // the slide, and the two payments beside it as high as it says
      px.rect(53, 16, 2, 23, GREY[1]); px.outlined(() => kit.rr(49, 16 + low, 10, 6, 2, RED[1]));
      const h = 22 - low; for (const x of [66, 82]) { px.outlined(() => px.rect(x, 39 - h, 12, h, GREEN[1])); px.rect(x, 39 - h, 12, 1, GREEN[2]); px.rect(x + 10, 40 - h, 2, h - 1, GREEN[0]); }
      if (t > 0.26) { const v = 18 + low; px.outlined(() => kit.limb(40, v + 26, 4.6, 47, v + 11, 4, TEAL)); kit.hand('f', 47, v + 2, SKA); }
      if (t > 0.3 && t < 0.5) px.label('smaller', 80, 13.5); if (t > 0.52) px.label('too low?', 80, 13.5);
      return;
    }
    them(19, 33, { lx: 1, ly: 0, mood: more > 0.5 ? 'worry' : 'flat' });
    kit.table();
    bars(44, 53, 2 + R(4 * more), GOLD); bars(74, 53, 2, GREEN);
    px.label('bill', 56, 12); px.label('paid', 86, 37);
    if (t > 0.82) { const k = E(0.82, 0.9); for (let i = 0; i < 3; i++) kit.coin(77 + i * 9, R(27 - 40 * (1 - k)), 4); if (k >= 1) px.label('interest', 86, 17); }
    return;
  }

  // ================= 5: two ways out of it, and a call for whoever cannot pay =================
  kit.room(WALL, UNDER);
  const ring = t > 0.76;
  them(20, 33, { lx: 1, ly: 0, mood: ring ? 'flat' : t > 0.24 ? 'smile' : 'flat' });
  if (ring) kit.calling(20, 33, TEAL, SKA, true);
  kit.table();
  if (!ring) {
    if (t > 0.14) px.label('no need to, if', 75, 7);
    [['under £1,000', 0.24], ['80% taken', 0.46]].forEach(([words, from], i) => {
      const k = E(from, from + 0.08); if (k <= 0) return;
      const x = R(45 + 65 * (1 - k)), v = 14 + i * 20; px.outlined(() => px.rect(x, v, 58, 15, PAPER[2])); px.rect(x, v, 58, 1, WHITE); px.rect(x, v, 4, 15, GREEN[1]);
      if (k >= 1) { px.label(words, x + 24, v + 7.8); kit.tick(x + 52, v + 7, 5, E(from + 0.08, from + 0.14)); }
    });
    return;
  }
  px.outlined(() => kit.rr(38, 6, 38, 14, 3, PAPER[2])); px.poly([[40, 19], [46, 19], [35, 25]], PAPER[2]); px.label('a plan?', 57, 13);
  for (let i = 0; i < 4; i++) if (t > 0.86 + i * 0.03) bars(46 + i * 14, 53, 1, GOLD, 10);
}
