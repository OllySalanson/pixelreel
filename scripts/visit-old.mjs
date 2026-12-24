// The step before paying as it is on the site today, to stand beside the ticket.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const out = process.argv[3], port = 8991, site = `http://localhost:${port}`;
const stand = spawn(process.execPath, ['scripts/flow-stand.mjs', String(port)], { env: { ...process.env, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_REELS_PLAN_FREE: '3/month', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' } });
stand.stdout.on('data', () => {}); stand.stderr.on('data', (d) => process.stdout.write(d));
for (let k = 0; k < 160; k++) { if (await fetch(`${site}/plans`).then((r) => r.ok, () => false)) break; await new Promise((ok) => { setTimeout(ok, 500); }); }
const browser = await chromium.launch(), phone = { deviceScaleFactor: 2, isMobile: true, hasTouch: true };
for (const [name, how] of [['old-laptop', { viewport: { width: 1280, height: 800 } }], ['old-phone', { viewport: { width: 390, height: 844 }, ...phone }]]) for (const signed of ['', '-in']) {
  const c = await browser.newContext({ ...how, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site }); await c.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await c.newPage(); await page.goto(signed ? '/account/google/back?email=jo@example.org&checked=on&back=/plans' : '/plans', { waitUntil: 'load' }); await page.waitForTimeout(1500);
  await page.locator('[data-choose]:visible').first().click(); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/${name}${signed}.png` }); console.log(name + signed, 'taken'); await c.close();
}
await browser.close(); stand.kill(); process.exit(0);
