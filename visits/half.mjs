import { firefox } from 'playwright';
import { launch, SIZES, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), NAMES = { 8791: 'before', 8792: 'now', 8793: 'before', 8803: 'now' };
const quiet = (context, comfort) => context.addInitScript((set) => { try { localStorage.setItem('pixelreel-count', 'off'); if (set) localStorage.setItem('pixelreel-comfort', JSON.stringify(set)); } catch { /* none */ } }, comfort);
const ask = async (page, port) => {
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(900);
  await page.locator('#make textarea').first().fill('why has my gas bill gone up');
  await page.locator('#make textarea').first().press('Enter');
  await page.waitForURL(/\/r\//, { timeout: 40000 });
  await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').pixelreel.coming, null, { timeout: 60000 });
};
const measured = () => { const r = document.querySelector('.reel'), box = (el) => { const b = el?.getBoundingClientRect(); return b ? [Math.round(b.width), Math.round(b.height)] : null; }, off = [...r.querySelectorAll('.reel-keys button, .reel-words p.on')].filter((el) => { const b = el.getBoundingClientRect(); return b.width && (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < -1); }).map((el) => el.textContent.trim().slice(0, 20)); return { full: r.classList.contains('is-full'), picture: box(r.querySelector('canvas')), words: box(r.querySelector('.reel-words p.on')), rows: new Set([...r.querySelectorAll('.reel-keys button')].filter((b) => b.offsetWidth).map((b) => b.offsetTop)).size, off }; };
const half = async (port, width, height, how = '') => {
  const name = `${NAMES[port]}-${width}x${height}${how}`, touch = { deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const context = await browser.newContext({ viewport: { width, height }, ...touch, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await quiet(context, how === '-big' ? { font: 'opendyslexic', size: '3', space: '3' } : null);
  const page = await context.newPage(); page.on('pageerror', (e) => console.log(name, 'FAULT', e.message));
  try {
    await ask(page, port);
    const play = async (what) => {
      await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) document.querySelector('.reel-big').click(); });
      await wait(1500);
      if (!(await page.evaluate(() => document.querySelector('.reel').classList.contains('is-full')))) { await page.evaluate(() => document.querySelector('.reel-full')?.click()); await wait(700); }
      await page.evaluate(() => { const p = document.querySelector('.reel').pixelreel.player; p.goTo(1, 2500); }); await wait(500);
      console.log(name, what, JSON.stringify(await page.evaluate(measured))); await page.screenshot({ path: `${out}/${name}-${what}.png` });
      if (!how) { await page.evaluate(() => { document.querySelector('.reel-sound').click(); }); await wait(400); console.log(name, what, 'sound off', JSON.stringify(await page.evaluate(measured))); await page.screenshot({ path: `${out}/${name}-${what}-words.png` }); }
    };
    await play('made'); await page.reload({ waitUntil: 'load' }); await wait(1200); await play('again');
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
const letters = async (port, width, times) => {
  const name = `${NAMES[port]}-letters-${width}-${times}`, fox = await firefox.launch({ firefoxUserPrefs: { 'font.size.variable.x-western': Math.round(16 * times / 100) } });
  const context = await fox.newContext({ viewport: { width, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await quiet(context); const page = await context.newPage();
  try {
    await ask(page, port); await wait(500);
    console.log(name, JSON.stringify(await page.evaluate(() => { const ask = document.querySelector('.mynotes-ask'), shown = ask?.getClientRects().length > 0, past = (el) => Math.round(el.getBoundingClientRect().right - innerWidth); return { shown, letters: getComputedStyle(document.documentElement).fontSize, past: shown ? Math.max(...[...ask.querySelectorAll('*')].filter((e) => e.getClientRects().length).map(past)) : null, foot: Math.max(...[...document.querySelectorAll('.foot a, .foot button')].filter((e) => e.getClientRects().length).map(past)) }; })));
    await page.evaluate(() => document.querySelector('.mynotes-ask')?.scrollIntoView({ block: 'center' })); await wait(300);
    await page.screenshot({ path: `${out}/${name}.png` });
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await fox.close();
};
const jobs = [];
for (const [w, h] of [[390, 360], [667, 375]]) jobs.push(() => half(8792, w, h));
for (const [w, h] of [[390, 360], [430, 400], [360, 330], [390, 460], [320, 330], [667, 375], [390, 844]]) for (const port of h === 360 || h === 400 || h === 460 ? [8791, 8792] : [8792]) jobs.push(() => half(port, w, h, '-big'));
for (const port of [8803]) for (const [w, t] of [[390, 100], [390, 125], [390, 150], [360, 150], [390, 200], [1280, 150]]) jobs.push(() => letters(port, w, t));
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()(); }));
await browser.close();
