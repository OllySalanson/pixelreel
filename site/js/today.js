// The question of the day on the examples page (service/today.mjs): press one of the three, the lamp goes along them and stops at whoever did it, and the way to hear
// why comes in the place of their names. Which was pressed is kept in this tab alone, so that coming back from the answer it is still answered.
import { calm } from './calm.js';
import { wakes } from './onepress.js';
import { askToPlay } from './reels.js';
import { tabStorage } from './stored.js';

/** How long the lamp stays on each as it goes along, in ms, and where the tab keeps which was pressed. */
export const SWEEP_MS = 450, TODAY = 'pixelreel-today';
/** Where the tab keeps when it last asked for the day's page again, and how long before it may ask once more. */
export const ASKED_AGAIN = `${TODAY}-again`, ASKS_AGAIN_MS = 3600_000;

/** The day it is in London, as the service has it (dayIn). */
export const londonDay = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/London' }).format(now);

/** Wakes the three of `wall`, the list they stand in. Gives `press`, which says who did it once somebody has pressed the one at `at`. */
export function startToday(wall, { storage = tabStorage(), wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }) } = {}) {
  const { day } = wall.dataset, stage = wall.querySelector('.today-now'), three = [...stage.querySelectorAll('.today-who')], says = stage.querySelector('#today-says'), why = stage.querySelector('.asked-why'), did = three.findIndex((one) => 'did' in one.dataset);
  let pressed = false;
  const lamp = (at) => { stage.dataset.lamp = ''; three.forEach((one, i) => one.classList.toggle('is-lit', i === at)); };
  const press = async (at, { again = false } = {}) => {
    if (pressed) return;
    pressed = true;
    const held = stage.contains(document.activeElement);
    if (again || calm()) stage.dataset.still = '';
    for (const one of three) one.disabled = true;
    if (!again) { try { storage?.setItem(TODAY, `${day} ${at}`); } catch { /* it is asked again */ } }
    if (!('still' in stage.dataset)) for (let i = 0; i < three.length; i++) { lamp(i); await wait(SWEEP_MS); }
    lamp(did);
    says.textContent = `${three[at].dataset.says} ${why.dataset.it}`;
    stage.dataset.said = String(at);
    // the key that had the keyboard is gone; and where they have moved it on themselves meanwhile, it stays there
    if (held && (!document.activeElement || document.activeElement === document.body || stage.contains(document.activeElement))) why.focus({ preventScroll: true });
  };
  three.forEach((one, i) => one.addEventListener('click', () => press(i)));
  why.addEventListener('click', (e) => { if (!(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) askToPlay(storage, why.dataset.still); });
  let kept = null;
  try { kept = storage?.getItem(TODAY)?.split(' '); } catch { /* a browser that keeps nothing */ }
  if (kept?.[0] === day && three[kept[1]]) press(Number(kept[1]), { again: true });
  for (const one of three) wakes(one);
  return { press };
}

/**
 * Asks for the page again where the question on it is another day's. It is, in a tab left open overnight, and in one the browser brings back from what it had kept, which it does without
 * asking anybody. Only where there is a line to ask on, and once an hour at most, as a device may have its clock wrong and a slow line may bring the kept one again.
 */
export function keepsToday(wall, { storage = tabStorage(), now = Date.now, again = () => location.reload() } = {}) {
  const look = () => {
    if (document.hidden || navigator.onLine === false || londonDay(now()) === wall.dataset.day) return;
    try {
      if (now() - Number(storage.getItem(ASKED_AGAIN)) < ASKS_AGAIN_MS) return;
      storage.setItem(ASKED_AGAIN, String(now()));
    } catch { return; }   // a browser that keeps nothing would ask for ever
    again();
  };
  document.addEventListener('visibilitychange', look);
  addEventListener('pageshow', look);
  addEventListener('online', look);
  look();
}

/** The day's own three put in the place of `wall`'s, from the page asked for again: the front page is not loaded afresh, as somebody may have a letter in its box. */
export async function freshToday(wall, { ask = (url) => fetch(url, { cache: 'no-cache' }), read = (html) => new DOMParser().parseFromString(html, 'text/html') } = {}) {
  const res = await ask('/').catch(() => null), now = res?.ok ? read(await res.text()).querySelector('.asked-wall.today') : null;
  if (!now || now.dataset.day === wall.dataset.day) return false;
  wall.replaceChildren(...now.children);
  wall.dataset.day = now.dataset.day;
  startToday(wall);
  return true;
}

const wall = globalThis.document?.querySelector('.asked-wall.today');
if (wall) {
  startToday(wall);
  keepsToday(wall, wall.closest('.asked-cut') ? { again: () => freshToday(wall) } : {});
}
