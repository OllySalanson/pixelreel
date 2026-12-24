// A telly with nothing on it. The test card on a page that is not there, <canvas data-signal>: the player's own "no signal"
// picture, flickering. And on the page of a reel that has gone, <canvas data-signal="fuzz">: what an old telly showed between
// channels, its specks that were the glow of the Big Bang in gold. Both held still when calm.
import { calm, onComfortChange } from './calm.js';
import { fitCanvas } from './player.js';
import { createKit, H, rand, W } from '../../src/kit.js';
import { noSignal } from '../../src/pictures.js';

const FRAME_MS = 80;

const CELL = 3;   // one drawn pixel, as everywhere on the site: the set is drawn on a grid of them
const SCREEN = { x: 6, y: 13, cols: 72, rows: 39 };
const GREYS = ['#10182b', '#1b2740', '#2c3a57', '#4b5a78', '#7e8ba3', '#c9cfd6'], MOST = [0.3, 0.54, 0.73, 0.87, 0.96, 1];
const GOLDS = ['#7a5a16', '#ffcb4d', '#ffe9a6'], RISE = [0, 1, 2, 1, 0];
/** How much of an old telly's fuzz was the glow of the Big Bang: about one speck in every hundred. */
export const GLOW = 0.01;
const LIVES = 3.2, TOLD = 4.5, QUIET = 3, SAYS = ['This one is 13.8 billion years old', 'So is this one', 'And this one'];

/**
 * What is on the screen `t` seconds in: a place in GREYS or GOLDS for each of its cells. Each grey speck changes twice a second or so, and
 * never all at once, so the screen shimmers and does not flash. The gold ones come and go slowly, for an eye to find; `told` is the one
 * that is spoken of, near the middle, which holds still while it is: { x, y, says }.
 */
export function fuzz(t) {
  const { cols, rows } = SCREEN, cells = new Uint8Array(cols * rows), beat = Math.floor(t * 9);
  for (let i = 0; i < cells.length; i++) {
    const much = rand(i * 1.7 + Math.floor((beat + (i * 7) % 5) / 5) * 613);
    cells[i] = MOST.findIndex((most) => much <= most);
  }
  const many = Math.round(cells.length * GLOW) - 1;
  for (let k = 0; k < many; k++) {
    const life = t / LIVES + k / many, n = Math.floor(life);
    const x = Math.floor(rand(k * 31 + n * 101) * cols), y = Math.floor(rand(k * 57 + n * 211 + 0.5) * rows);
    cells[y * cols + x] = GREYS.length + RISE[Math.floor((life % 1) * RISE.length)];
  }
  const turn = Math.floor(t / TOLD), told = { x: Math.floor(cols * (0.25 + rand(turn * 17 + 3) * 0.5)), y: Math.floor(rows * (0.5 + rand(turn * 29 + 7) * 0.4)), says: SAYS[turn % SAYS.length] };
  cells[told.y * cols + told.x] = GREYS.length + 1;
  return { cells, told };
}

/** An old set, its aerial up, with the fuzz on it (fuzz), `t` seconds in, on the kit `px`; for its first QUIET it says only that there is no signal, as that is what somebody sent here has to know. Round it the page shows through: on `dark` paper a dark aerial could not be seen. */
export function telly(t, px, dark = false) {
  const box = (colour, x, y, w, h) => px.rect(colour, x * CELL, y * CELL, w * CELL, h * CELL);
  const LINE = '#141b2d', AERIAL = dark ? '#c9cfd6' : LINE, WOOD = '#a4683f', LIT = '#c98f56', SHADE = '#7a4a2c', CREAM = '#f3e6cf';
  for (let i = 0; i < 9; i++) { box(AERIAL, 48 - Math.round(i * 1.6), 8 - i, 2, 1); box(AERIAL, 56 + Math.round(i * 1.2), 8 - i, 2, 1); }
  box(AERIAL, 47, 8, 12, 2);
  for (const x of [14, 84]) box(LINE, x, 56, 8, 4);
  box(LINE, 3, 9, 100, 47); box(LINE, 2, 10, 102, 45);
  box(WOOD, 3, 10, 100, 45); box(LIT, 3, 10, 100, 1); box(SHADE, 3, 53, 100, 2);
  // the screen, its corners cut
  box(LINE, SCREEN.x, SCREEN.y - 1, SCREEN.cols, SCREEN.rows + 2); box(LINE, SCREEN.x - 1, SCREEN.y, SCREEN.cols + 2, SCREEN.rows);
  const { cells, told } = fuzz(t);
  px.grid(cells, SCREEN.cols, [...GREYS, ...GOLDS], SCREEN.x * CELL, SCREEN.y * CELL, CELL);
  for (const [x, y] of [[0, 0], [SCREEN.cols - 1, 0], [0, SCREEN.rows - 1], [SCREEN.cols - 1, SCREEN.rows - 1]]) box(LINE, SCREEN.x + x, SCREEN.y + y, 1, 1);
  // and what a set says in its corner when nothing comes in, on a plate of its own: on the fuzz itself it could not be read
  const plate = Math.ceil((px.textW('NO SIGNAL', 16) + 8) / CELL);
  box(LINE, SCREEN.x + 1, SCREEN.y + 1, plate, 6);
  px.text('NO SIGNAL', (SCREEN.x + 1) * CELL + 4, (SCREEN.y + 1) * CELL + 1, 16, GOLDS[1]);
  // two dials, each turned its own way, and what the sound comes out of
  for (const [y, turned] of [[14, [5, 2]], [27, [7, 3]]]) {
    for (const [colour, all] of [[LINE, [[3, 0, 5, 11], [0, 3, 11, 5], [2, 1, 7, 9], [1, 2, 9, 7]]], [CREAM, [[3, 1, 5, 9], [1, 3, 9, 5], [2, 2, 7, 7]]]]) for (const [dx, dy, w, h] of all) box(colour, 86 + dx, y + dy, w, h);
    box(LINE, 86 + turned[0], y + turned[1], 1, 3);
  }
  for (let y = 42; y < 51; y += 2) box(SHADE, 83, y, 17, 1);
  if (t < QUIET) return;
  // the speck that is spoken of, in a ring, and what is said of it
  const x = SCREEN.x + told.x, y = SCREEN.y + told.y;
  box(GREYS[0], x - 1, y - 1, 3, 3); box(GOLDS[1], x, y, 1, 1);
  for (const [dx, dy, w, h] of [[-1, -2, 3, 1], [-1, 2, 3, 1], [-2, -1, 1, 3], [2, -1, 1, 3]]) box(GOLDS[1], x + dx, y + dy, w, h);
  const wide = px.textW(told.says, 16) + 10, left = (SCREEN.x + 1) * CELL, right = (SCREEN.x + SCREEN.cols - 1) * CELL;
  px.bubble(told.says, Math.max(left, Math.min(right - wide, x * CELL - wide / 2)), (y - 3) * CELL - 26, 16, x * CELL + 1, '#fffcf2', LINE, 200);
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
    const fuzzy = canvas.dataset.signal === 'fuzz', t = calm() ? (fuzzy ? QUIET : 0) : (now - born) / 1000;
    if (fuzzy) { g.clearRect(0, 0, W, H); telly(t, px, document.documentElement.dataset.paper === 'night'); } else noSignal(t, px);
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
