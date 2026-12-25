// How soon a page is awake on a slowed phone: before (8790) and with the reel page's own code on that page alone (8792), turn about.
import { launch, open, wait } from './lib.mjs';
const browser = await launch(), reel = {};
for (const port of [8790, 8792]) {
  const { page, context } = await open(browser, 390, { more: { serviceWorkers: 'block' } });
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(1200);
  await page.locator('#make textarea').first().fill('Why do cats purr?'); await wait(1500); await page.locator('#mynotes-make').click({ timeout: 8000 });
  await page.waitForURL(/\/r\//, { timeout: 40000 }); reel[port] = new URL(page.url()).pathname; await wait(45000); await context.close();
}
const times = {}, add = (key, value) => (times[key] ??= []).push(value);
for (let turn = 0; turn < 9; turn++) for (const port of turn % 2 ? [8792, 8790] : [8790, 8792]) for (const path of ['/', '/plans', '/watch/gas-meter', reel[port]]) {
  const { page, context } = await open(browser, 390, { more: { serviceWorkers: 'block' } });
  await page.addInitScript(() => { new MutationObserver(() => { if (document.documentElement?.dataset.ready && !window.awake) window.awake = performance.now(); }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-ready'] }); });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(`http://localhost:${port}${path}`, { waitUntil: 'commit' }); await page.waitForFunction(() => window.awake, null, { timeout: 60000 });
  await wait(300); const [awake, bytes, files, title] = await page.evaluate(() => { const js = performance.getEntriesByType('resource').filter(({ name }) => name.endsWith('.js')); return [window.awake, js.reduce((n, { transferSize }) => n + transferSize, 0), js.length, document.querySelector('.reel-title')?.innerText]; });
  add(`${path === reel[port] ? 'a reel' : path} ${port === 8790 ? 'before' : 'after'}`, awake); if (turn === 0) console.log(port, path.slice(0, 20), 'scripts', files, 'bytes', bytes, title); await context.close();
}
for (const [key, all] of Object.entries(times)) { const s = all.toSorted((a, b) => a - b); console.log(key, 'middle', Math.round(s[4]), 'from', Math.round(s[0]), 'to', Math.round(s[8])); }
await browser.close();
