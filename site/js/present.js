// A reel sent to somebody by name comes wrapped, with their name on its tag: `/r/<id>#for=Sue`. Play takes the paper off. The
// name is in the link alone, after the "#", which no browser sends to a service, so it goes from the one who sent it to the
// one who opens it and nowhere else. DOM-free, so test/ draws it.
import { H, W } from '../../src/kit.js';
import { REELIE_W, rowOf, stand } from './making.js';

/** The most letters a tag has room for, and how long it takes to open, in seconds. */
export const NAME_MOST = 24, OPENS_S = 1.4;

/** `text` as a name in lights: letters of any language, what stands inside a name or between two, and a number or two (Year 6), never enough of them for a telephone's; '' for none. */
export const nameFor = (text) => String(text ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '’&,-]+/gu, ' ').replace(/\p{N}[\p{N} -]{2,}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, NAME_MOST).trim();

/** Whose name is in the link that opened a reel (`hash`, location.hash), or ''. */
export const nameIn = (hash) => nameFor(new URLSearchParams(String(hash).replace(/^#/, '')).get('for'));

/** The link to the reel at `url` for somebody called `name`: the reel's own where there is no name. */
export const linkFor = (url, name) => (nameFor(name) ? `${url}#for=${encodeURIComponent(nameFor(name)).replace(/%20/g, '+')}` : url);

const PAPER = '#2b9c8f', FLECK = '#3fb8a9', DARK = '#1d6f66', RED = '#d2413f', DEEP = '#97282b', PINK = '#ec7a70', CARD = '#fdf6e3', INK = '#141b2d', EDGE = '#c9b98f';
/** Where the two ribbons cross, and how wide they are. */
const CROSS = [160, 92], BAND = 18;

const BOW = [
  '...rrrr.........rrrr...',
  '..rPPrrr.......rrrPPr..',
  '.rPrrrrrr.....rrrrrrPr.',
  '.rPrrddrrr...rrrddrrPr.',
  'rrrrd..drrr.rrrd..drrrr',
  'rrrrd...drrrrrd...drrrr',
  'rrrrrd...rPPrr...drrrrr',
  '.rrrrrddrrPrrrrddrrrrr.',
  '..drrrrrrrrrrrrrrrrrd..',
  '....ddddrrrrrrrdddd....',
  '......rrrdrrrdrrr......',
  '....rrrrd..d..drrrr....',
  '...rrrrd.......drrrr...',
  '..rrrrd.........drrrr..',
  '..rrd.............drr..',
  '..d.................d..'
];
const BOW_COLOURS = { r: RED, d: DEEP, P: PINK };

/** One side of the paper, from `x0` to `x1` of the picture, `gone` pixels off to its own side. */
function side(px, x0, x1, gone) {
  const at = x0 + gone, wide = x1 - x0;
  px.rect(PAPER, at, 0, wide, H);
  // stars, in rows that stand between each other's
  for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) {
    const x = 12 + i * 40 - (j % 2) * 20, y = 8 + j * 24;
    if (x - 4 < x0 || x + 5 > x1) continue;
    px.rect(FLECK, x + gone - 1, y - 3, 3, 9); px.rect(FLECK, x + gone - 4, y, 9, 3);
  }
  px.rect(DARK, at, H - 3, wide, 3);
}

/** Draws a reel wrapped for somebody called `name`, `open` (0 to 1) of the way to unwrapped, onto pixel kit `px`, over whatever is there. */
export function paintPresent(px, { name = '', open = 0 }) {
  const { EASE, clamp } = px, [cx, cy] = CROSS, slip = EASE.in(clamp(open / 0.45, 0, 1)), part = EASE.in(clamp((open - 0.3) / 0.7, 0, 1));
  const away = Math.round(part * (W / 2 + 8));
  side(px, 0, cx, -away); side(px, cx, W, away);
  if (part > 0 && part < 1) { px.rect(CARD, cx - away - 2, 0, 2, H); px.rect(CARD, cx + away, 0, 2, H); }
  // the ribbon falls off first, the bow with it
  const drop = Math.round(slip * (H + 60));
  if (drop < H + 60) {
    px.rect(DEEP, cx - BAND / 2 - 2, drop, BAND + 4, H); px.rect(RED, cx - BAND / 2, drop, BAND, H); px.rect(PINK, cx - BAND / 2 + 3, drop, 2, H);
    px.rect(DEEP, 0, cy - BAND / 2 - 2 + drop, W, BAND + 4); px.rect(RED, 0, cy - BAND / 2 + drop, W, BAND); px.rect(PINK, 0, cy - BAND / 2 + 3 + drop, W, 2);
    px.sprite(BOW, cx - Math.round(BOW[0].length * 3 / 2), cy - 27 + drop, 3, false, BOW_COLOURS);
  }
  if (name) tag(px, name, drop);
}

/** The tag, on a string from the bow, and who it is for. */
function tag(px, name, drop) {
  let size = 30;
  while (size > 14 && px.textW(name, size) > 190) size -= 2;
  const w = Math.max(92, px.textW(name, size) + 44), h = size + 28, x = Math.round((W - w) / 2), y = 6 + drop;
  px.rect(INK, x - 2, y + 2, w + 4, h - 4); px.rect(INK, x + 2, y - 2, w - 4, h + 4); px.rect(INK, x, y, w, h);
  px.rect(CARD, x, y + 2, w, h - 4); px.rect(CARD, x + 2, y, w - 4, h); px.rect(EDGE, x + 2, y + h - 3, w - 4, 3);
  px.text('For', W / 2, y + 3, 14, DEEP, 'center');
  px.text(name, W / 2, y + 15, size, INK, 'center');
}

const VELVET = '#a3282d', FOLD = '#7f1d24', LIT = '#c23b3c', GOLD = '#ffcc4d', NIGHT = '#0b1220';
/** Where whoever was in the reel stands, in front of the curtain. */
const BOARDS = 168;

/** Draws a reel about to begin for somebody called `name`, at a theatre: the curtain down, its cast (castOf, bow.js) in front of it under their name, `open` (0 to 1) of the way to begun. */
export function paintShow(px, { name = '', open = 0, cast = [], t = 0, still = false }) {
  const { EASE, clamp, lerp } = px, up = EASE.in(clamp(open / 0.4, 0, 1)), part = EASE.in(clamp((open - 0.25) / 0.75, 0, 1)), away = Math.round(part * (W / 2 + 6));
  for (const [x0, dir] of [[0, -1], [W / 2, 1]]) {
    const at = x0 + dir * away;
    px.rect(VELVET, at, 0, W / 2, H);
    for (let i = 0; i < 10; i++) { px.rect(FOLD, at + i * 16, 0, 4, H); px.rect(LIT, at + i * 16 + 9, 0, 2, H); }
    px.rect(GOLD, at, H - 14, W / 2, 2); px.rect(FOLD, at, H - 12, W / 2, 12);
  }
  // who was in it, waiting to begin, each going off with their side of the curtain
  const { row, wide } = rowOf(cast, 268);
  let along = Math.round((W - wide) / 2);
  const gone = Math.round(part * (W / 2 + 60)), off = (x) => (x < W / 2 ? -gone : gone), hop = (i) => (still || open ? 0 : Math.max(0, Math.round(2 * Math.sin(t * 2.2 + i * 1.7))));
  px.rect(NIGHT, 0, BOARDS + Math.round(part * 20), W, H - BOARDS); px.rect(GOLD, 0, BOARDS + Math.round(part * 20), W, 2);
  stand(px, along + off(along), BOARDS, t, { still });
  along += REELIE_W + 6;
  row.forEach((thing, i) => { px.sprite(thing.rows, along + off(along), BOARDS - thing.rows.length * 2 - hop(i), 2, false, thing.colours); along += thing.w + 6; });
  // the pelmet over it, and their name in lights
  const lift = -Math.round(lerp(0, 90, up));
  if (name) lights(px, name, lift, still ? 0 : Math.floor(t * 2));
  if (part < 1) {
    px.rect(FOLD, 0, lift, W, 12); px.rect(VELVET, 0, lift, W, 9);
    for (let i = 0; i < 10; i++) { px.rect(VELVET, i * 32 + 2, 9 + lift, 28, 5); px.rect(VELVET, i * 32 + 6, 14 + lift, 20, 3); px.rect(GOLD, i * 32 + 2, 12 + lift, 4, 2); px.rect(GOLD, i * 32 + 26, 12 + lift, 4, 2); px.rect(GOLD, i * 32 + 6, 16 + lift, 20, 2); }
  }
}

/** A name in lights, hung from the pelmet, `lift` pixels up, every other bulb lit by turns (`beat`). */
function lights(px, name, lift, beat) {
  let size = 34;
  while (size > 14 && px.textW(name, size) > 220) size -= 2;
  const w = 8 * Math.ceil((Math.max(88, px.textW(name, size) + 40)) / 8), h = 8 * Math.ceil((size + 22) / 8), x = Math.round((W - w) / 2), y = 20 + lift;
  for (const at of [x + 14, x + w - 16]) px.rect(GOLD, at, 10 + lift, 2, y - 10 - lift);
  px.rect(INK, x - 2, y - 2, w + 4, h + 4); px.rect(NIGHT, x, y, w, h);
  let i = 0;
  const bulb = (bx, by) => px.rect((i++ + beat) % 2 ? GOLD : '#8a6a24', bx, by, 3, 3);
  for (let bx = x + 2; bx < x + w - 4; bx += 8) bulb(bx, y + 2);
  for (let by = y + 10; by < y + h - 4; by += 8) bulb(x + w - 6, by);
  for (let bx = x + w - 6; bx > x; bx -= 8) bulb(bx, y + h - 5);
  for (let by = y + h - 13; by > y + 4; by -= 8) bulb(x + 2, by);
  px.text('For', W / 2, y + 5, 14, CARD, 'center');
  px.text(name, W / 2, y + 15, size, GOLD, 'center');
}
