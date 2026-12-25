// A visit (scripts/visit.mjs, --page=<a reel>): an ordinary reel opens on no number to ring, on a phone and a laptop, whoever opens it.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [address, out] = process.argv.slice(2), browser = await chromium.launch(), sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)); mkdirSync(out, { recursive: true });
await Promise.all([['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['laptop', { viewport: { width: 1280, height: 800 } }]].map(async ([name, size]) => {
  const context = await browser.newContext({ ...size, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.route(/google-analytics|googletagmanager/, (x) => x.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); await page.goto(address, { timeout: 60000 }); let most = 0, said = ''; for (let i = 0; i < 40; i++) { const rings = await page.locator('main a[href^="tel:"]:visible').count(); if (rings > most) { most = rings; said = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 200); } await sleep(400); }
  const play = await page.evaluate(async () => (await (await fetch(`${location.pathname}/play.json`)).json())); await page.screenshot({ path: `${out}/zoo-${name}.png` }); console.log(`ZOO ${most === 0 && play.state === 'ready' && !play.moment ? 'right' : 'WRONG'} ${name}: numbers to ring ${most} over 16 seconds, the service says "${play.moment}", ${play.state}, "${play.title}" ${said}`); await context.close();
}));
await browser.close();
