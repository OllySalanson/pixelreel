import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const HEAD = { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' };
const KINDS = { plain: [390, 844, {}, true], big: [390, 844, { font: 'opendyslexic', size: '3', space: '3' }, true], small: [320, 568, { font: 'opendyslexic', size: '1', space: '3' }, true], night: [390, 844, { paper: 'night', size: '2' }, true], zoomed: [683, 384, { paper: 'night' }, false], laptop: [1366, 768, {}, false] };
// what a picky eye would mark: words cut off or lying over other words, keys too small for a finger, and the page wider than the screen
const LOOK = () => {
  const seen = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('.sr-only, [hidden], svg, canvas'), cut = [], small = [], over = [], boxes = [];
  for (const el of document.querySelectorAll('main *, header *, footer *')) {
    if (!seen(el)) continue; const style = getComputedStyle(el), words = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (words) {
      if ((style.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) || (style.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 3)) cut.push(el.innerText.trim().slice(0, 40));
      const range = document.createRange(); for (const n of el.childNodes) if (n.nodeType === 3 && n.data.trim()) { range.selectNodeContents(n); for (const r of range.getClientRects()) if (r.width > 3) { if (r.right > innerWidth + 1 || r.left < -1) over.push(`off the side: ${n.data.trim().slice(0, 30)}`); boxes.push([el, r]); } }
    }
    if (el.matches('a, button, input, summary')) { const r = el.getBoundingClientRect(); if (r.width && (r.height < 24 || r.width < 24) && style.display !== 'inline') small.push(`${(el.innerText || el.getAttribute('aria-label') || el.id).trim().slice(0, 24)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < Math.min(boxes.length, i + 90); j++) { const [a, p] = boxes[i], [b, q] = boxes[j]; if (a === b || a.contains(b) || b.contains(a)) continue; const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 4 && h > Math.min(p.height, q.height) * 0.45) over.push(`${a.innerText.trim().slice(0, 24)} | ${b.innerText.trim().slice(0, 24)}`); }
  return { wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight, cut: [...new Set(cut)].slice(0, 8), small: [...new Set(small)].slice(0, 8), over: [...new Set(over)].slice(0, 8) };
};
for (const [kind, [width, height, comfort, mobile]] of Object.entries(KINDS)) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', ...(mobile ? { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' } : {}) });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((kept) => { if (Object.keys(kept).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)); }, comfort);
  const page = await context.newPage(), errors = []; page.setDefaultTimeout(15000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
  const say = async (name) => { console.log(kind, name, JSON.stringify(await page.evaluate(LOOK)), JSON.stringify(errors.splice(0))); await page.evaluate(() => scrollTo(0, 0)); await wait(300); await page.screenshot({ path: `${out}/${kind}-${name}.jpg`, type: 'jpeg', quality: 42, fullPage: true }); };
  const down = () => page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 60)); } });
  for (const [name, path] of [['popcorn', '/watch/why-does-popcorn-pop'], ['song', '/watch/why-do-songs-get-stuck-in-your-head'], ['wall', '/examples'], ['home', '/']]) try { await page.goto(site + path); await wait(1200); await down(); await wait(400); await say(name); } catch (err) { console.log(kind, name, 'FELL', err.message.split('\n')[0]); }
  // from the wall to an answer, played, and back: the wall where it was
  try { await page.goto(`${site}/examples`); await wait(900); const one = page.locator('a.asked-one').nth(20); await one.scrollIntoViewIfNeeded(); await wait(500); const was = await page.evaluate(() => Math.round(scrollY)); const href = await one.getAttribute('href'); await one.click(); await wait(2500);
    console.log(kind, 'pressed', href, 'at', await page.evaluate(() => location.pathname), 'plays', await page.evaluate(() => document.querySelector('.reel')?.className), JSON.stringify(errors.splice(0))); await page.goBack(); await wait(1200); console.log(kind, 'back at', await page.evaluate(() => location.pathname + ' ' + Math.round(scrollY)), 'was', was); } catch (err) { console.log(kind, 'PRESS', err.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
