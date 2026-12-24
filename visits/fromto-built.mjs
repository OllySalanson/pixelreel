// Moving up a plan, three ways. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], '390-night': [390, 844, 2, null, 'night'], '1366-big': [1366, 650, 1, '3'], '390-big-night': [390, 844, 2, '3', 'night'], '1366-night': [1366, 650, 1, null, 'night'] };
const draw = (way) => {
  const [one, two] = document.querySelectorAll('#till-days > li'), title = document.getElementById('till-title'), sure = document.getElementById('till-sure-says'), small = (li) => li.lastElementChild;
  const css = document.createElement('style'); css.textContent = 'html:not([data-paper=night]) .top .top-make{--bg:#fff!important;--fg:var(--ink)!important;--lip:var(--edge)!important}'; document.head.append(css);
  if (way === 'line') { const p = document.createElement('p'); p.textContent = 'In place of your 20 for £2 a month.'; p.style.cssText = 'margin:0 0 .25rem;font-size:1.25rem;font-weight:700'; title.after(p); small(one).textContent = '£6, less what is left of your £2'; small(two).textContent = '80 more. No £2 as well.'; sure.textContent = 'Yes, move me up: £4 today, then £6 a month'; return; }
  title.textContent = 'From 20 to 80 reels a month'; small(one).textContent = '£6, less what is left of your £2'; small(two).textContent = '80 more';
  const big = two.querySelector('strong, b') ?? two.children[1], old = document.createElement('s'); old.textContent = '£2'; old.style.cssText = 'font-size:.62em;font-weight:700;opacity:.7;margin-right:.35em;text-decoration-thickness:.12em'; big.prepend(old);
};
const jobs = Object.keys(SIZES).flatMap((size) => ['built'].map((way) => [size, way]));
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way] = job, [width, height, scale, big, paper] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  const page = await context.newPage(), dir = `${out}/${way}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000);
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `from${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.click('[data-plan=small] [data-choose]'); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(400);
    await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(700); await page.click('[data-plan=big] [data-choose]'); await page.waitForFunction(() => !document.querySelector('#till-sure').disabled); await wait(400);
    if (way === 'line') await page.evaluate(draw, way); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(300);
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'moving' }, null, 1));
    console.log(`${way} ${size}: ${await page.evaluate(() => { const go = document.getElementById('till-go').getBoundingClientRect(); return `"${document.getElementById('till-go').innerText}" ${Math.round(go.top)} to ${Math.round(go.bottom)} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}, leaves: ${document.getElementById('till-days').innerText.replace(/\s+/g, ' ')}`; })}`);
    { const bar = () => page.evaluate(() => getComputedStyle(document.querySelector('.top .top-make')).getPropertyValue('--bg').trim()); const there = await bar(); await page.click('#till-back'); await wait(300); console.log(`bar ${size}: ${there} on the step, ${await bar()} back at the plans`); }
  } catch (err) { console.log(`STUCK ${way} ${size}: ${err.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
} }));
await browser.close();
