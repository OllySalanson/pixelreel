// A simulated iPhone, and its own Safari: the front page opened, and then opened a second time as a person does it: loaded again, by our logo, by
// the same address from outside. As it is, and with the cure. The page says each half second that it is alive, to the stand beside it and nobody else.
import { execFileSync, spawnSync } from 'node:child_process'; import { createServer, request } from 'node:http'; import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { homedir } from 'node:os'; import { join } from 'node:path';
import { AS_LIVE, sleep, stand } from './kit.mjs';
const [ios, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const simctl = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8', timeout: 240000 }), say = (w) => console.log(`[iphone ${ios}] ${w}`);
const runtime = JSON.parse(simctl('list', 'runtimes', '-j')).runtimes.filter((r) => r.platform === 'iOS' && r.isAvailable && r.version.startsWith(ios)).sort((a, b) => b.supportedDeviceTypes.length - a.supportedDeviceTypes.length)[0]; if (!runtime) { say('no such iPhone here'); process.exit(1); }
const kinds = runtime.supportedDeviceTypes.map((d) => d.identifier), kind = ['iPhone-SE-3rd-generation', 'iPhone-14', 'iPhone-17'].map((n) => kinds.find((k) => k.endsWith(`.${n}`))).find(Boolean) ?? kinds.find((k) => /iPhone/.test(k));
const phone = simctl('create', 'nan', kind, runtime.identifier).trim(); const t0 = Date.now(); simctl('boot', phone); spawnSync('xcrun', ['simctl', 'bootstatus', phone], { timeout: 400000 });
say(`${kind.split('.').at(-1)}, iOS ${runtime.version} (${runtime.buildversion}), awake in ${Math.round((Date.now() - t0) / 1000)} s`);
const here = await stand(8800, { ...AS_LIVE });
const CURE = '\nhtml:not([data-read]) * { container-type: normal !important; }', READ = "\n;(() => { const on = () => { document.documentElement.dataset.read = ''; }; if (document.readyState === 'loading') addEventListener('DOMContentLoaded', on); else on(); })();";
const BEAT = "\n;(() => { const id = Math.random().toString(36).slice(2, 8); let done = false; addEventListener('load', () => { done = true; }); const beat = () => fetch(`/real-life-beat?${id}.${done ? 1 : 0}`, { cache: 'no-store' }).then((r) => r.text()).then((w) => { if (w === 'again') location.reload(); if (w === 'logo') document.querySelector('header a[href=\"/\"], a[href=\"/\"]').click(); }, () => {}); beat(); setInterval(beat, 500); })();";
/** How long a first look takes, part by part: when the page is asked for, when its scripts run, when it is all in, and which files were slow to be asked for or given. */
async function timed(path) {
  const p = ++port, state = door(p, {}), t0 = Date.now(), since = () => ((Date.now() - t0) / 1000).toFixed(1), at = {}; state.log = []; simctl('openurl', phone, `http://localhost:${p}${path}`); at.opened = since();
  for (const till = t0 + 45000; Date.now() < till && !at.loaded; await sleep(100)) { if (state.pages && !at.asked) at.asked = since(); if (state.beats.length && !at.scripts) at.scripts = since(); if (state.beats.some((b) => b.done)) at.loaded = since(); }
  const late = (state.log ?? []).filter((x) => x.took > 700).sort((a, b) => b.took - a.took).slice(0, 4).map((x) => `${x.url} ${(x.took / 1000).toFixed(1)} s`); say(`TIMED ${path}: phone told at ${at.opened}, page asked for at ${at.asked ?? 'never'}, scripts ran at ${at.scripts ?? 'never'}, all in at ${at.loaded ?? 'never'} | ${state.log.length} files, slow: ${late.join(', ') || 'none'}`); if (!at.loaded) shot(`slow-${p}`); await sleep(1500);
}
const PROBE = `\n;(() => { const bad = []; addEventListener('error', (e) => bad.push(String(e.message ?? e.target?.src ?? 'something').slice(0, 90)), true); addEventListener('unhandledrejection', (e) => bad.push('unhandled ' + String(e.reason).slice(0, 90)));
  const mp3 = () => new Promise((yes) => { const a = new Audio(); a.muted = true; a.preload = 'auto'; a.onloadedmetadata = () => yes('reads it, ' + a.duration.toFixed(1) + ' s'); a.onerror = () => yes('CANNOT, error ' + a.error?.code); setTimeout(() => yes('no word in 6 s, state ' + a.readyState), 6000); a.src = '/real-life.mp3'; a.load(); });
  setTimeout(async () => { const has = (n) => n in window, c = document.querySelector('canvas'); let drawn = 'none'; try { if (c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const set = new Set(); for (let i = 0; i < d.length; i += 404) set.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); drawn = set.size + ' colours'; } } catch (e) { drawn = 'threw ' + e.message; }
    let db = 'none'; try { db = await new Promise((y) => { const r = indexedDB.open('x'); r.onsuccess = () => y('opens'); r.onerror = () => y('refused'); setTimeout(() => y('silent'), 1500); }); } catch (e) { db = 'threw'; }
    const say = { wasm: has('WebAssembly'), audioContext: has('AudioContext'), speech: has('speechSynthesis'), hears: has('webkitSpeechRecognition'), worker: 'serviceWorker' in navigator, caches: has('caches'), db, reader: has('FileReader'), locks: 'locks' in navigator, fonts: [...document.fonts].map((f) => f.family.replace(/"/g, '') + ' ' + f.status).filter((x, i, l) => l.indexOf(x) === i).join(', '), mp3: await mp3(), drawn, wide: document.documentElement.scrollWidth - innerWidth, bad };
    fetch('/real-life-probe', { method: 'POST', body: JSON.stringify(say) }); }, 5000); })();`;
/** A way in of its own, so every first look is a first look. `beats`: which page was alive, loaded or not, and when. */
function door(port, { cure = false, bare = false, probe = false }) {
  const state = { beats: [], pages: 0, word: '' };
  createServer((req, res) => {
    if (req.url === '/real-life-probe') { let b = ''; req.on('data', (d) => { b += d; }).on('end', () => { state.probe = JSON.parse(b); res.end(); }); return; }
    if (req.url === '/real-life.mp3') { const b = readFileSync(MP3); res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': b.length, 'accept-ranges': 'bytes' }); return res.end(b); }
    if (req.url.startsWith('/real-life-beat')) { const [id, done] = req.url.split('?')[1].split('.'); state.beats.push({ id, done: done === '1', at: Date.now() }); const w = state.word; state.word = ''; res.writeHead(200, { 'content-type': 'text/plain' }); return res.end(w); }
    if (/text\/html/.test(req.headers.accept ?? '') && req.method === 'GET') state.pages++; const from = Date.now(); res.on('finish', () => state.log?.push({ url: req.url.slice(0, 60), took: Date.now() - from }));
    const change = bare ? null : /\/site\.css$/.test(req.url) && cure ? (c) => c + CURE : /\/boot\.js$/.test(req.url) ? (c) => c + (cure ? READ : '') + (probe ? PROBE : BEAT) : null, headers = { ...req.headers, host: 'localhost:8800', 'accept-encoding': 'identity' }; if (change) { delete headers['if-none-match']; delete headers['if-modified-since']; }
    req.pipe(request({ port: 8800, path: req.url, method: req.method, headers }, (r) => { const h = { ...r.headers }; if (!change) { res.writeHead(r.statusCode, h); return r.pipe(res); }
      const parts = []; r.on('data', (d) => parts.push(d)).on('end', () => { delete h['content-length']; delete h['transfer-encoding']; res.writeHead(r.statusCode, h); res.end(change(Buffer.concat(parts).toString())); }); }).on('error', () => res.destroy()));
  }).listen(port);
  return state;
}
const shot = (name) => { try { simctl('io', phone, 'screenshot', '--type=jpeg', join(out, `${name}.jpg`)); } catch { /* no picture */ } };
const alive = async (state, not, ms) => { for (const till = Date.now() + ms; Date.now() < till; await sleep(200)) { const ids = [...new Set(state.beats.filter((b) => b.done && !not.includes(b.id)).map((b) => b.id))]; for (const id of ids) if (state.beats.filter((b) => b.id === id && b.done).length >= 4) return id; } return null; };
let port = 9000; const rows = [];
const MP3 = ((d) => join(d, readdirSync(d).find((f) => f.endsWith('.mp3'))))('reels/offside-rule/audio');
async function look(path, way, cure) {
  const p = ++port, state = door(p, { cure }), url = `http://localhost:${p}${path}`, name = `${path === '/' ? 'front' : path.slice(1)}, ${way}, ${cure ? 'cured' : 'as it is'}`;
  simctl('openurl', phone, url); const first = await alive(state, [], 40000); if (!first) { shot(`${p}-first`); rows.push({ name, cure, first: false }); return say(`${name}: THE FIRST LOOK NEVER CAME (${state.beats.length} beats, ${state.pages} asked)`); }
  await sleep(1500); const before = state.pages, t = Date.now(), seen = [...new Set(state.beats.map((b) => b.id))]; if (way === 'address') simctl('openurl', phone, url); else state.word = way;
  const second = await alive(state, seen, 15000), again = [...new Set(state.beats.filter((b) => !seen.includes(b.id)).map((b) => b.id))]; if (!second || rows.length < 2) shot(`${p}-second`);
  rows.push({ name, cure, first: true, second: Boolean(second) }); say(`${name}: ${second ? `came again, alive ${((Date.now() - t) / 1000).toFixed(1)} s on` : `THE SECOND LOOK NEVER CAME in 15 s (asked for ${state.pages - before} times, begun ${again.length}, alive at the last ${state.beats.filter((b) => again.includes(b.id)).length} beats)`}`);
}
if (process.env.STORY === 'lock') {   // somebody whose iPhone is in Lockdown Mode, as one is told to who fears whoever has had their phone
  const visit = async (word, k) => { for (const [n, path] of ['/', '/watch/volcano', '/how', '/plans', '/examples'].entries()) { const p = k + n, state = door(p, { probe: true }); simctl('openurl', phone, `http://localhost:${p}${path}`); for (const till = Date.now() + (n ? 30000 : 70000); Date.now() < till && !state.probe; ) await sleep(300); await sleep(700); shot(`${word}-${path === '/' ? 'front' : path.split('/').at(-1)}`); say(`${word} ${path}: ${JSON.stringify(state.probe ?? 'NOTHING CAME')}`); } };
  await visit('usual', 9300); for (const key of ['WKLockdownModeEnabled', 'LDMGlobalEnabled']) simctl('spawn', phone, 'defaults', 'write', '-g', key, '-bool', 'true'); try { simctl('terminate', phone, 'com.apple.mobilesafari'); } catch { /* not open */ } await sleep(1500);
  await visit('locked', 9320); await here.stop(); process.exit(0);
}
if (process.env.STORY === 'slow') { for (const path of ['/watch/volcano', '/how', '/watch/volcano', '/', '/watch/volcano', '/watch/offside-rule', '/how', '/watch/volcano']) await timed(path); await here.stop(); process.exit(0); }
if (process.env.STORY === 'bar') { for (const [k, path] of ['/', '/how', '/watch/volcano', '/plans'].entries()) { const p = 9200 + k; door(p, { bare: true }); for (const n of ['first', 'second']) { simctl('openurl', phone, `http://localhost:${p}${path}`); await sleep(n === 'second' ? 9000 : k ? 15000 : 40000); shot(`bar-${path === '/' ? 'front' : path.split('/').at(-1)}-${n}`); } say(`${path}: opened twice, untouched, two pictures`); } await here.stop(); process.exit(0); }
for (const path of ['/', '/plans', '/how']) for (const way of ['again', 'logo', 'address']) for (const cure of [false, true]) if (path === '/' || way === 'again') await look(path, way, cure);
for (const cure of [false, true]) await look('/', 'again', cure);
{ const state = door(9100, { bare: true }), url = 'http://localhost:9100/'; simctl('openurl', phone, url); await sleep(9000); shot('untouched-first'); simctl('openurl', phone, url); await sleep(9000); shot('untouched-second'); say(`nothing changed or added at all: asked for ${state.pages} times; see the two pictures`); }
for (const cure of [false, true]) { const r = rows.filter((x) => x.cure === cure && x.first); say(`${cure ? 'WITH THE CURE' : 'AS IT IS'}: ${r.filter((x) => x.second).length} of ${r.length} came a second time`); }
const falls = join(homedir(), 'Library/Logs/DiagnosticReports'); try { for (const f of readdirSync(falls).filter((n) => /WebContent|Safari/.test(n)).slice(0, 3)) { const [, ...rest] = readFileSync(join(falls, f), 'utf8').split('\n'), r = JSON.parse(rest.join('\n')), th = r.threads[r.faultingThread ?? 0]; say(`fell over: ${r.procName}, ${r.exception?.type ?? ''} ${r.termination?.indicator ?? ''}: ${th.frames.slice(0, 14).map((x) => x.symbol?.replace(/\(.*/, '')).join(' < ')}`); } } catch { say('nothing written down of a page falling over'); }
writeFileSync(join(out, 'iphone.json'), JSON.stringify(rows, null, 1)); await here.stop(); process.exit(0);
