// The browser's own Back after paying, on phones in two engines, and the prices with no scripts.
import { chromium, webkit } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const out = process.argv[3], port = 8891, site = `http://localhost:${port}`, said = [], say = (...all) => { const line = all.join(' '); console.log(line); said.push(line); writeFileSync(`${out}/said.txt`, said.join('\n')); };
const stand = spawn(process.execPath, ['scripts/flow-stand.mjs', String(port)], { env: { ...process.env, PIXELREEL_FLOW_READY: '0', PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_REELS_PLAN_FREE: '3/month', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' } });
stand.stdout.on('data', () => {}); stand.stderr.on('data', (d) => console.log('stand:', String(d).slice(0, 300)));
for (let k = 0; k < 160; k++) { if (await fetch(`${site}/plans`).then((r) => r.ok, () => false)) break; await new Promise((ok) => { setTimeout(ok, 500); }); if (k === 159) say('the stand never opened'); }

for (const [name, engine, height] of [['phone', chromium, 844], ['short', chromium, 560], ['iphone', webkit, 664]]) {
  const browser = await engine.launch(), c = await browser.newContext({ viewport: { width: 390, height }, deviceScaleFactor: 1, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site }); await c.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const p = await c.newPage(), where = () => p.evaluate(() => JSON.stringify({ at: location.pathname, y: Math.round(scrollY), head: Math.round(document.querySelector('#plans-title')?.getBoundingClientRect().top ?? -1), bar: Math.round(document.querySelector('.top')?.getBoundingClientRect().bottom ?? -1), step: document.querySelector('#till-pay')?.hidden === false, says: document.querySelector('#plans-says')?.innerText, seats: [...document.querySelectorAll('.seat')].filter((s) => s.offsetWidth).map((s) => s.innerText.replace(/\s+/g, ' ')).join(' | ') }));
  try {
    await p.goto(`/account/google/back?email=${name}@example.org&checked=on&back=/plans`, { waitUntil: 'load' }); await p.waitForTimeout(1800);
    await p.locator('[data-plan="small"] [data-choose]').click(); await p.waitForTimeout(900); await p.locator('#till-go').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, 120)); await p.waitForTimeout(300); say(name, 'at Pay', await where());
    await p.locator('#till-go').click(); await p.waitForURL((u) => u.port !== String(port), { timeout: 15000 }); await p.goBack({ waitUntil: 'load' }); await p.waitForTimeout(2200); say(name, 'Back, nothing paid', await where()); await p.screenshot({ path: `${out}/${name}-back-unpaid.png` });
    await p.locator('[data-plan="small"] [data-choose]').click(); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 120)); await p.locator('#till-go').click(); await p.waitForURL((u) => u.port !== String(port), { timeout: 15000 }); await p.locator('a').first().click(); await p.waitForURL((u) => u.port === String(port), { timeout: 15000 }); await p.waitForTimeout(1500); say(name, 'paid, at', p.url().replace(site, ''));
    for (let k = 0; k < 3 && !/\/plans/.test(p.url()); k++) { await p.goBack({ waitUntil: 'load' }); await p.waitForTimeout(1500); say(name, 'Back to', p.url().replace(/\?.*/, '')); }
    await p.waitForTimeout(1500); say(name, 'Back, paid', await where()); await p.screenshot({ path: `${out}/${name}-back-paid.png` });
  } catch (e) { say(name, 'BROKE', e.message.split('\n')[0]); await p.screenshot({ path: `${out}/${name}-broke.png` }).catch(() => {}); }
  await browser.close();
}
const browser = await chromium.launch();
for (const [name, width, height] of [['laptop', 1280, 800], ['phone', 390, 844]]) { const c = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: false, baseURL: site }), p = await c.newPage(); await p.goto('/plans', { waitUntil: 'load' }); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/noscript-${name}.png` }); await c.close(); }
await browser.close(); stand.kill(); process.exit(0);
