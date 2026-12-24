// Firefox, and a front page that was dead after Back: a page loaded in a tunnel, or half loaded, then she signs in, then goes back to it. Six orders of the same few things.
import { join } from 'node:path';
import { AS_LIVE, browserOf, finish, LAPTOP, line, signIn, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }), say = (w) => console.log(`[fox-back] ${w}`);
const state = (p) => p.evaluate(() => `${location.pathname} ${document.documentElement.dataset.ready ? 'alive' : 'DEAD'} (${document.readyState}, by ${performance.getEntriesByType('navigation')[0]?.type}, kept whole ${window.__persisted ?? '?'}, Make it ${document.querySelector('.mynotes button[type=submit]')?.disabled ? 'off' : 'on'}, says "${[...document.querySelectorAll('.stuck, [data-stuck], noscript + *')].map((e) => e.innerText).join(' ').slice(0, 80)}")`).catch((e) => `no page: ${e.message.slice(0, 60)}`);
let port = 8840; const tales = [];
for (const tool of ['firefox', 'chromium']) for (const [name, act] of Object.entries({
  'loaded in a tunnel that ends, then signs in, then Back': async (p, c, l) => { l.hole(); const go = p.reload({ timeout: 25000 }).catch(() => {}); await sleep(4000); l.back(); await go; await sleep(1500); await signIn({ page: p, context: c, url: here.url }, `fb${port}@example.org`); await sleep(1500); await p.goBack({ timeout: 8000 }).catch(() => {}); },
  'loaded in a tunnel that ends as another network, then signs in, then Back': async (p, c, l) => { l.hole(); const go = p.reload({ timeout: 25000 }).catch(() => {}); await sleep(4000); l.network(); await go; await sleep(1500); await signIn({ page: p, context: c, url: here.url }, `fb${port}@example.org`); await sleep(1500); await p.goBack({ timeout: 8000 }).catch(() => {}); },
  'signs in, then Back, with a good signal': async (p, c) => { await signIn({ page: p, context: c, url: here.url }, `fb${port}@example.org`); await sleep(1500); await p.goBack({ timeout: 8000 }).catch(() => {}); },
  'signs in, then Back twice': async (p, c) => { await signIn({ page: p, context: c, url: here.url }, `fb${port}@example.org`); await sleep(1500); await p.goBack({ timeout: 8000 }).catch(() => {}); await sleep(1500); await p.goBack({ timeout: 8000 }).catch(() => {}); },
  'Back while the page is half loaded': async (p, c, l) => { await p.goto(`${here.url}/how`); l.slow(300, 60000); const go = p.goto(`${here.url}/plans`, { timeout: 9000 }).catch(() => {}); await sleep(900); await p.goBack({ timeout: 8000 }).catch(() => {}); await go; l.back(); }
})) tales.push(async () => {
  const l = await line(port++), o = { ...LAPTOP, proxy: l.proxy, locale: 'en-GB', timezoneId: 'Europe/London' }, c = await (await browserOf(tool)).newContext(o); await c.addInitScript(() => addEventListener('pageshow', (e) => { window.__persisted = e.persisted; })); const p = await c.newPage(); p.setDefaultNavigationTimeout(20000);
  await p.goto(here.url); await sleep(1200); await act(p, c, l); await sleep(1500); const soon = await state(p); await sleep(9000); say(`${tool}: ${name}: 1.5 s on: ${soon} | 10 s on: ${await state(p)}`); await p.screenshot({ path: join(out, `${tool}-${tales.length}.jpg`), type: 'jpeg', quality: 55 }).catch(() => {}); await c.close(); await l.stop();
});
await Promise.all([0, 1, 2, 3].map(async () => { while (tales.length) await tales.shift()().catch((e) => say(`a tale stopped: ${e.message.split('\n')[0]}`)); }));
await finish(out); await here.stop(); process.exit(0);
