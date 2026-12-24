// Just stopped paying, as built. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], 1280: [1280, 800, 1], '390-night': [390, 844, 2, null, 'night'], 1920: [1920, 1080, 1], '1366-big': [1366, 650, 1, '3'] };
const draw = () => {
  // a copy of the band in its place, which the page's own scripts no longer write in: with six of the twenty made
  const mine = document.querySelector('.you-top'), top = mine.cloneNode(true); mine.replaceWith(top); document.getElementById('you-email').textContent = 'sam@example.org';
  for (const one of [top.querySelector('[data-left-says]'), ...top.querySelectorAll('#you-plan strong')]) if (one) one.textContent = one.textContent.replace(/\b20\b/, '14');
  // what is left as big as that they have stopped, and that nothing more is taken under both
  const two = top.querySelectorAll('#you-plan strong'), big = document.createElement('span'); big.style.cssText = 'display:block;margin-top:.18em'; big.textContent = two[1].textContent.replace(/\.$/, ''); const h2 = top.querySelector('h2'), said = [...h2.querySelectorAll('span')].find((one) => /^You have stopped$/.test(one.textContent.trim())) ?? h2; said.append('.'); h2.append(big); two[1].remove();
};
const jobs = Object.keys(SIZES).flatMap((size) => ['both'].map((way) => [size, way, 'stopped']));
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
