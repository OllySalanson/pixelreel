// The picture bank on a phone and a laptop: when are the machine's picture and each shelf in sight drawn? On the stand and on live.
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
const out = process.argv[3], browser = await browserOf(), here = await stand(9500 + 3 * (Math.floor(Date.now() / 1000) % 40), AS_LIVE);
await Promise.all([[here.url, 'stand'], ['https://pixelreel.pro', 'live']].flatMap(([url, where]) => [['phone', 390, 844], ['laptop', 1280, 800]].map(async ([size, width, height]) => {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: size === 'phone', hasTouch: size === 'phone' }); await context.route(/google-analytics|googletagmanager/, (x) => x.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message.slice(0, 80))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 80)); });
  const began = Date.now(); await page.goto(`${url}/bank`);
  const blank = () => page.evaluate(() => { const drawn = (c) => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let seen = new Set(); for (let i = 0; i < d.length && seen.size < 3; i += 4) seen.add(d[i] * 65536 + d[i + 1] * 256 + d[i + 2] + d[i + 3] * 1e8); return seen.size > 1; } catch { return true; } };
    const all = [...document.querySelectorAll('main canvas')].filter((c) => { const r = c.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0; }); return [all.length, all.filter((c) => !drawn(c)).length]; });
  const when = async () => { const from = Date.now(); for (;;) { const [n, no] = await blank(); if (n && !no) return `${n} drawn after ${((Date.now() - from) / 1000).toFixed(1)} s`; if (Date.now() - from > 9000) return `${no} of ${n} STILL BLANK after 9 s`; await sleep(100); } };
  const top = await when(); const said = [`top: ${top} (${((Date.now() - began) / 1000).toFixed(1)} s from asking)`];
  for (const down of [800, 1600, 4000]) { await page.evaluate((y) => scrollTo(0, y), down); await sleep(50); said.push(`${down} down: ${await when()}`); }
  await page.screenshot({ path: `${out}-${where}-${size}.png` }); console.log(`BANK ${said.some((s) => /BLANK/.test(s)) || errors.length ? 'WRONG' : 'right'} ${where} ${size}: ${said.join('; ')}${errors.length ? ` errors ${errors.join(' | ')}` : ''}`);
})));
await closeAll(); await here.stop(); process.exit(0);
