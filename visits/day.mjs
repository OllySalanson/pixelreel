// The 31st person of the day, with the front door on and the plan's own settings: the real service on main and on this branch,
// with a Claude that never answers, so nothing is written or paid for.
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
const out = process.argv[3], here = process.cwd();
execSync('git fetch -q --depth 1 origin main && git worktree add -q ../before FETCH_HEAD && ln -s "$PWD/node_modules" ../before/node_modules');
createServer(() => {}).listen(8899);
const browser = await chromium.launch();
await Promise.all([['before', `${here}/../before`, 8802], ['after', here, 8804]].map(async ([what, cwd, port]) => {
  const site = `http://localhost:${port}`;
  const service = spawn('node', ['service/main.mjs'], { cwd, stdio: 'inherit', env: { ...process.env, PORT: String(port), PIXELREEL_DATA: mkdtempSync(join(tmpdir(), 'data-')), PIXELREEL_WARM_VOICE: '0', PIXELREEL_TRUST_PROXY: '1',
    PIXELREEL_TRY: '1', ANTHROPIC_API_KEY: 'none', ANTHROPIC_BASE_URL: 'http://localhost:8899', PIXELREEL_SPEECHIFY_KEY: 'none',
    PIXELREEL_DOOR: '1', PIXELREEL_DOOR_DB: 'memory', PIXELREEL_DOOR_SECRET: 'a secret for this visit, of more than 32 letters', PIXELREEL_TURNSTILE_SITEKEY: '1x00000000000000000000BB', PIXELREEL_TURNSTILE_SECRET: '1x0000000000000000000000000000000AA',
    PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day', PIXELREEL_REELS_PLAN_FREE: '5/month', PIXELREEL_FREE_POT: '10', PIXELREEL_STOP: '50' } });
  for (let i = 0; i < 60; i++) { try { await fetch(site); break; } catch { await new Promise((ok) => setTimeout(ok, 1000)); } }
  const said = [];
  for (let n = 1; n <= 30; n++) said.push((await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'gb', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-forwarded-for': `198.51.100.${n}` }, body: JSON.stringify({ notes: [`what is number ${n} for in my own letter`] }) })).status);
  console.log(what, 'the first thirty:', said.join(' '));
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London', extraHTTPHeaders: {} })).newPage();
  await page.goto(site);
  await page.fill('#mynotes-box', 'why does my gas bill go up in winter');
  await page.click('#mynotes-make');
  await Promise.race([page.waitForURL(/\/r\//, { timeout: 25000 }), page.waitForSelector('text=/all the new reels|No more reels/', { timeout: 25000 })]).catch(() => {});
  await page.waitForTimeout(1500);
  console.log(what, 'person 31 ->', page.url().replace(/\/r\/.*/, '/r/...'));
  await page.screenshot({ path: `${out}/person-31-${what}.png` });
  service.kill('SIGKILL');
}));
await browser.close();
process.exit(0);
