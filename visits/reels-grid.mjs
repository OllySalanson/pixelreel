// Every reel the first screen could play, silently, its first eight seconds: as it is read, and as a trailer.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2);
const browser = await chromium.launch();
const REELS = ['pension-letter', 'cats-knead', 'moon-follows', 'songs-stuck', 'noise-cancelling', 'volcano', 'blue-sky', 'offside-rule', 'cup-of-tea', 'gas-meter'];
for (const trailer of [true, false]) {
  const page = await browser.newPage({ viewport: { width: 1320, height: 330 } });
  await page.goto(site, { waitUntil: 'load' });
  await page.evaluate(async ({ reels, trailer }) => {
    const grid = document.createElement('div');
    grid.style.cssText = 'position:fixed;inset:0;z-index:99;background:#222;display:grid;grid-template-columns:repeat(5,256px);gap:8px;padding:8px';
    grid.innerHTML = reels.map((r) => `<canvas class="shot" data-reel="${r}" data-scene="1" data-whole ${trailer ? 'data-trailer' : ''} width="256" height="144" style="width:256px;height:144px"></canvas>`).join('');
    document.body.append(grid);
    const { startShots } = await import('/site/js/shots.js');
    startShots(grid);
  }, { reels: REELS, trailer });
  const from = Date.now() + 700;
  for (let i = 0; i < 10; i++) {
    await new Promise((done) => setTimeout(done, Math.max(0, from + i * 900 - Date.now())));
    await page.screenshot({ path: `${out}/${trailer ? 'trailer' : 'read'}-${i}.png` });
  }
  await page.close();
}
await browser.close();
