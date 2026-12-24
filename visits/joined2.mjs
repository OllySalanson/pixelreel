// The money pages walked once as they are joined, by somebody who pays, changes, stops, starts, is late, says yes to their bank, thinks of closing, and signs out. A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const WHO = [['chromium', 390, 844, 2], ['chromium', 1366, 650, 1], ['webkit', 390, 664, 2], ['chromium', 320, 640, 2], ['firefox', 1366, 650, 1], ['webkit', 390, 664, 2, '3']];
for (const [i, [engine, width, height, scale, big]] of WHO.filter(([engine]) => engine === 'webkit').entries()) {
  const name = `${engine}-${width}${big ? '-big' : ''}`, dir = `${out}/${name}`, said = []; mkdirSync(dir, { recursive: true });
  const browser = await engines[engine].launch(), context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(engine !== 'firefox' && scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, big);
  await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };` }));
  const page = await context.newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (err) => said.push(`THREW ${err.message.slice(0, 160)}`));
  let n = 0; const seen = async (what, want) => {
    await wait(700); await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${what.replaceAll(' ', '-')}.png` });
    const text = (await page.evaluate(() => document.querySelector('main').innerText)).replace(/\s+/g, ' '), wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    said.push(`${want.test(text) && !wide ? 'right' : 'WRONG'} ${what}${wide ? ' WIDER' : ''}${want.test(text) ? '' : `: ${text.slice(0, 900)}`}`);
  };
  const you = async () => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); };
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `safari${i}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await seen('plans', /Get 10.*Get 20/);
    await page.click('[data-plan=small] [data-choose]'); await seen('before paying', /10 new reels a month.*Pay £1 a month/); await page.click('#till-go'); await page.click('#pays'); await page.waitForURL(/localhost:\d+\/(#.*)?$/); await seen('just paid', /Paid\. Thank you\..*£1 again/);
    await you(); await seen('pays', /10 reels left this month Small, £1 a month\. 10 more on \d+ \w+\. Change plan Stop paying/);
    await page.click('#till-plans'); await page.waitForSelector('[data-plan=big] [data-choose]:visible'); await page.click('[data-plan=big] [data-choose]'); await page.waitForFunction(() => !document.querySelector('#till-sure').disabled); await seen('moving up', /20 new reels a month.*Yes, move me up/);
    await page.locator('#till-move').click(); await page.click('#till-go'); await page.waitForURL(/#paid|\/$/).catch(() => {}); await seen('moved up', /Paid\. Thank you\./);
    await you(); await seen('pays more', /20 reels left this month Big, £2 a month\. 20 more on/);
    await page.focus('#till-stop'); await page.keyboard.press('Enter'); await page.waitForSelector('#till-keep:visible'); await seen('stopped', /20 reels left, until \d+ \w+ You have stopped\. No more will be taken\./); said.push(`heard: ${await page.evaluate(() => { const on = document.activeElement, at = on.getBoundingClientRect(); return `${on.innerText}, ${at.top >= 0 && at.bottom <= innerHeight ? 'in sight' : 'OUT OF SIGHT'}`; })}`);
    await page.click('#till-keep'); await page.waitForSelector('#till-stop:visible'); await seen('pays again', /Big, £2 a month/);
    await page.click('#till-card'); await page.click('#always'); await page.waitForURL(/\/you/); await page.request.get(`${stripe}/month`);
    await you(); await seen('late', /Your bank wants to check it is you.*Go to the check|Your card did not pay.*Change card/); const first = await page.locator('#till-card').innerText(); said.push(`late, the first key: ${first}`);
    if (first === 'Go to the check') { await page.click('#till-card'); await page.click('#yes'); await page.waitForSelector('#bill'); await page.goBack(); if (!/\/you/.test(page.url())) await page.goBack(); await page.waitForFunction(() => document.querySelector('#till-card')?.innerText === 'Open'); await seen('paid after the check', /20 reels left this month Big, £2 a month/); }
    await page.click('#you-close'); await seen('close', /Your email address goes.*Yes, close it Keep it/); await page.click('#you-keep'); await page.click('#you-out'); await page.waitForFunction(() => document.querySelector('#you-out-says')?.innerText); await seen('signed out', /Signed out/);
  } catch (err) { await page.screenshot({ path: `${dir}/stuck.png` }).catch(() => {}); said.push(`STUCK at ${page.url()}: ${err.message.split('\n')[0].slice(0, 200)}`); }
  console.log(`${name}: ${said.filter((one) => one.startsWith('right')).length} right | ${said.filter((one) => !one.startsWith('right')).join(' | ')}`); await browser.close();
}
