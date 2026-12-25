// Easier reading: lets a reader change the letters, their size and spacing, the colour of the
// paper, whether pictures move, how fast Peter reads, whether every word he says is written
// under the pictures, whether a ruler keeps their place, and whether a press on any words
// reads them aloud (aloud.js). Each choice is an attribute on
// <html> that site.css answers to (or the players, for Peter's pace and his words: see
// pace.js and player.js; or ruler.js). Choices are kept on this device only (boot.js puts them back before the page
// is drawn, and gives a phone set to dark Dark paper while no paper is chosen), and nothing is ever sent anywhere.
import { asksStill } from './calm.js';
import { startEasier } from './easier.js';
import { hears } from './onepress.js';

const DEFAULTS = { font: 'lexend', size: '1', space: '1', paper: 'cream', motion: 'on', pace: 'usual', words: 'few', ruler: 'off', aloud: 'off' };
const KEYS = Object.keys(DEFAULTS);
const root = () => document.documentElement;   // asked for when needed, so that Node can load this to test it

const chosen = () => Object.fromEntries(KEYS.map((key) => [key, root().dataset[key] ?? (key === 'motion' && asksStill() ? 'off' : DEFAULTS[key])]));

/**
 * Whether `key` was chosen here, so is kept. A paper is kept whenever one is chosen, Cream too: with nothing kept, a
 * phone set to dark has Dark paper (boot.js), which is marked as the phone's and never kept as chosen. So is Moving, on a device that asks for less motion.
 */
const isChosen = (key, value) => (key === 'paper' ? root().dataset.paper !== undefined && root().dataset.paperFrom !== 'phone' : key === 'motion' ? root().dataset.motion !== undefined : value !== DEFAULTS[key]);

/** Puts choice `key` in force, as chosen here: a paper always, so that it wins over the phone's dark. */
function choose(key, value) {
  if (key === 'paper') { root().dataset.paper = value; delete root().dataset.paperFrom; } else if (value === DEFAULTS[key] && !(key === 'motion' && asksStill())) delete root().dataset[key]; else root().dataset[key] = value;
}

/** Where they are kept on this device: boot.js puts them back from there. */
const COMFORT = 'pixelreel-comfort';
let unkept = false;   // nowhere to keep one (private browsing, a full phone, say): it still lasts until the page is closed

/** What is kept, whichever tab it was chosen in: nothing for what cannot be read as choices, or null where nothing can be read at all. */
function kept() {
  let words;
  try { words = localStorage.getItem(COMFORT); } catch { return null; }
  try { return { ...JSON.parse(words || '{}') }; } catch { return {}; }
}

/**
 * Keeps choice `key` as this page has it, and every other as it was kept; or, with no key, lets go of them all. Every choice as this
 * tab had it was written over them, so somebody with two tabs open who chose blue paper in one lost the biggest letters they
 * had chosen in the other (two hunters, 24 Dec 2026).
 */
function keep(key = null) {
  // what this page has, where the last could not be kept, or nothing can be read
  const here = () => Object.fromEntries(Object.entries(chosen()).filter(([one, value]) => isChosen(one, value)));
  const all = key ? (unkept ? null : kept()) ?? here() : {};
  if (key) { if (isChosen(key, chosen()[key])) all[key] = chosen()[key]; else delete all[key]; }
  try {
    if (Object.keys(all).length) localStorage.setItem(COMFORT, JSON.stringify(all));
    else localStorage.removeItem(COMFORT);
    unkept = false;
  } catch {
    unkept = true;
  }
  dispatchEvent(new Event('comfort'));
}

/** Puts what is kept in force here, as it was chosen in another tab. A paper let go of there is the phone's again where it is set to dark (boot.js). */
function follow() {
  const all = unkept ? null : kept();
  if (!all) return;
  const before = JSON.stringify(chosen());
  for (const key of KEYS) {
    const value = typeof all[key] === 'string' && /^[a-z0-9]{1,16}$/.test(all[key]) ? all[key] : null;   // as boot.js reads them
    if (value) choose(key, value); else if (key !== 'paper' || root().dataset.paperFrom !== 'phone') delete root().dataset[key];
  }
  if (JSON.stringify(chosen()) !== before) dispatchEvent(new CustomEvent('comfort', { detail: 'elsewhere' }));
}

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
  const elsewhere = () => { follow(); tick(); };
  addEventListener('storage', (e) => { if (e.key === COMFORT || e.key === null) elsewhere(); });
  addEventListener('pageshow', (e) => { if (e.persisted) elsewhere(); });
  for (const opener of document.querySelectorAll('[data-open="comfort"]')) {
    hears(opener, () => { tick(); dialog.showModal(); });
  }
}
