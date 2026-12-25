// an answer's own page with its answer over the cartoon: what is on the first screen at every width and letter, whether anything moves as the scripts come and as it plays, by keyboard, on paper, with no scripts
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch({ args: ['--autoplay-policy=document-user-activation-required'] }), PAGE = '/watch/why-do-flamingos-stand-on-one-leg';
const say = (what, o) => console.log(`FIRST ${what}: ${(typeof o === 'string' ? o : JSON.stringify(o)).slice(0, 1500)}`);
const open = (w, h, more = {}) => c.newContext({ viewport: { width: w, height: h }, isMobile: w < 700 || h < 500, hasTouch: w < 700 || h < 500, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', ...more });
const set = (p, big, font) => p.evaluate(([b, f]) => { const d = document.documentElement.dataset; if (b) { d.size = '3'; d.space = '3'; } if (f) d.font = f; dispatchEvent(new Event('resize')); }, [big, font]);
const about = (p) => p.evaluate(() => {
  const at = (q) => { const e = [...document.querySelectorAll(q)].find((one) => one.checkVisibility({ visibilityProperty: true })); if (!e) return null; const b = e.getBoundingClientRect(); return `${Math.round(b.left)},${Math.round(b.top + scrollY)} ${Math.round(b.width)}x${Math.round(b.height)}`; };
  const foot = (q) => { const e = [...document.querySelectorAll(q)].find((one) => one.checkVisibility({ visibilityProperty: true })); return e ? Math.round(e.getBoundingClientRect().bottom + scrollY) : null; };
  const off = [...document.querySelectorAll('main *')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.sr-only, dialog') && e.getBoundingClientRect().width > 0 && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).slice(0, 4).map((e) => e.className || e.tagName);
  const cut = [...document.querySelectorAll('.answer-head *, .reel-cap *, .reel-keys button, .strip p')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.sr-only, [aria-hidden] > :not(.on)') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline').slice(0, 4).map((e) => `${e.className || e.tagName}: ${e.textContent.trim().slice(0, 30)}`);
  const rows = new Map(); for (const li of document.querySelectorAll('.strip > li')) { if (!li.checkVisibility()) continue; const b = li.getBoundingClientRect(), y = Math.round(b.top); rows.set(y, [...(rows.get(y) ?? []), Math.round(b.width)]); }
  return { short: document.documentElement.dataset.short !== undefined, q: at('#watch-title'), says: at('.answer-says'), from: at('.answer-from'), picture: at('.answer .reel-screen'), title: at('.answer .reel-title'), big: at('.answer .reel-big'), play: at('.answer .reel-play'), playSeen: foot('.answer .reel-big') <= innerHeight || foot('.answer .reel-play') <= innerHeight, reelFoot: foot('.answer .reel'), high: innerHeight, sideways: document.documentElement.scrollWidth - innerWidth, off, cut, rows: [...rows.values()].map((r) => r.join('+')).join(' | ') };
});
const jobs = [], go = async (p) => { p.on('pageerror', (e) => say('PAGE ERROR', e.message)); await p.goto(PAGE, { waitUntil: 'load' }); await p.waitForTimeout(700); };
for (const [w, h] of [[320, 568], [360, 640], [390, 664], [412, 732], [740, 360], [844, 390], [932, 430], [820, 1180], [1280, 650], [1366, 650]]) for (const [name, big, font] of [['', false, null], ['-big', true, null], ['-dys', true, 'opendyslexic']]) jobs.push(async () => {
  const x = await open(w, h), p = await x.newPage(); await go(p);
  if (big || font) { await set(p, big, font); await p.waitForTimeout(500); }
  say(`${w}x${h}${name}`, await about(p)); await p.screenshot({ path: `${out}/${w}x${h}${name}.jpg`, type: 'jpeg', quality: 58 }); await x.close();
});
// does anything of the first screen move as the scripts come, and as it plays?
for (const [w, h] of [[390, 664], [844, 390], [1366, 650]]) jobs.push(async () => {
  const x = await open(w, h), p = await x.newPage(); await p.addInitScript(() => { globalThis.moves = []; new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) moves.push(`${e.value.toFixed(3)} ${(e.sources ?? []).map(({ node }) => node?.className || node?.nodeName).slice(0, 3).join(',')}`); }).observe({ type: 'layout-shift', buffered: true }); });
  await go(p); say(`${w}x${h} moves as it opens`, await p.evaluate(() => moves));
  const before = await about(p); await p.locator('.answer .reel-big').click({ timeout: 5000 }).catch(() => p.locator('.answer .reel-play').click()); await p.waitForTimeout(2600);
  const now = await about(p); say(`${w}x${h} playing`, { was: [before.picture, before.play, before.q], is: [now.picture, now.play, now.q], title: await p.locator('.answer .reel-title').innerText(), says: await p.locator('.answer .reel-words').innerText(), moves: await p.evaluate(() => moves) });
  await p.screenshot({ path: `${out}/${w}x${h}-playing.jpg`, type: 'jpeg', quality: 58 }); await x.close();
});
jobs.push(async () => { const x = await open(1280, 800), p = await x.newPage(); await go(p); const went = []; for (let i = 0; i < 9; i++) { await p.keyboard.press('Tab'); went.push(await p.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 34); })); } say('by keyboard', went.join(' > ')); await x.close(); });
jobs.push(async () => { const x = await open(718, 1040), p = await x.newPage(); await go(p); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(300); say('on paper', await p.evaluate(() => [...document.querySelectorAll('.strip > li')].filter((e) => e.checkVisibility()).map((e) => e.innerText.trim().slice(0, 40)))); await p.screenshot({ path: `${out}/paper.jpg`, type: 'jpeg', quality: 58 }); await x.close(); });
jobs.push(async () => { const x = await open(390, 844, { javaScriptEnabled: false }), p = await x.newPage(); await p.goto(PAGE, { waitUntil: 'load' }); await p.screenshot({ path: `${out}/no-scripts.jpg`, type: 'jpeg', quality: 58, fullPage: false }); await x.close(); });
jobs.push(async () => { const x = await open(1280, 800, { forcedColors: 'active' }), p = await x.newPage(); await go(p); await p.screenshot({ path: `${out}/contrast.jpg`, type: 'jpeg', quality: 58 }); await x.close(); });
// the first screen while the player's scripts are still on their way, and once they have come
for (const [w, h] of [[390, 664], [844, 390], [1366, 650]]) jobs.push(async () => { const x = await open(w, h), p = await x.newPage(); let go2; const held = new Promise((r) => { go2 = r; });
  await p.route(/\/(src|site\/js)\/.*\.js/, async (r) => { const late = await Promise.race([held.then(() => true), new Promise((done) => setTimeout(() => done(false), 9000))]); if (late || true) await r.continue(); }); p.goto(PAGE, { waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(3500);
  await p.screenshot({ path: `${out}/${w}x${h}-waiting.jpg`, type: 'jpeg', quality: 58 }); say(`${w}x${h} waiting`, await about(p)); go2(); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${w}x${h}-come.jpg`, type: 'jpeg', quality: 58 }); say(`${w}x${h} come`, await about(p)); await x.close(); });
// the longest question and answer there are, on the narrowest and the shortest
for (const [w, h] of [[320, 568], [740, 360]]) for (const name of ['why-does-honey-never-go-off', 'why-does-time-speed-up-as-you-get-older']) jobs.push(async () => { const x = await open(w, h), p = await x.newPage(); await p.goto(`/watch/${name}`, { waitUntil: 'load' }); await p.waitForTimeout(700); say(`${name.slice(0, 14)} ${w}x${h}`, await about(p)); await p.screenshot({ path: `${out}/${name.slice(0, 14)}-${w}.jpg`, type: 'jpeg', quality: 58 }); await x.close(); });
await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await job().catch((e) => say('STOPPED', e.message.slice(0, 260))); }));
await c.close(); process.exit(0);
