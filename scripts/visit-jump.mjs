// A visit that only looks: a sent reel's page on small laptops, whether it moves once drawn, and how it looks, with a reel's and an example's page.
/* global document, requestAnimationFrame, performance, innerHeight, PerformanceObserver */
import { chromium, firefox, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
let reel = '/r/G8a0ZQ94uCg6uGhiqAwxiw';
if (site.includes('localhost')) {
  const res = await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['How do bees make honey?'] }) });
  reel = (await res.json()).watch;
  for (let i = 0; i < 40 && (await (await fetch(`${site}${reel}/play.json`)).json()).state !== 'ready'; i++) await new Promise((done) => setTimeout(done, 1000));
}
const watcher = () => {
  localStorage.setItem('pixelreel-count', 'off');
  const seen = globalThis.seen = []; globalThis.shift = 0;
  try { new PerformanceObserver((list) => { for (const one of list.getEntries()) if (!one.hadRecentInput) globalThis.shift += one.value; }).observe({ type: 'layout-shift', buffered: true }); } catch { /* not Chrome */ }
  let last = '';
  const look = () => {
    const box = document.querySelector('#mynotes-title'), screen = document.querySelector('#watch .reel-screen, .watch .reel-screen'), foot = document.querySelector('.watch .reel');
    if (screen && document.querySelector('.watch .reel-play')) {
      const now = box ? `box ${box.getBoundingClientRect().left > screen.getBoundingClientRect().right - 5 ? 'beside' : 'under'} at ${Math.round(box.getBoundingClientRect().top)}, player's foot ${Math.round((foot.getBoundingClientRect().bottom + 8 - innerHeight) * 10) / 10}` : `player's foot ${Math.round((foot.getBoundingClientRect().bottom + 8 - innerHeight) * 10) / 10}`;
      if (now !== last) seen.push(`${Math.round(performance.now())}ms ${last = now}`);
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};
const browsers = { chromium: await chromium.launch(), firefox: await firefox.launch(), webkit: await webkit.launch() };
const jobs = [639, 640, 641, 645, 650, 651, 652, 653, 660, 700].map((height) => ['chromium', 1366, height, reel]);
jobs.push(['firefox', 1366, 650, reel], ['firefox', 1366, 642, reel], ['webkit', 1366, 650, reel], ['webkit', 1366, 642, reel], ['chromium', 1280, 645, reel], ['chromium', 1536, 650, reel], ['chromium', 1366, 650, '/watch/volcano']);
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let job; (job = jobs.shift());) {
    const [engine, width, height, path] = job;
    const context = await browsers[engine].newContext({ viewport: { width, height }, locale: 'en-GB' });
    await context.addInitScript(watcher);
    const page = await context.newPage();
    await page.goto(site + path);
    await page.waitForTimeout(2600);
    const { seen, shift } = await page.evaluate(() => ({ seen: globalThis.seen, shift: globalThis.shift }));
    note(`${engine} ${width}x${height} ${path.startsWith('/r/') ? 'a sent reel' : path}: moved ${engine === 'chromium' ? shift.toFixed(3) : '-'} |`, seen.join('  ->  '));
    if (height === 650 || height === 642) {
      await page.screenshot({ path: `${out}/${engine}-${width}x${height}-${path.startsWith('/r/') ? 'reel' : 'example'}-1-open.png` });
      await page.locator('.watch .reel-big').click();
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${out}/${engine}-${width}x${height}-${path.startsWith('/r/') ? 'reel' : 'example'}-2-playing.png` });
    }
    await context.close();
  }
}));
await Promise.all(Object.values(browsers).map((one) => one.close()));
