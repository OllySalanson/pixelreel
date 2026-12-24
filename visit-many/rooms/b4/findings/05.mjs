// site: PIXELREEL_FLOW_READY=2 PIXELREEL_FLOW_PACE=0.7
// needs the machine the site runs on: it makes a release (the stand's SIGUSR2) and looks in the stand's own folder
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { open, site } from '/srv/tools/open.mjs';
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), { page } = await open({ quiet: true });
await page.goto(`${site}/`);
await page.locator('#mynotes-box').fill('My own private letter from the clinic');
await page.locator('#mynotes-make').click(); await page.waitForURL(/\/r\//, { timeout: 15000 });
const id = /\/r\/([\w-]{22})/.exec(page.url())[1];
for (let i = 0; i < 400; i++) { if ((await (await fetch(`${site}/r/${id}/play.json`)).json()).videoState === 'making') break; await wait(100); }
process.kill(Number(readFileSync('/tmp/site.pid', 'utf8')), 'SIGUSR2'); await wait(300);
const said = await page.evaluate(async (id) => {
  const all = Object.values(localStorage).join(' '), key = (new RegExp(`"id":"${id}"[^}]*"key":"([^"]+)"`).exec(all) ?? new RegExp(`"key":"([^"]+)"[^}]*"id":"${id}"`).exec(all))[1];
  return (await fetch(`/r/${id}`, { method: 'DELETE', headers: { 'x-reel-key': key } })).status;
}, id);
await wait(9000);
const folder = `${execSync('ls -dt /tmp/pixelreel-flow-*').toString().split('\n')[0]}/reels/${id}`, left = existsSync(folder) ? readdirSync(folder) : [];
console.log(said === 200 && left.length ? `STILL THERE: a reel its maker was told is deleted has ${left.join(', ')} left in the store` : said === 200 ? 'GONE' : `it could not be deleted: ${said}`);
process.exitCode = said === 200 && !left.length ? 0 : 1;
