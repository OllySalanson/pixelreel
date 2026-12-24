// An account whose plan has ended, one that never paid, and one that pays: is there a way to the receipts? A visit, never merged.
import { mkdirSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [out, port, name] = process.argv.slice(2), site = `http://localhost:${port}`, bank = `http://localhost:${Number(port) + 2}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
mkdirSync(out, { recursive: true });
const engines = { chromium: await chromium.launch(), webkit: await webkit.launch() }, people = [];
const enter = async (who, engine, width, height) => {
  const context = await engines[engine].newContext({ bypassCSP: true, viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(15_000);
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  for (let tries = 0; ; tries++) try { await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `${who}${width}@example.org`, checked: 'on', back: '/plans' })}`); break; } catch (err) { if (tries > 2) throw err; await wait(600); }
  await page.waitForSelector('html[data-account=in]'); await wait(400); return page;
};
const you = async (page) => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); };
for (const [who, engine, width, height] of [['ended', 'chromium', 390, 844], ['ended', 'webkit', 320, 640], ['ended', 'chromium', 1366, 650], ['paying', 'chromium', 390, 844], ['never', 'chromium', 390, 844]].map((one) => one)) try {
  const page = await enter(who, engine, width, height); people.push({ who, engine, width, page });
  if (who === 'never') continue;
  await page.click('[data-plan=small] [data-choose]'); await wait(300); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500);
  if (who === 'ended') { await you(page); await page.click('#till-card'); await page.waitForSelector('#refused-card'); await page.click('#refused-card'); await wait(600); }
} catch (err) { console.log(`${name} ${who} ${engine} ${width}: STUCK ${err.message.split('\n')[0]}`); }
await fetch(`${bank}/month`); await wait(2500);
for (const { who, engine, width, page } of people) try {
  await you(page); await you(page);   // the first has the till ask Stripe how it stands
  if (who === 'ended') { await page.click('#till-stop'); await page.waitForFunction(() => document.querySelector('#till-stop').hidden); await wait(400); console.log(`${name} ${who} ${engine} ${width}, as they stop: Card and receipts ${await page.locator('#till-card-line').isVisible() ? 'is there' : 'is NOT there'} | "${(await page.locator('#till-says').innerText()).trim()}"`); await you(page); }
  const line = page.locator('#till-card-line'), seen = await line.isVisible(), band = (await page.locator('#you-band-title').innerText()).replace(/\s+/g, ' '), wide = await page.evaluate(() => document.scrollingElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: `${out}/${name}-${who}-${engine}-${width}.png` });
  let to = 'nothing to press'; if (seen) { await page.click('#till-card'); await page.waitForURL(/portal/); to = new URL(page.url()).pathname.replace(/cus_\w+/, 'theirs'); await page.click('#back'); await page.waitForURL(/\/you/); await page.waitForSelector('[data-settled]'); to += `, and back: "${(await page.locator('#till-says').innerText()).trim()}"`; }
  console.log(`${name} ${who} ${engine} ${width}: "${band}" | Card and receipts ${seen ? 'is there' : 'is NOT there'} | ${to}${wide > 0 ? ` | SIDEWAYS by ${wide}` : ''}`);
} catch (err) { console.log(`${name} ${who} ${engine} ${width}: STUCK ${err.message.split('\n')[0]}`); }
for (const one of Object.values(engines)) await one.close();
