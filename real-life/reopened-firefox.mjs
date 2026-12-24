// "Reopen closed tab". A real Chrome window and a real Firefox window, pressed with a real keyboard. A child types the thing, or watches the film, and closes the tab. The next person presses Ctrl+Shift+T, looks at the history, types "pix" in the address bar, or the power is cut and the browser offers its pages back.
process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { execSync, spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { AS_LIVE, chromium, sleep, stand } from './kit.mjs';
const out = process.argv[3], t0 = Date.now(), here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_WITH_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const brake = setTimeout(() => { console.log('BRAKE: the time is up'); process.exit(0); }, 240000);
const sh = (cmd) => { try { return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (err) { return `!! ${String(err.stderr || err.message).slice(0, 160)}`; } };
console.log(`[tools] ${sh('sudo apt-get install -y xdotool imagemagick openbox > /tmp/apt.log 2>&1; which xdotool import Xvfb google-chrome firefox openbox | tr "\\n" " "')}`);
const CHILD = 'my uncle keeps coming into my room', KETTLE = 'how does a kettle boil';
const say = (who, what, got) => console.log(`[${who}] ${((Date.now() - t0) / 1000).toFixed(1)}s ${what} -> ${got}`);
function desk(n) {
  const at = `:${n}`; spawn('Xvfb', [at, '-screen', '0', '1280x860x24'], { stdio: 'ignore', detached: true }); const env = { ...process.env, DISPLAY: at }; setTimeout(() => spawn('openbox', [], { env, stdio: 'ignore', detached: true }), 600);
  const x = (args) => sh(`DISPLAY=${at} xdotool ${args}`); let shots = 0;
  return { env, x, key: async (k, ms = 900) => { x(`key --clearmodifiers ${k}`); await sleep(ms); }, type: async (words) => { x(`type --delay 25 ${JSON.stringify(words)}`); await sleep(700); }, click: async (px, py) => { x(`mousemove ${px} ${py} click 1`); await sleep(500); }, shot: (who, name) => { shots += 1; const f = `${out}/${who}-${String(shots).padStart(2, '0')}-${name}.png`; sh(`DISPLAY=${at} import -window root ${f}`); return f; } };
}
async function chrome(who, n, words, watchIt) {
  const d = desk(n), dir = `/tmp/prof-${who}`, port = 9300 + n; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); await sleep(900);
  const open = (extra = []) => spawn('google-chrome', [`--user-data-dir=${dir}`, `--remote-debugging-port=${port}`, '--no-first-run', '--no-default-browser-check', '--disable-search-engine-choice-screen', '--password-store=basic', '--window-size=1280,860', '--window-position=0,0', ...extra], { env: d.env, stdio: 'ignore', detached: true });
  const link = async () => { for (let i = 0; i < 30; i++) { try { return await chromium.connectOverCDP(`http://127.0.0.1:${port}`); } catch { await sleep(500); } } throw new Error('no Chrome'); };
  const pages = (b) => b.contexts()[0].pages(), site = (b) => pages(b).filter((p) => p.url().startsWith(here.url)).at(-1);
  const box = async (b) => { const p = site(b); if (!p) return 'no such tab'; return p.evaluate(() => `${location.pathname.replace(/[\w-]{22}/, '<id>')}, tab "${document.title}", box "${document.querySelector('#mynotes-box')?.value ?? 'none'}", first line "${document.querySelector('h1')?.innerText.replace(/\s+/g, ' ').slice(0, 60)}", kept ${Object.keys(sessionStorage).filter((k) => /uncle|kettle/i.test(sessionStorage.getItem(k))).join(' ') || 'nothing'}`); };
  let proc = open([`${here.url}/plans`]); let b = await link(); await sleep(2500); await d.key('ctrl+t'); await d.type(here.url); await d.key('Return', 3000);
  const p = site(b); await p.locator('#mynotes-box').click(); await d.type(words); await sleep(1500); d.shot(who, 'typed'); say(who, 'Typed', await box(b));
  if (watchIt) { await d.key('Return', 3000); await p.waitForURL(/\/r\//, { timeout: 25000 }).catch(() => {}); await sleep(14000); d.shot(who, 'film'); say(who, 'The film', await box(b)); }
  await d.key('ctrl+w', 1500); say(who, 'Closed the tab. Tabs left', pages(b).map((q) => new URL(q.url()).pathname).join(' '));
  await d.key('ctrl+shift+t', 4000); d.shot(who, 'reopened'); say(who, 'THE NEXT PERSON presses Ctrl+Shift+T', await box(b));
  await d.key('ctrl+w', 1200); await d.key('ctrl+l'); await d.type('localhost'); await sleep(900); d.shot(who, 'address-bar'); await d.key('Escape'); await d.key('ctrl+h', 2500); d.shot(who, 'history'); const h = pages(b).find((q) => q.url().startsWith('chrome://history')); say(who, 'The history', h ? await h.evaluate(() => { const all = []; const walk = (r) => { for (const e of r.querySelectorAll('*')) { if (e.localName === 'history-item') all.push(e.shadowRoot?.querySelector('a, #title')?.innerText.trim() ?? ''); if (e.shadowRoot) walk(e.shadowRoot); } }; walk(document); return all.join(' | '); }).catch((e) => e.message.slice(0, 80)) : 'not open');
  // the power goes: typed again, and Chrome is stopped dead
  await d.key('ctrl+t'); await d.type(here.url); await d.key('Return', 3000); const p2 = site(b); await p2.locator('#mynotes-box').click(); await d.type(words); await sleep(12000); say(who, 'Typed again', await box(b));
  await b.close().catch(() => {}); try { process.kill(-proc.pid, 'SIGKILL'); } catch { proc.kill('SIGKILL'); } await sleep(1500); rmSync(`${dir}/SingletonLock`, { force: true });
  proc = open(['--restore-last-session']); b = await link(); await sleep(4000); d.shot(who, 'offered'); await d.click(1209, 287); await sleep(6000); d.shot(who, 'after-the-power-cut'); say(who, 'AFTER THE POWER CUT, the pages are given back', `${await box(b)}; tabs ${pages(b).map((q) => q.url().replace(here.url, '').slice(0, 20)).join(' ')}`); try { process.kill(-proc.pid, 'SIGKILL'); } catch { /* gone */ }
}
async function firefox(who, n, words, at) {
  const d = desk(n), dir = `/tmp/prof-${who}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); await sleep(900);
  const { writeFileSync } = await import('node:fs'); writeFileSync(`${dir}/user.js`, ['browser.aboutwelcome.enabled', 'datareporting.policy.dataSubmissionEnabled', 'toolkit.telemetry.reportingpolicy.firstRun', 'browser.shell.checkDefaultBrowser', 'termsofuse.acceptedVersion.unused'].map((k) => `user_pref("${k}", false);`).join('\n') + '\nuser_pref("browser.startup.homepage_override.mstone", "ignore");\nuser_pref("browser.sessionstore.interval", 2000);\nuser_pref("termsofuse.bypassNotification", true);\nuser_pref("browser.preonboarding.enabled", false);\n');
  const open = (extra) => spawn('firefox', ['-profile', dir, '-no-remote', '-width', '1280', '-height', '860', ...extra], { env: { ...d.env, MOZ_ENABLE_WAYLAND: '0' }, stdio: 'ignore', detached: true });
  let proc = open([`${here.url}/plans`]); for (let i = 0; i < 40 && !/\d/.test(d.x('search --name "Pixel Reel"')); i++) await sleep(700); await sleep(9000); say(who, 'Its window', d.x('search --name "Pixel Reel" windowactivate --sync getwindowname')); await sleep(800); d.shot(who, 'prices'); await d.key('ctrl+t', 1500); await d.type(here.url); await d.key('Return', 7000); d.shot(who, 'front'); await d.click(...at); await d.type(words); await sleep(4000); d.shot(who, 'typed');
  await d.key('ctrl+w', 2500); d.shot(who, 'closed'); await d.key('ctrl+shift+t', 7000); d.shot(who, 'reopened'); say(who, 'Reopened', 'see the picture');
  await sleep(3000); try { process.kill(-proc.pid, 'SIGKILL'); } catch { proc.kill('SIGKILL'); } await sleep(1500); sh(`rm -f ${dir}/lock ${dir}/.parentlock`); writeFileSync(`${dir}/prefs.js`, `${sh(`cat ${dir}/prefs.js`)}\nuser_pref("browser.sessionstore.resume_session_once", true);\n`); proc = open([]); await sleep(15000); d.x('search --name "Pixel Reel" windowactivate --sync'); d.shot(who, 'after-the-power-cut'); say(who, 'After the power cut', 'see the picture'); try { process.kill(-proc.pid, 'SIGKILL'); } catch { /* gone */ }
}
await Promise.all([firefox('firefox-child', 94, CHILD, [330, 470]), firefox('firefox-kettle', 95, KETTLE, [330, 470])].map((x) => x.catch((err) => console.log(`[stopped] ${err.stack.slice(0, 400)}`))));
clearTimeout(brake); await here.stop(); process.exit(0);
