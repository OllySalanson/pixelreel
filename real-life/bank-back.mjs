// The picture bank, half way down; a link; and Back. Frame by frame: how long is the page, where is it, and who moves it?
process.env.KIT_BRAKE_MS = '240000';
process.env.STAND_FILE ??= 'real-life/stand-now.mjs'; const { finish, sleep, stand, story, together } = await import('./kit.mjs');
const out = process.argv[3], here = process.env.BANK_STAND ? await stand(8800, {}) : null, site = here?.url ?? 'https://pixelreel.pro';
const setup = async (c) => {
  await c.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
  await c.addInitScript(() => {
    window.__f = []; const t = () => Math.round(performance.now());
    for (const k of ['scrollIntoView', 'scrollTo', 'scrollBy']) { const was = Element.prototype[k]; Element.prototype[k] = function (...a) { window.__f.push(`${t()} ${k} on ${this.localName}#${this.id}.${String(this.className).slice(0, 20)}`); return was.apply(this, a); }; }
    const was = window.scrollTo; window.scrollTo = (...a) => { window.__f.push(`${t()} window.scrollTo ${JSON.stringify(a).slice(0, 60)}`); return was.apply(window, a); };
    let last = ''; const go = () => { const d = document.documentElement; if (d) { const n = `${Math.round(scrollY)} of ${d.scrollHeight} (${document.querySelectorAll('.bank-row, .bank-group, main section').length} rows)`; if (n !== last) { last = n; window.__f.push(`${t()} ${n}`); } } requestAnimationFrame(go); }; go();
  });
};
const one = (browser, to) => () => story(`${browser}-${to}`, { who: `${browser}, from ${to}`, out, url: site, device: browser === 'firefox' ? { viewport: { width: 390, height: 700 } } : { viewport: { width: 390, height: 700 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, browser, film: false, setup }, async (s) => {
  const p = s.page; await p.goto(`${site}/bank`, { waitUntil: 'load' }); await sleep(3000);
  const first = await s.step('The first time', () => p.evaluate(() => window.__f.slice(0, 14).join(' > ')));
  await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), to); await sleep(1200); const was = await p.evaluate(() => Math.round(scrollY));
  if (process.env.RELOAD) { await p.reload({ waitUntil: 'load' }); await sleep(3500); } else { await p.evaluate(() => { const l = document.createElement('a'); l.href = '/terms'; document.body.append(l); l.click(); }); await p.waitForURL(/terms/); await sleep(1500); await p.goBack(); await sleep(3500); }
  const back = await s.step('And back', () => p.evaluate(() => window.__f.slice(0, 40).join(' > '))); const y = await p.evaluate(() => Math.round(scrollY));
  s.end(Math.abs(y - was) > 40 ? 'annoying' : 'fine', `left at ${was}, back at ${y}: ${back.slice(0, 1300)}`); void first;
});
await together(one('webkit', 900), one('chromium', 900), one('webkit', 4266)); await together(one('chromium', 4266), one('chromium', 2500), one('firefox', 4266));
await finish(out); await here?.stop(); process.exit(0);
