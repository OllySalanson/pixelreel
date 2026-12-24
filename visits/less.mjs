// Somebody on the big plan who wants the small one: what their account and the prices show them. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port, tag = 'was'] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch();
await Promise.all([[390, 844, 2], [1366, 650, 1]].map(async ([width, height, scale]) => {
  const context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, locale: 'en-GB', timezoneId: 'Europe/London', ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}) }), page = await context.newPage(); page.setDefaultTimeout(15_000);
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const look = async (name) => { const dir = `${out}/${tag}-${name}-${width}`; mkdirSync(dir, { recursive: true }); await page.evaluate(() => document.fonts.ready); await wait(600); await page.screenshot({ path: `${dir}/page.png` }); await page.screenshot({ path: `${dir}/whole.png`, fullPage: true }); const found = await page.evaluate(find); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...found, scale, from: `${tag}-${name}-${width}` }, null, 1)); console.log(`${tag} ${name} ${width}: ${(await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 420)}`); };
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `big${width}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.click('[data-plan=big] [data-choose]'); await wait(300); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500);
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await look('account');
    await page.goto(`${site}/plans`); await wait(900); await look('prices');
  } catch (err) { console.log(`${tag} ${width}: STUCK ${err.message.split('\n')[0]}`); }
}));
await browser.close();
