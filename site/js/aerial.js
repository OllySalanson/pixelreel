// The aerial on the page for no internet (site/pages/offline.html). Reelie stands on top of the picture holding up a coat hanger, over the
// page's own cartoon, which is there and plays from the first moment. Moved along, he loses it in the fuzz and finds what else is on
// (channels.js). He is the handle of a slider laid over him, so a finger, a mouse and the arrow keys all move him; nothing waits for it.
import { calm } from './calm.js';
import { CHANNELS, DRAWINGS } from './channels.js';
import { reelFromData } from '../../src/format.js';
import { createKit, rand } from '../../src/kit.js';
import { SPRITES } from './sprites.js';

/** How near a channel's spot is all of it, and how far off nothing of it comes through, in hundredths of the way along. */
export const CLEAR = 4, REACH = 11;
const CELL = 4, COLS = 80, ROWS = 45, FRAME_MS = 80;
const GREYS = ['#10182b', '#1b2740', '#2c3a57', '#4b5a78', '#7e8ba3', '#c9cfd6'];

/** What the aerial gets at `at`: the nearest channel, by its place in CHANNELS, and how well it comes through, from 0 to 1. */
export function tunedTo(at, channels = CHANNELS) {
  const off = channels.map(({ spot }) => Math.abs(at - spot)), i = off.indexOf(Math.min(...off));
  return { i, signal: Math.max(0, Math.min(1, 1 - (off[i] - CLEAR) / (REACH - CLEAR))) };
}

/**
 * The fuzz over the picture, `t` seconds in: a cell of it is there unless the signal is through, and it goes a strip at a time as well as a
 * speck. Each speck changes twice a second or so, and never all at once, so it shimmers and does not flash (as signal.js's does).
 */
export function fuzzOver(px, t, signal) {
  if (signal >= 1) return;
  const beat = Math.floor(t * 9), clear = signal ** 1.3;
  for (let y = 0; y < ROWS; y++) {
    const torn = rand(y * 3.1 + Math.floor((beat + y) / 6) * 17) * 0.4;   // whole strips tear sooner than others
    for (let x = 0; x < COLS; x++) {
      const n = y * COLS + x, turn = Math.floor((beat + (n * 7) % 5) / 5);
      if (rand(n * 1.7 + turn * 613) < clear * (0.8 + torn)) continue;
      px.rect(GREYS[Math.floor(rand(n * 2.3 + turn * 311) * GREYS.length)], x * CELL, y * CELL, CELL, CELL);
    }
  }
}

/**
 * Reelie with a coat hanger held up, `at` (0 to 100) along the top, on a kit 320 wide and 66 high; `signal` lights its bars. He goes as far
 * each way as the slider's own handle does, which is 44 of those 320 wide (.aerial-dial in site/css/offline.css).
 */
export function reelieAt(px, t, at, signal) {
  const { colours, rows } = SPRITES.reelie, left = Math.round(8 + at / 100 * 276), top = 36 + (Math.floor(t * 3) % 2);
  const k = '#141b2d', wire = '#cfdbe7', cx = left + 14;
  // the hanger: a hook, two shoulders and a bar, held up by an arm
  px.rect(k, cx - 1, top - 14, 3, 16);
  const hy = top - 26;
  for (let i = 0; i < 15; i++) for (const side of [-1, 1]) px.rect(k, cx + side * i - 1, hy + Math.floor(i / 2) - 1, 3, 4);
  px.rect(k, cx - 16, hy + 7, 33, 4);
  for (let i = 0; i < 15; i++) for (const side of [-1, 1]) px.rect(wire, cx + side * i, hy + Math.floor(i / 2), 1, 2);
  px.rect(wire, cx - 15, hy + 8, 31, 2);
  px.rect(k, cx - 1, hy - 8, 3, 8); px.rect(k, cx + 1, hy - 9, 5, 3); px.rect(k, cx + 4, hy - 7, 3, 4);
  px.rect(wire, cx, hy - 7, 1, 7);
  // how much is coming in, as bars either side
  for (let i = 0; i < Math.round(signal * 3); i++) if ((Math.floor(t * 4) + i) % 5) for (const side of [-1, 1]) px.rect('#c8901c', cx + side * (22 + i * 7) - 1, hy - 3 - i * 2, 3, 12 + i * 4);
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') px.rect(colours[ch] ?? { k, y: '#ffcb4d' }[ch] ?? k, left + x, top + y, 1, 1); }));
}

/** What else is on, as scenes the player's own stage draws. */
export const scenesOn = () => reelFromData({
  format: 'pixelreel/1', title: 'What else is on', drawings: DRAWINGS,
  scenes: CHANNELS.filter(({ picture }) => picture).map(({ says, picture }) => ({ title: 'On now', caption: says, say: says, picture }))
}).scenes;

/** Puts him on top of the picture, and lets him be moved. */
export function startAerial(root = document.querySelector('[data-aerial]')) {
  if (!root) return;
  const dial = root.querySelector('.aerial-dial'), over = root.querySelector('.aerial-fuzz'), above = root.querySelector('.aerial-top'), says = root.querySelector('.aerial-says');
  const kits = [over, above].map((canvas) => { const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(3, 0, 0, 3, 0, 0); return { g, px: createKit(g), canvas }; });
  const scenes = [null, ...scenesOn()], home = says.textContent, born = performance.now();
  let on = 0, since = born, last = 0, moved = false, said = home;
  dial.addEventListener('input', () => { moved = true; });
  const frame = (now) => {
    requestAnimationFrame(frame);
    if (now - last < (calm() ? 250 : FRAME_MS) || document.hidden) return;
    last = now;
    const t = calm() ? 0 : (now - born) / 1000, at = Number(dial.value), { i, signal } = tunedTo(at);
    if (i !== on) { on = i; since = now; }
    const words = signal < 0.5 ? 'Nothing yet.' : CHANNELS[i].says ?? (moved ? 'Back again.' : home);
    if (said !== words) { said = says.textContent = words; dial.setAttribute('aria-valuetext', words); }   // by what was put there last, not by what stands there: a browser's translator changes that, and it was written again at every picture
    says.style.setProperty('--at', at / 100);
    says.classList.toggle('is-left', at >= 50);
    for (const { g, canvas } of kits) g.clearRect(0, 0, canvas.width, canvas.height);
    const { px } = kits[0], scene = scenes[i];
    if (scene && signal > 0) { px.still = calm(); scene.draw(calm() ? 6 : 1.2 + (now - since) / 1000 % 9, px, scene); }
    fuzzOver(px, t, signal);
    reelieAt(kits[1].px, t, at, signal);
  };
  requestAnimationFrame(frame);
}

if (globalThis.document?.querySelector('[data-aerial]')) startAerial();
