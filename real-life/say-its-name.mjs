// Priya cannot use her hands. She says "tap Watch the answer" and her phone presses the key whose name holds those words. So each key's name must hold the words she can see on it.
// And Colin sees no red or green: the same pages as his eyes have them, and with no colour at all. And an office that lets no web letters in.
// sheet: 330 wide, 24 of them, /./
process.env.KIT_BRAKE_MS = '330000'; process.env.STAND_FILE = 'real-life/stand-now.mjs';
import { mkdirSync } from 'node:fs'; import { join } from 'node:path';
const { chromium, sleep, stand, signIn } = await import('./kit.mjs');
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const say = (w) => console.log(`[name] ${w}`);
const here = await stand(8800, { PIXELREEL_FLOW_DOOR: '1', PIXELREEL_FLOW_TILL: '1' }), b = await chromium.launch();
const PAGES = ['/', '/how', '/examples', '/prices', '/claude', '/help', '/watch/pension-letter', '/you', '/yours', '/privacy', '/bank', '/press'];
const SIZES = { phone: { viewport: { width: 390, height: 780 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, laptop: { viewport: { width: 1280, height: 800 } } };
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}£$%]+/gu, ' ').trim();
let keys = 0; const bad = new Map(), many = [];
const look = async (p, cdp, where) => {
  await p.evaluate(() => { let n = 0; for (const e of document.querySelectorAll('a[href], button, summary, input, select, textarea, [role="button"]')) { e.removeAttribute('data-k'); if (e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) e.setAttribute('data-k', String(n++)); } });
  const seen = await p.evaluate(() => [...document.querySelectorAll('[data-k]')].map((e) => { const holds = [...e.querySelectorAll('*')].filter((x) => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return r.width <= 1 || r.height <= 1 || s.visibility === 'hidden' || s.display === 'none' || s.clipPath === 'inset(50%)'; }); const c = e.cloneNode(true); const all = [...e.querySelectorAll('*')], cl = [...c.querySelectorAll('*')]; all.forEach((x, i) => { if (holds.includes(x)) cl[i].remove(); }); return { k: e.dataset.k, words: e.matches('input, select, textarea') ? (e.labels?.[0]?.innerText ?? '') : c.textContent, tag: e.localName, cls: e.id || String(e.className).slice(0, 40), modal: !!e.closest('dialog[open]') }; }));
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 }), { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-k]' });
  const names = await Promise.all(nodeIds.map(async (nodeId) => { const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false }); return nodes[0]?.name?.value ?? ''; }));
  const count = new Map();
  seen.forEach((s, i) => { keys++; const w = plain(s.words), n = plain(names[i]); if (!n) bad.set(`${s.tag} ${s.cls}: NO NAME`, [...(bad.get(`${s.tag} ${s.cls}: NO NAME`) ?? []), where]); else if (w && !` ${n} `.includes(` ${w} `)) { const k = `she sees "${s.words.replace(/\s+/g, ' ').trim().slice(0, 60)}", its name is "${names[i].slice(0, 90)}" (${s.tag} ${s.cls})`; bad.set(k, [...(bad.get(k) ?? []), where]); } if (n) count.set(n, (count.get(n) ?? 0) + 1); });
  const twice = [...count].filter(([, c]) => c > 1).map(([n, c]) => `${n} x${c}`); if (twice.length) many.push(`${where}: ${twice.join(', ')}`);
};
try {
  for (const [size, set] of Object.entries(SIZES)) {
    const c = await b.newContext({ ...set, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(8000); const cdp = await c.newCDPSession(p); await cdp.send('Accessibility.enable'); await cdp.send('DOM.enable');
    for (const path of PAGES) {
      const r = await p.goto(here.url + path, { waitUntil: 'load' }); if (r.status() >= 400) { say(`${path} answers ${r.status()}`); continue; } await sleep(900); await look(p, cdp, `${path} ${size}`);
      if (path === '/' || path === '/watch/pension-letter') { const n = await p.locator('button[data-open], .mynotes-comfort, .mynotes-voice, summary').count(); for (let i = 0; i < Math.min(n, 8); i++) { await p.goto(here.url + path, { waitUntil: 'load' }); await sleep(500); const e = p.locator('button[data-open], .mynotes-comfort, .mynotes-voice, summary').nth(i); if (!(await e.isVisible())) continue; const t = (await e.innerText()).trim().slice(0, 20); await e.click().catch(() => {}); await sleep(600); await look(p, cdp, `${path} ${size}, "${t}" open`); } }
    }
    await c.close();
  }
  say(`${keys} keys and links looked at; ${bad.size} whose name does not hold the words on them`);
  for (const [k, w] of bad) say(`!! ${k}: on ${[...new Set(w)].slice(0, 4).join('; ')}${w.length > 4 ? ` and ${w.length - 4} more` : ''}`);
  for (const l of many.slice(0, 14)) say(`the same name twice, ${l.slice(0, 300)}`);
  const c = await b.newContext({ ...SIZES.phone, serviceWorkers: 'block' }), p = await c.newPage(), cdp = await c.newCDPSession(p);
  for (const [path, open] of [['/', ''], ['/', '.mynotes-comfort'], ['/', '.mynotes-voice'], ['/prices', ''], ['/watch/pension-letter', ''], ['/you', '']]) for (const type of ['deuteranopia', 'achromatopsia']) { await p.goto(here.url + path, { waitUntil: 'load' }); await sleep(700); if (open) { await p.locator(open).first().click().catch(() => {}); await sleep(600); } await cdp.send('Emulation.setEmulatedVisionDeficiency', { type }); await p.screenshot({ path: join(out, `${path.replace(/\W+/g, '') || 'front'}${open.replace(/\W+/g, '-')}-${type.slice(0, 6)}.jpg`), type: 'jpeg', quality: 70 }); }
  await c.close();
  for (const [size, set] of Object.entries(SIZES)) {
    const c2 = await b.newContext({ ...set, serviceWorkers: 'block' }), q = await c2.newPage(); await q.route(/\.woff2?(\?|$)/, (r) => r.abort());
    for (const path of PAGES) { await q.goto(here.url + path, { waitUntil: 'load' }); await sleep(900); const wrong = await q.evaluate(() => { const got = []; if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) got.push(`the page slides ${document.documentElement.scrollWidth - document.documentElement.clientWidth}px`); for (const e of document.querySelectorAll('button, a.btn, h1, h2, label, .reel-title')) { if (!e.checkVisibility() || getComputedStyle(e).display === 'inline') continue; if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible') got.push(`cut: "${e.innerText.trim().slice(0, 30)}"`); const r = e.getBoundingClientRect(); if (r.width > 1 && (r.right > innerWidth + 2)) got.push(`off the side: "${e.innerText.trim().slice(0, 30)}" ${Math.round(r.right - innerWidth)}`); } return got.slice(0, 6); }); if (wrong.length) say(`no web letters, ${size} ${path}: ${wrong.join('; ')}`); if (['/', '/watch/pension-letter', '/prices'].includes(path)) await q.screenshot({ path: join(out, `noletters-${size}-${path.replace(/\W+/g, '') || 'front'}.jpg`), type: 'jpeg', quality: 70 }); }
    await c2.close();
  }
} catch (e) { say(`?? ${e.message.split('\n')[0]}`); }
say('== done'); await b.close(); await here.stop(); process.exit(0);
