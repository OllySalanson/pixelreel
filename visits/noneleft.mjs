// Signed in, both of the month's reels made: what the reel's page says of a third, and what the page its link leads to says.
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), at = 'http://localhost:8790';
const { page } = await open(browser, 390, { more: { serviceWorkers: 'block' } });
const shot = (name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 72 });
const here = (name) => page.evaluate((name) => { const d = { ...document.documentElement.dataset }, seen = (q) => [...document.querySelectorAll(q)].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 160)); return JSON.stringify({ name, at: location.pathname + location.hash, account: d.account, left: d.left, box: seen('#mynotes-says'), used: seen('.used-now'), big: seen('#hero-title'), watch: seen('.front-watch li').length, tries: seen('#mynotes-try li').length, says: seen('#watch-again-says') }); }, name);
await page.goto(`${at}/`, { waitUntil: 'load' }); await wait(1200);
await page.getByRole('button', { name: 'Sign in' }).first().click(); await wait(800);
await page.getByRole('button', { name: /Google/ }).first().click().catch(() => page.locator('[data-way="google"]').first().click()); await wait(2500);
await shot('0-google'); console.log('at', page.url());
const field = page.locator('input[type=email], input[name=email], input[type=text]').first(); if (await field.count()) await field.fill('ada@example.com');
await page.locator('button, input[type=submit]').first().click(); await wait(4000); console.log(await here('signed in'));
for (const [n, ask] of ['Why do cats purr?', 'Why is the sea salty?'].entries()) {
  await page.goto(`${at}/`, { waitUntil: 'load' }); await wait(1500);
  await page.locator('#make textarea').first().fill(ask); await wait(1500); await page.locator('#mynotes-make').click(); await page.waitForURL(/\/r\//, { timeout: 40000 });
  await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 120000 }); await wait(9000); console.log(await here(`made ${n + 1}`));
}
await page.locator('.mynotes textarea').first().fill('And in winter?'); await wait(1200); await page.locator('#mynotes-make').click(); await wait(3500);
console.log(await here('a third')); await shot('1-third');
const link = page.locator('#mynotes-says a, #watch-again-says a').first(); console.log('its link:', await link.innerText().catch(() => 'none'), await link.getAttribute('href').catch(() => ''));
await link.click(); for (const ms of [150, 700, 3000]) { await wait(ms); console.log(ms, await here('home')); } await shot('2-home');
await page.locator('.mynotes, #hero-title').first().scrollIntoViewIfNeeded(); await shot('3-home');
await browser.close();
