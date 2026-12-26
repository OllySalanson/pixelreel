// How soon the first screen is there on a slow phone, main's page and this one, turn about: the first word, the biggest thing, its picture, the box awake, and what it all weighs.
import { chromium } from 'playwright';
import { createServer, request } from 'node:http';
import { gzipSync } from 'node:zlib';
import { spawn, execFileSync } from 'node:child_process';
import { symlinkSync } from 'node:fs';
const root = process.cwd(), env = { ...process.env, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_FLOW_READY: '1' };
execFileSync('git', ['fetch', '--depth=1', 'origin', 'main'], { stdio: 'inherit' }); execFileSync('git', ['worktree', 'add', '--detach', '/tmp/before', 'FETCH_HEAD'], { stdio: 'inherit' }); symlinkSync(`${root}/node_modules`, '/tmp/before/node_modules');
const SITES = { before: ['/tmp/before', 8831], after: [root, 8841] }, stands = [];
for (const [cwd, port] of Object.values(SITES)) stands.push(spawn('node', ['scripts/flow-stand.mjs', String(port)], { cwd, env, stdio: 'ignore' }));
for (const [, port] of Object.values(SITES)) for (let i = 0; i < 90; i++) { if (await fetch(`http://localhost:${port}`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 1000)); }
// the same page as it is, with the film asked for once it is laid out, and with both pictures so: each by a door of its own that changes only the page

const FILM = ['src="/site/art/first-film.webp"', 'loading="lazy" src="/site/art/first-film.webp"'], LETTER = ['<img class="ff-letter"', '<img loading="lazy" class="ff-letter"'];
const door = (port, to, swaps) => createServer((q, r) => { const page = q.url === '/'; const on = request({ port: to, path: q.url, method: q.method, headers: { ...q.headers, host: `localhost:${to}`, ...(page ? { 'accept-encoding': 'identity' } : {}) } }, (a) => {
  if (!page) { r.writeHead(a.statusCode, a.headers); a.pipe(r); return; }
  const got = []; a.on('data', (d) => got.push(d)); a.on('end', () => { let h = Buffer.concat(got).toString(); for (const [x, y] of swaps) { if (!h.includes(x)) console.log('NOT THERE', x); h = h.replace(x, y); } const z = gzipSync(h, { level: 9 }), { 'content-length': _, 'transfer-encoding': __, ...rest } = a.headers; r.writeHead(a.statusCode, { ...rest, 'content-encoding': 'gzip', 'content-length': z.length }); r.end(z); }); }); q.pipe(on); }).listen(port);
door(8861, 8831, []); door(8862, 8841, []); door(8863, 8841, [FILM]); door(8864, 8841, [FILM, LETTER]);
const DOORS = { before: 8861, 'as it is': 8862 }, names = Object.keys(DOORS);
const b = await chromium.launch(), LINES = { 'fast 3G': { latency: 300, downloadThroughput: 700e3 / 8, uploadThroughput: 400e3 / 8 } };
const mid = (list) => [...list].sort((x, y) => x - y)[Math.floor(list.length / 2)];
for (const [line, how] of Object.entries(LINES)) {
  const got = Object.fromEntries(names.map((n) => [n, []]));
  for (let run = 0; run < 11; run++) for (const name of names.map((_, i) => names[(i + run) % names.length])) {
    const c = await b.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London' });
    await c.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); const t = globalThis.took = { shift: 0, turns: NaN, takes: NaN }; const look = () => { const f = document.getElementById('first-film'), m = f?.querySelector('.ff-moves > img'); if (f && !('on' in f.dataset) && m?.complete && m.naturalWidth && t.pic === undefined) t.pic = performance.now(); if (f && 'on' in f.dataset && Number.isNaN(t.takes)) t.takes = performance.now(); if (f?.dataset.p === 'turning' && Number.isNaN(t.turns)) t.turns = performance.now(); requestAnimationFrame(look); }; requestAnimationFrame(look); new PerformanceObserver((l) => { for (const e of l.getEntries()) { t.lcp = Math.round(e.startTime); t.what = e.element?.className || e.element?.tagName; } }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) t.shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await c.route(/google|cloudflare/, (r) => r.abort());
    const p = await c.newPage(), s = await c.newCDPSession(p); await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, ...how }); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let bytes = 0; s.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    await p.goto(`http://localhost:${DOORS[name]}/`, { waitUntil: 'commit' }); await p.waitForTimeout(line === 'slow 4G' ? 4500 : 8000);
    got[name].push({ ...await p.evaluate(() => { const at = (re) => { const e = performance.getEntriesByType('resource').find((one) => re.test(one.name)); return e ? Math.round(e.responseEnd) : NaN; };
      return { word: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime), lcp: took.lcp, what: took.what, shift: Math.round(took.shift * 1000) / 1000, moves: Math.round(Math.min(took.pic === undefined ? Infinity : took.pic + 1000, Number.isNaN(took.turns) ? Infinity : took.turns)), takes: Math.round(took.takes), letter: at(/first-letter|letter\.webp/), film: at(/first-film\.webp/), notes: at(/js\/notes\.js/), first: at(/js\/first\.js/) }; }), kb: Math.round(bytes / 1024) });
    await c.close();
  }
  for (const name of names) { const all = got[name]; console.log(line, name, ['word', 'lcp', 'letter', 'film', 'moves', 'takes', 'notes', 'shift', 'kb'].map((k) => `${k} ${mid(all.map((one) => one[k]))}`).join('  '), 'biggest:', all[0].what, '| each first word', all.map((one) => one.word).join(',')); }
}
await b.close(); for (const s of stands) s.kill(); process.exit(0);
