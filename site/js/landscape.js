// The pixel landscapes behind the site's bands of sky and night, and Reelie who lives in them.
// Pure drawing with the player's own pixel kit: given a kit, a size and a time, each scene paints
// itself. scenery.js puts them on the page; scripts/site-art.mjs draws the share picture.
import { SPRITES } from './sprites.js';
import { rand } from '../../src/kit.js';
import { seats } from './seats.js';

const NIGHT = '#0b1220', STAR = '#fdf6e3', FAINT = '#8fa3c4', GOLD = '#ffcc4d', INK = '#1a1a1a', PAPER = '#faf3e1';
/** The morning's sky, plain behind the words: the same as --sky in site.css, which stands behind it until it is drawn. */
export const SKY = '#8bcff5';
const CLOUD = '#ffffff', CLOUD_FOOT = '#dcedf8', SUN = '#ffd84d', SUN_MIDDLE = '#fff2a8';
/** The hills and the cottage on them, by night and on a morning. */
const HILLS = {
  night: { far: '#25385f', mid: '#17294a', near: '#0d1930', house: { wall: '#17294a', roof: '#17294a', chimney: '#17294a', window: GOLD, glint: '#ffe08a', smoke: '#3d5378' } },
  day: { far: '#9cd58a', mid: '#6cbb62', near: '#4a9a4a', house: { wall: '#faf3e1', roof: '#c4543c', chimney: '#8f3b2b', window: '#2c4c84', glint: '#5b84c4', smoke: '#ffffff' } }
};

/** A band of sky from y0 to y1 through `stops` ([[0 to 1, '#rrggbb'], ...]), each colour dithered into the next. */
function sky(px, w, y0, y1, stops) {
  for (let y = y0; y < y1; y += 2) {
    const p = (y - y0) / (y1 - y0);
    let i = 0;
    while (i < stops.length - 2 && p >= stops[i + 1][0]) i++;
    const [from, colour] = stops[i], [to, next] = stops[i + 1];
    px.rect(colour, 0, y, w, 2);
    px.dither(next, 0, y, w, 2, Math.round(Math.max(0, Math.min(1, (p - from) / (to - from))) * 8) / 8);
  }
}

/**
 * Stars over w x h, thicker towards the top, each twinkling in its own time. None is drawn
 * inside `quiet` (a list of [x, y, w, h]): words are easier to read on a plain background.
 * None is on its top two rows, so neither a star nor its twinkle touches what lies above the
 * sky (on a page's paper, a star on the first row reads as a drip of it).
 */
/** Whether a run of pixels, `run` wide from x, y, lies where words sit. */
const amongWords = (quiet, x, y, run = 1) => quiet.some(([qx, qy, qw, qh]) => x + run > qx && x < qx + qw && y >= qy && y < qy + qh);

/**
 * `quiet`, with any zone that comes nearer the top of the sky than the room kept round it (where
 * stars begin, two rows down) reaching up to the top: the sky over it is too thin to be sky. At
 * the top of the home page, under the bar, the stars in such a strip, thickest there, stood in a
 * row along the bar's foot, the only ones over the words (round 149, Maureen, with Chrome's
 * letters at Very large). Not where a sky goes on from the one above it, as the foot's does.
 */
const nearer = ([x, y, w, h]) => [x + ROOM - CLEAR, y + ROOM - CLEAR, w - 2 * (ROOM - CLEAR), h - 2 * (ROOM - CLEAR)];
const plainUnderTheTop = (quiet) => quiet.map(([qx, qy, qw, qh]) => (qy > 2 && qy - 2 < ROOM ? [qx, 0, qw, qy + qh] : [qx, qy, qw, qh]));

function stars(px, w, h, t, seed, quiet = [], y0 = 0) {
  const n = Math.round((w * h) / 520);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rand(seed + i * 1.37) * w), y = y0 + 2 + Math.floor(rand(seed + i * 2.71 + 5) ** 1.5 * (h - 2));
    const beat = Math.floor(t * 1.2 + rand(i + 0.5) * 9) % 9;
    if (beat === 0 || amongWords(quiet, x, y)) continue;
    px.rect(i % 4 ? STAR : FAINT, x, y, 1, 1);
    if (i % 19 === 0 && beat > 4) { px.rect(STAR, x - 1, y, 3, 1); px.rect(STAR, x, y - 1, 1, 3); }
  }
}

/** A crescent moon, r pixels across its half. */
function moon(px, cx, cy, r = 11) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r && (x - r * 0.55) ** 2 + (y + r * 0.3) ** 2 > r * r * 0.7) px.rect(STAR, cx + x, cy + y, 1, 1);
    }
  }
}

/** The top of a rolling ridge at every x: between base - amp and base. A different seed gives a different ridge. */
function ridge(w, base, amp, seed, period = 420) {
  const waves = [0, 1, 2, 3].map((i) => [1 + i * 2 + Math.floor(rand(seed * 7 + i) * 2), rand(seed * 13 + i) * 2 * Math.PI, 1 / (i + 1)]);
  const total = waves.reduce((sum, [, , a]) => sum + a, 0);
  return Array.from({ length: w }, (_, x) => {
    const u = (x / period) * 2 * Math.PI;
    return Math.round(base - amp * (0.5 + 0.5 * waves.reduce((sum, [f, phase, a]) => sum + a * Math.sin(f * u + phase), 0) / total));
  });
}

/** Fills everything under a ridge's tops, down to h. */
function ground(px, tops, colour, h) {
  let from = 0;
  for (let x = 1; x <= tops.length; x++) {
    if (x === tops.length || tops[x] !== tops[from]) { px.rect(colour, from, tops[from], x - from, h - tops[from]); from = x; }
  }
}

const PINE = ['..k..', '..k..', '.kkk.', '.kkk.', 'kkkkk', '.kkk.', 'kkkkk', 'kkkkk', '..k..'];

/** Pine trees standing along a ridge, here and there. */
function pines(px, tops, colour, seed, every = 23) {
  for (let i = 0, x = 6; x < tops.length - 6; i++, x += every + Math.floor(rand(seed + i) * every)) {
    if (rand(seed * 3 + i) < 0.35) continue;
    px.sprite(PINE, x - 2, tops[x] - 8, 1, false, { k: colour });
    if (rand(seed * 5 + i) > 0.5) px.sprite(PINE, x + 4, tops[Math.min(tops.length - 1, x + 6)] - 7, 1, false, { k: colour });
  }
}

/**
 * A cottage, its walls, roof and chimney in `house`'s colours (at night all one, with its windows lit), and smoke
 * from its chimney that is gone before it comes within CLEAR of the words (`quiet`).
 */
function cottage(px, x, y, t, house, still, quiet = []) {
  px.rect(house.wall, x, y - 9, 14, 9);
  px.rect(house.chimney, x + 10, y - 17, 2, 5);
  for (let i = 0; i < 6; i++) px.rect(house.roof, x - 1 + i, y - 10 - i, 16 - 2 * i, 1);
  px.rect(house.window, x + 3, y - 6, 3, 3);
  px.rect(house.glint, x + 3, y - 6, 1, 1);
  px.rect(house.window, x + 9, y - 6, 2, 3);
  if (still) return;
  for (let k = 0; k < 3; k++) {
    const age = (t * 0.35 + k / 3) % 1;
    const sx = x + 10 + Math.round(Math.sin(age * 5 + k) * 2 + age * 3), sy = y - 19 - Math.round(age * 12);
    if (!amongWords(quiet, sx, sy + ROOM - CLEAR, 2)) px.rect(house.smoke, sx, sy, 2, 2);
  }
}

/** Whether all of the rectangle x, y, w, h lies clear of the words (`quiet`). */
const clearOf = (quiet, x, y, w, h) => Array.from({ length: h }, (_, k) => y + k).every((row) => !amongWords(quiet, x, row, w));

/**
 * The morning's clouds, still, in a sky w wide from `top` to `bottom`: each where all of it stands clear of the words
 * (`quiet`), and none on the sky's top two rows, as no star is. Not drifting: one going behind the words would vanish.
 * Over the screen's edge, at least half of it shows: a sliver looked like a speck of dust. And none touches another.
 */
function clouds(px, w, top, bottom, seed, quiet = []) {
  const most = Math.max(1, Math.round(w / 60)), taken = [...quiet];
  for (let i = 0, drawn = 0; i < 200 && drawn < most; i++) {
    const cw = 12 + Math.floor(rand(seed + i * 3.1) * 14), x = Math.floor(rand(seed + i * 1.7) * (w + cw)) - cw;
    const y = top + 3 + Math.floor(rand(seed + i * 2.3 + 1) * Math.max(1, bottom - top - 9));
    if (Math.min(w, x + cw) - Math.max(0, x) < cw / 2 || !clearOf(taken, x - 1, y - 2, cw + 2, 8)) continue;
    taken.push([x - 4, y - 4, cw + 8, 12]);
    px.rect(CLOUD, x, y + 2, cw, 3);
    px.rect(CLOUD, x + 2, y, Math.floor(cw * 0.55), 3);
    px.rect(CLOUD, x + Math.floor(cw * 0.45), y - 1, Math.floor(cw * 0.35), 3);
    px.rect(CLOUD_FOOT, x, y + 4, cw, 1);
    drawn++;
  }
}

const SHEEP = ['...www.ww..', '..wwwwwwww.', 'kk.wwwwwwww', 'kkkwwwwwwww', '.kkwwwwwwww', '..wwwwwwww.', '...k.k.k.k.', '...k.k.k.k.'];
const EATS = ['...www.ww..', '..wwwwwwww.', '..wwwwwwwww', '..wwwwwwwww', '.kwwwwwwwww', 'kkkwwwwwww.', 'kk.k.k.k.k.', '...k.k.k.k.'];
/** Three sheep on the near hill, two of them eating it. */
function flock(px, near, front, w) {
  for (const [part, dy, rows, flip] of w < 240 ? [[0.1, 4, EATS, false], [0.24, 8, SHEEP, true]] : [[0.075, 5, EATS, false], [0.125, 9, SHEEP, true], [0.16, 3, EATS, true]]) {
    const x = Math.round(w * part);
    px.sprite(rows, x, Math.min(near[x + 5] + dy, front[x + 5] - 1) - 7, 1, flip, { w: '#ffffff', k: '#2b2f3a' });
  }
}

/** The morning sun, near the top right of a sky w wide, where it stands clear of the words (`quiet`); else none. */
function sun(px, w, quiet = []) {
  const r = 6, cx = w - Math.max(r + 8, Math.round(w * 0.12)), cy = r + 6;
  if (cx - r < 0 || !clearOf(quiet, cx - r - 1, cy - r - 1, 2 * r + 3, 2 * r + 3)) return;
  for (let y = -r; y <= r; y++) {
    const half = Math.round(Math.sqrt(r * r - y * y));
    px.rect(SUN, cx - half, cy + y, half * 2 + 1, 1);
  }
  for (let y = -3; y <= 2; y++) {
    const half = Math.round(Math.sqrt(9 - (y + 0.5) ** 2));
    px.rect(SUN_MIDDLE, cx - 1 - half, cy - 1 + y, half * 2, 1);
  }
}

/** How big Reelie is, in a scene's pixels. */
export const REELIE = { w: SPRITES.reelie.rows[0].length, h: SPRITES.reelie.rows.length };

/** Which way Reelie's eyes turn for something at (px, py), seen from its face at (cx, cy): -1, 0 or 1 across and down. */
export const lookAt = (cx, cy, px, py) => [px - cx, py - cy].map((d) => (Math.abs(d) < 10 ? 0 : Math.sign(d)));

/**
 * How far in from the left Reelie stands in a scene `w` wide: `part` of the way across, but on a computer clear of the key that stands
 * in the window's bottom corner (Suggest a change, 212 of the page's pixels wide), which it stood behind (23 Dec 2026). A phone's
 * screen has no room beside that key, and never stops at a scene's foot with it there as it opens.
 */
const CORNER = 58;
export const clearOfCorner = (w, part) => Math.max(w < 240 ? 12 : CORNER, w * part);

/**
 * How far down a scene `h` deep Reelie's top row is on the home page's hills, where the ground is `usual` and the window ends at `fold` (null: nobody knows, or
 * a phone's, which comes and goes with its bars). Never cut in two by that: where there is room for all of it between the words (`foot`, their last row) and the
 * window's edge, it stands there, on a knoll; where there is not, it is whole under the edge, for whoever goes on down (24 Dec 2026).
 */
export function wholeAt(usual, { fold = null, foot = 0, h }) {
  if (fold === null || usual + REELIE.h <= fold) return usual;
  const up = Math.floor(fold) - 1 - REELIE.h;
  if (up >= foot + 2) return up;
  return usual >= fold ? usual : Math.min(Math.ceil(fold), h - REELIE.h);
}

/** How far off the ground Reelie is `s` seconds after it is pressed: one hop, of about half a second. */
export const hopHeight = (s) => (s >= 0 && s < 0.5 ? Math.round(7 * Math.sin((Math.PI * s) / 0.5)) : 0);

/** What Reelie says when it is pressed: something new each time, and short enough for a phone. */
export const SAYINGS = ['Hello!', 'Tea?', 'Press Play!', 'Oi oi.', 'Ooh.', 'You rang?', 'Again!', 'Mind out.'];

/**
 * Reelie, the film reel, bobbing gently. With `asleep`, eyes shut and a few Zs, which fade
 * out before they reach any words (`quiet`). `look` ([across, down], each -1, 0 or 1) turns
 * its eyes, and `hop` lifts it that many pixels off the ground.
 */
export function reelie(px, x, y, t, { asleep = false, still = false, quiet = [], look = null, hop = 0 } = {}) {
  const bob = still || asleep ? 0 : Math.round(Math.sin(t * 2.2) * 1), cx = x + 13, cy = y + 13 + bob - hop;
  px.sprite(SPRITES.reelie.rows, x, y + bob - hop, 1, false, SPRITES.reelie.colours);
  if (look && !asleep && (look[0] || look[1])) {
    // its eyes are two pixels tall, three either side of the middle: paint them out, and in again where it is looking
    px.rect(GOLD, cx - 3, cy - 2, 1, 2); px.rect(GOLD, cx + 3, cy - 2, 1, 2);
    px.rect(INK, cx - 3 + look[0], cy - 2 + look[1], 1, 2); px.rect(INK, cx + 3 + look[0], cy - 2 + look[1], 1, 2);
  }
  if (asleep || (!still && t % 4.1 > 3.95)) {
    px.rect(GOLD, cx - 3, cy - 2, 1, 2); px.rect(GOLD, cx + 3, cy - 2, 1, 2);
    px.rect(INK, cx - 4, cy - 1, 3, 1); px.rect(INK, cx + 2, cy - 1, 3, 1);
  }
  if (asleep) {
    px.rect(GOLD, cx - 2, cy + 2, 5, 2); px.rect(INK, cx - 1, cy + 3, 2, 1);
    for (let k = 0; k < 3; k++) {
      const age = still ? k / 3 : (t * 0.25 + k / 3) % 1, size = 10 + k * 2;
      const zx = cx + 12 + Math.round(age * 9), zy = cy - 12 - Math.round(age * 16);
      if (!amongWords(quiet, zx, zy, size)) px.text('z', zx, zy, size, STAR);
    }
  }
}

/**
 * A shooting star, once in a while, in the top of a sky h pixels deep that starts `top` down.
 * It passes behind the words (`quiet`), never across them.
 */
function shootingStar(px, w, h, t, { still = false, every = 11, quiet = [], top = 0 } = {}) {
  if (still) return;
  const turn = Math.floor(t / every), age = (t % every) / 0.9;
  if (age > 1) return;
  const x = Math.round(rand(turn * 3.3) * w * 0.7 + w * 0.2 - age * 46), y = Math.round(rand(turn * 7.7) * h * 0.35 + top + 6 + age * 20);
  for (let k = 0; k < 7; k++) {
    const run = k > 4 ? 1 : 2;
    if (!amongWords(quiet, x + k * 2, y - k, run)) px.rect(k < 2 ? STAR : FAINT, x + k * 2, y - k, run, 1);
  }
}

/**
 * What Reelie (standing at x, y) says, in a bubble over its head, or beside its head where
 * words are in the way above: a bubble has a ground of its own, so it may stand in the room
 * kept round the words, but never on them, nor less than CLEAR under them.
 */
function says(px, words, x, y, quiet) {
  if (!underWords(quiet, x - 2, y - 19)) px.bubble(words, x - 2, y - 19, 12, x + 13);
  else if (!underWords(quiet, x + REELIE.w + 2, y + 3)) px.bubble(words, x + REELIE.w + 2, y + 3, 12);
}

/** Whether a bubble with its top row at x, y would stand on words, or less than CLEAR under them. */
const underWords = (quiet, x, y) => amongWords(quiet, x, y + ROOM, 60) || amongWords(quiet, x, y + ROOM - CLEAR, 60);

/**
 * Each scene: draw(px, w, h, t, { quiet, words, paper, still, met, pointer, poked, pokes }) paints it
 * w x h pixels big at time t. `quiet` is where words and players sit (no stars there), `words`
 * where the words alone do (the hero's dawn glows below them), `paper` the
 * page's colour, `still` holds it calm, and `met` is how many seconds ago its foot first
 * came into view (null: not yet). `pointer` is where the pointer is, in the scene's pixels;
 * `poked` how many seconds ago Reelie was last pressed, and `pokes` how many times so far.
 * `nobody` that the page says who to ring, and nobody is to be on it; `fold` how far down it the window ends, with the page at its top, and
 * `letter` where the letter is (letter.js), under the questions on a tablet: nobody stands behind it; `flocks` that Reelie is on the film over the hills (first.js), and
 * three sheep are where he stood. A scene with Reelie in it gives back where: { reelie: [x, y, w, h] }.
 */
/**
 * How far round the words a scene is kept plain, in its own pixels: scenery.js makes each
 * `quiet` zone this much bigger than the words in it. The tallest OpenDyslexic heading
 * reaches 34 page pixels past its own line.
 */
export const ROOM = 9;
/**
 * How far under the words a bubble keeps, in its own pixels: 12 page pixels under a line, and
 * under a button 16 under its dark foot (its margin is in the box). Right up against them,
 * under Watch this whole page on a laptop, it looked stuck to it (round 97, Priya).
 */
const CLEAR = 3;

const HELLO = [0.5, 5];   // when Reelie's hello shows, in seconds after you first see it
const SAY_S = 2.2;        // how long what Reelie says when pressed stays up, in seconds
const WAKE_S = 4;         // how long sleeping Reelie stays awake when pressed
const FILM = 11;          // how far in from the top and the foot of the cinema its strips of film reach (.cinema in site.css)

export const SCENES = {
  // Your reels, while there are none: the seats, seen from the screen
  seats: (px, w, h, t, how) => seats(px, w, h, t, { ...how, reelie, lookAt }),

  // the top of the home page: a morning, the page itself the nearest hill; on Dark paper (`day` false) night, with dawn
  // on its way
  hero(px, w, h, t, { quiet = [], words: said = quiet, paper = PAPER, still = false, met = null, pointer = null, poked = null, pokes = 0, day = false, stands = null, nobody = false, fold = null, letter = [], flocks = false } = {}) {
    // the sky is plain behind the words (and round the player), and glows (or, on a morning, pales) only below the
    // words, low down behind the hills
    const horizon = h - 32, words = Math.max(0, ...said.map(([, y, , qh]) => y + qh));
    const glow = Math.max(14, Math.min(44, horizon - words));
    if (day) {
      px.rect(SKY, 0, 0, w, horizon - glow);
      sky(px, w, horizon - glow, horizon + 2, [[0, SKY], [0.4, '#a3dbf8'], [0.75, '#bce6fb'], [1, '#d4f0fd']]);
      sun(px, w, plainUnderTheTop(quiet));
      // nearer to a box than to words, which have the tallest letters to clear: beside a member's box there is little sky
      clouds(px, w, 0, horizon - 12, 3, plainUnderTheTop(quiet.map((zone) => (said.includes(zone) ? zone : nearer(zone)))));
    } else {
      px.rect(NIGHT, 0, 0, w, horizon - glow);
      sky(px, w, horizon - glow, horizon + 2, [[0, NIGHT], [0.26, '#152748'], [0.46, '#2c4c84'], [0.62, '#544b8d'], [0.76, '#a2587e'], [0.9, '#ee8a5f'], [1, '#ffc46b']]);
      stars(px, w, horizon - 20, t, 3, plainUnderTheTop(quiet));
      shootingStar(px, w, horizon - glow, t, { still, quiet });
    }
    const hills = day ? HILLS.day : HILLS.night;
    const far = ridge(w, horizon + 2, 20, 4), mid = ridge(w, horizon + 12, 16, 9), near = ridge(w, horizon + 22, 13, 2);
    ground(px, far, hills.far, h);
    pines(px, far, hills.far, 11, 31);
    ground(px, mid, hills.mid, h);
    pines(px, mid, hills.mid, 5);
    // the cottage stands clear of Reelie and of the widest thing it says over its head (a narrow screen has no room for
    // a bubble beside it), its chimney on the screen
    // (`stands`: where Reelie is to be instead, in a picture where it says nothing: scripts/site-art.mjs)
    const usual = Math.round(Math.min(w - 40, clearOfCorner(w, 0.06))), at = stands ?? usual, widest = Math.max(...SAYINGS.map((one) => px.textW(one, 12))) + 10;
    const front = ridge(w, h - 2, 12, 6), usualTop = front[at + 13] - 27, under = [...quiet, ...letter], foot = Math.max(0, ...under.filter(([x, , qw]) => x + ROOM < at + REELIE.w && x + qw - ROOM > at).map(([, y, , qh]) => y + qh - ROOM));
    const top = w < 240 ? usualTop : wholeAt(usualTop, { fold, foot, h }), raised = Math.max(0, usualTop - top);
    // on a knoll there is no room over its head, so what it says is beside it, and the cottage is past that
    const home = Math.min(w - 13, Math.max(Math.round(w * 0.36), stands === null ? usual + widest + 2 + (raised ? REELIE.w + 2 : 0) : 0));
    cottage(px, home, mid[home + 7] + 2, t, hills.house, still, quiet);
    if (raised) for (let x = 0; x < w; x++) { const off = Math.max(0, Math.abs(x - at - 13) - 13) / 17; near[x] = Math.min(near[x], Math.round(near[x] + (top + REELIE.h - 2 - near[x]) * Math.exp(-off * off))); }
    ground(px, near, hills.near, h);
    pines(px, near, hills.near, 8, 37);
    ground(px, front, paper, h);
    if (nobody) return {};
    if (flocks) { flock(px, near, front, w); return {}; }
    // Reelie watches the pointer, and hops when it is pressed; held still, it does neither
    const hop = still ? 0 : hopHeight(poked ?? -1);
    reelie(px, at, top, t, { still, hop, look: still || !pointer ? null : lookAt(at + 13, top + 12, ...pointer) });
    // Reelie says hello, once, when you first reach it (it stands below the first screenful),
    // and something else each time it is pressed; over its head, clear of the cottage, and
    // never when pictures are held still (the bubble has a ground of its own, so it may
    // stand in the room round the words, but not on them)
    const pressed = poked !== null && poked < SAY_S, hello = met !== null && met > HELLO[0] && met < HELLO[1];
    if (!still && (pressed || hello)) says(px, pressed ? SAYINGS[pokes % SAYINGS.length] : SAYINGS[0], at, top - hop, under);
    return { reelie: [at, top, REELIE.w, REELIE.h] };
  },

  // now showing: just the night sky
  cinema(px, w, h, t, { quiet = [], still = false } = {}) {
    px.rect(NIGHT, 0, 0, w, h);
    stars(px, w, h - 2 * FILM, t, 7, quiet, FILM);   // between the strips of film, not in among their holes
    shootingStar(px, w, h - 2 * FILM, t + 5, { still, every: 14, quiet, top: FILM });
  },

  // round a reel on its own page: a morning's sky, the sun and a few clouds wherever they stand clear of the player,
  // the box and the words; on Dark paper (`day` false), the cinema's night
  sky(px, w, h, t, { quiet = [], still = false, day = false } = {}) {
    if (!day) return SCENES.cinema(px, w, h, t, { quiet, still });
    px.rect(SKY, 0, 0, w, h);
    sun(px, w, plainUnderTheTop(quiet));
    clouds(px, w, 0, h, 13, plainUnderTheTop(quiet));
  },

  // the foot of the page: hills, the moon, and Reelie fast asleep
  footer(px, w, h, t, { quiet = [], still = false, poked = null, nobody = false } = {}) {
    px.rect(NIGHT, 0, 0, w, h);
    stars(px, w, h - 30, t, 21, quiet);
    moon(px, w - Math.max(14, Math.round(w * 0.08)), 6, 5);   // small, above the footer's rule (3.25rem down, one of these pixels under the moon), so the line never touches it
    const far = ridge(w, h - 12, 18, 14), near = ridge(w, h - 2, 14, 17);
    ground(px, far, '#17294a', h);
    pines(px, far, '#17294a', 3);
    ground(px, near, '#0d1930', h);
    const at = Math.round(Math.min(w - 44, clearOfCorner(w, 0.07))), top = near[at + 13] - 27;
    if (nobody) return {};
    // pressed, Reelie wakes for a moment, says goodnight, and goes back to sleep
    const woken = !still && poked !== null && poked < WAKE_S;
    reelie(px, at, top, t, { asleep: !woken, still, quiet });
    if (woken) says(px, poked < WAKE_S / 2 ? 'Mmm?' : 'Night night.', at, top, quiet);
    return { reelie: [at, top, REELIE.w, REELIE.h] };
  }
};
