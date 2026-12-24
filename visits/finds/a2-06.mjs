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
page.setDefaultTimeout(20000);
const words = async (path) => (await (await fetch(site + path)).text()).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const all = await words('/account/delete'), says = all.slice(all.indexOf('What goes, and what stays'), all.indexOf('If you signed in with a company'));
await page.goto(`${site}/account/delete`); await page.screenshot({ path: `${shots}/f06.png` });
console.log(says);
await end(/plan|pay|month you paid/i.test(says.replace(/reels you made this month/, '')) ? '' : 'the page on deleting an account, with plans on sale, does not say that closing ends the plan and the month paid for, nor that Stripe keeps the payments');
