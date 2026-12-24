// Back after signing out, in Safari's engine, on the merged site: as it is, and with the browser told on the form too, not only on the box, never to fill it in again.
import { AS_LIVE, browserOf, finish, IPHONE, LAPTOP, signIn, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const DAD = 'How do I tell my daughter I have lost my job MARMALADE', say = (w) => console.log(`[break3] ${w}`), box = (p) => p.locator('.mynotes textarea').first();
const tales = [];
for (const tool of ['webkit', 'firefox', 'chromium']) for (const [name, device] of [['laptop', LAPTOP], ['phone', IPHONE]]) for (const mended of [false, true]) tales.push(async () => {
  if (tool === 'firefox' && name === 'phone') return;
  const o = { ...device, locale: 'en-GB', timezoneId: 'Europe/London' }, c = await (await browserOf(tool)).newContext(o), p = await c.newPage(); let forms = 0;
  if (mended) await c.route((u) => u.origin === here.url && u.pathname === '/', async (r) => { if (r.request().resourceType() !== 'document') return r.fallback(); const res = await r.fetch().catch(() => null); if (!res) return r.fallback(); if (!/html/.test(res.headers()['content-type'] ?? '')) return r.fulfill({ response: res }); const was = await res.text(), now = was.replace(/<form(?=[^>]*mynotes)(?![^>]*autocomplete)/g, '<form autocomplete="off"'); if (now !== was) forms++; await r.fulfill({ response: res, body: now }); });
  await p.goto(here.url); await sleep(800); await signIn({ page: p, context: c, url: here.url }, `b3${tool}${name}${mended}@example.org`); await p.goto(here.url); await sleep(1500); await box(p).fill(DAD); await sleep(800); await p.goto(`${here.url}/you`); await sleep(1500);
  await p.locator('main button:visible').filter({ hasText: /^Sign out/ }).first().click(); await sleep(2500); for (let i = 0; i < 4 && new URL(p.url()).pathname !== '/'; i++) { await p.goBack().catch(() => {}); await sleep(2500); }
  say(`${tool}, ${name}, ${mended ? `the form told too (${forms} pages)` : 'as it is'}: after Back the box says "${await box(p).inputValue()}"`); await c.close();
});
await Promise.all([0, 1, 2, 3].map(async () => { while (tales.length) await tales.shift()().catch((e) => say(`a tale stopped: ${e.message.split('\n')[0]}`)); }));
await finish(out); await here.stop(); process.exit(0);
