// How a line gets going at each speed on the site as it is served (scripts/visit.mjs): the voice followed every 50 ms from the start of each line, on a phone. Nothing is made.
/* global document */
import { chromium, devices, webkit } from 'playwright';
import { keeps } from './once.mjs';

const [site] = process.argv.slice(2), WATCH = new URL('/watch/why-does-popcorn-pop', site).href;
let bad = 0;
/** Waits for the next line, then follows it for `ms`: how long after it began the voice moved, and how fast voice and pictures go from then, and in its middle. */
const follow = async (ms) => {
  const page = document.querySelector('.reel').pixelreel, from = page.player.index, seen = [];
  while (page.player.index === from) await new Promise((done) => setTimeout(done, 10));
  const began = performance.now(), line = page.player.index;
  while (performance.now() - began < ms && page.player.index === line) { seen.push([performance.now() - began, page.audio.currentTime * 1000, page.player.elapsedMs, page.audio.paused]); await new Promise((done) => setTimeout(done, 50)); }
  const moved = seen.findIndex(([, voice, , paused], i) => i > 0 && !paused && voice > 0 && voice < 3000 && voice > seen[i - 1][1]), a = seen[moved], z = seen.at(-1), mid = seen.find(([t]) => t > a[0] + 600);
  const speed = (p, q, at) => +((q[at] - p[at]) / (q[0] - p[0])).toFixed(2);
  return { line, rate: page.audio.playbackRate, voiceMovesAfterMs: Math.round(a[0]), voice: speed(mid, z, 1), pictures: speed(mid, z, 2), apartMs: Math.round(z[2] - z[1]) };
};
for (const [name, kind, phone] of [['chromium', chromium, 'Pixel 7'], ['webkit', webkit, 'iPhone 13']]) {
  const browser = keeps(await kind.launch(name === 'chromium' ? { args: ['--autoplay-policy=no-user-gesture-required'] } : {}));
  for (const [label, presses] of [['1x', 0], ['1.5x', 2], ['2x', 3]]) {
    const context = await browser.newContext({ ...devices[phone], locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await page.goto(WATCH, { waitUntil: 'load' });
    await page.waitForTimeout(1000);
    await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().tap();
    await page.waitForTimeout(600);
    for (let i = 0; i < presses; i++) await page.locator('main .reel-speed').first().tap();
    for (let n = 0; n < 3; n++) {
      const now = await page.evaluate(follow, 3000), ok = Math.abs(now.voice - now.rate) < 0.06 && Math.abs(now.pictures - now.rate) < 0.06 && now.rate === parseFloat(label);
      if (!ok) bad++;
      console.log(`${name} ${ok ? 'ok   ' : 'WRONG'} ${label} ${JSON.stringify(now)}`);
    }
    await context.close();
  }
  await browser.close();
}
console.log(bad ? `speed WRONG: ${bad}` : 'speed all well');
process.exit(bad ? 1 : 0);
