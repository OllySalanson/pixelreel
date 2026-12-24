// The ticket for what they are buying. It tears off out of the key they pressed on the prices page, and is at the head of whatever comes next: the way in, for
// somebody not signed in (door.js), and the step before paying (till.js). It is the front of the seat they pressed, green with a gold end, so nobody wonders
// if they pressed the right one, and Reelie, in the cap of somebody who takes tickets, is on its end. Whatever comes next is there, and can be pressed, from
// the first moment: the ticket lands on it, and holds nothing up. Where pictures are held still, it is simply there.

import { createKit } from '../../src/kit.js';
import { calm, onComfortChange } from './calm.js';
import { hopHeight, lookAt, reelie, REELIE } from './landscape.js';

const INK = '#1a1a24', GREEN = { deep: '#123c33', low: '#1a5245', base: '#24705c', mid: '#2e8a70', high: '#48ab8b', torn: '#c9efe0' }, GOLD = { lit: '#ffe591', base: '#ffcc4d', ray: '#ffd873', lip: '#c98a12' };
const CAP = ['...kkkkkkkkk...', '..krrrrrrrrrk..', '.krssrrrrrrxxk.', '.krsrrrrrrrxxk.', '.krsrrrrrrrxxk.', '.kyhyhyhyhyyok.', '..kkkkkkkkkkk..'];
const CAP_INKS = { k: INK, r: '#d63a3a', s: '#ff8a78', x: '#98222f', y: '#ffcc4d', h: '#fff0b0', o: '#c98a12' };
/** In cells: how much of the picture is over the ticket's own top edge, for the cap and for a hop, and how wide its gold end is. */
const OVER = 16, END = 37;
const FLIES = 380;

/** The paper itself, `w` cells by `h`: its left edge torn off a roll, and a gold end with a row of holes before it. */
export function paper(px, w, h, top = 0) {
  const holes = w - END, tooth = (y) => [2, 1, 0, 1][y % 4], near = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 < r * r;
  const on = (x, y) => y >= 1 && y < h - 1 && x >= 1 + tooth(y) && x < w - 1 && ![[w - 1, 0], [w - 1, h - 1]].some(([cx, cy]) => near(x, y, cx, cy, 4)) && ![0, h - 1].some((cy) => near(x, y, holes, cy, 4));
  const middle = [holes + END / 2, h * 0.55];
  const inkOf = (x, y) => {
    if (!on(x, y)) return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => on(x + a, y + b)) ? INK : null;
    if (x === holes) return y % 3 ? GOLD.base : INK;
    if (x > holes) return !on(x, y - 1) ? GOLD.lit : !on(x, y + 1) || !on(x, y + 2) ? GOLD.lip : Math.floor((Math.atan2(y - middle[1], x - middle[0]) / Math.PI) * 8 + 16) % 2 ? GOLD.ray : GOLD.base;
    if (!on(x - 1, y)) return GREEN.torn;
    if (!on(x, y - 1)) return GREEN.high;
    if (!on(x, y + 1) || !on(x, y + 2)) return GREEN.low;
    // a line all round it, with its corners off, as a ticket has
    const [l, r, t, b] = [6, holes - 5, 4, h - 6], across = x >= l && x <= r, down = y >= t && y <= b, corner = (x === l || x === r) && (y === t || y === b);
    return !corner && ((across && (y === t || y === b)) || (down && (x === l || x === r))) ? GREEN.mid : GREEN.base;
  };
  for (let y = 0; y < h; y++) for (let x = 0, from = 0, was = null; x <= w; x++) {
    const ink = x < w ? inkOf(x, y) : null;
    if (ink === was) continue;
    if (was) px.rect(was, from, top + y, x - from, 1);
    from = x; was = ink;
  }
}

/** Reelie on the end of it, his feet on row `foot`, in his cap. */
export function taker(px, x, foot, t, how) {
  const top = foot - REELIE.h, bob = (how.still ? 0 : Math.round(Math.sin(t * 2.2))) - how.hop;
  reelie(px, x, top, t, how);
  px.sprite(CAP, x + 6, top - 4 + bob, 1, false, CAP_INKS);
}

/** The ticket for `plan`, to be put where it goes: its words are the page's own, and the rest is drawn under them. */
export function ticketOf({ reels, price }) {
  const make = (tag, how = {}, ...inside) => { const one = Object.assign(document.createElement(tag), how); one.append(...inside); return one; };
  const canvas = make('canvas', { ariaHidden: 'true' }), g = canvas.getContext('2d'), px = createKit(g), begun = performance.now();
  const ticket = make('div', { className: 'ticket' }, canvas,
    make('p', { className: 'ticket-many' }, make('b', { textContent: reels }), ' reels'), make('p', { className: 'ticket-price' }, make('strong', { textContent: price }), ' a month'));
  let w = 0, h = 0, cell = 0, still = null, hopped = -1e6, pointer = null, ticking = false, seen = false;
  const paint = (now = performance.now()) => {
    if (!w) return;
    const box = canvas.getBoundingClientRect(), x = w - Math.round((END + REELIE.w) / 2), foot = OVER + h - 3;
    const look = calm() ? null : pointer ? lookAt(x + 13, foot - 15, (pointer[0] - box.left) / cell, (pointer[1] - box.top) / cell) : [-1, 0];   // at what they are buying
    g.setTransform(cell, 0, 0, cell, 0, 0); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, OVER + h);
    g.drawImage(still, 0, 0);
    taker(px, x, foot, (now - begun) / 1000, { still: calm(), look, hop: hopHeight((now - hopped) / 1000) });
  };
  const size = () => {
    const box = ticket.getBoundingClientRect(), each = parseFloat(getComputedStyle(ticket).getPropertyValue('--cell')) || 3, now = [Math.round(ticket.offsetWidth / each), Math.round(ticket.offsetHeight / each)];
    if (!box.width || (now[0] === w && now[1] === h && each === cell)) return;
    [w, h] = now; cell = each;
    Object.assign(canvas, { width: w * cell, height: (OVER + h) * cell });
    still = Object.assign(document.createElement('canvas'), { width: w, height: OVER + h });
    paper(createKit(still.getContext('2d')), w, h, OVER);
    paint();
    ticket.dataset.drawn = '';
  };
  const tick = () => {
    if (ticking || calm()) return;
    ticking = true; let last = 0;
    const frame = (now) => {
      if (!seen || calm() || !ticket.isConnected) { ticking = false; return; }
      requestAnimationFrame(frame);
      if (now - last < (now - hopped < 600 ? 32 : 125)) return;
      last = now; paint(now);
    };
    requestAnimationFrame(frame);
  };
  const cheer = () => { if (calm()) return; hopped = performance.now(); tick(); };
  ticket.addEventListener('cheer', cheer);
  ticket.addEventListener('pointerdown', cheer);
  const looks = (e) => { if (!ticket.isConnected) { removeEventListener('pointermove', looks); return; } pointer = [e.clientX, e.clientY]; };
  addEventListener('pointermove', looks, { passive: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(size).observe(ticket);   // without it, in an old browser, the words are there on plain green
  if (typeof IntersectionObserver === 'function') new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; tick(); }).observe(ticket);
  onComfortChange(() => { paint(); tick(); });
  return ticket;
}

/** Has the ticket for `plan` tear off out of `key`, which was at `from` as it was pressed, and land on `ticket`, which is in its place already. */
export function tearOff(from, ticket, plan) {
  const to = ticket.getBoundingClientRect();
  if (calm() || !from?.width || !to.width || !ticket.showPopover) return;
  const flying = ticketOf(plan), [x, y] = [from.left + from.width / 2 - to.left - to.width / 2, from.top + from.height / 2 - to.top - to.height / 2], small = Math.min(1, from.width / to.width);
  flying.popover = 'manual'; flying.ariaHidden = 'true';   // over everything, the panel for signing in too
  Object.assign(flying.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
  document.body.append(flying);
  flying.showPopover();
  ticket.style.visibility = 'hidden';
  flying.animate([
    { transform: `translate(${x}px, ${y}px) scale(${small})`, easing: 'steps(3)' },
    { transform: `translate(${x}px, ${y - from.height * 0.8}px) rotate(-8deg) scale(${small * 1.2})`, offset: 0.3, easing: 'steps(8)' },
    { transform: 'none' }
  ], { duration: FLIES }).finished.catch(() => {}).then(() => {
    flying.remove();
    ticket.style.visibility = '';
    ticket.dispatchEvent(new Event('cheer'));
  });
}
