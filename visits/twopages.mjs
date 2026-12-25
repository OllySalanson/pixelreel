// Page two of a letter, with only a name and a number in its corner: added with page one, and photographed a minute later. Before (main's pen) and now
import { SIZES, launch, open, wait, chromium, webkit } from './lib8.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true };
const [out, as] = process.argv.slice(2), at = 'http://localhost:8792/', front = 'visits/pen-hospital.jpg', back = 'visits/pen-back.jpg';
const choose = async (page, files) => { const chooses = page.waitForEvent('filechooser', { timeout: 15000 }); await page.locator('#mynotes-file').click(); await (await chooses).setFiles(files); };
const go = async (what, browser, size) => {
  for (const [way, ...presses] of [['together', [front, back]], ['back-first', [back, front]], ['later', [front], [back]]]) {
    const name = `${what}-${size}-${way}-${as}`, { context, page } = await open(browser, size); let n = 0;
    const shot = async (it) => { await page.screenshot({ path: `${out}/${name}-${++n}-${it}.png` }); };
    try {
      await page.goto(at, { waitUntil: 'load' }); await wait(1200);
      for (const files of presses) {
        await choose(page, files); const there = await page.locator('.pen-says').waitFor({ timeout: 12000 }).then(() => true, () => false); console.log(name, files.length, 'chosen, the pen opens:', there);
        if (!there) { await shot('no-pen'); continue; }
        for (let i = 0; i < 4; i++) { await wait(3600); const key = page.locator('dialog[open] button').filter({ hasText: /^(Done|Next|Next page)$/ }).filter({ visible: true }).last(); if (!await key.count()) break; await shot('pen'); console.log(name, 'says', (await page.locator('.pen-says').innerText()).replace(/\s+/g, ' ')); await key.click(); await wait(700); }
      }
      await shot('box');
    } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await shot('stopped').catch(() => {}); }
    await context.close();
  }
};
for (const [what, kind, sizes] of [['chrome', chromium, ['phone', 1280]], ['safari', webkit, ['phone']]]) { const browser = await launch(kind); for (const size of sizes) await go(what, browser, size); await browser.close(); }
