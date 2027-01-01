// Easier reading: lets a reader change the letters, their size and spacing, the colour of the
// paper, whether pictures move, how fast Peter reads, whether every word he says is written
// under the pictures, whether a ruler keeps their place, and whether a press on any words
// reads them aloud (aloud.js). This is the panel; the choices themselves, and where they are kept, are choices.js.
import { choose, chosen, DEFAULTS, followElsewhere, keep, KEYS, root } from './choices.js';
import { startEasier } from './easier.js';
import { hears } from './onepress.js';

export function startComfort() {
  const dialog = document.getElementById('comfort');
  if (!dialog) return;
  const tick = () => {
    for (const [key, value] of Object.entries(chosen())) {
      const input = dialog.querySelector(`input[name="${key}"][value="${value}"]`);
      if (input) input.checked = true;
    }
  };
  // whoever has moved on in the panel since, by a finger, a wheel or a key, is not taken back up it as the letters come (a reader of the code, 25 Dec 2026)
  let moves = 0;
  for (const kind of ['pointerdown', 'touchmove', 'wheel', 'keydown']) dialog.addEventListener(kind, () => { moves += 1; }, { passive: true });
  /**
   * Puts `choices` in force and keeps them, with what was pressed (`held`) staying where it was on the screen as the panel's words grow
   * or change shape above it, and again once letters chosen have come: Biggest went 240 pixels down the panel from under the finger
   * that pressed it, on the first thing someone who finds reading hard does here (round P7 on a phone, Maureen). A paper of null is none chosen.
   */
  const put = (held, choices) => {
    const was = held.getBoundingClientRect().top, hold = () => { if (!held.hidden) dialog.scrollTop += held.getBoundingClientRect().top - was; };
    for (const [key, value] of Object.entries(choices)) {
      if (value === null) { delete root().dataset.paper; delete root().dataset.paperFrom; } else choose(key, value);
    }
    hold();
    for (const key of Object.keys(choices)) keep(key);
    const then = moves += 1;
    document.fonts?.ready.then(() => { if (moves === then) hold(); });
  };
  dialog.addEventListener('change', (e) => {
    const { name, value } = e.target;
    if (!KEYS.includes(name)) return;
    put(e.target.closest('label') ?? e.target, { [name]: value });
  });
  startEasier(dialog.querySelector('[data-easier]'), (card, look) => {
    // Cream where it is cream already is not chosen: a phone that turns dark in the evening is followed as it was
    const { paper, ...rest } = look;
    put(card, paper === DEFAULTS.paper && chosen().paper === paper ? rest : look);
    tick();
  }, () => ({ ...chosen(), ...(root().dataset.paperFrom === 'phone' ? { paper: null } : {}) }));
  dialog.querySelector('[data-comfort-reset]').addEventListener('click', () => {
    for (const key of [...KEYS, 'paperFrom']) delete root().dataset[key];
    keep();   // and with nothing kept, a phone set to dark has Dark paper again (boot.js)
    tick();
  });
  // a press on the dimmed page beside the panel closes it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  // chosen in another tab, or while this page was put away: here too, and in the panel if it stands open
  followElsewhere(tick);
  for (const opener of document.querySelectorAll('[data-open="comfort"]')) {
    hears(opener, () => { tick(); dialog.showModal(); });
  }
}
