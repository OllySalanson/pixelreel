// Every page of the front lot, by the site's own two checkers: what does not fit at any of the 27 settings of Easier reading, and what does not do what it should when pressed
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`FIT ${what}: ${String(o).split('\n').slice(0, 14).join(' // ').slice(0, 1500)}`);
const FIT = readFileSync(new URL('../scripts/site-fit.js', import.meta.url), 'utf8'), PRESS = readFileSync(new URL('../scripts/site-press.js', import.meta.url), 'utf8');
const open = async (browser, w, h) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, ...(w < 700 ? { hasTouch: true, isMobile: true } : {}) });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => say(`page error ${w}`, e.message)); return page;
};
const [c, s] = await Promise.all([chromium.launch(), webkit.launch()]);
const PAGES = { home: '/' };
const jobs = [];
for (const [name, at] of Object.entries(PAGES)) {
  for (const [w, h] of [[320, 640], [390, 844], [820, 1180], [1280, 800], [1366, 650], [1024, 768], [844, 390]]) jobs.push([c, 'chrome', name, at, w, h]);
  jobs.push([s, 'safari', name, at, 390, 844]);
}
const one = async ([browser, engine, name, at, w, h]) => {
  const what = `${name} ${engine} ${w}`; let page;
  try {
    page = await open(browser, w, h); await page.goto(at, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    const fits = await Promise.race([page.evaluate(FIT), new Promise((ok) => { setTimeout(() => ok('TOO LONG: over 150 seconds'), 150000); })]); say(what, fits);
    if (!String(fits).startsWith('All well')) await page.screenshot({ path: `${out}/${what.replace(/ /g, '-')}.jpg`, type: 'jpeg', quality: 45, scale: 'css' });
    if (engine === 'chrome' && (w === 390 || w === 1280)) { await page.goto(at, { waitUntil: 'load' }); await page.waitForTimeout(1200); say(`PRESSED ${what}`, await Promise.race([page.evaluate(PRESS), new Promise((ok) => { setTimeout(() => ok('TOO LONG: over 90 seconds'), 90000); })])); }
  } catch (e) { say(what, `STOPPED ${e.message.slice(0, 240)}`); } finally { await page?.context().close(); }
};
await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await one(job); }));
await Promise.all([c.close(), s.close()]); process.exit(0);
