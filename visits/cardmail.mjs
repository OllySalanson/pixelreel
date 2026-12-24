// A month whose card does not pay, or whose bank asks: the emails really sent, on each plan, opened on a phone and a laptop. A visit, never merged.
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port, log] = process.argv.slice(2), site = `http://localhost:${port}`, bank = `http://localhost:${Number(port) + 2}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), people = []; mkdirSync(out, { recursive: true });
for (const [name, card, plan] of [['refused', '#refused-card', 'small'], ['asks', '#asks-card', 'small'], ['pays', null, 'big']]) {
  const email = `${name}@example.org`, context = await browser.newContext({ bypassCSP: true, viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(15_000);
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  try {
    for (let tries = 0; ; tries++) try { await page.goto(`${site}/account/google/back?${new URLSearchParams({ email, checked: 'on', back: '/plans' })}`); break; } catch (err) { if (tries > 2) throw err; await wait(600); }
    await page.waitForSelector('html[data-account=in]'); await wait(400); await page.click(`[data-plan=${plan}] [data-choose]`); await wait(300); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500);
    if (name === 'refused') { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await page.click('#till-card'); await page.waitForSelector(card); await page.click(card); await wait(600); }
    people.push({ name, email, page });
  } catch (err) { console.log(`${name}: STUCK ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/${name}-stuck.png` }).catch(() => {}); }
}
await fetch(`${bank}/month`); await wait(2500);
for (const { name, email, page } of people) {
  const mails = readFileSync(log, 'utf8').split(/(?=door: (?:the sign-in|an) email to )/).filter((one) => one.startsWith(`door: an email to ${email}:\n`)).map((one) => one.split('\n').slice(1).join(' ').replace(/\s+/g, ' ').trim());
  await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); const band = (await page.locator('#you-band-title').innerText()).replace(/\s+/g, ' ');
  console.log(`${name}: ${mails.length} emails | the last: ${mails.at(-1)?.slice(0, 520)} | the account: ${band}`);
}
await browser.close();
