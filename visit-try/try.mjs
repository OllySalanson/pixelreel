import { chromium, devices } from 'playwright'; import { mkdirSync, writeFileSync } from 'node:fs';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(); mkdirSync(`${out}/phone`, { recursive: true });
for (const [name, how] of [['phone', { ...devices['Pixel 7'], recordVideo: { dir: out } }], ['laptop', { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 }]]) {
  const c = await browser.newContext({ ...how, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await c.newPage(); await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  for (const at of ['/', '/account', '/plans', '/how']) { await page.goto(site + at); await page.waitForTimeout(800); for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 500); await page.screenshot({ path: `${out}/${name === 'phone' ? 'phone/' : ''}${name}${at.replace('/', '-')}-${i}.png` }); } }
  await c.close();
}
writeFileSync(`${out}/numbers.txt`, 'one 1\ntwo 2\n'); await browser.close();
