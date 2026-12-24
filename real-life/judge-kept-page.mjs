// Pressing Back: does the browser still hold the page as it was, or must it be loaded afresh? A real Chrome with its own memory of pages on (the test tool turns it off).
// Where it is not kept, Chrome itself says why. Every page, looked at only; and the picture bank again and again, for its place.
process.env.KIT_BRAKE_MS = '420000';
import { chromium, sleep } from './kit.mjs';
const site = 'https://pixelreel.pro', PAGES = ['/', '/how', '/plans', '/claude', '/bank', '/privacy', '/terms', '/press', '/app', '/yours', '/credits', '/watch/offside-rule', '/you'];
const b = await chromium.launch({ channel: process.env.CHROME ?? 'chromium', headless: true, ignoreDefaultArgs: ['--disable-back-forward-cache'], args: ['--enable-features=BackForwardCache'] });
console.log(`[kept] ${b.version()}`);
const one = async (path) => {
  const c = await b.newContext({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(), d = await c.newCDPSession(p), why = [];
  await c.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await d.send('Page.enable'); d.on('Page.backForwardCacheNotUsed', (e) => why.push(...e.notRestoredExplanations.map((x) => `${x.reason}${x.context ? ` (${x.context})` : ''} [${x.type}]`)));
  await p.goto(site + path, { waitUntil: 'load' }); await sleep(2500);
  await p.evaluate(() => { window.__same = true; window.scrollTo({ top: Math.round((document.documentElement.scrollHeight - innerHeight) * 0.45), behavior: 'instant' }); }); await sleep(900);
  const y = await p.evaluate(() => Math.round(scrollY));
  await p.evaluate((x) => { const l = document.createElement('a'); l.href = x; document.body.append(l); l.click(); }, path === '/terms' ? '/privacy' : '/terms'); await p.waitForURL(/terms|privacy/, { timeout: 15000 }); await sleep(1500);
  await p.evaluate(() => history.back()); await sleep(3500);
  const z = await p.evaluate(() => ({ same: Boolean(window.__same), y: Math.round(scrollY), at: location.pathname })).catch((e) => ({ same: null, y: e.message.slice(0, 60) }));
  console.log(`[kept] ${path}: ${z.same ? 'the very page, kept' : 'LOADED AFRESH'}; left at ${y}, back at ${z.y}${why.length ? `; Chrome says: ${[...new Set(why)].join(', ')}` : ''}`);
  await c.close();
};
for (const x of PAGES) await one(x).catch((e) => console.log(`[kept] ${x}: ${e.message.slice(0, 200)}`));
await b.close(); process.exit(0);
