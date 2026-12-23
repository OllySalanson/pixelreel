// A visit on the branch's own site: one sent reel, given names of three lengths, on a laptop's screen just over the height where the box beside it
// is drawn (boot.js): before (the room given up put back to none) and after, at the heights where the page then moves the box under the reel.
/* global document, innerHeight, requestAnimationFrame */
import { chromium } from 'playwright';
import { namedLong } from '../service/site.mjs';
const [site, out] = process.argv.slice(2);
const note = (...words) => console.log('NOTE', ...words);
const said = await (await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['How do bees make honey?'] }) })).json();
for (let i = 0; i < 40 && (await (await fetch(`${site}${said.watch}/play.json`)).json()).state !== 'ready'; i++) await new Promise((done) => setTimeout(done, 500));
const was = (await (await fetch(site + said.watch)).text()).match(/<title>([^<]*?) - Pixel Reel/)[1];
note('the reel is called', was);
const browser = await chromium.launch();
const names = { short: 'Bees and honey', middle: 'Why your phone gets hot', long: 'Why we forget what we came in for', longer: 'Why do songs get stuck in your head all day?', longest: 'Why do songs get stuck in your head for the whole of the day?' };
const letters = [['1', '', '1', 40], ['1', '', '2', 40], ['1', '', '3', 42.5], ['1', 'opendyslexic', '1', 45.5], ['1', 'opendyslexic', '2', 45.5], ['1', 'opendyslexic', '3', 48], ['2', '', '1', 40]];
const lines = [];
let scene = 'A proper cup of tea';   // the first scene's name, or a long one
const one = async ({ name, title, size, font, space, rems, before }) => {
  const from = Math.ceil(rems * (size === '2' ? 18.4 : 16));
  const context = await browser.newContext({ viewport: { width: 1366, height: from + 100 }, locale: 'en-GB' });
  await context.addInitScript((comfort) => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify(comfort)); }, { size, font, space });
  await context.route(`**${said.watch}**`, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: /html|json/.test(res.headers()['content-type'] ?? '') ? (await res.text()).replaceAll(was, title).replaceAll('A proper cup of tea', scene).replace(/ data-named="\w+"/, '').replace(/<html [^>]*/, (tag) => tag + (before ? '' : namedLong(title))) : await res.body() }); });
  if (before) await context.route('**/*.css*', async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/clamp\(0px, ?var\(--need\) - 100svh, ?1\.5rem\)/, '0px') }); });
  const page = await context.newPage();
  await page.goto(site + said.watch);
  await page.waitForSelector('#watch .reel-play:not([disabled])', { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const jumps = [];
  let need = null;
  for (let height = from; height < from + 90; height += 3) {
    await page.setViewportSize({ width: 1366, height });
    await page.waitForTimeout(80);
    const now = await page.evaluate(() => ({ short: 'short' in document.documentElement.dataset, foot: Math.round((document.querySelector('#watch .reel').getBoundingClientRect().bottom + 8 - innerHeight) * 10) / 10, rows: Math.round(document.querySelector('#watch .reel-title').getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector('#watch .reel-title')).lineHeight)) }));   // eslint-disable-line no-undef
    if (now.short) jumps.push(height);
    else need ??= `${height}: ${now.foot}, name on ${now.rows}`;
  }
  if (!before && size === '1' && !font && space === '1') { await page.setViewportSize({ width: 1366, height: 650 }); await page.waitForTimeout(200); await page.screenshot({ path: `${out}/${name}-650.png` }); }
  lines.push([`size ${size} ${font || 'usual'} space ${space}`, name, before ? 'before' : 'after', `${jumps.length ? `moves ${jumps[0]} to ${jumps.at(-1)}` : 'no move'} (${need})`]);
  await context.close();
};
const jobs = letters.flatMap(([size, font, space, rems]) => Object.entries(names).flatMap(([name, title]) => (font || size === '2' || space !== '1' ? [false] : [true, false]).map((before) => ({ name, title, size, font, space, rems, before }))));
await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.shift());) await one(job).catch((err) => note('STOPPED', JSON.stringify(job), err.message.slice(0, 200))); }));
// and opened afresh, as somebody sent it would: every way the page is laid out from the first it is drawn
const fresh = async ({ name, title, width = 1366, height }) => {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB' });
  await context.addInitScript(() => {
    localStorage.setItem('pixelreel-count', 'off');
    const seen = globalThis.seen = [];
    globalThis.moved = 0;
    new PerformanceObserver((list) => { for (const shift of list.getEntries()) globalThis.moved += shift.value; }).observe({ type: 'layout-shift', buffered: true });
    const look = () => {
      const reel = document.querySelector('#watch .reel'), box = document.getElementById('mynotes-box');
      if (reel && box && document.querySelector('#watch .reel-play')) {
        const now = `player's foot ${Math.round((reel.getBoundingClientRect().bottom + 8 - innerHeight) * 10) / 10}, box ${box.getBoundingClientRect().top < innerHeight - 60 ? 'beside' : 'under'}`;
        if (now !== seen.at(-1)) seen.push(now);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await context.route(`**${said.watch}**`, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: /html|json/.test(res.headers()['content-type'] ?? '') ? (await res.text()).replaceAll(was, title).replaceAll('A proper cup of tea', scene).replace(/ data-named="\w+"/, '').replace(/<html [^>]*/, (tag) => tag + namedLong(title)) : await res.body() }); });
  const page = await context.newPage();
  await page.goto(site + said.watch);
  await page.waitForTimeout(1800);
  lines.push(['afresh', `${name} name`, `${width}x${height}`, `${await page.evaluate(() => `moved ${globalThis.moved.toFixed(3)}: ${globalThis.seen.join(' -> ')}`)}`]);
  if (height === 650) await page.screenshot({ path: `${out}/afresh-${name}.png` });
  await context.close();
};
const loads = Object.entries(names).flatMap(([name, title]) => [642, 650, 670, 686].map((height) => ({ name, title, height })));
await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = loads.shift());) await fresh(job).catch((err) => note('STOPPED', JSON.stringify(job), err.message.slice(0, 200))); }));
// and with a scene's name that takes two lines in the usual letters
scene = 'Why the milk has to go in last of all';
const long = [642, 650, 670, 686].map((height) => ({ name: 'long scene', title: names.short, height }));
await Promise.all(long.map((job) => fresh(job).catch((err) => note('STOPPED', JSON.stringify(job), err.message.slice(0, 200)))));
for (const line of lines.sort((a, b) => a.join().localeCompare(b.join()))) note(line.join(' | '));
await browser.close();
