// "What does tax code 1257L mean?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// After a change here: npm run drawn-reels -- what-does-tax-code-1257l-mean.
import { BLUE, BROWN, GREEN, GREY, HAIR, K, letterKit, ORANGE, PAPER, PURPLE, RED, SKIN, STEEL, TEAL, YELLOW } from '../../answers/letter-kit.mjs';

export const title = '1257L';

const WALL = '#2f6b74', UNDER = '#275c65', SKA = SKIN.brown, SKB = SKIN.light;

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  const her = (x, y, how) => { kit.torso(x, y, YELLOW, SKA); kit.head(x, y, SKA, { hair: HAIR.black, cut: 'bun', ...how }); };
  /** A code on a slip of white paper, as it stands on a payslip. */
  const slip = (text, x, y, s, { mark = 0, c = K, pad = 3 } = {}) => {
    const w = kit.wide(text, s) + pad * 2, h = 7 * s + pad * 2, x0 = R(x - w / 2);
    px.outlined(() => px.rect(x0, y, w, h, PAPER[2])); px.rect(x0, y + h - 1, w, 1, PAPER[0]);
    if (mark) px.rect(R(x0 + pad + (text.length - mark) * 6 * s - s), y + pad - 1, mark * 6 * s + s, 7 * s + 2, '#ffd9a8');
    kit.big(text, x0 + pad, y + pad, s, c);
    return { x: x0, w, h };
  };

  // ================= 0: a jar filled to the line, with none taken out =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    her(20, 38, { lx: 1, ly: t > 0.5 ? 0 : 1, mood: t > 0.66 ? 'smile' : 'flat' });
    kit.table();
    // the coins drop in, and then the lid goes on
    const x = 69, full = E(0.04, 0.56) * 20, n = Math.floor(full + 0.001), lid = E(0.58, 0.68);
    px.rect(x - 20, 53, 42, 1, BROWN[1]);
    px.outlined(() => { kit.rr(x - 19, 23, 39, 31, 4, '#9fd0d4'); px.rect(x - 16, 20, 33, 4, '#9fd0d4'); });
    px.rect(x - 17, 24, 35, 28, '#3b7f88'); px.rect(x - 14, 20, 29, 4, '#3b7f88');
    const at = (i) => [x - 13 + (i % 5) * 6.3 + (Math.floor(i / 5) % 2 ? 1.5 : 0), 49 - Math.floor(i / 5) * 5.6];
    for (let i = 0; i < n; i++) kit.coin(...at(i), 3.6);
    if (n < 20) { const f = full % 1; kit.coin(at(n)[0], 18 + (at(n)[1] - 18) * f * f, 3.6); }
    px.rect(x - 17, 24, 2, 26, '#cfeaec');
    if (lid > 0) { const u = R(x - 18 + 58 * (1 - lid)); px.outlined(() => px.rect(u, 19, 37, 3, STEEL[2])); px.rect(u, 19, 37, 1, GREY[2]); }
    if (t > 0.2) { px.outlined(() => px.rect(x - 14, 41, 29, 10, PAPER[2])); px.label('£12,570', x, 46); }
    if (t > 0.7) px.label('no tax', 98, 44);
    kit.tick(98, 31, 6, E(0.7, 0.84));
    return;
  }

  // ================= 1: four figures, a nought on the end, and the money it makes; the L goes and stands by itself =================
  if (scene === 1) {
    kit.room(WALL, UNDER, 34);
    const shelf = (y) => { px.rect(0, y, 107, 1, K); px.rect(0, y + 1, 107, 4, BROWN[2]); px.rect(0, y + 1, 107, 1, BROWN[3]); };
    const card = (ch, x, y, k = null) => { x = R(x); y = R(y); px.outlined(() => px.rect(x, y, 14, 21, k ? k[2] : PAPER[2])); px.rect(x, y, 14, 2, k ? k[1] : BLUE[1]); px.rect(x + 12, y + 2, 2, 19, k ? k[1] : PAPER[1]); kit.big(ch, x + 2, y + 4, 2, K); };
    // the L goes up out of the way, the nought comes down in its place, then a pound sign and a comma: it is money
    const gone = E(0.2, 0.3), zero = E(0.32, 0.42), pound = E(0.46, 0.54), usual = E(0.64, 0.74);
    '1257'.split('').forEach((ch, i) => card(ch, 17 + i * 16 + (i > 1 ? 4 : 0), 11));
    if (gone < 1) card('L', 85, 11 - 36 * gone, YELLOW);
    if (zero > 0) card('0', 85, 11 - 36 * (1 - zero), GREEN);
    if (pound > 0) card('£', 1, 11 - 36 * (1 - pound), GREEN);
    if (pound > 0.6) px.outlined(() => { px.rect(49, 26, 2, 3, '#fff0c9'); px.rect(48, 29, 2, 2, '#fff0c9'); });
    shelf(32);
    if (usual > 0) { card('L', 20, 37 + 28 * (1 - usual), YELLOW); px.rect(0, 58, 107, 3, BROWN[2]); px.rect(0, 58, 107, 1, K); }
    if (usual >= 1) { px.label('the usual amount', 64, 47); kit.tick(97, 46, 5, E(0.76, 0.86)); }
    return;
  }

  // ================= 2: a month's pay: the part that is left alone, and what is over it =================
  if (scene === 2) {
    kit.room('#6b4d86', '#5e4278');
    kit.table();
    kit.calendar(4, 6, 31, 34, 0, PURPLE);
    const day = R(28 * E(0.02, 0.24)), s = 4;
    for (let i = 0; i < Math.min(day, 35); i++) { const u = 5 + (i % 7) * s, v = 16 + Math.floor(i / 7) * s; px.rect(u, v, 3, 3, GREY[0]); }
    if (t > 0.24) px.label('pay day', 19, 46);
    // the pay, landing coin by coin: eight that are left alone, and five over the line
    const low = 8, top = 5, n = Math.floor(E(0.18, 0.44) * (low + top) + 0.001), took = t > 0.76, away = E(0.76, 0.9), x = 66;
    px.rect(x - 14, 54, 30, 1, BROWN[1]);
    kit.stack(x, 53, Math.min(n, low), 25);
    if (n > low) kit.stack(x, 53 - low * 3, n - low - (took ? 1 : 0), 25, ORANGE);
    if (t > 0.46) {
      px.outlined(() => { px.rect(83, 30, 2, 24, GREEN[1]); px.rect(80, 30, 3, 2, GREEN[1]); px.rect(80, 52, 3, 2, GREEN[1]); });
      px.label('£1,050', 96, 38); px.label('no tax', 96, 47);
    }
    if (t > 0.64) {
      // one coin in five of what is over the line, as the basic rate is
      px.label('taxed', 45, 22);
      const hx = 76 + 34 * (1 - E(0.64, 0.75)) + 16 * away, hy = took ? 6 : 7;
      if (took) kit.stack(R(hx - 9), hy + 8, 1, 21, ORANGE);
      px.outlined(() => kit.limb(hx + 24, hy, 4.4, hx + 10, hy + 2, 4, STEEL));
      kit.hand('a', hx - 3, hy - 1, SKB, true);
    }
    return;
  }

  // ================= 3: the lamp goes off, and it is only a form with gaps in it =================
  if (scene === 3) {
    const calm = E(0.42, 0.52), flash = calm < 0.5 && Math.floor(S * 2.2) % 2 === 0;
    kit.room(flash ? '#5a3a50' : WALL, flash ? '#4e3246' : UNDER);
    her(19, 34, { lx: 1, ly: 0, mood: calm > 0.5 ? 'flat' : 'oh' });
    kit.table();
    const ends = t < 0.1 ? 'M1' : t < 0.18 ? 'W1' : t < 0.26 ? 'X' : 'M1', code = `1257L ${ends}`;
    slip(code, 70, 37, 1, { mark: ends.length, pad: 4 });
    // the lamp on it
    const lx = 70, v = 36;
    if (calm < 0.9) {
      if (flash) for (const a of [-2.6, -2.1, -1.57, -1.04, -0.5]) px.line(R(lx + 13 * Math.cos(a)), R(v - 6 + 13 * Math.sin(a)), R(lx + 19 * Math.cos(a)), R(v - 6 + 19 * Math.sin(a)), ORANGE[2], 1);
      px.outlined(() => { px.rect(lx - 9, v - 3, 19, 3, STEEL[1]); kit.rr(lx - 7, v - 14, 15, 11, 5, calm < 0.5 ? RED[1] : RED[0]); });
      px.rect(lx - 9, v - 3, 19, 1, STEEL[2]);
      if (calm < 0.5) { px.rect(lx - 4, v - 11, 2, 6, flash ? '#ffd0c4' : RED[2]); px.rect(lx + 1, v - 11, flash ? 3 : 1, 7, RED[2]); }
    }
    if (calm < 0.5) px.label('emergency code', 70, 9);
    if (t > 0.54) {
      // what it is waiting for: a form with two answers missing
      const up = E(0.54, 0.64), v = R(3 + 60 * (1 - up));
      kit.letter(46, v, 35, 33, { head: BLUE, rows: [], fold: false });
      [[9, 0], [12, 1], [20, 0], [23, 1]].forEach(([j, gap]) => { if (gap) px.outlined(() => px.rect(49, v + j + 1, 28, 5, '#ffe3b0'), ORANGE[1]); else px.rect(49, v + j, 18, 1, GREY[1]); });
      if (up > 0.95) { px.label('?', 63, v + 15.2); px.label('?', 63, v + 26.2); }
      if (t > 0.68) px.label('new job', 95, 20);
    }
    return;
  }

  // ================= 4: the ending drops off the code, and the coins come back =================
  if (scene === 4) {
    kit.room(WALL, UNDER);
    const off = E(0.4, 0.54), back = (i) => E(0.6 + i * 0.06, 0.74 + i * 0.06), out = (i) => E(0.04 + i * 0.07, 0.18 + i * 0.07);
    her(18, 34, { lx: 1, ly: 0, mood: t > 0.72 ? 'smile' : t < 0.4 ? 'worry' : 'flat' });
    // the tax office: a grey stone front with steps
    const x = 88;
    px.outlined(() => { px.poly([[x - 18, 33], [x, 24], [x + 18, 33]], GREY[1]); px.rect(x - 16, 33, 33, 21, GREY[1]); });
    px.poly([[x - 14, 32], [x, 26], [x + 14, 32]], GREY[2]); px.rect(x - 16, 34, 33, 2, GREY[0]);
    for (const u of [-14, -7, 4, 11]) { px.rect(x + u, 36, 4, 15, GREY[2]); px.rect(x + u + 3, 36, 1, 15, GREY[0]); }
    px.rect(x - 2, 42, 5, 9, STEEL[0]); px.rect(x - 18, 51, 37, 3, GREY[0]);
    kit.table();
    px.label('HMRC', x, 39);
    // the code, put right
    const w = kit.wide('1257L', 1), sx = 42, sy = 4;
    px.outlined(() => px.rect(sx, sy, off >= 1 ? w + 8 : w + 23, 15, PAPER[2])); px.rect(sx, sy + 14, off >= 1 ? w + 8 : w + 23, 1, PAPER[0]);
    kit.big('1257L', sx + 4, sy + 4, 1, K);
    if (off < 1) { px.rect(sx + w + 7, sy + 3, 14, 9, '#ffd9a8'); kit.big('M1', sx + w + 9, sy + 4 , 1, K); if (t > 0.34) kit.cross(sx + w + 14, sy + 7, 4); }
    kit.tick(sx + w + 14, sy + 6, 5, E(0.54, 0.62));
    // three coins go out, and come home
    [0, 1, 2].forEach((i) => {
      const go = out(i), come = back(i), f = go - come;
      if (go <= 0) return;
      const u = 36 + 46 * f, v = 47 - 11 * Math.sin(Math.PI * f);
      if (f < 0.99 && !(come >= 1)) kit.coin(u, v, 4.4);
      if (come >= 1) kit.coin(36 + i * 10, 49, 4.4);
    });
    if (t > 0.12 && t < 0.42) px.label('too much', 52, 27);
    if (t > 0.8) px.label('back to you', 51, 38);
    return;
  }

  // ================= 5: two people: one has nothing to do, the other hands over a P45 =================
  px.rect(0, 0, 53, 61, WALL); px.rect(0, 42, 53, 19, UNDER); px.rect(53, 0, 54, 61, '#6b4d86'); px.rect(53, 42, 54, 19, '#5e4278');
  her(26, 36, { lx: 0, ly: 0, mood: 'smile' });
  // a mug of tea
  px.outlined(() => kit.limb(9, 62, 4.6, 14, 56, 4, YELLOW)); px.outlined(() => kit.limb(43, 62, 4.6, 38, 56, 4, YELLOW));
  px.outlined(() => { px.rect(20, 47, 13, 13, RED[1]); px.rect(33, 50, 3, 6, RED[1]); }); px.rect(20, 47, 13, 1, RED[2]); px.rect(31, 48, 2, 12, RED[0]); px.rect(33, 52, 1, 2, '#fff0c9');
  kit.hand('g', 14, 49, SKA); kit.hand('f', 33, 52, SKA);
  slip('1257L', 20, 1, 1, { pad: 2 });
  kit.tick(45, 6, 5, E(0.2, 0.34));
  px.rect(53, 0, 1, 61, K);
  if (t > 0.3) {
    const give = E(0.42, 0.62);
    kit.torso(65, 36, TEAL, SKB); kit.head(65, 36, SKB, { hair: HAIR.red, cut: 'short', lx: 1, ly: 0, mood: give >= 1 ? 'smile' : 'flat' });
    // the P45, handed across to whoever pays them now
    const u = R(79 + 5 * give);
    px.outlined(() => kit.limb(110, 49, 4.6, 101, 46, 4, STEEL)); 
    kit.letter(u, 29, 19, 24, { head: GREEN, rows: [], from: 9, fold: false }); kit.lines(u + 3, 46, [12, 9]);
    px.label('P45', u + 9.5, 40);
    px.outlined(() => kit.limb(74, 62, 4.6, u + 1, 51, 4, TEAL)); kit.hand('g', u - 4, 42, SKB);
    if (give > 0.5) kit.hand('g', u + 16, 38, SKIN.dark, true);
    const ends = S % 3.6 < 1.2 ? '1257L M1' : S % 3.6 < 2.4 ? '1257L W1' : '1257L X';
    slip(ends, 80, 1, 1, { mark: ends.length - 6, pad: 2 });
  }
}
