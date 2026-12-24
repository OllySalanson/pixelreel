// About one person in three has an ad blocker, and most blockers hide things by what they are called and stop files by how they are named. The lists people really use are fetched here, and held
// against every page of the site: which of our own keys, panels and files would they take away? Then one person, with every list on at once, asks for a reel.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ask, AS_LIVE, browserOf, finish, LAPTOP, madeReel, PHONE, signIn, sleep, stand, story } from './kit.mjs';
const out = process.argv[3], away = join(process.env.RUNNER_TEMP ?? out, 'blocker'); mkdirSync(away, { recursive: true });
const LISTS = { EasyList: 'https://easylist.to/easylist/easylist.txt', EasyPrivacy: 'https://easylist.to/easylist/easyprivacy.txt', 'Fanboy annoyances': 'https://secure.fanboy.co.nz/fanboy-annoyance.txt', 'Fanboy social': 'https://secure.fanboy.co.nz/fanboy-social.txt', 'EasyList cookies': 'https://secure.fanboy.co.nz/fanboy-cookiemonster.txt',
  uBlock: 'https://ublockorigin.github.io/uAssets/filters/filters.txt', 'uBlock privacy': 'https://ublockorigin.github.io/uAssets/filters/privacy.txt', 'uBlock annoyances': 'https://ublockorigin.github.io/uAssets/filters/annoyances-others.txt', 'uBlock cookies': 'https://ublockorigin.github.io/uAssets/filters/annoyances-cookies.txt',
  'AdGuard base': 'https://filters.adtidy.org/extension/ublock/filters/2.txt', 'AdGuard annoyances': 'https://filters.adtidy.org/extension/ublock/filters/14.txt', 'AdGuard social': 'https://filters.adtidy.org/extension/ublock/filters/4.txt', 'AdGuard mobile': 'https://filters.adtidy.org/extension/ublock/filters/11.txt', 'AdGuard privacy': 'https://filters.adtidy.org/extension/ublock/filters/3.txt', 'Peter Lowe': 'https://pgl.yoyo.org/adservers/serverlist.php?hostformat=adblockplus&showintro=0&mimetype=plaintext' };
const got = await Promise.all(Object.entries(LISTS).map(async ([name, url]) => [name, await fetch(url, { signal: AbortSignal.timeout(20000) }).then((r) => (r.ok ? r.text() : '')).catch(() => '')])), lists = Object.fromEntries(got.filter(([, t]) => t.length > 1000));
execFileSync('npm', ['install', '--prefix', away, '--no-save', '--no-audit', '--no-fund', '--ignore-scripts', '@ghostery/adblocker@2.20.3'], { stdio: 'ignore' });
const { FiltersEngine, Request } = await import(pathToFileURL(join(away, 'node_modules/@ghostery/adblocker/dist/esm/index.js')).href);
const engines = Object.fromEntries(Object.entries(lists).map(([name, text]) => [name, FiltersEngine.parse(text, { enableCompression: false })]));
// what hides something on any site at all: a line that names no site
const hides = Object.fromEntries(Object.entries(lists).map(([name, text]) => [name, text.split('\n').map((l) => l.trim()).filter((l) => /^(\*|~[^#]*)?##[^+^]/.test(l) && !/:(style|remove|has-text|matches-|upward|xpath|min-text|watch-attr|others|contains|-abp-)/.test(l)).map((l) => l.slice(l.indexOf('##') + 2))]));
console.log(`[adblock] ${Object.keys(lists).length} lists: ${Object.entries(hides).map(([n, h]) => `${n} ${h.length} hiding rules`).join(', ')}`);
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }), made = await madeReel(here.url);
const context = await (await browserOf()).newContext({ ...LAPTOP, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(), asked = new Map(), s = { page, context, url: here.url };
page.on('request', (r) => { const u = new URL(r.url()); if (u.port === '8800') asked.set(u.pathname.replace(/\/r\/[^/.]+/, '/r/abc').replace(/^\/v\/[^/]+/, '/v/0123456789ab') + u.search, r.resourceType()); });
const found = new Map(), look = async (where) => {
  for (const [name, rules] of Object.entries(hides)) for (const hit of await page.evaluate((all) => { const hits = []; for (const sel of all) { let els; try { els = document.querySelectorAll(sel); } catch { continue; } for (const el of [...els].slice(0, 3)) { const r = el.getBoundingClientRect(); hits.push([sel, `<${el.localName}${el.id ? `#${el.id}` : ''}${el.className && typeof el.className === 'string' ? `.${el.className.trim().replace(/\s+/g, '.')}` : ''}>`, r.width > 0 && r.height > 0 ? `${Math.round(r.width)}x${Math.round(r.height)} on show` : 'not on show just now', (el.innerText ?? '').replace(/\s+/g, ' ').slice(0, 60)]); } } return hits; }, rules)) {
    const key = `${hit[0]} -> ${hit[1]}`; if (!found.has(key)) found.set(key, { lists: new Set(), where: new Set(), size: hit[2], text: hit[3] }); found.get(key).lists.add(name); found.get(key).where.add(where); }
};
const visit = async (path, name = path) => { await page.goto(here.url + path).catch(() => {}); await sleep(900); await look(name); };
for (const path of ['/', '/how', '/yours', '/claude', '/app', '/press', '/privacy', '/terms', '/plans', '/bank', '/credits', '/offline', '/nothing-here', '/account/delete', '/you', '/stop']) await visit(path);
await visit(new URL(made.url).pathname, 'a reel'); await page.keyboard.press('Space'); await sleep(2500); await look('a reel playing'); await visit(`${new URL(made.url).pathname}/embed`, 'a reel in a frame');
await signIn(s, 'norman-blocks@example.org'); await sleep(900); await look('signed in'); await visit('/you', 'the account'); await visit('/plans', 'prices, signed in');
await visit('/'); await ask(page, 'My first morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 12000 }).catch(() => {}); await look('a reel being made'); await sleep(6000); await look('a reel just made');
console.log(`[adblock] things on our pages a list would hide: ${found.size}`);
for (const [key, f] of found) console.log(`[adblock] HIDES ${key} (${f.size}: "${f.text}") on ${[...f.where].slice(0, 4).join(', ')}${f.where.size > 4 ? ` and ${f.where.size - 4} more` : ''} | ${[...f.lists].join(', ')}`);
let stopped = 0; const types = { document: 'main_frame', stylesheet: 'stylesheet', script: 'script', image: 'image', font: 'font', media: 'media', fetch: 'xmlhttprequest', xhr: 'xmlhttprequest', iframe: 'sub_frame', manifest: 'other' };
const more = [['https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', 'script'], ['https://www.googletagmanager.com/gtag/js?id=G-MJV7K1QL78', 'script']];
for (const [path, type] of [...[...asked].map(([p, t]) => [`https://pixelreel.pro${p}`, t]), ...more]) for (const [name, engine] of Object.entries(engines)) { const m = engine.match(Request.fromRawDetails({ url: path, sourceUrl: 'https://pixelreel.pro/', type: types[type] ?? 'other' })); if (m.match) { stopped++; console.log(`[adblock] STOPS ${path} (${type}) by ${m.filter?.toString()} | ${name}`); } }
console.log(`[adblock] ${asked.size} of our own addresses held to the lists, ${stopped} stopped`);
// and with everything on at once
const css = [...new Set(Object.values(hides).flat())];
await story('adblock-everything', { who: 'Norman, with every list there is switched on', out, url: here.url, device: PHONE }, async (n) => {
  await n.context.route('**/*', (route) => { const r = route.request(), u = new URL(r.url()), as = u.hostname === 'localhost' ? `https://pixelreel.pro${u.pathname}${u.search}` : r.url(); return Object.values(engines).some((e) => e.match(Request.fromRawDetails({ url: as, sourceUrl: 'https://pixelreel.pro/', type: types[r.resourceType()] ?? 'other' })).match) && r.resourceType() !== 'document' ? route.abort('blockedbyclient') : route.fallback(); });
  await n.context.addInitScript((all) => { const go = () => { const sheet = new CSSStyleSheet(); for (const sel of all) try { sheet.insertRule(`${sel} { display: none !important; }`); } catch { /* not plain */ } document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; }; if (document.documentElement) go(); else addEventListener('DOMContentLoaded', go); }, css);
  await n.step('Opens the site', async () => { await n.page.goto(here.url); await sleep(1500); return JSON.stringify(await n.look()).slice(0, 300); });
  await n.step('Asks, and presses Make it', async () => { await ask(n.page, 'My first morning at the cafe'); await n.page.waitForURL(/\/r\//, { timeout: 12000 }); await sleep(7000); return JSON.stringify(await n.look()).slice(0, 300); });
  await n.step('Presses Send it', async () => { const k = n.page.locator('button:visible, a:visible').filter({ hasText: /^Send it/ }).first(); if (!(await k.count())) return 'no Send it to be seen'; await k.click(); await sleep(1500); return JSON.stringify(await n.look()).slice(0, 300); });
  await n.step('Opens the prices', async () => { await n.page.goto(`${here.url}/plans`); await sleep(1500); return JSON.stringify(await n.look()).slice(0, 300); });
  n.end('look', 'what is missing');
});
await finish(out); await here.stop(); process.exit(0);
