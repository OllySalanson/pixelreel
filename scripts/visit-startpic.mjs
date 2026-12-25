// the signed-in front page's four ways to begin, at rest and as they move; and that a press still only asks in the box
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`STARTPIC ${what}: ${JSON.stringify(o)}`);
const first = await c.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site }), f = await first.newPage();
await f.goto('/account/google?back=%2F'); await f.locator('input[name="email"]').fill('sam@example.org'); await f.locator('button', { hasText: 'Continue' }).click(); await f.waitForLoadState('load'); await f.waitForTimeout(1500);
const state = await first.storageState(); await first.close();
for (const [w, h, big, still] of [[320, 640], [320, 640, true], [390, 844], [820, 1180], [1280, 800], [1280, 800, true], [1366, 650], [1920, 1080], [1280, 800, false, true]]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', storageState: state, reducedMotion: still ? 'reduce' : 'no-preference' }), p = await x.newPage(); p.on('pageerror', (e) => say('PAGE ERROR', e.message)); await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  if (big) await x.addInitScript(() => localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' })));
  await p.goto('/', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2600);
  const name = `${w}${big ? '-big' : ''}${still ? '-still' : ''}`;
  say(name, await p.evaluate(() => ({ off: document.documentElement.scrollWidth - innerWidth, cards: [...document.querySelectorAll('.front-start .starter')].map((one) => { const r = one.getBoundingClientRect(), s = one.querySelector('span'); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), s.scrollWidth > s.clientWidth + 1 ? 'CUT' : 'fits']; }) })));
  await p.screenshot({ path: `${out}/start-${name}-1.jpg`, type: 'jpeg', quality: 66, fullPage: w < 900 && !big }); await p.waitForTimeout(1900); await p.screenshot({ path: `${out}/start-${name}-2.jpg`, type: 'jpeg', quality: 66 });
  if (w === 1280 && !big && !still) { await p.locator('.front-start .starter').nth(1).click(); await p.waitForTimeout(400); say('pressed Homework', await p.evaluate(() => ({ asks: document.querySelector('#mynotes-box').placeholder, on: document.activeElement.id, value: document.querySelector('#mynotes-box').value, at: location.pathname }))); }
  await x.close();
}
await c.close(); process.exit(0);
