// A visit (scripts/visit.mjs): how soon the picture bank's first pictures are drawn, at a phone's width and a laptop's.
/* global document */
import { chromium } from 'playwright';

const [address, out] = process.argv.slice(2), browser = await chromium.launch();
for (const [size, width, height] of [['phone', 390, 844], ['laptop', 1280, 800]]) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto(address, { waitUntil: 'load', timeout: 45_000 });
  let gone = 0;
  for (const at of [0, 700, 1500, 3000, 6000]) {
    await page.waitForTimeout(at - gone); gone = at;
    await page.screenshot({ path: `${out}/${size}-${String(at).padStart(4, '0')}.png` });
  }
  console.log(`BANK ${size} scripts done ${await page.evaluate(() => document.readyState)}`);
  await context.close();
}
await browser.close();
