// A stranger on the prices page. Works in any Playwright, new or old: node prices.mjs <site> <out> <engine> <looks,...>
import { createRequire } from 'node:module';
const [site, out, engine = 'chromium', which = 'phone,small,side,laptop,window,still'] = process.argv.slice(2);
let play; try { play = await import('playwright'); } catch { play = createRequire('/work/visit.mjs')('playwright'); }
const browser = await (play[engine] ?? play.default[engine]).launch(), tag = process.env.TAG ?? engine;
const touch = { isMobile: engine !== 'firefox', hasTouch: true, deviceScaleFactor: 2 };
const LOOKS = { phone: { viewport: { width: 390, height: 844 }, ...touch }, small: { viewport: { width: 360, height: 640 }, ...touch }, side: { viewport: { width: 844, height: 390 }, ...touch }, laptop: { viewport: { width: 1280, height: 720 } }, window: { viewport: { width: 1366, height: 600 } }, still: { viewport: { width: 390, height: 844 }, ...touch, reducedMotion: 'reduce' }, stilllap: { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' } };
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const name of which.split(',')) {
  const look = LOOKS[name], context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), faults = [];
  try {
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    page.on('pageerror', (e) => faults.push(e.message.slice(0, 160)));
    const shot = (what) => page.screenshot({ path: `${out}/${tag}-${name}-${what}.png` });
    await page.goto(`${site}/plans`); await rest(700); await shot('1-soon'); await rest(4500); await shot('2-five');
    const facts = await page.evaluate(() => { const b = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { sideways: document.documentElement.scrollWidth - innerWidth, title: b(document.querySelector('#plans-title')), lead: b(document.querySelector('.sofa-lead')), asks: document.querySelector('.sofa-asks').hidden ? 'hidden' : [b(document.querySelector('.sofa-asks')), document.querySelector('.sofa-asks').innerText], keys: [...document.querySelectorAll('.seat .btn')].filter((el) => el.offsetWidth).map((el) => [el.innerText.trim(), ...b(el)]), seats: [...document.querySelectorAll('.seat')].filter((el) => el.offsetWidth).map((el) => [el.dataset.seat, el.innerText.replace(/\s+/g, ' ')]), drawn: 'drawn' in document.querySelector('.sofa').dataset }; });
    console.log(tag, name, JSON.stringify(facts));
    const spot = (who) => page.evaluate((who) => { const el = [...document.querySelectorAll(`[data-seat="${who}"]`)].find((one) => one.offsetWidth), r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top - 45]; }, who);
    if (!facts.drawn) console.log(tag, name, 'NOBODY IS DRAWN');
    else for (const who of ['child', 'cat', 'adult']) {
      const [x, y] = await spot(who);
      if (look.hasTouch) await page.touchscreen.tap(x, y); else { await page.mouse.move(x + 40, y - 200); await page.mouse.move(x, y, { steps: 5 }); }
      await rest(900); await shot(`3-${who}-1`); await rest(1500); await shot(`3-${who}-2`);
      if (who === 'child') { await rest(7000); await shot('3-child-after'); if (!look.hasTouch) { await page.mouse.move(5, 5); } }
      else { if (look.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.move(5, 5); await rest(500); }
    }
    // from one to the next, as somebody going along them would, and on to a key
    const key = page.locator('.seat .btn:visible').nth(1), [x, y] = await spot('child');
    if (look.hasTouch) await page.touchscreen.tap(x, y); else await page.mouse.move(x, y);
    await rest(1700); await key.scrollIntoViewIfNeeded(); await shot('4-over-the-keys'); await key.click({ timeout: 4000 }); await rest(1600); await shot('5-key-pressed'); console.log(tag, name, 'after the key:', page.url(), (await page.locator('h1:visible, h2:visible').allInnerTexts()).slice(0, 4).join(' | '));
  } catch (e) { console.log(tag, name, 'STOPPED:', e.message.split('\n')[0]); }
  console.log(tag, name, 'faults:', faults.join(' | ') || 'none'); await context.close();
}
await browser.close();
