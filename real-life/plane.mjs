// A reel saved for an aeroplane. The phone is turned off and on again before it takes off. Does it play? Four ways, two browsers, and what the browser itself has kept.
import { AS_LIVE, chromium, finish, firefox, PHONE, madeReel, sleep, stand } from './kit.mjs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), path = new URL(made.url).pathname;
const kept = (p) => p.evaluate(async () => { const all = {}; for (const name of await caches.keys()) all[name.replace(/^pixelreel-/, '')] = (await (await caches.open(name)).keys()).length; const reels = (await caches.keys()).find((n) => /reel/i.test(n.replace(/^pixelreel-/, ''))); const its = reels ? (await (await caches.open(reels)).keys()).map((r) => new URL(r.url).pathname.replace(/^\/r\/[^/]+/, '/r/<id>')) : []; return `${JSON.stringify(all)} its own: ${its.slice(0, 5).join(' ')} (${its.length})`; }).catch((e) => e.message.split('\n')[0]);
const saw = (p) => p.evaluate(() => `"${document.title.slice(0, 40)}" ${document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 90) ?? 'nothing'}`).catch((e) => e.message.split('\n')[0]);
const go = async (p, at) => { const r = await p.goto(here.url + at, { timeout: 15000 }).catch((e) => e); await sleep(1800); return `${r === null ? 'no answer object' : r instanceof Error ? r.message.split('\n')[0].slice(0, 90) : `${r.status()}${r.fromServiceWorker?.() ? ' from the phone itself' : ''}`} ${await saw(p)}`; };
await Promise.all([['stays-on', chromium, 0, false], ['off-at-once', chromium, 0, true], ['off-after-ten', chromium, 10000, true], ['off-after-ten-firefox', firefox, 10000, true]].map(async ([name, type, wait, off]) => {
  const say = (w, x) => console.log(`[plane] ${name}: ${w} -> ${x}`), dir = mkdtempSync(join(tmpdir(), 'plane-')), opts = { ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }; if (type === firefox) delete opts.isMobile;
  try {
    let c = await type.launchPersistentContext(dir, opts), p = c.pages()[0] ?? await c.newPage();
    await p.goto(made.url); await sleep(2500); await p.locator('button:visible').filter({ hasText: /^Save/ }).first().click(); await p.waitForFunction(() => /Saved\./.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {}); say('Saved', await kept(p)); await sleep(wait);
    if (off) { await c.close(); c = await type.launchPersistentContext(dir, opts); p = c.pages()[0] ?? await c.newPage(); await sleep(1000); }
    await c.setOffline(true);
    say('Its own link, no internet', await go(p, path)); say('Kept', await kept(p));
    await p.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 70 });
    const key = p.locator('.reel-big, button:has-text("Play")').first(); await key.click({ timeout: 4000 }).catch((e) => say('Play', e.message.split('\n')[0])); await sleep(5000);
    say('Plays it', await p.evaluate(() => `${document.querySelector('.reel-time')?.innerText} ${document.querySelector('#watch .reel, .reel')?.className}`).catch(() => 'nothing'));
    say('Your reels', await go(p, '/yours')); say('The front page', await go(p, '/'));
    await c.close();
  } catch (e) { say('stopped', e.message.split('\n')[0]); }
}));
await here.stop(); process.exit(0);
