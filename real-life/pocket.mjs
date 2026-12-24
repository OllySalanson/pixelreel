// A phone in a pocket for forty minutes, a browser put to sleep, somebody back in March, and a reel in bed at three in the morning.
import { ask, AS_LIVE, clockAt, finish, line, LAPTOP, madeReel, PHONE, IPHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], later = new URL('./later.mjs', import.meta.url).href;
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500' });
const shift = (page, ms) => page.evaluate((by) => { const Real = Date; window.Date = class Date extends Real { constructor(...g) { if (g.length) super(...g); else super(Real.now() + by); } static now() { return Real.now() + by; } }; const was = performance.now.bind(performance); performance.now = () => was() + by; }, ms);
await together(
  async () => story('pocket-forty-minutes', { who: 'Dan: presses Make it, puts the phone in his pocket, looks again forty minutes later', out, url: here.url }, async (s) => {
    await s.step('Asks', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(1500); });
    let wake; await s.step('Into the pocket: the page is put to sleep', async () => { wake = await s.pocket(); }, { shot: false });
    await sleep(25000);
    await s.step('Forty minutes on, out it comes', async () => { await wake(); await shift(s.page, 40 * 60000); await sleep(1500); return s.look(); });
    for (const n of [3, 6]) await s.step(`${n} seconds of looking`, async () => { await sleep(3000); return s.look(); });
    const l = await s.look();
    s.end(/big-shown|is-playing/.test(l.state) ? 'fine' : 'annoying', JSON.stringify(l).slice(0, 260));
  }),
  async () => story('tab-thrown-away', { who: 'Dan again: the phone was short of room and threw the page away', out, url: here.url }, async (s) => {
    await s.step('Asks', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(1500); });
    await s.step('The phone loads it afresh, forty minutes later', async () => { await sleep(20000); await s.page.reload(); await sleep(3500); return { ...(await s.look()), loud: await s.page.evaluate(() => [...window.__playing].filter((a) => !a.paused).length) }; });
    const l = await s.look();
    s.end(/big-shown|is-playing/.test(l.state) ? 'fine' : 'annoying', `${l.state}, sound ${l.sound ?? 0}`);
  }),
  async () => story('back-in-march', { who: 'Somebody who joined at Christmas, and comes back in March to a site that has moved on', out, url: here.url }, async (s) => {
    let link = '';
    await s.step('At Christmas: joins, makes a reel, saves it', async () => { await signIn(s, 'march@example.org'); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); link = s.page.url(); await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 60000); await sleep(12000); return s.look(); });
    // everything a browser forgets in three months: Safari empties what scripts kept after seven days away; a cookie past its day goes
    const cookies = await s.context.cookies();
    await s.step('What this browser was asked to keep, and for how long', async () => cookies.filter((c) => c.domain === 'localhost').map((c) => `${c.name}: ${c.expires > 0 ? `${Math.round((c.expires - Date.now() / 1000) / 86400)} days` : 'till it closes'}`).join(', '), { shot: false });
    const soon = cookies.filter((c) => c.expires < 0 || c.expires - Date.now() / 1000 < 88 * 86400).map((c) => c.name);
    await s.step('Three months go by, on an iPhone', async () => { await s.page.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); }); const kept = cookies.filter((c) => !soon.includes(c.name)); await s.context.clearCookies(); await s.context.addCookies(kept); return `forgotten: ${soon.join(', ') || 'no cookie'}, and all the page kept`; }, { shot: false });
    await s.step('Types the address', async () => { await s.page.goto(here.url); await sleep(2500); return { ...(await s.look()), account: await s.page.evaluate(() => document.documentElement.dataset.account ?? 'out') }; });
    await s.step('Looks for the reel', async () => { await s.page.goto(`${here.url}/yours`); await sleep(2500); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 260); });
    const mine = (await s.look()).mine;
    if (!mine?.length) { await s.step('Signs in again, as the page asks', async () => { await signIn(s, 'march@example.org'); await s.page.goto(`${here.url}/yours`); await sleep(3000); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 260); }); }
    await s.step('The link sent to a friend at Christmas', async () => { await s.page.goto(link); await sleep(2000); return s.look(); });
    s.end((await s.page.evaluate(() => JSON.parse(localStorage.getItem('pixelreel-mine') ?? '[]').some((r) => r.key))) ? 'fine' : 'lost', 'whether the reel, and the key to delete it, came back');
  }),
  async () => story('march-with-no-account', { who: 'The same, but who never joined', out, url: here.url, device: IPHONE }, async (s) => {
    await s.step('At Christmas: makes a reel', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 60000); await sleep(1500); return s.look(); });
    await s.step('What the page says about keeping it', async () => (await s.page.locator('main').innerText()).split('\n').filter((l) => /keep|save|find|yours|link|account|join|sign/i.test(l)).join(' | ').slice(0, 500), { shot: false });
    await s.step('Eight days on, an iPhone has emptied what the page kept', async () => { await s.page.goto(`${here.url}/yours`); await s.page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await s.page.goto(`${here.url}/yours`); await sleep(1500); return (await s.page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
    s.end('lost', 'the reel is still at its link, but nothing here leads to it, and its key is gone');
  }),
  async () => story('three-in-the-morning', { who: 'Nia, up with the baby, partner asleep beside her, phone at full volume', out, url: here.url }, async (s) => {
    await s.step('Asks', async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(1500); });
    const warned = await s.step('Does anything say it will speak?', async () => (await s.page.locator('main').innerText()).split('\n').filter((l) => /sound|voice|aloud|quiet|mute/i.test(l)).join(' | ') || 'nothing', { shot: false });
    const quiet = await s.step('Is there anything to press for quiet while she waits?', () => s.page.evaluate(() => [...document.querySelectorAll('#watch button, #watch [role=button]')].filter((b) => b.getClientRects().length && /sound|mute|quiet/i.test(b.innerText + (b.getAttribute('aria-label') ?? '') + b.title)).map((b) => `${b.innerText || b.getAttribute('aria-label')} ${b.disabled ? '(off)' : ''}`).join(', ') || 'none'), { shot: false });
    await s.page.touchscreen.tap(200, 780);   // a thumb on the page, as anybody scrolling
    await s.step('It speaks, by itself', async () => { await s.until(() => [...window.__playing].some((a) => !a.paused), null, 60000); return s.look(); });
    await s.step('How quickly she can stop it', async () => { const t = Date.now(); await s.page.locator('#watch .reel-keys button:has-text("Pause"), #watch .reel-keys button').filter({ hasText: /Pause/ }).first().click(); await s.until(() => ![...window.__playing].some((a) => !a.paused)); return `one press, ${Date.now() - t} ms`; });
    s.end('look', `warned: ${warned}; quiet key while waiting: ${quiet}`);
  })
);
await finish(out); await here.stop(); process.exit(0);
