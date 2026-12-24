import { open, site, shots, shut } from '/srv/tools/open.mjs';
import { execSync } from 'node:child_process';
const stripe = site.replace(/:(\d+)$/, (_, n) => `:${Number(n) + 2}`);   // the pretend Stripe, two ports up
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const siteLog = () => execSync('site log 1000000', { maxBuffer: 5e7 }).toString();
const someone = (name) => `${name}${Date.now().toString(36)}@gmail.com`;
/** Signs `page` in as `email` with Google's button, and comes back to `back`. */
const signIn = async (page, email, back = '/you') => { await page.goto(`${site}/account/google?back=${encodeURIComponent(back)}`); await page.fill('input[name=email]', email); await page.keyboard.press('Enter'); await page.waitForURL((u) => u.href.startsWith(site) && !u.pathname.startsWith('/account/')); };
/** Buys, or moves up to, plan `id` by the plans page. */
const buy = async (page, id) => { await page.goto(`${site}/plans`); await page.waitForSelector('html[data-account=in]'); await wait(800); await page.click(`[data-plan=${id}] [data-choose]`); await page.waitForSelector('#till-pay:not([hidden])'); await page.click('#till-go'); await page.waitForURL(/\/pay\/|#paid|\/$/); if (/\/pay\//.test(page.url())) { await page.click('#pays'); await page.waitForURL((u) => u.href.startsWith(site) && u.pathname === '/'); } await wait(600); };
const plans = (page) => page.evaluate(() => fetch('/account/plans').then((r) => r.json()));
const end = async (bug) => { if (bug) console.log(`STILL THERE: ${bug}`); else console.log('GONE'); process.exitCode = bug ? 1 : 0; await shut(); };
// A busy day, as when it is advertised: until about 95 of the day's 100 emails have gone.
const ask = async (jar, path, body) => {
  const res = await fetch(path.startsWith('http') ? path : site + path, { method: body ? 'POST' : 'GET', redirect: 'manual', headers: { origin: site, 'x-reel-place': 'GB', cookie: Object.entries(jar).map(([a, b]) => `${a}=${b}`).join('; '), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  for (const line of res.headers.getSetCookie()) { const [name, ...value] = line.split(';')[0].split('='); jar[name] = value.join('='); }
  return { to: res.headers.get('location'), json: await res.json().catch(() => null) };
};
const joins = async (email) => { const jar = {}; await ask(jar, '/account/google?back=%2Fyou'); await ask(jar, `/account/google/back?back=%2Fyou&email=${encodeURIComponent(email)}&checked=on`); return jar; };
const full = () => /that a plan was \w+ was not sent: there is no room/.test(siteLog());
// one connection may make only 20 accounts a day, so one stands in for the crowd: each time it stops paying is one email about money
const crowd = await joins(someone('crowd')), { json } = await ask(crowd, '/account/plan/start', { plan: 'small', amount: 100, currency: 'gbp' });
await ask(crowd, (await fetch(`${json.go}?card=pays`, { redirect: 'manual' })).headers.get('location'));
for (let i = 0; i < 100 && !(i % 10 === 0 && full()); i++) { await ask(crowd, '/account/plan/stop', {}); await ask(crowd, '/account/plan/keep', {}); }
await wait(500);
// and now Sam, in the browser: he pays for Small, and next month his card is refused
const { page, context } = await open({ quiet: true });
page.setDefaultTimeout(20000);
const email = someone('sam');
await signIn(page, email); await buy(page, 'small'); await wait(1000);
const says = (await page.innerText('main')).replace(/\s+/g, ' ').slice(0, 120), sent = siteLog().split('\n').filter((line) => line.includes(`an email to ${email}`)).length;
await page.goto(`${site}/you`); await wait(1000); const you = (await page.innerText('#you-cards')).replace(/\s+/g, ' ').slice(0, 160);
await page.screenshot({ path: `${shots}/f12.png` });
console.log(`paid: the page says "${says}"; the account "${you}"; emails to ${email}: ${sent}`);
// and the next day, as anybody visits: the finder's script stopped at the day itself
const { writeFileSync } = await import('node:fs'), sentTo = () => siteLog().split('\n').filter((line) => line.includes(`an email to ${email}`)).length;
writeFileSync(process.env.CLOCK_FILE, String(86_400_000));
await wait(500);
for (let i = 0; i < 3; i++) { await page.goto(`${site}/you`); await wait(1500); }
await page.screenshot({ path: `${shots}/f12-next.png` });
const later = sentTo(), words = siteLog().split(`an email to ${email}:`)[1]?.split('\n').slice(1, 9).join(' / ');
console.log(`the next day: emails to him ${later}${words ? `, "${words}"` : ''}`);
await end(later === 1 ? '' : `he has paid £1, and ${later} emails of it were sent, that day or the next`);
