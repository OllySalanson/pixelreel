// The post, the plane and the headphones: an address typed wrong, an address typed with capitals the second time, a number copied with its words, the
// email that comes ten minutes late, headphones pulled out, the button on a headset, and a saved reel on an aeroplane after the phone was turned off and on.
import { AS_LIVE, chromium, finish, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const panel = (page) => page.evaluate(() => (document.querySelector('dialog[open]')?.innerText ?? 'no panel').replace(/\s+/g, ' ').slice(0, 330));
const open = async (s) => { await s.page.goto(here.url); await sleep(900); await s.page.locator('.top-account:visible').first().click(); await sleep(900); };
const ask = async (s, address) => { await s.page.locator('dialog[open] input[type=email]').fill(address); await s.page.locator('dialog[open] button:has-text("Email me a number")').click(); await sleep(3500); };
const post = (to) => here.log.join('\n').split(/door: (?:an|the sign-in) email to/).slice(1).filter((e) => e.toLowerCase().includes(to.toLowerCase())).map((e) => e.replace(/\s+/g, ' ').slice(0, 320));
const number = (to) => post(to).slice(-1)[0]?.match(/\b\d{6}\b/)?.[0];
const who = (page) => page.evaluate(async () => { const a = await (await fetch('/account', { cache: 'no-store' })).json(); return a.signedIn ? `${a.email}, ${a.left} left` : 'signed out'; });
const reel = (page) => page.evaluate(() => `${document.querySelector('.reel-time')?.innerText} ${document.querySelector('#watch .reel, .reel')?.className} sounds:${[...(window.__playing ?? [])].filter((a) => !a.paused).length} key:"${[...document.querySelectorAll('.reel button')].map((b) => b.innerText.trim()).filter((t) => /^(Play|Pause)$/.test(t))[0] ?? ''}"`);
await together(
  () => story('typed-wrong', { who: 'Norman, 78, types gmail.con', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Asks for a number', async () => { await open(s); await ask(s, 'norman@gmail.con'); return panel(s.page); });
    await s.step('Waits, and looks for a way to put it right', async () => { await sleep(1500); return s.page.evaluate(() => [...document.querySelectorAll('dialog[open] button, dialog[open] a')].filter((b) => b.getClientRects().length).map((b) => b.innerText.trim()).join(' | ')); });
    await s.step('Puts it right', async () => { const back = s.page.locator('dialog[open] button:visible, dialog[open] a:visible').filter({ hasText: /address|different|another|change|back/i }).first(); if (!await back.count()) return 'no way there'; const says = await back.innerText(); await back.click(); await sleep(700); return `pressed "${says}": field holds "${await s.page.locator('dialog[open] input[type=email]').inputValue().catch(() => 'no field')}"`; });
    s.end('look', 'whether he can tell, and mend it');
  }),
  () => story('capitals', { who: 'Norman signs in, and next week types his address with a capital and a space', out, url: here.url, device: PHONE, film: false }, async (s) => {
    await s.step('First week', async () => { await open(s); await ask(s, 'norman.made.up@fastmail.com'); await s.page.locator('dialog[open] input[inputmode=numeric]').fill(number('norman.made.up@fastmail.com')); await s.page.keyboard.press('Enter'); await sleep(2500); return who(s.page); });
    const c = await s.page.context().browser().newContext({ ...LAPTOP, locale: 'en-GB', timezoneId: 'Europe/London' }), p = await c.newPage(), t = { page: p };
    await s.step('Next week, on another machine', async () => { await open(t); await ask(t, ' Norman.Made.Up@Fastmail.com '); return panel(p); });
    await s.step('Pastes the number with its words, as copied', async () => { const n = post('norman.made.up@fastmail.com').slice(-1)[0]?.match(/\b\d{6}\b/)?.[0]; const f = p.locator('dialog[open] input[inputmode=numeric]'); await f.focus(); await p.evaluate((words) => { const e = document.activeElement, d = new DataTransfer(); d.setData('text/plain', words); if (e.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }))) { document.execCommand('insertText', false, words); } }, `Your number is ${n?.slice(0, 3)} ${n?.slice(3)}.`); await sleep(400); const held = await f.inputValue().catch(() => 'gone'); await p.keyboard.press('Enter').catch(() => {}); await sleep(2500); return `the box held "${held}"; ${await who(p)}`; });
    s.end('look', 'the same account?');
  }),
  () => story('asks-three-times', { who: 'The email is slow, so Norman presses again, and again. Then all three come at once, and he uses the first', out, url: here.url, device: PHONE, film: false }, async (s) => {
    await s.step('Asks', async () => { await open(s); await ask(s, 'slow.made.up@fastmail.com'); return panel(s.page); });
    await s.step('Asks again, twice', async () => { for (let i = 0; i < 2; i++) { await sleep(800); const again = s.page.locator('dialog[open] button:visible').filter({ hasText: /again|another number|new number|send/i }).first(); if (await again.count()) { await again.click(); await sleep(2500); } else { await s.page.reload(); await s.page.locator('.top-account:visible').first().click(); await sleep(800); if (await s.page.locator('dialog[open] input[type=email]:visible').count()) await ask(s, 'slow.made.up@fastmail.com'); } } return `${post('slow.made.up@fastmail.com').length} emails; ${await panel(s.page)}`; });
    await s.step('Uses the number in the first', async () => { const n = post('slow.made.up@fastmail.com')[0]?.match(/\b\d{6}\b/)?.[0]; await s.page.locator('dialog[open] input[inputmode=numeric]').fill(n); await s.page.keyboard.press('Enter'); await sleep(2500); return `${await who(s.page)}; ${await panel(s.page)}`; });
    s.end('look', 'whether the first still works');
  }),
  () => story('headphones-out', { who: 'Kofi on a bus: the headphones come out, and go back in', out, url: here.url, device: PHONE }, async (s) => {
    await s.step('Plays it', async () => { await s.page.goto(made.url); await sleep(1000); await s.page.locator('.reel button:has-text("Play")').first().tap(); await sleep(3000); return reel(s.page); });
    await s.step('The phone stops the sound', async () => { await s.page.evaluate(() => { for (const a of window.__playing) a.pause(); }); await sleep(4000); return reel(s.page); });
    await s.step('Four seconds more', async () => { await sleep(4000); return reel(s.page); });
    await s.step('Presses Play', async () => { const k = s.page.locator('#watch .reel-keys button, #watch button').filter({ hasText: /Play|Pause/ }).first(); const says = (await k.innerText({ timeout: 4000 })).trim(); await k.click({ timeout: 4000 }); await sleep(3000); return `the key said ${says}: ${await reel(s.page)}`; });
    s.end('look', 'whether it stops where it is');
  })
);
await finish(out); await here.stop(); process.exit(0);
