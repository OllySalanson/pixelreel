// "Who was driving?": a speeding letter, told as a film. What it draws on is answers/grid.mjs and answers/tools.mjs; after a change here, npm run drawn-reels.
import { picture, put, words } from '../../answers/tools.mjs';

export const title = null;
/** It moves on through the pause after each line, at so many drawings a second. */
export const film = true, pace = 12;

const K = '#1a1a24', CREAM = '#fff8ea', WH = '#ffffff', RED = '#d8362f', RED1 = '#f0675a', RED2 = '#a3242a', BLUE = '#1f4fb0', BLUE1 = '#3f78dc', YEL = '#ffd23f';
const clamp = (v) => Math.max(0, Math.min(1, v));

// ---------- the cast ----------
const FUR = '#c67a38', FUR1 = '#e09a56', FUR2 = '#8f5124', BIB = '#fff3e0', BIB2 = '#e2cfb4', TONGUE = '#f2728c', TONGUE2 = '#c84a68';

/** The dog's head, face on: ear = how far each is blown up (0 hanging, 1 straight out), look = where the eyes go (-2 to 2 across, -1 to 1 down). */
function dogHead(px, cx, cy, { ear = [0, 0], look = [0, 0], mouth = 'pant', wag = 0, brow = 0, shut = false, tilt = 0 } = {}) {
  cx = Math.round(cx); cy = Math.round(cy);
  const flap = (side, up) => {   // an ear, from the top corner of the head to its tip
    const a = (1 - up) * 1.25 - 0.12, x = cx + side * 8, y = cy - 6, tx = x + side * Math.cos(a) * 13, ty = y + Math.sin(a) * 14, nx = -Math.sin(a) * side * 4, ny = Math.cos(a) * 4;
    const shape = [[x - side * 2, y - 2], [x + side * 3, y - 3], [tx - nx * 0.4, ty - ny * 0.9], [tx + side * 1.5, ty + ny * 0.3], [tx + nx * 0.6, ty + ny], [x + side * 1, y + 6]];
    px.outlined(() => px.poly(shape, FUR2));
    px.poly([[x, y - 1], [x + side * 3, y - 2], [tx - nx * 0.2, ty - ny * 0.6], [x + side * 3, y + 2]], '#a86430');
  };
  flap(-1, ear[0]); flap(1, ear[1]);
  px.outlined(() => { px.ellipse(cx, cy - 1, 10, 9, FUR); px.ellipse(cx, cy + 5, 8, 6, BIB); });
  px.ellipse(cx - 3, cy - 5, 5, 4, FUR1); px.ellipse(cx, cy + 5, 8, 5, BIB); px.rect(cx - 1, cy - 9, 3, 11, BIB); px.rect(cx - 2, cy - 2, 5, 4, BIB);
  px.rect(cx - 5, cy + 10, 11, 1, BIB2); px.rect(cx + 6, cy + 5, 2, 4, BIB2);
  for (const s of [-1, 1]) {
    const x = cx + s * 5, y = cy - 3;
    if (shut) { px.rect(x - 2, y + 1, 5, 1, K); continue; }
    px.ellipse(x, y, 2, 2.6, K); px.rect(x - 1, y - 2, 3, 5, WH); px.rect(x - 2, y - 1, 5, 3, WH);
    const e = (s < 0 ? x : x - 1) + Math.round(look[0]), f = y - 1 + Math.round(look[1]); px.rect(e, f, 2, 3, K); px.set(e, f, '#aab8d6');
    px.rect(x - 2, y - 5 - brow + (s === tilt ? 1 : 0), 5, 1, FUR2);
  }
  px.rect(cx - 2, cy + 1, 5, 2, K); px.rect(cx - 1, cy + 3, 3, 1, K); px.set(cx - 1, cy + 1, '#7c8090');
  if (mouth === 'pant') {
    px.outlined(() => { px.poly([[cx + 1, cy + 8], [cx + 6, cy + 8], [cx + 7 + wag, cy + 15], [cx + 5 + wag, cy + 17], [cx + 2 + wag, cy + 15]], TONGUE); }, TONGUE2);
    px.line(cx + 4, cy + 9, cx + 4 + wag, cy + 14, TONGUE2);
    px.line(cx - 6, cy + 6, cx - 4, cy + 8, K); px.line(cx - 4, cy + 8, cx + 5, cy + 8, K); px.line(cx + 5, cy + 8, cx + 7, cy + 6, K); px.rect(cx, cy + 4, 1, 4, K);
  } else if (mouth === 'smile') { px.line(cx - 5, cy + 6, cx - 3, cy + 8, K); px.line(cx - 3, cy + 8, cx, cy + 7, K); px.line(cx + 1, cy + 7, cx + 4, cy + 8, K); px.line(cx + 4, cy + 8, cx + 6, cy + 6, K); px.rect(cx, cy + 4, 1, 3, K); }
  else if (mouth === 'wind') {   // open, and the tongue blown out to one side
    px.outlined(() => px.poly([[cx - 6, cy + 6], [cx + 7, cy + 6], [cx + 4, cy + 11], [cx - 3, cy + 11]], '#7a2434'));
    px.outlined(() => px.poly([[cx - 2, cy + 8], [cx + 3, cy + 9], [cx - 5, cy + 13], [cx - 12, cy + 11 + wag], [cx - 14, cy + 8 + wag], [cx - 9, cy + 8 + wag * 0.5]], TONGUE), TONGUE2); px.line(cx - 2, cy + 10, cx - 11, cy + 10 + wag, TONGUE2);
  } else if (mouth === 'gulp') { px.rect(cx - 2, cy + 7, 5, 1, K); px.set(cx - 3, cy + 8, K); px.set(cx + 3, cy + 8, K); px.rect(cx, cy + 4, 1, 3, K); }
  else if (mouth === 'sad') { px.line(cx - 4, cy + 9, cx - 2, cy + 7, K); px.rect(cx - 2, cy + 7, 5, 1, K); px.line(cx + 2, cy + 7, cx + 4, cy + 9, K); px.rect(cx, cy + 4, 1, 3, K); }
}

const CAT = '#767d92', CAT1 = '#99a1b6', CAT2 = '#525869';
/** The cat's head, face on, who thinks little of all this: lid = how far down the eyelids are (0 to 3). */
function catHead(px, cx, cy, { look = [0, 0], lid = 2, cross = false } = {}) {
  cx = Math.round(cx); cy = Math.round(cy);
  px.outlined(() => { px.poly([[cx - 9, cy - 2], [cx - 9, cy - 12], [cx - 2, cy - 6]], CAT); px.poly([[cx + 9, cy - 2], [cx + 9, cy - 12], [cx + 2, cy - 6]], CAT); px.ellipse(cx, cy, 10, 8, CAT); });
  px.poly([[cx - 7, cy - 5], [cx - 7, cy - 9], [cx - 4, cy - 6]], '#e79aa8'); px.poly([[cx + 7, cy - 5], [cx + 7, cy - 9], [cx + 4, cy - 6]], '#e79aa8');
  px.ellipse(cx - 3, cy - 4, 4, 2, CAT1); for (const x of [-2, 0, 2]) px.rect(cx + x, cy - 8, 1, 3, CAT2);
  for (const s of [-1, 1]) for (const y of [1, 3]) px.rect(cx + s * 9 - (s > 0 ? 1 : 0), cy + y, 2, 1, CAT2);
  px.ellipse(cx - 2, cy + 4, 3, 2, '#e8eaf2'); px.ellipse(cx + 2, cy + 4, 3, 2, '#e8eaf2'); px.rect(cx - 1, cy + 2, 3, 1, '#e0728a'); px.set(cx, cy + 3, '#e0728a');
  px.rect(cx - 2, cy + 5, 2, 1, K); px.rect(cx + 1, cy + 5, 2, 1, K); px.set(cx, cy + 4, K);
  for (const s of [-1, 1]) {
    const x = cx + s * 5, y = cy - 1;
    px.rect(x - 2, y - 2, 5, 4, '#cfe05a'); px.rect(x - 1, y - 3, 3, 1, '#cfe05a'); px.rect(x - 1, y + 2, 3, 1, '#a9b840');
    px.rect(x + Math.round(look[0]), y - 2, 1, 4, K); if (lid > 2) px.rect(x - 1 + Math.round(look[0]), y - 1, 3, 2, K);
    if (lid > 0) px.rect(x - 2, y - 3, 5, Math.min(5, lid + (lid > 3 ? 1 : 0)), CAT2); px.rect(x - 2, y - 3 + Math.min(4, lid), 5, 1, K);
    if (cross) { px.line(x - s * 3, y - 2, x + s * 2, y - 5, K); }
  }
}

const SKIN = '#a96a3c', SKIN1 = '#c98650', SKIN2 = '#7d4a28', HAIR = '#2b1c1c', HAIR1 = '#4a3230', JUMP = '#f0a72e', JUMP1 = '#ffc65a';
/** Whose car it is: her head, face on, and as much of her as is asked for. */
function mum(px, cx, cy, { look = [0, 0], mouth = 'flat', brow = 0, blink = false } = {}) {
  cx = Math.round(cx); cy = Math.round(cy);
  px.outlined(() => { for (const [x, y, r] of [[-9, -5, 6], [-10, 3, 6], [9, -5, 6], [10, 3, 6], [-4, -10, 7], [5, -10, 7], [0, -8, 9], [-9, 8, 4], [9, 8, 4]]) px.ellipse(cx + x, cy + y, r, r, HAIR); });
  for (const [x, y] of [[-10, -7], [-5, -13], [3, -14], [-12, 1]]) px.ellipse(cx + x, cy + y, 2, 1, HAIR1);
  px.outlined(() => px.ellipse(cx, cy + 1, 8, 9, SKIN)); px.ellipse(cx - 3, cy + 3, 4, 5, SKIN1); px.ellipse(cx, cy + 1, 7, 8, SKIN); px.rect(cx - 6, cy + 3, 3, 2, SKIN1); px.rect(cx - 7, cy - 8, 15, 3, HAIR);
  for (const s of [-1, 1]) {
    const x = cx + s * 4;
    if (blink) px.rect(x - 2, cy, 4, 1, K); else { px.rect(x - 2, cy - 2, 4, 4, WH); px.rect(x - 1 + Math.round(look[0]), cy - 1 + Math.round(look[1]), 2, 3, K); }
    px.rect(x - 2, cy - 5 - brow, 5, 1, HAIR);
  }
  px.rect(cx - 1, cy + 3, 2, 1, SKIN2);
  if (mouth === 'flat') px.rect(cx - 2, cy + 6, 5, 1, '#6a2230'); else if (mouth === 'smile') { px.rect(cx - 2, cy + 7, 5, 1, '#6a2230'); px.set(cx - 3, cy + 6, '#6a2230'); px.set(cx + 3, cy + 6, '#6a2230'); } else { px.ellipse(cx, cy + 7, 2, 2, '#6a2230'); px.rect(cx - 1, cy + 8, 3, 1, TONGUE); }
}

// ---------- the photo: the car from the front, on a village street, with the signs beside the road ----------
const SKY = '#74c4ec', SKY1 = '#a6dcf5', SKY2 = '#d2eefa', HILL = '#7cb85c', HILL2 = '#5c9a48', LEAF = '#3f8a3e', LEAF1 = '#62b04c', LEAF2 = '#2f6d36', ROAD = '#6d7485', PAINT = '#d9352f', PAINT1 = '#f2685a', PAINT2 = '#9c1f28', NONE = '#ff00ff';

/** The street behind, going away from us as fast as the car comes: gone = how far, in trees. */
function street(px, gone) {
  px.rect(0, 0, 107, 61, SKY); px.rect(0, 10, 107, 9, SKY1); px.rect(0, 19, 107, 12, SKY2);
  px.ellipse(16, 5, 8, 2, WH); px.ellipse(21, 3, 5, 3, WH); px.ellipse(66, 4, 7, 2, WH); px.ellipse(62, 3, 4, 2, WH);
  px.ellipse(10, 34, 40, 13, HILL2); px.ellipse(88, 34, 42, 14, HILL2); px.rect(0, 29, 107, 32, HILL);
  px.outlined(() => { px.rect(70, 15, 5, 13, '#cdbfa4'); px.poly([[69, 15], [72.5, 6], [76, 15]], '#7a6a86'); px.rect(75, 21, 10, 8, '#cdbfa4'); });
  px.poly([[-30, 61], [48, 28], [58, 28], [137, 61]], ROAD); px.poly([[-30, 61], [48, 28], [49, 28], [-22, 61]], '#e9edf2'); px.poly([[137, 61], [58, 28], [57, 28], [129, 61]], '#e9edf2');
  const all = [];
  for (let i = 0; i < 9; i++) all.push(0.55 + ((i * 0.5 + gone) % 4.5));
  for (const z of all.sort((m, n) => n - m)) for (const s of [-1, 1]) {   // a tree each side of the road, far ones first
    const x = 53 + s * 52 / z, foot = 28 + 20 / z, r = 13 / z;
    if (r < 2.5) { px.ellipse(x, foot - r, r, r, LEAF2); continue; }
    px.rect(x - r * 0.16, foot - r, r * 0.34, r, '#6b4a2e'); px.ellipse(x, foot - r * 1.9, r, r * 1.2, LEAF2); px.ellipse(x - r * 0.1, foot - r * 2, r * 0.86, r, LEAF); px.ellipse(x - r * 0.35, foot - r * 2.4, r * 0.4, r * 0.4, LEAF1);
  }
}

/** The two signs beside the road: the limit, and how fast this is. */
function signs(px, fast, happy) {
  px.rect(89, 22, 4, 40, '#4e5666'); px.rect(89, 22, 1, 40, '#828b9e');
  px.outlined(() => px.ellipse(91, 12, 9, 9, RED)); px.ellipse(91, 12, 6.6, 6.6, WH); words(px, '30', 91.5, 9, K, { middle: true });
  px.outlined(() => px.rect(78, 23, 26, 28, '#20242f')); px.rect(78, 23, 26, 1, '#59617a'); px.rect(79, 24, 24, 26, '#12151d');
  words(px, String(fast), 91.5, 25, happy ? '#57e36a' : '#ffb52e', { middle: true, size: 2 });
  const f = happy ? '#57e36a' : '#ff5a3a', y = 41;
  px.rect(86, y, 2, 2, f); px.rect(95, y, 2, 2, f);
  if (happy) { px.line(86, y + 4, 88, y + 6, f); px.rect(88, y + 6, 7, 1, f); px.line(94, y + 6, 96, y + 4, f); } else { px.line(86, y + 7, 88, y + 5, f); px.rect(88, y + 5, 7, 1, f); px.line(94, y + 5, 96, y + 7, f); }
}
/** Those signs as they are met, passed (0 as they stand in the photo, 1 far behind, -1 not come to yet). */
function signsAt(px, pass, fast, happy) {
  if (pass === 0) { signs(px, fast, happy); return; }
  if (pass <= -1 || pass >= 1) return;
  const z = pass < 0 ? 1 - pass * 1.6 : 1 - pass * 0.75, x = 53 + (0 - 53) * z + (pass < 0 ? -pass * 60 : -pass * 14), y = 30 - 30 * z;
  put(px, picture((_, p) => { p.rect(0, 0, 107, 61, NONE); signs(p, fast, happy); }), x, y, 107 * z, 61 * z, NONE);
}

/** The car, face on, its middle at x and its wheels on y: `who` draws who is in it, behind the glass. */
function car(px, x, y, who) {
  px.ellipse(x, y + 1, 37, 2, '#4d5363');
  px.outlined(() => { px.rect(x - 32, y - 8, 10, 9, '#2a2c36'); px.rect(x + 22, y - 8, 10, 9, '#2a2c36'); });
  px.outlined(() => { px.poly([[x - 26, y - 46], [x + 26, y - 46], [x + 32, y - 22], [x - 32, y - 22]], PAINT); px.poly([[x - 32, y - 24], [x + 32, y - 24], [x + 36, y - 17], [x + 36, y - 3], [x - 36, y - 3], [x - 36, y - 17]], PAINT); px.rect(x - 40, y - 28, 7, 5, PAINT); px.rect(x + 34, y - 28, 7, 5, PAINT); });
  px.poly([[x - 23, y - 44], [x + 23, y - 44], [x + 28, y - 23], [x - 28, y - 23]], '#3a4a63');
  px.rect(x - 25, y - 46, 50, 1, PAINT1);
  who(x, y);
  // the bonnet in front of them
  px.poly([[x - 32, y - 23], [x + 32, y - 23], [x + 36, y - 17], [x + 36, y - 3], [x - 36, y - 3], [x - 36, y - 17]], PAINT); px.rect(x - 31, y - 23, 62, 1, K); px.rect(x - 31, y - 22, 62, 1, PAINT1); px.rect(x - 35, y - 6, 70, 3, PAINT2); px.line(x - 14, y - 21, x - 17, y - 15, PAINT2); px.line(x + 14, y - 21, x + 17, y - 15, PAINT2);
  for (const s of [-1, 1]) { px.outlined(() => px.ellipse(x + s * 28, y - 12, 5, 4, '#fff3b8')); px.ellipse(x + s * 28 - 1, y - 13, 2, 1.5, WH); }
  px.outlined(() => px.rect(x - 16, y - 14, 32, 5, '#2b2f3c')); for (let i = 0; i < 8; i++) px.rect(x - 15 + i * 4, y - 13, 2, 3, '#59617a');
  px.outlined(() => px.rect(x - 15, y - 8, 30, 7, WH)); words(px, 'WOOF 1', x + 0.5, y - 7, K, { small: true, middle: true });
}

const wheelAt = (px, x, y, turn, fur = BIB) => {   // the steering wheel, seen from in front, and two paws on it
  px.outlined(() => { px.ellipse(x, y, 10, 5, '#23262f'); }); px.ellipse(x, y, 8, 3.4, '#3a4a63');
  for (const s of [-1, 1]) px.outlined(() => px.ellipse(x + s * 8, y - 2 + s * turn, 3, 2.4, fur));
};
const belt = (px, x0, y0, x1, y1) => px.line(x0, y0, x1, y1, '#c9ced8', 2);

/** The photo itself at `sec` seconds: alive (gone = how far down the road, pass = where the signs are), or as it was caught. */
export function photo(px, sec, { alive = true, end = false, gone = 0.2, pass = 0, cat = {} } = {}) {
  const shake = alive && Math.floor(sec * 12) % 3 === 0 ? 1 : 0, wind = (k) => (alive ? 0.5 + 0.5 * Math.sin(sec * 17 + k) : 0.8);
  street(px, gone);
  signsAt(px, pass, end ? 30 : 38, end);
  car(px, 39, 58 - shake, (x, y) => {
    if (end) {   // the cat has the wheel, at thirty exactly, and he is in the back
      px.outlined(() => px.ellipse(x + 11, y - 24, 9, 7, FUR)); belt(px, x + 20, y - 34, x + 5, y - 24);
      dogHead(px, x + 11, y - 36 + (alive ? Math.floor(sec * 4) % 2 : 0), { ear: [0.1, 0.1], mouth: 'pant', wag: Math.round(Math.sin(sec * 9)), look: [-1, 0], brow: 1 });
      px.outlined(() => { px.rect(x + 2, y - 29 + 3, 22, 8, '#59617a'); }); px.rect(x + 2, y - 26, 22, 1, '#7c86a2');
      px.outlined(() => px.ellipse(x - 13, y - 21, 10, 7, CAT)); wheelAt(px, x - 13, y - 22, 0, '#e8eaf2'); belt(px, x - 25, y - 34, x - 17, y - 28);
      catHead(px, x - 13, y - 33, { lid: sec % 2.4 > 2.25 ? 3 : 2, ...cat });
      return;
    }
    px.outlined(() => px.ellipse(x + 14, y - 21, 10, 7, CAT)); belt(px, x + 24, y - 32, x + 8, y - 22);
    const slap = alive && wind(1.4) > 0.86;
    catHead(px, x + 15, y - 32, { lid: slap ? 3 : 2, ...cat });
    px.outlined(() => px.ellipse(x - 13, y - 21, 11, 6, FUR));
    wheelAt(px, x - 13, y - 22, Math.round(Math.sin(sec * 8)));
    dogHead(px, x - 13, y - 36, { ear: [0.72 + 0.3 * wind(0), 0.7 + 0.32 * wind(1.4)], mouth: 'wind', wag: Math.round(Math.sin(sec * 19) * 2), brow: 1 });
  });
}

/** The same, for a moment, as a flash leaves it: a few shades of near white. */
function bleach(px, most) {
  const shades = most ? ['#d9cba6', '#efe6c8', '#fbf5df', '#fffdf4'] : ['#8d8168', '#c9b98f', '#efe3bd', '#fff8e0'];
  for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) { const c = px.get(x, y), v = parseInt(c.slice(1, 3), 16) * 0.3 + parseInt(c.slice(3, 5), 16) * 0.59 + parseInt(c.slice(5, 7), 16) * 0.11; px.set(x, y, shades[v < 50 ? 0 : v < 110 ? 1 : v < 185 ? 2 : 3]); }
}

// ---------- the letter ----------
const PHOTO = { x: 28, y: 33, w: 52 };
/** The letter it came in: what is on the paper, without its photo or the hands. */
function letter(px) {
  px.rect(0, 0, 107, 61, '#5b8f86'); for (let i = 0; i < 6; i++) px.rect(i * 21 - 4, 0, 1, 61, '#4d7f77'); px.rect(0, 20, 107, 1, '#4d7f77'); px.rect(0, 46, 107, 1, '#4d7f77');
  px.outlined(() => px.rect(9, 3, 90, 61, CREAM)); px.rect(97, 4, 2, 57, '#dfd3bd');
  px.rect(9, 3, 90, 13, BLUE); px.rect(9, 3, 90, 1, BLUE1); words(px, 'POLICE', 13, 5, WH);
  for (let i = 0; i < 15; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) px.rect(54 + i * 3, 5 + j * 4, 3, 4, WH);
  words(px, 'NOTICE OF INTENDED', 14, 18, '#4a5062', { small: true });
  words(px, 'PROSECUTION', 14, 24, RED);
  for (let i = 0; i < 4; i++) px.rect(85, 18 + i * 3, 10 - (i % 2) * 3, 1, '#9aa3ad');
  for (let i = 0; i < 9; i++) { px.rect(13, 35 + i * 3, 11 - (i * 5) % 4, 1, '#9aa3ad'); px.rect(85, 35 + i * 3, 10 - (i * 3) % 4, 1, '#9aa3ad'); }
}
/** One of her thumbs on a paper's edge at x, y: s = -1 the left one, 1 the right. */
function thumb(px, x, y, s, z = 1) {
  const p = (a, b) => [x + s * a * z, y + b * z];
  px.outlined(() => { px.poly([p(3, 6), p(14, -2), p(30, 0), p(30, 40), p(4, 40)], SKIN); px.poly([p(-7, -2), p(-4, -5), p(4, -4), p(12, -1), p(12, 9), p(2, 5), p(-5, 2)], SKIN); });
  px.poly([p(-5, -3), p(-3, -4), p(5, -3), p(11, 0), p(4, 0), p(-3, -1)], SKIN1); px.poly([p(-6, -2), p(-4, -4), p(-1, -3), p(-2, 0), p(-5, 0)], '#f0c49a'); px.line(...p(4, 6), ...p(11, 9), SKIN2);
}

// ---------- who was it? ----------
/** The dog sitting, face on: his body, under a head at cx, cy. */
function dogSit(px, cx, cy, wag = 0) {
  px.outlined(() => px.poly([[cx + 6, cy + 26], [cx + 15 + wag, cy + 17], [cx + 18 + wag, cy + 18], [cx + 12, cy + 29]], FUR));
  px.outlined(() => { px.ellipse(cx, cy + 20, 9, 11, FUR); px.ellipse(cx - 8, cy + 27, 5, 4, FUR); px.ellipse(cx + 8, cy + 27, 5, 4, FUR); });
  px.ellipse(cx, cy + 16, 5, 7, BIB);
  px.outlined(() => { px.rect(cx - 6, cy + 18, 5, 12, FUR1); px.rect(cx + 2, cy + 18, 5, 12, FUR1); }); for (const x of [-7, 1]) { px.outlined(() => px.rect(cx + x, cy + 28, 7, 3, BIB)); px.rect(cx + x + 2, cy + 29, 1, 2, BIB2); px.rect(cx + x + 4, cy + 29, 1, 2, BIB2); }
  px.rect(cx - 6, cy + 11, 13, 2, BLUE); px.rect(cx - 6, cy + 11, 13, 1, BLUE1); px.ellipse(cx, cy + 14, 1, 1, YEL);
}
/** The cat sitting, face on, one paw up and pointing left as far as point (0 to 1). */
function catSit(px, cx, cy, point = 0) {
  px.outlined(() => { px.ellipse(cx, cy + 17, 9, 11, CAT); }); px.outlined(() => px.ellipse(cx + 8, cy + 26, 6, 2, CAT));
  px.ellipse(cx, cy + 14, 4, 6, '#e8eaf2'); px.outlined(() => { px.rect(cx + 1, cy + 17, 5, 11, CAT1); if (point < 0.2) px.rect(cx - 6, cy + 17, 5, 11, CAT1); }); px.rect(cx + 1, cy + 25, 5, 3, '#e8eaf2'); if (point < 0.2) px.rect(cx - 6, cy + 25, 5, 3, '#e8eaf2');
  if (point >= 0.2) { const x = cx - 7 - point * 9, y = cy + 15 - point * 2; px.outlined(() => px.poly([[cx - 4, cy + 12], [cx - 4, cy + 18], [x, y + 3], [x, y - 2]], CAT1)); px.outlined(() => px.ellipse(x - 1, y + 0.5, 3, 2.6, '#e8eaf2')); }
}
/** The letter as it is held, small, its photo on it, w cells wide. */
function held(px, x, y) {
  px.outlined(() => px.rect(x, y, 25, 20, CREAM)); px.rect(x, y, 25, 4, BLUE); px.rect(x + 2, y + 6, 14, 2, RED); px.rect(x + 2, y + 10, 8, 1, '#9aa3ad'); px.rect(x + 2, y + 13, 7, 1, '#9aa3ad'); px.rect(x + 2, y + 16, 8, 1, '#9aa3ad');
  px.rect(x + 12, y + 9, 12, 10, SKY); px.rect(x + 13, y + 14, 10, 5, PAINT); px.rect(x + 14, y + 11, 3, 3, FUR); px.rect(x + 19, y + 11, 3, 3, CAT);
}
/** Her car keys, on the sofa, dx along it. */
function keys(px, dx, y) {
  const x = 51 + dx;
  px.outlined(() => { px.rect(x + 4, y - 2, 9, 6, '#3a4152'); px.rect(x + 13, y, 9, 2, '#e4e8ee'); px.rect(x + 17, y + 2, 1, 1, '#e4e8ee'); px.rect(x + 20, y + 2, 1, 2, '#e4e8ee'); });
  px.rect(x + 5, y - 1, 7, 1, '#6b7690'); px.rect(x + 6, y + 1, 2, 2, RED1); px.rect(x + 10, y + 1, 2, 2, '#57e36a'); px.outlined(() => px.ellipse(x + 1, y + 1, 2.4, 2.4, YEL)); px.rect(x, y, 2, 2, '#3aa39a');
}
function sofa(px, sec, at) {
  const seen = at(0.75, 1.05), knows = sec > 2.3;
  px.rect(0, 0, 107, 61, '#e9b9a0'); for (let i = 0; i < 14; i++) px.rect(i * 8 + 3, 0, 1, 46, '#dfa78b'); px.rect(0, 46, 107, 15, '#8a5a44'); px.rect(0, 45, 107, 2, '#fff0e0');
  px.outlined(() => px.rect(66, -2, 26, 13, '#fff0e0')); px.rect(68, 0, 22, 9, SKY); px.ellipse(79, 9, 9, 3, HILL); px.rect(78, 0, 1, 9, '#fff0e0');
  px.outlined(() => { px.rect(46, 20, 64, 28, '#2f8f86'); px.rect(42, 30, 8, 28, '#2f8f86'); }); px.rect(47, 21, 60, 2, '#54b5aa'); px.rect(43, 31, 6, 2, '#54b5aa'); px.outlined(() => px.rect(50, 44, 60, 14, '#3aa39a')); px.rect(50, 44, 60, 2, '#62c4b9'); px.rect(79, 21, 1, 22, '#237069');
  const guilty = knows;
  const hidden = sec > 4.1; if (hidden) keys(px, 5 * at(4.1, 4.4), 51 - 5 * at(4.1, 4.5));   // he shuffles them behind him
  dogSit(px, 65 - (sec > 4.1 && sec < 4.5 ? Math.floor(sec * 12) % 2 : 0), 20, guilty ? 0 : Math.round(Math.sin(sec * 16) * 2)); dogHead(px, 65, 20, { ear: guilty ? [0, 0] : [0.12, 0.12], mouth: hidden && sec > 4.6 ? 'smile' : seen > 0.5 ? 'gulp' : 'pant', wag: Math.round(Math.sin(sec * 9)), look: sec > 3.55 && sec < 4.05 ? [-1, 1] : seen > 0.5 && !guilty ? [-1, 0] : [guilty ? 1 : 0, guilty ? -1 : 0], brow: seen > 0.5 ? 2 : 0 });
  catSit(px, 94, 24, at(2.5, 2.8)); catHead(px, 94, 24, { lid: 2, look: [knows ? -1 : 0, 0] });
  if (sec > 2.62 && !hidden) { keys(px, 0, 38 + 13 * clamp((sec - 2.62) / 0.28) ** 2); if (sec > 2.9 && sec < 3.15) for (const [a, b] of [[-17, 0], [-15, -4], [15, 0], [13, -4]]) px.line(62 + a, 51 + b, 62 + a * 1.25, 51 + b * 1.6, WH); }
  // her, near, with the letter
  px.outlined(() => px.poly([[2, 61], [6, 45], [14, 41], [26, 41], [35, 46], [40, 61]], JUMP)); px.poly([[4, 61], [8, 47], [13, 43], [12, 61]], JUMP1); px.outlined(() => px.rect(16, 36, 8, 6, SKIN2));
  mum(px, 20, 25, { look: [seen, seen < 0.5 ? 1 : 0], mouth: knows ? 'flat' : seen > 0.5 ? 'oh' : 'flat', brow: seen > 0.5 ? 1 : 0, blink: sec > 1.7 && sec < 1.84 });
  held(px, 12, 44); for (const [x, s] of [[11, -1], [37, 1]]) { px.outlined(() => px.ellipse(x, 53, 3, 3, SKIN)); px.ellipse(x - s, 52, 1, 1, SKIN1); }
  if (sec > 2.3) px.label('Who was driving?', 60, 6);
}

// ---------- the form ----------
function paw(px, x, y, { pencil = false, right = true } = {}) {   // his paw from below, flat on the paper at x, y
  const s = right ? 1 : -1;
  px.outlined(() => { px.poly([[x - 2, y + 2], [x + 8, y - 3], [x + s * 26 + 6, y + 30], [x + s * 26 - 14, y + 34]], FUR); px.ellipse(x + 2, y, 8, 6, BIB); });
  px.poly([[x + 6, y + 6], [x + 9, y + 3], [x + s * 26 + 3, y + 30], [x + s * 26 - 3, y + 30]], FUR1); px.ellipse(x + 1, y - 1, 6, 4, BIB); for (const i of [-3, 1, 5]) px.rect(x + i, y - 5, 1, 4, BIB2);
  if (pencil) { px.outlined(() => px.poly([[x - 7, y - 3], [x - 5, y - 5], [x + 13, y - 19], [x + 16, y - 16], [x - 3, y - 1]], YEL)); px.poly([[x - 7, y - 3], [x - 4, y - 6], [x - 2, y - 2]], '#f3d6a6'); px.rect(x - 8, y - 3, 2, 2, K); px.outlined(() => px.poly([[x + 12, y - 18], [x + 15, y - 21], [x + 18, y - 18], [x + 15, y - 15]], '#f28aa0')); px.outlined(() => px.ellipse(x + 2, y - 3, 6, 3, BIB)); for (const i of [-1, 3]) px.rect(x + i, y - 5, 1, 3, BIB2); }
}
function print(px, x, y, c) { px.ellipse(x, y + 3, 5, 4, c); for (const [a, b] of [[-7, -2], [-3, -6], [3, -6], [7, -2]]) px.ellipse(x + a, y + b, 1.8, 2.4, c); }
function form(px, sec, at) {
  px.rect(0, 0, 107, 61, '#a8673c'); for (let i = 0; i < 6; i++) px.rect(0, i * 11 + 4, 107, 1, '#935631');
  px.outlined(() => px.rect(4, 2, 99, 62, CREAM)); px.rect(101, 3, 2, 60, '#dfd3bd'); px.rect(4, 2, 99, 11, BLUE); px.rect(4, 2, 99, 1, BLUE1); words(px, 'WHO WAS DRIVING?', 53.5, 4, WH, { middle: true });
  px.outlined(() => px.rect(8, 17, 91, 20, WH), '#59617a'); words(px, 'SIGN HERE', 9, 42, '#4a5062', { small: true }); px.rect(9, 57, 50, 1, '#59617a');
  const NAME = 'THE CAT', from = 0.9, each = 0.27, n = Math.max(0, Math.min(NAME.length, Math.floor((sec - from) / each) + 1)), writing = sec > 0.7 && sec < 3;
  words(px, NAME, 13, 20, '#2a3a72', { size: 2, upTo: n });
  const gone = at(4.42, 4.72);
  if (gone > 0) { px.line(10, 32, 10 + 87 * gone, 32 - 10 * gone, RED, 3); px.line(10, 31, 10 + 87 * gone, 31 - 10 * gone, RED1); }
  // the cat comes up over the side, and reads it
  const up = at(2.95, 3.3), glare = sec > 3.75 && sec < 5.85;
  if (up > 0 && sec < 6) { const x = 122 - 34 * up; px.outlined(() => px.ellipse(x + 12, 66, 18, 22, CAT)); catHead(px, x, 44 + (sec > 6.1 && sec < 6.35 ? 1 : 0), { lid: glare ? 1 : 2, look: [glare ? 0 : -1, 0], cross: glare }); }
  if (writing) { const k = Math.min(n, 6), stroke = Math.round(Math.sin(sec * 30) * 2); paw(px, 19 + k * 11 + stroke, 32 + Math.round(Math.cos(sec * 23) * 2), { pencil: true }); }
  else if (sec < 0.7) paw(px, 24, 34 + 26 * (1 - at(0, 0.6)), { pencil: true });
  if (sec >= 3 && sec < 3.9) paw(px, 86 - 30 * at(3, 3.35), 32 + 40 * at(3.05, 3.7), { pencil: true });
  // and he signs it as he can
  if (sec > 4.98) print(px, 44, 49, '#2a3a72');
  if (sec > 4.7) { const s = sec < 4.98 ? at(4.7, 4.98) : 1 - at(5.12, 5.4); if (s > 0) paw(px, 40, 47 + 30 * (1 - s), {}); }
}

// ---------- the course ----------
const DESK = '#c98a4e', DESK1 = '#e0a868', DESK2 = '#9c6230';
function specs(px, cx, cy, gap = 5) { for (const s of [-1, 1]) { px.rect(cx + s * gap - 3, cy - 3, 7, 1, K); px.rect(cx + s * gap - 3, cy + 3, 7, 1, K); px.rect(cx + s * gap - 3, cy - 3, 1, 7, K); px.rect(cx + s * gap + 3, cy - 3, 1, 7, K); } px.rect(cx - 1, cy - 1, 3, 1, K); }
function man(px, cx, cy, look) {   // somebody who would sooner be anywhere else
  const S0 = '#e8b48c', S1 = '#f6cfae', H0 = '#a8542a';
  px.outlined(() => px.poly([[cx - 13, cy + 30], [cx - 11, cy + 13], [cx + 11, cy + 13], [cx + 13, cy + 30]], '#4c6a94')); px.rect(cx - 9, cy + 14, 5, 14, '#6786b2');
  px.outlined(() => { px.ellipse(cx, cy, 9, 10, S0); px.ellipse(cx, cy + 7, 8, 5, H0); px.rect(cx - 9, cy - 9, 19, 5, H0); px.ellipse(cx, cy - 8, 8, 3, H0); }); px.ellipse(cx - 2, cy - 1, 6, 5, S1); px.ellipse(cx, cy, 6, 4, S0); px.rect(cx - 7, cy - 5, 15, 1, S0);
  for (const s of [-1, 1]) { const x = cx + s * 4; px.rect(x - 2, cy - 2, 4, 3, WH); px.rect(x - 1 + look, cy - 1, 2, 2, K); px.rect(x - 2, cy - 3, 4, 1, '#c98d66'); px.rect(x - 2, cy - 5, 5, 1, H0); } px.rect(cx - 1, cy + 2, 3, 1, '#c98d66'); px.rect(cx - 2, cy + 6, 5, 1, '#5e2a16');
}
function gran(px, cx, cy, look, sec) {   // and somebody who has brought her knitting
  const S0 = '#6b4029', S1 = '#8a5638', H0 = '#d9dbe4', H1 = '#ffffff';
  px.outlined(() => px.poly([[cx - 12, cy + 30], [cx - 10, cy + 12], [cx + 10, cy + 12], [cx + 12, cy + 30]], '#a04a8e')); px.rect(cx - 8, cy + 13, 4, 14, '#c46ab0');
  px.outlined(() => { for (const [x, y] of [[-8, -4], [-6, -9], [0, -11], [6, -9], [8, -4], [-9, 1], [9, 1]]) px.ellipse(cx + x, cy + y, 4, 4, H0); }); px.ellipse(cx - 5, cy - 10, 3, 1, H1);
  px.outlined(() => px.ellipse(cx, cy, 8, 9, S0)); px.ellipse(cx - 3, cy + 1, 3, 5, S1); px.ellipse(cx + 1, cy, 6, 8, S0);
  for (const s of [-1, 1]) { const x = cx + s * 4; px.rect(x - 2, cy - 2, 4, 4, WH); px.rect(x - 1 + look, cy - 1, 2, 3, K); px.rect(x - 2, cy - 5, 4, 1, H0); } specs(px, cx, cy, 4); px.rect(cx - 2, cy + 6, 5, 1, '#33180f');
  const k = Math.floor(sec * 6) % 2; px.outlined(() => px.rect(cx - 6, cy + 20, 12, 8, YEL)); for (let i = 0; i < 6; i++) px.rect(cx - 6 + i * 2, cy + 20 + (i % 2), 1, 8, '#d99a1c'); px.line(cx - 9, cy + 15 + k, cx + 2, cy + 21, '#c9ced8'); px.line(cx + 9, cy + 16 - k, cx - 2, cy + 21, '#c9ced8');
}
/** When each thing in "It's a hundred pounds and three points, at least. Or, they might offer you a course instead" is said, in seconds. */
const COSTS = { pounds: 0.6, points: 1.6, least: 3.0, or: 3.45 };
function price(px, sec) {   // what it costs, one thing on top of another
  px.rect(0, 0, 107, 61, '#e9b9a0'); for (let i = 0; i < 14; i++) px.rect(i * 8 + 3, 0, 1, 61, '#dfa78b');
  const hits = [COSTS.pounds, COSTS.points, COSTS.least], jolt = hits.some((s) => sec >= s && sec < s + 0.12) ? 1 : 0, n = hits.filter((s) => sec >= s).length, y = 4 + jolt;
  px.outlined(() => px.rect(6, y, 60, 60, CREAM)); px.rect(6, y, 60, 11, BLUE); px.rect(6, y, 60, 1, BLUE1); words(px, 'THE COST', 36.5, y + 2, WH, { middle: true });
  if (n > 0) words(px, '£100', 36.5, y + 15, RED, { middle: true, size: 2 }); if (n > 1) words(px, '3 POINTS', 36.5, y + 34, K, { middle: true });
  if (n > 2) { px.outlined(() => px.poly([[4, y + 45], [68, y + 43], [69, y + 54], [5, y + 56]], YEL)); words(px, 'AT LEAST', 36.5, y + 46, K, { middle: true }); }
  const y1 = 28 + n + jolt; dogSit(px, 87, y1, 0);
  dogHead(px, 87, y1, { ear: n < 1 ? [0.35, 0.35] : jolt ? [0.5, 0.5] : [0, 0], mouth: n < 1 ? 'smile' : 'gulp', look: sec > COSTS.points + 0.6 && sec < COSTS.least - 0.15 ? [0, 0] : [-1, n > 1 ? 0.5 : 0], brow: n < 1 ? 0 : 2, shut: sec > COSTS.points + 0.95 && sec < COSTS.points + 1.1 });
}
function course(px, sec, at) {
  if (sec < COSTS.or) { price(px, sec); return; }
  sec -= COSTS.or; const was = at; at = (a, b) => was(a + COSTS.or, b + COSTS.or);
  px.rect(0, 0, 107, 61, '#cfe0c4'); px.rect(0, 0, 107, 13, '#b8cfae'); px.rect(0, 13, 107, 1, '#a3bd98');
  // the board, and who is taking it
  px.outlined(() => px.rect(2, 2, 34, 33, '#8a93a6')); px.rect(4, 4, 30, 29, WH);
  px.ellipse(19, 17, 11, 11, RED); px.ellipse(19, 17, 8, 8, WH); words(px, '30', 19.5, 14, K, { middle: true });
  // the row
  const roll = sec > 1.35 && sec < 2.7;
  man(px, 49, 30, roll ? 1 : 0); gran(px, 97, 31, roll ? -1 : 0, sec);
  const lift = at(0.8, 1.05), wave = lift ? Math.round(Math.sin(sec * 15) * 2) : 0, hop = lift ? (Math.floor(sec * 5) % 2) : 0;
  px.outlined(() => { px.ellipse(73, 49 - hop, 9, 11, FUR); }); px.ellipse(73, 47 - hop, 5, 8, BIB);
  if (lift > 0) { const y = 38 - Math.round(21 * lift); px.line(81, 44, 84 + wave, y + 3, K, 7); px.line(81, 44, 84 + wave, y + 3, FUR1, 5); px.outlined(() => px.ellipse(84 + wave, y, 4, 4, BIB)); px.rect(83 + wave, y - 2, 1, 2, BIB2); px.rect(86 + wave, y - 2, 1, 2, BIB2); }
  dogHead(px, 72, 31 - hop, { ear: [0, 0], mouth: 'pant', wag: Math.round(Math.sin(sec * 11)), look: [-1, 0], brow: lift ? 1 : 0 }); specs(px, 72, 28 - hop);
  px.outlined(() => px.rect(36, 51, 74, 12, DESK)); px.rect(36, 51, 74, 2, DESK1); for (const x of [60, 85]) px.rect(x, 53, 1, 8, DESK2);
  // the cat, with a pointer
  const tap = Math.floor(sec * 4) % 2 ? 1 : 0;
  px.outlined(() => { px.ellipse(12, 65, 13, 13, CAT); }); px.ellipse(12, 62, 5, 8, '#e8eaf2'); px.rect(7, 54, 11, 2, RED);
  px.line(23, 55, 29, 34 - tap * 3, '#7a4a28', 2); px.outlined(() => px.ellipse(23, 55, 3, 2.6, '#e8eaf2'));
  catHead(px, 12, 47, { lid: sec > 2.5 && sec < 3.1 ? 4 : 2, look: [sec > 1.8 && sec < 2.5 ? 1 : 0, 0] }); specs(px, 12, 46);
  px.label('Speed awareness', 71, 6);
}

// ---------- twenty eight days, the drawer and the court ----------
function calendar(px, sec, at) {
  px.rect(0, 0, 107, 61, '#e9b9a0'); for (let i = 0; i < 14; i++) px.rect(i * 8 + 3, 0, 1, 61, '#dfa78b');
  const big = at(0, 0.25), y = 2 - 60 * (1 - big);
  px.outlined(() => px.rect(8, y + 3, 54, 52, WH)); px.rect(8, y + 3, 54, 13, RED); px.rect(8, y + 3, 54, 2, RED1); for (const x of [18, 34, 50]) px.outlined(() => px.rect(x, y, 3, 6, '#c9ced8'));
  const n = sec < 0.95 ? 0 : Math.min(28, Math.floor((sec - 0.95) / 0.036));
  words(px, '28 DAYS', 35.5, y + 8, WH, { middle: true });
  for (let i = 0; i < 28; i++) { const x = 11 + (i % 7) * 7, b = y + 18 + Math.floor(i / 7) * 9; px.rect(x, b, 6, 7, '#e8ebf0'); if (i < n) { px.rect(x, b, 6, 7, i === 27 ? RED : '#f6c5bd'); if (i < 27) { px.line(x + 1, b + 1, x + 4, b + 5, RED); px.line(x + 4, b + 1, x + 1, b + 5, RED); } } }
  if (n >= 28) { const g = at(2, 2.2); px.outlined(() => px.poly([[14, y + 23 + 30 * (1 - g)], [57, y + 21 + 30 * (1 - g)], [58, y + 42 + 30 * (1 - g)], [15, y + 44 + 30 * (1 - g)]], YEL)); if (g === 1) { words(px, 'SEND IT', 36.5, y + 25, K, { middle: true }); words(px, 'BACK', 36.5, y + 34, K, { middle: true }); } }
  const worry = n >= 14; dogSit(px, 84, 30, 0); dogHead(px, 84, 30, { ear: worry ? [0, 0] : [0.12, 0.12], mouth: worry ? 'gulp' : 'smile', look: [-1, 0], brow: worry ? 2 : 0 });
}
function drawer(px, sec, at) {
  const s = sec - 2.86, shut = at(3.75, 3.95), open = 1 - shut;
  px.rect(0, 0, 107, 61, '#e9b9a0'); for (let i = 0; i < 14; i++) px.rect(i * 8 + 3, 0, 1, 61, '#dfa78b');
  px.outlined(() => px.rect(6, 27, 66, 40, DESK)); px.rect(6, 27, 66, 2, DESK1); px.outlined(() => px.rect(10, 47, 58, 20, DESK1), DESK2); px.outlined(() => px.ellipse(39, 56, 3, 2, YEL));
  const y = 32 + 8 * open;
  if (open > 0.05) {   // what else has gone in here
    px.rect(9, 31, 60, 9, '#3a2418'); px.outlined(() => px.rect(13, 30, 12, 10, CREAM)); px.outlined(() => { px.rect(28, 32, 13, 3, BIB); for (const [a, b] of [[27, 31], [27, 35], [41, 31], [41, 35]]) px.ellipse(a, b, 2, 2, BIB); }); px.outlined(() => px.poly([[56, 28], [62, 28], [62, 38], [54, 40]], '#5a9ad8')); px.rect(56, 30, 6, 1, WH);
    const put1 = at(2.9, 3.5), ly = 8 + 24 * put1; px.outlined(() => px.rect(33, ly, 25, 18, CREAM)); px.rect(33, ly, 25, 4, BLUE); px.rect(35, ly + 7, 15, 2, RED); px.rect(35, ly + 11, 19, 1, '#9aa3ad');
  }
  px.outlined(() => px.rect(8, y, 62, 13, DESK1), DESK2); px.rect(9, y, 60, 1, '#f3c68c'); px.outlined(() => px.ellipse(39, y + 6, 3, 2, YEL));
  if (shut > 0.9 && sec < 4.2) for (const [a, b, c, e] of [[3, 30, 0, 27], [3, 38, -1, 38], [75, 30, 78, 27]]) px.line(a, b, c, e, WH, 1);
  dogSit(px, 89, 28, 0);
  const push = s < 0.7 ? at(2.9, 3.5) : 1 - at(3.95, 4.2), px0 = 78 - 12 * push, py = 16 + 18 * at(2.9, 3.5) + (shut > 0 ? 3 : 0); if (push > 0) { px.line(82, 47, px0, py + 1, K, 7); px.line(82, 47, px0, py + 1, FUR1, 5); px.outlined(() => px.ellipse(px0 - 3, py, 4, 4, BIB)); }
  dogHead(px, 89, 28, { ear: [0.05, 0.05], mouth: shut > 0.9 ? 'smile' : 'gulp', look: [sec > 4.1 ? 0 : -1, 0], shut: sec > 4.02 });
}
function court(px, sec, at) {
  const bang = sec > 5.3 && sec < 5.55;
  px.rect(0, 0, 107, 61, '#6e4a34'); for (let i = 0; i < 7; i++) { px.rect(i * 17 - 3, 0, 2, 61, '#5a3a28'); px.rect(i * 17 - 1, 0, 1, 61, '#83593e'); }
  px.outlined(() => px.rect(52, 2, 41, 11, '#e6c35c')); px.rect(52, 2, 41, 1, '#fff0b0'); words(px, 'COURT', 73, 4, K, { middle: true });
  // the judge, up there
  const S0 = '#e2ab84', jx = 28, jy = 24, lean = bang ? 1 : 0;
  px.outlined(() => px.poly([[jx - 17, 61], [jx - 13, jy + 12], [jx + 13, jy + 12], [jx + 17, 61]], '#a8232c')); px.outlined(() => { px.rect(jx - 3, jy + 10, 7, 10, WH); });
  px.outlined(() => { px.ellipse(jx, jy - 6, 11, 7, '#f3f0e6'); px.rect(jx - 12, jy - 6, 6, 20, '#f3f0e6'); px.rect(jx + 7, jy - 6, 6, 20, '#f3f0e6'); }); for (let i = 0; i < 5; i++) { px.rect(jx - 12, jy - 3 + i * 4, 6, 1, '#cfc8b4'); px.rect(jx + 7, jy - 3 + i * 4, 6, 1, '#cfc8b4'); } for (const x of [-7, -2, 3]) px.ellipse(jx + x + 2, jy - 9, 2, 1, '#cfc8b4');
  px.outlined(() => px.ellipse(jx, jy + 2, 7, 9, S0)); px.rect(jx - 6, jy - 7, 13, 3, '#f3f0e6');
  for (const s of [-1, 1]) { const x = jx + s * 3; px.rect(x - 1, jy - 1, 4, 3, WH); px.rect(x + 1, jy, 2, 2, K); px.line(x - 2 * s, jy - 2 - (s < 0 ? 1 : 0), x + 2 * s, jy - 4, K); } px.rect(jx + 1, jy + 3, 2, 2, '#c98d66'); px.rect(jx - 2, jy + 8, 6, 1, '#6a2230');
  px.outlined(() => px.rect(-2, 41, 58, 22, '#8a5a34')); px.rect(-2, 41, 58, 2, '#b98048');
  const g = sec < 5.3 ? 1 : bang ? 0 : 0.4, hx = 44, hy = 37 - g * 13; px.line(33, 36 - g * 2, hx, hy, '#5a3218', 2); px.outlined(() => px.rect(hx - 3, hy - 4, 9, 7, '#c98a4e')); px.rect(hx - 3, hy - 4, 9, 2, '#e8b278'); px.outlined(() => px.ellipse(32, 37 - g * 2, 3, 3, S0)); px.outlined(() => px.rect(39, 40, 13, 2, '#5a3218'));
  if (bang) for (const [a, b, c, e] of [[54, 34, 58, 30], [56, 39, 60, 39], [50, 31, 52, 27]]) px.line(a, b, c, e, WH);
  // and who is in the dock
  const down = Math.round(13 * at(5.75, 6.7));   // and down he goes, until there is only his eyes
  dogHead(px, 85, 33 + lean + down, { ear: [0, 0], mouth: 'sad', look: [-1, -1], brow: 2 }); px.outlined(() => { px.ellipse(77, 45 + down * 0.15, 4, 3, BIB); px.ellipse(93, 45 + down * 0.15, 4, 3, BIB); });
  px.outlined(() => px.rect(65, 47, 44, 16, '#a86c3e')); px.rect(65, 47, 44, 2, '#cf9258'); for (let i = 0; i < 5; i++) px.rect(69 + i * 9, 51, 2, 10, '#7a4a28');
}

// ---------- so: send it, and home again ----------
function envelope(px, x, y, w, h, full) {
  px.outlined(() => px.rect(x, y, w, h, CREAM)); px.rect(x, y + h - 1, w, 1, '#dfd3bd');
  if (full) { words(px, 'POLICE', x + 4, y + 4, BLUE, { small: true }); px.rect(x + 4, y + 11, 18, 1, '#9aa3ad'); px.rect(x + 4, y + 13, 13, 1, '#9aa3ad'); px.outlined(() => px.rect(x + w - 10, y + 2, 7, 8, '#7a4bb0')); px.rect(x + w - 8, y + 4, 3, 4, '#e6d8ff'); }
}
function postbox(px, sec, at) {
  if (sec < 1.2) {   // the box on the corner, and him, with the letter in his teeth
    const hop = Math.round(Math.abs(Math.sin(sec * 7)) * 5), x = 30 + 14 * at(0, 1);
    px.rect(0, 0, 107, 61, SKY); px.rect(0, 14, 107, 20, SKY2); px.ellipse(18, 8, 9, 2, WH); px.ellipse(24, 6, 5, 3, WH); px.ellipse(20, 40, 36, 12, HILL2); px.ellipse(86, 42, 40, 12, HILL); px.rect(0, 44, 107, 17, '#b9bdc8'); px.rect(0, 44, 107, 1, '#e4e8ee'); for (let i = 0; i < 6; i++) px.rect(i * 20 + 6, 45, 1, 16, '#a2a7b5');
    px.outlined(() => { px.rect(68, 10, 28, 46, RED); px.rect(65, 5, 34, 6, RED); px.ellipse(82, 5, 14, 3, RED); px.rect(66, 53, 32, 6, '#23262f'); }); px.rect(70, 12, 3, 41, RED1); px.rect(92, 12, 3, 41, RED2); px.rect(66, 9, 32, 1, RED2);
    px.outlined(() => px.rect(74, 15, 16, 3, '#14171f')); px.outlined(() => px.rect(76, 24, 12, 12, CREAM), RED2); for (let i = 0; i < 4; i++) px.rect(78, 26 + i * 2, 8, 1, '#9aa3ad'); words(px, 'POST', 82.5, 41, YEL, { small: true, middle: true });
    dogSit(px, x, 27 - hop, 1); dogHead(px, x, 27 - hop, { ear: [0.1 + hop * 0.1, 0.1 + hop * 0.1], mouth: 'smile', look: [1, -1], brow: 1 }); envelope(px, x - 8, 32 - hop, 24, 13, false); px.line(x - 8, 32 - hop, x + 4, 38 - hop, '#c9bda6'); px.line(x + 4, 38 - hop, x + 15, 32 - hop, '#c9bda6'); px.rect(x - 1, 31 - hop, 5, 2, BIB);
    px.label('Within 28 days', 40, 8);
    return;
  }
  // and from inside it: the slot, the day outside, and his face at it
  const push = at(1.3, 1.75), fall = clamp((sec - 1.9) / 0.4), peer = at(2.35, 2.55);
  px.rect(0, 0, 107, 61, '#3a0f14'); for (let i = 0; i < 9; i++) px.rect(i * 13 - 3, 0, 1, 61, '#2c0a0f'); px.poly([[14, 44], [93, 44], [107, 61], [0, 61]], '#54191e');
  px.outlined(() => px.rect(11, 5, 85, 27, '#8e1c22')); px.rect(11, 5, 85, 2, '#c22c30');
  const X = 14, Y = 8, W2 = 79, H2 = 21, out = picture((_, p) => {
    p.rect(0, 0, 107, 61, SKY); p.rect(0, 20, 107, 41, SKY2); p.ellipse(20, 34, 30, 9, HILL2); p.ellipse(90, 34, 32, 10, HILL); p.ellipse(88, 14, 7, 2, WH);
    dogHead(p, 53, 19 - peer, { ear: [0.12, 0.12], mouth: peer ? 'pant' : 'smile', wag: Math.round(Math.sin(sec * 9)), look: [0, 1], brow: peer ? 1 : 0 });
  });
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) px.set(X + x, Y + y, out[(y + 8) * 107 + x + 14]);
  px.rect(X, Y, W2, 1, K); px.rect(X, Y, 1, H2, K); px.rect(X + W2 - 1, Y, 1, H2, K); px.rect(X, Y + H2, W2, 1, K);
  envelope(px, 4, 53, 34, 14); envelope(px, 70, 54, 34, 12); envelope(px, 34, 57, 36, 10);
  const y = fall > 0 ? 26 + 13 * fall * fall : 26; envelope(px, 31, y, 45, fall > 0 ? 17 : 2 + 15 * push, push === 1); if (fall === 0) px.rect(30, 26, 47, 1, '#5a1015');
}
function home(px, sec, at) {
  const note = at(4.35, 4.55);
  photo(px, Math.min(sec, 4.2), { alive: sec < 4.2, end: true, cat: sec > 5.85 ? { lid: 4 } : sec > 5.3 ? { lid: 1, look: [1, 0] } : {}, gone: sec < 4.2 ? 0.2 + (sec - 4.2) * 1.5 + 9 : 0.2, pass: sec < 4.2 ? Math.min(0, -1 + clamp((sec - 3.55) / 0.65)) || -0.001 : 0 });
  if (sec >= 4.2 && sec < 4.3) bleach(px, true); else if (sec >= 4.3 && sec < 4.4) bleach(px, false);
  if (sec >= 4.2) { px.rect(0, 0, 107, 2, WH); px.rect(0, 59, 107, 2, WH); px.rect(0, 0, 2, 61, WH); px.rect(105, 0, 2, 61, WH); }
  if (note > 0) { const y = 38 + 26 * (1 - note); px.outlined(() => px.poly([[6, y + 1], [77, y - 1], [78, y + 20], [7, y + 22]], YEL)); px.poly([[6, y + 1], [77, y - 1], [77, y], [6, y + 2]], '#fff0b0'); words(px, 'SEND IT BACK', 42, y + 3, K, { middle: true }); words(px, 'IN 28 DAYS', 42, y + 12, RED2, { middle: true }); }
}

export function draw(scene, t, px) {
  const sec = px.seconds, at = (a, b) => { const k = clamp((sec - a) / (b - a)); return k * k * (3 - 2 * k); };

  if (scene === 0) {
    // the letter, in her two hands; in close to its photo; the photo comes alive, down the road; and is caught
    const near = at(0.95, 1.7), z = 1 + near * (107 / PHOTO.w - 1), shake = near ? 0 : [0, 0, 1, 1, 0, 0, -1, -1][Math.floor(sec * 12) % 8];
    const cx = near * PHOTO.x, cy = near * PHOTO.y;
    if (near < 1) {
      put(px, picture((_, p) => letter(p)), -cx * z + shake, -cy * z, 107 * z);
      const a = (PHOTO.x - cx) * z + shake, b = (PHOTO.y - cy) * z, w = PHOTO.w * z;
      px.rect(a - 2.5 * z, b - 2.5 * z, w + 5 * z, 61, K); px.rect(a - 1.6 * z, b - 1.6 * z, w + 3.2 * z, 61, WH);
      put(px, picture((_, p) => photo(p, 0, { alive: false })), a, b, w);
      if (near < 0.25) { px.ellipse(a + 91.5 / 107 * w, b + 6 * z, 3.6 * z, 3.4 * z, WH); words(px, '30', a + 91.5 / 107 * w + 0.5, b + 3.6 * z, K, { small: true, middle: true }); }
      if (near < 0.7) for (const s of [-1, 1]) thumb(px, ((s < 0 ? 11 : 97) - cx) * z + shake, (44 - cy) * z, s, z);
      return;
    }
    const CLICK = 3.55, caught = sec >= CLICK;
    // caught: nobody moves, but the cat, who looks round at him and shuts her eyes
    photo(px, caught ? CLICK : sec, { cat: sec > 5.3 ? { lid: 4 } : sec > 4.75 ? { lid: 1, look: [-1, 0] } : {}, alive: !caught, gone: caught ? 0.2 : 0.2 + (sec - CLICK) * 2.6 + 9, pass: caught ? 0 : sec < 2.3 ? clamp((sec - 1.7) / 0.5) || 0.001 : Math.min(0, -1 + clamp((sec - 3.2) / (CLICK - 3.2))) || -0.001 });
    if (caught && sec < CLICK + 0.09) bleach(px, true); else if (caught && sec < CLICK + 0.2) bleach(px, false);
    if (caught) { px.rect(0, 0, 107, 2, WH); px.rect(0, 59, 107, 2, WH); px.rect(0, 0, 2, 61, WH); px.rect(105, 0, 2, 61, WH); }
    return;
  }
  if (scene === 1) { sofa(px, sec, at); return; }
  if (scene === 2) { form(px, sec, at); return; }
  if (scene === 3) { course(px, sec, at); return; }
  if (scene === 4) { if (sec < 2.86) calendar(px, sec, at); else if (sec < 4.42) drawer(px, sec, at); else court(px, sec, at); return; }
  if (sec < 3.2) postbox(px, sec, at); else home(px, sec, at);
}
