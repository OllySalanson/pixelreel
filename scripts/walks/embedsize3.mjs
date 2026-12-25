// A reel in a frame on somebody else's website: how tall its picture is, and whether the words it holds in readiness take any room, at the sizes our copied code makes and smaller
import { AS_LIVE, browserOf, closeAll, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const here = await stand(9750, AS_LIVE), chrome = await browserOf();
const { readdirSync } = await import('node:fs'); const names = []; for (const n of readdirSync('reels').filter((n) => !/-(?:door|till)$/.test(n))) { if (names.length >= 12) break; if ((await fetch(`${here.url.replace(/\/$/, '')}/watch/${n}/embed`)).status === 200) names.push(n); }
for (const name of names) for (const [w, h] of [[480, 270], [640, 360]]) {
  const context = await chrome.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' }), page = await context.newPage(); page.setDefaultTimeout(15000);
  try { const got = await page.goto(`${here.url.replace(/\/$/, "")}/watch/${name}/embed`); await page.locator('canvas').first().waitFor(); await sleep(700);
    const m = await page.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(), held = [...document.querySelectorAll('[data-held]')]; return { tall: Math.round(c.height), wide: Math.round(c.width), held: held.length, shown: held.filter((e) => getComputedStyle(e).display !== 'none').length, words: Math.round(document.querySelector('.reel-words')?.getBoundingClientRect().height ?? 0), at: document.querySelector('#watch') ? 'has #watch' : 'no #watch' }; });
    console.log(`EMBED3 ${m.shown ? 'WRONG' : 'right'} ${name} ${w}x${h} (${got.status()}): picture ${m.wide} by ${m.tall}, words' room ${m.words}, held words ${m.held}, taking room ${m.shown}, ${m.at}`); await page.screenshot({ path: `${out}/${name}-${w}.jpg`, type: 'jpeg', quality: 60 }); } catch (e) { console.log(`EMBED3 WRONG ${name} ${w}x${h} stopped: ${e.message.split('\n')[0].slice(0, 140)}`); }
  await context.close(); }
await closeAll(); await here.stop(); process.exit(0);
