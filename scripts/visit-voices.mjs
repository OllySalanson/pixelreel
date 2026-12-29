// A visit: the Voice panel on a phone on its side, in Safari's engine and Chromium, in the usual and the biggest letters: whether its first voice is whole in sight.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), engines = { safari: await webkit.launch(), chrome: await chromium.launch() }; let wrong = 0;
const SIZES = [[844, 390], [667, 375], [740, 360], [932, 430]], LETTERS = { usual: {}, biggest: { size: '3', space: '3', font: 'opendyslexic' } };
await Promise.all(Object.entries(engines).flatMap(([engine, browser]) => Object.entries(LETTERS).map(async ([letters, comfort]) => {
  for (const [width, height] of SIZES) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London' }), what = `${engine} ${letters} ${width}x${height}`;
    await context.addInitScript((comfort) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(comfort).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(comfort)); }, comfort);
    const page = await context.newPage(); page.setDefaultTimeout(9000);
    try {
      await page.goto(site); await page.waitForTimeout(900);
      const opener = page.locator('[data-open="voicing"]:visible').first(); if (!(await opener.count())) { console.log(`VOICES none to press ${what}`); continue; }
      await opener.scrollIntoViewIfNeeded(); await opener.click(); await page.waitForSelector('#voicing[open]'); await page.waitForTimeout(600);
      const now = await page.evaluate(() => { const one = [...document.querySelectorAll('#voicing .voicing-one')].find((li) => li.offsetHeight), at = one.getBoundingClientRect(), panel = document.getElementById('voicing').getBoundingClientRect(); return { top: Math.round(at.top), foot: Math.round(at.bottom), panelFoot: Math.round(Math.min(panel.bottom, innerHeight)), size: document.documentElement.dataset.size ?? null, font: document.documentElement.dataset.font ?? null }; });
      const ok = now.top >= 0 && now.foot <= now.panelFoot; if (!ok) wrong++; console.log(`VOICES ${ok ? 'right' : 'WRONG'} ${what}: ${JSON.stringify(now)}`);
      if (width === 844) await page.screenshot({ path: `${out}/${engine}-${letters}.jpg`, type: 'jpeg', quality: 55 });
    } catch (fault) { wrong++; console.log(`VOICES WRONG ${what}: ${fault.message.split('\n')[0]}`); }
    await context.close();
  }
})));
for (const browser of Object.values(engines)) await browser.close(); console.log(`${wrong} wrong`); process.exit(0);
