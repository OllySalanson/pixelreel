// The step before the first Pay, and where to stop, said in two places. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 568, 2], '390-big': [390, 844, 2, '3'] };
const draw = ([way]) => {
  if (way === 'today') return;
  const facts = document.getElementById('till-facts'), head = [...document.querySelectorAll('#till-pay .till-any')].find((p) => /^Stop any time/.test(p.textContent)), [first] = facts.children, last = facts.lastElementChild;
  if (way === 'head' || way === 'line' || way === 'short') last.textContent = last.textContent.replace('Email us', 'Email help@example.org');
  if (way === 'head') head.textContent = 'Stop any time: one press, in your account.';
  if (way === 'line') first.textContent = first.textContent.replace('until you do, and you', 'until you stop it, in your account. You');
  if (way === 'short' || way === 'link') head.textContent = 'Stop any time in your account.';
  if (way === 'link') { const [before, after] = last.textContent.split('Email us'); last.replaceChildren(before, Object.assign(document.createElement('a'), { href: 'mailto:help@example.org', textContent: 'Email us' }), after); }
};
const jobs = Object.keys(SIZES).flatMap((size) => ['short', 'link'].flatMap((way) => [[size, way, 'small'], ...(size === '390' ? [[size, way, 'big']] : [])]));
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, plan] = job, [width, height, scale, big] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((size) => { localStorage.setItem('pixelreel-count', 'off'); if (size) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size })); }, big);
  const page = await context.newPage(), dir = `${out}/${way}-${plan}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `where${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.click(`[data-plan=${plan}] [data-choose]`); await page.waitForSelector('#till-go:visible'); await wait(1800); await page.evaluate(draw, [way, plan]); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(300);
    await page.screenshot({ path: `${dir}/page.png` }); await page.screenshot({ path: `${dir}/whole.png`, fullPage: true }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'step' }, null, 1));
    console.log(`${way} ${plan} ${size}: ${await page.evaluate(() => { const at = (id) => { const b = document.querySelector(id).getBoundingClientRect(); return `${id} ${Math.round(b.top)} to ${Math.round(b.bottom)}`; }; return `${at('#till-go')}, ${at('#till-back')} of ${innerHeight}, ${document.querySelector('#till-pay').innerText.trim().split(/\s+/).length} words${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; })}`);
  } catch (err) { console.log(`STUCK ${way} ${plan} ${size}: ${err.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
} }));
await browser.close();
