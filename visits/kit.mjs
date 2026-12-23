// A made-up visitor in a real browser: films them, and keeps a diary of what they could see and when.
/* global Navigator, scrollBy, scrollY, document, innerWidth, innerHeight, Range, Node, NodeFilter, getComputedStyle, localStorage */
import { chromium, devices, firefox, webkit } from 'playwright';
export { devices };
const KINDS = { chromium, firefox, webkit };

export async function visitor(out, name, { kind = 'chromium', look, locale = 'en-GB', timezoneId = 'Europe/London', state, film = true, args } = {}) {
  const browser = await KINDS[kind].launch(args ? { args } : {});
  const context = await browser.newContext({ ...look, locale, timezoneId, acceptDownloads: true, ...(state ? { storageState: state } : {}), ...(film ? { recordVideo: { dir: `${out}/${name}`, size: look.viewport } } : {}) });
  await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none here */ } });
  // a phone or tablet has its own way of sending things, which these browsers lack: this one says what it was handed
  if (look.hasTouch) await context.addInitScript(() => {
    const share = async (d) => { console.log(`SHARED ${JSON.stringify({ title: d.title, text: d.text, url: d.url, files: (d.files ?? []).map((f) => `${f.name} ${Math.round(f.size / 1024)} KB`) })}`); };
    Object.defineProperty(Navigator.prototype, 'share', { value: share, configurable: true });
    Object.defineProperty(Navigator.prototype, 'canShare', { value: () => true, configurable: true });
  });
  const page = await context.newPage();
  page.on('console', (c) => { if (/^SHARED/.test(c.text())) say(`the phone's own sending is handed: ${c.text().slice(7, 500)}`); });
  const born = Date.now();
  let landed = born, shots = 0;
  const at = () => ((Date.now() - landed) / 1000).toFixed(1).padStart(6);
  const say = (words) => console.log(`${name} ${at()}  ${words}`);
  page.on('pageerror', (fault) => say(`! page error: ${fault.message.slice(0, 200)}`));
  page.on('response', (r) => { if (r.status() >= 400) say(`! ${r.status()} ${r.request().method()} ${r.url().slice(0, 120)}`); });
  page.on('dialog', (d) => { say(`! dialog: ${d.message()}`); d.dismiss().catch(() => {}); });

  /** The words on the screen now, a line each, as somebody looking would read them. */
  const words = (within = 'body') => page.evaluate((sel) => {
    const lines = [];
    const root = document.querySelector('dialog[open]') ?? document.querySelector(sel) ?? document.body;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const b = r.getBoundingClientRect();
      if (b.width < 3 || b.height < 3 || b.bottom < 4 || b.top > innerHeight - 4 || b.right < 4 || b.left > innerWidth - 4) continue;
      const el = n.parentElement, s = getComputedStyle(el);
      if (s.visibility !== 'visible' || Number(s.opacity) === 0 || el.closest('.sr-only')) continue;
      const over = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), Math.min(innerHeight - 2, Math.max(1, b.top + b.height / 2)));
      if (over && !el.contains(over) && !over.contains(el)) continue;
      const block = el.closest('p,h1,h2,h3,li,button,a,summary,label,figcaption,td,dt,dd') ?? el;
      const last = lines[lines.length - 1];
      if (last && last.block === block) last.t += ` ${t}`; else lines.push({ block, t });
    }
    return lines.map((l) => l.t);
  }, within).catch(() => []);

  const me = {
    page, context, browser, say, words, at,
    async land(address) { landed = Date.now(); await page.goto(address, { waitUntil: 'commit' }); say(`lands on ${address}`); },
    /** A picture and the words on it. */
    async see(label, { read = true } = {}) {
      const file = `${name}/${String(++shots).padStart(2, '0')}-${label}.jpg`;
      await page.screenshot({ path: `${out}/${file}`, type: 'jpeg', quality: 72 }).catch((e) => say(`! no picture: ${e.message.slice(0, 80)}`));
      say(`[${file}] ${read ? (await words()).join(' | ').slice(0, 1500) : ''}`);
    },
    /** Presses what somebody would, found by its words, the first one that can be seen. */
    async press(what, { exact = false, within } = {}) {
      const open = page.locator('dialog[open]');
      const root = within ? page.locator(within) : (await open.count()) ? open.last() : page;
      const kinds = typeof what === 'string' && /^[.#[]/.test(what) ? [root.locator(what)] : ['button', 'link', 'radio', 'checkbox', 'menuitem'].map((role) => root.getByRole(role, { name: what, exact })).concat(root.getByText(what, { exact }));
      for (const found of kinds) {
        for (const one of (await found.all()).slice(0, 40)) {
          if (!(await one.isVisible().catch(() => false))) continue;
          const box = await one.boundingBox();
          const off = box && (box.y + box.height < 0 || box.y > look.viewport.height);
          say(`presses "${String(what)}"${off ? ' (had to scroll to it)' : ''}`);
          await (look.hasTouch ? one.tap({ timeout: 8000 }) : one.click({ timeout: 8000 })).catch((e) => say(`! the press failed: ${e.message.split('\n')[0]}`));
          return true;
        }
      }
      say(`! looked for "${String(what)}" and could not find it`);
      return false;
    },
    async type(words, { slow = 55 } = {}) {
      await me.press('#mynotes-box'); await page.keyboard.type(words, { delay: slow }); say(`typed: ${words}`);
    },
    /** Watches for a while, writing down each change in what can be read, with a picture at each new thing. */
    async watch(ms, { pictures = 6, within = 'main', until, every = 500 } = {}) {
      const from = Date.now(); let before = '', kept = 0;
      while (Date.now() - from < ms) {
        const now = (await words(within)).join(' | ');
        if (now !== before) {
          const old = new Set(before.split(' | ')), fresh = now.split(' | ').filter((l) => !old.has(l));
          if (fresh.length) say(`sees: ${fresh.join(' | ').slice(0, 500)}`);
          if (fresh.length && kept < pictures) { kept++; const file = `${name}/${String(++shots).padStart(2, '0')}-watch.jpg`; await page.screenshot({ path: `${out}/${file}`, type: 'jpeg', quality: 72 }).catch(() => {}); say(`[${file}]`); }
          before = now;
        }
        if (until && until.test(now)) return true;
        await page.waitForTimeout(every);
      }
      return false;
    },
    async scroll(by) { if (!look.hasTouch) await page.mouse.wheel(0, by).catch(() => {}); else await page.evaluate((y) => scrollBy({ top: y, behavior: 'instant' }), by); await page.waitForTimeout(700); },
    /** Watches a reel being made and played, until its end is on the screen. */
    async reel(ms = 110_000, pictures = 14) {
      const from = Date.now(); let begun = false, before = '', kept = 0, changed = 0;
      while (Date.now() - from < ms) {
        const now = await page.evaluate(() => {
          const seen = (e) => e && e.offsetParent !== null && getComputedStyle(e).visibility === 'visible';
          const first = (sel) => [...document.querySelectorAll(sel)].find(seen);
          return { end: !!first('.reel-end'), words: (first('.reel-words') ?? first('.reel-title'))?.innerText.replace(/\s+/g, ' ').trim() ?? '', state: document.querySelector('[data-watch]')?.dataset.state ?? '' , clock: first('.reel-clock, .reel-time')?.innerText ?? '' };
        }).catch(() => null);
        if (now) {
          const line = `${now.state} ${now.words}`;
          if (line !== before) { say(`reel: (${now.state}) ${now.clock} ${now.words.slice(0, 260)}`); before = line; changed = Date.now(); }
          else if (changed && Date.now() - changed > 3200 && kept < pictures) { changed = 0; kept++; await me.see('reel', { read: false }); }
          if (now.end) { say(`the reel ends, ${((Date.now() - from) / 1000).toFixed(1)} s after it was asked for`); await me.see('end'); return true; }
          begun = true;
        }
        await page.waitForTimeout(700);
      }
      say(`! no end after ${ms / 1000} s${begun ? '' : ', and no reel seen'}`); await me.see('no-end'); return false;
    },
    top: () => page.evaluate(() => scrollY),
    /** Closes, and hands back what the browser would still know tomorrow. */
    async leave() { const kept = await context.storageState({ indexedDB: true }).catch(() => context.storageState()); await browser.close(); say('leaves'); return kept; }
  };
  return me;
}

/** Everything the browser kept, as it would be a day and a bit later: each time in it put back 26 hours. */
export function tomorrow(state, hours = 26) {
  const back = hours * 3600_000, now = Date.now();
  const text = JSON.stringify(state).replace(/\b1[78]\d{11}\b/g, (n) => (Math.abs(Number(n) - now) < 3 * 3600_000 ? String(Number(n) - back) : n));
  return JSON.parse(text);
}
