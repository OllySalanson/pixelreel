// the flamingo's page as it is on main, for a before picture
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch();
for (const [w, h] of [[1280, 800], [390, 844]]) for (const [name, path] of [['flamingo', '/watch/why-do-flamingos-stand-on-one-leg'], ['terms', '/terms'], ['yours', '/yours']]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage(); await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await p.goto(path, { waitUntil: 'load' }); await p.evaluate(() => document.querySelector('#who')?.nextElementSibling?.remove()); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/${name}-${w}.jpg`, type: 'jpeg', quality: 75 }); await x.close();
}
console.log('BEFOREFIRST done'); await c.close(); process.exit(0);
