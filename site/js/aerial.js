// The hunt for a signal on the page for no internet (site/pages/offline.html). Reelie walks along the top of the picture holding up a
// coat hanger, wherever the slider or a finger on the picture goes. Somewhere along it is the one cartoon that is kept on the device:
// the nearer, the thinner the fuzz over it and the more bars lit. Held there a moment, the picture comes clear and has its Play key.
import { calm } from './calm.js';
import { createKit, rand } from '../../src/kit.js';
import { SPRITES } from './sprites.js';

/** How near is found, how far off anything at all comes through, both in hundredths of the way along, and how long it has to be held there, in ms. */
export const FOUND = 4, REACH = 34, HOLD_MS = 450;
const CELL = 4, COLS = 80, ROWS = 45, FRAME_MS = 80;
const GREYS = ['#10182b', '#1b2740', '#2c3a57', '#4b5a78', '#7e8ba3', '#c9cfd6'];

/** How good the signal is at `at`, from 0 to 1, where the picture is at `spot`. */
export const signalAt = (at, spot) => Math.max(0, 1 - Math.max(0, Math.abs(at - spot) - FOUND / 2) / REACH);

/** Where the picture is hidden this time: never under the aerial where it starts, nor right at an end. */
export const hiddenAt = (roll = Math.random()) => Math.round(38 + roll * 48);

/**
 * The fuzz over the picture, `t` seconds in: a cell of it is there unless the signal is through, and it goes a strip at a time as well as a
 * speck. Each speck changes twice a second or so, and never all at once, so it shimmers and does not flash (as signal.js's does).
 */
export function fuzzOver(px, t, signal) {
  const beat = Math.floor(t * 9), clear = signal ** 1.6;
  for (let y = 0; y < ROWS; y++) {
    const torn = rand(y * 3.1 + Math.floor((beat + y) / 6) * 17) * 0.5;   // whole strips tear sooner than others
    for (let x = 0; x < COLS; x++) {
      const n = y * COLS + x, turn = Math.floor((beat + (n * 7) % 5) / 5);
      if (rand(n * 1.7 + turn * 613) < clear * (0.75 + torn)) continue;
      px.rect(GREYS[Math.floor(rand(n * 2.3 + turn * 311) * GREYS.length)], x * CELL, y * CELL, CELL, CELL);
    }
  }
}

/** Reelie with a coat hanger held up, `at` (0 to 100) along the top, on a kit 320 wide and 80 high; `signal` lights its waves. */
export function reelieAt(px, t, at, signal, found = false) {
  const { colours, rows } = SPRITES.reelie, walk = Math.floor(t * 6) % 2, left = Math.round(20 + (at / 100) * 252), top = 50 + (found ? -Math.abs(Math.round(Math.sin(t * 9) * 4)) : walk ? 0 : 1);
  const k = '#141b2d', wire = '#cfdbe7', cx = left + 14;
  // the hanger: a hook, two shoulders and a bar, held up by an arm
  px.rect(k, cx - 1, top - 14, 3, 16);
  const hy = top - 26;
  for (let i = 0; i < 15; i++) for (const side of [-1, 1]) { px.rect(k, cx + side * i - 1, hy + Math.floor(i / 2) - 1, 3, 4); }
  px.rect(k, cx - 16, hy + 7, 33, 4);
  for (let i = 0; i < 15; i++) for (const side of [-1, 1]) px.rect(wire, cx + side * i, hy + Math.floor(i / 2), 1, 2);
  px.rect(wire, cx - 15, hy + 8, 31, 2);
  px.rect(k, cx - 1, hy - 8, 3, 8); px.rect(k, cx + 1, hy - 9, 5, 3); px.rect(k, cx + 4, hy - 7, 3, 4);
  px.rect(wire, cx, hy - 7, 1, 7);
  // how much is coming in, as arcs either side
  const lit = Math.round(signal * 3);
  for (let i = 0; i < lit; i++) if (found || (Math.floor(t * 8) + i) % 4) for (const side of [-1, 1]) { const x = cx + side * (22 + i * 7); px.rect('#c8901c', x - 1, hy - 3 - i * 2, 3, 12 + i * 4); }
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') px.rect(colours[ch] ?? { k, y: '#ffcb4d' }[ch] ?? k, left + x, top + y, 1, 1); }));
}

/** Wakes the hunt. */
export function startHunt(root = document.querySelector('[data-hunt]')) {
  if (!root) return;
  const dial = root.querySelector('.hunt-dial'), over = root.querySelector('.hunt-fuzz'), above = root.querySelector('.hunt-aerial'), ask = document.querySelector('[data-hunt-ask]');
  const kits = [over, above].map((canvas) => { const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(3, 0, 0, 3, 0, 0); return { g, px: createKit(g), canvas }; });
  const spot = hiddenAt(), born = performance.now();
  let at = Number(dial.value), since = null, found = 0, last = 0;
  const move = (to) => { at = Math.max(0, Math.min(100, to)); dial.value = String(at); };
  dial.addEventListener('input', () => { at = Number(dial.value); });
  // a finger or a mouse on the picture itself moves it too
  const point = (e) => { const { left, width } = over.getBoundingClientRect(); move(((e.clientX - left) / width) * 100); };
  over.addEventListener('pointerdown', (e) => { over.setPointerCapture(e.pointerId); point(e); });
  over.addEventListener('pointermove', (e) => { if (over.hasPointerCapture(e.pointerId)) point(e); });
  const got = (now) => {
    found = now;
    root.classList.add('is-found');
    ask.textContent = 'Found it. Press Play.';
    ask.parentElement.setAttribute('role', 'status');
    root.querySelector('.poster').focus({ preventScroll: true });
  };
  const frame = (now) => {
    if (found && now - found > 2500) return;
    requestAnimationFrame(frame);
    if (now - last < (calm() ? 250 : FRAME_MS)) return;
    last = now;
    const t = calm() ? 0 : (now - born) / 1000, signal = signalAt(at, spot);
    dial.setAttribute('aria-valuetext', signal > 0.9 ? 'Very near' : signal > 0.55 ? 'Nearer' : signal > 0.15 ? 'A little something' : 'No signal');
    if (Math.abs(at - spot) <= FOUND) { since ??= now; if (!found && now - since > HOLD_MS) got(now); } else since = null;
    for (const { g, canvas } of kits) g.clearRect(0, 0, canvas.width, canvas.height);
    if (!found) fuzzOver(kits[0].px, t, signal);
    reelieAt(kits[1].px, t, at, found ? 1 : signal, Boolean(found));
  };
  requestAnimationFrame(frame);
}

if (globalThis.document?.querySelector('[data-hunt]')) startHunt();
