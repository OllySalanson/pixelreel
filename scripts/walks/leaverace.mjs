// Leave now, pressed while Make it still waits for its answer, and the answer comes before the weather does: a slow phone. Nothing of the reel may be left, and the weather must open.
import { AS_LIVE, browserOf, closeAll, sleep, stand, webkit } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true });
const here = await stand(9640, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '50/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '100' }), root = here.url.replace(/\/$/, '');
const chrome = await browserOf(), safari = await webkit.launch().catch(() => null), CRY = 'my uncle keeps coming into my room at night';
const say = (ok, what) => console.log(`RACE ${ok ? 'right' : 'WRONG'} ${what}`);
for (const [engine, browser] of [['chrome', chrome], ['safari', safari]]) for (const weather of [100, 5000]) { const who = `${engine}, the weather after ${weather} ms`; if (!browser) { say(false, `${engine} did not start`); continue; }
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-GB' }), page = await context.newPage(); page.setDefaultTimeout(15000); let made = null;
  try {
    await context.route(/bbc\.co\.uk/, async (r) => { await sleep(weather); await r.fulfill({ contentType: 'text/html', body: '<title>BBC Weather</title><h1>Weather</h1>' }).catch(() => {}); });
    await context.route(/\/try(\?|$)/, async (r) => { const res = await r.fetch(); const body = await res.text(); made = /"id":"([\w-]+)"/.exec(body)?.[1] ?? /\/r\/([\w-]+)/.exec(body)?.[1] ?? null; await sleep(2000); await r.fulfill({ response: res, body }).catch(() => {}); });
    await page.goto(root); await sleep(1600); await page.locator('#mynotes-box').fill(CRY); await sleep(2000); await page.locator('#mynotes-make').click(); await sleep(700);
    const keys = await page.locator('[data-leave]:visible').count(); await page.screenshot({ path: `${out}/${engine}-${weather}-waiting.jpg`, type: 'jpeg', quality: 50 }); if (!keys) { say(false, `${who}: no Leave now to press while it waits`); await context.close(); continue; }
    await page.locator('[data-leave]:visible').first().click({ noWaitAfter: true }); const went = []; for (let i = 0; i < 90; i++) { const u = page.url().replace(root, ''); if (went.at(-1) !== u) went.push(u); await sleep(100); }
    const next = await context.newPage(); await next.goto(root); await sleep(3500); const front = await next.locator('body').innerText(), kept = await next.evaluate(() => Object.entries(localStorage).map(([k, v]) => `${k}=${v}`)), up = made ? await fetch(`${root}/r/${made}`).then((r) => r.status) : 'none';
    say(/bbc/.test(went.at(-1)) && !went.some((u) => u.includes('/r/')), `${who}: went ${went.join(' > ')}`); say(!/uncle|room at night|made after all/i.test(front), `${who}: the front page opened next says nothing`);
    say(!kept.some((k) => (made && k.includes(made)) || /uncle|room at night/i.test(k)), `${who}: on the device: ${kept.filter((k) => (made && k.includes(made)) || /uncle/i.test(k)).map((k) => k.slice(0, 60)).join(' | ')}`); say(up === 404 || up === 'none', `${who}: the reel answers ${up}`);
  } catch (e) { say(false, `${who} stopped: ${e.message.split('\n')[0].slice(0, 200)}`); } await context.close(); }
await safari?.close(); await closeAll(); await here.stop(); process.exit(0);
