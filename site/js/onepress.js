// A double-click is one press. Many people double-click everything they press, links and buttons alike, and the
// browser counts its second click as a press of its own: a switch went on and off again (Keep it was kept and taken
// off, Aa and the Menu opened and shut, a question opened and closed, Sound came back as it was), and a press that
// moved the page had its second click land on whatever came under the pointer (another thing to try was ticked), or
// select a word there (round 138, Maureen). So the second click of a double-click is let go, wherever it lands, when
// its first pressed something, and so is its choosing a word. A double-click on words that were not pressed still
// chooses a word, as anywhere, and a key's press, which the browser counts as no click at all, is never stopped.

/** What a click presses. */
export const PRESSABLE = 'a[href], button, summary, label, input[type="checkbox"], input[type="radio"], [role="button"]';
/**
 * What counts each click: someone clicking Next or Back quickly means a scene each time, and quick clicks go on
 * counting as one long double-click (the third is the browser's third of it), so they would stop at one scene.
 */
export const EACH_CLICK = '.reel-back, .reel-next';

/** Lets go of the second click of any double-click on something pressed, on the way down, before anything hears it. */
export function startOnePress(target = globalThis) {
  let pressed = false;   // whether the last click on its own pressed something
  target.addEventListener('mousedown', (e) => {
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

/** Has `key` do `press` when it is clicked: at once, too, where it was clicked before this script had come, on a slow line (boot.js keeps that press). */
export function hears(key, press) {
  key.addEventListener('click', press);
  key.pixelreel = true;   // awake: boot.js keeps no more of them
  if (!key.pixelreelPressed) return;
  key.pixelreelPressed();
  queueMicrotask(() => key.click());   // once the rest of the page's script is awake too
}
