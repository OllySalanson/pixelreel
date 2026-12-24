// Out of the front door: the phone drops the wifi and takes the mobile network, just as Pixel Reel opens for the first time. Every
// connection there was dies, and new ones work at once (or a second later). At forty moments. Eight seconds on: is it alive, and does it say anything?
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AS_LIVE, chromium, finish, firefox, line, madeReel, PHONE, sleep, stand, ask, webkit, IPHONE } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '900/month', PIXELREEL_REELS_PER_CONNECTION: '900', PIXELREEL_TRIES_PER_HOUR: '900' });
const made = await madeReel(here.url), rows = []; let port = 9200;
const kinds = { chrome: [await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), PHONE], safari: [await webkit.launch(), IPHONE] };
const one = async (what, kind, at, gone) => {
  const l = await line(port++), [browser, device] = kinds[kind]; l.slow(120, 900_000);
  const context = await browser.newContext({ ...device, proxy: l.proxy }), page = await context.newPage(); let lost = 0; page.on('requestfailed', (r) => { if (new URL(r.url()).port === '8800') lost++; });
  const going = page.goto(what === 'front' ? here.url : made.url, { waitUntil: 'commit', timeout: 20000 }).catch(() => 'no page');
  await sleep(at); if (gone) { l.network(); l.hole(); await sleep(gone); l.network(); } else l.network();
  const there = await going; await sleep(7000); let alive = 'alive', says = '';
  if (there === 'no page') alive = 'no page (the browser says so)';
  else if (what === 'front') { const sent = page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname === '/try', { timeout: 6000 }).then(() => true, () => false); await page.locator('.mynotes textarea').first().fill('My first morning at the cafe', { timeout: 2500 }).catch(() => {}); await page.locator('.mynotes button[type=submit]').first().click({ timeout: 2500 }).catch(() => {}); if (!(await sent)) alive = 'DEAD'; }
  else { await page.locator('#watch .reel-big').click({ timeout: 2500 }).catch(() => {}); await sleep(3000); if (!(await page.evaluate(() => document.querySelector('#watch .reel')?.classList.contains('is-playing')).catch(() => false))) alive = 'DEAD'; }
  const plain = await page.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgba(0, 0, 0, 0)').catch(() => null);
  if (alive === 'DEAD' || plain) { says = await page.evaluate(() => [...document.querySelectorAll('.mynotes [role=status], .reel-words .on, .reel-big')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean).join(' / ')).catch(() => ''); await page.screenshot({ path: join(out, `${what}-${kind}-${at}-${gone}.jpg`), type: 'jpeg', quality: 72 }).catch(() => {}); }
  rows.push({ what, kind, at, gone, lost, alive, plain, says }); console.log(`[flick2] ${what} in ${kind}, changed at ${at} ms${gone ? `, a second between` : ''}: ${lost} files lost, ${alive}${plain ? ', with no styles' : ''}${says ? `, says "${says.slice(0, 100)}"` : ''}`);
  await context.close(); await l.stop();
};
const jobs = [];
for (const [what, kind] of [['front', 'chrome'], ['reel', 'chrome'], ['reel', 'safari']]) for (const gone of [0, 1000]) for (const at of [350, 500, 650, 800, 950, 1150, 1400, 1800]) jobs.push(() => one(what, kind, at, gone));
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await jobs.shift()().catch((e) => console.log(`[flick2] one stopped: ${e.message.split('\n')[0]}`)); }));
for (const what of ['front', 'reel']) for (const kind of ['chrome', 'safari']) { const mine = rows.filter((r) => r.what === what && r.kind === kind); if (mine.length) console.log(`[flick2] ${what} in ${kind}: dead ${mine.filter((r) => r.alive === 'DEAD').length}, no styles ${mine.filter((r) => r.plain).length}, of ${mine.length}`); }
writeFileSync(join(out, 'flicker2.json'), JSON.stringify(rows, null, 1)); for (const [b] of Object.values(kinds)) await b.close(); await finish(out); await here.stop(); process.exit(0);
