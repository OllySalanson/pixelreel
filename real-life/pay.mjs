// Somebody pays, and the connection dies on the very press.
import { AS_LIVE, finish, line, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, AS_LIVE);
const wire = (n) => line(9100 + n);
const plans = async (s) => {
  await s.step('Signs in', () => signIn(s, `${s.dir.split('/').pop()}@example.org`));
  await s.step('Prices', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); });
  await s.step('Chooses the first plan', async () => { await s.page.locator('[data-choose]').first().click(); await s.page.locator('#till-go').waitFor({ timeout: 8000 }); await sleep(400); });
};
const paid = (s) => s.page.evaluate(async () => (await (await fetch('/account/plans')).json()).pay ?? 'pays for nothing');
await together(
  // our own Pay press: it arrives, its answer never does
  async () => {
    const l = await wire(0);
    await story('pay-press-lost', { who: 'Marta, paying on a phone in a lift', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
      await plans(s);
      l.onAsk((row) => { if (row.path === '/account/plan/start') l.half(); });
      await s.step('Presses Pay as the lift doors shut', () => s.page.locator('#till-go').click());
      await s.step('Twelve seconds in the lift', async () => { await sleep(12000); return `${await s.page.locator('#till-says').innerText()} | Pay is ${await s.page.locator('#till-go').isDisabled() ? 'off' : 'on'}`; });
      l.onAsk(null);
      await s.step('Out of the lift, on the wifi', async () => { l.network(); await sleep(2000); return `${await s.page.locator('#till-says').innerText()} | Pay is ${await s.page.locator('#till-go').isDisabled() ? 'off' : 'on'}`; });
      await s.step('Presses Pay again', async () => { await s.page.locator('#till-go').click(); await s.page.waitForURL(/8802/, { timeout: 10000 }); return s.page.title(); });
      await s.step('Pays', async () => { await s.page.click('#pays'); await s.page.waitForURL((u) => u.port === '8800', { timeout: 10000 }); await sleep(2500); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 260); });
      const now = await s.step('What the account says', () => paid(s), { shot: false });
      s.end(now?.name ? 'fine' : 'lost', JSON.stringify(now));
    });
    await l.stop();
  },
  // paid on Stripe's page, and the way back never loads
  async () => {
    const l = await wire(1);
    await story('paid-way-back-lost', { who: 'Marta again: the card is taken, and the page back never opens', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
      await plans(s);
      await s.step('To the page to pay on', async () => { await s.page.locator('#till-go').click(); await s.page.waitForURL(/8802/, { timeout: 10000 }); });
      l.onAsk((row) => { if (row.path.startsWith('/account/plan/back')) l.hole(); });
      await s.step('Pays, and the signal dies on the press', async () => { await s.page.click('#pays', { noWaitAfter: true }); await sleep(11000); return `${s.page.url().replace(/sess\w+|cs_\w+/, '...')} ${await s.page.title()}`; });
      l.onAsk(null);
      await s.step('Back on another network: what the page does by itself', async () => { l.network(); await sleep(4000); return `${s.page.url().slice(0, 60)} ${await s.page.title()}`; });
      await s.step('Opens the site afresh, wondering if it went through', async () => { await s.page.goto(here.url); await sleep(2500); return (await s.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
      await s.step('Looks at the account', async () => { await s.page.goto(`${here.url}/you`); await sleep(2500); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 400); });
      const now = await s.step('What the account says', () => paid(s), { shot: false });
      s.end(now?.name ? 'fine' : 'lost', JSON.stringify(now));
    });
    await l.stop();
  },
  // paid, then Back pressed twice, and Pay again
  async () => {
    await story('paid-then-back', { who: 'Ken, who presses Back to be sure it went through, then Pay again', out, url: here.url }, async (s) => {
      await plans(s);
      await s.step('To the page to pay on', async () => { await s.page.locator('#till-go').click(); await s.page.waitForURL(/8802/, { timeout: 10000 }); });
      await s.step('Pays', async () => { await s.page.click('#pays'); await s.page.waitForURL((u) => u.port === '8800', { timeout: 10000 }); await sleep(2000); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 200); });
      for (const n of [1, 2]) await s.step(`Presses Back, ${n}`, async () => { await s.page.goBack({ waitUntil: 'load' }).catch(() => {}); await sleep(2000); return `${s.page.url().slice(0, 50)} | ${(await s.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 160)}`; });
      await s.step('Finds Pay again, and presses it', async () => {
        if (!s.page.url().includes('/plans')) await s.page.goto(`${here.url}/plans`);
        await sleep(1500);
        const pay = s.page.locator('#till-go');
        if (await pay.isVisible()) await pay.click(); else { const c = s.page.locator('[data-choose]:visible').first(); if (await c.count()) { await c.click(); await sleep(600); if (await pay.isVisible()) { await pay.click(); } } else return 'nothing to press'; }
        await sleep(3000);
        return `${s.page.url().slice(0, 60)} | ${(await s.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300)}`;
      });
      const now = await s.step('What the account says', async () => { await s.page.goto(`${here.url}/you`); await sleep(800); return paid(s); });
      s.end(now?.name ? 'fine' : 'lost', JSON.stringify(now));
    });
  }
);
await finish(out);
await here.stop();
process.exit(0);
