// The account page three ways, paying and stopped, first screen. A visit, never merged.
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
  second: () => { document.querySelector('.you-top').after(document.getElementById('till-stop-line')); },
  one: () => {
    const $ = (id) => document.getElementById(id), top = document.querySelector('.you-top'), line = $('till-stop-line'), ends = top.querySelector('.you-ends'), stopped = !$('till-keep').hidden, words = $('you-when').parentElement;
    for (const p of words.querySelectorAll('p')) if (p.id !== 'till-says') p.hidden = true;
    const says = document.createElement('p'); says.className = 'way-says';
    if (stopped) { says.innerHTML = '<strong>You have stopped.</strong> '; says.append($('till-stop-says').textContent.replace(/ What you paid for lasts until [^.]*\./, '')); ends.prepend($('till-keep')); }
    else { says.textContent = 'Small, £1 a month. 10 more on 24 January.'; ends.append($('till-stop')); }
    $('you-band-title').after(says); line.remove();
    const css = new CSSStyleSheet(); css.replaceSync(`.way-says { display: block !important; } .you-top .you-ends .btn { white-space: nowrap; } @media (max-width: 39.99rem) { .you-top > .you-ends { display: flex; flex-wrap: wrap; gap: 0.75rem; } .you-top > .you-ends .btn { flex: 1 1 auto; width: auto; min-width: max-content; } }`); document.adoptedStyleSheets.push(css);
  }
};
const told = (err) => console.log(`STOPPED ${err.message.slice(0, 200)}`);
const three = async (size) => {
  const { page, step, context } = await person(size);
  await enter(page, `way${size}@example.org`, '/you'); await buy(page, 'small'); await page.click('#till-go'); await page.click('#pays'); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  for (const state of ['paying', 'stopped']) {
    if (state === 'stopped') { await page.goto(`${site}/you`); await wait(1200); await page.click('#till-stop'); await page.waitForSelector('#till-keep:visible'); }
    for (const [way, how] of Object.entries(WAYS)) await step(`${state}-${way}`, async () => { await page.goto(`${site}/you`); await wait(1500); await page.evaluate(how); await wait(300); if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) console.log(`WIDER ${state}-${way} ${size}`); });
  }
  await context.close();
};
for (const some of [['390', '1366', '320', '390-big']]) await Promise.all(some.map((size) => three(size).catch(told)));
await browser.close();
