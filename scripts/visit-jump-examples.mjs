// A visit that only looks: whether an example's page moves once drawn, on small laptops.
/* global document, requestAnimationFrame, innerHeight */
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
const browser = await chromium.launch();
const jobs = ['blue-sky', 'cup-of-tea', 'gas-meter', 'offside-rule', 'pension-letter', 'volcano'].flatMap((name) => [640, 646, 652, 660, 668, 690].map((height) => [name, height]));
const lines = {};
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let job; (job = jobs.shift());) {
    const [name, height] = job;
    const context = await browser.newContext({ viewport: { width: 1366, height }, locale: 'en-GB' });
    await context.addInitScript(() => {
      localStorage.setItem('pixelreel-count', 'off');
      const seen = globalThis.seen = [];
      const look = () => {
        const reel = document.querySelector('.watch .reel');
        if (reel && document.querySelector('.watch .reel-play')) {
          const now = `${'short' in document.documentElement.dataset ? 'words beside' : 'words under'} ${Math.round((reel.getBoundingClientRect().bottom + 8 - innerHeight) * 10) / 10}`;
          if (now !== seen.at(-1)) seen.push(now);
        }
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    const page = await context.newPage();
    await page.goto(`${site}/watch/${name}`);
    await page.waitForTimeout(1800);
    (lines[name] ??= []).push([height, (await page.evaluate(() => globalThis.seen)).join(' -> ')]);
    if (name === 'volcano' && height === 652) await page.screenshot({ path: `${out}/volcano-652.png` });
    await context.close();
  }
}));
for (const [name, seen] of Object.entries(lines)) note(`${name}:`, seen.sort((a, b) => a[0] - b[0]).map(([height, how]) => `${height}: ${how}`).join('  |  '));
await browser.close();
