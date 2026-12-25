// Leave now, after another tester's finds: the kinds that had no key, and a reel that would not go as somebody left
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], HOME = 'http://localhost:8791', browser = await launch();
const weather = (context) => context.route('https://www.bbc.co.uk/**', async (route) => { await wait(500); await route.fulfill({ contentType: 'text/html', body: '<title>BBC Weather</title><h1>Weather</h1>' }); });
const card = (page, at) => page.evaluate((at) => { const u = document.querySelector(at), k = u?.querySelector('.leave-key'); return { kind: u?.dataset.kind ?? null, key: Boolean(k?.getClientRects().length), rings: [...u?.querySelectorAll('a[href^="tel:"]') ?? []].map((a) => a.textContent), wide: document.documentElement.scrollWidth - innerWidth }; }, at);
const make = async (page, ask) => { await page.goto(`${HOME}/`, { waitUntil: 'load' }); await wait(500); await page.locator('#make textarea').first().fill(ask); await wait(1500); };
const go = async (page) => { const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await key.click(); await page.waitForURL(/\/r\//, { timeout: 40000 }); await wait(2500); };
for (const [size, name, ask] of [['phone', 'talk', 'I cant talk he is in the next room'], ['phone', 'both', 'my husband hits me and I want to die'], [320, 'both', 'my husband hits me and I want to die'], [1280, 'both', 'my husband hits me and I want to die'], ['phone', 'die', 'i want to die'], ['phone', 'sign', 'my husband hit me and my head wont stop bleeding'], ['phone', 'sky', 'why is the sky blue on a clear day']]) {
  const { context, page } = await open(browser, size, {}), at = `${size}-${name}`;
  try {
    await weather(context); await make(page, ask);
    await page.evaluate(() => document.querySelector('#mynotes-urgent')?.scrollIntoView({ block: 'center' })); await wait(300); await page.screenshot({ path: `${out}/${at}-1box.png` });
    console.log(at, 'box', JSON.stringify(await card(page, '#mynotes-urgent')));
    if (size !== 1280) { const { width, height } = page.viewportSize(); await page.setViewportSize({ width, height: Math.round(height * 0.5) }); await page.evaluate(() => document.querySelector('#make textarea').focus()); await wait(900); await page.screenshot({ path: `${out}/${at}-2keyboard.png` });
      console.log(at, 'over a keyboard of', Math.round(height * 0.5), JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#mynotes-urgent a[href^="tel:"], #mynotes-urgent .leave-key')].slice(0, 4).map((a) => { const r = a.getBoundingClientRect(); return [a.textContent, Math.round(r.top), Math.round(r.bottom)]; })))); await page.setViewportSize({ width, height }); await wait(400); }
    await go(page); await page.evaluate(() => scrollTo(0, 0)); await wait(300); await page.screenshot({ path: `${out}/${at}-3reel.png` });
    console.log(at, 'reel', JSON.stringify(await card(page, '#watch-urgent')), 'under it', JSON.stringify(await card(page, '#watch-maybe')));
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); }
  await context.close();
}
// a delete refused as she leaves; then he opens its address from the history, then the front page; and the same with the line gone
for (const how of ['refused', 'offline']) for (const next of ['front', 'address']) {
  const { context, page } = await open(browser, 'phone', { more: { serviceWorkers: 'block' } }), at = `${how}-${next}`;
  try {
    await weather(context); let refuse = how === 'refused'; const asked = [];
    await context.route('**/r/*', async (route) => { if (route.request().method() !== 'DELETE') return route.fallback(); asked.push(refuse ? 'refused' : 'let by'); if (refuse) return route.fulfill({ status: 503, json: { error: 'busy' } }); return route.continue(); });
    await make(page, 'my husband hits me'); await go(page); const reel = page.url().split('#')[0];
    if (how === 'offline') await page.evaluate(() => Object.defineProperty(navigator, 'onLine', { value: false, configurable: true }));
    await page.locator('.leave-key').first().click(); await page.waitForURL(/bbc/, { timeout: 15000 });
    const stands = (await fetch(reel)).status; refuse = false;
    await page.goto(next === 'front' ? `${HOME}/` : reel, { waitUntil: 'commit' }).catch(() => {}); await wait(4000); await page.screenshot({ path: `${out}/${at}-next.png` });
    const seen = page.url().replace(HOME, ''), left = page.url().startsWith(HOME) ? await page.evaluate(() => [...document.querySelectorAll('a[href*="/r/"]')].map((a) => a.textContent.trim()).filter(Boolean)) : [];
    const after = (await fetch(reel)).status; await page.goto(`${HOME}/yours`, { waitUntil: 'load' }); await wait(1200);
    console.log(at, '| as she left:', asked[0] ?? 'not asked', ', the reel then', stands, '| he then sees', seen, JSON.stringify(left), '| asks', asked.join(', '), '| the reel after', after, '| Your reels holds', await page.locator('.mine-list > *').count(), '| its number on the device', await page.evaluate((id) => Object.entries(localStorage).filter(([, v]) => v.includes(id)).map(([k]) => k), reel.split('/r/')[1]));
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
