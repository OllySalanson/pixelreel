// The end of a reel, before anybody takes a bow (bow.js): its last picture turns out to be one picture on a film, the whole of the
// story runs back past, and the film is wound on to Reelie, the white end of it last, with what this is written on it by hand, as
// on any film kept on a reel (24 Dec 2026). DOM-free, so test/ draws it, and a video ends with it too (scripts/video.mjs).
import { createKit, H, W } from '../../src/kit.js';
import { SPRITES } from './sprites.js';

const INK = '#141b2d', FILM = '#0b0f1a', CREAM = '#fdf6e3', PAPER = '#f4efdc', WORN = '#d9d2b8', PEN = '#22408c', GOLD = '#ffcc4d', DARK = '#0b1220', LINE = '#1a1a1a';
/** How long, in seconds, the last picture takes to be seen as one of many, all of them to go by, the white end to be read and to go in, and Reelie to go to his place. */
const BACK_S = 0.45, RUN_S = 1.15, READ_S = 0.85, IN_S = 0.25, HOME_S = 0.3;
export const WINDUP_S = BACK_S + RUN_S + READ_S + IN_S + HOME_S;

/** The film, how tall it is, how big a picture on it and how far from one to the next, how long its white end is, and where on it that is read. */
const TALL = 82, PIC = { w: 104, h: 58.5 }, EVERY = 110, FIRST = 124, END = 212, READ_AT = 112;
/** Reelie while he winds it: how many times his own size (twice, once he is done), and his middle, across, and up from the ground he stands on. */
const BIG = 4, SMALL = 2, MID = 60, UP = 60;

const smooth = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** Reelie, his middle at x, y, `size` times as big, his reel turned by `turn`, and his face not; null for as he stands still. */
function winding(px, x, y, size, turn, gulp) {
  const { rows, colours } = SPRITES.reelie, cx = Math.round(x), cy = Math.round(y);
  px.zoom(size, cx, cy, () => {
    px.sprite(rows, cx - 13, cy - 13, 1, false, colours);
    if (turn === null) return;
    px.circle('#aebfd1', cx, cy, 11);
    for (let k = 0; k < 5; k++) { const a = turn + (k * 2 * Math.PI) / 5; px.circle('#2b3a52', cx + Math.sin(a) * 9, cy - Math.cos(a) * 9, 2); }
    px.circle(LINE, cx, cy, 7);
    px.circle(GOLD, cx, cy, 6);
    px.rect('#ffe08a', cx - 3, cy - 6, 4, 1);
    // his eyes on what is coming in, and his mouth open for the last of it
    for (const side of [-3, 3]) px.rect(LINE, cx + side + 1, cy - 2, 1, 2);
    px.rect(LINE, cx - 1, cy + 3, 3, gulp ? 2 : 1);
    if (!gulp) for (const side of [-2, 2]) px.rect(LINE, cx + side, cy + 2, 1, 1);
  });
}

/** How far the film of `n` pictures has gone in, in picture pixels, `t` seconds after it was seen to be one. */
function gone(t, n) {
  const white = FIRST + n * EVERY, read = white - READ_AT, all = white + END - MID, drift = 6;
  if (t < RUN_S) return smooth(t / RUN_S) * read;
  if (t < RUN_S + READ_S) return read + ((t - RUN_S) / READ_S) * drift;
  return read + drift + (all - read - drift) * Math.min(1, (t - RUN_S - READ_S) / IN_S) ** 2;
}

/** The film's white end, from x to `end`: Pixel Reel, and the reel's own `title` under it, where it goes in whole. */
function paintEnd(px, x, end, top, title) {
  const from = Math.max(MID, x), wide = Math.round(end - from), name = 'PIXEL REEL';
  px.rect(PAPER, from, top, wide, TALL);
  px.rect(WORN, from, top + TALL - 11, wide, 1);
  const size = title ? [20, 18, 16, 14].find((one) => px.textW(title, one) <= END - 22) : null, middle = x + 10 + px.textW(name, 40) / 2;
  px.text(name, middle, top + (size ? 11 : 20), 40, PEN, 'center');
  if (size) px.text(title, Math.max(middle, x + 10 + px.textW(title, size) / 2), top + 49, size, INK, 'center');
}

/**
 * Draws it onto pixel kit `px`, `t` seconds after the last of `n` scenes, each drawn by `picture(i, x, y, w, h)` (filmOf), with the reel's own
 * `title`. Reelie stands on row `foot`, a gold line where there is a `stage` (else he is on the plain dark a video ends on), and ends with his left side at `home.x` and his feet on `home.foot`.
 */
export function paintWindUp(px, { t, n, picture, title = '', foot = 128, stage = true, home = { x: 133, foot } }) {
  const back = smooth(t / BACK_S), run = Math.max(0, t - BACK_S), away = gone(run, n), done = run - RUN_S - READ_S - IN_S, going = smooth(done / HOME_S);
  const top = foot - UP - TALL / 2, y = top + (TALL - PIC.h) / 2, near = px.lerp(W / PIC.w, 1, back);
  // the night the bow is taken in, or the plain dark a video's name is on
  if (stage) { px.sky(DARK, '#24476b'); px.stars(3); px.rect(DARK, 0, foot, W, H - foot); px.rect(GOLD, 0, foot, W, 2); } else px.rect(DARK, 0, 0, W, H);
  // the last picture fills the whole of this one, and is then further and further off
  px.view(back < 1 ? { k: near, x: -FIRST * (W / PIC.w) * (1 - back), y: -y * (W / PIC.w) * (1 - back) } : { k: 1, x: 0, y: 0 }, () => {
    const white = FIRST + n * EVERY - away, end = white + END;
    if (done < 0) px.clip([[MID, 0, W * 4, H]], () => {
      px.rect(INK, MID, top - 1, Math.round(end - MID), TALL + 2);
      if (white > MID) px.rect(FILM, MID, top, Math.round(white - MID), TALL);
      if (white < W) paintEnd(px, white, end, top, title);
      // its holes go by with it
      for (let x = MID + 11 - (Math.round(away) % 11); x < Math.min(W, end - 5); x += 11) for (const edge of [top + 3, top + TALL - 8]) px.rect(x >= white ? INK : CREAM, x, edge, 5, 5);
      for (let i = 0; i < n; i++) { const x = FIRST + i * EVERY - away; if (x < W && x + PIC.w > MID) picture(n - 1 - i, x, y, PIC.w, PIC.h); }
    });
    // as big as goes in whole or half pixels, or a line showed between them
    const size = Math.round(px.lerp(BIG, SMALL, going) * 2) / 2;
    winding(px, px.lerp(MID, home.x + 13 * SMALL, going), px.lerp(foot, home.foot, going) - (UP / BIG) * size, size, done < 0 ? away / 24 : null, run > RUN_S + READ_S);
  });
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
 * The end of `show` in `player`, on a page: its film wound up, where `winds()` says so as it ends, and then `bow` ({ lasts, draw(t, px, still, here) }),
 * with Reelie `here` already, at his `home` (reelieHome, bow.js). Held still, there is only the bow. As the player takes it (show.after).
 */
export function windUpThen(bow, { player, show, title, home, winds }) {
  const blank = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const picture = filmOf(player.g, { reel: show.reel, durations: show.durations, blank, sharp: () => player.canvas.width / W });
  let first = 0;   // how long it takes, this time
  return {
    ...bow,
    get lasts() { return first + bow.lasts; },
    draw(t, px, still) {
      if (t === 0 || still) first = !still && winds() ? WINDUP_S : 0;
      if (t < first && winds()) paintWindUp(px, { t, n: show.reel.scenes.length, picture, title, foot: home.foot - 2, home });
      else bow.draw(Math.max(0, t - first), px, still, first > 0);
    }
  };
}
