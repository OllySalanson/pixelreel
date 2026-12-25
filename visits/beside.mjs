// A finished reel's page as a first visitor has it, with the front door on: what stands beside the reel, before Send it and after; and what a screen reader is told while it is made.
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch();
const LETTER = 'Dear Sam Example,\nYour council tax for the year is £1,240. The first payment of £124 is due on 1 May. If you cannot pay, ring us on 01632 960123 before that day.\nYours sincerely,\nExampletown Council';
const shot = (page, name, more = {}) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 60, ...more });
for (const [size, kind, words] of [['phone', 'question', 'Why do cats purr?'], [1280, 'question', 'Why do cats purr?'], ['phone', 'letter', LETTER], [1280, 'letter', LETTER]]) {
  const at = `${size}-${kind}`, { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' }, init: { fn: () => {
    window.heard = [];
    document.addEventListener('DOMContentLoaded', () => { for (const el of document.querySelectorAll('[aria-live], [role=status], [role=alert]')) new MutationObserver(() => { const t = el.textContent.trim(); if (t && window.heard.at(-1)?.[1] !== t) window.heard.push([Math.round(performance.now() / 1000), t, el.id || el.className]); }).observe(el, { childList: true, characterData: true, subtree: true }); });
  } } });
  try {
    await page.goto('http://localhost:8790/', { waitUntil: 'load' }); await wait(1200);
    await page.locator('#make textarea').first().fill(words); await wait(1500);
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await wait(1200); await key.click();
    await page.waitForURL(/\/r\//, { timeout: 40000 }); await wait(1000);
    const stop = page.locator('.reel-stop'); if (await stop.isVisible().catch(() => false)) { await stop.focus(); console.log(at, 'keyboard on Stop'); }
    console.log(at, 'bar in the wait', JSON.stringify(await page.evaluate(() => { const b = document.querySelector('.reel-seek'); return [b.getAttribute('tabindex'), b.getAttribute('aria-disabled')]; })));
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 120000 }); await wait(1500);
    console.log(at, 'ready: keyboard on', await page.evaluate(() => document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName), 'bar', JSON.stringify(await page.evaluate(() => { const b = document.querySelector('.reel-seek'); return [b.getAttribute('tabindex'), b.getAttribute('aria-disabled')]; })));
    for (const [sec, t, who] of await page.evaluate(() => window.heard)) console.log(at, `heard ${sec}s [${who}]`, t.slice(0, 140));
    await page.evaluate(() => scrollTo(0, 0)); await wait(300); await shot(page, `${at}-1-ready`);
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(900);
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; r.seekTo(r.show.line.total - 1200); });
    await page.waitForFunction(() => document.querySelector('.reel').pixelreel.player.ended, null, { timeout: 60000 }); await wait(5000);
    await shot(page, `${at}-2-end`); await shot(page, `${at}-3-whole`, { fullPage: true });
    console.log(at, 'keys in order:', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('main button, main a, main summary')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').map((e) => [e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) || e.getAttribute('aria-label'), Math.round(e.getBoundingClientRect().left + scrollX), Math.round(e.getBoundingClientRect().top + scrollY)]).slice(0, 40))));
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); await shot(page, `${at}-stopped`).catch(() => {}); }
  await context.close();
}
await browser.close();
