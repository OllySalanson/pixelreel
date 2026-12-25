// A film filling a phone on its side: as it is (a), with its words and keys beside the picture (b), and with its keys gone while it plays (c)
import { SIZES, launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
for (const [name, w, h] of [['iphone', 844, 340], ['se', 667, 331], ['android', 800, 360], ['big', 932, 380]]) SIZES[name] = { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const reels = ['blue-sky', 'gas-meter', 'offside-rule'];
for (const size of ['iphone', 'se', 'android', 'big']) for (const [way, css] of [['usual', ''], ['big', '']]) for (const [n, reel] of reels.entries()) {
  if (n && (size !== 'iphone' || way === 'big')) continue;
  const { context, page } = await open(browser, size, way === 'big' ? { comfort: { size: '3', font: 'opendyslexic', space: '3' } } : {});
  try {
    await page.goto(`http://localhost:8791/watch/${reel}`, { waitUntil: 'load' }); if (css) await page.evaluate((css) => { const s = new CSSStyleSheet(); s.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; }, css);
    await wait(800);
    await page.evaluate(() => { const r = [...document.querySelectorAll('.reel')].find((one) => one.pixelreel && one.getClientRects().length).pixelreel; r.start(); r.filled?.(true, true); }); await wait(700);
    for (const scene of [1, 3]) { await page.evaluate((i) => [...document.querySelectorAll('.reel')].find((one) => one.classList.contains('is-full')).pixelreel.player.goTo(i), scene); await wait(3200); await page.screenshot({ path: `${out}/${size}-${way}-${reel}-${scene}.png` }); }
    console.log(size, way, reel, JSON.stringify(await page.evaluate(() => { const r = document.querySelector('.reel.is-full'), b = (s) => { const e = r.querySelector(s)?.getBoundingClientRect(); return e ? [e.left, e.top, e.width, e.height].map(Math.round) : null; }; return { screen: [innerWidth, innerHeight], picture: b('canvas'), words: b('.reel-words'), keys: b('.reel-keys'), of: `${Math.round(100 * b('canvas')[2] * b('canvas')[3] / innerWidth / innerHeight)}%`, over: r.scrollHeight - r.clientHeight }; })));
    await page.evaluate(() => document.querySelector('.reel.is-full').pixelreel.player.goTo(99)); await wait(9000); await page.screenshot({ path: `${out}/${size}-${way}-${reel}-end.png` });
  } catch (err) { console.log('STOPPED', size, way, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${size}-${way}-${reel}-stopped.png` }).catch(() => {}); }
  await context.close();
}
await browser.close();
