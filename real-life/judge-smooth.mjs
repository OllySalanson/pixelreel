// A judge slides a thumb down every page, and up again. Does it run like glass? Every frame that took too long is written down, with the script that held it.
// A phone's screen in Chrome with its processor four times slower, live, looked at only.
process.env.KIT_BRAKE_MS = '420000';
import { finish, PHONE, sleep, story, together } from './kit.mjs';
const out = process.argv[3], site = process.env.SITE ?? 'https://pixelreel.pro', RATE = Number(process.env.RATE ?? 4);
const setup = async (c) => {
  await c.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
  await c.addInitScript(() => {
    window.__long = []; window.__gaps = []; window.__on = false;
    try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (window.__on) window.__long.push({ y: Math.round(scrollY), ms: Math.round(e.duration), held: Math.round(e.blockingDuration), draw: Math.round(e.startTime + e.duration - (e.styleAndLayoutStart || e.startTime + e.duration)), by: e.scripts.map((s) => `${(s.sourceURL || '?').split('/').pop().slice(0, 22)}:${s.sourceFunctionName || s.invoker?.slice(0, 40)} ${Math.round(s.duration)}${s.forcedStyleAndLayoutDuration > 3 ? ` (measuring ${Math.round(s.forcedStyleAndLayoutDuration)})` : ''}`) }); })).observe({ type: 'long-animation-frame', buffered: false }); } catch { /* not in this one */ }
    let last = 0; const go = (t) => { if (window.__on && last && t - last > 34) window.__gaps.push([Math.round(scrollY), Math.round(t - last)]); if (window.__on) window.__n = (window.__n ?? 0) + 1; last = t; requestAnimationFrame(go); }; requestAnimationFrame(go);
  });
};
const drag = async (d, dy, times) => { for (let k = 0; k < times; k++) { let y = dy < 0 ? 620 : 180; await d.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y }] }); for (let i = 0; i < 24; i++) { y += dy / 24; await d.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y }] }); await sleep(12); } await d.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(260); } };
const one = (path) => () => story(`smooth${path.replace(/\W+/g, '-')}`, { who: path, out, url: site, device: PHONE, browser: 'chromium', film: false, setup, context: { serviceWorkers: 'block' } }, async (s) => {
  const p = s.page, d = await s.context.newCDPSession(p), got = []; await p.goto(site + path, { waitUntil: 'load' }); await sleep(3500); await d.send('Emulation.setCPUThrottlingRate', { rate: RATE }); await sleep(800);
  for (const [name, dy] of [['down', -430], ['up', 430]]) got.push(await s.step(`A thumb, ${name}`, async () => {
    const high = await p.evaluate(() => { window.__long = []; window.__gaps = []; window.__n = 0; window.__on = true; return document.documentElement.scrollHeight - innerHeight; }); const from = await p.evaluate(() => scrollY), t = Date.now(); await drag(d, dy, Math.min(16, Math.ceil(high / 430) + 1)); await sleep(500);
    const v = await p.evaluate(() => { window.__on = false; return { y: Math.round(scrollY), long: window.__long, gaps: window.__gaps, n: window.__n }; }), secs = (Date.now() - t) / 1000, worst = [...v.long].sort((a, b) => b.ms - a.ms).slice(0, 4);
    return `${Math.round(from)} to ${v.y}; ${v.n} frames in ${secs.toFixed(1)} s; ${v.gaps.length} late (over 34 ms), the worst ${Math.max(0, ...v.gaps.map((x) => x[1]))} ms at ${v.gaps.sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-'}; ${v.long.length} long: ${worst.map((x) => `${x.ms} ms at ${x.y} (drawing ${x.draw}) by ${x.by.slice(0, 3).join(', ') || 'no script'}`).join(' ; ')}`; }, { limit: 75000 }));
  const worst = Math.max(...got.map((x) => Number(/the worst (\d+)/.exec(x)?.[1] ?? 0))); s.end(worst > 120 ? 'annoying' : 'fine', got.join(' || '));
});
const PAGES = ['/', '/how', '/plans', '/bank', '/watch/offside-rule', '/claude', '/privacy', '/press', '/app'];
for (let i = 0; i < PAGES.length; i += 2) await together(...PAGES.slice(i, i + 2).map(one));
await finish(out); process.exit(0);
