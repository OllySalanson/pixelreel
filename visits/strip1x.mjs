// the end of a reel somebody typed: main beside the branch, at every size, still, big letters, full screen; and where who to ring stands
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch();
const TESTS = [
  ['main', 'phone', 'sky', 'Why is the sky blue?'], ['branch', 'phone', 'sky', 'Why is the sky blue?', { film: true }], ['main', 1280, 'sky', 'Why is the sky blue?'], ['branch', 1280, 'sky', 'Why is the sky blue?', { film: true }], ['branch', 1366, 'sky', 'Why is the sky blue?'], ['branch', 1920, 'sky', 'Why is the sky blue?'], ['branch', 820, 'sky', 'Why is the sky blue?'],
  ['branch', 320, 'sky', 'Why is the sky blue?'], ['branch', 320, 'big', 'Why is the sky blue?', { comfort: { size: '3', font: 'opendyslexic', space: '3' } }], ['branch', 'phone', 'still', 'Why is the sky blue?', { more: { reducedMotion: 'reduce' } }], ['branch', 'phone', 'hits', 'my husband hits me'], ['branch', 'phone', 'full', 'Why is the sky blue?', { full: true }]
];
for (const [which, size, name, ask, { comfort = null, more = {}, film = false, full = false } = {}] of TESTS) {
  const { context, page } = await open(browser, size, { comfort, more: { serviceWorkers: 'block', ...more } }), at = `${which}-${size}-${name}`, HOME = which === 'main' ? 'http://localhost:8790' : 'http://localhost:8791';
  try {
    await page.goto(`${HOME}/`, { waitUntil: 'load' }); await wait(600); await page.locator('#make textarea').first().fill(ask); await wait(1500);
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await wait(1300); await key.click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 90000 }); await wait(800);
    if (full) await page.locator('.reel-full, [data-full]').first().click({ timeout: 5000 }).catch((e) => console.log(at, 'no full key', e.message.split('\n')[0]));
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(900);
    await page.evaluate(() => { const p = document.querySelector('.reel').pixelreel.player, all = p.durations?.reduce?.((a, b) => a + b, 0) ?? 1e9; p.seek?.(Number.isFinite(all) ? all - 1500 : 1e9); }); if (film) for (let i = 0; i < 40; i++) { if (await page.evaluate(() => !document.querySelector('.reel-end')?.hidden)) break; await wait(50); }
    if (film) for (let i = 0; i < 7; i++) await page.locator('.reel').first().screenshot({ path: `${out}/${at}-film-${i}.png` });
    await page.waitForFunction(() => { const e = document.querySelector('.reel-end'); return e && !e.hidden; }, null, { timeout: 60000 }); await wait(2500); await page.screenshot({ path: `${out}/${at}.png` });
    console.log(at, JSON.stringify(await page.evaluate(() => { const r = document.querySelector('.reel'), e = document.querySelector('.reel-end'); return { marks: [...r.classList].filter((c) => /end|after/.test(c)), after: r.dataset.after, end: e.innerText.replace(/\s+/g, ' ').slice(0, 160), under: document.querySelector('.reel-words, .reel-say')?.innerText?.slice(0, 120), wide: document.documentElement.scrollWidth - innerWidth }; })));
    if (size === 'phone' && !full) { await page.locator('.reel-back, [data-back], button:has-text("Back")').first().click({ timeout: 4000 }).catch((e) => console.log(at, 'Back', e.message.split('\n')[0])); await wait(900); await page.screenshot({ path: `${out}/${at}-back.png` }); }
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${at}-stopped.png` }).catch(() => {}); }
  await context.close();
}
await browser.close();
