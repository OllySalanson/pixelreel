// One page of this branch at a phone's width and a laptop's: its stills, and scripts/site-fit.js on it. LOOK is "path|selector".
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2);
const looks = JSON.parse(readFileSync(new URL('./look.json', import.meta.url), 'utf8'));
const fit = readFileSync('scripts/site-fit.js', 'utf8').replace(/^\/\/.*\n/gm, '').trim().replace(/;$/, '');
const browser = await chromium.launch();
await Promise.all(looks.flatMap(({ path, at, name }) => [['laptop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844, }]].map(async ([kind, viewport]) => {
  const context = await browser.newContext({ viewport, deviceScaleFactor: kind === 'phone' ? 2 : 1, ...(kind === 'phone' ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage();
  await page.goto(`${site}${path}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/${name}-${kind}-top.png` });
  const part = page.locator(at).first();
  if (await part.isVisible()) {
    await part.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}-${kind}.png` });
  } else console.log(name, kind, at, 'is not shown');
  const said = await page.evaluate(fit).catch((err) => `could not be checked: ${err.message}`);
  console.log(name, kind, 'site-fit:', JSON.stringify(said));
  await context.close();
})));
await browser.close();
