// The safe on How it works, on a phone, in the biggest letters and on a laptop.
/* global document, innerWidth */
import { chromium } from 'playwright';
import { keeps } from './scripts/once.mjs';

const [address, out] = process.argv.slice(2), chrome = await chromium.launch(); keeps(chrome);
await Promise.all([[390, 664, '100%'], [320, 640, '200%'], [1366, 650, '100%']].map(async ([width, height, size]) => {
  const context = await chrome.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); await page.goto(`${new URL(address).origin}/how`, { waitUntil: 'load' });
  await page.evaluate((one) => { document.documentElement.style.fontSize = one; }, size); await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('sees-title').closest('section').scrollIntoView()); await page.waitForTimeout(300);
  console.log(width, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await page.screenshot({ path: `${out}/safe-${width}.png` }); await context.close();
}));
await chrome.close();
