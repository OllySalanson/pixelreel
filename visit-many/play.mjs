// play.mjs <site> <out> <name>: a reel opened from the front page, and Play pressed: what it does, five times a second for nine seconds
import { chromium, webkit, devices } from 'playwright'; import { appendFileSync } from 'node:fs';
const [site, out, name] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), say = (...all) => { appendFileSync(`${out}/play.txt`, `${name} | ${all.join(' ')}\n`); console.log(name, '|', ...all); };
const state = () => { const r = document.querySelector('.reel'), keys = [...r.querySelectorAll('button')].filter((b) => b.checkVisibility() && /play|pause|stop/i.test(b.innerText + (b.getAttribute('aria-label') ?? ''))).map((b) => (b.innerText || b.getAttribute('aria-label')).trim().replace(/\s+/g, ' ')); return `${(r.innerText.match(/\d+:\d\d \/ \d+:\d\d/) ?? ['no clock'])[0]} [${keys.join(',')}] "${(r.querySelector('.reel-words')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 45)}" ${r.className}`; };
for (const [kind, browserOf, shape] of [['android', chromium, devices['Pixel 7']], ['iphone', webkit, devices['iPhone 14']]]) for (const settle of [300, 2500]) {
  const browser = await browserOf.launch(), context = await browser.newContext({ ...shape, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' }); await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(), heard = []; page.setDefaultTimeout(9000); page.on('pageerror', (e) => heard.push(e.message.slice(0, 160))); page.on('requestfailed', (r) => heard.push(`failed ${r.url().replace(site, '').slice(0, 60)} ${r.failure()?.errorText}`));
  try {
    await page.goto(site); await wait(1500); await page.locator('.mynotes-try-list > li:visible button').last().tap(); for (let i = 0; i < 200 && !/\/r\//.test(page.url()); i++) await wait(50);
    for (let i = 0; i < 200; i++) { try { if (await page.evaluate(() => Boolean(document.querySelector('.reel')?.pixelreel) && !document.querySelector('.is-waiting'))) break; } catch { /* */ } await wait(50); }
    await wait(settle); say(kind, settle, 'before', await page.evaluate(state)); const key = page.locator('.reel button:visible', { hasText: /^\W*Play/ }).first(); say(kind, settle, 'pressing', await key.evaluate((b) => b.className + ' ' + b.innerText.replace(/\s+/g, ' ')).catch((e) => 'no Play key: ' + e.message.slice(0, 60))); await key.tap().catch((e) => say(kind, 'not pressed', e.message.slice(0, 100)));
    let last = ''; const from = Date.now(); while (Date.now() - from < 9000) { const now = await page.evaluate(state); if (now !== last) say(kind, settle, `${Date.now() - from} ms`, now); last = now; await wait(200); }
  } catch (err) { say(kind, settle, 'BROKE', err.message.slice(0, 200)); }
  say(kind, settle, 'heard', heard.slice(0, 6).join(' ; ') || 'nothing wrong'); await browser.close();
}
