// A film on the home page's first screen: a letter turns into its cartoon by itself, silent, and a press plays it with its voice.
import { calm, onComfortChange } from './calm.js';
import { lookAt } from './landscape.js';
import { INK, paintCrumbs, paintEating, paintReelie, SIZE, sized } from './letter.js';
import { loadReel } from './reels.js';
import { createKit, H, W } from '../../src/kit.js';

const FRAME_MS = 44, HOLD_MS = 2200;
const TURN = { 1: 2700, 2: 1500, 3: 2300 };   // how long the letter takes to turn into the film
const clamp = (v) => Math.max(0, Math.min(1, v)), ease = (v) => (v < 0.5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2), out = (v) => 1 - (1 - v) ** 3;

export function startFirst(holder = document.getElementById('first-film')) {
  if (!holder) return;
  const $ = (name) => holder.querySelector(`.ff-${name}`), film = $('film'), g = film.getContext('2d'), px = createKit(g);
  const way = holder.dataset.way = new URLSearchParams(location.search).get('way') ?? holder.dataset.way ?? '3';
  document.getElementById('make').dataset.way = way;
  const frame = $('frame'), letter = $('letter'), says = $('says'), reelie = $('reelie').getContext('2d'), eats = $('eats'), ex = eats.getContext('2d');
  const small = Object.assign(document.createElement('canvas'), { width: SIZE, height: 33 });
  let show = null, from = null, held = null, seen = true, last = 0, eyes = null, scene = -1, dragged = null, turn = 0;
  const at = (ms) => { let i = 0; for (const span of show.line.spans) { if (ms < span || i === show.line.spans.length - 1) return { i, ms: Math.min(ms, span) }; ms -= span; i++; } return { i: 0, ms: 0 }; };
  const draw = (ms) => {
    const { i, ms: into } = at(ms), s = show.reel.scenes[i], sharp = Math.min(3, devicePixelRatio || 1), box = film.getBoundingClientRect();
    if (film.offsetWidth && film.width !== Math.round(film.offsetWidth * sharp)) { film.width = Math.round(film.offsetWidth * sharp); film.height = Math.round(film.offsetHeight * sharp); }
    if (!box.width) return;
    g.setTransform(film.width / W, 0, 0, film.height / H, 0, 0); g.imageSmoothingEnabled = false;
    s.draw(into / 1000, px, s);
    if (i !== scene) { scene = i; says.textContent = s.caption ?? ''; }
  };
  const face = (o = {}) => paintReelie(reelie, { look: eyes, ...o });
  /** Where the letter has got to, `p` of the way to being the film (0 to 1). */
  const turned = (p, now) => {
    holder.dataset.p = p >= 1 ? 'film' : p > 0 ? 'turning' : 'letter';
    if (way === '3') {
      // he rolls across the bottom of the picture, and at its end steps down to where he stands
      const roll = clamp((p - 0.25) / 0.6), down = clamp((p - 0.85) / 0.15), x = roll, box = frame.getBoundingClientRect(), him = $('reelie');
      const foot = him.offsetLeft, floor = him.offsetTop + him.parentElement.offsetTop - (frame.offsetHeight - him.offsetHeight);
      frame.style.setProperty('--seam', `${(ease(x) * 100).toFixed(2)}%`);
      const at = ease(x) * box.width - him.offsetWidth / 2, go = ease(down);
      him.style.setProperty('--x', `${Math.round((at - foot) * (1 - go))}px`);
      him.style.setProperty('--y', `${Math.round(-floor * (1 - go) - Math.sin(go * Math.PI) * 14)}px`);
      face({ turn: ease(x) * box.width / (him.offsetWidth / 2), look: p < 1 ? [1, 0] : eyes, shut: now % 3700 > 3580 });
    } else if (way === '2') {
      const q = clamp((p - 0.6) / 0.4);
      frame.style.setProperty('--open', q);
      face({ shut: now % 3700 > 3580 });
    } else {
      const { box, sharp } = sized(eats, ex);
      ex.clearRect(0, 0, box.width, box.height);
      const s = box.width < 420 ? 2 : 3, wide = SIZE * s, high = 33 * s, r = { x: 0, y: box.height - high - Math.round(($('foot').offsetHeight - high) / 2), s, wide, high };
      const mouth = { x: r.x + 15.5 * s, y: r.y + 19 * s }, GONE = 0.6, chewing = p > GONE && p < 0.84, munch = chewing ? Math.sin((p - GONE) * 90) : 0;
      const w = Math.round(box.height * 0.62), places = { tall: true, reelie: r, mouth, letter: { x: Math.round((box.width - w) * 0.4), y: 0, w }, film: { x: 0, y: 0, w: box.width, h: box.height } };
      const grown = out(clamp((p - 0.84) / 0.16));
      frame.style.setProperty('--grown', grown);
      paintReelie(small.getContext('2d'), { turn: p > 0 && p < 1 ? p * 14 : 0, open: p < GONE ? clamp(p * 8) : 0, full: chewing, shut: chewing || now % 3700 > 3580, side: chewing ? (munch < 0 ? -1 : 1) : 0, look: eyes });
      if (p < GONE) paintEating(ex, places, { gone: ease(clamp((p - 0.2) / (GONE - 0.2))) || null, letter, small, sharp });
      else { ex.imageSmoothingEnabled = false; ex.drawImage(small, 0, 0, SIZE, 33, r.x, r.y + Math.round(munch * 2), wide, high); if (chewing) paintCrumbs(ex, places, (p - GONE) * 7); }
    }
  };
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!seen || now - last < FRAME_MS || held !== null || document.querySelector('dialog[open]')) { if (from !== null && now - last > 500) { from += now - last; last = now; } return; }
    last = now;
    from ??= now;
    const long = TURN[way], whole = long + show.line.total + HOLD_MS, t = (now - from) % whole, start = way === '3' ? long * 0.25 : way === '2' ? long * 0.6 : long * 0.84;
    turned(clamp(t / long), now);
    draw(Math.max(0, Math.min(show.line.total - 1, t - start)));
  };
  document.addEventListener('pointermove', ({ clientX, clientY }) => {
    const b = $('reelie').getBoundingClientRect(); if (b.width) eyes = lookAt(0, 0, (clientX - b.left - b.width / 2) / 3, (clientY - b.top - b.height / 2) / 3);
  }, { passive: true });
  $('hold').addEventListener('click', ({ currentTarget: key }) => {
    held = held === null ? performance.now() : null; if (held === null) last = performance.now();
    key.setAttribute('aria-pressed', held !== null);
  });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(holder);
  Promise.all([loadReel(holder.dataset.film), letter.decode?.().catch(() => {}), document.fonts?.load("20px 'Orange Kid'")]).then(([it]) => {
    show = it;
    if (calm()) { turned(1, 0); draw(show.line.spans[0] - 100); return; }
    holder.dataset.on = ''; last = performance.now(); requestAnimationFrame(tick);
  });
  onComfortChange(() => {});
}
void INK;
if (globalThis.document) startFirst();
