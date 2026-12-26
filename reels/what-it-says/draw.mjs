// "What it actually says": something wordy comes, and comes apart into the picture of what it means: a letter, a school's email, a night's code,
// a child's why, and whatever yours is. Each scene is one big picture (scripts/drawn-reels.mjs), drawn with pen.mjs. After a change here:
// npm run drawn-reels -- what-it-says.
import { bounce, chance, clamp, INK, mix, over, person, quicken, settle, sheet, SKIN, smooth, stamp, stand, word } from './pen.mjs';

export const title = 'WHAT IT SAYS';

const PAPER = '#fffaf0', FOLD = '#e2d8c4', GREY = '#a39c92', DARK = '#5d5850';
const lines = (p, x, y, wide, n, colours, seed, step = 3) => { for (let j = 0; j < n; j++) for (let i = 0, m = 0; i < wide; m++) { const w = 3 + Math.floor(chance(j, m, seed) * 7); p.rect(x + i, y + j * step, Math.min(w, wide - i), 1, colours[(j + m) % colours.length]); i += w + 2; } };

// ---------- the wordy things, as they come ----------
const letterPage = (n) => sheet(74, 66, (p) => {
  p.rect(1, 1, 72, 64, PAPER); p.rect(1, 63, 72, 2, FOLD);
  if (n === 0) { p.oval(11, 9, 4, 4, '#3f6fb5'); p.rect(10, 7, 3, 5, '#ffffff'); p.rect(19, 6, 26, 2, '#3f6fb5'); p.rect(19, 10, 16, 1, GREY); p.rect(8, 18, 22, 1, DARK); lines(p, 8, 23, 58, 14, [GREY], 1); }
  else if (n === 1) lines(p, 8, 7, 58, 19, [GREY], 2);
  else { lines(p, 8, 7, 58, 13, [GREY], 3); p.line(10, 52, 16, 47, '#3f6fb5'); p.line(16, 47, 19, 53, '#3f6fb5'); p.line(19, 53, 26, 48, '#3f6fb5'); p.line(26, 48, 34, 51, '#3f6fb5'); p.rect(8, 57, 20, 1, GREY); }
}).edge();
const LETTER = [0, 1, 2].map(letterPage);
const EMAIL = sheet(107, 170, (p) => { p.rect(0, 0, 107, 170, '#ffffff'); p.rect(0, 0, 107, 9, '#3f7fd6'); for (const x of [4, 8, 12]) p.rect(x, 3, 2, 2, '#bcd8ff'); p.oval(10, 18, 4, 4, '#f59a3e'); p.rect(18, 15, 30, 2, DARK); p.rect(18, 19, 20, 1, GREY); for (let n = 0; n < 11; n++) lines(p, 8, 28 + n * 13, 90 - (n % 3) * 9, 3, [GREY], 20 + n); });
const CODE = sheet(107, 230, (p) => { p.rect(0, 0, 107, 230, '#161b2e'); for (let j = 0; j < 76; j++) { const inn = 4 + 6 * Math.floor(chance(j, 1) * 5); p.rect(1, 2 + j * 3, 3, 1, '#3f4a6e'); for (let i = 6 + inn, m = 0; i < 30 + chance(j, 2) * 70; m++) { const w = 3 + Math.floor(chance(j, m, 4) * 8); p.rect(i, 2 + j * 3, w, 1, ['#7ee0b0', '#8fc7ff', '#ff9ecb', '#ffd95c', '#c9d1ea'][Math.floor(chance(j, m, 5) * 5)]); i += w + 2; } } });
/** A page that fills the picture, read down as far as `row`; `k` of the way to coming apart, line by line, to the left and to the right. */
function pageApart(px, page, row, k) {
  for (let y = 0; y < px.H; y++) {
    const strip = Math.floor((y + Math.floor(row)) / 3), wait = chance(strip, 9) * 0.45, go = clamp((k - wait) / 0.55) ** 2 * 125 * (strip % 2 ? 1 : -1);
    if (Math.abs(go) >= 107) continue;
    for (let x = 0; x < px.W; x++) { const c = page.cells[Math.min(page.h - 1, y + Math.floor(row)) * page.w + x], to = Math.round(x + go); if (c && to >= 0 && to < 107) px.set(to, y, c); }
  }
}

// ---------- one: the street, on a Wednesday ----------
const BRICKS = [['#b5573f', '#9c4532', '#d98a6a'], ['#d9b98a', '#c19d6c', '#f0dcb8'], ['#8d6a7c', '#745464', '#b593a4']], DOORS = ['#2f7f86', '#d64f45', '#e0a63a'];
const house = (n) => sheet(34, 47, (p) => {
  const [base, dark, pale] = BRICKS[n];
  p.poly([[0, 14], [33, 14], [30, 3], [3, 3]], '#5b6078'); for (let i = 0; i < 6; i++) p.rect(3 + i * 5, 6 + (i % 2) * 3, 3, 1, '#474b61');
  p.rect(22, 0, 6, 5, dark); p.rect(21, 0, 8, 1, pale);
  p.rect(0, 14, 34, 33, base); for (let j = 0; j < 11; j++) for (let i = 0; i < 6; i++) if (chance(i, j, n) > 0.45) p.rect(i * 6 + (j % 2) * 3, 16 + j * 3, 3, 1, dark);
  for (const [x, y] of [[4, 18], [20, 18], [20, 32]]) { p.rect(x - 1, y - 1, 11, 11, pale); p.rect(x, y, 9, 9, '#3a4a6e'); p.rect(x, y, 4, 4, '#ffe9a8'); p.rect(x + 5, y, 4, 4, '#ffe9a8'); p.rect(x, y + 5, 4, 4, '#ffd98a'); p.rect(x + 5, y + 5, 4, 4, '#ffd98a'); }
  p.rect(3, 29, 12, 18, pale); p.rect(4, 30, 10, 17, DOORS[n]); p.rect(6, 32, 6, 4, '#ffe9a8'); p.set(12, 39, '#ffe9a8');
});
const HOUSES = [0, 1, 2].map(house);
const bin = (c = ['#2c7a42', '#3fa35a', '#7fdc96']) => sheet(17, 22, (p) => { p.poly([[2, 5], [14, 5], [13, 19], [4, 19]], c[1]); p.rect(12, 6, 2, 13, c[0]); p.rect(1, 2, 15, 3, c[1]); p.rect(1, 2, 15, 1, c[2]); p.oval(13, 19, 1.6, 1.6, '#aab3c6'); }).edge();
const THEIRS = bin(['#3b4258', '#565f7a', '#7d87a3']), HIS = sheet(19, 28, (p) => { p.oval(6, 4, 4, 3.4, '#33384d'); p.oval(12, 3, 3.6, 3, '#f0ead6'); p.rect(11, 0, 3, 2, '#f0ead6'); p.rect(3, 1, 3, 3, '#e0a63a'); p.edge(); p.lay(bin(), 1, 6); }), LORRY = sheet(56, 34, (p) => {
  p.slab(6, 4, 33, 21, '#f0ead6', 2); p.rect(6, 19, 33, 3, '#3fa35a'); for (const x of [13, 20, 27, 34]) p.rect(x, 5, 1, 14, '#cfc6ac');
  p.poly([[2, 6], [8, 4], [8, 25], [2, 25]], '#7d879c'); p.rect(3, 11, 4, 9, '#2c3246'); p.rect(1, 25, 40, 3, '#474b61');
  p.slab(40, 9, 14, 18, '#3fa35a', 2); p.rect(44, 11, 9, 7, '#bfe6f5'); p.rect(44, 11, 3, 3, '#ffffff'); p.rect(52, 22, 2, 3, '#ffe27a'); p.rect(2, 22, 2, 2, '#ff5a4a'); p.rect(17, 1, 5, 3, '#f59a3e');
  for (const x of [11, 33, 47]) { p.oval(x, 28, 3.4, 3.4, '#20263c'); p.oval(x, 28, 1.3, 1.3, '#aab3c6'); }
}).edge();
const FOX = [0, 1].map((n) => sheet(27, 14, (p) => {
  p.oval(3, 5, 3, 1.6, '#e8792e'); p.rect(0, 4, 2, 2, '#fff4e4'); p.slab(5, 4, 12, 5, '#e8792e', 1); p.rect(7, 8, 8, 1, '#fff4e4');
  p.poly([[15, 2], [17, 0], [18, 2], [20, 0], [21, 3], [24, 5], [20, 7], [15, 7]], '#e8792e'); p.rect(20, 5, 4, 2, '#fff4e4'); p.set(24, 5, INK); p.set(20, 4, INK);
  for (const [x, on] of [[6, n], [9, 1 - n], [13, n], [16, 1 - n]]) p.rect(x + (on ? 1 : 0), 9, 1, on ? 3 : 4, '#5a2f1c');
  p.edge(); p.rect(22, 7, 5, 3, INK); p.rect(23, 7, 3, 2, '#ff8fb8');
}));
const messy = (c) => (p, x, y, d) => { p.rect(x - 5, y - 1, 11, 4, c); for (const i of [-5, -2, 1, 4]) p.rect(x + i, y - 3, 2, 3, c); p.rect(d > 0 ? x - 6 : x + 5, y, 2, 6, c); };
/** Its face, looking out, with the slipper. */
const SNOUT = sheet(17, 17, (p) => { p.poly([[2, 1], [6, 4], [3, 8]], '#f07a2c'); p.poly([[13, 1], [9, 4], [12, 8]], '#f07a2c'); p.oval(7.5, 7, 5, 4.2, '#f07a2c'); p.oval(7.5, 9, 3, 2.6, '#fff6e8'); p.rect(4, 6, 1, 2, INK); p.rect(10, 6, 1, 2, INK); p.rect(7, 8, 2, 1, INK); p.edge(); p.rect(5, 10, 10, 4, INK); p.rect(6, 11, 8, 2, '#ff8fb8'); p.rect(6, 11, 3, 1, '#ffc4da'); });
/** Late for the bins, in his dressing gown. */
const late = (how = {}) => person({ skin: SKIN.medium, top: ['#6a3fa0', '#8e5bd6'], legs: ['#9db7d9', '#c4d8ee'], shoes: '#ff8fb8', coat: 3, hair: messy('#2a2230'), ...how, over: { body: (p, x, y) => { p.rect(x - 5, y + 7, 11, 1, '#ffd95c'); p.rect(x + 1, y, 2, 5, '#f4e7ff'); } } });
const WED = '#ffd2a8';
function street(px, along, { door = -1 } = {}) {
  for (let y = 0; y < 61; y++) px.rect(0, y, 107, 1, y < 8 ? '#8fb8e0' : y < 16 ? '#c7cfe6' : y < 26 ? WED : y < 46 ? '#ffe3c0' : y < 50 ? '#c9c4bd' : y === 50 ? '#8f8a86' : '#5e6173');
  for (let i = Math.floor(along / 36) - 1; i < Math.floor(along / 36) + 4; i++) {
    const n = ((i % 3) + 3) % 3, x = i * 36 - along;
    stamp(px, HOUSES[n], x + 17, 47, {});
    if (i === door) { px.rect(x + 5, 31, 10, 17, '#2a2230'); px.rect(x + 5, 31, 3, 17, DOORS[n]); }
    else if (i !== 0) stamp(px, THEIRS, x + 24, 50);   // everybody else's is out
  }
  for (let i = 0; i < 6; i++) { const x = ((i * 26 - along * 1) % 156 + 156) % 156 - 20; px.rect(x, 56, 12, 1, '#d8d3c4'); }
}
const puff = (px, x, y, k, c = '#e9e6ee') => { if (k > 0 && k < 1) px.ellipse(x, y - k * 3, 1 + k * 2.6 * (1 - k * 0.6), 1 + k * 2 * (1 - k * 0.6), c); };
function binDay(px, sec) {
  const part = 1.0, run = 1.35, stop = 3.5;
  if (sec > part - 0.1) {
    const along = -20 + smooth(sec, run + 0.2, stop) * 150, there = sec >= stop, gone = mix(56, 66, smooth(sec, part, 2.2)) + quicken(sec, 2.4, 4) * 90, foot = 54;
    street(px, along, { door: 0 });
    stamp(px, LORRY, gone, 57 + (Math.floor(sec * 12) % 2 && sec < stop ? 0 : 0) - (Math.floor(sec * 8) % 2), {});
    for (let i = 0; i < 5; i++) puff(px, gone - 30 - i * 5 - (sec * 20) % 5, 52, ((sec * 1.6 + i * 0.21) % 1), '#d6d2da');
    const x = sec < run ? mix(29, 36, smooth(sec, part, run)) : 36 + smooth(sec, run, 2.4) * 6;
    // he and his bin, flat out
    const beat = sec * 2.7, hop = there ? 0 : Math.abs(Math.sin(beat * Math.PI * 2)) * 2;
    stamp(px, HIS, x - 17, foot + 1 - hop * 0.8, { turn: there ? 0 : -0.42 + Math.sin(beat * 6.28) * 0.08, ax: 14, ay: 26 });
    const man = there ? late({ near: [-7, 4], far: [5, -6 + (Math.floor(sec * 4) % 2)], mouth: 'o', eyes: 'wide' }) : late({ walk: beat, near: [-9, 5], far: [10, -5], mouth: 'roar', eyes: 'wide' });
    stand(px, man, x, foot + 1 - hop, { turn: there ? 0 : 0.12 });
    if (!there) for (let i = 0; i < 4; i++) puff(px, x - 24 - i * 6, foot, ((sec * 2 + i * 0.27) % 1));
    // a fox goes by, with one of his slippers
    if (sec > 3.05) { const fx = mix(-12, 118, over(sec, 3.0, 4.75)); stamp(px, FOX[Math.floor(sec * 10) % 2], fx, 58, {}); }
    // one slipper is left behind
    if (sec > 2.3) { const q = sec - 2.3, sx = 34 - (along - (-20 + smooth(2.3, run + 0.2, stop) * 150)), sy = foot + 1 - Math.max(0, Math.sin(Math.min(1, q * 2) * Math.PI) * 14); if (sx > -6) { px.rect(sx - 2, sy - 2, 5, 3, INK); px.rect(sx - 1, sy - 1, 4, 1, '#ff8fb8'); } }
  }
  if (sec < part + 0.6) {
    const away = over(sec, part, part + 0.55);
    if (sec < part) for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) px.set(x, y, (y % 12 === 0) ? '#5f3b22' : (x + Math.floor(y / 12) * 31) % 46 === 0 ? '#5f3b22' : '#80522f');
    // the page that is left comes apart along its lines; the two before it are flung aside
    const last = LETTER[2];
    for (let j = 0; j < last.h; j++) { const strip = Math.floor(j / 3), go = clamp((away - chance(strip, 5) * 0.45) / 0.55) ** 2 * 125 * (strip % 2 ? 1 : -1); if (away < 1 || Math.abs(go) < 107) for (let i = 0; i < last.w; i++) { const c = last.cells[j * last.w + i]; if (c) px.set(17 + i + go, 1 + j, c); } }
    const two = quicken(sec, 0.42, 0.85), one = quicken(sec, 0.02, 0.42);
    if (two < 1) stamp(px, LETTER[1], 53 + two * 120, 67 - two * 24, { turn: two * 1.1 });
    if (one < 1) stamp(px, LETTER[0], 53 - one * 120, 67 - one * 20, { turn: -one * 1.1 });
  }
}

// ---------- two: the kitchen, in the morning ----------
const KITCHEN = sheet(107, 61, (p) => {
  p.rect(0, 0, 107, 61, '#f6d98f'); for (let y = 0; y < 30; y += 6) for (let x = 0; x < 107; x += 6) { p.rect(x, y, 5, 5, '#fae3a6'); }
  p.rect(36, 3, 30, 21, '#fdf6e3'); p.rect(38, 5, 26, 17, '#6fa8dc'); p.rect(38, 14, 26, 8, '#f7b58a'); p.oval(56, 17, 4, 4, '#ffe27a'); p.rect(38, 19, 26, 3, '#5a9a5a'); p.rect(50, 5, 2, 17, '#fdf6e3');
  for (const x of [2, 18]) { p.rect(x, 2, 15, 15, '#3f8f8a'); p.rect(x + 1, 3, 13, 13, '#55aaa2'); p.rect(x + 11, 9, 1, 3, '#fdf6e3'); }
  p.rect(0, 29, 107, 3, '#c98a4e'); p.rect(0, 32, 107, 2, '#8a5a30'); p.rect(0, 34, 107, 14, '#3f8f8a'); for (let x = 1; x < 107; x += 18) { p.rect(x, 35, 16, 12, '#55aaa2'); p.rect(x + 13, 38, 1, 4, '#fdf6e3'); }
  p.rect(76, 0, 31, 48, '#e8edf2'); p.rect(76, 0, 1, 48, '#b7c2cf'); p.rect(77, 16, 30, 1, '#b7c2cf'); p.rect(79, 7, 2, 7, '#8f9bb0'); p.rect(79, 20, 2, 10, '#8f9bb0'); p.rect(88, 4, 8, 8, '#ffffff'); p.oval(91, 8, 2, 2, '#d64f45'); p.rect(89, 22, 9, 7, '#ffffff'); p.line(90, 27, 93, 24, '#3fa35a'); p.line(93, 24, 96, 27, '#3fa35a');
  for (let y = 48; y < 61; y += 4) for (let x = 0; x < 107; x += 8) p.rect(x + ((y / 4) % 2) * 4, y, 4, 4, '#b9654a'); for (let y = 48; y < 61; y++) for (let x = 0; x < 107; x++) if (p.get(x, y) !== '#b9654a') p.set(x, y, '#d98a6a');
});
const plaits = (p, x, y, d) => { p.rect(x - 5, y, 11, 4, '#d9692e'); p.rect(d > 0 ? x - 5 : x + 4, y, 3, 9, '#d9692e'); };
const viking = (how = {}) => person({ skin: SKIN.light, top: ['#4f7fc4', '#7aa8e0'], legs: ['#4f7fc4', '#7aa8e0'], shoes: '#fdf6e3', hair: plaits, blush: true, ...how, over: { body: (p, x, y, h) => { for (let j = 2; j < h; j += 3) p.rect(x - 3, y + j, 8, 1, '#b9d4f4'); } } });
const COLANDER = sheet(23, 11, (p) => { p.oval(11, 9, 8.4, 8, '#aab6c8'); p.rect(0, 10, 23, 1, null); p.rect(3, 8, 17, 2, '#d3dbe6'); p.rect(1, 7, 3, 2, '#7d879c'); p.rect(19, 7, 3, 2, '#7d879c'); for (const [x, y] of [[7, 5], [10, 3], [13, 5], [16, 5], [10, 6], [5, 6]]) p.set(x, y, '#4a5268'); p.oval(6, 3, 0.6, 0.6, '#eef2f7'); }).edge();
const BANANA = sheet(9, 13, (p) => { p.rows(['......kk.', '.....kBk.', '.....kyk.', '....kyyk.', '...kyyyk.', '..kyyyyk.', '.kyyyYk..', '.kyyYYk..', '.kyyYk...', '.kyYYk...', '..kyyk...', '..kBBk...', '...kk....'], 0, 0, { y: '#ffdf55', Y: '#e0a63a', B: '#7a5230' }); });
const SHIELD = sheet(17, 17, (p) => { p.oval(8, 8, 7, 7, '#7d879c'); p.oval(8, 8, 5.6, 5.6, '#c5cfdd'); p.oval(6, 6, 1.6, 1.6, '#eef2f7'); p.oval(8, 8, 1.6, 1.6, '#2c3246'); }).edge();
const WHISK = sheet(9, 23, (p) => { p.oval(4, 6, 3, 5, '#d3dbe6'); p.oval(4, 6, 1.4, 3.4, '#8f9bb0'); p.rect(4, 1, 1, 11, '#eef2f7'); p.rect(3, 12, 3, 10, '#d64f45'); }).edge();
const TOWEL = sheet(25, 23, (p) => { p.poly([[6, 1], [18, 1], [23, 21], [1, 21]], '#fdf6e3'); for (let y = 0; y < 23; y++) for (let x = 0; x < 25; x++) if (p.get(x, y) && (x % 6 < 2 || y % 6 < 2)) p.set(x, y, x % 6 < 2 && y % 6 < 2 ? '#a8322f' : '#e58a80'); }).edge();
const CAT = sheet(20, 24, (p) => { p.oval(9, 18, 6, 5, '#7d7f8f'); p.oval(9, 10, 5.6, 4.4, '#7d7f8f'); p.poly([[4, 7], [5, 3], [8, 6]], '#7d7f8f'); p.poly([[11, 6], [14, 3], [15, 7]], '#7d7f8f'); p.oval(17, 18, 1, 4, '#7d7f8f'); p.edge(); p.rect(6, 9, 2, 2, '#ffe27a'); p.rect(11, 9, 2, 2, '#ffe27a'); p.set(7, 10, INK); p.set(12, 10, INK); p.rect(9, 12, 1, 1, '#ff8fb8'); p.rect(8, 16, 4, 6, '#a9abb8'); });
const LIME = sheet(15, 8, (p) => { p.oval(7, 7, 5.6, 5.6, '#7ed957'); p.oval(5, 4, 1, 1, '#c9f59a'); for (let x = 0; x < 15; x++) p.set(x, 7, null); }).edge();
const mumHair = (p, x, y, d) => { p.oval(x, y + 1, 6, 3, '#3a2320'); p.rect(d > 0 ? x - 6 : x + 4, y, 3, 9, '#3a2320'); p.oval(x + 1, y - 3, 2.6, 2.2, '#3a2320'); p.set(x - 6, y - 3, '#3a2320'); p.set(x + 5, y - 4, '#3a2320'); };
const MUG = sheet(9, 9, (p) => { p.rect(1, 1, 5, 6, '#fdf6e3'); p.rect(1, 1, 5, 1, '#7a4a2a'); p.rect(6, 3, 2, 3, '#fdf6e3'); p.set(6, 4, null); p.rect(2, 4, 3, 1, '#d64f45'); }).edge();
const mum = (how = {}) => person({ dir: -1, skin: SKIN.light, top: ['#c26a94', '#e892b8'], legs: ['#8a86a8', '#aaa6c6'], shoes: '#8a86a8', coat: 2, hair: mumHair, ...how, held: (x, y) => sheet(60, 56, (p) => p.lay(MUG, x - 7, y - 5)) });
/** Something that comes flying and lands where it goes at `at`. */
const lands = (px, s, sec, at, from, to, how = {}) => { const k = quicken(sec, at - 0.22, at); if (k > 0) stamp(px, s, mix(from[0], to[0], k), mix(from[1], to[1], k), { ...how, turn: (how.turn ?? 0) + (1 - k) * 2.4 }); };
const swept = (px, sec, at, wide = 107) => { const k = over(sec, at, at + 0.35); if (k <= 0 || k >= 1) return; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, q = 20 + k * wide * 0.5; for (let n = 0; n < 4; n++) px.set(50 + Math.cos(a) * (q + n) * 1.2, 24 + Math.sin(a) * (q + n) * 0.8, '#ffffff'); } };
function vikingDay(px, sec) {
  const part = 1.15, hat = 1.8, roar = 3.0, x = 46, foot = 56;
  if (sec > part - 0.05) {
    const on = sec > roar, jolt = on && sec < roar + 0.7 ? Math.round(Math.sin(sec * 50)) : 0, put = [hat, hat + 0.18, hat + 0.32, hat + 0.62, hat + 0.8].some((a) => sec >= a && sec < a + 0.1) ? 1 : 0;
    const shaken = { set: (a, b, c) => px.set(a + jolt, b, c) };
    KITCHEN.cells.forEach((c, i) => shaken.set(i % 107, Math.floor(i / 107), c)); if (jolt) for (let y = 0; y < 61; y++) px.set(jolt > 0 ? 0 : 106, y, px.get(jolt > 0 ? 1 : 105, y));
    stamp(shaken, CAT, 14, 30 - (on && sec < roar + 0.3 ? 3 : 0)); lands(shaken, LIME, sec, hat + 0.95, [40, -10], [13, on && sec < roar + 0.3 ? 8 : 12]);
    const wave = on ? Math.sin(sec * 9) * 0.05 : 0;
    stand(shaken, mum({ near: on ? [5, -1] : [5, 3], far: on ? [-5, -9] : [3, 8], eyes: on ? 'open' : 'shut', mouth: on ? 'grin' : 'flat', look: [-1, 0] }), 88, foot);
    lands(shaken, TOWEL, sec, hat + 0.46, [120, 20], [x - 4, foot - 5], { turn: wave });
    const kid = viking(on ? { near: [-3, 5], far: [5, -10], mouth: 'roar', eyes: 'shut', look: [0, 0] } : { near: [2, 8], far: [5, 6], look: [0, sec > hat - 0.3 && sec < hat + 0.6 ? -1 : 0], mouth: sec > hat + 0.5 ? 'grin' : 'flat', eyes: sec > hat - 0.1 && sec < hat + 0.15 ? 'shut' : 'open' });
    const ky = foot + put;
    if (sec > hat + 0.8) { const [hx, hy] = on ? [x + 9, foot - 35] : [x + 9, foot - 14]; stamp(shaken, WHISK, hx, hy + 6, { turn: on ? 0.25 + Math.sin(sec * 22) * 0.18 : 0.5 }); } else lands(shaken, WHISK, sec, hat + 0.8, [110, 60], [x + 9, foot - 8], { turn: 0.5 });
    stand(shaken, kid, x, ky);
    lands(shaken, BANANA, sec, hat + 0.18, [-10, 10], [x - 9, ky - 34], { flip: true }); lands(shaken, BANANA, sec, hat + 0.32, [120, -10], [x + 12, ky - 34]);
    lands(shaken, COLANDER, sec, hat, [x + 1, -12], [x + 1, ky - 29]);
    lands(shaken, SHIELD, sec, hat + 0.62, [-20, 60], [x - 9, ky - 9 + (on ? -2 : 0)]);
    if (on) { swept(px, sec, roar); swept(px, sec, roar + 0.3); if (sec < roar + 1.2) px.label('RAAAH!', 72, 14); }
  }
  if (sec < part + 0.55) pageApart(px, EMAIL, quicken(sec, -0.35, part) * 98, over(sec, part, part + 0.5));
}

// ---------- three: what the robot did, all night ----------
const SITE = sheet(107, 61, (p) => {
  p.rect(0, 0, 107, 61, '#eef2fb'); p.rect(0, 0, 107, 6, '#33405c'); for (const [x, c] of [[4, '#ff7a6b'], [8, '#ffd95c'], [12, '#7ee0b0']]) p.rect(x, 2, 2, 2, c); p.rect(22, 2, 50, 2, '#515f82');
  p.rect(8, 10, 40, 3, '#515f82'); p.rect(8, 15, 28, 1, '#b3bdd6');
  const cards = ['#ffd2a8', '#bfe6d0', '#cfd0f5']; cards.forEach((c, i) => { p.rect(58 + i * 16, 10, 14, 12, c); p.poly([[59 + i * 16, 21], [64 + i * 16, 14], [70 + i * 16, 21]], ['#e8792e', '#3fa35a', '#7a6bd6'][i]); });
  p.rect(0, 52, 107, 9, '#33405c'); p.rect(0, 52, 107, 1, '#515f82');
});
/** The robot: `push` leans it into its work, with its feet going; `proud` has it standing back. */
const robot = ({ push = false, step = 0, proud = false, glance = 0, blink = false } = {}) => sheet(46, 40, (p) => {
  const steel = '#a9b8d2', dark = '#6f7f9c', pale = '#d6e0f0', lean = push ? 5 : 0, at = (drawIt) => p.lay(sheet(46, 40, drawIt).edge(), 0, 0);
  at((q) => { for (const [n, x] of [[0, 14], [1, 20]]) { const back = push ? Math.sin(step + n * 3.14) * 5 - 5 : 0; q.line(x + 2, 27, x + 2 + back, 35, dark, 3); q.rect(x + back, 35, 6, 3, '#4a5268'); } });
  at((q) => { q.slab(11 + lean * 0.5, 16, 16, 13, steel, 2); q.rect(12 + lean * 0.5, 18, 2, 9, dark); q.rect(16 + lean * 0.5, 20, 8, 5, '#33405c'); q.rect(17 + lean * 0.5, 21, 2, 2, '#ff7a6b'); q.rect(21 + lean * 0.5, 21, 2, 2, '#ffd95c'); });
  at((q) => { q.slab(9 + lean, 4, 20, 13, steel, 2); q.rect(10 + lean, 6, 2, 9, dark); q.rect(12 + lean, 5, 14, 1, pale); q.rect(18 + lean, 1, 2, 3, dark); q.rect(17 + lean, 0, 4, 2, '#ff7a6b'); q.slab(14 + lean, 7, 13, 7, '#1f2740', 1); });
  const ex = 17 + lean + glance; if (push) { p.rect(ex, 9, 3, 1, '#7ee0b0'); p.rect(ex + 5, 9, 3, 1, '#7ee0b0'); p.rect(ex + 2, 12, 4, 1, '#7ee0b0'); } else { p.rect(ex, 8, 2, blink ? 1 : 3, '#7ee0b0'); p.rect(ex + 5, 8, 2, blink ? 1 : 3, '#7ee0b0'); p.rect(ex + 1, 12, 5, 1, '#7ee0b0'); }
  if (push) at((q) => { q.line(20, 21, 34, 20, dark, 3); q.rect(34, 17, 3, 6, '#4a5268'); }); else if (proud) { at((q) => { q.line(13, 19, 8, 23, dark, 3); q.line(8, 23, 12, 26, dark, 3); }); at((q) => { q.line(27, 19, 33, 14, dark, 3); q.rect(32, 8, 3, 6, '#4a5268'); q.rect(31, 11, 5, 4, '#4a5268'); }); } else at((q) => { q.line(26, 19, 28, 27, dark, 3); });
});
const BUTTON = (down = 0) => sheet(38, 22, (p) => { p.slab(1, 5, 36, 16, '#a8322f', 3); p.slab(1, 1 + down, 36, 16, '#e8564f', 3); p.rect(4, 2 + down, 30, 1, '#ff9a8f'); p.lay(word('OK', '#fffdf2', '#f3c9c0'), 11, 4 + down); }).edge();
const bun = (p, x, y) => { p.oval(x, y + 1, 6, 3, '#241a22'); p.oval(x - 1, y - 4, 3, 2.6, '#241a22'); p.rect(x + 4, y, 3, 7, '#241a22'); };
const coder = (how = {}) => person({ dir: -1, skin: SKIN.deep, top: ['#c98a2e', '#f2b83c'], legs: ['#4f5b8a', '#6f7db0'], shoes: '#fdf6e3', coat: 1, hair: bun, look: [-1, 0], ...how, held: (x, y) => sheet(60, 56, (p) => p.lay(MUG, x - 7, y - 5)) });
function buttonNight(px, sec) {
  const part = 1.2, done = 3.2, x0 = 53, floor = 52;
  if (sec > part - 0.05) {
    SITE.cells.forEach((c, i) => px.set(i % 107, Math.floor(i / 107), c));
    const moved = Math.round(3 * over(sec, 1.9, done)), pushing = sec < done, heave = pushing ? Math.floor(sec * 14) % 2 : 0, bx = x0 + moved;
    if (sec > done + 0.2) { for (let i = 0; i < 20; i += 2) px.rect(x0 - 19, floor - 1 - i, 1, 1, '#a8322f'); }
    stamp(px, BUTTON(0), bx, floor + (heave && pushing ? 0 : 0), { turn: pushing ? heave * 0.02 : 0 });
    const back = settle(sec, done, done + 0.4) * 11;
    stamp(px, robot(pushing ? { push: true, step: sec * 26 } : { proud: sec > done + 0.35, glance: sec > done + 0.8 ? 1 : 0, blink: sec > 4.1 && sec < 4.25 }), x0 - 41 + moved + 9 - back + heave, floor, { ax: 18, ay: 38 });
    if (pushing) for (let i = 0; i < 5; i++) { const q = (sec * 2.2 + i * 0.2) % 1; px.rect(x0 - 26 - q * 12 - i, 12 + i * 2 - Math.sin(q * 3.14) * 8 + q * 8, 1, 2, '#4f9fe8'); puff(px, x0 - 44 - i * 3, floor - 1, q, '#c9d3ea'); }
    stand(px, coder({ near: sec > done + 0.5 && sec < done + 1 ? [5, -2] : [5, 3], eyes: sec > done && sec < done + 0.9 ? 'wide' : 'open', mouth: 'flat' }), 93, floor);
    if (sec > done + 0.25) { const y = 25; px.rect(x0 - 19, y, 1, 4, INK); px.rect(x0 - 16 + 1, y, 1, 4, INK); px.rect(x0 - 19, y + 1, 5, 1, INK); px.label('3 pixels', x0 - 12, y - 5); }
    if (sec > done + 0.35) for (const [a, b, n] of [[14, 14, 0], [40, 9, 1], [8, 30, 2]]) if (Math.floor(sec * 5 + n) % 3) { px.rect(a - 1, b, 3, 1, '#ffd95c'); px.rect(a, b - 1, 1, 3, '#ffd95c'); }
  }
  if (sec < part + 0.45) pageApart(px, CODE, quicken(sec, -0.3, part) * 165, over(sec, part, part + 0.42));
}

// ---------- four: one word, from the back seat ----------
const NIGHT = ['#141a38', '#1b2450', '#26346b', '#34477f'];
const CAR = sheet(72, 33, (p) => {
  p.poly([[14, 13], [21, 2], [50, 2], [60, 13]], '#d64f45'); p.slab(1, 12, 70, 15, '#d64f45', 3); p.rect(2, 21, 68, 5, '#a8322f'); p.rect(5, 13, 60, 1, '#ff9a8f');
  p.rect(67, 15, 4, 4, '#ffe9a8'); p.rect(1, 15, 3, 4, '#ff7a6b'); p.rect(37, 13, 1, 12, '#a8322f'); p.rect(32, 16, 3, 1, '#ffd2c8'); p.rect(55, 16, 3, 1, '#ffd2c8');
}).edge();
const WHEEL = sheet(13, 13, (p) => { p.oval(6, 6, 5, 5, '#20263c'); p.oval(6, 6, 2.4, 2.4, '#aab3c6'); }).edge();
const moon = (px, x, y, r) => { if (r < 1) { px.set(x, y, '#fff6cf'); return; } px.ellipse(x, y, r, r, '#fff1b8'); if (r > 4) { px.ellipse(x + r * 0.35, y - r * 0.3, r * 0.2, r * 0.2, '#e6cf86'); px.ellipse(x - r * 0.4, y + r * 0.2, r * 0.28, r * 0.24, '#e6cf86'); px.ellipse(x + r * 0.2, y + r * 0.55, r * 0.15, r * 0.12, '#e6cf86'); } };
const within = (px, x, y, w, h) => ({ set: (a, b, c) => { if (a >= x && b >= y && a < x + w && b < y + h) px.set(a, b, c); } });
function road(px, sec) {
  for (let y = 0; y < 61; y++) px.rect(0, y, 107, 1, NIGHT[y < 12 ? 0 : y < 24 ? 1 : y < 34 ? 2 : 3]);
  for (let i = 0; i < 26; i++) px.set(chance(i, 1) * 107, chance(i, 2) * 28, chance(i, 3) + sec * 0.7 % 1 > 0.9 ? '#ffffff' : '#8f9fd0');
  moon(px, 86, 12, 7);
  // what is near goes by quickly, what is far slowly, and the moon not at all
  for (let x = 0; x < 107; x++) { const far = x + sec * 5, mid = x + sec * 22; px.rect(x, 33 - Math.round(4 * Math.sin(far * 0.06) + 2 * Math.sin(far * 0.13)), 1, 20, '#22305f'); px.rect(x, 39 - Math.round(2.5 * Math.sin(mid * 0.09 + 1) + 1.5 * Math.sin(mid * 0.21)), 1, 14, '#1a2748'); }
  for (let i = 0; i < 5; i++) { const x = ((i * 34 - sec * 74) % 170 + 170) % 170 - 24; px.rect(x + 5, 34, 2, 14, '#0f1730'); px.ellipse(x + 6, 29, 7, 8, '#12203c'); px.ellipse(x + 4, 27, 3, 3, '#1c3050'); }
  px.rect(0, 47, 107, 14, '#2c3350'); px.rect(0, 47, 107, 1, '#4a5478');
  for (let i = 0; i < 5; i++) px.rect(((i * 30 - sec * 110) % 150 + 150) % 150 - 20, 56, 13, 1, '#c9cfe6');
}
const kidHair = (p, x, y) => { p.oval(x, y + 1, 6, 3, '#1f1a22'); p.oval(x - 5, y - 1, 2, 2, '#1f1a22'); p.oval(x + 5, y - 1, 2, 2, '#1f1a22'); };
function car(px, x, y, sec) {
  const up = Math.floor(sec * 9) % 2;
  stamp(px, CAR, x, y - up, { ay: 32 });
  const wx = x - 35.5, wy = y - 32 - up;
  for (const [a, w] of [[19, 17], [39, 15]]) px.rect(wx + a, wy + 4, w, 9, '#7d95cc');
  stand(within(px, wx + 39, wy + 4, 15, 9), person({ dir: 1, skin: SKIN.medium, top: ['#2f7f86', '#3fa3ab'], hair: messy('#5a3524'), look: [1, 0] }), wx + 45, wy + 34);
  const point = person({ dir: 1, small: 1, skin: SKIN.medium, top: ['#e0a63a', '#ffd95c'], hair: kidHair, look: [1, -1], mouth: 'o', eyes: 'wide' });
  stand(within(px, wx + 19, wy + 3, 17, 10), point, wx + 25, wy + 31);
  // an arm out of the window, at the moon
  px.rect(wx + 36, wy + 4, 3, 9, '#d64f45');
  const wag = Math.floor(sec * 5) % 2, arm = sheet(20, 20, (p) => { p.line(4, 15, 10, 7, '#ffd95c', 3); p.line(10, 7, 12 + wag, 4, SKIN.medium[1], 2); }).edge(); stamp(px, arm, wx + 34, wy + 12, { ax: 4, ay: 15 });
  for (const a of [15, 56]) { stamp(px, WHEEL, wx + a, y + 3 - 0); px.set(wx + a + Math.round(Math.cos(sec * 14) * 2), y - 3 + Math.round(Math.sin(sec * 14) * 2), '#4a5268'); }
}
const ASK = sheet(40, 21, (p) => { p.slab(1, 1, 36, 14, '#ffffff', 3); p.poly([[22, 14], [28, 14], [24, 19]], '#ffffff'); p.edge(); p.lay(word('WHY?', '#4f7fe0', '#2f56ad'), 4, 3); });
const EARTH = [8, 30], FAR = 90;
function moonRide(px, sec) {
  const pull = 2.0, shut = 2.95, k = smooth(sec, pull, shut);
  if (k < 1) { road(px, sec); car(px, 42 + Math.sin(sec * 1.3) * 1.5, 54, sec); const say = settle(sec, 0.05, 0.25) - quicken(sec, 1.75, 1.95); if (say > 0) stamp(px, ASK, 36, 21, { sx: say, sy: say }); }
  if (k <= 0) return;
  // and back, and back, until the whole of it, car and road and all, is three squares wide, and the moon where it really is: thirty Earths off
  const r = mix(118, 1.4, 1 - (1 - k) ** 2.2), cx = mix(44, EARTH[0], k), cy = mix(34, EARTH[1], k);
  for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) { const q = Math.hypot(x - cx, y - cy); if (q > r) px.set(x, y, q < r + 1 && k < 0.98 ? '#4f9fe8' : '#080b1c'); }
  for (let i = 0; i < 46; i++) { const x = Math.floor(chance(i, 21) * 107), y = Math.floor(chance(i, 22) * 61); if (Math.hypot(x - cx, y - cy) > r + 2 && (y < 14 || y > 46)) px.set(x, y, (Math.floor(sec * 4 + i) % 5) ? '#59648f' : '#c9d3f5'); }
  if (k >= 1) { px.rect(EARTH[0] - 1, EARTH[1] - 1, 3, 3, '#4f9fe8'); px.set(EARTH[0], EARTH[1], '#6cc95a'); px.set(EARTH[0] - 1, EARTH[1] + 1, '#6cc95a'); }
  moon(px, mix(86, EARTH[0] + FAR, k), mix(12, EARTH[1], k), mix(7, 0.6, k));
  if (k >= 1) {
    // the road there, and the same car on it: at seventy miles an hour, not stopping, it is nearly five months
    for (let i = 0; i < (FAR - 7) * over(sec, shut, shut + 0.4); i += 3) px.set(EARTH[0] + 4 + i, EARTH[1] + 1, '#6f7cae');
    const go = EARTH[0] + 5 + over(sec, shut + 0.1, shut + 5) * FAR * 0.9, y = EARTH[1] - (Math.floor(sec * 8) % 2);
    px.rect(go, y, 6, 2, '#ff6b5e'); px.rect(go + 1, y - 1, 3, 1, '#ffd2c8'); px.rect(go + 6, y, 1, 1, '#ffe9a8'); px.set(go + 1, EARTH[1] + 2, '#c9cfe6'); px.set(go + 4, EARTH[1] + 2, '#c9cfe6');
    const g = Math.floor(sec * 5) % 2; for (const [a, b] of [[0, 2 + g], [0, -2 - g], [2 + g, 0], [-2 - g, 0]]) px.set(EARTH[0] + FAR + a, EARTH[1] + b, '#8f8a6a');
    px.label('us', EARTH[0] + 1, EARTH[1] - 7); px.label('moon', 95, EARTH[1] - 8); if (sec > shut + 0.45) px.label("5 months' drive", 53, EARTH[1] + 11);
  }
}

// ---------- five: anything else, and yours ----------
const MANUAL = sheet(107, 61, (p) => { p.rect(0, 0, 107, 61, '#e9eef2'); p.slab(10, 14, 34, 26, '#c5cfdd', 3); p.rect(16, 10, 8, 5, '#c98a4e'); p.rect(29, 10, 8, 5, '#c98a4e'); p.rect(40, 24, 7, 2, DARK); for (const [y, x] of [[18, 50], [30, 50]]) p.line(44, y, x, y - 3, DARK); lines(p, 54, 10, 44, 14, [GREY], 31); lines(p, 10, 46, 40, 4, [GREY], 32); });
const HOMEWORK = sheet(107, 61, (p) => { p.rect(0, 0, 107, 61, '#fffdf2'); for (let y = 6; y < 61; y += 5) p.rect(0, y, 107, 1, '#bcd3ee'); p.rect(14, 0, 1, 61, '#f0a0a0'); lines(p, 18, 9, 80, 10, ['#3f5fae'], 41, 5); });
const SMALL = sheet(107, 61, (p) => { p.rect(0, 0, 107, 61, PAPER); for (let y = 3; y < 59; y += 2) for (let x = 5; x < 102; x++) if (chance(x, y, 3) > 0.3) p.set(x, y, '#8f8a80'); });
const flat = (px, c, floor, f) => { px.rect(0, 0, 107, floor, c); px.rect(0, floor, 107, 61 - floor, f); };
const TOASTER = sheet(38, 26, (p) => { p.slab(2, 4, 32, 19, '#c5cfdd', 4); p.rect(2, 18, 32, 4, '#7d879c'); p.rect(6, 7, 10, 2, '#eef2f7'); p.rect(8, 3, 8, 2, '#33384d'); p.rect(20, 3, 8, 2, '#33384d'); p.rect(34, 11, 3, 3, '#33384d'); p.rect(6, 23, 5, 2, '#33384d'); p.rect(25, 23, 5, 2, '#33384d'); }).edge();
const TOAST = sheet(13, 13, (p) => { p.slab(1, 1, 11, 11, '#b9763a', 1); p.rect(3, 3, 7, 7, '#f0c98a'); }).edge();
/** One more wordy thing, there and gone: its page, and then what it was about. */
function quick(px, sec, from, long, page, after) {
  const s = sec - from; if (s < 0 || s >= long) return;
  const part = long * 0.3; if (s > part) after(s - part, over(s, part, long));
  if (s < part + 0.24) pageApart(px, page, 0, over(s, part, part + 0.22));
}
const WAITING = [['late', 13], ['viking', 36], ['robot', 62], ['coder', 90]];
function yours(px, sec) {
  quick(px, sec, -0.12, 1.02, MANUAL, (s) => { flat(px, '#f59a7a', 46, '#c9654e'); const up = Math.sin(Math.min(1, s * 2.2) * 1.57); for (const [x, n] of [[46, 0], [58, 1]]) stamp(px, TOAST, x + (n ? 1 : -1) * up * 14, 36 - up * 34 + s * s * 30, { turn: s * (n ? 5 : -5), ay: 6 }); stamp(px, TOASTER, 53, 52 + (s < 0.12 ? 1 : 0)); });
  quick(px, sec, 0.9, 0.86, HOMEWORK, (s) => { flat(px, '#f7c98a', 48, '#6a4a3c'); for (let i = 0; i < 40; i++) { const q = (s * 1.7 + chance(i, 1)) % 1, a = (chance(i, 2) - 0.5) * 70; px.rect(53 + a * q, 20 - Math.sin(q * 3.14) * 26 * chance(i, 3) + q * q * 30, 2 + (i % 2), 2, ['#ff5a3a', '#ffb03a', '#ffe27a'][i % 3]); } px.outlined(() => { px.poly([[24, 50], [45, 20], [61, 20], [84, 50]], '#7a5648'); }); px.poly([[45, 20], [61, 20], [64, 27], [58, 25], [55, 38], [51, 27], [47, 29], [42, 25]], '#ff5a3a'); px.rect(47, 20, 13, 2, '#ffe27a'); });
  quick(px, sec, 1.76, 0.84, SMALL, (s) => { px.rect(0, 0, 107, 61, PAPER); for (let y = 3; y < 59; y += 2) if (Math.abs(y - 31) > 11) for (let x = 5; x < 102; x++) if (chance(x, y, 3) > 0.3) px.set(x, y, '#d9d2c2'); px.outlined(() => { for (let x = 6; x < 84; x++) px.rect(x, 30 + Math.sin(x * 0.17 - s * 14) * 5 * Math.min(1, s * 4), 1, 4, Math.floor(x / 4) % 2 ? '#3fa35a' : '#7fdc96'); const hy = 30 + Math.sin(84 * 0.17 - s * 14) * 5 * Math.min(1, s * 4); px.ellipse(88, hy + 1, 6, 4, '#3fa35a'); }); const hy = 30 + Math.sin(84 * 0.17 - s * 14) * 5 * Math.min(1, s * 4); px.rect(88, hy - 1, 3, 3, '#ffffff'); px.rect(90, hy - 1, 1, 3, INK); if (Math.floor(s * 12) % 2) px.rect(95, hy + 2, 6, 1, '#ff5a4a'); });
  if (sec < 2.6) return;
  const fox = 4.05, found = sec > fox + 0.35;   // the fox of the first scene, in his bin
  // everybody who has been in it, on a clean page, waiting for you
  px.rect(0, 0, 107, 61, PAPER); px.rect(0, 51, 107, 10, '#f3e6cf'); px.rect(0, 51, 107, 1, FOLD);
  WAITING.forEach(([who, x], i) => {
    const at = 2.6 + i * 0.09, y = 60 + (1 - bounce(sec, at - 0.1, at + 0.35)) * 50, tap = sec > 3.6 && Math.floor(sec * 5) % 2;
    if (who === 'late') { if (sec > fox) stamp(px, SNOUT, x - 5, y - 14 - bounce(sec, fox, fox + 0.4) * 22, { ay: 8, flip: true }); stamp(px, HIS, x - 5, y - 2, { ay: 26 }); stand(px, late({ look: found ? [-1, -1] : [0, 0], eyes: found ? 'wide' : 'open', mouth: found ? 'o' : 'flat', near: found ? [-5, 1] : [3, 9], far: [5, 6] }), x + 3, y); }
    if (who === 'viking') { stamp(px, WHISK, x + 10, y - 9 - tap, { turn: 0.4 }); stand(px, viking({ look: [0, 0], mouth: 'grin', near: [-3, 5], far: [5, 6] }), x, y); stamp(px, BANANA, x - 9, y - 34, { flip: true }); stamp(px, BANANA, x + 12, y - 34); stamp(px, COLANDER, x + 1, y - 29); stamp(px, SHIELD, x - 8, y - 9); }
    if (who === 'robot') stamp(px, robot({ proud: true, blink: Math.floor(sec * 2) % 4 === 0 }), x, y, { ax: 18, ay: 38 });
    if (who === 'coder') stand(px, coder({ look: [0, 0], near: tap ? [5, 1] : [5, 3], mouth: 'smile' }), x, y);
  });
  const typed = Math.floor(clamp((sec - 3.05) / 0.09, 0, 6)), w = word('YOURS?'.slice(0, typed) || ' ', '#d64f45', '#a8322f'), left = 53 - word('YOURS?').w / 2;
  if (typed) stamp(px, w, left, 13, { ax: 0 }); if (Math.floor(sec * 3) % 2 || typed < 6) px.rect(left + (typed ? w.w + 1 : 1), 3, 2, 10, INK);
}

export function draw(scene, t, px) { [binDay, vikingDay, buttonNight, moonRide, yours][scene](px, px.seconds); }
