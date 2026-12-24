// One account, two people: Tom on the laptop, Anna on the phone, both signed in as the household. Both decide to pay on the same evening;
// one stops paying as the other takes the bigger plan; one closes the account while the other's reel is being made; one deletes the reel the other is watching.
import { ask, AS_LIVE, chromium, finish, LAPTOP, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PLAN_FREE: '9/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const says = (page) => page.evaluate(() => `${location.host}${location.pathname}${location.hash} | ${(document.querySelector('dialog[open]') ?? document.querySelector('main') ?? document.body).innerText.replace(/\s+/g, ' ').slice(0, 330)}`);
const plan = (page) => page.evaluate(async () => { const a = await (await fetch('/account', { cache: 'no-store' })).json(); return JSON.stringify({ signed: a.signed ?? a.email ?? Boolean(a.left !== undefined), left: a.left, most: a.most, plan: a.plan ?? a.paid ?? a.till }).slice(0, 260); });
const both = async (s, name) => { const phone = await (await (await chromium.launch()).newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' })).newPage(), anna = { ...s, page: phone }; await signIn(s, `${name}@example.org`); await signIn(anna, `${name}@example.org`); return phone; };
const choose = async (page, which) => { await page.goto(`${here.url}/plans`); await sleep(1300); await page.locator(`button:has-text("Choose ${which}")`).click({ timeout: 5000 }); await sleep(900); };
const toStripe = async (page) => { await page.locator('#till-go').click({ timeout: 5000 }); await page.waitForURL((u) => u.port === '8802', { timeout: 12000 }).catch(() => {}); return says(page); };
const pay = async (page) => { await page.locator('#pays, button').first().click({ timeout: 5000 }); await sleep(4000); return says(page); };
const buy = async (page, which) => { await choose(page, which); await toStripe(page); return pay(page); };
const charges = async () => (await (await fetch('http://localhost:8802/charges')).text().catch(() => 'cannot ask')).slice(0, 200);
const only = process.env.ONLY, tell = (...tales) => together(...tales.filter((t) => !only || String(t).includes(`'${only}`)));
await tell(
  () => story('both-pay', { who: 'Tom and Anna both press Choose Small in the same minute', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const anna = await both(s, 'both-pay');
    await s.step('Tom and Anna both choose Small', () => Promise.all([choose(s.page, 'Small'), choose(anna, 'Small')]).then(() => ''));
    await s.step('Tom goes to pay', () => toStripe(s.page));
    await s.step('Anna goes to pay', () => toStripe(anna));
    await s.step('Tom pays', () => pay(s.page));
    await s.step('Anna pays, not knowing', () => pay(anna));
    await s.step('Anna: her account', async () => { await anna.goto(`${here.url}/you`); await sleep(1500); return `${await says(anna)} ${await plan(anna)}`; });
    await s.step('What the card was asked for', charges);
    s.end('look', 'one plan or two');
  }),
  () => story('one-stops-one-grows', { who: 'Tom stops paying; Anna, on a page open since before, takes the bigger plan', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const anna = await both(s, 'stops-grows');
    await s.step('They pay for Small', () => buy(s.page, 'Small'));
    await s.step('Anna opens the prices', async () => { await anna.goto(`${here.url}/plans`); await sleep(1500); return says(anna); });
    await s.step('Tom stops paying', async () => { await s.page.goto(`${here.url}/you`); await sleep(1500); await s.page.locator('button:visible, a:visible').filter({ hasText: /Stop paying/ }).first().click(); await sleep(1200); const yes = s.page.locator('dialog[open] button:visible').filter({ hasText: /Stop/ }); if (await yes.count()) await yes.first().click(); await sleep(2000); return says(s.page); });
    await s.step('Anna takes a bigger one, on her old page', async () => { const b = anna.locator('button:visible').filter({ hasText: /^Choose/ }); if (!(await b.count())) return 'nothing to choose'; const which = await b.last().innerText(); await b.last().click(); await sleep(1500); const first = await says(anna); const go = anna.locator('#till-go:visible, button:visible:has-text("Pay £")').first(); const word = await go.innerText().catch(() => 'no Pay'); await go.click({ timeout: 4000 }).catch(() => {}); await sleep(4000); return `${which}: ${first.slice(0, 200)} => pressed "${word}" => ${await says(anna)}`; });
    await s.step('Tom looks again: is it stopped', async () => { await s.page.goto(`${here.url}/you`); await sleep(1500); return says(s.page); });
    s.end('look', 'who won, and was it said');
  }),
  () => story('closes-under-her', { who: 'Tom closes the account while Anna\'s reel is being made', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const anna = await both(s, 'closes');
    await s.step('Anna asks for one', async () => { await anna.goto(here.url); await sleep(900); await ask(anna, 'My sister\'s wedding speech'); await anna.waitForURL(/\/r\//, { timeout: 12000 }); await sleep(800); return says(anna); });
    await s.step('Tom closes the account', async () => { await s.page.goto(`${here.url}/you`); await sleep(1500); await s.page.locator('button:visible').filter({ hasText: /(Close|Delete).*account/ }).first().click(); await sleep(1000); const sure = await says(s.page); await s.page.locator('dialog[open] button:visible, main button:visible').filter({ hasText: /(Close|Delete|Yes)/ }).first().click(); await sleep(2500); return `${sure} => ${await says(s.page)}`; });
    await s.step('Anna, twelve seconds on', async () => { await sleep(9000); return says(anna); });
    await s.step('Anna opens Your reels, and her account', async () => { await anna.goto(`${here.url}/yours`); await sleep(1800); const y = await says(anna); await anna.goto(`${here.url}/you`); await sleep(1500); return `${y} || ${await says(anna)}`; });
    s.end('look', 'what is left to her');
  }),
  () => story('deletes-under-her', { who: 'Tom deletes the reel Anna is watching', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const phone = await (await (await chromium.launch()).newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' })).newPage(), anna = phone; await signIn({ ...s, page: phone }, 'deletes@example.org');
    let reel; await s.step('Anna makes one, and plays it', async () => { await anna.goto(here.url); await sleep(900); await ask(anna, 'My sister\'s wedding speech'); await anna.waitForURL(/\/r\//, { timeout: 12000 }); reel = anna.url(); await sleep(9000); await anna.locator('#watch .reel-big').click({ timeout: 5000 }).catch(() => {}); await sleep(3000); return says(anna); });
    await s.step('Tom signs in', () => signIn(s, 'deletes@example.org')); await s.step('Tom deletes it in Your reels', async () => { await s.page.goto(`${here.url}/yours`); await sleep(2500); await s.page.locator('main button:visible').filter({ hasText: /Delete/ }).or(s.page.locator('main button[aria-label^="Delete"]:visible')).first().click({ timeout: 6000 }); const list = await says(s.page); await sleep(800); const sure = s.page.locator('main button:visible, dialog[open] button:visible').filter({ hasText: /(Yes|Delete)/ }); await sure.first().click().catch(() => {}); await sleep(2000); return says(s.page); });
    await s.step('Anna, as it plays on', async () => { await sleep(12000); return anna.evaluate(() => `${document.querySelector('#watch .reel')?.className} ${document.querySelector('#watch .reel-time')?.innerText} "${document.querySelector('#watch .reel-words')?.innerText.slice(0, 120)}"`); });
    await s.step('Anna presses Send it', async () => { const b = anna.locator('button:visible').filter({ hasText: /Send it/ }).first(); if (!(await b.count())) return 'no Send it'; await b.click(); await sleep(2500); return says(anna); });
    s.end('look', 'what she is told');
  })
);
await finish(out); await here.stop(); process.exit(0);
