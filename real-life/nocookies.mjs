// Every cookie refused, and with it all a site may keep: Firefox's "All cookies", and Chrome's "Block all cookies" ("on-device site data" off).
import { ask, AS_LIVE, chromium, finish, firefox, LAPTOP, madeReel, sleep, stand, together } from './kit.mjs';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const walk = async (name, context, close) => {
  const t = (n, saw) => console.log(`[nocook] ${name}: ${n} -> ${saw}`), faults = new Set();
  const page = await context.newPage(); page.on('pageerror', (e) => faults.add(`${e.message} @ ${(e.stack ?? '').split('\n').filter((l) => /\.js/.test(l)).slice(0, 4).map((l) => l.trim().replace(/http:\/\/localhost:8800\/v\/[^/]+/, '')).join(' < ')}`)); page.setDefaultTimeout(5000);
  const look = () => page.evaluate(() => { let keeps; try { localStorage.setItem('a', '1'); keeps = 'keeps'; } catch (e) { keeps = `refused (${e.name})`; } return `${keeps} | ${location.host}${location.pathname}${location.hash} | bar: ${document.querySelector('.top-account')?.innerText.trim()} | panel: ${document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 200) ?? 'none'} | box: ${[...document.querySelectorAll('.mynotes [role=status]')].map((e) => e.innerText).join(' ').slice(0, 160)}`; });
  for (const [n, what] of [
    ['front page', async () => { await page.goto(here.url); await sleep(1500); }],
    ['makes one', async () => { await ask(page, 'My first morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 9000 }); await sleep(3000); }],
    ['a sent reel, played', async () => { await page.goto(made.url); await sleep(1200); await page.locator('#watch .reel-big').click(); await sleep(3000); t('plays', await page.evaluate(() => document.querySelector('#watch .reel').className)); }],
    ['presses Sign in', async () => { await page.goto(here.url); await sleep(1200); await page.locator('.top-account:visible').first().click(); await sleep(900); }],
    ['prices, Choose', async () => { await page.goto(`${here.url}/plans`); await sleep(1200); await page.locator('button:has-text("Choose Small")').click(); await sleep(1200); }],
    ['Easier reading', async () => { await page.goto(here.url); await sleep(900); await page.locator('button:visible').filter({ hasText: 'Easier reading' }).first().click(); await sleep(700); }]
  ]) { let bad = ''; try { await what(); } catch (e) { bad = `!! ${e.message.split('\n')[0]} `; } t(n, bad + await look().catch((e) => e.message)); await page.screenshot({ path: join(out, `${name}-${n.replace(/\W+/g, '-')}.jpg`), type: 'jpeg', quality: 72 }).catch(() => {}); }
  t('faults', [...faults].slice(0, 6).join(' || ') || 'none'); await context.close(); await close?.();
};
await together(
  async () => { const b = await firefox.launch({ firefoxUserPrefs: { 'network.cookie.cookieBehavior': 2, 'media.autoplay.default': 0 } }); await walk('firefox-all-refused', await b.newContext(LAPTOP), () => b.close()); },
  async () => { const dir = mkdtempSync(join(tmpdir(), 'nocook-')); mkdirSync(join(dir, 'Default'), { recursive: true }); writeFileSync(join(dir, 'Default', 'Preferences'), JSON.stringify({ profile: { default_content_setting_values: { cookies: 2 }, block_third_party_cookies: true, cookie_controls_mode: 1 } })); await walk('chrome-all-refused', await chromium.launchPersistentContext(dir, { ...LAPTOP, channel: 'chromium' }).catch(() => chromium.launchPersistentContext(dir, LAPTOP))); }
);
await finish(out); await here.stop(); process.exit(0);
