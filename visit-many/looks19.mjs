import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), browser = await chromium.launch(), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const head = { origin: site, 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' };
const made = await (await fetch(`${site}/try`, { method: 'POST', headers: head, body: JSON.stringify({ notes: ['volcano on its side'] }) })).json();
for (let i = 0; i < 200 && (await (await fetch(`${site}/r/${made.id}/play.json`)).json()).state !== 'ready'; i++) await wait(200);
for (const [shape, width, height] of [['phone', 390, 844], ['side', 844, 390], ['laptop', 1366, 768]]) {
  const mobile = shape !== 'laptop', context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); const page = await context.newPage(), errors = []; page.setDefaultTimeout(20000); page.on('pageerror', (e) => errors.push(e.message.slice(0, 140)));
  const shot = async (name, whole = false) => { await page.screenshot({ path: `${out}/${shape}-${name}.jpg`, type: 'jpeg', quality: 55, fullPage: whole }); console.log(shape, name, 'wide', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'high', await page.evaluate(() => document.documentElement.scrollHeight), JSON.stringify(errors.splice(0))); };
  const down = () => page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 300) { scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 80)); } scrollTo(0, 0); });
  if (shape !== 'side') { await page.goto(`${site}/claude`); await wait(1500); await shot('claude-first'); await down(); await wait(400); await shot('claude', true); }
  await page.goto(`${site}/r/${made.id}`); await wait(2500); await shot('reel');
  if (shape !== 'side') { try { await page.goto(`${site}/account/google?back=%2Fyours`); await page.fill('input[name=email]', `looks${shape}@gmail.com`); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.pathname === '/yours'); await wait(900);
    for (const q of ['Why is the sky blue?', 'How do bees talk?', 'What is a pension?']) { await page.evaluate(async ([q, h]) => { await fetch('/try', { method: 'POST', headers: h, body: JSON.stringify({ notes: [q] }) }); }, [q, { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }]); await wait(500); }
    await wait(6000); await page.goto(`${site}/yours`); await wait(2000); await shot('yours', true); } catch (err) { console.log(shape, 'YOURS', err.message.split('\n')[0]); } }
  await context.close();
}
await browser.close();
