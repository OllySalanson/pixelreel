// The keys under a reel on eight widths, the maker's own and a friend's; and whether the page moves by itself when Play is tapped (tapped by its place on the glass, so nothing but the page can move it).
import { ask, AS_LIVE, finish, sleep, stand, story } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const ua = 'Mozilla/5.0 (Linux; Android 11; KFQUWI) AppleWebKit/537.36 (KHTML, like Gecko) Silk/126.3.1 like Chrome/126.0.6478.186 Safari/537.36';
const keys = (p) => p.evaluate(() => { const row = [...document.querySelectorAll('main button, main a')].filter((e) => e.getClientRects().length && /^(Send it|Save|Saved|Put it on|Download|Copy|Print|Make another|Change)/.test(e.innerText.trim())); return `scrolled ${Math.round(scrollY)}; ` + row.map((e) => { const r = e.getBoundingClientRect(); return `"${e.innerText.trim().replace(/\s+/g, ' ').slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top + scrollY)}`; }).join('; '); });
for (const pair of [[360, 600], [480, 820], [540, 680], [768, 1024]]) await Promise.all(pair.map((width) => story(`w${width}`, { who: `${width} wide`, out, url: here.url, device: { viewport: { width, height: 960 }, deviceScaleFactor: 1, userAgent: ua, hasTouch: true, isMobile: true }, browser: 'chromium', film: false }, async (s) => {
  const p = s.page;
  await s.step('Asks, and waits until it can be played', async () => { await p.goto(here.url); await sleep(800); await ask(p, 'why do cats purr'); await p.waitForURL(/\/r\//, { timeout: 25000 }); await p.locator('#watch .reel-big').waitFor({ state: 'visible', timeout: 30000 }); return keys(p); }, { shot: false });
  await s.step('Taps Play', async () => { const r = await p.evaluate(() => { const e = document.querySelector('#watch .reel-big').getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }); await p.touchscreen.tap(...r); await sleep(2500); return keys(p); });
  await s.step('Ten seconds on', async () => { await sleep(9000); return keys(p); });
  await s.step('Looks at the keys under it', async () => { await p.evaluate(() => scrollTo(0, 420)); await sleep(500); return keys(p); });
  s.end('look', 'the keys');
})));
await finish(out); await here.stop(); process.exit(0);
