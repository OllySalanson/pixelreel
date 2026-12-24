// Somebody who cannot use their hands says "press" and the words they can read on a key. Does the key answer to its own words? What has no name at all? Looked at only.
process.env.KIT_BRAKE_MS = '420000';
import { finish, sleep, story, together } from './kit.mjs';
const out = process.argv[3], site = 'https://pixelreel.pro', PAGES = (process.env.JUDGE_PAGES ?? '/,/how,/plans,/claude,/bank,/privacy,/terms,/press,/app,/yours,/credits,/watch/offside-rule,/you,/not-a-page').split(',');
const KEYS = 'button, a[href], summary, input:not([type=hidden]), select, textarea, [role=button], [role=slider], [role=switch], [role=tab]';
const harmless = async (c) => {
  await c.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await c.route((u) => u.hostname === 'pixelreel.pro', (r) => (['GET', 'HEAD'].includes(r.request().method()) ? r.continue() : r.abort()));
};
/** The words somebody can read on a key, or null where it cannot be seen. */
const seenOn = (e) => {
  if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return null;
  const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
  const words = (x) => { if (x.nodeType === 3) return x.data; if (x.nodeType !== 1 || x.getAttribute('aria-hidden') === 'true' || !x.checkVisibility() || x.matches('.sr-only')) return ' '; return [...x.childNodes].map(words).join(''); };
  return { words: words(e).replace(/\s+/g, ' ').trim(), tag: e.localName, cls: String(e.className).slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) };
};
const flat = (x) => x.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
const one = (path, wide) => () => story(`voice${path.replace(/\W+/g, '-')}${wide ? '-wide' : ''}`, { who: path, out, url: site, device: wide ? { viewport: { width: 1280, height: 800 } } : { viewport: { width: 390, height: 700 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, browser: 'chromium', film: false, setup: harmless }, async (s) => {
  const p = s.page;
  const got = await s.step('Reads every key', async () => {
    await p.goto(site + path, { waitUntil: 'load' }); await sleep(3500);
    const c = await s.context.newCDPSession(p), bad = [], names = new Map(); let n = 0;
    await c.send('Accessibility.enable');
    const many = await p.evaluate((q) => { window.__keys = [...document.querySelectorAll(q)]; return window.__keys.length; }, KEYS);
    for (let i = 0; i < many; i++) {
      const seen = await p.evaluate(`(${seenOn})(window.__keys[${i}])`); if (!seen) continue; n++;
      const { result: object } = await c.send('Runtime.evaluate', { expression: `window.__keys[${i}]` }), { nodes } = await c.send('Accessibility.getPartialAXTree', { objectId: object.objectId, fetchRelatives: false });
      const name = (nodes[0]?.name?.value ?? '').replace(/\s+/g, ' ').trim();
      if (!name) bad.push(`NO NAME: ${seen.tag}.${seen.cls} "${seen.words.slice(0, 40)}"`);
      else if (seen.words && !flat(name).includes(flat(seen.words))) bad.push(`it reads "${seen.words.slice(0, 60)}" and answers to "${name.slice(0, 70)}"`);
      if (seen.tag === 'button') { names.set(name, (names.get(name) ?? 0) + 1); if (seen.w < 24 || seen.h < 24) bad.push(`SMALL ${seen.w}x${seen.h}: "${name.slice(0, 40)}"`); }
    }
    const twice = [...names].filter(([, v]) => v > 1).map(([k, v]) => `${v} keys are called "${k.slice(0, 40)}"`);
    return `${n} keys; ${[...bad, ...twice].join(' ; ') || 'every one answers to its own words'}`;
  }, { limit: 75000 });
  s.end(/NO NAME|it reads|SMALL|keys are called/.test(got) ? 'look' : 'fine', got.slice(0, 1500));
});
const all = PAGES.map((x) => one(x, false)).concat(['/', '/how', '/watch/offside-rule'].map((x) => one(x, true)));
for (let i = 0; i < all.length; i += 4) await together(...all.slice(i, i + 4));
await finish(out); process.exit(0);
