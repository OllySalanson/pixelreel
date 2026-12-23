// A visit that only looks: where a press on Make a reel in the bar, and Make your own at the end of the example, lands on the home page.
/* global document, innerHeight, scrollTo, scrollY */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
const browsers = { webkit: await webkit.launch(), chromium: await chromium.launch() };
await Promise.all([['iPhone 13', 'webkit', devices['iPhone 13']], ['iPhone SE 1st', 'webkit', devices['iPhone SE']], ['Pixel 7', 'chromium', devices['Pixel 7']], ['laptop 1366x650', 'chromium', { viewport: { width: 1366, height: 650 } }], ['laptop 1440x900', 'webkit', { viewport: { width: 1440, height: 900 } }]].map(async ([name, engine, look]) => {
  const context = await browsers[engine].newContext({ ...look, locale: 'en-GB' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  await page.goto(`${site}/`);
  await page.waitForTimeout(1500);
  for (const [from, y] of [['the top', 0], ['further down', 1500]]) {
    await page.evaluate((to) => { document.activeElement?.blur(); scrollTo({ top: to, behavior: 'instant' }); }, y);
    await page.waitForTimeout(400);
    const was = await page.evaluate(() => scrollY);
    await page.locator('header.top a[href$="#make"]:visible').first().click();
    await page.waitForTimeout(1500);
    const now = await page.evaluate(() => { const at = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }; return { bar: at('.top')[1], title: at('#mynotes-title'), line: at('#mynotes-box'), makeIt: at('#mynotes-make'), promises: at('#mynotes .promises'), foot: innerHeight, down: Math.round(scrollY), keyboardIn: document.activeElement.id }; });
    note(`${name}, from ${from} (${Math.round(was)} down):`, JSON.stringify(now));
    await page.screenshot({ path: `${out}/home-${name.replaceAll(' ', '-')}-${y}.png` });
  }
  await context.close();
}));
await Promise.all(Object.values(browsers).map((one) => one.close()));
