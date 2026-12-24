// Margaret saves a film on her phone for tomorrow's flight. Then she prints something at the library, looks at her reels on the computer there, and does the right thing: Sign out. What becomes of her phone?
import { AS_LIVE, ask, finish, IPHONE, LAPTOP, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const kept = (p) => p.evaluate(async () => { let n = 0; for (const c of await caches.keys()) if (/reels/.test(c)) n += (await (await caches.open(c)).keys()).length; return `${n} files of saved films on the phone; typed and not sent: ${Object.keys(localStorage).some((k) => /flamingo/.test(localStorage[k])) ? 'still there' : 'gone'}`; });
const says = (p, n = 300) => p.evaluate((most) => `[${document.documentElement.dataset.account ?? '?'}] ${(document.querySelector('main')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, most)}`, n);
const tale = (name, device, browser, glance) => () => story(name, { who: `Margaret, ${glance ? 'who looks at the site the evening before' : 'who does not open the site again until the plane'}`, out, url: here.url, device, browser, film: false }, async (s) => {
  const p = s.page; let link = '';
  await s.step('On her phone: signs in, asks, watches', async () => { await p.goto(here.url); await signIn(s, `${name}@example.org`); await sleep(1200); await ask(p, 'My first morning at the cafe'); await p.waitForURL(/\/r\//, { timeout: 20000 }); await sleep(16000); link = p.url().split('#')[0]; return p.title(); });
  await s.step('Saves it for the flight', async () => { await p.locator('button:visible').filter({ hasText: /^Save/ }).first().click(); await sleep(5000); return `${await p.evaluate(() => (/Saved\.[^\n]*/.exec(document.body.innerText) ?? ['does not say Saved'])[0].slice(0, 160))} | ${await kept(p)}`; });
  await s.step('Types another question at home, and is called away', async () => { await p.goto(here.url); await sleep(1000); await p.locator('.mynotes textarea').first().fill('why do flamingos stand on one leg in the evening'); await sleep(800); await p.goto('about:blank'); return 'phone back in the bag'; }, { shot: false });
  const lib = await s.context.browser().newContext({ ...LAPTOP, locale: 'en-GB', timezoneId: 'Europe/London' }), l = await lib.newPage();
  await s.step('At the library: signs in on the computer there, and presses Sign out when she is done', async () => { await l.goto(here.url); await signIn({ page: l, context: lib, url: here.url }, `${name}@example.org`); await l.goto(`${here.url}/you`); await sleep(2000); const said = await says(l, 420); await l.locator('button:visible').filter({ hasText: /^Sign out/ }).last().click(); await sleep(2500); return `the page there said: ${said} || after: ${await says(l, 200)}`; }, { shot: false });
  await l.screenshot({ path: `${s.dir}/library.jpg`, type: 'jpeg', quality: 70 }); await lib.close();
  if (glance) await s.step('That evening, on her phone: a glance at the site', async () => { await p.goto(here.url); await sleep(3500); return `${await says(p, 260)} | box: "${await p.locator('.mynotes textarea').first().inputValue()}" | ${await kept(p)}`; });
  await s.context.setOffline(true);
  await s.step('On the aeroplane: opens Your reels', async () => { await p.goto(`${here.url}/yours`).catch(() => {}); await sleep(3000); return says(p); });
  const plays = await s.step('On the aeroplane: the film by its own link', async () => { let said = 'went'; await p.goto(link).catch((e) => { said = `ERROR ${e.message.split('\n')[0].slice(0, 140)}`; }); await sleep(3000); return said + ' | ' + await p.evaluate(() => `${location.pathname.slice(0, 7)} "${document.title.slice(0, 30)}" ${document.querySelector('#watch .reel')?.className ?? 'NO FILM'} | ${(document.querySelector('main')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, 200)}`).catch((e) => e.message.split('\n')[0]); });
  await s.context.setOffline(false);
  await s.step('Home again: signs in', async () => { await p.goto(here.url).catch(() => {}); await signIn(s, `${name}@example.org`); await p.goto(`${here.url}/yours`); await sleep(3000); return `${await says(p)} | ${await kept(p)}`; });
  s.end(/NO FILM/.test(String(plays)) || !/reel/.test(String(plays)) ? 'lost' : 'fine', String(plays).slice(0, 200));
});
await together(...[1, 2, 3].map((n) => tale(`no-glance-android-${n}`, PHONE, 'chromium', false)), tale('glance-android', PHONE, 'chromium', true));
await finish(out); await here.stop(); process.exit(0);
