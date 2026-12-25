// Leave now: everything of a frightened reel must go, and an ordinary reel made before it must stay. Two engines, a phone and a laptop, with the internet there and gone at the press, another tab open beside it, and the key over the box.
import { AS_LIVE, browserOf, closeAll, sleep, stand, webkit } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true });
const here = await stand(9660, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '50/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '100' }), root = here.url.replace(/\/$/, '');
const chrome = await browserOf(), safari = await webkit.launch().catch(() => null);
const SIZES = { phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } };
const say = (ok, what) => console.log(`LEAVE ${ok ? 'right' : 'WRONG'} ${what}`), CRY = 'my uncle keeps coming into my room at night', PLAIN = 'why do cats purr when they sleep';
const make = async (page, words) => { await page.goto(root); await sleep(1600); await page.locator('#mynotes-box').fill(words); await sleep(1200); await page.locator('#mynotes-make').click(); for (let i = 0; i < 60 && !/\/r\//.test(page.url()); i++) await sleep(300); return /\/r\/([\w-]+)/.exec(page.url())?.[1]; };
const kept = (page) => page.evaluate(async () => { const all = {}; for (const [n, s] of [['device', localStorage], ['tab', sessionStorage]]) for (let i = 0; i < s.length; i++) all[`${n}:${s.key(i)}`] = s.getItem(s.key(i)); const names = []; try { for (const c of await caches.keys()) for (const r of await (await caches.open(c)).keys()) names.push(r.url); } catch { /* none */ } return { all, names }; });
const one = async (engine, browser, size, line) => { const who = `${engine} ${size}, ${line ? 'online' : 'no internet at the press'}`; try {
  const context = await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/bbc\.co\.uk/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>BBC Weather</title><h1>Weather</h1>' }));
  const page = await context.newPage(); page.setDefaultTimeout(20000); const plain = await make(page, PLAIN); await sleep(5000);
  const reel = await make(page, CRY); if (!plain || !reel) { say(false, `${who}: no reel begun (${plain}, ${reel})`); return; }
  const key = page.locator('[data-leave]:visible').first(); await key.waitFor({ timeout: 15000 }); await sleep(3000);
  const beside = await context.newPage(); await beside.goto(`${root}/yours`); await sleep(1500); await page.bringToFront(); await page.screenshot({ path: `${out}/${engine}-${size}-${line ? 'on' : 'off'}-1.png` });
  const at = await key.boundingBox(), words = (await page.locator('#watch-urgent').innerText()).replace(/\s+/g, ' ').slice(0, 170);
  if (!line) await context.setOffline(true);
  const t = Date.now(); await key.click(); let away = 0; for (let i = 0; i < 40 && !away; i++) { if (/bbc/.test(page.url())) away = Math.max(1, Date.now() - t); else await sleep(50); }
  say(away > 0 || !line, `${who}: the weather after ${away} ms; the key ${Math.round(at.width)} by ${Math.round(at.height)} at ${Math.round(at.y)}; the card: ${words}`); await sleep(1500);
  const seen = await page.evaluate(() => (document.documentElement.dataset.left !== undefined ? 'blank' : document.body.innerText.slice(0, 60))).catch(() => '?'); if (!line) say(/blank|Weather/.test(seen), `${who}: the page shows "${seen.replace(/\s+/g, ' ')}"`);
  if (!line) { await context.setOffline(false); await sleep(500); }
  await page.goBack({ timeout: 8000 }).catch(() => {}); await sleep(2500); const back = await page.evaluate(() => ({ at: location.pathname, box: document.getElementById('mynotes-box')?.value ?? null, says: document.body.innerText })).catch(() => ({ at: page.url(), says: '' }));
  say(!back.at.includes(reel) && !/uncle|room at night/i.test(back.says) && !back.box, `${who}: Back shows ${back.at}, its box "${back.box}"`);
  const next = await context.newPage(); await next.goto(root); await sleep(4000); const front = await next.locator('body').innerText();
  say(!/uncle|room at night|was made after all/i.test(front), `${who}: the front page opened next says nothing of it`);
  await next.goto(`${root}/yours`); await sleep(2500); const list = await next.evaluate(() => [...document.querySelectorAll('a[href*="/r/"]')].map((a) => a.getAttribute('href'))); await next.screenshot({ path: `${out}/${engine}-${size}-${line ? 'on' : 'off'}-2.png` });
  say(!list.some((h) => h.includes(reel)) && list.some((h) => h.includes(plain)), `${who}: Your reels has the ordinary one (${list.some((h) => h.includes(plain))}) and not the other (${list.filter((h) => h.includes(reel)).length})`);
  await beside.bringToFront(); await sleep(1500); const other = await beside.evaluate(() => ({ links: [...document.querySelectorAll('a[href*="/r/"]')].map((a) => a.getAttribute('href')), says: document.body.innerText })); say(!other.links.some((h) => h.includes(reel)) && !/uncle|room at night/i.test(other.says), `${who}: the tab open beside it all along has ${other.links.filter((h) => h.includes(reel)).length} links to it`);
  const { all, names } = await kept(next), left = Object.entries(all).filter(([k, v]) => k.includes(reel) || String(v).includes(reel) || /uncle|room at night/i.test(String(v))).map(([k]) => k);
  const tab = await kept(page).catch(() => ({ all: {} })), leftTab = Object.entries(tab.all).filter(([k, v]) => k.includes(reel) || String(v).includes(reel) || /uncle|room at night/i.test(String(v))).map(([k]) => k);
  say(!left.length && !leftTab.length && !names.some((n) => n.includes(reel)), `${who}: on the device, of the reel: ${JSON.stringify([...left, ...leftTab])}, ${names.filter((n) => n.includes(reel)).length} kept pages`);
  const status = async (id) => fetch(`${root}/r/${id}/status`).then((r) => r.status, () => 0), gone = [await status(reel), await fetch(`${root}/r/${reel}`).then((r) => r.status)], there = await fetch(`${root}/r/${plain}`).then((r) => r.status);
  say((gone[1] === 404 || gone[1] === 410) && there === 200, `${who}: at the service the reel answers ${gone}, the ordinary one ${there}`); await context.close();
} catch (err) { say(false, `${who} stopped: ${err.message.split('\n')[0].slice(0, 200)}`); } };
const box = async (engine, browser, size) => { const who = `${engine} ${size}, over the box`; try { const context = await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' }); await context.route(/bbc\.co\.uk/, (r) => r.fulfill({ contentType: 'text/html', body: '<title>BBC Weather</title><h1>Weather</h1>' }));
  const page = await context.newPage(); page.setDefaultTimeout(15000); await page.goto(root); await sleep(1600); await page.locator('#mynotes-box').fill(CRY); await sleep(2500); await page.screenshot({ path: `${out}/${engine}-${size}-box.png` });
  await page.locator('[data-leave]:visible').first().click(); await sleep(1500); const where = page.url(); await page.goBack({ timeout: 8000 }).catch(() => {}); await sleep(2500); const value = await page.locator('#mynotes-box').inputValue().catch(() => null), { all } = await kept(page).catch(() => ({ all: {} }));
  say(/bbc/.test(where) && !value && !Object.values(all).some((v) => /uncle|room at night/i.test(String(v))), `${who}: went to ${where.slice(0, 40)}, Back shows ${page.url().slice(0, 40)} with "${value}" in the box`); await context.close(); } catch (err) { say(false, `${who} stopped: ${err.message.split('\n')[0].slice(0, 200)}`); } };
for (const [engine, browser] of [['chrome', chrome], ['safari', safari]]) { if (!browser) { say(false, `${engine} did not start`); continue; } await Promise.all([one(engine, browser, 'phone', true), one(engine, browser, 'laptop', false), box(engine, browser, 'phone')]); await Promise.all([one(engine, browser, 'laptop', true), one(engine, browser, 'phone', false), box(engine, browser, 'laptop')]); }
await safari?.close(); await closeAll(); await here.stop(); process.exit(0);
