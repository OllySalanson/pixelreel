// The question of the day, on the front page and the examples page (service/today.mjs): press one of the three, the lamp goes along them and stops at whoever did it, and the way to hear
// why comes in the place of their names. Which was pressed is kept in this tab alone, so that coming back from the answer it is still answered.
import { calm } from './calm.js';
import { count } from './count.js';
import { backWhen } from './given.js';
import { within } from './older.js';
import { wakes } from './onepress.js';
import { askToPlay } from './reels.js';
import { tabStorage } from './stored.js';

/** How long the lamp stays on each as it goes along, in ms, and where the tab keeps which was pressed. */
export const SWEEP_MS = 450, TODAY = 'pixelreel-today';
/** Where the tab keeps when it last asked for the day's page again, and how long before it may ask once more. */
export const ASKED_AGAIN = `${TODAY}-again`, ASKS_AGAIN_MS = 3600_000;

/** The day it is in London, as the service has it (dayIn). Put together from its parts, as browsers do not all write a whole date in the same order. */
export function londonDay(now = Date.now()) {
  const { year, month, day } = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/London' }).formatToParts(now).map(({ type, value }) => [type, value]));
  return `${year}-${month}-${day}`;
}

/** When the question after `day`'s comes, in ms: the midnight in London that ends it, summer or winter. */
export const nextAt = (day) => [3600_000, 0].map((summer) => Date.parse(day) + 86_400_000 - summer).find((at) => londonDay(at) !== day && londonDay(at - 1) === day);

/** Says when tomorrow's comes where that is not at midnight: in Los Angeles it is at 4 pm, and whoever came back "tomorrow" morning in Sydney had last night's again. */
export function saysWhen(wall, at = {}) {
  const words = wall.querySelector('[data-comes]'), comes = backWhen(nextAt(wall.dataset.day), at);
  if (words && /^from (?!midnight)/.test(comes)) words.textContent = `Come back ${comes}.`;
}

/** Wakes the three of `wall`, the list they stand in, or of the small one under the box on a phone. Gives `press`, which says who did it once somebody has pressed the one at `at`, and tells `tells` which. */
export function startToday(wall, { storage = tabStorage(), tells = null, wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }) } = {}) {
  const { day } = wall.dataset, stage = wall.querySelector('.today-now, .first-now'), three = [...stage.querySelectorAll('.today-who, .first-who')], says = stage.querySelector('[role="status"]'), why = stage.querySelector('.asked-why, .first-why'), did = three.findIndex((one) => 'did' in one.dataset);
  let pressed = false;
  const lamp = (at) => { stage.dataset.lamp = ''; three.forEach((one, i) => one.classList.toggle('is-lit', i === at)); };
  const press = async (at, { again = false } = {}) => {
    if (pressed) return;
    pressed = true;
    const held = stage.contains(document.activeElement);
    if (again || calm()) stage.dataset.still = '';
    for (const one of three) one.disabled = true;
    if (!again) { try { storage?.setItem(TODAY, `${day} ${at}`); } catch { /* it is asked again */ } tells?.(at); }
    if (!('still' in stage.dataset)) for (let i = 0; i < three.length; i++) { lamp(i); await wait(SWEEP_MS); }
    lamp(did);
    // the key that had the keyboard is gone; and where they have moved it on themselves meanwhile, it stays there
    const moves = held && (!document.activeElement || document.activeElement === document.body || stage.contains(document.activeElement));
    if (moves) says.removeAttribute('role');   // the key it goes to is described by the same words, which a screen reader would say twice
    says.textContent = `${three[at].dataset.says} ${why.dataset.it}`;
    stage.dataset.said = String(at);
    // under the box it comes in the place of one that neither did it nor was pressed, and the one pressed is crossed out
    if ('gives' in stage.dataset) {
      const gives = three[[2, 1, 0].find((i) => i !== at && i !== did)];
      three[at].dataset.picked = '';
      gives.hidden = true;
      gives.before(why);
      why.hidden = false;
    }
    if (moves) why.focus({ preventScroll: true });
  };
  three.forEach((one, i) => one.addEventListener('click', () => press(i)));
  why.addEventListener('click', (e) => { if (!(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) askToPlay(storage, why.dataset.still); });
  let kept = null;
  try { kept = storage?.getItem(TODAY)?.split(' '); } catch { /* a browser that keeps nothing */ }
  if (kept?.[0] === day && three[kept[1]]) press(Number(kept[1]), { again: true });
  for (const one of three) wakes(one);
  return { press };
}

/** Wakes the wall's three, and the same three under the box where the page has them (`first`): a guess at either is a guess at both, as the arrow round may bring the other up. */
export function startBoth(wall, first, more = {}) {
  const both = [wall, ...first ? [first] : []].map((one, i) => startToday(one, { ...more, tells: (at) => both[1 - i]?.press(at, { again: true }) }));
  return both;
}

/** The question ready in the box on a phone (ideaHtml, today.mjs): pressed, its page plays it as it opens, and it is counted by itself. Opened in a tab of its own, it waits for Play there. */
export function startIdea(idea, { storage = tabStorage() } = {}) {
  idea?.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    askToPlay(storage, idea.dataset.still);
    count('make_step', { step: 'next_pressed', how: 'idea' });
  });
}

/** On the screen, and not only on the page. */
const isSeen = (one) => one.getClientRects().length > 0 && getComputedStyle(one).visibility === 'visible';

/**
 * The wall's three are out of the way for as long as the same three are to be seen under the box (`first`), and back whenever they are not: with something in the box, the arrow round
 * pressed, a wider window, smaller letters, or a browser that cannot lay them out there. Two rules of one width each said it wrongly in the letters of Easier reading (25 Dec 2026).
 * Never away from whoever is looking at it, as this comes late on a slow line and it went from under a finger; and whoever is further down keeps their place as it comes or goes.
 */
export function oneOfTwo(wall, first, { seen = isSeen } = {}) {
  const look = () => {
    const goes = seen(first), { top, bottom } = wall.getBoundingClientRect(), under = wall.nextElementSibling;
    if (goes === wall.hidden || (goes && bottom > 0 && top < innerHeight)) return;
    const was = under.getBoundingClientRect().top;
    wall.hidden = goes;
    if (was < innerHeight) scrollBy({ top: under.getBoundingClientRect().top - was, behavior: 'instant' });
  };
  const trying = first.parentElement, watch = new MutationObserver(look);
  new ResizeObserver(() => requestAnimationFrame(look)).observe(first);   // in the next frame: at once, Safari said its own watch went round in a ring
  watch.observe(trying, { attributes: true, attributeFilter: ['hidden', 'data-turned'] });
  watch.observe(trying.parentElement, { attributes: true, attributeFilter: ['hidden', 'data-closed'] });
  look();
}

/**
 * Asks for the page again where the question on it is another day's. It is, in a tab left open overnight, and in one the browser brings back from what it had kept, which it does without
 * asking anybody. Once an hour at most, as a device may have its clock wrong and a slow line may bring the kept one again; and only once the service answers (`reach`), as a laptop
 * that wakes says it is on line before it is, and the hour's one go was spent on yesterday's. Not as the page opens where it has just been asked for again.
 */
export function keepsToday(wall, { storage = tabStorage(), now = Date.now, again = () => location.reload(), reach = () => within(4000, (signal) => fetch('/health', { cache: 'no-store', signal })), came = performance.getEntriesByType?.('navigation')[0]?.type } = {}) {
  let asking = false;
  const look = async () => {
    if (asking || document.hidden || navigator.onLine === false || londonDay(now()) === wall.dataset.day) return;
    asking = true;
    try {
      if (now() - Number(storage.getItem(ASKED_AGAIN)) < ASKS_AGAIN_MS) return;
      await reach();
      storage.setItem(ASKED_AGAIN, String(now()));
    } catch { return; } finally { asking = false; }   // nothing answers yet, or a browser that keeps nothing, which would ask for ever
    again();
  };
  document.addEventListener('visibilitychange', look);
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });   // brought back whole, with Back: it comes after every other opening too
  addEventListener('online', look);
  if (came !== 'reload') look();
}

/**
 * The day's own three put in the place of `wall`'s, from the page asked for again: the front page is not loaded afresh, as somebody may have a letter in its box. The day's own question is not
 * on the wall under it, where another stands for it: that one goes with it, or on some days the new question stood twice.
 */
export async function freshToday(wall, { ask = (url) => fetch(url, { cache: 'no-cache' }), read = (html) => new DOMParser().parseFromString(html, 'text/html'), first = document.querySelector('.first-guess'), idea = document.querySelector?.('.mynotes-idea') } = {}) {
  const res = await ask('/').catch(() => null), page = res?.ok ? read(await res.text()) : null, now = page?.querySelector('.asked-wall.today') ?? null, small = page?.querySelector('.first-guess');
  if (!now || now.dataset.day === wall.dataset.day) return false;
  const under = [...now.nextElementSibling?.children ?? []], asked = (li) => li.querySelector('[data-asked]')?.dataset.asked;
  [...wall.nextElementSibling?.children ?? []].forEach((li, i) => { if (under[i] && asked(li) !== asked(under[i])) li.replaceWith(under[i]); });
  wall.replaceChildren(...now.children);
  wall.dataset.day = now.dataset.day;
  if (first && small) {
    first.replaceChildren(...small.children);
    first.dataset.day = small.dataset.day;
  }
  const next = page.querySelector('.mynotes-idea');
  if (idea && next) {
    idea.replaceWith(next);
    startIdea(next);
  }
  startBoth(wall, small ? first : null);
  saysWhen(wall);
  return true;
}

const wall = globalThis.document?.querySelector('.asked-wall.today');
startIdea(globalThis.document?.querySelector('.mynotes-idea'));
if (wall) {
  const first = document.querySelector('.first-guess');
  startBoth(wall, first);
  if (first) oneOfTwo(wall, first);
  saysWhen(wall);
  // the front page is not loaded again, so when it last asked is kept for as long as it is open: in the tab's own place it was the examples page's too, and a browser that keeps nothing never asked
  const asks = new Map();
  keepsToday(wall, wall.closest('.asked-cut') ? { storage: { getItem: (name) => asks.get(name) ?? null, setItem: (name, at) => asks.set(name, at) }, again: () => freshToday(wall) } : {});
}
