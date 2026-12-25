// Several photos of a letter on a slowed phone: how long until the pen is out, and until the next page may be done with, for somebody who presses as soon as they can
import { SIZES, firefox, launch, open, wait, webkit } from './lib8.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], here = 'http://localhost:8792/', photo = (name) => `visits/pen-${name}.jpg`;
const go = async (browser, name, files, { waits = 0, slow = 1 } = {}) => {
  const { context, page } = await open(browser, 'phone', browser.browserType().name() === 'firefox' ? { more: { isMobile: undefined } } : {}); let beside = 0; page.on('worker', () => { beside++; });
  try {
    if (slow > 1) { const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
    await page.goto(here, { waitUntil: 'load' }); await wait(1500);
    await page.evaluate(() => { const at = window.at = {}; let was = ''; setInterval(() => { const d = document.querySelector('dialog.pen[open]'); if (!d) { if (at.open && !at.shut) at.shut = performance.now(); return; } at.open ??= performance.now(); const [turn] = [...d.querySelectorAll('.pen-turn span')].map((one) => one.textContent), key = d.querySelector('button.btn-gold'), now = `${turn} ${key.textContent}${key.disabled ? ' off' : ''} "${d.querySelector('.pen-says').textContent}"`; if (now !== was) { was = now; (at.said ??= []).push([Math.round(performance.now() - window.gave), now]); } }, 20); });
    const chooses = page.waitForEvent('filechooser', { timeout: 15000 }); await page.locator('#mynotes-file').click(); const chooser = await chooses; await wait(2500); await page.evaluate(() => { window.gave = performance.now(); }); await chooser.setFiles(files.map(photo));
    await page.waitForFunction(() => window.at?.open, null, { timeout: 40000 }).catch(() => {});
    for (let i = 0; i < files.length * 2 && await page.locator('dialog.pen[open]').count(); i++) { await wait(waits || 700); if (i === 1) await page.screenshot({ path: `${out}/${name}-second.png` }); await page.locator('dialog.pen button.btn-gold:not([disabled])').click({ timeout: 30000 }).catch(() => {}); }
    await wait(2500); await page.screenshot({ path: `${out}/${name}-after.png` });
    console.log(name, 'beside the page:', beside, JSON.stringify(await page.evaluate(() => ({ open: Math.round((window.at.open ?? NaN) - window.gave), shut: Math.round((window.at.shut ?? NaN) - window.gave), said: window.at.said, box: document.querySelector('#mynotes-says')?.textContent })), null, 1));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
};
for (const [who, browser] of [['chrome', await launch()], ['safari', await launch(webkit)], ['firefox', await launch(firefox)]]) {
  await go(browser, `${who}-one`, ['council']); await go(browser, `${who}-two`, ['council', 'tax']); await go(browser, `${who}-four`, ['council', 'tax', 'council', 'tax']);
  if (who === 'chrome') await go(browser, `${who}-slow-two`, ['council', 'tax'], { slow: 4 });
  await browser.close();
}
