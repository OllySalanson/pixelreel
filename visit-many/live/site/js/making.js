// What a reel's page shows while its reel is made, in the player's own place: what was asked, written across the night
// sky and read along, the pictures picked for it popping up under it, then each scene drawn on a big screen as Claude
// writes it, and flying into a film strip along the foot; and, under the picture where the player's buttons will be, the
// steps of the making, lit in turn. DOM-free, so test/ draws it.
import { reelie } from './landscape.js';
import { REEL_FORMAT, reelFromData } from '../../src/format.js';
import { directionOf } from '../../src/kit.js';
import { defaultDraw } from '../../src/reel.js';
import { drawingOf } from '../../src/stage.js';

/** When each scene's picture is drawn on the easel and in the strip: a moment in, once most things have come on. */
export const PICTURE_AT = 2;

/**
 * Each of the scenes the service has handed over (play.json's `pictures`: { scenes, drawings })
 * as something that draws its picture: draw(t, px). A scene that cannot be drawn, as one
 * naming a thing the player has no picture of, is its plain card, with its name. `you` draws whoever is watching (reelFromData).
 * Each is told as the reel will tell it (its `tone`), and whoever in it is real (`real`) as they are there: all of them together, as the reel has them, or each
 * by itself where one of them cannot be drawn.
 */
export function drawersOf(pictures, you = null) {
  const scenes = pictures?.scenes ?? [], whole = drawnAll(scenes, pictures?.drawings, you, pictures?.real);
  return scenes.map((scene, i) => whole?.[i] ?? drawerOf(scene, pictures.drawings, you, pictures.real) ?? ((t, px) => defaultDraw(t, px, { title: typeof scene?.title === 'string' ? scene.title : '' })));
}

/** One of them, or null where it cannot be drawn. */
export function drawerOf(scene, drawings, you = null, real = null) {
  return drawnAll([scene], drawings, you, real)?.[0] ?? null;
}

/** All of `scenes` as one reel has them, or null where any cannot be drawn. */
function drawnAll(scenes, drawings, you, real) {
  try {
    const seen = scenes.map(({ tone: _, ...scene }) => scene);
    return reelFromData({ format: REEL_FORMAT, title: 'A pixel reel', ...(real?.length ? { real } : {}), scenes: seen, drawings: drawings ?? {} }, { you, as: scenes.map(({ tone }) => tone ?? null) }).scenes.map((scene) => scene.draw);
  } catch {
    return null;
  }
}

/**
 * The pictures picked for what was asked, before any scene is written (play.json's `pictures`: { things, drawings }), each
 * as what it is drawn from: { rows, colours }, in the order they were picked. One the player has no picture of is left out.
 */
export function thingsOf(pictures) {
  return (Array.isArray(pictures?.things) ? pictures.things : []).map((name) => drawingOf(String(name), pictures.drawings ?? {})).filter((drawing) => Array.isArray(drawing?.rows));
}

/** How long, in seconds, Reelie takes to draw one picture, holds it up, and sends it to the strip. */
export const DRAW_S = 1.6, HOLD_S = 0.5, FLY_S = 0.5;

/**
 * The order the pictures are drawn in on the easel, one at a time: at(n, t) says, with `n`
 * pictures known at `t` seconds, how many are in the strip (`placed`), and of the one on the
 * easel (`i`, or null when there is none) how much is drawn (`k`, 0 to 1) and how far it has
 * flown to the strip (`fly`, 0 to 1). Pictures that come many at once (a page opened late) are
 * drawn twice as fast; held `still`, every known one is in the strip at once.
 */
export class Easel {
  constructor() {
    this.placed = 0;
    this.current = null;
    this.first = {};
  }

  /** How long ago, at `t` seconds, `what` was first asked about: 0 the first time. */
  since(what, t) {
    this.first[what] ??= t;
    return t - this.first[what];
  }

  at(n, t, { still = false } = {}) {
    if (still || this.placed > n) {
      this.placed = Math.min(this.placed, n);
      if (still) this.placed = n;
      this.current = null;
    }
    for (;;) {
      if (!this.current && this.placed < n) this.current = { i: this.placed, at: t, pace: n - this.placed > 1 ? 2 : 1 };
      if (!this.current) return { placed: this.placed, i: null, k: 0, fly: 0 };
      const age = (t - this.current.at) * this.current.pace;
      if (age < DRAW_S + HOLD_S + FLY_S) return { placed: this.placed, i: this.current.i, k: Math.min(1, Math.max(0, age / DRAW_S)), fly: Math.max(0, (age - DRAW_S - HOLD_S) / FLY_S) };
      this.placed = this.current.i + 1;
      this.current = { i: this.placed, at: this.current.at + (DRAW_S + HOLD_S + FLY_S) / this.current.pace, pace: this.current.pace };
      if (this.placed >= n) this.current = null;
    }
  }
}

const INK = '#141b2d', CREAM = '#fdf6e3', GOLD = '#ffcc4d', FILM = '#0b0f1a', DIM = '#8ea3c4', BLANK = '#3b4a66', TO_COME = '#1c2740';

/** The strip along the foot of the screen (W 320, H 180), whose top is the ground Reelie and the pictures stand on. */
export const STRIP = { y: 136, h: 42 };
/** The big screen each scene is drawn on, and the room what was asked is written in: [x, y, w, h]. */
export const SCREEN = [60, 9, 208, 117];
export const SKY_ROOM = [14, 8, 292, 64];

/** Where the film strip's frames go, for `n` of them: [x, y, w, h] each, a picture's shape, as wide as there is room for. */
export function framesOf(n, W = 320) {
  const gap = 4, w = Math.min(39, Math.floor((W - 24 - (n - 1) * gap) / n)), h = Math.round(w * 9 / 16);
  const x0 = Math.round((W - (n * w + (n - 1) * gap)) / 2), y = STRIP.y + Math.round((STRIP.h - h) / 2);
  return Array.from({ length: n }, (_, i) => [x0 + i * (w + gap), y, w, h]);
}

/** The sizes the pixel font may be written across the sky in, biggest first. */
const SIZES = [40, 32, 28, 24, 20, 16, 14];
/** From one line to the next, for letters `size` tall. */
const lineOf = (size) => size - 1;

/**
 * `words` as they are written across the sky, `w` wide and `h` tall: { size, lines }, as big as they go in whole. Longer
 * than the smallest letters have room for, they end at a word with an ellipsis; a word wider than the sky (an address, or
 * a language that puts no spaces between its words) goes over as many lines as it needs.
 */
export function skyWords(px, words, w = SKY_ROOM[2], h = SKY_ROOM[3]) {
  const inLines = (size) => px.wrap(words, w, size).flatMap((line) => {
    const parts = [''];
    for (const letter of line) { if (parts.at(-1) && px.textW(parts.at(-1) + letter, size) > w) parts.push(''); parts[parts.length - 1] += letter; }
    return parts;
  });
  // bigger only where no word has to be broken for it
  const whole = (size) => words.split(/\s+/).every((word) => px.textW(word, size) <= w);
  const size = SIZES.find((one) => whole(one) && inLines(one).length * lineOf(one) <= h) ?? SIZES.find((one) => inLines(one).length * lineOf(one) <= h) ?? SIZES.at(-1);
  const lines = inLines(size), most = Math.floor(h / lineOf(size));
  if (lines.length <= most) {
    // as even as they go: "up?" was left on a line of its own
    let even = lines;
    for (let narrow = w - 10; narrow > w / 3; narrow -= 10) {
      const tried = px.wrap(words, narrow, size);
      if (tried.length !== lines.length || tried.some((line) => px.textW(line, size) > narrow)) break;
      even = tried;
    }
    return { size, lines: even };
  }
  let last = lines[most - 1];
  while (last && px.textW(`${last}\u2026`, size) > w) last = last.replace(/\s*\S$/u, '');
  return { size, lines: [...lines.slice(0, most - 1), `${last}\u2026`] };
}

/** How many words the light reads a second, and the longest it takes over all of them. */
const WORDS_A_SECOND = 4.2, READ_S = 3.5;
/** How long Reelie takes to make room for the pictures, how long each takes to pop up, how far behind the last it is, and how often one hops once all are up. */
const ROOM_S = 0.4, POP_S = 0.45, POP_EVERY = 0.4, HOP_EVERY = 1.1;
/** How long Reelie takes to come up from behind the film, where it was not known at first that they might (quiet.js). */
const COMES_S = 0.5;
/** How long the words and the pictures take to go, as the big screen comes down. */
const CHANGE_S = 0.45;
/** Pictures are drawn two picture pixels to one, Reelie with them, this far apart, no wider in all than this. */
const SCALE = 2, GAP = 6, ROW = 306;
export const REELIE_W = 54, REELIE_H = 60;

const smooth = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** A picture drawn by `draw` into the box [x, y, w, h], as the scene looks a moment in; only as far across as `k` of it. */
function shrunk(px, draw, [x, y, w, h], k = 1) {
  px.clip([[x, y, Math.max(0, Math.round(w * k)), h]], () => px.shift(x, y, () => px.zoom(w / px.W, 0, 0, () => draw(PICTURE_AT, px))));
}

/** A pencil whose point is at x, y, leaning back: drawn twice the size of a picture's pixels, so it reads as one. */
function pencil(px, x, y) {
  px.zoom(2, x, y, () => {
    for (let k = 0; k < 10; k++) px.rect(INK, x - 3 - k, y - 4 - k, 4, 4);   // its edge, all along it, then what is inside it
    for (let k = 0; k < 10; k++) px.rect(k < 8 ? GOLD : '#e88ea0', x - 2 - k, y - 3 - k, 2, 2);
    px.rect('#e8c9a0', x - 2, y - 2, 2, 1);
    px.rect('#e8c9a0', x - 1, y - 1, 1, 1);
    px.rect(INK, x, y, 1, 1);
  });
}

/** Reelie, twice its size, its feet on the ground at `foot` and its left side at x. */
export const stand = (px, x, foot, t, how) => px.zoom(SCALE, x, foot, () => reelie(px, x, foot - 27, t, how));

/** Those of `things` there is room for beside Reelie in `room` of the picture's 320 across, in order: each { ...thing, w, h }, as big as it is drawn. */
export function rowOf(things, room = ROW) {
  const row = [];
  let wide = REELIE_W;
  for (const thing of things) {
    const w = Math.max(...thing.rows.map((line) => line.length)) * SCALE;
    if (wide + GAP + w > room) continue;
    wide += GAP + w;
    row.push({ ...thing, w, h: thing.rows.length * SCALE });
  }
  return { row, wide };
}

/** How long, in seconds, whoever is watching takes to walk on, once they have said which one they are (which.js), and how high they hop when they are there. */
const WALK_S = 1.1, HOP = 7;
const arrived = (me, t, still) => (still ? 1 : smooth((t - me.at) / WALK_S));
/** Where they stand: at the end, across from Reelie, with room beside the big screen. */
const homeOf = (px, me) => px.W - 6 - Math.max(...me.rows.map((r) => r.length)) * SCALE;

/** Whoever is watching, walking on along the film to their own place, where they stay to see their reel made. */
function paintMe(px, me, t, still) {
  const k = still ? 1 : Math.max(0, Math.min(1, (t - me.at) / WALK_S)), since = t - me.at - WALK_S, high = me.rows.length * SCALE;
  const up = still ? 0 : k < 1 ? Math.round(2 * Math.abs(Math.sin(k * Math.PI * 5))) : since < 0.7 ? Math.round(HOP * Math.abs(Math.sin((since / 0.35) * Math.PI))) : 0;
  px.sprite(me.rows, Math.round(px.lerp(px.W + 4, homeOf(px, me), k)), STRIP.y - high - up, SCALE, false, me.colours);
}

/** What was asked, across the sky, a gold light going along its words, and the pictures picked for it standing under it with Reelie; `gone` is how far it has made way for the first scene (0 to 1). */
function paintAsked(px, { t, words, things, easel, still, gone, me, below }) {
  const { size, lines } = skyWords(px, words), [x0, y0, w, h] = SKY_ROOM, top = y0 + Math.round((h - lines.length * lineOf(size)) / 2) - Math.round(gone * 90);
  const count = lines.join(' ').split(' ').length, pace = Math.max(WORDS_A_SECOND, count / READ_S), at = still ? count : Math.floor(t * pace);
  let n = 0;
  lines.forEach((line, j) => {
    const y = top + j * lineOf(size);
    // words written from right to left are read as one: which of them comes first is the font's business
    if (directionOf(line) === 'rtl') { px.text(line, x0 + w / 2, y, size, CREAM, 'center', INK); n += line.split(' ').length; return; }
    let x = x0 + Math.round((w - px.textW(line, size)) / 2);
    for (const word of line.split(' ')) {
      px.text(word, x, y, size, n < at ? CREAM : n === at ? GOLD : DIM, 'left', INK);
      x += px.textW(`${word} `, size);
      n++;
    }
  });
  // Reelie alone in the middle until there are pictures, then at the end of their row
  const { row, wide } = rowOf(things), since = row.length ? (still ? Infinity : easel.since('things', t)) : -1;
  // whoever is watching has the end of the row, and the rest close up to leave it to them
  const room = me ? px.lerp(ROW, homeOf(px, me) - GAP - 7, arrived(me, t, still)) : ROW, close = Math.min(1, room / wide), span = wide * close, left = me ? px.lerp((px.W - span) / 2, 7 + (room - span) / 2, arrived(me, t, still)) : (px.W - span) / 2;
  const alone = (px.W - REELIE_W) / 2, first = Math.round(left), x = Math.round(px.lerp(alone, first, smooth(since / ROOM_S))), sink = Math.round(gone * 70);
  const up = row.map((_, i) => (since - ROOM_S - i * POP_EVERY) / POP_S), coming = up.findIndex((k) => k > 0 && k < 1);
  // once they are all up, one of them hops now and then, in turn, and Reelie looks at it
  const rest = since - ROOM_S - (row.length - 1) * POP_EVERY - POP_S - 0.8, turn = Number.isFinite(rest) && rest > 0 ? Math.floor(rest / HOP_EVERY) % row.length : -1;
  const hop = turn < 0 ? 0 : Math.round(4 * Math.max(0, Math.sin(((rest % HOP_EVERY) / 0.35) * Math.PI)) * (rest % HOP_EVERY < 0.35 ? 1 : 0));
  px.clip([[0, 0, px.W, STRIP.y]], () => {
    if (below !== null) stand(px, x, STRIP.y + sink + below, t, { still, look: still ? null : coming >= 0 || hop ? [1, 0] : n > at ? [Math.floor(t * 1.4) % 3 - 1, -1] : [0, 0] });
    let along = first + REELIE_W + GAP;
    row.forEach((thing, i) => {
      if (up[i] > 0) px.sprite(thing.rows, Math.round(first + (along - first) * close), STRIP.y + sink - Math.round(thing.h * px.EASE.back(Math.min(1, up[i]))) - (i === turn ? hop : 0), SCALE, false, thing.colours ?? null);
      along += thing.w + GAP;
    });
  });
}

/**
 * Draws the making, `t` seconds in, onto pixel kit `px`: `words`, what was asked, and `things` the pictures picked for it
 * (thingsOf), until there is a scene to draw; `draws` the scenes' pictures known so far (drawersOf), `written` how many
 * scenes Claude has written (more may be written than can be drawn yet), `step` (an index of STEPS), `recorded` how many
 * lines Peter has recorded, and `easel` the Easel that keeps the order they are drawn in. `still` holds it still, for anyone
 * who asked for less movement; `alone` leaves out Reelie, while nobody knows yet, or for good where it is told quietly. `me`, once whoever is watching has said which one they are, is how they are drawn and when they came ({ rows, colours, at }).
 */
export function paintMaking(px, { t = 0, step = 0, words = '', things = [], draws = [], written = 0, recorded = 0, easel = new Easel(), still = false, me = null, alone = false }) {
  const { W } = px;
  // how far down behind the film Reelie still is: there from the start, or up from it once it is known that they may be
  if (alone) easel.since('alone', t);
  const below = alone ? null : still || easel.first.alone === undefined ? 0 : Math.round(REELIE_H * (1 - smooth(easel.since('reelie', t) / COMES_S)));
  px.sky('#0b1220', '#24476b');
  px.stars(still ? 3 : t);
  const now = easel.at(draws.length, t, { still });

  // the film strip, its holes, and a frame for every scene written: the pictures in those drawn, the rest blank
  px.rect(FILM, 0, STRIP.y, W, STRIP.h);
  for (let x = 4; x < W; x += 10) { px.rect(CREAM, x, STRIP.y + 2, 4, 3); px.rect(CREAM, x, STRIP.y + STRIP.h - 5, 4, 3); }
  const frames = framesOf(Math.max(5, written, draws.length), W);
  frames.forEach((frame, i) => {
    const [x, y, w, h] = frame;
    if (i < now.placed) shrunk(px, draws[i], frame);
    else px.rect(i < written ? BLANK : TO_COME, x, y, w, h);
    // Peter's line for this scene is the one being recorded
    if (step === 2 && i === recorded && i < now.placed) {
      px.rect(GOLD, x - 2, y - 2, w + 4, 2); px.rect(GOLD, x - 2, y + h, w + 4, 2);
      px.rect(GOLD, x - 2, y, 2, h); px.rect(GOLD, x + w, y, 2, h);
    }
  });

  // what was asked, until there is a scene to draw: then it makes way, as the big screen comes down
  const change = draws.length && !still ? smooth(easel.since('drawing', t) / CHANGE_S) : draws.length ? 1 : 0;
  if (change < 1) paintAsked(px, { t, words, things, easel, still, gone: change, me, below });
  if (me) paintMe(px, me, t, still);
  if (!draws.length) return;

  const box = [alone ? Math.round((W - SCREEN[2]) / 2) : SCREEN[0], Math.round(px.lerp(-SCREEN[3] - 8, SCREEN[1], change)), SCREEN[2], SCREEN[3]], [bx, by, bw, bh] = box;
  px.rect(INK, bx - 4, by - 4, bw + 8, bh + 8);
  px.rect('#ebeac5', bx - 3, by - 3, bw + 6, bh + 6);
  px.rect(INK, bx - 1, by - 1, bw + 2, bh + 2);
  px.rect(CREAM, bx, by, bw, bh);
  let tip = null, flying = null;
  if (now.i === null) {
    // every picture known is in the strip: the one being recorded, or the last, stands on the big screen
    shrunk(px, draws[Math.min(step === 2 ? recorded : draws.length - 1, draws.length - 1)], box);
  } else if (now.fly === 0) {
    // a picture being drawn: as far across as the pencil has gone, which zigzags up and down as it shades; over the last one, so the screen is never blank
    const edge = Math.round(bw * now.k);
    if (now.i) shrunk(px, draws[now.i - 1], box);
    if (now.k < 1) px.rect(CREAM, bx + edge, by, Math.min(4, bw - edge), bh);
    shrunk(px, draws[now.i], box, now.k);
    if (now.k < 1) tip = [bx + edge, by + 6 + Math.round((bh - 12) * Math.abs(((t * 3.2) % 2) - 1))];
  } else {
    // drawn, it stays, and a copy of it goes to its frame in the strip
    shrunk(px, draws[now.i], box);
    const to = frames[now.i] ?? frames[frames.length - 1], k = px.EASE.inOut(now.fly);
    flying = to.map((end, j) => Math.round(px.lerp(box[j], end, k)));
  }
  // Reelie beside the big screen, looking at what is being drawn
  if (change === 1 && below !== null) px.clip([[0, 0, W, STRIP.y]], () => stand(px, 3, STRIP.y + below, t, { still, look: [1, tip && tip[1] > by + bh / 2 ? 0 : -1] }));
  if (flying) shrunk(px, draws[now.i], flying);
  if (tip) pencil(px, tip[0], tip[1]);
}
