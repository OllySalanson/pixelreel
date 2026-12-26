// The three ways to have the film on the first screen, photographed as they turn.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch();
const sizes = { phone: [390, 844], real: [390, 664], se: [375, 553], small: [320, 568], tablet: [820, 1180], laptop: [1440, 900], short: [1366, 650], lap1280: [1280, 800], wide: [1920, 1080] };
for (const way of ['1', '2', '3']) await Promise.all(Object.entries(sizes).map(async ([n, [width, height]]) => {
  const c = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site });
  await c.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const p = await c.newPage(); p.on('pageerror', (e) => console.log(way, n, 'fault', e.message));
  await p.goto(`/?way=${way}`, { waitUntil: 'load' });
  await p.waitForSelector('.ff[data-on]', { timeout: 15000 }).catch(() => console.log(way, n, 'never on'));
  let i = 0; for (const ms of ['phone', 'laptop'].includes(n) ? [400, 500, 600, 1500, 4000] : [4500]) { await p.waitForTimeout(ms); await p.screenshot({ path: `${out}/w${way}-${n}-${i++}.jpg`, quality: 70, type: 'jpeg' }); }
  await c.close();
}));
await browser.close();
