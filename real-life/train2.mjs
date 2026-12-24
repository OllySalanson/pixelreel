// The train again: signed in, as the reel's page opens, and in the middle of watching.
import { ask, AS_LIVE, finish, line, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, AS_LIVE);
const left = (s) => s.page.evaluate(async () => { const a = await (await fetch('/account', { cache: 'no-store' })).json(); return `${a.left} of ${a.most} left`; });
const tries = (l) => l.seen.filter((r) => r.method === 'POST' && r.path === '/try').map((r) => `${r.status ?? 'none'}`).join(', ');
const play = async (s) => { await s.until(() => { const r = document.querySelector('#watch .reel'); return r?.classList.contains('is-playing') || r?.classList.contains('big-shown'); }, null, 60000); const big = s.page.locator('#watch .reel-big'); if (await big.isVisible()) await big.click(); await s.until(() => document.querySelector('#watch .reel')?.classList.contains('is-playing'), null, 20000); };
const follow = (s) => s.page.evaluate(() => { const r = document.querySelector('#watch .reel'), t = document.querySelector('#watch .reel-time'); return `${r.classList.contains('is-playing') ? 'playing' : 'stopped'} at ${t?.innerText ?? '?'}: "${document.querySelector('#watch .reel-words p.on, #watch .reel-words p')?.innerText.replace(/\s+/g, ' ')}" sounds ${[...window.__playing].filter((a) => !a.paused).length}`; });
await together(
  async () => {
    const l = await line(9101);
    await story('signed-in-answer-lost', { who: 'Tia with a free account, three reels a month, in the same tunnel', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
      await s.step('Signs in', () => signIn(s, 'tia@example.org'));
      await sleep(1500);
      const before = await s.step('How many she has', () => left(s));
      l.onAsk((row) => { if (row.method === 'POST' && row.path === '/try') l.half(); });
      await s.step('Asks as the train goes into the tunnel', () => ask(s.page, 'My council tax letter says I owe 214 pounds by Friday and I do not know why'));
      await s.step('Eleven seconds of tunnel', async () => { await sleep(11000); return (await s.look()).says; });
      l.onAsk(null);
      await s.step('Out, on another network', async () => { l.network(); await sleep(2500); return (await s.look()).says; });
      const mid = await s.step('How many she has now, with no reel to show for it', () => left(s));
      await s.step('Presses Make it again', async () => { await s.page.locator('#mynotes-make').click(); await s.page.waitForURL(/\/r\//, { timeout: 15000 }); await sleep(2000); return s.look(); });
      const after = await s.step('How many she has after one reel', () => left(s));
      await s.step('Your reels', async () => { await s.page.goto(`${here.url}/yours`); await sleep(2500); return (await s.look()).mine; });
      s.end(/^1 /.test(after) ? 'lost' : 'fine', `before: ${before}; in the tunnel: ${mid}; after one reel: ${after}. Asked: ${tries(l)}`);
    });
    await l.stop();
  },
  async () => {
    const l = await line(9102);
    await story('page-lost', { who: 'Tia: the reel is begun, and the tunnel comes as its page opens', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
      await s.step('Opens the front page', () => s.page.goto(here.url).then(() => 'open'));
      await sleep(3000);
      l.onAsk((row) => { if (row.method === 'GET' && /^\/r\/[^/]+$/.test(row.path)) l.hole(); });
      await s.step('Asks', () => ask(s.page, 'My first morning at the cafe'));
      for (const t of [4, 11]) await s.step(`${t} seconds in the tunnel`, async () => { await sleep(t === 4 ? 4000 : 7000); return s.look(); });
      l.onAsk(null);
      await s.step('Out, on another network: she touches nothing', async () => { l.network(); await sleep(4000); return { ...(await s.look()), body: (await s.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 200) }; });
      const see = await s.look();
      if (see.path !== '/r/<id>' || !see.state) await s.step('Presses what there is to press', async () => { const again = s.page.getByRole('button', { name: /again|reload/i }).or(s.page.getByRole('link', { name: /again|reload/i })).first(); if (await again.isVisible().catch(() => false)) await again.click(); else await s.page.reload(); await sleep(3000); return s.look(); });
      const l2 = await s.look();
      s.end(l2.path === '/r/<id>' && l2.state ? 'fine' : l2.mine?.length ? 'annoying' : 'lost', JSON.stringify(l2).slice(0, 300));
    });
    await l.stop();
  },
  async () => {
    const l = await line(9103);
    await story('tunnel-while-watching', { who: 'Tia, watching a reel her friend sent, in and out of tunnels', out, url: here.url, context: { proxy: l.proxy } }, async (s) => {
      l.slow(160, 90_000);
      await s.step('Asks, on a slow line', async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); });
      await s.step('It plays', async () => { await play(s); await sleep(2500); return follow(s); });
      l.hole();
      for (const t of [3, 7, 11]) await s.step(`Tunnel, ${t} seconds`, async () => { await sleep(t === 3 ? 3000 : 4000); return follow(s); });
      await s.step('Out, on another network', async () => { l.network(); await sleep(1500); return follow(s); });
      for (const t of [4, 8, 14]) await s.step(`${t} seconds later`, async () => { await sleep(t === 4 ? 2500 : t === 8 ? 4000 : 6000); return follow(s); });
      const end = await follow(s);
      s.end(end.startsWith('playing') || /0:3|0:4/.test(end) ? 'fine' : 'annoying', end);
    });
    await l.stop();
  }
);
await finish(out); await here.stop(); process.exit(0);
