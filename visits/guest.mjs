// The end of a reel somebody was sent, with two questions to tap, three ways
import { launch, open, wait } from './lib.mjs'; import { readFileSync } from 'node:fs';
const out = process.argv[2], browser = await launch(), kinds = (process.env.KINDS ?? 'now,under,ask').split(',');
const ready = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8')), REAL = [[0, 'Your phone feels which way gravity pulls.'], [2, 'Tiny germs blow gas bubbles in the cheese.'], [11, 'It is too dry for germs to live in.']];
const real = (page, n) => page.route('**/r/*/play.json*', async (route) => { const res = await route.fetch(), play = await res.json(), [at, taught] = REAL[n], reel = ready[at]; return route.fulfill({ json: play.state === 'ready' ? { ...play, title: reel.title, reel, clips: [], taught, from: { what: 'question' }, checked: undefined } : play }); });
const BIG = { font: 'opendyslexic', size: '3', space: '3' }, asks = ['how does my phone know which way is up', 'why does swiss cheese have holes', 'why does honey last so long'], links = [];
for (const [n, ask] of asks.entries()) { const { context, page } = await open(browser, 1280, { more: { serviceWorkers: 'block' } }); await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(400); await page.locator('#make textarea').first().fill(ask); await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 30000 }); links[n] = page.url().split('#')[0]; await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 60000 }); await context.close(); }
const seen = async (size, kind, n, how = '') => {
  const name = `${kind}-${size}-q${n}${how && `-${how}`}`;
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : {}), more: { serviceWorkers: 'block', ...(how === 'still' ? { reducedMotion: 'reduce' } : {}) }, init: { fn: (k) => { try { localStorage.setItem('guest', k === 'now' ? '' : k); } catch { /* none */ } }, arg: kind } });
  try {
    await real(page, n); await page.route('**/next.json', (r) => r.fulfill({ json: { next: [{ on: 'same', questions: [['Why do traffic jams come from nowhere?', 'Why is the sky blue?', "Why can't a country just print more money?"][n]] }, { on: 'other', questions: [['Why does popcorn pop?', 'Why do songs get stuck in your head?', 'Why does toothpaste ruin orange juice?'][n]] }] } })); await page.goto(links[n]);
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 40000 }); await wait(400);
    if (how === 'full') { await page.evaluate(() => document.querySelector('.reel-full')?.click()); await wait(500); }
    await page.evaluate(() => document.querySelector('.reel').pixelreel.start()); await wait(2500);
    await page.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
    await page.waitForFunction(() => { const e = document.querySelector('.reel'); return e.classList.contains('end-shown'); }, null, { timeout: 45000 });
    for (const at of [2200, 4700, 6800]) { await wait(at === 2200 ? 2200 : at === 4700 ? 2300 : 2000); if (at !== 4700 || kind === 'ask') await page.screenshot({ path: `${out}/${name}${at === 6800 ? '' : `-m${at}`}.png` }); }
    console.log(name, await page.evaluate(() => { const r = document.querySelector('.reel'), box = (e) => { const b = e?.getBoundingClientRect(); return b && b.height ? [b.left, b.top, b.width, b.height].map(Math.round).join(',') : '-'; }; return `${r.className} | reel ${box(r)} | list ${[...document.querySelectorAll('#watch-next .btn')].map(box).join(' ')} | send ${box(document.querySelector('.watch-foot [data-send-it]'))} | wide ${document.documentElement.scrollWidth - innerWidth}`; }));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
};
const jobs = [];
for (const kind of kinds) { for (const [size, n] of [[320, 1], [390, 0], [390, 2], [1280, 0], [1366, 1]]) jobs.push([size, kind, n, ""]); if (kind !== "now") for (const [size, n, how] of [[320, 0, "big"], [390, 0, "big"], [390, 1, "full"], [1280, 0, "big"]]) jobs.push([size, kind, n, how]); }
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await seen(...jobs.shift()); }));
await browser.close();
