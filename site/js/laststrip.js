// The end of a reel where nobody comes back on for a bow (quiet.js: anything typed, until it is known to be a moment to play): its last picture goes into the strip of film along
// which the wait hung its empty frames (making.js), and there is the whole of it, a frame for every scene, under what it said. Nobody moves, nobody jokes: the only pictures in
// it are the reel's own. Before it there was black (25 Dec 2026). DOM-free, so test/ draws it.
import { H, W } from '../../src/kit.js';
import { SKY_ROOM, skyWords } from './making.js';
import { filmOf } from './windup.js';

const FILM = '#0b0f1a', CREAM = '#fdf6e3', INK = '#141b2d', NIGHT = '#0b1220', TO_COME = '#1c2740';
/** How long, in seconds, the last picture takes to go into its place, and how far behind it each before it lights up. */
const IN_S = 0.7, EVERY_S = 0.07;
/** The middle of the strip, under the words and over the page's buttons (.reel-end in site.css, from line 128, as in the bow), and with no words. */
const UNDER = 100, ALONE = 130;
/** The widest a frame is, how far apart they are, how far the row stays from the sides, and how much film there is over and under a frame for its holes. */
const WIDEST = 60, GAP = 4, SIDE = 8, EDGE = 7;

/** Where the frames of `n` scenes go, their middle at `middle`: [x, y, w, h] each, a picture's shape, as wide as there is room for. */
export function lastFrames(n, middle = UNDER) {
  const w = Math.min(WIDEST, Math.floor((W - 2 * SIDE - (n - 1) * GAP) / n)), h = Math.round(w * 9 / 16), x0 = Math.round((W - (n * w + (n - 1) * GAP)) / 2);
  return Array.from({ length: n }, (_, i) => [x0 + i * (w + GAP), Math.round(middle - h / 2), w, h]);
}

/** Draws it on pixel kit `px`, `t` seconds after the last of `n` scenes, each drawn by `picture(i, x, y, w, h)` (filmOf), with `words` over it, what the reel said in one line, or none. */
export function paintLastStrip(px, { t = 0, n, picture, words = '', still = false }) {
  const at = still ? Infinity : t, k = px.EASE.inOut(px.clamp(at / IN_S, 0, 1)), frames = lastFrames(n, words ? UNDER : ALONE), [x, y, w, h] = frames[n - 1], top = y - EDGE, tall = h + 2 * EDGE;
  px.sky(NIGHT, '#24476b');
  px.stars(3);
  if (words) px.rect(NIGHT, 0, top + tall, W, H - top - tall);   // all under the film: a line of the sky was left between them
  px.rect(FILM, 0, top, W, tall);
  for (let hole = 4; hole < W; hole += 10) { px.rect(CREAM, hole, top + 2, 4, 3); px.rect(CREAM, hole, top + tall - 5, 4, 3); }
  // the ones before it light up from the last back, each as the film would have gone by
  frames.slice(0, -1).forEach((frame, i) => { if (at >= IN_S * 0.4 + (n - 2 - i) * EVERY_S) picture(i, ...frame); else px.rect(TO_COME, ...frame); });
  if (words && k === 1) {
    const { size, lines } = skyWords(px, words), [x0, y0, wide, high] = SKY_ROOM, first = y0 + Math.round((high - lines.length * (size - 1)) / 2);
    lines.forEach((line, j) => px.text(line, x0 + wide / 2, first + j * (size - 1), size, CREAM, 'center', INK));
  }
  picture(n - 1, ...[0, 0, W, H].map((from, i) => Math.round(px.lerp(from, [x, y, w, h][i], k))));
}

/** The end of `show` in `player`, on a page, with `words` over it or none, as the player takes it (show.after). */
export function lastStrip({ player, show, words = '' }) {
  const n = show.reel.scenes.length, blank = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const picture = filmOf(player.g, { reel: show.reel, get durations() { return show.durations; }, blank, sharp: () => player.canvas.width / W });
  return { lasts: IN_S + n * EVERY_S, room: words ? 0.28 : 0.34, draw: (t, px, still) => paintLastStrip(px, { t, n, picture, words, still }) };
}
