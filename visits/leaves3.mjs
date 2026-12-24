// The step before the first Pay: as it is; Pay straight under the leaves; and the fourteen days a leaf of their own. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 568, 2], '390-big': [390, 844, 2, '3'] };
const draw = ([way, plan]) => {
  if (way === 'today') return;
  const $ = (id) => document.getElementById(id), step = $('till-pay'), css = document.createElement('style'), facts = [...$('till-facts').children], own = facts.filter((p) => /name and logo|yours are made first/.test(p.textContent)), mind = facts.at(-1), price = plan === 'big' ? '£2' : '£1', days = $('till-days');
  document.head.append(css); const says = (words) => Object.assign(document.createElement('p'), { textContent: words });
  const back = $('till-back'); back.className = 'plain-btn'; own.forEach((p) => p.remove());
  if (plan === 'big') days.before(Object.assign(says('Your name and logo at the end. Made first when it is busy.'), { className: 'step-own' }));
  const common = '#till-back{font-size:1.125rem;justify-self:center}.step-own{max-width:none;margin-top:-.5rem;font-size:1.125rem}.till-pay .account-buttons{align-items:center}@media(max-width:40rem){#till-back{width:auto!important;margin:.25rem auto 0}}@media(min-width:64rem){.till-pay{grid-template:none!important}.till-pay>*{grid-area:auto!important}.till-first,.till-more:last-child{max-width:44rem!important}}';
  if (way === 'first') {
    const under = step.querySelector('.till-first'); step.querySelector('.account-buttons').after(under); css.textContent = common; return;
  }
  const day = mind.textContent.match(/by (.*?) and/)[1], leaf = document.createElement('li'); leaf.innerHTML = '<span></span><strong></strong><p></p>';
  leaf.children[0].textContent = day; leaf.children[1].textContent = `${price} back`; leaf.children[2].textContent = 'if you email us by then'; days.children[0].after(leaf); days.children[2].children[2].textContent += ', unless you stop';
  $('till-facts').remove();
  css.textContent = `${common}.till-days li:nth-child(2) span{background:var(--gold);color:#141b2d}@media(min-width:40.01rem){.till-days{grid-template-columns:repeat(3,14rem)!important;max-width:none}.till-days strong{font-size:2.6rem;line-height:1.2;white-space:nowrap}.till-days p{text-wrap:balance}}@media(max-width:40rem){.till-days{grid-template-columns:minmax(0,1fr)!important;max-width:none;gap:calc(var(--u)*2);text-align:left}.till-days li{display:grid;grid-template-columns:7.4rem minmax(0,1fr);align-items:stretch;padding:0}.till-days span{grid-row:1/3;display:grid;place-content:center;font-size:1.35rem;text-align:center}.till-days strong{margin:.4rem 0 0;padding-inline:.8rem;font-size:1.6rem;line-height:1.15}.till-days p{padding:0 .8rem .45rem;font-size:1.125rem;line-height:1.3}}:root[data-size="3"] .till-days li{grid-template-columns:6rem minmax(0,1fr)}`;
};
const jobs = Object.keys(SIZES).flatMap((size) => ['today', 'first', 'leaf'].flatMap((way) => [[size, way, 'small'], [size, way, 'big']]));
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, plan] = job, [width, height, scale, big] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((size) => { localStorage.setItem('pixelreel-count', 'off'); if (size) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size })); }, big);
  const page = await context.newPage(), dir = `${out}/${way}-${plan}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `leaf${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.click(`[data-plan=${plan}] [data-choose]`); await page.waitForSelector('#till-go:visible'); await wait(500); await page.evaluate(draw, [way, plan]); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(300);
    await page.screenshot({ path: `${dir}/page.png` }); await page.screenshot({ path: `${dir}/whole.png`, fullPage: true }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'step' }, null, 1));
    console.log(`${way} ${plan} ${size}: ${await page.evaluate(() => { const at = (id) => { const b = document.querySelector(id).getBoundingClientRect(); return `${id} ${Math.round(b.top)} to ${Math.round(b.bottom)}`; }; return `${at('#till-go')}, ${at('#till-back')} of ${innerHeight}, ${document.querySelector('#till-pay').innerText.trim().split(/\s+/).length} words${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; })}`);
  } catch (err) { console.log(`STUCK ${way} ${plan} ${size}: ${err.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
} }));
await browser.close();
