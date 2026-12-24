import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
// each way of mending it, tried on the page as it is
const TRY = { now: '' };
const LOOK = () => { const box = (q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && r.width ? [r.left, r.top, r.width, r.height].map(Math.round).join(' ') : 'none'; }, s = document.querySelector('.reel-screen').getBoundingClientRect(), f = document.querySelector('.reel-full').getBoundingClientRect(); return `picture ${Math.round((100 * s.width * s.height) / innerWidth / innerHeight)} in 100 [${box('.reel-screen canvas')}] words [${box('.reel-cap')}] turn [${box('.reel-turn')}] keys [${box('.reel-keys')}] out key ${f.top >= 0 && f.bottom <= innerHeight && f.right <= innerWidth ? 'on' : 'OFF'} [${box('.reel-full')}] ${document.querySelector('.reel').className} ${document.querySelector('.reel-keys').className}`; };
for (const [shape, w, h] of [['phone', 844, 340], ['small', 667, 320], ['half', 390, 400]]) for (const [letters, comfort] of [['usual', {}], ['size3', { size: '3' }], ['open2', { font: 'opendyslexic', size: '2', space: '2' }], ['open3', { font: 'opendyslexic', size: '3', space: '3' }]]) for (const [way, css] of Object.entries(TRY)) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block', userAgent: UA }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript((kept) => { if (Object.keys(kept).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)); }, comfort); const page = await context.newPage(); page.setDefaultTimeout(9000);
  try {
    await page.goto(`${site}/watch/pension-letter`); if (css) await page.addStyleTag({ content: css }); await wait(1200);
    await page.locator('.reel-full').first().click(); await wait(700); if (!(await page.evaluate(() => document.querySelector('.reel').classList.contains('is-full')))) console.log(shape, letters, way, 'NOT FULL');
    await page.locator('.reel button:visible', { hasText: /^\W*Play/ }).first().click(); await wait(900); const playing = await page.evaluate(LOOK);
    await page.keyboard.press('End'); for (let i = 0; i < 40 && !(await page.evaluate(() => document.querySelector('.reel').classList.contains('end-shown'))); i++) { await page.keyboard.press('ArrowRight'); await wait(400); } await wait(900);
    console.log(shape, letters, 'playing', playing); console.log(shape, letters, `end ${way}`, await page.evaluate(LOOK)); await page.screenshot({ path: `${out}/${shape}-${letters}-${way}.jpg`, type: 'jpeg', quality: 60 });
  } catch (err) { console.log(shape, letters, way, 'FELL', err.message.split('\n')[0]); } await context.close(); }
await browser.close();
