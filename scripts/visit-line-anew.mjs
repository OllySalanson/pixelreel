// A line of a reel written anew, on a phone: what is under the picture once it is changed.
//   node scripts/visit.mjs scripts/visit-line-anew.mjs <folder> --stand
/* global document */
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
const page = await context.newPage();
page.on('pageerror', (fault) => console.log(`FAULT ${fault.message}`));
await page.goto(site);
const { id } = await page.evaluate(async () => {
  const got = await (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['first morning at the cafe, for new staff'] }) })).json();
  localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: got.id, title: got.title, key: got.key, made: Date.now(), seen: 0 }]));
  return got;
});
await page.waitForFunction(async (one) => (await (await fetch(`/r/${one}/play.json`)).json()).state === 'ready', id, { polling: 500, timeout: 60_000 });
await page.goto(`${site}/r/${id}`);
await page.waitForSelector('.reel-change-row', { state: 'attached' });
await page.tap('.reel-play');
await page.waitForTimeout(3500);
await page.tap('.reel-play');
await page.screenshot({ path: `${out}/first.png` });
await page.tap('.reel-change');
await page.fill('.line-box', 'Come in at the side door at half past six, not seven.');
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/typed.png` });
await page.tap('.line-go');
await page.waitForFunction(() => document.querySelector('.reel-change-says')?.textContent, undefined, { timeout: 30_000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/changed.png` });
console.log(`under the picture: ${await page.evaluate(() => document.querySelector('.reel-words > p.on').textContent)}`);
await browser.close();
