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
const { page, context } = await open({ quiet: true });
// the test robot check, said yes to at once: Cloudflare's own takes up to a minute on a busy machine
await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };` }));
page.setDefaultTimeout(20000);
await signIn(page, someone('sam'));
const make = (about) => page.evaluate((about) => fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX', 'x-reel-place': 'GB' }, body: JSON.stringify({ about }) }).then((r) => r.status), about);
const at = siteLog().length, mails = () => [...siteLog().slice(at).matchAll(/All (\d+) made\./g)].map(([, n]) => n);
for (let i = 0; i < 2; i++) await make(`How do bike gears work, part ${i}?`);   // the free ones
for (let i = 0; i < 40 && !mails().includes('2'); i++) await wait(500);
await buy(page, 'small');
for (let i = 0; i < 10; i++) await make(`How do bike brakes work, part ${i}?`);  // and all ten paid for
for (let i = 0; i < 40 && !mails().includes('10'); i++) await wait(500);
const now = await page.evaluate(() => fetch('/account').then((r) => r.json()));
console.log('emails: all', mails().join(', '), 'made; left now', now.left, 'ticked:', now.emails.used);
await end(now.left === 0 && now.emails.used && !mails().includes('10') ? 'all 10 paid reels are made, "When my reels run out" is ticked, and no email comes, as one came for the 2 free ones this month' : '');
