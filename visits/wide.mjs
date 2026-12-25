// A film filling a phone on its side: as it is (a), with its words and keys beside the picture (b), and with its keys gone while it plays (c)
import { SIZES, launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
for (const [name, w, h] of [['iphone', 844, 340], ['se', 667, 331], ['android', 800, 360], ['big', 932, 380]]) SIZES[name] = { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const B = `@media (max-height: 34rem) and (min-width: 35rem) and (orientation: landscape) {
  :root .reel.is-full.is-full { grid-template-columns: minmax(0, 1fr) minmax(14.5rem, calc(100vw - (100vh - 0.75rem) * 16 / 9)); grid-template-rows: minmax(0, 1fr) auto auto; }
  .reel.is-full.is-full > .reel-screen { grid-area: 1 / 1 / 3 / 2; }
  .reel.is-full.is-full > .reel-seek { grid-area: 3 / 1; }
  .reel.is-full.is-full > .reel-cap { grid-area: 1 / 2; align-content: center; padding: 0.75rem 1rem 0.5rem; }
  .reel.is-full.is-full > .reel-keys { grid-area: 2 / 2 / 4 / 3; display: grid; grid-template-columns: 1fr 1fr; padding: 0.5rem 0.75rem 0.75rem; align-content: end; }
  .reel.is-full.is-full > .reel-keys button { padding-inline: 0.3rem; min-width: 0; white-space: normal; line-height: 1.15; }
  .reel.has-turn.end-shown.is-full.is-full > :is(.reel-keys, .reel-turn) { grid-area: 2 / 2 / 4 / 3; }
}`;
const C = `@media (max-height: 34rem) and (min-width: 35rem) and (orientation: landscape) {
  :root .reel.is-full.is-full { grid-template-columns: minmax(0, 1fr); }
  .reel.is-full.is-full > .reel-cap { grid-row: 3; text-align: center; padding: 0.5rem 1rem 0.6rem; }
  .reel.is-full.is-full:not(.end-shown) > .reel-keys { display: none; }
}`;
const reels = ['blue-sky', 'gas-meter', 'offside-rule'];
for (const size of ['iphone', 'se', 'android', 'big']) for (const [way, css] of [['a', ''], ['b', B], ['c', C]]) for (const [n, reel] of reels.entries()) {
  if (n && size !== 'iphone') continue;
  const { context, page } = await open(browser, size);
  try {
    await page.goto(`http://localhost:8791/watch/${reel}`, { waitUntil: 'load' }); if (css) await page.evaluate((css) => { const s = new CSSStyleSheet(); s.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; }, css);
    await wait(800);
    await page.evaluate(() => { const r = [...document.querySelectorAll('.reel')].find((one) => one.pixelreel && one.getClientRects().length).pixelreel; r.start(); r.fillOnItsSide(); r.filled?.(true, true); }); await wait(700);
    for (const scene of [1, 3]) { await page.evaluate((i) => [...document.querySelectorAll('.reel')].find((one) => one.classList.contains('is-full')).pixelreel.player.goTo(i), scene); await wait(3200); await page.screenshot({ path: `${out}/${size}-${way}-${reel}-${scene}.png` }); }
    console.log(size, way, reel, JSON.stringify(await page.evaluate(() => { const r = document.querySelector('.reel.is-full'), b = (s) => { const e = r.querySelector(s)?.getBoundingClientRect(); return e ? [e.left, e.top, e.width, e.height].map(Math.round) : null; }; return { screen: [innerWidth, innerHeight], picture: b('canvas'), words: b('.reel-words'), keys: b('.reel-keys'), of: `${Math.round(100 * b('canvas')[2] * b('canvas')[3] / innerWidth / innerHeight)}%`, over: r.scrollHeight - r.clientHeight }; })));
    await page.evaluate(() => document.querySelector('.reel.is-full').pixelreel.player.goTo(99)); await wait(9000); await page.screenshot({ path: `${out}/${size}-${way}-${reel}-end.png` });
  } catch (err) { console.log('STOPPED', size, way, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${size}-${way}-${reel}-stopped.png` }).catch(() => {}); }
  await context.close();
}
await browser.close();
