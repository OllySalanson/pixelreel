// a reel's page while it is waited for: slow-walk.mjs <with> <with, slow> <without> <without, slow> <out>. What the service knows, and when its page heard it
import { chromium } from 'playwright';
const [near, slow, wasNear, wasSlow, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const SHAPES = { phone: [390, 844], laptop: [1366, 768] };
const stateOf = (play) => (play.state === 'recording' && play.playable ? 'playable' : play.state);
async function walk(name, site, shape, words, then = async () => {}) {
  const [width, height] = SHAPES[shape], mobile = width < 600, errors = [];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(); page.setDefaultTimeout(30000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  const heard = {}, asks = []; let pressed = 0, first = null;
  page.on('response', async (res) => {
    if (!/play\.json/.test(res.url())) return;
    const at = Date.now() - pressed; asks.push(at);
    try { const play = await res.json(); heard[stateOf(play)] ??= at; if (play.pictures?.things || play.pictures?.scenes) first ??= at; } catch { /* the page has moved on */ }
  });
  await page.goto(`${site}/`); await page.fill('#mynotes-box', words); await wait(400); pressed = Date.now(); await page.click('#mynotes-make');
  let id = null; for (let i = 0; i < 80 && !id; i++) { await wait(100); id = /\/r\/([^/?#]+)/.exec(page.url())?.[1] ?? null; }
  if (!id) throw new Error('no reel came');
  const knew = {}; let on = true;   // what the service itself says, asked four times a second from here
  const truth = (async () => { while (on) { try { const res = await fetch(`${site}/r/${id}/play.json`); knew[res.ok ? stateOf(await res.json()) : `answer ${res.status}`] ??= Date.now() - pressed; } catch { /* asked again */ } await wait(250); } })();
  const since = () => Date.now() - pressed, more = await then({ page, context, since, asks, heard, knew, id, site, name, shape }) ?? {};
  if (!more.over) { for (let i = 0; i < 1600 && !heard.ready && !heard.failed; i++) await wait(250); await wait(1500); }
  const looks = await page.evaluate(() => ({ kept: document.getElementById('watch-kept')?.hidden === false, at: location.pathname.replace(/\/r\/.*/, '/r/') + location.hash })).catch(() => null);
  await page.screenshot({ path: `${out}/${name}-${shape}.png` }); on = false; await truth;
  const late = Object.fromEntries(Object.keys(heard).filter((s) => knew[s] !== undefined).map((s) => [s, heard[s] - knew[s]]));
  const gaps = asks.slice(1).map((at, i) => [Math.round(asks[i] / 1000), at - asks[i]]), at = (from, to) => { const some = gaps.filter(([s]) => s >= from && s < to).map(([, g]) => g).sort((a, b) => a - b); return some.length ? some[some.length >> 1] : null; };
  console.log(`${name} ${shape}: ${JSON.stringify({ firstPictures: first, heard, knew, lateBy: late, asks: asks.length, between: { '0-60s': at(0, 60), '60-115s': at(60, 115), '130s on': at(130, 1e9) }, ...more, looks, errors })}`);
  await context.close();
}
const stopping = async ({ page, since, heard, knew, id, site }) => {
  while (since() < 135_000 && !heard.recording && !heard.playable) await wait(200);
  const shown = await page.locator('.reel-stop').isVisible(), was = Object.keys(heard).at(-1), pressedAt = since(); await page.locator('.reel-stop').click(); await page.waitForURL(/\/#make$/, { timeout: 20000 }); await wait(1200);
  const res = await fetch(`${site}/r/${id}/play.json`); return { over: true, stopShown: shown, state: was, stopAt: pressedAt, home: since(), box: await page.inputValue('#mynotes-box'), after: [res.status, (await res.json().catch(() => ({}))).state ?? null], knewLast: Object.keys(knew).at(-1) };
};
const cutOff = async ({ page, context, since, asks, name, shape }) => {
  while (since() < 12_000) await wait(100); await context.setOffline(true); const from = since(); await wait(150_000); await page.screenshot({ path: `${out}/${name}-while-off-${shape}.png` });
  const says = await page.evaluate(() => document.querySelector('[role=status], .watch-says, #watch-says')?.innerText ?? ''); await wait(35_000); await context.setOffline(false); const back = since();
  while (!asks.some((at) => at > back) && since() - back < 60_000) await wait(50); return { offFrom: from, backAt: back, heardAgainAfter: (asks.find((at) => at > back) ?? NaN) - back, says };
};
const run = (...given) => walk(...given).catch((err) => console.log(`${given[0]} ${given[2]} did not get there: ${err.message.split('\n')[0]}`));
// the ordinary ones by themselves first, in turn, with and without, so that neither has a busier computer
for (const turn of [1, 2, 3]) for (const [name, site] of turn % 2 ? [['now', near], ['before', wasNear]] : [['before', wasNear], ['now', near]]) await run(`${name}-${turn}`, site, turn === 2 ? 'laptop' : 'phone', `why is the sky blue ${turn}`);
await Promise.all([run('slow-now', slow, 'phone', 'why does a volcano erupt'), run('slow-before', wasSlow, 'phone', 'why does a volcano erupt'), run('stopped', slow, 'laptop', 'how do you make a cup of tea well'), run('cutoff', slow, 'phone', 'what is the offside rule for a beginner')]);
await browser.close();
