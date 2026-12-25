// the front page whole, as somebody with three reels here meets it: for judges
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), now = Date.now();
const own = ['volcano', 'cup-of-tea', 'gas-meter'].map((name, i) => ({ reel: JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8')), id: `reel0${i}aaaaaaaaaaaaaaaa`, made: now - (i * 20 + 3) * 3_600_000 }));
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage(); p.on('pageerror', (e) => console.log('FRONTPIC PAGE ERROR', e.message));
  await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await x.route(/\/r\/reel0(\d)\w+\/play\.json/, (r) => { const { reel } = own[Number(/reel0(\d)/.exec(r.request().url())[1])]; return r.fulfill({ json: { state: 'ready', title: reel.title, reel, clips: [], playful: true } }); });
  await x.addInitScript((list) => localStorage.setItem('pixelreel-mine', JSON.stringify(list)), own.map(({ reel, id, made }) => ({ id, title: reel.title, key: 'k'.repeat(24), made })));
  await p.goto('/', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500);
  const tall = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < tall; y += h) { await p.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y); await p.waitForTimeout(250); } await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(600);
  console.log(`FRONTPIC ${w}: ${JSON.stringify(await p.evaluate(() => ({ tall: document.documentElement.scrollHeight, today: document.querySelector('.asked-cut > .today')?.checkVisibility() ?? null, at: Math.round(document.querySelector('.asked-cut').getBoundingClientRect().top) })))}`);
  await p.screenshot({ path: `${out}/front-${w}.jpg`, type: 'jpeg', quality: 62, fullPage: true }); await x.close();
}
await c.close(); process.exit(0);
