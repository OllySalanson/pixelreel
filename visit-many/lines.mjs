import { chromium } from 'playwright';
import { LASTING } from '../service/lasting.mjs';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
// headings and keys that take a whole line more than letters a twentieth smaller would, and any key or heading whose last line is one short word
const LOOK = () => {
  const found = [], range = document.createRange();
  const rows = (el) => { range.selectNodeContents(el); const tops = []; for (const r of range.getClientRects()) if (r.width > 1 && r.height > 4) { const m = r.top + r.height / 2; if (!tops.some((t) => Math.abs(t.m - m) < r.height * 0.45)) tops.push({ m, w: 0 }); const t = tops.find((x) => Math.abs(x.m - m) < r.height * 0.45); t.w += r.width; } return tops.sort((a, b) => a.m - b.m); };
  for (const el of document.querySelectorAll('h1, h2, h3, .floor-answer, .asked-line, .btn, .seat-many, .seat-price, .reel-title, nav a, footer a')) {
    if (el.closest('[hidden], template, dialog:not([open])') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || !el.textContent.trim()) continue;
    const now = rows(el); if (now.length < 2) continue;
    const size = parseFloat(getComputedStyle(el).fontSize), had = el.style.fontSize; el.style.setProperty('font-size', `${size * 0.95}px`, 'important'); const less = rows(el).length; el.style.fontSize = had;
    const words = el.textContent.trim().replace(/\s+/g, ' '), last = now.at(-1).w / Math.max(...now.map((t) => t.w));
    const key = el.matches('.btn, nav a, footer a');
    if (less < now.length || last < 0.22 || key) found.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : ''} "${words.slice(0, 46)}" ${now.length} lines${less < now.length ? `, ${less} at 95%` : ''}${last < 0.22 ? `, last ${Math.round(last * 100)}%` : ''}`);
  }
  return [...new Set(found)];
};
const pages = ['/', '/examples', '/how', '/plans', '/claude', '/press', '/privacy', '/terms', '/not-a-page', ...LASTING.map((name) => `/watch/${name}`)], all = new Map(); let looked = 0;
for (const width of [320, 344, 360, 375, 384, 390, 393, 412, 430, 768, 1024, 1280, 1440]) {
  const context = await browser.newContext({ viewport: { width, height: width < 700 ? 800 : 900 }, isMobile: width < 700, hasTouch: width < 700, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const turn = width === 344 || width === 384 || width === 393 ? pages.slice(0, 9) : [...pages];
  await Promise.all([1, 2, 3].map(async () => { const page = await context.newPage(); page.setDefaultTimeout(15000); while (turn.length) { const path = turn.shift(); try { await page.goto(site + path); await page.evaluate(() => document.fonts.ready); await wait(250); looked += 1; for (const one of await page.evaluate(LOOK)) { const key = `${path.startsWith('/watch/') ? '/watch' : path} ${one}`; all.set(key, [...(all.get(key) ?? []), width]); } if (path === '/examples' && width < 700) await page.screenshot({ path: `${out}/wall-${width}.jpg`, type: 'jpeg', quality: 60, clip: { x: 0, y: 0, width, height: 420 } }); } catch (error) { console.log('MISSED', width, path, error.message.split('\n')[0]); } } }));
  await context.close();
}
console.log(looked, 'pages looked at'); for (const [key, at] of [...all].sort()) console.log(key, '|', at.sort((a, b) => a - b).join(' '));
await browser.close();
