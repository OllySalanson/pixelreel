// Proves the machine: the three browsers open the site, a kept reel plays, films come back.
import { chromium, devices, firefox, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
await Promise.all(Object.entries({
  chromium: [chromium, devices['Pixel 7']], webkit: [webkit, devices['iPhone 15']], firefox: [firefox, { viewport: { width: 1366, height: 650 } }]
}).map(async ([name, [kind, look]]) => {
  const browser = await kind.launch();
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London', recordVideo: { dir: `${out}/${name}` } });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`${name}: ${fault.message}`));
  const from = Date.now();
  await page.goto(site);
  console.log(`${name}: "${await page.title()}" in ${Date.now() - from} ms`);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/${name}-first.png` });
  await browser.close();
}));
