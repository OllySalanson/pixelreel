// A visit (scripts/visit.mjs): plays the six films of the hard questions to their ends, and says how long each scene's picture stood still while its line was read.
// Two of them are played beside that as they were before, from the commit before the change, so that the looking is known to see the fault.
import { chromium } from 'playwright';
import { keeps } from './once.mjs';
const [site, out] = process.argv.slice(2), FILMS = ['the-big-bang', 'dark-matter', 'how-chatgpt-talks', 'bigger-infinities', 'butterfly-tornado', 'what-bitcoin-is'];
const BEFORE = 'https://raw.githubusercontent.com/OllySalanson/pixelreel/221b24bbd956b0d44127cdc0f136618813451493/reels', browser = keeps(await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }));
let wrong = 0;
async function watch(name, old = false) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), faults = []; page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 160)));
  const was = old ? await (await fetch(`${BEFORE}/${name}/reel.json`)).text() : null; let given = 0;
  if (old) await page.route(new RegExp(`/reels/${name}/reel\\.json`), (route) => { given++; return route.fulfill({ contentType: 'application/json', body: was }); });
  try {
    await page.goto(new URL(`/watch/${name}`, site).href); await page.waitForFunction(() => document.querySelector('.reel[data-reel]')?.pixelreel?.show); await page.waitForTimeout(800);
    await page.locator('main .reel .reel-play').first().click();
    const got = await page.evaluate(() => new Promise((done) => {
      const { pixelreel } = document.querySelector('.reel[data-reel]'), from = document.querySelector('.reel[data-reel] canvas[role=img]'), small = Object.assign(document.createElement('canvas'), { width: 320, height: 180 }), pen = small.getContext('2d', { willReadFrequently: true }); pen.imageSmoothingEnabled = false;
      const scenes = pixelreel.show.reel.scenes.map(() => ({ seen: 0, still: 0, rests: [], from: 0, to: 0 })), began = performance.now(); let last = null, since = 0, at = -1, plays = false;
      const look = setInterval(() => {
        const { player } = pixelreel, now = performance.now(), index = player.index; plays ||= player.playing;
        if (index !== at) { at = index; since = player.positionMs; last = null; if (scenes[at]) scenes[at].from = since; }
        pen.drawImage(from, 0, 0, 320, 180); const bits = new Uint32Array(pen.getImageData(0, 0, 320, 180).data.buffer); let sum = 0; for (let i = 0; i < bits.length; i++) sum = (Math.imul(sum, 31) + bits[i]) | 0;
        if (sum !== last) { if (last !== null && player.positionMs - since > 1500) scenes[at]?.rests.push([since, player.positionMs]); last = sum; since = player.positionMs; }
        const scene = scenes[at]; if (scene) { scene.seen++; scene.to = player.positionMs; scene.open = since; scene.still = Math.max(scene.still, player.positionMs - since); }
        if (now - began > 130000 || (plays && !player.playing && player.positionMs > pixelreel.show.line.total - 1500)) { clearInterval(look); done({ scenes, position: player.positionMs, total: pixelreel.show.line.total, keys: Object.keys(player).slice(0, 30) }); }
      }, 100);
    }));
    const lines = got.scenes.map(({ from, to, open, rests }, n) => { const s = (ms) => Math.round((ms - from) / 100) / 10, all = [...rests.map(([a, b]) => `${s(a)}-${s(b)}`)], tail = (to - open) / 1000; return `${n + 1}: ${s(to)} s, ends still ${Math.round(tail * 10) / 10}${all.length ? `, rests ${all.join(' ')}` : ''}`; }); console.log(`RESTS ${name}${old ? ' AS IT WAS' : ''}: ${lines.join(' | ')}`);
    const stands = got.scenes.map(({ still, seen }) => (seen ? Math.round(still / 100) / 10 : 'not seen')), whole = got.position > got.total - 2500, most = Math.max(...stands.filter(Number)), ok = old ? most > 3 && given > 0 : whole && !stands.includes('not seen') && most < 2.5;
    if (!ok) wrong++;
    console.log(`${ok ? 'right' : 'WRONG'} ${name}${old ? ' AS IT WAS' : ''}: ${Math.round(got.position / 1000)} of ${Math.round(got.total / 1000)} s, longest each scene stood still: ${stands.join(', ')} s${ok ? '' : ` ${got.keys.join(',')}`}`);
    if (!old) await page.locator('.reel[data-reel] canvas[role=img]').first().screenshot({ path: `${out}/${name}.png` });
  } catch (fault) { wrong++; console.log(`WRONG ${name}: ${fault.message.split('\n')[0]}`); }
  if (faults.length) { wrong++; console.log(`WRONG ${name}: the page complained: ${faults.join(' / ')}`); }
  await context.close();
}
await Promise.all([...FILMS.map((name) => watch(name)), ...FILMS.slice(3, 5).map((name) => watch(name, true))]);
await browser.close(); console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
