// The ticket, from the press on the prices page to the step before paying, and to the way in; stopped in the air to be looked at.
import { chromium, devices, webkit } from 'playwright';
import { spawn } from 'node:child_process';
const out = process.argv[3], port = 8891, site = `http://localhost:${port}`, stand = spawn(process.execPath, ['scripts/flow-stand.mjs', String(port)], { env: { ...process.env, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_REELS_PLAN_FREE: '3/month', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' } });
stand.stdout.on('data', () => {});
for (let k = 0; k < 120; k++) { if (await fetch(`${site}/plans`).then((r) => r.ok, () => false)) break; await new Promise((ok) => { setTimeout(ok, 500); }); if (k === 119) console.log('the stand never opened'); }
const phone = { deviceScaleFactor: 2, isMobile: true, hasTouch: true }, size = (width, height, more = {}) => ({ viewport: { width, height }, ...more }), big = { 'pixelreel-comfort': JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' }) };
const LOOKS = [['laptop', chromium, size(1280, 800)], ['phone', chromium, size(390, 844, phone)], ['iphone', webkit, { ...devices['iPhone 13'] }], ['small', chromium, size(320, 568, phone)], ['twice', chromium, size(195, 422, { ...phone, deviceScaleFactor: 4 })], ['tablet', chromium, size(820, 1180)], ['big', chromium, size(390, 844, phone), big], ['calm', chromium, size(390, 844, { ...phone, reducedMotion: 'reduce' })], ['night', chromium, size(1280, 800), { 'pixelreel-comfort': JSON.stringify({ paper: 'night' }) }]];
const all = LOOKS.flatMap((look) => ['', '-in'].map((signed) => [...look.concat(look.length < 4 ? [undefined] : []), signed]));
const one = async ([name, engine, how, kept, signed]) => {
  const browser = await engine.launch(), me = name + signed;
  try {
    const c = await browser.newContext({ ...how, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site }); await c.addInitScript((all) => { localStorage.setItem('pixelreel-count', 'off'); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }, kept ?? {});
    const page = await c.newPage(); page.on('pageerror', (f) => console.log(`${me}: page error: ${f.message}`)); page.on('console', (m) => { if (m.type() === 'error') console.log(`${me}: ${m.text().slice(0, 200)}`); });
    await page.goto(signed ? '/account/google/back?email=jo@example.org&checked=on&back=/plans' : '/plans', { waitUntil: 'load' }); await page.waitForTimeout(1800);
    const which = ['tablet', 'iphone', 'small'].includes(name) ? 1 : 0;
    // stopped as it starts, and set by hand to four moments of its flight
    await page.evaluate(() => { const own = Element.prototype.animate; Element.prototype.animate = function (...all) { const a = own.apply(this, all); if (this.classList.contains('ticket')) { a.pause(); globalThis.flight = a; } return a; }; });
    const key = page.locator('[data-choose]:visible').nth(which); await key.scrollIntoViewIfNeeded(); await key.evaluate((k) => { k.addEventListener('click', () => { const at = performance.now(); const look = () => { if (document.querySelector('.ticket:not([popover])')?.getClientRects().length) globalThis.took = Math.round(performance.now() - at); else setTimeout(look, 0); }; look(); }, { capture: true }); }); await key.click(); await page.waitForFunction(() => globalThis.took !== undefined, null, { timeout: 8000 });
    console.log(me, 'next step there after', await page.evaluate(() => took), 'ms');
    if (await page.evaluate(() => Boolean(globalThis.flight))) for (const [n, at] of (['laptop', 'phone'].includes(name) ? [60, 114, 200, 290] : [200]).entries()) { await page.evaluate((ms) => { flight.currentTime = ms; }, at); await page.waitForTimeout(120); await page.screenshot({ path: `${out}/${me}-air${n}.png` }); }
    else console.log(me, 'no flight');
    if (signed) console.log(me, 'Pay can be pressed as it flies:', await page.evaluate(() => { const go = document.getElementById('till-go'), r = go.getBoundingClientRect(); return [go.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)), Math.round(r.bottom), innerHeight]; }));
    await page.evaluate(() => globalThis.flight?.finish()); await page.waitForTimeout(230); await page.screenshot({ path: `${out}/${me}-hop.png` }); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${me}.png` });
    console.log(me, JSON.stringify(await page.evaluate(() => { const t = document.querySelector('.ticket'), r = t.getBoundingClientRect(); return { ticket: [r.left, r.top, r.width, r.height].map(Math.round), seen: getComputedStyle(t).visibility, left: document.querySelectorAll('.ticket').length, wide: document.documentElement.scrollWidth - innerWidth, focus: document.activeElement.id, words: [...t.querySelectorAll('p')].map((p) => [p.textContent, p.scrollWidth > p.clientWidth]) }; })));
    if (signed && ['laptop', 'phone'].includes(name)) { await page.locator('#till-back').click(); await page.waitForTimeout(300); console.log(me, 'back to', await page.evaluate(() => document.activeElement.textContent)); await page.screenshot({ path: `${out}/${me}-back.png` }); }
    if (signed && ['laptop', 'phone', 'small'].includes(name)) {
      // pays for the small one, and moves up
      const fresh = await c.newPage(); await fresh.goto(`/account/google/back?email=${name}@example.org&checked=on&back=/plans`, { waitUntil: 'load' }); await fresh.waitForTimeout(1500);
      await fresh.locator('[data-choose]:visible').first().click(); await fresh.locator('#till-go').click(); await fresh.waitForURL((u) => u.port !== String(port), { timeout: 15000 }); console.log(me, 'the pretend card page:', (await fresh.locator('a').allTextContents()).join(' | '));
      await fresh.locator('a').first().click(); await fresh.waitForURL((u) => u.port === String(port), { timeout: 15000 }); await fresh.waitForTimeout(1500); await fresh.goto('/plans', { waitUntil: 'load' }); await fresh.waitForTimeout(1500);
      await fresh.locator('[data-choose]:visible').first().click(); await fresh.waitForTimeout(2200); await fresh.screenshot({ path: `${out}/${me}-up.png` });
      console.log(me, 'moving up:', JSON.stringify(await fresh.evaluate(() => ({ says: document.getElementById('till-title').innerText, box: document.getElementById('till-title').getBoundingClientRect().toJSON(), tick: document.getElementById('till-move').innerText, go: document.getElementById('till-go').innerText, foot: Math.round(document.getElementById('till-go').getBoundingClientRect().bottom), wide: document.documentElement.scrollWidth - innerWidth }))));
    }
  } catch (e) { console.log(me, 'FAILED', e.message.slice(0, 300)); } finally { await browser.close(); }
};
await Promise.all([0, 1, 2, 3].map(async () => { while (all.length) await one(all.shift()); }));   // four at a time
stand.kill(); process.exit(0);
