// A photo of a letter goes in the box: the black pen goes over the name and address by itself. On the front page's box, and by Reelie's own key; a phone (Chromium slowed four times, and WebKit) and a laptop; a recipe, which must not bring it
import { SIZES, launch, open, wait, webkit } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], here = 'http://localhost:8792/', photo = (name) => `visits/pen-${name}.jpg`;
const look = (page) => page.evaluate(() => { const d = document.querySelector('dialog.pen'), c = d?.querySelector('canvas')?.getBoundingClientRect(), b = [...(d?.querySelectorAll('button') ?? [])].filter((one) => one.getClientRects().length).map((one) => `${one.textContent}${one.disabled ? ' (off)' : ''} ${Math.round(one.getBoundingClientRect().bottom)}`); return { open: Boolean(d?.open), title: d?.querySelector('h2')?.textContent, says: d?.querySelector('.pen-says')?.textContent, photo: c ? [c.left, c.top, c.width, c.height].map(Math.round) : null, keys: b, screen: [innerWidth, innerHeight], box: document.getElementById('mynotes-says')?.textContent, chip: document.querySelector('#mynotes-list .is-file')?.innerText?.replace(/\n+/g, ' | '), bubble: document.querySelector('.munch-bubble')?.textContent }; });
const go = async (browser, size, name, files, { slow = 1, by = 'box' } = {}) => {
  const { context, page } = await open(browser, size);
  try {
    if (slow > 1) { const cdp = await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
    await page.goto(here, { waitUntil: 'load' }); await wait(1200);
    await page.evaluate(() => { new MutationObserver(() => { if (document.querySelector('dialog.pen[open]') && !window.penAt) window.penAt = performance.now(); }).observe(document.body, { childList: true, subtree: true, attributes: true }); });
    if (by === 'reelie') { const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.munch-yours').filter({ visible: true }).first().click()]); await page.evaluate(() => { window.gave = performance.now(); }); await chooser.setFiles(files.map(photo)); }
    else { await page.evaluate(() => { window.gave = performance.now(); }); await page.setInputFiles('#mynotes-files', files.map(photo)); }
    await page.waitForFunction(() => window.penAt, null, { timeout: 15000 }).catch(() => {});
    for (const ms of [250, 500, 700, 900, 1800]) { await wait(ms); await page.screenshot({ path: `${out}/${name}-${ms}.png` }); }
    console.log(name, 'pen after', await page.evaluate(() => Math.round((window.penAt ?? NaN) - window.gave)), 'ms', JSON.stringify(await look(page)));
    if (await page.locator('dialog.pen').count()) {
      for (let i = 0; i < files.length; i++) { await page.locator('dialog.pen button.btn-gold').click(); await wait(900); await page.screenshot({ path: `${out}/${name}-done-${i}.png` }); }
    }
    await wait(1500); await page.screenshot({ path: `${out}/${name}-after.png` }); console.log(name, 'after', JSON.stringify(await look(page)));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const chrome = await launch(), safari = await launch(webkit);
await go(chrome, 'phone', 'phone-council', ['council'], { slow: 4 });
await go(safari, 'phone', 'iphone-tax', ['tax']);
await go(chrome, 1280, 'laptop-council', ['council']);
await go(chrome, 'phone', 'phone-soup', ['soup']);
await go(chrome, 'phone', 'phone-two', ['council', 'soup']);
await go(chrome, 'phone', 'reelie-council', ['council'], { by: 'reelie' });
await go(chrome, 1280, 'reelie-laptop', ['tax'], { by: 'reelie' });
await chrome.close(); await safari.close();
