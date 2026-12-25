// A letter of two pages, whole, on the newest site, in three browsers: the paperclip, the pen, what is sent, the wait, the reel, its end; then the pen opened again by keyboard, all taken back, and the X
import { writeFileSync } from 'node:fs';
import { SIZES, launch, open, wait, chromium, firefox, webkit } from './lib8.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }; SIZES.small = { viewport: { width: 390, height: 664 } };
const out = process.argv[2], at = 'http://localhost:8792/', letter = ['visits/pen-hospital.jpg', 'visits/pen-table.jpg'];
const choose = async (page, files) => { const chooses = page.waitForEvent('filechooser', { timeout: 15000 }); await page.locator('#mynotes-file').click(); await (await chooses).setFiles(files); };
const through = async (page, say) => { for (let i = 0; i < 4; i++) { const key = page.locator('dialog[open] button').filter({ hasText: /^(Done|Next|Next page)$/ }).filter({ visible: true }).last(); if (!await key.count()) break; await say(`pen-${i + 1}`); await key.click(); await wait(700); } };
const go = async (what, browser, size) => {
  const name = `${what}-${size}`, { context, page } = await open(browser, size); let n = 0; const sent = [];
  const shot = async (as) => { await page.screenshot({ path: `${out}/${name}-${String(++n).padStart(2, '0')}-${as}.png` }); };
  await page.route('**/try', async (route) => { const body = route.request().postData(); if (body) sent.push(body); await route.continue(); });
  try {
    await page.goto(at, { waitUntil: 'load' }); await wait(1500);
    const t0 = Date.now(); await choose(page, letter); await page.locator('.pen-says').waitFor({ timeout: 30000 }); console.log(name, 'the pen is out after', Date.now() - t0, 'ms'); await wait(4500);
    await through(page, shot); await wait(500); await shot('in-the-box');
    console.log(name, 'the box says:', (await page.locator('.mynotes-item, .mynotes-given').filter({ visible: true }).allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ').slice(0, 200));
    await page.getByRole('button', { name: /^(Make it|Watch the answer|Explain it)/ }).filter({ visible: true }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 40000 }); const t1 = Date.now(); await wait(1500); await shot('wait');
    const data = /"data":"([^"]+)"/.exec(sent.at(-1) ?? '')?.[1] ?? /base64,([^"]+)"/.exec(sent.at(-1) ?? '')?.[1]; console.log(name, 'asked', sent.length, 'times, a picture in it:', data ? Math.round(data.length * 0.75 / 1024) + ' KB' : 'NONE ' + (sent.at(-1) ?? '').slice(0, 120)); if (data) writeFileSync(`${out}/${name}-sent.jpg`, Buffer.from(data, 'base64'));
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 90000 }); console.log(name, 'waited', Math.round((Date.now() - t1) / 1000), 's'); await shot('ready');
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(1500); await page.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
    await page.waitForFunction(() => { const e = document.querySelector('.reel-end'); return e && !e.hidden; }, null, { timeout: 60000 }); await wait(2500); await shot('end');
    // and again: by keyboard, all taken back, then taken off
    await page.goto(at, { waitUntil: 'load' }); await wait(1200); console.log(name, 'back home, still in the box:', await page.locator('.pen-key, [class*=pen]').filter({ visible: true }).count());
    await choose(page, letter.slice(0, 1)); await page.locator('.pen-says').waitFor({ timeout: 30000 }); await wait(4000);
    for (let i = 0; i < 4; i++) { const undo = page.getByRole('button', { name: 'Undo' }); if (!await undo.isEnabled()) break; await undo.focus(); await page.keyboard.press('Enter'); await wait(250); }
    await shot('taken-back'); await page.keyboard.press('Escape'); await wait(900); await shot('escaped');
    console.log(name, 'after Escape: open', await page.locator('dialog[open]').count(), 'focus on', await page.evaluate(() => (document.activeElement?.textContent || document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName || '').trim().slice(0, 60)));
    await page.getByRole('button', { name: /take .*off|remove/i }).filter({ visible: true }).first().click({ timeout: 4000 }).catch((e) => console.log(name, 'no X', e.message.split('\n')[0])); await wait(500); await shot('off');
    console.log(name, 'wide', await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth].join(' of ')));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await shot('stopped').catch(() => {}); }
  await context.close();
};
for (const [what, kind, sizes] of [['chrome', chromium, ['phone', 1280]], ['safari', webkit, ['phone']], ['firefox', firefox, ['small']]]) { const browser = await launch(kind); for (const size of sizes) await go(what, browser, size); await browser.close(); }
