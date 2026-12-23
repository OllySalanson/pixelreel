// Twenty of the live site's ready reels, watched right through at a phone's size and a laptop's: a picture of the player each second, laid out on one sheet.
// No question is pressed: a page that asks for a reel stops the visit, so nothing is made or read aloud.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'; import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), root = site.replace(/\/$/, ''), WANT = [21, 57, 55, 100, 17, 98, 108];
import { readFileSync } from 'node:fs'; const ALL = JSON.parse(readFileSync(new URL('./ready-reels.json', import.meta.url), 'utf8'));
const { ready } = await (await fetch(`${root}/try?ready`, { headers: { 'x-reel-place': 'GB' } })).json(), todo = WANT.map((n) => [n, ALL[n].q]).filter(([, q]) => ready.includes(q)); console.log(`rows ready ${ready.length}, watching ${todo.length}`);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let stop = false;
const SIZES = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } };
async function visitor(size) {
  const context = await browser.newContext({ ...SIZES[size], serviceWorkers: 'block', locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-voice', '{"narrator":"peter"}'); localStorage.setItem('pixelreel-place', 'GB'); } catch { /* none here */ } });
  await context.route((url) => url.pathname === '/try', (route) => { if (route.request().method() === 'POST') { stop = true; console.log('rows ! the page asked for a reel, held back'); return route.abort(); } return route.continue(); });
  return context;
}
async function watch(n, size, path) {
  const context = await visitor(size), page = await context.newPage(), dir = `/tmp/raw/${n}-${size}`; mkdirSync(dir, { recursive: true });
  page.on('pageerror', (e) => console.log(`rows ${n} ${size} ! page error ${e.message.slice(0, 160)}`)); page.on('response', (r) => { if (r.status() >= 400) console.log(`rows ${n} ${size} ! ${r.status()} ${new URL(r.url()).pathname.slice(0, 60)}`); });
  await page.route('**/reels/blue-sky/reel.json*', (route) => route.fulfill({ json: ALL[n].reel })); await page.route('**/blue-sky/**/manifest.json*', (route) => route.fulfill({ json: { clips: [] } }));
  await page.goto(`${root}${path}`, { waitUntil: 'load' }); const big = page.locator('section.watch .reel-big'); await big.waitFor({ timeout: 30_000 }); await page.waitForTimeout(1200);
  const player = page.locator('section.watch .reel'); await player.scrollIntoViewIfNeeded(); await player.screenshot({ path: `${dir}/000.jpg`, type: 'jpeg', quality: 80 }); await big.click(); const began = Date.now(); let k = 1, over = 0;
  while (Date.now() - began < 95_000 && over < 2) { await page.waitForTimeout(Math.max(0, began + k * 1000 - Date.now())); await player.screenshot({ path: `${dir}/${String(k).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 }); k++; const [now, all] = (await player.innerText()).match(/(\d+:\d\d) ?\/ ?(\d+:\d\d)/)?.slice(1) ?? []; if (now && now === all) over++; }
  // one sheet of them all, in order, left to right, laid out by the browser
  const wide = size === 'phone' ? 250 : 420, cols = size === 'phone' ? 10 : 6, table = await (await browser.newContext({ viewport: { width: cols * (wide + 4), height: 600 } })).newPage();
  await table.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px">${readdirSync(dir).sort().map((name) => `<img width="${wide}" src="data:image/jpeg;base64,${readFileSync(`${dir}/${name}`).toString('base64')}">`).join('')}</body>`, { waitUntil: 'load' });
  await table.screenshot({ path: `${out}/${n}-${size}.jpg`, type: 'jpeg', quality: 80, fullPage: true }); await table.context().close();
  console.log(`rows ${n} ${size} ${k} pictures`); await context.close();
}
// two reels at a time, each on both sizes; the reel's own words and pictures are given to the live site's player, so nothing is asked of its reel maker
await Promise.all([1, 2].map(async () => { while (todo.length && !stop) { const [n] = todo.shift(); try { await Promise.all(['phone', 'laptop'].map((size) => watch(n, size, '/watch/blue-sky'))); } catch (e) { console.log(`rows ${n} ! ${String(e.message).split('\n')[0].slice(0, 200)}`); } } }));
await browser.close();
