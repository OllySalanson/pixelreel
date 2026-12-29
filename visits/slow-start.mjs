// When the home page can be used on slow internet, for somebody there for the first time
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const browser = await chromium.launch();
for (let n = 1; n <= 3; n++) {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 60_000, uploadThroughput: 30_000 });
  let bytes = 0; cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  const t = Date.now(), at = {}, mark = (what) => { at[what] ??= `${((Date.now() - t) / 1000).toFixed(1)}s ${Math.round(bytes / 1000)}KB`; };
  page.goto(site).then(() => mark('all loaded')).catch(() => {});
  while (Date.now() < t + 40_000 && !at['all loaded']) {
    const now = await page.evaluate(() => { const box = document.querySelector('#mynotes-box'), make = document.querySelector('#mynotes-make'); return { box: Boolean(box?.checkVisibility()), awake: Boolean(make && !make.disabled && 'scripts' in document.documentElement.dataset) }; }).catch(() => ({}));
    if (now.box) { if (!at.box) await page.screenshot({ path: `${out}/${n}-box.png` }); mark('box'); }
    if (now.awake) mark('awake');
    await wait(100);
  }
  // typed and pressed as soon as the box is there, before everything has come
  const again = await context.browser().newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, locale: 'en-GB' });
  await again.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const early = await again.newPage(), wire = await again.newCDPSession(early);
  await wire.send('Network.enable'); await wire.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 60_000, uploadThroughput: 30_000 });
  const from = Date.now(); early.goto(site).catch(() => {});
  await early.waitForSelector('#mynotes-box', { state: 'visible' }); await early.locator('#mynotes-box').tap({ noWaitAfter: true }); await early.keyboard.type(`Why is the sky blue over Borin${n}?`);
  const pressed = Date.now(); await early.locator('#mynotes-make').tap({ noWaitAfter: true });
  let page2 = null; while (Date.now() < pressed + 45_000 && !page2) { if (/\/r\//.test(early.url())) page2 = Date.now(); await wait(100); }
  at.pressed = `${((pressed - from) / 1000).toFixed(1)}s`; at['its page after the press'] = page2 ? `${((page2 - pressed) / 1000).toFixed(1)}s` : 'never'; await early.screenshot({ path: `${out}/${n}-early.png` });
  console.log(`slow ${n}`, JSON.stringify(at));
  await context.close(); await again.close();
}
await browser.close();
