import { createRequire } from 'node:module';
const { chromium, webkit, firefox } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const out = process.argv[2], wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
let n = 60;
const one = async (kind, browser, w, h, more, how = 'tap', big = false) => {
  const name = `${kind}-${w}x${h}-${how}${big ? '-big' : ''}`;
  const context = await browser.newContext({ viewport: { width: w, height: h }, extraHTTPHeaders: { 'x-forwarded-for': `203.0.113.${n++}` }, ...more });
  await context.addInitScript((large) => { localStorage.setItem('pixelreel-count', 'off'); if (large) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', space: '3', font: 'opendyslexic' })); }, big);
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(name, 'FAULT', e.message));
  try {
    await page.goto('http://localhost:8803/', { waitUntil: 'load' }); await wait(1500);
    const box = page.locator('#make textarea').first(); await box.focus(); await page.keyboard.type('why do boats float', { delay: 40 }); await wait(4000);
    if (how === 'keys') { await page.keyboard.press('Enter'); await wait(2500); await page.screenshot({ path: `${out}/${name}.png` });
      const stops = []; for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); stops.push(await page.evaluate(() => { const a = document.activeElement; return a?.id || a?.tagName; })); if (stops.at(-1) === 'mynotes-check' || stops.at(-1) === 'IFRAME' || stops.at(-1) === 'DIV') { await page.keyboard.press('Space'); await wait(3000); if (page.url().includes('/r/')) break; } }
      console.log(name, stops.join(' > '), page.url().includes('/r/') ? 'ITS REEL IS BEING MADE' : 'not made'); await context.close(); return; }
    const make = page.locator('#mynotes-make'); await (more.hasTouch ? make.tap() : make.click()); await wait(2500);
    const frames = page.frames().filter((f) => f.url().includes('challenges.cloudflare.com')), inner = [];
    for (const f of frames) { const el = await f.frameElement().catch(() => null), b = el && await el.boundingBox().catch(() => null); if (b) inner.push([b.x, b.y, b.width, b.height].map(Math.round).join(',')); }
    const c = await page.evaluate(() => { const r = document.getElementById('mynotes-check').getBoundingClientRect(), p = document.getElementById('mynotes').getBoundingClientRect(); return { check: [r.left, r.top, r.width, r.height].map(Math.round), panel: [p.left, p.width].map(Math.round), said: document.getElementById('mynotes-says').textContent, high: innerHeight }; });
    await page.screenshot({ path: `${out}/${name}.png` });
    const x = c.check[0] + 28, y = c.check[1] + 33; if (more.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    await page.waitForURL(/\/r\//, { timeout: 20000 }).catch(() => {});
    console.log(name, `check ${c.check}`, `frame ${inner.join(' | ')}`, `panel ${c.panel}`, `"${c.said}"`, page.url().includes('/r/') ? 'ITS REEL IS BEING MADE' : 'not made');
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
const c = await chromium.launch(), k = await webkit.launch(), f = await firefox.launch();
const signIn = async (kind, browser, w, h, more) => {
  const name = `${kind}-${w}x${h}-signin`, context = await browser.newContext({ viewport: { width: w, height: h }, extraHTTPHeaders: { 'x-forwarded-for': `203.0.113.${n++}` }, ...more });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(name, 'FAULT', e.message));
  try {
    await page.goto('http://localhost:8803/', { waitUntil: 'load' }); await wait(1200);
    await page.getByRole('button', { name: 'Sign in' }).first().click(); await wait(800);
    await page.locator('#account-address').fill('ada@example.com'); await wait(300); await page.locator('#account-email button[type=submit]').click(); await wait(2500);
    const c = await page.evaluate(() => { const r = document.getElementById('account-check').getBoundingClientRect(); return { check: [r.left, r.top, r.width, r.height].map(Math.round), said: document.getElementById('account-address-says').textContent, high: innerHeight }; });
    await page.screenshot({ path: `${out}/${name}.png` });
    const x = c.check[0] + 28, y = c.check[1] + 33; if (more.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    await wait(6000); await page.screenshot({ path: `${out}/${name}-after.png` });
    console.log(name, `check ${c.check} of ${c.high}`, `"${c.said}"`, await page.evaluate(() => (document.getElementById('account-number').hidden ? 'NOT SENT' : 'its number is asked for')));
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
const jobs = [];
for (const [w, h] of [[320, 568], [360, 640]]) jobs.push(() => one('chromium-true', c, w, h, { hasTouch: true }), () => one('webkit', k, w, h, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), () => one('firefox', f, w, h, {}));
for (const [w, h] of [[320, 568], [390, 664], [1280, 800]]) jobs.push(() => signIn('chromium', c, w, h, w < 800 ? { hasTouch: true } : {}));
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()(); }));
await Promise.all([c.close(), k.close(), f.close()]);
