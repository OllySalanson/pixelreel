// The prices page as it opens, and with each ticket pointed at, on a laptop and on phones.
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const LOOKS = [['laptop', chromium, { viewport: { width: 1280, height: 800 } }], ['phone', chromium, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['iphone', webkit, { ...devices['iPhone 13'] }], ['wide', chromium, { viewport: { width: 1920, height: 1080 } }]];
await Promise.all(LOOKS.map(async ([name, engine, how]) => {
  const browser = await engine.launch();
  try {
    const c = await browser.newContext({ ...how, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site }); await c.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await c.newPage(); page.on('pageerror', (f) => console.log(`${name}: page error: ${f.message}`)); page.on('console', (m) => { if (m.type() === 'error') console.log(`${name}: ${m.text().slice(0, 200)}`); });
    await page.goto('/plans', { waitUntil: 'load' }); await page.waitForTimeout(2600); await page.screenshot({ path: `${out}/${name}-0.png` });
    for (const n of [1, 2]) { await page.locator('.ticket:visible').nth(n).dispatchEvent('pointerover'); await page.waitForTimeout(2300); await page.screenshot({ path: `${out}/${name}-${n}.png` }); }
    console.log(name, JSON.stringify(await page.evaluate(() => ({ bar: document.querySelector('.top').offsetHeight, tall: document.querySelector('.box-office').offsetHeight, keys: [...document.querySelectorAll('.ticket-tear')].map((k) => Math.round(k.getBoundingClientRect().bottom)), wide: document.documentElement.scrollWidth, words: document.querySelector('.box-office').innerText.replace(/\s+/g, ' ') }))));
    if (name === 'laptop') await page.screenshot({ path: `${out}/${name}-whole.png`, fullPage: true });
  } catch (e) { console.log(name, 'FAILED', e.message.slice(0, 300)); } finally { await browser.close(); }
}));
