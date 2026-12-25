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
/** In cells, how much of the picture is over the ticket's own top edge, for the cap and for a hop. */
const OVER = 16;
const FLIES = 380;

/** The paper itself, `w` cells by `h`: its left edge torn off a roll, and a gold end `end` wide with a row of holes before it. */
export function paper(px, w, h, end, top = 0) {
  const holes = w - end, bites = [[w - 1, 0], [w - 1, h - 1], [holes, 0], [holes, h - 1]], there = new Uint8Array((w + 2) * (h + 4));   // a cell of nothing all round, and two under
  for (let y = 1; y < h - 1; y++) for (let x = 1 + [2, 1, 0, 1][y % 4]; x < w - 1; x++) there[(y + 1) * (w + 2) + x + 1] = 1;
  for (const [cx, cy] of bites) for (let y = Math.max(0, cy - 3); y <= Math.min(h - 1, cy + 3); y++) for (let x = cx - 3; x <= Math.min(w - 1, cx + 3); x++) if ((x - cx) ** 2 + (y - cy) ** 2 < 16) there[(y + 1) * (w + 2) + x + 1] = 0;
  const on = (x, y) => there[(y + 1) * (w + 2) + x + 1] === 1;
  const middle = [holes + end / 2, h * 0.55];
  const inkOf = (x, y) => {
    if (!on(x, y)) return on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1) ? INK : null;
    if (x === holes) return y % 3 ? GOLD.base : INK;
    if (x > holes) return !on(x, y - 1) ? GOLD.lit : !on(x, y + 1) || !on(x, y + 2) ? GOLD.lip : Math.floor((Math.atan2(y - middle[1], x - middle[0]) / Math.PI) * 8 + 16) % 2 ? GOLD.ray : GOLD.base;
    if (!on(x - 1, y)) return GREEN.torn;
    if (!on(x, y - 1)) return GREEN.high;
    if (!on(x, y + 1) || !on(x, y + 2)) return GREEN.low;
    // a line all round it, with its corners off, as a ticket has
    const [l, r, t, b] = [5, holes - 4, 3, h - 5], across = x >= l && x <= r, down = y >= t && y <= b, corner = (x === l || x === r) && (y === t || y === b);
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

/** The ticket for what `seat` on the sofa is for (plansHtml, service/member.mjs), in that seat's own words, to be put where it goes: the rest is drawn under them. */
export function ticketOf(seat) {
  const make = (tag, how = {}, ...inside) => { const one = Object.assign(document.createElement(tag), how); one.append(...inside); return one; };
  const canvas = make('canvas', { ariaHidden: 'true' }), g = canvas.getContext('2d'), px = createKit(g), begun = performance.now();
  const ticket = make('div', { className: 'ticket' }, canvas, ...[['.seat-many', 'b'], ['.seat-price', 'strong']].map(([line, large]) => {
    const all = seat.querySelector(line).textContent, big = seat.querySelector(`${line} ${large}`).textContent;
    return all.startsWith(big) ? make('p', {}, make('b', { textContent: big }), all.slice(big.length)) : make('p', { textContent: all });   // a browser that translates the page may have put the price last
  }));
  let w = 0, h = 0, cell = 0, end = 0, still = null, hopped = -1e6, pointer = null, ticking = false, seen = false;
  const paint = (now = performance.now()) => {
    if (!w) return;
    const box = canvas.getBoundingClientRect(), x = w - Math.round((end + REELIE.w) / 2), foot = OVER + h - 3;
    const look = calm() ? null : pointer ? lookAt(x + 13, foot - 15, (pointer[0] - box.left) / cell, (pointer[1] - box.top) / cell) : [-1, 0];   // at what they are buying
    g.setTransform(cell, 0, 0, cell, 0, 0); g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, w, OVER + h);
    g.drawImage(still, 0, 0);
    if (end) taker(px, x, foot, (now - begun) / 1000, { still: calm(), look, hop: Math.floor(hopHeight((now - hopped) / 1000) / 2) });   // half a hop: the panel's own heading is over him
  };
  const size = () => {
    const [each, wide] = ['--cell', '--end'].map((name) => parseFloat(getComputedStyle(ticket).getPropertyValue(name))), now = [ticket.offsetWidth, ticket.offsetHeight].map((v) => Math.round(v / each));
    if (!now[0] || (now[0] === w && now[1] === h && each === cell)) return;
    [w, h] = now; cell = each; end = wide;
    Object.assign(canvas, { width: w * cell, height: (OVER + h) * cell });
    still = Object.assign(document.createElement('canvas'), { width: w, height: OVER + h });
    paper(createKit(still.getContext('2d')), w, h, end, OVER);
    paint();
    ticket.dataset.drawn = '';
  };
  const tick = () => {
    if (ticking || !seen || calm()) return;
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

/** Has the ticket for `seat` tear off out of its key, which was at `from` as it was pressed, and land on `ticket`, which is in its place already. */
export function tearOff(from, ticket, seat) {
  const to = ticket.getBoundingClientRect();
  if (calm() || !from?.width || !to.width || !ticket.showPopover) return;
  const flying = ticketOf(seat), [x, y] = [from.left + from.width / 2 - to.left - to.width / 2, from.top + from.height / 2 - to.top - to.height / 2], small = Math.min(1, from.width / to.width);
  flying.popover = 'manual'; flying.ariaHidden = 'true';   // over everything, the panel for signing in too
  Object.assign(flying.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
  ticket.after(flying);
  flying.showPopover?.();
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
