// What is new to look at in twenty-six, on a stand: the comic under a reel and the Terms as a comic, whole, at 390 and 1280 wide, and in the biggest Easier reading. The stand's seller is made up.
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const here = await stand(9720, { ...AS_LIVE, PIXELREEL_SELLER_WHO: 'Made Up Person, 1 Made Up Street, Madeuptown' }), root = here.url.replace(/\/$/, ''), browser = await browserOf();
for (const [size, viewport] of [['phone', { width: 390, height: 844 }], ['laptop', { width: 1280, height: 800 }]]) for (const path of ['/terms', '/watch/blue-sky', '/watch/why-does-popcorn-pop', '/watch/dracula-letter']) {
  const context = await browser.newContext({ viewport, isMobile: size === 'phone', hasTouch: size === 'phone', deviceScaleFactor: 1, locale: 'en-GB' }), page = await context.newPage(), wrong = [];
  page.on('pageerror', (e) => wrong.push(e.message.slice(0, 120))); await context.route(/google-analytics|googletagmanager/, (r) => r.abort());
  try {
    const res = await page.goto(root + path, { waitUntil: 'load', timeout: 40000 }); await sleep(800);
    for (let y = 0; y < 14000; y += 700) { await page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y); await sleep(60); } await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await sleep(300);
    const { wide, tall, blank } = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight, blank: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.checkVisibility()).map((i) => i.src.slice(-40)) }));
    await page.screenshot({ path: `${out}/${size}${path.replaceAll('/', '-')}.jpg`, type: 'jpeg', quality: 50, fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: Math.min(tall, 5200) } });
    console.log(`STILL ${res.status() === 200 && wide <= 0 && !wrong.length && !blank.length ? 'right' : 'WRONG'} ${size} ${path}: ${res.status()}, ${tall} tall, ${wide} too wide, blank ${JSON.stringify(blank)}, threw ${JSON.stringify(wrong)}`);
  } catch (e) { console.log(`STILL WRONG ${size} ${path} stopped: ${e.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
}
await closeAll(); await here.stop(); process.exit(0);
