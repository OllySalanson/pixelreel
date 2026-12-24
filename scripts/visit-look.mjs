// A visit that only looks (scripts/visit.mjs): stills of one page at a phone's width and a
// laptop's, the first screen and the whole of it, and what the page complained of.
/* global document */
import { chromium } from 'playwright';
import { keeps } from './once.mjs';

const [address, out] = process.argv.slice(2);
const browser = keeps(await chromium.launch());
for (const [name, look] of Object.entries({
  'phone-390': { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'laptop-1366': { viewport: { width: 1366, height: 650 } }
})) {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`${name}: ${fault.message}`));
  page.on('console', (said) => said.type() === 'error' && console.log(`${name}: ${said.text()}`));
  await page.goto(address, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${out}/${name}-first.png` });
  await page.screenshot({ path: `${out}/${name}-whole.png`, fullPage: true });
  console.log(`${name}: ${await page.title()}, ${await page.evaluate(() => document.documentElement.scrollHeight)} high`);
  await context.close();
}
await browser.close();
