// Browsers that will never be newer: Windows 7 stopped at Chrome 109 and Firefox 115, an iPhone 7 at Safari 15. The real old
// browsers, each driven by the Playwright of its own year, doing the one thing people come to do.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { AS_LIVE, madeReel, sleep, stand } from './kit.mjs';
const out = process.argv[3], home = '/tmp/old-browsers';
const run = (cmd, args, env = {}) => new Promise((done) => { const p = spawn(cmd, args, { env: { ...process.env, ...env } }); let said = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { said += d; }); p.on('exit', (code) => done({ code, said: said.slice(-400) })); });
const only = (process.env.OLD_ONLY ?? '').split(',').filter(Boolean);
const OLD = [
  { name: 'chrome-109-windows-7', who: 'Derek, 74, on the Windows 7 laptop that still works', from: '1.29.2', kind: 'chromium', device: { viewport: { width: 1366, height: 640 } } },
  { name: 'firefox-115-windows-7', who: 'Derek\'s wife, who likes Firefox', from: '1.37.1', kind: 'firefox', device: { viewport: { width: 1366, height: 640 } } },
  { name: 'chrome-102-old-tablet', who: 'A library\'s old tablet, two years behind when it was put in the drawer', from: '1.22.2', kind: 'chromium', device: { viewport: { width: 800, height: 1100 }, hasTouch: true, isMobile: true } },
  { name: 'chrome-102-laptop', who: 'A school laptop nobody has updated since 2022', from: '1.22.2', kind: 'chromium', device: { viewport: { width: 1366, height: 640 } } },
  { name: 'tv-2023', who: 'The Hughes family, in the browser of a television bought in 2023 (Chrome 94 inside)', from: '1.14.1', kind: 'chromium', device: { viewport: { width: 1920, height: 1080 } } },
  { name: 'tv-2022-lg', who: 'A television of 2022', from: '1.5.2', kind: 'chromium', device: { viewport: { width: 1920, height: 1080 } } },
  { name: 'tv-2023-filled', who: 'The same as tv-2023, with four functions it lacks put in', from: '1.14.1', kind: 'chromium', filled: true, device: { viewport: { width: 1920, height: 1080 } } },
  { name: 'tv-2022-filled', who: 'The same as tv-2022-lg, with four functions it lacks put in', from: '1.5.2', kind: 'chromium', filled: true, device: { viewport: { width: 1920, height: 1080 } } },
  { name: 'tv-2022-samsung', who: 'Another television of 2022', from: '1.4.2', kind: 'chromium', device: { viewport: { width: 1920, height: 1080 } } },
  { name: 'safari-15-iphone-7', who: 'Bev\'s iPhone 7, which stops at iOS 15', from: '1.22.2', kind: 'webkit', device: { viewport: { width: 375, height: 553 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }
].filter((o) => !only.length || only.includes(o.kind) || only.includes(o.name));
if (only.includes('firefox')) { const got = await run('sudo', ['apt-get', 'install', '-y', '-q', 'libdbus-glib-1-2', 'libdbus-1-3']); console.log(`[old] the library it wants: ${got.code}`); }
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const got = await Promise.all([...new Set(OLD.map((o) => o.from))].map(async (v) => {
  const dir = join(home, v); mkdirSync(dir, { recursive: true });
  const env = { PLAYWRIGHT_BROWSERS_PATH: join(dir, 'browsers'), PLAYWRIGHT_DOWNLOAD_HOST: 'https://cdn.playwright.dev/dbazure/download/playwright', PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1', PLAYWRIGHT_HOST_PLATFORM_OVERRIDE: v === '1.37.1' ? 'ubuntu22.04' : 'ubuntu20.04' };
  const a = await run('npm', ['install', '--prefix', dir, '--no-audit', '--no-fund', `playwright@${v}`, ...(Number(v.split('.')[1]) < 20 ? ['--ignore-scripts'] : [])], env);
  if (Number(v.split('.')[1]) < 20) {   // from before its browsers could be asked for by name: fetched and unpacked here
    const b = await run('bash', ['-c', `cd ${dir} && rev=$(node -p "require('./node_modules/playwright/browsers.json').browsers.find((b) => b.name === 'chromium').revision") && curl -sSL -o c.zip https://cdn.playwright.dev/dbazure/download/playwright/builds/chromium/$rev/chromium-linux.zip && unzip -q c.zip && ls chrome-linux/chrome`]);
    console.log(`[old] ${v}: npm ${a.code}, browser ${b.code} ${b.said}`); return [v, { dir, env, path: join(dir, 'chrome-linux/chrome') }];
  }
  const b = await run('node', [join(dir, 'node_modules/playwright-core/cli.js'), 'install', ...OLD.filter((o) => o.from === v).map((o) => o.kind)], { ...env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '' });
  console.log(`[old] ${v}: npm ${a.code}, browsers ${b.code} ${b.code ? b.said : ''}`);
  return [v, { dir, env }];
}));
const from = Object.fromEntries(got);
await Promise.all(OLD.map(async (o) => {
  const { dir, env, path } = from[o.from], folder = join(out, o.name); mkdirSync(folder, { recursive: true });
  const began = Date.now(), wrong = [], rows = []; let n = 0, browser;
  const say = (what, note) => { const line = `[${o.name}] ${((Date.now() - began) / 1000).toFixed(1)}s ${what} -> ${note}`; rows.push(line); console.log(line); };
  try {
    Object.assign(process.env, { PLAYWRIGHT_BROWSERS_PATH: env.PLAYWRIGHT_BROWSERS_PATH, PLAYWRIGHT_HOST_PLATFORM_OVERRIDE: env.PLAYWRIGHT_HOST_PLATFORM_OVERRIDE, PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS: '1' });
    const pw = createRequire(join(dir, 'x.js'))(path ? 'playwright' : 'playwright-core');
    const missing = o.kind === 'chromium' ? '' : (await run('bash', ['-c', `find ${env.PLAYWRIGHT_BROWSERS_PATH} -maxdepth 4 -type f \\( -name 'libxul.so' -o -name 'libWebKit*.so*' -o -name 'MiniBrowser' -o -name 'libmozgtk.so' \\) | xargs -r ldd 2>/dev/null | grep 'not found' | sort -u | head -20`])).said; if (missing) say('has not got', missing.replace(/\s+/g, ' '));
    browser = await pw[o.kind].launch({ ...(path ? { executablePath: path, args: ['--no-sandbox'] } : {}), env: { ...process.env, MOZ_DISABLE_CONTENT_SANDBOX: '1', MOZ_DISABLE_GMP_SANDBOX: '1', MOZ_DISABLE_RDD_SANDBOX: '1', MOZ_DISABLE_SOCKET_PROCESS_SANDBOX: '1', WEBKIT_FORCE_SANDBOX: '0' } });
    say('starts', browser.version());
    const context = await browser.newContext({ ...o.device, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage();
    if (o.filled) await page.addInitScript(() => { const add = (on, name, value) => { if (!on[name]) Object.defineProperty(on, name, { value, writable: true, configurable: true }); }; add(window, 'structuredClone', (v) => JSON.parse(JSON.stringify(v))); add(Object, 'hasOwn', (o, k) => Object.prototype.hasOwnProperty.call(o, k)); const at = function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i]; }; add(Array.prototype, 'at', at); add(String.prototype, 'at', at); add(Array.prototype, 'findLastIndex', function (f) { for (let i = this.length - 1; i >= 0; i--) if (f(this[i], i, this)) return i; return -1; }); add(Array.prototype, 'findLast', function (f) { return this[this.findLastIndex(f)]; }); });
    if (!page.locator) page.locator = (sel) => { const one = { first: () => one, click: (o) => page.click(sel, o), fill: (w) => page.fill(sel, w) }; return one; };   // Playwrights from before there were locators
    page.waitForURL ??= async (re, { timeout = 15000 } = {}) => { for (const end = Date.now() + timeout; Date.now() < end; await sleep(200)) if (re.test(page.url())) return; throw new Error('never went there'); };
    page.on('pageerror', (e) => wrong.push(`error: ${e.message}`)); page.on('console', (m) => { if (m.type() === 'error' && !/inline style|postMessage/.test(m.text())) wrong.push(`console: ${m.text()}`); });
    const shot = async () => { await page.screenshot({ path: join(folder, `${String(++n).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 72 }).catch(() => {}); };
    const step = async (what, fn) => { const was = wrong.length; let note; try { note = await Promise.race([fn(), sleep(40000).then(() => { throw new Error('stuck for 40 seconds'); })]); } catch (e) { note = `!! ${e.message.split('\n')[0]}`; } await shot(); say(what, `${typeof note === 'string' ? note : JSON.stringify(note)}${wrong.length > was ? ` WRONG: ${[...new Set(wrong.slice(was))].slice(0, 4).join(' | ').slice(0, 700)}` : ''}`); };
    const at = () => page.evaluate(() => { const r = document.querySelector('#watch .reel, .reel'), c = r?.querySelector('canvas'), b = c?.getBoundingClientRect(); return `${location.pathname} ${r?.className ?? 'no reel'} picture ${b ? `${Math.round(b.width)}x${Math.round(b.height)}` : 'none'} time ${r?.querySelector('.reel-time')?.innerText ?? ''} words "${(r?.querySelector('.reel-words')?.innerText ?? '').slice(0, 60)}" sideways ${document.documentElement.scrollWidth - innerWidth}`; });
    await step('Opens the front page', async () => { await page.goto(here.url); await sleep(2500); return page.evaluate(() => `Make it ${document.querySelector('.mynotes button[type=submit]')?.disabled ? 'off' : 'on'}; sideways ${document.documentElement.scrollWidth - innerWidth}`); });
    await step('Taps a question that is ready', async () => { await page.locator('button[data-try-note]').first().click(); await sleep(5000); return at(); });
    await step('Opens a reel somebody sent', async () => { await page.goto(made.url); await sleep(1500); return at(); });
    await step('Plays it', async () => { await page.locator('#watch .reel-big').click(); await sleep(3000); const a = await at(); await sleep(2500); return `${a} || ${await at()}`; });
    await step('Fills the screen', async () => { await page.locator('#watch .reel-full').first().click({ timeout: 4000 }).catch(() => {}); await sleep(1500); return at(); });
    await step('Makes one', async () => { await page.goto(here.url); await sleep(1500); const box = page.locator('.mynotes textarea').first(); await box.click(); await box.fill('My first morning at the cafe'); await page.locator('.mynotes button[type=submit]').first().click(); await page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(2000); return at(); });
    await step('Waits for it', async () => { for (let i = 0; i < 70 && !(await page.evaluate(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''))); i++) await sleep(500); await sleep(1500); return at(); });
    await step('Prices', async () => { await page.goto(`${here.url}/plans`); await sleep(1500); return page.evaluate(() => `${document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 160)}; sideways ${document.documentElement.scrollWidth - innerWidth}`); });
    await step('Sign in', async () => { await page.goto(here.url); await sleep(1000); const key = page.locator('.top-account:visible').first(); await key.click(); await sleep(1500); return page.evaluate(() => `panel ${document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 120) ?? 'did not open'}`); });
    for (const path of ['yours', 'how', 'bank', 'you']) await step(`/${path}`, async () => { await page.goto(`${here.url}/${path}`); await sleep(1200); return page.evaluate(() => `sideways ${document.documentElement.scrollWidth - innerWidth}`); });
  } catch (e) { say('stopped', e.message.slice(0, 200) + ' ... ' + e.message.slice(-900).replace(/\s+/g, ' ')); }
  writeFileSync(join(folder, 'steps.txt'), rows.join('\n')); await browser?.close().catch(() => {});
}));
await here.stop(); process.exit(0);
