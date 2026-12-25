// Reels kept on this device, to play with no internet. A made reel (/r/<id>) belongs to
// whoever has its link, so nothing of it is kept unless someone asks: by pressing the
// button on its page, or by having Pixel Reel on their home screen, where every reel they
// open is kept for them. A kept reel is three things in the browser's own store: its page,
// what its player asks the service for (play.json), and its recordings. The service worker
// (sw.js) answers from them when the service cannot be reached. A kept reel goes when it is
// taken off, or when the service says its own copy has been deleted.
// The top half touches no page, so Node can test it.
import { deviceName } from './app.js';
import { calledMine, readAway, readMine, updateMine } from './mine.js';
import { askToPlay, haveReel, lengthWords, posterName, showOf, unreached } from './reels.js';
import { startShots } from './shots.js';
import { FRESH, whileItComes } from './older.js';
import { sayInRow } from './send.js';
import { deviceStorage, KEPT_BEFORE } from './stored.js';

/** The store kept reels are in: the same name as REELS in sw.js. */
export const KEPT = 'pixelreel-reels-1';

const pathOf = (address) => new URL(address, 'http://reel').pathname;

/**
 * How long a reel's page waits, at most, for what opens a kept reel with no internet (sw.js) to be ready, in ms: on a slow
 * phone's first visit it was ready 22 seconds after the page began.
 */
export const OPENS_MS = 60_000;

/**
 * Resolves to true once what opens a kept reel with no internet (the service worker, sw.js) is ready on this device, or
 * to false if it is not within `ms` (or there is none): until then a reel kept here opened on the browser's own page
 * for no internet. `worker` is navigator.serviceWorker.
 */
export function opensOffline(worker = globalThis.navigator?.serviceWorker, ms = OPENS_MS) {
  if (!worker?.ready) return Promise.resolve(false);
  let late;
  return Promise.race([
    worker.ready.then(() => true, () => false),
    new Promise((resolve) => { late = setTimeout(() => resolve(false), ms); })
  ]).finally(() => clearTimeout(late));
}

/**
 * Keeps reel `id` on this device: asks the service for all of it, then puts its page, its
 * recordings and its play.json in the store. Nothing is kept unless all of it can be had:
 * half a reel is no use on a train. Nor unless `opens` (opensOffline) says it can be opened
 * with no internet: a page on its first visit said Saved some seconds before that was true,
 * and in them the reel opened on the browser's own page for no internet (bug hunt on phones,
 * 18 Dec 2026). A reel kept before is kept afresh, as it is now, and
 * what the older copy alone had is let go. Resolves to { id, title }; throws if
 * the reel is not ready yet, or cannot all be fetched, leaving any older copy as it was. What it
 * throws is `gone` where the service has the reel no longer, and `room` where the device has none left for it. A line that died half way
 * through never said so, and Save said Saving for good (whileItComes).
 */
export async function keepReel(id, { store = caches, get: ask = fetch, opens = true } = {}) {
  const get = whileItComes(ask), asked = await get(`/r/${id}/play.json`, { cache: 'no-store', headers: FRESH });
  const play = await asked.clone().json();
  if (asked.status !== 200 || play.state !== 'ready') throw Object.assign(new Error('this reel is not ready to be kept'), { gone: asked.status === 404 });
  const files = [`/r/${id}`, ...play.clips.map((clip) => pathOf(clip.file)), ...(play.logo ? [pathOf(play.logo)] : [])];
  const got = await Promise.all(files.map(async (file) => {
    const res = await get(file);
    if (res.status !== 200) throw new Error(`${file} could not be fetched`);
    return [file, res];
  }));
  // its page is of the version the site is now, which this page may not be: each script and style it names is asked for, so that the
  // service worker keeps that one too (site/js/sw.js), or the reel would open with no internet and do nothing when pressed
  const named = [...(await got[0][1].clone().text()).matchAll(/ (?:href|src)="(\/v\/[^"?#]+)"/g)].map(([, file]) => file);
  await Promise.all([...new Set(named)].map(async (file) => { if ((await get(file)).status !== 200) throw new Error(`${file} could not be fetched`); }));
  if (!(await opens)) throw new Error('nothing on this device can open it with no internet yet');
  const cache = await store.open(KEPT), had = await partsOf(cache, id), now = new Set([...files, `/r/${id}/play.json`]);
  try {
    for (const [file, res] of got) await cache.put(file, res);
    await cache.put(`/r/${id}/play.json`, asked);   // last, as it is what says the reel is kept
  } catch (err) {
    // no room for all of it: what was put by of it goes, but for what an older copy has too, which is left to play
    const older = new Set(had.map(({ url }) => pathOf(url)));
    for (const file of now) if (!older.has(file)) await cache.delete(file).catch(() => {});
    throw Object.assign(err, { room: noRoom(err) });
  }
  // and only then does what the older copy alone had go: a page left at any moment leaves one of the two whole
  for (const request of had) if (!now.has(pathOf(request.url))) await cache.delete(request);
  return { id, title: play.title };
}

/** Whether something could not be kept for want of room (each browser's own name for it). */
const noRoom = (err) => /quota/i.test(`${err?.name} ${err?.message}`);

/** All that is kept of reel `id`, by what it is kept under. */
const partsOf = async (cache, id) => (await cache.keys()).filter(({ url }) => pathOf(url) === `/r/${id}` || pathOf(url).startsWith(`/r/${id}/`));

/** Forgets reel `id`: everything of it that was kept on this device. Resolves to whether it was. */
export async function forgetReel(id, { store = caches } = {}) {
  const cache = await store.open(KEPT), had = await partsOf(cache, id);
  for (const request of had) await cache.delete(request);
  return had.some(({ url }) => pathOf(url) === `/r/${id}/play.json`);
}

/** A mark for reel `id` of the account `of` that says which it is only to somebody who has its id already: an id is a reel's link. */
async function markOf(of, id) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${of} ${id}`)));
  return Array.from(bytes.slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** The marks kept here (letGoOf): { of, marks }, or null where there are none. */
function marksHere(storage) {
  try {
    const kept = JSON.parse(storage.getItem(KEPT_BEFORE) ?? 'null');
    return typeof kept?.of === 'string' && Array.isArray(kept.marks) ? kept : null;
  } catch { return null; }
}

const keepMarks = (storage, of, marks) => {
  try { if (marks.length) storage.setItem(KEPT_BEFORE, JSON.stringify({ of, marks })); else storage.removeItem(KEPT_BEFORE); } catch { /* they are saved again by hand */ }
};

/**
 * Forgets the reels `ids` of the account `of`, as it is signed out here, and leaves a mark for each that was kept, by which they are kept
 * again if the same account signs in here (keepAgain).
 */
export async function letGoOf(ids, of, { store = caches, storage = null } = {}) {
  const was = await Promise.all(ids.map((id) => forgetReel(id, { store })));   // first, all of them: the page may be left at any moment
  const marks = await Promise.all(ids.filter((id, i) => was[i]).map((id) => markOf(of, id)));
  const before = marksHere(storage);   // another tab may be letting go of them too
  if (marks.length) keepMarks(storage, of, [...new Set([...(before?.of === of ? before.marks : []), ...marks])]);
}

/**
 * Keeps again, of the reels `ids`, each that was kept here before the account `of` was signed out, now that it is signed in again; for any
 * other account, the marks go. One that cannot be fetched now is tried again on the next page. `still` says whether they are signed in
 * yet: a reel that comes after they have signed out again is not left behind. Resolves to the ids of those kept.
 */
export async function keepAgain({ of, ids }, { storage, still = () => true, store = caches, get = fetch, opens = opensOffline() } = {}) {
  const before = marksHere(storage), again = [], later = [];
  if (!before || !of) return again;
  for (const id of before.of === of ? ids : []) {
    const mark = await markOf(of, id);
    if (!before.marks.includes(mark)) continue;
    try {
      await keepReel(id, { store, get, opens });
      if (!still()) { await letGoOf([id], of, { store, storage }); return again; }
      again.push(id);
    } catch (err) {
      if (!err.gone) later.push(mark);
    }
  }
  if (still()) keepMarks(storage, of, later);
  return again;
}

/**
 * Puts the copy kept here of reel `id` right by what the service has just said of it (`play`, its play.json, or { state: 'gone' }), where
 * one is: it goes with a deleted reel, and one whose maker has changed a line of it since is kept afresh. A friend who had saved a reel
 * went on hearing the wrong time, or the private number, that its maker had put right (24 Dec 2026).
 */
export async function putRight(id, play, { store = caches, get = fetch } = {}) {
  const kept = play && (await (await store.open(KEPT)).match(`/r/${id}/play.json`));
  if (!kept) return;
  if (play.state === 'gone') await forgetReel(id, { store });
  else if (play.state === 'ready' && (play.changed ?? 0) !== ((await kept.json()).changed ?? 0)) await keepReel(id, { store, get });
}

/** Where a device keeps when it last looked over the reels kept on it (lookOver), how long until it does again, and how long where one of them could not be asked about. */
export const LOOKED = 'pixelreel-kept-looked', LOOK_MS = 24 * 3600_000, LOOK_SOON_MS = 3600_000;

/** How many reels are asked about at once. */
const LOOKS_AT_ONCE = 4;

/**
 * Once a day, whichever page is open: asks the service of every reel kept here, and puts each copy right (putRight). It was only ever put
 * right by opening the reel itself, and whoever has saved one opens it on a train.
 */
export async function lookOver(storage, { store = caches, get = fetch, now = Date.now() } = {}) {
  let last = 0;
  try { last = Number(storage.getItem(LOOKED)) || 0; } catch { /* nothing is kept here */ }
  if (last <= now && now - last < LOOK_MS) return;
  const ids = (await keptReels({ store })).map(({ id }) => id);
  if (!ids.length) return;
  let all = true;
  const look = async () => {
    for (let id = ids.shift(); id; id = ids.shift()) {
      try {
        const res = await get(`/r/${id}/play.json`, { cache: 'no-store', headers: FRESH });
        if (res.status !== 200 && res.status !== 404) throw new Error(`${id}: ${res.status}`);
        const play = await res.json();
        if (res.status === 404 && play?.state !== 'gone') throw new Error(`${id}: not what the service says`);   // a page of a school's filter, or a hotel's
        await putRight(id, play, { store, get });
        if (res.status === 200) updateMine(storage, id, { saved: true });   // one saved before the list was told of it (trimMine)
      } catch { all = false; }
    }
  };
  await Promise.all(Array.from({ length: LOOKS_AT_ONCE }, look));
  try { storage.setItem(LOOKED, String(all ? now : now - LOOK_MS + LOOK_SOON_MS)); } catch { /* the next page looks */ }
}

/** Whether reel `id` is kept on this device. */
export const isKept = async (id, { store = caches } = {}) => Boolean(await (await store.open(KEPT)).match(`/r/${id}/play.json`));

/**
 * The reels kept on this device, the newest first: [{ id, title, play }], where `play` is
 * what the service said of the reel. Each stays until it is taken off, as the service's own
 * copy stays until whoever made it deletes it.
 */
export async function keptReels({ store = caches } = {}) {
  const cache = await store.open(KEPT), reels = [];
  for (const request of await cache.keys()) {
    const id = /^\/r\/([^/]+)\/play\.json$/.exec(pathOf(request.url))?.[1];
    if (!id) continue;
    const play = await (await cache.match(request)).json();
    reels.unshift({ id, title: play.title, play });
  }
  return reels;
}

/** What a kept reel's poster says under its name: how long it runs. */
export const keptWords = (ms) => lengthWords(ms);

/**
 * What a reel's page says once Save has kept it: what that did. Whoever made the reel has it in Your reels already, and was
 * told only that it was saved there (fresh eyes 12, 23 December 2026). It names no day, as the copy stays until it is taken
 * off, and fits a phone's one line.
 */
export const KEPT_HERE_SAYS = 'Saved. It plays here with no internet.';

/**
 * What the button that keeps a reel says: where it goes. Save alone had fresh markers ask where to, and whether it was
 * saved anywhere already (flow round, 16 Dec 2026).
 */
export const KEEP_WORDS = 'Save to Your reels';

/**
 * Where nothing can be kept, or nothing here could open it (a private window, an iPhone in Lockdown Mode), the button goes, its room and all: it was there, and every press said that Pixel Reel
 * could not be reached (25 Dec 2026).
 */
const notOffered = (button) => { if (button) { button.hidden = true; delete button.dataset.coming; } };

/** Whether the browser is set to let no site keep anything, by what it throws. */
const lockedOut = (err) => err?.name === 'SecurityError';

/**
 * The button on a made reel's page that keeps it, or lets it go: <button id="watch-keep">,
 * which says what happened in #watch-keep-says. It is not seen until Peter has recorded the
 * reel's last line. Someone with Pixel Reel on their home screen has the reel kept without asking.
 */
function startKeeping(holder) {
  const id = holder.dataset.watch, button = document.getElementById('watch-keep'), says = document.getElementById('watch-keep-says');
  if (!button) return;
  const here = `this ${deviceName(navigator)}`;
  let kept = false, busy = false, off = false;   // `off`: taken off while a fresh copy of it was still coming
  let byHand = false;   // kept because its maker said so, and not only as Pixel Reel is on the home screen
  // both of its labels are in the button, one unseen (site.css, .btn-two), so it keeps one width: "Remove it from this
  // computer" was wider than the one it took the place of, and pushed Make another reel to a row of its own (round 75, Jo)
  if (button.children.length !== 2) {   // a page kept from before it had them
    button.replaceChildren(document.createElement('span'), document.createElement('span'));
    button.classList.add('btn-two');
  }
  const [keepIt, takeIt] = button.children;
  keepIt.textContent = KEEP_WORDS;
  takeIt.textContent = 'Take it off';   // beside the line that says what it does here (KEPT_HERE_SAYS)
  const show = () => { keepIt.classList.toggle('on', !kept); takeIt.classList.toggle('on', kept); };
  const keep = async () => {
    off = false;
    await keepReel(id, { opens: opensOffline() });   // Saved only once it opens with no internet
    if (off) { await forgetReel(id); return; }
    kept = true;
    updateMine(deviceStorage(), id, { saved: true });
    sayInRow(says, KEPT_HERE_SAYS);
  };
  const tell = () => {
    if (kept) sayInRow(says, KEPT_HERE_SAYS);
    show();
    button.hidden = false;
    delete button.dataset.coming;   // on the page of a reel that was being made, it was there out of sight, keeping its room
  };
  holder.addEventListener('reelready', async () => {   // once Peter has recorded every line: a reel can play before
    try {
      kept = await isKept(id);
      if (kept) tell();   // before a fresh copy is asked for: on wifi that lets nothing through its key said Save, and a press took it off (24 Dec 2026)
      // kept before, or Pixel Reel is on the home screen: kept now, afresh, as a reel can be changed after it is made
      byHand ||= kept;
      if (kept || (document.documentElement.dataset.app === 'on' && !('away' in holder.dataset))) await keep();   // but one that is on no list only where its maker says
      if ('away' in holder.dataset) await letGo();   // found to be on none as it came
    } catch (err) {
      if (lockedOut(err)) { notOffered(button); return; }
      // it could not be kept just now: an older copy is still there, and so is the button, to try again
    }
    tell();
  }, { once: true });
  // one found to be on no list, as it came or since (onNoList, watch.js): the copy nobody asked for goes, and what the page said of it
  const letGo = async () => {
    if (byHand) return;
    off = true;   // one still coming, as a line of it was just changed, is let go of too
    if (!kept) return;
    kept = false;
    await forgetReel(id);
    updateMine(deviceStorage(), id, { saved: false });
    sayInRow(says, '');
    show();
  };
  holder.addEventListener('reelaway', () => { letGo().catch(() => { /* it is kept, and its key says so the next time */ }); });
  // a line of it changed here (line.js): the copy kept says the old one, so it is kept again
  holder.addEventListener('reelline', () => { if (kept) keep().catch(() => { /* no internet just now: kept again the next time its page is opened */ }); });
  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try {
      if (kept) {
        off = true;
        await forgetReel(id);
        kept = false;
        updateMine(deviceStorage(), id, { saved: false });
        sayInRow(says, `Taken off ${here}.`);
      } else {
        sayInRow(says, 'Saving it. One moment.');
        byHand = true;
        await keep();
      }
    } catch (err) {
      // a full phone was told to check its internet, which was working, for ever (24 Dec 2026)
      sayInRow(says, err.gone ? 'This reel has gone. Whoever made it has deleted it.' : err.room ? `There is no room left on ${here}. Make some, then try again.` : unreached(navigator.onLine));
    }
    busy = false;
    show();
  });
}

/**
 * A poster for a made reel, a link to its page, as the examples have (postersHtml in
 * service/site.mjs): its picture, which shots.js draws from its second scene once the reel
 * is had (haveReel) and the canvas is given its id (data-reel), its name, and `kind` and
 * `words` under it.
 */
export function reelPoster(id, title, kind, words) {
  const el = (tag, className, textContent) => Object.assign(document.createElement(tag), className ? { className } : {}, textContent ? { textContent } : {});
  const poster = Object.assign(el('a', 'poster'), { href: `/r/${id}` });
  poster.setAttribute('aria-label', posterName(title, kind, words));
  const shot = Object.assign(el('canvas', 'shot'), { width: 960, height: 540 });
  Object.assign(shot.dataset, { scene: '2', hover: '' });   // its first picture after the title, which tells one reel from another at a glance
  shot.setAttribute('aria-hidden', 'true');
  const meta = el('span', 'poster-meta');
  meta.append(el('span', 'poster-kind', kind), el('span', 'poster-length', words));
  poster.append(shot, el('span', 'poster-title', title), meta);
  // a poster has a Play in its foot: pressed, its reel plays as its page comes, where the browser lets a sound start
  // after a press on the page before (watch.js). Not when it is opened in another tab, which this one's note cannot reach.
  poster.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    try { askToPlay(sessionStorage, id); } catch { /* a browser that keeps nothing: it waits for Play */ }
  });
  return poster;
}

/**
 * Fills <ul data-kept> with a poster for each reel kept on this device, each a link to its
 * page, and shows the part of the page it is in (hidden until there is something to show).
 */
async function fillShelf(list) {
  // but none that is on no list (AWAY), as it is somebody's own trouble: saved by hand it still plays from its link, and is not shown by name to whoever next loses the internet here
  const away = new Set(readAway(deviceStorage()).map(({ id }) => id));
  const reels = (await keptReels().catch(() => [])).filter(({ id }) => !away.has(id));
  if (!reels.length) return;
  const mine = new Map(readMine(deviceStorage()).map((reel) => [reel.id, calledMine(reel)]));   // the name its maker gave it, which only the list here has
  for (const { id, title, play } of reels) {
    let show;
    try {
      show = showOf(id, play.reel, { clips: play.clips.map((clip) => ({ ...clip, file: pathOf(clip.file) })) }, '', play.playful === true);
    } catch {
      continue;   // kept by an older version of the site, in a shape this one cannot play
    }
    haveReel(show);
    const item = document.createElement('li'), poster = reelPoster(id, mine.get(id) || title, 'Yours', keptWords(show.line.total));
    poster.querySelector('canvas').dataset.reel = id;
    item.append(poster);
    list.append(item);
  }
  if (!list.children.length) return;
  list.closest('section').hidden = false;
  // and the way to them from the top of the page, which on a phone is more than a screen above them
  for (const way of document.querySelectorAll(`a[data-to-kept][href="#${list.closest('section').id}"]`)) way.hidden = false;
  startShots(list);
}

export function startKept() {
  if (!('caches' in window) || !navigator.serviceWorker) { notOffered(document.getElementById('watch-keep')); return; }
  const holder = document.getElementById('watch');
  if (holder?.dataset.watch) startKeeping(holder);
  for (const list of document.querySelectorAll('ul[data-kept]')) fillShelf(list);
  // once the page has all it needs, and is no slower for it
  const look = () => { if (navigator.onLine !== false) setTimeout(() => { lookOver(deviceStorage()).catch(() => {}); }, 2000); };
  if (document.readyState === 'complete') look(); else addEventListener('load', look, { once: true });
}
