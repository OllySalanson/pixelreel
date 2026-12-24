// A visit (scripts/visit.mjs) for two doubts. How long after the page opens does somebody who has just paid see what they paid and have
// (the service's answers stood in for, on this browser only)? And does http://www. land right in a Firefox that has been nowhere yet?
import { chromium, firefox } from 'playwright';
/* global document */

const [site, out] = process.argv.slice(2), base = site.replace(/\/$/, '');
const until = Date.now() + 30 * 24 * 60 * 60_000, plan = { name: 'Small', price: '£3', taken: '£3', state: 'on', until, reels: 40, left: 40 };
const ACCOUNT = { signedIn: true, email: 'jo@example.org', via: 'google', plan: 'small', called: 'Small', emails: { used: true, news: false }, left: 40, most: 40, period: 'paid', back: until };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, LAPTOP = { viewport: { width: 1280, height: 800 } };

const browser = await chromium.launch();
for (const [size, look, times] of [['phone', PHONE, 10], ['laptop', LAPTOP, 4]]) {
  for (let i = 1; i <= times; i++) {
    const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-account', 'in'); });
    const page = await context.newPage();
    page.on('pageerror', (fault) => console.log('PAID', size, i, 'FAULT', fault.message.slice(0, 160)));
    await page.route('**/account', (route) => (route.request().method() === 'GET' ? route.fulfill({ json: ACCOUNT }) : route.abort()));
    await page.route('**/account/reels', (route) => route.fulfill({ json: { reels: [] } }));
    await page.route('**/account/plans', (route) => route.fulfill({ json: { signedIn: true, plans: [], seller: { name: 'Pixel Reel', email: 'hello@pixelreel.pro' }, pay: plan } }));
    const from = Date.now();
    await page.goto(`${base}/#paid=yes`, { waitUntil: 'load', timeout: 45_000 });
    const loaded = Date.now() - from;
    const said = await page.waitForFunction(() => document.getElementById('just-paid-has')?.textContent, null, { timeout: 15_000, polling: 20 }).then((it) => it.jsonValue(), () => 'NEVER SAID');
    console.log('PAID', size, i, `loaded ${loaded} ms, said ${Date.now() - from} ms: ${said}`);
    if (i === 1) await page.screenshot({ path: `${out}/paid-${size}.png` });
    await context.close();
  }
}
await browser.close();
for (let i = 1; i <= 5; i++) {
  const fresh = await firefox.launch(), context = await fresh.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto('http://www.pixelreel.pro/', { waitUntil: 'load', timeout: 45_000 }).catch((err) => console.log('WWW', i, 'FAULT', err.message.slice(0, 120)));
  console.log('WWW', i, '->', page.url(), '|', await page.title());
  await fresh.close();
}
