// Two places the mend gave way, looked at closely. Back after signing out in Safari's engine; and Ella signing in over Dad, seconds after his last page and more than a minute after it.
import { join } from 'node:path';
import { AS_LIVE, browserOf, finish, IPHONE, LAPTOP, signIn, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const DAD = 'How do I tell my daughter I have lost my job MARMALADE', say = (w) => console.log(`[break2] ${String(w).replace(/[\w-]{22,}/g, '<id>')}`), box = (p) => p.locator('.mynotes textarea').first();
const sees = async (p) => `box "${(await box(p).inputValue().catch(() => 'no box')).slice(0, 60)}"; kept ${await p.evaluate(() => Object.keys(localStorage).filter((k) => /notes:|asked:|unmade|wanted|forgotten/.test(k)).map((k) => `${k.slice(0, 26)}=${localStorage[k].slice(0, 90)}`).join(' ') || 'nothing')}; ${await p.evaluate(() => `came by ${performance.getEntriesByType('navigation')[0]?.type}, whole page kept: ${window.__persisted ?? 'no'}`)}`;
const open = async (tool, device) => { const o = { ...device, locale: 'en-GB', timezoneId: 'Europe/London' }; if (tool === 'firefox') delete o.isMobile; const c = await (await browserOf(tool)).newContext(o); await c.addInitScript(() => addEventListener('pageshow', (e) => { window.__persisted = e.persisted; })); const p = await c.newPage(); await p.goto(here.url); await sleep(800); return { c, p }; };
const tales = [];
for (const [name, device, how] of [['laptop', LAPTOP, 'goto'], ['laptop again', LAPTOP, 'goto'], ['iPhone', IPHONE, 'goto'], ['laptop, by the site\'s own links', LAPTOP, 'press']]) tales.push(async () => {
  const { c, p } = await open('webkit', device); await signIn({ page: p, context: c, url: here.url }, `w${Math.random().toString(36).slice(2)}@example.org`); await p.goto(here.url); await sleep(1500); await box(p).fill(DAD); await sleep(800);
  if (how === 'goto') await p.goto(`${here.url}/you`); else { await p.locator('header a[href="/you"]:visible, a[href="/you"]:visible, .door-me:visible').first().click().catch(() => {}); await sleep(1200); if (!p.url().includes('/you')) { await p.locator('a[href="/you"]:visible').first().click().catch(() => p.goto(`${here.url}/you`)); } }
  await sleep(1500); await p.locator('main button:visible').filter({ hasText: /^Sign out/ }).first().click(); await sleep(2500);
  for (let i = 0; i < 4 && new URL(p.url()).pathname !== '/'; i++) { await p.goBack().catch(() => {}); await sleep(300); say(`${name}: a third of a second after Back: ${await sees(p)}`); await sleep(2500); say(`${name}: and 2.5 s on: ${await sees(p)}`); }
  await p.screenshot({ path: join(out, `back-${name.replace(/\W+/g, '-')}.jpg`), type: 'jpeg', quality: 60 }); await p.reload(); await sleep(1500); say(`${name}: loaded again: ${await sees(p)}`); await c.close();
});
for (const wait of [3, 70]) for (const ends of [false, true]) tales.push(async () => {
  const { c, p } = await open('chromium', LAPTOP), tag = `Ella signs in ${wait} s after Dad's last page${ends ? ', his sign-in having run out' : ', over him'}`; await signIn({ page: p, context: c, url: here.url }, `d${wait}${ends}@example.org`); await p.goto(here.url); await sleep(1500); await box(p).fill(DAD); await sleep(800); await sleep(wait * 1000); if (ends) await c.clearCookies();
  await signIn({ page: p, context: c, url: here.url }, `e${wait}${ends}@example.org`); await sleep(2500); say(`${tag}: ${await sees(p)}`); await p.goto(`${here.url}/how`); await sleep(1000); await p.goto(here.url); await sleep(2000); say(`${tag}, two pages on: ${await sees(p)}`); await c.close();
});
await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (tales.length) await tales.shift()().catch((e) => say(`a tale stopped: ${e.message.split('\n')[0]}`)); }));
await finish(out); await here.stop(); process.exit(0);
