import { readFileSync } from 'node:fs';
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), DAY = 86400000, now = Date.now();
const NAMES = { 8791: 'today', 8792: 'shelf', 8793: 'sheet' }, reels = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8'));
const idOf = (i) => `Planted${String(i).padStart(15, '0')}`;
// in fits and starts, over about five months, as somebody makes them
const ageOf = (i, n) => (n <= 9 ? [0.02, 0.9, 1.1, 3, 6, 9, 15, 16, 24][i] : i * 0.75 + Math.sin(i) * 0.3);
const list = (n) => Array.from({ length: n }, (_, i) => { const at = Math.round(now - Math.max(0.01, ageOf(i, n)) * DAY); return { id: idOf(i), title: reels[i % reels.length].title, name: '', key: i % 7 === 5 ? '' : 'k', made: i % 7 === 5 ? 0 : at, seen: at }; });
const only = (process.env.ONLY ?? '390,1280').split(',').map(Number), ports = (process.env.PORTS ?? '8791,8792,8793').split(',');
const look = async (port, size, n) => {
  const { context, page } = await open(browser, size, { more: { serviceWorkers: 'block' }, init: { fn: (mine) => { try { if (!localStorage.getItem('pixelreel-mine')) localStorage.setItem('pixelreel-mine', mine); } catch { /* none */ } }, arg: JSON.stringify(list(n)) } });
  await page.route('**/r/Planted*/play.json*', (route) => { const i = Number(/Planted(\d+)/.exec(route.request().url())[1]), reel = reels[i % reels.length]; return route.fulfill({ json: { state: 'ready', title: reel.title, taught: ['Your phone feels which way gravity pulls.', 'Its wings push the air down, so the air pushes it up.', 'Tiny germs blow gas bubbles in the cheese.'][i % 3], reel, clips: [] } }); });
  const name = `${NAMES[port]}-${size}-${String(n).padStart(3, '0')}`, shot = (what, more = {}) => page.screenshot({ path: `${out}/${name}${what}.png`, ...more });
  try {
    await page.goto(`http://localhost:${port}/yours`, { waitUntil: 'load' }); await wait(1800); await shot('');
    console.log(name, 'tall', await page.evaluate(() => document.documentElement.scrollHeight), 'wide', await page.evaluate(() => document.documentElement.scrollWidth));
    if (n === 9 && port === '8792') { await page.evaluate(() => { document.getElementById('mine-edit').textContent = 'Rename or delete'; }); await shot('-words'); await page.evaluate(() => { document.getElementById('mine-edit').textContent = 'Edit'; }); }
    if (n >= 9 && port !== '8791') { await page.click('#mine-edit'); await wait(300); await shot('-edit'); if (n === 9) { await page.locator('.mine-keys button').nth(1).click(); await wait(200); await shot('-delete'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); } await page.click('#mine-edit'); }
    if (n === 9) { await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); await wait(500); await shot('-whole', { fullPage: true }); }
    if (n === 9) { for (const k of [1, 2]) { await page.evaluate((to) => scrollTo(0, innerHeight * to), k * 0.85); await wait(1100); await shot(`-s${k}`); } }
    if (n === 200) {
      for (const [k, y] of [[1, 1.4], [2, 3]]) { await page.evaluate((to) => scrollTo(0, innerHeight * to), y); await wait(900); await shot(`-down${k}`); }
      await page.evaluate(() => scrollTo(0, 0)); await wait(200);
      await page.fill('#mine-find-box', 'cat'); await wait(900); await shot('-find'); await page.fill('#mine-find-box', ''); await wait(200);
      if (port === '8792') { await page.locator('.mine-lid').nth(1).scrollIntoViewIfNeeded(); await shot('-tins'); await page.locator('.mine-lid').nth(1).click(); await wait(1200); await shot('-open'); }
    }
  } catch (err) { console.log(name, 'STOPPED', err.message.split('\n')[0]); }
  await context.close();
};
for (const size of only) for (const n of [1, 9, 200]) await Promise.all(ports.map((port) => look(port, size, n)));
await browser.close();
