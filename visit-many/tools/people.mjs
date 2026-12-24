// Being somebody, on their own device. Used with open.mjs:
//   import { open, site, shots } from '/srv/tools/open.mjs';
//   import { slowPhone, line, locked, thrownAway, listens, readOut, tabTo, translated, firefox } from '/srv/tools/people.mjs';

/** An old, slow phone: its processor `times` slower, on a poor line. await slowPhone(page) before the first goto. */
export async function slowPhone(page, { times = 6, kbps = 700, wait = 300 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: times });
  await line(page, { kbps, wait });
}
/** The line alone: await line(page, { kbps: 50, wait: 1500 }); await line(page, { off: true }) is a tunnel; await line(page, { kbps: 20000, wait: 20 }) a good one again. */
export async function line(page, { kbps = 700, wait = 300, off = false } = {}) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: off, latency: wait, downloadThroughput: (kbps * 1000) / 8, uploadThroughput: (kbps * 1000) / 16 });
}
/** The phone locked, or another app in front, for so many seconds: the page is told it is hidden, and is frozen, as phones do. */
export async function locked(page, seconds = 20) {
  const cdp = await page.context().newCDPSession(page);
  const seen = (state) => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { value: s, configurable: true }); Object.defineProperty(document, 'hidden', { value: s === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }, state);
  await seen('hidden'); await cdp.send('Page.setWebLifecycleState', { state: 'frozen' });
  await new Promise((ok) => setTimeout(ok, seconds * 1000));
  await cdp.send('Page.setWebLifecycleState', { state: 'active' }); await seen('visible');
}
/** The phone, short of memory, threw the page away while another app was open: the same address opens again from nothing, told of nothing
 *  beforehand, with what the browser keeps for the site and for the tab still there. Gives back the new page: page = await thrownAway(page). */
export async function thrownAway(page) {
  const url = page.url(); const tab = await page.evaluate(() => JSON.stringify(sessionStorage)).catch(() => '{}');
  const context = page.context(); const next = await context.newPage();
  await next.addInitScript((kept) => { if (window.top === window && !sessionStorage.getItem('--back')) { for (const [k, v] of Object.entries(JSON.parse(kept))) sessionStorage.setItem(k, v); sessionStorage.setItem('--back', '1'); } }, tab);
  await page.close({ runBeforeUnload: false }).catch(() => {});
  await next.goto(url); return next;
}
/** What a screen reader is told while things change: await listens(page) before the first goto; then await page.evaluate(() => window.said) is the list, each with the second it was said. */
export async function listens(page) {
  await page.addInitScript(() => {
    window.said = []; const began = Date.now(); const last = new WeakMap();
    const live = (n) => { for (let e = n.nodeType === 1 ? n : n.parentElement; e; e = e.parentElement) { const l = e.getAttribute('aria-live'); if (l === 'off') return null; if (l || ['status', 'alert', 'log'].includes(e.getAttribute('role')) || e.tagName === 'OUTPUT') return e; } return null; };
    const shown = (e) => e.checkVisibility?.({ visibilityProperty: true }) !== false && !e.closest('[aria-hidden="true"],[inert]');
    addEventListener('DOMContentLoaded', () => new MutationObserver((all) => { const heard = new Set(); for (const m of all) { const e = live(m.target); if (e) heard.add(e); }
      for (const e of heard) { const words = shown(e) ? e.textContent.replace(/\s+/g, ' ').trim() : ''; if (words && last.get(e) !== words) window.said.push(`${((Date.now() - began) / 1000).toFixed(1)}s ${words}`); last.set(e, words); }
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden', 'class', 'style'] }));
  });
}
const line1 = (n) => { const p = Object.fromEntries((n.properties ?? []).map((x) => [x.name, x.value?.value])); const more = ['expanded', 'pressed', 'checked', 'selected', 'disabled', 'level', 'invalid', 'required', 'modal'].filter((k) => p[k] !== undefined && p[k] !== false && p[k] !== 'false' || (k === 'expanded' && p[k] === false)).map((k) => `${k}=${p[k]}`); return `${n.role?.value}: "${n.name?.value ?? ''}"${n.description?.value ? ` (${n.description.value})` : ''}${n.value?.value ? ` = ${n.value.value}` : ''}${more.length ? ` [${more.join(' ')}]` : ''}`; };
/** The page as a screen reader reads it from the top: a list of lines, each a thing's kind, name and state. (A slider's aria-valuetext is said aloud but not shown here.) */
export async function readOut(page) {
  const cdp = await page.context().newCDPSession(page); const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const by = new Map(nodes.map((n) => [n.nodeId, n])); const out = [];
  const walk = (n) => { if (!n) return; const r = n.role?.value; if (!n.ignored && !['none', 'generic', 'InlineTextBox', 'RootWebArea', 'LineBreak'].includes(r) && (n.name?.value || !['StaticText', 'paragraph', 'list', 'listitem', 'Section'].includes(r))) out.push(line1(n)); if (['button', 'link'].includes(r)) return; for (const c of n.childIds ?? []) walk(by.get(c)); };
  walk(nodes.find((n) => !n.parentId)); return out.filter((l, i) => l !== out[i - 1]);
}
/** Presses Tab (or another key) `times` times, and says where it lands each time: its kind, name, state, and whether it can be seen. */
export async function tabTo(page, times = 20, key = 'Tab') {
  const cdp = await page.context().newCDPSession(page); const out = [];
  for (let i = 0; i < times; i += 1) {
    await page.keyboard.press(key);
    const { result } = await cdp.send('Runtime.evaluate', { expression: '(() => { let e = document.activeElement; while (e?.shadowRoot?.activeElement) e = e.shadowRoot.activeElement; return e; })()' });
    if (!result.objectId) { out.push('(nothing)'); continue; }
    const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
    const { result: at } = await cdp.send('Runtime.callFunctionOn', { objectId: result.objectId, returnByValue: true, functionDeclaration: 'function () { const b = this.getBoundingClientRect(); const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return this === document.body ? "the page itself" : b.width < 2 || b.height < 2 ? "no size" : b.bottom < 0 || b.top > innerHeight ? "OFF THE SCREEN" : top && !this.contains(top) && !top.contains(this) ? "COVERED by " + top.tagName + "." + top.className : ""; }' });
    out.push(`${line1(nodes[0])}${at.value ? `  <- ${at.value}` : ''}`);
  }
  return out;
}
/** The browser's own Translate, switched on by somebody whose English is so-so: as Google Translate does it in Chrome, every piece of text is taken
 *  out and put back inside <font> tags, longer than it was, and so is every new piece. Words are not really translated: each is marked, so what
 *  was missed shows, and what breaks because its text was moved breaks here as it does there. await translated(page) after goto, once it has drawn.
 *  Fields, names of buttons read from attributes, and class="notranslate" or translate="no" are left alone, as there. */
export async function translated(page, { longer = 1.3 } = {}) {
  await page.evaluate((k) => {
    const marks = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' }; const other = (t) => t.replace(/[A-Za-z]+/g, (w) => w.replace(/[aeiou]/gi, (c) => marks[c]) + (w.length > 3 ? 'nez'.slice(0, Math.max(1, Math.round(w.length * (k - 1)))) : ''));
    document.documentElement.lang = 'es'; document.documentElement.classList.add('translated-ltr');
    const turn = (n) => { const p = n.parentElement; if (!p || !/[A-Za-z]/.test(n.data) || p.closest('script,style,textarea,noscript,[translate="no"],.notranslate,font.turned')) return; const f = document.createElement('font'), g = document.createElement('font'); f.className = 'turned'; f.style.verticalAlign = 'inherit'; g.style.verticalAlign = 'inherit'; g.textContent = other(n.data); f.append(g); n.replaceWith(f); };
    const all = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(turn); };
    all(document.body); new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') turn(m.target); else for (const n of m.addedNodes) { if (n.nodeType === 3) turn(n); else if (n.nodeType === 1 && !n.matches('font')) all(n); } } }).observe(document.body, { subtree: true, childList: true, characterData: true });
  }, longer);
}
