// A card that did not pay: their account, the prices and the email say the same day; and what they say with none left to make. A visit, never merged.
import { mkdirSync, readFileSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port, log] = process.argv.slice(2), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
mkdirSync(out, { recursive: true });
const people = [['london-phone', 'webkit', 390, 664, 'Europe/London', 0], ['la-laptop', 'chromium', 1366, 650, 'America/Los_Angeles', 1], ['none-left', 'firefox', 820, 900, 'Europe/London', 3], ['small-phone', 'chromium', 320, 640, 'Europe/London', 0, '3'], ['honolulu', 'chromium', 390, 844, 'Pacific/Honolulu', 0]];
const all = await Promise.all(people.map(async ([name, engine, width, height, timezoneId, made, big]) => {
  const browser = await engines[engine].launch(), context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, locale: 'en-GB', timezoneId }), page = await context.newPage(), email = `${name}@example.org`; page.setDefaultTimeout(15_000);
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, big);
  const you = async () => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); };
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400); await page.click('[data-plan=small] [data-choose]'); await wait(400); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(600);
    for (let i = 0; i < made; i++) { const said = await page.evaluate(async (i) => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: [`Why does popcorn pop ${i} times?`] }) })).json(), i); if (!said.id) throw new Error(`${name}: no reel ${JSON.stringify(said).slice(0, 200)}`); await wait(800); }
    await you(); await page.click('#till-card'); await page.click('#refused-card'); await page.waitForURL(/\/you/); await wait(400);
  } catch (err) { console.log(`STUCK ${name}: ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/stuck-${name}.png` }); }
  return { name, page, email, you, browser };
}));
await fetch(`${stripe}/month`); await wait(1500);
await Promise.all(all.map(async ({ name, page, email, you, browser }) => {
  try {
    await you(); const words = (await page.locator('.you-top').innerText()).replace(/\s+/g, ' '); await page.screenshot({ path: `${out}/${name}-you.png` });
    await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(1200); const plans = (await page.locator('main').innerText()).replace(/\s+/g, ' ').match(/Your card did not pay.{0,220}/)?.[0]; await page.screenshot({ path: `${out}/${name}-plans.png` });
    const mails = readFileSync(log, 'utf8').split(/(?=door: (?:the sign-in|an) email to )/).filter((one) => one.startsWith(`door: an email to ${email}:\n`) && /could not take/.test(one)), mail = mails.at(-1)?.replace(/\s+/g, ' ').slice(0, 330);
    const day = (of) => of?.match(/until (\d+ \w+)/)?.[1] ?? 'no day', days = [words, plans, mail].map((one) => day(one?.replaceAll('\u00a0', ' ')));
    console.log(`${name}: ${new Set(days).size === 1 && mails.length === 1 && !/few days/.test(`${words}${plans}${mail}`) ? 'right' : 'WRONG'} | days ${days.join(', ')} | ${mails.length} email | account: ${words} | prices: ${plans} | email: ${mail}`);
  } catch (err) { console.log(`STUCK ${name}: ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/stuck-${name}.png` }); }
  await browser.close();
}));
