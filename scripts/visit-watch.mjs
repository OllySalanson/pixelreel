// A visit that watches one reel to its end on a phone (scripts/visit.mjs, --page=<the reel's address>): two stills of each scene,
// how long Play took, and what the page complained of.
/* global document */
import { chromium } from 'playwright';
import { keeps } from './once.mjs';

const [address, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const browser = keeps(await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }));
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
const page = await context.newPage();
page.on('pageerror', (fault) => console.log(`FAULT ${fault.message.slice(0, 200)}`));
await page.goto(address, { waitUntil: 'load', timeout: 45_000 });
await page.screenshot({ path: `${out}/0-before.png` });
await wait(3500);
await page.screenshot({ path: `${out}/0-settled.png` });   // what somebody deciding whether to press Play sees
const pressed = Date.now();
await page.locator('.reel-play:not([disabled])').first().click({ timeout: 30_000 });
let last = '', scene = 0, still = 0;
for (const until = Date.now() + 75_000; Date.now() < until && still < 6;) {
  const now = await page.evaluate(() => document.querySelector('.reel-cap .reel-title')?.textContent ?? '');
  if (now && now !== last) {
    last = now;
    scene += 1;
    if (scene > 6) break;
    console.log(`scene ${scene} at ${((Date.now() - pressed) / 1000).toFixed(1)} s: ${now}`);
    still = 0;
  }
  // most of a scene's things are there by its middle, and all of them by its end
  if (scene) { await wait(1500); await page.locator('canvas').first().screenshot({ path: `${out}/${scene}-${still += 1}.png` }).catch(() => {}); } else await wait(100);
}
await page.screenshot({ path: `${out}/9-after.png`, fullPage: true });
await browser.close();
