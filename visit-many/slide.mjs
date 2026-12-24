import { chromium } from 'playwright';
const [site] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const context = await browser.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); const page = await context.newPage(), y = () => page.evaluate(() => Math.round(scrollY));
for (const ms of [500, 700, 1000, 1500, 3000]) for (const go of [1, 2, 3]) {
  await page.setViewportSize({ width: 412, height: 860 }); await page.goto(`${site}/privacy`); await wait(900);
  await page.evaluate(() => { window.ends = []; const from = performance.now(); addEventListener('scrollend', () => window.ends.push([Math.round(performance.now() - from), Math.round(scrollY)])); document.querySelectorAll('h2')[4].scrollIntoView(); });
  await wait(ms); const was = await y(), ends = await page.evaluate(() => JSON.stringify(window.ends)); await page.setViewportSize({ width: 860, height: 412 }); await wait(1000); const side = await y(); await page.setViewportSize({ width: 412, height: 860 }); await wait(1000); console.log('turned after', ms, 'ms at', was, 'slide ended', ends, '| side', side, '| back', await y());
}
// a finger's own flick, turned while it still glides
for (const go of [1, 2, 3]) { await page.goto(`${site}/privacy`); await wait(900); const cdp = await context.newCDPSession(page); await cdp.send('Input.synthesizeScrollGesture', { x: 200, y: 600, yDistance: -1800, speed: 3000, preventFling: false }); const was = await y(); await page.setViewportSize({ width: 860, height: 412 }); await wait(1000); const side = await y(); await page.setViewportSize({ width: 412, height: 860 }); await wait(1000); console.log('a flick, turned at once at', was, '| side', side, '| back', await y()); }
await browser.close();
