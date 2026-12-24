// Signing in with other tabs open: which of them undoes it.
import { AS_LIVE, finish, LAPTOP, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const tale = (name, others, how) => () => story(`tabs-${name}`, { who: `Priya with ${others.length} other tabs`, out, url: here.url, device: LAPTOP, film: false }, async (s) => {
  const trail = [];
  s.context.on('response', async (r) => { const p = new URL(r.url()).pathname, c = (await r.headerValues('set-cookie').catch(() => [])).map((x) => x.replace(/=([^;]{0,10})[^;]*/, '=$1..').slice(0, 90)); if (p.startsWith('/account') || p.includes('google') || c.length) trail.push(`${((Date.now() - began) / 1000).toFixed(1)}s ${r.request().method()} ${p} ${r.status()}${r.headers().location ? ` -> ${r.headers().location.slice(0, 80)}` : ''}${c.length ? ` COOKIE ${c.join(' ; ')}` : ''}`); });
  let began = Date.now();
  await s.step('Opens the tabs', async () => { await s.page.goto(here.url); for (const w of others) { const p = await s.context.newPage(); s.watch(p, w); await p.goto(here.url + w); } await sleep(1200); });
  trail.length = 0; began = Date.now();
  await s.step('Signs in, in the first', async () => { if (how === 'front') await s.page.bringToFront(); await s.page.goto(`${here.url}/account/google?back=${encodeURIComponent('/')}`); await s.page.fill('input[name=email]', `${name}@example.org`); await s.page.click('button:has-text("Continue")'); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 15000 }); const u = s.page.url(); await sleep(2500); return `${u} ; now ${s.page.url()} ; bar: ${(await s.page.locator('header').innerText()).replace(/\s+/g, ' ')}`; });
  await s.step('What went on', async () => trail.join(' || '), { shot: false });
  await s.step('The cookies', async () => (await s.context.cookies()).map((c) => `${c.name} on ${c.domain}${c.path}`).join(', '), { shot: false });
  await s.step('Asks who is signed in', () => s.page.evaluate(async () => JSON.stringify(await (await fetch('/account', { cache: 'no-store' })).json()).slice(0, 200)), { shot: false });
  const bar = (await s.page.locator('header').innerText()).replace(/\s+/g, ' ');
  s.end(/signed in/i.test(bar) ? 'fine' : 'lost', bar);
});
await together(tale('none', []), tale('front', [], 'front'), tale('home', ['/', '/']), tale('you', ['/you']), tale('plans', ['/plans']), tale('yours', ['/yours', '/how']), tale('all', ['/', '/', '/yours', '/plans', '/you', '/how'], 'front'));
await finish(out); await here.stop(); process.exit(0);
