// "Will I pay tax on my State Pension in 2027?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// Green is money with no tax on it and red is tax, all through it. After a change here: npm run drawn-reels -- will-i-pay-tax-on-my-state-pension.
import { BLUE, GOLD, GREEN, GREY, HAIR, K, letterKit, ORANGE, PAPER, PURPLE, RED, SKIN, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#54506e', UNDER = '#46425e', PALE = SKIN.light, NIGHT = '#33405f';

export function draw(scene, t, px) {
  const kit = letterKit(px), { R } = kit, E = (a, b) => px.ease(a, b);
  /** Joan, in her seventies, at her kitchen table. */
  const joan = (x, y, how = {}) => { kit.torso(x, y, ORANGE, PALE); kit.head(x, y, PALE, { hair: HAIR.grey, cut: 'bun', glasses: true, ...how }); };
  /** A block of money, its lower left corner at (x, y): `c` its colours, with a line for each ten or so pounds of it. */
  const block = (x, y, w, h, c) => { h = R(h); if (h < 1) return; px.outlined(() => px.rect(x, y - h, w, h, c[1])); px.rect(x, y - h, 2, h, c[2]); px.rect(x + w - 2, y - h, 2, h, c[0]); for (let v = y - 4; v > y - h + 1; v -= 4) px.rect(x + 3, v, w - 6, 1, c[0]); };
  /** A name on a card, `w` wide, its middle at (x, y). */
  const card = (text, x, y, w, c = PAPER[2]) => { px.outlined(() => px.rect(R(x - w / 2), R(y - 4), w, 9, c)); px.label(text, x, R(y) + 0.5); };

  // ================= 0: a week's pension on the table, and nobody takes any of it; then other money beside it, with a bit taken =================
  if (scene === 0) {
    kit.room(WALL, UNDER); const more = t > 0.68, no = t > 0.4, bit = E(0.86, 0.92);
    joan(19, 31, { lx: 1, ly: 0, mood: more ? 'flat' : no ? 'smile' : 'worry' }); kit.table();
    kit.stack(57, 51, 6, 19); if (!more) px.label('State Pension', 60, 27);
    if (t > 0.17 && !more) px.label('£250.70 a week', 66, 8);
    if (no && !more) { px.label('no tax', 88, 40); kit.tick(88, 49, 5); }
    if (more) { px.label('and other money?', 72, 8); px.label('no tax', 57, 56.5); kit.stack(89, 51, 4, 19, GREEN); if (bit > 0) { px.outlined(() => px.rect(80, R(38 - 7 * bit), 19, 3, RED[1])); px.label('some tax', 88, 56.5); } }
    return;
  }

  // ================= 1: a year of pension goes a little over the line, there is tax on that little, and it is taken off again =================
  if (scene === 1) {
    kit.room(NIGHT, '#2a3550', 52); const line = 22, up = E(0.4, 0.52), over = up >= 1, off = E(0.74, 0.8), name = t > 0.66;
    block(22, 52, 30, 26 + 10 * up, GREEN);
    if (over && off < 1) { px.outlined(() => px.rect(22, R(16 - 16 * off), 30, line - 16, RED[1])); px.rect(22, R(16 - 16 * off), 30, 1, RED[2]); }
    if (off >= 1) { px.outlined(() => px.rect(22, 16, 30, line - 16, GREEN[2])); }
    for (let x = 8; x < 66; x += 6) px.rect(x, line, 4, 1, WHITE);
    if (t > 0.12) px.label('£12,570', 82, line + 0.5);
    px.label('a year of pension', 37, 56.5);
    if (over && !name) px.label('a bit over', 82, 11);
    if (name) { px.label('Pension Tax', 80, 34); px.label('Allowance', 80, 42); if (off <= 0) kit.arrow(66, 38, Math.PI + 0.75, 12, GOLD[1], 1.4, 5); }
    if (off >= 1) px.label('tax taken off', 82, 8);
    if (t > 0.83) px.label('not law yet', 80, 53);
    return;
  }

  // ================= 2: what goes in the sum, a card at a time, and what is left out of it =================
  if (scene === 2) {
    kit.room(WALL, UNDER, 61); const out = t > 0.66;
    px.rect(0, 0, 60, 61, '#2f5a4c'); px.rect(60, 0, 47, 61, '#5e3c44'); px.rect(60, 0, 1, 61, K);
    px.label('add up', 30, 6);
    [['State Pension', 0.23], ['other pensions', 0.28], ['pay and rent', 0.36], ['interest', 0.5], ['dividends', 0.54]].forEach(([word, at], i) => { const k = E(at, at + 0.05); if (k > 0) { card(word, 30, R(16 + i * 9.6 + 5 * (1 - k)), 50); } });
    if (out) px.label('leave out', 84, 6);
    [['Pension Credit', 0.69], ['Attendance', 0.73, 'Allowance'], ['Winter Fuel', 0.8], ['ISA interest', 0.89]].forEach(([word, at, under], i) => {
      if (t <= at) return;
      const y = [15, 25.5, 43, 54][i];
      if (under) { px.outlined(() => px.rect(63, 22, 42, 16, GREY[2])); px.label(word, 84, y + 1); px.label(under, 84, y + 8); } else card(word, 84, y, 42, GREY[2]);
    });
    return;
  }

  // ================= 3: one long scale of a year's money: green to £13,037, then a little tax, then as usual =================
  if (scene === 3) {
    kit.room(NIGHT, '#2a3550', 45); const a = t > 0.2, b = t > 0.43, c = t > 0.54, x0 = 8, m1 = 46, m2 = 68, x1 = 99;
    px.label('total for the year', 53, 6);
    px.outlined(() => px.rect(x0, 26, x1 - x0, 9, GREY[1]));
    if (a) { px.rect(x0, 26, m1 - x0, 9, GREEN[1]); px.rect(x0, 26, m1 - x0, 2, GREEN[2]); px.label('no tax', 27, 18); }
    if (b) { px.rect(m1, 26, m2 - m1, 9, GOLD[1]); px.rect(m1, 26, m2 - m1, 2, GOLD[2]); px.label('some', 57, 18); }
    if (c) { px.rect(m2, 26, x1 - m2, 9, RED[1]); px.rect(m2, 26, x1 - m2, 2, RED[2]); px.label('usual tax', 86, 18); }
    for (const [x, on] of [[m1, a], [m2, c]]) if (on) { px.rect(x, 23, 1, 17, WHITE); }
    if (a) px.label('£13,037', 38, 45); if (c) px.label('£13,319', 74, 45);
    if (t > 0.83) px.label('part over £12,570', 79, 55);
    return;
  }

  // ================= 4: Joan's year as one block: nearly all of it is left alone, and the top of it is taxed; £28 a month =================
  if (scene === 4) {
    kit.room(WALL, UNDER); const two = t > 0.15, cut = t > 0.42, sum = t > 0.59;
    joan(19, 31, { lx: 1, ly: 0, mood: 'flat' }); kit.table();
    if (!cut) { block(47, 53, 22, 30, GREEN); px.label('State Pension', 60, 14); if (two) { kit.stack(89, 51, 3, 17); px.label('£100 a month', 89, 36); } return; }
    block(47, 53, 22, 30, GREEN); block(47, 22, 22, 6, RED); px.label('no tax', 58, 38.5); px.label('tax on this', 88, 19);
    if (sum) { px.label('about £28', 87, 32); px.label('tax a month', 87, 40); }
    return;
  }

  // ================= 5: nothing to claim; a caller is told nothing; whoever has told somebody rings the bank; and a bill for a year that is over is still due, once checked =================
  kit.room('#5a3040', '#4a2735'); const call = t > 0.1 && t < 0.4, bank = t >= 0.4 && t < 0.64, bill = t >= 0.64;
  if (bank) { kit.torso(22, 31, ORANGE, PALE); kit.head(22, 31, PALE, { hair: HAIR.grey, cut: 'bun', glasses: true, lx: 1, mood: 'worry' }); kit.calling(22, 31, ORANGE, PALE); } else joan(22, 31, { lx: 1, ly: 0, mood: call ? 'worry' : bill ? 'flat' : 'smile' });
  kit.table();
  if (call) {
    px.outlined(() => { px.rect(54, 9, 47, 20, WHITE); px.poly([[54, 17], [54, 23], [48, 23]], WHITE); }); px.label('you have to claim!', 77, 19.5);
    if (t > 0.34) { kit.cross(77, 19, 8, 3); px.label('tell them nothing', 74, 41); }
  } else if (bank) {
    px.outlined(() => kit.rr(56, 11, 42, 27, 3, GREY[1])); px.rect(56, 15, 42, 5, K); px.rect(60, 24, 22, 4, WHITE); px.outlined(() => px.rect(59, 31, 28, 4, GOLD[1]), RED[1]); for (let i = 0; i < 8; i++) px.rect(61 + i * 3 + (i > 3 ? 1 : 0), 32, 2, 2, K);
    px.label('ring your bank now', 76, 46);
  } else if (bill) {
    kit.letter(60, 3, 30, 36, { head: PURPLE, rows: [22, 18], from: 10, fold: false }); px.label('tax bill', 75, 23); px.rect(64, 30, 18, 1, BLUE[1]); px.rect(64, 33, 21, 1, GREY[1]);
    if (t > 0.8) px.label('still to pay', 75, 44.5);
    if (t > 0.87) px.label('check it on GOV.UK', 73, 51.5);
  } else { px.label('nothing to claim', 74, 16); kit.tick(74, 32, 9); }
}
