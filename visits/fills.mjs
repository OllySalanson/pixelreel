// A phone turned while a film plays: what of the film, its words and its keys is on the screen, on main (8791) and with the mend (8792)
import { chromium, webkit } from 'playwright';
const out = process.argv[2], wait = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', android: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' };
const UP = { width: 390, height: 664 }, SIDE = { width: 844, height: 340 };
const MEASURE = () => {
  const top = document.querySelector('dialog[open]') ?? document, root = [...top.querySelectorAll('.reel')].find((r) => r.pixelreel?.player?.playing || r.classList.contains('is-full')) ?? top.querySelector('#watch .reel, .reel');
  const part = (sel) => { const e = root?.querySelector(sel), r = e?.getBoundingClientRect(); return r?.height ? Math.round(100 * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height) : null; };
  return { screen: `${innerWidth}x${innerHeight}`, full: root?.className.match(/is-full|is-filling/g)?.join('+') ?? '', picture: part('canvas'), words: part('.reel-words'), keys: part('.reel-keys'), wide: document.documentElement.scrollWidth - innerWidth, y: Math.round(scrollY), playing: root?.pixelreel?.player?.playing };
};
const links = {};
const page = async (b, kind, at) => { const c = await b.newContext({ viewport: UP, screen: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: UA[kind], serviceWorkers: 'block' }); await c.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', kind, at, e.message.slice(0, 160))); return p; };
const make = async (p, at) => { await p.goto(`http://localhost:${at}/`, { waitUntil: 'load' }); await wait(500); await p.locator('#make textarea').first().fill('why is the sky blue on a clear day'); await p.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await p.waitForURL(/\/r\//, { timeout: 40000 }); await p.waitForFunction(() => { const b = document.getElementById('watch-keep'); return b && !b.hidden && !('coming' in b.dataset); }, null, { timeout: 120000 }); await wait(1000); return p.url().split('#')[0]; };
// a real full screen cannot be resized by setViewportSize: the phone's own turn, as Chrome's tools send it
const turns = new Map();
const turn = async (p, size) => {
  if (!/Android/.test(await p.evaluate(() => navigator.userAgent))) { await p.setViewportSize(size); return; }
  if (!turns.has(p)) turns.set(p, await p.context().newCDPSession(p));
  const side = size.width > size.height;
  await turns.get(p).send('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: true, screenWidth: side ? 844 : 390, screenHeight: side ? 390 : 844, screenOrientation: side ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } });
};
const WAYS = {
  link: async (p, at) => { await p.goto(links[at], { waitUntil: 'load' }); await wait(2000); await p.locator('.reel-big, .reel-play').filter({ visible: true }).first().tap({ timeout: 20000 }); },
  front: async (p, at) => { await p.goto(`http://localhost:${at}/`, { waitUntil: 'load' }); await wait(1500); const card = p.locator('button[data-reel], button[data-reels], a[data-reel]').filter({ visible: true }).first(); await card.scrollIntoViewIfNeeded(); await card.tap(); },
  maker: async (p, at) => { await make(p, at); if (!await p.evaluate(() => document.querySelector('#watch .reel').pixelreel.player?.playing)) await p.locator('.reel-big, .reel-play').filter({ visible: true }).first().tap(); }
};
const walk = async (engine, kind, way, at) => {
  const name = `${at === 8791 ? 'was' : 'now'}-${kind}-${way}`, b = await engine.launch(engine === chromium ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {}), p = await page(b, kind, at);
  const say = async (what) => { console.log(name, what, JSON.stringify(await p.evaluate(MEASURE))); await p.screenshot({ path: `${out}/${name}-${what}.jpg`, type: 'jpeg', quality: 60 }).catch(() => {}); };
  try {
    await WAYS[way](p, at); await wait(4000); await say('1-upright');
    await turn(p, SIDE); await wait(1500); await say('2-turned');
    await turn(p, UP); await wait(1500); await say('3-back');
    if (way !== 'front') {   // read on past it, then turned: the page is theirs
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await wait(900); await turn(p, SIDE); await wait(1200); await say('4-scrolled-past'); await turn(p, UP); await wait(900);
      await p.evaluate(() => { scrollTo(0, 0); }); await wait(600);
    }
    if (way === 'maker') { const box = p.locator('.mynotes textarea').filter({ visible: true }).first(); if (await box.count()) { await box.evaluate((e) => e.focus({ preventScroll: true })); await wait(300); await turn(p, SIDE); await wait(1200); await say('5-typing'); await p.evaluate(() => document.activeElement.blur()); await turn(p, UP); await wait(900); } }
    // turned to watch, and left so until it ends; then turned back
    await p.evaluate(() => scrollTo(0, 0)); await wait(400); if (!await p.evaluate(() => [...document.querySelectorAll('.reel')].some((r) => r.pixelreel?.player?.playing))) await p.evaluate(() => { const r = [...document.querySelectorAll('.reel')].filter((one) => one.getClientRects().length && one.pixelreel).at(-1); r?.pixelreel.start(); });
    await wait(500); await turn(p, SIDE); await wait(1200);
    await p.evaluate(() => { const r = [...document.querySelectorAll('.reel')].find((one) => one.pixelreel?.player?.playing); r?.pixelreel.player.goTo(99); }); await wait(4500); await say('6-end-on-its-side');
    await turn(p, UP); await wait(1500); await say('7-end-upright');
    // pressed while already on its side, and turned upright; then filled by its button, and turned upright
    await turn(p, SIDE); await wait(900); await p.evaluate(() => { const r = [...document.querySelectorAll('.reel')].filter((one) => one.getClientRects().length && one.pixelreel).at(-1); r.pixelreel.leaveFull(); r.pixelreel.start(); r.pixelreel.fillOnItsSide(); }); await wait(1500); await say('8-played-on-its-side'); await turn(p, UP); await wait(1500); await say('9-and-upright');
  } catch (e) { console.log('STOPPED', name, e.message.split('\n')[0]); await p.screenshot({ path: `${out}/${name}-stopped.jpg`, type: 'jpeg', quality: 60 }).catch(() => {}); }
  await b.close();
};
const b = await chromium.launch(); for (const at of [8791, 8792]) links[at] = await make(await page(b, 'android', at), at); await b.close();
for (const [engine, kind] of [[chromium, 'android']]) for (const way of ['link', 'front', 'maker']) await Promise.all([walk(engine, kind, way, 8791), walk(engine, kind, way, 8792)]);
