// Your reels, kept with your account too (service/mine.mjs), so that they are on every device somebody signs in on: the list
// on this device (mine.js) and the one with the account are made the same as a page opens, and when a reel is made, named or
// taken off. door.js brings this in only for somebody signed in: with no account, the list never leaves the device.
// The top half touches no page: the service puts two lists together by the same rule.
import { MINE_KEPT, MINE_LEARNT, MINE_TOGETHER, MINE_WITH, readMine, readWith, tidyGone, tidyMine, trimMine, writeMine, WRITING_TITLE } from './mine.js';
import { deviceStorage, KEPT_BEFORE, STAYED } from './stored.js';
import { claimWords, forgetWords } from './unsent.js';

/** The most reels somebody made that are kept with their account, the newest: the rest stay on the device they were made on. */
export const MOST_MADE = 1000;

/** The most reels taken off that an account remembers, the latest: enough for a device long unused to be told. */
export const MOST_GONE = 300;

/** How many reels are sent to the account in one go, so that a long list is no longer a message than the service reads. */
export const AT_A_TIME = 40;

/** How long before a page asks for the account's list again, with nothing changed here. */
export const AGAIN_MS = 60_000;

const lately = (reel) => Math.max(reel.made, reel.seen);

/** Two devices' word of one reel as one: made and opened when either says, its latest name, and a title over none yet. */
function asOne(a, b) {
  const [last, other] = lately(b) > lately(a) ? [b, a] : [a, b], named = (b.named ?? 0) > (a.named ?? 0) ? b : a;
  return tidyMine({
    id: a.id, title: last.title === WRITING_TITLE ? other.title : last.title, name: named.name || a.name || b.name, named: named.named,
    key: a.key || b.key, made: Math.max(a.made, b.made), seen: Math.max(a.seen, b.seen), kept: Boolean(a.kept || b.kept), saved: Boolean(a.saved || b.saved), filmed: Boolean(a.filmed || b.filmed)
  });
}

/**
 * Two lists of somebody's reels as one, newest first: { reels, gone }, `gone` the reels taken off and when. One taken off stays
 * off, unless it was opened again since. Whichever way round they are given, and however often, it comes out the same.
 */
export function together(a, b) {
  const gone = new Map(), reels = new Map();
  for (const { id, at } of [...tidyGone(a.gone), ...tidyGone(b.gone)]) gone.set(id, Math.max(at, gone.get(id) ?? 0));
  for (const reel of [...a.reels, ...b.reels].map(tidyMine).filter(Boolean)) reels.set(reel.id, reels.has(reel.id) ? asOne(reels.get(reel.id), reel) : reel);
  const kept = [...reels.values()].filter((reel) => !(gone.get(reel.id) >= lately(reel))).sort((x, y) => lately(y) - lately(x) || (x.id < y.id ? -1 : 1));
  for (const reel of kept) gone.delete(reel.id);
  let made = 0;
  return {
    reels: trimMine(kept).filter((reel) => !(reel.key || reel.saved) || ++made <= MOST_MADE),
    gone: [...gone].map(([id, at]) => ({ id, at })).sort((x, y) => y.at - x.at || (x.id < y.id ? -1 : 1)).slice(0, MOST_GONE)
  };
}

/** What `both` (together) has that the account's own list, `theirs`, has not, or knows less of: { reels, gone }. */
export function newsFor(theirs, both) {
  const had = new Map(theirs.reels.map((reel) => [reel.id, JSON.stringify(tidyMine(reel))])), off = new Map(theirs.gone.map(({ id, at }) => [id, at]));
  return { reels: both.reels.filter((reel) => had.get(reel.id) !== JSON.stringify(reel)), gone: both.gone.filter(({ id, at }) => off.get(id) !== at) };
}

/** Whether the list here has anything the account has not been told, it is time to ask it again, or it is another's than who is signed in, where that is known (`whose`, as GET /account says it). */
export function dueTogether(storage, now = Date.now(), whose = null) {
  const { of, ids, gone, at } = readWith(storage);
  if (!of || (whose && whose !== of) || gone.length || now - at >= AGAIN_MS || at > now) return true;
  return readMine(storage).some((reel) => !ids.includes(reel.id) || Math.max(lately(reel), reel.named ?? 0) > at);
}

const keepWith = (storage, kept) => { try { storage.setItem(MINE_WITH, JSON.stringify(kept)); } catch { /* asked again on the next page */ } };

/**
 * Makes the list here and the one with the account signed in to the same, and says whether the one here changed. What was on
 * this device before anybody signed in joins their account; what an account signed in here before this one brought goes first.
 * Asked while anything changes here, that is not lost: the list is read again before it is written. Throws where the service
 * cannot be asked, with nothing changed: the next page asks again. `ask` is fetch, or a stand-in, and `goes(id)` is told each reel
 * that left the list here as another's, or as taken off on another device: any copy of it kept to play with no internet goes too.
 */
export async function keepTogether(storage, { ask = globalThis.fetch, now = Date.now, goes = () => {} } = {}) {
  const from = async (body = null) => {
    const res = await ask('/account/reels', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    if (!res.ok) throw new Error(`the account's reels: ${res.status}`);
    return res.json();
  };
  const at = now();
  let theirs = await from();
  const had = readMine(storage), before = JSON.stringify(had);
  const kept = readWith(storage), last = kept.of ? kept : stayedHere(storage), another = Boolean(last.of && last.of !== theirs.of);
  if (another) { takeOff(storage, last); forgetWords(storage, { theirs: true }); }
  claimWords();
  const here = () => ({ reels: readMine(storage), gone: readWith(storage).gone });
  const news = newsFor(theirs, together(theirs, here()));
  while (news.reels.length || news.gone.length) theirs = await from({ reels: news.reels.splice(0, AT_A_TIME), gone: news.gone.splice(0, AT_A_TIME) });
  const now2 = here(), told = new Set(theirs.gone.map(({ id }) => id)), both = together(theirs, now2);
  // a reel only this device can keep (MOST_MADE) stays on it
  const mine = [...both.reels, ...now2.reels.filter((reel) => reel.key && !both.reels.some(({ id }) => id === reel.id) && !both.gone.some(({ id }) => id === reel.id))];
  if (JSON.stringify(mine) !== before) writeMine(storage, mine);
  keepWith(storage, { of: theirs.of, ids: theirs.reels.map(({ id }) => id).filter((id) => mine.some((reel) => reel.id === id)), gone: now2.gone.filter(({ id }) => !told.has(id)), at });
  try { storage.removeItem(STAYED); } catch { /* nothing is kept here */ }
  for (const { id } of had) if ((told.has(id) || (another && last.ids.includes(id))) && !mine.some((reel) => reel.id === id)) goes(id);
  const changed = JSON.stringify(readMine(storage)) !== before;
  if (changed) say();
  return changed;
}

/** Has the page draw what lists reels, or names one of them, again. */
const say = () => {
  globalThis.document?.dispatchEvent?.(new Event(MINE_LEARNT));
  globalThis.dispatchEvent?.(new Event(MINE_TOGETHER));
};

/** The saved reels that stayed here as their account was signed out somewhere else (apart): { of, ids }, or neither where there are none. */
function stayedHere(storage) {
  try {
    const { of, ids } = JSON.parse(storage.getItem(STAYED) ?? '{}');
    if (typeof of === 'string' && Array.isArray(ids)) return { of, ids };
  } catch { /* as if there were none */ }
  return { of: '', ids: [] };
}

/** Takes the reels `kept` with an account off the list here, and forgets whose they were. */
function takeOff(storage, kept) {
  writeMine(storage, readMine(storage).filter((reel) => !kept.ids.includes(reel.id)));
  try { storage.removeItem(MINE_WITH); } catch { /* nothing is kept here */ }
}

/**
 * As somebody signs out: the reels their account has leave this device, so the next person on it never sees them, and never has
 * them join an account of their own. Any the account has not got stay, as they are nowhere else. As an account is closed
 * (`closed`) they all stay, as it has them no longer. On a phone signed out from somewhere else, those saved on it `stay`, to be found and
 * played, but not deleted: a film saved for a flight was gone once its owner had signed out of a library's computer, which signs out every
 * device (24 Dec 2026). They go as another account signs in (keepTogether). Gives back the ids of those that went.
 */
export function apart(storage, { closed = false, stay = [] } = {}) {
  const kept = readWith(storage), had = new Set(readMine(storage).map(({ id }) => id));
  if (closed) { try { storage.removeItem(MINE_WITH); storage.removeItem(KEPT_BEFORE); } catch { /* nothing is kept here */ } return []; }
  const stays = kept.ids.filter((id) => had.has(id) && stay.includes(id)), left = kept.ids.filter((id) => had.has(id) && !stay.includes(id));
  takeOff(storage, { ...kept, ids: left });
  if (stays.length) {
    writeMine(storage, readMine(storage).map((reel) => (stays.includes(reel.id) ? { ...reel, key: '' } : reel)));
    try { storage.setItem(STAYED, JSON.stringify({ of: kept.of, ids: stays })); } catch { /* nothing is kept here */ }
  }
  if (left.length) say();
  return left;
}

/** How long after the list here changes the account is told: a name and then another are told as one. */
const SOON_MS = 1200;

/** How long signing out waits for the account to be told of a reel it has not got. */
const LAST_WORD_MS = 3000;

let on = false, heard = false, asking = null, soon = 0;

/** Lets go of the copy of a reel kept here (kept.js, which only a page can bring in, and the service reads this file too). */
const goes = (id) => import('./kept.js').then(({ forgetReel }) => forgetReel(id)).catch(() => { /* none is kept here */ });

let again = null;

/** What was saved here to play with no internet, before the account signed in was signed out here, is saved here again (keepAgain, kept.js). */
function savedAgain(storage) {
  try { if (again || !storage.getItem(KEPT_BEFORE)) return; } catch { return; }
  const { of, ids } = readWith(storage);
  if (of) again = import('./kept.js').then(({ keepAgain }) => keepAgain({ of, ids }, { storage, still: () => readWith(storage).of === of })).catch(() => { /* on the next page */ }).finally(() => { again = null; });
}

/** Asks the account now, if there is anything to say or it is time to; one ask at a time. */
function askNow(storage, whose = null) {
  clearTimeout(soon);
  if (!on || asking || !dueTogether(storage, Date.now(), whose)) return asking ?? Promise.resolve(false);
  asking = keepTogether(storage, { goes }).catch(() => false).finally(() => { asking = null; });
  return asking;
}

/** From now on this page keeps the list here and the one with the account signed in to the same (door.js, as it learns somebody is signed in, and `whose` account it is). */
export function startTogether(whose = null, storage = deviceStorage()) {
  if (!storage) return Promise.resolve(false);   // a browser that keeps nothing has no list
  on = true;
  if (!heard) {
    heard = true;
    document.addEventListener(MINE_KEPT, () => { clearTimeout(soon); if (on) soon = setTimeout(askNow, SOON_MS, storage); });
  }
  return askNow(storage, whose).then((changed) => { savedAgain(storage); return changed; });
}

/** Before somebody signs out: the account is told of anything it has not got, if it can be soon. */
export const lastWord = (storage = deviceStorage()) => (storage ? Promise.race([askNow(storage), new Promise((done) => setTimeout(done, LAST_WORD_MS))]) : Promise.resolve());

/** Somebody has been signed out here, or closed their account (`closed`): apart, but for the reels that `stay`, and nothing more is asked. Gives back the ids of the reels that left this device. */
export function endTogether({ closed = false, stay = [] } = {}, storage = deviceStorage()) {
  on = false;
  clearTimeout(soon);
  return storage ? apart(storage, { closed, stay }) : [];
}
