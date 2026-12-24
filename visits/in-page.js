// Runs inside the page: says what is on the first screen and where. Any driver can run it
// (this kit's look.mjs, a Playwright visit's page.evaluate, chrome-devtools-axi eval).
(() => {
  const W = innerWidth, H = innerHeight, out = { width: W, height: H, title: document.title, words: [], things: [] };
  const seen = (r) => r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < H && r.left < W;
  const cut = (r) => { const x = Math.max(0, r.left), y = Math.max(0, r.top); return { x: Math.round(x), y: Math.round(y), w: Math.round(Math.min(W, r.right) - x), h: Math.round(Math.min(H, r.bottom) - y) }; };
  const shown = (el) => el.checkVisibility ? el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : true;
  const onTop = (el, r) => { const b = cut(r), at = document.elementFromPoint(b.x + b.w / 2, b.y + b.h / 2); return !at || el === at || el.contains(at) || at.contains(el); };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement, text = n.data.replace(/\s+/g, ' ').trim();
    if (!text || !el || !shown(el) || /^(script|style|noscript|template|title)$/i.test(el.tagName)) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const style = getComputedStyle(el);
    for (const r of range.getClientRects()) if (seen(r) && onTop(el, r)) out.words.push({ ...cut(r), size: parseFloat(style.fontSize), colour: style.color });
  }
  const add = (kind, el, text, r = el.getBoundingClientRect()) => { if (seen(r) && shown(el) && onTop(el, r)) out.things.push({ kind, text: String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 140), ...cut(r) }); };
  const press = 'a[href],button,[role=button],summary,label[for],input[type=submit]';
  for (const el of document.querySelectorAll(press)) add('press', el, el.innerText?.trim() || el.getAttribute('aria-label') || el.title || el.value || '(no words)');
  for (const el of document.querySelectorAll('input:not([type=hidden]):not([type=file]):not([type=submit]),textarea,select')) {
    add('box', el, el.value || el.placeholder || el.getAttribute('aria-label') || '(empty box)');
    const r = el.getBoundingClientRect(); const c = getComputedStyle(el), px = parseFloat(c.fontSize), said = el.value || el.placeholder; if (said && seen(r)) { const b = cut(r); out.words.push({ x: b.x + Math.round(parseFloat(c.paddingLeft) || 0), y: b.y + Math.round(parseFloat(c.paddingTop) || 0), w: Math.min(b.w - 8, Math.round(said.length * px * 0.55)), h: Math.min(b.h, Math.round(px * 1.4)), size: px, colour: c.color }); }
  }
  for (const el of document.querySelectorAll('h1,h2,h3,h4,p,li,figcaption,blockquote,td,th,dt,dd')) if (!el.closest(press) && el.innerText?.trim()) add(/^h/i.test(el.tagName) ? 'heading' : 'words', el, el.innerText);
  for (const el of document.querySelectorAll('img,svg,canvas,video')) { const r = el.getBoundingClientRect(); if (r.width * r.height > 900) add('picture', el, el.getAttribute('alt') || el.getAttribute('aria-label') || ''); }
  return out;
})()
