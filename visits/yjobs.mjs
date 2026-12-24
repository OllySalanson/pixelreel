// Your reels on main (8791) and on this branch (8792), with two hundred and with nine: a picture and what is in it, for the job test
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), DAY = 86400000, now = Date.now(), FIND = readFileSync(new URL('./find.txt', import.meta.url), 'utf8');
const reels = JSON.parse(readFileSync(new URL('./ready.json', import.meta.url), 'utf8')), idOf = (i) => `Planted${String(i).padStart(15, '0')}`;
const ageOf = (i, n) => (n <= 9 ? [0.02, 0.9, 1.1, 3, 6, 9, 15, 16, 24][i] : i * 0.75 + Math.sin(i) * 0.3);
const list = (n) => Array.from({ length: n }, (_, i) => { const at = Math.round(now - Math.max(0.01, ageOf(i, n)) * DAY); return { id: idOf(i), title: reels[i % reels.length].title, name: '', key: 'k', made: at, seen: at }; });
await Promise.all([[8791, 'today', 200], [8792, 'now', 200], [8791, 'today', 9], [8792, 'now', 9], [8792, 'words', 200]].map(async ([port, which, n]) => {
  const { context, page } = await open(browser, 390, { more: { serviceWorkers: 'block' }, init: { fn: (mine) => { try { localStorage.setItem('pixelreel-mine', mine); } catch { /* none */ } }, arg: JSON.stringify(list(n)) } });
  await page.route('**/r/Planted*/play.json*', (route) => { const i = Number(/Planted(\d+)/.exec(route.request().url())[1]), reel = reels[i % reels.length]; return route.fulfill({ json: { state: 'ready', title: reel.title, taught: 'Your phone feels which way gravity pulls.', reel, clips: [] } }); });
  await page.goto(`http://localhost:${port}/yours`, { waitUntil: 'load' }); await wait(2200);
  if (which === 'words') await page.evaluate(() => { document.getElementById('mine-edit').textContent = 'Rename or delete'; });
  const name = `${which}-${n}`; mkdirSync(`${out}/${name}`, { recursive: true });
  await page.screenshot({ path: `${out}/${name}/page.png` });
  const found = await page.evaluate(FIND), scale = await page.evaluate(() => devicePixelRatio);
  writeFileSync(`${out}/${name}/page.json`, JSON.stringify({ ...found, scale, from: name }, null, 1));
  console.log(name, found.things.filter((t) => t.kind === 'press' || t.kind === 'box').map((t) => t.text).join(' | '));
  await context.close();
}));
await browser.close();
