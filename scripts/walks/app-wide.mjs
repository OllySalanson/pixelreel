// What on the app page is wider than a phone's screen, at each Easier reading setting that is? On live (never counted), or on the stand with STAND=1.
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const here = await stand(9000 + 3 * (Math.floor(Date.now() / 1000) % 60), AS_LIVE), browser = await browserOf();
const UA = { plain: undefined, android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36', iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1', facebook: 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.0;]' };
for (const [where, root] of [['live', 'https://pixelreel.pro'], ['this commit', here.url.replace(/\/$/, '')]]) for (const [who, userAgent] of Object.entries(UA)) for (const width of [390, 360]) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London', ...(userAgent ? { userAgent } : {}) }); await context.route(/google-analytics|googletagmanager/, (x) => x.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); await page.goto(`${root}/app`); await sleep(1500); const said = [];
  for (const [font, size, space] of [['lexend', 1, 1], ['lexend', 2, 1], ['lexend', 3, 3], ['atkinson', 2, 1], ['opendyslexic', 1, 3], ['opendyslexic', 3, 3]]) {
    const got = await page.evaluate(async ([f, s, p]) => { const h = document.documentElement; h.dataset.font = f; h.dataset.size = String(s); h.dataset.space = String(p); await new Promise((ok) => setTimeout(ok, 350)); const W = Math.min(innerWidth, screen.width), over = h.scrollWidth - W, wide = [...document.querySelectorAll('main *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > W + 1 && !e.closest('svg'); }).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').join('.')} ${Math.round(e.getBoundingClientRect().right - W)}px "${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}"`); return { over, wide: wide.slice(-3) }; }, [font, size, space]);
    if (got.over > 0) said.push(`${font} ${size}/${space}: ${got.over}px (${got.wide.join(' | ')})`); if (font === 'lexend' && size !== 1) await page.screenshot({ path: `${out}/${where.replace(/\W/g, '')}-${who}-${width}-${size}.png` });
  }
  console.log(`APPWIDE ${said.length ? 'WRONG' : 'right'} ${where}, ${who}, ${width}: ${said.join('; ')}`); await context.close();
}
await closeAll(); await here.stop(); process.exit(0);
