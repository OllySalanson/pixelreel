// A double-click is one press. Many people double-click everything they press, links and buttons alike, and the
// browser counts its second click as a press of its own: a switch went on and off again (Keep it was kept and taken
// off, Aa and the Menu opened and shut, a question opened and closed, Sound came back as it was), and a press that
// moved the page had its second click land on whatever came under the pointer (another thing to try was ticked), or
// select a word there (round 138, Maureen). So the second click of a double-click is let go, wherever it lands, when
// its first pressed something, and so is its choosing a word. A double-click on words that were not pressed still
// chooses a word, as anywhere.
//
// A key pressed twice is one press too, and so is one held down: many hands press Enter twice, or rest on it. Where a press gave the keyboard
// to another key, the second one landed on that: Delete, in Your reels, deleted a reel for good with nobody having said yes; Stop paying
// started it again; and Undo sent a letter on with the name on it no longer rubbed out (24 Dec 2026). So a second press is let go where the
// page has moved the keyboard since the first. On the same key it counts, as quick presses of Next do. A second one may come later than that, from a slow
// hand or somebody who saw nothing change: so what cannot be taken back, or would undo what was just done, never leaves the keyboard on a key (restsOn).

import { saidIn, sayIn } from './says.js';

/** What a click presses. */
export const PRESSABLE = 'a[href], button, summary, label, input[type="checkbox"], input[type="radio"], [role="button"]';
/**
 * What counts each click: someone clicking Next or Back quickly means a scene each time, and quick clicks go on
 * counting as one long double-click (the third is the browser's third of it), so they would stop at one scene.
 */
export const EACH_CLICK = '.reel-back, .reel-next';
/** How long after one press another is still taken for the same one, in ms, and how far from it, in px, a finger pressing twice may land. */
export const RESTS_MS = 700, SAME_PX = 24;
/** The same for what can never be had back, as far as a phone itself takes two taps for one double tap: a hand that shakes had its account deleted 30 px off (24 Dec 2026). */
export const SHAKY_PX = 100;

/**
 * Gives the keyboard to `words`, which say what a press just did, and never to the key that would undo it: another Enter, however much later, then does
 * nothing. After Stop paying it was on Start paying again, and 0.8 seconds later it paid again (24 Dec 2026). Tab goes on to the keys after them.
 */
export function restsOn(words, how) {
  words.tabIndex = -1;
  words.focus(how);
}

/**
 * Whether click `e`, on the Yes of a question that cannot be taken back, is only the press that asked it, `first`, made twice: by a finger or a mouse, in
 * the same place, within `px`, `since` ms after. Any other answers at once: Yes did nothing for 0.7 seconds, looking as ready as ever, for whoever knew what they
 * wanted (24 Dec 2026). A key needs no such rest, as the question has the keyboard (restsOn), and never its Yes.
 */
export const sameAgain = (e, first, since, px = SAME_PX) => e.detail > 0 && since < RESTS_MS && Math.hypot(e.clientX - first.clientX, e.clientY - first.clientY) < px;

/** Lets go of the second click of any double-click on something pressed, and of a key's second press (above), on the way down, before anything hears it. */
export function startOnePress(target = globalThis) {
  let on = null, at = -Infinity, spent = null;   // what a key last pressed, and when; and the key let go of, until it is up
  const letGo = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  target.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') { on = null; return; }   // they moved the keyboard themselves, or wrote
    const moved = on && e.target !== on, held = e.repeat && e.key === 'Enter';
    if (moved ? held || e.timeStamp - at < RESTS_MS : held && e.target?.closest?.(PRESSABLE)) { at = e.timeStamp; spent = e.key; letGo(e); return; }
    if (!e.repeat) { on = e.target; at = e.timeStamp; }
  }, true);
  target.addEventListener('keyup', (e) => {
    if (on && (e.key === 'Enter' || e.key === ' ')) at = e.timeStamp;
    if (e.key === spent) { spent = null; letGo(e); }   // Space presses as it comes up
  }, true);
  let pressed = false;   // whether the last click on its own pressed something
  target.addEventListener('mousedown', (e) => {
    on = null;
    if (e.detail > 1 && pressed) e.preventDefault();   // no word chosen under it, and the keyboard stays where the press put it
  }, true);
  target.addEventListener('click', (e) => {
    if (e.detail <= 1) {
      pressed = Boolean(e.target?.closest?.(PRESSABLE)) && !e.target.closest(EACH_CLICK);
      return;
    }
    if (!pressed) return;
    e.preventDefault();   // a link not followed again, a question not shut, a box not unticked
    e.stopImmediatePropagation();
  }, true);
}

/**
 * Has `key` say One moment. in its own place, at its own size, so that nothing on the page moves under the finger; `says`, the page's line, says it to a
 * screen reader. Gives what puts both back as they were, but for what was said there meanwhile. (boot.js has the same for a key pressed before this has come.)
 */
export function waits(key, says = null) {
  const own = [...key.childNodes], words = 'One moment.';
  Object.assign(key.style, { width: `${key.offsetWidth}px`, height: `${key.offsetHeight}px` });
  key.classList.add('is-pressed');
  key.replaceChildren(words);
  if (says) { says.classList.add('sr-only'); sayIn(says, words); }
  return () => {
    key.replaceChildren(...own);
    key.classList.remove('is-pressed');
    Object.assign(key.style, { width: '', height: '' });
    says?.classList.remove('sr-only');
    if (says && saidIn(says) === words) says.textContent = '';   // never by its words: a page a browser has put into Polish kept it for good (25 Dec 2026)
  };
}

/**
 * Has `key` do `press` when it is clicked, and wait (waits) for as long as what that gives is not done: a second press does nothing meanwhile. One clicked
 * before this script had come, on a slow line, is pressed now: boot.js kept it.
 */
export function hears(key, press, says = null) {
  let waiting = false;
  key.addEventListener('click', (e) => {
    if (waiting) return null;
    const doing = press(e);
    if (typeof doing?.then !== 'function') return null;
    const rest = waits(key, says);
    waiting = true;
    return doing.finally(() => { waiting = false; rest(); });
  });
  wakes(key);
}

/** `key` is awake, and hears its own presses: boot.js keeps no more of them, and the one it kept is made now. */
export function wakes(key) {
  key.pixelreel = true;
  if (key.pixelreelPressed) queueMicrotask(() => { key.pixelreelPressed(); key.click(); });   // once the rest of the page's script is awake too
}
