// The keys on the prices page at every phone width: does each stand on one line, and inside its seat? A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); }); mkdirSync(out, { recursive: true });
const looks = [['usual', {}], ['bigger', { size: '3' }], ['dyslexic', { font: 'opendyslexic' }]];
for (const engine of ['chromium', 'webkit']) {
  const browser = await engines[engine].launch();
  for (const [name, set] of looks) {
    const context = await browser.newContext({ bypassCSP: true, viewport: { width: 320, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage();
    await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    await page.goto(`${site}/plans`); await page.waitForSelector('[data-plan=small]'); await page.evaluate((on) => { Object.assign(document.documentElement.dataset, on); }, set); await wait(1200);
    for (let width = 320; width <= 440; width += 4) {
      await page.setViewportSize({ width, height: 740 }); await wait(120);
      const said = await page.evaluate(() => {
        const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize), holder = document.querySelector('.sofa').parentElement;
        const keys = [...document.querySelectorAll('.seat > .btn')].filter((key) => key.offsetParent).map((key) => {
          const range = document.createRange(); range.selectNodeContents(key); const lines = new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 6))), box = key.getBoundingClientRect(), words = range.getBoundingClientRect();
          return `${key.textContent.trim()}:${lines.size}${words.width > box.width - 2 ? ' OUT' : ''} (${Math.round(words.width)} in ${Math.round(box.width)})`;
        });
        return { rem: root, plans: Math.round(holder.getBoundingClientRect().width), over: document.scrollingElement.scrollWidth - document.documentElement.clientWidth, keys };
      });
      const bad = said.keys.some((key) => !/:1 \(/.test(key)) || said.over > 0;
      console.log(`${bad ? 'BROKEN' : 'fine  '} ${engine} ${name} ${width}: plans ${said.plans}, rem ${said.rem}, over ${said.over} | ${said.keys.join(' | ')}`);
      if (width === 344 || width === 360 || width === 320 || width === 390) await page.screenshot({ path: `${out}/${engine}-${name}-${width}.png` });
    }
    await context.close();
  }
  await browser.close();
}
