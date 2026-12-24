// A phone that turns every page dark by itself, as Samsung's browser and Chrome's "Dark theme for sites" do. Chrome's own darkener.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ask, AS_LIVE, chromium, madeReel, PHONE, sleep, stand } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), browser = await chromium.launch();
await Promise.all([true, false].map(async (dark) => {
  const name = dark ? 'phone-darkens' : 'phone-as-usual', folder = join(out, name); mkdirSync(folder, { recursive: true });
  const page = await (await browser.newContext({ ...PHONE, colorScheme: dark ? 'dark' : 'light' })).newPage(), cdp = await page.context().newCDPSession(page);
  if (dark) await cdp.send('Emulation.setAutoDarkModeOverride', { enabled: true });
  let n = 0;
  const step = async (what, fn) => { let bad = ''; try { await fn(); } catch (e) { bad = `!! ${e.message.split('\n')[0]}`; } await page.screenshot({ path: join(folder, `${String(++n).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 75 }); console.log(`[${name}] ${what} ${bad}`); };
  page.setDefaultTimeout(8000);
  await step('front page', async () => { await page.goto(here.url); await sleep(1500); });
  await step('a sent reel', async () => { await page.goto(made.url); await sleep(1200); });
  await step('plays it', async () => { await page.locator('#watch .reel-big').click(); await sleep(2500); });
  await step('prices', async () => { await page.goto(`${here.url}/plans`); await sleep(1000); });
  await step('sign in', async () => { await page.goto(here.url); await sleep(900); await page.locator('.top-account:visible').first().click(); await sleep(900); });
  await step('making', async () => { await page.keyboard.press('Escape'); await ask(page, 'My first morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 20000 }); await sleep(2000); });
}));
await browser.close(); await here.stop(); process.exit(0);
