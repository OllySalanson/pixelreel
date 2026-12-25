// A question typed on a computer that somebody else signs in on next: made for whoever asked it, by number and by the email's link in a tab of its own, and for nobody else.
import { AS_LIVE, browserOf, closeAll, madeReel, sleep, stand } from './kit.mjs';
const out = process.argv[3], here = await stand(8875, { ...AS_LIVE, PIXELREEL_FLOW_PACE: '3', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '90', PIXELREEL_PLANS: 'small: Small, 40, £3, $4.99; big: Big, 100, £8, $9.99, own' }), browser = await browserOf();
const SIZES = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } }, Q = 'why do cats purr when they sleep';
const letter = async (to, what) => { for (let i = 0; i < 60; i++) { const at = here.log.findIndex((l) => l.includes(`the sign-in email to ${to}`)); if (at >= 0) { const words = here.log.slice(at, at + 14).join('\n'), got = what === 'number' ? words.match(/\b\d{6}\b/)?.[0] : words.match(/https?:\/\/[^\s"'<>]+#[^\s"'<>]+/)?.[0]; if (got) return got; } await sleep(250); } throw new Error(`no ${what} for ${to}`); };
const STORIES = { 'self, number': [true, 'number'], 'self, link': [true, 'link'], 'other, another tab, number': [false, 'number'], 'other, another tab, link': [false, 'link'], 'other, the panel closed': [false, 'closed'], 'other, the tab closed': [false, 'gone'], 'self, Google': [true, 'google'], 'other, another tab, Google': [false, 'google'], 'other, the panel left open in the same tab': [false, 'same'] }; for (const k of Object.keys(STORIES)) if (process.env.ONLY_BY && !process.env.ONLY_BY.split(',').includes(STORIES[k][1])) delete STORIES[k];
await Promise.all(Object.keys(SIZES).map(async (size) => { for (const [how, [self, by]] of Object.entries(STORIES)) {
  const context = await browser.newContext({ ...SIZES[size], locale: 'en-GB', timezoneId: 'Europe/London' }), say = (ok, w) => console.log(`SHARED ${ok ? 'right' : 'WRONG'} ${size}, ${how}: ${w}`), name = `${size}-${how.replace(/\W+/g, '-')}`, tries = [];
  try {
    const page = await context.newPage(); page.setDefaultTimeout(15000); context.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/try') tries.push(r.postData() ?? ''); });
    const make = async (p, q) => { await p.goto(here.url); await sleep(1300); await p.locator('#mynotes-box').fill(q); await sleep(400); await p.locator('#mynotes-make').click(); };
    const asks = (p) => p.locator('#account-address').isVisible().catch(() => false);
    await make(page, 'why is the sky blue'); for (let i = 0; i < 60 && !/\/r\//.test(page.url()) && !(await asks(page)); i++) await sleep(250);
    if (!(await asks(page))) await make(page, Q); else { await page.keyboard.press('Escape'); await make(page, Q); }
    for (let i = 0; i < 60 && !(await asks(page)); i++) await sleep(250);
    if (!(await asks(page))) { say(false, `never asked to sign in; at ${page.url()}`); await page.screenshot({ path: `${out}/${name}-no.png` }); await context.close(); continue; }
    const before = tries.length, to = `${name}@pixelreel.pro`; let on = page;
    if (!self && by !== 'same') {
      if (by === 'closed') { await page.keyboard.press('Escape'); await sleep(500); }
      if (by === 'closed') { await page.goto(`${here.url}/you`); await sleep(1200); await page.getByText('Join or sign in').first().click(); await sleep(700); }
      else { on = await context.newPage(); if (by === 'gone') await page.close(); await on.goto(`${here.url}/you`); await sleep(1500); await on.getByText('Join or sign in').first().click(); await sleep(700); }
    }
    if (by === 'google') { await on.getByText('Continue with Google').first().click(); await on.locator('input[name=email]').fill(to); await on.locator('button:has-text("Continue")').first().click(); await on.waitForURL((u) => u.origin === here.url, { timeout: 15000 }); }
    else { await on.fill('#account-address', to); await on.locator('#account-email button[type=submit]').click(); }
    if (by === 'google') { /* in already */ } else if (by === 'link') { const link = await letter(to, 'link'); on = await context.newPage(); await on.goto(link); await sleep(2500); await on.locator('#account-link').click(); }
    else { const n = await letter(to, 'number'); await on.locator('#account-digits').waitFor(); await on.fill('#account-digits', n); await sleep(200); await on.locator('#account-number button[type=submit]').click().catch(() => {}); }
    await sleep(6000); const sent = tries.slice(before), pages = context.pages().map((p) => new URL(p.url()).pathname), me = await on.evaluate(async () => (await fetch('/account')).json().catch(() => ({})));
    await on.screenshot({ path: `${out}/${name}.png` }); const made = sent.filter((b) => b.includes('cats purr')).length, watches = pages.filter((p) => p.startsWith('/r/')).length;
    say(Boolean(me.signedIn) && (self ? made === 1 : made === 0 && (by === 'number' || by === 'link' || watches === 0)), `signed in ${Boolean(me.signedIn)}; the question was sent to be made ${made} times; pages now ${pages.join(' ')}`);
    if (!self) { const p = context.pages()[0]; await p.goto(here.url); await sleep(1500); const box = await p.locator('#mynotes-box').inputValue().catch(() => null); console.log(`SHARED note ${size}, ${how}: the box on the front page then: "${box}", sent ${tries.slice(before).length}`); }
  } catch (e) { say(false, `STOPPED ${e.message.slice(0, 260).replace(/\n/g, ' ')}`); }
  await context.close();
} }));
await closeAll(); await here.stop(); process.exit(0);
