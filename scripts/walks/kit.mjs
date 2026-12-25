// Real life, not a desk: what the stories in this folder share. A line a train can lose, a stand of its own for
// each story, a clock that can be moved, a phone call, and a storyteller that times, pictures and films each step.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync, renameSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';

const need = createRequire(process.env.PW_FROM ? resolve(process.env.PW_FROM, 'x.js') : import.meta.url);
export const { chromium, firefox, webkit, devices } = need('playwright');
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** A stand of the site with `env`, on `port`; { url, stop, log } once it opens. */
export async function stand(port, env = {}, { preload = null } = {}) {
  const said = [];
  const node = spawn(process.execPath, [...(preload ? ['--import', preload] : []), 'scripts/flow-stand.mjs', String(port)], {
    env: { ...process.env, PIXELREEL_FLOW_READY: '6', PIXELREEL_FLOW_PACE: '0.6', ...env }, stdio: ['ignore', 'pipe', 'pipe']
  });
  for (const out of [node.stdout, node.stderr]) out.on('data', (d) => said.push(...String(d).split('\n').filter(Boolean)));
  let gone = false;
  process.on('exit', () => { if (!gone) node.kill('SIGTERM'); }); node.on('exit', (code, signal) => { gone = true; console.log(`KIT the stand on ${port} ended at ${new Date().toISOString().slice(11, 19)}: code ${code}, signal ${signal}\n${said.slice(-14).map((l) => `KIT   ${l.slice(0, 300)}`).join('\n')}`); });
  for (let i = 0; i < 240; i++) {
    if (gone) throw new Error(`the stand stopped: ${said.slice(-12).join('\n')}`);
    if (await fetch(`http://localhost:${port}/`).then((r) => r.ok, () => false)) break;
    await sleep(500);
  }
  return { url: `http://localhost:${port}`, port, log: said, pid: node.pid, stop: () => new Promise((done) => { if (gone) return done(); node.on('exit', done); node.kill('SIGTERM'); setTimeout(() => { node.kill('SIGKILL'); done(); }, 4000); }) };
}

/**
 * The phone's own line: a proxy its browser goes through, which behaves as a train's signal does. hole(): nothing passes either way
 * and nobody is told, as in a tunnel. half(): what is asked still arrives, and no answer comes back. back(): the same line again,
 * and what was held goes on its way. network(): another network, so every connection there was is dead, and new ones work.
 * slow(ms, bytes a second). `seen` is every ask: { at, method, path, status }.
 */
export async function line(port) {
  const { createServer, request } = await import('node:http');
  const { connect } = await import('node:net');
  const state = { hole: false, half: false, delay: 0, rate: 0 }, socks = new Set(), seen = [], held = new Set();
  let onAsk = null;
  const free = () => { for (const go of [...held]) { held.delete(go); go(); } };
  const pass = async (way, size) => {
    while (state.hole || (state.half && way === 'answers')) await new Promise((go) => held.add(go));
    const wait = state.delay / 2 + (state.rate ? (1000 * size) / state.rate : 0);
    if (wait > 1) await sleep(wait);
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost'), row = { at: Date.now(), method: req.method, path: url.pathname + url.search, status: null };
    seen.push(row); state.down = (state.down ?? 0);
    const body = [];
    for await (const chunk of req) body.push(chunk);
    await pass('asks', 200 + Buffer.concat(body).length);
    if (res.destroyed) { row.status = 'lost going'; return; }
    onAsk?.(row, api);
    const instead = state.instead?.(row, req);   // somebody in between answers in our place (a filter): [status, type, body]
    if (instead) { row.status = `${instead[0]} not ours`; res.writeHead(instead[0], { 'content-type': instead[1] }); res.end(instead[2]); return; }
    const far = request({ host: '127.0.0.1', port: url.port || 80, method: req.method, path: row.path, headers: { ...req.headers, connection: 'close' } }, async (got) => {
      row.status = got.statusCode;
      row.answered = Date.now();
      await pass('answers', 300);
      if (res.destroyed) { row.lost = true; got.resume(); return; }
      res.writeHead(got.statusCode, got.headers);
      try { for await (const chunk of got) { await pass('answers', chunk.length); if (res.destroyed) { row.lost = true; return; } state.down += chunk.length; row.bytes = (row.bytes ?? 0) + chunk.length; res.write(chunk); } } catch { /* cut */ }
      res.end();
    });
    far.on('error', () => res.destroy());
    far.end(Buffer.concat(body));
  });
  server.on('connection', (sock) => { socks.add(sock); sock.on('close', () => socks.delete(sock)); sock.on('error', () => {}); });
  server.on('connect', (req, sock, head) => {
    const [host, to] = req.url.split(':'), far = connect(Number(to), host, () => { sock.write('HTTP/1.1 200 OK\r\n\r\n'); if (head.length) far.write(head); });
    const chain = (out, way) => { let last = Promise.resolve(); return (chunk) => { last = last.then(() => pass(way, chunk.length)).then(() => { if (!out.destroyed) out.write(chunk); }); }; };
    sock.on('data', chain(far, 'asks'));
    far.on('data', chain(sock, 'answers'));
    for (const [one, other] of [[sock, far], [far, sock]]) { one.on('error', () => other.destroy()); one.on('close', () => other.destroy()); }
  });
  await new Promise((done) => server.listen(port, '127.0.0.1', done));
  const api = {
    seen, state, proxy: { server: `http://127.0.0.1:${port}`, bypass: '<-loopback>' },
    onAsk(fn) { onAsk = fn; },
    hole() { state.hole = true; },
    half() { state.half = true; },
    back() { state.hole = state.half = false; free(); },
    network() { state.hole = state.half = false; for (const s of [...socks]) s.resetAndDestroy(); free(); },
    slow(ms = 0, rate = 0) { state.delay = ms; state.rate = rate; },
    stop: () => new Promise((done) => { state.hole = state.half = false; for (const s of socks) s.destroy(); free(); server.close(done); setTimeout(done, 2000); })
  };
  return api;
}

export const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36' };
export const IPHONE = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' };
export const LAPTOP = { viewport: { width: 1366, height: 650 } };

// The live site is asked once a run for each file a browser may keep for a day or more (its scripts, styles, letters and pictures), however many first visits a script makes: with a
// route on it a browser keeps nothing, and one opening of a page is about 105 files. Pages, play.json, recordings and all that may change are asked for afresh. Only ever the live site.
const once = new Map(), asks = { live: 0, again: 0 };
process.on('exit', () => { if (asks.live) console.log(`KIT live was asked for ${asks.live} files, and ${asks.again} more came from the first time`); });
async function onceFrom(route) {
  const url = route.request().url();
  if (route.request().method() !== 'GET') return route.fallback();
  if (!once.has(url)) once.set(url, (async () => { const res = await route.fetch(), headers = res.headers(); asks.live++; return res.status() === 200 && !/no-(?:cache|store)/.test(headers['cache-control'] ?? '') && Number(/\bmax-age=(\d+)/.exec(headers['cache-control'] ?? '')?.[1]) >= 86400 ? { status: 200, headers: Object.fromEntries(Object.entries(headers).filter(([k]) => !/^(content-encoding|content-length|transfer-encoding)$/i.test(k))), body: await res.body() } : null; })().catch(() => null));
  else asks.again++;
  const kept = await once.get(url);
  if (!kept) { once.delete(url); return route.fallback().catch(() => {}); }
  return route.fulfill(kept).catch(() => {});
}
function keeps(browser) {
  if (browser.keepsOnce) return browser;
  browser.keepsOnce = true;
  const fresh = browser.newContext.bind(browser);
  browser.newContext = async (...given) => {
    const context = await fresh(...given), page = context.newPage.bind(context); let set = false;
    // its own keeper of files (sw.js) fetches a whole page's over again in every new browser, where no route sees it: the first visit of a run has it, as a visitor does, and later ones do without
    if (browser.hadOne) await context.addInitScript(() => { if (location.hostname === 'pixelreel.pro' && navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => {}); });
    browser.hadOne = true;
    context.newPage = async () => { if (!set) { set = true; await context.route((u) => u.hostname === 'pixelreel.pro' && /\.(?:js|css|woff2|png|webp|svg|ico)$/.test(u.pathname) && !/^\/(?:sw\.js|r\/)/.test(u.pathname), onceFrom); } return page(); };
    return context;
  };
  return browser;
}
let browsers = {};
export async function browserOf(kind = 'chromium') {
  if (kind === 'chromium' && process.env.REAL_CDP) return (browsers.cdp ??= await chromium.connectOverCDP(process.env.REAL_CDP));
  return keeps(browsers[kind] ??= await { chromium, firefox, webkit }[kind].launch({ args: kind === 'chromium' ? ['--autoplay-policy=user-gesture-required'] : [] }));
}
export const closeAll = async () => { for (const b of Object.values(browsers)) await b.close().catch(() => {}); browsers = {}; };

/** What the page is given before it loads: no visit counted, a phone that can be put away, and a note of every sound that plays. */
function inPage() {
  try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* keeps nothing */ }
  let hidden = false;
  Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => hidden });
  Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => (hidden ? 'hidden' : 'visible') });
  window.__away = (is) => { hidden = is; document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); };
  const playing = window.__playing = new Set();
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) {
    if (!this.__heard) { this.__heard = true; for (const [k, on] of [['playing', true], ['pause', false], ['ended', false], ['emptied', false]]) this.addEventListener(k, () => { on ? playing.add(this) : playing.delete(this); }); }
    return play.apply(this, a);
  };
}

const stories = [];
// a brake: a run that hangs still hands back what it has
setTimeout(() => { console.log('BRAKE: five minutes gone'); process.exit(0); }, 300_000).unref();
/** Tells a story: `tell(s)` with a page of its own, filmed. */
export async function story(name, { who, out, url, device = PHONE, browser = 'chromium', film = true, offset = 0, setup = null, context: more = {} }, tell) {
  const dir = join(out, name), began = Date.now(), steps = [], b = await browserOf(browser);
  mkdirSync(dir, { recursive: true });
  const opts = { ...device, locale: 'en-GB', timezoneId: 'Europe/London', ...(film ? { recordVideo: { dir, size: { width: 2 * Math.round(device.viewport.width * 0.3), height: 2 * Math.round(device.viewport.height * 0.3) } } } : {}), ...more };
  if (browser === 'firefox') delete opts.isMobile;
  const context = await b.newContext(opts);
  await context.addInitScript(inPage);
  if (setup) await setup(context);
  const page = await context.newPage();
  const faults = [];
  const watch = (p, tag = '') => {
    p.on('pageerror', (e) => faults.push(`${tag}${e.message}`));
    p.on('dialog', (d) => { faults.push(`dialog: ${d.message()}`); d.dismiss().catch(() => {}); });
  };
  watch(page);
  const at = () => ((Date.now() - began) / 1000).toFixed(1);
  const s = {
    page, context, url, at, faults, dir, watch,
    /** A step: what they did, in their words; timed from its start to its end, with a picture after. */
    async step(words, fn = async () => {}, { shot = true, on = page, limit = 80_000 } = {}) {
      const start = Date.now(), from = at();
      let result, wrong = null;
      try { result = await Promise.race([fn(), sleep(limit).then(() => { throw new Error(`nothing for ${limit / 1000} seconds`); })]); } catch (err) { wrong = err.message.split('\n')[0].slice(0, 300); }
      const row = { n: steps.length + 1, at: from, took: ((Date.now() - start) / 1000).toFixed(1), words, ...(typeof result === 'string' ? { saw: result } : result !== undefined ? { saw: JSON.stringify(result) } : {}), ...(wrong ? { wrong } : {}) };
      if (shot) { row.shot = `${String(row.n).padStart(2, '0')}.jpg`; await on.screenshot({ path: join(dir, row.shot), type: 'jpeg', quality: 72, timeout: 8000 }).catch((e) => { row.shot = `none: ${e.message.split('\n')[0]}`; }); }
      steps.push(row);
      console.log(`[${name}] ${row.at}s (${row.took}s) ${words}${row.saw ? ` -> ${row.saw}` : ''}${wrong ? ` !! ${wrong}` : ''}`);
      return result;
    },
    /** What the page says and shows, in short. */
    look: (p = page) => p.evaluate(() => {
      const seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      const text = (q) => { const el = document.querySelector(q); return seen(el) ? el.innerText.replace(/\s+/g, ' ').trim() : ''; };
      return {
        path: location.pathname.replace(/[A-Za-z0-9_-]{22}/, '<id>') + location.hash, tab: document.title, words: text('.reel-words') || undefined, says: text('#mynotes-says') || undefined, watch: document.getElementById('watch-says')?.textContent || undefined,
        box: document.querySelector('#mynotes-box, .mynotes textarea')?.value || undefined, make: document.querySelector('.mynotes button[type=submit]')?.disabled ? 'Make it is off' : undefined,
        panel: document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 200), sound: [...(window.__playing ?? [])].filter((a) => !a.paused).length || undefined,
        state: document.querySelector('.reel')?.className, mine: (() => { try { return JSON.parse(localStorage.getItem('pixelreel-mine') ?? '[]').map((r) => `${r.title}${r.key ? ' (key)' : ''}`); } catch { return 'none kept'; } })()
      };
    }),
    away: (is, p = page) => p.evaluate((on) => window.__away(on), is),
    /** The phone is put away: hidden, then the page frozen, as a phone does to a tab not looked at. */
    async pocket(p = page) {
      await p.evaluate(() => window.__away(true));
      const cdp = await context.newCDPSession(p);
      await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }).catch(() => {});
      return async () => { await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {}); await p.evaluate(() => window.__away(false)); await cdp.detach(); };
    },
    until: (fn, arg, ms = 60_000, p = page) => p.waitForFunction(fn, arg, { timeout: ms, polling: 200 }),
    end(verdict, why) {
      const row = { name, who, verdict, why, seconds: at(), faults, steps };
      stories.push(row);
      writeFileSync(join(dir, 'story.json'), JSON.stringify(row, null, 1));
      console.log(`[${name}] == ${verdict}: ${why}${faults.length ? ` | faults: ${faults.join(' ; ')}` : ''}`);
    }
  };
  try { await tell(s); } catch (err) { console.log(`[${name}] stopped: ${err.stack}`); s.end('stopped', err.message.split('\n')[0]); }
  if (!stories.some((one) => one.name === name)) s.end('unsaid', 'no ending was said');
  const video = film ? page.video() : null;
  await context.close();
  if (video) { const path = await video.path().catch(() => null); if (path && existsSync(path)) renameSync(path, join(dir, 'film.webm')); }
  for (const other of readdirSync(dir)) if (other.endsWith('.webm') && other !== 'film.webm') rmSync(join(dir, other));   // the films of other tabs of its own
  return stories.at(-1);
}

/** Presses the box's words in and Make it, as a thumb does. */
export async function ask(page, words) {
  const box = page.locator('.mynotes textarea').first();
  await box.click();
  await box.fill(words);
  await page.locator('.mynotes button[type=submit]').first().click();
}
export const finish = async (out) => { writeFileSync(join(out, 'stories.json'), JSON.stringify(stories, null, 1)); await closeAll(); console.log(stories.map((s) => `${s.verdict.toUpperCase()} ${s.name}: ${s.why}`).join('\n')); };

/** The site's own settings, as near to live's as is said in public: one free reel a month, three with an account, plans to buy. */
export const AS_LIVE = { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1', PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '3/month', PIXELREEL_TRIES_PER_HOUR: '5' };
/** A made reel to watch, with nothing to wait for: its address. */
export async function madeReel(url, words = 'My first morning at the cafe') {
  const res = await fetch(`${url}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: url, 'sec-fetch-site': 'same-origin', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-reel-place': 'GB', 'x-reel-zone': 'Europe/London' }, body: JSON.stringify({ notes: [words] }) });
  const answer = await res.json();
  if (!answer.watch) throw new Error(`no reel: ${res.status} ${JSON.stringify(answer)}`);
  for (let i = 0; i < 120; i++) { if ((await (await fetch(`${url}${answer.watch}/play.json`)).json()).state === 'ready') break; await sleep(500); }
  return { ...answer, url: `${url}${answer.watch}` };
}
/** Signs in with the stand's own Google, as anybody with an address. */
export async function signIn(s, email) {
  // the site's own Google button forgets how this device was last seen as it is pressed: without it the page comes back as signed out
  if (s.page.url().startsWith(s.url)) await s.page.evaluate(() => localStorage.removeItem('pixelreel-account'));
  await s.page.goto(`${s.url}/account/google?back=${encodeURIComponent('/')}`);
  await s.page.fill('input[name=email]', email);
  await s.page.click('button:has-text("Continue")');
  await s.page.waitForURL((u) => u.origin === s.url, { timeout: 15000 });
}
/** Tells several at once, each on its own. */
export const together = (...tales) => Promise.all(tales.map((tale) => tale().catch((err) => console.log(`a tale stopped: ${err.stack}`))));

/** A browser whose clock reads `at` as its page opens, and goes on from there: given to a story as its `setup`. */
export const clockAt = (at) => (context) => context.addInitScript((to) => {
  if (window !== window.top) return;   // the robot check's own frame keeps the real time, so what is tried is this site and not Cloudflare
  const kept = Number(window.name.match(/shift=(-?\d+)/)?.[1]), Real = Date, shift = Number.isFinite(kept) && kept ? kept : Date.parse(to) - Real.now();
  if (window === window.top) window.name = `shift=${shift}`;
  window.Date = class Date extends Real { constructor(...given) { if (given.length) super(...given); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
}, at);
