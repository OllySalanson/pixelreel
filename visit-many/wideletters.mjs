import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const HEAD = { origin: site, 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const open = async (width, height, comfort) => { const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block', userAgent: UA }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((kept) => { localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)); }, comfort); const page = await context.newPage(); page.setDefaultTimeout(12000); return page; };
for (const [name, w, h, font, size, space] of [['small', 320, 568, 'opendyslexic', '1', '3'], ['big', 390, 844, 'opendyslexic', '3', '3'], ['usual', 390, 844, 'lexend', '0', '0'], ['wide', 360, 740, 'lexend', '3', '3']]) {
  const page = await open(w, h, font === 'lexend' ? { size, space } : { font, size, space }); await page.goto(`${site}/claude`); await wait(1500);
  console.log('claude', name, JSON.stringify(await page.evaluate(() => { const b = document.querySelector('.shorter .chat-you').getBoundingClientRect(); return { win: innerWidth, bubble: [b.left, b.right].map(Math.round), tall: Math.round(b.height) }; })));
  await page.locator('.shorter').scrollIntoViewIfNeeded(); await page.evaluate(() => document.querySelector('.shorter').scrollIntoView({ block: 'center', behavior: 'instant' })); await wait(400); await page.screenshot({ path: `${out}/claude-${name}.jpg`, type: 'jpeg', quality: 60 }); await page.context().close();
}
const made = await (await fetch(`${site}/try`, { method: 'POST', headers: HEAD, body: JSON.stringify({ notes: ['volcano on its side'] }) })).json();
for (let i = 0; i < 200 && (await (await fetch(`${site}/r/${made.id}/play.json`)).json()).state !== 'ready'; i++) await wait(200);
for (const [name, comfort] of [['usual', {}], ['size2', { font: 'opendyslexic', size: '2', space: '2' }], ['size3', { font: 'opendyslexic', size: '3', space: '3' }]]) { const page = await open(844, 340, comfort);
  try {
    await page.goto(`${site}/r/${made.id}`); await wait(1500); await page.locator('.reel button:visible', { hasText: /^\W*Play/ }).first().click(); await wait(900); await page.locator('.reel-full').first().click(); await wait(900);
    const look = (when) => page.evaluate((when) => { const s = document.querySelector('.reel-screen')?.getBoundingClientRect(), f = document.querySelector('.reel-full')?.getBoundingClientRect(), r = document.querySelector('.reel'); const got = s ? Math.max(0, Math.min(innerWidth, s.right) - Math.max(0, s.left)) * Math.max(0, Math.min(innerHeight, s.bottom) - Math.max(0, s.top)) : 0; return `${when} ${innerWidth}x${innerHeight} picture ${Math.round((100 * got) / innerWidth / innerHeight)} in 100, out key ${f ? [f.left, f.top, f.right, f.bottom].map(Math.round) : 'none'} reel scrolls ${r.scrollHeight - r.clientHeight} ${getComputedStyle(r).overflowY} ${r.className}`; }, when);
    console.log('side', name, await look('playing')); await page.screenshot({ path: `${out}/side-${name}-playing.jpg`, type: 'jpeg', quality: 60 });
    for (let i = 0; i < 9; i++) { await page.keyboard.press('ArrowRight'); await wait(250); if (await page.evaluate(() => document.querySelector('.reel').classList.contains('end-shown'))) break; } await wait(2500);
    console.log('side', name, await look('at the end')); await page.screenshot({ path: `${out}/side-${name}-end.jpg`, type: 'jpeg', quality: 60 });
  } catch (err) { console.log('side', name, 'FELL', err.message.split('\n')[0]); } await page.context().close(); }
await browser.close();
