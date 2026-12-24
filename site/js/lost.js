// Lost property (site/pages/not-found.html): each press on Not mine puts the next thing handed in on the counter, with what is
// asked about it and what its label says, and the last one back on its shelf. They are all on the page already
// (service/lost.mjs), so nothing is fetched.
import { calm } from './calm.js';

/** Wakes the counter. */
export function startLost(root = document.getElementById('lost')) {
  if (!root) return;
  const things = [...root.querySelectorAll('.lost-thing')], shelved = [...root.querySelectorAll('.lost-shelf > span')];
  const asks = root.querySelector('.lost-asks'), label = root.querySelector('.lost-label');
  let at = 0;
  root.querySelector('.lost-next').addEventListener('click', () => {
    things[at].hidden = true;
    at = (at + 1) % things.length;
    const thing = things[at];
    thing.hidden = false;
    shelved.forEach((one, i) => one.classList.toggle('is-out', i === at));
    asks.textContent = thing.dataset.asks;
    label.textContent = thing.dataset.label;
    if (calm()) return;
    thing.classList.remove('is-new');
    void thing.offsetWidth;   // so the same thing can be put down again
    thing.classList.add('is-new');
  });
}

if (globalThis.document?.getElementById('lost')) startLost();
