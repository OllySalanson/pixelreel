// One computer, more than one person: a family's laptop, a library's. What the second person sees of the first. And a browser
// that refuses every cookie, and a mail filter that opens every link in an email before its reader does.
import { ask, AS_LIVE, chromium, finish, firefox, LAPTOP, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PLAN_FREE: '9/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const shelf = async (s) => { await s.page.goto(`${here.url}/yours`); await sleep(2200); return s.page.evaluate(async () => `page: ${document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 220)} || account: ${JSON.stringify((await (await fetch('/account/reels', { cache: 'no-store' })).json().catch(() => ({}))).reels?.map((r) => r.title) ?? 'none')} || browser: ${JSON.stringify(Object.keys(localStorage).map((k) => `${k}=${(localStorage.getItem(k) ?? '').length}`))}`); };
const front = async (s) => { await s.page.goto(here.url); await sleep(2200); return s.page.evaluate(() => `${document.querySelector('.top-account')?.innerText ?? ''} | under the box: ${[...document.querySelectorAll('[data-mine], .make-newest')].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' / ').slice(0, 200)} | in the box: "${document.querySelector('.mynotes textarea').value}"`); };
const make = (s, words) => async () => { await s.page.goto(here.url); await sleep(1200); await ask(s.page, words); await s.page.waitForURL(/\/r\//, { timeout: 15000 }); await sleep(5000); return s.page.evaluate(() => document.title); };
const signOut = (s) => async () => { await s.page.goto(`${here.url}/you`); await sleep(1500); await s.page.locator('button:has-text("Sign out"):visible').first().click(); await sleep(2500); return s.page.evaluate(() => `${location.pathname} ${document.querySelector('.top-account')?.innerText}`); };
await together(
  () => story('family-laptop', { who: 'A family laptop: Dad, then Ella, 15, then Dad again', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.step('Dad signs in', () => signIn(s, 'dad@example.org'));
    await s.step('Dad makes one about their redundancy', make(s, 'My redundancy letter says my last day is 31 January'));
    await s.step('Dad\'s reels', () => shelf(s));
    await s.step('Dad signs out', signOut(s));
    await s.step('Ella opens the laptop: the front page', () => front(s));
    await s.step('Ella looks in Your reels, signed out', () => shelf(s));
    await s.step('Ella signs in', () => signIn(s, 'ella@example.org'));
    await s.step('Ella: the front page', () => front(s));
    const ella = await s.step('Ella\'s reels', () => shelf(s));
    await s.step('Ella makes one', make(s, 'My maths homework on ratios'));
    await s.step('Ella signs out', signOut(s));
    await s.step('Dad signs in again', () => signIn(s, 'dad@example.org'));
    await s.step('Dad\'s reels', () => shelf(s));
    s.end(/redundancy|sky|cafe/i.test(ella) ? 'lost' : 'fine', 'what each sees of the other');
  }),
  () => story('library', { who: 'A library computer: somebody with no account makes one and walks away; the next person signs in', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.step('The first makes one about their health', make(s, 'My letter from the clinic about my results'));
    await s.step('The next opens the front page', () => front(s));
    await s.step('Your reels, before signing in', () => shelf(s));
    await s.step('The next signs in', () => signIn(s, 'next@example.org'));
    await s.step('Your reels, signed in', () => shelf(s));
    await s.step('The next signs out', signOut(s));
    await s.step('Your reels, signed out', () => shelf(s));
    const other = await (await chromium.launch()).newContext(LAPTOP); await other.addCookies([]); const page = await other.newPage(), them = { ...s, page };
    await s.step('At home, on their own laptop, the next signs in', async () => { await signIn(them, 'next@example.org'); await page.goto(`${here.url}/yours`); await sleep(2500); return page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 200)); });
    s.end('look', 'whose reels are whose');
  }),
  async () => {   // every cookie refused, and with it all a site may keep
    const browser = await firefox.launch({ firefoxUserPrefs: { 'network.cookie.cookieBehavior': 2, 'media.autoplay.default': 0 } }), page = await (await browser.newContext(LAPTOP)).newPage(), t = (n, saw) => console.log(`[no-cookies] ${n} -> ${saw}`);
    page.on('pageerror', (e) => t('script fault', e.message)); const look = () => page.evaluate(() => `${location.pathname}${location.hash} | bar: ${document.querySelector('.top-account')?.innerText} | panel: ${document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 260) ?? 'none'} | box: ${[...document.querySelectorAll('.mynotes [role=status]')].map((e) => e.innerText).join(' ').slice(0, 200)}`);
    for (const [n, what] of [
      ['front page', async () => { await page.goto(here.url); await sleep(1500); }],
      ['makes the first', async () => { await ask(page, 'My first morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 12000 }).catch(() => {}); await sleep(4000); }],
      ['Your reels', async () => { await page.goto(`${here.url}/yours`); await sleep(1500); t('Your reels says', await page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 260))); }],
      ['makes a second', async () => { await page.goto(here.url); await sleep(1000); await ask(page, 'My second morning at the cafe'); await page.waitForURL(/\/r\//, { timeout: 12000 }).catch(() => {}); await sleep(2000); }],
      ['signs in by Google', async () => { await page.goto(here.url); await sleep(1000); await page.locator('.top-account:visible').first().click(); await sleep(700); await page.locator('dialog[open] :is(a, button):has-text("Google")').first().click(); await sleep(1500); if (new URL(page.url()).port === '8801') await page.locator('a, button').first().click(); await sleep(2500); }],
      ['prices', async () => { await page.goto(`${here.url}/plans`); await sleep(1200); await page.locator('button:has-text("Choose Small")').click({ timeout: 4000 }); await sleep(1500); }]
    ]) { try { await what(); t(n, await look()); } catch (err) { t(n, `!! ${err.message.split('\n')[0]} ${await look().catch(() => '')}`); } await page.screenshot({ path: `${out}/no-cookies-${n.replace(/\W+/g, '-')}.jpg`, type: 'jpeg', quality: 75 }); }
    await browser.close();
  },
  () => story('mail-filter', { who: 'Tariq at work: the mail filter opens every link in an email in a browser of its own, to see if it is safe', out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    await s.step('Joins, and gets the welcome', async () => { await signIn(s, 'tariq@example.org'); await sleep(2500); return here.log.filter((l) => /Stop these emails|\/stop#/.test(l)).slice(-1)[0]?.slice(0, 200) ?? 'no stop link seen'; });
    const emails = () => s.page.goto(`${here.url}/you`).then(() => sleep(1800)).then(() => s.page.evaluate(() => [...document.querySelectorAll('main label, main input[type=checkbox]')].map((e) => e.type === 'checkbox' ? `[${e.checked ? 'x' : ' '}]` : e.innerText).join(' ').slice(0, 300)));
    await s.step('His account: which emails', emails);
    const link = here.log.join('\n').match(/http:\/\/localhost:8800\/stop#\S+/g)?.slice(-1)[0];
    await s.step('The filter opens the link, and presses nothing', async () => { if (!link) return 'no link'; const b = await chromium.launch(), p = await b.newPage(); await p.goto(link); await sleep(2500); const saw = await p.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ')); await b.close(); return saw; });
    await s.step('His account now', emails);
    s.end('look', 'whether his emails were stopped by nobody');
  })
);
await finish(out); await here.stop(); process.exit(0);
