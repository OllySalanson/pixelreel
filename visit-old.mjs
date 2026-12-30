// The tax code page as it is on the live site, for a side by side.
/* global document */
import { chromium } from 'playwright';
import { keeps } from './scripts/once.mjs';
const [address, out] = process.argv.slice(2), browser = keeps(await chromium.launch());
for (const [width, height] of [[390, 664], [1366, 650]]) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto(`${new URL(address).origin}/watch/why-has-my-tax-code-gone-down`, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/old-${width}-whole.png`, fullPage: true });
  console.log(width, await page.evaluate(() => document.documentElement.scrollHeight));
}
await browser.close();
