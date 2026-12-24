// Ada, two, has Mum's phone. Mum pays for Small, and has left a page open: her account, the prices, or Your reels. A minute of taps,
// as a small hand gives them: anywhere, often twice, often in the same place. Several times over, each on an account of its own. What has changed?
import { AS_LIVE, ask, chromium, finish, PHONE, signIn, sleep, stand } from './kit.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '5000', PIXELREEL_TRIES_PER_HOUR: '5000' });
const browser = await chromium.launch(), rows = [];
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const state = async (page) => { await page.goto(`${here.url}/you`).catch(() => {}); await sleep(1300); return page.evaluate(async () => { const a = await fetch('/account', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})), t = (document.querySelector('main')?.innerText ?? '').replace(/\s+/g, ' '); const r = await fetch('/account/reels', { cache: 'no-store' }).then((x) => x.json()).catch(() => ({})); return { signedIn: Boolean(a.signedIn), left: a.left, plan: /You have stopped/.test(t) ? 'stopped' : t.match(/(Small|Big): \d+ more/)?.[1] ?? 'none', emails: [...document.querySelectorAll('main input[type=checkbox]')].map((e) => (e.checked ? 'on' : 'off')).join('/'), reels: r.reels?.length }; }); };
const one = async (where, seed) => {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), roll = dice(seed * 7919), went = [], s = { page, url: here.url };
  await signIn(s, `mum-${where.replace(/\W/g, '')}-${seed}@example.org`); await page.goto(`${here.url}/plans`); await sleep(1100);
  await page.locator('[data-choose]:visible').first().click(); await sleep(500); await page.locator('#till-go').click(); await page.waitForSelector('#pays', { timeout: 12000 }); await page.click('#pays'); await page.waitForURL((u) => u.port === '8800', { timeout: 12000 }); await sleep(2500);
  await ask(page, 'My first morning at the cafe').catch(() => {}); await page.waitForURL(/\/r\//, { timeout: 12000 }).catch(() => {}); await sleep(6000);
  const was = await state(page); let left = 0;
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) went.push(new URL(f.url()).pathname.replace(/^\/r\/.*/, '/r/…') + (new URL(f.url()).port === '8800' ? '' : ' (Stripe)')); });
  page.on('request', (r) => { if (r.method() === 'POST' && !/account\/reels|counts|came/.test(r.url())) { const u = new URL(r.url()); went.push(`POST ${u.pathname}`); } });
  await page.goto(`${here.url}${where}`); await sleep(1500); let x = 200, y = 400;
  for (let i = 0; i < 150; i++) {
    if (roll() < 0.45) { x = 8 + roll() * 374; y = 8 + roll() * 828; }   // else the same place again
    if (roll() < 0.08) { await page.mouse.wheel(0, (roll() - 0.35) * 900).catch(() => {}); }
    await page.touchscreen.tap(x, y).catch(() => {}); await sleep(70 + roll() * 260);
    if (!page.url().startsWith(here.url)) { left++; await page.goto(`${here.url}${where}`).catch(() => {}); }   // off the site: Mum's phone comes back to it
  }
  await page.screenshot({ path: join(out, `${where.slice(1)}-${seed}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {});
  const is = await state(page), changed = Object.keys(was).filter((k) => was[k] !== is[k]).map((k) => `${k}: ${was[k]} -> ${is[k]}`);
  rows.push({ where, seed, was, is, went }); console.log(`[ada] ${where} #${seed}: ${changed.join(', ') || 'nothing changed'} | presses that asked for something: ${went.filter((w) => w.startsWith('POST')).join(', ') || 'none'} | pages: ${[...new Set(went.filter((w) => !w.startsWith('POST')))].join(' ').slice(0, 160)}`);
  await context.close();
};
const jobs = [], [first, places] = (process.env.ADA ?? '1 /you,/plans,/yours').split(' '); for (let seed = Number(first); seed < Number(first) + 5; seed++) for (const where of places.split(',')) jobs.push(() => one(where, seed));
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await jobs.shift()().catch((e) => console.log(`[ada] one stopped: ${e.message.split('\n')[0]}`)); }));
writeFileSync(join(out, 'ada.json'), JSON.stringify(rows, null, 1)); await browser.close(); await finish(out); await here.stop(); process.exit(0);
