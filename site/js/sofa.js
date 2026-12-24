// Who's asking? The picture on the prices page (plansHtml, service/member.mjs): a cat, somebody who cannot sleep and a four-year-old on one long
// sofa, whose three seats are the three prices, and Reelie behind it. How many reels a month each is for is how many questions they have: point at
// one, or come to its key, and out they all come, 3, 40 or 100 of them, true to the number, and pile up on everybody. All drawn in whole cells.

import { CAST as cast } from './sofa-cast.js';

const INK = '#1a1a24', SEATS = ['cat', 'adult', 'child'];
/** What is asked, in the order it falls. The list goes round where there are more than it holds. */
const ASKS = {
  cat: ['FOOD?', 'OUT?', 'IN?'],
  adult: ['LOCKED?', 'BINS?', 'WHO?', 'TAX?', 'EGGS?', 'WHEN?', 'DAVE?', 'MOLE?', 'DAMP?', '2009?', 'KEYS?', 'WHY?', 'MOTHS?', 'OVEN?', 'BONES?', 'SPACE?', 'MUM?', 'RENT?', 'OWLS?', 'THEN?', 'FEET?', 'CHEESE?', 'NOISE?', 'WI-FI?', 'BEES?', 'SOUP?', 'KNEES?', 'HOW?', 'SHARKS?', 'MILK?', 'ROOF?', 'DAVE??', 'TIME?', 'WASPS?', 'DREAMS?', 'TEETH?', 'GHOSTS?', 'LIFE?', 'BINS??', '3AM?'],
  child: ['WHY?', 'WHY?', 'BUT WHY?', 'WHY?', 'WHY?', 'HOW?', 'WHY?', 'WHY?', 'WORMS?', 'WHY?', 'WHY?', 'WHY?', 'MOON?', 'WHY?', 'WHY?', 'POO?', 'WHY?', 'WHY?', 'WHY?', 'BUT WHY?']
};
const MANY = { cat: 3, adult: 40, child: 100 };
const FONT = { A: '.#.,#.#,###,#.#,#.#', B: '##.,#.#,##.,#.#,##.', C: '.##,#..,#..,#..,.##', D: '##.,#.#,#.#,#.#,##.', E: '###,#..,##.,#..,###', F: '###,#..,##.,#..,#..', G: '.##,#..,#.#,#.#,.##', H: '#.#,#.#,###,#.#,#.#', I: '#,#,#,#,#', J: '..#,..#,..#,#.#,.#.', K: '#.#,#.#,##.,#.#,#.#', L: '#..,#..,#..,#..,###', M: '#...#,##.##,#.#.#,#...#,#...#', N: '#..#,##.#,#.##,#..#,#..#', O: '.#.,#.#,#.#,#.#,.#.', P: '##.,#.#,##.,#..,#..', R: '##.,#.#,##.,#.#,#.#', S: '.##,#..,.#.,..#,##.', T: '###,.#.,.#.,.#.,.#.', U: '#.#,#.#,#.#,#.#,###', V: '#.#,#.#,#.#,#.#,.#.', W: '#...#,#...#,#.#.#,##.##,#...#', X: '#.#,#.#,.#.,#.#,#.#', Y: '#.#,#.#,.#.,.#.,.#.', 0: '###,#.#,#.#,#.#,###', 2: '##.,..#,.#.,#..,###', 3: '##.,..#,.#.,..#,##.', 9: '###,#.#,###,..#,##.', '?': '##.,..#,.#.,...,.#.', '-': '...,...,###,...,...', ' ': '..,..,..,..,..' };
const glyphs = Object.fromEntries(Object.entries(FONT).map(([k, v]) => [k, v.split(',')]));
const wide = (text) => [...text].reduce((n, ch) => n + glyphs[ch][0].length + 1, -1);

const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** A block with its corners taken off by `r` cells, in steps, and its edge in ink. */
function block(g, x, y, w, h, c, { r = 2, edge = INK } = {}) {
  const row = (i) => { const d = Math.min(i, h - 1 - i); return d >= r ? 0 : Math.ceil(r - Math.sqrt(r * r - (r - d) * (r - d) + 0.01)) || (d === 0 && r > 1 ? 1 : 0); };
  for (let i = 0; i < h; i++) { const o = row(i); if (edge) rect(g, x + o - 1, y + i, w - 2 * o + 2, 1, edge); }
  if (edge) { rect(g, x + row(0), y - 1, w - 2 * row(0), 1, edge); rect(g, x + row(0), y + h, w - 2 * row(0), 1, edge); }
  for (let i = 0; i < h; i++) { const o = row(i); rect(g, x + o, y + i, w - 2 * o, 1, c); }
}
function letters(g, text, x, y, c, k = 1) {
  for (const ch of text) { const rows = glyphs[ch]; rows.forEach((r, j) => [...r].forEach((on, i) => { if (on === '#') rect(g, x + i * k, y + j * k, k, k, c); })); x += (rows[0].length + 1) * k; }
}
/** What somebody says, in a bubble `k` cells to a dot, whose tail points down at (tx, ty) from its bottom edge. Its middle is over `x`, its bottom at `y`. */
function bubble(g, text, x, y, k, tail = null) {
  const w = wide(text) * k + 4 * k + 2, h = 5 * k + 4 * k, left = Math.round(x - w / 2), top = y - h;
  block(g, left, top, w, h, '#fffdf4', { r: k + 1 });
  if (tail) { const [tx, side] = tail; for (let i = 0; i < 3 * k; i++) { const n = 3 * k - i; rect(g, tx + (side > 0 ? i : -i) - (side > 0 ? 1 : n), y + i, n + 1, 1, INK); rect(g, tx + (side > 0 ? i : -i) - (side > 0 ? 0 : n - 1), y + i - 1, Math.max(0, n - 1), 1, '#fffdf4'); } }
  rect(g, left + k, y - 1, w - 2 * k, 1, '#d9d3bd');
  letters(g, text, left + 2 * k + 1, top + 2 * k, INK, k);
}
const small = new Map();
/** A small one, for the pile, drawn once for each word. */
function chip(text) {
  if (small.has(text)) return small.get(text);
  const w = wide(text) + 6, h = 10, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
  block(g, 1, 1, w - 2, h - 2, '#fffdf4', { r: 2 }); rect(g, 2, h - 2, w - 4, 1, '#d9d3bd'); letters(g, text, 3, 2, INK);
  small.set(text, c); return c;
}

const VELVET = { deep: '#123c33', low: '#1a5245', base: '#24705c', mid: '#2e8a70', high: '#48ab8b', shine: '#7ccdae' };

/** The sofa: `seat` is the line people sit on, `floor` where its feet stand, `ends` its arms' width, `parts` the seats' edges. */
function sofa(g, W, { seat, floor, ends, parts, back }) {
  const v = VELVET, top = seat - back;
  // its shadow on the floor, and its feet
  rect(g, 4, floor, W - 8, 3, 'rgba(20,16,30,0.28)');
  for (const x of [ends / 2, W - ends / 2]) { block(g, x - 4, floor - 5, 8, 6, '#6b3f24', { r: 1 }); rect(g, x - 3, floor - 5, 2, 5, '#9a6238'); }
  // the back, a cushion behind each
  block(g, ends - 6, top + 3, W - 2 * ends + 12, back + 6, v.low, { r: 6 });
  parts.forEach(([a, b]) => {
    const x = a + 1, w = b - a - 2; block(g, x, top, w, back + 6, v.base, { r: 7 });
    rect(g, x + 7, top + 1, w - 14, 1, v.shine); rect(g, x + 5, top + 2, w - 10, 2, v.high); rect(g, x + 3, top + 4, w - 7, 3, v.mid); rect(g, x + 1, top + 7, 2, back - 10, v.mid);
    rect(g, x + w - 3, top + 7, 3, back - 4, v.low); rect(g, x + 2, seat - 5, w - 4, 5, v.low); rect(g, x + 2, seat - 2, w - 4, 2, v.deep);
    const n = Math.max(1, Math.round(w / 34)); for (let i = 0; i < n; i++) { const bx = Math.round(x + ((i + 0.5) * w) / n), by = Math.round(top + back * 0.42); rect(g, bx - 1, by - 1, 3, 3, v.deep); rect(g, bx - 1, by - 1, 2, 1, v.high); rect(g, bx - 1, by - 5, 1, 3, v.low); rect(g, bx + 1, by + 3, 1, 3, v.low); }
  });
}
/** The front of it: the seats, whose faces the prices are on, and its two arms, before everybody. */
function front(g, W, { seat, floor, ends, parts, lip }) {
  const v = VELVET, bottom = floor - 5;
  block(g, ends - 4, seat + 4, W - 2 * ends + 8, bottom - seat - 4, v.low, { r: 1 });
  parts.forEach(([a, b]) => {
    const x = a, w = b - a; block(g, x, seat, w, bottom - seat - 1, v.base, { r: 4 });
    rect(g, x + 4, seat, w - 8, 1, v.shine); rect(g, x + 2, seat + 1, w - 4, 2, v.high); rect(g, x + 1, seat + 3, w - 2, lip - 3, v.mid); rect(g, x + 1, seat + lip, w - 2, 1, v.deep); rect(g, x + 1, seat + lip + 1, w - 2, 1, v.mid);
    rect(g, x, seat + 5, 1, bottom - seat - 12, v.mid); rect(g, x + w - 2, seat + 5, 2, bottom - seat - 11, v.low); rect(g, x + 4, bottom - 4, w - 8, 2, v.low);
  });
  for (const [x, flip] of [[0, false], [W - ends, true]]) {
    const y = seat - 20, h = bottom - y; block(g, x + 1, y, ends - 2, h, v.base, { r: Math.min(9, Math.floor(ends / 2) - 1) });
    rect(g, x + 6, y + 1, ends - 12, 1, v.shine); rect(g, x + 4, y + 2, ends - 8, 2, v.high); rect(g, x + 3, y + 4, ends - 7, 2, v.mid); rect(g, x + 2, y + 8, 1, h - 14, v.mid); rect(g, x + ends - 4, y + 8, 2, h - 12, v.low);
    if (ends >= 14) { const cx = x + ends / 2 - 0.5, cy = y + 11; for (const [r, col] of [[6, v.deep], [5, v.mid], [3, v.deep], [2, v.base]]) for (let j = -r; j <= r; j++) { const o = Math.floor(Math.sqrt((r + 0.4) ** 2 - j * j)); rect(g, cx - o, cy + j, 2 * o + 1, 1, col); } rect(g, cx - 4, cy - 3, 2, 1, v.shine); }
  }
}

/** Wakes the picture in `room` (.sofa), sized to it, once the sheet with everybody on it is here (site/art/sofa.png). */
export async function startSofa(room, { still = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const art = Object.assign(new Image(), { src: '/site/art/sofa.png' });
  await art.decode();
  const c = room.querySelector('canvas'), g = c.getContext('2d'), seats = () => SEATS.map((who) => [...room.querySelectorAll(`[data-seat="${who}"]`)].find((el) => el.offsetWidth)).filter(Boolean), all = [...room.querySelectorAll('[data-seat]')];
  let L = null, look = null, asking = null, pile = [], began = 0, going = 0, blink = 0, frame = 0, lastDraw = '';

  const measure = () => {
    const box = room.getBoundingClientRect(), u = parseFloat(getComputedStyle(room).getPropertyValue('--cell')) || 4, W = Math.ceil(box.width / u), H = Math.ceil(box.height / u), at = (el) => { const b = el.getBoundingClientRect(); return { x: (b.left - box.left) / u, y: (b.top - box.top) / u, r: (b.right - box.left) / u, b: (b.bottom - box.top) / u }; };
    // the seats are the list's own three columns, whoever is in them: somebody paying for the biggest has the other two empty
    const row = at(room.querySelector('.seats')), wide = (row.r - row.x) / 3, there = seats().map(at), seat = Math.round(row.y), low = Math.round(there.length ? row.b : seat + 40), ends = Math.max(7, Math.round(row.x) - 1);
    c.width = W; c.height = H; c.style.width = `${W * u}px`; c.style.height = `${H * u}px`; g.imageSmoothingEnabled = false;
    L = { u, W, H, seat, floor: low + 7, ends, said: u === 2 ? [['FOOD?', 'cat', -8, -53, 2, 2, 1], ['BINS?', 'adult', 0, -84, 2, 4, -1], ['WHY?', 'child', -8, -107, 3, 6, 1]] : [['FOOD?', 'cat', -4, -53, 1, 2, 1], ['BINS?', 'adult', -46, -53, 2, 12, 1], ['WHY?', 'child', -58, -71, 3, 20, 1]], lip: u === 2 ? 7 : 8, back: u === 2 ? 54 : 56, parts: SEATS.map((_, i) => [Math.round(row.x + i * wide), Math.round(row.x + (i + 1) * wide)]), mid: Object.fromEntries(SEATS.map((who, i) => [who, Math.round(row.x + (i + 0.5) * wide)])) };
  };

  /** Where each of the pile comes to rest: in the lowest gap there is, nearest to where it was thrown. The heap stops at the child's chin, however many it is and however narrow the sofa: they lie closer. */
  const heap = (name) => {
    const { W, ends, seat, mid } = L, from = ends - 3, to = W - ends + 3, high = new Array(W).fill(0), list = ASKS[name], chips = Array.from({ length: MANY[name] }, (_, i) => chip(list[i % list.length]));
    let seed = 7; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const rows = chips.reduce((n, im) => n + im.width, 0) / (to - from), deep = Math.max(4, Math.min(9, Math.floor(62 / Math.max(1, rows))));
    return chips.map((im, i) => {
      const w = im.width - 1, near = mid[name] - w / 2 + (chance() - 0.5) * (i < 9 ? 50 : 2 * W); let best = null;
      for (let x = from; x <= to - w; x++) { let y = 0; for (let k = x; k < x + w; k++) if (high[k] > y) y = high[k]; const cost = y * 6 + Math.min(40, Math.abs(x - near) / 6); if (!best || cost < best.cost) best = { x, y, cost }; }
      for (let k = best.x; k < best.x + w; k++) high[k] = best.y + deep;
      return { im, x: best.x, y: seat + 2 - best.y - 10 + (chance() < 0.4 ? 1 : 0), wait: name === 'child' ? i * 22 : name === 'adult' ? i * 45 : i * 700, spin: chance() };
    });
  };

  const who = (name, x, feet, pose, eyes) => { const s = cast[name], f = s.poses[pose] ?? 0; g.drawImage(art, s.x + ((eyes[1] + 1) * 3 + eyes[0] + 1) * s.w, s.y + f * s.h, s.w, s.h, Math.round(x - s.w / 2), feet - s.h, s.w, s.h); };
  const eyesOf = (x, y) => { if (!look) return [0, 0]; const dx = look.x - x, dy = look.y - y; return [dx > 14 ? 1 : dx < -14 ? -1 : 0, dy > 14 ? 1 : dy < -22 ? -1 : 0]; };

  const paint = (now) => {
    const { W, H, seat, mid, floor, ends } = L, t = now - began, busy = asking && !going; g.clearRect(0, 0, W, H);
    rect(g, 0, floor - 4, W, H - floor + 4, 'rgba(20,16,30,0.10)'); rect(g, 0, floor - 5, W, 1, 'rgba(20,16,30,0.35)');
    sofa(g, W, L);
    const speaks = (name) => (busy && asking === name && (still || Math.floor(t / 110) % 2 === 0));
    // Reelie, up on his toes behind it, where there is a gap
    const rx = L.u === 2 ? Math.round((mid.cat + mid.adult) / 2) - 1 : Math.round((mid.adult + mid.child) / 2) - 6, top = seat - L.back; who('reelie', rx, top + (L.u === 2 ? 9 : 13), asking === 'child' && t > 900 && !going ? 'oh' : 'rest', eyesOf(rx, top - 6));
    g.save(); g.beginPath(); g.rect(0, top + 2, W, 14); g.clip(); sofaTop(top); g.restore();
    who('cat', mid.cat, seat + 3, speaks('cat') ? 'ask' : asking === 'cat' && t > 2200 ? 'sleep' : 'rest', eyesOf(mid.cat, seat - 32));
    who('adult', mid.adult, seat + 4, speaks('adult') ? 'ask' : asking === 'child' && !going && t > 300 ? 'shut' : 'rest', eyesOf(mid.adult, seat - 52));
    who('child', mid.child, seat + 3, speaks('child') ? 'jump' : asking === 'child' && !going ? 'ask' : 'rest', eyesOf(mid.child, seat - 68));
    // what each of them wants to know, until one has the floor
    if (!asking) for (const [text, name, x, y, k, tail, lean] of L.said) bubble(g, text, mid[name] + x, seat + y, k, [mid[name] + x + tail, lean]);
    let moving = false;
    for (const p of pile) {
      let y = p.y, x = p.x;
      if (going) { const gone = (now - going) / 420, turn = 1 - pile.indexOf(p) / pile.length; if (gone > turn) continue; moving = true; }
      else if (!still) { const a = (t - p.wait) / 520; if (a < 0) { moving = true; continue; } if (a < 1) { moving = true; const mx = mid[asking], my = seat - cast[asking].h * 0.62; x = Math.round(mx + (p.x + p.im.width / 2 - mx) * a - p.im.width / 2); y = Math.round(my + (p.y - my) * a - Math.sin(Math.PI * a) * 34 * (0.6 + p.spin * 0.7)); } }
      g.drawImage(p.im, x, y);
    }
    front(g, W, L);
    if (going && !moving) { going = 0; pile = []; asking = null; again(); }
    return moving || (busy && t < 2600);
  };
  /** The top edge of the back again, over whoever stands behind it. */
  const sofaTop = () => { const keep = L.floor; L.floor = L.H + 40; sofa(g, L.W, L); L.floor = keep; };

  const step = (now) => { frame = 0; if (!L) return; if (paint(now)) again(); };
  const again = () => { frame ||= requestAnimationFrame(step); };

  const ask = (name) => { if (asking === name && !going) return; asking = name; going = 0; pile = heap(name); began = performance.now(); again(); };
  const hush = () => { if (!asking || going) return; if (still) { asking = null; pile = []; } else going = performance.now(); again(); };
  const over = (e) => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / L.u, y = (e.clientY - b.top) / L.u; look = { x, y }; if (y < L.seat - 104 || y > L.floor || x < 0 || x > L.W) return null; return SEATS.find((s, i) => L.parts[i] && x < L.parts[i][1]) ?? 'child'; };

  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const on = over(e); if (on) ask(on); else hush(); again(); }, { passive: true });
  room.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || e.target.closest('a, button')) return; const on = over(e); if (on && on !== asking) ask(on); else hush(); again(); });
  for (const el of all) { el.addEventListener('focusin', () => ask(el.dataset.seat)); el.addEventListener('focusout', hush); }
  new ResizeObserver(() => { measure(); if (asking) pile = heap(asking); again(); }).observe(room);
  measure(); again();
  room.dataset.drawn = '';
  return { ask, hush };
}
