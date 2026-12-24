// A bike shop pays for the big plan, puts its own name and logo on, sends a reel to a customer; the next month its card is refused; it puts that right, or it closes. No real card, no real Stripe.
import { writeFileSync } from 'node:fs';
import { AS_LIVE, ask, chromium, finish, IPHONE, LAPTOP, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], env = { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' };
const [a, b] = await Promise.all([stand(8800, env), stand(8810, env)]);
const logos = await (async () => { const br = await chromium.launch(), p = await br.newPage(); const made = await p.evaluate(() => { const c = (w, h, draw, type) => { const k = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = k.getContext('2d'); draw(g, w, h); return k.toDataURL(type).split(',')[1]; };
  const wheel = (g, w, h) => { g.lineWidth = h / 12; g.strokeStyle = '#111'; for (const x of [0.25, 0.75]) { g.beginPath(); g.arc(w * x, h * 0.62, h * 0.28, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(w * 0.25, h * 0.62); g.lineTo(w * 0.45, h * 0.25); g.lineTo(w * 0.75, h * 0.62); g.stroke(); };
  return { clear: c(900, 420, wheel, 'image/png'), photo: c(4000, 3000, (g, w, h) => { g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, w, h); wheel(g, w, h); }, 'image/jpeg') }; }); await br.close(); return made; })();
const text = (p, q = 'main', n = 420) => p.evaluate(([sel, most]) => (document.querySelector(sel)?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, most), [q, n]);
const account = (s, st) => async () => { await s.page.goto(`${st.url}/you`); await sleep(2300); return `${await text(s.page, '#you-cards', 620)} | wide ${await s.page.evaluate(() => document.documentElement.scrollWidth > innerWidth ? 'TOO WIDE' : 'fits')}`; };
const joins = (s, st, name) => signIn({ ...s, url: st.url }, name);
const pays = async (s, st) => { await s.page.goto(`${st.url}/plans`); await sleep(1500); await s.page.locator('[data-choose]:visible').last().click(); await sleep(900); await s.page.locator('#till-go').click(); await s.page.waitForSelector('#pays', { timeout: 12000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.origin === st.url, { timeout: 12000 }); await sleep(3000); return text(s.page, 'body', 360); };
const makes = async (s, st, words) => { await s.page.goto(st.url); await sleep(1500); await ask(s.page, words); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await s.until(() => document.querySelector('main .reel')?.pixelreel?.player && !document.querySelector('main .reel').matches('.is-waiting'), null, 70000); await sleep(1200); return s.page.url(); };
const toEnd = async (p) => { await p.evaluate(() => { const r = document.querySelector('.reel').pixelreel; (r.playing ?? r.play)?.call?.(r); }); for (let i = 0; i < 30; i++) { if (await p.evaluate(() => document.querySelector('.reel').pixelreel.player.ended)) break; await p.keyboard.press('ArrowRight'); await sleep(350); } await sleep(4600); return p.evaluate(() => { const r = document.querySelector('.reel'), seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; return `ended ${r.pixelreel.player.ended} | class ${r.className} | after ${r.dataset.after} | end says "${(document.querySelector('.reel-end')?.innerText ?? '').replace(/\s+/g, ' ')}" | theirs ${seen(document.querySelector('.reel-end .reel-by'))} | logo ${[...document.querySelectorAll('.reel-end img')].map((i) => `${i.naturalWidth}x${i.naturalHeight} shown ${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)}`).join() || 'none'}`; }); };
const refusedNextMonth = async (s, st, port) => { await s.page.goto(`${st.url}/you`); await sleep(1800); await s.page.locator('#till-card').click(); await s.page.waitForURL((u) => u.port === String(port + 2), { timeout: 10000 }); await s.page.click('#refused-card, a:has-text("refused")'); await sleep(1500); await s.page.goto(`http://localhost:${port + 2}/month`); await sleep(2500); return text(s.page, 'body', 200); };
const nameIt = async (s, st, logo, name, web, type) => { await s.page.goto(`${st.url}/you`); await sleep(2000); await s.page.locator('#own-end-key').click(); await sleep(900); await s.step('Name and logo: as it opens', () => text(s.page, '#own-end', 300)); await s.page.fill('#own-end-name', name); await s.page.fill('#own-end-web', web); await s.page.locator('#own-end-file').setInputFiles({ name: `logo.${type === 'image/png' ? 'png' : 'jpg'}`, mimeType: type, buffer: Buffer.from(logo, 'base64') }); await sleep(2500); await s.step('Filled in, before Save', () => text(s.page, '#own-end', 300)); await s.page.locator('#own-end-form button[type=submit]').click(); await sleep(2500); return text(s.page, 'main', 420); };
await together(
  () => story('bike-shop', { who: 'Dev, who has a bike shop, on an Android phone', out, url: a.url, device: PHONE }, async (s) => {
    await s.step('Joins', () => joins(s, a, 'dev@example.org'), { shot: false });
    await s.step('Pays for the big plan', () => pays(s, a));
    await s.step('Account', account(s, a));
    await s.step('Puts the shop\'s name and logo on', () => nameIt(s, a, logos.clear, 'Dev\'s Bikes & Repairs of Shoreham', 'devsbikes.example', 'image/png'));
    const at = await s.step('Makes a reel', () => makes(s, a, 'How to look after your bike chain in winter'));
    await s.step('Watches it to its end', () => toEnd(s.page));
    const c = await s.context.browser().newContext({ ...IPHONE, locale: 'en-GB', timezoneId: 'Europe/London' }), p = await c.newPage(); s.watch(p, 'customer: ');
    await s.step('A customer opens it', async () => { await p.goto(at); await sleep(3000); return `${await text(p, 'main', 300)}`; }, { on: p });
    await s.step('And watches to its end', () => toEnd(p), { on: p });
    await s.step('The frame on the shop\'s own website', async () => { const f = await c.newPage(); await f.setViewportSize({ width: 390, height: 300 }); await f.goto(`${at}/embed`); await sleep(2500); const saw = await toEnd(f).catch((e) => e.message.split('\n')[0]); await f.screenshot({ path: `${s.dir}/embed-end.jpg`, type: 'jpeg' }); return saw; }, { on: p });
    await c.close();
    await s.step('Next month the card is refused', () => refusedNextMonth(s, a, 8800));
    await s.step('Account', account(s, a));
    await s.step('Prices', async () => { await s.page.goto(`${a.url}/plans`); await sleep(1800); return text(s.page, 'main', 500); });
    await s.step('Asks for another reel all the same', async () => { await s.page.goto(a.url); await sleep(1500); await ask(s.page, 'How to mend a puncture'); await sleep(4500); return `${s.page.url().replace(a.url, '')} | ${await text(s.page, 'main', 320)} | panel ${await text(s.page, 'dialog[open]', 300)}`; });
    await s.step('Its end', async () => { if (!s.page.url().includes('/r/')) return 'no reel'; await s.until(() => document.querySelector('main .reel')?.pixelreel?.player && !document.querySelector('main .reel').matches('.is-waiting'), null, 70000); return toEnd(s.page); });
    await s.step('Changes the card to one that pays', async () => { await s.page.goto(`${a.url}/you`); await sleep(1800); await s.page.locator('#till-card').click(); await s.page.waitForURL((u) => u.port === '8802', { timeout: 10000 }); await s.page.click('#pays'); await sleep(1500); if (!s.page.url().includes('8800')) { const back = s.page.locator('a').last(); await back.click().catch(() => {}); await sleep(2000); } return `${s.page.url().slice(0, 40)} ${await text(s.page, 'body', 400)}`; });
    await s.step('Account again', account(s, a));
    writeFileSync(`${s.dir}/stand.log`, a.log.join('\n').slice(-6000)); s.end('look', a.log.filter((l) => /Subject|subject/.test(l)).slice(-6).join(' ; '));
  }),
  () => story('shop-gives-up', { who: 'Another shop, on a laptop: the card is refused, and they close the account', out, url: b.url, device: LAPTOP }, async (s) => {
    await s.step('Joins', () => joins(s, b, 'asha@example.org'), { shot: false });
    await s.step('Pays for the big plan', () => pays(s, b));
    await s.step('Puts the name and a photo of the sign on', () => nameIt(s, b, logos.photo, 'Asha\'s Alterations', 'https://www.ashas-alterations.example/shop?x=1', 'image/jpeg'));
    const at = await s.step('Makes a reel', () => makes(s, b, 'How to measure your inside leg'));
    await s.step('Its end, on a laptop', () => toEnd(s.page));
    await s.step('Next month the card is refused', () => refusedNextMonth(s, b, 8810));
    await s.step('Account', account(s, b));
    await s.step('Presses Close account', async () => { await s.page.locator('#you-close').click(); await sleep(1500); return `${await text(s.page, '#you-in-line', 420)} | the two keys: ${await s.page.evaluate(() => ['you-close', 'you-keep'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return `${id} ${Math.round(r.top)} to ${Math.round(r.bottom)}`; }).join(', '))} of 650`; });
    await s.step('Yes, close it', async () => { await s.page.locator('#you-close').click(); await sleep(3500); return `${s.page.url().replace(b.url, '')} | ${await text(s.page, 'body', 420)}`; });
    await s.step('Their reel, by its link', async () => { await s.page.goto(at); await sleep(2500); return `${await text(s.page, 'main', 260)} || ${await toEnd(s.page)}`; });
    await s.step('Stripe goes on to the next month', async () => { const p = await s.context.newPage(); await p.goto('http://localhost:8812/month'); await sleep(1500); const t = await text(p, 'body', 200); await p.close(); return `${t} | ${b.log.filter((l) => /charge|paid|Subject|refus|plan/i.test(l)).slice(-5).join(' ; ').slice(0, 500)}`; });
    await s.step('Changes their mind, and signs in again', async () => { await joins(s, b, 'asha@example.org'); await s.page.goto(`${b.url}/you`); await sleep(2300); return text(s.page, '#you-cards', 500); });
    writeFileSync(`${s.dir}/stand.log`, b.log.join('\n').slice(-6000)); s.end('look', b.log.filter((l) => /Subject|subject/.test(l)).slice(-6).join(' ; '));
  })
);
await finish(out); await a.stop(); await b.stop(); process.exit(0);
