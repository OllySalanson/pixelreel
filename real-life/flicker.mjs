// Walking out of the door: the phone leaves the wifi, and there is no signal for one second just as Pixel Reel opens for the first
// time. Twenty openings on ordinary 4G, the second falling a little later each time. Six seconds on, with a good signal, is it alive?
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AS_LIVE, chromium, finish, madeReel, PHONE, sleep, stand, story, ask } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '900/month', PIXELREEL_REELS_PER_CONNECTION: '900', PIXELREEL_TRIES_PER_HOUR: '900' });
const made = await madeReel(here.url), browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), rows = [];
const FOUR_G = { latency: 85, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 }, SLOW = { latency: 200, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 };
const one = async (kind, net, speed, at, gone) => {
  const context = await browser.newContext(PHONE), page = await context.newPage(), cdp = await context.newCDPSession(page), lost = [];
  await cdp.send('Network.enable'); const set = (offline) => cdp.send('Network.emulateNetworkConditions', { offline, ...speed });
  page.on('requestfailed', (r) => lost.push(`${r.resourceType()}`)); await set(false);
  const began = Date.now(); let came = null; page.on('load', () => { came ??= Date.now() - began; });
  const going = page.goto(kind === 'front' ? here.url : made.url, { waitUntil: 'commit' }).catch(() => 'no page');
  if (at !== null) { await sleep(at); await set(true); await sleep(gone); await set(false); }
  const there = await going; await sleep(6000);
  let alive = 'alive', says = '';
  if (there === 'no page') alive = 'no page at all (the browser says so, and tries again)';
  else if (kind === 'front') {
    const sent = page.waitForRequest((r) => r.method() === 'POST' && new URL(r.url()).pathname === '/try', { timeout: 7000 }).then(() => true, () => false);
    await page.locator('.mynotes textarea').first().fill('My first morning at the cafe', { timeout: 3000 }).catch(() => {}); await page.locator('.mynotes button[type=submit]').first().click({ timeout: 3000 }).catch(() => {});
    if (!(await sent)) alive = /One moment/.test(await page.locator('.mynotes [role=status]').first().innerText().catch(() => '')) ? 'alive (waiting for the robot check)' : 'DEAD';
  } else { await page.locator('#watch .reel-big').click({ timeout: 3000 }).catch(() => {}); await sleep(3000); if (!(await page.evaluate(() => document.querySelector('#watch .reel')?.classList.contains('is-playing')).catch(() => false))) alive = 'DEAD'; }
  if (alive === 'DEAD') { await sleep(8000); says = await page.evaluate(() => [...document.querySelectorAll('.mynotes [role=status], .reel-words .on')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()).filter(Boolean).join(' / ')).catch(() => ''); await page.screenshot({ path: join(out, `dead-${kind}-${net}-${at}.jpg`), type: 'jpeg', quality: 75 }); }
  const row = { kind, net, at, came, lost: lost.length, alive, says }; rows.push(row); console.log(`[flicker] ${kind} on ${net}, gone for ${gone / 1000}s at ${at ?? '-'} ms: ${lost.length} files lost, ${alive}${says ? `, 14 seconds on it says "${says.slice(0, 120)}"` : ''}${came ? ` (page loaded by ${came} ms)` : ''}`);
  await context.close();
};
const jobs = [];
for (const kind of ['front', 'reel']) for (const [net, speed] of process.env.FINE ? [['4G', FOUR_G]] : [['4G', FOUR_G], ['slow', SLOW]]) for (const at of process.env.FINE ? [null, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 700] : [null, 200, 400, 600, 900, 1300, 1800, 2500, 3500]) jobs.push(() => one(kind, net, speed, at, 1000));
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await jobs.shift()(); }));
for (const kind of ['front', 'reel']) { const mine = rows.filter((r) => r.kind === kind && r.at !== null); console.log(`[flicker] ${kind}: dead ${mine.filter((r) => r.alive === 'DEAD').length} of ${mine.length}`); }
writeFileSync(join(out, 'flicker.json'), JSON.stringify(rows, null, 1)); await browser.close(); await finish(out); await here.stop(); process.exit(0);
