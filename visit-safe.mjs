// The safe on How it works, on a phone, in the biggest letters and on a laptop.
/* global document, innerWidth */
import { chromium } from 'playwright';
import { keeps } from './scripts/once.mjs';

const [address, out] = process.argv.slice(2), chrome = await chromium.launch(); keeps(chrome);
await Promise.all([[390, 664, '100%'], [320, 640, '150%'], [1366, 650, '100%']].map(async ([width, height, size]) => {
  const context = await chrome.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); await page.goto(`${new URL(address).origin}/how`, { waitUntil: 'load' });
  await page.evaluate((one) => { document.documentElement.style.fontSize = one; }, size); await page.waitForTimeout(700);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.getElementById('sees-title').closest('section').scrollIntoView({ behavior: 'instant' }); }); await page.waitForTimeout(900);
  console.log(width, JSON.stringify(await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, Math.round(document.getElementById('sees-title').getBoundingClientRect().top)])));
  await page.screenshot({ path: `${out}/safe-${width}.png` }); await context.close();
}));
await chrome.close();
