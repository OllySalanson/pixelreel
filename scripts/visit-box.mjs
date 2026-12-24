// The prices page as it opens, and with each ticket pointed at, on a laptop and on phones.
import { chromium, devices, webkit } from 'playwright';
import { spawn } from 'node:child_process';
// its own stand, with the front door and the till on, against a pretend Stripe that takes no money
const out = process.argv[3], port = 8890, site = `http://localhost:${port}`, stand = spawn(process.execPath, ['scripts/flow-stand.mjs', String(port)], { env: { ...process.env, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_REELS_PLAN_FREE: '3/month', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }, stdio: ['ignore', 'pipe', 'inherit'] });
stand.stdout.on('data', () => {});
for (let k = 0; k < 120; k++) { if (await fetch(`${site}/plans`).then((r) => r.ok, () => false)) break; await new Promise((ok) => { setTimeout(ok, 500); }); if (k === 119) console.log('the stand never opened'); }
const LOOKS = [['laptop', chromium, { viewport: { width: 1280, height: 800 } }], ['phone', chromium, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['iphone', webkit, { ...devices['iPhone 13'] }], ['wide', chromium, { viewport: { width: 1920, height: 1080 } }],
  ['small', chromium, { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['twice', chromium, { viewport: { width: 195, height: 422 }, deviceScaleFactor: 4, isMobile: true, hasTouch: true }], ['tablet', chromium, { viewport: { width: 1024, height: 768 } }], ['short', chromium, { viewport: { width: 1366, height: 650 } }],
  ['big', chromium, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, { 'pixelreel-comfort': JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' }) }], ['bigwide', chromium, { viewport: { width: 1280, height: 800 } }, { 'pixelreel-comfort': JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' }) }],
  ['mine', chromium, { viewport: { width: 1280, height: 800 } }, null, 'in'], ['minephone', chromium, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, null, 'in']];
await Promise.all(LOOKS.map(async ([name, engine, how, kept, signed]) => {
  const browser = await engine.launch();
  try {
    const c = await browser.newContext({ ...how, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site }); await c.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); if (kept) await c.addInitScript((all) => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }, kept);
    const page = await c.newPage(); page.on('pageerror', (f) => console.log(`${name}: page error: ${f.message}`)); page.on('console', (m) => { if (m.type() === 'error') console.log(`${name}: ${m.text().slice(0, 200)}`); });
    await page.goto(signed ? '/account/google/back?email=jo@example.org&checked=on&back=/plans' : '/plans', { waitUntil: 'load' }); await page.waitForTimeout(2600); await page.screenshot({ path: `${out}/${name}-0.png` });
    for (const n of ['laptop', 'phone', 'iphone', 'wide', 'small', 'mine', 'minephone'].includes(name) ? [1, 2] : [2]) { await page.locator('.ticket:visible').nth(n).dispatchEvent('pointerover'); await page.waitForTimeout(2300); await page.screenshot({ path: `${out}/${name}-${n}.png` }); }
    console.log(name, JSON.stringify(await page.evaluate(() => ({ bar: document.querySelector('.top').offsetHeight, tall: document.querySelector('.box-office').offsetHeight, keys: [...document.querySelectorAll('.ticket-tear')].map((k) => Math.round(k.getBoundingClientRect().bottom)), wide: document.documentElement.scrollWidth, words: document.querySelector('.box-office').innerText.replace(/\s+/g, ' ') }))));
    if (name === 'laptop') await page.screenshot({ path: `${out}/${name}-whole.png`, fullPage: true });
    if (['big', 'bigwide', 'twice', 'small'].includes(name)) await page.screenshot({ path: `${out}/${name}-whole.png`, fullPage: true });
    if (['laptop', 'phone', 'mine', 'minephone'].includes(name)) { await page.locator('.ticket:visible .ticket-tear').nth(1).click({ noWaitAfter: true }); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${name}-torn.png` }); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/${name}-then.png` }); }
  } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 300)); } finally { await browser.close(); }
}));
stand.kill(); process.exit(0);
