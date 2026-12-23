// Thirty-one reels made on one device: what Your reels lists, on main's site and on this one, on a phone and a laptop.
import { execSync, spawn } from 'node:child_process';
import { chromium } from 'playwright';
const out = process.argv[3], here = process.cwd();
execSync('git fetch -q --depth 1 origin main && git worktree add -q ../before FETCH_HEAD && ln -s "$PWD/node_modules" ../before/node_modules');
const browser = await chromium.launch();
const things = ['front window', 'till', 'spring service', 'tyre pump', 'lost keys', 'opening hours', 'returns', 'gift cards', 'bike hire', 'helmet sizes'];
await Promise.all([['before', `${here}/../before`, 8802], ['after', here, 8804]].map(async ([what, cwd, port]) => {
  const site = `http://localhost:${port}`;
  const stand = spawn('node', ['scripts/flow-stand.mjs', String(port)], { cwd, stdio: 'ignore', env: { ...process.env, PIXELREEL_FLOW_READY: '0', PIXELREEL_FLOW_PACE: '0.02' } });
  for (let i = 0; i < 60; i++) { try { await fetch(site); break; } catch { await new Promise((ok) => setTimeout(ok, 1000)); } }
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage();
  await page.goto(site);
  // each made as the box makes one, and remembered by the site's own list
  await page.evaluate(async (things) => {
    const { rememberMine, updateMine } = await import('/site/js/mine.js');
    for (let n = 1; n <= 31; n++) {
      const res = await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'gb' }, body: JSON.stringify({ notes: [`how do we explain number ${n}`] }) });
      const { id, key } = await res.json();
      rememberMine(localStorage, { id, title: 'Your reel', key });
      updateMine(localStorage, id, { name: n === 1 ? 'The first reel I made' : `Reel ${n}: ${things[n % things.length]}` });
      await new Promise((ok) => setTimeout(ok, 30));
    }
  }, things);
  await page.waitForTimeout(20000);
  let asked = 0;
  page.on('request', (r) => { if (r.url().endsWith('/play.json')) asked += 1; });
  await page.goto(`${site}/yours`, { waitUntil: 'networkidle' });
  console.log(what, 'listed', await page.locator('#mine-list .poster').count(), 'asked about', asked, 'as the page opens');
  await page.screenshot({ path: `${out}/${what}-top.png` });
  await page.fill('#mine-find-box', 'first');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/${what}-find-the-first.png` });
  await page.fill('#mine-find-box', '');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(4000);
  console.log(what, 'asked about', asked, 'at the end of the list');
  await page.screenshot({ path: `${out}/${what}-end-of-the-list.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${site}/yours`, { waitUntil: 'networkidle' });
  await page.locator('#mine-list .mine-reel').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/${what}-phone.png` });
  await context.close();
  stand.kill();
}));
await browser.close();
process.exit(0);
