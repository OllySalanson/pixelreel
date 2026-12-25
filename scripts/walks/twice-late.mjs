// Enter pressed twice, a finger pressed twice, on what costs money or cannot be had back: Stop paying, Start paying again, and Yes, close it. What stands afterwards is what the first press asked for. Laptop and phone, on the stand.
import { AS_LIVE, browserOf, closeAll, signIn, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3], P = 8990; mkdirSync(out, { recursive: true });
const here = await stand(P, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }), browser = await browserOf();
const SIZES = { phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } };
await Promise.all(Object.entries(SIZES).flatMap(([size, look]) => [[600, 0], [1200, 1000], [1500, 1000], [2200, 2000]].map(async ([gap, slow]) => { const who = `${size}, ${gap} ms apart, answered after ${slow} ms`; try {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), s = { page, context, url: here.url }; page.setDefaultTimeout(20000);
  if (slow) await page.route(/\/account\/(?!plans)/, async (r) => { if (r.request().method() === 'POST') await sleep(slow); await r.continue().catch(() => {}); });
  const plan = () => page.evaluate(async () => (await (await fetch('/account/plans', { cache: 'no-store' })).json()).pay?.state ?? 'none'), twice = async (key) => { await page.locator(key).focus(); await page.keyboard.press('Enter'); await sleep(gap); await page.keyboard.press('Enter'); await sleep(5500); };
  await signIn(s, `late-${size}-${gap}-${slow}@example.org`); await page.goto(`${here.url}/plans`); await sleep(1300); await page.locator('main button:visible, main a.btn:visible').filter({ hasText: /40/ }).first().click(); await sleep(900); await page.locator('#till-go').click(); await page.waitForSelector('#pays'); await page.click('#pays'); await page.waitForURL((u) => u.port === String(P)); await sleep(1500);
  await page.goto(`${here.url}/you`); await sleep(1500); const before = await plan(); await twice('#till-stop'); const stopped = await plan(); await page.screenshot({ path: `${out}/${size}-${gap}-stopped.png` });
  console.log(`TWICE ${before === 'on' && stopped === 'ends' ? 'right' : 'WRONG'} ${who}, Enter twice on Stop paying: ${before}, then ${stopped}`);
  if (stopped !== 'ends') { await page.locator('#till-stop').click(); await sleep(2500); } await twice('#till-keep'); const again = await plan(); console.log(`TWICE ${again === 'on' ? 'right' : 'WRONG'} ${who}, Enter twice on Start paying again: ${again}`); await context.close();
} catch (e) { console.log(`TWICE WRONG stopped ${who}: ${e.message.split('\n')[0]}`); } })));
await closeAll(); await here.stop(); process.exit(0);
