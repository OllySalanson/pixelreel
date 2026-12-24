// Edith, 81, double-clicks everything, as she was taught to in 1998: two quick presses on the same spot, on every key that matters.
import { ask, AS_LIVE, finish, LAPTOP, madeReel, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', PIXELREEL_REELS_PLAN_FREE: '9/month' });
const twice = (phone) => async (s, find, gap = 190) => {
  const el = typeof find === 'string' ? s.page.locator(find).first() : find.first();
  await el.waitFor({ state: 'visible', timeout: 15000 }); await el.scrollIntoViewIfNeeded(); await sleep(250);
  const b = await el.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  const what = () => s.page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py)?.closest('a, button, input, textarea, canvas, [role=button]'); return e ? (e.getAttribute('aria-label') || e.innerText || e.id || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 50) : 'nothing'; }, [x, y]);
  const one = await what();
  if (phone) await s.page.touchscreen.tap(x, y); else { await s.page.mouse.move(x, y); await s.page.mouse.down({ clickCount: 1 }); await s.page.mouse.up({ clickCount: 1 }); }
  await sleep(gap);
  const two = await what().catch(() => 'the next page');
  if (phone) await s.page.touchscreen.tap(x, y); else { await s.page.mouse.down({ clickCount: 2 }); await s.page.mouse.up({ clickCount: 2 }); }
  await sleep(2500);
  return `first press on "${one}", second on "${two}"`;
};
const posts = (s) => { const got = []; s.page.on('request', (r) => { if (!['GET', 'HEAD'].includes(r.method())) got.push(`${r.method()} ${new URL(r.url()).pathname.replace(/[A-Za-z0-9_-]{22}/, '<id>')}`); }); return got; };
const tale = (kind, device) => () => story(`double-${kind}`, { who: `Edith, 81, double-pressing everything on her ${kind}`, out, url: here.url, device }, async (s) => {
  const press = twice(kind === 'phone'), sent = posts(s), since = () => sent.splice(0).join(', ') || 'nothing sent';
  const text = async (q = 'main') => (await s.page.locator(q).first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 260);
  await s.step('Signs in', () => signIn(s, `edith-${kind}@example.org`));
  await sleep(1200); since();
  await s.step('Make it, twice', async () => { await s.page.locator('#mynotes-box').fill('My first morning at the cafe'); await sleep(300); const p = await press(s, '#mynotes-make'); await sleep(2500); return `${p}; ${since()}; ${JSON.stringify(await s.look()).slice(0, 200)}`; });
  await s.step('Waits', async () => { await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 60000); await sleep(1000); });
  await s.step('Play, twice', async () => { const b = s.page.locator('#watch .reel-big'); const p = await b.isVisible() ? await press(s, b) : 'it was playing by itself'; return `${p}; ${(await s.look()).state}`; });
  await s.step('Pause, twice', async () => `${await press(s, s.page.locator('#watch .reel-keys button').filter({ hasText: /Pause|Play/ }))}; ${(await s.look()).state}`);
  await s.step('Turn sound off, twice', async () => `${await press(s, s.page.locator('#watch .reel-keys button').filter({ hasText: /sound/ }))}; ${await text('#watch .reel-keys')}`);
  await s.step('Fill the screen, twice', async () => { const p = await press(s, '#watch .reel-full'); return `${p}; filling: ${await s.page.evaluate(() => Boolean(document.fullscreenElement) || document.querySelector('#watch .reel').classList.contains('is-full'))}`; });
  await s.page.keyboard.press('Escape'); await s.page.evaluate(() => document.exitFullscreen?.().catch(() => {})); await sleep(600);
  await s.step('Send it, twice', async () => { const p = await press(s, s.page.locator('button:has-text("Send it")')); return `${p}; panel: ${(await s.look()).panel}`; });
  since();
  await s.step('Your reels: Delete, twice', async () => { await s.page.goto(`${here.url}/yours`); await sleep(2000); const p = await press(s, s.page.locator('main button, main a').filter({ hasText: /Delete/ })); return `${p}; ${since()}; ${await text()}`; });
  await s.step('Rename, twice', async () => { await s.page.goto(`${here.url}/yours`); await sleep(2000); const k = s.page.locator('main button, main a').filter({ hasText: /Rename/ }); if (!(await k.count())) return 'THE REEL IS GONE'; return `${await press(s, k)}; ${await text()}`; });
  await s.step('Prices: Choose, twice', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); since(); const p = await press(s, '[data-choose]'); return `${p}; at ${s.page.url().replace(/^http:\/\/localhost:/, '')}; ${since()}; ${await text()}`; });
  await s.step('Pay, twice', async () => { if (!s.page.url().includes('/plans')) return 'already on the page to pay on'; await s.page.goto(`${here.url}/plans`); await sleep(1500); await s.page.locator('[data-choose]').first().click(); await sleep(500); since(); const p = await press(s, '#till-go'); await sleep(1000); return `${p}; ${since()}; at ${s.page.url().slice(0, 50)}`; });
  if (await s.page.locator('#pays').isVisible().catch(() => false)) await s.step('Pays there', async () => { await s.page.click('#pays'); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 10000 }); await sleep(2500); since(); return text(); });
  await s.step('Account: Stop paying, twice', async () => { await s.page.goto(`${here.url}/you`); await sleep(2000); const p = await press(s, s.page.locator('button:has-text("Stop paying")')); return `${p}; ${since()}; ${await text()}`; });
  await s.step('Account: Close account, twice', async () => { await s.page.goto(`${here.url}/you`); await sleep(2000); since(); const p = await press(s, s.page.locator('button:has-text("Close account")')); return `${p}; ${since()}; ${await text()}`; });
  await s.step('What is left', async () => { await s.page.goto(`${here.url}/you`); await sleep(2000); return text(); });
  s.end('look', 'judged from what each second press did');
});
await together(tale('laptop', LAPTOP), tale('phone', PHONE));
await finish(out); await here.stop(); process.exit(0);
