// An email that did not come is sent again from where its number is typed, and the newest number signs in; and a bank that asks every month: the account page says so, its key leads to the bank's page, and a yes there pays. Phone and laptop, on the stand.
import { AS_LIVE, browserOf, closeAll, signIn, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3], P = 8940; mkdirSync(out, { recursive: true });
const here = await stand(P, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }), browser = await browserOf();
const SIZES = { phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, small: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } }, where = { locale: 'en-GB', timezoneId: 'Europe/London' };
const letters = (to) => here.log.map((l, i) => (l.includes(`the sign-in email to ${to}`) ? here.log.slice(i, i + 12).join('\n').match(/\b\d{6}\b/)?.[0] : null)).filter(Boolean), said = (ok, what) => console.log(`EIGHT ${ok ? 'right' : 'WRONG'} ${what}`);
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - Math.min(innerWidth, screen.width));
const again = async (size) => {
  const page = await (await browser.newContext({ ...SIZES[size], ...where })).newPage(), to = `again-${size}@pixelreel.pro`; page.setDefaultTimeout(12000);
  await page.goto(`${here.url}/you`); await sleep(1500); await page.getByText('Join or sign in').first().click(); await sleep(800); await page.fill('#account-address', to); await page.locator('#account-email button[type=submit]').click();
  await page.locator('#account-digits').waitFor(); await sleep(600); await page.screenshot({ path: `${out}/number-${size}.png` }); const first = letters(to).length, key = await page.locator('#account-again').innerText();
  await page.locator('#account-again').click(); await sleep(900); const soon = (await page.locator('#account-says').innerText()).replace(/\s+/g, ' '), tooSoon = letters(to).length; await sleep(61000);   // one a minute: pressed at once it says so and sends nothing
  await page.locator('#account-again').click(); let words = ''; for (let i = 0; i < 48 && letters(to).length < 2; i++) await sleep(250); await sleep(700); words = (await page.locator('#account-says').innerText()).replace(/\s+/g, ' '); await page.screenshot({ path: `${out}/again-${size}.png` });
  const two = letters(to); await page.fill('#account-digits', two.at(-1) ?? '000000'); await sleep(400); const seen = await page.locator('#account-number button[type=submit]').evaluate((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }); await page.locator('#account-number button[type=submit]').click(); await sleep(2500);
  const me = await page.evaluate(async () => (await fetch('/account')).json().catch(() => ({}))); said(first === 1 && tooSoon === 1 && two.length === 2 && /again/.test(words) && seen && Boolean(me.signedIn ?? me.account ?? me.email) && await wide(page) <= 0, `${size}: pressed at once "${soon}" (${tooSoon} sent), a minute on "${key}" sent ${two.length - first} more, "${words}"; Sign in in sight ${seen}; the newest number signs in: ${Boolean(me.signedIn ?? me.account ?? me.email)}`);
};
const bank = async (size) => {
  const context = await browser.newContext({ ...SIZES[size], ...where }), page = await context.newPage(), s = { page, context, url: here.url }; page.setDefaultTimeout(15000);
  await signIn(s, `bank-${size}@example.org`); await page.goto(`${here.url}/plans`); await sleep(1300); await page.locator('main button:visible, main a.btn:visible').filter({ hasText: /40/ }).first().click(); await sleep(900); await page.locator('#till-go').click(); await page.waitForSelector('#pays, #always'); const ways = await page.evaluate(() => [...document.querySelectorAll('a[id]')].map((a) => a.id)); await page.click('#pays');
  await page.waitForURL((u) => u.port === String(P), { timeout: 15000 }); await sleep(1500); await page.goto(`${here.url}/you`); await sleep(1500); await page.locator('#till-card').click(); await page.waitForSelector('#always'); await page.click('#always'); await page.waitForURL((u) => u.port === String(P)); await sleep(1200);   // their card is changed to one whose bank asks every month
  return { page, size, ways };
};
const late = async ({ page, size, ways }) => {
  await page.goto(`${here.url}/you`); await sleep(1800); const read = () => page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 260)), before = await read(); await page.screenshot({ path: `${out}/asks-${size}.png` });
  const key = page.locator('main button:visible, main a.btn:visible').filter({ hasText: /bank|check|yes|confirm|pay/i }).filter({ hasNotText: /Stop paying/ }).first(), words = await key.innerText().catch(() => 'no key'); await key.click().catch(() => {}); await page.waitForSelector('#yes', { timeout: 15000 }).catch(() => {}); const at = new URL(page.url()).port, confirm = await page.locator('#yes').count();
  if (confirm) { await page.locator('#yes').click(); await sleep(2500); } await page.goto(`${here.url}/you`); await sleep(1800); const after = await read(); await page.screenshot({ path: `${out}/paid-${size}.png` });
  said(/Your bank wants to check it is you/.test(before) && !/did not pay/.test(before) && confirm === 1 && /left this month/.test(after) && !/bank wants/.test(after), `${size}: a month the bank asks about (${ways}): "${before}"; key "${words.replace(/\s+/g, ' ')}" leads to ${at}, a yes there ${confirm}; then "${after.slice(0, 120)}"`);
};
const all = await Promise.allSettled([again('phone'), again('laptop'), again('small'), bank('phone'), bank('laptop')]); all.filter((a) => a.reason).forEach((a) => console.log(`EIGHT WRONG stopped: ${a.reason.message.split('\n').slice(0, 2).join(' ')}`));
const paying = all.slice(3).map((a) => a.value).filter(Boolean); console.log(`EIGHT note the month ends: ${(await (await fetch(`http://localhost:${P + 2}/month`)).text()).replace(/<[^>]+>/g, ' ').trim().slice(0, 80)}`); await sleep(2500);
await Promise.all(paying.map((p) => late(p).catch((e) => console.log(`EIGHT WRONG stopped ${p.size}: ${e.message.split('\n')[0]}`))));
console.log(`EIGHT note letters about it: ${here.log.filter((l) => /bank wants|did not pay|Your bank/i.test(l)).slice(0, 4).join(' / ').slice(0, 400)}`); await closeAll(); await here.stop(); process.exit(0);
