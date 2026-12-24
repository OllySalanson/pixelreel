// The end of a reel, as everybody comes back on for the bow (bow.js): its last picture turns out to be one picture on a film, and the
// whole of the story runs back past, under what it taught, and is wound on to Reelie where he stands: the white end of it last, with
// what this is written on it by hand, as on any film kept on a reel. Nothing waits for it: the answer is up, and the page's buttons are there, from the
// start (24 Dec 2026). DOM-free, so test/ draws it, and a video ends with it too (scripts/video.mjs).
import { createKit, H, W } from '../../src/kit.js';
import { SPRITES } from './sprites.js';

const INK = '#141b2d', FILM = '#0b0f1a', CREAM = '#fdf6e3', PAPER = '#f4efdc', PEN = '#22408c', GOLD = '#ffcc4d', LINE = '#1a1a1a';
/** How long, in seconds, the last picture takes to be seen as one of many, all of them to go by, the white end to be read, and to go in. */
const BACK_S = 0.35, RUN_S = 0.95, READ_S = 0.75, IN_S = 0.2;
export const WINDUP_S = BACK_S + RUN_S + READ_S + IN_S;

/** The film: how tall, how big a picture on it (a fifth of this one), how far from one to the next, and how much of its white end is beside what is written there. */
const TALL = 48, PIC = { w: 64, h: 36 }, EVERY = 69, PAD = 8;
/** Reelie as he stands in the row (bow.js): how many times his own size, how far his middle is from his side and his feet, and how far from it the film is clear of him. */
const SIZE = 2, HALF = 13 * SIZE, FEET = 15 * SIZE, CLEAR = HALF + 8;

const smooth = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** Reelie, his middle at x, y, his reel turned by `turn`, and his face not, his mouth open where he `gulp`s the last of it. */
function winding(px, x, y, turn, gulp) {
  const { rows, colours } = SPRITES.reelie, cx = Math.round(x), cy = Math.round(y);
  px.zoom(SIZE, cx, cy, () => {
    px.sprite(rows, cx - 13, cy - 13, 1, false, colours);
    px.circle('#aebfd1', cx, cy, 11);
    for (let k = 0; k < 5; k++) { const a = turn + (k * 2 * Math.PI) / 5; px.circle('#2b3a52', cx + Math.sin(a) * 9, cy - Math.cos(a) * 9, 2); }
    px.circle(LINE, cx, cy, 7);
    px.circle(GOLD, cx, cy, 6);
    px.rect('#ffe08a', cx - 3, cy - 6, 4, 1);
    // his eyes on what is coming in
    for (const side of [-3, 3]) px.rect(LINE, cx + side + 1, cy - 2, 1, 2);
    px.rect(LINE, cx - 1, cy + 3, 3, gulp ? 2 : 1);
    if (!gulp) for (const side of [-2, 2]) px.rect(LINE, cx + side, cy + 2, 1, 1);
  });
}

/** `words` on one line, and on two, wherever they can be parted. */
const partings = (words) => { const all = words.split(' '); return [[words], ...all.slice(1).map((_, i) => [all.slice(0, i + 1).join(' '), all.slice(i + 1).join(' ')])]; };

/**
 * What is written on the white end, beside Reelie, his middle at `mid`: { lines, size, wide, end }, in the first of `sizes` they go in whole in, on one line or
 * as even a two as there is, with `end` how long the end is. No lines, where they go in in none.
 */
function written(px, words, mid, sizes) {
  const room = W - mid - CLEAR - 2 * PAD - 2;
  for (const size of sizes) {
    const ways = partings(words).filter((lines) => lines.length * (size - 2) <= PIC.h + (lines.length === 1 ? 4 : 0)).map((lines) => ({ lines, size, wide: Math.max(...lines.map((line) => px.textW(line, size))) })).filter(({ wide }) => wide <= room);
    const way = ways[0]?.lines.length === 1 ? ways[0] : ways.sort((a, b) => a.wide - b.wide)[0];
    if (way) return { ...way, end: Math.max(way.wide + 2 * PAD, 60) };
  }
  return { lines: [], size: 0, wide: 0, end: 60 };
}

/**
 * Draws it over whatever is drawn already on pixel kit `px`, `t` seconds after the last of `n` scenes, each drawn by `picture(i, x, y, w, h)`
 * (filmOf): Reelie at `home`, his left side at `x` and his feet on `foot`, and the film coming in to him from the right, with `words` on the end of it
 * in the first of `sizes` that goes in whole, or none. The gold line he stands on is at `floor`, where there is one.
 */
export function paintWindUp(px, { t, n, picture, home, floor = null, words = 'PIXEL REEL', sizes = [40, 36, 32, 28] }) {
  const mid = home.x + HALF, middle = home.foot - FEET, first = mid + CLEAR, top = middle - TALL / 2, y = top + (TALL - PIC.h) / 2;
  const back = smooth(t / BACK_S), run = Math.max(0, t - BACK_S), label = written(px, words, mid, sizes);
  // how far it has gone in: to where its end is read, on a little as it is read, and in
  const read = n * EVERY, drift = 5, all = first + read + label.end - mid;
  const gone = run < RUN_S ? smooth(run / RUN_S) * read : run < RUN_S + READ_S ? read + ((run - RUN_S) / READ_S) * drift : read + drift + (all - read - drift) * Math.min(1, (run - RUN_S - READ_S) / IN_S) ** 2;
  // the last picture fills the whole of this one, and is then further and further off
  const near = W / PIC.w;
  px.view(back < 1 ? { k: px.lerp(near, 1, back), x: -first * near * (1 - back), y: -y * near * (1 - back) } : { k: 1, x: 0, y: 0 }, () => {
    const white = first + read - gone, end = white + label.end;
    px.clip([[mid, 0, W * 6, H]], () => {
      px.rect(INK, mid, top - 1, Math.round(end - mid), TALL + 2);
      if (white > mid) px.rect(FILM, mid, top, Math.round(white - mid), TALL);
      if (white < W) {
        const from = Math.max(mid, white);
        px.rect(PAPER, from, top, Math.round(end - from), TALL);
        label.lines.forEach((line, i) => px.text(line, white + label.end / 2, Math.round(middle - (label.lines.length * (label.size - 2) + 2) / 2) - 1 + i * (label.size - 2), label.size, PEN, 'center'));
      }
      // its holes go by with it
      for (let x = mid + 8 - (Math.round(gone) % 8); x < Math.min(W, end - 3); x += 8) for (const edge of [top + 1, top + TALL - 4]) px.rect(x >= white ? INK : CREAM, x, edge, 3, 3);
      for (let i = 0; i < n; i++) { const x = first + i * EVERY - gone; if (x < W && x + PIC.w > mid) picture(n - 1 - i, x, y, PIC.w, PIC.h); }
    });
    winding(px, mid, middle, gone / 18, run > RUN_S + READ_S);
  });
  if (floor !== null && back === 1) px.rect(GOLD, 0, floor, W, 2);
}

/**
 * What draws each scene of `reel` on the film of it onto canvas context `g`, as paintWindUp asks: as it stood when it ended (`durations`, in
 * milliseconds), drawn the once, as it comes into sight, on a canvas of its own (`blank(w, h)` gives one). The last fills the picture to begin
 * with, so it is as sharp as that is: `sharp()` canvas pixels to one of the picture's.
 */
export function filmOf(g, { reel, durations, blank, sharp = () => 2, images = {} }) {
  const kept = [];
  const drawn = (i) => {
    const last = i === reel.scenes.length - 1, size = last ? sharp() : 2, one = blank(W * size, H * size), to = one.getContext('2d');
    to.imageSmoothingEnabled = false;
    to.setTransform(size, 0, 0, size, 0, 0);
    try { reel.scenes[i].draw(durations[i] / 1000, Object.assign(createKit(to, images), { still: !last }), reel.scenes[i]); } catch { /* as far as it got, as the player has it */ }
    return one;
  };
  return (i, x, y, w, h) => {
    kept[i] ??= drawn(i);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(kept[i], x, y, w, h);
    g.imageSmoothingEnabled = false;
  };
}

/**
 * The end of `show` in `player`, on a page: `bow` ({ lasts, draw(t, px, still, how) }, `how` as paintBow has it), and while nobody else is on yet, its film
 * wound up at Reelie's `home` (reelieHome, bow.js), where `winds()` says so as it ends. Held still, there is only the bow. As the player takes it (show.after).
 */
export function windUpThen(bow, { player, show, home, winds }) {
  const blank = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const picture = filmOf(player.g, { reel: show.reel, durations: show.durations, blank, sharp: () => player.canvas.width / W });
  let first = 0, here = false;   // how long it takes, this time, and whether Reelie was on for it
  return {
    ...bow,
    get lasts() { return first + bow.lasts; },
    draw(t, px, still) {
      if (t === 0 || still) { first = !still && winds() ? WINDUP_S : 0; here = first > 0; }
      else if (t < first && !winds()) first = 0;   // somebody was pressed, or its page has begun to say who to ring: they are on as soon as if there had been no film
      const winding = t < first;
      bow.draw(winding ? 0 : t - first, px, still, { empty: winding, here });
      if (winding) paintWindUp(px, { t, n: show.reel.scenes.length, picture, home, floor: home.foot - 2 });
    }
  };
}
