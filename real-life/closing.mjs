// Somebody closes their account: with a reel still being made, words and photos in the box, a face chosen, and the laptop at home still signed in. What stays, what the next person finds, and what they get if they come back.
import { AS_LIVE, ask, finish, LAPTOP, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
import { asFile, box, photos } from './letter-kit.mjs';
const out = process.argv[3], [here, pics] = await Promise.all([stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }), photos()]);
const text = (p, q = 'main', n = 380) => p.evaluate(([sel, most]) => (document.querySelector(sel)?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, most), [q, n]);
const kept = (p) => p.evaluate(() => { const all = (st) => Object.keys(st).map((k) => `${k}=${st[k].slice(0, 90)}`); return `device: ${all(localStorage).join(' ; ')} || tab: ${all(sessionStorage).join(' ; ')}`; });
const make = async (s, p, words) => { await p.goto(here.url); await sleep(1500); await ask(p, words); await p.waitForURL(/\/r\//, { timeout: 20000 }).catch(() => {}); await sleep(1500); return `${p.url().replace(here.url, '').slice(0, 8)} | ${await text(p, 'main', 200)} | panel ${await text(p, 'dialog[open]', 200)}`; };
await together(
  () => story('mia', { who: 'Mia, who has had enough of accounts, on a phone; the laptop at home is signed in too', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Joins', () => signIn(s, 'mia@example.org'), { shot: false });
    const c = await s.context.browser().newContext({ ...LAPTOP, locale: 'en-GB', timezoneId: 'Europe/London' }), lap = await c.newPage(); s.watch(lap, 'laptop: ');
    await s.step('On the laptop too', async () => { await signIn({ ...s, page: lap }, 'mia@example.org'); await sleep(1500); return text(lap, '.top', 120); }, { on: lap });
    await s.step('A fun one, and who she is in it', async () => { const saw = await make(s, s.page, 'why do cats purr'); await s.page.locator('.which-one').nth(8).tap({ timeout: 6000 }).catch(() => {}); await sleep(2200); return `${saw} | which: ${await text(s.page, '.which')}`; });
    await s.step('One about her health', () => make(s, s.page, 'My clinic letter says my results are abnormal, is it cancer'));
    const mine = s.page.url();
    await s.step('Two photos and some words left in the box', async () => { await s.page.goto(here.url); await sleep(1200); await s.page.locator('#mynotes-files').setInputFiles([asFile(pics.front, 'IMG_1.jpeg'), asFile(pics.back, 'IMG_2.jpeg')]); await s.page.waitForFunction(() => /2 photos/i.test(document.querySelector('#mynotes-says').textContent), null, { timeout: 30000 }); await s.page.locator('#mynotes-box').fill('is this about my flat'); await sleep(1200); return box(s.page); });
    await s.step('Her account', async () => { await s.page.goto(`${here.url}/you`); await sleep(2300); return text(s.page, '#you-cards', 520); });
    await s.step('Presses Close account', async () => { await s.page.locator('#you-close').tap(); await sleep(1300); return `${await text(s.page, '#you-in-line')} | ${await s.page.evaluate(() => ['you-close', 'you-keep'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return `${id} ${Math.round(r.top)} to ${Math.round(r.bottom)}`; }).join(', '))} of 844`; });
    await s.step('Yes, close it', async () => { await s.page.locator('#you-close').tap(); await sleep(3500); return `${s.page.url().replace(here.url, '')} | ${await text(s.page, 'body', 400)}`; });
    await s.step('What the phone still keeps', () => kept(s.page), { shot: false });
    await s.step('Front page', async () => { await s.page.goto(here.url); await sleep(2200); return box(s.page); });
    await s.step('Your reels', async () => { await s.page.goto(`${here.url}/yours`); await sleep(2000); return text(s.page); });
    await s.step('Her own reel, by its link', async () => { await s.page.goto(mine); await sleep(3000); return text(s.page, 'main', 420); });
    await s.step('Asks for another', () => make(s, s.page, 'why is the sea salty'));
    await s.step('The laptop, left open: presses the key there', async () => { await lap.locator('#mynotes-box').fill('why do dogs bark'); await sleep(300); await lap.locator('#mynotes-make').click(); await sleep(5000); return `${lap.url().replace(here.url, '').slice(0, 10)} | ${await box(lap)} | bar ${await text(lap, '.top', 100)}`; }, { on: lap });
    await s.step('The laptop: her account', async () => { await lap.goto(`${here.url}/you`); await sleep(2300); return `${lap.url().replace(here.url, '')} ${await text(lap, 'main', 300)}`; }, { on: lap });
    await s.step('The laptop: Your reels', async () => { await lap.goto(`${here.url}/yours`); await sleep(2000); return text(lap); }, { on: lap });
    await s.step('Next week she joins again', async () => { await signIn(s, 'mia@example.org'); await sleep(1500); await s.page.goto(`${here.url}/you`); await sleep(2300); return text(s.page, '#you-cards', 420); });
    await s.step('Your reels, joined again', async () => { await s.page.goto(`${here.url}/yours`); await sleep(2200); return text(s.page); });
    await c.close(); s.end('look', here.log.filter((l) => /subject/i.test(l)).slice(-5).join(' ; '));
  }),
  () => story('closes-by-keyboard', { who: 'Closing by keyboard, with the biggest letters, on a short laptop', out, url: here.url, device: { viewport: { width: 1280, height: 560 } }, film: false, setup: (c) => c.addInitScript(() => localStorage.setItem('pixelreel-comfort', '{"font":"opendyslexic","size":"3"}')) }, async (s) => {
    await s.step('Joins', () => signIn(s, 'keys@example.org'), { shot: false });
    await s.step('Tabs to Close account', async () => { await s.page.goto(`${here.url}/you`); await sleep(2000); for (let i = 0; i < 60; i++) { await s.page.keyboard.press('Tab'); if (await s.page.evaluate(() => document.activeElement?.id === 'you-close')) break; } await s.page.keyboard.press('Enter'); await sleep(1200); return `${await text(s.page, '#you-in-line')} | on ${await s.page.evaluate(() => document.activeElement?.id)} | ${await s.page.evaluate(() => ['you-close', 'you-keep'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return `${id} ${Math.round(r.top)} to ${Math.round(r.bottom)}`; }).join(', '))} of 560`; });
    await s.step('Presses Escape', async () => { await s.page.keyboard.press('Escape'); await sleep(600); return text(s.page, '#you-in-line'); });
    s.end('look', '');
  })
);
await finish(out); await here.stop(); process.exit(0);
