// The question of the day on the examples page (service/today.mjs): press one of the three, the lamp goes along them and stops at whoever did it, and the way to hear
// why comes in the place of their names. Which was pressed is kept in this tab alone, so that coming back from the answer it is still answered.
import { calm } from './calm.js';
import { askToPlay } from './reels.js';
import { tabStorage } from './stored.js';

/** How long the lamp stays on each as it goes along, in ms, and where the tab keeps which was pressed. */
export const SWEEP_MS = 450, TODAY = 'pixelreel-today';

/** The day it is in London, as the service has it (dayIn). */
export const londonDay = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/London' }).format(now);

/** Wakes the three of `wall`, the list they stand in. Gives `press`, which says who did it once somebody has pressed the one at `at`. */
export function startToday(wall, { storage = tabStorage(), wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }) } = {}) {
  const { day } = wall.dataset, stage = wall.querySelector('.today-now'), three = [...stage.querySelectorAll('.today-who')], says = stage.querySelector('.today-says'), why = stage.querySelector('.asked-why'), did = three.findIndex((one) => 'did' in one.dataset);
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
    if (held) why.focus({ preventScroll: true });   // the key that had the keyboard is gone
  };
  three.forEach((one, i) => one.addEventListener('click', () => press(i)));
  why.addEventListener('click', (e) => { if (!(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) askToPlay(storage, why.dataset.still); });
  let kept = null;
  try { kept = storage?.getItem(TODAY)?.split(' '); } catch { /* a browser that keeps nothing */ }
  if (kept?.[0] === day && three[kept[1]]) press(Number(kept[1]), { again: true });
  return { press };
}

const wall = globalThis.document?.querySelector('.asked-wall.today');
if (wall) {
  startToday(wall);
  // left open overnight, it is yesterday's: looked at again, the page comes with the new one. Once a day at most, as a device may have its clock wrong
  document.addEventListener('visibilitychange', () => {
    const now = londonDay(), had = `${TODAY}-new`;
    if (document.hidden || now === wall.dataset.day) return;
    try { if (sessionStorage.getItem(had) === now) return; sessionStorage.setItem(had, now); } catch { return; }
    location.reload();
  });
}
