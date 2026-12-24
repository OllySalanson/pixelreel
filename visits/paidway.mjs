// Just paid, three ways, first screen. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'] };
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
const WAYS = {
  today: () => {},
  leaf: () => {
    const [, then] = document.querySelectorAll('#just-paid-has li'); then.lastElementChild.textContent = 'unless you stop';
    document.getElementById('just-paid-next').textContent = 'Your 10 last until 24\u00a0January.';
  },
  words: () => {
    const has = document.getElementById('just-paid-has'), box = document.getElementById('just-paid'); box.removeAttribute('data-leaves');
    has.innerHTML = '<strong style="display:block">You have 10 reels, until 24\u00a0January.</strong>'; box.querySelector('p').innerHTML = 'Then it is £1 again, for 10 more, unless you stop. You can stop any time in <a href="/you">your account</a>. Your receipt is on its way by email.';
  }
};
const told = (err) => console.log(`STOPPED ${err.message.slice(0, 200)}`);
const three = async (size, way, how) => {
  const { page, step, context } = await person(size);
  await enter(page, `just${size}${way}@example.org`, '/you'); await buy(page, 'small'); await page.click('#till-go'); await page.click('#pays'); await page.waitForURL(/localhost:\d+\/(#.*)?$/); await page.waitForFunction(() => document.querySelector('#just-paid-has')?.innerText.trim());
  await wait(800); await page.evaluate(() => { const s = new CSSStyleSheet(); s.replaceSync('*, *::before, *::after { animation-play-state: paused !important; }'); document.adoptedStyleSheets.push(s); });
  await step(way, async () => { await page.evaluate(how); await wait(300); }); await context.close();
};
for (const [way, how] of Object.entries(WAYS)) await Promise.all(['390', '1366', '320'].map((size) => three(`${size}`, way, how).catch(told)));
await browser.close();
