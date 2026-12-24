// Kofi pays for his phone's internet by the megabyte. What does Pixel Reel take, and how much of it did he not ask for? Counted on the wire itself, the helper that keeps pages for later and all, with his phone's own data saver on and off.
// sheet: 260 wide, 6 of them, /./
process.env.KIT_BRAKE_MS = '400000'; process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { connect, createServer } from 'node:net'; import { mkdirSync } from 'node:fs'; import { join } from 'node:path';
const { chromium, sleep, stand, AS_LIVE } = await import('./kit.mjs');
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const say = (w) => console.log(`[spends] ${w}`);
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month' });
const kb = (n) => n > 1e6 ? `${(n / 1e6).toFixed(2)} MB` : `${Math.round(n / 1000)} KB`;
/** A wire of its own for each phone, which counts every byte and says what each one was for. */
const wire = (port) => new Promise((ready) => { const count = { all: 0, by: {}, back: 0 }; const srv = createServer((a) => { const b = connect(8800, '127.0.0.1'); let head = '', path = null, buf = Buffer.alloc(0);
  a.on('data', (d) => { count.back += d.length; const t = d.toString('latin1'); const m = /^(GET|POST|DELETE|PUT|HEAD) (\S+) HTTP/.exec(t); if (m) path = `${m[1] === 'GET' ? '' : `${m[1]} `}${m[2].replace(/\?.*/, '')}`; b.write(m ? Buffer.from(t.replace(/\r\nConnection: keep-alive/i, '\r\nConnection: close'), 'latin1') : d); });
  b.on('data', (d) => { count.all += d.length; const k = kind(path ?? '?'); count.by[k] ??= { n: 0, bytes: 0, names: new Map() }; count.by[k].bytes += d.length; count.by[k].names.set(path, (count.by[k].names.get(path) ?? 0) + d.length); a.write(d); });
  a.on('end', () => b.end()); b.on('end', () => a.end()); a.on('error', () => b.destroy()); b.on('error', () => a.destroy()); }); srv.listen(port, () => ready({ count, stop: () => srv.close() })); });
const kind = (p) => /\.mp4/.test(p) ? 'video' : /\.(mp3|m4a|ogg|opus|wav)/.test(p) ? 'voice' : /\.(woff2?|ttf)/.test(p) ? 'letters' : /\.js$/.test(p) ? 'scripts' : /\.css$/.test(p) ? 'styles' : /\.(png|jpe?g|webp|svg|gif|ico|avif)/.test(p) ? 'pictures' : /\.json|play|status/.test(p) ? 'data' : 'pages';
const tell = (c) => `${kb(c.all)}: ${Object.entries(c.by).sort((a, b) => b[1].bytes - a[1].bytes).map(([k, v]) => `${k} ${kb(v.bytes)} (${v.names.size})`).join(', ')}`;
const big = (c, n = 6) => Object.values(c.by).flatMap((v) => [...v.names]).sort((a, b) => b[1] - a[1]).slice(0, n).map(([p, b]) => `${p} ${kb(b)}`).join(', ');
const b = await chromium.launch(); let port = 8810;
const kofi = async (saver, fn) => { const w = await wire(++port); const c = await b.newContext({ viewport: { width: 412, height: 783 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.6, locale: 'en-GB', ...(saver ? { extraHTTPHeaders: { 'save-data': 'on' } } : {}) }); await c.addInitScript((s) => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } if (s) Object.defineProperty(navigator.connection, 'saveData', { value: true }); }, saver); const p = await c.newPage(); let was = 0; const spent = (n) => { const d = w.count.all - was; was = w.count.all; say(`  ${saver ? 'saver on, ' : ''}${n}: ${kb(d)}`); return d; }; try { await fn(p, `http://localhost:${port}`, w.count, spent); } catch (e) { say(`?? ${e.message.slice(0, 200)}`); } await c.close(); w.stop(); };
for (const path of ['/', '/how', '/examples', '/prices', '/privacy', '/bank', '/claude', '/press', '/watch/pension-letter']) await kofi(false, async (p, base, count, spent) => { await p.goto(base + path); await sleep(3500); const a = count.all; await sleep(9000); say(`${path} opened and left alone: ${kb(a)} in 3 seconds, ${tell(count)}. Biggest: ${big(count)}`); });
for (const saver of [false, true]) await kofi(saver, async (p, base, count, spent) => {
  say(`== a whole visit${saver ? ', data saver on' : ''}`); await p.goto(base); await sleep(5000); spent('the front page');
  await p.locator('.mynotes-try-list button, .mynotes-try-one').filter({ visible: true }).first().tap(); await p.waitForURL(/\/r\//, { timeout: 40000 }).catch(() => {}); await sleep(3000); spent(`a question pressed (${new URL(p.url()).pathname.slice(0, 5)})`); await p.screenshot({ path: join(out, `film-${saver}.jpg`), type: 'jpeg', quality: 50 });
  await sleep(75000); spent('its film, watched to the end'); await sleep(15000); spent('15 more seconds, nothing pressed'); say(`   so far ${tell(count)}. Biggest: ${big(count, 8)}`);
  await p.evaluate(() => { document.querySelector('main .reel')?.pixelreel?.player?.play?.(); }); await sleep(30000); spent('watched again, half of it');
  await p.goto(base); await sleep(5000); spent('the front page again'); await p.reload(); await sleep(4000); spent('and loaded again'); });
say('== done'); await b.close(); await here.stop(); process.exit(0);
