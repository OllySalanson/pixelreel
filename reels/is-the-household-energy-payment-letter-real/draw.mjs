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

  /** Lines to fill in on a website, `n` of three of them filled. */
  const form = (x, y, n) => { for (let i = 0; i < 3; i++) { px.outlined(() => px.rect(x, y + i * 6, 26, 3, PAPER[1])); if (i < n) px.rect(x + 1, y + 1 + i * 6, 14 + i * 3, 1, K); } };

  // ================= 0: one letter; another, the same; and nothing on either is to be used =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    const two = E(0.1, 0.18), told = t > 0.33 && t < 0.56, no = t > 0.62 && t < 0.88;
    if (told) { // whoever has told a thief already is told first what to do now
      kit.torso(19, 32, PURPLE, DARK); kit.head(19, 32, DARK, { hair: HAIR.black, cut: 'long', glasses: true, lx: 1, mood: 'worry' }); kit.calling(19, 32, PURPLE, DARK); kit.table();
      px.outlined(() => kit.rr(56, 14, 42, 27, 3, GREY[1])); px.rect(56, 18, 42, 5, K); px.rect(60, 27, 22, 4, WHITE); px.outlined(() => px.rect(59, 34, 28, 4, GOLD[1]), RED[1]); for (let i = 0; i < 8; i++) px.rect(61 + i * 3 + (i > 3 ? 1 : 0), 35, 2, 2, K);
      px.label('told them?', 77, 7); px.label('ring your bank', 77, 48); return;
    }
    her(19, 32, { lx: 1, ly: 0, mood: two < 1 ? 'flat' : 'worry' });
    kit.table();
    post(42, 11); if (two > 0) post(R(75 + 40 * (1 - two)), 11);
    if (two >= 1 && t < 0.34) px.label('which is real?', 72, 5.5);
    if (t > 0.6) for (const x of [42, 75]) { if (no) { kit.cross(x + 7, 41, 4); if (t > 0.71) kit.cross(x + 20, 41, 4); if (t > 0.74) kit.cross(x + 13, 17, 5); } else if (t >= 0.88) kit.cross(x + 13, 29, 10, 3); }
    if (t > 0.6) px.label('use nothing on it', 72, 5.5);
    return;
  }

  // ================= 1: GOV.UK typed by hand, the postcode, and the council's own website =================
  if (scene === 1) {
    kit.room(WALL, UNDER); her(20, 32, { lx: 1, ly: 1 }); kit.table();
    const found = t > 0.5, typed = Math.floor(E(0.1, 0.17) * 6.99), code = Math.floor(E(0.41, 0.48) * 6.99), pick = t > 0.6;
    site(57, 2, found && pick ? '#7a5cc0' : K);
    if (!found) {
      px.outlined(() => px.rect(61, 16, 28, 8, WHITE)); if (typed > 5) px.label('GOV.UK', 75, 20); else kit.lines(63, 20, [typed * 4], K);
      if (t > 0.33) px.label('find my council', 75, 31);
      if (t > 0.4) { px.outlined(() => px.rect(63, 37, 24, 8, PAPER[1])); for (let i = 0; i < code; i++) px.rect(65 + i * 3 + (i > 2 ? 2 : 0), 40, 2, 3, K); }
    } else if (!pick) { hall(75, 18); hall(75, 37); px.label('one, or two', 75, 50); } else { hall(75, 21); px.label('council tax', 75, 34); if (t > 0.76) { px.outlined(() => kit.rr(62, 40, 26, 9, 2, GREEN[1])); px.label('£100', 75, 44.5); } }
    return;
  }

  // ================= 2: a Direct Debit goes out of the bank to the council, and £100 comes back the same way; and a letter that says otherwise is not answered =================
  if (scene === 2) {
    kit.room('#3f4a72', '#364064');
    const back = E(0.42, 0.56), late = t > 0.59;
    if (late) { post(18, 11); if (t > 0.72) { kit.cross(31, 29, 10, 3); px.label('do not answer it', 31, 53); } hall(80, 26); px.label('ask your council', 80, 42); if (t > 0.86) kit.tick(80, 51, 4); return; }
    px.outlined(() => kit.rr(6, 18, 33, 24, 3, BLUE[1])); px.rect(6, 23, 33, 4, K); px.outlined(() => px.rect(10, 31, 7, 5, GOLD[1])); px.rect(21, 32, 14, 1, BLUE[2]); px.rect(21, 34, 10, 1, BLUE[2]);
    px.label('your bank', 22, 12); hall(86, 28); px.label('council tax', 86, 12);
    if (!back) { kit.arrow(43, 30, 0, 28, GREY[1], 1.6, 6); px.label('Direct Debit', 57, 44); if (t > 0.24) { px.label('nothing to do', 57, 53); kit.tick(92, 50, 5); } }
    else { kit.arrow(72, 30, Math.PI, 28, GREEN[1], 1.6, 6); kit.coin(R(74 - 34 * back), 30, 5.4); if (back >= 1) px.label('£100, by itself', 55, 46); }
    return;
  }

  // ================= 3: not that way: the bank details go in on the website found by hand, and never through the letter, a text or a caller =================
  if (scene === 3) {
    kit.room('#3f4a72', '#364064');
    const ask = t < 0.42, filled = Math.floor(E(0.5, 0.6) * 3.99);
    if (ask) { hall(28, 24); px.label('your council', 28, 38); kit.arrow(42, 26, 0, 22, GREEN[1], 1.6, 6); px.outlined(() => kit.rr(68, 16, 33, 24, 3, BLUE[1])); px.rect(68, 21, 33, 4, K); px.outlined(() => px.rect(72, 29, 7, 5, GOLD[1])); px.label(t > 0.2 ? 'bank details?' : 'your bank', 84, 46); return; }
    kit.phone(56, 2, 44, 56, WHITE); px.rect(58, 6, 40, 7, '#7a5cc0'); px.label('through GOV.UK', 78, 9.5); hall(78, 22); form(65, 33, filled); if (filled > 2) kit.tick(95, 47, 5);
    if (t > 0.6) { px.outlined(() => { px.rect(9, 12, 34, 13, WHITE); px.rect(13, 25, 4, 3, WHITE); }); px.rect(12, 15, 26, 1, GREY[1]); px.rect(12, 18, 21, 1, GREY[1]); px.rect(12, 21, 17, 1, BLUE[1]); if (t > 0.66) kit.cross(26, 18, 6); }
    if (t > 0.84) { px.outlined(() => kit.rr(20, 32, 12, 20, 2, '#30384c')); px.rect(22, 35, 8, 11, GREEN[2]); if (Math.sin(S * 6) > 0) for (const x of [15, 36]) { px.rect(x, 37, 1, 8, WHITE); px.rect(x + (x < 20 ? -3 : 3), 35, 1, 12, WHITE); } if (t > 0.92) kit.cross(26, 42, 6); }
    return;
  }

  // ================= 4: left alone till March, and it comes off the council tax; and whoever pays none asks =================
  if (scene === 4) {
    kit.room(WALL, UNDER); const march = t > 0.41, off = E(0.52, 0.62), none = t > 0.65;
    her(20, 32, { lx: 1, ly: 0, mood: off >= 1 && !none ? 'smile' : 'flat' }); kit.table();
    if (none) { hall(74, 24); px.label('pay none?', 74, 8); if (t > 0.83) px.label('ask your council', 74, 41); }
    else if (off <= 0) { kit.calendar(52, 9, 38, 34, march ? 1 : Math.floor(E(0.12, 0.4) * 21.99), march ? GREEN : RED); px.label(march ? '1 March' : 'February', 71, 48); }
    else {
      kit.letter(52, 5, 40, 43, { head: PURPLE, rows: [30, 26], from: 11, fold: false }); px.label('council tax', 72, 25);
      px.outlined(() => px.rect(56, R(31 + 25 * (1 - off)), 32, 11, '#d3f2dc')); if (off >= 1) { kit.big('£100', 60, 33, 1, GREEN[0]); px.label('off your bill', 72, 49); }
    }
    return;
  }

  // ================= 5: a caller is put down; and whoever has told somebody rings the bank, on the number on the card =================
  kit.room('#5a3040', '#4a2735');
  const caller = t < 0.54, down = t > 0.38, turned = t > 0.82, ring = t > 0.73;
  if ((caller && !down && t > 0.1) || ring) { kit.torso(24, 32, PURPLE, DARK); kit.head(24, 32, DARK, { hair: HAIR.black, cut: 'long', glasses: true, lx: 1, mood: 'worry' }); kit.calling(24, 32, PURPLE, DARK); } else her(24, 32, { lx: 1, ly: caller ? 0 : 1, mood: 'worry' });
  kit.table();
  if (caller) {
    px.outlined(() => { px.rect(56, 11, 44, 20, WHITE); if (!down) px.poly([[56, 20], [56, 26], [50, 25]], WHITE); }); px.label(t < 0.24 ? 'your council here!' : 'your bank here!', 78, 21);
    if (down) { kit.cross(78, 21, 8, 3); px.label('put it down', 78, 42); }
    return;
  }
  px.outlined(() => kit.rr(58, 13, 42, 27, 3, turned ? GREY[1] : BLUE[1]));
  if (turned) { px.rect(58, 17, 42, 5, K); px.rect(62, 26, 22, 4, WHITE); px.outlined(() => px.rect(61, 33, 28, 4, GOLD[1]), Math.sin(S * 5) > -0.4 ? RED[1] : undefined); for (let i = 0; i < 8; i++) px.rect(63 + i * 3 + (i > 3 ? 1 : 0), 34, 2, 2, K); px.label('ring this number', 78, 47); }
  else { px.outlined(() => px.rect(63, 19, 7, 5, GOLD[1])); px.rect(63, 30, 24, 1, BLUE[2]); px.rect(63, 33, 16, 1, BLUE[2]); if (ring) px.label('your bank, now', 78, 47); }
}
