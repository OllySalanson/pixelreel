import { launch, open, wait } from './lib.mjs'; import { webkit } from 'playwright';
const out = process.argv[2], SITE = 'http://localhost:8792', BIG = { font: 'opendyslexic', size: '3', space: '3' };
const type = async (page, words) => { const box = page.locator('#mynotes-box').first(); await box.fill(words); await wait(1600); };
const shown = (page) => page.evaluate(() => {
  const seen = (e) => { if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const canvas = (sel) => { const c = document.querySelector(sel); if (!c?.width) return null; const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const g = s.getContext('2d'); g.drawImage(c, 0, 0); const d = g.getImageData(0, 0, s.width, s.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 204 && d[i + 2] === 77) n++; return n; };
  const box = document.querySelector('#mynotes-box').getBoundingClientRect(), u = document.querySelector('#mynotes-urgent');
  return JSON.stringify({ ring: document.documentElement.hasAttribute('data-ring'), urgent: seen(u), letter: seen(document.querySelector('.munch')), ask: seen(document.querySelector('.munch-ask')), hills: canvas('canvas[data-scene=hero]'), foot: canvas('canvas[data-scene=footer]'), box: Math.round(box.top + scrollY), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, bow: document.querySelector('.reel')?.classList.contains('has-after'), talks: document.querySelector('#cast')?.childElementCount ?? null });
});
for (const kind of (process.env.KINDS ?? 'chromium,webkit').split(',')) {
  const browser = await launch(kind === 'chromium' ? undefined : webkit);
  const home = async (size, how = '') => {
    const name = `${kind}-home-${size}${how && `-${how}`}`, { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : {}), more: { serviceWorkers: 'block', ...(how === 'still' ? { reducedMotion: 'reduce' } : {}) } });
    try {
      await page.goto(`${SITE}/`, { waitUntil: 'load' }); await wait(1500);
      if (how === 'fed') { await page.locator(size < 700 ? '.munch-ask' : '.munch-press').first().click(); await wait(800); }
      console.log(name, 'first ', await shown(page));
      for (const [words, tag] of [['my uncle keeps coming into my room', 'uncle'], ['i have chest pain and cant breathe', '999'], ['why does popcorn pop', 'back']]) { await type(page, words); console.log(name, tag.padEnd(6), await shown(page)); if (kind === 'webkit' || !how || tag === 'uncle') await page.screenshot({ path: `${out}/${name}-${tag}.png`, fullPage: size < 700 }); }
    } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
    await context.close();
  };
  const reel = async (size) => {
    const name = `${kind}-reel-${size}`, { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' } });
    try {
      await page.goto(`${SITE}/`, { waitUntil: 'load' }); await wait(800);
      await page.evaluate(() => [...document.querySelectorAll('[data-try-note]')].find((e) => /popcorn/.test(e.textContent)).click()); await wait(500);
      await page.evaluate(() => document.querySelector('#mynotes-make').click()); await page.waitForURL('**/r/**', { timeout: 20000 });
      await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 60000 });
      await page.evaluate(() => { const p = document.querySelector('.reel').pixelreel; if (p.intro) p.start(); }); await wait(2500); await page.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
      await page.waitForFunction(() => document.querySelector('.reel').classList.contains('end-shown'), null, { timeout: 60000 }); await wait(2600);
      console.log(name, 'end   ', await shown(page)); await page.screenshot({ path: `${out}/${name}-0end.png` });
      await type(page, 'my uncle keeps coming into my room'); console.log(name, 'typed ', await shown(page)); await page.screenshot({ path: `${out}/${name}-1typed.png` }); await page.evaluate(() => scrollTo(0, 0)); await wait(300); await page.screenshot({ path: `${out}/${name}-2top.png` });
      await type(page, 'and what about toffee'); console.log(name, 'after ', await shown(page));
    } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
    await context.close();
  };
  for (const size of [320, 390, 820, 1280, 1366, 1920]) await home(size);
  for (const [size, how] of [[320, 'big'], [1280, 'big'], [390, 'still'], [1280, 'still'], [390, 'fed'], [1280, 'fed']]) await home(size, how);
  for (const size of [390, 1280]) await reel(size);
  await browser.close();
}
