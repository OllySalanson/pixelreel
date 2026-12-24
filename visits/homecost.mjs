// The front page's line about money, as it is and in two other wordings: does it read as once, or each month? A visit, never merged.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const SIZES = { 390: [390, 844, 2], 320: [320, 640, 2], 1366: [1366, 650, 1], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1] };
const WAYS = { today: null, each: [', ', 'or 10 for £1 a month'], both: [', ', 'or 10 a month for £1'] };
const browser = await chromium.launch();
await Promise.all(Object.entries(SIZES).flatMap(([size, [width, height, scale, big]]) => Object.entries(WAYS).map(async ([way, words]) => {
  const context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage();
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, big);
  for (let tries = 0; ; tries++) try { await page.goto(`${site}/`); break; } catch (err) { if (tries > 2) throw err; await wait(600); }
  await page.waitForSelector('[data-costs]'); await wait(1500);
  const said = await page.evaluate((words) => { const at = document.querySelector('[data-costs]'); if (words) at.replaceChildren(words[0], Object.assign(document.createElement('span'), { className: 'whole', textContent: words[1] })); const line = at.parentElement, r = line.getBoundingClientRect(); return `"${line.innerText.replace(/\s+/g, ' ')}" ${Math.round(r.height)} high, ends ${Math.round(r.bottom)} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; }, words);
  const dir = `${out}/${way}-${size}`; mkdirSync(dir, { recursive: true }); await wait(300); await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ scale, words: [] })); console.log(`${way} ${size}: ${said}`); await context.close();
})));
await browser.close();
