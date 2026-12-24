import { SIZES, wait, open, launch } from './lib.mjs';
import { NAMES } from './names.mjs';
const [door, out, quick] = process.argv.slice(2);
const only = (process.env.ONLY ?? Object.keys(SIZES).join()).split(',');
console.log(NAMES.length, 'names');
// two hundred reels, copies of the ones kept ready
const ask = async (question) => {
  const res = await fetch(`${quick}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: quick, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [question] }) });
  const answer = await res.json();
  if (!answer.id) console.log('refused', JSON.stringify(answer).slice(0, 200));
  return answer;
};
const home = await (await fetch(quick)).text();
const t0 = Date.now();
const made = [];
const pool = NAMES.slice(0, 12);
for (let i = 0; i < 200; i += 20) made.push(...await Promise.all(Array.from({ length: 20 }, (_, j) => ask(pool[(i + j) % pool.length]))));
console.log('made', made.length, Date.now() - t0, 'ms');
await wait(4000);
const now = Date.now(), DAY = 86400000;
const list = (n) => made.filter((m) => m.id).slice(0, n).map((m, i) => ({ id: m.id, title: NAMES[i % NAMES.length], name: i === 3 ? 'The gas letter, for Mum' : '', key: i % 7 === 5 ? '' : m.key, made: now - Math.round(i * DAY * 0.9), seen: now - Math.round(i * DAY * 0.9) }));
const browser = await launch();
await Promise.all(only.map(async (size) => {
  for (const n of [0, 1, 9, 200]) {
    const { context, page } = await open(browser, size, { init: { fn: (reels) => { try { if (!localStorage.getItem('pixelreel-mine')) localStorage.setItem('pixelreel-mine', reels); } catch { /* none */ } }, arg: JSON.stringify(list(n)) } });
    try {
      const from = Date.now();
      await page.goto(`${quick}/yours`); await wait(n === 200 ? 3000 : 1800);
      await page.screenshot({ path: `${out}/${size}-yours-${String(n).padStart(3, '0')}.png` });
      console.log(size, n, 'tall', await page.evaluate(() => document.documentElement.scrollHeight), 'in', Date.now() - from);
      if (n === 9) await page.screenshot({ path: `${out}/${size}-yours-009-whole.png`, fullPage: true });
      if (n === 1) { await page.goto(quick); await wait(1500); await page.screenshot({ path: `${out}/${size}-home-with-one.png` }); }
      if (n === 200) {
        await page.locator('#mine-find-box').fill('cat'); await wait(600);
        await page.screenshot({ path: `${out}/${size}-yours-200-find.png` });
        await page.locator('#mine-find-box').fill(''); await wait(300);
        await page.locator('.mine-keys button').nth(1).click(); await wait(300);
        await page.screenshot({ path: `${out}/${size}-yours-200-delete.png` });
      }
    } catch (err) { console.log(size, n, 'STOPPED', err.message.slice(0, 200)); }
    await context.close();
  }
}));
await browser.close();
