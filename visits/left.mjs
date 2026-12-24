// The account page three ways: today's, the reels left drawn, and no picture. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], 1280: [1280, 800, 1], '390-night': [390, 844, 2, null, 'night'], 1920: [1920, 1080, 1], '1366-big': [1366, 650, 1, '3'] };
const draw = async ([way, left, most, art]) => {
  const top = document.querySelector('.you-top'), says = document.querySelector('[data-left-says]'); says.textContent = says.textContent.replace(/^\d+/, left);
  for (const img of document.querySelectorAll('#you-email')) img.textContent = 'sam@example.org';
  if (way === 'today') return;
  top.querySelector('svg')?.remove(); if (way === 'plain') return;
  const across = most > 10 ? 20 : 10, w = 24, h = 22, gap = 4, rows = Math.ceil(most / across), long = (n) => n * (w + gap) - gap, W = long(Math.min(across, most)), H = rows * (h + gap) - gap, xmlns = 'http://www.w3.org/2000/svg';
  const part = (n, id) => Array.from({ length: Math.ceil(n / across) }, (_, r) => `<rect x="0" y="${r * (h + gap)}" width="${long(Math.min(across, n - r * across))}" height="${h}"/>`).join('');
  const box = document.createElement('div'); box.className = 'you-films'; const wall = `<image href="${art}" width="${20 * (w + gap) - gap}" height="${10 * (h + gap) - gap}"/>`;
  box.innerHTML = `<svg xmlns="${xmlns}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><clipPath id="yf-all">${part(most)}</clipPath><clipPath id="yf-left">${part(left)}</clipPath></defs><g clip-path="url(#yf-all)" opacity="0.22">${wall}</g><g clip-path="url(#yf-left)">${wall}</g></svg>`;
  const css = document.createElement('style'), small = most > 10 ? W / 2 : W, large = most > 10 ? W : W * 2; css.textContent = `.you-films svg{display:block!important;width:${small}px;height:auto;image-rendering:pixelated;justify-self:start!important;align-self:start!important} .you-films{margin-top:.5rem;grid-column:1/-1;justify-self:start}
    @media (min-width:64rem){.you-films svg{width:${large}px;max-width:100%}.you-films{margin-top:.6rem}}
    @media (min-width:80rem){.you-list>.you-top .you-films{grid-column:3;margin:0;justify-self:end;padding-right:1.5rem;align-self:center} .you-list>.you-top{grid-template-columns:minmax(0,1fr) auto auto;}.you-top h2{text-wrap:balance}}`;
  document.head.append(css); const words = top.firstElementChild; if (matchMedia('(min-width:80rem)').matches) top.append(box); else words.append(box);
};
const jobs = Object.keys(SIZES).flatMap((size) => ['today', 'films', 'plain'].flatMap((way) => ['small', 'big', 'free', 'stopped'].map((who) => [size, way, who]))).filter(([size, way]) => ['390', '1366'].includes(size) || way === 'films');
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, who] = job, [width, height, scale, big, paper] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  const page = await context.newPage(), dir = `${out}/${way}-${who}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `left${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    const art = await page.evaluate(() => (document.querySelector('.plans-wall image, .plan-films image, svg image[href*="plan-wall"]')?.getAttribute('href')));
    if (who !== 'free') { await page.click(`[data-plan=${who === 'big' ? 'big' : 'small'}] [data-choose]`); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(400); }
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); if (who === 'stopped') { await page.click('#till-stop'); await page.waitForSelector('#till-keep:visible'); await wait(300); }
    await page.evaluate(draw, [way, ...{ free: [1, 2], small: [14, 20], stopped: [14, 20], big: [63, 80] }[who], art]); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(900); await page.evaluate(([left, words]) => { for (const one of document.querySelectorAll('[data-left-says]')) one.textContent = one.textContent.replace(/^\d+/, left).replace(/reels left/, left === 1 ? 'reel left' : 'reels left'); }, [{ free: 1, small: 14, stopped: 14, big: 63 }[who]]);
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'left' }, null, 1));
    console.log(`${way} ${who} ${size}: ${await page.evaluate(() => { const top = document.querySelector('.you-top').getBoundingClientRect(), last = document.querySelector('#you-in-line').getBoundingClientRect(); return `band ${Math.round(top.height)} high, the last line ends ${Math.round(last.bottom)} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; })}${art ? '' : ' NO ART'}`);
  } catch (err) { console.log(`STUCK ${way} ${who} ${size}: ${err.message.split('\n')[0].slice(0, 160)} at ${page.url()}`); }
  await context.close();
} }));
await browser.close();
