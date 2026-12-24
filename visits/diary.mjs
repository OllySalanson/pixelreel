// The ticket step before the first Pay: as it is, and as three days in a diary. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 568, 2], '390-big': [390, 844, 2, '3'] };
const draw = ([way, plan]) => {
  const $ = (id) => document.getElementById(id), step = $('till-pay'), css = document.createElement('style'), facts = [...$('till-facts').children], mind = facts.at(-1), price = plan === 'big' ? '£2' : '£1', n = plan === 'big' ? 20 : 10, days = $('till-days');
  const says = (words) => Object.assign(document.createElement('p'), { textContent: words });
  if (way === 'today') return;
  document.head.append(css);
  const day = mind.textContent.match(/by (.*?) and/)[1], leaf = document.createElement('li'); leaf.innerHTML = '<span></span><strong></strong><p></p>';
  leaf.children[0].textContent = `Until ${day}`; leaf.children[1].textContent = `${price} back`; leaf.children[2].textContent = 'Email help@example.org';
  days.children[0].after(leaf); days.children[2].children[2].textContent = `${n} more`;
  mind.remove(); facts[0].textContent = 'You keep the month you paid for.';
  [...step.querySelectorAll('.till-any')].find((p) => /^Stop any time/.test(p.textContent)).textContent = 'Stop any time in your account.';
  css.textContent = '.till-days li:nth-child(2) span{background:var(--gold);color:#141b2d}@media(min-width:40.01rem){.till-days{grid-template-columns:repeat(3,minmax(0,14rem))!important;max-width:none}.till-days strong{white-space:nowrap;font-size:2.6rem;line-height:1.2}.till-days p{text-wrap:balance}}@media(max-width:40rem){.till-days{grid-template-columns:minmax(0,1fr)!important;max-width:none;gap:calc(var(--u)*2)}.till-days li{display:grid;grid-template:auto / 7.25rem auto minmax(0,1fr);align-items:center;gap:0 .75rem;padding:0 .75rem 0 0;text-align:left;min-height:3.25rem}.till-days li span{align-self:stretch;display:grid;place-items:center;text-align:center;padding:.4rem .3rem;margin:0;border:0}.till-days strong{font-size:1.75rem;line-height:1;white-space:nowrap}.till-days p{margin:0;padding:0;font-size:1.0625rem;line-height:1.25;text-align:left}.till-days li:nth-child(2){grid-template:auto auto / 7.25rem minmax(0,1fr);row-gap:.15rem}.till-days li:nth-child(2) span{grid-row:1/3}.till-days li:nth-child(2) strong{align-self:end;padding-top:.6rem}.till-days li:nth-child(2) p{align-self:start;padding:0 0 .6rem;overflow-wrap:anywhere}}}';
};
const jobs = Object.keys(SIZES).flatMap((size) => ['today', 'leaf'].flatMap((way) => [[size, way, 'small'], [size, way, 'big']]));
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, plan] = job, [width, height, scale, big] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((size) => { localStorage.setItem('pixelreel-count', 'off'); if (size) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size })); }, big);
  const page = await context.newPage(), dir = `${out}/${way}-${plan}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `leaf${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.click(`[data-plan=${plan}] [data-choose]`); await page.waitForSelector('#till-go:visible'); await wait(1800); await page.evaluate(draw, [way, plan]); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(300);
    await page.screenshot({ path: `${dir}/page.png` }); await page.screenshot({ path: `${dir}/whole.png`, fullPage: true }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'step' }, null, 1));
    console.log(`${way} ${plan} ${size}: ${await page.evaluate(() => { const at = (id) => { const b = document.querySelector(id).getBoundingClientRect(); return `${id} ${Math.round(b.top)} to ${Math.round(b.bottom)}`; }; return `${at('#till-go')}, ${at('#till-back')} of ${innerHeight}, ${document.querySelector('#till-pay').innerText.trim().split(/\s+/).length} words${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; })}`);
  } catch (err) { console.log(`STUCK ${way} ${plan} ${size}: ${err.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
} }));
await browser.close();
