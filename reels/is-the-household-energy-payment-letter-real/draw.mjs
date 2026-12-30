// "Is the Household Energy Payment letter real?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// The two letters are the same to the last cell, on purpose: nothing drawn here may look like a sign that tells a real one from a fake. After a change here: npm run drawn-reels -- is-the-household-energy-payment-letter-real.
import { BLUE, GOLD, GREEN, GREY, HAIR, K, letterKit, PAPER, PURPLE, RED, SKIN, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#2f5a5e', UNDER = '#274b4f', DARK = SKIN.dark;

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  /** She has opened her post, and is not one to be hurried. */
  const her = (x, y, how = {}) => { kit.torso(x, y, PURPLE, DARK); kit.head(x, y, DARK, { hair: HAIR.black, cut: 'long', glasses: true, ...how }); };
  /** The letter, or a copy of it: a crest, some writing, £100, a square code and a link. */
  const post = (x, y) => {
    kit.letter(x, y, 27, 36, { head: BLUE, rows: [20, 18, 21], from: 9, fold: false });
    kit.big('£100', x + 3, y + 18, 1, GREEN[0]); px.rect(x + 3, y + 28, 11, 1, BLUE[1]); px.rect(x + 3, y + 30, 11, 1, BLUE[2]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i * 5 + j * 3 + i * j) % 4 < 2) px.rect(x + 17 + i, y + 27 + j, 1, 1, K);
  };
  /** A website on a phone, its heading's colour `c`. */
  const site = (x, y, c, up = 0) => { kit.phone(x, y + up, 36, 56, WHITE); px.rect(x + 2, y + 4 + up, 32, 7, c); };
  /** The council's own building, as big as a stamp. */
  const hall = (x, y) => { px.outlined(() => { px.rect(x - 9, y, 19, 8, '#e2d4b4'); px.poly([[x - 11, y], [x + 11, y], [x, y - 6]], '#c9b68c'); }); for (const u of [-7, -3, 1, 5]) px.rect(x + u, y + 1, 2, 7, '#b9a888'); px.rect(x - 1, y - 3, 2, 2, BLUE[1]); };

  // ================= 0: one letter; another, the same; and nothing on it is to be pressed =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    const two = E(0.3, 0.42), no = t > 0.62 && t < 0.86;
    her(19, 32, { lx: 1, ly: 0, mood: two < 1 ? 'flat' : 'worry' });
    kit.table();
    post(42, 11); if (two > 0) post(R(75 + 40 * (1 - two)), 11);
    if (t < 0.28) px.label('the £100 letter', 56, 6);
    if (two >= 1 && !no) { px.label('which is real?', 72, 5.5); }
    if (no) for (const x of [42, 75]) { kit.cross(x + 20, 41, 4); if (t > 0.68) kit.cross(x + 7, 41, 4); }
    return;
  }

  // ================= 1: GOV.UK typed by hand, the postcode, and the council's own website =================
  if (scene === 1) {
    kit.room(WALL, UNDER); her(20, 32, { lx: 1, ly: 1 }); kit.table();
    const found = t > 0.6, typed = Math.floor(E(0.03, 0.16) * 6.99), code = Math.floor(E(0.38, 0.48) * 6.99);
    site(57, 2, found ? '#7a5cc0' : K);
    if (!found) {
      px.outlined(() => px.rect(61, 16, 28, 8, WHITE)); if (typed > 5) px.label('GOV.UK', 75, 20); else kit.lines(63, 20, [typed * 4], K);
      if (t > 0.2) px.label('find your council', 75, 31);
      if (t > 0.34) { px.outlined(() => px.rect(63, 37, 24, 8, PAPER[1])); for (let i = 0; i < code; i++) px.rect(65 + i * 3 + (i > 2 ? 2 : 0), 40, 2, 3, K); }
    } else { hall(75, 21); px.label('your council', 75, 34); if (t > 0.8) { px.outlined(() => kit.rr(62, 40, 26, 9, 2, GREEN[1])); px.label('£100 payment', 75, 44.5); } }
    return;
  }

  // ================= 2: a Direct Debit goes out of the bank to the council, and £100 comes back the same way =================
  if (scene === 2) {
    kit.room('#3f4a72', '#364064');
    const back = E(0.66, 0.86), rest = t > 0.4;
    px.outlined(() => kit.rr(6, 18, 33, 24, 3, BLUE[1])); px.rect(6, 23, 33, 4, K); px.outlined(() => px.rect(10, 31, 7, 5, GOLD[1])); px.rect(21, 32, 14, 1, BLUE[2]); px.rect(21, 34, 10, 1, BLUE[2]);
    px.label('your bank', 22, 12); hall(86, 28); px.label('council tax', 86, 12);
    if (!back) { kit.arrow(43, 30, 0, 28, GREY[1], 1.6, 6); px.label('Direct Debit', 57, 44); }
    if (rest && back <= 0) { px.label('nothing to do', 57, 53); kit.tick(92, 50, 5); }
    if (back > 0) { kit.arrow(72, 30, Math.PI, 28, GREEN[1], 1.6, 6); kit.coin(R(74 - 34 * back), 30, 5.4); if (back >= 1) { px.label('£100, by itself', 55, 46); } }
    return;
  }

  // ================= 3: not that way: the bank details go in on the website found by hand, and never through the letter =================
  if (scene === 3) {
    kit.room('#3f4a72', '#364064');
    const site2 = E(0.42, 0.52), filled = Math.floor(E(0.56, 0.68) * 3.99);
    post(12, 12);
    if (t > 0.18 && t < 0.42) { px.label('bank details?', 72, 28); }
    if (site2 > 0) {
      site(60, 2, '#7a5cc0', R(60 * (1 - site2)));
      if (site2 >= 1) { px.label('your council', 78, 8); hall(78, 22); for (let i = 0; i < 3; i++) { px.outlined(() => px.rect(65, 33 + i * 6, 26, 3, PAPER[1])); if (i < filled) px.rect(66, 34 + i * 6, 14 + i * 3, 1, K); } if (filled > 2) kit.tick(95, 47, 5); }
    }
    if (t > 0.56) kit.cross(25, 30, 9, 3);
    if (t > 0.6) px.label('not on the letter', 28, 55);
    return;
  }

  // ================= 4: left alone till March, and it comes off the council tax =================
  if (scene === 4) {
    kit.room(WALL, UNDER); const march = t > 0.55, off = E(0.72, 0.84);
    her(20, 32, { lx: 1, ly: 0, mood: off >= 1 ? 'smile' : 'flat' }); kit.table();
    if (off <= 0) { kit.calendar(52, 9, 38, 34, march ? 1 : Math.floor(E(0.2, 0.5) * 21.99), march ? GREEN : RED); px.label(march ? '1 March' : 'February', 71, 48); }
    else {
      kit.letter(52, 5, 40, 43, { head: PURPLE, rows: [30, 26], from: 11, fold: false }); px.label('council tax', 72, 25);
      px.outlined(() => px.rect(56, R(31 + 25 * (1 - off)), 32, 11, '#d3f2dc')); if (off >= 1) { kit.big('£100', 60, 33, 1, GREEN[0]); px.label('off your bill', 72, 49); }
    }
    return;
  }

  // ================= 5: already told somebody: the card turned over, and the bank rung =================
  kit.room('#5a3040', '#4a2735');
  const turned = t > 0.72, ring = t > 0.55;
  if (ring) { kit.torso(24, 32, PURPLE, DARK); kit.head(24, 32, DARK, { hair: HAIR.black, cut: 'long', glasses: true, lx: 1, mood: 'worry' }); kit.calling(24, 32, PURPLE, DARK); } else her(24, 32, { lx: 0, ly: 1, mood: 'worry' });
  kit.table();
  px.outlined(() => kit.rr(58, 13, 42, 27, 3, turned ? GREY[1] : BLUE[1]));
  if (turned) { px.rect(58, 17, 42, 5, K); px.rect(62, 26, 22, 4, WHITE); const on = Math.sin(S * 5) > -0.4; if (on) px.outlined(() => px.rect(61, 33, 28, 4, GOLD[1]), RED[1]); for (let i = 0; i < 8; i++) px.rect(63 + i * 3 + (i > 3 ? 1 : 0), 34, 2, 2, K); px.label('ring this number', 78, 47); }
  else { px.outlined(() => px.rect(63, 19, 7, 5, GOLD[1])); px.rect(63, 30, 24, 1, BLUE[2]); px.rect(63, 33, 16, 1, BLUE[2]); if (ring) px.label('your bank, now', 78, 47); }
}
