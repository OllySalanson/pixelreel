// Your reels: the reels someone has made or opened on this website, listed on their own
// device, the latest first, so that they can find them again, call them what they like, and
// delete the ones they made for good (or take one they were sent off the list). The list is
// kept in the browser and never sent anywhere, but to the account of somebody who signs in (together.js). A reel they made has the key the service gave
// when it was begun, which is what lets its maker, and nobody else, delete it.
// The top half touches no page, so Node can test it.
import { forgetReel, putRight, reelPoster } from './kept.js';
import { reelie } from './landscape.js';
import { ANSWER_MS, reach, within } from './older.js';
import { restsOn, sameAgain } from './onepress.js';
import { CANNOT_PLAY, haveReel, showOf, unreached, waitingFor } from './reels.js';
import { startShots } from './shots.js';
import { deviceStorage } from './stored.js';
import { goesAway } from './trouble.js';
import { createKit, H, W } from '../../src/kit.js';

export { unreached };

/** Claude's words for a question that is nobody's trouble (isFine in service/moment.mjs): one to wonder at, and one about somebody's own day. */
export const FINE = ['ordinary', 'everyday'];

/** Where the list is kept, in the browser's own storage. */
export const MINE = 'pixelreel-mine';

/** The most reels listed that someone was sent and has not saved: older ones drop off the end (they are still where they were). */
export const MOST = 30;

/**
 * The list, newest first, with no more than MOST of the reels someone was sent. Every reel they made stays, however many:
 * its key, the only way to delete it, is kept nowhere else, and the thirty-first once pushed the first off with no word
 * said (free to paying, 23 Dec 2026). So does every one they pressed Save to Your reels on, which thirty more opened after it
 * took off Your reels, untold (24 Dec 2026).
 */
export function trimMine(reels) {
  let sent = 0;
  return reels.filter((reel) => reel.key || reel.saved || ++sent <= MOST);
}

/** From how many reels Your reels has a line to find one by its name: fewer are all in sight (boot.js counts the same). */
export const FIND_FROM = 7;

/** Words as they are looked for: small letters, no accents, one space between them. */
const plain = (words) => String(words ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * Whether a reel called `name` is one being looked for with `words`: every word written is
 * somewhere in its name, in any order, whole or in part, in large letters or small. Nothing
 * written finds every reel.
 */
export function findsReel(name, words) {
  const called = plain(name);
  return plain(words).split(' ').every((word) => called.includes(word));
}

/** How well a reel called `name` answers `words`, best first: 0 where each is a word of its name ("cat" for "cats" too), 1 where each begins one, else 2 ("cat" in "catching" came before every cat). */
export function findRank(name, words) {
  const said = plain(name).split(/[^\p{L}\p{N}]+/u), sought = plain(words).split(' ').filter(Boolean);
  if (sought.every((word) => said.some((one) => one === word || one === `${word}s` || `${one}s` === word))) return 0;
  return sought.every((word) => said.some((one) => one.startsWith(word))) ? 1 : 2;
}

/** When a reel came to be somebody's: when they made it, or, for one they were sent, last opened it. */
const cameOf = (reel) => reel.made || reel.seen;

const dayOf = (at) => { const day = new Date(at); return new Date(day.getFullYear(), day.getMonth(), day.getDate()); };

/** When a reel came, as its poster says it: Today, Yesterday, the day of the week for the last week, then its date, with its year where that is another. */
export function whenWords(at, now = Date.now()) {
  if (!at) return '';
  const days = Math.round((dayOf(now) - dayOf(at)) / 86_400_000), day = new Date(at);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return day.toLocaleDateString('en-GB', { weekday: 'long' });
  return day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(day.getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }) });
}

/** Where a tab keeps which months of Your reels are open. */
const TINS = 'pixelreel-mine-open';

/**
 * How many reels are out on the shelf, the newest first, where there are too many for all of them (SHELF_ALL): on a phone one
 * large and ten small, two across, and on a laptop ten, five across. The rest are put by, each month's in a tin.
 */
export const SHELF = 11, SHELF_WIDE = 10, SHELF_ALL = 25;

const monthOf = (reel) => { const day = new Date(cameOf(reel)); return `${day.getFullYear()}-${day.getMonth() + 1}`; };

/** The reels that are put by, by the month they came: [{ month, says, reels }], the latest first. None where all are out. */
export function tinsOf(reels, shelf = SHELF, now = Date.now()) {
  if (reels.length <= SHELF_ALL) return [];
  const tins = [];
  for (const reel of reels.slice(shelf)) {
    const month = monthOf(reel), day = new Date(cameOf(reel)), says = day.toLocaleDateString('en-GB', { month: 'long', ...(day.getFullYear() === new Date(now).getFullYear() ? {} : { year: 'numeric' }) });
    // the rest of a month whose newest are out says so: "December, 14 reels" was not all of December's
    if (tins.at(-1)?.month !== month) tins.push({ month, says: month === monthOf(reels[shelf - 1]) ? `Earlier in ${says}` : says, reels: [] });
    tins.at(-1).reels.push(reel);
  }
  return tins;
}

/** What a screen reader is told as the list is narrowed to `found` of its reels. */
export const foundWords = (found) => (found === 0 ? 'None of your reels is called that.' : found === 1 ? '1 reel found.' : `${found} reels found.`);

const isId = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{22}$/.test(id);
const words = (value, most) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, most) : '');

/** One reel of the list, tidied, or null if it is not one: { id, title, name, key, made, seen }. `seen` is when it was last opened, `named`, for one its maker has named, when they last did, and `kept`, for one that showed who to ring and that they asked to keep (keepAway). */
export function tidyMine(reel) {
  if (!reel || !isId(reel.id)) return null;
  return {
    id: reel.id,
    title: words(reel.title, 120) || 'A pixel reel',
    name: words(reel.name, 80),   // what its maker calls it, if they have named it
    key: typeof reel.key === 'string' ? reel.key.slice(0, 200) : '',
    made: Number.isFinite(reel.made) ? reel.made : 0,
    seen: Number.isFinite(reel.seen) ? reel.seen : 0,
    ...(Number.isFinite(reel.named) && reel.named > 0 ? { named: reel.named } : {}),
    ...(reel.kept === true ? { kept: true } : {}),
    ...(reel.saved === true ? { saved: true } : {}),   // kept to play with no internet (kept.js): never dropped off the end of the list
    ...(reel.filmed === true ? { filmed: true } : {})   // its video has been sent, or saved (sendit.js), so a line changed since is not in what somebody else has (line.js)
  };
}

/**
 * The list, newest first. `storage` is the browser's localStorage, or anything like it; a
 * browser that will not keep things has no list.
 */
export function readMine(storage) {
  let kept;
  try { kept = JSON.parse(storage.getItem(MINE) ?? '[]'); } catch { kept = []; }
  const seen = new Set();
  const reels = (Array.isArray(kept) ? kept : []).map(tidyMine)
    .filter((reel) => reel && !seen.has(reel.id) && seen.add(reel.id))
    .sort((a, b) => Math.max(b.made, b.seen) - Math.max(a.made, a.seen));
  return trimMine(reels);
}

/** What the page hears as the list on this device changes, whatever changed it: an account signed in to is told (together.js). */
export const MINE_KEPT = 'pixelreel-mine-kept';

/** What the page hears when somebody's account has brought reels to the list here, or taken some off it, or they went as it was signed out of. */
export const MINE_TOGETHER = 'pixelreel-mine-together';

/** Keeps `reels` as the list. Says whether it could. */
export function writeMine(storage, reels) {
  try {
    storage.setItem(MINE, JSON.stringify(trimMine(reels)));
    globalThis.document?.dispatchEvent?.(new Event(MINE_KEPT));
    return true;
  } catch {
    return false;   // private browsing, or no room: the reel is still made, just not listed
  }
}

/** Adds a reel that has just been begun to the top of the list: { id, title, key }. Gives back the list. */
export function rememberMine(storage, reel, now = Date.now()) {
  const added = tidyMine({ ...reel, made: now });
  if (!added) return readMine(storage, now);
  const reels = [added, ...readMine(storage, now).filter((each) => each.id !== added.id)];
  writeMine(storage, reels);
  return trimMine(reels);
}

/**
 * Changes what is known of a reel that is in the list (its `title` once Claude has written
 * it, the `name` its maker gives it). A reel that is not in the list
 * is not added: it is someone else's. Gives back the list.
 */
export function updateMine(storage, id, changes, now = Date.now()) {
  const reels = readMine(storage, now), at = reels.findIndex((reel) => reel.id === id);
  if (at < 0) return reels;
  const changed = tidyMine({ ...reels[at], ...changes, ...(typeof changes.name === 'string' && changes.name !== reels[at].name ? { named: now } : {}) });
  // nothing is written when nothing has changed: a page that is waiting asks every two seconds
  if (JSON.stringify(changed) !== JSON.stringify(reels[at])) { reels[at] = changed; writeMine(storage, reels); }
  return reels;
}

/**
 * Notes that a reel has been opened, on its own page: it goes to the top of the list, and
 * joins it if it was not there (one someone was sent, say), with no key, so it can be taken
 * off the list but not deleted. Gives back the list.
 */
export function openedMine(storage, reel, now = Date.now()) {
  const reels = readMine(storage, now), at = reels.findIndex((each) => each.id === reel.id);
  const opened = tidyMine(at < 0 ? { ...reel, key: '', made: 0, seen: now } : { ...reels[at], ...(reel.title ? { title: reel.title } : {}), seen: now });
  if (!opened) return reels;
  writeMine(storage, [opened, ...reels.filter((each) => each.id !== opened.id)]);
  return readMine(storage, now);
}

/**
 * A reel begun by the Pixel Reel button in the browser's toolbar (extension/) opens on its own
 * page with the key the service gave it after the "#" of the address, as `#key=...`, since
 * the button cannot reach this site's storage: it joins the list as one made here. A reel
 * already listed with a key keeps its own, so a link with a key in it cannot take that away.
 * Says whether the key was taken.
 */
export function takeKey(storage, reel, hash, now = Date.now()) {
  const key = new URLSearchParams(String(hash).replace(/^#/, '')).get('key');
  if (!key || readMine(storage, now).some((each) => each.id === reel.id && each.key)) return false;
  return rememberMine(storage, { ...reel, key }, now).some((each) => each.id === reel.id && each.key === key.slice(0, 200));
}

/**
 * Where a device that somebody has signed in on keeps what it knows of the list kept with their account (together.js, which
 * keeps the two the same): { of, ids, gone, at }, a mark for whose it is, the reels it has, those taken off here since, and when
 * it was last asked. None of it is there for a visitor without an account.
 */
export const MINE_WITH = 'pixelreel-mine-with';

/** What the device keeps of it, or nothing known. */
export function readWith(storage) {
  let kept = null;
  try { kept = JSON.parse(storage.getItem(MINE_WITH) ?? 'null'); } catch { /* as if nothing were kept */ }
  const list = (value) => (Array.isArray(value) ? value : []);
  return { of: typeof kept?.of === 'string' ? kept.of : '', ids: list(kept?.ids).filter(isId), gone: tidyGone(kept?.gone), at: Number.isFinite(kept?.at) ? kept.at : 0 };
}

/** Which reels were taken off a list, and when, tidied: [{ id, at }]. */
export const tidyGone = (gone) => (Array.isArray(gone) ? gone : []).filter((one) => isId(one?.id) && Number.isFinite(one.at)).map(({ id, at }) => ({ id, at }));

/** Notes that `reel` was taken off here, for the account that has it to be told: never earlier than it was last opened, by a clock that is ahead of this one. */
function goneMine(storage, reel, now, { sure = false } = {}) {
  const kept = readWith(storage);
  if (!kept.ids.includes(reel.id) && !(sure && kept.of)) return;
  try {
    storage.setItem(MINE_WITH, JSON.stringify({ ...kept, ids: kept.ids.filter((id) => id !== reel.id), gone: [...kept.gone, { id: reel.id, at: Math.max(now, reel.made, reel.seen) }] }));
  } catch { /* it comes back from the account, to be taken off again */ }
}

/** Takes a reel off the list. Gives back the list. */
export function forgetMine(storage, id, now = Date.now()) {
  const before = readMine(storage, now), reels = before.filter((reel) => reel.id !== id);
  if (reels.length !== before.length) {
    writeMine(storage, reels);
    goneMine(storage, before.find((reel) => reel.id === id), now, { sure: true });   // told of a moment ago, the account may have it and this device not know so: it came back (25 Dec 2026)
  }
  return reels;
}

/**
 * Where the reels made here that showed who to ring are kept, by their id and their key alone: on no list, here or with an account. A child asked
 * about their uncle on the family's tablet, and whoever opened Pixel Reel there next saw it by its name, made by you (24 Dec 2026). The key is
 * kept, so whoever made it may still delete it on its own page, or have it on their list (keepAway).
 */
export const AWAY = 'pixelreel-mine-away';
export const readAway = (storage) => {
  try { return JSON.parse(storage.getItem(AWAY) ?? '[]').filter((reel) => isId(reel?.id) && typeof reel.key === 'string' && reel.key).map(({ id, key, made }) => tidyMine({ id, key, made })); } catch { return []; }
};
export const writeAway = (storage, reels) => { try { storage.setItem(AWAY, JSON.stringify(reels.map(({ id, key, made }) => ({ id, key, made })))); } catch { /* nowhere to keep it: it is on no list either */ } };

/** Reel `id` as it was made here, with its key, on a list or on none (AWAY), or null for one somebody was sent. */
export const madeHere = (storage, id) => readMine(storage).find((reel) => reel.id === id && reel.key) ?? readAway(storage).find((reel) => reel.id === id) ?? null;

/** Takes reel `id`, which showed who to ring, off every list, unless whoever made it has asked to keep it. Says whether it is on none. */
export function putAway(storage, id, now = Date.now()) {
  const reel = readMine(storage).find((one) => one.id === id);
  if (reel?.kept) return false;
  if (reel?.key) writeAway(storage, [reel, ...readAway(storage).filter((one) => one.id !== id)]);
  if (reel) {
    writeMine(storage, readMine(storage).filter((one) => one.id !== id));
    goneMine(storage, reel, now, { sure: true });
  }
  return true;
}

/** Notes a reel just begun ({ id, title, key }) whose words plainly are somebody's own trouble: never on a list, not even for a moment. */
export function awayMine(storage, reel, now = Date.now()) {
  const added = tidyMine({ ...reel, made: now });
  if (added?.key) writeAway(storage, [added, ...readAway(storage).filter((one) => one.id !== added.id)]);
}

/** The most of the reels on no list that are asked about as a list is drawn (freshTitles). */
const MOST_BACK = 20;
/** Puts `reel`, taken off the list and since found to be ordinary, back on it, when it was made still known. Says whether it is there. */
function putBack(storage, reel, now) {
  const back = tidyMine({ ...reel, seen: now });
  if (!writeMine(storage, [back, ...readMine(storage).filter((one) => one.id !== reel.id)])) return false;
  writeAway(storage, readAway(storage).filter((one) => one.id !== reel.id));
  return true;
}

/** Puts reel `id`, on no list till now, on the list called `title`, as whoever made it asked. Says whether it is there. */
export function keepAway(storage, { id, title }, now = Date.now()) {
  const reel = readAway(storage).find((one) => one.id === id);
  if (!reel) return false;
  const kept = rememberMine(storage, { id, title, key: reel.key, kept: true }, now).some((one) => one.id === id) && readMine(storage).some((one) => one.id === id);
  if (kept) writeAway(storage, readAway(storage).filter((one) => one.id !== id));
  return kept;
}

/** What a reel made on this website is called while Claude writes it, before it has a title of its own (the service's too). */
export const WRITING_TITLE = 'Your reel';

/** What the page hears when the list has learnt something from the service (a reel's title, freshTitles; a reel gone, dropGone), for whatever else on it names a reel in it (the newest-reel line over the home page's box). */
export const MINE_LEARNT = 'pixelreel-mine-learnt';

/**
 * Asks the service for the titles of reels still listed as WRITING_TITLE and not renamed:
 * ones whose page was left before Claude had named them. Each written one takes its own
 * title, and the page hears MINE_LEARNT. `get` is fetch, or a stand-in. Resolves to whether any changed.
 */
export async function freshTitles(storage, { get = fetch, now = Date.now() } = {}) {
  const off = readAway(storage).slice(0, MOST_BACK);
  let changed = false;
  for (const reel of readMine(storage, now).filter((each) => each.title === WRITING_TITLE && !each.name)) {
    try {
      const res = await get(`/r/${reel.id}/play.json`, { headers: reel.key ? { 'x-reel-key': reel.key } : {} });
      if (!res.ok) continue;
      const { title, moment, unsaid, given } = await res.json();
      // its page was closed before Claude had said that it is somebody's own trouble: it is on no list, and never named here
      if (goesAway(moment, Boolean(given)) && putAway(storage, reel.id, now)) { changed = true; continue; }
      if (unsaid) continue;   // nor is it known yet: it is asked again, and stays Your reel
      if (typeof title === 'string' && title.trim() && title !== WRITING_TITLE) { updateMine(storage, reel.id, { title }, now); changed = true; }
    } catch { /* not online, or the service is busy: it is asked again next time */ }
  }
  // and one taken off that turns out to be ordinary is put back, by its own name: the reels of a gas bill and a scan's appointment were off every list
  // for the word `worry` alone (24 Dec 2026). Only what the service says goes on a list (`listed`), never what it cannot say
  for (const reel of off) {
    try {
      const res = await get(`/r/${reel.id}/play.json`, { headers: { 'x-reel-key': reel.key } });
      const play = res.ok ? await res.json() : null;
      if (play?.listed === true && putBack(storage, { ...reel, title: play.title }, now)) changed = true;
    } catch { /* the same */ }
  }
  if (changed) globalThis.document?.dispatchEvent(new Event(MINE_LEARNT));
  return changed;
}

/**
 * The header that says whoever asks made reel `id`: its key, kept on their device since it was made here, or nothing for a reel
 * they were sent. The service tells what was typed for a reel, and which reel it was made from, only where it is right (server.mjs).
 */
export function keyHeaders(id, storage = mineStorage()) {
  const { key } = madeHere(storage, id) ?? {};
  return key ? { 'x-reel-key': key } : {};
}

/** What is said of a reel its maker has just deleted, as it is so: its link leads nowhere from then on, and the store lets go of its files after 7 days (docs/deploy.md, "When something goes wrong"). */
export const DELETED_SAYS = 'Its link no longer works. Our spare copy goes in 7 days.';

/** What a reel is called in the list: the name its maker gave it, or else its own title. */
export const calledMine = (reel) => reel.name || reel.title;

/**
 * The name `typed` for `reel` in its Rename box, tidied as it is kept, or null where nothing would change: a box of
 * spaces alone, or the name it has now. Saved, a name of spaces said "Renamed." though the name stayed as it was
 * (odd-data hunt, 18 Dec 2026).
 */
export function newName(reel, typed) {
  const name = words(typed, 80);
  return name && name !== calledMine(reel) ? name : null;
}

const NOWHERE = { getItem: () => null, setItem: () => { throw new Error('nowhere to keep it'); } };

/** The list's storage on this device. */
export const mineStorage = () => deviceStorage() ?? NOWHERE;

/**
 * Deletes a reel for good: asks the service, with the key its maker was given, then takes it
 * off the list. Resolves to 'deleted', 'gone' (it had gone already: off the list it comes),
 * 'failed' (it is still there, and still listed) or 'unreached' (so is it: the service could
 * not be reached at all). One stopped before it was written does not count as one of theirs: `told` is given what the service said
 * of that ({ stopped, last }, Door.stopped).
 */
export async function deleteMine(storage, reel, { ask = fetch, told = () => {} } = {}) {
  let status, answer = null;
  try {
    // only so long, as anything asked of the service is: on a line that died half way its keys stayed grey for good, before somebody who may be frightened (24 Dec 2026)
    await within(ANSWER_MS.page, async (signal) => {
      const res = await ask(`/r/${reel.id}`, { method: 'DELETE', headers: { 'x-reel-key': reel.key }, signal });
      status = res.status;
      if (status === 200) answer = await res.json?.().catch(() => null);
    });
  } catch {
    return 'unreached';
  }
  if (status !== 200 && status !== 404) return 'failed';
  if (answer) told(answer);
  forgetMine(storage, reel.id);
  writeAway(storage, readAway(storage).filter((one) => one.id !== reel.id));
  return status === 200 ? 'deleted' : 'gone';
}

/**
 * The two keys under a reel that is on no list (AWAY), for whoever made it: Keep it puts it in Your reels, and Delete it is rid of it
 * for good, once they say yes. The only Delete was on a reel's card in Your reels, so whoever was frightened had to keep it there to be
 * rid of it (24 Dec 2026). `kept` says whether it could be put on the list; `gone` lets go of whatever else this browser has of it; and
 * `leave` goes from its page, which would only say there is no reel. No stands where Delete it stood, so two quick taps delete nothing.
 * Where there is no reel to keep (`there`), as it failed, Keep it is away, and its place is still the one of Yes, delete it. Gives what looks at that again.
 */
export function startAway(line, { storage, reel, kept, gone, leave, there = () => true, ask = fetch }) {
  const says = line.querySelector('[role=status]'), [keep, remove] = line.querySelectorAll('button'), was = says.textContent;
  let sure = false;
  const look = () => { if (!remove.hidden) keep.hidden = !sure && !there(); };
  const put = (words, yes, no) => { says.textContent = words; keep.textContent = yes; remove.textContent = no; look(); };
  keep.addEventListener('click', async () => {
    if (!sure) {
      if (!kept()) { says.textContent = 'This browser cannot keep it.'; return; }
      says.textContent = 'It is in Your reels now.';
      keep.hidden = remove.hidden = true;
      return;
    }
    keep.disabled = remove.disabled = true;
    const how = await deleteMine(storage, reel, { ask });
    if (how === 'deleted' || how === 'gone') {
      says.textContent = DELETED_SAYS;
      keep.hidden = remove.hidden = true;
      gone();
      await forgetReel(reel.id).catch(() => { /* no copy is saved here to watch with no internet */ });
      leave();
      return;
    }
    keep.disabled = remove.disabled = sure = false;
    put(how === 'failed' ? 'That did not work. It is still here. Try again in a minute.' : `It is still here. ${unreached(globalThis.navigator?.onLine)}`, 'Keep it', 'Delete it');
  });
  remove.addEventListener('click', () => {
    sure = !sure;
    if (sure) put('Delete it for good?', 'Yes, delete it', 'No');
    else put(was, 'Keep it', 'Delete it');
  });
  look();
  return look;
}

/**
 * What the service says of a reel (its play.json), asked once for each in `plays` however often a list is drawn, once it is
 * settled: of one still being made, not reached, or that nobody can say anything of yet, the answer is let go, so the list drawn again asks afresh.
 * A reel made in another tab is listed here while it is written (elsewhere), and its page, once it is ready, moves it to the top of the list,
 * which draws it again: its poster said WRITING until the page was reloaded.
 */
export function askPlay(plays, id) {
  if (!plays.has(id)) {
    const asked = reach(`/r/${id}/play.json`, { headers: keyHeaders(id) }).then(({ ok, status, answer }) => (ok || (status === 404 && answer?.state === 'gone') ? answer : null)).catch(() => null);
    plays.set(id, asked);
    asked.then((play) => { if ((!play || play.unsaid || MAKING.includes(play.state)) && plays.get(id) === asked) plays.delete(id); });
    asked.then((play) => putRight(id, play)).catch(() => { /* nothing is kept here, or it is put right the next time */ });
  }
  return plays.get(id);
}

/** How soon a list asks again about a reel nobody could say anything of till now: the service has just had Claude asked (judgeLate, service/reels.mjs). */
export const SAID_MS = [3000, 9000];

/** Has the list here learn the names it has not (freshTitles), each as the service says in `plays` (askPlay), and draws it (`draw`) where any came. */
export async function learnNames(storage, plays, draw, waits = SAID_MS) {
  let unsaid = false;
  const get = async (url) => { const play = await askPlay(plays, url.split('/')[2]); unsaid ||= play?.unsaid === true; return { ok: Boolean(play), json: async () => play }; };
  if (await freshTitles(storage, { get })) draw();
  if (unsaid && waits.length) setTimeout(() => learnNames(storage, plays, draw, waits.slice(1)), waits[0]);
}

/** The states of a reel still being made. */
const MAKING = ['writing', 'queued', 'recording'];

/** How often Your reels asks again after one still being made, while it is looked at, and how many times: for about six minutes, and a reel takes one or two. */
export const MADE_MS = 10_000, MADE_ASKS = 36;

/** How long after it was begun the home page says how a reel stands that nobody has watched (dueOf). */
export const DUE_MS = 60 * 60 * 1000;

/** What the home page says of it, and the words of the way to it. Never what it is called, or was asked (startMineHere). */
export const DUE_SAYS = { making: ['Your reel is being made.', 'Back to it'], ready: ['Your reel is ready.', 'Watch it'] };

/** The newest of `reels`, where it was made by whoever has this list in the last hour and has not been watched since (`seen`, openedMine); or null. */
export function dueOf(reels, now = Date.now()) {
  const newest = reels.filter((reel) => reel.key && reel.made).sort((a, b) => b.made - a.made)[0];
  return newest && !newest.seen && newest.made <= now && newest.made > now - DUE_MS ? newest : null;
}

/** What each poster is called with nothing drawn on it. */
const unsigned = new WeakMap();

/**
 * Calls `poster` by the `sign` on its picture too, before when it came: "How to read your gas meter. Recording. Today". A picture says nothing to a screen reader, so whoever
 * listens was told of a reel still being made, or gone, or that could not be, as of any other (25 Dec 2026). In small letters, as capitals may be spelled out; with no sign, by its name alone.
 */
export function nameWithSign(poster, sign = null) {
  if (!unsigned.has(poster)) unsigned.set(poster, poster.getAttribute('aria-label') ?? '');
  const name = unsigned.get(poster), title = poster.querySelector('.poster-title')?.textContent.trim() ?? '', at = name.startsWith(title) ? /^[.?!]?/.exec(name.slice(title.length))[0].length + title.length : name.length;
  poster.setAttribute('aria-label', sign ? `${name.slice(0, at)} ${sign[0]}${sign.slice(1).toLowerCase()}.${name.slice(at)}` : name);
}

/** Puts the picture of reel `id` in its poster (reelPoster), from what the service says of it (askPlay). */
function drawPicture(poster, id, plays) {
  return askPlay(plays, id).then((play) => {
    const canvas = poster.querySelector('canvas');
    // one nobody has said is an ordinary question yet has no name here (freshTitles), nor a picture, which says as much
    const hushed = play?.unsaid === true && readMine(mineStorage()).some((reel) => reel.id === id && calledMine(reel) === WRITING_TITLE);
    try {
      if (hushed) throw new TypeError('nobody has said what it is about');
      haveReel(showOf(id, play.reel, { clips: play.clips ?? [] }, '', play.playful === true));
    } catch {
      // still being made, gone, made but not one the player can read, or out of reach with no copy kept here: Reelie stands
      // where its picture will be, with the sign its page has (watch.js), or none where nothing is known
      const g = canvas.getContext('2d'), px = createKit(g);
      g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      g.imageSmoothingEnabled = false;
      px.sky('#0b1220', '#24476b');
      px.stars(3);
      px.zoom(3, W / 2, 64, () => reelie(px, W / 2 - 13, 50, 3, { still: true }));
      const sign = !play || (hushed && play.state === 'ready') ? null : play.state === 'gone' ? 'THIS REEL HAS GONE' : play.state === 'failed' ? 'NO REEL THIS TIME'
        : play.state === 'ready' ? CANNOT_PLAY.sign : MAKING.includes(play.state) ? waitingFor(play).sign : null;
      if (sign) px.sign(sign, W / 2, 136, 16, ['gone', 'failed', 'ready'].includes(play.state) ? '#ebeac5' : '#ffcc4d');
      nameWithSign(poster, sign);
      return;
    }
    nameWithSign(poster);
    canvas.dataset.reel = id;
    startShots(poster);
  });
}

/** Whose a reel in the list is, in words. One they made that stayed on a phone they are signed out of has no key there (apart, together.js), and is theirs all the same. */
export const whoseMine = (reel) => (reel.key || reel.made ? 'Made by you' : 'Sent to you');
/** And as Your reels does: when it came, and whose it is only where it is not theirs; and, on the newest, what it taught (site.css). */
function shelfPoster(reel) {
  const poster = reelPoster(reel.id, calledMine(reel), reel.key || reel.made ? '' : whoseMine(reel), whenWords(cameOf(reel)));
  poster.append(Object.assign(document.createElement('span'), { className: 'poster-taught' }));
  return poster;
}


/** How many of someone's reels, the newest, the home page asks after, to take off those that have gone (dropGone). */
export const HOME_MOST = 4;

/**
 * Takes off the list kept on this device every reel among the `most` newest (the home page's HOME_MOST; Your reels has
 * them all) that the service says has gone, as its own page does (watch.js), so a gone reel never holds one of those
 * places: each one taken off brings an older one up, which is asked about in its turn. `ask` gives what the service says
 * of a reel by its id (askPlay). Resolves to whether any was taken off, when the page hears MINE_LEARNT (the bug hunt on
 * phones, F4: two "THIS REEL HAS GONE" posters led the list). Your reels kept a reel deleted on another device as "Made by
 * you", for good, as only the home page asked, and only of its newest four (18 Dec 2026).
 */
export async function dropGone(storage, ask, now = Date.now(), most = HOME_MOST) {
  let dropped = false;
  for (;;) {
    const reels = readMine(storage, now).slice(0, most);
    const plays = await Promise.all(reels.map((reel) => ask(reel.id)));
    const gone = reels.filter((_, at) => plays[at]?.state === 'gone');
    if (!gone.length) {
      if (dropped) globalThis.document?.dispatchEvent(new Event(MINE_LEARNT));
      return dropped;
    }
    for (const reel of gone) forgetMine(storage, reel.id, now);
    dropped = true;
  }
}

/**
 * Keeps the home page right for whoever has reels on this device: data-mine on <html>, as boot.js put it there before the page was
 * drawn, for as long as there is one. By it the bar has Your reels, the one way to them here. The page never says what one is called,
 * or shows its picture: the newest was named over the box and in it, and four stood under it, so the next to use a family's tablet, or
 * whoever else was signed in to the account, read there what somebody had asked on their own (24 Dec 2026).
 */
export function startMineHere() {
  if (!document.getElementById('make')) return;
  const storage = mineStorage(), plays = new Map(), { dataset } = document.documentElement;
  const look = () => {
    const reels = readMine(storage);
    if (reels.length) dataset.mine = 'yes';   // the first, made in another tab (elsewhere)
    else delete dataset.mine;
    if (reels.some((reel) => reel.key || reel.made)) dataset.begun = 'yes'; else delete dataset.begun;   // one made here, not only sent
  };
  // those the service says have gone come off the list
  const tidy = () => dropGone(storage, (id) => askPlay(plays, id)).then((dropped) => { if (dropped) look(); });
  // Whoever left as their reel was being made, and came back here, found nothing that said it was coming, or had come (29 Dec 2026). Said under the box, with no
  // name and no picture, and asked after until it is ready, while the page is looked at.
  const says = document.getElementById('mynotes-due');
  let asks = 0, asking = null;
  const due = async () => {
    clearTimeout(asking);
    const reel = says && dueOf(readMine(storage)), state = reel && (await askPlay(plays, reel.id))?.state;
    const making = MAKING.includes(state), [words, link] = DUE_SAYS[making ? 'making' : state] ?? [], said = words ? `${making} ${reel.id}` : '';
    if (says && (says.dataset.said ?? '') !== said) {   // said once: a screen reader would hear it again at every asking
      says.dataset.said = said;
      says.replaceChildren(...(words ? [`${words} `, Object.assign(document.createElement('a'), { className: 'mynotes-ready', textContent: link, href: `/r/${reel.id}` })] : []));
    }
    clearTimeout(asking);
    if (making && asks < MADE_ASKS) asking = setTimeout(() => { if (document.visibilityState === 'visible') { asks++; due(); } }, MADE_MS);
  };
  look();
  tidy();
  due();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') due(); });
  addEventListener('pageshow', (e) => { if (e.persisted) { plays.clear(); look(); tidy(); due(); } });
  addEventListener('storage', (e) => { if (elsewhere(e)) { look(); due(); } });   // a reel made, watched or taken off in another tab
  addEventListener(MINE_TOGETHER, () => { look(); tidy(); });
}

/**
 * True where storage event `e` says another tab has changed the list (MINE), or emptied the site's storage. Your reels, open in
 * one tab, said "No reels yet." beside the reel just made in the next, until it was reloaded (people hunt F3, 18 Dec 2026).
 */
const elsewhere = (e) => e.key === MINE || e.key === null;

/**
 * Shows the list on the page of your reels (/yours), in the block <div id="mine">, with
 * #mine-none instead while it is empty: each reel a poster with its picture, a link to its
 * page, whose it is, and under it a button to call it something else and a
 * button to delete it, which asks once more before it does.
 */
export function startMine() {
  const block = document.getElementById('mine');
  if (!block) return;
  const list = document.getElementById('mine-list'), tins = document.getElementById('mine-tins'), edit = document.getElementById('mine-edit'), said = document.getElementById('mine-said'), storage = mineStorage();
  const finder = document.getElementById('mine-find'), findBox = document.getElementById('mine-find-box'), found = document.getElementById('mine-found');
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text ? { textContent: text } : {});
  const button = (text, cls = 'plain-btn') => Object.assign(el('button', cls, text), { type: 'button' });

  // what the service says of each reel, for its picture (and for its title, if it was left
  // before Claude named it): asked once a visit, however often the list is drawn
  const plays = new Map();
  const playOf = (id) => askPlay(plays, id);
  const picture = (poster, id) => {
    drawPicture(poster, id, plays);
    playOf(id).then((play) => {
      if (typeof play?.taught === 'string') poster.querySelector('.poster-taught').textContent = play.taught;
      follow(poster, id, play ? play.state : making.has(id) ? 'recording' : null);   // one ask lost says nothing of it: it is asked after again
    });
  };
  // one still being made is asked after again, till it is ready: whoever left its page to wait here found WRITING on it until they loaded the page again (25 Dec 2026)
  const making = new Map();
  const follow = (poster, id, state) => {
    const { timer, asks = 0 } = making.get(id) ?? {};
    clearTimeout(timer);
    if (!MAKING.includes(state)) {
      if (making.delete(id)) { names(); tidy(); }
      return;
    }
    const later = () => {
      // out of the list while something else is looked for in it, it is asked after once it is back. Drawn afresh, the new one is as it comes near (clearTimeout, above)
      if (document.hidden || !block.contains(poster)) { making.set(id, { timer: setTimeout(later, MADE_MS), asks }); return; }
      making.set(id, { asks: asks + 1 });
      picture(poster, id);
    };
    making.set(id, asks < MADE_ASKS ? { timer: setTimeout(later, MADE_MS), asks } : { asks });
  };
  // and only as its poster comes near the screen (`looked`): every reel somebody made is listed, and a list of hundreds would
  // ask of them all, and draw all their pictures, before one was looked at. One it says has gone comes off the list then
  const looked = new Set();
  const near = new IntersectionObserver((entries) => {
    const come = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
    for (const poster of come) {
      near.unobserve(poster);
      looked.add(poster.dataset.mine);
      picture(poster, poster.dataset.mine);
    }
    if (come.length) tidy();
  }, { rootMargin: '600px' });
  const tidy = () => dropGone(storage, (id) => (looked.has(id) ? playOf(id) : null), Date.now(), Infinity).then((dropped) => { if (dropped) redraw(); });

  // What was last done to a reel is said where it was done, until the list is drawn for
  // something else: under the reel, or in its place once it has gone. (One line under the whole
  // list was out of sight under a long one, and went with the list when the last reel did.)
  // The page's own status line, out of sight and outside the list, says it to a screen reader;
  // of a reel gone, the place it leaves says it, as it is given the keyboard.
  let told = null;
  const tell = (reel, words, at = -1, found = -1) => {   // `at` is its place among them all, and `found` its place among those found by a name
    told = words ? { id: reel.id, words, gone: at >= 0, at, found, month: monthOf(reel) } : null;
    said.textContent = told?.gone ? '' : words;
  };
  // the button that was pressed has the keyboard back, in its row drawn afresh, and the page stays where it is: the
  // reel's poster had it, and the browser scrolled the page up to the poster's top to show it, 150 pixels at the
  // biggest letters, so the reel jumped down under her (round 138, Maureen)
  // (known by what it does, never by its words, which a browser that translates the page changes)
  const backTo = (reel, does) => block.querySelector(`a[href="/r/${reel.id}"]`)?.closest('li')?.querySelector(`[data-does="${does}"]`)?.focus({ preventScroll: true });

  // With many reels, one is found by its name: each letter written leaves in sight only the reels whose names have every word
  // of it, those whose names say it best first (findRank), out of whatever tin they are in; and with nothing written they are
  // all back where they were. The posters are moved, never drawn again. `tells` when someone has just written in the line, for
  // a screen reader.
  let shelves = [];   // each list on the page and the reels in it, in order: the shelf, then every tin
  function narrow(tells = false) {
    const all = shelves.flatMap(({ items }) => items), reels = all.filter((item) => !item.classList.contains('mine-gone'));
    const many = reels.length >= FIND_FROM;
    if (many) document.documentElement.dataset.many = 'yes';
    else { delete document.documentElement.dataset.many; if (findBox) findBox.value = ''; }
    // by its name on the page too, which a browser that translates the page changes
    const sought = findBox?.value.trim() ?? '', names = (item) => [item.called, item.querySelector('.poster-title')?.textContent ?? ''].filter((name) => findsReel(name, sought));
    const finds = sought ? reels.filter((item) => names(item).length) : [];
    // one found by its name and deleted says so where it was, till something else is written
    if (tells && told) told.found = -1;
    const place = sought && told?.found >= 0 ? all.find((item) => item.classList.contains('mine-gone')) : null;
    if (sought) {
      const best = finds.map((item) => ({ item, rank: Math.min(...names(item).map((name) => findRank(name, sought))) })).sort((a, b) => a.rank - b.rank).map(({ item }) => item);
      if (place) best.splice(told.found, 0, place);
      list.replaceChildren(...best);
    } else for (const { into, items } of shelves) into.replaceChildren(...items);
    for (const item of all) item.classList.toggle('mine-newest', !sought && item === all[0] && !item.classList.contains('mine-gone'));
    if (tins) tins.hidden = Boolean(sought) || shelves.length < 2;
    if (found) found.hidden = !sought || finds.length > 0 || Boolean(place);
    if (tells) said.textContent = sought ? foundWords(finds.length) : '';
  }
  // Rename and Delete stand under every reel once they are asked for, and until they are done with. The key says both: "Edit" told none of eight readers that
  // it is where a reel is deleted (25 Dec 2026)
  const EDITS = 'Rename or delete';
  edit?.addEventListener('click', () => {
    const on = block.toggleAttribute('data-edit');
    edit.firstElementChild.textContent = on ? 'Done' : EDITS;
  });
  findBox?.addEventListener('input', () => narrow(true));
  finder?.addEventListener('submit', (e) => { e.preventDefault(); list.querySelector('.mine-reel a')?.focus(); });   // Enter goes to the first one found
  findBox?.addEventListener('keydown', (e) => { if (e.key === 'Escape' && findBox.value) { findBox.value = ''; narrow(true); } });

  // the tins that are open, by their months, however often the list is drawn; and in this tab, as a browser that loads the page afresh for Back had shut the one a reel
  // was played out of (24 Dec 2026)
  const opened = new Set();
  try { for (const month of JSON.parse(sessionStorage.getItem(TINS) ?? '[]')) opened.add(month); } catch { /* a browser that keeps nothing: they start shut */ }
  const keepOpened = () => { try { sessionStorage.setItem(TINS, JSON.stringify([...opened])); } catch { /* nor here */ } };
  const wide = matchMedia('(min-width: 48rem)');   // as site.css has it
  function draw() {
    const reels = readMine(storage).sort((a, b) => cameOf(b) - cameOf(a));   // by when they came, as their posters say
    const gone = told?.gone ? told : null;
    block.hidden = reels.length === 0 && !gone;
    // none after all (boot.js counted one this list does not, or the last has gone): the
    // stylesheet's room for the list goes, and No reels yet comes back
    if (block.hidden) delete document.documentElement.dataset.mine;
    const none = document.getElementById('mine-none');
    if (none) none.hidden = !block.hidden;
    // a few of them are larger on a laptop, and one on its own as large as there is room for (site.css)
    if (reels.length === 1) block.dataset.few = 'one'; else if (reels.length < 5) block.dataset.few = ''; else delete block.dataset.few;
    near.disconnect();
    const items = reels.map((reel, at) => {
      // one made here is theirs, and can be deleted for good; one only opened here can be taken off the list, and its key
      // says so (round 57: "Remove" under one and "Delete" under the other, with nothing to say why they differ)
      const item = el('li', 'mine-reel');
      item.called = calledMine(reel);   // what it is found by (narrow)
      const poster = shelfPoster(reel);
      poster.dataset.mine = reel.id;
      if (looked.has(reel.id)) picture(poster, reel.id);
      else near.observe(poster);
      const keys = el('span', 'mine-keys'), rename = button('Rename'), remove = button(reel.key ? 'Delete' : 'Take off my list');
      rename.dataset.does = 'rename';
      remove.dataset.does = 'remove';
      // which reel each is for, to a screen reader, as the narrators' Choose is: "Rename" alone, in a list of buttons, said
      // nothing of which reel (round 139, Lee, with a screen reader)
      for (const key of [rename, remove]) key.append(el('span', 'sr-only', ` ${calledMine(reel)}`));
      keys.append(rename, remove);
      if (told && !told.gone && told.id === reel.id) keys.append(el('span', 'mine-told', told.words));
      item.append(poster, keys);

      // call it something else: under its poster, a box with what it is called now in it
      rename.addEventListener('click', () => {
        tell(reel, '');
        const form = el('form', 'mine-rename'), box = Object.assign(el('input'), { type: 'text', value: calledMine(reel), maxLength: 80, autocomplete: 'off' });
        box.setAttribute('aria-label', `A name for ${calledMine(reel)}`);
        const save = Object.assign(el('button', 'btn btn-gold btn-small', 'Save'), { type: 'submit' }), cancel = button('Cancel');
        form.append(box, save, cancel);
        keys.replaceWith(form);
        box.focus();
        // the whole name chosen, so what is typed takes its place, and the start of it in sight: the box showed a name
        // longer than itself from its end, "make a proper cup of tea" with How to out of sight, at the usual letters at
        // 1280 as at the biggest (round 138, Maureen). The keyboard's place is at its start too, where she is reading
        box.setSelectionRange(0, box.value.length, 'backward');
        box.scrollLeft = 0;
        const done = (words) => {
          tell(reel, words);
          draw();
          backTo(reel, 'rename');
        };
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const name = newName(reel, box.value);
          if (!name) { done(''); return; }   // nothing to change: let be, as Cancel does
          updateMine(storage, reel.id, { name });
          // not of one taken off in another tab meanwhile, which has gone from the list by now, nor where the browser reads and will not write
          const now = readMine(storage).find((one) => one.id === reel.id);
          done(!now ? '' : now.name === name ? 'Renamed.' : 'This browser cannot keep it.');
        });
        cancel.addEventListener('click', () => done(''));
        box.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(''); });
      });

      // delete it for good: asked twice, since it cannot be put back
      remove.addEventListener('click', (first) => {
        tell(reel, '');
        const keep = () => { draw(); backTo(reel, 'remove'); };
        // The keyboard goes to the question, never to its Yes: Enter pressed twice on Delete deleted the reel for good (24 Dec 2026)
        const ask = (words, does, then) => {
          const sure = el('span', 'mine-sure'), says = el('span', null, words), yes = button(does, 'btn btn-gold btn-small'), no = button('No, keep it'), asked = performance.now();
          sure.append(says, yes, no);
          keys.replaceWith(sure);
          restsOn(says);
          no.addEventListener('click', keep);
          yes.addEventListener('click', (e) => { if (!sameAgain(e, first, performance.now() - asked)) then(yes, no); });
        };
        // a reel that has gone leaves its place, which is given the keyboard and says so
        const goneFrom = (words) => {
          tell(reel, words, at, findBox?.value.trim() ? [...list.children].indexOf(item) : -1);
          draw();
          block.querySelector('.mine-gone > p')?.focus({ preventScroll: true });
        };
        if (!reel.key) {
          ask('Take it off your list?', 'Yes, remove it', () => {
            forgetMine(storage, reel.id);
            forgetReel(reel.id).catch(() => {});   // and the copy Save to Your reels kept here, which whoever lost the internet on this device was shown (24 Dec 2026)
            goneFrom(`Removed: ${calledMine(reel)}.`);
          });
          return;
        }
        ask('Delete it for good?', 'Yes, delete it', async (yes, no) => {
          yes.disabled = no.disabled = true;
          const how = await deleteMine(storage, reel, { told: (said) => { import('./door.js').then(({ keepLast }) => keepLast(said)).catch(() => {}); } });
          if (how === 'deleted' || how === 'gone') await forgetReel(reel.id).catch(() => {});   // and any copy kept here to play with no internet
          if (how === 'deleted' || how === 'gone') { goneFrom(`Deleted: ${calledMine(reel)}. ${DELETED_SAYS}`); return; }
          tell(reel, how === 'failed' ? 'That did not work. It is still there. Try again in a minute.' : `It is still there. ${unreached(navigator.onLine)}`);
          keep();
        });
      });
      return item;
    });
    // the newest on the shelf, and with many, the rest in a tin for each month, which opens where it stands
    const put = tinsOf(reels, wide.matches ? SHELF_WIDE : SHELF), out = items.length - put.reduce((sum, tin) => sum + tin.reels.length, 0);
    shelves = [{ into: list, items: items.slice(0, out) }];
    let from = out;
    tins?.replaceChildren(...put.map(({ month, says, reels: inside }) => {
      const tin = el('details', 'mine-tin'), lid = el('summary', 'mine-lid'), into = el('ul', 'posters mine-list');
      lid.append(...(document.getElementById('mine-can')?.content.cloneNode(true).childNodes ?? []), el('span', 'mine-month', says), el('span', 'mine-many', `${inside.length} ${inside.length === 1 ? 'reel' : 'reels'}`));
      into.setAttribute('aria-label', `Your reels of ${says}`);
      into.setAttribute('role', 'list');
      tin.open = opened.has(month);
      tin.addEventListener('toggle', () => { if (tin.open) opened.add(month); else opened.delete(month); keepOpened(); });
      shelves.push({ into, items: items.slice(from, from += inside.length) });
      tin.append(lid, into);
      return tin;
    }));
    if (gone) {
      const place = el('li', 'mine-reel mine-gone'), words = Object.assign(el('p', null, gone.words), { tabIndex: -1 });
      place.append(words, el('span', 'mine-keys'));   // the room a reel's buttons have under it, so the next is as far away as ever
      // on the shelf or in its month's tin, once each has its reels: counted as one of them, it moved a reel into the wrong month in every tin before it. The last of its month leaves no tin: then after the shelf
      const nth = gone.at < out ? 0 : put.findIndex(({ month }) => month === gone.month) + 1, before = shelves.slice(0, nth).reduce((sum, { items: its }) => sum + its.length, 0);
      shelves[nth].items.splice(gone.at - before, 0, place);
    }
    narrow();
  }
  draw();
  // reels whose page was left before Claude named them, from what the service said of them for their pictures
  const names = () => learnNames(storage, plays, () => redraw());
  names();
  addEventListener(MINE_TOGETHER, () => { redraw(); names(); });
  // coming back to this page with Back finds the reel just made in the list, and asks afresh how each one is
  addEventListener('pageshow', (e) => { if (e.persisted) { plays.clear(); looked.clear(); tell(null, ''); draw(); } });
  // a reel made, renamed or taken off in another tab is in the list as soon as it is (elsewhere)
  addEventListener('storage', (e) => { if (elsewhere(e)) redraw(); });
  wide.addEventListener('change', redraw);   // a tablet turned over, or a window made wider
  // the list as it is now, drawn for something nobody pressed here, but not while a name is being changed or a delete asked
  // about: closing either draws the list as it is by then. The keyboard stays where it was
  function redraw() {
    if (block.querySelector('.mine-rename, .mine-sure')) return;
    const was = block.contains(document.activeElement) ? document.activeElement : null, href = was?.closest('li')?.querySelector('a')?.getAttribute('href');
    draw();
    const item = href ? block.querySelector(`a[href="${href}"]`)?.closest('li') : null;
    if (!item) return;
    const again = was.matches('a') ? item.querySelector('a') : item.querySelector(`[data-does="${was.dataset.does}"]`);
    again?.focus({ preventScroll: true });
  }
}
