// A visit that only looks: at every letter setting, the heights of a laptop's screen where a sent reel's page is drawn with the box beside the
// reel and then puts it under it (the rule before it is drawn, boot.js, says it fits, and the measure once it has come, fitScreen, that it does not).
/* global document, innerHeight, getComputedStyle */
import { chromium } from 'playwright';
const [site] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
let reel = '/r/G8a0ZQ94uCg6uGhiqAwxiw';
if (site.includes('localhost')) {
  const res = await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['How do bees make honey?'] }) });
  reel = (await res.json()).watch;
}
const browser = await chromium.launch();
const settings = [];
for (const size of ['1', '2', '3']) for (const font of ['', 'atkinson', 'opendyslexic']) for (const space of ['1', '2', '3']) settings.push({ size, font, space });
const one = async (comfort, width) => {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, locale: 'en-GB' });
  await context.addInitScript((said) => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify(said)); }, comfort);
  const page = await context.newPage();
  await page.goto(site + reel);
  await page.waitForSelector('#watch .reel-play:not([disabled])', { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const room = await page.evaluate(() => {
    const root = document.documentElement, rem = parseFloat(getComputedStyle(root).fontSize);
    return { rem, room: (40 + (root.dataset.space === '3' ? 2.5 : 0) + (root.dataset.font === 'opendyslexic' ? 5.5 : 0)) * rem, is: { ...root.dataset } };
  });
  const jumps = [], under = [];
  for (let height = Math.ceil(room.room); height < room.room + 90; height += 4) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(90);
    const now = await page.evaluate(() => {
      const keys = [...document.querySelectorAll('#watch .reel-keys button')].map((key) => key.getBoundingClientRect().bottom);
      return { short: 'short' in document.documentElement.dataset, keys: Math.round(Math.max(...keys) - innerHeight), foot: Math.round((document.querySelector('#watch .reel').getBoundingClientRect().bottom + 8 - innerHeight) * 10) / 10 };
    });
    if (now.short) jumps.push(height);
    else if (now.keys > 0) under.push(`${height}:${now.keys}`);
  }
  note(`${width} size ${comfort.size} font ${comfort.font || 'usual'} space ${comfort.space} (rem ${room.rem}, rule ${room.room}, is ${room.is.size ?? '-'} ${room.is.font ?? '-'} ${room.is.space ?? '-'}):`, jumps.length ? `JUMPS ${jumps[0]} to ${jumps.at(-1)}` : 'no jump', under.length ? `buttons under the foot at ${under.join(' ')}` : '');
  await context.close();
};
const jobs = settings.flatMap((comfort) => [[comfort, 1366], [comfort, 1100]]);
await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.shift());) await one(...job); }));
await browser.close();
