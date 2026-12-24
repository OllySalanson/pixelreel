// One laptop, two people who each pay. Tom leaves a page of his account open. In another tab he signs out and Anna signs in. Later Tom comes back to his old tab, which he never
// loaded again, and presses Stop paying, or Close account, or Pay. Whose plan is stopped, whose account is closed, who pays? With the old tab awake, and asleep as browsers put them.
import { AS_LIVE, browserOf, finish, LAPTOP, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const text = (page, n = 230) => page.evaluate((most) => `${location.pathname}${location.hash} | ${(document.querySelector('dialog[open]') ?? document.querySelector('main')).innerText.replace(/\s+/g, ' ').slice(0, most)}`, n);
const state = (page) => page.evaluate(async () => { const a = await (await fetch('/account', { cache: 'no-store' })).json(); return a.signedIn ? `${a.email}: ${a.left} left, ${JSON.stringify(a.pay ?? a.plan ?? null).slice(0, 170)}` : 'signed out'; });
const buy = async (page, which) => { await page.goto(`${here.url}/plans`); await sleep(1300); await page.locator(`button:has-text("Choose ${which}")`).click({ timeout: 6000 }); await sleep(700); await page.locator('#till-go').click({ timeout: 6000 }); await page.waitForSelector('#pays', { timeout: 12000 }); await page.click('#pays'); await page.waitForURL((u) => u.port === '8800', { timeout: 12000 }); await sleep(2000); };
const fresh = async (email) => { const c = await (await browserOf()).newContext({ ...LAPTOP, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await c.newPage(); page.setDefaultTimeout(9000); await signIn({ page, context: c, url: here.url }, email); await sleep(1200); return page; };
const press = async (page, words) => { const k = page.locator('main button:visible, dialog[open] button:visible').filter({ hasText: words }).first(); await k.click({ timeout: 4000 }); await sleep(1600); };
const tale = (name, asleep, does, { act }) => () => story(`${name}${asleep ? '-asleep' : ''}`, { who: `Tom comes back to his old tab and ${does}`, out, url: here.url, device: LAPTOP, film: name === 'closes' && asleep }, async (s) => {
  const tom = `tom.${name}${asleep ? '.z' : ''}@example.org`, anna = `anna.${name}${asleep ? '.z' : ''}@example.org`; s.page.setDefaultTimeout(9000);
  await s.step('Anna pays for Big, on her own computer', async () => { const p = await fresh(anna); await buy(p, 'Big'); const at = await state(p); await p.context().close(); return at; }, { shot: false });
  await s.step('Tom signs in on the laptop', async () => { await signIn(s, tom); await sleep(800); if (name !== 'pays') await buy(s.page, 'Small'); return state(s.page); });
  await s.step('and leaves this page open', async () => { await s.page.goto(`${here.url}/${name === 'pays' ? 'plans' : 'you'}`); await sleep(1500); if (name === 'pays') { await s.page.locator('button:has-text("Choose Small")').click(); await sleep(600); } return text(s.page); });
  const wake = asleep ? await s.pocket() : null;
  const two = await s.context.newPage(); two.setDefaultTimeout(9000);
  await s.step('In another tab he signs out, and Anna signs in', async () => { await two.goto(`${here.url}/you`); await sleep(1500); await press(two, /^Sign out/); await sleep(1500); await signIn({ page: two, context: s.context, url: here.url }, anna); await sleep(2000); return state(two); }, { on: two });
  await s.page.bringToFront(); await wake?.(); await sleep(1500);
  await s.step('Tom\'s old tab, looked at again', () => text(s.page));
  await s.step(`He ${does}`, async () => { await act(s.page); return text(s.page, 330); });
  await s.step('Whose was it? Anna\'s, looked at afresh', async () => { const p = await fresh(anna); const at = await state(p); await p.goto(`${here.url}/you`); await sleep(1500); const t = await text(p, 150); await p.context().close(); return `${at} | ${t}`; }, { shot: false });
  await s.step('Tom\'s, looked at afresh', async () => { const p = await fresh(tom); const at = await state(p); await p.goto(`${here.url}/you`); await sleep(1500); const t = await text(p, 150); await p.context().close(); return `${at} | ${t}`; }, { shot: false });
  s.end('look', 'whose it was');
});
const stops = { act: async (p) => { await press(p, /^Stop paying/); if (await p.locator('main button:visible, dialog[open] button:visible').filter({ hasText: /^(Yes|Stop)/ }).count()) await press(p, /^(Yes|Stop)/); } }, closes = { act: async (p) => { await press(p, /^Close account/); await press(p, /^Yes/); } };
const pays = { act: async (p) => { await p.locator('#till-go').click({ timeout: 5000 }); await sleep(3500); if (await p.locator('#pays').count()) { console.log(`[pays] Stripe's page: ${(await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)))}`); await p.click('#pays'); await sleep(4000); } } };
await together(tale('stops', false, 'presses Stop paying', stops), tale('stops', true, 'presses Stop paying', stops), tale('closes', false, 'presses Close account', closes), tale('closes', true, 'presses Close account', closes), tale('pays', false, 'presses Pay', pays), tale('pays', true, 'presses Pay', pays));
await finish(out); await here.stop(); process.exit(0);
