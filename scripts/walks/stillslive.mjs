// NO STILL OF /terms, EVER: it ends with the seller's own name and address, and what a visit brings back is public (25 Dec 2026).
// Every page of the live site at 390 and at 1280 wide, uncounted: a still of each (its first 2,400 pixels), whether it scrolls sideways, and anything its scripts threw. No reel is made.
import { browserOf, closeAll, sleep } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const root = 'https://pixelreel.pro', browser = await browserOf();
const pages = ['/', '/how', '/bank', '/examples', '/yours', '/claude', '/plans', '/you', '/app', '/press', '/privacy', '/watch/blue-sky', '/nothing-here'];
for (const [size, viewport] of [['phone', { width: 390, height: 844 }], ['laptop', { width: 1280, height: 800 }]]) for (const path of pages) {
  const context = await browser.newContext({ viewport, isMobile: size === 'phone', hasTouch: size === 'phone', deviceScaleFactor: 1, locale: 'en-GB', extraHTTPHeaders: { 'x-reel-count': 'off' } }), page = await context.newPage(), wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message.slice(0, 120))); await context.route(/google-analytics|googletagmanager/, (r) => r.abort()); await context.route('**/watch/*/voice', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));   // no line is ever read aloud for a walk
   await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  try {
    const res = await page.goto(root + path, { waitUntil: 'load', timeout: 40000 }); await sleep(1500);
    const { wide, tall, says } = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight, says: document.body.innerText.trim().length }));
    if (path !== '/terms') await page.screenshot({ path: `${out}/${size}${path.replaceAll('/', '-')}.jpg`, type: 'jpeg', quality: 42, fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: Math.min(tall, 2400) } });
    const ok = res.status() === (path === '/nothing-here' ? 404 : 200) && wide <= 0 && !wrong.length && says > 40; console.log(`STILL ${ok ? 'right' : 'WRONG'} ${size} ${path}: ${res.status()}, ${tall} tall, ${wide} too wide, ${says} letters${wrong.length ? `, threw ${wrong.join(' | ')}` : ''}`);
  } catch (e) { console.log(`STILL WRONG ${size} ${path} stopped: ${e.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
}
await closeAll(); process.exit(0);
