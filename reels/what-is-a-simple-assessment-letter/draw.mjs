// "What is a Simple Assessment letter from HMRC?", each scene one big picture of its line. What it draws with is answers/letter-kit.mjs, on answers/grid.mjs; the words are in reel.json.
// Nobody in it is laughed at. After a change here: npm run drawn-reels -- what-is-a-simple-assessment-letter.
import { BLUE, BROWN, GOLD, GREY, HAIR, K, letterKit, ORANGE, PAPER, PURPLE, RED, SKIN, STEEL, TEAL, WHITE } from '../../answers/letter-kit.mjs';

export const title = null; // the picture has words of its own there

const WALL = '#3f6b6e', UNDER = '#365e61', WARM = '#7a5a4e', WARM2 = '#6b4e43', SKA = SKIN.light, PINK = ['#b5596c', '#e8889a', '#f9b9c3'];

export function draw(scene, t, px) {
  const kit = letterKit(px), { R, S } = kit, E = (a, b) => px.ease(a, b);
  const her = (x, y, how) => { kit.torso(x, y, PURPLE, SKA); kit.head(x, y, SKA, { hair: HAIR.grey, cut: 'bun', glasses: true, ...how }); };

  // ================= 0: the sum is written out by a hand that is not hers =================
  if (scene === 0) {
    kit.room(WALL, UNDER);
    her(20, 33, { lx: 1, ly: t > 0.2 && t < 0.8 ? 1 : 0, mood: t > 0.72 ? 'worry' : 'flat' });
    kit.letter(43, 3, 60, 62, { head: BLUE, rows: [], fold: false });
    // three lines of it, a rule under them, and what is left at the bottom
    const n = E(0.1, 0.5) * 3;
    for (let i = 0; i < 3; i++) {
      const v = 15 + i * 7, k = Math.min(1, Math.max(0, n - i));
      if (k > 0) { px.rect(48, v, R(24 * k), 2, GREY[1]); px.rect(82, v, R(15 * k), 2, i === 2 ? RED[1] : GREY[0]); }
    }
    if (n >= 3) px.rect(48, 36, 50, 1, K);
    const sum = E(0.52, 0.62);
    if (sum > 0) { px.outlined(() => px.rect(48, 40, R(50 * sum), 15, '#ffe08a'), GOLD[0]); if (sum >= 1) { kit.big('£236', 72, 44, 1, K); px.label('owed', 58, 47.6); } }
    if (t < 0.54) {
      const i = Math.min(2, Math.floor(n)), f = n >= 3 ? 1 : n % 1, u = f < 0.6 ? 48 + 24 * (f / 0.6) : 82 + 15 * ((f - 0.6) / 0.4), v = 16 + i * 7;
      px.outlined(() => { kit.limb(u + 40, v + 34, 5, u + 15, v + 15, 4, BLUE); }); px.outlined(() => px.line(u + 1, v, u + 9, v + 9, STEEL[2], 3)); px.set(u, v, K); kit.hand('f', u + 6, v + 7, SKIN.dark);
    }
    return;
  }

  // ================= 1: the State Pension, and what the savings earn; and the tax on them nobody took =================
  if (scene === 1) {
    px.rect(0, 0, 54, 61, WALL); px.rect(0, 47, 54, 14, UNDER); px.rect(54, 0, 53, 61, WARM); px.rect(54, 47, 53, 14, WARM2);
    px.rect(0, 53, 107, 1, K); px.rect(0, 54, 107, 7, BROWN[2]); px.rect(0, 54, 107, 1, BROWN[3]);
    // a pension: a jar that fills
    const full = E(0.08, 0.4), a = E(0.6, 0.7), b = E(0.78, 0.88);
    px.outlined(() => { kit.rr(15, 22, 25, 31, 4, '#cfe6ea'); px.rect(17, 19, 21, 3, GREY[2]); }); px.rect(18, 19, 19, 1, UNDER);
    const up = R(24 * full); px.rect(17, 50 - up, 21, up + 1, GOLD[1]); for (let v = 50; v > 50 - up; v -= 3) for (let u = 18 + (v % 2); u < 37; u += 4) px.rect(u, v, 2, 1, GOLD[0]);
    px.rect(18, 25, 1, 22, WHITE);
    if (full > 0 && full < 1) for (let i = 0; i < 2; i++) { const f = (S * 1.3 + i * 0.5) % 1; kit.coin(27, 14 + 10 * f, 2.6); }
    // savings: a pig, and what the bank adds to it
    const pig = 81, hop = Math.abs(Math.sin(S * 4)) * (t > 0.12 && t < 0.4 ? 1 : 0);
    px.outlined(() => {
      px.rect(pig - 11, 46, 5, 7, PINK[0]); px.rect(pig + 6, 46, 5, 7, PINK[0]); px.ellipse(pig, 38, 16, 11, PINK[1]); px.poly([[pig - 13, 32], [pig - 12, 23], [pig - 6, 28]], PINK[1]); kit.rr(pig - 21, 34, 9, 9, 3, PINK[2]);
    });
    px.ellipse(pig - 3, 32, 8, 3, PINK[2]); px.rect(pig - 19, 37, 2, 3, PINK[0]); px.rect(pig - 15, 37, 2, 3, PINK[0]); px.rect(pig - 10, 33, 2, 3, K); px.rect(pig - 3, 27, 9, 2, K); px.line(pig + 16, 36, pig + 19, 33, K, 1); px.line(pig + 19, 33, pig + 17, 31, K, 1);
    if (t > 0.1 && t < 0.42) { const f = (S * 0.8) % 1; kit.coin(pig + 1, 7 + 17 * f * f - hop, 3.4); }
    // the tax on each, still to pay: a red slip hung on it
    const slip = (x, y, k) => { if (k <= 0) return; const v = R(y - 40 * (1 - k)); px.line(x, v - 5, x, v, K, 1); px.outlined(() => px.rect(x - 9, v, 19, 11, RED[1])); px.rect(x - 9, v, 19, 1, RED[2]); if (k > 0.9) px.label('tax', x + 0.5, v + 5.8); };
    slip(27, 32, a); slip(pig + 1, 33, b);
    px.label('State Pension', 27, 8); if (t > 0.42) px.label('savings', 81, 8);
    px.rect(54, 0, 1, 61, K);
    return;
  }

  // ================= 2: a text with a link is crossed out; the way in is by the front door =================
  if (scene === 2) {
    const own = E(0.5, 0.58), ask = t > 0.86;
    kit.room(WALL, UNDER);
    her(50, 33, { lx: t < 0.28 ? 0 : t < 0.5 ? -1 : 1, ly: 0, mood: t < 0.5 ? 'worry' : t > 0.76 && !ask ? 'smile' : 'flat' });
    if (ask) kit.calling(50, 33, PURPLE, SKA, true);
    kit.table();
    if (t < 0.28) { kit.letter(39, 45, 23, 22, { head: BLUE, rows: [16, 12, 15, 9] }); px.label('fake?', 80, 24); }
    // the text
    const p = E(0.29, 0.36);
    if (p > 0) {
      const y = R(6 + 62 * (1 - p)); kit.phone(4, y, 25, 46);
      px.outlined(() => kit.rr(6, y + 9, 21, 10, 2, PAPER[2])); px.rect(8, y + 12, 15, 1, GREY[0]); px.rect(8, y + 15, 10, 1, GREY[0]);
      px.outlined(() => kit.rr(7, y + 23, 19, 9, 2, BLUE[1])); if (p >= 1) px.label('link', 16.5, y + 27.6);
      if (t > 0.4) kit.cross(16.5, 29, R(11 * E(0.4, 0.46)), 3);
    }
    // the account, with its lock undone and the sum in it
    if (own > 0) {
      const x = R(69 + 50 * (1 - own));
      px.outlined(() => { kit.rr(x, 12, 33, 29, 2, '#30384c'); px.poly([[x - 2, 47], [x + 34, 47], [x + 32, 41], [x, 41]], STEEL[1]); }); px.rect(x + 2, 14, 29, 24, PAPER[2]); px.rect(x + 2, 14, 29, 5, K); px.rect(x + 4, 16, 8, 1, WHITE);
      if (own >= 1) { px.label(ask ? 'or ask HMRC' : 'GOV.UK', ask ? 82 : x + 16.5, 6); const seen = E(0.68, 0.74); if (ask) kit.big('?', x + 12, 21, 2, RED[1]); else if (seen > 0) { px.outlined(() => px.rect(x + 5, 23, 23, 11, '#ffe08a'), GOLD[0]); kit.big('£236', x + 6, 25, 1, K); } else { px.outlined(() => px.rect(x + 13, 28, 8, 7, GOLD[1])); px.outlined(() => { px.rect(x + 14, 23, 1, 5, STEEL[2]); px.rect(x + 19, 23, 1, 5, STEEL[2]); px.rect(x + 14, 23, 6, 1, STEEL[2]); }); px.rect(x + 16, 30, 2, 3, K); } }
      if (t > 0.76 && !ask) kit.tick(x + 28, 38, 6, E(0.76, 0.82));
    }
    return;
  }

  // ================= 3: the letter in the middle, and her own papers brought up to it, one after another =================
  if (scene === 3) {
    kit.room(WARM, WARM2, 61);
    px.rect(0, 0, 107, 61, BROWN[2]); for (const v of [12, 27, 43]) px.rect(0, v, 107, 1, BROWN[1]); px.rect(0, 0, 107, 1, BROWN[3]);
    kit.letter(5, 4, 41, 53, { head: BLUE, rows: [], fold: false });
    const row = (i, at, words, c) => {
      const v = 14 + i * 14, k = E(at, at + 0.1), on = k >= 1, x = R(56 + 55 * (1 - k));
      px.outlined(() => px.rect(9, v, 32, 9, on ? '#ffe08a' : PAPER[1]), on ? GOLD[0] : PAPER[0]); px.rect(12, v + 3, 13, 1, GREY[0]); px.rect(12, v + 5, 9, 1, GREY[1]); px.rect(29, v + 3, 9, 3, on ? K : GREY[0]);
      if (k <= 0) return;
      px.outlined(() => px.rect(x, v - 3, 46, 13, PAPER[2])); px.rect(x, v - 3, 46, 2, c[1]); if (k > 0.9) px.label(words, x + 18, v + 4.4);
      if (on) { px.rect(47, v + 4, 8, 1, GOLD[1]); kit.tick(x + 40, v + 3, 5, E(at + 0.1, at + 0.17)); }
    };
    row(0, 0.44, 'P60', ORANGE); row(1, 0.56, 'bank', TEAL); row(2, 0.72, 'pension', PURPLE);
    if (t < 0.4) { const u = 25 + 9 * Math.sin(S * 1.5), v = 28 + 11 * Math.cos(S * 1.1); kit.glass(u, v, 8, () => { for (let i = -1; i < 2; i++) px.rect(R(u) - 5, R(v) + i * 4, i ? 8 : 11, 2, GREY[0]); }); px.label('check it first', 78, 8); }
    return;
  }

  // ================= 4: a figure ringed, sixty days, and the bill still paid while they look =================
  if (scene === 4) {
    kit.room(WALL, UNDER);
    const days = E(0.3, 0.5), pay = E(0.66, 0.76);
    her(86, 32, { lx: -1, ly: 0, mood: t < 0.66 ? 'worry' : 'flat' });
    if (t > 0.2 && t < 0.62) kit.calling(86, 32, PURPLE, SKA);
    kit.table();
    kit.letter(4, 8, 30, 41, { head: BLUE, rows: [0, 0, 0, 0, 0, 20, 16, 21, 12], from: 9, fold: false });
    kit.big('£236', 7, 18, 1, K);
    const ring = E(0.05, 0.18); for (let q = 0; q < 6.6 * ring; q += 0.05) px.rect(R(18 + 14 * Math.cos(q - 2)), R(21 + 7 * Math.sin(q - 2)), 2, 2, RED[1]);
    if (t > 0.26) {
      const y = R(16 - 60 * (1 - E(0.26, 0.34))), gone = Math.floor(days * 60);
      px.outlined(() => px.rect(36, y, 32, 33, PAPER[2])); px.rect(36, y, 32, 6, RED[1]); px.rect(36, y, 32, 1, RED[2]);
      for (let i = 0; i < 60; i++) px.rect(37.5 + (i % 10) * 3, y + 9 + Math.floor(i / 10) * 4, 2, 3, i < gone ? GOLD[1] : GREY[2]);
      if (days > 0) px.label('60 days', 52, 8);
    }
    if (pay > 0) { for (let i = 0; i < 3; i++) { const k = Math.min(1, Math.max(0, pay * 3 - i)); if (k > 0) kit.coin(66 - 13 * i - 16 + 4, R(60 * (1 - k) + 46), 4.4); } if (pay >= 1) px.label('still pay on time', 36, 57); }
    return;
  }

  // ================= 5: a pile, all of it at once or a bit at a time, into the box by the day =================
  kit.room(WARM, WARM2);
  const go = E(0.24, 0.62) * 9, n = Math.floor(go + 0.001), ring = t > 0.8;
  if (ring) her(20, 32, { lx: 1, ly: 0, mood: 'flat' });
  kit.table();
  if (ring) kit.calling(20, 32, PURPLE, SKA, true);
  else { kit.stack(20, 53, 9 - n, 19, GOLD); px.label('a bit at a time', 30, 8); }
  // the box it goes into, and the day over it
  px.outlined(() => px.rect(68, 34, 32, 20, BLUE[1])); px.rect(68, 34, 32, 2, BLUE[2]); px.rect(97, 36, 3, 18, BLUE[0]); px.rect(76, 34, 15, 2, K); px.label('HMRC', 83, 45);
  if (!ring && n < 9 && t > 0.24) { const f = go % 1; kit.coin(27 + 56 * f, 42 - 9 * Math.sin(Math.PI * f) - 12 * f, 4.4); }
  px.outlined(() => px.rect(73, 3, 21, 18, PAPER[2])); px.rect(73, 3, 21, 5, RED[1]); px.rect(73, 3, 21, 1, RED[2]); kit.big('31', 78, 11, 1, K);
  if (ring) {
    px.outlined(() => kit.rr(36, 5, 33, 14, 3, PAPER[2])); px.poly([[38, 18], [44, 18], [35, 24]], PAPER[2]); px.label('a plan?', 52.5, 12);
    for (let i = 0; i < 3; i++) if (t > 0.86 + i * 0.03) kit.stack(43 + i * 9, 53, 2, 7);
  } else if (n >= 9) kit.tick(98, 12, 5, E(0.64, 0.7));
}
