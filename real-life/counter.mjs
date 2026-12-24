// What the site hands to Google's counter. Google's own script is never fetched (every test browser blocks it): an empty one stands in for it, and everything the site's pages push for it to send is read here.
// Bea makes a reel, plays it, sends it, downloads its video, puts it on her website, presses a page it took its facts from, and uses an email's links. Is her reel's address, its name, her words or a link's secret in any message?
import { AS_LIVE, ask, chromium, finish, LAPTOP, sleep, stand } from './kit.mjs';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as at } from 'node:path';
const on = at(tmpdir(), 'counting-on.mjs');   // the stand never counts: switched on here, with a made-up number
writeFileSync(on, `import { registerHooks } from 'node:module'; registerHooks({ load(url, context, next) { const got = next(url, context); if (!url.endsWith('scripts/flow-stand.mjs')) return got; const was = String(got.source), now = was.replace('createService({ reels: made,', "createService({ counting: 'G-MADEUP1234', reels: made,"); if (now === was) console.log('COUNTING IS STILL OFF'); return { ...got, source: now }; } });`);
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500', PIXELREEL_FLOW_PACE: '0.3' }, { preload: on }), say = (w) => console.log(`[counter] ${String(w).slice(0, 700)}`);
const b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE challenges.cloudflare.com', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ ...LAPTOP, locale: 'en-GB', timezoneId: 'Europe/London', acceptDownloads: true });
const sent = []; let now = 'opening';
let asked = 0;
await c.route((u) => u.hostname !== 'localhost', (r) => { const u = new URL(r.request().url()); if (u.hostname === 'challenges.cloudflare.com') return r.continue(); if (u.hostname === 'www.googletagmanager.com') { asked++; return r.fulfill({ contentType: 'text/javascript', body: '' }); } return r.abort(); });
await c.exposeFunction('pushedToGoogle', (all) => { sent.push({ now, at: 'the site', all }); });
await c.addInitScript(() => { const kept = []; kept.push = function (...items) { for (const one of items) window.pushedToGoogle(JSON.stringify([...one], (k, v) => (typeof v === 'function' ? 'fn' : v))); return Array.prototype.push.apply(this, items); }; window.dataLayer = kept; });
const tidyId = (w) => String(w ?? '').replace(/[\w-]{22}/g, '<id>'), p = await c.newPage(), secrets = {}; p.setDefaultTimeout(9000); p.on('dialog', (d) => d.dismiss().catch(() => {}));
const step = async (what, fn) => { now = what; try { const r = await fn(); await sleep(2500); const mine = sent.filter((s) => s.now === what); say(`${what}: ${r ?? ''} | ${mine.length} messages: ${[...new Set(mine.flatMap((s) => [...s.all.matchAll(/^\["event","([\w.]+)"/g)].map((m) => m[1])))].join(', ')}`); } catch (e) { say(`${what}: could not: ${e.message.split('\n')[0]}`); } };
await step('opens the front page', async () => { await p.goto(here.url); await sleep(5000); });
await step('makes one', async () => { await ask(p, 'What are the latest scores ZEBRAFISH'); await p.waitForURL(/\/r\//, { timeout: 40000 }); for (let i = 0; i < 100 && await p.evaluate(() => Boolean(document.querySelector('.reel.is-waiting'))); i++) await sleep(400); secrets['the reel\'s address'] = new URL(p.url()).pathname.split('/')[2]; secrets['its name'] = await p.evaluate(() => document.querySelector('h1').innerText); return `it is called "${secrets['its name']}"`; });
await step('loads its page again', () => p.reload().then(() => sleep(5000)));
await step('plays it', async () => { await p.locator('.reel-big:visible').first().click(); await sleep(5000); });
await step('presses Send it', async () => { await p.locator('button:visible, a:visible').filter({ hasText: /^Send it/ }).first().click(); await sleep(6000); return `links in it: ${await p.evaluate(() => [...document.querySelectorAll('dialog[open] a, dialog[open] button')].map((a) => `${a.innerText.trim()} ${a.getAttribute('href') ?? ''}`).join(' ; ').replace(/[\w-]{22}/g, '<id>'))}`; });
await step('presses Download video', async () => { const d = p.locator('dialog[open] a:visible, dialog[open] button:visible').filter({ hasText: /Download/ }).first(); await d.click(); await sleep(3000); return `it is a ${await d.evaluate((e) => `${e.tagName} ${(e.getAttribute('href') ?? '').replace(/[\w-]{22}/g, '<id>').slice(0, 80)}`).catch(() => 'gone')}`; });
for (const by of ['whatsapp', 'email']) await step(`presses ${by} in Send it`, async () => { if (!(await p.locator('dialog[open]').count())) { await p.locator('button:visible, a:visible').filter({ hasText: /^Send it/ }).first().click(); await sleep(2500); } const a = p.locator(`[data-send-by="${by}"]:visible`).first(); await a.click(); await sleep(2500); return tidyId(await a.getAttribute('href').catch(() => '')); });
await p.keyboard.press('Escape'); await sleep(500);
await step('presses a page it took its facts from', async () => { const a = p.locator('#watch-checked a:visible').first(); const href = await a.getAttribute('href'); await a.click({ modifiers: ['Control'] }); await sleep(1500); return href; });
await step('Print it', async () => { const a = p.locator('a:visible, button:visible').filter({ hasText: /^Print it/ }).first(); await p.evaluate(() => { window.print = () => {}; }); await a.click(); });
await step('opens a sign-in link from an email', async () => { await p.goto('about:blank'); await p.goto(`${here.url}/#signin=TANGERINESECRET`); await sleep(5000); });
await step('opens a stop link from an email', async () => { await p.goto('about:blank'); await p.goto(`${here.url}/stop#KUMQUATSECRET`); await sleep(5000); });
await step('Your reels', async () => { await p.goto(`${here.url}/yours`); await sleep(5000); });
Object.assign(secrets, { 'her words': 'ZEBRAFISH', "the sign-in link's secret": 'TANGERINESECRET', "the stop link's secret": 'KUMQUATSECRET' });
say(`${sent.length} messages caught, to ${[...new Set(sent.map((s) => s.at))].join(', ')}`); let found = 0;
for (const s of sent) for (const [what, w] of Object.entries(secrets)) if (w && s.all.includes(w)) { found++; const i = s.all.indexOf(w); say(`TOLD TO GOOGLE: ${what}, as she ${s.now}: ...${s.all.slice(Math.max(0, i - 160), i + w.length + 90).replaceAll(secrets["the reel's address"], '<THE REEL>').replace(/\s+/g, ' ')}...`); }
const made = Boolean(secrets["the reel's address"]);
say(!made || !sent.length || !asked ? `THE TEST IS WRONG: reel made ${made}, ${sent.length} pushed, script asked for ${asked} times` : found ? `${found} times` : `a reel was made, ${sent.length} things were pushed, and nothing of hers is in any of them`);
for (const one of [...new Set(sent.map((s) => s.all))]) say(`pushed: ${one.replaceAll(secrets["the reel's address"] ?? '-', '<THE REEL>')}`);
await b.close(); await finish(out); await here.stop(); process.exit(0);
