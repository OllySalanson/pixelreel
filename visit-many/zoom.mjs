import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
// By keyboard alone at 200% and 400% zoom on a laptop: what has the focus is in sight, and nothing lies over it
const WHERE = () => {
  const el = document.activeElement; if (!el || el === document.body) return null;
  const rects = [...el.getClientRects()].filter((r) => r.width > 2 && r.height > 2), name = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.classList[0] ? '.' + el.classList[0] : ''} "${(el.getAttribute('aria-label') || el.textContent || el.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 34)}"`;
  if (!rects.length) return { name, bad: 'has no size' };
  let seen = 0, all = 0, over = ''; const r = rects.sort((a, b) => b.width * b.height - a.width * a.height)[0];
  for (let i = 1; i < 8; i++) for (let j = 1; j < 6; j++) { const x = r.left + r.width * i / 8, y = r.top + r.height * j / 6; all++; if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue; const hit = document.elementFromPoint(x, y); if (hit && (hit === el || el.contains(hit) || hit.contains(el) || el.labels && [...el.labels].some((l) => l.contains(hit)))) seen++; else if (hit) over ||= `${hit.tagName.toLowerCase()}.${hit.classList[0] ?? ''}`; }
  return { name, seen: Math.round(100 * seen / all), high: Math.round(r.height), wide: Math.round(r.width), top: Math.round(r.top), over };
};
const FIXED = () => [...document.querySelectorAll('body *')].filter((el) => ['fixed', 'sticky'].includes(getComputedStyle(el).position) && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((el) => { const r = el.getBoundingClientRect(), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0), w = Math.min(r.right, innerWidth) - Math.max(r.left, 0); return h > 0 && w > innerWidth * 0.5 && h > innerHeight * 0.2 ? `${el.tagName.toLowerCase()}.${el.classList[0] ?? ''} ${Math.round(100 * h / innerHeight)}%` : null; }).filter(Boolean);
const ways = [['home', '/'], ['wall', '/examples'], ['how', '/how'], ['prices', '/plans'], ['answer', '/watch/why-does-popcorn-pop'], ['claude', '/claude'], ['privacy', '/privacy'],
  ['easier', '/terms', '.foot-key[data-open="comfort"]'], ['country', '/terms', '.foot-key[data-open="place"]'], ['signin', '/plans', '.top a.btn:last-of-type, .top [data-open="account"], .top button.btn']];
for (const [zoom, width, height] of [['200%', 640, 360], ['400%', 320, 180], ['400% tall', 320, 256]]) for (const [name, path, open] of ways) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', reducedMotion: 'reduce' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(8000);
  try {
    await page.goto(site + path); await page.evaluate(() => document.fonts.ready); await wait(400);
    if (open) { const key = page.locator(open).first(); await key.focus(); await page.keyboard.press('Enter'); await wait(500); await page.screenshot({ path: `${out}/${name}-${width}x${height}.png` }); }
    const side = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), bad = [], seen = new Set(); let steps = 0;
    for (; steps < 90; steps++) { await page.keyboard.press('Tab'); await wait(60); const at = await page.evaluate(WHERE); if (!at) { if (steps > 5) break; continue; } if (seen.has(at.name) && seen.size > 4 && steps > 60) break; if (!seen.has(at.name) && (at.bad || at.seen < 60 && at.high < height * 0.8)) { bad.push(`${at.name} ${at.bad ?? `${at.seen}% seen, ${at.wide}x${at.high} at ${at.top}${at.over ? ` under ${at.over}` : ''}`}`); if (bad.length === 1) await page.screenshot({ path: `${out}/bad-${name}-${width}x${height}.png` }); } seen.add(at.name); }
    console.log(zoom, name, 'steps', steps, 'keys', seen.size, 'side', side, 'pinned', JSON.stringify(await page.evaluate(FIXED)), bad.length ? `BAD ${JSON.stringify(bad.slice(0, 8))}` : 'all in sight');
  } catch (error) { console.log(zoom, name, 'MISSED', error.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
