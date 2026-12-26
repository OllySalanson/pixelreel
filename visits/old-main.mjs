// Today's first screen on an older iPhone, and on a laptop, to hold beside the new one.
import { createRequire } from 'node:module';
const [site, out, engine = 'chromium'] = process.argv.slice(2);
let play; try { play = await import('playwright'); } catch { play = createRequire('/work/visit.mjs')('playwright'); }
const browser = await (play[engine] ?? play.default[engine]).launch(), tag = process.env.TAG ?? engine, rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const [w, h] of [[375, 553], [390, 664], [390, 844], [1366, 600]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: engine === 'webkit' && w < 600, hasTouch: w < 600, locale: 'en-GB', timezoneId: 'Europe/London' });
  await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await page.goto(site); await rest(4500);
  await page.screenshot({ path: `${out}/${tag}-${w}x${h}.png` });
  console.log(tag, `${w}x${h}`, await page.evaluate(() => { const el = document.querySelector('#mynotes-box, .mynotes-box, #make textarea'), go = document.querySelector('.mynotes-make, #mynotes-make'), t = (one) => one ? [Math.round(one.getBoundingClientRect().top), Math.round(one.getBoundingClientRect().bottom)].join('-') : 'none'; return `box ${t(el)}, its key ${t(go)}, screen ${innerHeight}`; }));
  await page.close();
}
await browser.close();
