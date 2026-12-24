// The keyboard put away first, then a finger where 999 stood: the gold button is there now, and must hear nothing for a second
import { chromium, webkit } from 'playwright';
const out = process.argv[2];
const keys = () => {
  const view = new EventTarget(); let tall = null;
  for (const [k, get] of Object.entries({ height: () => tall ?? innerHeight, width: () => innerWidth, offsetTop: () => 0, offsetLeft: () => 0, pageTop: () => scrollY, pageLeft: () => 0, scale: () => 1 })) Object.defineProperty(view, k, { get });
  Object.defineProperty(window, 'visualViewport', { value: view, configurable: true });
  window.keyboard = (h) => { tall = h; document.getElementById('kb')?.remove(); if (h) { const kb = document.createElement('div'); kb.id = 'kb'; kb.style.cssText = `position:fixed;left:0;right:0;top:${h}px;bottom:0;background:#c9ced6;z-index:9999;pointer-events:none`; document.documentElement.append(kb); } view.dispatchEvent(new Event('resize')); };
};

const SIZES = [['small', 360, 532, 257], ['tiny', 320, 454, 236], ['big', 412, 783, 471]];
for (const [kind, engine] of [['chrome', chromium], ['iphone', webkit]]) {
  const browser = await engine.launch();
  for (const [which, port] of [['before', 8791], ['now', 8792]]) for (const [size, width, height, foot] of SIZES) for (const how of ['at once', 'half a second', 'after 1.2 s', 'enter at once', 'key while up']) {
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'en-GB', timezoneId: 'Europe/London' })).newPage();
    const asked = []; await page.route('**/try', (r) => { if (r.request().method() === 'POST') asked.push(1); return r.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"x"}' }); });
    page.on('pageerror', (e) => console.log('FAULT', which, size, how, e.message));
    await page.addInitScript(keys); await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await page.waitForTimeout(700);
    await page.tap('#mynotes-box'); await page.evaluate((h) => keyboard(h), foot); await page.waitForTimeout(300);
    await page.keyboard.type('smoke is filling the landing and the baby is with me', { delay: 12 }); await page.waitForTimeout(1500);
    const where = await page.evaluate(() => { const b = document.querySelector('#mynotes-urgent a[href^="tel:"]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    if (how === 'enter at once') { await page.evaluate(() => keyboard(null)); await page.keyboard.press('Enter'); }
    else if (how === 'key while up') { const k = await page.evaluate(() => { document.getElementById('mynotes-box').addEventListener('blur', () => keyboard(null)); const b = document.getElementById('mynotes-make').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); if (k.y < foot && size === 'big') await page.touchscreen.tap(k.x, k.y); else { console.log(kind, which, size, how, 'the key is not to be seen'); await page.context().close(); continue; } }
    else { await page.evaluate(() => { document.getElementById('mynotes-box').blur(); keyboard(null); }); await page.waitForTimeout(how === 'at once' ? 60 : how === 'half a second' ? 500 : 1200); await page.touchscreen.tap(where.x, where.y); }
    const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[id]')?.id || '-', where);
    await page.waitForTimeout(900);
    console.log(kind, which, size, how, '| under the finger:', under, '| asked for a reel:', asked.length);
    await page.context().close();
  }
  await browser.close();
}
