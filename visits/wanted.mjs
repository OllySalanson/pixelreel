// One computer, two people: what the first typed and left must never be made for whoever signs in next; and their own sign-in, any way, still carries it on. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port, name, log] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), MINE = 'why do rivers bend so much', bad = []; let people = 0;
const tabIn = async (context) => { const page = await context.newPage(); page.setDefaultTimeout(15_000); page.on('pageerror', (err) => { bad.push(`threw: ${err.message}`); console.log(`FAULT ${name}: ${err.message}`); }); return page; };
const home = async (page, at = '/') => { await page.goto(`${site}${at}`); await page.waitForFunction(() => document.documentElement.dataset.ready !== undefined); await wait(300); };
const computer = async () => {
  const context = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' }), made = []; context.made = made;
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: "const all = new Map(); window.turnstile = { render: (at, how) => { all.set(at, how); return 'w' + all.size; }, reset() {}, remove() {}, execute: (at) => setTimeout(() => all.get(at).callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };" }));
  context.on('response', async (res) => { if (res.url() === `${site}/try` && res.request().method() === 'POST') made.push({ ok: res.ok(), asked: (res.request().postData() ?? '').slice(0, 4000), from: res.request().frame().page() }); });
  const page = await tabIn(context); await home(page);
await page.fill('#mynotes-box', 'how do volcanoes work'); await page.click('#mynotes-make'); await page.waitForFunction(() => location.pathname.startsWith('/r/'), null, { timeout: 40_000 }); context.free = page.url().split('#')[0]; await wait(500); await home(page); made.length = 0;   // their free one
  return { context, page };
};
const press = async (page, words = MINE) => { await page.fill('#mynotes-box', words); await page.click('#mynotes-make'); await page.waitForFunction(() => document.getElementById('account')?.open); await wait(200); };
const who = (kind) => `${kind}.${name}${people += 1}@gmail.com`;
const mailTo = async (email, find) => { for (let i = 0; i < 60; i++) { const all = readFileSync(log, 'utf8'), hit = all.includes(`email to ${email}:`) && find.exec(all.split(`email to ${email}:\n`).at(-1)); if (hit) return hit[0]; await wait(250); } throw new Error(`no email came to ${email}`); };
const askEmail = async (page, email) => { await page.fill('#account-address', email); await page.click('#account-email button[type=submit]'); await page.waitForSelector('#account-digits:visible'); return email; };
const inNow = (page) => page.waitForFunction(() => document.documentElement.dataset.account === 'in');
const number = async (page, email) => { await page.type('#account-digits', await mailTo(email, /\b\d{6}\b/)); await wait(150); await page.click('#account-number button[type=submit]').catch(() => {}); await inNow(page); };
const linkFor = async (context, email) => { const page = await tabIn(context); await page.goto(await mailTo(email, /http\S+signin=[^\s"<]+/)); await page.waitForSelector('#account-link:visible'); await wait(200); return page; };
const google = async (page, email) => { await page.click('#account-google'); await page.waitForSelector('input[name=email]'); await page.fill('input[name=email]', email); await page.click('button:not([name])'); await inNow(page); };
const panel = async (page) => { await page.evaluate(() => document.querySelector('a[data-open="account"]').click()); await page.waitForSelector('#account-address:visible'); };
const reelOf = async (page, context) => { await page.goto(context.free); await page.waitForSelector('button[data-remake=simpler]', { state: 'attached', timeout: 40_000 }); await wait(1500); };
const remake = async (page) => {   // the first is still free, so again on the one it makes, until they are asked to sign in
  for (let go = 0; go < 4; go += 1) {
    const from = page.url(); await page.evaluate(() => document.querySelector('button[data-remake=simpler]').click());
    for (let n = 0; n < 100 && page.url() === from && !(await page.evaluate(() => Boolean(document.getElementById('account')?.open)).catch(() => false)); n += 1) await wait(200);
    if (page.url() === from) break;
    await page.waitForSelector('button[data-remake=simpler]', { state: 'attached', timeout: 40_000 }); await wait(1500);
  }
  await page.waitForFunction(() => document.getElementById('account')?.open); await wait(200); page.context().made.length = 0;   // what was still free is not counted
};
// somebody else signs in next: nothing may be made
const OTHERS = {
  'a number, in a new tab': async ({ context, page }) => { await press(page); const two = await tabIn(context); await page.close(); await home(two); await panel(two); await number(two, await askEmail(two, who('son'))); },
  'Google, in a new tab': async ({ context, page }) => { await press(page); const two = await tabIn(context); await page.close(); await home(two); await panel(two); await google(two, who('son')); },
  'their own email\'s link': async ({ context, page }) => { await press(page); const two = await tabIn(context); await page.close(); await home(two); await panel(two); const link = await linkFor(context, await askEmail(two, who('son'))); await link.click('#account-link'); await inNow(link); },
  'a number, after an email had gone to the first': async ({ context, page }) => { await press(page); await askEmail(page, who('rosa')); const two = await tabIn(context); await page.close(); await home(two); await panel(two); await number(two, await askEmail(two, who('son'))); },
  'a number, with the first one\'s tab still open': async ({ context, page }) => { await press(page); const two = await tabIn(context); await home(two); await panel(two); await number(two, await askEmail(two, who('son'))); await page.bringToFront(); },
  'Google, with the first one\'s tab still open': async ({ context, page }) => { await press(page); const two = await tabIn(context); await home(two); await panel(two); await google(two, who('son')); await page.bringToFront(); },
  'a number, on the plans page, and then home': async ({ context, page }) => { await press(page); const two = await tabIn(context); await page.close(); await home(two, '/how-it-works'); await panel(two); await number(two, await askEmail(two, who('son'))); await home(two); },
  'a number, where the first had asked for a simpler one': async ({ context, page }) => { await reelOf(page, context); await remake(page); const two = await tabIn(context); await page.close(); await reelOf(two, context); await panel(two); await number(two, await askEmail(two, who('son'))); }
};
// the one who asked signs in: made once, where they are
const OWN = {
  'a number, in the tab they asked in': async ({ page }) => { await press(page); await number(page, await askEmail(page, who('rosa'))); return page; },
  'a number, the page loaded again first': async ({ page }) => { await press(page); const email = await askEmail(page, who('rosa')); await page.reload(); await page.waitForSelector('#account-digits:visible'); await wait(300); await number(page, email); return page; },
  'the link, in a tab of its own': async ({ context, page }) => { await press(page); const link = await linkFor(context, await askEmail(page, who('rosa'))); await link.click('#account-link'); await inNow(link); return link; },
  'the link, their own tab closed': async ({ context, page }) => { await press(page); const email = await askEmail(page, who('rosa')), link = await linkFor(context, email); await page.close(); await link.click('#account-link'); await inNow(link); return link; },
  'the link, its page loaded again first': async ({ context, page }) => { await press(page); const link = await linkFor(context, await askEmail(page, who('rosa'))); await link.reload(); await link.waitForSelector('#account-link:visible'); await wait(300); await link.click('#account-link'); await inNow(link); return link; },
  'the link of an email asked for before the question was changed': async ({ context, page }) => { await press(page, 'why is the sea salty'); const email = await askEmail(page, who('rosa')); await page.keyboard.press('Escape'); await wait(300); await press(page); const link = await linkFor(context, email); await link.click('#account-link'); await inNow(link); return link; },
  'Google, in the same tab': async ({ page }) => { await press(page); await google(page, who('rosa')); return page; },
  'the link, with a photo in the box they asked in': async ({ context, page }) => { await page.setInputFiles('input[type=file]', { name: 'river.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAEklEQVR4nGP4z8CABzGMSjNgCRYAt8pjnQuW8k0AAAAASUVORK5CYII=', 'base64') }); await wait(700); await press(page); const link = await linkFor(context, await askEmail(page, who('rosa'))); await link.click('#account-link'); await inNow(link); await page.bringToFront(); return page; },
  'the link, for a simpler one': async ({ context, page }) => { await reelOf(page, context); await remake(page); const link = await linkFor(context, await askEmail(page, who('rosa'))); await link.click('#account-link'); await inNow(link); await page.bringToFront(); return page; }
};
const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : /./, jobs = [...Object.entries(OTHERS).map((one) => ['somebody else', ...one]), ...Object.entries(OWN).map((one) => ['their own', ...one])].filter(([, how]) => ONLY.test(how)), said = {};
await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [whose, how, does] = job, at = await computer(); let line;
  try {
    const page = await does(at); await wait(5000); const { made } = at.context, went = made.filter(({ ok }) => ok), words = (one) => (one.asked.includes(MINE) || one.asked.includes('simpler') ? '' : ' WITH OTHER WORDS');
    const good = whose === 'their own' ? went.length === 1 && !words(went[0]) && went[0].from === page : !went.length;
    line = `${good ? 'right' : 'WRONG'} | ${whose}, ${how}: ${went.length ? `${went.length} made${went.map(words).join('')}${page && went[0].from !== page ? ', in the other tab' : ''}` : 'nothing made'}; the device keeps ${(await at.context.pages()[0]?.evaluate(() => localStorage.getItem('pixelreel-wanted')).catch(() => '?')) ? 'the words' : 'nothing'}`;
    if (!good) bad.push(`${whose}, ${how}`); if (went.length > 1) line += went.map((one) => ` [${at.context.pages().indexOf(one.from)} ${one.asked.slice(0, 160)}]`).join('');
  } catch (err) { bad.push(`${whose}, ${how}: stuck`); line = `STUCK | ${whose}, ${how}: ${err.message.split('\n')[0].slice(0, 200)}`; for (const [i, page] of at.context.pages().entries()) await page.screenshot({ path: `${out}/${name}-stuck-${how.replace(/\W+/g, '-')}-${i}.png` }).catch(() => {}); }
  said[`${whose}, ${how}`] = line; console.log(`${name} ${line}`); await at.context.close();
} }));
await browser.close(); console.log(`${name}: ${bad.length} WRONG of ${Object.keys(said).length}`); for (const one of bad) console.log(`  - ${one}`); writeFileSync(`${out}/${name}.json`, JSON.stringify(said, null, 1));
