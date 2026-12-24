// The home page scrolled slowly up from Something new to watch, on a phone: how often Make a reel in the bar comes and goes, and whether the page
// gets to the top. node stuck.mjs <out> <port> <engine>... A visit, never merged.
import * as engines from 'playwright';
const [out, port, ...asked] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const mine = JSON.stringify(Array.from({ length: 3 }, (_, i) => ({ id: `AAAAAAAAAAAAAAAAAAAAA${i}`, key: 'k', title: `A reel ${i}`, at: Date.now() - i * 864e5, reel: 'pension-letter', scenes: 6, seconds: 60 })));
const STILL = process.env.STILL === '1', PEOPLE = { new: {}, reels: { mine }, free: { mine, email: 'free' }, pays: { mine, email: 'pays', buy: true } }, SIZES = [[320, 568, ''], [360, 640, ''], [390, 664, ''], [412, 732, ''], [430, 740, ''], [390, 664, '3']];
const one = async (browser, name, who, [width, height, big]) => {
  const touch = name.startsWith('chromium'), is = PEOPLE[who], label = `${name} ${who} ${width}${big ? ' big' : ''}`;
  const context = await browser.newContext({ viewport: { width, height }, bypassCSP: true, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript(([m, b, keep]) => {
    localStorage.setItem('pixelreel-count', 'off'); if (m && !localStorage.getItem('pixelreel-mine')) localStorage.setItem('pixelreel-mine', m); if (b) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: b }));
    if (!keep) addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '* { overflow-anchor: none !important }'; document.head.append(s); });
    const seen = globalThis.seen = { flips: [], bars: new Set(), rows: [] };
    let root = document.documentElement, last; const begin = () => { root = document.documentElement; last = root.dataset.make; new MutationObserver(() => { if (root.dataset.make !== last) { last = root.dataset.make; seen.flips.push([Math.round(performance.now()), last, Math.round(scrollY)]); } }).observe(root, { attributes: true, attributeFilter: ['data-make'] }); }; if (root) begin(); else { const born = new MutationObserver(() => { if (document.documentElement) { born.disconnect(); begin(); } }); born.observe(document, { childList: true }); }
    const each = () => { const bar = document.querySelector('.top'); if (bar && root) seen.bars.add(`${root.dataset.make}:${bar.getBoundingClientRect().height.toFixed(2)}:${document.querySelector('.top-in').dataset.tight ?? 0}`); requestAnimationFrame(each); }; requestAnimationFrame(each);
  }, [is.mine, big, name !== 'chromium-iphone']);
  const page = await context.newPage(); page.setDefaultTimeout(15_000);
  if (is.email) { await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `${is.email}-${name}-${width}${big}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); }
  if (is.buy) { await page.locator('[data-plan=small] [data-choose]').click(); await page.locator('#till-go').click(); await page.locator('#pays').click(); await page.waitForURL(/localhost:\d+\/(#.*)?$/); }
  await page.goto(`${site}/`); await wait(1500);
  const at = await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const ways = [...document.querySelectorAll('main .mynotes, main .used-now, main a.btn[href="/#make"]')].filter((el) => el.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return [el.className.slice(0, 24), Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; }); return { ways, bar: document.querySelector('.top').getBoundingClientRect().height, ex: Math.round(document.getElementById('examples').getBoundingClientRect().top + scrollY), set: { ...document.documentElement.dataset }, h: document.documentElement.scrollHeight }; });
  console.log(`${label}: ways ${JSON.stringify(at.ways)} bar ${at.bar} examples at ${at.ex} of ${at.h} | mine ${at.set.mine} account ${at.set.account} more ${at.set.more} left ${at.set.left}`);
  // a point at a time, by itself: how often it turns round with nobody touching it
  let worst = [0]; if (STILL) for (const [what, top, bottom] of at.ways) for (const edge of [bottom - at.bar, top - height]) for (let y = Math.round(edge) + 14; y >= edge - 14; y--) {
    if (y < 0) continue; const n = await page.evaluate(async (to) => { scrollTo(0, to); await new Promise((d) => { setTimeout(d, 60); }); const was = seen.flips.length; await new Promise((d) => { setTimeout(d, 70); }); return [seen.flips.length - was, Math.round(scrollY)]; }, y); if (n[0] > worst[0]) worst = [n[0], what, y, n[1]];
  }
  console.log(`${label}: standing still, worst ${worst[0] ? `TURNS ${JSON.stringify(worst)}` : 'none'}`);
  // and slowly up from the examples, as a thumb does
  await page.evaluate((y) => { scrollTo(0, y); seen.flips.length = 0; seen.bars.clear(); }, at.ex + 40); await wait(400);
  const ys = []; const cdp = touch ? await context.newCDPSession(page) : null;
  for (let drag = 0; drag < 24; drag++) {
    const y = await page.evaluate(() => Math.round(scrollY)); ys.push(y); if (y <= 0) break;
    if (cdp) { const from = Math.round(height * 0.4), was = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return `${el?.tagName}.${el?.className} ${getComputedStyle(el).touchAction} in ${el?.parentElement?.className}, ${document.querySelectorAll('dialog[open]').length} open`; }, [width / 2, from]); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: width / 2, y: from }] }); for (let i = 1; i <= 22; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: width / 2, y: from + i * 6 }] }); await wait(16); } await wait(120); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(60); const now = await page.evaluate(() => Math.round(scrollY)); if (now === y) { console.log(`${label}: HELD at ${y} by ${was}`); await page.evaluate(() => scrollBy(0, -60)); } } else { await page.mouse.move(width / 2, height / 2); for (let i = 0; i < 22; i++) { await page.mouse.wheel(0, -6); await wait(16); } }
    await wait(120);
  }
  const got = await page.evaluate(() => ({ flips: seen.flips, bars: [...seen.bars] }));
  console.log(`${label}: up ${ys.join(' ')} | ${got.flips.length} turns ${got.flips.length > 2 ? 'FLASHES' : ''} ${JSON.stringify(got.flips.slice(0, 8))} | bars ${got.bars.join(' ')}`);
  if (got.flips.length > 2) await page.screenshot({ path: `${out}/${label.replaceAll(' ', '-')}.png` });
  await context.close();
};
for (const name of asked) {
  const browser = await engines[name.split('-')[0]].launch(), jobs = (process.env.WHO?.split(',') ?? Object.keys(PEOPLE)).flatMap((who) => SIZES.map((size) => [who, size]));
  await Promise.all(Array.from({ length: 3 }, async () => { for (let job; (job = jobs.shift());) await one(browser, name, ...job).catch((err) => console.log(`STUCK ${name} ${job}: ${err.message.split('\n')[0].slice(0, 200)}`)); }));
  await browser.close();
}
