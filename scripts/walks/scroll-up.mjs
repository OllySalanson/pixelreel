// Down a page and slowly up again with a finger, on the stand: does it get to the top, does the page ever go the wrong way, and how often does Make a reel come and go in the bar? Chrome's engine by real touches; Safari's and Firefox's by small steps.
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true });
const here = await stand(9000 + 3 * (Math.floor(Date.now() / 1000) % 60), { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500' }), root = here.url.replace(/\/$/, '');
const reel = JSON.parse(readFileSync('reels/blue-sky/reel.json', 'utf8'));
const text = await (await fetch(`${root}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'make_reel', arguments: { title: reel.title, scenes: reel.scenes } } }) })).text(), id = /\/r\/([\w-]{22})/.exec(text)?.[1];
const PAGES = [['home', '/'], ['plans', '/plans'], ['how', '/how'], ['yours', '/reels'], ['reel', `/r/${id}`], ['privacy', '/privacy']];
const SIZES = { phone: { width: 390, height: 844 }, small: { width: 360, height: 640 } };
const watch = () => { const w = window; w.flips = 0; w.wrong = 0; w.worst = 0; let last = scrollY, make = document.documentElement.dataset.make; w.up = false; new MutationObserver(() => { const now = document.documentElement.dataset.make; if (now !== make) { make = now; if (w.up) w.flips++; } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-make'] }); const look = () => { if (w.up && scrollY > last + 1) { w.wrong++; w.worst = Math.max(w.worst, Math.round(scrollY - last)); } last = scrollY; requestAnimationFrame(look); }; look(); };
const one = async (kind, size, [name, path]) => {
  const browser = await browserOf(kind), touch = kind === 'chromium', context = await browser.newContext({ viewport: SIZES[size], ...(touch ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const res = await page.goto(root + path); await sleep(2200); await page.evaluate(watch);
  const tall = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), start = Math.min(tall, 1900); if (tall < 250) { console.log(`SCROLL right ${kind} ${size} ${name}: ${res.status()}, too short to scroll (${tall})`); return context.close(); }
  await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), start); await sleep(700); await page.evaluate(() => { window.up = true; });
  const from = await page.evaluate(() => scrollY), cdp = touch ? await context.newCDPSession(page) : null, h = SIZES[size].height; let drags = 0;
  const most = Math.ceil(from / 200) + 6;
  while (drags < most && await page.evaluate(() => scrollY) > 0) {
    drags++;
    if (touch) { const x = 8, y0 = Math.round(h * 0.4); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] }); for (let d = 10; d <= 260; d += 10) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 + d }] }); await sleep(16); } await sleep(60); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(120); }
    else await page.evaluate(async () => { for (let i = 0; i < 26; i++) { scrollBy({ top: -10, behavior: 'instant' }); await new Promise((ok) => requestAnimationFrame(ok)); } });
  }
  await sleep(300); const got = await page.evaluate(() => ({ at: Math.round(scrollY), flips: window.flips, wrong: window.wrong, worst: window.worst, make: document.documentElement.dataset.make ?? 'none', wide: document.documentElement.scrollWidth - Math.min(innerWidth, screen.width), unpickable: [...document.querySelectorAll('main p, main h1, main h2, main li')].filter((e) => e.getClientRects().length && e.innerText.trim() && getComputedStyle(e).webkitUserSelect === 'none').length }));
  await page.screenshot({ path: `${out}/${kind}-${size}-${name}.png` });
  console.log(`SCROLL ${got.at === 0 && got.flips <= (name === 'reel' ? 2 : 1) && got.worst <= 4 && got.wide <= 0 && !errors.length && res.status() === 200 ? 'right' : 'WRONG'} ${kind} ${size} ${name}: ${res.status()}, from ${from} to ${got.at} in ${drags} drags (${most} allowed); the bar's key changed ${got.flips} times (${got.make}); went the wrong way ${got.wrong} times, ${got.worst} px at most; ${got.wide} off the side; words that cannot be picked ${got.unpickable} ${errors.join(' ')}`); await context.close();
};
const jobs = []; for (const kind of ['chromium', 'webkit', 'firefox']) for (const size of kind === 'chromium' ? ['phone', 'small'] : ['phone']) for (const p of PAGES) jobs.push(() => one(kind, size, p).catch((e) => console.log(`SCROLL WRONG stopped ${kind} ${size} ${p[0]}: ${e.message.split('\n')[0]}`)));
await Promise.all([0, 1, 2, 3].map(async () => { for (let job; (job = jobs.shift());) await job(); }));
await closeAll(); await here.stop(); process.exit(0);
