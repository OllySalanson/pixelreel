// Stop paying, pressed on an account page left open where the visitor is signed in no more: what it says, and whether it stops once they are back in, as themselves and as somebody else.
import { AS_LIVE, browserOf, closeAll, signIn, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8871, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }), browser = await browserOf();
const SIZES = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } };
await Promise.all(Object.entries(SIZES).flatMap(([size, look]) => ['self', 'other', 'never', 'reload'].map(async (how) => {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), s = { page, context, url: here.url }, me = `late-${how}-${size}@example.org`;
  const say = (ok, w) => console.log(`LATE ${ok ? 'right' : 'WRONG'} ${size} ${how}: ${w}`), shot = (n) => page.screenshot({ path: `${out}/${size}-${how}-${n}.png` });
  page.on('pageerror', (e) => say(false, `thrown: ${e.message.slice(0, 200)}`));
  const plan = (p = page) => p.evaluate(async () => { const t = await (await fetch('/account/plans', { cache: 'no-store' })).json().catch(() => ({})); return t.pay?.state ?? 'none'; });
  const seen = () => page.evaluate(() => [...document.querySelectorAll('dialog[open], main')].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' || ').slice(0, 700));
  try {
    await page.goto(here.url); await signIn(s, me); await page.goto(`${here.url}/plans`); await sleep(1300); await page.locator('.plan button:visible, .seat [data-choose]:visible').first().click(); await sleep(800);
    await page.locator('#till-go').click(); await page.waitForSelector('#pays', { timeout: 12000 }); await page.click('#pays'); await page.waitForURL((u) => u.port === '8871', { timeout: 12000 }); await sleep(2500);
    await page.goto(`${here.url}/you`); await sleep(1800); const at = await plan(); if (at !== 'on') say(false, `not paying to begin with: ${at}`);
    await context.clearCookies(); await page.locator('#till-stop').scrollIntoViewIfNeeded(); await page.locator('#till-stop').click(); await sleep(2500); await shot('1-pressed');
    const told = await seen(); say(/You have not stopped paying yet\. Sign in, and it stops\./.test(told) && /Continue with Google/.test(told), `Stop paying pressed, signed out: "${told.slice(0, 260)}"`);
    if (how === 'never') { await page.keyboard.press('Escape'); await sleep(800); await shot('2-closed'); const t = await seen(); say(/not stopped paying yet/.test(t), `the way in closed: "${t.slice(0, 260)}"`); }
    if (how === 'reload') { await page.reload(); await sleep(1800); await shot('2-again'); const t = await seen(); say(/not stopped paying yet/.test(t), `the page loaded again: "${t.slice(0, 260)}"`); }
    const back = how === 'other' ? `somebody-else-${size}@example.org` : me;
    await signIn(s, back); await page.goto(`${here.url}/you`); await sleep(3500); await shot('3-back'); const now = await plan(), says = await seen();
    if (how === 'other') {
      say(now === 'none' && /another account, so nothing has stopped/.test(says), `in as somebody else: their plan ${now}: "${says.slice(0, 420)}"`);
      await context.clearCookies(); await signIn(s, me); const mine = await plan(); await page.goto(`${here.url}/you`); await sleep(3500); await shot('4-self'); say(mine === 'on' && await plan() === 'ends', `then as themselves: ${mine} before the account page, ${await plan()} on it: "${(await seen()).slice(0, 420)}"`);
    } else say(now === 'ends', `back in: ${now}: "${says.slice(0, 520)}"`);
    await page.locator('#till-keep').click(); await sleep(2500); await page.reload(); await sleep(2500); say(await plan() === 'on', `Start paying again, and the page loaded again: ${await plan()}`);
  } catch (e) { say(false, `STOPPED ${e.message.slice(0, 300).replace(/\n/g, ' ')}`); await shot('stopped').catch(() => {}); }
  await context.close();
})));
await closeAll(); await here.stop(); process.exit(0);
