// a stranger's whole time in my part of the site: every moment from pressing Make it to coming back the next day, in three browsers, pictures only
import { SIZES, launch, open, wait, chromium, firefox, webkit } from './lib8.mjs';
SIZES.iphone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }; SIZES.android = { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }; SIZES.laptop = { viewport: { width: 1366, height: 650 } };
const out = process.argv[2], home = 'http://localhost:8792/';
const go = async (what, browser, size) => {
  const { context, page } = await open(browser, size); let n = 0; const touch = size !== 'laptop', press = (one) => (touch ? one.tap({ timeout: 8000 }) : one.click({ timeout: 8000 }));
  const shot = async (as, more = {}) => { await page.screenshot({ path: `${out}/${what}-${String(++n).padStart(2, '0')}-${as}.png`, ...more }).catch((e) => console.log(what, as, e.message.split('\n')[0])); };
  const step = async (as, one) => { try { await one(); } catch (err) { console.log('STOPPED', what, as, err.message.split('\n').slice(0, 2).join(' ')); } await shot(as); };
  const keys = () => page.evaluate(() => [...document.querySelectorAll('button, a')].filter((one) => one.getClientRects().length && getComputedStyle(one).visibility !== 'hidden').map((one) => (one.innerText || one.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')).filter(Boolean).join(' | '));
  await page.goto(home, { waitUntil: 'load' }); await wait(1500);
  await step('typed', async () => { await page.locator('#make textarea').first().fill('Why do cats purr?'); await wait(1600); });
  await step('pressed', async () => { await press(page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first()); await page.waitForURL(/\/r\//, { timeout: 40000 }); await wait(700); });
  await wait(4000); await shot('wait-5s');
  await step('ready', async () => { await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 90000 }); await wait(1200); });
  await shot('ready-whole', { fullPage: true }); console.log(what, 'keys when ready:', await keys());
  await step('playing', async () => { await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(4500); });
  await step('paused', async () => { await press(page.locator('.reel canvas').first()); await wait(900); }); console.log(what, 'keys paused:', await keys());
  await step('end', async () => { await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(700); await page.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9)); await page.waitForFunction(() => { const e = document.querySelector('.reel-end'); return e && !e.hidden; }, null, { timeout: 60000 }); await wait(3000); });
  await shot('end-whole', { fullPage: true }); console.log(what, 'keys at the end:', await keys());
  await step('send', async () => { await press(page.getByRole('button', { name: /^Send it/ }).filter({ visible: true }).first()); await wait(1800); });
  await page.keyboard.press('Escape'); await wait(500);
  for (const [as, name] of [['save', /^(Save|Keep)/], ['voice', /voice|Imogen|reads/i], ['website', /website/i]]) { await step(as, async () => { const one = page.getByRole('button', { name }).filter({ visible: true }).first(); if (!await one.count()) throw new Error('no such key'); await one.scrollIntoViewIfNeeded(); await press(one); await wait(1600); }); await page.keyboard.press('Escape'); await wait(500); }
  await step('change', async () => { const box = page.locator('.mynotes textarea, #mynotes textarea').filter({ visible: true }).first(); await box.scrollIntoViewIfNeeded(); await box.fill('Shorter please, and say it for a child of six'); await wait(1200); });
  await step('changed-wait', async () => { const was = page.url(); await press(page.getByRole('button', { name: /^(Make it|Watch|Make|Change)/ }).filter({ visible: true }).last()); await page.waitForURL((u) => String(u) !== was, { timeout: 40000 }); await wait(2500); });
  await step('yours', async () => { await page.goto(`${home}yours`, { waitUntil: 'load' }); await wait(1800); }); await shot('yours-whole', { fullPage: true });
  await step('home-again', async () => { await page.goto(home, { waitUntil: 'load' }); await wait(1800); });
  await context.close();
};
for (const [what, kind, size] of [['iphone', webkit, 'iphone'], ['android', chromium, 'android'], ['laptop', firefox, 'laptop']]) { const browser = await launch(kind); await go(what, browser, size).catch((e) => console.log('STOPPED', what, e.message.split('\n')[0])); await browser.close(); }
