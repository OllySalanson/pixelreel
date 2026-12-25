// The whole of it on the newest site: the box, the wait, the reel, its end, under it, Send it, Your reels, the voices. A phone and a laptop, a question for fun and one of somebody's own
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch(), asks = { fun: 'why do cats purr', own: 'why has my gas bill gone up' };
const go = async (size, what) => {
  const name = `${size}-${what}`, { context, page } = await open(browser, size); let n = 0;
  const shot = async (as) => { await page.screenshot({ path: `${out}/${name}-${String(++n).padStart(2, '0')}-${as}.png` }); };
  try {
    await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(1500); await shot('home');
    const voice = page.locator('.voice-key, [aria-controls="voices"], button:has-text("Read by")').first();
    if (await voice.count()) { await voice.click(); await wait(900); await shot('voices'); await page.keyboard.press('Escape'); await wait(400); }
    await page.locator('#make textarea').first().fill(asks[what]); await wait(400); await shot('asked');
    await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 30000 }); const t0 = Date.now();
    for (const s of [1.5, 5, 10]) { await wait(Math.max(0, s * 1000 - (Date.now() - t0))); if (await page.evaluate(() => document.querySelector('.reel')?.classList.contains('is-waiting') ?? true)) await shot(`wait-${s}s`); }
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 90000 });
    await wait(500); await shot('ready'); console.log(name, 'waited', Math.round((Date.now() - t0) / 1000), 's');
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(2600); await shot('playing');
    await page.locator('.reel-screen').first().click({ position: { x: 60, y: 60 } }).catch(() => {}); await wait(700); await shot('paused');
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(400);
    await page.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
    await page.waitForFunction(() => { const e = document.querySelector('.reel-end'); return e && !e.hidden; }, null, { timeout: 60000 }); await wait(3500); await shot('end');
    for (let i = 1; i <= 3; i++) { await page.evaluate(() => scrollBy({ top: innerHeight * 0.85, behavior: 'instant' })); await wait(500); await shot(`under-${i}`); }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(300);
    const send = page.getByRole('button', { name: /^Send it/ }).filter({ visible: true }).first(); if (await send.count()) { await send.click(); await wait(1200); await shot('send'); await page.keyboard.press('Escape'); }
    await page.goto('http://localhost:8792/reels', { waitUntil: 'load' }).catch(() => {}); await wait(1500); await shot('yours');
    console.log(name, 'wide', await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth].join(' of ')), page.url());
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await shot('stopped').catch(() => {}); }
  await context.close();
};
await Promise.all([go('phone', 'fun'), go('phone', 'own')]); await Promise.all([go(1280, 'fun'), go(1280, 'own')]);
await browser.close();
