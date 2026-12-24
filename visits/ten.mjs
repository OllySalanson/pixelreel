// Moving up with the sum on its key, and closing an account, on a joined copy. A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
await Promise.all([['chromium', 390, 844, 2], ['webkit', 390, 664, 2], ['firefox', 1366, 650, 1], ['chromium', 1366, 650, 1], ['webkit', 390, 664, 2, '3']].map(async ([engine, width, height, scale, big], i) => {
  const name = `${engine}-${width}${big ? '-big' : ''}`, dir = `${out}/${name}`, said = []; mkdirSync(dir, { recursive: true }); let n = 0;
  const browser = await engines[engine].launch(), context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(engine !== 'firefox' && scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, big);
  const page = await context.newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (err) => said.push(`THREW ${err.message.slice(0, 160)}`));
  const is = async (what, got, want) => { const ok = want.test(String(got)); said.push(`${ok ? 'right' : 'WRONG'} ${what}${ok ? '' : `: ${String(got).slice(0, 300)}`}`); await page.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}-${what.replaceAll(' ', '-')}.png` }); };
  const words = () => page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ')), asks = () => page.evaluate(() => `${document.getElementById('you-closing').hidden ? 'shut' : 'asks'} ${document.getElementById('you-out-says')?.innerText ?? ''} on ${document.activeElement.id}`);
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `ten${i}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.click('[data-plan=small] [data-choose]'); await wait(500); await is('key as they join', await page.locator('#till-go').innerText(), /^Pay £1 a month$/); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500);
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await page.click('#till-plans'); await page.waitForSelector('[data-plan=big] [data-choose]:visible'); await page.click('[data-plan=big] [data-choose]'); await page.waitForFunction(() => !document.querySelector('#till-sure').disabled); await wait(400);
    await is('key as they move up', await page.locator('#till-go').innerText(), /^Pay £\d+(\.\d\d)? today$/); await page.click('#till-move'); await page.click('#till-go'); await page.waitForFunction(() => location.pathname === '/'); await wait(700); await is('moved up', await words(), /Paid\. Thank you\./);
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); await is('the bigger plan', await words(), /20 reels left this month Big, £2 a month/);
    await page.focus('#you-close'); await page.keyboard.press('Enter'); await wait(300); await is('Enter once asks', await asks(), /^asks +on you-closing-title$/); await is('its words', await words(), /Close your account\?.*This stops what you pay, and ends the month you paid for\./);
    await page.click('#you-keep'); await wait(200); await is('Keep it keeps it', await asks(), /^shut +on you-close$/);
    await page.focus('#you-close'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await wait(1500); await is('Enter twice only asks', await asks(), /^asks +on you-closing-title$/);
    await page.click('#you-yes'); await page.waitForFunction(() => document.getElementById('you-out-says')?.innerText); await is('Yes closes it', await page.locator('#you-out-says').innerText(), /^Account closed\. Nothing more will be taken/);
  } catch (err) { await page.screenshot({ path: `${dir}/stuck.png` }).catch(() => {}); said.push(`STUCK at ${page.url()}: ${err.message.split('\n')[0].slice(0, 200)}`); }
  console.log(`${name}: ${said.filter((one) => one.startsWith('right')).length} right of 9 | ${said.filter((one) => !one.startsWith('right')).join(' | ')}`); await browser.close();
}));
