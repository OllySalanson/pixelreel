// A visit (scripts/visit.mjs): a reel asked for in the front page's box, as anybody asks, and deleted. Does a plain test browser get past the robot check?
/* global document */
import { chromium, firefox } from 'playwright';

const [address, out] = process.argv.slice(2), base = new URL(address).origin, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const [name, kind] of Object.entries({ chromium, firefox })) {
  const browser = await kind.launch(), context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  const answered = page.waitForResponse((res) => new URL(res.url()).pathname === '/try' && res.request().method() === 'POST', { timeout: 30_000 }).then(async (res) => ({ status: res.status(), ...(await res.json().catch(() => ({}))) }), () => null);
  await page.goto(`${base}/`, { waitUntil: 'load', timeout: 45_000 });
  await wait(1500);
  await page.locator('#mynotes-box').fill('How do I teach a very old tuba to whisper');
  await page.locator('#mynotes-make').click({ timeout: 8000 }).catch((err) => console.log(`MAKE ${name}: ${err.message.slice(0, 100)}`));
  const answer = await answered, says = await page.evaluate(() => document.getElementById('mynotes-says')?.textContent.trim() ?? '').catch(() => 'the page has gone on to the reel');
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(`MAKE ${name}: ${answer ? `answered ${answer.status} ${answer.error ?? answer.title ?? ''}` : 'no answer in 30 s'} | the page says: ${says}`);
  if (answer?.id) console.log(`MAKE ${name}: deleted ${(await fetch(`${base}/r/${answer.id}`, { method: 'DELETE', headers: { 'x-reel-key': answer.key, origin: base } })).status}`);
  await browser.close();
}
