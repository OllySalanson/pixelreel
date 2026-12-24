// Life goes on around it: a plan taken on holiday, two addresses, a page left open all night, a small data allowance, a lid shut mid-reel, a finger under the words.
import { ask, AS_LIVE, finish, LAPTOP, line, madeReel, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', PIXELREEL_FLOW_READY: '30' });
const text = async (s, q = 'main') => (await s.page.locator(q).first().innerText({ timeout: 5000 }).catch((e) => e.message)).replace(/\s+/g, ' ').slice(0, 420);
const buy = async (s) => { await s.page.goto(`${here.url}/plans`); await sleep(1200); await s.page.locator('[data-choose]').first().click(); await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 10000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 10000 }); await sleep(2000); return text(s); };
const mb = (n) => `${(n / 1e6).toFixed(2)} MB`;
/** Every byte a page is sent, as the network has them. */
const bytes = async (s) => { let n = 0; const by = {}; const c = await s.context.newCDPSession(s.page); await c.send('Network.enable'); const kinds = new Map(); c.on('Network.responseReceived', (e) => kinds.set(e.requestId, new URL(e.response.url).pathname.replace(/[A-Za-z0-9_-]{22}/, '<id>').replace(/\/v\/[^/]+/, ''))); c.on('Network.loadingFinished', (e) => { n += e.encodedDataLength; const k = kinds.get(e.requestId) ?? '?'; by[k] = (by[k] ?? 0) + e.encodedDataLength; }); return { sofar: () => n, most: () => Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)} KB`).join(', ') }; };
const made = await madeReel(here.url);
await together(
  async () => {
    const mail = 'holiday@example.org', home = { timezoneId: 'Europe/London' };
    await story('bought-at-home', { who: 'Gwen buys a month at home in Cardiff', out, url: here.url, film: false, context: home }, async (s) => { await s.step('Signs in and pays', async () => { await signIn(s, mail); await sleep(800); return buy(s); }); s.end('fine', 'paid'); });
    await story('on-holiday', { who: 'Gwen, a week later in Spain, on the hotel\'s computer', out, url: here.url, device: LAPTOP, film: false, context: { timezoneId: 'Europe/Madrid' } }, async (s) => {
      await s.step('Opens the front page', async () => { await s.page.goto(here.url); await sleep(1500); return text(s, 'header'); });
      await s.step('Signs in', async () => { await signIn(s, mail); await sleep(1500); return text(s); });
      await s.step('Her account', async () => { await s.page.goto(`${here.url}/you`); await sleep(2000); return text(s); });
      await s.step('Prices', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); return text(s); });
      const stop = await s.step('Stops paying, from Spain', async () => { await s.page.goto(`${here.url}/you`); await sleep(2000); const k = s.page.locator('button:has-text("Stop paying")'); if (!(await k.isVisible())) return 'NO WAY TO STOP'; await k.click(); await sleep(1500); const yes = s.page.locator('main button:visible').filter({ hasText: /yes|stop/i }).first(); const w = await yes.innerText().catch(() => ''); await yes.click().catch(() => {}); await sleep(2000); return `${w}: ${await text(s)}`; });
      s.end(/stopped/i.test(stop) ? 'fine' : 'annoying', stop.slice(0, 200));
    });
    await story('brit-in-spain-buying', { who: 'Colin from Leeds, in Spain for the winter, wants to pay', out, url: here.url, device: LAPTOP, film: false, context: { timezoneId: 'Europe/Madrid' } }, async (s) => {
      await s.step('Prices', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); return text(s); });
      await s.step('Signs in, and looks again', async () => { await signIn(s, 'colin@example.org'); await s.page.goto(`${here.url}/plans`); await sleep(1500); return text(s); });
      s.end('look', 'what somebody from here is told abroad');
    });
  },
  async () => {
    const l = await line(9104);
    await story('hundred-megabytes', { who: 'Precious, with 100 MB left until Friday', out, url: here.url, film: false, context: { proxy: l.proxy } }, async (s) => {
      let was = 0; const since = () => { const rows = l.seen.slice(was); was = l.seen.length; const by = {}; let n = 0; for (const r of rows) { n += r.bytes ?? 0; const k = r.path.replace(/[A-Za-z0-9_-]{22}/, '<id>').replace(/\/v\/[^/]+/, '').replace(/[0-9a-f]{16}/, '<clip>'); by[k] = (by[k] ?? 0) + (r.bytes ?? 0); } return `${mb(n)} in ${rows.length} asks: ${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)} KB`).join(', ')}`; };
      await s.step('Opens the front page', async () => { await s.page.goto(here.url); await sleep(5000); return since(); });
      await s.step('Reads down to its foot', async () => { for (let i = 0; i < 12; i++) { await s.page.evaluate(() => scrollBy(0, 700)); await sleep(250); } await sleep(1500); return since(); });
      await s.step('Watches a reel a friend sent, to its end', async () => { await s.page.goto(made.url); await sleep(1000); await s.page.locator('#watch .reel-big').click(); await sleep(32000); return since(); });
      await s.step('Opens the front page again the next day', async () => { await s.page.goto(here.url); await sleep(3000); return since(); });
      s.end('look', 'what a visit costs her');
    });
    await l.stop();
  }
);
await finish(out); await here.stop(); process.exit(0);
