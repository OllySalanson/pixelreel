// "Why does DWP say I owe money?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// Nobody in it is laughed at, and nothing in it is a joke. After a change here: npm run drawn-reels -- why-does-dwp-say-i-owe-money.
import { BLUE, BROWN, CARD, GOLD, GREY, HAIR, K, letterKit, ORANGE, PAPER, PURPLE, RED, SKIN, STEEL, TEAL } from '../../answers/letter-kit.mjs';

export const title = 'A DWP LETTER';

const WALL = '#4f5d6e', UNDER = '#465362', WARM = '#6a5670', WARM2 = '#5d4b63', SKA = SKIN.tan, SKB = SKIN.brown;

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  const him = (x, y, how) => { kit.torso(x, y, BLUE, SKA); kit.head(x, y, SKA, { hair: HAIR.brown, cut: 'short', beard: true, ...how }); };

  // ================= 0: what was paid stands beside what should have been, and it may be wrong =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    him(21, 35, { lx: t > 0.4 ? 1 : 0, ly: t > 0.4 ? 0 : 1, mood: t < 0.72 ? 'worry' : 'flat' });
    kit.table();
    px.rect(50, 54, 52, 1, BROWN[1]);
    const n = Math.floor(E(0.22, 0.56) * 8.99);
    kit.stack(62, 53, 5, 19);
    kit.stack(88, 53, Math.min(5, n), 19);
    if (n > 5) kit.stack(88, 53 - 15, n - 5, 19, ORANGE);
    px.label('should be', 62, 56.5);   // on the table, as the Play key covers the middle
    if (n > 5) px.label('paid', 88, 56.5);
    if (t > 0.72) for (const u of [82, 88, 94]) px.label('?', u, 33.5);
    const hands = kit.holding(21, 63, 51, 23, BLUE, SKA);
    kit.letter(10, 46, 23, 22, { head: TEAL, rows: [16, 12, 15, 9] });
    hands();
    return;
  }

  // ================= 1: somebody moves in, or somebody types one nought too many =================
  if (scene === 1) {
    px.rect(0, 0, 54, 61, WARM); px.rect(0, 47, 54, 14, WARM2); px.rect(54, 0, 53, 61, WALL); px.rect(54, 47, 53, 14, UNDER);
    // two toothbrushes where there was one
    px.rect(0, 53, 54, 1, K); px.rect(0, 54, 54, 7, GREY[2]); px.rect(0, 54, 54, 1, '#ffffff');
    const brush = (x, y, lean, k) => { px.outlined(() => { px.line(x, y, x + lean, y + 26, k[1], 3); px.rect(x - 2, y - 4, 4, 9, k[1]); }); px.rect(x + 2, y - 4, 3, 8, '#ffffff'); px.outlined(() => px.rect(x + 2, y - 4, 3, 8, '#ffffff')); px.line(x - 1, y + 5, x - 1 + lean, y + 24, k[2], 1); };
    const two = E(0.34, 0.46);
    if (two > 0) brush(33, R(20 - 40 * (1 - two)), -5, ORANGE);
    brush(20, 19, 5, TEAL);
    px.outlined(() => px.poly([[17, 36], [37, 36], [35, 53], [19, 53]], '#cfe6ea')); px.poly([[32, 37], [36, 37], [34, 53], [31, 53]], GREY[1]); px.rect(20, 38, 2, 12, '#ffffff');
    if (two >= 1) px.label('something changed', 27, 7);
    px.rect(54, 0, 1, 61, K);
    // a screen, and what is typed on it
    {
      px.outlined(() => { kit.rr(60, 13, 42, 28, 2, '#30384c'); px.rect(77, 41, 8, 5, STEEL[1]); px.rect(71, 46, 20, 2, STEEL[1]); }); px.rect(62, 15, 38, 24, PAPER[2]);
      // the note says five pounds, and fifty is what goes in
      const typed = '£50'.slice(0, t < 0.56 ? 0 : t < 0.62 ? 1 : t < 0.72 ? 2 : 3);
      if (typed.length > 2) px.rect(88, 18, 11, 16, '#ffd9a8');
      kit.big(typed.slice(0, 2), 65, 19, 2, K); if (typed.length > 2) kit.big('0', 89, 19, 2, RED[1]);
      if (typed.length < 3 && Math.floor(S * 2) % 2) px.rect(65 + typed.length * 12, 33, 9, 2, K);
      px.outlined(() => px.rect(56, 34, 16, 12, '#ffe08a')); px.rect(56, 34, 16, 2, '#f2c95c'); kit.big('£5', 59, 37, 1, K);
      px.outlined(() => px.rect(63, 51, 36, 6, STEEL[2])); for (let i = 0; i < 9; i++) for (const v of [52, 54]) px.rect(65 + i * 4 - (v === 54 ? 1 : 0), v, 3, 1, PAPER[2]);
      const dab = R(2 * Math.abs(Math.sin(S * 5))) * (t > 0.54 && t < 0.76 ? 1 : 0);
      if (t > 0.5) { px.outlined(() => kit.limb(112, 64, 4.6, 101, 57, 4, STEEL)); kit.hand('p', 86, 47 - dab, SKB); }
      if (t > 0.74) px.label('a mistake', 81, 7);
    }
    return;
  }

  // ================= 2: one letter, three things to find in it =================
  if (scene === 2) {
    kit.room(WARM, WARM2);
    him(17, 34, { lx: 1, ly: t < 0.4 ? 0 : 1, mood: 'flat' });
    kit.letter(37, 4, 66, 60, { head: TEAL, rows: [], fold: false });
    const row = (i, at, words) => {
      const v = 13 + i * 16, on = t > at, k = E(at, at + 0.08);
      px.outlined(() => px.rect(41, v, 56, 13, on ? '#ffe9b0' : PAPER[1]), on ? GOLD[0] : PAPER[0]);
      if (!on) { px.rect(56, v + 4, 30, 1, GREY[1]); px.rect(56, v + 8, 22, 1, GREY[1]); return; }
      px.label(words, 73, v + 6.6); kit.tick(98, v + 4, 5, k);
    };
    row(0, 0.34, 'how much'); row(1, 0.54, 'what for'); row(2, 0.74, 'which dates');
    if (t > 0.34) kit.coin(48, 19, 4.4);
    if (t > 0.54) { px.outlined(() => { px.poly([[43, 35], [48, 30], [53, 35]], RED[1]); px.rect(44, 35, 9, 6, PAPER[2]); }); px.rect(47, 37, 3, 4, BROWN[2]); }
    if (t > 0.74) { px.outlined(() => px.rect(44, 47, 9, 9, '#ffffff')); px.rect(44, 47, 9, 3, RED[1]); for (const v of [52, 54]) for (const u of [45, 47, 49, 51]) px.set(u, v, GREY[0]); }
    return;
  }

  // ================= 3: the first letter out of the pile, a month from its date, and somebody looks again =================
  if (scene === 3) {
    kit.room(WALL, UNDER);
    kit.table(52);
    const out = E(0.14, 0.28), when = E(0.36, 0.46), again = E(0.58, 0.68);
    // the pile, newest in front; the first of them comes up out of the back
    const v = R(26 - 11 * out);
    kit.letter(13, v, 20, 27, { head: TEAL, rows: [14, 11, 13], fold: false }); if (out > 0) px.outlined(() => px.rect(22, v + 2, 13, 8, GOLD[1]), GOLD[0]);
    kit.letter(8, 27, 20, 26, { head: RED, rows: [14, 12, 9, 13, 11], fold: false }); kit.letter(4, 32, 20, 21, { head: RED, rows: [14, 10, 13], fold: false });
    if (out >= 1) { px.label('1st', 28.5, v + 6); px.label('first letter', 21, 8); }
    if (when > 0) {
      const y = R(13 - 60 * (1 - when)), days = Math.floor(E(0.46, 0.6) * 28.99);
      kit.calendar(41, y, 24, 32, 0, PURPLE);
      if (when >= 1) for (let i = 0; i < 28; i++) px.rect(43 + (i % 7) * 3, 23 + Math.floor(i / 7) * 3, 2, 2, i < days ? GOLD[1] : GREY[2]);
      if (t > 0.5) px.label('1 month', 53, 8);
    }
    if (again > 0) {
      const u = 82 + 40 * (1 - again);
      kit.letter(u - 9, 20, 22, 30, { head: TEAL, rows: [15, 12, 16, 10, 14], fold: false });
      kit.glass(u + 3 + 3 * Math.sin(S * 1.4), 33 + 3 * Math.cos(S * 1.4), 7, () => { for (let i = 0; i < 3; i++) px.rect(R(u + 3 * Math.sin(S * 1.4)) - 1, R(33 + 3 * Math.cos(S * 1.4)) - 4 + i * 4, i === 1 ? 6 : 9, 2, GREY[0]); });
      if (again >= 1) px.label('look again', 86, 8);
    }
    return;
  }

  // ================= 4: two people talking, and a tall pile that turns into small ones =================
  if (scene === 4) {
    px.rect(0, 0, 107, 61, WARM); px.rect(0, 42, 107, 19, WARM2);
    const less = E(0.62, 0.78), two = t > 0.56;
    him(18, 30, { lx: 1, ly: 0, mood: t < 0.3 ? 'worry' : less >= 1 ? 'smile' : 'flat' });
    if (t > 0.26) kit.calling(18, 30, BLUE, SKA, true);
    // whoever answers, with a headset
    if (t > 0.3) {
      const x = 88 + R(30 * (1 - E(0.3, 0.42)));
      kit.torso(x, 30, TEAL, SKIN.dark); kit.head(x, 30, SKIN.dark, { hair: HAIR.black, cut: 'curly', lx: -1, ly: 0, mood: two ? 'smile' : 'flat' });
      px.outlined(() => px.rect(x - 13, 29, 4, 7, STEEL[2])); px.line(x - 11, 36, x - 5, 40, STEEL[2], 1); px.rect(x - 5, 39, 2, 2, K);
    }
    kit.table();
    px.rect(40, 54, 28, 1, BROWN[1]);
    // no less of it: the same twelve coins, a few at a time
    if (less > 0) for (const [u, n] of [[42, R(4 * Math.min(1, less * 2))], [64, R(4 * Math.max(0, less * 2 - 1))]]) kit.stack(u, 53, n, 9, ORANGE);
    kit.stack(53, 53, 12 - (less > 0 ? R(4 * Math.min(1, less * 2)) + R(4 * Math.max(0, less * 2 - 1)) : 0), less > 0 ? 9 : 19, ORANGE);
    if (t < 0.5) px.label('too much', 53, 9); else if (less > 0.4) px.label('a bit at a time', 53, 9);
    return;
  }

  // ================= 5: a full drawer; what they can do if nobody answers; and he rings =================
  kit.room(WALL, UNDER, 61);
  const ring = E(0.8, 0.88);
  if (ring < 0.5) {
    // the drawer, shut on its letters
    const pull = R(5 * (1 - E(0.04, 0.12)));
    px.outlined(() => px.rect(3, 20, 48, 45, BROWN[2])); px.rect(1, 18, 52, 3, BROWN[3]); px.outlined(() => px.rect(1, 18, 52, 3, BROWN[3]));
    [[7, 13], [18, 10], [29, 14], [38, 11]].forEach(([u, v], i) => { px.outlined(() => px.poly([[u, 27], [u + 1, v + pull + 9], [u + 11, v + pull + 7 + (i % 2) * 3], [u + 10, 27]], i % 2 ? CARD[1] : PAPER[2])); });
    px.outlined(() => px.rect(5, 26, 44, 15, BROWN[3])); px.rect(5, 26, 44, 1, '#d29a68'); px.rect(5, 40, 44, 1, BROWN[1]); px.outlined(() => px.rect(22, 32, 10, 3, GOLD[1]));
    px.outlined(() => px.rect(5, 45, 44, 15, BROWN[3])); px.rect(5, 45, 44, 1, '#d29a68'); px.outlined(() => px.rect(22, 51, 10, 3, GOLD[1]));
  } else { him(25, 33, { lx: 1, ly: 0, mood: 'flat' }); kit.calling(25, 33, BLUE, SKA, true); }
  px.rect(56, 0, 51, 61, WARM); px.rect(56, 0, 1, 61, K);
  const from = (i, at, words) => {
    if (t < at) return;
    const v = 13 + i * 18, k = E(at + 0.02, at + 0.12);
    px.outlined(() => kit.rr(60, v - 6, 43, 14, 2, ring > 0.5 && i ? WARM2 : PAPER[1])); px.label(words, 77, v + 1);
    if (ring <= 0.5 || !i) kit.coin(96 + 5 * k, v + 1, 4.4);
  };
  from(0, 0.2, 'benefits'); from(1, 0.56, 'wages'); from(2, 0.66, 'bank');
  if (ring > 0.5) { px.label('ring first', 25, 7); }
}
