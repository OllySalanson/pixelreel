// The end of a reel, before anybody takes a bow (bow.js): its last picture turns out to be one picture on a film, the whole of the
// story runs back past, and the film is wound on to Reelie, the white end of it last, with what this is written on it by hand, as
// on any film kept on a reel. DOM-free, so test/ draws it, and a video ends with it too (scripts/video.mjs).
import { SPRITES } from './sprites.js';

const INK = '#141b2d', FILM = '#0b0f1a', CREAM = '#fdf6e3', PAPER = '#f4efdc', WORN = '#d9d2b8', PEN = '#22408c';
/** How long the picture takes to be seen as one of many, all of them to go by, the white end to be read, and its last to go in; then Reelie to go to his place. */
const BACK_S = 0.45, RUN_S = 1.25, READ_S = 0.9, IN_S = 0.3, HOME_S = 0.3;
export const WINDUP_S = BACK_S + RUN_S + READ_S + IN_S + HOME_S;

/** The film: its top, how tall, how big a picture on it is and how far one is from the next; Reelie, how many times his own size, and his middle; how long the white end is. */
const TOP = 27, TALL = 82, PIC = { w: 104, h: 58.5 }, EVERY = 110, FIRST = 124, BIG = 4, MID = { x: 60, y: 68 }, END = 212;

const smooth = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** Reelie, his middle at x, y, `scale` times his own size, his reel turned by `turn` and his film by none: his face stays up. */
function winding(px, x, y, scale, turn, { gulp = 0, look = 0 } = {}) {
  const { rows, colours } = SPRITES.reelie;
  px.zoom(scale, x, y, () => {
    const left = Math.round(x) - 13, top = Math.round(y) - 13;
    px.sprite(rows, left, top, 1, false, colours);
    const cx = left + 13, cy = top + 13;
    if (turn !== null) {
      px.circle('#aebfd1', cx, cy, 11);
      for (let k = 0; k < 5; k++) { const a = turn + (k * 2 * Math.PI) / 5 - Math.PI / 2; px.circle('#2b3a52', cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 2); }
      px.circle('#1a1a1a', cx, cy, 7); px.circle('#ffcc4d', cx, cy, 6); px.rect('#ffe08a', cx - 3, cy - 6, 4, 1);
      for (const ex of [cx - 3, cx + 3]) px.rect('#1a1a1a', ex + look, cy - 2, 1, 2);
      px.rect('#1a1a1a', cx - 1, cy + 3, 3, 1 + gulp); if (!gulp) { px.rect('#1a1a1a', cx - 2, cy + 2, 1, 1); px.rect('#1a1a1a', cx + 2, cy + 2, 1, 1); }
    }
  });
}

/** How far the film has gone in at `t` seconds after the picture is seen as one of many, in picture pixels, for `n` pictures. */
function gone(t, n) {
  const start = FIRST + n * EVERY, read = start - 112, all = start + END - MID.x;
  if (t < RUN_S) return smooth(t / RUN_S) * read;
  if (t < RUN_S + READ_S) return read + ((t - RUN_S) / READ_S) * 6;
  const k = Math.min(1, (t - RUN_S - READ_S) / IN_S);
  return read + 6 + (all - read - 6) * k * k;
}

/**
 * Draws it, `t` seconds after the last scene, onto pixel kit `px`: `n` pictures, the last scene's first, each drawn by `picture(i, x, y, w, h)`
 * (`i` the scene's), then the white end with `name` and `title` on it. Reelie ends with his feet on `foot` and his left side at `home`.
 */
export function paintWindUp(px, { t, n, picture, name = 'PIXEL REEL', title = '', foot = 128, home = 133 }) {
  const { W, H } = px, near = W / PIC.w, back = smooth(t / BACK_S), run = Math.max(0, t - BACK_S), away = gone(run, n);
  px.sky('#0b1220', '#24476b');
  px.stars(3);
  const y = TOP + (TALL - PIC.h) / 2, all = FIRST + n * EVERY, leave = run - RUN_S - READ_S - IN_S, going = smooth(leave / HOME_S);
  px.rect('#0b1220', 0, foot, W, H - foot); px.rect('#ffcc4d', 0, foot, W, 2);
  const k = near + (1 - near) * back, seen = { k, x: -FIRST * near * (1 - back), y: -y * near * (1 - back) };
  px.view(back < 1 ? seen : { k: 1, x: 0, y: 0 }, () => {
    const end = all + END - away, white = all - away;
    if (leave <= 0) px.clip([[MID.x, 0, W * 3, H]], () => {
      px.rect(INK, MID.x, TOP - 1, Math.max(0, Math.round(end - MID.x)), TALL + 2);
      px.rect(FILM, MID.x, TOP, Math.max(0, Math.round(Math.min(end, white) - MID.x)), TALL);
      if (white < W) { px.rect(PAPER, Math.max(MID.x, white), TOP, Math.round(end - Math.max(MID.x, white)), TALL); px.rect(WORN, Math.max(MID.x, white), TOP + TALL - 11, Math.round(end - Math.max(MID.x, white)), 1); }
      // its holes, which go by with it
      for (let x = Math.floor(MID.x / 11) * 11 - (Math.round(away) % 11); x < Math.min(W, end - 5); x += 11) if (x > MID.x) for (const top of [TOP + 3, TOP + TALL - 8]) px.rect(x >= white ? INK : CREAM, x, top, 5, 5);
      for (let i = 0; i < n; i++) { const x = FIRST + i * EVERY - away; if (x < W && x + PIC.w > MID.x) picture(n - 1 - i, x, y, PIC.w, PIC.h); }
      if (white < W) {
        const size = 40, wide = px.textW(name, size), middle = white + 10 + wide / 2, two = Boolean(title);
        px.text(name, middle, TOP + (two ? 11 : 20), size, PEN, 'center');
        if (two) { let small = 20; while (small > 12 && px.textW(title, small) > END - 24) small -= 2; px.text(title, middle, TOP + 49, small, INK, 'center'); }
      }
    });
    const turn = leave > 0 ? null : away / 24, gulp = run > RUN_S + READ_S && leave < 0.05 ? 1 : 0;
    const scale = Math.round(px.lerp(BIG, 2, going) * 2) / 2, x = px.lerp(MID.x, home + 27, going), down = px.lerp(MID.y, foot - 29, going);
    winding(px, x, down, scale, turn, { gulp, look: run > 0 && turn !== null ? 1 : 0 });
  });
}
