// Three reels as a phone shows them: the page, Play, and a still at each of these seconds, with the size its words come out at.
/* global document, getComputedStyle, innerHeight */
import { chromium } from 'playwright';
const [address, out] = process.argv.slice(2), base = address.replace(/[^/]*$/, '');
const browser = await chromium.launch();
await Promise.all(['bitcoin', 'mould', 'ears'].map(async (reel) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage();
  await page.goto(`${base}${reel}.html`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/${reel}-00.png` });
  console.log(reel, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('canvas, button, [class*=caption], p, h1')].slice(0, 14).map((e) => { const b = e.getBoundingClientRect(); return [e.tagName, String(e.className).slice(0, 24), Math.round(b.width), Math.round(b.height), getComputedStyle(e).fontSize, (e.textContent ?? '').trim().slice(0, 24)]; }))));
  await page.locator('canvas').first().tap();
  let last = 0;
  for (const at of [1, 3, 5, 10, 17, 24]) { await page.waitForTimeout((at - last) * 1000); last = at; await page.screenshot({ path: `${out}/${reel}-${String(at).padStart(2, '0')}.png` }); }
  await context.close();
}));
await browser.close();
