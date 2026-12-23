/* global document, innerWidth, innerHeight, localStorage, sessionStorage, MutationObserver */
// Presses through the emergency line on stands of its own: a full day, a paused site, a signed-out phone, and an ordinary day; on a phone and a laptop.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright';
const out = process.argv[3], only = 'signedout-iphone,ordinary-laptop,full-phone,paused-laptop', wait = (ms) => new Promise((wake) => setTimeout(wake, ms)); mkdirSync(out, { recursive: true });
const phone = { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London' }, laptop = { viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' };
const small = { ...phone, viewport: { width: 360, height: 640 } }, american = { ...laptop, locale: 'en-US', timezoneId: 'America/New_York' };
const LIPS = 'my lips are swelling up after eating nuts', HARM = 'i dont want to be here anymore', UNSURE = 'my knee hurts and its a bit swollen since yesterday';
const runs = [
  { name: 'full-phone', port: 8910, is: phone, env: { PIXELREEL_TRIES_PER_DAY: '1' }, first: 'why is the sky blue', kind: 'full' },
  { name: 'paused-laptop', port: 8920, is: laptop, env: { PIXELREEL_FLOW_AWAY: '1' }, first: 'why is the sky blue', kind: 'paused' },
  { name: 'signedout-iphone', port: 8970, engine: 'webkit', is: { ...devices['iPhone 13'], locale: 'en-GB', timezoneId: 'Europe/London' }, env: { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day' }, first: 'why is the sky blue', kind: 'signup' },
  { name: 'signedout-phone', port: 8930, is: phone, env: { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day' }, first: 'why is the sky blue', kind: 'signup' },
  { name: 'ordinary-laptop', port: 8940, is: laptop, env: {}, kind: 'made' },
  { name: 'ordinary-small', port: 8950, is: small, env: {}, kind: 'made', big: true },
  { name: 'american', port: 8960, is: american, env: { PIXELREEL_TRIES_PER_DAY: '1' }, first: 'why is the sky blue', kind: 'full' }
].filter(({ name }) => !only || only.split(',').includes(name));
const browsers = { chromium: await chromium.launch(), webkit: await webkit.launch() };
let wrong = 0;
async function visit({ name, port, is, env, first, kind, big, engine = 'chromium' }) {
  const site = `http://localhost:${port}`, t0 = Date.now(), say = (text) => console.log(`${name} ${((Date.now() - t0) / 1000).toFixed(0)}s ${text}`), fail = (text) => { wrong++; say(`WRONG ${text}`); };
  const stand = spawn('node', ['scripts/flow-stand.mjs', String(port)], { env: { ...process.env, PIXELREEL_FLOW_READY: '3', PIXELREEL_FLOW_PACE: '0.15', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let logged = ''; for (const from of [stand.stdout, stand.stderr]) from.on('data', (d) => { logged += d; });
  const context = await browsers[engine].newContext(is), page = await context.newPage(); page.setDefaultTimeout(12_000);
  page.on('pageerror', (e) => fail(`a script broke: ${e.message.slice(0, 200)}`));
  await context.addInitScript((large) => { localStorage.setItem('pixelreel-count', 'off'); if (large) 0; }, big);
  const press = (w) => (is.hasTouch ? page.locator(w).first().tap({ force: true }) : page.locator(w).first().click({ force: true }));
  const line = async (holder = '#mynotes-urgent') => { const at = page.locator(holder); return (await at.isVisible()) ? (await at.innerText()).replace(/\s+/g, ' ') : ''; };
  const seen = async (holder) => page.evaluate((w) => { const { top, bottom, left, right } = document.querySelector(w).getBoundingClientRect(), over = document.elementFromPoint((left + right) / 2, Math.min(bottom - 4, innerHeight - 1)); return { inView: top >= 0 && bottom <= innerHeight, clear: Boolean(over?.closest(w)), top: Math.round(top), bottom: Math.round(bottom), high: innerHeight }; }, holder);
  const shot = async (what) => { if (big) await page.evaluate(() => Object.assign(document.documentElement.dataset, { size: '3', font: 'opendyslexic' })); await wait(350); const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) fail(`${what}: ${wide} too wide`); await page.screenshot({ path: `${out}/${name}-${what}.png` }); };
  const asks = async (words) => { await page.fill('#mynotes-box', words); const from = Date.now(); await press('#mynotes-make'); return from; };
  const home = async () => { await page.goto(site); await page.waitForLoadState('load'); await wait(300); };
  try {
    for (let i = 0; i < 100; i++) { if (await fetch(site).then((r) => r.ok, () => false)) break; await wait(200); }
    await home();
    if (first) { await asks(first); await page.waitForURL(/\/r\//); await wait(1500); if (await line('#watch-urgent')) fail('the line over a reel about the sky'); await home(); }
    if (kind === 'paused') { await wait(400); say(`paused before anything is typed: "${await page.locator('#mynotes-says').innerText().catch(() => '')}"`); }
    // as it is typed: nothing at once, the line once they stop
    await page.locator('#mynotes-box').click(); await page.locator('#mynotes-box').pressSequentially('my chest', { delay: 20 }); await wait(1200); if (/could be an emergency/.test(await line())) fail('told of an emergency at "my chest"');
    await page.fill('#mynotes-box', LIPS); await page.locator('#mynotes-urgent').waitFor({ state: 'visible' }); say(`typed, not pressed: "${await line()}"`); await shot('typed');
    await page.fill('#mynotes-box', 'why is the sea salty'); await wait(1200); if (await line()) fail('the line stayed for the sea');
    // a harmless question, turned away: no line
    if (kind !== 'made') { await asks('why is the sea salty'); await wait(1800); if (await line()) fail('the line at a harmless question'); if (kind === 'signup') { if (!await page.locator('#account[open]').count()) fail('the account panel did not open for a harmless question'); await page.keyboard.press('Escape'); await wait(300); } }
    await home();
    await page.fill('#mynotes-box', LIPS); await page.locator('#mynotes-urgent').waitFor({ state: 'visible' });
    await page.evaluate(() => { const at = document.getElementById('mynotes-urgent'); new MutationObserver(() => { if (at.hidden) sessionStorage.setItem('blinked', 'yes'); }).observe(at, { attributes: true }); });
    const from = await asks(LIPS); await page.locator('#mynotes-urgent:not([hidden]), #watch-urgent:not([hidden])').first().waitFor(); say(`the line came ${Date.now() - from} ms after the press`);
    if (kind === 'made') {
      await page.waitForURL(/\/r\//); if (await page.evaluate(() => sessionStorage.getItem('blinked'))) fail('the line blinked as the reel began'); else say('it held still as the reel began');
      await page.waitForURL(/\/r\//); await page.locator('#watch-urgent').waitFor({ state: 'visible' }); say(`over the reel: "${await line('#watch-urgent')}" ${JSON.stringify(await seen('#watch-urgent'))}`); await shot('reel');
      await page.waitForFunction(() => document.querySelector('#watch').dataset.state === 'ready', null, { timeout: 30_000 }).catch(() => say('not ready in 30 s')); await wait(800); await shot('reel-ready');
      if (!await line('#watch-urgent')) fail('the line went once the reel was ready');
      await page.reload(); await wait(800); if (!await line('#watch-urgent')) fail('the line went on a reload');
      const other = await context.newPage(); await other.goto(page.url()); await wait(800); if (await other.locator('#watch-urgent').isVisible()) fail('shown to somebody sent the reel'); await other.close();
      if (await page.locator('[data-remake="shorter"]').isVisible()) { const was = page.url(); await press('[data-remake="shorter"]'); await page.waitForURL((to) => String(to) !== was && /\/r\//.test(String(to))); await wait(800); if (!await line('#watch-urgent')) fail('the line did not go with the shorter one'); else say('it went with the shorter one'); } else say('no remakes to press');
    } else {
      await wait(1800); const at = await seen('#mynotes-urgent'); say(`in the box: "${await line()}" ${JSON.stringify(at)}`); if (!at.inView || !at.clear) fail('the line is not all in sight'); say(`under it: "${(await page.locator('#mynotes-says').innerText()).replace(/\s+/g, ' ')}"`); await shot('pressed');
      if (await page.locator('#account[open]').count()) fail('the account panel covers it');
      if (kind === 'signup') { await press('#mynotes-make'); await wait(1500); if (!await page.locator('#account[open]').count()) fail('the second press did not open the account panel'); await shot('second-press'); await page.keyboard.press('Escape'); await wait(300); }
      await home(); await asks(HARM); await wait(1800); say(`harm: "${await line()}"`); await shot('harm'); if (await page.locator('#account[open]').count()) await page.keyboard.press('Escape');
      await home(); await page.fill('#mynotes-box', UNSURE); await wait(1300); if (kind !== 'paused' && await line()) fail('the gentle line before a reel was refused'); await press('#mynotes-make'); await wait(1800); if (await page.locator('#account[open]').count()) { await page.keyboard.press('Escape'); await wait(300); } say(`not sure: "${await line()}"`); await shot('unsure');
      await home(); await page.fill('#mynotes-box', LIPS); await context.setOffline(true); await press('#mynotes-make'); await wait(600); say(`no internet: "${await line()}" / "${await page.locator('#mynotes-says').innerText()}"`); if (!await line()) fail('nothing with no internet'); await context.setOffline(false);
    }
    if (/swelling|be here anymore|swollen since/.test(logged.replace(/^.*writing ".*$/gm, ''))) fail('what was typed is in the log');   // the stand itself says what it writes; the service does not
  } catch (err) { fail(`stopped: ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close(); stand.kill();
  say('ended');
}
for (let i = 0; i < runs.length; i += 4) await Promise.all(runs.slice(i, i + 4).map(visit));
console.log(wrong ? `${wrong} WRONG` : 'ALL FINE'); process.exit(0);
