// The examples page (service/examples.mjs): a film on the wall plays, with no sound, while it is pointed at or has the keyboard, and stands still
// again after; the big ones play once as they come to the middle of the screen. Pressed, it opens its own page, which plays it at once (answer.js); one with no
// page yet goes to the box on the home page, which plays its reel (notes.js): no reel is made or played here.
import { calm, onComfortChange } from './calm.js';
import { FILM, momentOf, paintFilm, startFilms } from './films.js';
import { lookAt } from './landscape.js';
import { paintReelie } from './letter.js';
import { askToPlay } from './reels.js';
import { tabStorage } from './stored.js';
import { keepWords, WALL_ASKED } from './unsent.js';

/** How long a film takes to play once through, and how long one that is pointed at stands at its end before it goes round again. */
const RUNS_MS = 4200, HOLDS_MS = 1700;

export function startWall(wall) {
  const { films, load } = startFilms(), canvas = Object.assign(document.createElement('canvas'), { width: FILM.wide * 4, height: FILM.high * 4, className: 'asked-plays' });
  const g = canvas.getContext('2d');
  let on = null, frame = 0;
  const stop = () => { cancelAnimationFrame(frame); canvas.remove(); on = null; };
  /**
   * Plays the film of `one`, round and round; with `then`, once, and `then` is told: its last moment is the still under it, so nothing jumps as it goes. Where the film does not come, its
   * still stays and `then` is told so (false): waited for without end, one lost on a train kept all the others from playing (24 Dec 2026).
   */
  const play = (one, then = null) => {
    if (on === one || calm()) return;
    stop();
    on = one;
    load(Number(one.dataset.film) + 1).then(() => { if (on === one && !films[one.dataset.film]?.strip) { stop(); then?.(false); } });
    let began = 0;
    const step = (now) => {
      if (on !== one) return;
      const film = films[one.dataset.film];
      if (film?.strip) {
        began ||= now;
        if (then && now - began > RUNS_MS) { stop(); then(true); return; }
        paintFilm(g, film, { x: 0, y: 0, w: canvas.width, h: canvas.height }, momentOf(now - began, film.frames, { runs: RUNS_MS, ...(then ? {} : { holds: HOLDS_MS }) }));
        if (!canvas.isConnected) one.querySelector('img').after(canvas);
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const oneOf = (e) => e.target.closest?.('a.asked-one');   // not tomorrow's, which has no film yet (today.mjs)
  wall.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { const one = oneOf(e); if (one) play(one); else stop(); } });
  wall.addEventListener('pointerleave', stop);
  wall.addEventListener('focusin', (e) => { const one = oneOf(e); if (one?.matches(':focus-visible')) play(one); });
  wall.addEventListener('focusout', stop);
  // opened in a tab or a window of its own (Ctrl, Cmd, Shift), it is not asked for here: kept, it went into the box by itself the next time this tab came home (24 Dec 2026)
  wall.addEventListener('click', (e) => { const one = e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ? null : oneOf(e); if (one?.pathname.startsWith('/watch/')) askToPlay(tabStorage(), one.dataset.still); else if (one) keepWords(tabStorage(), WALL_ASKED, [one.dataset.asked, one.dataset.still]); });

  // Nobody can point on a phone, and nobody knows to on a laptop. So each big one plays by itself, once, as it first comes to the middle of the screen: one
  // at a time, the popcorn as the page opens. Never where movement or data is to be kept down
  const inMiddle = new Set(), seen = new WeakSet();
  const next = () => {
    const [one] = inMiddle;
    if (on || !one) return;
    inMiddle.delete(one); seen.add(one);
    play(one, (played) => { if (!played) seen.delete(one); next(); });   // one that did not come may play when it is next there
  };
  const wake = () => {
    if (calm() || navigator.connection?.saveData) return;
    const watch = new IntersectionObserver((all) => {
      for (const { target, isIntersecting } of all) { const one = target.closest('.asked-one'); if (isIntersecting && !seen.has(one)) inMiddle.add(one); else inMiddle.delete(one); }
      next();
    }, { rootMargin: '-30% 0px' });
    for (const img of wall.querySelectorAll('.asked-big .asked-one img')) watch.observe(img);
  };
  if (document.readyState === 'complete') wake(); else addEventListener('load', wake, { once: true });
}

/** Reelie, on top of the wall: he looks where the mouse or a finger is, and after a while at whoever is there. */
export function startLooking(small) {
  const g = small.getContext('2d');
  let at = null, forget = 0;
  const face = (shut = false) => {
    const box = small.getBoundingClientRect();
    paintReelie(g, { shut, look: calm() || !at ? null : lookAt(box.left + box.width / 2, box.top + box.height / 2, ...at) });
  };
  const blink = () => { if (!calm() && !document.hidden) { face(true); setTimeout(() => face(), 130); } setTimeout(blink, 2600 + Math.random() * 2600); };
  for (const kind of ['pointermove', 'pointerdown']) document.addEventListener(kind, ({ clientX, clientY }) => {
    at = [clientX, clientY];
    clearTimeout(forget);
    forget = setTimeout(() => { at = null; face(); }, 6000);
    face();
  }, { passive: true });
  onComfortChange(() => face());
  face();
  setTimeout(blink, 2000);
}

/**
 * Asks for the script of `today`, the day's three, once they are in sight: at once, or as somebody stops being new while the page is open. They signed in by email, or came
 * Back from their first reel, and pressed one of three keys that nothing had woken (25 Dec 2026). Where it does not come they go again: a lost script had the page loaded afresh,
 * and a photo just put in the box with it.
 */
export function wakesToday(today, { root = document.documentElement, shown = () => getComputedStyle(today).display !== 'none', get = () => import('./today.js'), Watch = MutationObserver } = {}) {
  let asked = false;
  const wake = () => { if (asked || !shown()) return; asked = true; seen.disconnect(); return get().catch(() => { today.hidden = true; }); }, seen = new Watch(wake);
  seen.observe(root, { attributes: true, attributeFilter: ['data-mine', 'data-account'] });
  return wake();
}

const page = globalThis.document?.querySelector('.asked');
if (page) {
  for (const wall of page.querySelectorAll('.asked-wall')) startWall(wall);   // and the day's three over it (today.js)
  const reelie = page.querySelector('.asked-reelie');   // on top of the whole wall, and not of the front page's cut of it
  if (reelie) startLooking(reelie);
  // over the front page's cut, the day's question is only for whoever has been here before (today.css): nobody new waits for its script
  const today = page.querySelector('.asked-cut > .today');
  if (today) wakesToday(today);
}
