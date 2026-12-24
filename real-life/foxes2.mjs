// The Firefox mend, tried in the real Firefox. The practice site starts with the helper (sw.js) as it is on main; people visit and save a reel; then the mended helper takes its
// place on the very same site, they meet it in their different ways, and then the internet goes. MEND names the branch (or commit) whose site/js/sw.js is the mended one.
import { AS_LIVE, madeReel, sleep, stand } from './kit.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3], MEND = process.env.MEND || 'fm/pixelreel-pages-rest-firefox-offline', git = (...a) => execFileSync('git', a, { maxBuffer: 1e8 });
git('fetch', '--depth=1', 'origin', MEND); const old = readFileSync('site/js/sw.js'), mended = git('show', 'FETCH_HEAD:site/js/sw.js');
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), path = new URL(made.url).pathname;
console.log(`[foxes2] ${execFileSync('firefox', ['--version']).toString().trim()}; the mended helper is ${git('rev-parse', '--short', 'FETCH_HEAD').toString().trim()}, ${old.equals(mended) ? 'THE SAME AS MAIN' : 'not the one on main'}`);
const driver = `${process.env.GECKOWEBDRIVER ?? '/usr/local/share/gecko_driver'}/geckodriver`;
// before: came before the mend. meets: what they do on the mended site while there is internet. off: how the internet goes
const people = [
  ['before-then-front-page', { before: true, meets: 'front', off: 'gone' }], ['before-then-front-page-work-offline', { before: true, meets: 'front', off: 'offline' }],
  ['before-then-only-the-reel', { before: true, meets: 'reel', off: 'gone' }], ['before-then-one-second', { before: true, meets: 'second', off: 'gone' }],
  ['before-with-an-old-tab-open', { before: true, meets: 'old-tab', off: 'gone' }], ['before-and-never-met-it', { before: true, meets: null, off: 'gone' }], ['new-since-the-mend', { before: false, meets: 'front', off: 'gone' }]
];
const gate = (n) => { let at = 0, go; const open = new Promise((r) => { go = r; }); return { here() { if (++at === n) go(); }, open }; };
const saved = gate(people.filter(([, w]) => w.before).length), met = gate(people.length);
const save = "const b = [...document.querySelectorAll('button')].find((k) => /^Save/.test(k.innerText.trim()) && k.getClientRects().length); b.click(); await new Promise((r) => setTimeout(r, 6000)); return /Saved\\./.test(document.body.innerText)";
const early = "return JSON.stringify((await (await navigator.serviceWorker.getRegistration())?.navigationPreload.getState())?.enabled ?? 'no helper')";
await Promise.all([
  (async () => { await saved.open; writeFileSync('site/js/sw.js', mended); await sleep(1500); console.log(`[foxes2] the site now serves the mended helper: ${(await (await fetch(`${here.url}/sw.js`)).text()) === mended.toString()}`); })(),
  (async () => { await met.open; await sleep(500); await here.stop(); console.log('[foxes2] the site is gone'); })(),
  ...people.map(async ([name, way], i) => {
    const port = 4450 + i, base = `http://127.0.0.1:${port}`, say = (w, x) => console.log(`[foxes2] ${name}: ${w} -> ${x}`), dir = mkdtempSync(join(tmpdir(), 'fox-'));
    const child = spawn(driver, ['--allow-system-access', '--port', String(port), '--marionette-port', String(2900 + i), '--websocket-port', String(9300 + i)], { stdio: 'ignore' }); await sleep(1500);
    const ask = async (method, at, body) => { const r = await fetch(base + at, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); const { value } = await r.json(); if (value?.error) throw new Error(`${value.error}: ${value.message.split('\n')[0].slice(0, 90)}`); return value; };
    let id; const start = async () => { id = (await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless', '-profile', dir], prefs: { 'datareporting.policy.dataSubmissionEnabled': false, 'network.disable-localhost-when-offline': true } } } } })).sessionId; };
    const at = (m, p, b) => ask(m, `/session/${id}${p}`, b), run = (script) => at('POST', '/execute/async', { script: `const done = arguments[arguments.length - 1]; (async () => { ${script} })().then(done, (e) => done('! ' + e.message));`, args: [] });
    const visit = (url) => at('POST', '/url', { url }).then(() => 'opened', (e) => (/error page/.test(e.message) ? 'FIREFOX\'S OWN ERROR PAGE' : e.message)), again = async () => { await at('DELETE', ''); await sleep(1200); await start(); await sleep(800); };
    const saw = () => run("return location.pathname.slice(0, 3) + ' \"' + document.title.slice(0, 34) + '\" ' + (document.querySelector('#watch .reel')?.className ?? 'no reel') + ', saved reels listed ' + document.querySelectorAll('[data-kept] li').length").catch((e) => e.message);
    let isSaved = !way.before, isMet = false; const doneSaving = () => { if (!isSaved) { isSaved = true; saved.here(); } }, doneMeeting = () => { if (!isMet) { isMet = true; met.here(); } };
    try {
      await start();
      if (!way.before) await saved.open.then(() => sleep(2500));
      await visit(here.url); await run('localStorage.setItem("pixelreel-count", "off")'); await visit(here.url + path); await sleep(3500); say(way.before ? 'Before the mend, saves a reel' : 'Saves a reel', `${await run(save)}; early start ${await run(early)}`);
      if (way.before) { if (way.meets !== 'old-tab') { await at('DELETE', ''); doneSaving(); } else doneSaving(); await saved.open; await sleep(3000); if (way.meets !== 'old-tab') { await start(); await sleep(800); } }
      if (way.before && way.meets === 'front') { await visit(here.url); await sleep(8000); say('Meets the mended site', `early start ${await run(early)}`); }
      if (way.meets === 'reel') { await visit(here.url + path); await sleep(8000); say('Opens only the reel', `early start ${await run(early)}`); }
      if (way.meets === 'second') { await visit(here.url); await sleep(1000); say('Looks for one second', `early start ${await run(early)}`); }
      if (way.meets === 'old-tab') { const tab = await at('POST', '/window/new', { type: 'tab' }); await at('POST', '/window', { handle: tab.handle }); await visit(here.url); await sleep(8000); say('A new tab beside the old one', `early start ${await run(early)}`); }
      if (way.meets !== null) await again();
      if (way.off === 'offline') { await at('POST', '/moz/context', { context: 'chrome' }); await at('POST', '/execute/sync', { script: 'Services.io.offline = true;', args: [] }); await at('POST', '/moz/context', { context: 'content' }); }
      doneMeeting(); await met.open; await sleep(2000);
      say('NO INTERNET. The saved reel', `${await visit(here.url + path)} | ${(await sleep(3000), await saw())}`); writeFileSync(join(out, `${name}-reel.png`), Buffer.from(await at('GET', '/screenshot'), 'base64'));
      await run("[...document.querySelectorAll('.reel button')].find((b) => /Play/.test(b.innerText))?.click(); await new Promise((r) => setTimeout(r, 2500)); return 1").catch(() => {}); say('Presses Play', await run("return document.querySelector('.reel-words')?.innerText.replace(/\\s+/g, ' ').slice(0, 60)").catch((e) => e.message));
      say('The front page', `${await visit(`${here.url}/`)} | ${(await sleep(2000), await saw())}`); say('A page never seen', `${await visit(`${here.url}/how`)} | ${(await sleep(2000), await saw())}`); writeFileSync(join(out, `${name}-never-seen.png`), Buffer.from(await at('GET', '/screenshot'), 'base64'));
      await at('DELETE', '').catch(() => {});
    } catch (e) { say('stopped', e.message); doneSaving(); doneMeeting(); }
    child.kill();
  })
]);
process.exit(0);
