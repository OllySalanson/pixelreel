// Play pressed once on each of nine answers on the live site whose newly put right lines Peter reads, so that no visitor waits for them. Uncounted, one after another; a request to read any other answer is stopped here.
import { browserOf, closeAll, PHONE, sleep } from './kit.mjs';
const root = 'https://pixelreel.pro', headers = { 'x-reel-count': 'off' }, NAMES = ["why-do-paper-cuts-hurt-so-much", "why-dont-microwaves-heat-the-plate", "why-is-space-dark-if-the-sun-is-so-bright", "how-do-you-make-a-strong-password", "why-is-a-banknote-worth-anything", "how-does-a-video-call-cross-the-ocean", "what-actually-is-a-hiccup", "why-does-cling-film-cling", "why-do-cut-apples-go-brown"];
const clips = (name) => fetch(`${root}/reels/${name}/audio/manifest.json`, { headers, signal: AbortSignal.timeout(20000) }).then((r) => (r.ok ? r.json() : { clips: [] })).then((m) => m.clips?.length ?? 0).catch(() => -1);
const scenes = (name) => fetch(`${root}/reels/${name}/reel.json`, { headers, signal: AbortSignal.timeout(20000) }).then((r) => r.json()).then((m) => m.scenes.length);
const browser = await browserOf();
for (const name of NAMES) { const context = await browser.newContext({ ...PHONE, locale: 'en-GB', extraHTTPHeaders: headers }), page = await context.newPage(), asks = [];
  await context.route(/google-analytics|googletagmanager/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await context.route('**/watch/*/voice', (r) => { const own = new URL(r.request().url()).pathname === `/watch/${name}/voice`; asks.push(own); return own && r.request().method() === 'POST' ? r.continue() : r.abort(); });
  await context.route('**/try**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  try { const of = await scenes(name), before = await clips(name); await page.goto(`${root}/watch/${name}`); await sleep(1500); const t = Date.now(); await page.locator('.reel-big:visible, .reel-play:visible').first().click(); let whole = before === of ? 0 : null; while (whole === null && Date.now() - t < 150_000) { await sleep(1500); if (await clips(name) === of) whole = Date.now() - t; }
    console.log(`PRESSED ${whole === null ? 'WRONG' : 'right'} ${name}: ${before} of ${of} lines had been read, ${await clips(name)} now, ${whole === null ? 'not whole in 150 s' : `whole after ${Math.round(whole / 1000)} s`}; asked to be read ${asks.length} time(s)`); } catch (e) { console.log(`PRESSED WRONG ${name} stopped: ${e.message.split('\n')[0].slice(0, 160)}`); } await context.close(); }
await closeAll(); process.exit(0);
