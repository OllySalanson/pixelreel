// Bigger, wider and OpenDyslexic letters on the first screen: is the box's key on it, and is the film there.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), rest = (ms) => new Promise((ok) => setTimeout(ok, ms)), jobs = [];
for (const [w, h] of [[320, 568], [375, 553], [390, 664], [390, 844], [1280, 720]]) for (const set of [{}, { size: '2' }, { size: '3' }, { font: 'opendyslexic' }, { space: '3' }, { size: '3', space: '3' }]) jobs.push([w, h, set]);
let at = 0;
await Promise.all([1, 2, 3].map(async () => { while (at < jobs.length) {
  const [w, h, set] = jobs[at++], page = await browser.newPage({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await page.goto(site); await page.evaluate((set) => { for (const [k, v] of Object.entries(set)) document.documentElement.dataset[k] = v; }, set); await rest(3200);
  const f = await page.evaluate(() => { const k = document.querySelector('#mynotes-make').getBoundingClientRect(), ff = document.querySelector('.ff'); return { key: Math.round(k.bottom), film: ff.offsetWidth > 0, sideways: document.documentElement.scrollWidth - innerWidth }; });
  const name = Object.entries(set).map((e) => e.join('')).join('-') || 'plain'; console.log('chromium', `${w}x${h}`, name, `key ends ${f.key}${f.key > h ? ' BELOW' : ''}, film ${f.film}, sideways ${f.sideways}`);
  if (w === 390 || w === 375) await page.screenshot({ path: `${out}/big-${w}x${h}-${name}.png` }); await page.close();
} }));
await browser.close();
