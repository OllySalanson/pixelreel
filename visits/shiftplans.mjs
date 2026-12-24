// What moves on the prices as they come, for a stranger, a free account and a payer, and whether a press on a key just come leads where it says. A visit, never merged.
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), LOOKS = { 320: [320, 640], 390: [390, 844], '390-big': [390, 844, '3'], 1366: [1366, 650] };
const one = async (look, who) => {
  const [width, height, size] = LOOKS[look], context = await browser.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' }), name = `${who} ${look}`;
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript((big) => {
    localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big }));
    const seen = globalThis.seen = { moves: [], clicks: [] };
    for (const type of ['mousedown', 'mouseup', 'click']) addEventListener(type, (e) => { const key = e.target.closest?.('a, button'); seen.clicks.push(`${type} ${Math.round(performance.now())}ms on ${key ? key.innerText.trim() : e.target.id || e.target.className || e.target.nodeName}`); }, true);
    let last = ''; const each = () => { const said = [...document.querySelectorAll('#plans-pick a.btn, #plans-pick button.btn')].filter((el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true })).map((el) => { const r = el.getBoundingClientRect(); return `${el.innerText.trim()} ${Math.round(r.y)}`; }).join(', '); if (said !== last) { last = said; seen.moves.push(`${Math.round(performance.now())}ms ${said}`); } requestAnimationFrame(each); }; requestAnimationFrame(each);
  }, size);
  const page = await context.newPage(); page.setDefaultTimeout(15_000);
  if (who !== 'stranger') { await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `${who}-${look}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in'); }
  if (who === 'payer') { await wait(600); await page.locator('[data-plan=small] [data-choose]').click(); await page.locator('#till-go').click(); await page.locator('#pays').click(); await page.waitForURL(/localhost:\d+\/(#.*)?$/); }
  for (let i = 0; i < 4; i++) {
    await page.goto(`${site}/plans`, { waitUntil: 'commit' });
    const at = await page.waitForFunction(() => { const key = document.querySelector('[data-plan=big] [data-choose]'), r = key?.getBoundingClientRect(); return r?.height && key.checkVisibility({ visibilityProperty: true }) ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, null, { polling: 'raf' }).then((h) => h.jsonValue());
    await page.mouse.move(at.x, at.y); await page.mouse.down(); await wait(90); await page.mouse.up(); await wait(2500);
    const got = await page.evaluate(() => ({ seen: globalThis.seen, step: document.getElementById('till-pay')?.checkVisibility() ? document.getElementById('till-title').innerText : '', join: document.getElementById('account')?.open ? 'the way in' : '', at: location.pathname, says: document.getElementById('plans-says')?.innerText }));
    const right = who === 'stranger' ? got.join : /^20/.test(got.step); console.log(`${name}: ${right ? 'HEARD' : `LOST (step "${got.step}" ${got.join} at ${got.at} "${got.says}")`}\n   moves: ${got.seen.moves.join(' | ')}\n   presses: ${got.seen.clicks.join(' | ')}`);
  }
  await page.goto(`${site}/plans`); await wait(2000); console.log(`${name} in peace\n   moves: ${(await page.evaluate(() => globalThis.seen)).moves.join(' | ')}`); await context.close();
};
for (const who of ['stranger', 'free', 'payer']) await Promise.all(Object.keys(LOOKS).map((look) => one(look, who).catch((err) => console.log(`STUCK ${who} ${look}: ${err.message.slice(0, 200)}`))));
await browser.close();
