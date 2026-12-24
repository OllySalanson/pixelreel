// A classroom projector, two screens that are not alike, two reels at once, fingers that pinch, and a reel's own link put back in the box.
import { ask, AS_LIVE, finish, LAPTOP, madeReel, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), other = await madeReel(here.url, 'How a volcano works');
const box = (s, sel = '#watch .reel canvas') => s.page.evaluate((q) => { const c = document.querySelector(q), b = c.getBoundingClientRect(), k = [...document.querySelectorAll('#watch .reel-keys button')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().bottom)), w = document.querySelector('#watch .reel-words')?.getBoundingClientRect(); return `picture ${Math.round(b.width)}x${Math.round(b.height)} at ${Math.round(b.left)},${Math.round(b.top)}, drawn at ${c.width}x${c.height}; words end ${Math.round(w?.bottom ?? 0)}; keys end ${Math.max(0, ...k)} of ${innerHeight}; sideways ${document.documentElement.scrollWidth - innerWidth}; dpr ${devicePixelRatio}`; }, sel);
const at = (page) => page.evaluate(() => { const r = document.querySelector('#watch .reel'); return `${r?.className} ${r?.querySelector('.reel-time')?.innerText} voices ${[...(window.__playing ?? [])].filter((a) => !a.paused).length}`; });
await together(
  ...[['projector-1024', 1024, 768], ['projector-800', 800, 600], ['projector-1280', 1280, 800]].map(([name, width, height]) => () => story(name, { who: `An old projector copies the laptop at ${width} by ${height}, less the browser's bars`, out, url: here.url, device: { viewport: { width, height: height - 130 } }, film: false }, async (s) => {
    await s.step('Opens the reel', async () => { await s.page.goto(made.url); await sleep(1500); return box(s); });
    await s.step('Plays it, and fills the screen', async () => { await s.page.locator('#watch .reel-big').click(); await sleep(800); await s.page.setViewportSize({ width, height }); await s.page.locator('#watch .reel-full').first().click(); await sleep(3500); return `${await box(s)}; ${await at(s.page)}`; });
    s.end('look', 'whether the class can read it');
  })),
  () => story('two-screens', { who: 'Kofi drags the window from the laptop\'s sharp screen to the big plain one, and back, as it plays', out, url: here.url, device: { ...LAPTOP, deviceScaleFactor: 2 }, film: false }, async (s) => {
    const cdp = await s.page.context().newCDPSession(s.page), to = (deviceScaleFactor, width, height) => cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false });
    await s.step('Plays it on the sharp one', async () => { await s.page.goto(made.url); await sleep(1500); await s.page.locator('#watch .reel-big').click(); await sleep(2500); return `${await box(s)}; ${await at(s.page)}`; });
    await s.step('Over to the big one', async () => { await to(1, 1920, 950); await sleep(2500); return `${await box(s)}; ${await at(s.page)}`; });
    await s.step('Back', async () => { await to(2, 1366, 650); await sleep(2500); return `${await box(s)}; ${await at(s.page)}`; });
    await s.step('To one at 125%', async () => { await to(1.25, 1536, 730); await sleep(2500); return `${await box(s)}; ${await at(s.page)}`; });
    s.end('look', 'whether it stays sharp and in time');
  }),
  () => story('two-at-once', { who: 'Bo opens two reels from two friends, and presses Play on both', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const two = await s.page.context().newPage(); await two.addInitScript(() => { window.__playing = new Set(); const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__playing.add(this); return p.call(this); }; });
    await s.step('Plays the first', async () => { await s.page.goto(made.url); await sleep(1200); await s.page.locator('#watch .reel-big').click(); await sleep(2500); return at(s.page); });
    await s.step('Plays the second, in another tab', async () => { await two.goto(other.url); await sleep(1200); await two.locator('#watch .reel-big').click(); await sleep(2500); return `second: ${await at(two)} | first: ${await at(s.page)}`; });
    await sleep(4000); await s.step('Four seconds on', async () => `second: ${await at(two)} | first: ${await at(s.page)}`);
    s.end('look', 'whether two voices talk at once');
  }),
  () => story('puts-it-back', { who: 'Hal pastes a reel\'s own link in the box, to see it again; then a website address with no dots', out, url: here.url, device: PHONE, film: false }, async (s) => {
    for (const words of [made.url, `pixelreel.pro/r/${new URL(made.url).pathname.split('/').pop()}`, 'https://pixelreel.pro/', here.url]) await s.step(`Asks for ${words.replace(/\/r\/.*/, '/r/<id>')}`, async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, words); await sleep(4500); const l = await s.look(); return `${l.path} ${l.says ?? ''} | ${l.tab}`; });
    s.end('look', 'what it does');
  }),
  () => story('pinches', { who: 'Pat pinches the picture to see it bigger, presses it long, and taps it twice', out, url: here.url, device: PHONE, film: false }, async (s) => {
    const cdp = await s.page.context().newCDPSession(s.page), touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const mid = () => s.page.evaluate(() => { const b = document.querySelector('#watch .reel canvas').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await s.step('Plays it', async () => { await s.page.goto(made.url); await sleep(1500); await s.page.locator('#watch .reel-big').click(); await sleep(2000); return at(s.page); });
    await s.step('Pinches it bigger', async () => { const { x, y } = await mid(); await touch('touchStart', [{ x: x - 20, y, id: 1 }, { x: x + 20, y, id: 2 }]); for (let i = 1; i < 12; i++) { await touch('touchMove', [{ x: x - 20 - i * 9, y, id: 1 }, { x: x + 20 + i * 9, y, id: 2 }]); await sleep(16); } await touch('touchEnd', []); await sleep(900); return `${await at(s.page)}; ${await s.page.evaluate(() => `zoom ${visualViewport.scale.toFixed(2)}`)}`; });
    await s.step('Presses it long', async () => { const { x, y } = await mid(); await touch('touchStart', [{ x, y, id: 1 }]); await sleep(1200); await touch('touchEnd', []); await sleep(900); return at(s.page); });
    await s.step('Taps it twice, fast', async () => { const { x, y } = await mid(); for (let i = 0; i < 2; i++) { await touch('touchStart', [{ x, y, id: 1 }]); await sleep(40); await touch('touchEnd', []); await sleep(90); } await sleep(900); return at(s.page); });
    s.end('look', 'whether it goes on playing');
  })
);
await finish(out); await here.stop(); process.exit(0);
