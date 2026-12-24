import { chromium } from 'playwright';
const [site] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const context = await browser.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); const page = await context.newPage();
const at = () => page.evaluate(() => { const y = document.querySelector('.top').getBoundingClientRect().bottom + 20, el = document.elementFromPoint(innerWidth / 2, y)?.closest('p, li, h1, h2, h3, dt, dd, summary, a, button'); return [Math.round(scrollY), (el?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 44)]; });
for (const path of ['/privacy', '/how', '/examples', '/terms']) for (const how of ['smooth-500', 'instant-500', 'instant-2000', 'wheel-1500']) for (const go of [1, 2]) {
  await page.setViewportSize({ width: 412, height: 860 }); await page.goto(site + path); await wait(1200);
  const [kind, ms] = how.split('-'); if (kind === 'wheel') { for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 300); await wait(60); } } else await page.evaluate((behavior) => scrollTo({ top: 2400, behavior }), kind); await wait(Number(ms));
  const was = await at(); await page.setViewportSize({ width: 860, height: 412 }); await wait(1000); const side = await at(); await page.setViewportSize({ width: 412, height: 860 }); await wait(1000); console.log(path, how, go, JSON.stringify(was), JSON.stringify(side), JSON.stringify(await at()));
}
await browser.close();
