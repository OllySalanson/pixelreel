// The same thumb down a film's page, on main's site and on theirs, turn about, on a phone 4 and 10 times slower than this machine. How long does the page stand still as the posters come near?
import { execFileSync } from 'node:child_process';
process.env.KIT_BRAKE_MS = '600000'; process.env.STAND_FILE = 'real-life/stand-now.mjs'; const { chromium, PHONE, sleep, stand } = await import('./kit.mjs'); const say = (w) => console.log(`[posters] ${w}`), here = process.cwd();
const sh = (cmd, ms = 60000) => { try { return execFileSync('bash', ['-c', cmd], { timeout: ms, maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); } catch (e) { return `FAILED ${String(e.stderr ?? e.message).slice(0, 300)}`; } };
say(sh(`mkdir -p /tmp/old && git fetch -q --depth 60 origin main && git archive FETCH_HEAD | tar x -C /tmp/old && ln -s "$PWD/node_modules" /tmp/old/node_modules && rm -rf /tmp/old/real-life && cp -r real-life /tmp/old/real-life && cd /tmp/old && grep -c 'span, step = 100' site/js/shots.js`, 120000).replace(/\n/g, ' '));
process.chdir('/tmp/old'); const main = await stand(8801, {}); process.chdir(here); const theirs = await stand(8800, {});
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
const b = await chromium.launch({ headless: true });
for (const path of ['/watch/offside-rule', '/', '/how']) for (const rate of [4, 10]) for (const turn of [1, 2]) for (const [who, at] of (turn === 1 ? [['MAIN', main], ['THEIRS', theirs]] : [['THEIRS', theirs], ['MAIN', main]])) {
  const c = await b.newContext({ ...PHONE, serviceWorkers: 'block' }); await setup(c); const p = await c.newPage(), d = await c.newCDPSession(p); await p.goto(at.url + path, { waitUntil: 'load' }); await sleep(3000); await d.send('Emulation.setCPUThrottlingRate', { rate }); await sleep(600);
  await p.evaluate(() => { window.__long = []; window.__gaps = []; window.__n = 0; window.__on = true; }); const t = Date.now(); await drag(d, -430, 14); await sleep(2500);
  const v = await p.evaluate(() => { window.__on = false; return { y: Math.round(scrollY), long: window.__long, gaps: window.__gaps, n: window.__n, plays: [...document.querySelectorAll('canvas')].filter((e) => e.checkVisibility()).length }; }); const mine = v.long.filter((x) => x.by.some((y) => /shots/.test(y))).sort((a, b2) => b2.ms - a.ms);
  say(`${path} ${rate} times slower, ${who}, turn ${turn}: the longest still ${Math.max(0, ...v.gaps.map((x) => x[1]))} ms; ${v.gaps.filter((x) => x[1] > 50).length} over 50 ms; by shots.js: ${mine.slice(0, 3).map((x) => `${x.ms} at ${x.y}`).join(', ') || 'none'}; ${v.n} pictures in ${((Date.now() - t) / 1000).toFixed(0)} s, to ${v.y}, ${v.plays} canvases`); await c.close(); }
say('== done'); await b.close(); await main.stop(); await theirs.stop(); process.exit(0);
