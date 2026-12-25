// the comic under the Count's letter: its sums in figures under what is said
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`SHOWN ${what}: ${JSON.stringify(o).slice(0, 900)}`);
for (const [w, h, big] of [[320, 640, true], [390, 844], [820, 1180], [1280, 800], [1280, 800, true]]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage(); p.on('pageerror', (e) => say('PAGE ERROR', e.message)); await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await p.goto('/watch/dracula-letter', { waitUntil: 'load' }); if (big) await p.evaluate(() => { const d = document.documentElement.dataset; d.size = '3'; d.space = '3'; d.font = 'opendyslexic'; }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
  say(`${w}${big ? ' biggest' : ''}`, await p.evaluate(() => ({ off: document.documentElement.scrollWidth - innerWidth, squares: [...document.querySelectorAll('.strip > .step')].map((one) => [Math.round(one.getBoundingClientRect().height), ...[...one.querySelectorAll('p')].filter((q) => q.checkVisibility()).map((q) => q.textContent.slice(0, 60))]) })));
  await p.locator('#sheet-list').screenshot({ path: `${out}/shown-${w}${big ? '-big' : ''}.jpg`, type: 'jpeg', quality: 55 });
  if (w === 1280 && !big) { await p.evaluate(() => { document.documentElement.dataset.ring = ''; }); await p.waitForTimeout(200); say('who to ring open', await p.evaluate(() => ({ asks: document.querySelector('.strip-box .mynotes-title, .strip-yours')?.checkVisibility(), box: document.querySelector('.strip-box')?.checkVisibility() }))); }
  await x.close();
}
await c.close(); process.exit(0);
