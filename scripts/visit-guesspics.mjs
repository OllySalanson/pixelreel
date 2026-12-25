// The phone's first screen as it is built, at the sizes and the swipe the last ones were taken at, and after a press on one of the three
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), c = await chromium.launch();
for (const [w, h] of [[412, 780], [390, 664], [360, 640]]) {
  const context = await c.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await context.route(/google|doubleclick/, (r) => r.abort());
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), shot = (name) => page.screenshot({ path: `${out}/b-${w}x${h}${name}.jpg`, type: 'jpeg', quality: 70, scale: 'css' });
  await page.goto(site, { waitUntil: 'load' }); await wait(1800); await shot('');
  await page.evaluate(() => scrollBy(0, 250)); await wait(300); await shot('-down');
  await page.locator('.first-who').nth(1).click(); await wait(2600); await shot('-guessed');
  console.log(`GUESSPICS ${w}x${h} as it was: ${await page.evaluate(() => { document.querySelector('.first-guess').remove(); return Math.round(document.querySelector('.asked-cut > .today').getBoundingClientRect().top + scrollY); })}`);
  await context.close();
}
console.log('GUESSPICS done');
process.exit(0);
