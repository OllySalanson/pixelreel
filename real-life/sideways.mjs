// Made and watched with the phone on its side, in half a screen, or turned while it waits: how tall the picture is as it plays.
import { ask, AS_LIVE, finish, PHONE, IPHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const at = (page) => page.evaluate(() => {
  const capOf = () => Object.fromEntries(['.reel', '.reel-screen', '.reel-seek', '.reel-cap', '.reel-words', '.reel-keys', '.reel-keys button'].map((q) => { const e = q === '.reel' ? document.querySelector('#watch .reel') : document.querySelector(`#watch ${q}`), c = getComputedStyle(e), b = e.getBoundingClientRect(); return [q, `${Math.round(b.width)}x${Math.round(b.height)} min ${c.minHeight} grid ${c.gridTemplateColumns} / ${c.gridTemplateRows} style "${e.getAttribute('style') ?? ''}" ${e.className}`]; }));
  const box = (q) => { const e = document.querySelector(`#watch ${q}`); if (!e?.getClientRects().length) return 'none'; const b = e.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)} from ${Math.round(b.top)}`; };
  const odd = [...document.querySelectorAll('#watch .reel, #watch .reel *')].filter((e) => e.getAttribute('style')).map((e) => `${e.className || e.tagName}: ${e.getAttribute('style')}`).slice(0, 6);
  return { picture: box('canvas'), words: box('.reel-words'), keys: box('.reel-keys'), window: `${innerWidth}x${innerHeight}`, full: Boolean(document.fullscreenElement), kind: document.querySelector('#watch .reel').className, html: Object.entries(document.documentElement.dataset).map(([k, v]) => `${k}=${v}`).join(' ').slice(0, 160), styles: odd, cap: capOf() };
});
const tale = (name, who, asked, waits, plays) => () => story(name, { who, out, url: here.url, device: { ...PHONE, viewport: { width: asked[0], height: asked[1] } } }, async (s) => {
  const size = async ([width, height]) => { const v = s.page.viewportSize(); if (v.width !== width || v.height !== height) { await s.page.setViewportSize({ width, height }); await sleep(700); } };
  await s.step('Asks', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(1200); await size(waits); return at(s.page); });
  await s.step('It is ready', async () => { await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 60000); await size(plays); await sleep(600); return at(s.page); });
  await s.step('Plays it', async () => { const big = s.page.locator('#watch .reel-big'); if (await big.isVisible()) { const b = await big.boundingBox(); await s.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } await sleep(2500); return at(s.page); });
  const p = await at(s.page), tall = Number(p.picture.match(/x(\d+)/)?.[1] ?? 0);
  s.end(tall < 90 ? 'annoying' : 'fine', `the picture is ${tall} pixels tall in a screen of ${p.window}`);
});
const up = [390, 844], side = [844, 390], small = [740, 360], half = [390, 360];
const again = (name, who, size) => () => story(name, { who, out, url: here.url, device: { ...PHONE, viewport: { width: size[0], height: size[1] } }, film: false }, async (s) => {
  await s.step('Asks, and it is ready', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 60000); await sleep(600); return at(s.page); });
  const tap = async () => { const big = s.page.locator('#watch .reel-big'); if (await big.isVisible()) { const b = await big.boundingBox(); await s.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } await sleep(2500); return at(s.page); };
  await s.step('Plays it', tap);
  await s.step('Loads the page again', async () => { await s.page.reload(); await sleep(1500); return at(s.page); });
  await s.step('Plays it again', tap);
  s.end('look', 'the same reel, before and after a reload');
});
await together(again('half-again', 'Omar, a map in the other half', half), again('half-wider', 'Omar, on a bigger phone', [430, 400]), again('half-taller', 'Omar, who drags the line down a little', [390, 460]), again('small-phone-half', 'Omar, on a small phone', [360, 330]));
await finish(out); await here.stop(); process.exit(0);
