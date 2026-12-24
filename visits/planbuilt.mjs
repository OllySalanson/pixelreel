// The account page before and after, in every state, first screen. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port, side] = process.argv.slice(2), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 820: [820, 1180, 1], 1280: [1280, 800, 1], 1920: [1920, 1080, 1], '1366-big': [1366, 650, 1, '3'], 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'] };
const person = async (size) => {
  const [width, height, scale, big] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, big);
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
const told = (err) => console.log(`STOPPED ${err.message.slice(0, 200)}`);
const at = () => { const keys = [...document.querySelectorAll('#you-cards a.btn, #you-cards button.btn')].filter((k) => k.checkVisibility()).map((k) => { const r = k.getBoundingClientRect(), over = k.scrollWidth > k.clientWidth + 1 ? ' SPILLS' : ''; return `${k.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.x)},${Math.round(r.y)}${over}`; }); return `${document.documentElement.scrollWidth > innerWidth ? 'WIDER ' : ''}${document.querySelector('.you-top > div').innerText.replace(/\s+/g, ' ')} | ${keys.join(', ')}`; };
const all = async (size) => {
  const { page, step, context } = await person(size), look = async (name) => { await step(`${side}-${name}`, async () => { await page.waitForFunction(() => document.querySelector('#till-card')?.hidden === false || document.querySelector('#you-offer')?.checkVisibility(), null, { timeout: 6000 }).catch(() => {}); await wait(700); }); console.log(`${side} ${name} ${size}: ${await page.evaluate(at)}`); };
  await enter(page, `built${size}@example.org`, '/you'); await look('free');
  await buy(page, 'small'); await page.click('#till-go'); await page.click('#pays'); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  await page.goto(`${site}/you`); await look('paying');
  await page.focus('#till-stop'); await page.keyboard.press('Enter'); await page.waitForSelector('#till-keep:visible'); await wait(900);
  console.log(`${side} heard ${size}: ${await page.evaluate(() => { const on = document.activeElement; return `${on.innerText} / ${(on.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.innerText).join(' ')} / ring in sight: ${on.getBoundingClientRect().bottom <= innerHeight && on.getBoundingClientRect().top >= 0}`; })}`); await look('stopped');
  await page.click('#till-keep'); await page.waitForSelector('#till-stop:visible'); await wait(600);
  await context.close();
};
const late = async (size, card, name) => {
  const { page, step, context } = await person(size);
  await enter(page, `${name}${size}@example.org`, '/you'); await buy(page, 'small'); await page.click('#till-go'); await page.click('#pays'); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  await page.goto(`${site}/you`); await page.waitForSelector('#till-card:visible'); await wait(500); await page.click('#till-card'); await page.click(card); await page.waitForURL(/\/you/); await page.goto(`${stripe}/month`); await wait(500);
  await step(`${side}-${name}`, async () => { await page.goto(`${site}/you`); await wait(1500); }); console.log(`${side} ${name} ${size}: ${await page.evaluate(at)}`); await context.close();
};
const sizes = side === 'before' ? ['390', '1366'] : Object.keys(SIZES);
for (let i = 0; i < sizes.length; i += 4) await Promise.all(sizes.slice(i, i + 4).map((size) => all(size).catch(told)));
for (const size of ['390', '1366', ...(side === 'before' ? [] : ['320'])]) { await late(size, '#refused-card', 'late').catch(told); await late(size, '#always', 'asks').catch(told); }
await browser.close();
