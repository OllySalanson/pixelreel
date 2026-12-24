// The real Firefox, as people have it (not a test build), and a saved reel with the site not there to be reached. Four ways: turned off and on again or not, and with
// the browser's early start on pages (navigation preload) as the site sets it, or switched off.
import { AS_LIVE, madeReel, sleep, stand } from './kit.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), path = new URL(made.url).pathname;
console.log(`[foxes] ${execFileSync('firefox', ['--version']).toString().trim()}`);
const driver = `${process.env.GECKOWEBDRIVER ?? '/usr/local/share/gecko_driver'}/geckodriver`;
// gone: the site cannot be reached. offline: Firefox knows it has no internet, as it does when the computer tells it so (its own Work Offline)
const ways = [['gone-as-it-is', true, true, false], ['gone-no-early-start', true, false, false], ['offline-as-it-is', true, true, true], ['offline-no-early-start', true, false, true]];
let ready = 0, go; const gone = new Promise((r) => { go = r; });
await Promise.all(ways.map(async ([name, restart, early, off], i) => {
  const port = 4450 + i, base = `http://127.0.0.1:${port}`, say = (w, x) => console.log(`[foxes] ${name}: ${w} -> ${x}`), dir = mkdtempSync(join(tmpdir(), 'fox-'));
  const child = spawn(driver, ['--allow-system-access', '--port', String(port), '--marionette-port', String(2900 + i), '--websocket-port', String(9300 + i)], { stdio: 'ignore' }); await sleep(1500);
  const ask = async (method, at, body) => { const r = await fetch(base + at, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); const { value } = await r.json(); if (value?.error) throw new Error(`${value.error}: ${value.message.split('\n')[0].slice(0, 120)}`); return value; };
  let id; const start = async () => { id = (await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless', '-profile', dir], prefs: { 'datareporting.policy.dataSubmissionEnabled': false, 'network.disable-localhost-when-offline': true } } } } })).sessionId; };
  const at = (m, p, b) => ask(m, `/session/${id}${p}`, b), run = (script) => at('POST', '/execute/async', { script: `const done = arguments[arguments.length - 1]; (async () => { ${script} })().then(done, (e) => done('! ' + e.message));`, args: [] });
  const visit = (url) => at('POST', '/url', { url }).then(() => 'opened', (e) => e.message);
  const saw = () => run(`return location.pathname.slice(0, 3) + ' "' + document.title.slice(0, 34) + '" ' + (document.querySelector('#watch .reel, .reel')?.className ?? 'no reel') + ' ' + (document.querySelector('.reel-time')?.innerText ?? '') + ' kept list ' + document.querySelectorAll('[data-kept] li').length`).catch((e) => e.message);
  let counted = false; const count = () => { if (!counted) { counted = true; if (++ready === ways.length) go(); } };
  try {
    await start(); await visit(here.url); await run('localStorage.setItem("pixelreel-count", "off")'); await visit(made.url); await sleep(3500);
    say('Saves it', await run(`const b = [...document.querySelectorAll('button')].find((k) => /^Save/.test(k.innerText.trim()) && k.getClientRects().length); b.click(); await new Promise((r) => setTimeout(r, 6000)); return /Saved\\./.test(document.body.innerText) + ' ' + JSON.stringify(await (await navigator.serviceWorker.ready).navigationPreload.getState())`));
    if (!early) say('No early start', await run(`const r = await navigator.serviceWorker.ready; await r.navigationPreload.disable(); return JSON.stringify(await r.navigationPreload.getState())`));
    if (restart) { await at('DELETE', ''); await sleep(1500); await start(); await sleep(1500); }
    if (off) { await at('POST', '/moz/context', { context: 'chrome' }); say('No internet, says Firefox', await at('POST', '/execute/sync', { script: 'Services.io.offline = true; return Services.io.offline;', args: [] })); await at('POST', '/moz/context', { context: 'content' }); }
    count(); await gone; await sleep(1500);
    say('Its own link, the site gone', `${await visit(here.url + path)} | ${(await sleep(3500), await saw())}`);
    await run(`const k = [...document.querySelectorAll('.reel button')].find((b) => /Play/.test(b.innerText + (b.getAttribute('aria-label') ?? ''))); k?.click(); await new Promise((r) => setTimeout(r, 4500)); return 1`).catch(() => {}); say('Presses Play', `${await saw()} says "${await run(`return document.querySelector('.reel-words')?.innerText.replace(/\\s+/g, ' ').slice(0, 80) + '; play.json: ' + await fetch('${path}/play.json', { cache: 'no-store' }).then((r) => r.status, (e) => e.message)`).catch((e) => e.message)}"`);
    writeFileSync(join(out, `${name}.png`), Buffer.from(await at('GET', '/screenshot'), 'base64'));
    say('The front page', `${await visit(`${here.url}/`)} | ${(await sleep(2500), await saw())}`); say('How it works, never opened', `${await visit(`${here.url}/how`)} | ${(await sleep(2500), await saw())}`);
    await at('DELETE', '').catch(() => {});
  } catch (e) { say('stopped', e.message); count(); }
  child.kill();
}).concat([gone.then(() => here.stop())]));
process.exit(0);
