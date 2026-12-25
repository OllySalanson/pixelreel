import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch();
for (const [name, width, height] of [['phone', 390, 844], ['laptop', 1280, 800]]) {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: 'reduce', serviceWorkers: 'block' })).newPage(); await page.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await page.goto(site + '/not-a-page'); await page.waitForTimeout(800); await page.screenshot({ path: `${out}/lost-${name}.png` });
  console.log(name, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('main span, main a')].filter((el) => el.textContent.trim() === '>').map((el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return { html: el.parentElement.outerHTML.slice(0, 300), hidden: el.closest('[aria-hidden]') ? 'aria-hidden' : '', at: [r.left, r.top, r.width, r.height].map(Math.round), color: s.color, back: s.backgroundColor }; }))));
  await page.goto(site + '/how'); await page.waitForTimeout(800); console.log(name, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('p')].filter((el) => /We are writing to provide/.test(el.textContent)).map((el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return { up: el.parentElement.className, hidden: el.closest('[aria-hidden]') ? 'aria-hidden' : '', at: [r.left, r.top + scrollY, r.width, r.height].map(Math.round), color: s.color, back: getComputedStyle(el.parentElement).backgroundColor }; }))));
  const it = page.locator('p', { hasText: 'We are writing to provide' }).last(); await it.scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/letter-${name}.png` });
}
await browser.close();
