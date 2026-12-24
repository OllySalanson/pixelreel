// The prices page three ways, first screen and whole, phone and laptop. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 320: [320, 640, 2], 390: [390, 844, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], 1366: [1366, 650, 1], 1920: [1920, 1080, 1] };
const SIDES = { before: port, after: Number(port) + 10 };
SIZES['390-night'] = [390, 844, 2, null, 'night']; SIZES[375] = [375, 667, 2]; SIZES['1366-big'] = [1366, 650, 1, '3']; SIZES[1280] = [1280, 800, 1];
for (const some of [['320', '390', '390-big', '390-night'], ['820', '1366', '1920', '375'], ['1366-big', '1280']]) await Promise.all(some.flatMap((size) => Object.entries(SIDES).map(async ([side, at]) => {
  const [width, height, scale, big, paper] = SIZES[size], site = `http://localhost:${at}`, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  const page = await context.newPage(), dir = `${out}/${side}-${size}`; mkdirSync(dir, { recursive: true });
  try {
    await page.goto(`${site}/plans`); await page.evaluate(() => document.fonts.ready); await wait(1000);
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'prices' }, null, 1)); await page.screenshot({ path: `${dir}/whole.png`, fullPage: true });
    const keys = await page.evaluate(() => [...document.querySelectorAll('#plans-pick a.btn, #plans-pick button.btn')].filter((k) => k.checkVisibility()).map((k) => { const r = k.getBoundingClientRect(); return `${k.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.y)}`; }).join(', '));
    const order = []; for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => document.activeElement?.innerText?.trim().slice(0, 16) || document.activeElement?.getAttribute('aria-label') || '-')); }
    const wide = await page.evaluate(() => (document.documentElement.scrollWidth > innerWidth ? 'WIDER' : 'fits'));
    let more = '';
    if (side === 'after' && ['390', '1366'].includes(size)) {
      await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `free-${size}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in'); await wait(1000); await page.screenshot({ path: `${dir}/in.png` });
      const other = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: 'en-GB', timezoneId: 'Asia/Tokyo', extraHTTPHeaders: { 'x-reel-place': 'JP' } }), there = await other.newPage(); await there.route(/google-analytics|googletagmanager/, (route) => route.abort());
      await there.goto(`${site}/plans`); await wait(1500); await there.screenshot({ path: `${dir}/japan.png` }); more = ` | in Japan: ${(await there.locator('#plans-pick').innerText()).replace(/\s+/g, ' ').slice(0, 220)}`; await other.close();
    }
    console.log(`${side} ${size}: ${wide} | ${keys} | tabs: ${order.join(' > ')}${more}`);
  } catch (err) { console.log(`STUCK ${side} ${size}: ${err.message.slice(0, 200)}`); }
  await context.close();
})));
await browser.close();
