// The front page with its line about money said whole: what is on the first screen, against the page before it. A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, was, now] = process.argv.slice(2), wait = (ms) => new Promise((done) => { setTimeout(done, ms); }); mkdirSync(out, { recursive: true });
const { webkit, chromium, devices } = engines, open = { webkit: await webkit.launch(), chromium: await chromium.launch() };
const sizes = { 'iphone13-safari': ['webkit', devices['iPhone 13']], 'iphoneSE-safari': ['webkit', devices['iPhone SE']], 'phone-390': ['chromium', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }], 'phone-320': ['chromium', { viewport: { width: 320, height: 640 }, deviceScaleFactor: 2 }], 'phone-390-big': ['chromium', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, '3'], 'tablet-820': ['chromium', { viewport: { width: 820, height: 1180 } }], 'laptop-1366': ['chromium', { viewport: { width: 1366, height: 650 } }], 'laptop-1366-big': ['chromium', { viewport: { width: 1366, height: 650 } }, '3'], 'screen-1920': ['chromium', { viewport: { width: 1920, height: 1080 } }] };
await Promise.all(Object.entries(sizes).flatMap(([size, [engine, given, big]]) => [['was', was], ['now', now]].map(async ([which, port]) => {
  const context = await open[engine].newContext({ ...given, bypassCSP: true, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage();
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, big);
  for (let tries = 0; ; tries++) try { await page.goto(`http://localhost:${port}/`); break; } catch (err) { if (tries > 3) throw err; await wait(700); }
  await page.waitForSelector('[data-costs]'); await wait(1800);
  const said = await page.evaluate(() => { const line = document.querySelector('[data-costs]').parentElement, key = [...document.querySelectorAll('main form button, main button')].find((one) => /^(Watch the answer|Make it)/.test(one.innerText.trim())), try1 = [...document.querySelectorAll('main *')].find((one) => one.children.length === 0 && /^Try one/.test(one.textContent.trim())), end = (e) => (e ? Math.round(e.getBoundingClientRect().bottom) : '?'); return `"${line.innerText.replace(/\s+/g, ' ')}" ${Math.round(line.getBoundingClientRect().height)} high | the key ends ${end(key)}, the line ${end(line)}, Try one ${end(try1)} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; });
  await page.screenshot({ path: `${out}/${size}-${which}.png` }); console.log(`${size} ${which}: ${said}`);
  if (which === 'now' && size === 'phone-390') { await page.goto(`http://localhost:${port}/account/google/back?${new URLSearchParams({ email: 'ten@example.org', checked: 'on', back: '/you' })}`); await page.waitForSelector('[data-settled]'); await wait(500); console.log(`the free account says: ${(await page.locator('#you-band-title').locator('xpath=..').innerText()).replace(/\s+/g, ' ')}`); await page.screenshot({ path: `${out}/account.png` }); }
  await context.close();
})));
for (const one of Object.values(open)) await one.close();
