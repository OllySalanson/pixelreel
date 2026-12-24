// Where the time goes between a press and the picture, on a phone four times slower: the first Next, and the first film opened on the Claude page.
// sheet: 300 wide, 2 of them, /x-/
process.env.KIT_BRAKE_MS = '240000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
const { chromium, sleep, stand } = await import('./kit.mjs');
const say = (w) => console.log(`[prof] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const b = await chromium.launch();
const watch = () => { globalThis.took = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) globalThis.took.push(e.duration); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); };
const one = async (name, path, find) => {
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await c.newPage();
  p.setDefaultTimeout(9000);
  const cdp = await c.newCDPSession(p);
  await p.addInitScript(watch);
  await p.goto(here.url + path, { waitUntil: 'load' });
  await sleep(2500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const e = await find(p);
  await e.scrollIntoViewIfNeeded();
  await sleep(900);
  await p.evaluate(() => { globalThis.took = []; });
  const events = [];
  cdp.on('Tracing.dataCollected', ({ value }) => events.push(...value));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-v8.cpu_profiler', 'v8.execute', 'blink.user_timing'] } });
  await e.tap({ noWaitAfter: true });
  await sleep(1500);
  const end = new Promise((go) => cdp.once('Tracing.tracingComplete', go));
  await cdp.send('Tracing.end');
  await end;
  const took = await p.evaluate(() => Math.max(0, ...globalThis.took));
  const main = events.filter((x) => x.ph === 'X' && x.dur > 8000);
  const top = new Map();
  for (const x of main) { const d = x.args?.data ?? {}; const k = `${x.name}${d.functionName ? ` ${d.functionName}` : ''}${d.url ? ` ${d.url.split('/').pop()}:${d.lineNumber ?? ''}` : ''}`; const t = top.get(k) ?? { n: 0, ms: 0 }; t.n++; t.ms += x.dur / 1000; top.set(k, t); }
  // self time by function, from the profile the trace carries
  const nodes = new Map(), self = new Map();
  let at = 0;
  for (const x of events.filter((y) => y.name === 'ProfileChunk')) {
    const d = x.args.data;
    for (const n of d.cpuProfile?.nodes ?? []) nodes.set(n.id, n);
    (d.cpuProfile?.samples ?? []).forEach((id, i) => { const ms = (d.timeDeltas?.[i] ?? 0) / 1000; at += ms; self.set(id, (self.get(id) ?? 0) + ms); });
  }
  const kids = new Map();
  for (const [id, n] of nodes) if (n.parent) kids.set(n.parent, [...(kids.get(n.parent) ?? []), id]);
  const total = new Map();
  const sum = (id) => { let t = self.get(id) ?? 0; for (const k of kids.get(id) ?? []) t += sum(k); total.set(id, t); return t; };
  for (const [id, n] of nodes) if (!n.parent) sum(id);
  const by = (m) => { const o = new Map(); for (const [id, ms] of m) { const f = nodes.get(id)?.callFrame; if (!f || !f.functionName || /^\((root|program|idle)\)$/.test(f.functionName)) continue; const k = `${f.functionName} ${String(f.url ?? '').split('/').pop()}:${(f.lineNumber ?? 0) + 1}`; o.set(k, (o.get(k) ?? 0) + ms); } return [...o].sort((u, v) => v[1] - u[1]); };
  say(`== ${name}: ${took} to the picture`);
  say(`${name}, by itself: ${by(self).slice(0, 14).map(([k, ms]) => `${k} ${Math.round(ms)}`).join(' | ')}`);
  say(`${name}, with all it calls: ${by(total).slice(0, 18).map(([k, ms]) => `${k} ${Math.round(ms)}`).join(' | ')}`);
  say(`${name}, the browser's own: ${[...top].sort((u, v) => v[1].ms - u[1].ms).slice(0, 10).map(([k, t]) => `${k} x${t.n} ${Math.round(t.ms)}`).join(' | ')}`);
  await c.close();
};
const film = (p) => p.locator('button:visible').filter({ hasText: /^\s*Next/ }).first();
try {
  await one('Next on the front page', '/', film);
  await one('Next on the front page again', '/', film);
  await one('the film on the Claude page', '/claude', (p) => p.locator('[aria-label*="sky is blue"], button:has-text("sky is blue"), a:has-text("sky is blue")').first());
  await one('a film on How it works', '/how', (p) => p.locator('button:visible').filter({ hasText: /^\s*(Explain this page|Play)/ }).first());
} catch (e) { say(`?? ${e.message.split('\n')[0]}`); }
say('== done');
await b.close();
await here.stop();
process.exit(0);
