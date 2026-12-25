// Draws the squares of the terms (site/pages/terms.md, termsComic in service/site.mjs): one big picture for each of its rules, 107 cells by 61, a pixel a cell,
// shown as large as its square. Run: npm run terms-art
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { moment } from '../answers/grid.mjs';

export const DRAWN = ['good', 'yours', 'check', 'promises', 'fair', 'pay'];

function draw(scene, t, px) {   // the same tools as a drawn answer has (answers/grid.mjs)
  const K = '#1a1a24', WH = '#ffffff', R = Math.round;
  const WOOL = ['#b9ab90', '#e9dfc6', '#fffaf0'], GREY = ['#3e434f', '#646b7a', '#949cab', '#c3c9d2'];
  const RED = ['#94282c', '#d8433e', '#f28470'], YEL = ['#c07f1e', '#f2b632', '#ffd96e'], BLU = ['#20479c', '#2f62c9', '#6f9cec'];
  const BRN = ['#5b351c', '#8a5530', '#b57a4a', '#dca873'], SK = ['#8f5a38', '#b98055', '#dba67a', '#f2c9a2', '#65391f'], PALE = ['#d18f74', '#f0b994', '#ffd9bc', '#ffeadb', '#a4614a'];
  const BOX = ['#8f6236', '#c08a54', '#dfb27c', '#f0cf9f'];

  function rr(x, y, w, h, r, c) {
    for (let i = 0; i < r; i++) {
      const q = r - i - 0.5, ins = R(r - Math.sqrt(r * r - q * q));
      px.rect(x + ins, y + i, w - 2 * ins, 1, c);
      px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c);
    }
    px.rect(x, y + r, w, h - 2 * r, c);
  }
  function cap(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1], [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  }
  // shade under, base, a light along the top
  function limb(x0, y0, r0, x1, y1, r1, k) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.4, y0 - 0.8, Math.max(0.8, r0 - 0.9), x1 - 0.4, y1 - 0.8, Math.max(0.8, r1 - 0.9), k[1]);
    px.line(R(x0), R(y0 - r0 * 0.55), R(x1), R(y1 - r1 * 0.55), k[2], 1);
  }
  // a ball lit from the upper left
  function ball(x, y, rx, ry, k) {
    px.ellipse(x, y, rx, ry, k[0]);
    px.ellipse(x - rx * 0.1, y - ry * 0.12, rx * 0.86, ry * 0.84, k[1]);
    px.ellipse(x - rx * 0.3, y - ry * 0.36, rx * 0.42, ry * 0.38, k[2]);
  }
  // letters three wide and five high
  const GLYPH = { S: ['111', '100', '111', '001', '111'], T: ['111', '010', '010', '010', '010'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'], E: ['111', '100', '110', '100', '111'], A: ['111', '101', '111', '101', '101'], C: ['111', '100', '100', '100', '111'], H: ['101', '101', '111', '101', '101'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 9: ['111', '101', '111', '001', '111'], 0: ['111', '101', '101', '101', '111'] };
  function write(words, x, y, c, k = 1) {
    [...words].forEach((l) => { (GLYPH[l] || []).forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') px.rect(x + i * k, y + j * k, k, k, c); })); x += (l === ' ' ? 2 : 4) * k; });
  }

  // 1. A wolf in a sheep's coat, among the sheep: do not pretend to be somebody
  function wolf() {
    px.rect(0, 0, 107, 61, '#8fcdee');
    px.ellipse(20, 40, 46, 16, '#6fae57'); px.ellipse(92, 42, 44, 17, '#62a04d');
    px.rect(0, 44, 107, 17, '#5a9447');
    [[8, 50], [30, 56], [78, 57], [99, 51], [61, 59]].forEach(([x, y]) => { px.rect(x, y, 1, 2, '#83bf62'); px.rect(x + 2, y - 1, 1, 3, '#83bf62'); });
    const sheep = (x, y, look) => {
      px.outlined(() => { [[-13, 6, 8], [-8, -5, 8], [2, -9, 8], [11, -4, 8], [14, 7, 8], [0, 8, 14]].forEach(([a, b, r]) => px.ellipse(x + a, y + b, r, r, WOOL[0])); }, K);
      [[-14, 4, 7], [-9, -6, 7], [1, -10, 7], [10, -5, 7], [12, 5, 7], [-1, 6, 13]].forEach(([a, b, r]) => px.ellipse(x + a, y + b, r, r, WOOL[1]));
      [[-15, 1, 3], [-10, -9, 4], [0, -13, 4], [8, -8, 3]].forEach(([a, b, r]) => px.ellipse(x + a, y + b, r, r * 0.8, WOOL[2]));
      px.outlined(() => { px.ellipse(x - 9, y + 1, 4, 2, '#3c3440'); px.ellipse(x + 9, y + 1, 4, 2, '#3c3440'); px.ellipse(x, y + 5, 6.5, 9, '#3c3440'); }, K);
      px.ellipse(x - 1, y + 4, 5, 7, '#5a5060'); px.ellipse(x, y + 11, 3.5, 2.5, '#7a6d7e');
      [-3, 3].forEach((a) => { px.ellipse(x + a, y + 1.5, 2.6, 2.6, WH); px.rect(R(x + a + look), R(y + 1), 2, 2, K); });
      px.rect(x - 1, y + 10, 1, 1, K); px.rect(x + 1, y + 10, 1, 1, K); px.rect(x - 1, y + 13, 3, 1, K);
      ball(x, y - 8, 6, 3.6, WOOL);
    };
    sheep(11, 36, 0); sheep(97, 35, -1);
    // the coat
    px.outlined(() => { [[33, 58, 12], [75, 58, 12], [54, 60, 20], [31, 42, 9], [33, 27, 9], [41, 15, 9], [54, 11, 10], [67, 15, 9], [75, 27, 9], [77, 42, 9]].forEach(([x, y, r]) => px.ellipse(x, y, r, r, WOOL[0])); }, K);
    [[32, 57, 11], [74, 57, 11], [54, 59, 19], [30, 41, 8], [32, 26, 8], [40, 14, 8], [53, 10, 9], [66, 14, 8], [74, 26, 8], [76, 41, 8]].forEach(([x, y, r]) => px.ellipse(x, y, r, r, WOOL[1]));
    [[29, 38, 3], [31, 22, 4], [39, 10, 4], [51, 6, 5], [64, 11, 3.5], [72, 23, 3.5], [74, 38, 3]].forEach(([x, y, r]) => px.ellipse(x, y, r, r * 0.8, WOOL[2]));
    // his ears come through it
    px.outlined(() => { px.poly([[39, 21], [37, 1], [50, 14]], GREY[1]); px.poly([[69, 21], [71, 1], [58, 14]], GREY[0]); }, K);
    px.poly([[41, 17], [39, 5], [47, 14]], '#d98f94'); px.poly([[67, 17], [69, 5], [61, 14]], '#a8626c');
    // his face
    px.outlined(() => { px.poly([[38, 24], [45, 16], [63, 16], [70, 24], [74, 36], [66, 42], [62, 52], [46, 52], [42, 42], [34, 36]], GREY[1]); }, K);
    px.poly([[38, 25], [45, 17], [54, 17], [54, 40], [42, 41], [35, 36]], GREY[2]);
    px.poly([[52, 17], [56, 17], [58, 32], [50, 32]], GREY[1]);
    px.poly([[36, 36], [44, 33], [47, 42], [42, 42]], GREY[3]); px.poly([[72, 36], [64, 33], [61, 42], [66, 42]], GREY[2]);
    // muzzle
    px.outlined(() => { px.poly([[48, 29], [60, 29], [65, 44], [60, 53], [48, 53], [43, 44]], GREY[3]); }, K);
    px.poly([[56, 30], [60, 30], [64, 44], [59, 52], [56, 52]], GREY[2]);
    px.outlined(() => px.ellipse(54, 32, 5, 3.4, '#2a2430'), K); px.rect(51, 30, 3, 1, '#8b8794');
    // a grin with every tooth in it
    px.poly([[44, 41], [54, 44], [64, 41], [61, 49], [54, 51], [47, 49]], '#7c1f2b');
    for (let i = 0; i < 6; i++) { px.poly([[45 + i * 3, 42 + (i < 3 ? i * 0.7 : (5 - i) * 0.7)], [48 + i * 3, 42 + (i < 3 ? i * 0.7 : (5 - i) * 0.7)], [46.5 + i * 3, 46.5]], WH); }
    [49, 53, 57].forEach((x) => px.poly([[x, 50], [x + 3, 50], [x + 1.5, 47]], WH));
    // eyes that look at the one beside him
    [[40, 24, 1], [60, 24, 1]].forEach(([x, y]) => { px.poly([[x, y], [x + 8, y + 2], [x + 8, y + 5], [x + 2, y + 5]], K); px.rect(x + 2, y + 2, 5, 2, YEL[2]); px.rect(x + 5, y + 2, 2, 2, K); });
    px.poly([[59, 26], [68, 23], [68, 25], [60, 28]], K); px.poly([[40, 23], [49, 26], [48, 28], [40, 25]], K);
  }

  // 2. A dog on your lead, with what is left of a slipper: it is yours, and so is what it did
  function dog() {
    px.rect(0, 0, 107, 61, '#3f7c7c');
    for (let x = 4; x < 107; x += 13) px.rect(x, 0, 5, 44, '#478888');
    px.rect(0, 43, 107, 2, '#dfe8d8'); px.rect(0, 45, 107, 16, '#a9743f'); [48, 54].forEach((y) => px.rect(0, y, 107, 1, '#8a5a2e'));
    // stuffing everywhere
    const CUSH = [[-2, 33], [11, 35], [25, 32], [23, 45], [27, 59], [12, 57], [-3, 60]];
    px.outlined(() => px.poly(CUSH, RED[0]), K); px.poly([[-2, 34], [11, 36], [23, 34], [21, 45], [23, 55], [12, 54], [-3, 56]], RED[1]); px.poly([[0, 36], [12, 38], [20, 36], [19, 38], [2, 39]], RED[2]);
    [[4, 42], [18, 52], [4, 52]].forEach(([x, y]) => px.rect(x, y, 2, 2, YEL[1]));
    px.poly([[6, 41], [10, 44], [13, 40], [16, 44], [20, 43], [17, 47], [20, 51], [14, 50], [11, 53], [9, 49], [5, 50], [8, 46]], '#7c1f2b');
    [[13, 46, 5, 4], [9, 42, 3, 2.6], [17, 43, 3.4, 3], [12, 51, 3, 2.4]].forEach(([x, y, r, q]) => px.ellipse(x, y, r, q, '#d9d3c2')); [[12.6, 45.4, 4.4, 3.2], [8.6, 41.6, 2.4, 1.8], [16.4, 42.4, 2.6, 2.2]].forEach(([x, y, r, q]) => px.ellipse(x, y, r, q, '#fffaf0'));
    [[7, 26], [16, 20], [22, 27], [6, 14]].forEach(([x, y]) => { px.rect(x, y, 4, 2, '#fffaf0'); px.rect(x + 1, y - 1, 2, 1, '#fffaf0'); px.rect(x + 1, y + 2, 3, 1, '#cfd8d0'); });
    // body
    px.outlined(() => { px.ellipse(56, 62, 24, 20, BRN[1]); }, K); px.ellipse(53, 62, 20, 17, BRN[2]); px.ellipse(56, 63, 9, 14, '#fff4df');
    // collar, and its tag
    px.outlined(() => px.poly([[39, 43], [73, 43], [71, 50], [41, 50]], RED[1]), K); px.rect(40, 44, 32, 1, RED[2]); px.rect(41, 48, 30, 2, RED[0]);
    // head
    px.outlined(() => { rr(36, 5, 40, 34, 15, BRN[1]); px.ellipse(56, 33, 15, 11, BRN[1]); }, K);
    rr(37, 6, 34, 30, 14, BRN[2]); px.ellipse(47, 12, 8, 4, BRN[3]);
    px.poly([[52, 5], [60, 5], [62, 26], [50, 26]], '#fff4df'); px.ellipse(56, 31, 13, 9, '#fff4df'); px.ellipse(59, 34, 10, 6, '#eadcc0'); px.ellipse(54, 30, 10, 7, '#fff4df');
    // ears
    px.outlined(() => { px.poly([[40, 8], [29, 13], [24, 32], [29, 41], [36, 38], [40, 22]], BRN[0]); px.poly([[72, 8], [83, 13], [88, 32], [83, 41], [76, 38], [72, 22]], BRN[0]); }, K);
    px.poly([[38, 11], [31, 15], [27, 31], [30, 37], [34, 33], [37, 20]], BRN[1]); px.poly([[74, 12], [80, 15], [83, 31], [80, 36], [76, 30]], '#6f4325');
    // the eyes of somebody who did nothing
    [46, 66].forEach((x) => { px.outlined(() => px.ellipse(x, 19, 4.6, 5, WH), K); px.ellipse(x + 1, 17.6, 3, 3.4, '#4a2c17'); px.rect(x, 15, 2, 2, WH); });
    px.line(41, 13, 47, 10, BRN[0], 2); px.line(71, 13, 65, 10, BRN[0], 2);
    px.outlined(() => px.ellipse(56, 26, 5, 3.4, '#2a2028'), K); px.rect(53, 24, 3, 1, '#8b8794');
    // the slipper
    px.outlined(() => { px.poly([[35, 34], [70, 32], [79, 36], [79, 42], [72, 45], [37, 45], [33, 40]], BLU[1]); }, K);
    px.poly([[36, 35], [69, 33], [76, 36], [36, 39]], BLU[2]); px.poly([[35, 42], [78, 41], [72, 45], [37, 45]], '#e9dfc6');
    [42, 50, 58, 66].forEach((x) => px.line(x, 34, x - 1, 41, RED[1], 1)); px.line(36, 38, 77, 37, YEL[1], 1);
    px.poly([[79, 34], [74, 37], [80, 39], [75, 42], [81, 43], [81, 34]], '#3f7c7c'); px.line(75, 37, 79, 39, K, 1); px.line(79, 39, 75, 42, K, 1);
    px.outlined(() => { px.ellipse(56, 34, 9, 3.4, '#fff4df'); }, '#b9a27c'); px.rect(50, 36, 2, 3, WH); px.rect(61, 36, 2, 3, WH); px.line(56, 29, 56, 32, '#b9a27c', 1);
    px.outlined(() => px.ellipse(56, 53, 5, 5, YEL[1]), K); px.ellipse(55, 52, 3, 3, YEL[2]);
    // your hand, with the lead in it
    px.line(72, 47, 90, 56, K, 4); px.line(72, 47, 90, 56, RED[1], 2);
    px.outlined(() => { rr(86, 46, 24, 17, 6, SK[1]); }, K); rr(86, 46, 22, 13, 6, SK[2]);
    [47, 51, 55].forEach((y, i) => { px.outlined(() => rr(84 + i, y, 12, 5, 2, SK[2]), SK[4]); px.rect(86 + i, y + 1, 7, 1, SK[3]); });
    px.outlined(() => px.poly([[92, 45], [101, 42], [104, 46], [96, 50]], SK[2]), SK[4]); px.line(95, 45, 100, 44, SK[3], 1);
  }

  // 3. The wrong number of candles: it can get things wrong, so check
  function cake() {
    px.rect(0, 0, 107, 61, '#6d4a8f'); [[10, 8, '#f28470'], [26, 5, '#ffd96e'], [92, 10, '#6fd3c2'], [99, 27, '#ffd96e'], [6, 27, '#6fd3c2'], [58, 6, '#6fd3c2'], [79, 4, '#f28470'], [17, 18, '#ffffff'], [101, 17, '#ffffff']].forEach(([x, y, c]) => px.rect(x, y, 2, 2, c));
    px.rect(0, 53, 107, 8, '#e9dfc6'); px.rect(0, 53, 107, 1, '#fffaf0');
    // the baby
    px.outlined(() => px.ellipse(30, 60, 19, 13, '#4fb7a5'), K); px.ellipse(28, 60, 16, 11, '#7fd8c6');
    px.outlined(() => { px.ellipse(9, 33, 4, 5, PALE[1]); px.ellipse(51, 33, 4, 5, PALE[0]); px.ellipse(30, 32, 21, 20, PALE[1]); }, K);
    px.ellipse(28, 30, 18, 17, PALE[2]); px.ellipse(21, 21, 8, 5, PALE[3]);
    px.ellipse(16, 40, 4, 2.6, '#f29a8e'); px.ellipse(44, 40, 4, 2.6, '#f29a8e');
    [21, 40].forEach((x) => { px.outlined(() => px.ellipse(x, 32, 4.6, 5.4, WH), K); px.ellipse(x + 1.6, 32.4, 2.8, 3.6, '#3a2a55'); px.rect(x + 1, 30, 2, 2, WH); });
    px.line(17, 24, 23, 23, '#a4614a', 1); px.line(38, 23, 44, 24, '#a4614a', 1);
    px.ellipse(31, 38, 2, 1.2, PALE[0]); px.outlined(() => px.ellipse(31, 45, 3.4, 3.6, '#8c2f3c'), K); px.ellipse(31, 47, 2.4, 1.4, '#e8707c');
    // a paper hat over one curl
    px.outlined(() => px.poly([[20, 16], [30, -4], [43, 15], [32, 19]], RED[1]), K); px.poly([[21, 15], [29, -2], [30, 17]], RED[2]); px.line(24, 9, 36, 7, WH, 1); px.line(22, 13, 40, 11, WH, 1);
    px.line(15, 18, 20, 21, BRN[1], 2); px.line(20, 21, 17, 24, BRN[1], 1);
    // the cake
    px.outlined(() => { rr(52, 53, 55, 5, 2, '#b4bfcb'); }, K); px.rect(54, 54, 48, 1, WH);
    px.outlined(() => { rr(56, 32, 47, 22, 3, '#c97f95'); }, K); px.rect(57, 42, 45, 11, '#f3b9c6'); px.rect(57, 42, 34, 11, '#ffd3dc'); px.rect(57, 47, 45, 2, '#fff6ee'); px.rect(57, 49, 45, 1, '#d98fa2');
    rr(57, 33, 45, 8, 2, '#fffaf0'); [58, 66, 73, 81, 88, 96].forEach((x, i) => { rr(x, 38, 5, 5 + (i % 3) * 2, 2, '#fffaf0'); }); px.rect(58, 39, 42, 1, '#e6dcc8');
    // nine and nought
    const candle = (n, x) => { GLYPH[n].forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') px.rect(x + i * 4 - 1, 10 + j * 4 - 1, 6, 6, K); })); GLYPH[n].forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') { px.rect(x + i * 4, 10 + j * 4, 4, 4, BLU[1]); px.rect(x + i * 4, 10 + j * 4, 2, 4, BLU[2]); } })); px.rect(x + 5, 30, 2, 5, K);
      px.rect(x + 5, 7, 2, 3, K); px.outlined(() => px.ellipse(x + 6, 3.6, 2.6, 3.8, '#ff8a2b'), '#8f3d10'); px.ellipse(x + 6, 4.6, 1.4, 2.2, '#ffe79a'); };
    candle(9, 63); candle(0, 82);
  }

  // 4. A snail with your parcel: it may be slow
  function snail() {
    px.rect(0, 0, 107, 61, '#a7543f'); for (let y = 0; y < 48; y += 8) for (let x = (y / 8 % 2) * 9 - 9; x < 107; x += 18) { px.rect(x, y, 17, 7, '#b9654c'); px.rect(x, y, 17, 1, '#cc7b60'); }
    px.rect(0, 47, 107, 14, '#9aa3ad'); px.rect(0, 47, 107, 1, '#c6ccd3'); [27, 66, 101].forEach((x) => px.line(x, 48, x - 5, 61, '#7f8994', 1));
    px.poly([[0, 53], [22, 52], [22, 56], [0, 57]], '#c9e4ea'); px.line(0, 54, 20, 53, WH, 1);
    // body
    const B = ['#a8763a', '#d9a75c', '#f2cd8a'];
    px.outlined(() => { px.poly([[12, 55], [26, 48], [74, 46], [82, 32], [92, 27], [100, 32], [100, 40], [93, 50], [84, 56], [14, 57]], B[1]); }, K);
    px.poly([[14, 55], [84, 53], [94, 47], [99, 40], [96, 49], [85, 56], [15, 57]], B[0]); px.poly([[78, 46], [84, 34], [92, 29], [96, 31], [88, 38], [82, 48]], B[2]);
    // eyes on stalks, and he is trying
    [[88, 29, 84, 13], [95, 30, 97, 14]].forEach(([a, b, x, y]) => { px.line(a, b, x, y, K, 4); px.line(a, b, x, y, B[1], 2); px.outlined(() => px.ellipse(x, y - 2, 4.4, 4.4, WH), K); px.rect(x + 1, y - 3, 2, 3, K); });
    px.line(90, 41, 95, 42, K, 1); px.rect(95, 40, 1, 2, K); px.ellipse(87, 41, 2, 1.4, '#e58f6a');
    px.outlined(() => { px.poly([[76, 20], [79, 27], [73, 27]], '#6fc3e8'); px.ellipse(76, 28, 3, 2.6, '#6fc3e8'); }, '#23506f'); px.rect(75, 26, 1, 2, WH);
    // shell
    px.outlined(() => px.ellipse(46, 34, 21, 19, '#7a4a86'), K); px.ellipse(44, 33, 18, 16, '#a56fb0'); px.ellipse(36, 24, 7, 4, '#cf9fd6');
    for (let a = 0; a < 15.4; a += 0.05) { const r = 16.5 - a * 1.03; px.rect(R(46 + Math.cos(a + 0.6) * r), R(34 + Math.sin(a + 0.6) * r * 0.9), 2, 2, '#57305f'); }
    // the parcel, tied on
    px.line(27, 41, 31, 17, '#f0e2c0', 1); px.line(65, 41, 61, 17, '#f0e2c0', 1);
    px.outlined(() => { rr(29, 1, 34, 19, 1, BOX[1]); }, K); px.rect(30, 2, 32, 3, BOX[3]); px.rect(30, 5, 26, 14, BOX[2]); px.rect(44, 2, 4, 18, '#e9dfc6'); px.rect(47, 2, 1, 18, '#c9bb98');
    px.outlined(() => px.rect(32, 8, 9, 7, WH), '#8f6236'); px.rect(33, 10, 6, 1, '#8a93a8'); px.rect(33, 12, 4, 1, '#8a93a8'); px.outlined(() => px.rect(53, 7, 6, 7, BLU[1]), WH); px.rect(55, 9, 2, 3, BLU[2]);
  }

  // 5. Every roll in one trolley, and none on the shelf: so there is a limit
  function rolls() {
    px.rect(0, 0, 107, 61, '#cfe0e6'); px.rect(0, 48, 107, 13, '#8fa7b3'); px.rect(0, 48, 107, 1, '#b9cbd3');
    // the shelf
    [[2, 20], [2, 42]].forEach(([x, y]) => { px.rect(x, y - 18, 36, 18, '#a9bfca'); px.rect(x, y - 18, 36, 2, '#8fa7b3'); px.outlined(() => px.rect(x - 2, y, 40, 3, '#e8eef1'), K); });
    px.rect(1, 2, 2, 48, '#5c7480'); px.rect(37, 2, 2, 48, '#5c7480');
    px.outlined(() => rr(5, 6, 30, 11, 1, YEL[2]), K); write('2 EACH', 9, 9, K); 
    const roll = (x, y, r = 7) => { px.outlined(() => { rr(R(x - r), R(y - r * 0.8), r * 2, R(r * 1.75), 2, '#d5d9df'); px.ellipse(x, y - r * 0.7, r, r * 0.45, WH); }, K); px.rect(R(x - r) + 1, R(y - r * 0.6), r, R(r * 1.4), '#f4f6f8'); px.ellipse(x, y - r * 0.7, r - 0.6, r * 0.42, WH); px.ellipse(x, y - r * 0.7, r * 0.34, r * 0.2, '#8a6a4a'); };
    // the heap
    [[62, 9], [76, 8], [90, 11], [55, 20], [69, 19], [83, 19], [97, 21], [50, 31], [63, 31], [77, 31], [91, 31]].forEach(([x, y]) => roll(x, y));
    // the trolley in front of it
    const M = ['#4b5866', '#8996a4', '#dfe6ec'];
    px.poly([[44, 34], [102, 34], [97, 50], [50, 50]], '#f4f6f8'); for (let i = 0; i < 5; i++) { px.rect(47 + i * 12, 35, 1, 15, '#c3cad2'); }
    for (let i = 0; i <= 9; i++) px.line(44 + i * 6.4, 34, 50 + i * 5.2, 50, i % 2 ? M[0] : M[1], 1);
    [34, 39, 44, 49].forEach((y, i) => { px.line(R(44 + i * 2), y, R(102 - i * 1.6), y, K, i === 0 ? 3 : 1); }); px.line(44, 34, 102, 34, M[2], 1);
    px.line(102, 34, 106, 24, K, 3); px.line(103, 33, 106, 25, RED[1], 1); px.line(52, 50, 50, 54, K, 3); px.line(96, 50, 98, 54, K, 3); px.line(51, 53, 98, 53, M[1], 1);
    [51, 97].forEach((x) => { px.outlined(() => px.ellipse(x, 57, 3.4, 3.4, M[0]), K); px.ellipse(x, 57, 1.4, 1.4, M[2]); });
    // one that got away
    roll(18, 53, 6);
  }

  // 6. The bell on the bus: one press, and it stops
  function bell() {
    px.rect(0, 0, 107, 61, '#c9d4da'); px.outlined(() => rr(-3, 14, 39, 33, 4, '#8fcdee'), '#3b4653');
    px.rect(0, 34, 35, 12, '#6fae57'); px.outlined(() => { px.rect(4, 22, 13, 23, '#b9654c'); px.rect(20, 27, 12, 18, '#e9dfc6'); }, '#5a4636'); [[6, 25], [12, 25], [6, 33], [12, 33]].forEach(([x, y]) => px.rect(x, y, 3, 4, '#ffe79a')); px.rect(23, 31, 3, 4, '#6f9cec'); px.rect(28, 31, 3, 4, '#6f9cec');
    px.line(2, 16, 12, 27, '#c4e6f7', 2); px.rect(0, 50, 107, 11, '#5c6b78'); px.rect(0, 50, 107, 1, '#8795a1');
    // the sign over the aisle, lit
    px.outlined(() => rr(14, 1, 45, 11, 2, '#22262f'), K); write('STOP', 27, 4, '#ff6a4d', 1);
    // pole
    px.outlined(() => px.rect(55, 0, 9, 61, YEL[1]), K); px.rect(56, 0, 2, 61, YEL[2]); px.rect(61, 0, 2, 61, YEL[0]);
    // the bell
    px.outlined(() => rr(41, 14, 37, 38, 5, '#7c1f2b'), K); rr(41, 14, 35, 35, 5, RED[1]); px.rect(46, 15, 25, 1, RED[2]); write('STOP', 44, 18, WH, 2);
    px.outlined(() => px.ellipse(58, 39, 10, 9.4, '#5a1620'), K); px.ellipse(58, 39, 8.6, 8, '#ff6a4d'); px.ellipse(55, 36, 3.6, 2.4, '#ffb39c');
    // a whole hand, and one finger does it
    px.outlined(() => { px.poly([[90, 38], [107, 34], [107, 61], [88, 58]], '#2f6e5e'); }, K); px.poly([[92, 39], [107, 36], [107, 44], [92, 46]], '#4a9a85'); px.rect(89, 39, 3, 19, '#e9dfc6');
    px.outlined(() => { rr(72, 38, 19, 20, 6, SK[1]); limb(76, 42, 4.6, 62, 40, 3.6, SK); }, K);
    rr(73, 39, 16, 16, 6, SK[2]); limb(77, 42, 4.6, 62, 40, 3.6, [SK[1], SK[2], SK[3]]); px.rect(60, 38, 3, 2, '#ffe3cc');
    [47, 51, 55].forEach((y, i) => { px.outlined(() => rr(70 + i, y, 11, 5, 2, SK[2]), SK[4]); px.rect(72 + i, y + 1, 6, 1, SK[3]); });
    px.outlined(() => px.poly([[80, 40], [88, 38], [90, 43], [79, 48], [74, 47]], SK[2]), SK[4]); px.line(80, 42, 86, 40, SK[3], 1);
  }

  ({ good: wolf, yours: dog, check: cake, promises: snail, fair: rolls, pay: bell })[scene]();
}

/** The picture of the rule called `name`, as a PNG. */
export async function termsArt(name) {
  const { W, H, cells } = { W: 107, H: 61, ...moment(draw, name, 1, 1) }, canvas = createCanvas(W, H), g = canvas.getContext('2d');
  cells.forEach((colour, i) => { g.fillStyle = colour; g.fillRect(i % W, Math.floor(i / W), 1, 1); });
  return canvas.encode('png');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const name of DRAWN) writeFileSync(new URL(`../site/art/terms-${name}.png`, import.meta.url), await termsArt(name));
