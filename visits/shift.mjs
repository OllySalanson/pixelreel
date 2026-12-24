// What moves on the account page as it comes, and whether a press on a key just come is heard. A visit, never merged.
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), LOOKS = { 320: [320, 640], 390: [390, 844], '390-big': [390, 844, '3'], 1366: [1366, 650] };
const one = async (look) => {
  const [width, height, size] = LOOKS[look], context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript((big) => {
    localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big }));
    const seen = globalThis.seen = { moves: [], shifts: [], clicks: [], gone: 0 };
    new PerformanceObserver((list) => { for (const s of list.getEntries()) seen.shifts.push(`${Math.round(s.startTime)}ms ${s.value.toFixed(3)} ${s.sources.slice(0, 3).map((x) => `${x.node?.id || x.node?.className || x.node?.nodeName} ${Math.round(x.previousRect.y)}>${Math.round(x.currentRect.y)}`).join(', ')}`); }).observe({ type: 'layout-shift', buffered: true });
    for (const type of ['mousedown', 'mouseup', 'click']) addEventListener(type, (e) => seen.clicks.push(`${type} ${Math.round(performance.now())}ms on ${e.target.id || e.target.className || e.target.nodeName}`), true);
    let last = ''; const each = () => { const said = ['till-card', 'till-stop', 'you-offer', 'you-out'].map((id) => { const el = document.getElementById(id), r = el?.getBoundingClientRect(); return r?.height && el.checkVisibility({ visibilityProperty: true }) ? `${id} ${Math.round(r.x)},${Math.round(r.y)}` : `${id} -`; }).join(' '); if (said !== last) { last = said; seen.moves.push(`${Math.round(performance.now())}ms ${said}`); } requestAnimationFrame(each); }; requestAnimationFrame(each);
  }, size);
  const page = await context.newPage(); page.setDefaultTimeout(15_000);
  await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `shift-${look}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in');
  await page.locator('[data-plan=small] [data-choose]').click(); await page.locator('#till-go').click(); await page.locator('#pays').click(); await page.waitForURL(/localhost:\d+\/(#.*)?$/);
  for (const [name, fresh] of [['first', false], ['again', false], ['again', false], ['straight after paying', true], ['again', false]]) {
    if (fresh) { await page.goto(`${site}/`); await wait(300); }
    const posts = []; const hear = (r) => { if (r.method() === 'POST' && /plan\/card/.test(r.url())) posts.push(1); }; page.on('request', hear);
    await page.goto(`${site}/you`, { waitUntil: 'commit' }); const box = await page.waitForFunction(() => { const key = document.getElementById('till-card'), r = key?.getBoundingClientRect(); return r?.height && key.checkVisibility({ visibilityProperty: true }) ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, null, { polling: 'raf' }).then((h) => h.jsonValue());
    await page.mouse.move(box.x, box.y); await page.mouse.down(); await wait(90); await page.mouse.up(); await wait(1500);
    if (/localhost:\d+\/you/.test(page.url())) { const seen = await page.evaluate(() => globalThis.seen); console.log(`${look} ${name}: ${posts.length ? 'HEARD' : 'LOST'}\n   moves: ${seen.moves.join(' | ')}\n   shifts: ${seen.shifts.join(' | ')}\n   presses: ${seen.clicks.join(' | ')}`); } else console.log(`${look} ${name}: ${posts.length ? 'HEARD' : 'LOST'}, went to ${page.url().slice(0, 60)}`);
    page.off('request', hear);
  }
  // and let come in peace: how long until nothing moves
  await page.goto(`${site}/you`); await wait(2500); const seen = await page.evaluate(() => globalThis.seen); console.log(`${look} in peace\n   moves: ${seen.moves.join(' | ')}\n   shifts: ${seen.shifts.join(' | ')}`);
  await context.close();
};
await Promise.all(Object.keys(LOOKS).map((look) => one(look).catch((err) => console.log(`STUCK ${look}: ${err.message.slice(0, 200)}`))));
await browser.close();
