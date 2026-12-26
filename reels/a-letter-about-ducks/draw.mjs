// "A letter about ducks": one long letter is shaken, and the words that matter fall out and turn into what they say. Each scene is one big
// picture (scripts/drawn-reels.mjs), drawn with pen.mjs. After a change here: npm run drawn-reels -- a-letter-about-ducks.
import { bounce, chance, clamp, dots, INK, mix, over, person, quicken, settle, sheet, SKIN, smooth, stamp, stand, swarm, word } from './pen.mjs';

export const title = 'DEAR SIR';

const GROUND = 47, PAPER = '#fffaf0', FOLD = '#e2d8c4', GREY = '#a9a39a';
const CAP = ['#55617e', '#7484a6'], COAT = ['#a8322f', '#d64f45'];

// ---------- him ----------
const cap = (p, x, y, d) => { p.slab(x - 6, y - 3, 13, 5, CAP[1], 2); p.rect(x - 6, y + 1, 13, 1, CAP[0]); p.rect(d > 0 ? x + 4 : x - 8, y + 1, 5, 2, CAP[0]); };
const whiskers = (p, x, y, d) => { p.rect(d > 0 ? x - 5 : x + 4, y + 2, 2, 5, '#e6e4de'); };
const tash = (s, d, look = 0) => { const [x, y] = s.crown; s.rect(x + d - 3, y + 8 + look, 7, 2, '#f4f1ea'); s.rect(x + d - 1, y + 8 + look, 3, 1, '#cfcabf'); };
const buttons = { body: (p, x, y) => { for (const j of [3, 6, 9]) p.set(x + 3, y + j, '#ffe08a'); } };
/** The man with the loaf. `cover` is how far his cap is down over his eyes. */
function him(how = {}) {
  const { cover = 0, ...rest } = how, dir = how.dir ?? 1;
  const s = person({ skin: SKIN.light, top: COAT, legs: ['#33405c', '#47587c'], coat: 1, over: buttons, hair: whiskers, ...rest });
  if (how.mouth !== 'roar' && how.mouth !== 'o') tash(s, dir, how.look?.[1] > 0 ? 1 : 0);
  const [x, y] = s.crown;
  s.lay(sheet(60, 56, (p) => cap(p, x, y + cover, dir)).edge(), 0, 0);
  return s;
}

// ---------- ducks ----------
const DUCK = { k: INK, g: '#2f9e57', G: '#1f7a41', y: '#ffc83d', w: '#f6f1e2', W: '#d6cfbb', b: '#8a5230', B: '#6b3d22', u: '#3d7fd6', o: '#f08a24' };
const HEAD_UP = ['......kkkk.........', '.....kggggk........', '....kgggggk........', '....kgkgggk........', '.kkkkgggggk........', 'kyyyygggggk........', '.kkkkgggGk.......k.'],
  HEAD_QUACK = ['......kkkk.........', '.....kggggk........', '.kkkkgggggk........', 'kyyyygkgggk........', '.kkykgggggk........', 'kyyyygggggk........', '.kkkkgggGk.......k.'],
  BODY = ['....kwwwwk....kkkwk', '...kbbbwwwwwwwwwwwk', '..kbbbbwwwuuwwwwwk.', '..kbbbbwwwwwwwwWWk.', '..kBbbbbwwwwwWWWk..', '...kBBbbWWWWWWkk...', '....kkkkkkkkkk.....'];
const duckSheet = (rows, legs) => sheet(19, rows.length + (legs ? 2 : 0), (p) => { p.rows(rows, 0, 0, DUCK); if (legs) { for (const x of [6, 11]) { p.rect(x, rows.length, 1, 1, DUCK.o); p.rect(x - 1, rows.length + 1, 3, 1, DUCK.o); } } });
const DUCKS = { up: duckSheet([...HEAD_UP, ...BODY], true), quack: duckSheet([...HEAD_QUACK, ...BODY], true), afloat: duckSheet([...HEAD_UP, ...BODY.slice(0, 5)], false), afloatQuack: duckSheet([...HEAD_QUACK, ...BODY.slice(0, 5)], false),
  /** Tail in the air, head under: how a duck eats. */
  under: sheet(13, 11, (p) => { p.rows(['.....kk......', '....kwwk.....', '....kwwwk....', '...kwwwwwk...', '...kwwwwwk...', '..kwwuuwwwk..', '..kwwwwwwwk..', '.kbwwwwwwWWk.', '.kbbwwwwWWWk.'], 0, 2, DUCK); p.set(4, 2, DUCK.o); p.set(8, 2, DUCK.o); }) };

// ---------- the place ----------
const SKY = '#8fd0ee', SKYLOW = '#c4e8f4', GRASS = ['#4f9d46', '#6cbf55', '#8fd668'], LEAF = ['#2f7a3c', '#3f9a48', '#62b955'], TRUNK = ['#5f3b22', '#80522f'], WATER = ['#2a6fa8', '#3f93cf', '#7cc3ea', '#d8f2fb'];
const DULL = { sky: '#cdd3de', low: '#dde1e8', grass: ['#a3abba', '#b4bbc8', '#c3c9d4'] };
const tree = (r, seed) => sheet(2 * r + 4, 2 * r + 14, (p) => {
  const c = r + 1.5, foot = p.h - 2;
  p.rect(c - 1.5, r + 3, 4, foot - r - 3, TRUNK[1]); p.rect(c - 1.5, r + 3, 1, foot - r - 3, TRUNK[0]); p.rect(c - 2.5, foot - 1, 6, 1, TRUNK[0]);
  p.oval(c, r + 1, r, r * 0.92, LEAF[1]);
  for (let i = 0; i < r * 2.2; i++) { const a = chance(i, seed) * 6.28, q = chance(i, seed, 1) * r * 0.75; p.oval(c + Math.cos(a) * q, r + 1 + Math.sin(a) * q * 0.9, 1.3, 0.8, Math.sin(a) + chance(i, seed, 3) > 0.6 ? LEAF[0] : LEAF[2]); }
}).edge('#1f4a2b');
const TREES = [tree(9, 4), tree(11, 9), tree(8, 2)];
const TREE_AT = [[7, 44], [56, 42], [98, 43]];
const cloud = (px, x, y, c) => { px.rect(x + 3, y, 7, 2, c); px.rect(x + 1, y + 2, 14, 2, c); px.rect(x, y + 4, 18, 2, c); };

/** The ground and the sky, dull but for as far as `lit` has gone out from x = `from`: the colour a word brings. */
function place(px, { lit = 1, from = 78, pond = 1, trees = 1, sec = 0, drift = 0 } = {}) {
  const reach = lit * 125;
  for (let y = 0; y < px.H; y++) for (let x = 0; x < px.W; x++) {
    const on = Math.hypot(x - from, (y - GROUND) * 1.3) < reach;
    if (y < GROUND - 5) px.set(x, y, on ? (y > 28 ? SKYLOW : SKY) : (y > 28 ? DULL.low : DULL.sky));
    else { const g = on ? GRASS : DULL.grass, tuft = chance(x, y, 5); px.set(x, y, y === GROUND - 5 ? g[2] : tuft > 0.965 ? g[2] : tuft < 0.03 ? g[0] : g[1]); }
  }
  if (lit > 0.6) { cloud(px, 70 + drift, 4, '#ffffff'); cloud(px, 44 + drift * 0.3, 2, '#e6f5fb'); }
  if (trees > 0) TREES.forEach((t, i) => { const k = clamp(trees * 1.5 - i * 0.25); if (k > 0) stamp(px, t, TREE_AT[i][0], TREE_AT[i][1], { sx: 0.5 + 0.5 * k, sy: k * (1 + 0.18 * Math.sin(Math.PI * k)) }); });
  if (pond > 0) water(px, pond, sec);
}
const POND = [79, 54, 27, 7];
function water(px, k, sec) {
  const [x, y, a, b] = POND;
  px.ellipse(x, y, (a + 2) * k, (b + 1.4) * k, GRASS[0]); px.ellipse(x, y, a * k, b * k, WATER[0]); px.ellipse(x, y + 0.6, (a - 1) * k, (b - 1) * k, WATER[1]);
  for (let i = 0; i < 9 * k; i++) { const wx = x - a * 0.8 + chance(i, 7) * a * 1.5, wy = y - b * 0.7 + chance(i, 8) * b * 1.5, wide = 3 + chance(i, 9) * 4, go = Math.round(Math.sin(sec * 1.6 + i) * 1.5); if (((wx + wide - x) / (a * k)) ** 2 + ((wy - y) / (b * k)) ** 2 < 0.8 && ((wx - x) / (a * k)) ** 2 + ((wy - y) / (b * k)) ** 2 < 0.8) px.rect(wx + go, wy, wide, 1, WATER[2]); }
}
const shadow = (px, x, y, w, c = '#3f8038') => { px.rect(x - w / 2, y, w, 1, c); };
/** The puff where something heavy comes down. */
const thud = (px, x, y, k, wide = 20, c = '#fdf6e3') => { if (k <= 0 || k >= 1) return; for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, far = (wide * (0.5 + 0.35 * chance(i, 3))) + k * 13 * (0.5 + chance(i, 4)); px.ellipse(x + s * far, y - k * 5 * chance(i, 5), (1 - k) * 2.6, (1 - k) * 2, c); } };

// ---------- the letter ----------
/** The letter he holds: it hangs from his hand, and goes on along the ground. `gone` is how much of its writing has dropped off, `out` how far it has rolled. */
function letter(px, x, y, { out = 1, gone = 0, wave = 0, sec = 0 } = {}) {
  const wide = 30, high = GROUND + 2 - y;
  for (let j = 0; j < high; j++) {
    const sway = Math.round(Math.sin(j * 0.45 - sec * 26) * wave * (0.3 + j / high));
    px.rect(x + sway - 1, y + j, wide + 2, 1, INK); px.rect(x + sway, y + j, wide, 1, PAPER);
    const row = j + Math.floor(sec * 9 * (out < 1 ? 1 : 0));
    if (j > 1 && j < high - 1 && row % 2 === 0) lineOfWords(px, x + sway + 3, y + j, wide - 6, row, gone);
  }
  px.rect(x - 1, y - 1, wide + 2, 1, INK);
  // and on along the ground, to the roll that is still going
  const end = x + wide + out * 74;
  if (out > 0) {
    px.rect(x - 1, GROUND + 1, end - x + 2, 9, INK); px.rect(x, GROUND + 2, end - x, 7, PAPER); px.rect(x, GROUND + 2, end - x, 1, FOLD);
    for (let i = x + 3; i < Math.min(end - 2, 107); i += 2) if ((i - x) % 4 === 1) for (let j = 0; j < 5; j++) if (chance(i, j, 2) > 0.22 && chance(i, j, 6) > gone * 1.02) px.set(i, GROUND + 3 + j, GREY);
    if (end < 118) { const r = 8 - out * 3, turn = out * 14; px.outlined(() => px.ellipse(end, GROUND + 9 - r, r, r, PAPER)); for (let a = 0; a < 15; a++) { const q = r * (1 - a / 16) - 1; if (q > 0) px.set(end + Math.cos(turn + a * 0.8) * q, GROUND + 9 - r + Math.sin(turn + a * 0.8) * q, GREY); } }
  }
}
function lineOfWords(px, x, y, wide, row, gone) {
  for (let i = 0, n = 0; i < wide; n++) { const w = 2 + Math.floor(chance(row, n) * 5); if (chance(row, n, 6) >= gone * 1.02) px.rect(x + i, y, Math.min(w, wide - i), 1, GREY); i += w + 1; }
}

const POND_Y = 54;

/** Water thrown up, and coming down again. */
function splash(px, x, y, k, wide = 14) {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < 44; i++) { const s = (i / 43) * 2 - 1, up = (1 - s * s * 0.5) * 38 * (0.55 + 0.5 * chance(i, 11)), big = 1 + Math.floor(chance(i, 12) * 3 * (1 - k * 0.6)); px.rect(x + s * wide * (0.5 + k * 0.9), y - Math.sin(Math.PI * Math.min(1, k * 1.05)) * up, big, big + (i % 2), i % 3 ? WATER[2] : WATER[3]); }
}

// ---------- the rest of what falls out ----------
const DUCKWORD = word('DUCK', '#ffd95c', '#e08a2a'), NO = word('NO', '#ff6b5e', '#b3261e'), PEAS = word('PEAS', '#b6f05c', '#5cae2e'), HEREIN = [...'HEREINAFTER'].map((ch) => word(ch, '#c9c5bd', '#8d8880')), HERE_AT = HEREIN.map((_, i) => HEREIN.slice(0, i).reduce((n, l) => n + l.w - 2, 0));
/** Where the duck sits: on his cap, wherever that is. */
const HEAD_AT = 32;
const onHead = (px, x, foot, { quack = false, flip = true, dy = 0 } = {}) => stamp(px, quack ? DUCKS.quack : DUCKS.up, x + 1, foot - HEAD_AT + dy, { flip });
const slice = sheet(9, 9, (p) => { p.slab(1, 1, 7, 7, '#f3e3b8', 1); p.rect(1, 1, 7, 1, '#b9763a'); p.set(1, 2, '#b9763a'); p.set(7, 2, '#b9763a'); }).edge();
const star = (px, x, y, c = '#ffe27a') => { px.rect(x - 1, y, 3, 1, c); px.rect(x, y - 1, 1, 3, c); };
/** A duck on the pond: bobbing, quacking, or with its tail in the air. */
const swimmer = (px, x, y, sec, { flip = false, under = false, quack = false } = {}) => {
  const up = Math.round(Math.sin(sec * 3 + x) * 0.6);
  px.rect(x - 8, y + 1, 16, 1, WATER[3]); px.rect(x - 5, y + 2, 11, 1, WATER[2]);
  stamp(px, under ? DUCKS.under : quack ? DUCKS.afloatQuack : DUCKS.afloat, x, y + up, { flip });
};
const pea = (px, x, y) => { px.rect(x, y, 3, 3, '#7ed957'); px.set(x, y, '#c9f59a'); px.rect(x + 1, y + 2, 2, 1, '#3f9a48'); };
const BIN = sheet(17, 19, (p) => { p.poly([[1, 1], [14, 1], [13, 16], [3, 16]], '#3fa35a'); p.rect(12, 2, 2, 14, '#2c7a42'); p.rect(2, 1, 13, 1, '#63c97e'); p.oval(13, 16, 1.6, 1.6, '#8f97a8'); }).edge();
const LID = sheet(18, 5, (p) => { p.rect(1, 2, 16, 2, '#4fb86c'); p.rect(1, 2, 16, 1, '#7fdc96'); }).edge();

function duckScene(px, sec) {
  const hit = 1.7, up = 2.25, x = 30, foot = GROUND + 3, S = 1.5;
  place(px, { sec, drift: 4 + sec * 0.8 });
  const down = sec < 1.1 ? mix(7, 16, smooth(sec, -0.3, 1.1)) : sec < 1.42 ? mix(16, 12, settle(sec, 1.1, 1.42)) : mix(12, foot - 8, quicken(sec, 1.42, hit)), big = over(sec, 0, hit);
  if (sec < up) shadow(px, x + 2, foot + 1, 10 + 34 * big); 
  const flat = sec < hit ? 1 : sec < up ? 0.34 : 0.34 + 0.66 * bounce(sec, up, up + 0.45);
  const seen = sec > 0.35, after = sec > up;
  const man = him(after ? { dir: 1, cover: 2, look: sec > 3.4 ? [0, 0] : [1, -1], eyes: sec > 3.75 && sec < 3.88 ? 'shut' : 'open', mouth: 'flat', near: [3, 9], far: [-3, 9] } : { look: seen ? [1, -1] : [1, 0], eyes: seen ? 'wide' : 'open', near: [3, 9], far: seen ? [6, -11 + (Math.floor(sec * 6) % 2)] : [5, -8], mouth: seen ? 'grin' : 'flat' });
  stand(px, man, x, foot, { sy: flat, sx: 1 + (1 - flat) * 0.35 });
  if (sec < hit) stamp(px, DUCKWORD, x + 5, down, { sx: S, sy: S, turn: Math.sin(sec * 5) * 0.05 * (1 - big) });
  else if (sec < up) stamp(px, DUCKWORD, x + 5, foot - 8 + (sec < hit + 0.12 ? 1 : 0), { sx: S * (sec < hit + 0.12 ? 1.12 : 1), sy: S * (sec < hit + 0.12 ? 0.8 : 1), turn: 0.03 });
  else {
    const k = over(sec, up, up + 0.75), to = dots(DUCKS.up, x + 1, foot - HEAD_AT, { flip: true });
    if (k < 1) swarm(px, WORDDOTS(x + 5, foot - 8), to, k, { lift: 16 });
    else onHead(px, x, foot, { quack: (sec > 3.05 && sec < 3.25) || (sec > 3.45 && sec < 3.7), flip: sec < 2.95 || sec > 3.35, dy: sec > 3.35 && sec < 3.45 ? -2 : 0 });
  }
  thud(px, x + 4, foot, over(sec, hit, hit + 0.5), 26);
  if (sec > hit && sec < hit + 1) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + sec * 3, r = 24 + (sec - hit) * 14; star(px, x + 5 + Math.cos(a) * r * 1.3, foot - 16 + Math.sin(a) * r * 0.7); }
}
const WORDDOTS = (x, y) => { const s = sheet(60, 24, (p) => stamp(p, DUCKWORD, 30, 22, { sx: 1.5, sy: 1.5 })); return dots(s, x, y, { ax: 30, ay: 22 }); };

function breadScene(px, sec) {
  const no = 0.62, peas = 1.75, x = 28, foot = GROUND + 3, S = 1.6;
  const jolt = [no, peas].some((a) => sec >= a && sec < a + 0.13) ? 1 : 0;
  place(px, { sec, drift: 7.5 + sec * 0.8 });
  const fed = sec > peas + 0.35;
  const swim = [[62, 50, 0], [84, 53, 1], [73, 57, 2]];
  swim.forEach(([a, b, i]) => { const come = (1 - settle(sec, -0.3, 1.1 + i * 0.2)) * 26, busy = fed && (sec > 4.05 || Math.sin(sec * 3.4 + i * 2.1) > -0.1); swimmer(px, a + come, b, sec, { flip: false, quack: !fed && Math.floor(sec * 5 + i) % 3 === 0, under: busy }); });
  const throwing = sec < 0.45;
  stand(px, him({ cover: 2, near: throwing ? [9, 1] : fed ? [-5, -9 - (Math.floor(sec * 5) % 2)] : [4, 8], far: throwing ? [8, -5] : fed ? [6, -9 - (Math.floor(sec * 5) % 2)] : [-3, 9], look: fed ? [1, -1] : [1, 0], eyes: sec > no && sec < no + 0.8 ? 'wide' : 'open', mouth: fed ? 'grin' : 'flat' }), x, foot + jolt);
  onHead(px, x, foot + jolt, { quack: sec > no && sec < peas && Math.floor(sec * 5) % 2 === 0 });
  // the slice goes up and over, and NO comes down on it
  if (sec < no) { const k = over(sec, -0.25, no); stamp(px, slice, mix(38, 56, k), 30 - Math.sin(k * Math.PI) * 9 + k * 6, { turn: k * 4, ay: 4 }); }
  if (sec > 0.22 && sec < peas + 0.1) stamp(px, NO, 56, mix(-6, foot - 1, quicken(sec, 0.22, no)) + jolt, { sx: S * (sec >= no && sec < no + 0.12 ? 1.15 : 1), sy: S * (sec >= no && sec < no + 0.12 ? 0.8 : 1) });
  if (sec > no && sec < peas) { px.rect(43, foot - 1, 4, 2, '#f3e3b8'); px.rect(67, foot - 1, 3, 2, '#b9763a'); }
  thud(px, 56, foot, over(sec, no, no + 0.45), 16);
  // PEAS comes down over the pond, and is
  if (sec > peas - 0.4 && sec < peas) stamp(px, PEAS, 76, mix(-4, 30, quicken(sec, peas - 0.4, peas)), { sx: S, sy: S });
  if (sec >= peas) for (let i = 0; i < 120; i++) {
    const first = i < 46, s = first ? peas : peas + 0.3 + chance(i, 1) * 1.3, q = sec - s; if (q < 0) continue;
    const px0 = first ? 50 + chance(i, 2) * 50 : 10 + chance(i, 2) * 94, vx = first ? (px0 - 76) * 0.9 : 0, land = chance(i, 4) * 9 + GROUND - 1, y = (first ? 16 + chance(i, 3) * 14 - q * 26 : -4) + q * q * 70, on = px0 + vx * q;
    if (y < land) pea(px, on, y); else if (q < 2.2 && (on < 50 || on > 104)) pea(px, on + (q % 1) * 2, land);
  }
}

function binScene(px, sec) {
  const land = 0.34, foot = GROUND + 3, x = 24, go = 1.55, each = 0.085, bx = 88, by = GROUND + 6, last = go + each * 10 + 0.4;
  const jolt = sec >= land && sec < land + 0.13 ? 1 : 0, open = settle(sec, go - 0.3, go - 0.05) - quicken(sec, last, last + 0.16), burp = sec > last + 0.16 && sec < last + 0.3 ? 1 : 0, peep = settle(sec, last + 0.75, last + 1);
  place(px, { sec, drift: 11.5 + sec * 0.8 });
  swimmer(px, 68, 49, sec, { flip: false }); 
  const poke = sec > 0.95 && sec < 1.25 ? 1 : 0;
  stand(px, him({ cover: 2, look: sec < go ? [1, 1] : [1, 0], near: sec > go - 0.1 && sec < last ? [9, 1] : sec > last ? [4, 7] : [4, 8], far: [-3, 9], mouth: sec > last + 0.2 ? 'grin' : 'flat', crouch: poke }), x, foot + jolt - (sec < land + 0.3 && sec > land ? Math.round(Math.sin(over(sec, land, land + 0.3) * Math.PI) * 5) : 0));
  onHead(px, x, foot + jolt + poke, {});
  // the bin: its lid up while they go in, and a duck in it already
  const gulp = sec > go + 0.4 && sec < last ? Math.floor(sec * 12) % 2 : 0;
  if (peep > 0) stamp(px, DUCKS.quack, bx - 1, by - 5 - peep * 9, { flip: false });
  stamp(px, BIN, bx, by, { sx: 1 + gulp * 0.06 + burp * 0.1, sy: 1 - gulp * 0.05 - burp * 0.1 });
  const lidUp = Math.max(open, peep * 0.4);
  if (peep > 0) stamp(px, LID, bx - 1, by - 28, { turn: -0.12 }); else stamp(px, LID, bx + 8, by - 16 + burp * 2, { ax: 17, ay: 4, turn: lidUp * 1.5 });
  HEREIN.forEach((l, i) => {
    const n = HEREIN.length - 1 - i, from = go + n * each, k = over(sec, from, from + 0.42), hx = 5 + HERE_AT[i] + l.w / 2, fall = mix(-8, by + 3, bounce(sec, -0.25, land + 0.12));
    if (k >= 1) return;
    if (k <= 0) stamp(px, l, hx, fall + (sec > 0.95 && i < 2 && poke ? -1 : 0), {}); else stamp(px, l, mix(hx, bx, k), mix(by + 3, by - 12, k) - Math.sin(k * Math.PI) * 18, { turn: k * 5, ay: 5 });
  });
  thud(px, 42, by + 2, over(sec, land, land + 0.5), 40);
}

// ---------- what might be yours ----------
const lines = (p, x, y, wide, n, colours, seed) => { for (let j = 0; j < n; j++) for (let i = 0, m = 0; i < wide; m++) { const w = 2 + Math.floor(chance(j, m, seed) * 4); if (i === 0 || chance(j, m, seed + 1) > 0.15) p.rect(x + i, y + j * 2, Math.min(w, wide - i), 1, colours[(j + m) % colours.length]); i += w + 1; } };
const EMAIL = sheet(24, 20, (p) => { p.rect(2, 2, 20, 16, PAPER); p.rect(2, 2, 20, 3, '#4f8fe0'); p.rect(3, 3, 1, 1, '#ffffff'); p.rect(5, 3, 1, 1, '#ffffff'); lines(p, 4, 7, 16, 5, [GREY], 3); }).edge();
const CODE = sheet(24, 20, (p) => { p.rect(2, 2, 20, 16, '#20263c'); p.rect(2, 2, 20, 2, '#3a4262'); lines(p, 4, 6, 16, 6, ['#7ee0b0', '#ff9ecb', '#8fc7ff', '#ffd95c'], 8); }).edge();
const WHY = sheet(32, 21, (p) => { p.slab(1, 1, 30, 14, '#ffffff', 3); p.poly([[8, 14], [14, 14], [8, 19]], '#ffffff'); p.edge(); p.lay(word('WHY?', '#d64f45', '#a8322f'), 2, 3); });
/** Something wordy on two small legs, waiting its turn. */
function waiting(px, s, x, y, sec, walk) {
  const step = walk ? Math.sin(sec * 16 + x) : 0, up = walk ? Math.abs(Math.cos(sec * 16 + x)) * 1.5 : Math.max(0, Math.sin(sec * 5 + x)) * 1.2;
  for (const s2 of [-1, 1]) { px.rect(x + s2 * 4 + step * s2 * 2, y - 5, 1, 5, INK); px.rect(x + s2 * 4 + step * s2 * 2 - 1, y - 1, 3, 1, INK); }
  stamp(px, s, x, y - 5 - up, { turn: walk ? step * 0.06 : 0 });
}
/** A small robot, waving or not. */
const robot = (wave = 0) => sheet(24, 26, (p) => {
  const steel = '#9fb0c9', dark = '#6f7f9c';
  p.rect(9, 20, 2, 4, dark); p.rect(14, 20, 2, 4, dark); p.rect(8, 23, 4, 2, dark); p.rect(13, 23, 4, 2, dark);
  p.slab(7, 12, 11, 9, steel, 1); p.rect(7, 13, 2, 7, dark); p.rect(10, 15, 5, 3, '#33405c'); p.set(11, 16, '#ff7a6b'); p.set(13, 16, '#ffd95c');
  p.line(5, 14, 4, 19, dark, 2); p.line(19, 14, wave ? 22 : 20, wave ? 9 - wave : 19, dark, 2);
  p.slab(6, 4, 13, 8, steel, 1); p.rect(6, 5, 2, 6, dark); p.rect(12, 1, 1, 3, dark); p.rect(11, 0, 3, 2, '#ff7a6b');
  p.rect(9, 6, 3, 3, '#20263c'); p.rect(14, 6, 3, 3, '#20263c'); p.set(10, 7, '#7ee0b0'); p.set(15, 7, '#7ee0b0'); p.rect(11, 10, 4, 1, '#20263c');
}).edge();
/** A child who has to be a dinosaur, because the email said so. */
const dino = (how = {}) => person({ dir: 1, small: 1, skin: SKIN.deep, top: ['#4c9a4a', '#74c95f'], legs: ['#4c9a4a', '#74c95f'], shoes: '#3b7a3a', ...how,
  over: { body: (p, x, y) => { p.rect(x + 1, y + 2, 4, 7, '#d9f0a8'); } },
  hat: (x, y) => sheet(60, 56, (p) => { p.slab(x - 6, y - 3, 13, 6, '#74c95f', 2); p.rect(x - 6, y, 3, 11, '#74c95f'); p.rect(x + 5, y + 1, 2, 3, '#74c95f'); for (const i of [-4, 0, 4]) p.poly([[x + i - 1, y - 3], [x + i + 1, y - 3], [x + i, y - 6]], '#ff8c5a'); p.rect(x + 1, y - 1, 1, 1, '#ffffff'); p.rect(x + 4, y - 1, 1, 1, '#ffffff'); p.set(x - 4, y + 2, '#ffffff'); for (const i of [-3, -1, 1, 3, 5]) p.set(x + i, y + 3, '#ffffff'); p.line(x - 7, y + 22, x - 12, y + 25, '#4c9a4a', 3); }).edge() });
const BANDS = ['#e8564f', '#f59a3e', '#ffd95c', '#6cc95a', '#4f9fe8', '#8a6bd6'];
/** The rainbow, drawn from the left: as far round as `k`. */
function rainbow(px, k) {
  for (let y = 0; y < GROUND - 5; y++) for (let x = 0; x < px.W; x++) {
    const q = Math.hypot(x - 57, (y - 46) * 1.02), band = Math.floor((41 - q) / 2.4), turn = 1 - Math.atan2(46 - y, x - 57) / Math.PI;
    if (band >= 0 && band < 6 && turn <= k) px.set(x, y, BANDS[band]);
  }
}
const dotsAt = (s, x, y, how) => dots(s, x, y, how);
function yoursScene(px, sec) {
  const foot = GROUND + 3, x = 20, emailAt = 0.62, codeAt = 1.62, whyAt = 2.35, you = 3.2, rise = settle(sec, you + 0.15, you + 0.6), hop = (at) => (sec > at && sec < at + 0.4 ? -Math.round(Math.sin(over(sec, at, at + 0.4) * Math.PI) * 5) : 0);
  place(px, { sec, drift: 15 + sec * 0.8, trees: 0 });
  if (sec > whyAt + 0.3) rainbow(px, smooth(sec, whyAt + 0.3, whyAt + 1));
  TREES.forEach((tr, i) => stamp(px, tr, ...TREE_AT[i])); water(px, 1, sec);
  const all = sec > you, KID = dino({ near: all ? [-4, -7] : [4, 5], far: all ? [6, -7] : [5, 5], look: all ? [0, 0] : [-1, 0], mouth: 'grin' }), BOT = robot(all ? 1 + (Math.floor(sec * 5) % 2) * 2 : 0);
  // each of them walks in, jumps, and is what it was about
  const kidAt = [52, foot + 1], botAt = [90, foot + 2];
  if (sec < emailAt) waiting(px, EMAIL, mix(100, kidAt[0], smooth(sec, -0.45, emailAt - 0.1)), foot + 1, sec, sec < emailAt - 0.1);
  else if (sec < emailAt + 0.55) swarm(px, dotsAt(EMAIL, kidAt[0], foot - 4), dotsAt(KID, ...kidAt, { ax: 30, ay: 50 }), over(sec, emailAt, emailAt + 0.55), { lift: 14 });
  else stand(px, KID, kidAt[0], kidAt[1] + hop(you + 0.05));
  if (sec < codeAt) waiting(px, CODE, mix(150, botAt[0], smooth(sec, 0.5, codeAt - 0.1)), foot + 1, sec, sec < codeAt - 0.1);
  else if (sec < codeAt + 0.55) swarm(px, dotsAt(CODE, botAt[0], foot - 4), dotsAt(BOT, ...botAt), over(sec, codeAt, codeAt + 0.55), { lift: 14, seed: 4 });
  else stamp(px, BOT, botAt[0], botAt[1] + hop(you + 0.15));
  const why = settle(sec, whyAt - 0.2, whyAt), burst = over(sec, whyAt + 0.25, whyAt + 0.75);
  if (why > 0 && burst === 0) stamp(px, WHY, 66, 25, { sx: why, sy: why });
  else if (burst > 0 && burst < 1) dotsAt(WHY, 66, 25).forEach(([a, b], i) => { if (i % 3 === 0 && chance(i, 3) > burst) px.set(a + (a - 66) * burst * 1.4, b + (b - 14) * burst * 1.6, BANDS[i % 6]); });
  // and last of all the duck gets up, and he finds out why it sat there
  const egg = 4.15, up = Math.round(settle(sec, egg, egg + 0.2) * 6), knows = sec > egg + 0.4, sag = up ? 3 : 0, on = foot + hop(emailAt + 0.2);
  stand(px, him({ cover: 2, crouch: sag, look: all ? [0, 0] : [1, 0], near: rise > 0 ? [9, 5] : [4, 8], far: rise > 0 ? [11, 3] : [-3, 9], mouth: knows ? 'o' : sec > emailAt ? 'grin' : 'flat', eyes: knows ? 'wide' : 'open' }), x, on);
  if (up) px.outlined(() => { px.ellipse(x + 1, on + sag - HEAD_AT - 2.5, 2.6, 2.6, '#fff6e2'); });
  onHead(px, x, on + sag, { dy: -up, quack: (sec > whyAt && sec < whyAt + 0.3) || (sec > egg && sec < egg + 0.35) });
  if (rise > 0) {
    const y = mix(68, 60, rise);
    px.rect(24, y - 18, 47, 17, INK); px.rect(25, y - 17, 45, 15, PAPER); px.rect(25, y - 3, 45, 1, FOLD);
    stamp(px, word('YOURS?', '#d64f45', '#a8322f'), 47, y - 5, {});
  }
}

export function draw(scene, t, px) {
  const sec = px.seconds;
  if (scene === 0) {
    const out = over(sec, -0.35, 1.15), shake = sec > 1.35 && sec < 2.7 ? 1 : 0, gone = over(sec, 1.5, 2.7), land = 2.95, lit = settle(sec, land, land + 0.9), grow = over(sec, land + 0.25, land + 0.85), pondAt = 4.2;
    const jolt = [land, pondAt].some((a) => sec >= a && sec < a + 0.14) ? 1 : 0;
    place(px, { lit, trees: grow, pond: settle(sec, pondAt, pondAt + 0.4), sec, drift: sec * 0.8 });
    const x = 27, hand = [11, shake ? 3 + Math.round(Math.sin(sec * 26) * 3) : 2];
    if (sec < 3.4) letter(px, 36, 21 + (shake ? Math.round(Math.sin(sec * 26) * 2) : 0) + Math.round(quicken(sec, 2.9, 3.4) * 40), { out, gone, wave: shake * 2.4, sec });
    // the small words, that nobody needed: they rain down and are gone
    if (sec > 1.45 && sec < 3.1) for (let i = 0; i < 46; i++) { const s = 1.45 + chance(i, 1) * 1, q = sec - s; if (q > 0 && q < 0.55) px.rect(38 + chance(i, 2) * 27, 24 + chance(i, 3) * 14 + q * q * 110, 2 + Math.floor(chance(i, 4) * 4), 1, '#7d776e'); }
    const free = sec >= 3.3, cheer = sec > pondAt + 0.1;
    stand(px, him({ near: free ? (cheer ? [-5, -10] : [6, 4]) : hand, far: free ? (cheer ? [6, -10] : [-3, 9]) : [12, hand[1] - 1], look: sec < 1.1 ? [1, 1] : sec < 1.5 ? [0, 0] : [1, 0], eyes: shake ? 'shut' : sec > land && sec < land + 0.7 ? 'wide' : 'open', bob: shake ? Math.round(Math.sin(sec * 26)) : 0 }), x, GROUND + 3 + jolt - (cheer && sec < pondAt + 0.5 ? Math.round(Math.sin(over(sec, pondAt + 0.1, pondAt + 0.5) * Math.PI) * 4) : 0));
    const PARK = word('PARK', '#8fe07a', '#3f9a48'), POND = word('POND', '#9adcf8', '#3f93cf');
    if (sec > 2.55 && sec < land + 0.35) { const q = quicken(sec, 2.55, land), s = 1.5; stamp(px, PARK, 78, mix(24, GROUND, q) + jolt, { sx: s, sy: sec >= land && sec < land + 0.12 ? 1.05 : s, turn: (1 - q) * 0.5 }); }
    if (sec > pondAt - 0.45 && sec < pondAt + 0.1) stamp(px, POND, 79, mix(-4, POND_Y, quicken(sec, pondAt - 0.45, pondAt)), { sx: 1.5, sy: 1.5 });
    thud(px, 78, GROUND, over(sec, land, land + 0.5), 26); 
    splash(px, 79, 52, over(sec, pondAt, pondAt + 0.7), 22);
  }
  if (scene === 1) duckScene(px, sec);
  if (scene === 2) breadScene(px, sec);
  if (scene === 3) binScene(px, sec);
  if (scene === 4) yoursScene(px, sec);
}
