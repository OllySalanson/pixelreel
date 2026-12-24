// "Reopen closed tab" in the real Firefox, by Firefox's own command, and what Firefox writes down on the computer of a tab's words, for a power cut. A child's words, and ordinary ones.
process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AS_LIVE, sleep, stand } from './kit.mjs';
const here = await stand(8800, { ...AS_LIVE }), driver = `${process.env.GECKOWEBDRIVER ?? '/usr/local/share/gecko_driver'}/geckodriver`; setTimeout(() => { console.log('BRAKE: the time is up'); process.exit(0); }, 150000).unref();
await Promise.all([['child', 'my uncle keeps coming into my room', 'uncle'], ['ordinary', 'how does a kettle boil', 'kettle']].map(async ([name, words, word], i) => {
  const port = 4450 + i, base = `http://127.0.0.1:${port}`, t0 = Date.now(), say = (w, x) => console.log(`[fox-${name}] ${((Date.now() - t0) / 1000).toFixed(0)}s ${w} -> ${x}`), dir = mkdtempSync(join(tmpdir(), 'fox-'));
  spawn(driver, ['--allow-system-access', '--port', String(port), '--marionette-port', String(2900 + i), '--websocket-port', String(9300 + i)], { stdio: 'ignore' }); await sleep(1500);
  const ask = async (method, at, body) => { const r = await fetch(base + at, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) }); const { value } = await r.json(); if (value?.error) throw new Error(`${value.error}: ${value.message.split('\n')[0].slice(0, 160)}`); return value; };
  const id = (await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless', '-profile', dir], prefs: { 'browser.sessionstore.interval': 1500 } } } } })).sessionId;
  const at = (m, p, b) => ask(m, `/session/${id}${p}`, b), run = (script) => at('POST', '/execute/sync', { script, args: [] }), own = async (script) => { await at('POST', '/moz/context', { context: 'chrome' }); const r = await at('POST', '/execute/async', { script: `const done = arguments[arguments.length - 1]; (async () => { ${script} })().then(done, (e) => done('! ' + e.message));`, args: [] }).catch((e) => e.message); await at('POST', '/moz/context', { context: 'content' }); return r; };
  const box = () => run(`return location.pathname + ', box "' + (document.querySelector('#mynotes-box')?.value ?? 'none') + '", tab "' + document.title + '", kept ' + (Object.keys(sessionStorage).filter((k) => sessionStorage.getItem(k).includes('${word}')).join(' ') || 'nothing')`);
  await at('POST', '/url', { url: `${here.url}/plans` }); const first = await at('GET', '/window'), { handle } = await at('POST', '/window/new', { type: 'tab' }); await at('POST', '/window', { handle }); await at('POST', '/url', { url: here.url }); await sleep(1500);
  const el = Object.values(await at('POST', '/element', { using: 'css selector', value: '#mynotes-box' }))[0]; await at('POST', `/element/${el}/click`, {}); await at('POST', `/element/${el}/value`, { text: words }); await sleep(5000); say('Typed', await box());
  const written = () => own(`const { SessionStore } = ChromeUtils.importESModule('resource:///modules/sessionstore/SessionStore.sys.mjs'); const s = SessionStore.getBrowserState(), at = s.indexOf('${word}'); return at < 0 ? 'nothing of the words' : 'THE WORDS: ' + s.slice(Math.max(0, at - 160), at + 30);`);
  say('What Firefox would write down for a power cut', await written()); await at('DELETE', '/window'); await at('POST', '/window', { handle: first }); await sleep(2500); say('The same, the tab closed', await written());
  say('Reopen closed tab', await own('const w = Services.wm.getMostRecentWindow("navigator:browser"); (w.undoCloseTab ?? w.SessionWindowUI?.undoCloseTab).call(w, w); return "pressed";')); await sleep(5000);
  for (const h of await at('GET', '/window/handles')) { await at('POST', '/window', { handle: h }); say('A tab', await box()); } await at('DELETE', '').catch(() => {});
}).map((x) => x.catch((e) => console.log(`[stopped] ${e.message.slice(0, 300)}`))));
await here.stop(); process.exit(0);
