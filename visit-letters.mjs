// The tax code page on a phone: the whole of it, and some lines pressed; at every width; and on paper.
/* global document, innerWidth */
import { chromium, devices, webkit } from 'playwright';
import { keeps } from './scripts/once.mjs';

const [address, out] = process.argv.slice(2), site = new URL(address).origin, tax = '/watch/why-has-my-tax-code-gone-down';
const [chrome, safari] = await Promise.all([chromium.launch(), webkit.launch()]); keeps(chrome);
const look = async (path, width, work, browser = chrome, how = { viewport: { width, height: 664 } }) => {
  const context = await browser.newContext({ ...how, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (fault) => console.log('FAULT', width, fault.message));
  await page.goto(site + path, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
  await work(page); await context.close();
};
const press = async (page, n, name) => {
  await page.locator(`#also-${n} > summary`).click(); await page.evaluate((id) => document.getElementById(id).scrollIntoView(), `also-${n}`); await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/press-${name}.png` }); await page.locator(`#also-${n} > summary`).click();
};
await Promise.all([
  look(tax, 390, async (page) => {
    await page.screenshot({ path: `${out}/whole.png`, fullPage: true });
    for (const [n, name] of [[1, 'real'], [2, 'howmuch'], [9, 'income'], [10, 'stop'], [12, 'K'], [13, 'N'], [15, 'M1'], [16, 'savings']]) await press(page, n, name);
  }),
  look(tax, 1280, async (page) => { await page.pdf({ path: `${out}/paper.pdf`, format: 'A4' }); await page.locator('.besides').screenshot({ path: `${out}/laptop.png` }); }),
  look(`${tax}#also-12`, 'iphone', async (page) => { console.log('iphone', JSON.stringify(await page.evaluate(() => [document.getElementById('also-12').open, Math.round(document.getElementById('also-12').getBoundingClientRect().top)]))); await page.screenshot({ path: `${out}/iphone.png` }); }, safari, devices['iPhone 13']),
  ...[320, 820, 1366, 1920].map((width) => look(tax, width, async (page) => { console.log(width, JSON.stringify(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight]))); await page.locator('.besides').screenshot({ path: `${out}/list-${width}.png` }); }))
]);
await Promise.all([chrome.close(), safari.close()]);
