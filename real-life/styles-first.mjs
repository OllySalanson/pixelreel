// The page is drawn sooner, and its scripts come behind. Does anything move once it is seen? Is a press in those seconds lost? And does it still open with no internet?
process.env.STAND_FILE = 'real-life/stand-now.mjs'; process.env.KIT_BRAKE_MS = '520000';
const { AS_LIVE, finish, PHONE, sleep, stand, story, together } = await import('./kit.mjs');
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const watch = async (c) => c.addInitScript(() => {
  window.__v = { moved: [], first: 0 };
  const by = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch { /* not in this one */ } };
  by('paint', (e) => { if (/contentful/.test(e.name)) window.__v.first = Math.round(e.startTime); });
  by('layout-shift', (e) => { window.__v.moved.push([Math.round(e.startTime), Number(e.value.toFixed(4)), e.sources.slice(0, 3).map((s) => `${s.node?.localName ?? s.node?.parentElement?.localName ?? '?'}.${String(s.node?.className ?? '').slice(0, 26)} ${Math.round(s.previousRect.y)}>${Math.round(s.currentRect.y)} (${Math.round(s.previousRect.height)}>${Math.round(s.currentRect.height)})`).join(' + ')]); });
  addEventListener('DOMContentLoaded', () => { window.__v.woke = Math.round(performance.now()); });
});
const slow = async (s, kbit = 1600, lag = 150) => { const d = await s.context.newCDPSession(s.page); await d.send('Network.enable'); await d.send('Network.emulateNetworkConditions', { offline: false, latency: lag, downloadThroughput: kbit * 125, uploadThroughput: 90_000 }); await d.send('Emulation.setCPUThrottlingRate', { rate: 4 }); return d; };
const seen = (p) => p.evaluate(() => ({ ...window.__v, total: Number(window.__v.moved.reduce((n, x) => n + x[1], 0).toFixed(4)) }));
const moves = (path) => () => story(`moves${path.replace(/\W+/g, '-')}`, { who: `${path}, a slow phone`, out, url: here.url, device: PHONE, browser: 'chromium', film: false, setup: watch, context: { serviceWorkers: 'block' } }, async (s) => {
  await slow(s); const got = [];
  for (const go of [1, 2]) got.push(await s.step(`Opens it, ${go}`, async () => { await s.page.goto(here.url + path, { waitUntil: 'load', timeout: 60000 }); await sleep(5000); const v = await seen(s.page); return `first words ${v.first}, awake ${v.woke}; moved ${v.total}: ${v.moved.filter((x) => x[1] > 0.0005).map((x) => `${x[1]} at ${x[0]} ms, ${x[2]}`).join(' ; ') || 'nothing'}`; }, { limit: 75000 }));
  s.end(got.some((x) => Number(/moved ([\d.]+)/.exec(x)?.[1] ?? 0) > 0.01) ? 'annoying' : 'fine', got.join(' || '));
});
const playEarly = (path) => () => story(`play-early${path.replace(/\W+/g, '-')}`, { who: `Play, pressed at first sight on ${path}`, out, url: here.url, device: PHONE, browser: 'chromium', film: false, setup: watch, context: { serviceWorkers: 'block' } }, async (s) => {
  const p = s.page; await slow(s); const t0 = Date.now(); const got = await s.step('Presses Play as soon as it can be seen', async () => {
    await p.goto(here.url + path, { waitUntil: 'commit' }); const k = p.locator('main .reel button:visible').filter({ hasText: /^\s*Play/ }).first(); await k.waitFor({ timeout: 30000 }); const t = Date.now() - t0; await k.tap({ timeout: 8000, noWaitAfter: true }).catch((e) => e.message.slice(0, 80)); const pressed = Date.now() - t0;
    await sleep(200); const said = await k.innerText().catch(() => 'gone'); const ok = await p.waitForFunction(() => document.querySelector('main .reel')?.classList.contains('is-playing'), null, { timeout: 30000 }).then(() => Date.now() - t0, () => null); return `seen ${t} ms, pressed ${pressed}; the key said "${said.replace(/\s+/g, ' ').slice(0, 40)}"; ${ok ? `plays at ${ok}` : 'NEVER PLAYS'}`; }, { limit: 75000 });
  s.end(/NEVER/.test(got) ? 'lost' : 'fine', got);
});
const offline = () => story('no-internet', { who: 'It was opened yesterday. Today, on the plane, with no internet', out, url: here.url, device: PHONE, browser: 'chromium', film: false }, async (s) => {
  const p = s.page, got = []; const broke = []; p.on('requestfailed', (r) => { if (/\.js/.test(r.url())) broke.push(r.url().split('/').pop()); });
  await s.step('Opens three pages, at home', async () => { for (const x of ['/', '/watch/offside-rule', '/how']) { await p.goto(here.url + x, { waitUntil: 'load' }); await sleep(4500); } return p.evaluate(async () => `${Boolean(navigator.serviceWorker.controller)}; kept ${(await Promise.all((await caches.keys()).map(async (k) => `${k} ${(await (await caches.open(k)).keys()).length}`))).join(', ')}`); }, { limit: 60000 });
  await s.context.setOffline(true); broke.length = 0;
  for (const x of ['/', '/how', '/watch/offside-rule']) got.push(await s.step(`On the plane: ${x}`, async () => { broke.length = 0; await p.goto(here.url + x, { waitUntil: 'load', timeout: 20000 }).catch((e) => e.message); await sleep(3000); const t = await p.evaluate(() => document.querySelector('h1')?.innerText.slice(0, 40)); let plays = ''; if (/watch/.test(x)) { await p.locator('main .reel button:visible').filter({ hasText: /^\s*Play/ }).first().tap().catch((e) => { plays = e.message.slice(0, 60); }); await sleep(2500); plays += await p.evaluate(() => (document.querySelector('main .reel')?.classList.contains('is-playing') ? 'it plays' : 'IT DOES NOT PLAY')); } else { await p.locator('.foot button:visible, footer button:visible').first().tap().catch((e) => { plays = e.message.slice(0, 60); }); await sleep(900); plays += await p.evaluate(() => (document.querySelector('dialog[open]') ? 'its keys work' : 'ITS KEYS DO NOTHING')); } return `"${t}"; ${plays}; scripts that did not come: ${[...new Set(broke)].slice(0, 6).join(', ') || 'none'}`; }, { limit: 45000 }));
  s.end(/DOES NOT|DO NOTHING/.test(got.join()) ? 'lost' : 'fine', got.join(' || '));
});
const PAGES = ['/', '/how', '/plans', '/bank', '/privacy', '/claude', '/yours', '/app', '/watch/offside-rule', '/watch/pension-letter', '/press', '/credits'];
await together(offline, playEarly('/watch/offside-rule'), playEarly('/watch/pension-letter')); for (let i = 0; i < PAGES.length; i += 3) await together(...PAGES.slice(i, i + 3).map(moves));
await finish(out); await here.stop(); process.exit(0);
