// "Seven days": a Council Tax reminder, told as a film. What it draws on is answers/grid.mjs and answers/tools.mjs; after a change here, npm run drawn-reels.
import { words } from '../../answers/tools.mjs';

export const title = null;
/** It moves on through the pause after each line, at so many drawings a second. */
export const film = true, pace = 12;

const K = '#1a1a24', CREAM = '#fff8ea', WH = '#ffffff', RED = '#d8362f', RED1 = '#f0675a', RED2 = '#a3242a', GREEN = '#0f7a6c', GREEN1 = '#35a594', YEL = '#ffd23f', GREY = '#9aa3ad';
const clamp = (v) => Math.max(0, Math.min(1, v));
const SKY = '#84cdf0', SKY1 = '#b4e2f7', SKY2 = '#daf1fb', GRASS = '#6fb043', GRASS1 = '#8fcb58', GRASS2 = '#4d8a34', GRASS3 = '#3b6f2c';

// ---------- the cast ----------
const SKIN = '#f0cf96', SKIN1 = '#fbe6bd', SKIN2 = '#cfa365', SHELL = '#cf6a45', SHELL1 = '#e98d62', SHELL2 = '#a04a30';
/**
 * The snail, whose house is on his back, facing right: his foot flat on y, its middle at x, z times as big as he is on the lawn.
 * eyes = how far up they stand (0 to 1), look = where they look, wide = how big they are, mood = his mouth, lean = how far his head goes forward,
 * door = how far it stands open, smoke = seconds, for the chimney's.
 */
function snail(px, x, y, z = 1, { eyes = 1, look = [0, 0], wide = 1, mood = 'smile', lean = 0, door = 0, smoke = null, lid = 0, stretch = 0, back = 0 } = {}) {
  const X = (a) => x + a * z, Y = (b) => y + b * z, E = (a, b, r, s, c) => px.ellipse(X(a), Y(b), r * z, s * z, c), P = (pts, c) => px.poly(pts.map(([a, b]) => [X(a), Y(b)]), c), R = (a, b, w, h, c) => px.rect(X(a), Y(b), Math.max(1, w * z), Math.max(1, h * z), c), L = (a, b, c, d, col, w = 1) => px.line(X(a), Y(b), X(c), Y(d), col, Math.max(1, w * z));
  const hx = 17 + lean + stretch, hy = -15 + lean * 0.4;
  if (smoke !== null) for (let i = 0; i < 3; i++) { const u = (smoke * 0.45 + i / 3) % 1; E(-9 - u * 5 + Math.sin(u * 7 + i), -36 - u * 11, 1 + u * 2, 1 + u * 2, '#eef2f6'); }
  // his eyes, on their stalks
  const stalks = [[hx - 3, -3 - back * 5], [hx + 3, 2 - back * 7]].map(([a, d]) => [a, hy - 3, a + d + look[0] * 0.6, hy - 5 - 12 * eyes]);
  px.outlined(() => { for (const [a, b, c, d] of stalks) L(a, b, c, d, SKIN, 2); });
  // the foot, and his neck and head
  px.outlined(() => { P([[-22 - stretch * 0.3, 0], [-17, -4], [8, -5], [13, -8], [hx - 5, hy], [hx + 5, hy], [hx + 5, hy + 7], [20 + stretch, -1], [19 + stretch, 0]], SKIN); E(hx, hy + 2, 6, 6, SKIN); });
  P([[-20, -1], [18 + stretch, -1], [18 + stretch, 0], [-22, 0]], SKIN2); E(hx - 1, hy, 4, 3, SKIN1); E(hx + 3, hy + 4, 1.4, 1, '#f3a58e');
  if (mood === 'smile') { L(hx, hy + 5, hx + 2, hy + 6, K); L(hx + 2, hy + 6, hx + 5, hy + 4, K); } else if (mood === 'flat') L(hx + 1, hy + 5, hx + 5, hy + 5, K); else if (mood === 'oh') E(hx + 3, hy + 5, 1.5, 2, '#7a2434'); else if (mood === 'sad') { L(hx, hy + 6, hx + 2, hy + 5, K); L(hx + 2, hy + 5, hx + 5, hy + 6, K); } else if (mood === 'grit') { R(hx - 0.5, hy + 4, 6, 2, WH); L(hx - 0.5, hy + 3, hx + 5, hy + 3, K); L(hx - 0.5, hy + 6, hx + 5, hy + 6, K); }
  // his house
  px.outlined(() => { R(-12, -36, 5, 9, '#8f5a48'); }); R(-13, -36, 7, 1, '#b57a62');
  px.outlined(() => E(-3, -17, 15, 14, SHELL)); E(-5, -19, 11, 10, SHELL1); E(-3, -16, 12, 11, SHELL);
  for (let a = 0; a < 11; a += 0.05) { const r = 13 - a * 0.95; if (r > 2.4) px.set(X(-3 + Math.cos(a - 0.6) * r), Y(-17 - Math.sin(a - 0.6) * r * 0.94), SHELL2); }
  // a round window with the light on, and the front door
  px.outlined(() => E(-10, -19, 3, 3, '#ffe9a0'), SHELL2); R(-10, -21.5, 1, 6, SHELL2); R(-12.5, -19, 6, 1, SHELL2);
  px.outlined(() => { R(-1, -16, 8, 13, K); E(3, -16, 4, 3, K); });
  if (door < 1) { const w = 8 * (1 - door * 0.75); R(-1, -16, w, 13, '#2f62b8'); if (door < 0.2) E(3, -16, 4, 3, '#2f62b8'); R(-1, -16, 1, 13, '#5d8fe0'); if (door < 0.5) { R(4.5, -9, 1.4, 1.4, YEL); R(1.4, -12, 3.4, 1, '#14171f'); } }
  R(-2, -3, 10, 1, '#e8ddc8');
  for (const [, , c, d] of stalks) {
    const r = 3.4 * wide; px.outlined(() => E(c, d, r, r, WH));
    E(c + look[0] * r * 0.42, d + look[1] * r * 0.42, 1.3, 1.5, K);
    if (lid) { E(c, d - r * (1 - lid * 0.55), r + 0.2, r * lid * 0.62, SKIN); L(c - r, d - r * (0.9 - lid), c + r, d - r * (0.9 - lid), K); }
  }
}

/** The lawn from down here: blades of grass as tall as he is. */
function lawn(px, sec, { y = 50, dx = 0, sky = true } = {}) {
  if (sky) { px.rect(0, 0, 107, 61, SKY); px.rect(0, 14, 107, 12, SKY1); px.rect(0, 26, 107, 40, SKY2); }
  for (let i = 0; i < 9; i++) { const x = i * 14 - 6 - ((dx * 0.35) % 14); px.rect(x, 20, 10, 40, '#f4efe2'); px.poly([[x, 21], [x + 5, 15], [x + 10, 21]], '#f4efe2'); px.rect(x + 8, 20, 2, 40, '#d9d2bf'); }
  px.rect(0, 28, 107, 3, '#e6dfcc'); px.rect(0, 42, 107, 3, '#e6dfcc');
  for (let i = 0; i < 16; i++) { const x = i * 8 - 4 - ((dx * 0.7) % 8), h = 14 + ((i * 7) % 5) * 3, b = Math.sin(sec * 1.1 + i) * 1.6; px.poly([[x - 2, y + 4], [x + 3, y + 4], [x + 2 + b, y - h]], i % 3 ? GRASS2 : GRASS3); }
  px.rect(0, y, 107, 61 - y, GRASS); px.rect(0, y, 107, 1, GRASS1); for (let i = 0; i < 14; i++) { const x = ((i * 23 - dx) % 112 + 112) % 112; px.rect(x, y + 3 + (i * 5) % 7, 3, 1, i % 2 ? GRASS1 : GRASS2); }
}
function daisy(px, x, y, h, lean = 0, c = WH) { px.line(x, y, x + lean, y - h, GRASS3, 2); px.outlined(() => { for (let a = 0; a < 6; a++) px.ellipse(x + lean + Math.cos(a * 1.05) * 3.4, y - h + Math.sin(a * 1.05) * 3.2, 1.8, 1.8, c); }); px.ellipse(x + lean, y - h, 1.8, 1.8, YEL); }

/** A telephone's handset, small, as a letter has it beside its number. */
function bell(px, x, y, c = K) { px.rect(x, y, 9, 2, c); px.rect(x, y + 2, 3, 3, c); px.rect(x + 6, y + 2, 3, 3, c); }
/** Somebody's pen, round a thing on a letter: k of the way round. */
function ring(px, x, y, rx, ry, k, c = RED) { if (k > 0) for (let a = 0; a < k * 6.6; a += 0.02) for (const s of [0, 1]) px.set(Math.round(x + Math.cos(a - 2) * (rx + s * 0.8 + a * 0.15)), Math.round(y + Math.sin(a - 2) * (ry + s * 0.8)), c); }
/** The letter, big, its top left at x, y. */
function reminder(px, x, y, { w = 72, h = 35, days = true, marks = [0, 0], his = false } = {}) {
  px.outlined(() => px.rect(x, y, w, h, CREAM)); px.rect(x + w - 2, y, 2, h, '#dfd3bd'); px.rect(x, y, w, 10, GREEN); px.rect(x, y, w, 1, GREEN1);
  [[11, 11], [22, 11]].forEach(([a, b], i) => px.rect(x + 1, y + a, (w - 4) * marks[i], b, YEL));   // somebody's yellow pen, along what matters
  words(px, 'COUNCIL TAX', x + w / 2, y + 2, WH, { middle: true }); if (his) words(px, 'MR SNAIL', x + w / 2, y + 13, K, { middle: true }); words(px, '£160 MISSED', x + w / 2, y + (his ? 24 : 13), RED, { middle: true });
  if (days) words(px, '7 DAYS LEFT', x + w / 2, y + 24, K, { middle: true });
}
const stars = (px, list, c = WH) => { for (const [a, b, d, e] of list) px.line(a, b, d, e, c); };

// ---------- the scenes ----------
function lands(px, sec, at) {
  const HIT = 0.62, y0 = 17, fell = sec < HIT ? (sec / HIT) ** 2 : 1, y = -44 + (y0 + 44) * fell, shake = sec > HIT && sec < HIT + 0.3 ? [2, -1, 1, 0][Math.floor((sec - HIT) * 12)] ?? 0 : 0, X = 18;
  lawn(px, sec); daisy(px, 97, 51, 22, sec > HIT ? 3 : 0); daisy(px, 9, 52, 17, sec > HIT ? -3 : 0);
  if (sec < HIT) {
    if (sec > 0.12) px.ellipse(56, 52, 14 + 20 * fell, 2, GRASS3);
    snail(px, 54, 51, 1, { smoke: sec, look: sec > 0.36 ? [0, -1] : [1, 0], mood: sec > 0.36 ? 'oh' : 'smile' });
    reminder(px, X, y, { his: true, days: false }); return;
  }
  // under it: only his eyes come out
  const one = at(1.05, 1.3), two = at(1.4, 1.65), top = y0 + shake, read = sec > 1.9 && sec < 3.65, sag = at(4.75, 5.15), alarm = sec > 3.65 && sec < 4.7;
  px.outlined(() => px.poly([[X + 20, 53], [X - 13, 53], [X - 8, 50], [X + 20, 49]], SKIN)); px.outlined(() => px.poly([[X + 40, 53], [X + 83, 53], [X + 80, 49], [X + 40, 49]], SKIN));
  const eye = (x, up, k) => {
    if (up <= 0) return; const ex = x + (k ? 2 : -2) + sag * (k ? 5 : -5), ey = top + 5 - 15 * up + sag * 9;
    px.outlined(() => px.line(x, top + 2, ex, ey, SKIN, 2)); const r = alarm ? 4.6 : 3.8; px.outlined(() => px.ellipse(ex, ey, r, r, WH));
    const q = sec < 1.9 ? (k ? -1 : 1) : 0, sweep = read ? ((sec - 1.9) * 1.5) % 1 * 2 - 1 : 0; px.ellipse(ex + (read ? sweep * 2 : q * 2), ey + (read || sag ? 1.6 : 0), 1.4, 1.6, K);
    if (sag > 0.4) { px.ellipse(ex, ey - 3, r, 1.6, SKIN); px.line(ex - r, ey - 1, ex + r, ey - 1, K); }
  };
  if (sag < 0.5) { eye(47, one, 0); eye(61, two, 1); } reminder(px, X, top, { his: true, days: false }); if (sag >= 0.5) { eye(47, one, 0); eye(61, two, 1); }
  if (sec < HIT + 0.45) { const k = (sec - HIT) / 0.45; for (const [s, a] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) px.ellipse(57 + s * (36 + k * 13 + a * 4), 51 - a * 5 - k * 4, 3.4 * (1 - k) + 1, 2.6 * (1 - k) + 1, '#e9e2cf'); }
}

/** When, in "He had seven days to pay it, or they'd want the whole year's. Sixteen hundred pounds", the race is on, and the last two are said. */
const YEAR = { off: 1.75, whole: 2.4, pounds: 3.85 };
function race(px, sec) { (sec < YEAR.off ? sevenDays : days)(px, sec); }
function sevenDays(px, sec) {
  // seven of them, one by one, and then the wind up of somebody very fast
  const wind = sec > 1.05, x = 34 - (wind ? 5 * clamp((sec - 1.05) / 0.2) : 0), buzz = wind ? [0, 1, 0, -1][Math.floor(sec * 24) % 4] : 0;
  lawn(px, sec); daisy(px, 72, 53, 9);
  for (let i = 0; i < 7; i++) { const g = clamp((sec - 0.3 - i * 0.075) / 0.12); if (g <= 0) continue; const a = 5 + i * 14, y = 3 - 3 * Math.sin(g * Math.PI); px.outlined(() => px.rect(a, y, 12, 12, WH)); px.rect(a, y, 12, 3, RED); words(px, String(i + 1), a + 6.5, y + 4, K, { middle: true }); }
  snail(px, x + buzz, 52, 1, { lean: wind ? -3 : 0, back: wind ? 1 : 0, look: wind ? [1, 0] : [0.4, -1], mood: wind ? 'grit' : sec < 0.45 ? 'flat' : 'oh', wide: sec > 0.5 && !wind ? 1.2 : 1 });
  if (wind) { for (let i = 0; i < 5; i++) { const u = (sec * 3 + i / 5) % 1; px.ellipse(x - 17 - u * 13, 50 - u * 9 - (i % 2) * 3, 1.5 + u * 4, 1.5 + u * 3.4, i % 2 ? '#f0ead8' : '#fffaf0'); } stars(px, [[2, 24, 10, 24], [0, 31, 7, 31]]); }
}

const COIN = '#f5b82e', COIN1 = '#ffe07a', COIN2 = '#b97a12';
function coin(px, x, y, w = 10) { px.outlined(() => px.rect(x, y, w, 3, COIN)); px.rect(x, y, w, 1, COIN1); px.rect(x + w - 2, y + 1, 2, 2, COIN2); }
/** The tortoise, on his way to work, his middle at x. */
function tortoise(px, x, sec) {
  px.outlined(() => { px.ellipse(x, 48, 10, 8, '#5f9a4a'); px.rect(x - 11, 50, 23, 3, '#a9c46a'); px.ellipse(x + 14, 45, 4, 3.4, '#a9c46a'); for (const s of [-7, 6]) px.rect(x + s + Math.round(Math.sin(sec * 14 + s) * 1.5), 52, 4, 4, '#a9c46a'); });
  for (const [a, b] of [[-4, 45], [3, 44], [0, 49]]) px.ellipse(x + a, b, 2, 1.6, '#86bd62'); px.rect(x + 15, 43, 2, 2, K); px.line(x + 15, 47, x + 17, 47, K); px.outlined(() => px.rect(x - 4, 37, 9, 5, '#8a5a34')); px.rect(x - 1, 36, 3, 1, K);
}
function days(px, all) {
  // off he goes, at top speed; the days go over his head, and behind him it adds up
  const sec = all - YEAR.off, { whole, pounds } = YEAR, day = Math.min(6, 1 + Math.floor(sec / 0.52)), part = sec < 3.12 ? (sec / 0.52) % 1 : 0.35, x = 54 + sec * 2.1;
  lawn(px, sec, { dx: 0 });
  px.rect(0, 0, 107, 14, SKY); px.rect(0, 14, 107, 1, SKY);
  if (part < 0.72) { const u = part / 0.72, sx = 40 + u * 66, sy = 13 - Math.sin(u * Math.PI) * 6; px.outlined(() => px.ellipse(sx, sy, 5, 5, YEL), '#f0a72e'); } else { const u = (part - 0.72) / 0.28, sx = 40 + u * 66, sy = 13 - Math.sin(u * Math.PI) * 6; px.ellipse(sx, sy, 4, 4, '#eef0ff'); px.ellipse(sx + 2, sy - 1, 3.4, 3.4, SKY); }
  daisy(px, 76, 53, 11);
  // the whole year, coin on coin
  const from = whole - YEAR.off - 0.2, step = (pounds - whole) / 13, n = sec < from ? 0 : Math.min(12, Math.floor((sec - from) / step) + 1);
  for (let i = 0; i < n; i++) { const t0 = from + i * step, f = clamp((sec - t0) / 0.14), rest = 50 - i * 4, lurch = Math.round(Math.sin(sec * 5 + i * 0.25) * i * 0.16); coin(px, 5 + (i % 3) - 1 + lurch, -6 + (rest + 6) * f * f, 17); }
  // everybody goes by him
  const lady = 20 + sec * 46, tort = -30 + (sec - 0.9) * 46;
  if (sec > 0.9) tortoise(px, tort, sec);
  snail(px, x, 52, 1, { smoke: sec, stretch: Math.round(1 + Math.sin(sec * 6)), look: sec > 3.1 ? [1, 0] : sec > from + 0.1 && sec < from + 1.5 ? [-1, 0] : [1, 0], mood: 'grit', wide: sec > from + 0.1 && sec < from + 1.5 ? 1.2 : 1 });
  for (let i = 0; i < 2; i++) { const u = (sec * 1.6 + i / 2) % 1; px.rect(x + 9 - u * 6, 30 - u * 5 + i * 3, 1, 2, '#4aa3e0'); }
  if (sec < 2) { px.outlined(() => { px.ellipse(lady, 55, 4, 3, RED); }); px.rect(lady - 1, 53, 1, 5, K); px.rect(lady - 3, 54, 1, 1, K); px.rect(lady + 1, 55, 1, 1, K); px.ellipse(lady + 4, 55, 1.4, 1.6, K); }
  px.outlined(() => px.rect(30, 1, 35, 11, WH)); px.rect(30, 1, 35, 2, RED); words(px, `DAY ${day}`, 48, 4, K, { middle: true });
  if (all > whole) px.label('The whole year', 25, 56);
  if (all > pounds) { const up = all < pounds + 0.12 ? 2 : 0; px.outlined(() => px.poly([[1, 27 - up], [40, 25 - up], [41, 37 - up], [2, 39 - up]], YEL)); words(px, '£1,600', 21, 29 - up, RED2, { middle: true }); }
}

/** An old telephone's handset, its middle at x, y. */
function handset(px, x, y, z = 1) { px.outlined(() => { px.rect(x - 9 * z, y - 2 * z, 18 * z, 4 * z, RED); px.rect(x - 11 * z, y - 1 * z, 6 * z, 7 * z, RED); px.rect(x + 5 * z, y - 1 * z, 6 * z, 7 * z, RED); }); px.rect(x - 8 * z, y - 2 * z, 16 * z, 1, RED1); px.rect(x - 10 * z, y + 5 * z, 4 * z, 1, RED2); px.rect(x + 6 * z, y + 5 * z, 4 * z, 1, RED2); }
/** When the number, the ringing, home, being on hold, the hour and how quick that is are said, in seconds. */
const RING = { number: 0.5, letter: 1, ring: 1.55, home: 1.95, hold: 3.2, hour: 3.56, quick: 5.9 };
function fromHome(px, sec, at) {
  // he reads the number, and then it dawns on him: he has a telephone, in his own house, which is on his back
  const { number, letter, ring: call, home, hold, hour, quick } = RING, x = 40, y = 57, dawns = letter + 0.45, open = at(call - 0.05, call + 0.15), out = at(call + 0.15, call + 0.55), up = at(number - 0.45, number - 0.1) * (1 - at(call + 0.15, call + 0.4));
  lawn(px, sec, { y: 56 });
  const look = sec < 0.2 ? [0, 0] : sec < dawns ? [1, 0.4] : sec < call + 0.25 ? [-1, 0.5] : sec < home + 0.3 ? [0, -1] : sec < hold ? [0, 0] : sec < quick - 0.4 ? [1, -0.3] : [0, 0];
  snail(px, x, y, 1.32, { smoke: sec + 3, look, mood: sec < dawns ? 'flat' : sec < call + 0.2 ? 'oh' : sec < quick - 0.1 ? 'flat' : 'smile', door: open, wide: sec > dawns && sec < call + 0.3 ? 1.15 : 1, back: 0.5 * at(dawns, dawns + 0.2) * (1 - at(call + 0.2, call + 0.4)), lid: sec > hold + 0.5 && sec < quick - 0.3 ? 0.6 : sec > quick + 0.7 && sec < quick + 0.9 ? 0.95 : 0 });
  if (up > 0) {   // the council's own page, where the number is: never the one on the letter, which anybody could have sent
    const lx = 72, ly = 61 - 44 * up; px.outlined(() => px.rect(lx - 2, ly, 36, 36, '#5b6472')); px.rect(lx, ly + 2, 32, 32, WH); px.rect(lx, ly + 2, 32, 5, '#d3dbe6'); [RED, YEL, GREEN1].forEach((c, i) => px.rect(lx + 2 + i * 3, ly + 4, 2, 2, c)); px.rect(lx + 12, ly + 3, 19, 3, WH); px.rect(lx, ly + 7, 32, 9, GREEN);
    bell(px, lx + 11, ly + 19); for (let i = 0; i < 9; i++) px.rect(lx + 3 + i * 3, ly + 27, 2, 4, '#5b6472'); ring(px, lx + 16, ly + 25, 13, 9, at(letter - 0.5, letter)); if (up > 0.95) px.label('The council', lx + 16, ly + 11);
  }
  if (out > 0) {   // the telephone comes out of the front door, on its curly wire, to his ear
    const hx = 46 + 18 * out, hy = 44 - 14 * out + Math.sin(out * 3.1) * -5; let a = [44, 49]; for (let i = 1; i <= 16; i++) { const u = i / 16, b = [44 + (hx - 8 - 44) * u, 49 + (hy + 3 - 49) * u + Math.sin(u * 3.1) * 6 + (i % 2 ? 1.4 : -1.4)]; px.line(a[0], a[1], b[0], b[1], K); a = b; }
    handset(px, hx, hy, 0.9);
  }
  if (sec > hold - 0.2) {   // on hold: their tune, and an hour of it
    const g = at(hold - 0.2, hold), t = clamp((sec - hold) / (quick - 0.5 - hold)) * Math.PI * 2 - Math.PI / 2, cx = 93, cy = 24 - 40 * (1 - g); px.outlined(() => px.ellipse(cx, cy, 12, 12, WH)); for (let i = 0; i < 12; i++) px.set(Math.round(cx + Math.cos(i * Math.PI / 6) * 10), Math.round(cy + Math.sin(i * Math.PI / 6) * 10), GREY);
    px.line(cx, cy, cx + Math.cos(t) * 9, cy + Math.sin(t) * 9, K); px.line(cx, cy, cx + Math.cos(t / 12 + 0.4) * 5, cy + Math.sin(t / 12 + 0.4) * 5, RED, 2);
    if (sec < quick - 0.1) for (let i = 0; i < 3; i++) { const u = (sec * 0.5 + i / 3) % 1, nx = 79 + u * 24, ny = 54 + Math.sin(u * 9 + i) * 2; px.ellipse(nx, ny, 1.6, 1.2, K); px.rect(nx + 1, ny - 5, 1, 5, K); px.rect(nx + 1, ny - 5, 3, 1, K); }
    px.label(sec < hour ? 'On hold' : 'An hour', 88, 40);
  } else if (sec > home) px.label('From home', 88, 24);
}

/** Him at home, his house round him and so not on his back: facing left, in his dressing gown, on the telephone. */
function indoors(px, sec, { look = [0, 0], mood = 'smile', wide = 1, lid = 0 } = {}) {
  const x = 92, y = 33 + Math.round(Math.sin(sec * 2.2) * 0.8), stalks = [[x - 6, y - 4, x - 9 + look[0], y - 17], [x + 1, y - 4, x + 4 + look[0], y - 19]];
  px.outlined(() => { for (const [a, b, c, e] of stalks) px.line(a, b, c, e, SKIN, 3); }); px.outlined(() => { px.poly([[x - 6, y], [x + 6, y], [x + 10, 61], [x - 12, 61]], SKIN); px.ellipse(x - 2, y + 1, 9, 8, SKIN); });
  px.ellipse(x - 4, y - 2, 5, 4, SKIN1); px.ellipse(x - 6, y + 4, 2, 1.4, '#f3a58e');
  px.outlined(() => px.poly([[x - 9, 47], [x - 1, 52], [x + 8, 45], [x + 16, 50], [x + 16, 64], [x - 16, 64], [x - 14, 52]], '#3f6fc4')); px.poly([[x - 9, 47], [x - 1, 52], [x + 8, 45], [x + 9, 48], [x - 1, 56], [x - 11, 50]], '#eef2ff'); for (const [a, b] of [[-12, 57], [-7, 59], [7, 55], [11, 59]]) px.rect(x + a, b, 2, 2, '#8fb2f0');
  if (mood === 'smile') { px.line(x - 9, y + 4, x - 7, y + 6, K); px.line(x - 7, y + 6, x - 2, y + 6, K); px.line(x - 2, y + 6, x, y + 4, K); } else if (mood === 'oh') px.ellipse(x - 5, y + 5, 2, 2.4, '#7a2434'); else if (mood === 'sad') { px.line(x - 9, y + 7, x - 7, y + 5, K); px.line(x - 7, y + 5, x - 2, y + 5, K); px.line(x - 2, y + 5, x, y + 7, K); } else px.line(x - 8, y + 5, x - 2, y + 5, K);
  for (const [, , c, e] of stalks) { const r = 4.6 * wide; px.outlined(() => px.ellipse(c, e, r, r, WH)); px.ellipse(c + look[0] * 2, e + look[1] * 2, 1.7, 2, K); if (lid) { px.ellipse(c, e - r * 0.6, r, r * 0.6, SKIN); px.line(c - r, e, c + r, e, K); } }
  px.outlined(() => { px.rect(x + 4, y - 6, 5, 16, RED); px.rect(x - 1, y - 7, 9, 6, RED); px.rect(x - 1, y + 6, 9, 6, RED); }); px.rect(x + 8, y - 5, 1, 14, RED2); px.rect(x - 1, y - 7, 9, 1, RED1);
  let a = [x + 6, y + 11]; for (let i = 1; i < 9; i++) { const b = [x + 6 + i + (i % 2 ? 2 : -2), y + 11 + i * 2.2]; px.line(a[0], a[1], b[0], b[1], K); a = b; }
}
/** When he is told to ask, to pay over twelve, and that it is less each time, in seconds. */
const MONTHS = { ask: 1.3, twelve: 2.05, less: 3.4 };
/** When he is told to ask, for a quarter off, and what that is for him, in seconds. */
const OWN = { again: 1.25, quarter: 1.75, sum: 4.3 };
function room(px) {
  // inside his house: round, lit, and for one
  px.rect(0, 0, 107, 61, SHELL2); px.ellipse(53, 32, 62, 34, SHELL); px.ellipse(53, 33, 58, 31, '#f7dcae'); px.rect(0, 50, 107, 11, '#a8673c'); px.rect(0, 50, 107, 1, '#c98a55');
  for (let i = 0; i < 12; i++) px.rect(i * 10 - 3, 52, 1, 9, '#8f5531');
}
function money(px, sec, at) {
  room(px);
  // ten tall months become twelve shorter ones
  const go = at(MONTHS.twelve, MONTHS.twelve + 0.6), n = go > 0.05 ? 12 : 10, w = go > 0.05 ? 5 : 6, x0 = 8;
  px.outlined(() => px.rect(5, 6, 68, 41, WH)); px.rect(5, 6, 68, 9, GREEN); px.rect(5, 6, 68, 1, GREEN1); words(px, go > 0.5 ? '12 MONTHS' : '10 MONTHS', 39, 7, WH, { middle: true });
  for (let i = 0; i < n; i++) { const h = go > 0.05 ? 26 - 5 * go : 26, up = i > 9 ? clamp(go * 1.6 - 0.3) : 1, x = x0 + i * (w + (go > 0.05 ? 0.35 : 0.4)), H = Math.round(h * up); if (H < 1) continue; px.rect(x, 45 - H, w - 1, H, COIN); px.rect(x, 45 - H, w - 1, 1, COIN1); px.rect(x + w - 2, 45 - H, 1, H, COIN2); }
  const relief = go > 0.6, tag = go > 0.5 ? '£133' : '£160'; px.outlined(() => px.poly([[22, 26], [56, 24], [57, 37], [23, 39]], YEL)); words(px, tag, 39.5, 28, go > 0.5 ? GREEN : RED2, { middle: true });
  indoors(px, sec, { look: [-1, relief ? 0.5 : 0], mood: relief ? 'smile' : sec > MONTHS.ask && Math.floor(sec * 7) % 2 ? 'oh' : 'sad' });
  px.label(sec < MONTHS.ask ? 'Money tight?' : sec < MONTHS.less ? 'Ask for longer' : 'Less each time', 39, 55);
}
function alone(px, sec, at) {
  room(px); const s = sec, cut = at(OWN.quarter - 0.3, OWN.quarter);
  // one of everything
  px.outlined(() => px.rect(8, 15, 26, 2, '#8f5531')); px.outlined(() => px.rect(12, 9, 6, 6, '#5a9ad8')); px.rect(18, 10, 2, 1, K); px.rect(20, 10, 1, 4, K); px.rect(18, 13, 2, 1, K); px.outlined(() => px.rect(25, 8, 3, 7, GREEN1)); px.rect(26, 4, 1, 5, WH);
  px.line(3, 25, 40, 25, K); px.outlined(() => px.poly([[16, 26], [22, 26], [22, 35], [29, 37], [28, 41], [16, 40]], '#c65a8e')); for (const y of [29, 33]) px.rect(16, y, 6, 1, '#f0a5c6');
  px.outlined(() => { px.rect(5, 41, 6, 12, '#7a4bb0'); px.rect(5, 48, 20, 5, '#7a4bb0'); px.rect(6, 53, 2, 4, '#7a4bb0'); px.rect(22, 53, 2, 4, '#7a4bb0'); }); px.rect(6, 48, 18, 1, '#a67ad6');
  // the bill, and a quarter of it off
  const X = 42, Y = 5; px.outlined(() => { px.rect(X, Y, 34, 40, CREAM); }); px.rect(X, Y, 34, 8, GREEN); px.rect(X, Y, 34, 1, GREEN1); for (let i = 0; i < 9; i++) px.rect(X + 4, Y + 11 + i * 3, i % 3 === 2 ? 18 : 26, 1, GREY);
  if (cut > 0) { px.rect(X + 17, Y + 20, 18, 21, '#f7dcae'); for (let i = 0; i < 10; i++) { px.set(X + 17, Y + 21 + i * 2, K); px.set(X + 18 + i * 2 - 1, Y + 20, K); } const f = clamp((sec - OWN.quarter - 0.1) / 0.5), dx = 2 * cut, dy = 2 * cut + 44 * f * f; if (Y + 20 + dy < 60) { px.outlined(() => px.rect(X + 18 + dx, Y + 21 + dy, 16, 19, CREAM)); for (let i = 0; i < 4; i++) px.rect(X + 21 + dx, Y + 24 + dy + i * 4, 10, 1, GREY); } }
  indoors(px, sec, { look: cut > 0 ? [-1, cut === 1 && sec < OWN.quarter + 0.6 ? 1 : 0] : [Math.floor(s * 1.6) % 2 ? 0 : -1, s < 0.8 ? -0.5 : 0.4], mood: cut > 0 ? 'smile' : sec > OWN.again ? 'oh' : 'flat', wide: cut > 0 && sec < OWN.quarter + 0.6 ? 1.15 : 1, lid: 0 });
  words(px, cut === 1 ? '£1200' : '£1600', X + 17.5, Y + 1.2, WH, { small: true, middle: true });
  if (sec > OWN.quarter + 0.45) { px.outlined(() => px.poly([[X - 9, Y + 13], [X + 33, Y + 11], [X + 34, Y + 23], [X - 8, Y + 25]], YEL)); words(px, sec > OWN.sum ? '£400' : '25% OFF', X + 13, Y + 15, sec > OWN.sum ? GREEN : RED2, { middle: true }); }
  px.label(sec < OWN.again ? 'Live on your own?' : sec < OWN.quarter ? 'Ask' : sec < OWN.sum ? 'A quarter off' : 'Off his bill', 51, 56);
}

const SLUG = '#a8b36a', SLUG1 = '#c6d088', SLUG2 = '#7f8a4a';
/** The slug next door, who has no house, lying back. */
function slug(px, x, y, sec, { z = 1, look = 0 } = {}) {
  const X = (a) => x + a * z, Y = (b) => y + b * z;
  px.outlined(() => { px.poly([[X(-26), Y(-7)], [X(20), Y(-7)], [X(33), Y(-23)], [X(36), Y(-21)], [X(22), Y(-3)], [X(-26), Y(-3)]], '#e0574a'); }); for (let i = 0; i < 6; i++) px.rect(X(-23 + i * 8), Y(-7), 3 * z, 4 * z, WH); for (const a of [-22, 17]) px.outlined(() => px.rect(X(a), Y(-3), 2 * z, 6 * z, '#c9ced8'));
  px.outlined(() => { px.poly([[X(-27), Y(-7)], [X(-20), Y(-12)], [X(4), Y(-15)], [X(16), Y(-19)], [X(22), Y(-27)], [X(30), Y(-24)], [X(27), Y(-13)], [X(18), Y(-7)]], SLUG); px.ellipse(X(26), Y(-27), 6 * z, 5.4 * z, SLUG); px.line(X(24), Y(-31), X(22), Y(-38), SLUG, 2 * z); px.line(X(28), Y(-31), X(30), Y(-38), SLUG, 2 * z); });
  px.poly([[X(-20), Y(-11)], [X(4), Y(-14)], [X(15), Y(-18)], [X(15), Y(-16)], [X(4), Y(-12)], [X(-20), Y(-10)]], SLUG1); for (const [a, b] of [[-10, -9], [-2, -10], [8, -11]]) px.ellipse(X(a), Y(b), 1.4 * z, 1 * z, SLUG2);
  // dark glasses, up on his eyes
  for (const a of [21.5, 30.5]) px.outlined(() => px.ellipse(X(a), Y(-39), 3.6 * z, 3 * z, K)); px.rect(X(24), Y(-40), 4 * z, 1, K); px.rect(X(20) + look, Y(-41), 2 * z, 1, '#6b7690'); px.rect(X(29) + look, Y(-41), 2 * z, 1, '#6b7690');
  px.line(X(23), Y(-24), X(26), Y(-23), K); px.line(X(26), Y(-23), X(30), Y(-25), K);
}
function drink(px, x, y) { px.outlined(() => px.poly([[x - 5, y - 9], [x + 5, y - 9], [x + 3, y], [x - 3, y]], '#ff9a3c')); px.rect(x - 4, y - 8, 1, 7, '#ffd08a'); px.line(x + 2, y - 9, x + 5, y - 17, WH); px.outlined(() => px.poly([[x - 9, y - 12], [x - 2, y - 17], [x + 3, y - 11]], '#e85a9a')); px.line(x - 3, y - 14, x - 1, y - 6, '#8a5a34'); }
function note(px, x, y) { px.outlined(() => px.poly([[x, y + 1], [x + 64, y - 1], [x + 65, y + 21], [x + 1, y + 23]], YEL)); px.poly([[x, y + 1], [x + 64, y - 1], [x + 64, y], [x, y + 2]], '#fff0b0'); words(px, 'PAY OR RING', x + 32.5, y + 4, K, { middle: true }); words(px, 'IN 7 DAYS', x + 32.5, y + 13, RED2, { middle: true }); }
/** When each thing to do is said, in seconds: pay it, ring them, within seven days. */
const LAST = { pay: 0.35, ring: 0.92, days: 1.6 };
function last(px, sec, at) {
  if (sec > 3.3 && sec < 6.75) {
    lawn(px, sec, { y: 54 }); px.outlined(() => px.ellipse(9, 9, 6, 6, YEL), '#f0a72e'); tortoise(px, -30 + (sec - 3.3) * 46, sec); drink(px, 92, 52); px.outlined(() => px.rect(82, 53, 19, 2, '#9a6a3e')); px.rect(90, 55, 3, 6, '#9a6a3e');
    slug(px, 45, 55, sec, { z: 1.12, look: Math.floor(sec * 1.5) % 3 });
    px.label(sec > 5.95 ? 'No house, no bill' : sec > 5.25 ? 'No house' : 'Unless you\'re a slug', 41, 5); return;
  }
  lawn(px, sec); const both = sec >= 6.75;
  if (both) slug(px, 83, 53, sec, { z: 0.55 });
  if (!both) reminder(px, 37, 5, { w: 70, h: 35, marks: [at(LAST.pay, LAST.pay + 0.35), at(LAST.days, LAST.days + 0.35)] });
  if (!both) { const up = at(LAST.ring - 0.1, LAST.ring + 0.25); if (up > 0) handset(px, 76 + (sec > LAST.ring + 0.25 && sec < LAST.ring + 0.75 ? Math.sin(sec * 40) : 0), 72 - 21 * up); }   // a telephone, and no number on the letter
  if (both) { note(px, 40, 3); snail(px, 17, 53, 0.85, { smoke: sec, look: sec < 7.3 ? [1, 0.2] : [0, 0], mood: 'flat', lid: sec > 7.3 ? 0.9 : 0 }); return; }
  snail(px, 17, 53, 0.85, { smoke: sec, look: [1, sec < LAST.ring ? -0.6 : sec < LAST.days ? 0.7 : 0], mood: 'smile' });
}

/** How many times as long each line lasts as it did when its drawing was timed to it, before Peter read at a calm pace (scripts/pace.mjs). */
const SLOWER = [1.188, 1.189, 1.075, 1.192, 1.121, 1];

export function draw(scene, t, px) {
  const sec = px.seconds / SLOWER[scene], at = (a, b) => { const k = clamp((sec - a) / (b - a)); return k * k * (3 - 2 * k); };
  [lands, race, fromHome, money, alone, last][scene](px, sec, at);
}
