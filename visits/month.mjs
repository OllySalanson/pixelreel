// A month whose bank asks every time, on the practice site with its pretend Stripe. A visit, never merged.
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), wait = (ms) => new Promise((done) => { setTimeout(done, ms); }), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`;
const browser = await chromium.launch();
const LOOKS = { 320: [320, 640], 390: [390, 844], '390-biggest': [390, 844, '3'], '390-night': [390, 844, null, 'night'], 820: [820, 1180], 1280: [1280, 800], 1366: [1366, 650], 1920: [1920, 1080] }, all = [];
const begin = async (look) => {
  const [width, height, size = null, paper = null] = LOOKS[look], context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', (err) => console.log(`THREW ${look}: ${err.message.slice(0, 160)}`));
  const dress = () => page.evaluate(([big, dark]) => { if (big) document.documentElement.dataset.size = big; if (dark) document.documentElement.dataset.paper = dark; }, [size, paper]);
  await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `month-${look}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in');
  await page.locator('[data-plan=small] [data-choose]').click(); await page.locator('#till-go').click(); await page.locator('#pays').click(); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  const asked = []; page.on('response', (r) => { if (/\/account\//.test(r.url())) asked.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); });
  await page.goto(`${site}/you`); await page.locator('#till-card').click();
  try { await page.locator('#always').waitFor({ timeout: 8000 }); } catch {
    console.log(`WHY ${look}: at ${page.url()} | key ${await page.locator('#till-card').evaluate((key) => `"${key.innerText}" ${key.disabled ? 'off' : 'on'} ${key.hidden ? 'hidden' : 'shown'}`).catch(() => 'none')} | says "${await page.locator('#till-says').innerText().catch(() => '')}" | plan "${await page.locator('#you-plan').innerText().catch(() => '')}" | asked: ${asked.join(', ')} | page: ${(await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200)}`);
    await page.screenshot({ path: `${out}/why-${look}.png` }); await page.goto(`${site}/you`); await wait(1500); await page.locator('#till-card').click();
  }
  await page.locator('#always').click(); await page.waitForURL(/\/you/);
  all.push({ look, page, dress, context });
};
const go = async ({ look, page, dress, context }) => {
  const face = () => page.evaluate(() => { const key = document.querySelector('#till-card'), at = key.getBoundingClientRect(); return `"${document.querySelector('#you-late').innerText}" "${document.querySelector('#you-plan').innerText}" "${document.querySelector('#till-says').innerText}" [${key.innerText} ${Math.round(at.width)}x${Math.round(at.height)}, ${at.top >= 0 && at.bottom <= innerHeight ? 'in sight' : 'NOT in sight'}] ${document.documentElement.scrollWidth > innerWidth ? 'WIDER THAN THE SCREEN' : ''}`; });
  await page.goto(`${site}/you`); await page.waitForFunction(() => document.querySelector('#till-card').innerText === 'Change card'); await dress();
  const late = await face(); await page.locator('#till-card').click(); await page.locator('#always').click(); await page.waitForURL(/\/you/); await page.waitForFunction(() => document.querySelector('#till-card').innerText === 'Go to the check'); await dress(); await wait(400);
  const asks = await face(); await page.screenshot({ path: `${out}/month-${look}.png` });
  await page.goto(`${site}/plans`); await page.waitForFunction(() => document.querySelector('#plans-card').innerText === 'Go to the check'); await dress(); await wait(300); await page.screenshot({ path: `${out}/month-${look}-plans.png` });
  await page.goto(`${site}/you`); await page.waitForFunction(() => document.querySelector('#till-card').innerText === 'Go to the check'); await page.locator('#till-card').focus(); await page.keyboard.press('Enter');
  await page.locator('#yes').click(); await page.locator('#bill').waitFor(); const paid = await page.locator('#bill').innerText(); await page.goBack(); if (!/\/you/.test(page.url())) await page.goBack();
  await page.waitForFunction(() => document.querySelector('#till-card')?.innerText === 'Open'); await wait(600);
  console.log(`MONTH ${look} | first: ${late}\n      ${look} | asks: ${asks}\n      ${look} | the bill: ${paid} | back on: "${await page.locator('#you-plan').innerText()}" "${await page.locator('#till-says').innerText()}"`);
  if (look === '390') await page.screenshot({ path: `${out}/month-390-back.png` }); await context.close();
};
const names = Object.keys(LOOKS), said = (look) => (err) => console.log(`STUCK ${look}: ${err.message.split('\n').slice(0, 3).join(' ').slice(0, 260)}`);
for (const some of [names.slice(0, 4), names.slice(4)]) await Promise.all(some.map((look) => begin(look).catch(said(look))));
console.log('the month ends:', (await fetch(`${stripe}/month`)).status);
for (const some of [all.slice(0, 4), all.slice(4)]) await Promise.all(some.map((one) => go(one).catch(said(one.look))));
await browser.close();
