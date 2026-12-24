// Leave now, beside who to ring where somebody may be hurt by whoever comes into the room (LEAVES in trouble-lines.js). One press, or Shift three times: the page is
// blank at once, nothing on it can be heard, what was typed goes, the reel they made goes from the service, and the weather is there instead, with nothing of this page
// behind its Back button. Closing the tab left the reel in the browser's history, for whoever looked there next to open and watch.
import { forgetCounted } from './count.js';
import { forgetReel } from './kept.js';
import { deleteMine, forgetMine, madeHere, mineStorage, readAway, writeAway } from './mine.js';
import { forgetAsked } from './notes.js';
import { tabStorage } from './stored.js';
import { forgetWords } from './unsent.js';
import { noteUrgent } from './urgent.js';

/** Where it goes, as the government's own services do: a page nobody has to explain, that is the same whoever opens it. */
export const WEATHER = 'https://www.bbc.co.uk/weather';
/** How many presses of Shift, with nothing pressed between them, in how long. */
export const SHIFTS = 3, SHIFTS_MS = 5000;

/** Counts presses of Shift: `press(key, now)` says whether that was the last of SHIFTS in a row. One held down is one. */
export function shiftCount() {
  let times = [];
  return (key, now) => {
    if (key !== 'Shift') { times = []; return false; }
    times = [...times.filter((at) => now - at < SHIFTS_MS), now];
    if (times.length < SHIFTS) return false;
    times = [];
    return true;
  };
}

/** Lets go of everything of this page, and leaves it. `path` is the page's own address, for the reel made here, if it is one. */
export function leaveNow({ doc = document, path = location.pathname, storage = mineStorage(), tab = tabStorage(), ask = fetch, go = (to) => location.replace(to), online = () => navigator.onLine } = {}) {
  doc.documentElement.dataset.left = '';   // nothing of it is seen while the weather is on its way (site.css)
  doc.title = 'Weather';
  for (const reel of doc.querySelectorAll('.reel')) reel.pixelreel?.player?.pause?.();
  globalThis.speechSynthesis?.cancel?.();
  try { forgetWords(); } catch { /* it leaves all the same */ }
  const id = /^\/r\/([\w-]+)/.exec(path)?.[1], made = id ? madeHere(storage, id) : null;
  // its number too, wherever this device or this tab kept it: a number is a link, and one note beside it says somebody was shown who to ring
  if (id) { forgetMine(storage, id); forgetAsked(tab, id); noteUrgent(tab, id, null); forgetCounted(id); forgetReel(id).catch(() => {}); }
  // the asking goes on after the page has gone. With no internet it cannot, so its key is kept, on no list, and its own page can still delete it
  if (made && online()) { deleteMine(storage, made, { ask: (url, how) => ask(url, { ...how, keepalive: true }) }).catch(() => {}); writeAway(storage, readAway(storage).filter((one) => one.id !== id)); }
  go(WEATHER);
}

/** Wakes the key wherever who to ring is said, now or later, and keeps it in sight: further down the page than it, the key itself stays at the top of the screen. */
export function startLeaving() {
  const pressed = shiftCount(), key = () => document.querySelector('.leave');
  document.addEventListener('click', (e) => { if (e.target.closest?.('[data-leave]')) leaveNow(); });
  document.addEventListener('keydown', (e) => { if (!e.repeat && pressed(e.key, performance.now()) && key()?.getClientRects().length) leaveNow(); }, true);
  let seen = null;
  const watcher = globalThis.IntersectionObserver ? new IntersectionObserver((all) => { for (const { target, isIntersecting, boundingClientRect: at } of all) target.classList.toggle('is-off', !isIntersecting && at.height > 0 && at.top < 0); }) : null;
  const look = () => { const now = key(); if (now === seen) return; if (seen) watcher?.unobserve(seen); seen = now; if (now) watcher?.observe(now); };
  for (const holder of document.querySelectorAll('#watch-urgent, #watch-maybe, #mynotes-urgent')) new MutationObserver(look).observe(holder, { childList: true });
  look();
}
