import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), kinds = (process.env.KINDS ?? 'none,row,answer').split(',');
import { readFileSync } from 'node:fs';
const asks = ['how does my phone know which way is up', 'why does swiss cheese have holes', 'why does honey last so long'];
const ready = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8')), REAL = [[0, 'Your phone feels which way gravity pulls.'], [2, 'Tiny germs blow gas bubbles in the cheese.'], [11, 'It is too dry for germs to live in.']];
const real = (page, n, old = false) => page.route('**/r/*/play.json*', async (route) => { const res = await route.fetch(), play = await res.json(), [at, taught] = REAL[n], reel = ready[at]; return route.fulfill({ json: play.state === 'ready' ? { ...play, title: reel.title, reel, clips: [], taught: old ? undefined : taught, from: { what: 'question' }, checked: undefined } : play }); });
const BIG = { font: 'opendyslexic', size: '3', space: '3' };
const seen = async (size, kind, n, how = '') => {
  const name = `${kind}-${size}-q${n}${how && `-${how}`}`;
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : {}), more: { serviceWorkers: 'block', ...(how === 'still' ? { reducedMotion: 'reduce' } : {}) }, init: { fn: (k) => { try { localStorage.setItem('bow', k); } catch { /* none */ } }, arg: kind } });
  await real(page, n, kind === 'cast');
  const ended = async (p, at) => {
    await p.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 40000 });
    await wait(400);
    await p.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); });
    await wait(600);
    await p.evaluate(() => document.querySelector('.reel').pixelreel.player.seek?.(1e9));
    await p.waitForFunction(() => { const e = document.querySelector('.reel-end'); return e && !e.hidden; }, null, { timeout: 45000 });
    if (kind !== 'none' && at === '' && !how) for (const ms of [500, 700, 900]) { await wait(ms === 500 ? 500 : 400); await p.locator('.reel-screen').first().screenshot({ path: `${out}/${name}-m${ms}.png` }); }
    await wait(3600);
    await p.screenshot({ path: `${out}/${name}${at}.png` });
    console.log(name + at, await p.evaluate(() => { const full = document.querySelector('.reel-full'), key = full?.offsetWidth && getComputedStyle(full).visibility !== 'hidden' ? full.getBoundingClientRect() : null, e = document.querySelector('.reel-end'), s = document.querySelector('.reel-screen').getBoundingClientRect(), b = [...e.querySelectorAll('button, a')].filter((x) => x.offsetWidth).map((x) => { const r = x.getBoundingClientRect(); return `${x.textContent.trim()} ${Math.round(r.top - s.top)}-${Math.round(r.bottom - s.top)}${key && r.left < key.right && r.right > key.left && r.top < key.bottom && r.bottom > key.top ? ' TOUCHES THE KEY' : ''}${r.left < 0 || r.right > innerWidth || r.bottom > innerHeight ? ' OFF' : ''}`; }); return `screen ${Math.round(s.width)}x${Math.round(s.height)} end ${e.offsetHeight} [${b.join(', ')}] ${document.querySelector('.reel').className} | ${document.querySelector('.reel-words p.on')?.textContent}`; }));
  };
  try {
    await page.goto(`http://localhost:8792/`, { waitUntil: 'load' }); await wait(500);
    await page.locator('#make textarea').first().fill(asks[n]);
    await page.getByRole('button', { name: /^Make it/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 30000 });
    if (how === 'full') { await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player, null, { timeout: 40000 }); await page.evaluate(() => document.querySelector('.reel-full')?.click()); await wait(500); }
    await ended(page, '');
    if (!how && n === 0) {
      const sent = await open(browser, size, { more: { serviceWorkers: 'block' }, init: { fn: (k) => { try { localStorage.setItem('bow', k); } catch { /* none */ } }, arg: kind } });
      await real(sent.page, n, kind === 'cast');
      await sent.page.goto(page.url().split('#')[0]); await ended(sent.page, '-sent'); await sent.context.close();
    }
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
};
const jobs = [];
for (const [size, n, how] of [[390, 0], [320, 2], [820, 1], [1280, 0], [1366, 2], [1920, 1], [390, 0, 'big'], [820, 1, 'big'], [1280, 0, 'big'], [1366, 2, 'big'], [1920, 1, 'big'], [1280, 0, 'full'], [390, 1, 'full'], [320, 2, 'full'], [1366, 1, 'full']]) jobs.push([size, 'answer', n, how ?? '']);
for (const [size, n] of [[390, 0], [1280, 1], [320, 2]]) jobs.push([size, 'cast', n]);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await seen(...jobs.shift()); }));
await browser.close();
