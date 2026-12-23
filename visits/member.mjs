// A paying member on this site and on main's: the sixth reel in an hour, and one more once strangers have made the day's.
import { execSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const out = process.argv[3], here = process.cwd();
execSync('git fetch -q --depth 1 origin main && git worktree add -q ../before FETCH_HEAD && ln -s "$PWD/node_modules" ../before/node_modules');
for (const at of [here, `${here}/../before`]) {   // everybody who signs in to this stand has paid
  const file = `${at}/scripts/flow-stand.mjs`;
  writeFileSync(file, readFileSync(file, 'utf8').replace('  log(`the front door is on:', '  const signIn = made.accounts.signIn.bind(made.accounts);\n  made.accounts.signIn = async (...said) => { const a = await signIn(...said), found = await db.get(`accounts/${a.id}`); await db.put(`accounts/${a.id}`, { ...found.data, plan: \'more\' }, { version: found.version }); return a; };\n  log(`the front door is on:'));
}
const browser = await chromium.launch();
let port = 8800;
for (const [what, at] of [['before', `${here}/../before`], ['after', here]]) for (const [when, limits] of [['sixth-in-the-hour', { PIXELREEL_TRIES_PER_HOUR: '5' }], ['the-day-is-full', { PIXELREEL_TRIES_PER_DAY: '2' }]]) {
  port += 2;
  const site = `http://localhost:${port}`;
  const stand = spawn('node', ['scripts/flow-stand.mjs', String(port)], { cwd: at, stdio: 'inherit', env: { ...process.env, PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_READY: '4', PIXELREEL_FLOW_PACE: '0.05', PIXELREEL_REELS_WITHOUT_ACCOUNT: '5/day', PIXELREEL_REELS_PLAN_MORE: '100/month', PIXELREEL_STOP: '50', PIXELREEL_FREE_POT: '10', ...limits } });
  for (let i = 0; i < 60; i++) { try { await fetch(site); break; } catch { await new Promise((ok) => setTimeout(ok, 1000)); } }
  const visitor = async () => (await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' })).newPage();
  const make = async (page, words) => {
    await page.goto(site);
    await page.fill('#mynotes-box', words);
    await page.click('#mynotes-make');
    await Promise.race([page.waitForURL(/\/r\//, { timeout: 25000 }), page.waitForSelector('text=/No more reels|all the new reels/', { timeout: 25000 })]).catch(() => {});
    await page.waitForTimeout(1200);
    console.log(what, when, words, '->', page.url().replace(/\/r\/.*/, '/r/...'));
  };
  if (when === 'the-day-is-full') for (const n of [1, 2]) { const stranger = await visitor(); await make(stranger, `how do I tie a stranger's knot ${n}`); await stranger.context().close(); }
  const sam = await visitor();
  await sam.goto(`${site}/account/google?back=/`);
  await sam.fill('input[name=code]', 'sam@example.org');
  await sam.click('button');
  await sam.waitForURL(`${site}/**`);
  if (when === 'sixth-in-the-hour') for (let i = 1; i <= 5; i++) await make(sam, `how do I pack parcel number ${i}`);
  await make(sam, 'how do I pack parcel number 6');
  await sam.screenshot({ path: `${out}/${when}-${what}.png` });
  await sam.goto(site);
  await sam.click('.top-account').catch(() => {});
  await sam.waitForTimeout(800);
  await sam.screenshot({ path: `${out}/${when}-${what}-account.png` });
  await sam.context().close();
  stand.kill();
}
await browser.close();
process.exit(0);
