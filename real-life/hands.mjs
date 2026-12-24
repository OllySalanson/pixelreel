// Hands and glass: a hand that shakes, a dead quarter of the screen, bright sun, no colour, only a voice, words twice as long.
import { writeFileSync } from 'node:fs';
import { AS_LIVE, finish, IPHONE, madeReel, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500' });
const made = await madeReel(here.url);
const asMaker = async (s) => { await s.page.goto(here.url); await s.page.evaluate((r) => localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: r.id, title: 'Your first morning at the cafe', key: r.key, made: Date.now() }, ...[1, 2].map((n) => ({ id: `${r.id.slice(0, 21)}${n}`, title: `Another reel, ${n}`, key: 'k', made: Date.now() - n * 1e6 }))])), made); };
const PLACES = {
  front: async (s) => { await s.page.goto(here.url); await sleep(1200); await s.page.locator('#mynotes-box').fill('Why is my gas bill so high'); },
  'reel, before': async (s) => { await s.page.goto(made.url); await sleep(1500); },
  'reel, playing': async (s) => { await s.page.locator('#watch .reel-big').click(); await sleep(1500); },
  'reel, paused at the end': async (s) => { await s.page.keyboard.press('End').catch(() => {}); await s.page.evaluate(() => document.querySelector('#watch .reel-seek').focus()); await s.page.keyboard.press('End'); await sleep(2500); },
  'your reels': async (s) => { await s.page.goto(`${here.url}/yours`); await sleep(1500); },
  account: async (s) => { await s.page.goto(`${here.url}/you`); await sleep(1500); },
  plans: async (s) => { await s.page.goto(`${here.url}/plans`); await sleep(1500); },
  'about to pay': async (s) => { await s.page.locator('[data-choose]:visible').first().click(); await sleep(800); }
};
/** Every control in sight or a scroll away, and what a shaking press at it would press, by where down and up land. */
const shaking = ({ n = 400, aim = 9, drift = 7 }) => {
  let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), g = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(6.283 * r());
  const press = 'a[href], button, input, textarea, select, [role=button], [role=slider], summary, label';
  const name = (e) => (e.getAttribute('aria-label') || e.innerText || e.title || e.placeholder || e.id || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 40);
  const all = [...document.querySelectorAll(press)].filter((e) => e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert]'));
  const rows = [];
  for (const el of all) {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const b = el.getBoundingClientRect(); if (b.width < 2) continue;
    const x = b.left + b.width / 2, y = b.top + b.height / 2; let hit = 0, none = 0; const wrong = {};
    for (let i = 0; i < n; i++) {
      const dx = x + g() * aim, dy = y + g() * aim, ux = dx + g() * drift, uy = dy + g() * drift;
      const a = document.elementFromPoint(dx, dy)?.closest(press), z = document.elementFromPoint(ux, uy)?.closest(press);
      if (a && a === z) { if (a === el || el.contains(a) || a.contains(el)) hit++; else wrong[name(a)] = (wrong[name(a)] ?? 0) + 1; } else none++;
    }
    rows.push({ name: name(el), w: Math.round(b.width), h: Math.round(b.height), hit: Math.round(100 * hit / n), none: Math.round(100 * none / n), wrong: Object.fromEntries(Object.entries(wrong).map(([k, v]) => [k, Math.round(100 * v / n)]).filter(([, v]) => v > 0)) });
  }
  return rows;
};
/** What cannot be pressed with a quarter of the glass dead, however the page is scrolled. */
const corner = (which) => {
  const press = 'a[href], button, input, textarea, [role=slider]', W = innerWidth, H = innerHeight, max = document.documentElement.scrollHeight - H;
  const dead = (x, y) => (which[1] === 'L' ? x < W / 2 : x >= W / 2) && (which[0] === 'T' ? y < H / 2 : y >= H / 2), stuck = [];
  for (const el of document.querySelectorAll(press)) {
    if (!el.getClientRects().length || el.disabled || getComputedStyle(el).visibility === 'hidden') continue;
    const fixed = (() => { for (let e = el; e; e = e.parentElement) if (['fixed', 'sticky'].includes(getComputedStyle(e).position) || e.tagName === 'DIALOG') return true; return false; })();
    let ok = false;
    for (const to of fixed ? [scrollY] : [...Array(25).keys()].map((i) => (max * i) / 24).concat(el.getBoundingClientRect().top + scrollY - 80, el.getBoundingClientRect().bottom + scrollY - H + 80)) {
      scrollTo({ top: to, behavior: 'instant' });
      const b = el.getBoundingClientRect();
      for (let i = 1; i < 10 && !ok; i++) for (let j = 1; j < 6 && !ok; j++) { const x = b.left + (b.width * i) / 10, y = b.top + (b.height * j) / 6; if (x > 0 && y > 0 && x < W && y < H && !dead(x, y) && el.contains(document.elementFromPoint(x, y))) ok = true; }
      if (ok) break;
    }
    if (!ok) stuck.push((el.getAttribute('aria-label') || el.innerText || el.title || el.id).replace(/\s+/g, ' ').trim().slice(0, 40));
  }
  scrollTo({ top: 0, behavior: 'instant' });
  return stuck;
};
/** Every word on the page with the contrast it keeps under sunlight: the glass throws back light of its own, as much as leaves white on black at a third of what it was. */
const sun = (third) => {
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rgb = (s) => { const m = s.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0]; return { c: m.slice(0, 3), a: m[3] ?? 1 }; };
  const under = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const b = rgb(s.backgroundColor); if (b.a > 0.9) return b.c; } return [255, 255, 255]; };
  // 21:1 is (1 + .05) / .05; with glare G it is (1 + .05 + G) / (.05 + G), a third of it, 7:1, at G = .125
  const G = 1.05 / (21 * third) > 0 ? ((1.05 - 0.05 * 21 * third) / (21 * third - 1)) : 0, seen = {};
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement, t = walk.currentNode.nodeValue.trim();
    if (!t || !el?.getClientRects().length || getComputedStyle(el).visibility === 'hidden' || el.closest('.sr, .visually-hidden, script, style')) continue;
    const bg = under(el); if (!bg) continue;
    const fg = rgb(getComputedStyle(el).color).c, [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a), was = (hi + 0.05) / (lo + 0.05), now = (hi + 0.05 + G) / (lo + 0.05 + G);
    const key = `${fg}/${bg}`; if (!seen[key] || seen[key].words.length < 60) seen[key] = { was: +was.toFixed(1), now: +now.toFixed(1), words: `${seen[key]?.words ?? ''} ${t.slice(0, 24)};`.slice(0, 90) };
  }
  return Object.values(seen).sort((a, b) => a.now - b.now).slice(0, 7);
};
/** Only a voice: "click <what it says>". Controls whose name lacks the words on them, that show no word, or share one. */
const voice = () => {
  const list = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), textarea, [role=button], [role=slider]')].filter((e) => e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== 'hidden');
  const said = (e) => [...e.querySelectorAll('*'), e].flatMap((n) => [...n.childNodes]).filter((n) => n.nodeType === 3 && n.parentElement.getClientRects().length && getComputedStyle(n.parentElement).visibility !== 'hidden' && !n.parentElement.closest('[aria-hidden=true]')).map((n) => n.nodeValue.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
  const name = (e) => (e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') ?? '').split(' ').map((i) => document.getElementById(i)?.innerText ?? '').join(' ').trim() || e.innerText || e.title || '').replace(/\s+/g, ' ').trim();
  const low = (t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim(), counts = {};
  for (const e of list) counts[low(name(e))] = (counts[low(name(e))] ?? 0) + 1;
  return { unlike: list.filter((e) => said(e) && !low(name(e)).includes(low(said(e)))).map((e) => `sees "${said(e).slice(0, 40)}", is called "${name(e).slice(0, 50)}"`), noWords: list.filter((e) => !said(e) && e.tagName !== 'TEXTAREA').map((e) => name(e) || `(${e.id || e.className})`), twice: Object.entries(counts).filter(([k, n]) => n > 1 && k).map(([k, n]) => `${k} x${n}`) };
};
const kept = {};
const tour = (name, who, look, more = {}) => story(name, { who, out, url: here.url, device: PHONE, film: false, ...more }, async (s) => {
  await signIn(s, `${name}@example.org`); await asMaker(s);
  kept[name] = {};
  for (const [place, go] of Object.entries(PLACES)) await s.step(place, async () => { await go(s); kept[name][place] = await look(s, place); return JSON.stringify(kept[name][place]).slice(0, 500); });
  s.end('look', 'measured');
});
const washed = (s) => s.context.newCDPSession(s.page);
await together(
  () => tour('hand-that-shakes', 'Joan, 78, with a tremor: her thumb lands 9 pixels off and slides 7 before it lifts', (s) => s.page.evaluate(shaking, {})),
  () => tour('cracked-corner', 'Luca, whose phone has a dead quarter', async (s) => { const all = {}; for (const c of ['TL', 'TR', 'BL', 'BR']) all[c] = await s.page.evaluate(corner, c); return all; }),
  () => tour('bright-sun', 'Ana, on a beach, the screen washed to a third of its contrast', async (s) => { const got = await s.page.evaluate(sun, 1 / 3); return got; }),
  () => tour('only-a-voice', 'Rob, who presses by saying what he sees', (s) => s.page.evaluate(voice)),
  () => tour('no-colour', 'Femi, who sees no colour at all', async (s) => { const c = await washed(s); await c.send('Emulation.setEmulatedVisionDeficiency', { type: 'achromatopsia' }); await sleep(300); return 'see the picture'; }),
  () => tour('words-twice-as-long', 'Greta, whose words are twice as long', async (s) => { await s.page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), all = []; while (w.nextNode()) all.push(w.currentNode); for (const n of all) if (n.nodeValue.trim() && !n.parentElement.closest('script,style')) n.nodeValue = n.nodeValue.replace(/[A-Za-z]{3,}/g, (x) => x + x.toLowerCase()); }); await sleep(400); return s.page.evaluate(() => ({ wider: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('button, a, p, h1, h2, h3, li, span, label')].filter((e) => e.getClientRects().length && (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible' || e.getBoundingClientRect().right > innerWidth + 1 && e.getBoundingClientRect().width > 0)).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)).filter(Boolean).slice(0, 10) })); })
);
writeFileSync(`${out}/measured.json`, JSON.stringify(kept, null, 1));
await finish(out); await here.stop(); process.exit(0);
