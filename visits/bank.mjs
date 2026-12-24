// Somebody whose bank asks first, moving to the bigger plan, on the practice site with its pretend Stripe. A visit, never merged.
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), wait = (ms) => new Promise((done) => { setTimeout(done, ms); }), site = `http://localhost:${port}`;
const browser = await chromium.launch();
const LOOKS = { 320: [320, 640], 390: [390, 844], '390-biggest': [390, 844, '3'], '320-biggest': [320, 640, '3'], 820: [820, 1180], 1280: [1280, 800], 1366: [1366, 650], 1920: [1920, 1080], '390-night': [390, 844, null, 'night'] };
const one = async (look) => {
  const [width, height, size = null, paper = null] = LOOKS[look], context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage(); page.setDefaultTimeout(20_000); page.on('pageerror', (err) => console.log(`THREW ${look}: ${err.message.slice(0, 160)}`));
  const dress = () => page.evaluate(([big, dark]) => { if (big) document.documentElement.dataset.size = big; if (dark) document.documentElement.dataset.paper = dark; }, [size, paper]);
  await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `bank-${look}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in');
  await page.locator('[data-plan=small] [data-choose]').click(); await page.locator('#till-go').click(); await page.locator('#asks').click(); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  await page.goto(`${site}/plans`); await page.waitForFunction(() => document.documentElement.dataset.ready); await dress();
  await page.locator('[data-plan=big] [data-choose]').click(); await page.waitForFunction(() => !document.querySelector('#till-sure').disabled); await page.locator('#till-move').click({ position: { x: 20, y: 20 } }); await page.locator('#till-go').click();
  await page.locator('#till-bank').waitFor(); await wait(400);
  const told = await page.evaluate(() => { const at = document.querySelector('#till-bank').getBoundingClientRect(), keys = [...document.querySelectorAll('#till-pay .account-buttons > *')].filter((el) => el.checkVisibility()); return { says: document.querySelector('#till-says').innerText, keys: keys.map((el) => `${el.innerText.trim()} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`), seen: at.top >= 0 && at.bottom <= innerHeight, over: document.documentElement.scrollWidth > innerWidth, focus: document.activeElement.id }; });
  await page.screenshot({ path: `${out}/${look}.png` });
  // the check, with the keyboard alone, in the page that opens beside it
  const [bill] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]); await bill.locator('#yes').click(); await bill.locator('#bill').waitFor(); const paid = await bill.locator('#bill').innerText(); await bill.close();
  await page.bringToFront(); await page.evaluate(() => dispatchEvent(new Event('focus'))); const from = Date.now(); await page.waitForURL(/localhost:\d+\/(#.*)?$/); await page.waitForFunction(() => document.querySelector('#just-paid-has')?.innerText.trim());
  console.log(`BANK ${look} | ${told.says} | ${told.keys.join(', ')} | key in sight ${told.seen}, wider than the screen ${told.over}, keyboard on ${told.focus} | the bill: ${paid} | thanked after ${Date.now() - from} ms: ${(await page.locator('#just-paid-has').innerText()).replace(/\s+/g, ' ')}`);
  if (look === '390') await page.screenshot({ path: `${out}/390-thanks.png` });
  await context.close();
};
for (const some of [Object.keys(LOOKS).slice(0, 5), Object.keys(LOOKS).slice(5)]) await Promise.all(some.map((look) => one(look).catch((err) => console.log(`STUCK ${look}: ${err.message.split('\n').slice(0, 3).join(' ').slice(0, 260)}`))));
await browser.close();
