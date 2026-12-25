// The sign-in emails (a fourth in an hour, the number still taken, 120 asked for at one moment) and a stopped reel given back, signed out and signed in; phone and laptop.
import { AS_LIVE, browserOf, closeAll, signIn, sleep, stand } from './kit.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true });
const base = 9900 + 4 * (Math.floor(Date.now() / 1000) % 20), browser = await browserOf();
const FILE = `${out}/shift.txt`; writeFileSync(FILE, '0'); let by = 0; const on = async (ms) => { by += ms; writeFileSync(FILE, String(by)); await sleep(400); };
const here = await stand(base, { SHIFT_FILE: FILE, ...AS_LIVE, PIXELREEL_FLOW_PACE: '3', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '50', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }, { preload: new URL('./shift.mjs', import.meta.url).pathname });
const SIZES = { phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } };
const said = (ok, what) => console.log(`TWO ${ok ? 'right' : 'WRONG'} ${what}`);
const letters = (to) => here.log.map((l, i) => (l.includes(`the sign-in email to ${to}`) ? here.log.slice(i, i + 12).join('\n').match(/\b\d{6}\b/)?.[0] : null)).filter(Boolean);
let waiting = []; const meet = () => new Promise((go) => { waiting.push(go); if (waiting.length === 2) { const all = waiting; waiting = []; on(70_000).then(() => all.forEach((one) => one())); } });
const emails = async (size) => {
  const page = await (await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' })).newPage(), to = `slow-${size}@pixelreel.pro`;
  page.setDefaultTimeout(12000); await page.goto(`${here.url}/you`); await sleep(1500); await page.getByText('Join or sign in').first().click(); await sleep(800);
  let words = '';
  for (let n = 1; n <= 4; n++) {
    await page.fill('#account-address', to); await page.locator('#account-email button[type=submit]').click();
    for (let i = 0; i < 60; i++) { await sleep(250); words = await page.locator('#account-says').innerText(); if (n < 4 ? letters(to).length === n && /Sent to/.test(words) : /We sent|Too many/.test(words)) break; }
    console.log(`TWO note ${size} email ${n}: "${words}", ${letters(to).length} sent, state ${await page.evaluate(() => ['email','check','number','link'].filter((i) => document.getElementById(`account-${i}`)?.getBoundingClientRect().height > 0).join(','))}`); await page.screenshot({ path: `${out}/email-${size}-${n}.png` });
    await meet(); if (n < 4) { await page.locator('#account-other').click(); await sleep(400); }
  }
  await page.screenshot({ path: `${out}/fourth-${size}.png` });
  const box = await page.locator('#account-digits').isVisible();
  said(letters(to).length === 3 && /We sent 3 emails\. Use the newest, or try again in \d+ minutes?\./.test(words) && box, `${size}, a fourth email in an hour: "${words}"; ${letters(to).length} sent; the box for the number ${box}`);
  if (box) { await page.fill('#account-digits', letters(to).at(-1)); await sleep(300); await page.locator('#account-number button[type=submit]').click().catch(() => {}); await sleep(3000); }
  const me = await page.evaluate(async () => (await fetch('/account')).json().catch(() => ({}))); said(Boolean(me.signedIn ?? me.account ?? me.email), `${size}, the newest number signs them in: ${JSON.stringify(me).slice(0, 120)}`);
};
const stopped = async (size, inside) => {
  const s = { url: here.url }, context = await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' }); s.page = await context.newPage(); const page = s.page, who = `${size}, ${inside ? 'a free account' : 'no account'}`;
  await page.goto(here.url); await sleep(1200); if (inside) { await signIn(s, `stop-${size}@example.org`); await sleep(1500); }
  await page.locator('#mynotes-box').fill('why do cats purr when they sleep'); await sleep(400); await page.locator('#mynotes-make').click();
  const stop = page.locator('.reel-stop:visible').first(); await stop.waitFor({ timeout: 15000 }); await sleep(500); await stop.click();
  await sleep(2500); const words = await page.evaluate(() => [...document.querySelectorAll('main p, main [role=status], main label, .mynotes-says')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.innerText.trim()).filter((t) => /Stopped|left|used|sign/i.test(t)).join(' | ')), box = await page.locator('#mynotes-box').inputValue().catch(() => null);
  await page.screenshot({ path: `${out}/stopped-${size}-${inside ? 'in' : 'out'}.png` });
  said(/Stopped\./.test(words) && /purr/.test(box ?? '') && (!inside || /3\sreels/.test(words)), `${who}, stopped before it is written: "${words.slice(0, 160)}"; the question is back in the box ${/purr/.test(box ?? '')}`);
  await page.locator('#mynotes-box').fill('why do dogs dream when they sleep'); await sleep(400); await page.locator('#mynotes-make').click();
  let on = false; for (let i = 0; i < 60 && !on; i++) { await sleep(250); on = await page.locator('.reel-stop:visible').count() > 0 || /\/r\//.test(page.url()); }
  const asked = await page.locator('#account').evaluate((d) => d.open).catch(() => false); said(on && !asked, `${who}, the changed question is made: ${on}; asked to sign in: ${asked}`); await context.close();
};
await Promise.all((process.env.ONLY === 'emails' ? [emails('phone'), emails('laptop')] : [emails('phone'), emails('laptop'), stopped('phone', false), stopped('laptop', true)]).map((p) => p.catch((e) => console.log(`TWO WRONG stopped: ${e.message.split('\n').slice(0, 2).join(' ')}`))));
// 120 asked for at one moment from one connection, then somebody else elsewhere
const ask = (email, from) => fetch(`${here.url}/account/email`, { method: 'POST', headers: { 'content-type': 'application/json', origin: here.url, 'sec-fetch-site': 'same-origin', 'x-forwarded-for': from }, body: JSON.stringify({ email, check: 'XXXX.DUMMY.TOKEN.XXXX' }) }).then(async (r) => ({ status: r.status, says: (await r.json().catch(() => ({}))).error }));
const before = here.log.filter((l) => /the sign-in email to/.test(l)).length, all = await Promise.all([...Array(120)].map((_, i) => ask(`crowd${i}@pixelreel.pro`, '203.0.113.9')));
await sleep(1500); const sent = here.log.filter((l) => /the sign-in email to crowd/.test(l)).length, other = await ask('elsewhere@pixelreel.pro', '198.51.100.7');
said(sent <= 40 && other.status === 200, `120 at one moment: ${sent} sent (${before} before them), refused "${all.find((r) => r.status !== 200)?.says}"; somebody elsewhere: ${other.status} ${other.says ?? ''}`);
await closeAll(); await here.stop(); process.exit(0);
