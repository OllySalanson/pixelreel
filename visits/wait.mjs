import { readFileSync } from 'node:fs';
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), NAMES = { 8791: 'before', 8792: 'now' };
const BIG = { font: 'opendyslexic', size: '3', space: '3' }, ask = 'why has my gas bill gone up';
const seen = async (port, size, how = '') => {
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : {}), ...(how === 'still' ? { more: { reducedMotion: 'reduce' } } : {}) });
  const name = `${NAMES[port]}-${size}${how && `-${how}`}`;
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' });
    await wait(700); await page.locator('#make textarea').first().fill(ask);
    await page.getByRole('button', { name: /^Make it/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 30000 });
    const t0 = Date.now(), at = (ms) => wait(Math.max(0, ms - (Date.now() - t0)));
    if (how === 'keys') {
      const went = [];
      for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); went.push(await page.evaluate(() => (document.activeElement.innerText || document.activeElement.getAttribute('aria-label') || document.activeElement.tagName).trim().replace(/\s+/g, ' ').slice(0, 30))); if (/Stop/.test(went.at(-1))) break; }
      await page.screenshot({ path: `${out}/${name}.png` });
      await page.keyboard.press('Enter'); await wait(1200);
      console.log(name, went.join(' > '), '| after Enter:', page.url().replace(/r\/.*/, 'r/...'), JSON.stringify(await page.evaluate(() => document.activeElement.value ?? document.activeElement.innerText?.slice(0, 40))));
    } else {
      await at(3500); await page.screenshot({ path: `${out}/${name}-03.png` });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth), stop = await page.evaluate(() => { const b = [...document.querySelectorAll('.reel button')].find((x) => /Stop/.test(x.textContent) && x.offsetWidth); const r = b?.getBoundingClientRect(); return r ? `${Math.round(r.top)}-${Math.round(r.bottom)}` : 'none'; });
      await at(10500); await page.screenshot({ path: `${out}/${name}-10.png` });
      console.log(name, 'wide', wide, 'Stop at', stop, 'of', page.viewportSize().height, '|', await page.locator('.reel-title').first().textContent(), '|', await page.evaluate(() => document.querySelector('.reel-words p.on, .reel-waits')?.textContent?.trim()));
      if (port === 8792 && !how && (size === 390 || size === 1280)) {
        const fit = await page.evaluate(readFileSync('scripts/site-fit.js', 'utf8').replace(/^[\s\S]*?\(async/, '(async'));
        console.log(name, 'site-fit', JSON.stringify(fit).slice(0, 900));
      }
    }
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
const jobs = [320, 390, 820, 1280, 1366, 1920].flatMap((size) => [[8791, size], [8792, size]]).concat([[8791, 390, 'big'], [8792, 390, 'big'], [8791, 1280, 'big'], [8792, 1280, 'big'], [8792, 1280, 'keys'], [8792, 390, 'still'], [8792, 1280, 'still']]);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await seen(...jobs.shift()); }));
await browser.close();
