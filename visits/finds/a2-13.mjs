// site: PIXELREEL_STOP=0.05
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
// a day whose money is used up (the safety stop), as on the day of an advert: Rob, new, asks for a reel, is told no, and pays for more
await signIn(page, someone('rob'));
const ask = async () => { await page.goto(`${site}/`); await page.fill('#mynotes-box', `How do bells ring ${Date.now().toString(36)}?`); await page.click('#mynotes-make'); await page.waitForFunction(() => { const says = document.getElementById('mynotes-says').textContent; return says && says !== 'One moment.'; }, null, { timeout: 40000 }); return page.innerText('#mynotes-says'); };
const before = await ask();
await page.goto(`${site}/plans`); await wait(1000); await page.click('[data-plan=small] [data-choose]'); await page.waitForSelector('#till-pay:not([hidden])');
const step = (await page.innerText('main')).replace(/\s+/g, ' ');
await page.click('#till-go'); await page.waitForURL(/\/pay\//); await page.click('#pays'); await page.waitForURL((u) => u.href.startsWith(site) && u.pathname === '/'); await wait(1000);
const paid = (await page.innerText('main')).replace(/\s+/g, ' ').slice(0, 160);
const after = await ask(), now = await plans(page);
await page.screenshot({ path: `${shots}/f13.png` });
console.log(`before paying: "${before}"; the step to pay: "${step.slice(0, 330)}"; paid: "${paid}"; then: "${after}", with ${now.pay?.left} left`);
await end(/today|just now/i.test(after) && now.pay?.left > 0 && !/today('s)? (reels|new)|no (new )?reels|tomorrow/i.test(step) ? `he paid for 10 reels because he was told "${before}", nothing said before Pay that none can be made today, and he is told the same again` : '');
