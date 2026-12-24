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

/**
 * Has `key` say One moment. in its own place, at its own size, so that nothing on the page moves under the finger; `says`, the page's line, says it to a
 * screen reader. Gives what puts both back as they were, but for what was said there meanwhile. (boot.js has the same for a key pressed before this has come.)
 */
export function waits(key, says = null) {
  const own = [...key.childNodes], words = 'One moment.';
  Object.assign(key.style, { width: `${key.offsetWidth}px`, height: `${key.offsetHeight}px` });
  key.classList.add('is-pressed');
  key.replaceChildren(words);
  if (says) { says.classList.add('sr-only'); says.textContent = words; }
  return () => {
    key.replaceChildren(...own);
    key.classList.remove('is-pressed');
    Object.assign(key.style, { width: '', height: '' });
    says?.classList.remove('sr-only');
    if (says?.textContent === words) says.textContent = '';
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
