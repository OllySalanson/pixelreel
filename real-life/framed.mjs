// A reel put in somebody else's page, as Put it on my website gives it: a school's page, a blog, a course, a private window, and the
// strict frames some website makers wrap everything in. Another address, so it is a stranger there.
import { createServer } from 'node:http';
import { AS_LIVE, chromium, finish, firefox, LAPTOP, madeReel, sleep, stand, together, webkit } from './kit.mjs';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), id = new URL(made.url).pathname.split('/').pop();
const own = await chromium.launch(), p = await (await own.newContext(LAPTOP)).newPage(); await p.goto(made.url); await sleep(1500);
await p.locator('button:visible').filter({ hasText: 'Put it on my website' }).first().click().catch(() => {}); await sleep(800);
const code = await p.evaluate(() => [...document.querySelectorAll('textarea, code, pre, input')].map((e) => e.value ?? e.innerText).find((t) => /<iframe/.test(t ?? '')) ?? null); console.log(`[framed] the code it gives: ${code}`); await own.close();
const plain = code ?? `<iframe src="${here.url}/r/${id}/embed" width="640" height="480" allow="autoplay; fullscreen"></iframe>`;
const pages = { plain, sandboxed: plain.replace('<iframe', '<iframe sandbox="allow-scripts"'), 'sandbox-same': plain.replace('<iframe', '<iframe sandbox="allow-scripts allow-same-origin"'), narrow: `<div style="width:260px">${plain}</div>` };
const host = createServer((req, res) => { const kind = req.url.slice(1); res.setHeader('content-type', 'text/html'); res.end(`<!doctype html><title>Year 4</title><h1>Year 4, Tuesday</h1><p>Watch this before the lesson.</p>${pages[kind] ?? ''}<p>Then do page 12.</p>`); });
await new Promise((go) => host.listen(8900, go)); const site = 'http://127.0.0.1:8900';
const look = async (who, context, kinds, close) => {
  for (const kind of kinds) {
    const page = await context.newPage(), faults = new Set(); page.on('pageerror', (e) => faults.add(e.message)); page.on('console', (m) => { if (m.type() === 'error') faults.add(m.text().slice(0, 140)); });
    let saw; try {
      await page.goto(`${site}/${kind}`); await sleep(2500); const frame = page.frames().find((f) => /\/embed/.test(f.url())); if (!frame) throw new Error('no frame'); const f = page.frameLocator('iframe');
      const keeps = await frame.evaluate(() => { try { return localStorage ? 'keeps' : 'none'; } catch (e) { return `refused ${e.name}`; } }).catch((e) => e.message);
      await f.locator('.reel-big').first().click({ timeout: 4000 }); await sleep(4000);
      saw = `${keeps}; ${await frame.evaluate(() => { const r = document.querySelector('.reel'), c = r?.querySelector('canvas')?.getBoundingClientRect(); return `${r?.className} ${r?.querySelector('.reel-time')?.innerText ?? ''} "${(r?.querySelector('.reel-words')?.innerText ?? '').slice(0, 50)}" picture ${Math.round(c?.width)}x${Math.round(c?.height)} in ${innerWidth}x${innerHeight}`; })}`;
    } catch (e) { saw = `!! ${e.message.split('\n')[0]}`; }
    await page.screenshot({ path: join(out, `${who}-${kind}.jpg`), type: 'jpeg', quality: 75 }).catch(() => {}); console.log(`[framed] ${who}, ${kind}: ${saw}${faults.size ? ` | faults: ${[...faults].slice(0, 3).join(' ; ')}` : ''}`); await page.close();
  }
  await context.close(); await close?.();
};
const prefs = (set) => { const dir = mkdtempSync(join(tmpdir(), 'framed-')); mkdirSync(join(dir, 'Default'), { recursive: true }); writeFileSync(join(dir, 'Default', 'Preferences'), JSON.stringify({ profile: set })); return chromium.launchPersistentContext(dir, LAPTOP); };
const all = Object.keys(pages);
await together(
  async () => { const b = await chromium.launch(); await look('chrome', await b.newContext(LAPTOP), all, () => b.close()); },
  async () => look('chrome-no-third-party', await prefs({ block_third_party_cookies: true, cookie_controls_mode: 1 }), ['plain', 'sandboxed']),
  async () => { const b = await firefox.launch({ firefoxUserPrefs: { 'network.cookie.cookieBehavior': 1, 'media.autoplay.default': 0 } }); await look('firefox-no-third-party', await b.newContext(LAPTOP), ['plain', 'sandboxed'], () => b.close()); },
  async () => { const b = await webkit.launch(); await look('safari', await b.newContext(LAPTOP), ['plain', 'sandboxed'], () => b.close()); }
);
host.close(); await finish(out); await here.stop(); process.exit(0);
