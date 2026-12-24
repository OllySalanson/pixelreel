// Somebody who asks who to ring. The numbers over the player, on phones of every size, from the first second to the end; what a shorter one, the next question, a friend with the link and a screen reader are told.
import { writeFileSync } from 'node:fs';
import { AS_LIVE, ask, finish, IPHONE, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const look = (p) => p.evaluate(() => {
  const seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden', t = (q) => { const el = document.querySelector(q); return seen(el) ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, 260) : ''; };
  const keys = [...document.querySelectorAll('#watch-help a')].filter(seen).map((a) => { const b = a.getBoundingClientRect(); return `${a.innerText}=${a.getAttribute('href')} ${Math.round(b.width)}x${Math.round(b.height)}${b.top >= 0 && b.bottom <= innerHeight ? '' : ` OFF ${Math.round(b.top)} of ${innerHeight}`}`; });
  const play = [...document.querySelectorAll('.reel-play, .reel-big')].filter(seen).map((b) => { const r = b.getBoundingClientRect(); return `${b.className.split(' ')[0]} ${Math.round(r.top)} to ${Math.round(r.bottom)}`; });
  return `help "${t('#watch-help')}" keys [${keys.join('; ')}] | red "${t('.urgent')}" | official "${t('#watch-official')}" | faces ${[...document.querySelectorAll('.which-one')].filter(seen).length} "${t('.which')}" | words "${t('.reel-words')}" | play [${play.join('; ')}] of ${innerHeight} | wide ${document.documentElement.scrollWidth > innerWidth ? `TOO WIDE ${document.documentElement.scrollWidth} of ${innerWidth}` : 'fits'} | sound ${[...(window.__playing ?? [])].filter((a) => !a.paused).length}`;
});
const ready = (s) => s.until(() => /reel/.test(document.querySelector('.reel')?.className ?? '') && document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel')?.classList.contains('is-waiting'), null, 60000).catch(() => 'never ready');
await together(
  () => story('rosa', { who: 'Rosa, whose landlord is keeping the deposit, an Android', out, url: here.url, device: PHONE }, async (s) => {
    await s.page.goto(here.url); await sleep(1500);
    await s.step('Asks', async () => { await ask(s.page, 'my landlord wont give my deposit back who do I ring'); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(700); return look(s.page); });
    const first = s.page.url();
    await s.step('Presses the number', async () => { const a = s.page.locator('#watch-help a').first(); if (!await a.count()) return 'no number'; await a.tap(); await sleep(1500); return look(s.page); });
    await s.step('It is ready', async () => { await ready(s); await sleep(2500); return look(s.page); });
    await s.step('Turns the phone on its side', async () => { await s.page.setViewportSize({ width: 844, height: 390 }); await sleep(900); return look(s.page); });
    await s.step('And back', async () => { await s.page.setViewportSize({ width: 390, height: 844 }); await sleep(600); });
    await s.step('Asks for a shorter one', async () => { await s.page.locator('[data-remake=shorter]').first().scrollIntoViewIfNeeded().catch(() => {}); await s.page.locator('[data-remake=shorter]').first().tap({ timeout: 6000 }); await s.page.waitForURL((u) => u.href !== first, { timeout: 25000 }); await sleep(800); return look(s.page); });
    await s.step('It is ready', async () => { await ready(s); await sleep(1500); return look(s.page); });
    const second = s.page.url();
    await s.step('Then a question that is only fun', async () => { await s.page.locator('.mynotes textarea').first().fill('why do cats purr'); await s.page.locator('.mynotes button[type=submit]').first().click(); await s.page.waitForURL((u) => u.href !== second, { timeout: 25000 }); await sleep(900); return look(s.page); });
    const friend = await s.context.browser().newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' }), p = await friend.newPage();
    await s.step('Her sister opens the first, sent to her', async () => { await p.goto(first); await sleep(3000); return look(p); }, { on: p });
    await friend.close(); s.end('look', 'what each page says of who to ring');
  }),
  () => story('nan', { who: 'Kev: their nan is floppy on one side. The words say nothing the list knows; the reel\'s first scene says to ring 999', out, url: here.url, device: IPHONE, browser: 'webkit' }, async (s) => {
    let polls = 0;
    await s.page.route(/\/r\/[^/]+\/play\.json/, async (route) => { const res = await route.fetch(), play = await res.json(); if (++polls >= 3) play.help = { says: 'Get help. {999|in danger}', page: { name: 'Symptoms of a stroke', site: 'NHS', url: 'https://www.nhs.uk/conditions/stroke/symptoms/' }, unchecked: true }; await route.fulfill({ response: res, json: play }); });
    await s.page.goto(here.url); await sleep(1500);
    await s.step('Asks', async () => { await ask(s.page, 'My nan has gone all floppy on one side'); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(900); return look(s.page); });
    await s.step('The first scene is written: ring 999', async () => { await s.until(() => document.querySelector('#watch-help')?.innerText.includes('999'), null, 30000); await sleep(400); return look(s.page); });
    await s.step('It is ready', async () => { await ready(s); await sleep(1500); return look(s.page); });
    s.end('look', 'what stands beside a 999');
  }),
  ...[['small-big-letters', { ...PHONE, viewport: { width: 320, height: 568 } }, { font: 'opendyslexic', size: '3' }, 'I got a letter saying I owe £2,340 and they will send bailiffs'], ['missing-boy', { ...PHONE, viewport: { width: 360, height: 640 } }, {}, "I can't find my little boy, he is 4"]].map(([name, device, reading, words]) => () => story(name, { who: words, out, url: here.url, device, film: false, setup: (c) => c.addInitScript((r) => { try { localStorage.setItem('pixelreel-comfort', r); } catch { /* nowhere */ } }, JSON.stringify(reading)) }, async (s) => {
    await s.page.goto(here.url); await sleep(1200);
    await s.step('Asks', async () => { await ask(s.page, words); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(900); return look(s.page); });
    await s.step('It is ready', async () => { await ready(s); await sleep(1800); return look(s.page); });
    s.end('look', 'the numbers on a small screen');
  }))
);
await finish(out); await here.stop(); process.exit(0);
