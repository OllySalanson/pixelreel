// A phone turned on its side and back, at several places of the front page: is the same thing still under the bar?
import { chromium, firefox, webkit } from 'playwright';
const [site] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), say = (what, o) => console.log(`TURNED ${what}: ${o}`);
for (const engine of [chromium, webkit, firefox]) {
  const c = await engine.launch(), name = engine.name();
  for (const [path, picks] of [['/', ['#examples .asked-head', '#examples > ul.asked-wall:not(.today) > li:nth-child(4)', '#examples > ul.asked-wall:not(.today) > li:nth-child(8)', '.foot']], ['/how', ['.floor-voice', '.floor-check']]]) for (const pick of picks) {
    const context = await c.newContext({ viewport: { width: 390, height: 700 }, ...(engine === firefox ? {} : { hasTouch: true, isMobile: true }), locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' });
    await context.route(/google|doubleclick/, (r) => r.abort());
    await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); globalThis.told = []; const by = globalThis.scrollBy.bind(globalThis); globalThis.scrollBy = (...a) => { const was = scrollY; by(...a); told.push(`by ${Math.round(a[0]?.top ?? a[1])} from ${Math.round(was)} to ${Math.round(scrollY)}`); }; addEventListener('scrollend', () => told.push(`end ${Math.round(scrollY)}`)); });
    const page = await context.newPage();
    await page.goto(path, { waitUntil: 'load' }); await wait(2000);
    const y = () => page.evaluate((pick) => Math.round(document.querySelector(pick).getBoundingClientRect().top), pick), now = [];
    await page.evaluate((pick) => { document.querySelector(pick).scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy({ top: -90, behavior: 'instant' }); }, pick); await wait(1500); now.push(await y());
    await page.setViewportSize({ width: 800, height: 390 }); await wait(1500); now.push(await y());
    await page.setViewportSize({ width: 390, height: 700 }); await wait(1500); now.push(await y());
    say(`${name} ${path} ${pick.slice(0, 60)}`, `${now.join(' -> ')} | ${(await page.evaluate(() => told.join(', '))).slice(0, 300)}`);
    await context.close();
  }
  await c.close();
}
process.exit(0);
