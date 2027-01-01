// "Do I have to do Making Tax Digital?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// Gold is having to start and green is not having to, all through it. After a change here: npm run drawn-reels -- do-i-have-to-do-making-tax-digital.
import { BLUE, GOLD, GREEN, GREY, HAIR, K, letterKit, PAPER, PURPLE, RED, SKIN, TEAL, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#54506e', UNDER = '#46425e', NIGHT = '#33405f', DEEP = '#2a3550';

export function draw(scene, t, px) {
  const kit = letterKit(px), { R } = kit, E = (a, b) => px.ease(a, b);
  /** Maria, who cleans houses and rents out a flat, at her table. */
  const maria = (x, y, how = {}) => { kit.torso(x, y, TEAL, SKIN.tan); kit.head(x, y, SKIN.tan, { hair: HAIR.black, cut: 'long', ...how }); };
  /** A name on a card, `w` wide, its middle at (x, y). */
  const card = (text, x, y, w, c = PAPER[2]) => { px.outlined(() => px.rect(R(x - w / 2), R(y - 4), w, 9, c)); px.label(text, x, R(y) + 0.5); };
  /** A house, its lower left corner at (x, y). */
  const house = (x, y) => { px.outlined(() => { px.rect(x, y - 13, 20, 13, PAPER[1]); px.poly([[x - 3, y - 13], [x + 10, y - 23], [x + 23, y - 13]], RED[1]); }); px.outlined(() => px.rect(x + 3, y - 8, 5, 8, BLUE[1])); px.outlined(() => px.rect(x + 12, y - 9, 5, 5, GOLD[2])); };
  /** A bucket with a mop in it, its lower left corner at (x, y). */
  const bucket = (x, y) => { px.outlined(() => px.line(x + 12, y - 8, x + 18, y - 28, '#b97e50', 2)); px.outlined(() => px.poly([[x, y - 12], [x + 16, y - 12], [x + 14, y], [x + 2, y]], BLUE[1])); px.rect(x + 1, y - 12, 15, 2, WHITE); px.line(x + 3, y - 8, x + 4, y - 2, BLUE[2], 1); };

  // ================= 0: your own work, and rent: then what came in, and what each amount means =================
  if (scene === 0) {
    kit.room(NIGHT, DEEP, 52);
    if (t < 0.41) { bucket(22, 47); px.label('your own work', 30, 56); if (t > 0.08) { house(66, 47); px.label('rent', 76, 56); } px.label(t > 0.2 ? 'what came in?' : 'only for these', 53, 8); return; }
    // three piles of money, the last of the year before: said without a word, as Examples shows it, by how tall each is and the colour under it
    const pile = (at, n) => { for (let i = 0; i < n; i++) { const y = 46 - i * 3; px.outlined(() => px.rect(at - 8 + (i % 2), y - 3, 16, 3, GREEN[1])); px.rect(at - 8 + (i % 2), y - 3, 16, 1, GREEN[2]); } };
    const means = (text, at, c) => { px.outlined(() => px.rect(at - 16, 49, 33, 9, c)); px.label(text, at, 53.5); };
    px.label('year to April 2026', 35, 5);
    pile(52, 5); px.label('over', 52, 14); px.label('£30,000', 52, 21.5); if (t > 0.5) means('6 April 2027', 52, GOLD[1]);
    if (t > 0.6) { pile(17, 3); px.label('£30,000', 17, 20.5); px.label('or less', 17, 28); } if (t > 0.73) means('not then', 17, GREEN[1]);
    if (t > 0.78) { px.rect(71, 0, 1, 61, K); px.label('year before', 89, 5); }
    if (t > 0.81) { pile(89, 7); px.label('over £50,000', 89, 15); } if (t > 0.93) means('6 April 2026', 89, RED[1]);
    return;
  }

  // ================= 1: what came in, in two blocks, goes over the line, whatever it cost her =================
  if (scene === 1) {
    kit.room(WALL, UNDER); const a = E(0.24, 0.32), b = E(0.43, 0.52), sum = t > 0.5, cost = t > 0.62, x = 41, w = 18;
    maria(19, 31, { lx: 1, ly: 0, mood: t > 0.87 ? 'oh' : 'flat' }); kit.table();
    if (a > 0) { const h = R(29 * a); px.outlined(() => px.rect(x, 53 - h, w, h, GREEN[1])); px.rect(x, 53 - h, 2, h, GREEN[2]); px.label('cleaning £24,000', 85, 36); }
    if (b > 0) { const h = R(11 * b); px.outlined(() => px.rect(x, 24 - h, w, h, BLUE[1])); px.rect(x, 24 - h, 2, h, BLUE[2]); px.label('rent £9,000', 85, 27); }
    if (sum) { for (let u = 37; u < 66; u += 5) px.rect(u, 17, 3, 1, WHITE); px.label('£30,000', 83, 17.5); px.label('£33,000 came in', 74, 6); }
    if (cost) px.label('costs not counted', 84, 46);
    return;
  }

  // ================= 2: what goes in the sum, and what is left out of it; and who is let off =================
  if (scene === 2) {
    px.rect(0, 0, 58, 61, '#5e3c44'); px.rect(58, 0, 49, 61, '#2f5a4c'); px.rect(58, 0, 1, 61, K);
    px.label('leave out', 29, 6); [['wages', 0.03], ['pensions', 0.13], ['interest', 0.15], ['dividends', 0.19]].forEach(([word, at], i) => { if (t > at) card(word, 29, 17 + i * 11, 46, GREY[2]); });
    if (t > 0.28) { px.label('add up', 83, 6); card('your own work', 83, 17, 42); card('rent', 83, 28, 42); }
    if (t > 0.38 && t < 0.77) { px.label('only your share', 83, 39); }
    if (t >= 0.77) { px.label('foster carer?', 83, 42); if (t > 0.88) card('plan: let off', 83, 52, 42, GREEN[1]); }
    return;
  }

  // ================= 3: a letter from HMRC, or none; then half a year, counted as a whole one =================
  if (scene === 3) {
    if (t < 0.47) {
      kit.room(WALL, UNDER); const none = t > 0.32; maria(22, 31, { lx: 1, ly: 0, mood: none ? 'worry' : 'flat' }); kit.table();
      if (!none) { kit.letter(62, 6, 30, 40, { head: PURPLE, rows: [24, 20, 23], from: 12 }); if (t > 0.18) px.label('you have to start', 77, 35); } else { px.label('no letter?', 76, 14); kit.big('?', 68, 20, 3, GOLD[1]); if (t > 0.39) px.label('still up to you', 73, 48); }
      return;
    }
    kit.room(NIGHT, DEEP, 52); const whole = t > 0.87;
    px.label('part of a year', 53, 7);
    for (let i = 0; i < 12; i++) { const on = i < 6; if (on || whole) { px.outlined(() => px.rect(6 + i * 8, 22, 7, 13, on ? GOLD[1] : GOLD[2])); px.rect(6 + i * 8, 22, 7, 2, on ? GOLD[2] : WHITE); } else px.outlined(() => px.rect(6 + i * 8, 22, 7, 13, '#46557a')); }
    if (t > 0.77) { px.label('6 months', 29, 16); px.label('£18,000', 29, 42); }
    if (whole) { px.label('a whole year', 77, 16); px.label('counts as £36,000', 74, 42); }
    return;
  }

  // ================= 4: a list on a phone; its totals go four times a year, and there is still one tax return =================
  if (scene === 4) {
    kit.room(NIGHT, DEEP, 52); const send = t > 0.33, one = t > 0.79;
    kit.phone(6, 6, 27, 48); [GREEN, RED, GREEN, GREEN, RED, RED].forEach((c, i) => { if (t > 0.08 + i * 0.028) { px.rect(10, 13 + i * 6, 3, 3, c[1]); px.rect(15, 14 + i * 6, 9 + (i * 5) % 6, 1, K); } });
    if (!send) { px.label('what comes in', 73, 20); if (t > 0.19) px.label('and what goes out', 73, 32); return; }
    px.label('totals, 4 times', 70, 6);
    ['Aug', 'Nov', 'Feb', 'May'].forEach((m, i) => { if (t > 0.35 + i * 0.047) card(m, 43 + i * 17.5, 17, 14, TEAL[2]); });
    if (one) { kit.letter(38, 29, 19, 25, { head: PURPLE, rows: [13, 11, 13], from: 9, fold: false }); px.label('one tax return', 84, 34); if (t > 0.92) px.label('same days to pay', 84, 44); }
    return;
  }

  // ================= 5: what to do, one card after another =================
  kit.room(WALL, UNDER); const off = t > 0.46 && t < 0.77;
  maria(19, 31, { lx: 1, ly: 0, mood: off ? 'worry' : 'smile' }); kit.table();
  if (t > 0.04) card('1 choose software', 74, 9, 52);
  if (t > 0.13) card('2 sign up, GOV.UK', 74, 21, 52, GOLD[1]);
  if (t > 0.34 && t <= 0.46) card('late? sign up now', 74, 33, 52, GOLD[1]);
  if (t > 0.46) card(t > 0.67 ? "can't? ask HMRC now" : "can't do it?", 74, 33, 56, GREY[2]);
  if (t > 0.79) card('tax return: 31 Jan', 74, 45, 52, RED[1]);
}
