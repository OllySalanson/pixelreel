// Danger typed with a phone's keyboard up. The keyboard is acted: what shows is made shorter (visualViewport), as Android and an iPhone do, and a grey one is drawn over the rest in the pictures
import { chromium, webkit } from 'playwright';
const out = process.argv[2];
const LINES = [['smoke', 'smoke is filling the landing and the baby is with me'], ['fire', 'my kitchen is on fire'], ['uncle', 'my uncle keeps coming into my room'], ['gas', 'i can smell gas in the kitchen'], ['cats', 'why do cats purr']];
const SIZES = [['big', 412, 783, 471], ['small', 360, 532, 257], ['tiny', 320, 454, 236], ['side', 700, 300, 130]];
const keys = () => {
  const view = new EventTarget(); let tall = null;
  for (const [k, get] of Object.entries({ height: () => tall ?? innerHeight, width: () => innerWidth, offsetTop: () => 0, offsetLeft: () => 0, pageTop: () => scrollY, pageLeft: () => 0, scale: () => 1 })) Object.defineProperty(view, k, { get });
  Object.defineProperty(window, 'visualViewport', { value: view, configurable: true });
  window.keyboard = (h) => { tall = h; document.getElementById('kb')?.remove(); if (h) { const kb = document.createElement('div'); kb.id = 'kb'; kb.style.cssText = `position:fixed;left:0;right:0;top:${h}px;bottom:0;background:#c9ced6;z-index:9999;pointer-events:none`; document.documentElement.append(kb); } view.dispatchEvent(new Event('resize')); };
};
const seen = () => {
  const el = document.getElementById('mynotes-urgent'), foot = visualViewport.height, r = (x) => { const b = x.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
  const box = document.getElementById('mynotes-box'), bar = document.querySelector('.top').getBoundingClientRect().bottom;
  const nums = el.hidden ? [] : [...el.querySelectorAll('a[href^="tel:"]')].map((a) => ({ says: a.textContent, at: r(a), whole: r(a)[1] <= foot && r(a)[0] >= bar, on: document.elementFromPoint((a.getBoundingClientRect().left + a.getBoundingClientRect().right) / 2, (a.getBoundingClientRect().top + a.getBoundingClientRect().bottom) / 2) === a }));
  return { foot, card: el.hidden ? null : r(el), up: el.style.transform, numbers: nums.slice(0, 2), box: r(box), key: r(document.getElementById('mynotes-make')), scroll: Math.round(scrollY), wide: document.documentElement.scrollWidth - innerWidth };
};
for (const [kind, engine] of [['chrome', chromium], ['iphone', webkit]]) {
  const browser = await engine.launch();
  for (const [which, port] of kind === 'iphone' ? [['now', 8792]] : [['before', 8791], ['now', 8792]]) for (const [size, width, height, foot] of SIZES) for (const letters of size === 'big' ? [''] : ['', 'most']) for (const [name, words] of letters ? LINES.slice(0, 3) : LINES) {
    const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' })).newPage();
    page.on('pageerror', (e) => console.log('FAULT', which, size, name, e.message));
    await page.addInitScript(keys); await page.addInitScript((most) => { localStorage.setItem('pixelreel-count', 'off'); if (most) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', font: 'opendyslexic', space: '3' })); }, Boolean(letters));
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await page.waitForTimeout(700);
    const id = `${kind}-${which}-${size}${letters && '-most'}-${name}`;
    await page.tap('#mynotes-box'); await page.evaluate((h) => keyboard(h), foot); await page.waitForTimeout(300);
    await page.keyboard.type(words, { delay: 12 }); await page.waitForTimeout(1900);
    console.log(id, JSON.stringify(await page.evaluate(seen)), await page.evaluate(() => JSON.stringify([document.documentElement.dataset.size, document.documentElement.dataset.font])));
    await page.screenshot({ path: `${out}/${id}.png` });
    if (which === 'now' && !letters) {
      if (name !== 'cats') {   // a press on the number, with the keyboard going as the line loses it, still lands on the number
        await page.evaluate(() => { window.rang = []; document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="tel:"]'); if (a) { rang.push(a.textContent); e.preventDefault(); } }); document.getElementById('mynotes-box').addEventListener('blur', () => keyboard(null)); });
        await page.locator('#mynotes-urgent a[href^="tel:"]').first().tap({ timeout: 3000, noWaitAfter: true }).catch((e) => console.log(id, 'PRESS', e.message.split('\n')[0]));
        await page.waitForTimeout(1100); console.log(id, 'pressed', await page.evaluate(() => JSON.stringify(rang)));
      }
      await page.evaluate(() => { document.getElementById('mynotes-box').blur(); keyboard(null); }); await page.waitForTimeout(1000); if (name === 'smoke') { await page.evaluate(() => document.getElementById('mynotes-box').focus()); await page.evaluate((h) => keyboard(h), foot); await page.waitForTimeout(700); console.log(id, 'keyboard back', JSON.stringify(await page.evaluate(seen))); await page.evaluate(() => { document.getElementById('mynotes-box').blur(); keyboard(null); }); await page.waitForTimeout(700); }
      console.log(id, 'keyboard away', JSON.stringify(await page.evaluate(seen)));
      await page.screenshot({ path: `${out}/${id}-away.png` });
      await page.evaluate(() => document.getElementById('mynotes-box').focus()); await page.evaluate((h) => keyboard(h), foot); await page.waitForTimeout(500);
      await page.evaluate(() => { const b = document.getElementById('mynotes-box'); b.value = ''; b.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(500); console.log(id, 'taken back', JSON.stringify((await page.evaluate(seen)).card));
    }
    await page.context().close();
  }
  await browser.close();
}
