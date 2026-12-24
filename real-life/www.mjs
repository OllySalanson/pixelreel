// Somebody who has typed "www." before every address for twenty-five years. The stand answers at two names, as the site does.
import { ask, AS_LIVE, finish, LAPTOP, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const usual = 'http://localhost:8800', www = 'http://www.localhost:8800';
const says = (page) => page.evaluate(async () => { const key = [...document.querySelectorAll('.top-account')].find((k) => k.getClientRects().length), d = document.querySelector('dialog[open]'); const a = await fetch('/account', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})); return { at: `${location.host}${location.pathname}${location.hash.slice(0, 30)}`.replace(/\/r\/.*/, '/r/<id>'), bar: key?.innerText.trim() || key?.getAttribute('aria-label'), panel: d?.innerText.replace(/\s+/g, ' ').slice(0, 260), service: a.signedIn ? `signed in, ${a.left} left, ${a.called}` : 'signed out', says: [...document.querySelectorAll('.mynotes [role=status]')].map((e) => e.innerText.trim()).filter(Boolean).join(' / '), mine: JSON.parse(localStorage.getItem('pixelreel-mine') ?? '[]').length }; });
const away = (host) => (u) => u.host !== host;
for (const [name, base] of [['typed-www', www], ['typed-without', usual]]) await together(
  () => story(`${name}-google`, { who: `Malcolm, 71, ${base === www ? 'types www. first' : 'the same without www.'}`, out, url: base, device: LAPTOP }, async (s) => {
    const host = new URL(base).host;
    await s.step('Opens the site, and signs in with Google', async () => { await s.page.goto(base); await sleep(1200); await s.page.locator('.top-account:visible').first().click(); await sleep(800); await s.page.locator('dialog[open] a[data-way=google]').click(); await s.page.waitForURL(away(host), { timeout: 12000 }); await sleep(800); await s.page.fill('input[name=email]', `${name}@example.org`); await s.page.locator('button:has-text("Continue")').first().click(); await s.page.waitForURL((u) => u.port === '8800', { timeout: 12000 }); await sleep(2500); return says(s.page); });
    const v = await says(s.page); s.end(/^signed in/.test(v.service) ? 'fine' : 'lost', JSON.stringify(v));
  }),
  () => story(`${name}-makes`, { who: 'Malcolm makes his free one, then comes back from a link without www.', out, url: base, device: LAPTOP, film: false }, async (s) => {
    await s.step('Makes one', async () => { await s.page.goto(base); await sleep(1000); await ask(s.page, 'My first morning at the cafe'); await sleep(4500); return says(s.page); });
    await s.step('Next day, comes by a search or a link: no www.', async () => { await s.page.goto(`${usual}/yours`); await sleep(1500); return `${JSON.stringify(await says(s.page))} ${await s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 120))}`; });
    s.end('look', 'whether his reel is there');
  }),
  () => story(`${name}-pays`, { who: 'Malcolm signs in by a number from his email, and pays', out, url: base, device: LAPTOP }, async (s) => {
    const email = `${name}-pays@example.org`;
    await s.step('Signs in by a number', async () => { await s.page.goto(base); await sleep(1000); await s.page.locator('.top-account:visible').first().click(); await sleep(800); await s.page.locator('dialog[open] input[type=email]').fill(email); await s.page.locator('dialog[open] button:has-text("Email me a number")').click(); await sleep(3500); const mail = here.log.filter((l) => /\b\d{6}\b/.test(l)).slice(-1)[0] ?? ''; const number = mail.match(/\b(\d{6})\b/)?.[1]; if (!number) return `no number seen: ${here.log.slice(-3).join(' | ').slice(0, 300)} ${JSON.stringify(await says(s.page))}`; await s.page.locator('dialog[open] input[inputmode=numeric], dialog[open] input[autocomplete=one-time-code]').first().fill(number); await s.page.keyboard.press('Enter'); await sleep(2500); return says(s.page); });
    await s.step('Chooses Small, and pays', async () => { await s.page.goto(`${base}/plans`); await sleep(1500); await s.page.locator('button:has-text("Choose Small")').click(); await sleep(1500); await s.page.locator('button:has-text("Pay £"):visible').first().click(); await s.page.waitForURL((u) => u.port === '8802', { timeout: 12000 }); await sleep(800); await s.page.locator('button, input[type=submit]').first().click(); await s.page.waitForURL((u) => u.port === '8800', { timeout: 12000 }); await sleep(3500); return `${JSON.stringify(await says(s.page))} ${await s.page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 160))}`; });
    s.end('look', 'what he is told once he has paid');
  })
);
await finish(out); await here.stop(); process.exit(0);
