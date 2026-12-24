// What somebody has typed and not sent, kept on this device, so that a page left and come back to still has it. People ask here what
// they cannot ask anybody. A father typed how to tell his daughter he had lost his job, thought better of it and signed out, and it was
// all in the box when she opened the laptop (24 Dec 2026). So it is let go of as somebody signs out, closes their account or signs in
// over somebody else, in every tab, and in any case a day after it was last changed.
import { deviceStorage, tabStorage, YOU } from './stored.js';

/** How long words nobody has sent are kept, from when they were last changed. */
export const WORDS_KEEP_MS = 24 * 3600_000;

/** Every place that has somebody's own words in it: in a reel's box (its id after it, `make` for the home page's), asked of a reel still being made (its id), come back unmade, and waiting for its asker to sign in. */
export const WORDS_AT = { box: 'pixelreel-notes:', asked: 'pixelreel-asked:', unmade: 'pixelreel-unmade', wanted: 'pixelreel-wanted' };

/** And in this tab alone: what its reel was asked, the file that was in a box, who to ring about what was asked, and a line of a reel half changed (its id after it). */
export const TAB_WORDS_AT = { said: 'pixelreel-said', file: 'pixelreel-file', help: 'pixelreel-help', line: 'pixelreel-line:' };

/** Where this device keeps when it last let go of them, and whether only of somebody else's (`theirs`), for its other tabs to hear, and a page come back to by the Back button. */
export const FORGOTTEN = 'pixelreel-forgotten';

/** What a page hears as this tab lets go of them. */
export const WORDS_FORGOTTEN = 'pixelreel-words-forgotten';

const signedInHere = () => globalThis.document?.documentElement?.dataset?.account === 'in';

/** What is kept at `key`: { at, words, theirs }, or null where nothing is, or it is older than it may be. Words with no day on them are from before they had one. */
function keptAt(storage, key, now) {
  let kept;
  try { kept = JSON.parse(storage?.getItem(key) ?? 'null'); } catch { return null; }
  return Array.isArray(kept?.words) && kept.at <= now && now - kept.at < WORDS_KEEP_MS ? kept : null;
}

/** The words kept at `key`, a list of strings; an empty one where there are none, or they are a day old. */
export const wordsAt = (storage, key, now = Date.now()) => (keptAt(storage, key, now)?.words ?? []).filter((one) => typeof one === 'string' && one.trim());

/**
 * Keeps `words` at `key`, or with none lets go of what is there. The same words are left as they are, with their day: a page opened again
 * writes down what it has, and would keep them for ever. `theirs`, as somebody signed in typed them, they go with that account. False if
 * they could not be kept.
 */
export function keepWords(storage, key, words, { now = Date.now(), theirs = signedInHere() } = {}) {
  try {
    if (!words.length) storage.removeItem(key);
    else if (JSON.stringify(keptAt(storage, key, now)?.words) !== JSON.stringify(words)) storage.setItem(key, JSON.stringify({ at: now, words, ...(theirs ? { theirs } : {}) }));
    return true;
  } catch { return false; }
}

const keysOf = (storage, places) => {
  const starts = Object.values(places);
  return Array.from({ length: storage.length }, (nothing, i) => storage.key(i)).filter((key) => starts.some((start) => key?.startsWith(start)));
};
const boxed = (key) => key.startsWith(WORDS_AT.box) || key.startsWith(WORDS_AT.asked);

/** As a page opens: what is a day old goes from this device, whichever page it was typed on. */
export function dropOldWords(storage = deviceStorage(), now = Date.now()) {
  try { for (const key of keysOf(storage, WORDS_AT)) if (boxed(key) && !keptAt(storage, key, now)) storage.removeItem(key); } catch { /* nothing is kept here */ }
}

/** Somebody is signed in: what was typed here before they were is theirs now, and goes with them. */
export function claimWords(storage) {
  try {
    for (const key of keysOf(storage, WORDS_AT).filter(boxed)) {
      const kept = JSON.parse(storage.getItem(key));
      if (kept?.words && !kept.theirs) storage.setItem(key, JSON.stringify({ ...kept, theirs: true }));
    }
  } catch { /* they go in a day */ }
}

/**
 * Lets go of every word nobody has sent, on this device and in this tab, and tells every tab of it. With `theirs`, as another account
 * signs in over the one that was, only what somebody signed in had typed: a question typed before signing in is why they signed in.
 */
export function forgetWords(storage = deviceStorage(), { theirs = false, tab = tabStorage(), now = Date.now() } = {}) {
  try {
    for (const key of keysOf(storage, WORDS_AT)) {
      if (theirs && !(boxed(key) && JSON.parse(storage.getItem(key))?.theirs)) continue;
      storage.removeItem(key);
    }
    storage.removeItem(YOU);
    storage.setItem(FORGOTTEN, `${now}${theirs ? ' theirs' : ''}`);
  } catch { /* nothing is kept here */ }
  if (!theirs) forgetInTab(tab);
  globalThis.dispatchEvent?.(new Event(WORDS_FORGOTTEN));
}

function forgetInTab(tab) {
  try { for (const key of keysOf(tab, TAB_WORDS_AT)) tab.removeItem(key); } catch { /* nor here */ }
}

/** Calls `empty` as the words a page is showing are let go of, with whether only somebody else's were (`theirs`): here, in another tab, or while the page was away, kept whole by the browser for its Back button. */
export function onForgotten(empty, storage = deviceStorage(), tab = tabStorage()) {
  const last = () => { try { return storage?.getItem(FORGOTTEN) ?? null; } catch { return null; } };
  let heard = last();
  const look = () => {
    if (last() === heard) return;
    heard = last();
    empty({ theirs: Boolean(heard?.endsWith(' theirs')) });
  };
  addEventListener(WORDS_FORGOTTEN, look);
  addEventListener('storage', (e) => { if (e.key === FORGOTTEN && e.newValue) { if (!e.newValue.endsWith(' theirs')) forgetInTab(tab); look(); } });
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });
}
