// The tax code page on a phone: the whole of it, and each line that holds several, opened. And on paper.
/* global document */
import { chromium } from 'playwright';
import { keeps } from './scripts/once.mjs';

const [address, out] = process.argv.slice(2), site = new URL(address).origin, browser = keeps(await chromium.launch());
const look = async (path, width, work) => {
  const context = await browser.newContext({ viewport: { width, height: 664 }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (fault) => console.log('FAULT', fault.message));
  await page.goto(site + path, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
  await work(page); await context.close();
};
const press = async (page, id, name) => {
  await page.locator(`#${id} > summary`).click(); await page.evaluate((one) => document.getElementById(one).scrollIntoView(), id); await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/${name}.png` });
};
const tax = '/watch/why-has-my-tax-code-gone-down';
await Promise.all([
  look(tax, 390, async (page) => {
    await page.screenshot({ path: `${out}/whole.png`, fullPage: true });
    await press(page, 'also-5', 'press-winter'); await press(page, 'also-5-3', 'press-winter-stop');
    await press(page, 'also-6', 'press-codes'); await press(page, 'also-6-1', 'press-codes-K');
    await press(page, 'also-7', 'press-savings');
  }),
  look(tax, 1280, async (page) => { await page.pdf({ path: `${out}/paper.pdf`, format: 'A4' }); await page.locator('.besides').screenshot({ path: `${out}/laptop.png` }); }),
  look('/watch/why-no-cold-weather-payment', 320, async (page) => { await page.locator('.besides').screenshot({ path: `${out}/cold-320.png` }); })
]);
await browser.close();
