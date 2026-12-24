// A visit (scripts/visit.mjs): somebody whose browser refuses every cookie. Does a reel play for them, and what does signing in say?
/* global document */
import { firefox } from 'playwright';

const [address, out] = process.argv.slice(2), base = new URL(address).origin;
for (const [size, width, height] of [['phone', 390, 844], ['laptop', 1280, 800]]) {
  const browser = await firefox.launch({ firefoxUserPrefs: { 'network.cookie.cookieBehavior': 2, 'media.autoplay.default': 0 } });
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  // nobody is counted by this
  await page.route(/google-analytics|googletagmanager|\/came\b/, (route) => route.abort());
  page.on('pageerror', (fault) => console.log(`REFUSES ${size} fault: ${fault.message.slice(0, 160)}`));
  await page.goto(`${base}/watch/volcano`, { waitUntil: 'load', timeout: 45_000 });
  await page.getByRole('button', { name: /play/i }).first().click({ timeout: 8000 }).catch((err) => console.log(`REFUSES ${size} Play: ${err.message.slice(0, 120)}`));
  const clocks = [];
  for (let i = 0; i < 4; i++) { await page.waitForTimeout(2000); clocks.push(await page.evaluate(() => /\d:\d\d \/ \d:\d\d/.exec(document.body.innerText)?.[0] ?? 'no clock')); }
  console.log(`REFUSES ${size} reel's clock every 2 s: ${clocks.join(', ')}`);
  await page.screenshot({ path: `${out}/${size}-play.png` });
  await page.goto(`${base}/`, { waitUntil: 'load', timeout: 45_000 });
  await page.waitForTimeout(700);
  await page.locator('text="Sign in" >> visible=true').first().click({ timeout: 6000 }).catch((err) => console.log(`REFUSES ${size} Sign in: ${err.message.slice(0, 120)}`));
  await page.waitForTimeout(1500);
  console.log(`REFUSES ${size} signing in says why it cannot: ${await page.evaluate(() => /needs one small cookie/.test(document.body.innerText))}`);
  await page.screenshot({ path: `${out}/${size}-sign-in.png` });
  await browser.close();
}
