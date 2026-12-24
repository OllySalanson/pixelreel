// Just stopped paying, three ways: today's, that first, and the leaves they paid under. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], 1280: [1280, 800, 1], '390-night': [390, 844, 2, null, 'night'], 1920: [1920, 1080, 1], '1366-big': [1366, 650, 1, '3'] };
const draw = (way) => {
  // a copy of the band in its place, which the page's own scripts no longer write in
  const mine = document.querySelector('.you-top'), top = mine.cloneNode(true), says = top.querySelector('[data-left-says]'); says.removeAttribute('data-left-says'); mine.replaceWith(top);
  document.getElementById('you-email').textContent = 'sam@example.org'; says.textContent = says.textContent.replace(/^\d+/, '14');
  if (way === 'today') return;
  const plan = document.getElementById('you-plan'), all = plan.textContent, until = says.textContent.match(/until (.+)$/)[1].replace(/\u00a0/g, ' '), back = all.slice(all.indexOf('Want your')), p = (html) => Object.assign(document.createElement('p'), { innerHTML: html });
  says.textContent = 'You have stopped'; says.style.whiteSpace = 'normal';
  if (way === 'first') { plan.replaceChildren(); plan.before(p(`<strong>Nothing more will be taken.</strong> Your 14 reels last until ${until}.`)); plan.textContent = back; return; }
  const days = document.createElement('ol'); days.className = 'till-days stop-days'; days.setAttribute('role', 'list');
  days.innerHTML = `<li><span>Today</span><strong>14 reels</strong><p>still yours</p></li><li><span>${until}</span><strong>£0</strong><p>nothing is taken</p></li>`;
  const css = document.createElement('style'); css.textContent = `.stop-days{grid-template-columns:repeat(2,minmax(0,1fr))!important;max-width:27rem!important;gap:.9rem!important;margin:.75rem var(--u) .85rem!important} .stop-days li{padding-bottom:.45rem!important;color:var(--ink)} .stop-days span{font-size:1.35rem!important;padding:.1rem .25rem!important} .stop-days strong{font-size:1.75rem!important;margin-top:.3rem!important;line-height:1.15!important} .stop-days p{font-size:1.0625rem!important;line-height:1.3!important;color:inherit!important}
    @media (min-width:64rem){.you-list>.you-top{grid-template-columns:minmax(0,1fr) auto auto!important;padding-right:1.75rem!important}.you-top>svg{display:none!important} .stop-days{width:24rem;margin:var(--u)!important;align-self:center} .stop-days li{background:var(--card)}}`; document.head.append(css);
  plan.textContent = back; if (matchMedia('(min-width:64rem)').matches) top.append(days); else plan.before(days);
};
const jobs = Object.keys(SIZES).flatMap((size) => ['today', 'first', 'leaves'].map((way) => [size, way, 'stopped'])).filter(([size, way]) => ['390', '1366'].includes(size) || way !== 'today');
let people = 0; await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, who] = job, [width, height, scale, big, paper] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  const page = await context.newPage(), dir = `${out}/${way}-${who}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `left${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    const art = await page.evaluate(() => (document.querySelector('.plans-wall image, .plan-films image, svg image[href*="plan-wall"]')?.getAttribute('href')));
    if (who !== 'free') { await page.click(`[data-plan=${who === 'big' ? 'big' : 'small'}] [data-choose]`); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(400); }
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); if (who === 'stopped') { await page.click('#till-stop'); await page.waitForSelector('#till-keep:visible'); await wait(300); }
    await page.evaluate(draw, way); await page.evaluate(() => { scrollTo(0, 0); document.activeElement.blur(); }); await wait(700);
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'stopped' }, null, 1));
    console.log(`${way} ${who} ${size}: "${(await page.locator('.you-top h2').innerText()).replace(/\s+/g, ' ')}" ${await page.evaluate(() => { const top = document.querySelector('.you-top').getBoundingClientRect(), last = document.querySelector('#you-in-line').getBoundingClientRect(); return `band ${Math.round(top.height)} high, the last line ends ${Math.round(last.bottom)} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; })}`);
  } catch (err) { console.log(`STUCK ${way} ${who} ${size}: ${err.message.split('\n')[0].slice(0, 160)} at ${page.url()}`); }
  await context.close();
} }));
await browser.close();
