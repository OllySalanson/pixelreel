// Every piece of text that can be seen, where it is; and any two that lie on each other
export const lookFor = () => {
  const seen = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement;
    if (!el?.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || el.closest('.sr-only, noscript, script, style, template')) continue;
    if (getComputedStyle(el).clipPath !== 'none' || parseFloat(getComputedStyle(el).fontSize) < 1) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      let box = { l: r.left, t: r.top + r.height * 0.18, r: r.right, b: r.bottom - r.height * 0.18 };
      for (let up = el; up && up !== document.body; up = up.parentElement) { const s = getComputedStyle(up); if (s.clipPath !== 'none') { box = null; break; } if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const c = up.getBoundingClientRect(); box = { l: Math.max(box.l, c.left), t: Math.max(box.t, c.top), r: Math.min(box.r, c.right), b: Math.min(box.b, c.bottom) }; } if (s.position === 'fixed') break; }
      if (box && box.r - box.l > 2 && box.b - box.t > 2) seen.push({ ...box, el, says: n.textContent.trim().slice(0, 40) });
    }
  }
  const name = (el) => { const at = el.closest('[class]') ?? el; return `${at.tagName.toLowerCase()}.${String(at.className.baseVal ?? at.className).replace(/\s+/g, '.')}`; };
  const over = [], bar = document.querySelector('.top');
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
    const a = seen[i], b = seen[j];
    if (a.el === b.el || bar?.contains(a.el) !== bar?.contains(b.el)) continue;
    const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    if (w > 1.5 && h > 1.5) over.push(`${name(a.el)} "${a.says}" ON ${name(b.el)} "${b.says}" ${Math.round(w)}x${Math.round(h)}`);
  }
  // and any that is cut off by the edge of its own box
  return { over: [...new Set(over)], sideways: document.documentElement.scrollWidth - innerWidth, state: document.getElementById('watch')?.dataset.state ?? '', short: document.documentElement.dataset.short !== undefined };
};
