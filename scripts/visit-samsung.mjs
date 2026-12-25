// Add to your phone on a Samsung phone's own browser and from inside Facebook; and the shredder's heading at every setting on small laptops
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`SAM ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 900)}`), FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const c = await chromium.launch();
const open = async (w, h, userAgent, phone = true) => {
  const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, ...(userAgent ? { userAgent } : {}), ...(phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); return page;
};
const shot = (page, name, full) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 70, scale: 'css', fullPage: Boolean(full) });
const SAMSUNG = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36';
const page = await open(412, 800, SAMSUNG); await page.goto('/app', { waitUntil: 'load' }); await page.waitForTimeout(900); await shot(page, 'samsung-1');
await page.locator('[data-install]').first().click(); await page.waitForTimeout(900);
say('after the big button', await page.evaluate(() => [...document.querySelectorAll('.taps > li')].filter((li) => li.offsetHeight).map((li) => li.innerText.replace(/\s+/g, ' ')).join(' | '))); await shot(page, 'samsung-2');
await page.locator('.home-gap .home-app').click(); await page.waitForTimeout(700);
for (let i = 0; i < 4; i++) { const next = page.locator('.fone .is-next'); say(`drawn phone ${i + 1}`, `${await page.locator('.fone-says').innerText()} | key at ${JSON.stringify(await next.boundingBox())}`); await page.locator('.fone').screenshot({ path: `${out}/drawn-${i + 1}.jpg`, type: 'jpeg', quality: 70 }); await next.click(); await page.waitForTimeout(500); }
say('drawn phone, done', await page.locator('.fone-says').innerText()); await shot(page, 'samsung-3', true);
for (const [name, ua, w] of [['facebook-iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS]', 320], ['facebook-android', 'Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/147.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/540.0.0.0;]', 360]]) {
  const p = await open(w, 700, ua); await p.goto('/app', { waitUntil: 'load' }); await p.waitForTimeout(700); await shot(p, name); say(`${name} fits`, await p.evaluate(FIT));
}
for (const w of [780, 861, 945, 1024, 1180, 1280]) { const p = await open(w, 760, null, false); await p.goto('/privacy', { waitUntil: 'load' }); await p.waitForTimeout(700); if (w === 1024 || w === 945) await shot(p, `privacy-${w}`); say(`privacy ${w}`, await p.evaluate(FIT)); }
const big = await open(1024, 760, null, false); await big.addInitScript(() => localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' }))); await big.goto('/privacy', { waitUntil: 'load' }); await big.waitForTimeout(900); await shot(big, 'privacy-1024-biggest');
for (const at of ['how', 'credits', 'press']) { const p = await open(1280, 800, null, false); await p.goto(`/${at}`, { waitUntil: 'load' }); await p.waitForTimeout(700); await shot(p, at, true); say(`${at} 1280`, await p.evaluate(FIT)); }
await c.close(); process.exit(0);
