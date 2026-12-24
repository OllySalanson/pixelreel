// Sent too soon: Bea copies the link the second she presses Make it, and her friend opens it while it is still being written (and the chat app fetches its little picture only once, then).
// Then: a school filter that answers "blocked" in our place, on a tablet that goes home. And the page that says there is no internet, when the internet comes back.
import { ask, AS_LIVE, browserOf, finish, IPHONE, LAPTOP, line, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', PIXELREEL_FLOW_PACE: process.env.PACE ?? '1' });
const text = (page, n = 260) => page.evaluate((most) => `"${document.title}" ${(document.querySelector('main') ?? document.body).innerText.replace(/\s+/g, ' ').slice(0, most)}`, n);
const { writeFileSync } = await import('node:fs'); let cards = 0;
const card = async (url) => { const r = await fetch(url, { headers: { 'user-agent': 'WhatsApp/2.23.20.0' } }), h = await r.text(), tag = (n) => (h.match(new RegExp(`<meta (?:property|name)="${n}" content="([^"]*)"`)) ?? [])[1] ?? '-'; const pic = tag('og:image'), p = pic === '-' ? null : await fetch(pic.replace(/^https?:\/\/[^/]+/, here.url)).catch(() => null); return `${r.status} title "${tag('og:title')}" words "${tag('og:description')}" picture ${pic.replace(/^https?:\/\/[^/]+/, '').replace(/[\w-]{22}/, '<id>')} ${p?.status} ${p ? ((b) => { writeFileSync(`${out}/card-${++cards}.png`, Buffer.from(b)); return b.byteLength; })(await p.arrayBuffer()) : 0} bytes, kept for ${r.headers.get('cache-control')}`; };
const BLOCKED = '<!doctype html><html><head><title>Blocked by your school</title></head><body><main><h1>This page is blocked</h1><p>Category: Games. Ask your teacher.</p></main></body></html>';
await together(
  () => story('sent-too-soon', { who: 'Bea sends the link the second she presses Make it, and Jo opens it at once', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Bea presses Make it, and copies the address', async () => { await s.page.goto(here.url); await sleep(800); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 12000, waitUntil: 'commit' }); s.link = s.page.url().split('#')[0]; return s.link.replace(/[\w-]{22}/, '<id>'); });
    await s.step('What the chat app shows for it, fetched at once', () => card(s.link));
    const jo = await (await (await browserOf()).newContext({ ...IPHONE, locale: 'en-GB', timezoneId: 'Europe/London' })).newPage();
    await s.step('Jo opens it', async () => { await jo.goto(s.link); await sleep(700); return text(jo, 300); }, { on: jo });
    await s.step('Jo waits, touching nothing', async () => { const t = Date.now(); while (Date.now() - t < 30000 && !/^(Ready|Your|Sound)/.test(await jo.evaluate(() => (/^Making/.test(document.title) ? 'no' : document.title + ' ' + document.querySelector('#watch .reel')?.className).replace(/^/, 'Your ').replace(/^Your no$/, 'no')))) await sleep(500); return `${Math.round((Date.now() - t) / 1000)} s: ${await text(jo, 300)}`; }, { on: jo });
    await s.step('Jo presses Play', async () => { await jo.locator('#watch .reel-big').tap({ timeout: 5000 }); await sleep(4000); return jo.evaluate(() => `${document.querySelector('#watch .reel')?.className} ${document.querySelector('#watch .reel-time')?.innerText} "${document.querySelector('#watch .reel-words')?.innerText}"`); }, { on: jo });
    await s.step('What the chat app would show now', () => card(s.link));
    await s.step('And ten seconds on, once its video may be made', async () => { await sleep(10000); return card(s.link); });
    s.end('look', 'what Jo sees, and what the chat keeps for ever');
  }),
  () => story('school-filter-goes-home', { who: 'A school tablet: the filter answers in our place with its own page, once. At home the wifi is slow', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    const l = await line(8850), c = await (await browserOf()).newContext({ ...LAPTOP, proxy: l.proxy, locale: 'en-GB' }), page = await c.newPage(); page.setDefaultTimeout(15000);
    await s.step('First visit, before the filter knows us', async () => { await page.goto(here.url); await sleep(3000); return text(page, 90); }, { on: page });
    await s.step('Next lesson, the filter answers with its page (as good: 200)', async () => { l.state.instead = (row) => (/^\/(r\/.*)?$/.test(row.path) || row.path === '/how' ? [200, 'text/html', BLOCKED] : null); await page.goto(here.url).catch(() => {}); await sleep(1500); const a = await text(page, 60); await page.goto(`${here.url}/how`).catch(() => {}); await sleep(1500); return `${a} | How it works: ${await text(page, 60)}`; }, { on: page });
    await s.step('At home, no filter, a very slow evening', async () => { l.state.instead = null; l.slow(11000); const t = Date.now(); page.goto(here.url).catch(() => {}); const saw = []; for (let i = 0; i < 30; i++) { await sleep(1000); const w = await Promise.race([page.evaluate(() => document.title).catch(() => 'changing'), sleep(900).then(() => 'busy')]); if (saw.at(-1)?.[1] !== w) saw.push([Math.round((Date.now() - t) / 1000), w]); } await page.screenshot({ path: `${out}/slow-evening.jpg`, type: 'jpeg' }).catch(() => {}); return saw.map(([a, w]) => `${a} s: ${w}`).join(' | '); }, { on: page });
    await s.step('Loads it again', async () => { l.slow(0); await sleep(9000); await page.reload().catch(() => {}); await sleep(1500); return text(page, 90); }, { on: page });
    await s.step('On the bus, no internet, front page and How it works', async () => { l.hole(); l.network(); l.hole(); await l.stop(); await page.goto(here.url).catch(() => {}); await sleep(1500); const a = await text(page, 90); await page.goto(`${here.url}/how`).catch(() => {}); await sleep(1500); return `${a} | ${await text(page, 90)}`; }, { on: page });
    s.end('look', 'whether a page that is not ours is ever shown as ours');
  }),
  () => story('internet-comes-back', { who: 'Norman opens Your account with the router off, then turns it on', out, url: here.url, device: PHONE, film: false }, async (s) => {
    const l = await line(8851), c = await (await browserOf()).newContext({ ...PHONE, proxy: l.proxy, locale: 'en-GB' }), page = await c.newPage(); page.setDefaultTimeout(15000);
    await s.step('He has been here before', async () => { await page.goto(here.url); await sleep(3000); return text(page, 60); }, { on: page });
    await s.step('The router is off. He opens How it works', async () => { await l.stop(); await c.setOffline(true); await page.goto(`${here.url}/how`).catch(() => {}); await sleep(1500); return text(page, 160); }, { on: page });
    const back = await line(8851);
    await s.step('It comes back. He touches nothing for ten seconds', async () => { await c.setOffline(false); await sleep(10000); return `${await page.evaluate(() => location.pathname)} ${await text(page, 160)}`; }, { on: page });
    await back.stop(); s.end('look', 'whether the page finds out by itself');
  })
);
await finish(out); await here.stop(); process.exit(0);
