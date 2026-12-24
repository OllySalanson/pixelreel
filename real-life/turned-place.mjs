// Mo is half way down a long page and turns his phone on its side. Chrome's engine went to the top of every page. Is that the site, or the test? A plain long page does the same, and the site's page with parts taken away.
// sheet: 330 wide, 4 of them, /./
process.env.KIT_BRAKE_MS = '330000'; process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { createServer } from 'node:http';
const { chromium, webkit, sleep, stand } = await import('./kit.mjs');
const say = (w) => console.log(`[place] ${w}`), here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' });
const PLAIN = (css) => `<!doctype html><meta name=viewport content="width=device-width, initial-scale=1"><title>plain</title><style>body{font:20px/1.5 sans-serif;margin:1rem}${css}</style><h1>A plain long page</h1>${Array.from({ length: 160 }, (_, i) => `<p>Line ${i}. ${'Some ordinary words to read on a long page. '.repeat(3)}</p>`).join('')}`;
createServer((q, a) => { a.setHeader('content-type', 'text/html'); a.end(PLAIN(q.url.includes('smooth') ? 'html{scroll-behavior:smooth}' : '')); }).listen(8899);
const at = (p) => p.evaluate(() => { const e = [...document.querySelectorAll('p, li, h2')].find((x) => { const r = x.getBoundingClientRect(); return r.height > 0 && r.bottom > 120; }); return `${Math.round(scrollY)} "${(e?.innerText ?? '?').replace(/\s+/g, ' ').slice(0, 26)}"`; });
const S = 'http://localhost:8800', P = 'http://localhost:8899';
const TRIES = [['a plain page', `${P}/plain`], ['a plain page that scrolls smoothly', `${P}/smooth`], ['/privacy', `${S}/privacy`], ['/privacy, no scripts', `${S}/privacy`, { js: false }], ['/privacy, not smooth', `${S}/privacy`, { css: 'html{scroll-behavior:auto !important}' }], ['/privacy, no style at all', `${S}/privacy`, { bare: true }], ['/how, not smooth', `${S}/how`, { css: 'html{scroll-behavior:auto !important}' }]];
for (const [name, kind] of [['chrome', chromium], ['safari', webkit]]) { const b = await kind.launch();
  for (const mobile of [true, false]) for (const [what, url, o = {}] of TRIES) { try { const c = await b.newContext({ viewport: { width: 412, height: 783 }, isMobile: mobile, hasTouch: true, bypassCSP: true, javaScriptEnabled: o.js !== false }); const p = await c.newPage(); await p.goto(url); await sleep(1200); if (o.css) await p.addStyleTag({ content: o.css }); if (o.bare) await p.evaluate(() => document.querySelectorAll('link[rel=stylesheet], style').forEach((e) => e.remove())); await sleep(300);
    await p.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' })); await sleep(900); const was = await at(p); await p.setViewportSize({ width: 863, height: 364 }); await sleep(150); const soon = await p.evaluate(() => Math.round(scrollY)); await sleep(1500); const side = await at(p); await p.setViewportSize({ width: 412, height: 783 }); await sleep(1500); say(`${name}${mobile ? ' as a phone' : ' as a small window'}, ${what}: ${was} -> on its side ${soon} then ${side} -> upright ${await at(p)}`); await c.close(); } catch (e) { say(`${name} ${what} !! ${e.message.slice(0, 120)}`); } }
  await b.close(); }
say('== done'); await here.stop(); process.exit(0);
