// A cheap phone, four times slower than this machine: every key on every page pressed, and how long until the glass shows anything of it.
// Google and every speed judge call a site good where this is under 200 thousandths of a second, and poor over 500.
// sheet: 300 wide, 4 of them, /x-/
process.env.KIT_BRAKE_MS = '520000';
process.env.STAND_FILE = 'real-life/stand-now.mjs';
const { chromium, sleep, stand } = await import('./kit.mjs');
const say = (w) => console.log(`[press] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const PAGES = (process.env.PRESS_PAGES ?? '/,/how,/watch/pension-letter,/plans,/bank,/app,/claude,/privacy,/press,/you,/yours,/nowhere').split(',');
const b = await chromium.launch();
const slow = [];
let n = 0, next = 0;
const watch = () => {
  globalThis.took = [];
  new PerformanceObserver((list) => { for (const e of list.getEntries()) if (e.interactionId) globalThis.took.push({ what: e.name, ms: e.duration, wait: Math.round(e.processingStart - e.startTime), work: Math.round(e.processingEnd - e.processingStart) }); }).observe({ type: 'event', durationThreshold: 16, buffered: true });
};
const one = async (path) => {
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await c.newPage();
  p.setDefaultTimeout(9000);
  const cdp = await c.newCDPSession(p);
  await p.addInitScript(watch);
  const open = async () => { await p.goto(here.url + path, { waitUntil: 'load' }); await sleep(2500); };
  try {
    await open();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const names = await p.evaluate(() => [...document.querySelectorAll('button, summary, [role="radio"], label.pick, input[type="checkbox"]')].map((x, i) => { x.dataset.n = i; const r = x.getBoundingClientRect(); return { i, seen: x.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && r.width > 8 && r.height > 8 && !x.closest('dialog, [inert], .sr-only') && !x.disabled, words: (x.getAttribute('aria-label') || x.innerText || x.id || x.className).toString().trim().replace(/\s+/g, ' ').slice(0, 30) }; }).filter((x) => x.seen));
    const kinds = new Map();
    const got = [];
    for (const k of names) {
      const kind = k.words.replace(/\d+/g, '#').split(' ')[0];
      if ((kinds.get(kind) ?? 0) >= 3 || got.length >= 26) continue;
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
      const e = p.locator(`[data-n="${k.i}"]`).first();
      if (!await e.isVisible().catch(() => false)) continue;
      await e.scrollIntoViewIfNeeded().catch(() => {});
      await sleep(350);
      await p.evaluate(() => { globalThis.took = []; }).catch(() => {});
      const was = p.url();
      const said = await e.tap({ timeout: 3000, noWaitAfter: true }).then(() => '', () => 'not pressed');
      if (said) continue;
      await sleep(900);
      if (p.url() !== was) { await open(); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await p.evaluate(() => [...document.querySelectorAll('button, summary, [role="radio"], label.pick, input[type="checkbox"]')].forEach((x, i) => { x.dataset.n = i; })); continue; }
      const took = await p.evaluate(() => globalThis.took.reduce((a, x) => (x.ms > (a?.ms ?? 0) ? x : a), null)).catch(() => null);
      n++;
      got.push({ words: k.words, ...(took ?? { ms: 0 }) });
      if ((took?.ms ?? 0) > 200) slow.push(`${path} "${k.words}" ${took.ms} (waited ${took.wait}, worked ${took.work}, then drew)`);
      await p.keyboard.press('Escape');
      await sleep(250);
    }
    got.sort((x, y) => y.ms - x.ms);
    say(`${path}: ${got.length} keys; ${got.slice(0, 12).map((g) => `"${g.words}" ${g.ms}${g.ms > 150 ? ` (waited ${g.wait}, worked ${g.work})` : ''}`).join(', ')}`);
    if (path === '/') {
      await open();
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await p.locator('#mynotes-box').tap();
      await p.evaluate(() => { globalThis.took = []; });
      await p.keyboard.type('Why does my cat purr when I stroke her, and what is it for?', { delay: 60 });
      await sleep(600);
      const keys = await p.evaluate(() => globalThis.took.filter((x) => /^key|input/.test(x.what)).map((x) => x.ms));
      say(`/ typed: the slowest letter ${Math.max(0, ...keys)}, ${keys.filter((x) => x > 100).length} over 100`);
    }
  } catch (e) { say(`?? ${path}: ${e.message.split('\n')[0].slice(0, 140)}`); }
  await c.close();
};
await Promise.all([0, 1].map(async () => { while (next < PAGES.length) await one(PAGES[next++]); }));
say(`== ${n} presses; ${slow.length} over 200`);
for (const s of slow) say(`!! ${s}`);
await b.close();
await here.stop();
process.exit(0);
