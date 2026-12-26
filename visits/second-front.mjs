// A stranger on the first screen. Works in any Playwright: node second-front.mjs <site> <out> <engine> <looks,...>
import { createRequire } from 'node:module';
const [site, out, engine = 'chromium', which = 'phone,small,laptop'] = process.argv.slice(2);
let play; try { play = await import('playwright'); } catch { play = createRequire('/work/visit.mjs')('playwright'); }
const browser = await (play[engine] ?? play.default[engine]).launch(), tag = process.env.TAG ?? engine;
const touch = { isMobile: engine !== 'firefox', hasTouch: true, deviceScaleFactor: 2 };
const LOOKS = { phone: { viewport: { width: 390, height: 844 }, ...touch }, android: { viewport: { width: 412, height: 915 }, ...touch }, small: { viewport: { width: 375, height: 667 }, ...touch }, thin: { viewport: { width: 320, height: 568 }, ...touch }, side: { viewport: { width: 844, height: 390 }, ...touch }, tablet: { viewport: { width: 820, height: 1180 }, ...touch }, laptop: { viewport: { width: 1280, height: 720 } }, window: { viewport: { width: 1366, height: 600 } }, still: { viewport: { width: 390, height: 844 }, ...touch, reducedMotion: 'reduce' }, stilllap: { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }, noscript: { viewport: { width: 390, height: 844 }, ...touch, javaScriptEnabled: false } };
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const name of which.split(',')) {
  const look = LOOKS[name], context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), faults = [], say = (...what) => console.log(tag, name, ...what);
  try {
    if (name !== 'noscript') await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); window.moved = 0; try { new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.moved += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch { /* not in Safari */ } });
    page.on('pageerror', (e) => faults.push(e.message.slice(0, 160)));
    const shot = (what) => page.screenshot({ path: `${out}/${tag}-${name}-${what}.png` }), began = Date.now(), until = (ms) => rest(Math.max(0, began + ms - Date.now()));
    await page.goto(site, { waitUntil: 'commit' });
    for (const [at, what] of [[900, '1-first'], [1900, '2-second'], [3200, '3-third'], [6500, '4-six']]) { await until(at); await shot(what); }
    if (name === 'noscript') { say('faults:', faults.join(' | ') || 'none'); await context.close(); continue; }
    say(JSON.stringify(await page.evaluate(() => {
      const b = (q) => { const el = document.querySelector(q); if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
      return { sideways: document.documentElement.scrollWidth - innerWidth, high: innerHeight, moved: +window.moved.toFixed(3), film: b('.ff-frame'), watch: b('.ff-key'), pause: b('.ff-hold'), says: [b('.ff-says'), document.querySelector('.ff-says')?.innerText], yours: b('.ff-yours'), box: b('#mynotes-box'), make: b('#mynotes-go') ?? b('.mynotes-go'), playing: document.querySelector('#first-film')?.dataset.p ?? 'no', gold: [...document.querySelectorAll('.btn-gold')].filter((el) => el.offsetWidth && el.getBoundingClientRect().top < innerHeight).map((el) => el.innerText.trim().slice(0, 30)) };
    })));
    say('first screen says:', await page.evaluate(() => [...document.querySelectorAll('main *')].filter((el) => !el.children.length && el.innerText?.trim() && el.offsetWidth && el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0).map((el) => el.innerText.trim()).join(' / ').slice(0, 900)));
    const print = () => page.evaluate(() => { const c = document.querySelector('.ff-film'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0; return h; });
    if (!look.reducedMotion) {   // does the pause hold it, and does it go on
      const a = await print(); await rest(900); const c = await print(); await page.locator('.ff-hold').click({ timeout: 4000 }); await rest(300); const d = await print(); await rest(1200); const e = await print(); await shot('5-held'); await page.locator('.ff-hold').click({ timeout: 4000 }); await rest(900); const f = await print();
      say('moves by itself:', a !== c, 'the pause holds it:', d === e, 'and it goes on:', e !== f);
      const words = new Set(); for (let i = 0; i < 44; i++) { words.add(await page.locator('.ff-says').innerText()); if ([12, 24, 36].includes(i)) await shot(`6-later-${i}`); await rest(600); } say('words under it, in silence:', [...words].join(' / '));
    }
    await page.evaluate(() => scrollTo(0, 0)); await page.locator('.ff-press').click({ timeout: 5000 }); await rest(2500); await shot('7-watch'); await rest(5000); await shot('8-watch-later');
    say('watching:', await page.evaluate(() => { const d = document.querySelector('dialog[open]'); return d ? d.innerText.replace(/\s+/g, ' ').slice(0, 400) : `nothing open, at ${location.pathname}`; }), '| sound on:', await page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => [a.paused, a.muted, a.volume])));
    await page.keyboard.press('Escape'); await rest(900); await shot('9-back'); say('back, focus on:', await page.evaluate(() => `${document.activeElement?.className || document.activeElement?.tagName}`), 'open:', await page.evaluate(() => Boolean(document.querySelector('dialog[open]'))));
    await page.locator('#mynotes-box').fill('why do cats purr'); await rest(900); await shot('10-typed');
  } catch (e) { say('STOPPED:', e.message.split('\n')[0]); await page.screenshot({ path: `${out}/${tag}-${name}-stopped.png` }).catch(() => {}); }
  say('faults:', faults.join(' | ') || 'none'); await context.close();
}
if (which.includes('laptop') && engine === 'chromium') {   // does the page under the film move as its words change
  for (const [w, h] of [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [600, 900], [820, 1180], [1000, 700], [1024, 768], [1100, 600], [1180, 820], [1280, 720], [1366, 600], [1366, 768], [1440, 800], [1920, 1080]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London' });
    await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await page.goto(site); await rest(1200); await page.evaluate(() => document.fonts.ready);
    console.log(tag, 'words', w, h, JSON.stringify(await page.evaluate(() => { const says = document.querySelector('.ff-says'), under = document.querySelector('.mynotes-try-title, #mynotes-try-title') ?? document.querySelector('#mynotes-box'), at = (el) => Math.round(el.getBoundingClientRect().top + scrollY); return ['Count Dracula got this letter.', 'It is long, it is cross, and it says: do not ignore.', 'He drove over the Dartford Crossing at night, and forgot to pay.', 'Pay \u00a32.50 within 14 days, and the fine is cancelled.', 'After that it is \u00a372.50, and it can reach \u00a3105.', 'Pay the \u00a32.50. Or challenge it, if it is wrong.'].map((words) => { says.textContent = words; const box = document.querySelector('#mynotes-box'); return [at(under), at(box)].join(','); }); })));
    await page.close();
  }
}
await browser.close();
