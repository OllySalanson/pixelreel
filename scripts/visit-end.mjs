// A visit (scripts/visit.mjs, --page=<one reel's address, or several with commas>): each reel watched to its very end on a phone and a laptop.
// A still each two seconds while it plays, then six of its end, and what the page complained of.
/* global document */
import { chromium } from 'playwright';
import { keeps } from './once.mjs';

const [addresses, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const LOOKS = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } };
const browser = keeps(await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }));

async function watch(address, size) {
  const name = `${address.split('/').pop().replace(/[^\w-]/g, '').slice(0, 14)}-${size}`, context = await browser.newContext({ ...LOOKS[size], locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), clock = () => page.evaluate(() => /(\d+):(\d\d) \/ (\d+):(\d\d)/.exec(document.body.innerText)?.slice(1).map(Number) ?? null).catch(() => null);
  page.on('pageerror', (fault) => console.log(`END ${name}: fault ${fault.message.slice(0, 200)}`));
  await page.goto(address, { waitUntil: 'load', timeout: 45_000 });
  await wait(2500);
  await page.locator('.reel-play:not([disabled])').first().click({ timeout: 30_000 });
  let left = null, i = 0;
  for (const until = Date.now() + 100_000; Date.now() < until; i += 1) {
    const now = await clock();
    if (now) left = now[2] * 60 + now[3] - now[0] * 60 - now[1];
    if (now ? left <= 1 : left !== null) break;
    if (i % 2 === 0) await page.locator('canvas').first().screenshot({ path: `${out}/${name}-a${String(i).padStart(2, '0')}.png` }).catch(() => {});
    await wait(900);
  }
  console.log(`END ${name}: ${left === null ? 'its clock was never seen' : `watched to ${left} s from its end`}`);
  for (let e = 0; e < 6; e += 1) { await page.screenshot({ path: `${out}/${name}-z${e}.png` }); await wait(1300); }
  console.log(`END ${name}: at the end the page says: ${(await page.evaluate(() => document.querySelector('main')?.innerText ?? '')).replace(/\s+/g, ' ').slice(0, 260)}`);
  await context.close();
}
await Promise.all(addresses.split(',').flatMap((address) => Object.keys(LOOKS).map((size) => watch(address, size).catch((err) => console.log(`END ${address} ${size}: ${err.message.slice(0, 200)}`)))));
await browser.close();
