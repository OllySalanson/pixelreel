// On the plane, as a person would: opens the site by its name, is told there is no internet, sees the saved reel in the list, and presses it. Twice over, and after typing the reel's own address.
import { AS_LIVE, chromium, firefox, PHONE, madeReel, sleep, stand } from './kit.mjs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url), path = new URL(made.url).pathname;
const saw = (p) => p.evaluate(() => `${location.pathname.slice(0, 6)} "${document.title.slice(0, 40)}" kept list: ${[...document.querySelectorAll('[data-kept] li')].length}, reel ${document.querySelector('#watch .reel')?.className ?? 'none'} ${document.querySelector('.reel-time')?.innerText ?? ''}`).catch((e) => e.message.split('\n')[0]);
await Promise.all([['chrome', chromium], ['firefox', firefox]].map(async ([name, type]) => {
  const say = (w, x) => console.log(`[plane2] ${name}: ${w} -> ${x}`), dir = mkdtempSync(join(tmpdir(), 'plane-')), opts = { ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }; if (type === firefox) delete opts.isMobile;
  let c = await type.launchPersistentContext(dir, opts), p = c.pages()[0] ?? await c.newPage();
  await p.goto(made.url); await sleep(2500); await p.locator('button:visible').filter({ hasText: /^Save/ }).first().click(); await sleep(5000);
  await c.close(); c = await type.launchPersistentContext(dir, opts); p = c.pages()[0] ?? await c.newPage(); await sleep(800); await c.setOffline(true);
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) say('went to', f.url().replace(here.url, '').slice(0, 12)); });
  await p.goto(`${here.url}/`).catch((e) => say('!', e.message.split('\n')[0])); await sleep(2500); say('Opens the site', await saw(p)); await p.screenshot({ path: join(out, `${name}-1.jpg`), type: 'jpeg', quality: 70 });
  const to = p.locator('[data-to-kept]:visible'); say('Your kept reels is there', String(await to.count())); if (await to.count()) { await to.click(); await sleep(1200); } await p.screenshot({ path: join(out, `${name}-2.jpg`), type: 'jpeg', quality: 70 });
  await p.locator('[data-kept] a, [data-kept] button').first().click({ timeout: 5000 }).catch((e) => say('!', e.message.split('\n')[0])); await sleep(3500); say('Presses the reel', await saw(p)); await p.screenshot({ path: join(out, `${name}-3.jpg`), type: 'jpeg', quality: 70 });
  await p.keyboard.press('Space'); await sleep(5000); say('Presses Play', await saw(p));
  await p.goto(`${here.url}/`).catch((e) => say('!', e.message.split('\n')[0])); await sleep(1500); say('The site again', await saw(p));
  const r = await p.goto(here.url + path).catch((e) => e); await sleep(2500); say('Types the reel\'s own address', `${r === null ? 'no answer object' : r?.message?.split('\n')[0] ?? r.status()} ${await saw(p)}`);
  await c.setOffline(false); await p.evaluate(() => dispatchEvent(new Event('online'))); await sleep(2500); say('Lands, and is online', await saw(p)); await c.close();
}));
await here.stop(); process.exit(0);
