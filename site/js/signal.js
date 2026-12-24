// A telly with nothing on it. The test card on a page that is not there, <canvas data-signal>: the player's own "no signal"
// picture, flickering. And on the page of a reel that has gone, <canvas data-signal="fuzz">: what an old telly showed between
// channels, its specks that were the glow of the Big Bang in gold. Both held still when calm.
import { calm, onComfortChange } from './calm.js';
import { fitCanvas } from './player.js';
import { createKit, H, rand, W } from '../../src/kit.js';
import { noSignal } from '../../src/pictures.js';

const FRAME_MS = 80;

const CELL = 3, COLS = Math.ceil(W / CELL), ROWS = H / CELL;   // one drawn pixel, as everywhere on the site
const FUZZ = ['#10182b', '#1b2740', '#2c3a57', '#4b5a78', '#7e8ba3', '#c9cfd6'], MOST = [0.3, 0.54, 0.73, 0.87, 0.96, 1];
/** How much of an old telly's fuzz was the glow of the Big Bang: about one speck in every hundred, as NASA and others say it. */
export const GLOW = 0.01;
const GOLDS = ['#7a5a16', '#ffcb4d', '#ffe9a6', '#ffcb4d', '#7a5a16'], LIVES = 3.2, TAG = 'This one is 13.8 billion years old';

/**
 * An old telly's fuzz, `t` seconds in, on the kit `px`. Each grey speck changes a few times a second, never all at once, so the picture
 * shimmers and does not flash. The gold ones come and go slowly, so that an eye can find them, and one at a time has a line to it
 * that says how old it is.
 */
export function fuzz(t, px) {
  const beat = Math.floor(t * 9);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x, much = rand(i * 1.7 + Math.floor((beat + (i * 7) % 5) / 5) * 613);
      px.rect(FUZZ[MOST.findIndex((most) => much <= most)], x * CELL, y * CELL, CELL, CELL);
    }
  }
  const many = Math.round(COLS * ROWS * GLOW), life = (k) => t / LIVES + k / many;
  /** Where speck `k` is now, on the grid, away from the edges; and how far through its life. */
  const speck = (k) => { const n = Math.floor(life(k)); return { x: 2 + Math.floor(rand(k * 31 + n * 101) * (COLS - 4)), y: 2 + Math.floor(rand(k * 57 + n * 211 + 0.5) * (ROWS - 4)), at: life(k) % 1 }; };
  for (let k = 0; k < many; k++) {
    const { x, y, at } = speck(k);
    px.rect(GOLDS[Math.floor(at * GOLDS.length)], x * CELL, y * CELL, CELL, CELL);
  }
  tag(t, px, speck);
}

/** The line to one gold speck, and what it says of it. The next speck is one near the middle, so the words are always whole. */
function tag(t, px, speck) {
  const x0 = COLS * 0.3, x1 = COLS * 0.7, y0 = ROWS * 0.35, y1 = ROWS * 0.85;
  let best = null;
  for (let k = 0; k < Math.round(COLS * ROWS * GLOW); k++) { const one = speck(k); if (one.x > x0 && one.x < x1 && one.y > y0 && one.y < y1 && one.at > 0.12 && one.at < 0.88 && (!best || one.at > best.at)) best = one; }
  if (!best) return;
  const x = best.x * CELL, y = best.y * CELL;
  px.frame?.('#ffcb4d', x - 3, y - 3, CELL + 6, CELL + 6);
  px.bubble(TAG, W / 2 - px.textW(TAG, 12) / 2 - 5, y - 32, 12, x + 1, '#fffcf2', '#141b2d', 260);
}

export function startSignal() {
  const canvas = document.querySelector('canvas[data-signal]');
  if (!canvas) return;
  const g = canvas.getContext('2d'), px = createKit(g), born = performance.now();
  let last = 0, ticking = false;
  const paint = (now) => {
    fitCanvas(canvas);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    g.imageSmoothingEnabled = false;
    const t = calm() ? 0 : (now - born) / 1000;
    if (canvas.dataset.signal === 'fuzz') fuzz(t, px); else noSignal(t, px);
  };
  const frame = (now) => {
    if (calm() || document.hidden) { ticking = false; paint(now); return; }
    requestAnimationFrame(frame);
    if (now - last < FRAME_MS) return;
    last = now;
    paint(now);
  };
  const wake = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  onComfortChange(wake);
  document.addEventListener('visibilitychange', wake);
  // the pixel font arrives after the first frame: draw again with it
  document.fonts?.ready.then(() => paint(performance.now()));
  wake();
}
