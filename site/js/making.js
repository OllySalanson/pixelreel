// What a reel's page shows while its reel is made, in the player's own place: Reelie at an
// easel, drawing each scene's picture as Claude writes it, and the pictures going one by one
// into a film strip along the foot of the screen; and, under the picture where the player's
// buttons will be, the steps of the making, lit in turn. DOM-free, so test/ draws it.
import { reelie } from './landscape.js';
import { REEL_FORMAT, reelFromData } from '../../src/format.js';
import { defaultDraw } from '../../src/reel.js';

/** When each scene's picture is drawn on the easel and in the strip: a moment in, once most things have come on. */
export const PICTURE_AT = 2;

/**
 * Each of the scenes the service has handed over (play.json's `pictures`: { scenes, drawings })
 * as something that draws its picture: draw(t, px). A scene that cannot be drawn, as one
 * naming a thing the player has no picture of, is its plain card, with its name.
 */
export function drawersOf(pictures) {
  const drawings = pictures?.drawings ?? {};
  return (pictures?.scenes ?? []).map((scene) => {
    try {
      return reelFromData({ format: REEL_FORMAT, title: 'A pixel reel', scenes: [scene], drawings }).scenes[0].draw;
    } catch {
      const title = typeof scene?.title === 'string' ? scene.title : '';
      return (t, px) => defaultDraw(t, px, { title });
    }
  });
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

const INK = '#141b2d', CREAM = '#fdf6e3', GOLD = '#ffcc4d', FILM = '#0b0f1a', LINE = '#c9c3ad', WOOD = '#8a5a2b', DARK_WOOD = '#5e3b1c';

/** Where things stand on the screen (W 320, H 180): the easel's paper, and the strip along the foot. */
export const PAPER = { x: 172, y: 18, w: 116, h: 65 };
export const STRIP = { y: 136, h: 42 };

/** Where the film strip's frames go, for `n` of them: [x, y, w, h] each, a picture's shape, as wide as there is room for. */
export function framesOf(n, W = 320) {
  const gap = 4, w = Math.min(39, Math.floor((W - 24 - (n - 1) * gap) / n)), h = Math.round(w * 9 / 16);
  const x0 = Math.round((W - (n * w + (n - 1) * gap)) / 2), y = STRIP.y + Math.round((STRIP.h - h) / 2);
  return Array.from({ length: n }, (_, i) => [x0 + i * (w + gap), y, w, h]);
}

/** A picture drawn by `draw` into the box [x, y, w, h], as the scene looks a moment in; only as far across as `k` of it. */
function shrunk(px, draw, [x, y, w, h], k = 1) {
  px.clip([[x, y, Math.max(0, Math.round(w * k)), h]], () => px.shift(x, y, () => px.zoom(w / px.W, 0, 0, () => draw(PICTURE_AT, px))));
}

/** A pencil whose point is at x, y, leaning back towards Reelie: drawn twice the size of a picture's pixels, so it reads as one. */
function pencil(px, x, y) {
  px.zoom(2, x, y, () => {
    for (let k = 0; k < 10; k++) px.rect(INK, x - 3 - k, y - 4 - k, 4, 4);   // its edge, all along it, then what is inside it
    for (let k = 0; k < 10; k++) px.rect(k < 8 ? GOLD : '#e88ea0', x - 2 - k, y - 3 - k, 2, 2);
    px.rect('#e8c9a0', x - 2, y - 2, 2, 1);
    px.rect('#e8c9a0', x - 1, y - 1, 1, 1);
    px.rect(INK, x, y, 1, 1);
  });
}

/**
 * Draws the making, `t` seconds in, onto pixel kit `px`: `step` (an index of STEPS), `draws`
 * the scenes' pictures known so far (drawersOf), `written` how many scenes Claude has written
 * (more may be written than can be drawn yet), `recorded` how many lines Peter has recorded,
 * and `easel` the Easel that keeps the order they are drawn in. `still` holds it still, for
 * anyone who asked for less movement.
 */
export function paintMaking(px, { t = 0, step = 0, draws = [], written = 0, recorded = 0, easel = new Easel(), still = false }) {
  const { W } = px;
  px.sky('#0b1220', '#24476b');
  px.stars(still ? 3 : t);
  const now = easel.at(draws.length, t, { still });

  // the film strip, its holes, and a frame for every scene written: the pictures in those drawn, the rest blank paper
  px.rect(FILM, 0, STRIP.y, W, STRIP.h);
  for (let x = 4; x < W; x += 10) { px.rect(CREAM, x, STRIP.y + 2, 4, 3); px.rect(CREAM, x, STRIP.y + STRIP.h - 5, 4, 3); }
  const frames = framesOf(Math.max(5, written, draws.length), W);
  frames.forEach((frame, i) => {
    const [x, y, w, h] = frame;
    if (i < now.placed) shrunk(px, draws[i], frame);
    else px.rect(i < written ? '#3b4a66' : '#1c2740', x, y, w, h);
    // Peter's line for this scene is the one being recorded
    if (step === 2 && i === recorded && i < now.placed) {
      px.rect(GOLD, x - 2, y - 2, w + 4, 2); px.rect(GOLD, x - 2, y + h, w + 4, 2);
      px.rect(GOLD, x - 2, y, 2, h); px.rect(GOLD, x + w, y, 2, h);
    }
  });

  // the easel, and its paper
  px.line(DARK_WOOD, 186, 84, 176, 132); px.line(DARK_WOOD, 187, 84, 177, 132);
  px.line(DARK_WOOD, 274, 84, 284, 132); px.line(DARK_WOOD, 275, 84, 285, 132);
  px.rect(WOOD, PAPER.x - 4, PAPER.y - 4, PAPER.w + 8, PAPER.h + 8);
  px.rect(CREAM, PAPER.x, PAPER.y, PAPER.w, PAPER.h);
  px.rect(DARK_WOOD, PAPER.x - 6, PAPER.y + PAPER.h + 3, PAPER.w + 12, 3);

  let tip = null;
  const box = [PAPER.x, PAPER.y, PAPER.w, PAPER.h];
  if (now.i !== null) {
    // a picture being drawn: as far across as the pencil has gone, which zigzags up and down as it shades
    if (now.fly === 0) {
      shrunk(px, draws[now.i], box, now.k);
      if (now.k < 1) {
        const zig = Math.abs(((t * 3.2) % 2) - 1);
        tip = [PAPER.x + Math.round(PAPER.w * now.k), PAPER.y + 4 + Math.round((PAPER.h - 8) * zig)];
      }
    } else {
      // on its way to its frame in the strip
      const to = frames[now.i] ?? frames[frames.length - 1], k = px.EASE?.inOut ? px.EASE.inOut(now.fly) : now.fly;
      const flying = [px.lerp(box[0], to[0], k), px.lerp(box[1], to[1], k), px.lerp(box[2], to[2], k), px.lerp(box[3], to[3], k)].map(Math.round);
      shrunk(px, draws[now.i], flying);
    }
  } else if (step === 0 || !draws.length) {
    // reading what was given: its lines, and a gold line going down them
    const lines = [0.86, 0.7, 0.8, 0.55, 0.75];
    const at = still ? -1 : Math.floor(t * 1.4) % lines.length;
    lines.forEach((part, j) => px.rect(j === at ? GOLD : LINE, PAPER.x + 10, PAPER.y + 10 + j * 10, Math.round((PAPER.w - 20) * part), 4));
    if (step > 0 && !still) tip = [PAPER.x + 12 + Math.round((PAPER.w - 30) * ((t * 0.5) % 1)), PAPER.y + 54];
  } else {
    // every picture known is in the strip: the one being recorded, or the last, stands on the easel
    shrunk(px, draws[Math.min(step === 2 ? recorded : draws.length - 1, draws.length - 1)], box);
  }

  // Reelie, beside the easel, looking at its paper, and its pencil, drawing or put down on the ledge
  px.zoom(3, 118, 80, () => reelie(px, 105, 67, t, { still, look: [1, tip ? (tip[1] > PAPER.y + PAPER.h / 2 ? 1 : 0) : 0] }));
  if (tip) pencil(px, tip[0], tip[1]);
  else pencil(px, PAPER.x + PAPER.w - 4, PAPER.y + PAPER.h + 2);
}
