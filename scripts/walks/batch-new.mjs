// What is new in the next batch, on the stand: a reel that showed who to ring is not counted, and can be deleted; a list a browser forgot comes back; a class on one account; words that stay in their tab; two addresses
import { AS_LIVE, browserOf, closeAll, signIn, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3], browser = await browserOf(), here = await stand(9600 + 3 * (Math.floor(Date.now() / 1000) % 40), { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '100' }); mkdirSync(out, { recursive: true });
const SIZES = { phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } }, CHECK = 'XXXX.DUMMY.TOKEN.XXXX';
const said = (ok, what) => console.log(`NEW ${ok ? 'right' : 'WRONG'} ${what}`), fresh = async (size) => { const context = await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage(); page.setDefaultTimeout(12000); await page.goto(here.url); await sleep(1300); return { context, page }; };
const make = async (page, words) => { await page.goto(here.url); await sleep(1500); await page.locator('#mynotes-box').fill(words); await sleep(700); await page.locator('#mynotes-make').click(); for (let i = 0; i < 60 && !/\/r\//.test(page.url()); i++) await sleep(250); return page.url().match(/\/r\/([\w-]{22})/)?.[1] ?? null; };
const account = (page) => page.evaluate(async () => (await fetch('/account')).json()), list = (page) => page.evaluate(async () => (await fetch('/account/reels')).json().catch(() => ({})));
const key = (page, name) => page.getByRole('button', { name, exact: true });
const quietly = async (size) => {
  const { page } = await fresh(size); await signIn({ url: here.url, page }, `quiet-${size}@example.org`); await sleep(1200); const was = (await account(page)).left;
  const one = await make(page, 'my uncle keeps coming into my room'); await key(page, 'Keep it').waitFor({ timeout: 40000 }); await sleep(1500);
  const after = (await account(page)).left, on = ((await list(page)).reels ?? []).some((r) => r.id === one); await page.screenshot({ path: `${out}/away-${size}.png` });
  said(was === 3 && after === 3 && !on, `${size}, a frightened question on an account: ${was} left before, ${after} after; on the account's list ${on}`);
  await key(page, 'Delete it').click(); await sleep(500); const asks = await page.locator('main').innerText(); await page.screenshot({ path: `${out}/sure-${size}.png` });
  await key(page, 'Yes, delete it').click(); await sleep(2500); const gone = await page.evaluate(async (id) => (await fetch(`/r/${id}`)).status, one);
  said(/Delete it for good\?/.test(asks) && gone === 404 && (await account(page)).left === 3, `${size}, Delete it, then Yes: its page answers ${gone}, and the browser is at ${new URL(page.url()).pathname}; ${(await account(page)).left} left`);
  const two = await make(page, 'my dad hits me when he is angry'); await key(page, 'Keep it').waitFor({ timeout: 40000 }); await sleep(1200); await key(page, 'Keep it').click(); await sleep(2500);
  const kept = (await account(page)).left, listed = ((await list(page)).reels ?? []).some((r) => r.id === two); said(kept === 2 && listed, `${size}, Keep it: counted now, ${kept} left; on the account's list ${listed}`);
};
const without = async () => {
  const { page, context } = await fresh('phone'); await make(page, 'i am scared of my stepdad'); await key(page, 'Keep it').waitFor({ timeout: 40000 }); await sleep(1500);
  const next = await make(page, 'why do cats purr when they sleep'), asked = await page.locator('#account').evaluate((d) => d.open).catch(() => false); said(Boolean(next) && !asked, `phone, no account and one reel a month: after a frightened question an ordinary one is still made ${Boolean(next)}`);
  await sleep(3500); await page.goto(`${here.url}/yours`); await sleep(2500); const before = await page.evaluate((id) => document.querySelector('main').innerHTML.includes(id), next);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.close(); const later = await context.newPage(); await later.goto(here.url); await sleep(3000); await later.goto(`${here.url}/yours`); await sleep(3000);
  const back = await later.evaluate((id) => document.querySelector('main').innerHTML.includes(id), next), words = (await later.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 170); await later.screenshot({ path: `${out}/came-back.png` });
  const cookie = (await context.cookies(`${here.url}/account`)).find((c) => c.name === 'pixelreel_keys'); said(before && back && cookie?.httpOnly, `phone, a browser that forgot everything: its reel was listed ${before}, comes back ${back}; the page's scripts cannot read the cookie ${cookie?.httpOnly}; "${words}"`);
};
const klass = async () => {
  const { page } = await fresh('laptop'); await signIn({ url: here.url, page }, 'teacher@example.org'); await sleep(1200);
  const all = await page.evaluate((check) => Promise.all([...Array(30)].map((_, i) => fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-check': check, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [`what does the number ${i + 11} look like in roman numerals`] }) }).then(async (r) => ({ status: r.status, says: (await r.json().catch(() => ({}))).error ?? '' }), () => ({ status: 0, says: 'no answer' })))), CHECK);
  const by = {}; for (const { status, says } of all) by[`${status} ${says.slice(0, 80)}`] = (by[`${status} ${says.slice(0, 80)}`] ?? 0) + 1; const left = (await account(page)).left; said(all.filter((r) => r.status < 300).length === 3 && left === 0 && !all.some((r) => /sign in|make an account/i.test(r.says)), `thirty at one moment on one account of three: ${JSON.stringify(by)}; ${left} left`);
};
const tabs = async () => {
  const { page, context } = await fresh('laptop'); await page.locator('#mynotes-box').fill('how do i tell my family i lost my job'); await sleep(1500); const other = await context.newPage(); await other.goto(here.url); await sleep(1800); const there = await other.locator('#mynotes-box').inputValue(); await page.reload(); await sleep(1800); const still = await page.locator('#mynotes-box').inputValue();
  said(there === '' && /lost my job/.test(still), `words typed and not sent: in another tab "${there}", in their own after it is opened again "${still}"`);
  for (const [words, want] of [['why does my boiler bang when it starts up', false], ['how much is my back garden worth', false], ['i cut my hand and it will not stop bleeding', true], ['my back hurts and i cannot feel my legs', true], ['there was a loud bang and my boiler is on fire', true]]) { await other.locator('#mynotes-box').fill(words); await sleep(1800); const over = await other.evaluate(() => [...document.querySelectorAll('.urgent, [id$="-urgent"]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.replace(/\s+/g, ' ')).join(' ').slice(0, 80)); said(Boolean(over) === want, `"${words}": ${over || 'nothing over the box'}`); }
  await other.goto(`${here.url}/account`); await sleep(800); const at = new URL(other.url()).pathname, slash = await fetch(`${here.url}//how`, { redirect: 'manual' }); said(at === '/you' && slash.status === 302 && slash.headers.get('location') === '/how', `/account typed goes to ${at}; //how answers ${slash.status} to ${slash.headers.get('location')}`);
};
await Promise.all([quietly('phone'), quietly('laptop'), without(), klass(), tabs()].map((p) => p.catch((e) => console.log(`NEW WRONG stopped: ${e.message.split('\n').slice(0, 3).join(' ')} ${e.stack.match(/batch-new\.mjs:\d+/g)?.at(-1)}`))));
await closeAll(); await here.stop(); process.exit(0);
