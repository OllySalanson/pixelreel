// The answer lost on its way back, told again: a free account, and somebody who pays; and a page that never comes.
import { ask, AS_LIVE, finish, line, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, AS_LIVE);
const left = (s) => s.page.evaluate(async () => { const a = await (await fetch('/account', { cache: 'no-store' })).json(); return `${a.left} of ${a.most} left`; });
const shelf = async (s) => { await s.page.goto(`${here.url}/yours`); await sleep(2500); return s.page.evaluate(async () => ({ page: document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 200), account: (await (await fetch('/account/reels', { cache: 'no-store' })).json()) })).then((r) => ({ page: r.page, account: JSON.stringify(r.account).replace(/"key":"[^"]*"/g, '"key":"..."').slice(0, 400) })); };
const tale = (name, who, port, pays) => async () => {
  const l = await line(port);
  await story(name, { who, out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
    await s.step('Signs in', () => signIn(s, `${name}@example.org`));
    await sleep(1200);
    if (pays) await s.step('Buys a month', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1200); await s.page.locator('[data-choose]').first().click(); await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 10000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 10000 }); await sleep(2500); await s.page.goto(here.url); await sleep(1500); });
    const before = await s.step('How many there are', () => left(s));
    l.onAsk((row) => { if (row.method === 'POST' && row.path === '/try') l.half(); });
    const asked = Date.now();
    await s.step('Presses Make it. The ask gets out; the tunnel eats the answer', () => ask(s.page, 'My council tax letter says I owe 214 pounds by Friday and I do not know why'));
    await s.step('Eleven seconds of tunnel', async () => { await sleep(11000); return (await s.look()).says; });
    l.onAsk(null);
    await s.step('Out, on another network', async () => { l.network(); await sleep(2500); return (await s.look()).says; });
    const mid = await s.step('How many there are now, with nothing to show', () => left(s));
    await s.step('Does as the page says: tries again', async () => { await s.page.locator('#mynotes-make').click(); await s.page.waitForURL(/\/r\//, { timeout: 15000 }); await sleep(2000); return s.look(); });
    const after = await s.step('How many there are after one reel', () => left(s));
    await sleep(6000);
    const kept = await s.step('Your reels, on the page and in the account', () => shelf(s));
    s.end(Number(before.split(' ')[0]) - Number(after.split(' ')[0]) > 1 ? 'lost' : 'fine', `before: ${before}; in the tunnel: ${mid}; after one reel: ${after}; asked and answered: ${l.seen.filter((r) => r.method === 'POST' && r.path === '/try').map((r) => `${r.status} after ${r.answered - r.at} ms${r.lost ? ', never arrived' : ''}`).join(' | ')}; in the account: ${kept.account.split('"id"').length - 1} reels`);
  });
  await l.stop();
};
await together(
  tale('free-account-answer-lost', 'Tia, with a free account, on a train', 9101, false),
  tale('paying-answer-lost', 'Marcus, who pays by the month, in a lift', 9102, true),
  async () => {
    const l = await line(9103);
    await story('page-lost', { who: 'Tia: her reel is begun, and the tunnel comes as its page opens', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
      await s.step('Opens the front page', async () => { await s.page.goto(here.url); await sleep(2500); });
      l.onAsk((row) => { if (row.method === 'GET' && /^\/r\/[^/]+$/.test(row.path)) l.hole(); });
      await s.step('Asks', () => ask(s.page, 'My first morning at the cafe'));
      await s.step('Eleven seconds in the tunnel', () => sleep(11000));
      l.onAsk(null);
      await s.step('Out, on another network: she touches nothing', async () => { l.network(); await sleep(5000); });
      await s.step('What is there', () => s.page.locator('body').innerText({ timeout: 5000 }).then((t) => t.replace(/\s+/g, ' ').slice(0, 250)), { limit: 8000 });
      await s.step('Loads it again', async () => { await s.page.reload({ timeout: 15000 }).catch(() => {}); await sleep(3000); return s.look(); }, { limit: 25000 });
      await s.step('Opens the front page: is the reel in Your reels', async () => { await s.page.goto(here.url, { timeout: 15000 }); await sleep(2000); return s.look(); }, { limit: 25000 });
      const l2 = await s.look();
      s.end(l2.mine?.length ? 'fine' : 'lost', JSON.stringify(l2.mine));
    });
    await l.stop();
  }
);
await finish(out); process.exit(0);
