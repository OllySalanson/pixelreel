// The live site is asked once a run for each file a browser may keep for a year (its scripts, styles, letters and pictures), however many first visits a script makes: with a
// route on it a browser keeps nothing, and one opening of a page is about 105 files. Pages, play.json, recordings and all that may change are asked for afresh. Only ever the live site.
const once = new Map(), asks = { live: 0, again: 0 };
process.on('exit', () => { if (asks.live) console.log(`live was asked for ${asks.live} files, and ${asks.again} more came from the first time`); });
async function onceFrom(route) {
  const url = route.request().url();
  if (route.request().method() !== 'GET') return route.fallback();
  if (!once.has(url)) once.set(url, (async () => { const res = await route.fetch(), headers = res.headers(); asks.live++; return res.status() === 200 && /immutable/.test(headers['cache-control'] ?? '') ? { status: 200, headers: Object.fromEntries(Object.entries(headers).filter(([k]) => !/^(content-encoding|content-length|transfer-encoding)$/i.test(k))), body: await res.body() } : null; })().catch(() => null));
  else asks.again++;
  const kept = await once.get(url);
  if (!kept) { once.delete(url); return route.fallback().catch(() => {}); }
  return route.fulfill(kept).catch(() => {});
}
/** `browser`, whose first visits share those files. */
export function keeps(browser) {
  if (browser.keepsOnce) return browser;
  browser.keepsOnce = true;
  const fresh = browser.newContext.bind(browser);
  browser.newContext = async (...given) => {
    const context = await fresh(...given), page = context.newPage.bind(context); let set = false;
    context.newPage = async () => { if (!set) { set = true; await context.route((u) => u.hostname === 'pixelreel.pro' && /\.(?:js|css|woff2|png|webp|svg|ico)$/.test(u.pathname) && !/^\/(?:sw\.js|r\/)/.test(u.pathname), onceFrom); } return page(); };
    return context;
  };
  return browser;
}
