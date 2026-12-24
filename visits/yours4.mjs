// Your reels on main (8791) and on this branch (8792), at every size and with one, three, nine and two hundred
import { readFileSync } from 'node:fs';
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), DAY = 86400000, now = Date.now(), NAMES = { 8791: 'today', 8792: 'now' };
const reels = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8')), idOf = (i) => `Planted${String(i).padStart(15, '0')}`;
const ageOf = (i, n) => (n <= 9 ? [0.02, 0.9, 1.1, 3, 6, 9, 15, 16, 24][i] : i * 0.75 + Math.sin(i) * 0.3), BIG = { font: 'opendyslexic', size: '3', space: '3' };
const list = (n) => Array.from({ length: n }, (_, i) => { const at = Math.round(now - Math.max(0.01, ageOf(i, n)) * DAY), sent = i % 7 === 5; return { id: idOf(i), title: reels[i % reels.length].title, name: '', key: sent ? '' : 'k', made: sent ? 0 : at, seen: at }; });
const look = async (port, size, n, how = '') => {
  const { context, page } = await open(browser, size, { ...(how === 'big' ? { comfort: BIG } : {}), more: { serviceWorkers: 'block' }, init: { fn: (mine) => { try { if (!localStorage.getItem('pixelreel-mine')) localStorage.setItem('pixelreel-mine', mine); } catch { /* none */ } }, arg: JSON.stringify(list(n)) } });
  await page.route('**/r/Planted*/play.json*', (route) => { const i = Number(/Planted(\d+)/.exec(route.request().url())[1]), reel = reels[i % reels.length]; return route.fulfill({ json: { state: 'ready', title: reel.title, taught: ['Your phone feels which way gravity pulls.', 'Its wings push the air down, so the air pushes it up.', 'Tiny germs blow gas bubbles in the cheese.'][i % 3], reel, clips: [] } }); });
  const name = `${NAMES[port]}-${size}-${String(n).padStart(3, '0')}${how && `-${how}`}`, shot = (what, more = {}) => page.screenshot({ path: `${out}/${name}${what}.png`, ...more });
  try {
    await page.goto(`http://localhost:${port}/yours`, { waitUntil: 'load' }); await wait(2000); await shot('');
    console.log(name, await page.evaluate(() => { const seen = [...document.querySelectorAll('#mine-list .mine-reel')].filter((li) => { const r = li.querySelector('a').getBoundingClientRect(); return r.bottom <= innerHeight && r.width; }).length; const off = [...document.querySelectorAll('.yours *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > document.documentElement.clientWidth + 1; }).map((e) => e.className).slice(0, 3); return JSON.stringify({ tall: document.documentElement.scrollHeight, whole: seen, off }); }));
    if (n >= 9) { await page.evaluate(() => scrollTo(0, innerHeight * 0.85)); await wait(1100); await shot('-s1'); await page.evaluate(() => scrollTo(0, 0)); }
    if (port === 8792 && n === 9) { await page.click('#mine-edit'); await wait(300); await shot('-edit'); await page.locator('.mine-keys button').nth(3).click(); await wait(200); await shot('-delete'); }
    if (port === 8792 && n === 3 && !how) { await page.keyboard.press('Tab'); const stops = []; for (let k = 0; k < 9; k++) { stops.push(await page.evaluate(() => document.activeElement?.innerText?.trim().split('\n')[0] ?? '')); await page.keyboard.press('Tab'); } console.log(name, 'tabs', stops.join(' > ')); }
    if (port === 8792 && n === 200 && !how) { await page.locator('.mine-lid').nth(1).focus(); await page.keyboard.press('Enter'); await wait(1200); await shot('-open'); }
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
const jobs = [[8791, 1280, 1], [8791, 1280, 200], [8791, 1280, 9]];
for (const n of [1, 3, 9, 200]) jobs.push([8792, 1280, n], [8792, 390, n]);
jobs.push([8792, 320, 9], [8792, 820, 9], [8792, 820, 200], [8792, 1366, 9], [8792, 1920, 9], [8792, 1920, 1], [8792, 390, 9, 'big'], [8792, 1280, 9, 'big'], [8792, 1280, 1, 'big'], [8792, 320, 200, 'big']);
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await look(...jobs.shift()); }));
await browser.close();
