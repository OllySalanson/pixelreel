// Other ways of being: by ear alone, from opening to paid, on keys alone; a television across the room; a meeting with the sound off; half a phone's screen; a link bent on its way.
import { ask, AS_LIVE, finish, madeReel, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
/** What a screen reader would say by itself: every change in a live region, every new page's title, and the name of what the keys are on. */
const ear = (context) => context.addInitScript(() => {
  const said = window.__said = [];
  const say = (t, how) => { const w = t.replace(/\s+/g, ' ').trim(); if (w && said.at(-1)?.w !== w) said.push({ w: w.slice(0, 220), how }); };
  const live = (n) => (n.nodeType === 1 ? n : n.parentElement)?.closest?.('[role=status],[role=alert],[aria-live]:not([aria-live=off])');
  addEventListener('DOMContentLoaded', () => {
    say(document.title, 'page');
    new MutationObserver((ms) => { for (const r of new Set(ms.map((m) => live(m.target)).filter(Boolean))) if (r.getClientRects().length && getComputedStyle(r).visibility !== 'hidden' && !r.closest('[aria-hidden=true],[inert]')) say(r.innerText || r.textContent, 'said'); }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    const t = document.querySelector('title'); if (t) new MutationObserver(() => say(document.title, 'tab')).observe(t, { childList: true, characterData: true, subtree: true });
  });
});
const on = (page) => page.evaluate(() => {
  const e = document.activeElement; if (!e || e === document.body) return 'nothing';
  const by = (e.getAttribute('aria-labelledby') ?? '').split(' ').map((i) => document.getElementById(i)?.innerText ?? '').join(' ').trim();
  const name = e.getAttribute('aria-label') || by || e.labels?.[0]?.innerText || e.innerText || e.title || e.placeholder || '';
  const more = (e.getAttribute('aria-describedby') ?? '').split(' ').map((i) => document.getElementById(i)?.innerText ?? '').join(' ').trim();
  return `${name.replace(/\s+/g, ' ').trim().slice(0, 80)} [${e.getAttribute('role') || e.tagName.toLowerCase()}${e.disabled || e.getAttribute('aria-disabled') === 'true' ? ', off' : ''}${more ? `, "${more.slice(0, 90)}"` : ''}]`;
});
const heard = (page) => page.evaluate(() => window.__said.splice(0).map((s) => `${s.how}: ${s.w}`));
/** Presses Tab until the keys are on something whose name fits; how many it took and what was passed. */
const tabTo = async (page, want, most = 70) => { const passed = []; for (let i = 1; i <= most; i++) { await page.keyboard.press('Tab'); const at = await on(page); if (want.test(at)) return { tabs: i, at }; passed.push(at); } throw new Error(`never reached ${want} in ${most} Tabs: ${passed.slice(0, 40).join(' > ')}`); };
await together(
  async () => story('by-ear-alone', { who: 'Hana, blind, her screen dark to save the battery: from opening it to paying, on keys and by ear', out, url: here.url, device: { viewport: { width: 1280, height: 800 } }, setup: ear }, async (s) => {
    const go = async (words, fn) => s.step(words, async () => { const r = await fn(); return { ...(r ?? {}), heard: await heard(s.page), on: await on(s.page) }; });
    await go('Opens the front page', async () => { await s.page.goto(here.url); await sleep(1500); return { headings: await s.page.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].filter((h) => h.getClientRects().length).map((h) => `${h.tagName[1]} ${h.innerText.replace(/\s+/g, ' ')}`).slice(0, 14)) }; });
    await go('Tabs to the box', () => tabTo(s.page, /\[textarea/));
    await go('Types, and presses Enter', async () => { await s.page.keyboard.type('My first morning at the cafe', { delay: 15 }); await s.page.keyboard.press('Enter'); await s.page.waitForURL(/\/r\//, { timeout: 8000 }).catch(() => {}); await sleep(2500); });
    if (!s.page.url().includes('/r/')) await go('Enter did not send it: Tabs to Make it and presses it', async () => { const t = await tabTo(s.page, /^Make it/); await s.page.keyboard.press('Enter'); await s.page.waitForURL(/\/r\//, { timeout: 15000 }); await sleep(2500); return t; });
    await go('Waits for it, hearing what is said', async () => { await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 60000); await sleep(1500); });
    await go('Presses Play', async () => { const t = await tabTo(s.page, /^(Play|Watch)/i).catch((e) => ({ wrong: e.message.slice(0, 400) })); await s.page.keyboard.press('Enter'); await sleep(5000); return { ...t, talking: (await s.look()).sound }; });
    await go('Lets it play to its end', async () => { await s.until(() => document.querySelector('#watch .reel')?.classList.contains('is-ended') || /again/i.test(document.querySelector('#watch .reel-big')?.innerText ?? ''), null, 70000).catch(() => {}); await sleep(1500); });
    await go('Asks for another: her one free reel is made', async () => { await s.page.goto(here.url); await sleep(1500); await tabTo(s.page, /\[textarea/); await s.page.keyboard.type('My landlord will not mend the boiler', { delay: 15 }); await s.page.keyboard.press('Enter'); await sleep(5000); return { panel: (await s.look()).panel }; });
    await go('Signs in by email, on keys alone', async () => { const t = await tabTo(s.page, /email/i, 25); return t; });
    await signIn(s, 'hana@example.org');
    await go('Signed in. Goes to the prices', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); return tabTo(s.page, /^Choose/); });
    await go('Chooses', async () => { await s.page.keyboard.press('Enter'); await sleep(1500); return tabTo(s.page, /^Pay /, 20).catch((e) => ({ wrong: e.message.slice(0, 300) })); });
    await go('Pays', async () => { await s.page.keyboard.press('Enter'); await s.page.waitForSelector('#pays', { timeout: 10000 }); await s.page.click('#pays'); await s.page.waitForURL((u) => u.origin === here.url, { timeout: 10000 }); await sleep(3000); });
    s.end('look', 'judged from what was heard at each step');
  }),
  async () => story('television', { who: 'The Hughes family: the reel on the television, the sofa three metres away', out, url: here.url, device: { viewport: { width: 1920, height: 1080 } } }, async (s) => {
    const made = await madeReel(here.url);
    // a 55 inch television is 1218 mm across 1920 pixels; from 3 m one pixel is 0.727 minutes of arc; an ordinary eye reads letters whose x is 5, and is at ease from about 10
    const sizes = () => s.page.evaluate(() => { const rows = {}; const w = document.createTreeWalker(document.querySelector('#watch') ?? document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!w.currentNode.nodeValue.trim() || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue; const px = parseFloat(getComputedStyle(e).fontSize); (rows[px] ??= []).push(w.currentNode.nodeValue.trim().slice(0, 30)); } return Object.entries(rows).map(([px, t]) => `${px}px = ${(px * 0.52 * 0.727).toFixed(0)}' : ${t.slice(0, 4).join(' / ')}`); });
    await s.step('Opens the link', async () => { await s.page.goto(made.url); await sleep(1500); return sizes(); });
    await s.step('OK on the remote plays it', async () => { await s.page.keyboard.press('Enter'); await sleep(500); const by = (await s.look()).state; await s.page.locator('#watch .reel-big').click().catch(() => {}); await sleep(3000); return `Enter alone gave: ${by}`; });
    await s.step('Fills the screen', async () => { await s.page.locator('#watch .reel-full').click(); await sleep(1500); return sizes(); });
    await s.step('Up and down on the remote while it plays', async () => { await s.page.keyboard.press('ArrowDown'); await s.page.keyboard.press('ArrowUp'); await sleep(500); return s.look(); });
    s.end('look', 'judged from the sizes');
  }),
  async () => story('meeting-sound-off', { who: 'Bea, who turned the sound off in a meeting, and opens a reel at home two weeks later', out, url: here.url }, async (s) => {
    const made = await madeReel(here.url), two = await madeReel(here.url, 'Where should I plant garlic');
    await s.step('In the meeting: plays it, and hurries to the sound', async () => { await s.page.goto(made.url); await sleep(1000); await s.page.locator('#watch .reel-big').click(); await sleep(1500); const keys = await s.page.locator('#watch .reel-keys').innerText(); await s.page.locator('#watch .reel-keys button').filter({ hasText: /sound/i }).first().click(); await sleep(1500); return keys.replace(/\s+/g, ' '); });
    await s.step('Two weeks later, at home, another reel', async () => { await s.page.goto(two.url); await sleep(1200); return (await s.page.locator('#watch').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
    await s.step('Plays it: does it speak, and if not, does it say why', async () => { await s.page.locator('#watch .reel-big').click(); await sleep(3500); return s.page.evaluate(() => ({ talking: [...window.__playing].map((a) => `volume ${a.volume}${a.muted ? ' muted' : ''}`), shown: document.querySelector('#watch').innerText.replace(/\s+/g, ' ').slice(0, 300) })); });
    s.end('look', 'judged from the pictures');
  }),
  async () => story('half-a-screen', { who: 'Omar, his map open in the other half of his phone', out, url: here.url, device: { ...PHONE, viewport: { width: 390, height: 360 } } }, async (s) => {
    const seen = () => s.page.evaluate(() => [...document.querySelectorAll('button, textarea, a[href]')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.top >= 0 && b.bottom <= innerHeight && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => (e.getAttribute('aria-label') || e.innerText || e.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 28)).filter(Boolean));
    await s.step('Opens it in half a screen', async () => { await s.page.goto(here.url); await sleep(1200); return seen(); });
    await s.step('Asks', async () => { await ask(s.page, 'My first morning at the cafe'); await s.page.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(1500); return seen(); });
    await s.step('It plays', async () => { await s.until(() => /big-shown|is-playing/.test(document.querySelector('#watch .reel')?.className ?? ''), null, 60000); const b = s.page.locator('#watch .reel-big'); if (await b.isVisible()) await b.click(); await sleep(3000); return s.page.evaluate(() => { const at = (q) => { const b = document.querySelector(q)?.getBoundingClientRect(); return b ? `${Math.round(b.top)} to ${Math.round(b.bottom)} of ${innerHeight}` : 'none'; }; return { picture: at('#watch canvas'), words: at('#watch .reel-words'), keys: at('#watch .reel-keys') }; }); });
    await s.step('Turns the phone on its side: a strip', async () => { await s.page.setViewportSize({ width: 420, height: 200 }); await sleep(1000); return seen(); });
    s.end('look', 'judged from the pictures');
  }),
  async () => story('bent-links', { who: 'A link read down the telephone, copied with a full stop, broken over two lines, or shouted', out, url: here.url }, async (s) => {
    const made = await madeReel(here.url), id = new URL(made.url).pathname.split('/').pop(), tries = { 'as it is': id, 'with a full stop': `${id}.`, 'with a comma': `${id},`, 'with a bracket': `${id})`, 'with a speech mark': `${id}%22`, 'with a space after': `${id}%20`, 'with a slash': `${id}/`, 'all small letters': id.toLowerCase(), 'capitals': id.toUpperCase(), 'cut short by the message': id.slice(0, 15), 'with dots where it was cut': `${id.slice(0, 15)}…`, 'with a star, as WhatsApp makes bold': `*${id}*`, 'a tracking tail': `${id}?fbclid=abc&utm_source=x`, 'the next word stuck on': `${id}Look` };
    const got = {};
    for (const [how, t] of Object.entries(tries)) { const r = await fetch(`${here.url}/r/${t}`, { redirect: 'follow' }); const page = await r.text(); got[how] = `${r.status} ${page.match(/<title>([^<]*)/)?.[1] ?? ''}`; }
    await s.step('Each opened', async () => got, { shot: false });
    await s.step('What the full stop shows', async () => { await s.page.goto(`${here.url}/r/${id}.`); await sleep(1500); return (await s.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
    await s.step('What small letters show', async () => { await s.page.goto(`${here.url}/r/${id.toLowerCase()}`); await sleep(1500); return (await s.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
    s.end('look', 'which bent links lose the reel');
  })
);
await finish(out); await here.stop(); process.exit(0);
