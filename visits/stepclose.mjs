// The step before the first Pay with its films drawn, and Close account apart from Sign out. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], 1280: [1280, 800, 1], '390-night': [390, 844, 2, null, 'night'], 1920: [1920, 1080, 1], '1366-big': [1366, 650, 1, '3'] };
// the step before the first Pay: as it is, the films they get under its words, and the films in the leaf of the day they get them
const pay = (way) => {
  if (way === 'today') return '';
  // `count` of the wall's small pictures from its `from`th, `across` in a row (wallSvg, service/member.mjs)
  const wall = (from, count, across) => `<svg viewBox="0 0 ${across * 28 - 4} ${Math.ceil(count / across) * 26 - 4}" width="${across * 28 - 4}">${Array.from({ length: Math.ceil(count / across) }, (_, row) => { const at = from + row * across, long = Math.min(across, count - row * across) * 28 - 4; return `<svg y="${row * 26}" width="${long}" height="22" viewBox="${at % 20 * 28} ${Math.floor(at / 20) * 26} ${long} 22"><image href="/site/art/plan-wall.png" width="556" height="256"/></svg>`; }).join('')}</svg>`;
  const step = document.getElementById('till-pay'), css = document.createElement('style'); document.head.append(css);
  if (way === 'films') { const box = document.createElement('div'); box.className = 'step-films'; box.innerHTML = wall(0, 20, innerWidth < 640 ? 10 : 20); step.querySelector('h1').after(box);
    css.textContent = `.step-films{justify-self:start;box-sizing:border-box;max-width:calc(100% - 2*var(--u));padding:.6rem;margin:var(--u);background:var(--night);box-shadow:0 0 0 var(--u) var(--line)}.step-films>svg{display:block;max-width:100%;height:auto;image-rendering:pixelated}@media(min-width:64rem){.till-pay{grid-template:auto auto auto auto auto auto 1fr / auto minmax(0,1fr)!important}.step-films{grid-area:2/1/auto/-1}.till-days{grid-row:3}.till-first{grid-area:3/2/span 5!important}}`; return ''; }
  document.querySelectorAll('#till-pay .till-days li').forEach((leaf, i) => { const box = document.createElement('div'); box.className = 'leaf-films'; box.innerHTML = wall(i * 20, 20, 5); leaf.querySelector('p').after(box); });
  css.textContent = `.leaf-films{display:grid;justify-content:center;margin:.5rem auto 0;padding:.4rem;width:max-content;max-width:calc(100% - 1rem);box-sizing:border-box;background:var(--night)}.leaf-films>svg{display:block;max-width:100%;height:auto;image-rendering:pixelated}`; return '';
};
// the last line of the account: Sign out and Close account side by side, as they are; Close account a plain link at its end; and at the foot of the page
const shut = (way) => {
  document.getElementById('you-email').textContent = 'sam@example.org'; if (way === 'today') return '';
  const close = document.getElementById('you-close'), out = document.getElementById('you-out'), css = document.createElement('style'); document.head.append(css); close.className = 'plain-btn';
  if (way === 'link') { css.textContent = '#you-in-line .you-ends{display:flex!important;align-items:center;gap:1.5rem!important}#you-close{font-size:1.0625rem;color:var(--ink-soft);text-decoration:underline;text-underline-offset:.2em}'; close.parentElement.append(out, close); return ''; }
  const who = document.querySelector('.who-from'); css.textContent = '.foot-two{display:flex;flex-wrap:wrap;gap:.5rem 2rem;align-items:baseline;margin-top:1.5rem}.foot-two>*{margin:0!important}#you-close{font-size:1rem;color:var(--ink-soft);text-decoration:underline;text-underline-offset:.2em}';
  const row = document.createElement('div'); row.className = 'foot-two'; who.before(row); row.append(who, close); return '';
};
const jobs = ['390', '1366', '320', '1366-big'].flatMap((size) => ['today', 'films', 'leaf'].map((way) => [size, way, 'step']));
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, who] = job, [width, height, scale, big, paper] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  const page = await context.newPage(), dir = `${out}/${way}-${who}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `left${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    let art = ''; await page.click('[data-plan=small] [data-choose]'); await page.waitForSelector('#till-go:visible'); await wait(500);
    if (who === 'step') { art = await page.evaluate(pay, way); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(400); }
    else { await page.setViewportSize({ width, height: Math.max(height, 900) }); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(400); await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); art = await page.evaluate(shut, way); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(300); }
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: who }, null, 1));
    console.log(`${way} ${who} ${size}: ${await page.evaluate(() => { const one = ['#till-go', '#you-out', '#you-close'].map((id) => document.querySelector(id)).filter((x) => x?.getClientRects().length).map((x) => `${x.id} ${Math.round(x.getBoundingClientRect().top)} to ${Math.round(x.getBoundingClientRect().bottom)}`); return `${one.join(', ')} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; })} ${art}`);
  } catch (err) { console.log(`STUCK ${way} ${who} ${size}: ${err.message.split('\n')[0].slice(0, 160)} at ${page.url()}`); }
  await context.close();
} }));
await browser.close();
