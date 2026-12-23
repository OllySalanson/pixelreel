// The first screen on many sizes of screen, three seconds in.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
for (const [kind, engine] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await engine.launch();
  await Promise.all([[390, 664], [360, 640], [320, 568], [412, 785], [768, 1000], [1024, 700], [1024, 650], [820, 1100], [900, 600], [1280, 720], [1366, 650], [1920, 950]].map(async ([width, height]) => {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', deviceScaleFactor: width < 500 ? 2 : 1 });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    await page.goto(site); await page.waitForTimeout(3500);
    if (process.argv[2]) await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}/${kind}-${width}x${height}.png` });
    const at = await page.evaluate(() => ['#hero-title', '.hero-peek', '#mynotes-make', '.promises'].map((one) => { const r = document.querySelector(one).getBoundingClientRect(); return `${one} ${Math.round(r.top)}-${Math.round(r.bottom)}`; }).join('  '));
    const fits = await page.evaluate(() => { const r = document.querySelector('#mynotes-make').getBoundingClientRect(); return r.bottom <= innerHeight; });
    console.log(fits ? 'FITS' : 'under', kind, width, height, at, 'wide', await page.evaluate(() => document.documentElement.scrollWidth));
    await context.close();
  }));
  await browser.close();
}
