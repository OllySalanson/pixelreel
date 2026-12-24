// Signing in with the site's own Google button, by hand, with another Pixel Reel tab open and without. Is she signed in as she comes back?
import { ask, AS_LIVE, finish, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const says = (page) => page.evaluate(async () => { const key = [...document.querySelectorAll('.top-account')].find((k) => k.getClientRects().length); const a = await (await fetch('/account', { cache: 'no-store' })).json(); return { path: location.pathname, bar: key?.innerText.trim() || key?.getAttribute('aria-label') || key?.title, page: document.documentElement.dataset.account, kept: localStorage.getItem('pixelreel-account'), service: a.signedIn ? `signed in as ${a.email}, ${a.left} left` : 'signed out' }; });
const google = async (s, email) => {
  await s.page.locator('.top-account:visible').first().click(); await sleep(900);
  await s.page.locator('dialog[open] a[data-way=google]').click();
  await s.page.waitForURL((u) => u.origin !== here.url, { timeout: 15000 }); await sleep(1200);   // she picks her name at Google
  await s.page.fill('input[name=email]', email); await s.page.click('button:has-text("Continue")');
  await s.page.waitForURL((u) => u.origin === here.url, { timeout: 15000 }); await sleep(2500);
};
const tale = (name, who, others, device = LAPTOP, browser = 'chromium') => () => story(name, { who, out, url: here.url, device, browser, film: true }, async (s) => {
  const email = `${name}@example.org`;
  await s.step('Has these open already', async () => { await s.page.goto(here.url); for (const path of others) { const t = await s.page.context().newPage(); await t.goto(path.startsWith('http') ? path : `${here.url}${path}`); } await s.page.bringToFront(); await sleep(1500); return others.join(' ') || 'nothing else'; });
  await s.step('Presses Sign in, then Continue with Google', async () => { await google(s, email); return says(s.page); });
  await s.step('Thinks it did not work, and does it again', async () => { const v = await says(s.page); if (v.page === 'in') return 'no need: she is in'; await google(s, email); return says(s.page); });
  await s.step('Goes to her account', async () => { await s.page.goto(`${here.url}/you`); await sleep(1500); return s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 160)); });
  await s.step('Your reels', async () => { await s.page.goto(`${here.url}/yours`); await sleep(1500); return s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 160)); });
  await s.step('Shuts the other tabs, and loads it again', async () => { for (const p of s.page.context().pages()) if (p !== s.page) await p.close(); await s.page.goto(here.url); await sleep(1500); return says(s.page); });
  const v = await says(s.page); s.end(v.page === 'in' ? 'fine' : 'lost', JSON.stringify(v));
});
await together(
  tale('one-tab', 'Priya, with nothing else open', []),
  tale('two-tabs-front', 'Priya, with the front page in another tab', ['/']),
  tale('two-tabs-reel', 'Priya, with a reel a friend sent in another tab', [made.url]),
  tale('two-tabs-phone', 'Priya on her phone, a friend\'s reel in another tab', [made.url], PHONE),
  tale('two-tabs-firefox', 'Priya in Firefox, a friend\'s reel in another tab', [made.url], LAPTOP, 'firefox')
);
await finish(out); await here.stop(); process.exit(0);
