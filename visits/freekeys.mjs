// The free account with free reels left: as it is; Make a reel the gold key beside Get more; and the offer itself the second key. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 568, 2], '390-big': [390, 844, 2, '3'] };
const draw = (way) => {
  document.getElementById('you-email').textContent = 'sam@example.org'; if (way === 'today') return;
  const $ = (id) => document.getElementById(id), offer = $('you-offer'), css = document.createElement('style'), make = Object.assign(document.createElement('a'), { className: 'btn btn-gold', href: '/#make', id: 'you-make', textContent: 'Make a reel' });
  document.documentElement.dataset.make = 'page'; document.head.append(css); offer.before(make); offer.className = 'btn btn-paper you-offer'; $('you-reels-title').closest('li').hidden = true;
  css.textContent = '.top-make{display:none!important}.you-ends:has(#you-make){display:flex!important;flex-wrap:wrap;gap:.75rem!important}.you-ends:has(#you-make)>.btn{flex:1 1 9rem;min-height:3.5rem}';
  if (way === 'offer') { document.querySelector('p.you-offer').remove(); offer.textContent = 'Get 10 for £1 a month'; css.textContent += '@media(max-width:40rem){.you-ends:has(#you-make){flex-direction:column}.you-ends:has(#you-make)>.btn{flex:0 0 auto!important;width:auto;align-self:stretch}}'; }
};
const jobs = Object.keys(SIZES).flatMap((size) => ['today', 'swap', 'offer'].map((way) => [size, way]));
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way] = job, [width, height, scale, big] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((size) => { localStorage.setItem('pixelreel-count', 'off'); if (size) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size })); }, big);
  const page = await context.newPage(), dir = `${out}/${way}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `free${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(400); await page.evaluate(draw, way); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(300);
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'account' }, null, 1));
    console.log(`${way} ${size}: ${await page.evaluate(() => `${[...document.querySelectorAll('#you-cards .btn, #you-cards .plain-btn')].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return `${b.textContent.trim()} ${Math.round(r.top)}`; }).join(', ')} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`)}`);
  } catch (err) { console.log(`STUCK ${way} ${size}: ${err.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
} }));
await browser.close();
