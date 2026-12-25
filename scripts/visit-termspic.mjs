// the terms whole, for their picture (the last line, who is bought from, is never in it)
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch();
for (const [w, h] of [[1280, 800], [390, 844]]) { const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage(); await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await p.goto('/terms', { waitUntil: 'load' }); await p.evaluate(() => document.querySelector('#who')?.nextElementSibling?.remove()); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/terms-${w}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); await x.close(); }
console.log('TERMSPIC done'); await c.close(); process.exit(0);
