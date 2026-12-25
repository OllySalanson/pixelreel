// Whoever is sent a reel, on a slow phone: how far what is under the film moves as the page's scripts come, at each width, and what grew
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const chrome = await chromium.launch(), reels = [];
{
  const page = await (await chrome.newContext({ serviceWorkers: 'block' })).newPage();
  await page.route(/google-analytics|googletagmanager/, (route) => route.abort()); await page.goto(site + '/');
  for (const ask of ['Why is the sky blue?', 'How do bees make honey?', 'How do I read my gas meter?']) {
    const made = await page.evaluate(async (words) => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: [words], first: true }) })).json(), ask);
    if (!made.id) { console.log('NOT MADE', ask, JSON.stringify(made).slice(0, 200)); continue; }
    for (let i = 0; i < 120; i++) { if ((await (await fetch(`${site}/r/${made.id}/play.json`)).json()).state === 'ready') break; await wait(1000); }
    reels.push([ask, `/r/${made.id}`]);
  }
}
reels.push(['a lasting answer', '/watch/why-does-popcorn-pop']);
const WATCH = () => {
  window.__m = { cls: 0, moved: [], grew: [] };
  new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) { __m.cls += e.value; if (e.value > 0.004) __m.moved.push(`${e.value.toFixed(3)} at ${Math.round(e.startTime)}: ${(e.sources ?? []).slice(0, 4).map((s) => `${s.node?.nodeName ?? ''}.${String(s.node?.className ?? '').split(' ')[0]} ${Math.round(s.previousRect.top)}->${Math.round(s.currentRect.top)}`).join(', ')}`); } }).observe({ type: 'layout-shift', buffered: true });
  let was = {};
  const look = () => {
    const now = {};
    for (const e of document.querySelectorAll('#watch *, main > *')) { if (e.closest('svg') || !(e.id || (typeof e.className === 'string' && e.className))) continue; now[`${e.nodeName}${e.id ? '#' + e.id : '.' + e.className}`] = Math.round(e.getBoundingClientRect().height); }
    const changed = Object.keys(now).filter((k) => k in was && was[k] !== now[k] && Math.abs(was[k] - now[k]) > 3).map((k) => `${k.slice(0, 40)} ${was[k]}->${now[k]}`);
    if (changed.length && __m.grew.length < 12) __m.grew.push(`${Math.round(performance.now())}: ${changed.slice(0, 8).join('; ')}`);
    was = now; requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};
const looks = [['320', 320, 640], ['360', 360, 780], ['375', 375, 667], ['390', 390, 844], ['412', 412, 915], ['430', 430, 932], ['390 biggest letters', 390, 844, { size: '3' }], ['360 widest', 360, 780, { size: '2', space: '3', font: 'opendyslexic' }], ['768', 768, 1024]];
let worst = 0, over = 0;
for (const [name, width, height, comfort] of looks) for (const [ask, path] of reels) {
  const context = await chrome.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', serviceWorkers: 'block' }), page = await context.newPage();
  await page.route(/google-analytics|googletagmanager/, (route) => route.abort());
  if (comfort) await context.addInitScript((kept) => localStorage.setItem('pixelreel-comfort', JSON.stringify(kept)), comfort);
  await context.addInitScript(WATCH);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  try {
    await page.goto(site + path, { waitUntil: 'commit', timeout: 60000 }); await wait(9000);
    const m = await page.evaluate(() => __m); worst = Math.max(worst, m.cls); if (m.cls > 0.05) over++;
    console.log(`${m.cls > 0.1 ? 'BAD' : m.cls > 0.05 ? 'so ' : 'ok '} ${m.cls.toFixed(3)} ${name} | ${ask}`);
    if (m.cls > 0.05) { for (const one of m.moved) console.log('      moved', one.slice(0, 260)); for (const one of m.grew) console.log('      grew ', one.slice(0, 330)); }
    if (m.cls > 0.05 && over <= 6) await page.screenshot({ path: `${out}/moved-${over}.jpg`, type: 'jpeg', quality: 55 });
  } catch (err) { console.log('BROKE', name, ask, err.message.split('\n')[0]); }
  await context.close();
}
console.log(`${looks.length * reels.length} openings, ${over} move more than 0.05, the worst ${worst.toFixed(3)}`);
await chrome.close();
