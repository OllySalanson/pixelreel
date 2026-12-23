// A made-up question's reel played in the player, on a phone and a laptop: a picture of each scene, and how smoothly it goes with the processor held back four times.
import { readFileSync } from 'node:fs'; import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), reels = JSON.parse(readFileSync(new URL('./calm-reels.json', import.meta.url), 'utf8'));
const browser = await chromium.launch();
for (const [name, width, height, slow] of [['phone', 390, 844, 4], ['laptop', 1280, 800, 1]]) for (const [id, reel] of Object.entries(reels)) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: name === 'phone' ? 2 : 1, serviceWorkers: 'block', locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); window.gaps = []; let was = 0; const go = (now) => { if (was) window.gaps.push([Math.round(was), Math.round(now - was)]); was = now; requestAnimationFrame(go); }; requestAnimationFrame(go); });
  const page = await context.newPage(); page.on('pageerror', (err) => console.log(name, id, 'PAGE ERROR', err.message));
  await page.route('**/reels/blue-sky/reel.json*', (route) => route.fulfill({ json: reel })); await page.route('**/blue-sky/**/manifest.json*', (route) => route.fulfill({ json: { clips: [] } }));
  await page.goto(`${site}/watch/blue-sky`); const player = page.locator('section.watch .reel'); await page.waitForTimeout(1500);
  const cdp = await context.newCDPSession(page); if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  await player.screenshot({ path: `${out}/${name}-${id}-0.png` }); await page.locator('section.watch .reel-big').click({ timeout: 8000 });
  for (let n = 1; n <= reel.scenes.length; n++) {
    await page.evaluate(() => { window.gaps.length = 0; }); if (n > 1) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(3200); const g = await page.evaluate(() => window.gaps.slice(1).map((x) => x[1])); g.sort((a, b) => a - b);
    console.log(name, id, 'scene', n, reel.scenes[n - 1].picture?.place ?? reel.scenes[n - 1].picture?.type, 'frames', g.length, 'middle', g[g.length >> 1], 'ms, longest', g.slice(-3).join(' '), 'over 100:', g.filter((x) => x > 100).length);
    await player.screenshot({ path: `${out}/${name}-${id}-${n}.png` });
  }
  await context.close();
}
await browser.close();
