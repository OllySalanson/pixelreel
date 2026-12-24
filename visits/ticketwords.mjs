// The way in as somebody buys, with its one line said three ways. A visit, never merged.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, browser = await chromium.launch(), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
for (const [name, words] of [['one', null], ['two', '10 new reels, £1 a month'], ['three', '10 new reels a month for £1 a month'], ['four', '£1 a month for 10 new reels a month']]) for (const [size, width, height] of [['390', 390, 844], ['320', 320, 568]]) {
  const context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage();
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await page.goto(`${site}/plans`); await wait(700); await page.click('[data-plan=small] [data-choose]'); await page.waitForSelector('dialog[open]'); await wait(300);
  if (words) await page.evaluate((said) => { document.querySelector('.account-ticket p').textContent = said; }, words);
  mkdirSync(`${out}/${name}-${size}`, { recursive: true }); await page.screenshot({ path: `${out}/${name}-${size}/page.png` }); console.log(`${name} ${size}: ${await page.innerText('.account-ticket')}`.replace(/\n/g, ' | ')); await context.close();
}
await browser.close();
