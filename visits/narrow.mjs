// The money pages on a phone set to 200%: 195 and 206 wide to the page. What goes sideways, and what sticks out. A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port, to] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); }); mkdirSync(out, { recursive: true });
const sizes = [['chromium', 206, 390], ['webkit', 195, 380], ['chromium', 195, 380], ['chromium', 240, 500], ['chromium', 280, 600], ['chromium', 320, 640]];
await Promise.all([0, 1, 2].map(async (n) => { for (const [engine, width, height] of sizes.filter((_, i) => i % 3 === n)) {
  const browser = await engines[engine].launch(), context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: 4, hasTouch: true, isMobile: engine !== 'firefox', locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(12_000);
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const go = async (path) => { for (let tries = 0; ; tries++) try { await page.goto(`${site}${path}`); return; } catch (err) { if (tries > 2) throw err; await wait(500); } };
  const look = async (name) => { await wait(700); const said = await page.evaluate(() => { const wide = document.documentElement.clientWidth, over = document.scrollingElement.scrollWidth - wide, seen = [...document.querySelectorAll('main *, dialog[open] *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.right > wide + 1 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('svg, .sr, [hidden]'); }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : e.className ? `.${String(e.className).split(' ')[0]}` : ''} to ${Math.round(e.getBoundingClientRect().right)}`); return `${over > 0 ? `SIDEWAYS by ${over}` : 'holds'}${seen.length ? ` | sticks out: ${seen.join(', ')}` : ''}`; }); console.log(`${name} ${engine} ${width}: ${said}`); await page.screenshot({ path: `${out}/${name}-${engine}-${width}.png`, fullPage: true }); };
  try {
    await go('/plans'); await page.waitForSelector('[data-plan=small]'); await look('01-prices'); await page.click('[data-plan=small] [data-choose]'); await look('02-join');
    await go(`/account/google/back?${new URLSearchParams({ email: `narrow${n}${width}${engine}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await look('03-prices-in');
    if (!(await page.locator('#till-go').isVisible())) await page.click('[data-plan=small] [data-choose]'); await look('04-before-paying'); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await look('05-just-paid');
    await go('/you'); await page.waitForSelector('[data-settled]'); await look('06-account'); await go('/plans'); await page.waitForSelector('[data-plan=big] [data-choose]:visible'); await look('07-prices-paying'); await page.click('[data-plan=big] [data-choose]'); await wait(500); await look('08-moving-up');
    await go('/you'); await page.waitForSelector('[data-settled]'); await page.click('#till-stop'); await page.waitForSelector('#till-keep:visible'); await look('09-stopped');
    await go('/account/delete'); await page.waitForSelector('#leave-in[data-ready]'); await look('10-delete'); await page.click('#leave-go'); await look('11-delete-asks');
  } catch (err) { console.log(`STUCK ${engine} ${width}: ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/stuck-${engine}-${width}.png` }).catch(() => {}); }
  await browser.close();
} }));
