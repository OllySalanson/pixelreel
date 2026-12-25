// Leave now, beside who to ring where somebody may be hurt by whoever comes into the room (LEAVES in trouble-lines.js). One press, or Shift three times: the page is
// blank at once, nothing on it can be heard, what was typed goes, the reel they made goes from the service, and the weather is there instead, with nothing of this page
// behind its Back button. Closing the tab left the reel in the browser's history, for whoever looked there next to open and watch.
import { forgetCounted } from './count.js';
import { forgetPresses } from './door.js';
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

/** The reels still to go, { id, key, made }: asked to be deleted as somebody left, till the service has said they are gone. On no list a page shows. */
export const GOING = 'pixelreel-going', GOING_DAYS = 30;
const readGoing = (storage) => { try { const all = JSON.parse(storage?.getItem(GOING) ?? '[]'); return Array.isArray(all) ? all.filter((one) => typeof one?.id === 'string' && typeof one.key === 'string') : []; } catch { return []; } };
const writeGoing = (storage, reels) => { try { if (reels.length) storage?.setItem(GOING, JSON.stringify(reels)); else storage?.removeItem(GOING); } catch { /* nowhere to keep it */ } };

/**
 * Asks for every reel still to go to be deleted, by an asking that outlives the page. One the service could not delete just then, or that nobody could be reached about, stays to be asked for again
 * whenever a page of ours is opened: its key had gone from the device with the press, and nobody could delete it any more (25 Dec 2026).
 */
export function finishGoing({ storage = mineStorage(), ask = fetch, now = Date.now() } = {}) {
  const going = readGoing(storage), still = going.filter(({ made }) => now - made < GOING_DAYS * 86_400_000);
  if (still.length < going.length) writeGoing(storage, still);
  return Promise.all(still.map(async (reel) => {
    const how = await deleteMine(storage, reel, { ask: (url, init) => ask(url, { ...init, keepalive: true }) }).catch(() => 'unreached');
    if (how === 'deleted' || how === 'gone') writeGoing(storage, readGoing(storage).filter((one) => one.id !== reel.id));
    return how;
  }));
}

/** Lets go of a reel's number wherever this device or this tab keeps it. */
function forgetNumber(id, storage, tab) {
  forgetMine(storage, id); forgetAsked(tab, id); noteUrgent(tab, id, null); forgetCounted(id); forgetReel(id).catch(() => {});
  if (readAway(storage).some((one) => one.id === id)) writeAway(storage, readAway(storage).filter((one) => one.id !== id));
}

/**
 * Whether they left (leaveNow) while Make it waited for its `answer`, { id, key }, which came before the weather did, on a slow phone: the browser went to the reel's page, with what
 * they had typed, for whoever had come in (25 Dec 2026). Nothing of the answer is kept then, and the reel is asked to be deleted, as one on the page is.
 */
export function leftMeanwhile(answer, { doc = document, storage = mineStorage(), tab = tabStorage(), ask = fetch, online = () => navigator.onLine } = {}) {
  if (doc.documentElement.dataset.leaving === undefined) return false;
  if (typeof answer?.id === 'string' && typeof answer.key === 'string') {
    forgetNumber(answer.id, storage, tab);
    writeGoing(storage, [{ id: answer.id, key: answer.key, made: Date.now() }, ...readGoing(storage).filter((one) => one.id !== answer.id)]);
    if (online()) finishGoing({ storage, ask });
  }
  return true;
}

/** Lets go of everything of this page, and leaves it. `path` is the page's own address, for the reel made here, if it is one. */
export function leaveNow({ doc = document, path = location.pathname, storage = mineStorage(), tab = tabStorage(), ask = fetch, go = (to) => location.replace(to), online = () => navigator.onLine } = {}) {
  doc.documentElement.dataset.leaving = '';   // nothing of it is seen while the weather is on its way (site.css)
  doc.title = 'Weather';
  for (const reel of doc.querySelectorAll('.reel')) reel.pixelreel?.player?.pause?.();
  globalThis.speechSynthesis?.cancel?.();
  try { forgetWords(); } catch { /* it leaves all the same */ }
  forgetPresses();   // Make it pressed a moment ago, and nothing heard yet: the front page said to whoever opened it next that the reel was made, with a link (25 Dec 2026)
  const id = /^\/r\/([\w-]+)/.exec(path)?.[1], made = id ? madeHere(storage, id) : null;
  // its number too, wherever this device or this tab kept it: a number is a link, and one note beside it says somebody was shown who to ring
  if (id) forgetNumber(id, storage, tab);
  if (made) {
    writeGoing(storage, [{ id, key: made.key, made: Date.now() }, ...readGoing(storage).filter((one) => one.id !== id)]);
  }
  if (online()) finishGoing({ storage, ask });   // with no internet, the next time a page of ours is opened with some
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
  // one that would not go as they left: and its own page, opened from the browser's history before it has, is left as it was then
  const here = /^\/r\/([\w-]+)/.exec(location.pathname)?.[1], going = readGoing(mineStorage());
  if (going.some((one) => one.id === here)) leaveNow();
  else if (going.length) finishGoing();
}
