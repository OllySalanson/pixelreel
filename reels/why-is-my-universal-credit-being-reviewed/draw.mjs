// "Why is my Universal Credit being reviewed?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// Nobody in it is laughed at, and nobody is hunted: whoever does the review is a person who can help. After a change here: npm run drawn-reels -- why-is-my-universal-credit-being-reviewed.
import { BLUE, BROWN, GOLD, GREEN, GREY, HAIR, K, letterKit, ORANGE, PAPER, PURPLE, RED, SKIN, STEEL, TEAL, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#54618c', UNDER = '#49557d', WARM = '#6a5670', WARM2 = '#5d4b63', SKA = SKIN.brown, SKB = SKIN.light;

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  const her = (x, y, how) => { kit.torso(x, y, ORANGE, SKA); kit.head(x, y, SKA, { hair: HAIR.black, cut: 'curly', ...how }); };
  const agent = (x, y, how) => {
    kit.torso(x, y, TEAL, SKB); kit.head(x, y, SKB, { hair: HAIR.red, cut: 'short', ...how });
    px.outlined(() => px.rect(x - 13, y - 1, 4, 7, STEEL[2])); px.line(x - 11, y + 6, x - 5, y + 10, STEEL[2], 1); px.rect(x - 5, y + 9, 2, 2, K);
  };
  /** A laptop with its screen's middle to draw in: 40 by 25, from (x + 2, y + 2). */
  const laptop = (x, y) => { px.outlined(() => { kit.rr(x, y, 44, 30, 2, '#30384c'); px.poly([[x - 3, y + 36], [x + 46, y + 36], [x + 43, y + 30], [x, y + 30]], STEEL[1]); }); px.rect(x + 2, y + 2, 40, 25, PAPER[2]); };

  // ================= 0: a row of people, and the glass stops at one as it could at any =================
  if (scene === 0) {
    kit.room(WALL, UNDER, 48);
    const at = 14 + 79 * E(0.12, 0.42) - 53 * E(0.46, 0.62), good = t > 0.72;
    const crowd = [[14, GREEN, SKIN.light, { hair: HAIR.grey, cut: 'bald', beard: true }], [40, ORANGE, SKA, { hair: HAIR.black, cut: 'curly' }], [66, PURPLE, SKIN.tan, { hair: HAIR.brown, cut: 'bun' }], [93, BLUE, SKIN.dark, { hair: HAIR.black, cut: 'short', glasses: true }]];
    crowd.forEach(([x, c, k, how], i) => { kit.torso(x, 36, c, k); kit.head(x, 36, k, { ...how, lx: Math.sign(R((at - x) / 12)), ly: 0, mood: i === 1 && t > 0.6 ? good ? 'smile' : 'oh' : 'flat' }); });
    // the glass goes along over their heads, with the amount in it
    const y = 11 + R(Math.sin(S * 3));
    kit.glass(at, y, 8, () => kit.coin(at, y, 5));
    if (good) px.label('nothing wrong', 76, 9);
    return;
  }

  // ================= 1: a message, and the two things it asks for =================
  if (scene === 1) {
    kit.room(WARM, WARM2);
    kit.table();
    laptop(6, 14);
    px.rect(8, 16, 40, 5, TEAL[1]); px.rect(10, 18, 12, 1, WHITE);
    const m = E(0.16, 0.26), a = E(0.62, 0.72), b = E(0.78, 0.88);
    if (m > 0) { const w = R(34 * m); px.outlined(() => px.rect(11, 25, w, 13, '#ffe08a'), GOLD[0]); if (m >= 1) { px.rect(14, 28, 26, 1, GREY[0]); px.rect(14, 31, 21, 1, GREY[0]); px.rect(14, 34, 24, 1, GREY[0]); } }
    if (m >= 1) { px.outlined(() => kit.disc(46, 14, 5, RED[1])); kit.big('1', 44, 11, 1, WHITE); }
    px.label('journal', 28, 7);
    if (a > 0) { const x = R(62 + 50 * (1 - a)); kit.letter(x + 3, 12, 17, 22, { head: TEAL, rows: [11, 8, 10, 6], fold: false }); kit.letter(x - 1, 16, 17, 22, { head: PURPLE, rows: [11, 9, 11, 7], fold: false }); if (a >= 1) px.label('papers', x + 9, 46); }
    if (b > 0) { const x = R(89 + 30 * (1 - b)), j = t < 0.96 ? R(Math.sin(S * 24)) : 0; kit.phone(x + j, 13, 14, 26); px.outlined(() => px.sprite(['gg...', 'gg...', '.gg..', '..ggg', '...gg'], x + 4 + j, 22, { g: GREEN[1] })); if (b >= 1) px.label('a call', x + 6, 46); }
    return;
  }

  // ================= 2: a statement: the pen that would cross things out is what is crossed out =================
  if (scene === 2) {
    kit.room(WALL, UNDER, 61);
    px.rect(0, 0, 107, 61, BROWN[2]); for (const v of [14, 30, 46]) px.rect(0, v, 107, 1, BROWN[1]);
    kit.letter(5, 3, 48, 62, { head: TEAL, rows: [], fold: false });
    for (let i = 0; i < 6; i++) { px.rect(9, 16 + i * 7, [22, 17, 24, 14, 20, 18][i], 2, GREY[1]); px.rect(39, 16 + i * 7, 8, 2, i % 2 ? RED[1] : GREEN[1]); }
    const pen = E(0.24, 0.34) - E(0.5, 0.58);
    if (pen > 0) {
      const u = 30 + 60 * (1 - pen), v = 32 + 20 * (1 - pen);
      px.outlined(() => kit.limb(u + 40, v + 32, 5, u + 14, v + 14, 4, ORANGE)); px.outlined(() => px.line(u, v, u + 9, v + 9, K, 4)); px.rect(u - 1, v - 1, 3, 3, STEEL[0]); kit.hand('f', u + 6, v + 6, SKA);
      if (t > 0.36) kit.cross(u, v, R(9 * E(0.36, 0.42)), 3);
    }
    if (t < 0.6) px.label(t < 0.24 ? 'bank statement' : 'just as it is', 80, 9);
    if (t > 0.5) kit.tick(44, 55, 7, E(0.5, 0.58));
    // what else they may ask about
    [['rent', 0.64, RED], ['pay', 0.72, GREEN], ['savings', 0.8, GOLD], ['childcare', 0.88, PURPLE]].forEach(([words, from, c], i) => {
      const k = E(from, from + 0.07); if (k <= 0) return;
      const x = R(60 + 50 * (1 - k)), v = 4 + i * 14; px.outlined(() => px.rect(x, v, 42, 11, PAPER[2])); px.rect(x, v, 4, 11, c[1]); if (k >= 1) px.label(words, x + 23, v + 5.6);
    });
    return;
  }

  // ================= 3: the money goes on coming; three things that would turn it off =================
  if (scene === 3) {
    kit.room(WARM, WARM2);
    const off = [0.44, 0.6, 0.76], shut = t > 0.44;
    her(20, 38, { lx: 0, ly: shut ? 0 : -1, mood: shut ? 'worry' : t > 0.16 ? 'smile' : 'flat' });
    // a tap over her hands, and coins out of it
    px.rect(0, 8, 42, 6, STEEL[1]); px.rect(0, 8, 42, 1, STEEL[2]); px.rect(0, 14, 42, 1, K); px.rect(0, 7, 42, 1, K);
    px.outlined(() => { px.rect(38, 8, 8, 6, STEEL[1]); px.rect(40, 14, 6, 5, STEEL[1]); }); px.rect(41, 14, 1, 5, STEEL[2]);
    px.outlined(() => { px.rect(23, 4, 3, 4, STEEL[0]); px.rect(shut ? 22 : 17, 2, shut ? 5 : 15, 3, RED[1]); }); px.rect(shut ? 22 : 17, 2, shut ? 5 : 15, 1, RED[2]);
    kit.table();
    if (!shut) for (let i = 0; i < 3; i++) { const f = (S * 0.9 + i / 3) % 1; kit.coin(43, 23 + 24 * f * f, 3.4); }
    kit.stack(43, 53, 3 + Math.floor(Math.min(1, t / 0.44) * 3.99), 11);
    if (!shut) { px.label('still paid', 80, 28); return; }
    px.label('it can stop if', 80, 6);
    [['no papers', 0], ['missed call', 1], ['not eligible', 2]].forEach(([words, i]) => {
      const k = E(off[i], off[i] + 0.08); if (k <= 0) return;
      const x = R(58 + 55 * (1 - k)), v = 13 + i * 14; px.outlined(() => px.rect(x, v, 46, 11, PAPER[2])); px.rect(x, v, 46, 1, WHITE); px.rect(x, v, 3, 11, RED[1]); if (k >= 1) px.label(words, x + 24.5, v + 5.6);
    });
    return;
  }

  // ================= 4: she writes before the day comes, and somebody answers =================
  if (scene === 4) {
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 42, 107, 19, UNDER);
    const two = E(0.5, 0.62), said = t > 0.26, back = t > 0.78;
    her(19, 34, { lx: 1, ly: said ? 0 : 1, mood: back ? 'smile' : 'worry' });
    if (two > 0) agent(R(88 + 40 * (1 - two)), 34, { lx: -1, ly: 0, mood: back ? 'smile' : 'flat' });
    kit.table();
    // the day, still ahead
    const y = 27; px.outlined(() => px.rect(42, y, 24, 21, PAPER[2])); px.rect(42, y, 24, 5, RED[1]); px.rect(42, y, 24, 1, RED[2]);
    for (let i = 0; i < 12; i++) { const u = 44 + (i % 4) * 5.3, v = y + 7 + Math.floor(i / 4) * 5; px.rect(u, v, 4, 4, i === 10 ? RED[1] : i < 5 ? GREY[1] : GREY[2]); }
    if (said) { const long = t < 0.5; px.outlined(() => kit.rr(33, 4, long ? 48 : 30, 14, 3, PAPER[2])); px.poly([[36, 17], [42, 17], [32, 23]], PAPER[2]); px.label(long ? "can't find it" : 'help?', long ? 57 : 48, 11); }
    if (back) { px.outlined(() => kit.rr(71, 1, 34, 13, 3, TEAL[2])); px.poly([[90, 13], [96, 13], [90, 18]], TEAL[2]); px.label('I can help', 88, 7.5); }
    return;
  }

  // ================= 5: three ways it can come out, and a month to say it is wrong =================
  kit.room(WARM, WARM2);
  const late = E(0.68, 0.76);
  if (t < 0.17) { laptop(31, 12); px.rect(33, 14, 40, 5, TEAL[1]); px.rect(35, 16, 12, 1, WHITE); const w = R(34 * E(0.03, 0.12)); if (w > 0) px.outlined(() => px.rect(36, 23, w, 13, '#ffe08a'), GOLD[0]); if (w > 33) { px.rect(39, 26, 26, 1, GREY[0]); px.rect(39, 29, 21, 1, GREY[0]); px.rect(39, 32, 24, 1, GREY[0]); } kit.table(); return; }
  if (late < 0.5) {
    [['up', 0.18, GREEN], ['down', 0.27, RED], ['the same', 0.36, BLUE]].forEach(([words, from, c], i) => {
      const k = E(from, from + 0.07); if (k <= 0) return;
      const x = 19 + i * 34.5, v = R(10 - 60 * (1 - k)) + R(60 * late);
      px.outlined(() => kit.rr(x - 15, v, 31, 32, 3, i === 1 && t > 0.5 ? '#ffe08a' : PAPER[2]));
      if (i === 2) { px.outlined(() => { px.rect(x - 8, v + 11, 17, 4, c[1]); px.rect(x - 8, v + 19, 17, 4, c[1]); }); } else kit.arrow(x, i ? v + 7 : v + 27, i ? Math.PI / 2 : -Math.PI / 2, 20, c[1], 3, 9);
      if (k >= 1) px.label(words, x + 0.5, 49);
    });
    kit.table();
    return;
  }
  her(20, 33, { lx: 1, ly: 0, mood: 'flat' });
  kit.table();
  const days = Math.floor(E(0.8, 0.92) * 28.99);
  px.outlined(() => px.rect(41, 14, 27, 34, PAPER[2])); px.rect(41, 14, 27, 7, PURPLE[1]); px.rect(41, 14, 27, 1, PURPLE[2]);
  for (let i = 0; i < 28; i++) px.rect(44 + (i % 7) * 3, 24 + Math.floor(i / 7) * 5, 2, 4, i < days ? GOLD[1] : GREY[2]);
  px.label('1 month', 54, 8);
  if (t > 0.86) { kit.letter(78, 16, 24, 32, { head: TEAL, rows: [16, 12, 17, 10, 14, 9], fold: false }); const u = 88 + 4 * Math.sin(S * 1.4), v = 31 + 3 * Math.cos(S * 1.4); kit.glass(u, v, 7, () => { for (let i = -1; i < 2; i++) px.rect(R(u) - 4, R(v) + i * 4, i ? 7 : 9, 2, GREY[0]); }); px.label('look again', 87, 8); }
}
