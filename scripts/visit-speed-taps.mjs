// Quick taps on the speed key on the site as it is served (scripts/visit.mjs), on a phone in Chromium: what the page is told of beside what the key does. Nothing is made.
/* global document */
import { chromium, devices } from 'playwright';
import { keeps } from './once.mjs';

const [site] = process.argv.slice(2), WATCH = new URL('/watch/why-does-popcorn-pop', site).href;
const browser = keeps(await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }));
let bad = 0;
for (const how of ['playwright', 'finger']) for (const gap of [0, 80, 150, 250, 400, 700]) {
  const context = await browser.newContext({ ...devices['Pixel 7'], locale: 'en-GB' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  await page.goto(WATCH, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().tap();
  await page.waitForTimeout(1500);
  await page.evaluate(() => { globalThis.told = { touchstart: 0, touchend: 0, click: 0 }; for (const what of Object.keys(globalThis.told)) document.addEventListener(what, () => { globalThis.told[what]++; }, true); });
  const key = page.locator('main .reel-speed').first(), box = await key.boundingBox(), at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  for (let i = 0; i < 3; i++) {
    if (how === 'playwright') await key.tap();
    else { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await page.waitForTimeout(50); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    await page.waitForTimeout(gap);
  }
  await page.waitForTimeout(700);
  const now = await page.evaluate(() => ({ ...globalThis.told, rate: document.querySelector('.reel').pixelreel.audio.playbackRate, pace: document.documentElement.dataset.pace ?? 'usual' }));
  const steps = [1, 1.25, 1.5, 2].indexOf(now.rate), ok = steps === now.click;
  if (!ok) bad++;
  console.log(`chromium ${ok ? 'ok   ' : 'WRONG'} ${how}, 3 taps ${gap} ms apart: ${JSON.stringify(now)}, steps ${steps}`);
  await context.close();
}
await browser.close();
console.log(bad ? `speed WRONG: ${bad}` : `speed all well`);
process.exit(bad ? 1 : 0);
