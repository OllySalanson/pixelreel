// Close account pressed twice, as a hand that double-taps does. A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
mkdirSync(out, { recursive: true });
const jobs = [['chromium', 390, 844], ['webkit', 390, 664], ['chromium', 320, 640], ['chromium', 1366, 650], ['firefox', 1366, 650], ['webkit', 1366, 650]].flatMap((one) => ['free', 'pays'].flatMap((who) => ['at once', 'after 150 ms', 'after 300 ms', 'Enter twice', 'Enter held'].map((how) => [...one, who, how])));
let n = 0; const all = {}; for (const name of ['chromium', 'webkit', 'firefox']) all[name] = await engines[name].launch();
await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [engine, width, height, who, how] = job, phone = width < 500, me = ++n, context = await all[engine].newContext({ bypassCSP: true, viewport: { width, height }, ...(phone ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.setDefaultTimeout(15_000); let closed = 0; page.on('request', (req) => { if (/\/account\/(close|leave|out)|\/account$/.test(new URL(req.url()).pathname) && req.method() !== 'GET') closed += 1; });
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `twice${me}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    if (who === 'pays') { await page.click('[data-plan=small] [data-choose]'); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500); }
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(500); const key = page.locator('#you-close'); await key.scrollIntoViewIfNeeded(); await wait(200);
    const box = await key.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2, tap = () => (phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    if (how === 'Enter twice') { await key.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); } else if (how === 'Enter held') { await key.focus(); for (let i = 0; i < 12; i++) { await page.keyboard.down('Enter'); await wait(60); } await page.keyboard.up('Enter'); } else if (how === 'at once' && !phone) await page.mouse.dblclick(x, y); else { await tap(); const gap = Number(/\d+/.exec(how)?.[0] ?? 0); if (gap) await wait(gap); await tap(); }
    await wait(1500); const now = await page.evaluate(() => ({ out: document.getElementById('you-out-says')?.innerText, key: (document.getElementById('you-closing')?.hidden === false ? 'asks' : document.getElementById('you-close')?.innerText), account: document.documentElement.dataset.account }));
    console.log(`${now.out ? 'CLOSED' : 'kept'} ${engine} ${width} ${who} ${how}: "${now.out}" key "${now.key}" ${now.account ?? 'out'} asked ${closed}`);
  } catch (err) { console.log(`STUCK ${job.join(' ')}: ${err.message.split('\n')[0].slice(0, 160)} at ${page.url()}`); }
  await context.close();
} }));
for (const one of Object.values(all)) await one.close();
