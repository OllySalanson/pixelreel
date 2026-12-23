// A visit that only looks: does a reel's page jump as it opens on a laptop, and is the box beside the reel, live.
/* global document, innerHeight, getComputedStyle, requestAnimationFrame, performance, PerformanceObserver */
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const browser = await chromium.launch();
for (const slow of [false, true]) for (const [width, height] of [[1366, 650], [1366, 657], [1280, 665], [1280, 720], [1440, 789], [1536, 730], [1920, 950]]) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => {
    localStorage.setItem('pixelreel-count', 'off');
    const seen = globalThis.seen = [];
    let last = '';
    const look = () => {
      const root = document.documentElement, box = document.querySelector('#mynotes-title'), reel = document.querySelector('#watch .reel-screen');
      if (box && reel) {
        const b = box.getBoundingClientRect(), r = reel.getBoundingClientRect();
        const now = JSON.stringify({ short: 'short' in root.dataset, rem: getComputedStyle(root).fontSize, place: root.dataset.place ?? null, box: Math.round(b.top), beside: b.left > r.right - 5, reel: Math.round(r.width) });
        if (now !== last) seen.push(`${Math.round(performance.now())}ms ${last = now}`);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
    globalThis.moved = 0;
    new PerformanceObserver((list) => { for (const one of list.getEntries()) if (!one.hadRecentInput) globalThis.moved += one.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  const page = await context.newPage();
  if (slow) {
    const line = await context.newCDPSession(page);
    await line.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
  }
  await page.goto(`${site}/r/G8a0ZQ94uCg6uGhiqAwxiw`);
  await page.waitForTimeout(3500);
  console.log(`NOTE ${width}x${height}${slow ? ' slow line' : ''} moved ${await page.evaluate(() => globalThis.moved.toFixed(3))}`);
  for (const line of await page.evaluate(() => globalThis.seen)) console.log('NOTE   ', line);
  if (!slow) await page.screenshot({ path: `${out}/opens-${width}x${height}.png` });
  await context.close();
}
await browser.close();
