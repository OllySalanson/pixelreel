// After signing in did not seem to take: what she sees when she tries again, and whether pressing Make it still works.
import { ask, AS_LIVE, finish, LAPTOP, madeReel, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const says = (page) => page.evaluate(() => { const key = [...document.querySelectorAll('.top-account')].find((k) => k.getClientRects().length), d = document.querySelector('dialog[open]'); return { path: location.pathname, bar: key?.innerText.trim() || key?.getAttribute('aria-label'), panel: d?.innerText.replace(/\s+/g, ' ').slice(0, 200), menu: document.querySelector('.top-menu:not([hidden])')?.innerText.replace(/\s+/g, ' ').slice(0, 120), says: [...document.querySelectorAll('.mynotes [role=status]')].map((e) => e.innerText.trim()).filter(Boolean).join(' / ') }; });
const at = async (s, way, email) => { await s.page.locator(`dialog[open] a[data-way=${way}]`).click(); await s.page.waitForURL((u) => u.origin !== here.url, { timeout: 15000 }); await sleep(1000); await s.page.fill('input[name=email]', email); await s.page.locator('button:has-text("Continue")').first().click(); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 15000 }); await sleep(2500); };
const other = async (s) => { await s.page.goto(here.url); const t = await s.page.context().newPage(); await t.goto(made.url); await s.page.bringToFront(); await sleep(1500); };
await together(
  () => story('tries-again', { who: 'Priya presses Sign in a second time', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.step('Signs in with a second tab open', async () => { await other(s); await s.page.locator('.top-account:visible').first().click(); await sleep(800); await at(s, 'google', 'again@example.org'); return says(s.page); });
    await s.step('Presses Sign in again', async () => { await s.page.locator('.top-account:visible').first().click(); await sleep(1500); return says(s.page); });
    await s.step('Asks for a reel', async () => { await s.page.keyboard.press('Escape'); await sleep(400); await ask(s.page, 'My first morning at the cafe'); await sleep(5000); return says(s.page); });
    s.end('look', 'what trying again does');
  }),
  () => story('out-of-reels', { who: 'Sam has used the free one, is asked to sign in, and does, with a friend\'s reel in another tab', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.step('Makes the free one', async () => { await other(s); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); return says(s.page); });
    await s.step('Asks another', async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, 'How do I read my gas meter in my flat'); await sleep(2500); return says(s.page); });
    await s.step('Continue with Google', async () => { await at(s, 'google', 'sam@example.org'); return says(s.page); });
    await s.step('Waits a moment for the reel to go', async () => { await sleep(5000); return says(s.page); });
    s.end('look', 'whether the question asked goes on by itself, as it should after signing in');
  }),
  () => story('out-of-reels-one-tab', { who: 'Sam, the same, with no other tab', out, url: here.url, device: LAPTOP }, async (s) => {
    await s.step('Makes the free one', async () => { await s.page.goto(here.url); await sleep(800); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); return says(s.page); });
    await s.step('Asks another', async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, 'How do I read my gas meter in my flat'); await sleep(2500); return says(s.page); });
    await s.step('Continue with Google', async () => { await at(s, 'google', 'sam1@example.org'); return says(s.page); });
    await s.step('Waits a moment for the reel to go', async () => { await sleep(5000); return says(s.page); });
    s.end('look', 'the same, to compare');
  }),
  ...['facebook', 'microsoft'].map((way) => () => story(`second-tab-${way}`, { who: `Priya, by ${way}`, out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    await s.step(`Signs in by ${way}, with a second tab open`, async () => { await other(s); await s.page.locator('.top-account:visible').first().click(); await sleep(800); await at(s, way, `${way}@example.org`); return { ...(await says(s.page)), service: await s.page.evaluate(async () => (await (await fetch('/account', { cache: 'no-store' })).json()).signedIn) }; });
    s.end('look', 'the same as Google?');
  }))
);
await finish(out); await here.stop(); process.exit(0);
