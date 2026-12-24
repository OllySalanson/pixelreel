import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const head = { origin: site, 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' };
const made = await (await fetch(`${site}/try`, { method: 'POST', headers: head, body: JSON.stringify({ notes: ['volcano on its side'] }) })).json();
for (let i = 0; i < 200 && (await (await fetch(`${site}/r/${made.id}/play.json`)).json()).state !== 'ready'; i++) await wait(200);
const PHONES = { iphone: [390, 844, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'], android: [412, 860, 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'] };
for (const [shape, [width, height, userAgent]] of Object.entries(PHONES)) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block', userAgent });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); const page = await context.newPage(), errors = []; page.setDefaultTimeout(15000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 140)));
  const shot = async (name) => { await page.screenshot({ path: `${out}/${shape}-${name}.jpg`, type: 'jpeg', quality: 55 }); console.log(shape, name, JSON.stringify(await page.evaluate(() => { const s = document.querySelector('.reel-screen')?.getBoundingClientRect(), r = document.querySelector('.reel'); return { win: [innerWidth, innerHeight], y: Math.round(scrollY), wide: document.documentElement.scrollWidth - innerWidth, screen: s && [s.left, s.top, s.width, s.height].map(Math.round), share: s && Math.round((s.width * Math.max(0, Math.min(innerHeight, s.bottom) - Math.max(0, s.top))) / innerWidth / innerHeight * 100), reel: r?.className, clock: document.querySelector('.reel-clock, .reel-time')?.innerText }; })), JSON.stringify(errors.splice(0))); };
  const turn = async (side) => { await page.setViewportSize(side ? { width: height, height: width } : { width, height }); await wait(900); };
  await page.goto(`${site}/claude`); await wait(1500); await shot('claude');
  await page.goto(`${site}/r/${made.id}`); await wait(1500); await shot('before'); await turn(true); await shot('side-before'); await turn(false);
  await page.locator('.reel button:visible', { hasText: /^\W*Play/ }).first().click().catch((e) => console.log(shape, 'PLAY', e.message.split('\n')[0])); await wait(4000); await shot('playing');
  await turn(true); await shot('side-playing'); await page.locator('.reel-full').first().click().catch((e) => console.log(shape, 'FULL', e.message.split('\n')[0])); await wait(1200); await shot('side-full');
  await page.keyboard.press('Escape'); await page.evaluate(() => document.exitFullscreen?.().catch(() => {})); await wait(1200); await shot('side-again'); await turn(false).catch((e) => console.log(shape, 'TURN', e.message.split('\n')[0])); await shot('back');
  // a long page, read half way down, turned and turned back: it keeps its place (1496)
  await page.goto(`${site}/privacy`); await wait(900); const at = async () => page.evaluate(() => { const el = document.elementFromPoint(innerWidth / 2, 160)?.closest('p, li, h2, h3, dt, dd'); return [Math.round(scrollY), el?.innerText.replace(/\s+/g, ' ').slice(0, 60)]; });
  await page.evaluate(() => document.querySelectorAll('h2')[4].scrollIntoView()); await wait(500); const was = await at(); await turn(true); const side = await at(); await turn(false); console.log(shape, 'place', JSON.stringify({ was, side, back: await at() }));
  await context.close();
}
await browser.close();
