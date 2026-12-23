// A visit that only looks: what a phone is handed at Send it (kept here, sent to nobody), links from two weeks ago, and how soon the first picture shows, live.
/* global document */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const context = async (browser, look) => {
  const c = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
  await c.addInitScript(() => {
    localStorage.setItem('pixelreel-count', 'off');
    globalThis.handed = [];
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
    Object.defineProperty(navigator, 'share', { value: async (what) => { globalThis.handed.push({ title: what.title, text: what.text, url: what.url, files: (what.files ?? []).map((f) => `${f.name} ${f.type} ${f.size}`) }); }, configurable: true });
  });
  return c;
};
for (const [name, engine, look] of [['android', chromium, devices['Pixel 7']], ['iphone', webkit, devices['iPhone 13']]]) {
  const browser = await engine.launch();
  const c = await context(browser, look);
  const page = await c.newPage();
  await page.goto(`${site}/r/G8a0ZQ94uCg6uGhiqAwxiw`);
  await page.waitForTimeout(3000);
  await page.locator('.watch-foot [data-send-it]').tap();
  await page.waitForTimeout(6000);
  await page.locator('.watch-foot [data-send-it]').tap();
  await page.waitForTimeout(1000);
  for (const what of await page.evaluate(() => globalThis.handed)) console.log(`NOTE ${name} handed: ${JSON.stringify(what)}`);
  for (const id of ['0wiBxWlRUe4FRjKhCf5BNw', 'TBq9hBJY1KxVKf52wvgG5w', 'iM3EmfRiAGW62OElExtYFA']) {
    const res = await page.goto(`${site}/r/${id}`);
    await page.waitForTimeout(3000);
    const big = page.locator('#watch .reel-big');
    if (await big.count()) await big.tap();
    await page.waitForTimeout(2500);
    console.log(`NOTE ${name} old link ${id}: ${res.status()} ${await page.title()} playing ${await page.evaluate(() => document.querySelector('#watch .reel')?.pixelreel?.player?.playing ?? null)}`);
  }
  await page.screenshot({ path: `${out}/${name}-gone.png` });
  await browser.close();
}
