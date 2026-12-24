// In one of Playwright's older boxes (visit-old-prices.sh): the prices as an iPhone of that age draws them, and the press on Get 40.
/* global document, window, innerWidth, innerHeight */
import { createRequire } from 'node:module';
import { iphoneLacks, takeAway } from './iphone-lacks.mjs';

const need = createRequire('/work/visit.mjs'), { webkit, devices } = need('playwright');
const [site, out] = process.argv.slice(2), browser = await webkit.launch(), v = browser.version(), gone = iphoneLacks(need('@mdn/browser-compat-data'), v);
for (const [name, width, height] of [['iphone7', 375, 667], ['iphone13', 390, 844], ['small', 320, 568]]) {
  const context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width, height } });
  await context.addInitScript(takeAway, gone); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(v, name, 'page error', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log(v, name, 'console', m.text().slice(0, 200)); });
  try {
    await page.goto(`${site}/plans`, { waitUntil: 'load' }); await page.waitForTimeout(4000); await page.screenshot({ path: `${out}/${name}-1.png` });
    console.log(v, name, JSON.stringify(await page.evaluate(() => ({ drawn: 'drawn' in (document.getElementById('sofa')?.dataset ?? {}), slides: document.documentElement.scrollWidth - innerWidth, keys: [...document.querySelectorAll('.seat .btn')].filter((b) => b.offsetWidth).map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)].join(' '); }), tall: innerHeight }))));
    if (name === 'small') continue;
    await page.evaluate(() => document.querySelector('[data-plan="small"] [data-choose]').click()); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/${name}-2-in.png` });
    await page.goto(`${site}/account/google/back?email=${name}${v.replace(/\W/g, '')}@example.org&checked=on&back=/plans`, { waitUntil: 'load' }); await page.waitForTimeout(3000); await page.screenshot({ path: `${out}/${name}-3-pay.png` });
  } catch (e) { console.log(v, name, 'BROKE', e.message.split('\n')[0]); }
  await context.close();
}
await browser.close(); process.exit(0);
