// Every money page as somebody comes to it, first screen, on a phone and a laptop, each with what is on it and where. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1] };
const person = async (size) => {
  const [width, height, scale] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };` }));
  const page = await context.newPage(); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${size}: ${err.message.slice(0, 160)}`));
  const step = async (name, how) => {
    const dir = `${out}/${name}-${size}`; mkdirSync(dir, { recursive: true });
    try { await how(); await page.evaluate(() => document.fonts.ready); await wait(700); } catch (err) { console.log(`STUCK ${name} ${size}: ${err.message.split('\n')[0].slice(0, 200)}`); }
    await page.screenshot({ path: `${dir}/page.png` }); const found = await page.evaluate(find); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...found, scale, from: `${name}-${size}` }, null, 1));
    console.log(`${name} ${size}: ${found.things.filter(({ kind }) => kind === 'press').map(({ text }) => text).join(' | ').slice(0, 220)}`);
  };
  return { page, step, context };
};
const buy = async (page, plan) => { await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(500); await page.click(`[data-plan=${plan}] [data-choose]`); await page.waitForSelector('#till-pay:not([hidden])'); };
const enter = async (page, email, back) => { await page.goto(`${site}/account/google/back?${new URLSearchParams({ email, checked: 'on', back })}`); await page.waitForSelector('html[data-account=in]'); };
const stranger = async (size) => {
  const { page, step, context } = await person(size);
  await step('01-prices', () => page.goto(`${site}/plans`));
  await step('02-join', () => page.click('[data-plan=small] [data-choose]'));
  await step('03-number', async () => { await page.fill('#account-address', 'margaret.jones@gmail.com'); await page.click('#account-email button[type=submit]'); await page.waitForSelector('#account-digits:visible'); });
  await context.close();
};
const payer = async (size) => {
  const { page, step, context } = await person(size), email = `sam${size}@example.org`;
  await enter(page, email, '/you');
  await step('04-account-free', () => page.goto(`${site}/you`));
  await step('05-before-paying', () => buy(page, 'small'));
  await step('06-just-paid', async () => { await page.click('#till-go'); await page.click('#pays'); await page.waitForURL(/localhost:\d+\/(#.*)?$/); await page.waitForFunction(() => document.querySelector('#just-paid-has')?.innerText.trim()); });
  await step('07-account-paying', () => page.goto(`${site}/you`));
  await step('08-moving-up', () => buy(page, 'big'));
  await step('09-stopped', async () => { await page.goto(`${site}/you`); await page.click('#till-stop'); await page.waitForSelector('#till-keep:visible'); });
  await step('10-deleting', async () => { await page.goto(`${site}/you`); await page.click('#you-delete'); await page.waitForSelector('#leave-in[data-ready]'); await wait(500); });
  await context.close();
};
const late = async (size) => {
  const { page, step, context } = await person(size);
  await enter(page, `late${size}@example.org`, '/you'); await buy(page, 'small'); await page.click('#till-go'); await page.click('#pays'); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  await page.goto(`${site}/you`); await page.click('#till-card'); await page.click('#refused-card'); await page.waitForURL(/\/you/); await page.goto(`${stripe}/month`);
  await step('11-card-failed', () => page.goto(`${site}/you`)); await context.close();
};
const sizes = Object.keys(SIZES), told = (err) => console.log(`STOPPED ${err.message.slice(0, 200)}`);
await Promise.all(sizes.flatMap((size) => [stranger(size).catch(told), payer(size).catch(told)])); for (const size of sizes) await late(size).catch(told);
await browser.close();
