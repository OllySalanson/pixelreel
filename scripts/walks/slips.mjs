// Three sign-in emails asked for, wrong numbers typed, then the newest typed rightly: five slips (it signs in) and sixteen (it says what to do).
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
const slips = async (size, wrong) => {
  const page = await (await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' })).newPage(), to = `slips${wrong}-${size}@pixelreel.pro`, words = () => page.locator('#account-says').innerText();
  page.setDefaultTimeout(12000); await page.goto(`${here.url}/you`); await sleep(1500); await page.getByText('Join or sign in').first().click(); await sleep(800);
  for (let n = 1; n <= 3; n++) {
    await page.fill('#account-address', to); await page.locator('#account-email button[type=submit]').click();
    for (let i = 0; i < 60; i++) { await sleep(250); if (letters(to).length === n && /Sent to/.test(await words())) break; }
    await meet(); if (n < 3) { await page.locator('#account-other').click(); await sleep(400); }
  }
  const all = letters(to), told = []; let sent = 0;
  for (let i = 0; i < wrong; i++) {
    const n = String(200000 + i); if (all.includes(n)) continue;
    await page.fill('#account-digits', n); await sleep(150); const answered = page.waitForResponse((r) => /account/.test(r.url()) && r.request().method() === 'POST', { timeout: 8000 }).catch(() => null); await page.locator('#account-number button[type=submit]').click().catch(() => {}); await answered; await sleep(250); sent++; const w = await words(); if (told.at(-1) !== w) told.push(w);
  }
  await page.screenshot({ path: `${out}/slips-${size}-${wrong}.png` });
  await page.fill('#account-digits', all.at(-1)); await sleep(200); await page.locator('#account-number button[type=submit]').click().catch(() => {}); await sleep(3000); const last = await words().catch(() => '');
  await page.screenshot({ path: `${out}/slips-${size}-${wrong}-then.png` }); const me = await page.evaluate(async () => (await fetch('/account')).json().catch(() => ({})));
  said(all.length === 3 && Boolean(me.signedIn) === wrong < 15, `${size}, ${all.length} emails, ${sent} wrong numbers, then the newest rightly: signed in ${Boolean(me.signedIn)}; told ${told.map((t) => `"${t}"`).join(' then ')}; at the end "${last}"`);
};
await Promise.all([slips('phone', 5), slips('laptop', 16)].map((p) => p.catch((e) => console.log(`TWO WRONG stopped: ${e.message.split('\n').slice(0, 2).join(' ')}`))));
await closeAll(); await here.stop(); process.exit(0);
