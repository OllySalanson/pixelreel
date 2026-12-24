// The big words on the front page at the widths phones really have, in three browsers. Only looked at.
import { chromium, firefox, webkit } from 'playwright';
import { join } from 'node:path';
const [site, out] = process.argv.slice(2);
await Promise.all([['chromium', chromium], ['firefox', firefox], ['webkit', webkit]].map(async ([name, type]) => {
  const b = await type.launch();
  for (const width of [320, 344, 360, 375, 390, 412, 430]) {
    const c = await b.newContext({ viewport: { width, height: 700 }, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London' }); await c.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const p = await c.newPage(); await p.goto(site); await p.waitForTimeout(900);
    const saw = await p.evaluate(() => { const h = document.getElementById('hero-title'), [a, band] = [h.querySelector('.for-out'), h.querySelector('.for-out > span')], r = band.getBoundingClientRect(), s = getComputedStyle(h); const range = document.createRange(); range.selectNodeContents(a.firstChild); const t = range.getBoundingClientRect(); return `letters ${s.fontSize} line ${s.lineHeight}; first line's box ${Math.round(t.top)}-${Math.round(t.bottom)}, the band from ${Math.round(r.top)}`; });
    console.log(`[heads] ${name} ${width}: ${saw}`); await p.locator('#hero-title').screenshot({ path: join(out, `${name}-${width}.png`) }); await c.close();
  }
  await b.close();
}));
process.exit(0);
