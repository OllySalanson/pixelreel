// Every key that takes something away or moves the keyboard as it is pressed: Enter twice, Enter held, Space twice. A visit, never merged.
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
  // Your reels: one they made, and one they were sent
  const listed = (mine) => async (page, act) => {
    await page.goto(`${site}/`); const made = await page.evaluate(async () => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['Why does popcorn pop?'] }) })).json()); if (!made.id) throw new Error(`no reel: ${JSON.stringify(made)}`);
    await page.evaluate(([{ id, key }, own]) => localStorage.setItem('pixelreel-mine', JSON.stringify([{ id, title: 'Popcorn', at: Date.now(), ...(own ? { key } : {}) }])), [made, mine]);
    await page.goto(`${site}/yours`); await page.waitForSelector('.mine-reel'); await wait(500); await page.locator('.mine-reel [data-does=remove]').focus(); await act(page); await wait(800);
    const there = (await fetch(`${site}/r/${made.id}/play.json`)).status === 200, left = await page.evaluate(() => JSON.parse(localStorage.getItem('pixelreel-mine') ?? '[]').length), on = await page.evaluate(() => document.activeElement.innerText?.slice(0, 40));
    const asks = await page.locator('.mine-sure').count(); if (there && left === 1 && asks) { await page.getByRole('button', { name: /^Yes/ }).focus(); await wait(750); await page.keyboard.press('Enter'); await wait(800); const gone = await page.evaluate(() => JSON.parse(localStorage.getItem('pixelreel-mine') ?? '[]').length); return [gone === 0, gone ? 'asks, but Yes does nothing' : `asks, on "${on}", then Yes takes it`]; }
    return [there && left === 1, `${there ? 'there' : 'GONE'}, ${left} listed, on "${on}"`]; };
  await each('delete', all, listed(true)); await each('off my list', all, listed(false));
  // the pen: the last thing rubbed out, undone twice, must not send the letter on with nothing rubbed out; and opened twice it draws nothing
  const pen = (undo) => async (page, act) => {
    await page.goto(`${site}/`); await page.waitForSelector('html[data-ready]'); const letter = await page.screenshot(); await page.setInputFiles('#mynotes-files', { name: 'letter.png', mimeType: 'image/png', buffer: letter });
    const key = page.locator('.mynotes-pen:visible, .feed-pen:visible, button:visible:has-text("Black out")').first(); await key.waitFor(); await wait(600); await key.focus();
    if (!undo) { await act(page); await wait(700); const has = await page.evaluate(() => { const d = document.querySelector('dialog[open]'); const u = d && [...d.querySelectorAll('button')].find((b) => /Undo/.test(b.textContent)); return d ? (u.disabled ? 'open, nothing drawn' : 'open, A BLOT DRAWN') : 'shut'; }); return [/nothing/.test(has), has]; }
    await page.keyboard.press('Enter'); await page.waitForSelector('dialog[open] canvas'); await wait(900); await page.keyboard.press('Enter'); await wait(100); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await wait(100);
    const back = page.locator('dialog[open] button', { hasText: 'Undo' }); if (await back.isDisabled()) throw new Error('nothing was drawn'); await back.focus(); await wait(800); await act(page); await wait(600); const still = await page.locator('dialog[open]').count(); return [still === 1, still ? 'the pen is still open' : 'SHUT, and the photo is in the box with nothing rubbed out']; };
  await each('undo with the pen', all, pen(true)); await each('open the pen', ['Enter twice', 'Enter held'], pen(false));
  // money, one person: joins the small plan, then each key in turn
  const page = await open(), email = `${engine}@example.org`, bills = async () => (await (await fetch(`${stripe}/ledger`)).json()).filter((one) => one.email === email).map((one) => `${one.status} ${one.amount}`).join(', '), state = () => page.evaluate(async () => (await (await fetch('/account/plans')).json()).pay?.state ?? 'none');
  const you = async () => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); };
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400); await page.click('[data-plan=small] [data-choose]'); await wait(300); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(500);
    for (const way of all) {
      await you(); if (await state() !== 'on') { await page.click('#till-keep'); await page.waitForSelector('#till-stop:visible'); await wait(900); }
      await page.locator('#till-stop').focus(); await WAYS[way](page); await wait(1500); const after = await state(); tally('stop paying', way, after === 'ends', after === 'ends' ? 'stopped' : 'STILL PAYING');
      await you(); if (await state() !== 'ends') { await page.click('#till-stop'); await page.waitForSelector('#till-keep:visible'); await wait(900); }
      await page.locator('#till-keep').focus(); await WAYS[way](page); await wait(1500); const then = await state(); tally('start again', way, then === 'on', then);
    }
    // moving up: the plan's key pressed twice, then Pay held
    for (const [way, key] of [['Enter twice', 'choose'], ['Enter held', 'choose']]) { await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(700); await page.locator('[data-plan=big] [data-choose]').focus(); await WAYS[way](page); await wait(1200); const b = await bills(); tally(key, way, b === 'paid 100' && await page.locator('#till-go').isVisible(), b); }
    await page.click('#till-move'); await wait(200); await page.locator('#till-go').focus(); await WAYS['Enter held'](page); await wait(2500); const b = await bills(); tally('pay', 'Enter held', b === 'paid 100, paid 100', b);
    await you(); await page.locator('#you-close').focus(); await WAYS['Enter held'](page); await wait(800); tally('close', 'Enter held', await page.locator('#you-closing').isVisible() && !(await page.locator('#you-out-says').innerText()), 'asks');
    await you(); await page.locator('#you-out').focus(); await WAYS['Enter twice, slower'](page); await wait(1200); const over = await page.evaluate(() => (document.querySelector('dialog[open]') ? 'signed out, and the way in OPENED over it' : 'signed out')); tally('sign out', 'Enter twice, slower', over === 'signed out', over);
  } catch (err) { tally('money', 'stuck', null, `${page.url()} ${err.message.split('\n')[0].slice(0, 160)}`); await page.screenshot({ path: `${out}/stuck-${version}-${engine}-money.png` }).catch(() => {}); }
  await browser.close();
  const by = new Map(); for (const { what, way, ok, more } of said) by.set(what, [...(by.get(what) ?? []), `${ok === null ? 'STUCK' : ok ? 'right' : 'WRONG'} ${way}${ok ? '' : `: ${more}`}`]);
  for (const [what, ways] of by) console.log(`${version} ${engine} ${what}: ${ways.join(' | ')}`);
}
await Promise.all(['chromium', 'firefox', 'webkit'].map(visit));
