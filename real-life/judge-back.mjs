// Somebody reads half way down, presses a link, and comes back. Are they where they were? Every long page, three browsers. Looked at only.
process.env.KIT_BRAKE_MS = '420000';
import { finish, sleep, story, together } from './kit.mjs';
const out = process.argv[3], site = 'https://pixelreel.pro', PAGES = ['/', '/how', '/plans', '/claude', '/bank', '/privacy', '/terms', '/press', '/credits', '/watch/offside-rule'];
const harmless = async (c) => {
  await c.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
};
const spot = (p) => p.evaluate(() => {
  const es = [...document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a, main button, main figure')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().top >= 60);
  es.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  const e = es[0];
  return { y: Math.round(scrollY), long: document.documentElement.scrollHeight, top: e ? `${e.localName} "${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 34)}" at ${Math.round(e.getBoundingClientRect().top)}` : 'nothing' };
});
const jump = (p, to) => p.evaluate((t) => window.scrollTo({ top: t, behavior: 'instant' }), to);
const one = (browser, path) => () => story(`${browser.slice(0, 2)}${path.replace(/\W+/g, '-')}`, { who: `${path} in ${browser}`, out, url: site, device: browser === 'firefox' ? { viewport: { width: 390, height: 700 } } : { viewport: { width: 390, height: 700 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, browser, film: false, setup: harmless }, async (s) => {
  const p = s.page, bad = [];
  await p.goto(site + path, { waitUntil: 'load' }); await sleep(2500);
  for (const [name, deep, first] of [['a little way', 900, false], ['half way', 0.5, false], ['to the end, and up again', 900, true]]) {
    bad.push(await s.step(name, async () => {
      const long = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight), to = Math.round(deep < 1 ? long * deep : Math.min(deep, long));
      if (first) for (let y = 0; y <= long; y += 500) { await jump(p, y); await sleep(90); }
      await jump(p, to); await sleep(900); const a = await spot(p);
      await p.evaluate((x) => { const l = document.createElement('a'); l.href = x; document.body.append(l); l.click(); }, path === '/terms' ? '/privacy' : '/terms');
      await p.waitForURL(/terms|privacy/, { timeout: 15000 }); await sleep(1200); await p.goBack(); await sleep(2500); const b = await spot(p);
      return `${Math.abs(b.y - a.y) > 40 && a.top !== b.top ? 'LOST: ' : ''}left at ${a.y} of ${a.long} (${a.top}), back at ${b.y} of ${b.long} (${b.top})`;
    }, { shot: false }));
  }
  s.end(bad.some((x) => /LOST/.test(x)) ? 'annoying' : 'fine', bad.filter((x) => /LOST/.test(x)).join(' || ') || 'where they were');
});
const all = PAGES.flatMap((x) => ['chromium', 'webkit', 'firefox'].map((b) => one(b, x)));
for (let i = 0; i < all.length; i += 5) await together(...all.slice(i, i + 5));
await finish(out); process.exit(0);
