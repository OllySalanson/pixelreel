// Pixel Reel as an app on a phone: the service worker that keeps pages and recordings for
// when there is no internet (site/js/sw.js, run here with stand-ins for the browser's
// parts), what a phone is told about it (the manifest), and the page that shows how to add it.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it, mock } from 'node:test';
import { runInNewContext } from 'node:vm';
import { appManifest, robotsTxt, SITE_PAGES, siteModules, sitemapXml, sitePage } from '../service/site.mjs';
import { bareJs, staticFile } from '../service/static.mjs';
import { fuzzOver, scenesOn, tunedTo } from '../site/js/aerial.js';
import { BACK_MS, BACK_WAIT_MS, deviceName, deviceOf, pagesAmong, startBack } from '../site/js/app.js';
import { CHANNELS, DRAWINGS } from '../site/js/channels.js';
import { forgetReel, isKept, keepAgain, KEEP_WORDS, KEPT, keepReel, keptReels, KEPT_HERE_SAYS, keptWords, letGoOf, LOOK_MS, LOOK_SOON_MS, LOOKED, lookOver, OPENS_MS, opensOffline, reelPoster, startKept } from '../site/js/kept.js';
import { AWAY } from '../site/js/mine.js';
import { SHARED, sharedWords, takeShared } from '../site/js/shared.js';
import { KEPT_BEFORE } from '../site/js/stored.js';
import { createKit } from '../src/kit.js';
import { fakeContext } from './fake-canvas.js';
import { onPage, settle } from './small-page.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const ORIGIN = 'https://reels.example';
const pathOf = (key) => new URL(typeof key === 'string' ? key : key.url, ORIGIN).pathname;

/** A browser's cache storage, in memory: caches by name, each holding answers by path, oldest first. */
function fakeCaches() {
  const stores = new Map();
  const cacheOf = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const kept = stores.get(name);
    return {
      async match(key) {
        const one = kept.get(pathOf(key));
        return one && new Response(one.bytes, { status: 200, headers: one.headers });
      },
      async put(key, res) {
        assert.equal(res.status, 200, 'a real cache refuses a part of an answer');
        kept.set(pathOf(key), { bytes: await res.arrayBuffer(), headers: [...res.headers] });
      },
      async add(url) {
        const res = await fetchFrom.current(url);
        if (!res.ok) throw new TypeError(`${url} could not be had`);
        await this.put(url, res);
      },
      async keys() { return [...kept.keys()].map((path) => ({ url: ORIGIN + path })); },
      async delete(key) { return kept.delete(pathOf(key)); }
    };
  };
  const fetchFrom = { current: null };
  return {
    stores, fetchFrom,
    open: async (name) => cacheOf(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    paths: (name) => [...(stores.get(name)?.keys() ?? [])]
  };
}

const PAGE = (title, files = []) => `<!doctype html><title>${title}</title>${files.map((file) => `<link href="${file}">`).join('')}<script src="/site/js/main.js"></script>`;

/**
 * The service worker, running on a pretend site: `site` maps each path to what the service
 * answers for it ({ body, status, headers }, or just a body). `online` can be switched off,
 * and `slow` (a set of paths) holds an answer back until `release()` is called. Timers are
 * kept in `timers`, to be run by hand.
 */
function worker(site = {}, { browser = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36', preloading = false } = {}) {
  const caches = fakeCaches(), handlers = {}, asked = [], checked = [], timers = [], held = [];
  const world = {
    site: {
      '/offline': PAGE('Not online', ['/site/css/site.css', '/site/fonts/lexend.woff2', '/site/art/what-is-pixel-reel.mp4', 'https://elsewhere.example/site/js/x.js']),
      '/site/css/site.css': 'body {}', '/site/js/main.js': 'main()', '/site/fonts/lexend.woff2': 'letters',
      ...site
    },
    online: true, slow: new Set(), claimed: false, skipped: false, preloading, navigator: { userAgent: browser }
  };
  const fetch = async (what, options = {}) => {
    const path = pathOf(what);
    asked.push(path);
    if (options.cache) checked.push(path);
    if (world.slow.has(path)) await new Promise((go) => held.push(go));
    if (!world.online) throw new TypeError('Failed to fetch');
    const answer = world.site[path];
    if (answer === undefined) return new Response('nothing here', { status: 404, headers: { 'cache-control': 'no-store' } });
    const { body = answer, status = 200, headers = {} } = typeof answer === 'string' ? {} : answer;
    return new Response(body, { status, headers });
  };
  caches.fetchFrom.current = fetch;
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (name, run) => { handlers[name] = run; },
    skipWaiting: async () => { world.skipped = true; },
    navigator: world.navigator,
    registration: { navigationPreload: { enable: async () => { world.preloading = true; }, disable: async () => { world.preloading = false; } } },
    clients: { claim: async () => { world.claimed = true; }, matchAll: async () => world.windows ?? [], openWindow: async (href) => { (world.opened ??= []).push(pathOf(href)); } }
  };
  runInNewContext(readFileSync(root('site/js/sw.js'), 'utf8'), {
    self, caches, fetch, Response, URL, Promise,
    setTimeout: (run, ms, ...args) => timers.push({ run: () => run(...args), ms }),
    clearTimeout: () => {}
  });
  /** Tells the worker of something, and waits for all it says it will do about it. */
  const tell = async (name, event = {}) => {
    const waits = [];
    handlers[name]({ waitUntil: (work) => waits.push(work), ...event });
    await Promise.all(waits);
  };
  /** Asks the worker for an address, as a page would. Resolves to its answer, or null if it leaves the request alone. */
  const ask = (path, { mode = 'no-cors', method = 'GET', headers = {}, preload = undefined, request = null, client = '' } = {}) => {
    let answer = null;
    const waits = [];
    handlers.fetch({
      request: request ?? { url: path.startsWith('http') ? path : ORIGIN + path, method, mode, headers: new Headers(headers) },
      ...(mode === 'navigate' ? { resultingClientId: client } : { clientId: client }),
      preloadResponse: preload, respondWith: (given) => { answer = given; }, waitUntil: (work) => waits.push(work)
    });
    return answer && Object.assign(answer, { settled: () => Promise.all(waits) });
  };
  const visit = (path, options = {}) => ask(path, { mode: 'navigate', ...options });
  return { world, caches, asked, checked, timers, tell, ask, visit, release: () => held.splice(0).forEach((go) => go()) };
}

const titleOf = async (res) => /<title>([^<]*)/.exec(await res.text())[1];

describe('the service worker', () => {
  it('keeps the page for when there is no internet, and all it loads, when it first arrives', async () => {
    const { world, caches, tell } = worker();
    await tell('install');
    assert.deepEqual(caches.paths('pixelreel-pages-1').sort(), ['/offline', '/site/css/site.css', '/site/fonts/lexend.woff2', '/site/js/main.js'],
      'the page and the styles, scripts and letters it names: not video, and nothing from anywhere else');
    assert.ok(world.skipped, 'and takes over at once from any older version');
  });

  it('does not arrive at all if it could not keep that page whole', async () => {
    const missing = worker({ '/site/css/site.css': { status: 500, body: 'oh dear' } });
    await assert.rejects(missing.tell('install'), 'a browser then tries again on the next visit');
    const offline = worker();
    offline.world.online = false;
    await assert.rejects(offline.tell('install'));
  });

  it('throws away what an older version of it kept, and nothing else', async () => {
    const { world, caches, tell } = worker();
    for (const name of ['pixelreel-pages-0', 'pixelreel-pages-1', 'pixelreel-sound-1', 'someone-elses']) await caches.open(name);
    await tell('activate');
    assert.deepEqual(await caches.keys(), ['pixelreel-pages-1', 'pixelreel-sound-1', 'someone-elses']);
    assert.ok(world.claimed, 'it looks after the page that brought it, not only the next one');
    assert.ok(world.preloading, 'and has the browser start asking for a page while it wakes');
  });

  it('has Firefox start nothing early, as it gives up on a kept page when that start fails, and no saved reel opened there with no internet', async () => {
    const firefox = 'Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Gecko/20100101 Firefox/162.0';
    // it stays on, once on, for a browser that has been here before (24 Dec 2026)
    const been = worker({}, { browser: firefox, preloading: true });
    await been.tell('activate');
    assert.equal(been.world.preloading, false, 'switched off, not only left alone');
    const iphone = worker({}, { browser: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/150.0 Mobile/15E148 Safari/605.1.15' });
    await iphone.tell('activate');
    assert.ok(iphone.world.preloading, "Firefox on an iPhone is Safari's engine, which opens it");
  });

  it('answers a page from the service, as fresh as ever, and keeps a copy', async () => {
    const { world, caches, visit } = worker({ '/claude': PAGE('Add it') });
    assert.equal(await titleOf(await visit('/claude?from=somewhere')), 'Add it');
    assert.ok(caches.paths('pixelreel-pages-1').includes('/claude'), 'kept under its address alone, whatever follows the question mark');
    world.site['/claude'] = PAGE('Add it, new');
    assert.equal(await titleOf(await visit('/claude')), 'Add it, new', 'a kept copy never stands in for a fresh one that can be had');
  });

  it('uses the answer the browser asked for while it was waking, if there is one', async () => {
    const { asked, visit } = worker();
    const early = Promise.resolve(new Response(PAGE('Early'), { status: 200 }));
    assert.equal(await titleOf(await visit('/claude', { preload: early })), 'Early');
    assert.deepEqual(asked, [], 'and does not ask twice');
  });

  it('shows the kept copy with no internet, and the not-online page for one it never kept', async () => {
    const { world, tell, visit } = worker({ '/claude': PAGE('Add it') });
    await tell('install');
    await visit('/claude');
    world.online = false;
    assert.equal(await titleOf(await visit('/claude')), 'Add it');
    assert.equal(await titleOf(await visit('/press')), 'Not online');
    assert.equal(await titleOf(await visit('/r/abcdefghijklmnopqrstuv')), 'Not online');
  });

  it('never keeps a page the service says to forget, such as a reel someone made', async () => {
    const reel = '/r/abcdefghijklmnopqrstuv';
    const { world, caches, tell, visit } = worker({ [reel]: { body: PAGE('A private reel'), headers: { 'cache-control': 'no-store' } } });
    await tell('install');
    assert.equal(await titleOf(await visit(reel)), 'A private reel');
    await tell('message', { data: { keep: [reel] } });
    assert.ok(!caches.paths('pixelreel-pages-1').includes(reel));
    world.online = false;
    assert.equal(await titleOf(await visit(reel)), 'Not online');
  });

  it('shows a page that is not there as the service gives it, and does not keep it', async () => {
    const { caches, visit } = worker();
    const res = await visit('/nothing');
    assert.equal(res.status, 404);
    assert.deepEqual(caches.paths('pixelreel-pages-1'), []);
  });

  /** A page of version `v` of the site, with the script and styles it runs. */
  const V = (letter) => letter.repeat(12), OF = (title, v) => `<!doctype html><html data-code="${V(v)}"><title>${title}</title><link href="/v/${V(v)}/site/css/site.css"><script src="/v/${V(v)}/site/js/main.js"></script>`;
  const code = (...versions) => Object.fromEntries(versions.flatMap((v) => [[`/v/${V(v)}/site/css/site.css`, `styles ${v}`], [`/v/${V(v)}/site/js/main.js`, `main ${v}`]]));
  const settle = async () => { for (let turn = 0; turn < 40; turn++) await new Promise((soon) => setImmediate(soon)); };

  it('shows the kept copy when the service is too slow to wait for, and keeps the fresh one when it comes', async () => {
    const { world, caches, timers, visit, release } = worker({ '/claude': OF('Add it', 'a') });
    await visit('/claude');
    world.site['/claude'] = OF('Add it, new', 'a');
    world.slow.add('/claude');
    const answer = visit('/claude');
    while (!timers.length) await new Promise((soon) => setImmediate(soon));
    assert.equal(timers[0].ms, 4000);
    timers[0].run();
    assert.equal(await titleOf(await answer), 'Add it', 'four seconds is long enough to stare at nothing');
    release();
    await answer.settled();
    assert.equal(await titleOf(await (await caches.open('pixelreel-pages-1')).match('/claude')), 'Add it, new');
  });

  it('waits, however slow the service, past a page kept from before scripts had a version: it would have those of now', async () => {
    const { world, timers, visit, release } = worker({ '/claude': PAGE('Add it') });
    await visit('/claude');
    world.site['/claude'] = OF('Add it, new', 'a');
    world.slow.add('/claude');
    const answer = visit('/claude');
    await settle();
    assert.deepEqual(timers, []);
    release();
    assert.equal(await titleOf(await answer), 'Add it, new');
    world.site['/claude'] = { status: 503, body: 'starting up' };
    world.slow.clear();
    assert.equal(await titleOf(await visit('/claude')), 'Add it, new', 'and one that says its version stands in as ever');
    world.site['/claude'] = { status: 429, body: 'come back tomorrow' };
    assert.equal(await titleOf(await visit('/claude')), 'Add it, new', 'as it does where this connection has had its share of the day');
  });

  it('gives a page the very script it asks for, or none: never an old one because the new could not be fetched', async () => {
    // on 23 Dec 2026 the new page was given the kept door.js of the release before, and its Sign in button did nothing
    const { world, asked, visit, ask } = worker({ '/': OF('Home', 'a'), ...code('a') });
    await visit('/');
    assert.equal(await (await ask(`/v/${V('a')}/site/js/main.js`)).text(), 'main a');
    Object.assign(world.site, { '/': OF('Home, new', 'b') }, code('b'));
    assert.equal(await titleOf(await visit('/')), 'Home, new');
    world.online = false;
    await assert.rejects(ask(`/v/${V('b')}/site/js/main.js`), 'lost on the way, it is lost, as with no worker');
    world.online = true;
    assert.equal(await (await ask(`/v/${V('b')}/site/js/main.js`)).text(), 'main b');
    const before = asked.length;
    assert.equal(await (await ask(`/v/${V('a')}/site/js/main.js`)).text(), 'main a', 'an open page of before still has its own');
    assert.equal(await (await ask(`/v/${V('b')}/site/js/main.js`)).text(), 'main b');
    assert.equal(asked.length, before, 'and neither is asked for again, as neither ever changes');
  });

  it('keeps what the fresh page runs where its kept copy was shown for slowness, so that it too opens with no internet', async () => {
    const { world, timers, visit, ask, release } = worker({ '/': OF('Home', 'a'), ...code('a') });
    await visit('/');
    for (const path of Object.keys(code('a'))) await ask(path);
    Object.assign(world.site, { '/': OF('Home, new', 'b') }, code('b'));
    world.slow.add('/');
    const home = visit('/');
    while (!timers.length) await new Promise((soon) => setImmediate(soon));
    timers.shift().run();
    assert.equal(await titleOf(await home), 'Home');
    assert.equal(await (await ask(`/v/${V('a')}/site/js/main.js`)).text(), 'main a', 'the old page runs its own script');
    release();
    await home.settled();
    await settle();
    world.slow.clear();
    world.online = false;
    assert.equal(await titleOf(await visit('/')), 'Home, new');
    for (const [path, says] of Object.entries(code('b'))) assert.equal(await (await ask(path)).text(), says, path);
  });

  it('lets the scripts of all but the last few versions go, with the pages that run them, but none that a made reel kept here runs', async () => {
    const pages = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((v) => [`/page-${v}`, OF(v, v)]));
    const { world, caches, tell, visit, ask } = worker({ ...pages, ...code('a', 'b', 'c', 'd', 'e'), '/offline': OF('Not online', 'a') });
    await tell('install');
    const id = 'abcdefghijklmnopqrstuv';
    await (await caches.open('pixelreel-reels-1')).put(`/r/${id}`, new Response(OF('A reel', 'b')));
    await (await caches.open('pixelreel-reels-1')).put(`/r/${id}/play.json`, new Response('{}'));
    for (const v of ['a', 'b', 'c', 'd', 'e']) {
      if (v === 'e') world.site['/offline'] = OF('Not online', 'e');   // until then, as an old copy of the service still answers it
      await visit(`/page-${v}`);
      for (const path of Object.keys(code(v))) await (await ask(path)).text();
      await settle();
    }
    const kept = caches.paths('pixelreel-pages-1');
    assert.ok(kept.includes(`/v/${V('b')}/site/js/main.js`), 'the kept reel runs it');
    for (const v of ['c', 'd', 'e']) assert.ok(kept.includes(`/v/${V(v)}/site/js/main.js`) && kept.includes(`/page-${v}`), v);
    assert.ok(kept.includes('/offline'), 'the page for no internet is always there');
    const offline = await (await (await caches.open('pixelreel-pages-1')).match('/offline')).text();
    assert.equal(kept.includes(`/v/${V('a')}/site/js/main.js`), false, 'the oldest has gone');
    assert.equal(kept.includes('/page-a'), false, 'and the page that ran it');
    for (const [, path] of offline.matchAll(/(?:href|src)="([^"]+)"/g)) assert.ok(kept.includes(path), `and so is ${path}, which it runs`);
  });

  it('shows the kept copy when the service is in trouble', async () => {
    const { world, visit } = worker({ '/claude': PAGE('Add it') });
    await visit('/claude');
    world.site['/claude'] = { status: 503, body: 'starting up' };
    assert.equal(await titleOf(await visit('/claude')), 'Add it');
    world.site['/press'] = { status: 503, body: 'starting up' };
    assert.equal((await visit('/press')).status, 503, 'with no copy, what the service said is what there is');
  });

  it('keeps the files a page loads, and gives the kept ones with no internet', async () => {
    // the picture bank too, which had been opened before and opened empty (24 Dec 2026)
    const { world, ask } = worker({ '/reels/volcano/reel.json': '{"title":"Volcano"}', '/src/kit.js': 'kit()', '/favicon.ico': 'icon', '/bank/names.json': '{"drawn":1}', '/bank/pets-and-farm.json': '{"group":1}' });
    for (const path of ['/reels/volcano/reel.json', '/src/kit.js', '/favicon.ico', '/site/css/site.css', '/bank/names.json', '/bank/pets-and-farm.json']) assert.equal((await ask(path)).status, 200, path);
    world.online = false;
    assert.equal(await (await ask('/reels/volcano/reel.json')).text(), '{"title":"Volcano"}');
    for (const path of ['/bank/names.json', '/bank/pets-and-farm.json']) assert.equal((await ask(path))?.status, 200, path);
    assert.equal(await (await ask('/src/kit.js')).text(), 'kit()');
    await assert.rejects(ask('/site/js/never-seen.js'), 'a file never kept fails as it would have without the worker');
  });

  it("leaves alone what is not the site's to answer, or is not a page or a file of its own", () => {
    const { ask, visit } = worker();
    assert.equal(ask('/try', { method: 'POST' }), null, 'something being sent');
    assert.equal(ask('https://elsewhere.example/site/js/main.js'), null, 'another site');
    for (const path of ['/mcp', '/health', '/version', '/r/abcdefghijklmnopqrstuv/card.png', '/r/abcdefghijklmnopqrstuv/video.mp4', '/r/short/play.json',
      '/site/art/what-is-pixel-reel.mp4', '/reels/volcano/reel.js', '/package.json']) {
      assert.equal(ask(path), null, path);
    }
    for (const path of ['/mcp', '/try', '/health', '/version', '/r/abcdefghijklmnopqrstuv/video.mp4', '/site/art/logo-on-night.png']) {
      assert.equal(visit(path), null, `${path} is not a page`);
    }
  });

  it('keeps a recording whole the first time it is played, and plays it from then on with no internet', async () => {
    const clip = '/reels/volcano/audio/0123456789abcdef.mp3';
    const { world, caches, asked, ask } = worker({ [clip]: { body: 'ABCDEFGHIJ', headers: { 'content-type': 'audio/mpeg' } } });
    const first = await ask(clip, { headers: { range: 'bytes=0-' } });
    assert.equal(first.status, 206, 'a player asks for sound a part at a time');
    assert.equal(first.headers.get('content-range'), 'bytes 0-9/10');
    assert.equal(await first.text(), 'ABCDEFGHIJ');
    assert.deepEqual(caches.paths('pixelreel-sound-1'), [clip]);
    world.online = false;
    const part = await ask(clip, { headers: { range: 'bytes=2-5' } });
    assert.deepEqual([part.status, part.headers.get('content-range'), part.headers.get('content-length'), part.headers.get('content-type'), await part.text()],
      [206, 'bytes 2-5/10', '4', 'audio/mpeg', 'CDEF']);
    assert.equal(await (await ask(clip, { headers: { range: 'bytes=-3' } })).text(), 'HIJ', 'its last three bytes');
    assert.equal(await (await ask(clip, { headers: { range: 'bytes=8-99' } })).text(), 'IJ');
    assert.equal((await ask(clip, { headers: { range: 'bytes=10-' } })).status, 416, 'past its end');
    const whole = await ask(clip);
    assert.deepEqual([whole.status, await whole.text()], [200, 'ABCDEFGHIJ']);
    assert.deepEqual(asked, [clip], 'the service was asked for it once: a recording never changes under the same name');
  });

  it('does not keep a recording that is not there', async () => {
    const { caches, ask } = worker();
    assert.equal((await ask('/reels/volcano/audio/gone.mp3', { headers: { range: 'bytes=0-' } })).status, 404);
    assert.deepEqual(caches.paths('pixelreel-sound-1'), []);
  });

  it('lets go of the oldest recordings once it has a great many', async () => {
    const clips = Array.from({ length: 403 }, (_, i) => `/reels/volcano/audio/clip${i}.mp3`);
    const { caches, ask } = worker(Object.fromEntries(clips.map((clip) => [clip, 'la'])));
    for (const clip of clips) await ask(clip);
    assert.deepEqual(caches.paths('pixelreel-sound-1'), clips.slice(3));
  });

  it('keeps the pages a page asks it to, once each, with the files they name', async () => {
    const { caches, asked, tell } = worker({ '/': PAGE('Home', ['/reels/pixel-reel/reel.json']), '/claude': PAGE('Add it'), '/reels/pixel-reel/reel.json': '{}' });
    await tell('message', { data: { keep: ['/', '/claude', '/gone', 'https://elsewhere.example/', '//elsewhere.example/', '/site/css/site.css', '/mcp', 7] } });
    assert.deepEqual(caches.paths('pixelreel-pages-1').sort(), ['/', '/claude', '/reels/pixel-reel/reel.json', '/site/js/main.js']);
    assert.ok(!asked.some((path) => path === '/mcp' || path === '/site/css/site.css'), 'only pages of the site are asked for');
    asked.length = 0;
    await tell('message', { data: { keep: ['/', '/claude'] } });
    assert.deepEqual(asked, [], 'a page already kept is not fetched again: visiting it keeps it fresh');
    await tell('message', { data: 'keep everything' });
    await tell('message', { data: { keep: Array.from({ length: 500 }, (_, i) => `/page-${i}`) } });
    assert.equal(asked.length, 40, 'and only so many at a time');
  });

  it('keeps the voice of the cartoon for when there is no internet, its list only once every recording is here', async () => {
    const at = '/reels/site-offline/audio/', list = `${at}manifest.json`, clips = ['a.mp3', 'b.mp3'].map((file) => at + file);
    const all = { [list]: JSON.stringify({ clips: [{ file: 'a.mp3' }, { file: 'b.mp3' }] }), [clips[0]]: 'one', '/how': PAGE('How it works') };
    const { world, caches, asked, tell, ask } = worker(all);
    await tell('install');
    assert.ok(!asked.some((path) => path.startsWith(at)), 'not while the page is still coming');
    await tell('message', { data: { keep: ['/how'] } });
    assert.ok(!caches.paths('pixelreel-pages-1').includes(list), 'one of them would not come: with no list its scenes are read by the device, and never wait for the internet');
    world.site[clips[1]] = 'two';
    await tell('message', { data: { keep: ['/how'] } });
    assert.deepEqual(caches.paths('pixelreel-sound-1').sort(), clips);
    assert.ok(caches.paths('pixelreel-pages-1').includes(list));
    assert.equal(asked.filter((path) => path === clips[0]).length, 1, 'and none is fetched twice');
    asked.length = 0;
    await tell('message', { data: { keep: ['/how'] } });
    assert.deepEqual(asked, [], 'once it is all here nothing more is asked for');
    world.online = false;
    assert.equal(await (await ask(clips[1])).text(), 'two');
    assert.equal((await (await ask(list)).json()).clips.length, 2);
  });

  it('leaves the cartoon\'s voice to somebody who saves data, and never lets it go to make room', async () => {
    const at = '/reels/site-offline/audio/', site = { [`${at}manifest.json`]: '{"clips":[{"file":"a.mp3"}]}', [`${at}a.mp3`]: 'one' };
    const saving = worker(site);
    saving.world.navigator.connection = { saveData: true };
    await saving.tell('install');
    await saving.tell('message', { data: { keep: ['/'] } });
    assert.deepEqual(saving.caches.paths('pixelreel-sound-1'), []);
    const clips = Array.from({ length: 402 }, (_, i) => `/reels/volcano/audio/clip${i}.mp3`);
    const { caches, tell, ask } = worker({ ...site, ...Object.fromEntries(clips.map((clip) => [clip, 'la'])) });
    await tell('install');
    await tell('message', { data: { keep: ['/'] } });
    for (const clip of clips) await ask(clip);
    assert.ok(caches.paths('pixelreel-sound-1').includes(`${at}a.mp3`), 'the oldest there, and still there');
    assert.ok(!caches.paths('pixelreel-sound-1').includes(clips[0]));
  });

  it('gets out of the way if anything goes wrong inside it', async () => {
    const { caches, visit, ask } = worker({ '/claude': PAGE('Add it'), '/reels/volcano/audio/a.mp3': 'la' });
    caches.open = async () => { throw new Error('this browser has no room to keep anything'); };
    assert.equal(await titleOf(await visit('/claude')), 'Add it');
    assert.equal(await (await ask('/site/css/site.css')).text(), 'body {}');
    assert.equal(await (await ask('/reels/volcano/audio/a.mp3')).text(), 'la');
  });

  // signed out since, the owner's page is not there for them, and the alert opened "Page not found" (25 Dec 2026)
  it('opens the page an alert is about: in Pixel Reel where it is open, and their account to sign in on where that page is not theirs to see', async () => {
    const press = async (site, windows) => { const { world, tell } = worker(site); world.windows = windows; await tell('notificationclick', { notification: { close() {}, data: { url: '/owner' } } }); return world.opened; };
    assert.deepEqual(await press({ '/owner': PAGE('Your numbers') }), ['/owner']);
    assert.deepEqual(await press({}), ['/you']);
    let seen = 0;
    assert.deepEqual([await press({}, [{ url: `${ORIGIN}/owner`, focus: () => { seen++; } }]), seen], [undefined, 1]);
    // the site slow to answer, the page is opened all the same
    const { world, tell, timers } = worker({ '/owner': PAGE('Your numbers') });
    world.slow.add('/owner');
    const told = tell('notificationclick', { notification: { close() {}, data: { url: '/owner' } } });
    await new Promise(setImmediate);
    timers.at(-1).run(); await told;
    assert.deepEqual([world.opened, timers.at(-1).ms], [['/owner'], 800]);
  });
});

describe('a reel kept on the device', () => {
  const ID = 'abcdefghijklmnopqrstuv', OTHER = 'ZYXWVUTSRQPONMLKJIHGFE';
  const lastWeek = new Date(Date.now() - 7 * 24 * 3600_000).toISOString();
  /** What the service has for a reel that is ready: its page, what its player asks for, and two recordings. */
  const reelOnService = (id, { title = 'Your gas bill', expires, state = 'ready' } = {}) => ({
    [`/r/${id}`]: { body: PAGE(title), headers: { 'cache-control': 'no-store' } },
    [`/r/${id}/play.json`]: {
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      body: JSON.stringify({ state, title, expires, reel: { title, scenes: [] }, clips: ['one', 'two'].map((name) => ({ text: name, file: `${ORIGIN}/r/${id}/audio/${name}.mp3`, seconds: 2 })) })
    },
    [`/r/${id}/audio/one.mp3`]: { body: 'ONE-ONE-ONE', headers: { 'content-type': 'audio/mpeg' } },
    [`/r/${id}/audio/two.mp3`]: { body: 'TWO-TWO-TWO', headers: { 'content-type': 'audio/mpeg' } }
  });
  /** A worker on a site with that reel, and the two things kept.js is handed: the browser's store, and a way to ask the service. */
  const withReel = (extra = {}) => {
    const w = worker({ ...reelOnService(ID), ...extra });
    return { ...w, hands: { store: w.caches, get: w.caches.fetchFrom.current } };
  };

  it('is kept whole: its page, both recordings, and what its player asks the service for', async () => {
    const { caches, hands } = withReel();
    assert.deepEqual(await keepReel(ID, hands), { id: ID, title: 'Your gas bill' });
    assert.deepEqual(caches.paths(KEPT).sort(), [`/r/${ID}`, `/r/${ID}/audio/one.mp3`, `/r/${ID}/audio/two.mp3`, `/r/${ID}/play.json`]);
    assert.ok(await isKept(ID, hands));
    assert.ok(!(await isKept(OTHER, hands)));
  });

  it('is kept with the logo its maker has at its end, which its page shows with no internet too', async () => {
    const service = reelOnService(ID), asked = service[`/r/${ID}/play.json`], play = JSON.parse(asked.body);
    const { caches, hands } = withReel({
      [`/r/${ID}/play.json`]: { ...asked, body: JSON.stringify({ ...play, logo: `https://reels.example/r/${ID}/end.png` }) },
      [`/r/${ID}/end.png`]: { body: 'A LOGO', headers: { 'content-type': 'image/png' } }
    });
    await keepReel(ID, hands);
    assert.ok(caches.paths(KEPT).includes(`/r/${ID}/end.png`));
  });

  it('is kept, and said to be, only once this device can open it with no internet', async () => {
    // a first visit on a slow phone: Saved showed 9 seconds before the service worker was ready, and a reel opened in
    // them came up as the browser's own page for no internet (bug hunt on phones, 18 Dec 2026)
    const { caches, hands } = withReel();
    let ready;
    const worker = { ready: new Promise((resolve) => { ready = resolve; }) };
    let saved = false;
    const keeping = keepReel(ID, { ...hands, opens: opensOffline(worker) }).then(() => { saved = true; });
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual([saved, caches.paths(KEPT)], [false, []], 'nothing said, nor kept, while it would not open');
    ready({ active: {} });
    await keeping;
    assert.ok(saved && (await isKept(ID, hands)));
  });

  it('is not kept if nothing on this device will open it with no internet within a minute', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const never = opensOffline({ ready: new Promise(() => {}) });
    t.mock.timers.tick(OPENS_MS);
    assert.equal(await never, false);
    assert.equal(OPENS_MS, 60_000);
    assert.equal(await opensOffline(null), false, 'a browser with no service worker cannot open it with no internet at all');
    assert.equal(await opensOffline({ ready: Promise.resolve({ active: {} }) }), true);
    t.mock.timers.reset();
    const { caches, hands } = withReel();
    await assert.rejects(keepReel(ID, { ...hands, opens: Promise.resolve(false) }));
    assert.deepEqual(caches.paths(KEPT), []);
  });

  it('is not kept at all if it is not ready, or if any of it cannot be fetched', async () => {
    const recording = withReel(reelOnService(ID, { state: 'recording' }));
    await assert.rejects(keepReel(ID, recording.hands));
    const missing = withReel({ [`/r/${ID}/audio/two.mp3`]: { status: 404, body: 'gone' } });
    await assert.rejects(keepReel(ID, missing.hands));
    const gone = withReel({ [`/r/${ID}/play.json`]: { status: 404, body: '{"state":"gone"}' } });
    await assert.rejects(keepReel(ID, gone.hands));
    for (const { caches, hands } of [recording, missing, gone]) {
      assert.deepEqual(caches.paths(KEPT), [], 'half a reel is no use on a train');
      assert.ok(!(await isKept(ID, hands)));
    }
  });

  // told to check their internet, which was working, for ever; and what was written of it stayed, taking up room (24 Dec 2026)
  it('is not kept at all on a device with no room left for it, which is said, and leaves an older copy to play', async () => {
    const { world, caches, hands } = withReel(), full = (most) => ({ ...caches, open: async (name) => { const cache = await caches.open(name); let put = 0; return { ...cache, put: async (...given) => { if (++put > most) throw new DOMException('Quota exceeded.', 'QuotaExceededError'); return cache.put(...given); } }; } });
    for (const most of [0, 1, 3]) {
      await assert.rejects(keepReel(ID, { ...hands, store: full(most) }), { room: true });
      assert.deepEqual(caches.paths(KEPT), [], 'nothing of it takes up room');
    }
    await keepReel(ID, hands);
    const changed = JSON.parse(world.site[`/r/${ID}/play.json`].body);
    changed.clips = [changed.clips[0], { text: 'three', file: `${ORIGIN}/r/${ID}/audio/three.mp3`, seconds: 2 }];
    Object.assign(world.site, { [`/r/${ID}/play.json`]: { ...world.site[`/r/${ID}/play.json`], body: JSON.stringify(changed) }, [`/r/${ID}/audio/three.mp3`]: { body: 'THREE', headers: { 'content-type': 'audio/mpeg' } } });
    await assert.rejects(keepReel(ID, { ...hands, store: full(3) }), { room: true });
    assert.deepEqual(caches.paths(KEPT).sort(), [`/r/${ID}`, `/r/${ID}/audio/one.mp3`, `/r/${ID}/audio/two.mp3`, `/r/${ID}/play.json`], 'the older copy, whole');
    world.online = false;
    await assert.rejects(keepReel(ID, hands), (err) => !err.room, 'and no internet is not that');
  });

  it('is kept afresh when kept again, as a reel can be changed after it is made', async () => {
    const { world, caches, hands } = withReel();
    await keepReel(ID, hands);
    const changed = JSON.parse(world.site[`/r/${ID}/play.json`].body);
    changed.title = 'Your gas bill, shorter';
    changed.clips = [changed.clips[0], { text: 'three', file: `${ORIGIN}/r/${ID}/audio/three.mp3`, seconds: 2 }];
    world.site[`/r/${ID}/play.json`].body = JSON.stringify(changed);
    world.site[`/r/${ID}/audio/three.mp3`] = { body: 'THREE', headers: { 'content-type': 'audio/mpeg' } };
    assert.equal((await keepReel(ID, hands)).title, 'Your gas bill, shorter');
    assert.deepEqual(caches.paths(KEPT).sort(), [`/r/${ID}`, `/r/${ID}/audio/one.mp3`, `/r/${ID}/audio/three.mp3`, `/r/${ID}/play.json`], 'the recording it no longer uses is let go');
    world.online = false;
    await assert.rejects(keepReel(ID, hands));
    assert.equal((await keptReels(hands))[0].title, 'Your gas bill, shorter', 'and a copy that cannot be freshened is left as it was');
  });

  // 24 Dec 2026: whoever had saved a reel went on hearing the wrong time its maker had put right, or a reel deleted since, unless they opened it with internet
  it('is put right once a day, whichever page is open: let go of where its maker has deleted it, and kept afresh where they have changed a line', async () => {
    const third = '0123456789abcdefghijkl', { world, caches, hands } = withReel({ ...reelOnService(OTHER, { title: 'The offside rule' }), ...reelOnService(third, { title: 'Tea' }) });
    const had = new Map(), device = { getItem: (key) => had.get(key) ?? null, setItem: (key, value) => had.set(key, value) }, asked = [];
    const get = (path, ...more) => { asked.push(path); return hands.get(path, ...more); }, look = (now) => lookOver(device, { ...hands, get, now });
    await look(LOOK_MS);
    assert.deepEqual([asked, had.size], [[], 0], 'with none kept, nothing is asked');
    for (const id of [ID, OTHER, third]) await keepReel(id, hands);
    const play = JSON.parse(world.site[`/r/${ID}/play.json`].body);
    world.site[`/r/${ID}/play.json`].body = JSON.stringify({ ...play, changed: 1, clips: [play.clips[0], { text: 'three', file: `${ORIGIN}/r/${ID}/audio/three.mp3`, seconds: 2 }] });
    world.site[`/r/${ID}/audio/three.mp3`] = { body: 'THREE', headers: { 'content-type': 'audio/mpeg' } };
    world.site[`/r/${OTHER}/play.json`] = { status: 404, body: '{"state":"gone"}' };
    const before = asked.length;
    await look(LOOK_MS);
    assert.deepEqual(caches.paths(KEPT).filter((path) => path.startsWith(`/r/${ID}`)).sort(), [`/r/${ID}`, `/r/${ID}/audio/one.mp3`, `/r/${ID}/audio/three.mp3`, `/r/${ID}/play.json`]);
    assert.deepEqual([await isKept(OTHER, hands), await isKept(third, hands)], [false, true]);
    assert.equal(asked.slice(before).filter((path) => path.startsWith(`/r/${third}`)).length, 1, 'one that is as it was is asked about, and no more');
    const after = asked.length;
    await look(LOOK_MS * 2 - 1);
    assert.equal(asked.length, after, 'not twice in a day');
    world.site[`/r/${third}/play.json`] = { status: 503, body: 'busy' };
    await look(LOOK_MS * 2);
    assert.ok(await isKept(third, hands), 'nothing is known of it, so it stays');
    assert.equal(Number(had.get(LOOKED)), LOOK_MS + LOOK_SOON_MS, 'and it is asked again within the hour');
  });

  it('is put right by what the service itself says, never by the copy saved here, which the worker hands to whoever waits', async () => {
    // asked through the worker, as every page asks: busy for a moment, the service was taken to have said that a deleted reel was there still, for another
    // day; and on a slow line one saved again after its maker had changed a line was saved as it had been (24 Dec 2026)
    const w = withReel(), { world, hands, timers } = w, had = new Map(), device = { getItem: (key) => had.get(key) ?? null, setItem: (key, value) => had.set(key, value) };
    await keepReel(ID, hands);
    const get = (path, options = {}) => w.ask(path, { mode: 'cors', headers: options.headers }) ?? hands.get(path, options), file = `/r/${ID}/play.json`, was = world.site[file];
    world.site[file] = { status: 503, body: 'busy' };
    await lookOver(device, { ...hands, get, now: LOOK_MS });
    assert.equal(Number(had.get(LOOKED)), LOOK_SOON_MS, 'nothing is known of it, so it is asked again within the hour');
    world.site[file] = { ...was, body: JSON.stringify({ ...JSON.parse(was.body), changed: 1, title: 'Put right' }) };
    world.slow.add(file);
    const again = keepReel(ID, { ...hands, get });
    await settle(5);
    for (const timer of timers.splice(0)) timer.run();   // four seconds go by, and nothing has come
    await settle(5);
    w.release();
    assert.equal((await again).title, 'Put right');
    assert.equal((await keptReels(hands))[0].title, 'Put right');
  });

  it('is whole, the older copy or the newer, wherever the page is left while it is kept afresh', async () => {
    const { world, caches, hands } = withReel();
    await keepReel(ID, hands);
    const play = JSON.parse(world.site[`/r/${ID}/play.json`].body);
    world.site[`/r/${ID}/play.json`].body = JSON.stringify({ ...play, changed: 1, clips: [play.clips[0], { text: 'three', file: `${ORIGIN}/r/${ID}/audio/three.mp3`, seconds: 2 }] });
    world.site[`/r/${ID}/audio/three.mp3`] = { body: 'THREE', headers: { 'content-type': 'audio/mpeg' } };
    for (let left = 0; left < 5; left += 1) {
      let steps = 0;
      const step = (cache, how) => async (...given) => { if (steps++ >= left) throw new Error('the page was left'); return cache[how](...given); };
      const store = { open: async (name) => { const cache = await caches.open(name); return { ...cache, put: step(cache, 'put'), delete: step(cache, 'delete') }; } };
      await keepReel(ID, { ...hands, store }).catch(() => {});
      const [{ play: kept }] = await keptReels(hands), paths = caches.paths(KEPT);
      assert.ok([`/r/${ID}`, ...kept.clips.map(({ file }) => pathOf(file))].every((path) => paths.includes(path)), `left after ${left}`);
    }
  });

  it('is forgotten when asked, and only that reel', async () => {
    const { caches, hands } = withReel(reelOnService(OTHER, { title: 'The offside rule' }));
    await keepReel(ID, hands);
    await keepReel(OTHER, hands);
    await forgetReel(ID, hands);
    assert.ok(!(await isKept(ID, hands)));
    assert.deepEqual(caches.paths(KEPT).sort(), [`/r/${OTHER}`, `/r/${OTHER}/audio/one.mp3`, `/r/${OTHER}/audio/two.mp3`, `/r/${OTHER}/play.json`]);
  });

  // 24 Dec 2026: signing out of a library's computer signs out every device, and a film saved on a phone for a flight went with it
  describe('and its account signed out here', () => {
    const device = () => { const had = new Map(); return { had, getItem: (key) => had.get(key) ?? null, setItem: (key, value) => had.set(key, String(value)), removeItem: (key) => had.delete(key) }; };
    /** Two reels saved, and the account signed out, with neither left behind. */
    const signedOut = async () => {
      const here = withReel(reelOnService(OTHER, { title: 'The offside rule' })), storage = device();
      await keepReel(ID, here.hands);
      await keepReel(OTHER, here.hands);
      await letGoOf([ID, OTHER, '0123456789abcdefghijkl'], 'sam', { ...here.hands, storage });
      assert.deepEqual(here.caches.paths(KEPT), []);
      return { ...here, storage, hands: { ...here.hands, storage, opens: true } };
    };

    it('is saved again once the same account is back, and leaves nothing that says which reel it was', async () => {
      const { storage, hands } = await signedOut();
      const left = storage.getItem(KEPT_BEFORE);
      assert.equal(JSON.parse(left).marks.length, 2, 'and none for a reel that was never saved');
      for (const id of [ID, OTHER]) assert.ok(!left.includes(id), 'a reel is opened by its id, so the next person here is not told it');
      assert.deepEqual(await keepAgain({ of: 'sam', ids: [ID, 'another-of-their-reels', OTHER] }, hands), [ID, OTHER]);
      assert.ok((await isKept(ID, hands)) && (await isKept(OTHER, hands)));
      assert.equal(storage.getItem(KEPT_BEFORE), null);
    });

    it('is not for anybody else who signs in here', async () => {
      const { caches, storage, hands } = await signedOut();
      assert.deepEqual(await keepAgain({ of: '', ids: [] }, hands), [], 'nobody known yet');
      assert.ok(storage.getItem(KEPT_BEFORE));
      assert.deepEqual(await keepAgain({ of: 'alex', ids: [ID] }, hands), []);
      assert.deepEqual([caches.paths(KEPT), storage.getItem(KEPT_BEFORE)], [[], null]);
    });

    it('is tried again on the next page where it could not be fetched, but not where its maker has deleted it', async () => {
      const { world, storage, hands } = await signedOut();
      world.site[`/r/${ID}/play.json`] = { status: 404, body: '{"state":"gone"}' };
      world.site[`/r/${OTHER}/audio/two.mp3`] = { status: 503, body: 'busy' };
      assert.deepEqual(await keepAgain({ of: 'sam', ids: [ID, OTHER] }, hands), []);
      assert.equal(JSON.parse(storage.getItem(KEPT_BEFORE)).marks.length, 1);
      Object.assign(world.site, reelOnService(OTHER, { title: 'The offside rule' }));
      assert.deepEqual(await keepAgain({ of: 'sam', ids: [ID, OTHER] }, hands), [OTHER]);
      assert.equal(storage.getItem(KEPT_BEFORE), null);
    });

    it('is not left behind where they have signed out again before it came', async () => {
      const { caches, storage, hands } = await signedOut();
      assert.deepEqual(await keepAgain({ of: 'sam', ids: [ID, OTHER] }, { ...hands, still: () => false }), []);
      assert.deepEqual(caches.paths(KEPT), []);
      assert.equal(JSON.parse(storage.getItem(KEPT_BEFORE)).marks.length, 2, 'and it is saved the next time');
    });
  });

  it('is listed with the others, the newest first, however old, even one kept when reels went after 30 days', async () => {
    const { hands } = withReel({ ...reelOnService(OTHER, { title: 'The offside rule' }), ...reelOnService('0123456789abcdefghijkl', { title: 'An old one', expires: lastWeek }) });
    await keepReel('0123456789abcdefghijkl', hands);
    await keepReel(ID, hands);
    await keepReel(OTHER, hands);
    const kept = await keptReels(hands);
    assert.deepEqual(kept.map(({ id, title }) => [id, title]), [[OTHER, 'The offside rule'], [ID, 'Your gas bill'], ['0123456789abcdefghijkl', 'An old one']]);
    assert.equal(kept[0].play.clips.length, 2, 'with what its player needs to play it');
    assert.ok(await isKept('0123456789abcdefghijkl', hands), 'the day its play.json names is no longer the day it goes');
  });

  it('says on its poster how long it runs, and no day it goes', () => {
    assert.equal(keptWords(64_000), '1 minute 4');
    assert.equal(keptWords(41_500), '41 seconds');
  });

  it('says, once a reel is saved, where to find it, and no day: it stays until it is taken off', () => {
    assert.equal(KEPT_HERE_SAYS, 'Saved. It plays here with no internet.');
  });

  it('plays with no internet: its page, what its player asks for, and its recordings a part at a time', async () => {
    const { world, tell, visit, ask, hands } = withReel();
    await tell('install');
    await keepReel(ID, hands);
    world.online = false;
    assert.equal(await titleOf(await visit(`/r/${ID}`)), 'Your gas bill');
    const play = await (await ask(`/r/${ID}/play.json`)).json();
    assert.deepEqual([play.state, play.title, play.clips.length], ['ready', 'Your gas bill', 2]);
    const part = await ask(`/r/${ID}/audio/two.mp3`, { headers: { range: 'bytes=4-6' } });
    assert.deepEqual([part.status, part.headers.get('content-range'), await part.text()], [206, 'bytes 4-6/11', 'TWO']);
    assert.equal(await (await ask(`/r/${ID}/audio/one.mp3`)).text(), 'ONE-ONE-ONE');
    assert.equal(await titleOf(await visit(`/r/${OTHER}`)), 'Not online', 'a reel nobody kept has nothing to show');
    await assert.rejects(ask(`/r/${OTHER}/play.json`));
  });

  it('still asks the service first, so a kept copy never hides how a reel really is', async () => {
    const { world, asked, ask, visit, hands } = withReel();
    await keepReel(ID, hands);
    world.site[`/r/${ID}`] = { body: PAGE('Your gas bill, as the service has it now'), headers: { 'cache-control': 'no-store' } };
    assert.equal(await titleOf(await visit(`/r/${ID}`)), 'Your gas bill, as the service has it now');
    asked.length = 0;
    await ask(`/r/${ID}/play.json`);
    assert.deepEqual(asked, [`/r/${ID}/play.json`]);
    world.site[`/r/${ID}/play.json`] = { status: 503, body: 'starting up' };
    assert.equal((await (await ask(`/r/${ID}/play.json`)).json()).state, 'ready', 'unless the service is in trouble');
  });

  it('opens on a line that lets nothing through, and while the service is in trouble, as a page nobody saved does', async () => {
    // a classroom's wifi, joined, with thirty tablets on it: the lesson saved for it never came, and /plans opened in four seconds (24 Dec 2026)
    const own = `<!doctype html><html data-code="${'a'.repeat(12)}"><title>Your gas bill</title>`;
    const { world, timers, ask, visit, hands } = withReel({ [`/r/${ID}`]: { body: own, headers: { 'cache-control': 'no-store' } } });
    await keepReel(ID, hands);
    for (const [path, go] of [[`/r/${ID}/play.json`, ask], [`/r/${ID}`, visit]]) {
      world.slow.add(path);
      timers.length = 0;
      const answer = go(path);
      for (let turn = 0; turn < 60 && !timers.length; turn++) await new Promise((soon) => setImmediate(soon));
      assert.equal(timers[0]?.ms, 4000, `${path} is waited for only so long`);
      timers[0].run();
      assert.match(await (await answer).text(), /Your gas bill/);
      world.slow.delete(path);
      world.site[path] = { status: 503, body: 'starting up' };
      assert.match(await (await go(path)).text(), /Your gas bill/, `${path}, with the service in trouble`);
    }
  });

  it('waits once for a line that lets nothing through, not once for the page and again for what it plays', async () => {
    const { world, timers, ask, visit, hands } = withReel({ [`/r/${ID}`]: { body: `<!doctype html><html data-code="${'a'.repeat(12)}"><title>Your gas bill</title>`, headers: { 'cache-control': 'no-store' } } });
    await keepReel(ID, hands);
    const waited = async (go, path) => {
      timers.length = 0;
      const answer = go(path);
      for (let turn = 0; turn < 60 && !timers.length; turn++) await new Promise((soon) => setImmediate(soon));
      const [{ ms, run }] = timers;
      run();
      assert.equal((await answer).status, 200);
      return ms;
    };
    for (const path of [`/r/${ID}`, `/r/${ID}/play.json`]) world.slow.add(path);
    assert.deepEqual([await waited(visit, `/r/${ID}`), await waited(ask, `/r/${ID}/play.json`)], [4000, 0]);
    assert.equal(await waited(ask, `/r/${ID}/play.json`), 4000, 'and asked again later, the service has its time');
  });

  it('is forgotten the moment the service says the reel has gone', async () => {
    const { world, ask, hands } = withReel();
    await keepReel(ID, hands);
    world.site[`/r/${ID}/play.json`] = { status: 404, body: '{"state":"gone"}' };
    const answer = ask(`/r/${ID}/play.json`);
    assert.equal((await (await answer).json()).state, 'gone');
    await answer.settled();
    assert.ok(!(await isKept(ID, hands)), 'deleted from the service is deleted from here');
    world.online = false;
    await assert.rejects(ask(`/r/${ID}/play.json`), 'so there is nothing to play it from, with no internet');
  });

  // a reader of the code, 25 Dec 2026: the reel saved for school went, page and all, as the school's own filter said "not found"
  it('is kept where something other than the service says "not found"', async () => {
    const { world, tell, visit, ask, hands } = withReel();
    await tell('install');
    await keepReel(ID, hands);
    for (const path of [`/r/${ID}`, `/r/${ID}/play.json`]) world.site[path] = { status: 404, body: PAGE('This website is not for school') };
    for (const answer of [visit(`/r/${ID}`), ask(`/r/${ID}/play.json`)]) {
      await answer;
      await answer.settled();
      assert.ok(await isKept(ID, hands));
    }
  });

  it('is forgotten as its page says there is no reel here, and only then', async () => {
    const { world, tell, visit, hands } = withReel();
    await tell('install');
    await keepReel(ID, hands);
    for (const status of [200, 500, 503]) {
      world.site[`/r/${ID}`] = { status, body: PAGE('Your gas bill'), headers: { 'cache-control': 'no-store' } };
      const seen = visit(`/r/${ID}`);
      await seen;
      await seen.settled();
      assert.ok(await isKept(ID, hands), `${status} is not a reel deleted`);
    }
    world.online = false;
    assert.equal(await titleOf(await visit(`/r/${ID}`)), 'Your gas bill');
    assert.ok(await isKept(ID, hands), 'nor is no internet');
    world.online = true;
    // its maker deleted it: a deleted reel's page never asks for its play.json
    world.site[`/r/${ID}`] = { status: 404, body: PAGE('No reel here'), headers: { 'cache-control': 'no-store' } };
    world.site[`/r/${ID}/play.json`] = { status: 404, body: '{"state":"gone"}' };
    const told = visit(`/r/${ID}`);
    assert.equal(await titleOf(await told), 'No reel here');
    await told.settled();
    assert.ok(!(await isKept(ID, hands)));
    world.online = false;
    assert.equal(await titleOf(await visit(`/r/${ID}`)), 'Not online');
  });

  it('still plays with no internet once the day its play.json names has passed, as reels no longer go after 30 days', async () => {
    const { world, tell, visit, ask, hands } = withReel(reelOnService(ID, { expires: lastWeek }));
    await tell('install');
    await keepReel(ID, hands);
    world.online = false;
    assert.notEqual(await titleOf(await visit(`/r/${ID}`)), 'Not online');
    assert.equal((await (await ask(`/r/${ID}/play.json`)).json()).title, 'Your gas bill');
    assert.ok(await isKept(ID, hands));
  });

  it('leaves the recordings of a reel nobody kept to the service, part and all', async () => {
    const { caches, ask } = withReel();
    assert.equal(await (await ask(`/r/${ID}/audio/one.mp3`, { headers: { range: 'bytes=0-2' } })).text(), 'ONE-ONE-ONE', 'the stand-in service sends it whole: the worker did not cut it');
    assert.deepEqual(caches.paths(KEPT), [], 'watching a reel does not keep it: asking does');
  });

  it('survives a newer version of the worker, which throws away only what older versions kept', async () => {
    const { tell, hands } = withReel();
    await keepReel(ID, hands);
    await tell('activate');
    assert.ok(await isKept(ID, hands));
  });

  it('has a button on its page, out of sight until the reel is ready and there is somewhere to keep it', () => {
    const page = sitePage('reel', ORIGIN, { values: { reelid: ID, reeltitle: 'Tea' } });
    assert.match(page, /<button class="btn btn-paper btn-two" type="button" id="watch-keep" hidden><span class="on">Save to Your reels<\/span><span>Take it off<\/span><\/button>/);
    // where it goes, as kept.js says it too: Save alone had fresh markers ask where to (flow round, 16 Dec 2026)
    assert.equal(KEEP_WORDS, 'Save to Your reels');
    // what it says keeps its room from the first, as tall as the longest it says (KEPT_HERE_SAYS, below)
    assert.match(page, /<div class="foot-says" data-room="Saved\. It plays here with no internet\.">\s*<p class="watch-sent" id="watch-keep-says" role="status"><\/p>/);
  });

  it('is said to be saved at once, on wifi that lets nothing through too, and taken off there it stays off', async () => {
    // its page opened from the copy saved here, and its key said Save to Your reels until a fresh one had come: a press took it off (24 Dec 2026)
    const { hands, caches } = withReel();
    await keepReel(ID, hands);
    const had = ['caches', 'window'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    let come;
    const line = new Promise((done) => { come = done; });
    try {
      await onPage(`<body><div id="watch" data-watch="${ID}"></div><button id="watch-keep"><span class="on">${KEEP_WORDS}</span><span>Take it off</span></button><p id="watch-keep-says"></p></body>`,
        { address: `/r/${ID}`, answer: async (path, body, init) => { await line; return hands.get(path, init); } }, async ({ $, document }) => {
          set('caches', caches); set('window', globalThis);
          Object.assign(navigator, { userAgent: '', serviceWorker: { ready: Promise.resolve() } });
          startKept();
          const says = () => [$('watch-keep').children.find((one) => one.classList.contains('on')).textContent, $('watch-keep-says').textContent];
          document.getElementById('watch').dispatchEvent(new Event('reelready'));
          await settle();
          assert.deepEqual(says(), ['Take it off', KEPT_HERE_SAYS]);
          $('watch-keep').dispatchEvent(new Event('click'));
          await settle();
          assert.deepEqual(says(), [KEEP_WORDS, 'Taken off this computer.']);
          come();   // and only now does the fresh copy come
          await settle();
          assert.deepEqual([says(), await isKept(ID, hands)], [[KEEP_WORDS, 'Taken off this computer.'], false]);
        });
    } finally {
      for (const [name, was] of had) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('is let go of, with the words that said it was saved, where nobody asked for it and it turns out to be on no list', async () => {
    const { hands, caches } = withReel();
    const had = ['caches', 'window'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      for (const byHand of [false, true]) {
        await onPage(`<body><div id="watch" data-watch="${ID}"></div><button id="watch-keep"><span class="on">${KEEP_WORDS}</span><span>Take it off</span></button><p id="watch-keep-says"></p></body>`,
          { address: `/r/${ID}`, answer: (path, body, init) => hands.get(path, init) }, async ({ $, document }) => {
            set('caches', caches); set('window', globalThis);
            Object.assign(navigator, { userAgent: '', serviceWorker: { ready: Promise.resolve() } });
            document.documentElement.dataset.app = byHand ? 'off' : 'on';   // on the home screen every reel is kept without asking
            startKept();
            const watch = document.getElementById('watch');
            watch.dispatchEvent(new Event('reelready'));
            await settle();
            if (byHand) $('watch-keep').dispatchEvent(new Event('click'));
            await settle();
            assert.deepEqual([$('watch-keep-says').textContent, await isKept(ID, hands)], [KEPT_HERE_SAYS, true]);
            watch.dataset.away = '';
            watch.dispatchEvent(new Event('reelaway'));   // Claude's word, seconds later (watch.js)
            await settle();
            assert.deepEqual([$('watch-keep-says').textContent, await isKept(ID, hands)], [byHand ? KEPT_HERE_SAYS : '', byHand]);
          });
      }
    } finally {
      for (const [name, was] of had) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  // a reader of the code, 25 Dec 2026: in a private window it was there, and every press said Pixel Reel could not be reached
  it('is not offered where this browser can keep nothing, or has nothing to open it with', async () => {
    const had = ['caches', 'window'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    const never = { open: async () => { throw Object.assign(new Error('The operation is insecure.'), { name: 'SecurityError' }); } }, worker = { ready: Promise.resolve() };
    try {
      for (const [has, stores] of [[undefined, withReel().caches], [worker, never], [worker, withReel().caches]]) {
        await onPage(`<body><div id="watch" data-watch="${ID}"></div><button id="watch-keep" data-coming><span class="on">${KEEP_WORDS}</span><span>Take it off</span></button><p id="watch-keep-says"></p></body>`,
          { address: `/r/${ID}`, answer: () => ({}) }, async ({ $, document }) => {
            set('caches', stores); set('window', globalThis);
            Object.assign(navigator, { userAgent: '', serviceWorker: has });
            startKept();
            document.getElementById('watch').dispatchEvent(new Event('reelready'));
            await settle();
            assert.deepEqual([Boolean($('watch-keep').hidden), 'coming' in $('watch-keep').dataset], [has !== worker || stores === never, false]);
          });
      }
    } finally {
      for (const [name, was] of had) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  // somebody's own trouble is on no list till they say so. One saved by hand while it was still an ordinary reel to the page stood on the page for no internet by its name
  it('is shown by name on the page for no internet, unless it is a reel that is on no list', async () => {
    const scenes = ['one', 'two'].map((say) => ({ title: say, caption: say, say, picture: { type: 'big', text: 'TEA' } })), service = reelOnService(ID)[`/r/${ID}/play.json`];
    const { hands, caches } = withReel({ [`/r/${ID}/play.json`]: { ...service, body: JSON.stringify({ ...JSON.parse(service.body), reel: { format: 'pixelreel/1', title: 'Your gas bill', scenes } }) } });
    const had = ['caches', 'window', 'IntersectionObserver', 'ResizeObserver'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    await keepReel(ID, hands);
    try {
      for (const away of [false, true]) {
        await onPage('<body><section id="kept" hidden><ul data-kept></ul></section></body>', { address: '/offline', answer: () => ({}) }, async ({ $, document }) => {
          set('caches', caches); set('window', globalThis); for (const name of ['IntersectionObserver', 'ResizeObserver']) set(name, class { observe() {} unobserve() {} disconnect() {} });
          Object.assign(navigator, { userAgent: '', onLine: false, serviceWorker: { ready: Promise.resolve() } });
          if (away) localStorage.setItem(AWAY, JSON.stringify([{ id: ID, key: 'k1' }]));
          startKept();
          await settle();
          assert.deepEqual([Boolean($('kept').hidden), document.querySelector('ul').children.length, await isKept(ID, hands)], [away, away ? 0 : 1, true]);
        });
      }
    } finally {
      for (const [name, was] of had) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('keeps one width as it changes from Save to Take it off: both are in it, the one not said unseen', () => {
    // "Remove it from this computer" was wider than "Keep it on this computer", and pushed Make another reel to a row
    // of its own, moving everything under it 45 pixels where the column is narrow (round 75, Jo)
    const kept = readFileSync(root('site/js/kept.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(kept, /keepIt\.textContent = KEEP_WORDS;\n {2}takeIt\.textContent = 'Take it off';/);
    assert.match(kept, /const show = \(\) => \{ keepIt\.classList\.toggle\('on', !kept\); takeIt\.classList\.toggle\('on', kept\); \};/);
    assert.match(kept, /if \(button\.children\.length !== 2\) \{/, 'a page kept from before has them made');
    assert.doesNotMatch(kept, /button\.textContent =/, 'never its words wholesale, which would take both away');
    assert.match(css, /\n\.btn\.btn-two \{ display: inline-grid; place-items: center; \}\n\.btn-two > span \{ grid-area: 1 \/ 1; \}\n\.btn-two > span:not\(\.on\) \{ visibility: hidden; \}/);
  });

  it('is the only thing on its page that is called kept: the small print says only who can watch', () => {
    const page = sitePage('reel', ORIGIN, { values: { reelid: ID, reeltitle: 'Tea' } });
    assert.match(page, /<p class="watch-kept" id="watch-kept" hidden>Only people with this link can watch\.<\/p>/);
    assert.doesNotMatch(page, /It is kept until|It is deleted on/, 'or the same word would mean a copy on the phone and the reel at the service');
  });

  it('is offered on the page for when there is no internet, in a part of it out of sight until there is one to show', () => {
    const offline = sitePage('offline', ORIGIN);
    assert.match(offline, /<section class="section night cinema" id="kept" aria-labelledby="yours-title" hidden>/);
    assert.match(offline, /<ul class="posters" data-kept><\/ul>/);
  });

  it('is a button away on that page, from under Try again, once there is one to show', () => {
    // round P14 on a phone: under the test card, the reels kept were more than a screen down on a phone, with nothing at the top to say so
    const offline = sitePage('offline', ORIGIN);
    assert.match(offline, /Try again<\/a>\s*(?:<!--[^>]*-->\s*)?<a class="btn btn-paper btn-big" href="#kept" data-to-kept hidden>Your kept reels<\/a>/);
    const kept = readFileSync(root('site/js/kept.js'), 'utf8');
    assert.match(kept, /list\.closest\('section'\)\.hidden = false;\n.*\n {2}for \(const way of document\.querySelectorAll\(`a\[data-to-kept\]\[href="#\$\{list\.closest\('section'\)\.id\}"\]`\)\) way\.hidden = false;/,
      'shown with the reels it leads to, and only then');
  });

  it('is said to be on a phone, an iPad, a tablet or a computer, whichever it is', () => {
    assert.equal(deviceName({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1' }), 'phone');
    assert.equal(deviceName({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 }), 'iPad');
    assert.equal(deviceName({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Safari/604.1' }), 'iPad');
    assert.equal(deviceName({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/131.0.0.0 Mobile Safari/537.36' }), 'phone');
    assert.equal(deviceName({ userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X710) Chrome/131.0.0.0 Safari/537.36' }), 'tablet');
    assert.equal(deviceName({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36' }), 'computer');
    assert.equal(deviceName(), 'computer');
  });
});

describe('Your reels, each with its picture', () => {
  // just enough of a page to build a poster in
  const page = () => ({
    createElement: (tagName) => ({ tagName, dataset: {}, attributes: {}, children: [], heard: {}, append(...more) { this.children.push(...more); }, setAttribute(name, value) { this.attributes[name] = value; }, addEventListener(type, run) { this.heard[type] = run; } })
  });

  // overnight round 2: a poster has a Play in its foot, and its page had another to press. Pressed, it now says so to the
  // reel's page (watch.js), which plays it as it comes where the browser lets a sound start
  it('notes that it was pressed to play its reel, but not when the press opens another tab', () => {
    const was = [globalThis.document, globalThis.sessionStorage], kept = new Map();
    globalThis.document = page();
    globalThis.sessionStorage = { setItem: (k, v) => kept.set(k, v) };
    try {
      const poster = reelPoster('abcdefghijklmnopqrstuv', 'Tea, for Mum', 'Made by you', '');
      for (const other of [{ button: 1 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }]) poster.heard.click({ button: 0, ...other });
      assert.equal(kept.size, 0);
      poster.heard.click({ button: 0 });
      assert.equal(JSON.parse(kept.get('pixelreel-play')).id, 'abcdefghijklmnopqrstuv');
      delete globalThis.sessionStorage;
      assert.doesNotThrow(() => poster.heard.click({ button: 0 }), 'a browser that keeps nothing still follows the link');
    } finally {
      [globalThis.document, globalThis.sessionStorage] = was;
      if (was[1] === undefined) delete globalThis.sessionStorage;
    }
  });

  it('is a poster like the examples\' and the kept reels\', drawn once the reel is had, a link to its page', () => {
    const was = globalThis.document;
    globalThis.document = page();
    try {
      const poster = reelPoster('abcdefghijklmnopqrstuv', 'Tea, for Mum', 'Yours', 'Kept until 5 January');
      assert.deepEqual([poster.tagName, poster.className, poster.href], ['a', 'poster', '/r/abcdefghijklmnopqrstuv']);
      const [shot, title, meta] = poster.children;
      assert.deepEqual([shot.tagName, shot.className, shot.width, shot.height, shot.attributes['aria-hidden']], ['canvas', 'shot', 960, 540, 'true']);
      assert.deepEqual(shot.dataset, { scene: '2', hover: '' }, 'its second scene, the first after its title; not drawn (no data-reel) until the reel is had');
      assert.deepEqual([title.className, title.textContent], ['poster-title', 'Tea, for Mum']);
      assert.deepEqual(meta.children.map((one) => [one.className, one.textContent]), [['poster-kind', 'Yours'], ['poster-length', 'Kept until 5 January']]);
    } finally {
      globalThis.document = was;
    }
  });

  it('lists them as posters, one across on a phone, with what can be done under each, and asks the service once a visit how each one is', () => {
    const yours = sitePage('yours'), css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), mine = readFileSync(new URL('../site/js/mine.js', import.meta.url), 'utf8');
    assert.match(yours, /<ul class="posters mine-list" id="mine-list" aria-labelledby="mine-title"><\/ul>/);
    assert.match(css, /\n\.posters\.mine-list \{ grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, 17rem\), 1fr\)\);/);
    assert.match(css, /\n\.mine-reel \{ grid-row: span 2; grid-template-rows: subgrid; \}/, 'posters in a row as tall as each other, however tall what is under one of them grows');
    assert.match(mine, /reelPoster\(reel\.id, calledMine\(reel\), reel\.key \|\| reel\.made \? '' : whoseMine\(reel\), whenWords\(cameOf\(reel\)\)\)/);
    assert.match(mine, /item\.append\(poster, keys\);/);
    assert.match(mine, /keys\.replaceWith\(form\);/, 'renaming leaves the poster where it is');
    assert.match(mine, /const names = \(\) => learnNames\(storage, plays, \(\) => redraw\(\)\);/, 'the titles of reels left before they were named come from the same answer as their pictures');
    // a reel with nothing to draw yet has Reelie, and the sign its own page has
    assert.match(mine, /play\.state === 'gone' \? 'THIS REEL HAS GONE' : play\.state === 'failed' \? 'NO REEL THIS TIME'\s*: play\.state === 'ready' \? CANNOT_PLAY\.sign : MAKING\.includes\(play\.state\) \? waitingFor\(play\)\.sign : null;/, 'and one made that the player cannot read, as its page');
    assert.match(mine, /\nconst MAKING = \['writing', 'queued', 'recording'\];\n/);
  });
});

describe('something shared to Pixel Reel from a phone', () => {
  /** What a phone sends to /share: the words it has, and a file if one was shared. */
  const sharing = (fields, ...files) => {
    const form = new FormData();
    for (const [name, value] of Object.entries(fields)) form.set(name, value);
    for (const file of files) form.append('file', file);
    return new Request(`${ORIGIN}/share`, { method: 'POST', body: form });
  };

  it('is put by on the phone, and the page with the make-one box brought up', async () => {
    const { caches, asked, ask } = worker();
    const res = await ask('/share', { request: sharing({ title: 'Council tax', text: 'Worth a read https://example.org/council-tax', url: '' }) });
    assert.deepEqual([res.status, res.headers.get('location')], [303, `${ORIGIN}/?shared#make`]);
    assert.deepEqual(caches.paths(SHARED), ['/shared/words']);
    assert.deepEqual(asked, [], 'nothing of it is sent to the service');
    assert.deepEqual(await takeShared({ store: caches }), { words: 'Worth a read https://example.org/council-tax', file: null });
    assert.equal(await takeShared({ store: caches }), null, 'and it is handed over once');
  });

  it('brings a file with it: a letter as a PDF, or a photo of one', async () => {
    const { caches, ask } = worker();
    await ask('/share', { request: sharing({ title: 'Scan' }, new File(['%PDF-1.7 a letter'], 'my pension letter.pdf', { type: 'application/pdf' })) });
    assert.deepEqual(caches.paths(SHARED).sort(), ['/shared/file', '/shared/words']);
    const { words, file } = await takeShared({ store: caches });
    assert.deepEqual([words, file.name, file.type, await file.text()], ['', 'my pension letter.pdf', 'application/pdf', '%PDF-1.7 a letter'], 'what the phone calls it is nothing they said');
    // and what was written with it, which was thrown away until 24 Dec 2026; a link alone is where the picture came from
    for (const [said, kept] of [[{ title: 'IMG_2041', text: 'What does this mean for my mum?' }, 'What does this mean for my mum?'], [{ text: 'https://example.org/a-page' }, ''], [{ text: 'Is this right? https://example.org/a-page' }, 'Is this right? https://example.org/a-page'], [{ text: '???' }, '']]) {
      await ask('/share', { request: sharing(said, new File(['%PDF-1.7'], 'a.pdf', { type: 'application/pdf' })) });
      assert.equal((await takeShared({ store: caches })).words, kept, said.text);
    }
  });

  // both sides of a letter, picked in the phone's photos and shared at once: the second was dropped without a word until 24 Dec 2026
  it('brings every photo shared together, as the pages of one letter, and names those there is no room for', async () => {
    const { caches, ask } = worker(), photo = (n) => new File([`page ${n}`], `page ${n}.jpg`, { type: 'image/jpeg' });
    await ask('/share', { request: sharing({}, ...[1, 2, 3, 4, 5].map(photo)) });
    const { file, more, left } = await takeShared({ store: caches });
    assert.deepEqual([file, ...more].map((one) => one.name), ['page 1.jpg', 'page 2.jpg', 'page 3.jpg', 'page 4.jpg'], 'in the order they came');
    assert.equal(await more[2].text(), 'page 4');
    assert.deepEqual(left, ['page 5.jpg']);
    assert.deepEqual(caches.paths(SHARED), [], 'and handed over once');
    // one shared after them leaves none of theirs behind it
    await ask('/share', { request: sharing({}, ...[1, 2, 3].map(photo)) });
    await ask('/share', { request: sharing({}, photo(9)) });
    assert.deepEqual(caches.paths(SHARED).sort(), ['/shared/file', '/shared/words']);
    const alone = await takeShared({ store: caches });
    assert.deepEqual([alone.file.name, alone.more, alone.left], ['page 9.jpg', undefined, undefined]);
  });

  it('keeps only the newest thing shared', async () => {
    const { caches, ask } = worker();
    await ask('/share', { request: sharing({ text: 'first' }, new File(['one'], 'one.txt', { type: 'text/plain' })) });
    await ask('/share', { request: sharing({ text: 'second' }) });
    assert.deepEqual(await takeShared({ store: caches }), { words: 'second', file: null });
  });

  it('still goes to the make-one box if it cannot be put by', async () => {
    const { caches, ask } = worker();
    caches.open = async () => { throw new Error('no room'); };
    const res = await ask('/share', { request: sharing({ text: 'tea' }) });
    assert.deepEqual([res.status, res.headers.get('location')], [303, `${ORIGIN}/#make`]);
  });

  it("is the only thing being sent that the worker takes, and only at the site's own /share", () => {
    const { ask } = worker();
    assert.equal(ask('/try', { method: 'POST' }), null);
    assert.equal(ask('/mcp', { method: 'POST' }), null);
    assert.equal(ask('https://elsewhere.example/share', { method: 'POST' }), null);
    assert.equal(ask('/share', { method: 'PUT' }), null);
  });

  it('survives a newer version of the worker', async () => {
    const { caches, tell, ask } = worker();
    await ask('/share', { request: sharing({ text: 'tea' }) });
    await tell('activate');
    assert.deepEqual(await takeShared({ store: caches }), { words: 'tea', file: null });
  });

  it('goes in the box as its link, if it has one, or else as its words', () => {
    assert.equal(sharedWords({ title: 'Council tax', text: '', url: 'https://example.org/council-tax' }), 'https://example.org/council-tax');
    // as a browser gives it: the link as the words, or its title and its link together
    for (const text of ['https://example.org/council-tax', 'Council tax https://example.org/council-tax', 'Council  tax\nhttps://example.org/council-tax']) assert.equal(sharedWords({ title: 'Council tax', text }), 'https://example.org/council-tax');
    // with anything more it is all handed over, however short: a letter lost its words to the address at its foot (24 Dec 2026)
    for (const text of ['Worth a read: https://example.org/council-tax. Honest', 'Mr Hill: fracture clinic, Tue 4 Feb, 9:30am. To change it go to https://example.org/x1', 'Dear Mr Hill,\nYour operation is on 4 February.\nOur privacy notice is at https://example.org/privacy.', 'Two of them: https://example.org/a https://example.org/b']) assert.equal(sharedWords({ title: 'Council tax', text }), text);
    assert.equal(sharedWords({ text: 'Your operation is on 4 February.', url: 'https://example.org/privacy' }), 'Your operation is on 4 February.\nhttps://example.org/privacy', 'a link given beside a message');
    // Wikipedia's own bracket is the link's
    const planet = 'https://en.wikipedia.org/wiki/Mercury_(planet)';
    for (const shared of [{ url: planet }, { text: planet }, { title: 'Mercury', text: `Mercury ${planet}` }]) assert.equal(sharedWords(shared), planet);
    assert.equal(sharedWords({ title: 'A note', text: '  why is the sky blue  ' }), 'why is the sky blue');
    assert.equal(sharedWords({ title: 'How a mortgage works' }), 'How a mortgage works');
    assert.equal(sharedWords({}), '');
    assert.equal(sharedWords(), '');
  });

  it('is told to a phone as something Pixel Reel takes: a link or words everywhere, a file only where it can make a reel of one', () => {
    const plain = appManifest().share_target, withFiles = appManifest({ files: true }).share_target;
    assert.deepEqual([plain.action, plain.method, plain.enctype], ['/share', 'POST', 'multipart/form-data']);
    assert.deepEqual(plain.params, { title: 'title', text: 'text', url: 'url' }, 'or a phone would offer Pixel Reel for a photo it cannot take');
    assert.deepEqual(withFiles.params.files.map((taken) => taken.name), ['file'], 'the name the worker looks for');
    assert.ok(withFiles.params.files[0].accept.includes('application/pdf') && withFiles.params.files[0].accept.includes('image/*'));
    assert.ok(withFiles.params.files[0].accept.includes('application/vnd.openxmlformats-officedocument.wordprocessingml.document') && withFiles.params.files[0].accept.includes('.docx'), 'and a Word document');
  });

  it('is handed to the box on the home page, once it is woken', () => {
    const main = readFileSync(root('site/js/main.js'), 'utf8');
    assert.match(main, /wake\(startShared, wake\(startMaking\)\);/, 'the notes must be listening first');
    assert.match(sitePage('home', ORIGIN), /<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" data-first hidden>/);
  });
});

describe('what a phone is told about Pixel Reel', () => {
  const told = appManifest();

  it('says it opens on a screen of its own, from the top of the site', () => {
    assert.equal(told.display, 'standalone');
    assert.deepEqual([told.id, told.start_url, told.scope], ['/', '/', '/']);
    assert.equal(told.name, 'Pixel Reel');
    assert.ok(told.short_name.length <= 12, 'a home screen has room for about twelve letters under an icon');
    // "Look for Reelie on your home screen", and the name under the icon is Pixel Reel (25 Dec 2026)
    const done = [...readFileSync(root('site/js/app.js'), 'utf8').matchAll(/'Done\. Look for (.+?) (?:among your apps|on your home screen)\.'/g)].map(([, name]) => name);
    assert.deepEqual(done, [told.short_name, told.short_name]);
  });

  it('has icons the site serves, one of each size cut to survive a round or a square mask', () => {
    for (const purpose of ['any', 'maskable']) {
      assert.deepEqual(told.icons.filter((icon) => icon.purpose === purpose).map((icon) => icon.sizes), ['192x192', '512x512'], purpose);
    }
    for (const icon of told.icons) {
      const file = staticFile(icon.src);
      assert.ok(file, `${icon.src} is there to be served`);
      // a PNG says how big it is in its first few bytes
      assert.equal(`${file.bytes.readUInt32BE(16)}x${file.bytes.readUInt32BE(20)}`, icon.sizes, icon.src);
    }
  });

  it('offers, when its icon is pressed and held, only places that exist', () => {
    const home = sitePage('home', ORIGIN);
    assert.ok(told.shortcuts.length >= 2);
    for (const { url, name } of told.shortcuts) {
      const [path, part] = url.split('#');
      assert.ok(path in SITE_PAGES, `${name} leads to ${url}`);
      if (part) assert.match(home, new RegExp(`id="${part}"`), `${name} leads to ${url}`);
    }
  });

  it('is pointed at by every page, which also says what an iPhone should call it', () => {
    const page = sitePage('privacy', ORIGIN);
    assert.match(page, /<link rel="manifest" href="\/site\/art\/site\.webmanifest">/);
    assert.match(page, /<meta name="apple-mobile-web-app-title" content="Pixel Reel">/);
    assert.match(page, /<link rel="apple-touch-icon" href="\/site\/art\/touch-icon\.png">/);
  });

  it('serves the service worker from the top of the site, so that it may look after all of it', () => {
    const served = staticFile('/sw.js');
    assert.ok(served);
    assert.equal(served.type, 'text/javascript; charset=utf-8');
    assert.equal(served.bytes.toString('utf8'), bareJs(readFileSync(root('site/js/sw.js'), 'utf8')), 'without its notes, as every script is sent');
    assert.match(readFileSync(root('site/js/app.js'), 'utf8'), /serviceWorker\.register\('\/sw\.js'\)/);
  });
});

describe('adding Pixel Reel to a phone', () => {
  const app = sitePage('app', ORIGIN), offline = sitePage('offline', ORIGIN, { listed: true });

  it('knows an iPhone, an iPad that says it is a Mac, an Android phone and a computer', () => {
    assert.equal(deviceOf({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' }), 'iphone');
    assert.equal(deviceOf({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 }), 'iphone');
    assert.equal(deviceOf({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', platform: 'MacIntel', maxTouchPoints: 0 }), 'computer');
    assert.equal(deviceOf({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' }), 'android');
    assert.equal(deviceOf({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', platform: 'Win32' }), 'computer');
    assert.equal(deviceOf(), 'computer');
  });

  it('has one big button on an Android phone, whose browser does it, and leads to the presses where it will not', () => {
    // what each device is shown first is test/pocket.test.js's
    assert.match(app, /<div class="pocket-android">\s*<a class="btn btn-gold btn-big" href="#how" data-install>Add Pixel Reel to your phone<\/a>/);
    assert.match(app, /<section class="section section-tint" id="how"/);
    assert.match(app, /<p class="said" role="status" data-install-says><\/p>/, 'somewhere to say it is done');
  });

  it('offers a reel of itself, as every part of the site does', () => {
    assert.match(app, /<button class="btn btn-reel" type="button" data-reel="site-phone">Make a pixel reel about this<\/button>/);
  });

  it('lets someone on a computer copy its address, to send to their phone', () => {
    assert.match(app, /<button class="pocket-try" type="button" data-send="Add Pixel Reel to your phone" data-says="#app-sent">Or copy the link<\/button>/);
    assert.match(app, /<p class="said" id="app-sent" role="status"><\/p>/);
  });

  it('can be reached from the foot of every page, but on the home screen, where it is there already', () => {
    for (const name of ['home', 'claude', 'privacy', 'not-found']) assert.match(sitePage(name, ORIGIN), /<a href="\/app" data-not-app>Add to your phone<\/a>/, name);
  });

  it('finds the pages a page leads to, for keeping, and nothing else', () => {
    assert.deepEqual(pagesAmong(['/', '/claude', '/#make', '/claude#top', 'https://reels.example/press', '/watch/volcano', 'https://github.com/x', '/r/abc/video.mp4', 'mailto:a@b.c', '#how', 'http://['], ORIGIN),
      ['/', '/claude', '/press', '/watch/volcano']);
  });

  it('keeps the page for when there is no internet away from search engines, even once the site is listed', () => {
    assert.match(offline, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(sitePage('app', ORIGIN, { listed: true }), /<meta name="robots" content="index, follow">/);
    assert.ok(!sitemapXml(ORIGIN).includes('/offline'));
    assert.ok(sitemapXml(ORIGIN).includes(`${ORIGIN}/app<`));
    assert.match(robotsTxt(ORIGIN, true), /Sitemap:/);
  });

  it('offers a way to try again, and a way home, on that page', () => {
    assert.match(offline, /<a class="btn btn-gold btn-big" href="">Try again<\/a>/);
    assert.match(offline, /<a class="btn btn-paper btn-big" href="\/">Back to the start<\/a>/);
    assert.match(offline, /<body class="page-offline">/, 'which app.js looks for, to try again by itself when the internet comes back');
  });

  it('brings up the page that was asked for once there is internet again, and never while its cartoon is playing', async () => {
    mock.timers.enable({ apis: ['setInterval'] });
    try {
      const settle = () => new Promise((done) => setImmediate(done));
      /** The page on a device: `net` is whether anything answers, `open` whether the cartoon is playing. */
      const page = (path = '/examples') => {
        const heard = {}, all = { net: false, asked: 0, loads: 0, makes: 0, seen: true, heard, theatre: { open: false, addEventListener: (name, run) => { heard[name] = run; } } };
        startBack({ path, theatre: all.theatre, reload: () => { all.loads += 1; }, on: (name, run) => { heard[name] = run; }, looking: () => all.seen, ask: async () => { all.asked += 1; if (!all.net) throw new TypeError('Failed to fetch'); return { ok: true }; }, toMake: () => { all.makes += 1; } });
        return all;
      };
      // a phone on its own wifi is told nothing: the box at home came back, and the page finds out by asking
      const home = page();
      mock.timers.tick(BACK_MS); await settle();
      assert.deepEqual([home.asked, home.loads], [1, 0]);
      home.seen = false; mock.timers.tick(BACK_MS); await settle();
      assert.equal(home.asked, 1, 'nothing is asked by a page nobody is looking at');
      Object.assign(home, { seen: true, net: true }); mock.timers.tick(BACK_MS); await settle();
      assert.equal(home.loads, 1);
      // on a train, the phone says so itself, and the cartoon is let finish
      const train = page();
      Object.assign(train, { net: true }); train.theatre.open = true;
      train.heard.online(); await settle();
      assert.equal(train.loads, 0);
      train.theatre.open = false; train.heard.close();
      assert.equal(train.loads, 1);
      // a box plugged in again has its wifi before its internet, and the device says it is online: a page that came up again there would be
      // this one, and stop the cartoon somebody had just begun
      const box = page();
      box.heard.online(); await settle();
      box.theatre.open = true; box.theatre.open = false; box.heard.close();
      assert.deepEqual([box.asked, box.loads], [1, 0]);
      box.net = true; mock.timers.tick(BACK_MS); await settle();
      assert.equal(box.loads, 1, 'and it goes on asking');
      const still = page();
      still.heard.close();
      assert.equal(still.loads, 0, 'closed with no internet yet, it stays');
      assert.deepEqual(page('/offline').heard, {}, 'the page at its own address is nobody\'s lost page');
      // shown in place of the front page, Make a reel leads to this very address: pressed, it changed the end of it and nothing else
      const press = (href, more = {}) => ({ target: { closest: () => (href ? { getAttribute: () => href } : null) }, button: 0, preventDefault() { this.stopped = true; }, ...more });
      const front = page('/'), make = press('/#make'), others = [press('/examples'), press(null), press('/#make', { ctrlKey: true })];
      for (const one of [make, ...others]) front.heard.click(one);
      assert.deepEqual([front.makes, make.stopped, others.some(({ stopped }) => stopped)], [1, true, false]);
      assert.equal(page('/how').heard.click, undefined, 'from any other page it is a link to another page');
    } finally {
      mock.timers.reset();
    }
  });

  it('asks only for what answers by itself, for no longer than it need, and waits for no script that is not kept with it', () => {
    const app = readFileSync(root('site/js/app.js'), 'utf8');
    assert.match(app, /ask: \(\) => fetch\('\/health', \{ cache: 'no-store', signal: AbortSignal\.timeout\?\.\(BACK_WAIT_MS\) \}\)/);
    assert.ok(BACK_WAIT_MS < BACK_MS);
    // scripts run in the order they are named: on wifi whose line was down, Reelie and the picture waited for the note button's
    for (const [, file] of offline.matchAll(/<script[^>]* src="([^"]+)"/g)) assert.match(file, /^\/v\/|^\/site\//, file);
  });

  it('has a new folder for that cartoon whenever a word of it changes', () => {
    // whoever has it keeps it for good, voice and all: under its old name they would go on being told the old words beside the new page
    const { scenes } = JSON.parse(readFileSync(root('reels/site-offline/reel.json'), 'utf8')), said = scenes.map(({ title, caption, say }) => [title, caption, say]);
    assert.equal(createHash('sha256').update(JSON.stringify(said)).digest('hex').slice(0, 12), '29a555d2c1f7', 'its words changed: put it in a folder of a new name (reels/site-offline-2), and name that in sw.js, offline.html and site.mjs');
  });

  it('has a cartoon there to watch, whose words and pictures are kept with the page, and which needs nothing from anywhere', () => {
    assert.match(offline, /<button class="poster" type="button" data-reel="site-offline" data-kicker="No internet needed" aria-label="[^"]+">/);
    assert.match(offline, /<link rel="preload" as="fetch" crossorigin href="\/reels\/site-offline\/reel\.json">/, 'named by the page, so the service worker keeps it as it does all the page names');
    const reel = JSON.parse(readFileSync(root('reels/site-offline/reel.json'), 'utf8'));
    assert.doesNotMatch(JSON.stringify(reel), /https?:/);
    assert.ok(existsSync(root('reels/site-offline/audio/manifest.json')), 'recorded');
    // and says its three things in writing too, for whoever has not got a minute
    assert.equal([.../<ol class="offline-try">([\s\S]*?)<\/ol>/.exec(offline)[1].matchAll(/<li>/g)].length, reel.scenes.filter(({ title }) => /^\d\. /.test(title)).length);
  });

  it('names every script its aerial needs, so that all are kept on the device with it', () => {
    for (const path of siteModules('/site/js/aerial.js')) assert.ok(offline.includes(`${path}"`), path);
  });

  it('has an aerial on top of its picture that finds what else is on, and hides nothing from whoever leaves it be', () => {
    const start = Number(/class="aerial-dial" type="range" min="0" max="100" step="1" value="(\d+)"/.exec(offline)[1]);
    assert.deepEqual(tunedTo(start), { i: 0, signal: 1 }, 'where it starts, the page\'s own cartoon is as clear as can be');
    for (const [i, { spot, says }] of CHANNELS.entries()) {
      assert.deepEqual(tunedTo(spot), { i, signal: 1 });
      if (i) assert.match(says, /^[A-Z].{5,40}\.$/);
      if (i) assert.equal(tunedTo((spot + CHANNELS[i - 1].spot) / 2).signal < 0.5, true, 'there is fuzz between one and the next');
    }
    // the drawings are the bank's own
    const bank = readdirSync(root('bank/pictures')).flatMap((file) => readFileSync(root(`bank/pictures/${file}`), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)));
    for (const [name, { rows, colours }] of Object.entries(DRAWINGS)) {
      const own = bank.find((one) => one.name === name);
      assert.deepEqual({ rows, colours }, { rows: own.rows, colours: own.colours }, name);
    }
    const scenes = scenesOn();
    assert.equal(scenes.length, CHANNELS.length - 1);
    for (const scene of scenes) { const g = fakeContext(); scene.draw(6, createKit(g), scene); assert.ok(g.rects.length > 100); }
  });

  it('puts fuzz over the picture only where the aerial has lost it, and never changes it all at once', () => {
    const cells = (t, signal) => { const all = new Set(); fuzzOver({ rect: (colour, x, y) => all.add(`${colour} ${x} ${y}`) }, t, signal); return all; };
    assert.equal(cells(1, 1).size, 0);
    const [now, next] = [cells(1, 0), cells(1.12, 0)];
    assert.equal(now.size, 80 * 45);
    assert.ok([...next].filter((one) => !now.has(one)).length < now.size / 3, 'it shimmers and does not flash');
    assert.ok(cells(1, 0.6).size < now.size * 0.6);
  });
});
