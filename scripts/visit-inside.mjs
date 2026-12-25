// The presses on Add to your phone inside Facebook, on a small phone, at each size of letters
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`TAPS ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 900)}`), FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const AT = [['facebook-iphone', webkit, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS]'], ['facebook-android', chromium, 'Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/500]'], ['iphone', webkit, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1']];
for (const [name, engine, ua] of AT) {
  const c = await engine.launch();
  for (const [size, comfort] of [['usual', null], ['biggest', { size: '3', space: '3' }]]) for (const width of [320, 390]) {
    const context = await c.newContext({ viewport: { width, height: 700 }, userAgent: ua, locale: 'en-GB', baseURL: site, hasTouch: true, deviceScaleFactor: 2 });
    await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript((kept) => { localStorage.setItem('pixelreel-count', 'off'); if (kept) localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)); }, comfort);
    const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); await page.goto('/app', { waitUntil: 'load' }); await page.waitForTimeout(800);
    say(`${name} ${size} ${width}`, await page.evaluate(() => { const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), taps = document.querySelector('.taps'); return `${document.documentElement.dataset.size ?? ''} letters ${rem} | list ${(taps.offsetWidth / rem).toFixed(1)} wide | ${[...taps.querySelectorAll(':scope > li')].filter((li) => li.offsetHeight).map((li) => { const [key, words] = li.children, a = key.getBoundingClientRect(), b = words.getBoundingClientRect(), bold = [...li.querySelectorAll('b')].at(-1); return `${b.top >= a.bottom ? 'key over' : 'key beside'}, address on ${bold ? bold.getClientRects().length : 0} lines, spills ${li.scrollWidth - li.clientWidth}`; }).join(' ; ')}`; }));
    if (width === 320) { await page.locator('.taps').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${out}/${name}-${size}.jpg`, type: 'jpeg', quality: 70, scale: 'css' }); if (size === 'usual') say(`${name} fits`, await page.evaluate(FIT)); }
    await context.close();
  }
  await c.close();
}
process.exit(0);
