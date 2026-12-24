// A saved reel, with no internet, in three browsers: once by the browser's own offline switch, and once with the site really not there to be reached.
import { AS_LIVE, chromium, firefox, webkit, PHONE, madeReel, sleep, stand } from './kit.mjs';
import { mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3];
if (process.env.MENDED) { execFileSync('git', ['fetch', '--depth=1', 'origin', process.env.MENDED]); execFileSync('git', ['checkout', 'FETCH_HEAD', '--', 'site/js/sw.js']); console.log('[plane3] with the mended helper'); }
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), path = new URL(made.url).pathname;
const saw = (p) => p.evaluate(() => `${location.pathname.slice(0, 3)} "${document.title.slice(0, 30)}" ${document.querySelector('#watch .reel, .reel')?.className ?? 'no reel'} ${document.querySelector('.reel-time')?.innerText ?? ''} words: ${document.querySelector('.reel-words')?.innerText.replace(/\s+/g, ' ').slice(0, 60)} online: ${navigator.onLine}`).catch((e) => e.message.split('\n')[0]);
const fetches = (p) => p.evaluate(async (to) => { const all = []; for (const [n, o] of [['plain', {}], ['no-store', { cache: 'no-store' }]]) all.push(`${n}: ${await fetch(`${to}/play.json`, o).then((r) => r.status, (e) => e.message)}`); const c = await caches.open((await caches.keys()).find((k) => /reel/.test(k.replace('pixelreel-', '')))); all.push(`in the cupboard: ${Boolean(await c.match(`${to}/play.json`))}; helped by: ${navigator.serviceWorker.controller?.scriptURL.slice(-6) ?? 'nobody'}`); return all.join(', '); }, path).catch((e) => e.message.split('\n')[0]);
let ready = 0; const people = [['chrome', chromium, 'switch'], ['chrome', chromium, 'gone'], ['firefox', firefox, 'switch'], ['firefox', firefox, 'gone'], ['safari', webkit, 'gone']];
let go; const gone = new Promise((r) => { go = r; }); const need = people.length;
await Promise.all(people.map(async ([name, type, how]) => {
  const say = (w, x) => console.log(`[plane3] ${name}/${how}: ${w} -> ${x}`), dir = mkdtempSync(join(tmpdir(), 'plane-')), opts = { ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }; if (type === firefox) delete opts.isMobile;
  let counted = false; const count = () => { if (!counted) { counted = true; if (++ready === need) go(); } };
  try {
    let c = await type.launchPersistentContext(dir, opts), p = c.pages()[0] ?? await c.newPage();
    await p.goto(made.url); await sleep(3000); await p.locator('button:visible').filter({ hasText: /^Save/ }).first().click(); await sleep(6000); say('Saved', await p.evaluate(() => /Saved\./.test(document.body.innerText)));
    await c.close(); c = await type.launchPersistentContext(dir, opts); p = c.pages()[0] ?? await c.newPage(); await sleep(800);
    if (how === 'switch') { await c.setOffline(true); await p.goto(here.url + path).catch((e) => say('!', e.message.split('\n')[0])); await sleep(4000); say('Its own link', await saw(p)); say('Asks', await fetches(p)); count(); await gone; }
    else { count(); await gone; await sleep(1500); await p.goto(here.url + path).catch((e) => say('!', e.message.split('\n')[0])); await sleep(4000); say('Its own link', await saw(p)); say('Asks', await fetches(p)); await p.keyboard.press('Space'); await sleep(5000); say('Presses Play', await saw(p)); await p.goto(`${here.url}/`).catch((e) => say('!', e.message.split('\n')[0])); await sleep(2500); say('The site', await saw(p)); }
    await p.screenshot({ path: join(out, `${name}-${how}.jpg`), type: 'jpeg', quality: 70 }); await c.close();
  } catch (e) { say('stopped', e.message.split('\n')[0]); count(); }
}).concat([gone.then(() => here.stop())]));
process.exit(0);
