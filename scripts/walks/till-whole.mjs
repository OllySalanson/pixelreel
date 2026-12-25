// The whole way through paying at the live amounts, against the stand's pretend Stripe: prices read, the first plan, Stripe's page, paid, moving up with and without
// the tick, the account page, stopping, and starting again. On a small phone, a phone and a laptop.
import { AS_LIVE, browserOf, closeAll, signIn, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8867, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }), browser = await browserOf();
const SIZES = { small: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } };
await Promise.all(Object.entries(SIZES).map(async ([size, look]) => {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), s = { page, context, url: here.url }, say = (w) => console.log(`PAY ${size}: ${w}`);
  let n = 0; const shot = async (what) => { await page.screenshot({ path: `${out}/${size}-${String(n += 1).padStart(2, '0')}-${what}.png`, fullPage: false }); const wide = await page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width)); if (wide > 0) say(`${what}: ${wide} TOO WIDE`); };
  page.on('pageerror', (e) => say(`FAULT ${e.message.slice(0, 200)}`));
  const main = (most = 420) => page.evaluate((k) => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, k), most);
  const step = () => page.evaluate(() => (document.querySelector('#till-step') ?? document.querySelector('#till-go').closest('section, form, div')).innerText.replace(/\s+/g, ' ').slice(0, 520));
  const plan = () => page.evaluate(async () => { const t = await (await fetch('/account/plans', { cache: 'no-store' })).json().catch(() => ({})); return `${t.pay?.name ?? 'none'} ${t.pay?.price ?? ''} ${t.pay?.state ?? ''}`; });
  const keys = () => page.evaluate(() => [...document.querySelectorAll('main button, main a.btn')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
  const press = (words) => page.locator(`main button:visible, main a.btn:visible`).filter({ hasText: words }).first().click({ timeout: 8000 });
  try {
    await page.goto(`${here.url}/plans`); await sleep(1500); await shot('prices'); say(`prices, signed out: ${await main(300)} || keys ${await keys()}`);
    await signIn(s, `whole-${size}@example.org`); await page.goto(`${here.url}/plans`); await sleep(1300); await shot('prices-in');
    await press(/40/); await sleep(1000); say(`the first plan: ${await step()}`); await shot('first'); say(`a tick asked for a first plan? ${await page.locator('#till-sure').isVisible()}`);
    await page.locator('#till-go').click(); await page.waitForSelector('#pays', { timeout: 12000 }); await page.click('#pays');
    await page.waitForURL((u) => u.port === '8867', { timeout: 12000 }); await sleep(2500); await shot('paid'); say(`paid: plan ${await plan()} | ${await main(200)}`);
    await page.goto(`${here.url}/you`); await sleep(1500); await shot('account'); say(`account: ${await main(500)} || keys ${await keys()}`);
    await page.goto(`${here.url}/plans`); await sleep(1500); await shot('prices-paying'); say(`prices to somebody who pays: ${await main(300)} || keys ${await keys()}`);
    await press(/100/); await page.waitForFunction(() => !document.querySelector('#till-sure').disabled, null, { timeout: 12000 }).catch(() => say('the tick never could be ticked')); await sleep(400); say(`moving up: ${await step()}`); await shot('up');
    await page.locator('#till-go').click({ force: true }); await sleep(1800); await shot('no-tick'); say(`Pay with no tick: plan ${await plan()} | ${await page.evaluate(() => [...document.querySelectorAll('[role=status],[role=alert],#till-says')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean).join(' / ').slice(0, 160))}`);
    await page.locator('#till-sure').check({ force: true }); await sleep(400); await shot('ticked');
    await page.locator('#till-go').click(); await sleep(4000); await shot('moved'); say(`with the tick: plan ${await plan()} | ${await main(260)}`);
    await page.goto(`${here.url}/you`); await sleep(1500); await shot('account-big'); say(`account: ${await main(420)}`);
    await page.locator('#till-stop').scrollIntoViewIfNeeded(); await page.locator('#till-stop').click(); await sleep(2500); await shot('stopped-paying'); say(`Stop paying: plan ${await plan()} | ${await page.evaluate(() => (document.querySelector('#till-stop-line') ?? document.querySelector('#till-stop').closest('li')).innerText.replace(/\s+/g, ' '))} | keys ${await keys()}`);
    await page.locator('#till-keep').click(); await sleep(2500); await shot('starts-again'); say(`Start paying again: plan ${await plan()} | ${await page.evaluate(() => (document.querySelector('#till-stop-line') ?? document.querySelector('#till-stop').closest('li')).innerText.replace(/\s+/g, ' '))}`);
    await page.reload(); await sleep(1300); say(`loaded again: ${await main(260)}`);
  } catch (e) { say(`STOPPED ${e.message.slice(0, 300).replace(/\n/g, ' ')}`); await shot('stopped').catch(() => {}); }
  await context.close();
}));
await closeAll(); await here.stop(); process.exit(0);
