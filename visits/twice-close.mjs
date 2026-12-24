// Closing, saying Yes to it, signing out and paying to move up, each key pressed twice and held, a new person each time. A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port, version] = process.argv.slice(2), site = `http://localhost:${port}`, stripe = `http://localhost:${Number(port) + 2}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
mkdirSync(out, { recursive: true });
const twice = (key, gap) => async (page) => { await page.keyboard.press(key); await wait(gap); await page.keyboard.press(key); };
const WAYS = { 'Enter twice': twice('Enter', 130), 'Enter twice, slower': twice('Enter', 500), 'Space twice': twice('Space', 130), 'Enter held': async (page) => { await page.keyboard.down('Enter'); await wait(500); for (let i = 0; i < 45; i++) { await page.keyboard.down('Enter'); await wait(33); } await page.keyboard.up('Enter'); } };
async function visit(engine) {
  const browser = await engines[engine].launch(), said = [], tally = (what, way, ok, more) => said.push({ what, way, ok, more });
  const open = async () => {
    const context = await browser.newContext({ bypassCSP: true, viewport: { width: 1366, height: 768 }, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };` }));
    const page = await context.newPage(); page.setDefaultTimeout(12_000); return page;
  };
  const each = async (what, ways, how) => { for (const way of ways) { const page = await open(); try { const [ok, more] = await how(page, WAYS[way]); tally(what, way, ok, more); if (!ok) await page.screenshot({ path: `${out}/${version}-${engine}-${what}-${way}.png`.replaceAll(' ', '-').replaceAll(',', '') }); } catch (err) { tally(what, way, null, err.message.split('\n')[0].slice(0, 160)); await page.screenshot({ path: `${out}/stuck-${version}-${engine}-${what}-${way}.png`.replaceAll(' ', '-') }).catch(() => {}); } await page.context().close(); } };
  const all = Object.keys(WAYS);
  // a new person for each way: closing (asked, not done), Yes to it (done, once), signing out, and Pay to move up (one more bill)
  let n = 0; const join = async (page) => { const email = `${engine}.${n += 1}@example.org`; await page.goto(`${site}/account/google/back?${new URLSearchParams({ email, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400); return email; };
  const you = async (page) => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); }, still = async (page) => { await page.goto(`${site}/plans`); await page.waitForSelector('html[data-ready]'); await wait(700); return page.evaluate(() => document.documentElement.dataset.account); };
  const posts = (page, path) => { const seen = []; page.on('request', (one) => { if (one.method() !== 'GET' && new URL(one.url()).pathname.startsWith(path)) seen.push(new URL(one.url()).pathname); }); return seen; };
  await each('close', all, async (page, act) => { await join(page); await you(page); const sent = posts(page, '/account'); await page.locator('#you-close').focus(); await act(page); await wait(900); const asks = await page.locator('#you-closing').isVisible(), on = await page.evaluate(() => document.activeElement.innerText?.slice(0, 40)), after = await still(page); return [asks && after === 'in' && !sent.length, `${asks ? 'asks' : 'DOES NOT ASK'}, on "${on}", ${after === 'in' ? 'still theirs' : 'CLOSED'}, sent ${sent.join(' ') || 'nothing'}`]; });
  await each('yes, close it', all, async (page, act) => { await join(page); await you(page); await page.click('#you-close'); await wait(900); const sent = posts(page, '/account'); await page.locator('#you-yes').focus(); await act(page); await wait(1500); const after = await still(page); return [after !== 'in' && sent.length === 1, `${after === 'in' ? 'STILL OPEN' : 'closed'}, sent ${sent.join(' ') || 'nothing'}`]; });
  await each('sign out', all, async (page, act) => { await join(page); await you(page); await page.locator('#you-out').focus(); await act(page); await wait(1300); const over = await page.locator('dialog[open]').count(), after = await still(page); return [!over && after !== 'in', `${after === 'in' ? 'STILL IN' : 'signed out'}${over ? ', and the way in OPENED over it' : ''}`]; });
  await each('pay to move up', all, async (page, act) => { const email = await join(page), bills = async () => (await (await fetch(`${stripe}/ledger`)).json()).filter((one) => one.email === email).map((one) => `${one.status} ${one.amount}`).join(', ');
    await page.click('[data-plan=small] [data-choose]'); await wait(300); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500);
    await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(700); await page.click('[data-plan=big] [data-choose]'); await page.waitForSelector('#till-move:visible'); await wait(800); await page.click('#till-move'); await wait(800); await page.locator('#till-go').focus(); await act(page); await wait(2500); const b = await bills(); return [b === 'paid 100, paid 100', b]; });
  await browser.close();
  const by = new Map(); for (const { what, way, ok, more } of said) by.set(what, [...(by.get(what) ?? []), `${ok === null ? 'STUCK' : ok ? 'right' : 'WRONG'} ${way}${ok ? '' : `: ${more}`}`]);
  for (const [what, ways] of by) console.log(`${version} ${engine} ${what}: ${ways.join(' | ')}`);
}
await Promise.all(['chromium', 'firefox', 'webkit'].map(visit));
