// "Why has my tax code gone down?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// Green is pay with no tax on it, and orange is pay that is taxed, all through it. After a change here: npm run drawn-reels -- why-has-my-tax-code-gone-down.
import { BLUE, GOLD, GREEN, GREY, HAIR, K, letterKit, ORANGE, PAPER, PURPLE, RED, SKIN, STEEL, TEAL, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#4a5f7c', UNDER = '#3f526c', WARM = '#6a5a7a', WARM2 = '#5c4e6b', SKA = SKIN.dark, PINK = ['#b5596c', '#e8889a', '#f9b9c3'];

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  const her = (x, y, how) => { kit.torso(x, y, PURPLE, SKA); kit.head(x, y, SKA, { hair: HAIR.grey, cut: 'curly', glasses: true, ...how }); };
  /** A code on a slip of white paper, as it stands on a payslip, its second figure red where it has gone down. */
  const slip = (text, x, y, down = false) => {
    const w = kit.wide(text) + 8, x0 = R(x - w / 2);
    px.outlined(() => px.rect(x0, y, w, 13, PAPER[2])); px.rect(x0, y + 12, w, 1, PAPER[0]);
    if (down) px.rect(x0 + 9, y + 2, 7, 9, '#ffd9a8');
    kit.big(text, x0 + 4, y + 3, 1, K); if (down) kit.big(text[1], x0 + 10, y + 3, 1, RED[1]);
  };
  /** HMRC's arm, in a grey suit, from the right. */
  const theirs = (kind, x, y) => { px.outlined(() => kit.limb(x + 44, y + 12, 5, x + 14, y + 4, 4, STEEL)); kit.hand(kind, x, y, SKIN.light); };

  // ================= 0: the line between pay with no tax on it and pay that is taxed is pushed down =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    const push = E(0.16, 0.34), other = E(0.6, 0.68), owed = E(0.82, 0.9), line = R(22 + 15 * push);
    her(20, 33, { lx: 1, ly: t > 0.16 && t < 0.4 ? 1 : 0, mood: push > 0.5 ? 'worry' : 'flat' });
    kit.table();
    px.outlined(() => px.rect(40, 8, 24, 46, GREEN[1]));
    for (let v = 8; v < 54; v += 5) { const k = v < line ? ORANGE : GREEN; for (let i = 0; i < 5 && v + i < 54; i++) { const c = v + i < line ? ORANGE : GREEN; px.rect(40, v + i, 24, 1, i === 0 ? c[2] : i === 4 ? c[0] : c[1]); } for (let u = 43; u < 60; u += 4) if (v + 2 < 54) px.rect(u, v + 2, 2, 1, k[0]); }
    px.rect(38, line - 1, 28, 2, K); px.rect(38, line - 1, 28, 1, WHITE);
    px.label('no tax', 52, (line + 55) / 2); if (line > 24) px.label('taxed', 52, (line + 8) / 2);
    slip(push < 0.5 ? '1257L' : '1157L', 86, 2, push >= 0.5);
    if (t > 0.08 && t < 0.44) { const away = 46 * (1 - E(0.08, 0.16)) + 46 * E(0.36, 0.44); theirs('a', 59 + away, line - 6); }
    [['other money', other, 26, GOLD], ['tax owed', owed, 41, RED]].forEach(([words, k, y, c]) => {
      if (k <= 0) return;
      const x = R(69 + 42 * (1 - k)); px.outlined(() => px.rect(x, y, 36, 11, PAPER[2])); px.rect(x, y, 3, 11, c[1]); if (k >= 1) px.label(words, x + 19.5, y + 5.8);
    });
    return;
  }

  // ================= 1: a nought on the end of each code, and what is between them =================
  if (scene === 1) {
    kit.room(WARM, WARM2, 47);
    const two = E(0.02, 0.08), nought = [E(0.27, 0.33), E(0.48, 0.53)], money = [E(0.34, 0.38), E(0.54, 0.58)], less = t > 0.66;
    const row = (figures, y, i) => {
      px.outlined(() => px.rect(5, y, 92, 19, PAPER[2])); px.rect(5, y + 18, 92, 1, PAPER[0]);
      if (i && less) px.rect(29, y + 1, 13, 17, '#ffd9a8');
      figures.split('').forEach((ch, n) => kit.big(ch, [18, 30, 42 + 10 * money[i], 54 + 10 * money[i]][n], y + 3, 2, i && less && n === 1 ? RED[1] : K));
      if (money[i] >= 1) { kit.big('£', 6, y + 3, 2, GREEN[0]); px.rect(45, y + 14, 3, 3, K); px.rect(44, y + 16, 2, 2, K); }
      const k = nought[i], last = 66 + 10 * money[i];
      if (k < 0.5) kit.big('L', last, y + 3, 2, BLUE[0]);
      if (k > 0) { const v = R(y + 1 - 30 * (1 - k)); px.outlined(() => px.rect(last, v, 13, 17, GREEN[2])); kit.big('0', last + 2, v + 2, 2, K); }
    };
    if (two > 0) row('1157', R(25 + 40 * (1 - two)), 1);
    row('1257', 3, 0);
    if (less && t < 0.82) px.label('£1,000 less', 53, 53);
    if (t >= 0.82) { px.label('£17 more a month', 53, 53); for (const x of [14, 92]) kit.coin(x, 53, 4.4); }
    return;
  }

  // ================= 2: the money for the heating goes back, a coin at a time =================
  if (scene === 2) {
    kit.room(WALL, UNDER);
    // the window, with snow going by, and the radiator under it
    px.outlined(() => px.rect(43, 4, 25, 23, PAPER[2])); px.rect(45, 6, 21, 19, '#23324f');
    for (let i = 0; i < 11; i++) { const v = (i * 7.3 + S * (3 + (i % 3))) % 19; px.set(45 + ((i * 11) % 21), 6 + v, WHITE); }
    px.rect(55, 6, 1, 19, PAPER[1]); px.rect(45, 15, 21, 1, PAPER[1]); px.rect(41, 27, 29, 1, K); px.rect(41, 26, 29, 1, WHITE);
    const paid = E(0.02, 0.13), over = t > 0.22 && t < 0.46, gone = E(0.48, 1) * 5.6, back = Math.floor(gone), left = 7 - back;
    her(20, 33, { lx: 1, ly: t < 0.14 ? 0 : 1, mood: t < 0.22 && paid > 0.8 ? 'smile' : t > 0.36 ? 'worry' : 'flat' });
    kit.table();
    kit.stack(55, R(51 - 46 * (1 - paid)), paid < 1 ? 7 : left, 19);
    if (paid >= 1 && t < 0.22) { px.label('winter fuel', 88, 36); px.label('£200', 88, 45); }
    if (over) { px.outlined(() => px.rect(72, 6, 34, 21, PAPER[2])); px.rect(72, 6, 34, 1, WHITE); px.label('over', 89, 12); px.label('£35,000', 89, 21); }
    if (gone > 0) { const f = gone % 1; if (f > 0.15) kit.coin(60 + 31 * f, 48 - 3 * left + (3 * left - 12) * f - Math.max(6, 18 - 3 * left) * Math.sin(f * 3.1), 3.6); }
    // the box it all goes back into
    const box = E(0.38, 0.46);
    if (box > 0) { const x = R(79 + 32 * (1 - box)); px.outlined(() => px.rect(x, 36, 27, 18, BLUE[1])); px.rect(x, 36, 27, 2, BLUE[2]); px.rect(x + 22, 38, 5, 16, BLUE[0]); px.rect(x + 6, 36, 15, 2, K); if (box >= 1) px.label('HMRC', 92, 47); }
    if (t > 0.83) px.label('£17 a month', 88, 9);
    return;
  }

  // ================= 3: four other things it can be, one at a time =================
  if (scene === 3) {
    const tiles = [[0, 0, WALL, 0.13], [54, 0, WARM, 0.27], [0, 31, WARM, 0.56], [54, 31, WALL, 0.84]], names = ['savings', 'State Pension', 'company car', 'tax owed'];
    tiles.forEach(([x, y, c, from], i) => {
      px.rect(x, y, 53, 30, c); const k = E(from, from + 0.07); if (k <= 0) { kit.big('?', x + 22, y + 9, 2, i % 3 ? '#8a7a9a' : '#6d82a0'); return; }
      const at = x + 26, foot = y + 20;
      if (i === 0) {
        if (t < 0.28) kit.coin(at, y + 1 + 6 * ((S * 0.9) % 1), 2.4);
        { px.outlined(() => { px.rect(at - 7, foot - 4, 3, 4, PINK[0]); px.rect(at + 4, foot - 4, 3, 4, PINK[0]); px.ellipse(at, foot - 8, 10, 6, PINK[1]); px.poly([[at - 8, foot - 11], [at - 8, foot - 16], [at - 4, foot - 13]], PINK[1]); px.rect(at - 14, foot - 10, 5, 5, PINK[2]); }); px.ellipse(at - 1, foot - 11, 5, 1, PINK[2]); px.rect(at - 6, foot - 10, 1, 2, K); px.rect(at - 2, foot - 14, 5, 1, K); px.rect(at - 12, foot - 8, 1, 2, PINK[0]); }
      }
      if (i === 1) { px.outlined(() => { kit.rr(at - 9, foot - 16, 19, 17, 3, '#cfe6ea'); px.rect(at - 7, foot - 18, 15, 3, GREY[2]); }); const f = R(12 * E(0.32, 0.46)); px.rect(at - 7, foot - 1 - f, 15, f + 1, GOLD[1]); for (let v = foot - 1; v > foot - 1 - f; v -= 3) for (let u = at - 6; u < at + 7; u += 4) px.rect(u, v, 2, 1, GOLD[0]); }
      if (i === 2) {
        const roll = R(3 * Math.sin(S * 2)), u = at + roll;
        px.outlined(() => { px.poly([[u - 9, foot - 8], [u - 5, foot - 15], [u + 6, foot - 15], [u + 10, foot - 8]], TEAL[1]); kit.rr(u - 17, foot - 9, 34, 7, 2, TEAL[1]); });
        px.poly([[u - 6, foot - 9], [u - 4, foot - 13], [u, foot - 13], [u, foot - 9]], '#cfe6ea'); px.poly([[u + 2, foot - 9], [u + 2, foot - 13], [u + 5, foot - 13], [u + 8, foot - 9]], '#cfe6ea'); px.rect(u - 15, foot - 8, 30, 1, TEAL[2]); px.rect(u + 14, foot - 7, 2, 2, GOLD[2]); px.rect(u - 16, foot - 7, 2, 2, RED[1]);
        for (const w of [-9, 9]) { px.outlined(() => kit.disc(u + w, foot - 2, 3, '#30384c')); px.set(u + w, foot - 2, GREY[2]); }
      }
      if (i === 3) { px.outlined(() => px.rect(at - 10, foot - 17, 21, 18, PAPER[2])); px.rect(at - 7, foot - 14, 4, 2, RED[1]); px.rect(at - 1, foot - 14, 8, 1, GREY[1]); kit.big('£', at - 2, foot - 9, 1, RED[1]); }
      px.label(names[i], at + 0.5, y + 25.5);
    });
    px.rect(53, 0, 1, 61, K); px.rect(0, 30, 107, 1, K);
    return;
  }

  // ================= 4: last year's interest, HMRC's guess as high as it, and what this year really brings =================
  if (scene === 4) {
    kit.room(WARM, WARM2);
    kit.table();
    const last = Math.floor(E(0.21, 0.37) * 9.99), guess = E(0.45, 0.55), real = Math.floor(E(0.61, 0.69) * 3.99), high = t > 0.76;
    kit.stack(20, 51, Math.min(9, last), 21); if (t > 0.21) px.label('last year', 20, 17);
    {
      const h = R(18 + 9 * guess); px.outlined(() => px.rect(43, 54 - h, 22, h, ORANGE[2]), ORANGE[0]); for (let v = 52; v > 55 - h; v -= 3) px.rect(44, v, 20, 1, ORANGE[1]);
      px.rect(47, 56 - h, 14, 16, ORANGE[2]); kit.big('?', 49, 57 - h, 2, K); px.label("HMRC's guess", 54, 47 - h);
    }
    if (t > 0.41 && t < 0.61) { const away = 50 * (1 - E(0.41, 0.46)) + 50 * E(0.55, 0.61); theirs('a', 60 + away, 37 - R(9 * guess)); }
    if (real > 0) { kit.stack(90, 51, real, 21); px.label('this year', 88, high ? 35 : 37); }
    if (high) { const k = E(0.76, 0.84); for (let u = 67; u < 67 + 36 * k; u += 4) px.rect(u, 26, 2, 1, RED[2]); if (k >= 1) px.label('too high', 88, 20); }
    return;
  }

  // ================= 5: what was taken off, line by line; and the one that is wrong is put right =================
  kit.room(WALL, UNDER);
  const wrong = t > 0.59, told = E(0.78, 0.87), good = t > 0.47 && !wrong;
  her(87, 33, { lx: -1, ly: 0, mood: good || t > 0.9 ? 'smile' : wrong && t < 0.78 ? 'worry' : 'flat' });
  kit.table();
  px.outlined(() => { kit.rr(5, 4, 58, 42, 2, '#30384c'); px.poly([[1, 53], [67, 53], [63, 46], [5, 46]], STEEL[1]); }); px.rect(7, 6, 54, 37, PAPER[2]); px.rect(7, 6, 54, 5, BLUE[1]); px.rect(9, 8, 14, 1, WHITE); px.rect(26, 49, 16, 2, STEEL[0]);
  for (let i = 0; i < 3; i++) {
    const v = 13 + i * 10, bad = wrong && i === 1, k = E(0.29 + i * 0.06, 0.35 + i * 0.06), fixed = bad && told >= 1;
    px.outlined(() => px.rect(10, v, 47, 8, bad && !fixed ? '#ffd0c8' : i === 1 && fixed ? '#d3f2dc' : PAPER[1]), PAPER[0]); px.rect(13, v + 2, [18, 22, 14][i], 1, GREY[0]); px.rect(13, v + 5, [11, 14, 17][i], 1, GREY[1]);
    if (bad && !fixed) kit.cross(49, v + 4, 3, 2); else if (k > 0) kit.tick(50, v + 3, 4, k);
  }
  if (t > 0.14 && t < 0.29) px.label('GOV.UK', 34, 57.5);
  if (good) px.label('nothing to do', 34, 57.5);
  if (t > 0.62 && told < 1) px.label('tell HMRC', 34, 57.5);
  if (told >= 1) { px.label('15 working days', 34, 57.5); }
}
