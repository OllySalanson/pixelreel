// What somebody has typed and not sent, kept in the tab they typed it in and nowhere else, so that the page opened again, or left and
// come back to there, still has it, and it is gone as the tab is closed. People ask here what they cannot ask anybody. Kept on the
// device, a child's "my uncle keeps coming into my room" was in the box for whoever opened Pixel Reel there next, for a day (24 Dec
// 2026); where who to ring shows, it is kept nowhere at all (notes.js). It is let go of too as somebody signs out, closes their
// account or signs in over somebody else, in every tab, and in any case a day after it was last changed.
import { deviceStorage, tabStorage, YOU } from './stored.js';

/** How long words nobody has sent are kept in their tab, from when they were last changed. */
export const WORDS_KEEP_MS = 24 * 3600_000;

/** Every place in a tab that has somebody's own words in it: in a reel's box (its id after it, `make` for the home page's), asked of a reel still being made (its id), typed before the box was awake (boot.js, its id), come back unmade, what its reel was asked, the file that was in a box, who to ring about what was asked, a line of a reel half changed (its id after it), and the lines of a letter its reel shows (its id). */
export const TAB_WORDS_AT = { box: 'pixelreel-notes:', asked: 'pixelreel-asked:', early: 'pixelreel-early:', unmade: 'pixelreel-unmade', short: 'pixelreel-short', said: 'pixelreel-said', file: 'pixelreel-file', help: 'pixelreel-help', line: 'pixelreel-line:', slip: 'pixelreel-slip:' };

/** Where one of the site's own questions waits, pressed on the wall of them (examples.js), for the box on the home page to play it. */
export const WALL_ASKED = `${TAB_WORDS_AT.asked}wall`;

/** And the one on the device: Make it was pressed, and waits for whoever pressed it to sign in, which an email's link does in a tab of its own. Never where who to ring shows. */
export const WANTED = 'pixelreel-wanted';
/** How long that waits, and a sign-in under way is kept (door.js): as long as its email works (SIGN_IN_MS in service/accounts.mjs). */
export const SIGN_IN_KEEP_MS = 30 * 60_000;

/**
 * This tab's own word, made up the first time it is wanted: what is kept at WANTED says by it which tab Make it was pressed in, and so does the
 * link of a sign-in email asked for here. It goes to a company and back with the tab. Null in a browser that keeps nothing for a tab.
 */
export function tabWord(tab = tabStorage()) {
  try {
    const word = tab.getItem(WANTED) ?? Math.random().toString(36).slice(2);
    tab.setItem(WANTED, word);
    return word;
  } catch { return null; }
}

/**
 * Somebody signs in in this tab, with a link asked for in the tab whose word is `asker`, if with a link. What waits at WANTED is made for them only
 * where it was pressed in this tab or in that one (`in`: takeWanted, notes.js). Anybody else's is thrown away, before any tab hears that somebody is
 * in: a question left on a family's computer was made into a reel for whoever signed in there next, and opened in front of them (24 Dec 2026).
 */
export function claimWanted(asker = null, device = deviceStorage(), tab = tabStorage()) {
  try {
    const kept = JSON.parse(device.getItem(WANTED));
    if (kept?.tab && [asker, tabWord(tab)].includes(kept.tab)) device.setItem(WANTED, JSON.stringify({ ...kept, in: true }));
    else device.removeItem(WANTED);
  } catch { /* nothing waits, or what does stays unclaimed, and is nobody's */ }
}

/** Where this device keeps when it last let go of them, and whether only of somebody else's (`theirs`), for its other tabs to hear, and a page come back to by the Back button. */
export const FORGOTTEN = 'pixelreel-forgotten';

/** What a page hears as this tab lets go of them. */
export const WORDS_FORGOTTEN = 'pixelreel-words-forgotten';

/** When this device last let go of them all, and of somebody else's alone: { all, theirs }, 0 for never. A tab that slept through it goes by this. */
function letGoAt(device = deviceStorage()) {
  try {
    const [, all, theirs] = /^(\d+)(?: theirs (\d+))?$/.exec(device?.getItem(FORGOTTEN) ?? '') ?? [];
    return theirs === undefined ? { all: Number(all ?? 0), theirs: 0 } : { all: Number(theirs), theirs: Number(all) };
  } catch { return { all: 0, theirs: 0 }; }
}

const signedInHere = () => globalThis.document?.documentElement?.dataset?.account === 'in';

/** What is kept at `key` in `tab`: { at, words, theirs }, `theirs` when it became whose account was signed in's, or null where nothing is, it is older than it may be, or it has been let go of since. */
function keptAt(tab, key, now) {
  let kept;
  try { kept = JSON.parse(tab?.getItem(key) ?? 'null'); } catch { return null; }
  if (!Array.isArray(kept?.words) || !(kept.at <= now && now - kept.at < WORDS_KEEP_MS)) return null;
  const { all, theirs } = letGoAt();
  return kept.at <= all || (kept.theirs && Number(kept.theirs) < theirs) ? null : kept;
}

/** The words kept at `key` in `tab`, a list of strings; an empty one where there are none. */
export const wordsAt = (tab, key, now = Date.now()) => (keptAt(tab, key, now)?.words ?? []).filter((one) => typeof one === 'string' && one.trim());

/**
 * Keeps `words` at `key` in `tab`, or with none lets go of what is there. The same words are left as they are, with their day: a page opened again
 * writes down what it has, and would keep them for ever. `theirs`, as somebody signed in typed them, they go with that account. False if
 * they could not be kept.
 */
export function keepWords(tab, key, words, { now = Date.now(), theirs = signedInHere() } = {}) {
  try {
    if (!words.length) tab.removeItem(key);
    else if (JSON.stringify(keptAt(tab, key, now)?.words) !== JSON.stringify(words)) tab.setItem(key, JSON.stringify({ at: now, words, ...(theirs ? { theirs: now } : {}) }));
    return true;
  } catch { return false; }
}

const keysOf = (storage, places) => {
  const starts = Object.values(places);
  return Array.from({ length: storage.length }, (nothing, i) => storage.key(i)).filter((key) => starts.some((start) => key?.startsWith(start)));
};
const BOXED = { box: TAB_WORDS_AT.box, asked: TAB_WORDS_AT.asked, early: TAB_WORDS_AT.early };

/** As a page opens: what is a day old, or was let go of while this tab slept, goes from it; and from the device what waited too long for a sign-in, with all that was kept there before 24 December 2026. */
export function dropOldWords(tab = tabStorage(), now = Date.now(), device = deviceStorage()) {
  try { for (const key of keysOf(tab, { ...BOXED, slip: TAB_WORDS_AT.slip, short: TAB_WORDS_AT.short })) if (!keptAt(tab, key, now)) tab.removeItem(key); } catch { /* nothing is kept here */ }
  try {
    for (const key of keysOf(device, { ...BOXED, unmade: TAB_WORDS_AT.unmade })) device.removeItem(key);
    if (!(now - JSON.parse(device.getItem(WANTED))?.at <= SIGN_IN_KEEP_MS)) device.removeItem(WANTED);
  } catch { /* nor here */ }
}

/** Somebody is signed in: what was typed in this tab before they were is theirs now, and goes with them. */
export function claimWords(tab = tabStorage(), now = Date.now()) {
  try {
    for (const key of keysOf(tab, BOXED)) {
      const kept = JSON.parse(tab.getItem(key));
      if (kept?.words && !kept.theirs) tab.setItem(key, JSON.stringify({ ...kept, theirs: now }));
    }
  } catch { /* they go with the tab */ }
}

/**
 * Lets go of every word nobody has sent, on this device and in this tab, and tells every tab of it. With `theirs`, as another account
 * signs in over the one that was, only what somebody signed in had typed: a question typed before signing in is why they signed in.
 */
export function forgetWords(device = deviceStorage(), { theirs = false, tab = tabStorage(), now = Date.now() } = {}) {
  try {
    if (!theirs) device.removeItem(WANTED);
    device.removeItem(YOU);
    device.setItem(FORGOTTEN, theirs ? `${now} theirs ${letGoAt(device).all}` : `${now}`);
  } catch { /* nothing is kept here */ }
  forgetInTab(tab, theirs);
  globalThis.dispatchEvent?.(new Event(WORDS_FORGOTTEN));
}

function forgetInTab(tab, theirs) {
  try { for (const key of keysOf(tab, theirs ? BOXED : TAB_WORDS_AT)) if (!theirs || JSON.parse(tab.getItem(key))?.theirs) tab.removeItem(key); } catch { /* nor here */ }
}

/** Calls `empty` as the words a page is showing are let go of, with whether only somebody else's were (`theirs`): here, in another tab, or while the page was away, kept whole by the browser for its Back button. */
export function onForgotten(empty, storage = deviceStorage(), tab = tabStorage()) {
  const last = () => { try { return storage?.getItem(FORGOTTEN) ?? null; } catch { return null; } };
  let heard = last();
  const look = () => {
    if (last() === heard) return;
    heard = last();
    const theirs = Boolean(heard?.includes(' theirs'));
    forgetInTab(tab, theirs);
    empty({ theirs });
  };
  addEventListener(WORDS_FORGOTTEN, look);
  addEventListener('storage', (e) => { if (e.key === FORGOTTEN && e.newValue) look(); });
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });
}
