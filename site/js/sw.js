// The service worker, served as /sw.js: what lets Pixel Reel be added to a phone and open
// with no internet. It keeps a copy, on this device only, of each page the site has shown,
// the files those pages load, and each of the site's own recordings that has been played.
// With a connection everything still comes from the service, as fresh as ever: a kept copy
// is for when there is none, or when it is too slow to wait for. Scripts and styles have
// their version in their address (service/static.mjs), so one that is kept is the very one
// a page asks for, and a page, kept or new, never runs another version's. A page the service says
// not to keep (no-store, as a made reel's is) is never kept by this. A made reel is kept
// only when someone asks for it to be (site/js/kept.js puts it in REELS): then this answers
// from that copy when the service cannot be reached, is in trouble or is too slow, until the day the reel is deleted.
// And it shows the alerts the site's owner asked for (service/owner.mjs), which come with no page open.
// It is not a module and imports nothing, so every browser with service workers can run
// it; test/app.test.js runs it in Node with stand-ins for the browser's parts.

const PAGES = 'pixelreel-pages-1';   // pages, and the files they load
const SOUND = 'pixelreel-sound-1';   // recordings, which never change under the same name
const REELS = 'pixelreel-reels-1';   // made reels someone chose to keep: the same name as KEPT in site/js/kept.js
const SHARED = 'pixelreel-shared-1'; // what a phone has just shared to Pixel Reel, until the page takes it: the same name as in site/js/shared.js
const OFFLINE = '/offline';          // the page shown in place of one that was never kept
const CARTOON = '/reels/site-offline/audio/', SAYS = `${CARTOON}manifest.json`;   // the voice of the cartoon on that page, which has to play with no internet, and its list
// Once kept, its words, pictures and voice are never asked for again: changed, they go in a folder of a new name (test/app.test.js holds this to it)
const WAIT_MS = 4000;                // how long a slow connection is given before a kept copy of a page, picture or letters is shown instead
const MOST_SOUND = 400;              // how many recordings are kept before the oldest are let go
const MOST_PAGES = 40;               // how many pages one message may ask to have kept
const MOST_VERSIONS = 3;             // how many versions of the scripts and styles are kept, for the pages kept that run them

/** The versions of the scripts and styles kept while this has been awake: each new one lets the oldest go (fewVersions). */
const versionsSeen = new Set();

/** Made reels whose own page has just been shown from the copy kept here: what it plays comes from there too, and is not waited for all over again. */
const shownKept = new Set();

/** One of the site's own recordings: named after its words, so it never changes. */
const isSound = (path) => /^\/reels\/[a-z0-9-]+\/audio\/[A-Za-z0-9_-]+\.mp3$/.test(path);

/** Something of a made reel's: its page, what its player asks the service for, or a recording. Gives [, id, which]. */
const reelFile = (path) => /^\/r\/([A-Za-z0-9_-]{16,64})(?:\/(play\.json|end\.png|audio\/[A-Za-z0-9_.-]{1,64}\.mp3))?$/.exec(path);

/** One of the files a page loads: styles, scripts, fonts, pictures, the reels the site plays, and what the picture bank's page has shown. Not video, which is large. */
const isFile = (path) => /^\/(?:site|src|fonts)\/[A-Za-z0-9._/-]+\.(?:css|js|woff2|png|jpg|webp|svg|ico|webmanifest|mp3|films)$/.test(path) || versionOf(path) ||
  /^\/reels\/[a-z0-9-]+\/(?:reel|audio\/manifest)\.json$/.test(path) || /^\/bank\/[a-z-]+\.json$/.test(path) || path === '/favicon.ico';

/** The version in the address of a script or styles, `/v/<version>/site/js/main.js`, or null: what is there never changes. */
const versionOf = (path) => /^\/v\/([A-Za-z0-9_-]{12})\/[A-Za-z0-9._/-]+\.(?:css|js)$/.exec(path)?.[1] ?? null;

/** An address that is a page: not a file, and not one of the service's own doors. */
const isPage = (path) => path.startsWith('/') && !path.startsWith('//') && !/\.[a-z0-9]+$/i.test(path) && !/^\/(?:mcp|try|health|version)(?:\/|$)/.test(path);

/** Whether an answer may be kept: a whole, good one that the service has not said to forget. */
const keepable = (res) => res.status === 200 && !/no-store/.test(res.headers.get('cache-control') ?? '');

/**
 * The answer to `asked` (a request already on its way to the service), kept under `key`
 * for later. The kept copy stands in when there is no connection, when the service is in
 * trouble, or when it has not answered in `wait` ms: then `late` is called once it has. With
 * no kept copy, it is the service's answer or nothing: this throws if there is no connection.
 * `saved` is the copy of a reel somebody chose to keep, which is not among the pages.
 */
async function freshOrKept(event, key, asked, { wait = WAIT_MS, late = null, saved = null } = {}) {
  const cache = await caches.open(PAGES), kept = saved ?? (await cache.match(key));
  const fresh = asked.then(async (res) => {
    if (keepable(res)) await cache.put(key, res.clone());
    return res;
  });
  if (!kept) return fresh;
  event.waitUntil(fresh.catch(() => {}));   // if the kept copy is shown first, the fresh one is still fetched and kept
  let timer;
  const slow = new Promise((resolve) => { if (wait !== Infinity) timer = setTimeout(resolve, wait, kept); });
  try {
    const res = await Promise.race([fresh, slow]);
    if (res === kept && late) event.waitUntil(fresh.then(late).catch(() => {}));
    return res.status >= 500 || res.status === 429 ? kept : res;
  } catch {
    return kept;
  } finally {
    clearTimeout(timer);
  }
}

/** The version of the scripts and styles that a kept page runs, or 'none' for one from before pages said (`data-code`). */
const versionIn = async (kept) => / data-code="([A-Za-z0-9_-]{12})"/.exec(await kept.clone().text())?.[1] ?? 'none';

/**
 * Lets go of the scripts and styles of all but the last few versions (MOST_VERSIONS), once `version` is new here, and of the pages
 * kept that run them, which would be dead without. Not of any that a made reel kept here runs, as it has to open with no internet
 * for as long as it is kept. Those from before scripts had a version in their address are one version among them, 'none'.
 */
async function fewVersions(version) {
  if (versionsSeen.has(version)) return;
  versionsSeen.add(version);
  const cache = await caches.open(PAGES), reels = await caches.open(REELS);
  const all = async (from) => (await from.keys()).map((request) => ({ request, path: new URL(request.url).pathname }));
  const ofCode = (path) => versionOf(path) ?? (/\.(?:css|js)$/.test(path) ? 'none' : null);
  const ofPage = async (from, request) => versionIn(await from.match(request));
  const kept = await all(cache), gone = new Set([...new Set(kept.map(({ path }) => ofCode(path)).filter(Boolean))].slice(0, -MOST_VERSIONS));
  gone.delete(version);   // an old page shown from its kept copy runs these now
  if (!gone.size) return;
  for (const { request, path } of await all(reels)) if (reelFile(path) && !reelFile(path)[2]) gone.delete(await ofPage(reels, request));
  const offline = kept.find(({ path }) => path === OFFLINE);
  if (offline && gone.has(await ofPage(cache, offline.request))) {
    await keepPage(OFFLINE, true);   // never without this one: kept afresh first, or none goes
    gone.delete(await ofPage(cache, offline.request));   // as old as it was, from a copy of the service that is about to stop
  }
  for (const { request, path } of kept) {
    const its = path === OFFLINE ? null : ofCode(path) ?? (isFile(path) ? null : await ofPage(cache, request));
    if (its && gone.has(its)) await cache.delete(request);
  }
}

/**
 * A file a page loads. A script or styles at an address with its version in it never changes, so a kept one is used at once,
 * and only the very one asked for ever is: a new page was once given an old script that stood in for one that could
 * not be fetched, and its new Sign in button did nothing when pressed (23 Dec 2026).
 */
async function file(event, path) {
  const version = versionOf(path);
  if (!version) return freshOrKept(event, path, fetch(event.request));
  event.waitUntil(fewVersions(version).catch(() => versionsSeen.delete(version)));   // tried again with the next file
  const cache = await caches.open(PAGES), kept = await cache.match(path);
  if (kept) return kept;
  const res = await fetch(event.request);
  if (keepable(res)) await cache.put(path, res.clone());
  return res;
}

/** A page: fresh if it can be, the kept copy if not, and the "not online" page if it was never kept. */
async function page(event, path) {
  // the browser may have started asking for the page while this was waking up
  const asked = Promise.resolve(event.preloadResponse).then((early) => early ?? fetch(event.request)), reel = reelFile(path)?.[1];
  // a deleted reel's page says so, and never asks for its play.json: told "No reel here", its friend's phone kept it, and played it with no internet (24 Dec 2026)
  if (reel) event.waitUntil(asked.then((res) => (res.status === 404 ? forgetGone(reel) : null), () => { /* not reached, so nothing is known of it */ }));
  try {
    // a reel somebody chose to keep is not among the pages, but opens as soon as they do: on a classroom's wifi that let nothing through, or while
    // the service was in trouble, the one page they had saved never came (24 Dec 2026)
    const cache = await caches.open(PAGES), saved = reel && (await keptReel(path)), kept = saved || (await cache.match(path));
    // one from before scripts had a version in their address would have those of now from a slow service, so it is waited past, however slow
    const wait = kept && (await versionIn(kept)) === 'none' ? Infinity : WAIT_MS;
    // shown from its kept copy, the fresh one is kept when it comes: so is all it names, or with no internet it would open with no styles
    const late = async () => { const now = await cache.match(path); if (now) await keepNamed(cache, await now.text()); };
    const answer = await freshOrKept(event, path, asked, { wait, late, saved });
    if (saved && answer === saved) shownKept.add(reel);
    return answer;
  } catch {
    const kept = reel && (await keptReel(path));   // a reel that was kept still has its page
    return kept ?? (await (await caches.open(PAGES)).match(OFFLINE)) ?? Response.error();
  }
}

/**
 * Forgets a kept reel that the service says has gone, in its own words for it: `said` is what it said of the reel, or else it is asked. Whatever else says "not found" is not the
 * service: a school's filter has a page of its own for what it does not let through, and the reel saved for that very day went, with its page (25 Dec 2026).
 */
async function forgetGone(id, said = null) {
  if (!(await keptReel(`/r/${id}/play.json`))) return;
  try {
    const res = said ?? (await fetch(`/r/${id}/play.json`, { cache: 'no-store' }));
    if (res.status === 404 && (await res.json())?.state === 'gone') await forgetReel(id);
  } catch { /* not reached, or not the service's own answer: nothing is known of it */ }
}

/** Forgets a kept reel: its page, what its player asks for, and its recordings. */
async function forgetReel(id) {
  const cache = await caches.open(REELS);
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    if (path === `/r/${id}` || path.startsWith(`/r/${id}/`)) await cache.delete(request);
  }
}

/**
 * Something of a kept reel's (see reelFile), or undefined if the reel was not kept. A reel
 * is kept until it is taken off, or the service says its own copy has been deleted.
 */
async function keptReel(path) {
  const cache = await caches.open(REELS), id = reelFile(path)[1];
  if (!(await cache.match(`/r/${id}/play.json`))) return undefined;
  return cache.match(path);
}

/**
 * What a reel's player asks the service for: the service's answer if it can be had, as it
 * says how far a reel has got, and whether it is still there. If the service says the reel
 * has gone, however late, the kept copy goes too. Where there is one, it answers when the
 * service cannot be reached, is in trouble, or is too slow to wait for, as with a page;
 * but never where whoever asks must know what the service itself says (FRESH in older.js):
 * a reel its maker had deleted would have been taken as there still for another day, and
 * one saved again after a line of it was changed as it had been (24 Dec 2026).
 */
async function reelPlay(event, path, id) {
  const asked = fetch(event.request);
  event.waitUntil(asked.then((res) => (res.status === 404 ? forgetGone(id, res.clone()) : null), () => { /* not reached, so nothing is known of it */ }));
  if (event.request.headers.has('x-reel-fresh')) return asked;
  const wait = shownKept.delete(id) ? 0 : WAIT_MS;
  return freshOrKept(event, path, asked, { wait, saved: await keptReel(path) });
}

/** One of a made reel's recordings: the kept copy, the part of it asked for, or else the service's as if this were not here. */
async function reelSound(request, path) {
  const kept = await keptReel(path);
  return kept ? part(kept, request.headers.get('range')) : fetch(request);
}

/** The part of a kept recording a player asks for: sound is asked for a part at a time, to seek. */
async function part(whole, range) {
  const asked = /^bytes=(\d*)-(\d*)$/.exec(range ?? '');
  if (!asked || (!asked[1] && !asked[2])) return whole;
  const bytes = await whole.arrayBuffer(), size = bytes.byteLength;
  const start = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
  const end = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
  if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: { 'content-type': whole.headers.get('content-type') ?? 'audio/mpeg', 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1), 'accept-ranges': 'bytes' }
  });
}

/**
 * A recording: the kept copy if there is one, as it never changes. If not, all of it is
 * fetched and kept, whatever part was asked for, so that it plays next time with no connection.
 */
async function sound(request, path) {
  const cache = await caches.open(SOUND);
  let whole = await cache.match(path);
  if (!whole) {
    whole = await fetch(path);
    if (whole.status !== 200) return whole;
    await cache.put(path, whole.clone());
    const keys = await cache.keys();   // oldest first
    // never the voice of the cartoon for when there is no internet, which has to be all here
    const old = keys.slice(0, Math.max(0, keys.length - MOST_SOUND)).filter(({ url }) => !new URL(url).pathname.startsWith(CARTOON));
    await Promise.all(old.map((one) => cache.delete(one)));
  }
  return part(whole, request.headers.get('range'));
}

/** Keeps every file of the site's that a page, `html`, names, but for those kept already: how each went. */
function keepNamed(cache, html) {
  const named = new Set([...html.matchAll(/(?:href|src)="(\/[^"?#]+)"/g)].map(([, file]) => file).filter(isFile));
  return Promise.allSettled([...named].map(async (file) => { if (!(await cache.match(file))) await cache.add(file); }));
}

/**
 * Keeps the page at `path` and every file of the site's that it names, so that it can be
 * shown with no connection. With `must`, it throws if any of that cannot be had; without,
 * a page already kept is left alone, and what cannot be had is gone without.
 */
async function keepPage(path, must = false) {
  const cache = await caches.open(PAGES);
  if (!must && (await cache.match(path))) return;
  const res = await fetch(path);
  if (!keepable(res)) {
    if (must) throw new Error(`${path} could not be kept`);
    return;
  }
  await cache.put(path, res.clone());
  const got = await keepNamed(cache, await res.text());
  if (must && got.some((one) => one.status === 'rejected')) throw new Error(`a file ${path} needs could not be kept`);
}

/**
 * Keeps the voice of the cartoon that the "not online" page plays, about 270 KB, once a page is up and has all it needs for itself: not for
 * somebody who has asked their browser to save data. Its list of recordings is put by last, and only once every one of them is here:
 * with no list, the device's own voice reads the cartoon, where with a list and no recording it would wait for the internet.
 */
async function keepCartoon() {
  if (self.navigator.connection?.saveData) return;
  const cache = await caches.open(PAGES), sounds = await caches.open(SOUND);
  if (!(await cache.match(OFFLINE))) return;   // it is for that page alone
  const had = await cache.match(SAYS), res = had ?? (await fetch(SAYS));
  if (res.status !== 200) return;
  const { clips } = await res.clone().json();
  for (const { file } of clips) {
    if (await sounds.match(CARTOON + file)) continue;
    const clip = await fetch(CARTOON + file, { priority: 'low' });   // after the voice of a reel that somebody has just pressed Play on
    if (clip.status !== 200) throw new Error(`${file} would not come`);
    await sounds.put(CARTOON + file, clip);
  }
  if (!had) await cache.put(SAYS, res);
}

/**
 * Something shared to Pixel Reel from a phone's Share menu, which the phone sends to /share
 * (the manifest's share_target says so). It is put by, on this device, and the home page is
 * brought up at the make-one box, where site/js/shared.js hands it over. Nothing of it is
 * sent to the service by this.
 */
async function share(request) {
  const cache = await caches.open(SHARED);
  for (const { url } of await cache.keys()) await cache.delete(new URL(url).pathname);   // one thing at a time: the newest
  const form = await request.formData(), files = form.getAll('file').filter((file) => typeof file !== 'string' && file.size);
  const said = Object.fromEntries(['title', 'text', 'url'].map((name) => [name, typeof form.get(name) === 'string' ? form.get(name) : '']));
  await cache.put('/shared/words', new Response(JSON.stringify(said), { headers: { 'content-type': 'application/json' } }));
  // several photos shared together are the pages of one letter: /shared/file, then /shared/file-2 and on, in the order they came
  for (const [i, file] of files.entries()) {
    await cache.put(`/shared/file${i ? `-${i + 1}` : ''}`, new Response(file, { headers: { 'content-type': file.type || 'application/octet-stream', 'x-file-name': encodeURIComponent(file.name ?? '') } }));
  }
  return Response.redirect(new URL('/?shared#make', self.location.origin), 303);
}

self.addEventListener('install', (event) => {
  // the "not online" page, and with it everything every page shares: the styles, the scripts and the letters
  event.waitUntil(keepPage(OFFLINE, true).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('pixelreel-') && ![PAGES, SOUND, REELS, SHARED].includes(name)) await caches.delete(name);   // what an older version of this kept
    }
    // the browser starts asking for a page while this wakes up. Not Firefox, which gives up on the page when that early start fails, though this has
    // a kept copy ready: no page or saved reel opened there with no internet (Firefox 162, 24 Dec 2026). It stays on once on, so it is switched off
    const early = self.registration.navigationPreload;
    await (/ Firefox\//.test(self.navigator.userAgent) ? early?.disable() : early?.enable());
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url), path = url.pathname;
  if (url.origin !== self.location.origin) return;   // not the site's to answer
  if (request.method === 'POST' && path === '/share') {
    // if it cannot be put by, the make-one box is still the place to be
    event.respondWith(share(request).catch(() => Response.redirect(new URL('/#make', self.location.origin), 303)));
    return;
  }
  if (request.method !== 'GET') return;   // anything else being sent is the service's to take
  // whatever goes wrong in here, the request still goes to the service as if this were not there
  const safely = (answer) => event.respondWith(answer.catch(() => fetch(request)));
  const reel = reelFile(path);
  if (isSound(path)) safely(sound(request, path));
  else if (path === SAYS) safely(caches.open(PAGES).then((cache) => cache.match(SAYS)).then((kept) => kept ?? fetch(request)));   // kept by keepCartoon alone, once every recording is here
  else if (request.mode === 'navigate') { if (isPage(path)) safely(page(event, path)); }
  else if (reel?.[2] === 'play.json') safely(reelPlay(event, path, reel[1]));
  else if (reel?.[2]) safely(reelSound(request, path));
  else if (isFile(path)) safely(file(event, path));
});

// A page asks for pages to be kept: itself, the first time it is seen, and once Pixel Reel
// is on a phone's home screen, every page it links to.
self.addEventListener('message', (event) => {
  const paths = Array.isArray(event.data?.keep) ? event.data.keep.filter((path) => typeof path === 'string' && isPage(path)).slice(0, MOST_PAGES) : [];
  if (paths.length) event.waitUntil(Promise.allSettled(paths.map((path) => keepPage(path))).then(keepCartoon).catch(() => { /* asked for again by the next page */ }));
});

// An alert for the site's owner (/owner, service/push.mjs), sealed so that only this device can read it. One is always shown, as
// a browser asks of a site that may send them; `tag` has one that says the same thing later take the place of the one before.
self.addEventListener('push', (event) => {
  let says = {};
  try { says = event.data.json(); } catch { /* it says nothing that can be read */ }
  const { title = 'Pixel Reel', body = '', tag, url = '/owner' } = says;
  event.waitUntil(self.registration.showNotification(title, { body, icon: '/site/art/icon-192.png', badge: '/site/art/alert.png', data: { url }, ...(tag ? { tag, renotify: true } : {}) }));
});

// Pressed, it opens the page it is about: in Pixel Reel if it is open already, else in a window of its own. Signed out since, there is no such page for them (Owner.handle), nor a word of why: then
// it is their account's own, to sign in on (25 Dec 2026).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const to = new URL(event.notification.data?.url ?? '/', self.location.origin);
  if (to.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((one) => new URL(one.url).pathname === to.pathname);
    if (open) return open.focus();
    const there = await Promise.race([fetch(to.href, { method: 'HEAD' }).then((res) => res.status !== 404, () => true), new Promise((ok) => { setTimeout(() => ok(true), 800); })]);
    return self.clients.openWindow(there ? to.href : new URL('/you', to).href);
  })());
});
