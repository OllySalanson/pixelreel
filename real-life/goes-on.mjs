// Asked one more than the free one, told to sign in, and does, with another Pixel Reel tab open. The reel asked for should then be made by itself. Which tab makes it?
import { ask, AS_LIVE, finish, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const tale = (name, who, other, how = 'google', device = LAPTOP, browser = 'chromium') => () => story(name, { who, out, url: here.url, device, browser, film: /front-google$|none-google$/.test(name) }, async (s) => {
  const other_ = other ? await s.page.context().newPage() : null, posts = [];
  const hear = (p, whose) => p.on('response', (r) => { if (new URL(r.url()).pathname === '/try' && r.request().method() === 'POST') posts.push(`${whose} tab asks to make a reel: ${r.status()}`); });
  hear(s.page, 'her'); if (other_) hear(other_, 'the OTHER');
  const saw = async (p) => `${new URL(p.url()).pathname.replace(/^\/r\/.*/, '/r/<id>')} "${(await p.title()).slice(0, 60)}" ${await p.evaluate(() => { const b = document.querySelector('.mynotes textarea, #mynotes-words'); return `box:"${b?.value?.slice(0, 40) ?? ''}" says:"${[...document.querySelectorAll('.mynotes [role=status]')].map((e) => e.innerText).filter(Boolean).join('|').slice(0, 80)}"`; }).catch(() => '')}`;
  await s.step('Makes the free one', async () => { await s.page.goto(here.url); await sleep(900); await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); });
  if (other_) await s.step('Has another tab open', async () => { await other_.goto(other === 'front' ? here.url : other === 'same' ? s.page.url() : other === 'plans' ? `${here.url}/plans` : made.url); await sleep(900); await s.page.bringToFront(); return new URL(other_.url()).pathname.slice(0, 5); });
  await s.step('Asks another, and is asked to sign in', async () => { await s.page.goto(here.url); await sleep(1000); await ask(s.page, 'How do I read my gas meter in my flat'); await s.page.waitForSelector('dialog[open]', { timeout: 9000 }); await sleep(600); });
  await s.step(`Signs in by ${how}`, async () => {
    if (how === 'email') {
      await s.page.fill('dialog[open] input[type=email]', `${name}@example.org`); await s.page.click('dialog[open] button:has-text("Email me a number")'); await s.page.waitForSelector('dialog[open] input[inputmode=numeric]:visible', { timeout: 9000 });
      let code = null; for (let i = 0; i < 20 && !code; i++) { { const all = here.log.join('\n'), at = all.lastIndexOf(`${name}@example.org`); code = at < 0 ? null : all.slice(at).match(/\b(\d{6})\b/)?.[1]; } await sleep(300); }
      await s.page.fill('dialog[open] input[inputmode=numeric]:visible', code); await s.page.keyboard.press('Enter').catch(() => {}); await sleep(2500); return saw(s.page);
    }
    await s.page.locator(`dialog[open] a[data-way=${how}]`).click(); await s.page.waitForURL((u) => u.origin !== here.url, { timeout: 15000 }); await sleep(700); await s.page.fill('input[name=email]', `${name}@example.org`); await s.page.locator('button:has-text("Continue")').first().click(); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 15000 }); await sleep(2500); return saw(s.page);
  });
  await s.step('Waits for the reel asked for', async () => { await sleep(8000); return `HERS ${await saw(s.page)}${other_ ? ` | THE OTHER ${await saw(other_)}` : ''} | ${posts.join('; ')}`; });
  const left = await s.page.evaluate(async () => (await (await fetch('/account', { cache: 'no-store' })).json()).left), hers = new URL(s.page.url()).pathname.startsWith('/r/');
  s.end(hers ? 'fine' : 'annoying', `${hers ? 'her reel is made in front of her' : 'nothing happens in front of her'}; reels left ${left}`);
});
await together(
  tale('none-google', 'Sam, with no other tab', null), tale('front-google', 'Sam, the front page in another tab', 'front'), tale('reel-google', 'Sam, a friend\'s reel in another tab', 'reel'),
  tale('same-google', 'Sam, the free reel in another tab', 'same'), tale('plans-google', 'Sam, the prices in another tab', 'plans'), tale('front-email', 'Sam, by a number, the front page in another tab', 'front', 'email'),
  tale('none-email', 'Sam, by a number, no other tab', null, 'email'), tale('front-phone-google', 'Sam on a phone, the front page in another tab', 'front', 'google', PHONE), tale('front-firefox-google', 'Sam in Firefox', 'front', 'google', LAPTOP, 'firefox')
);
await finish(out); await here.stop(); process.exit(0);
