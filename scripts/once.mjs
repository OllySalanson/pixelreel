// For a visit that opens page after page in new browsers (scripts/visit.mjs): `const browser = keeps(await chromium.launch());`
// Every new browser starts empty, and one opening of the front page is about 105 files, so a visit to every page asked the site
// for thousands, and visits were most of all it answered (24 Dec 2026). With this, a file that a browser may keep for good (its
// address says which version it is) is asked for once a visit: the first browser to want it fetches it as it always would, and
// later ones are handed that copy. Pages, reels, recordings and all else that may change are asked for each time.
//
// The site's service worker (site/js/sw.js) fetches a whole page's files over again as it is put in, past anything a page is handed. The
// first browser of a visit has it, as a visitor's does, and the later ones go without.
//
// Not for a visit about how fast the site is, or about having no internet: a file from here comes at once, and always.
const WAIT_MS = 10_000;
const PACKED = ['content-encoding', 'content-length', 'transfer-encoding'];   // how it was packed to be sent: what is kept is unpacked

/** In a page, before anything of its own runs: a service worker it asks for never comes. */
function noWorker() {
  if (navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => { /* never */ });
}

/** `browser`, whose new contexts share the files that never change. Give it before any is made; a second time does nothing more. */
export function keeps(browser, { out = (line) => console.log(line) } = {}) {
  if (browser.keepsOnce) return browser;
  browser.keepsOnce = true;
  const kept = new Map(), fresh = browser.newContext.bind(browser), shut = browser.close.bind(browser);   // address: what came, or null, as a promise
  let first = 0, again = 0, opened = 0;

  const hand = async (route) => {
    const asked = route.request(), url = asked.url();
    if (asked.method() !== 'GET') return route.continue();
    // one being fetched by another browser is waited for, though never for long: that browser may have been shut half way
    const coming = kept.get(url), had = coming && await Promise.race([coming.came, new Promise((ok) => { setTimeout(ok, WAIT_MS).unref(); })]);
    if (had) { again += 1; return route.fulfill(had); }
    let say;
    kept.set(url, { came: new Promise((ok) => { say = ok; }), say });
    return route.continue();
  };
  const take = async (res) => {
    const waiting = kept.get(res.url());
    if (!waiting || waiting.heard || res.request().method() !== 'GET') return;   // heard: a copy handed on, which says it has come as well
    waiting.heard = true;
    const headers = Object.fromEntries(Object.entries(res.headers()).filter(([name]) => !PACKED.includes(name.toLowerCase())));
    const forGood = res.status() === 200 && /\bimmutable\b/.test(headers['cache-control'] ?? '');
    const body = forGood ? await res.body().catch(() => null) : null;
    if (body) first += 1;
    waiting.say(body && { status: 200, headers, body });
  };

  browser.newContext = async (...given) => {
    const context = await fresh(...given);
    opened += 1;
    if (opened > 1) await context.addInitScript(noWorker);
    await context.route((url) => /^\/(?:v|site)\//.test(url.pathname), (route) => hand(route).catch(() => { /* its page has gone */ }));
    context.on('response', (res) => take(res).catch(() => { /* and so has this one's */ }));
    context.on('requestfailed', (asked) => kept.get(asked.url())?.say(null));
    return context;
  };
  browser.close = async (...given) => {
    if (first) out(`Asked once for ${first} files that never change, and handed them on ${again} times.`);
    return shut(...given);
  };
  return browser;
}
