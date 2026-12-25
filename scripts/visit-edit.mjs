// Your reels: the key that renames and deletes, before it is pressed and after, and whether anything under it moves
import { chromium } from 'playwright'; import { readFileSync } from 'node:fs';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`EDIT ${what}: ${JSON.stringify(o).slice(0, 700)}`);
const own = ['volcano', 'why-is-the-sky-blue', 'gas-meter'].map((name) => JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8'))), now = Date.now();
for (const many of [3, 9]) for (const [w, h, big, font] of [[320, 640], [320, 640, true, 'opendyslexic'], [360, 740], [390, 844], [390, 844, true], [820, 1180], [1280, 800], [1280, 800, true], [1366, 650], [1920, 1080]]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, bypassCSP: true, serviceWorkers: 'block' }), p = await x.newPage(); p.on('pageerror', (e) => say('PAGE ERROR', e.message));
  await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await x.route(/\/r\/reel\d\d\w+\/play\.json/, (r) => { const i = Number(/reel(\d\d)/.exec(r.request().url())[1]) % 3; return r.fulfill({ json: { state: 'ready', title: own[i].title, reel: own[i], clips: [], playful: true } }); });
  await x.addInitScript((list) => { localStorage.setItem('pixelreel-mine', JSON.stringify(list)); }, Array.from({ length: many }, (_, i) => ({ id: `reel${String(i).padStart(2, '0')}aaaaaaaaaaaaaaaa`, title: own[i % 3].title, key: 'k'.repeat(24), at: now - (i + 1) * 3_600_000 })));
  await p.goto('/yours', { waitUntil: 'load' }); if (big) await p.evaluate((one) => { const d = document.documentElement.dataset; d.size = '3'; d.space = '3'; if (one) d.font = one; }, font); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  const look = () => p.evaluate(() => { const box = (q) => { const e = document.querySelector(q); if (!e?.checkVisibility()) return null; const b = e.getBoundingClientRect(); return [b.left, b.top + scrollY, b.width, b.height].map(Math.round); };
    return { off: document.documentElement.scrollWidth - innerWidth, key: box('#mine-edit'), name: box('#mine-title'), list: box('#mine-list'), first: box('.mine-list .poster'), out: box('.mine .for-out'), says: document.querySelector('#mine-edit').textContent, out2: document.querySelector('.mine .for-out')?.innerText }; });
  const before = await look(); if ([320, 390, 1280].includes(w)) await p.screenshot({ path: `${out}/${many}-${w}${big ? '-big' : ''}-1.jpg`, type: 'jpeg', quality: 60 });
  await p.locator('#mine-edit').click(); await p.waitForTimeout(300); const after = await look(); if ([320, 390, 1280].includes(w)) await p.screenshot({ path: `${out}/${many}-${w}${big ? '-big' : ''}-2.jpg`, type: 'jpeg', quality: 60 });
  await p.locator('#mine-edit').click(); await p.waitForTimeout(200); const again = await look();
  say(`${many} at ${w}${big ? ' biggest' : ''}`, { moved: JSON.stringify([before.key, before.list?.slice(0, 2)]) === JSON.stringify([after.key, after.list?.slice(0, 2)]) ? 'nothing' : [before.key, after.key, before.list, after.list], pressed: after.says, again: again.says, ...before });
  await x.close();
}
await c.close(); process.exit(0);
