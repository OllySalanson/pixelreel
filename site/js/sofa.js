// Who's asking? The picture on the prices page (plansHtml, service/member.mjs): a cat, somebody who cannot sleep and a four-year-old on one long
// sofa, whose three seats are the three prices, and Reelie behind it. How many reels a month each is for is how many questions they have: point at
// one, tap them, or come to their key, and out they all come, as many as the price is for, and pile up on everybody, where each turns over into a
// real reel, playing (films.js). Press one and it plays big. Whoever's price is not for them, or not for sale, is asleep. All but the reels is drawn in
// whole cells, on one canvas over another: the sofa and everybody on it; the pile; what is in the air; and the front of the sofa, where the words are.

import { calm, onComfortChange } from './calm.js';
import { FILM, momentOf, paintFilm, SHAPE, startFilms } from './films.js';
import { CAST as cast } from './sofa-cast.js';

const INK = '#1a1a24', PAPER = '#fffdf4', SEATS = ['cat', 'adult', 'child', 'reelie'];
/** What is asked, in the order it falls. The list goes round where there are more than it holds. */
const ASKS = {
  cat: ['Food?', 'Out?', 'In?'],
  adult: ['Locked?', 'Bins?', 'Who?', 'Tax?', 'Eggs?', 'When?', 'Dave?', 'Mole?', 'Damp?', '2009?', 'Keys?', 'Why?', 'Moths?', 'Oven?', 'Bones?', 'Space?', 'Mum?', 'Rent?', 'Owls?', 'Then?', 'Feet?', 'Cheese?', 'Noise?', 'Wi-Fi?', 'Bees?', 'Soup?', 'Knees?', 'How?', 'Sharks?', 'Milk?', 'Roof?', 'Dave??', 'Time?', 'Wasps?', 'Dreams?', 'Teeth?', 'Ghosts?', 'Life?', 'Bins??', '3am?'],
  child: ['Me first!', 'Why?', 'But why?', 'Why?', 'Why?', 'How?', 'Why?', 'Why?', 'Worms?', 'Why?', 'Why?', 'Why?', 'Moon?', 'Why?', 'Why?', 'Poo?', 'Why?', 'Why?', 'Why?', 'But why?'],
  reelie: ['Why?', 'How?', 'Who?', 'When?']
};
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/** A block with its corners taken off by `r` cells, in steps, and its edge in ink. */
function block(g, x, y, w, h, c, { r = 2, edge = INK } = {}) {
  const row = (i) => { const d = Math.min(i, h - 1 - i); return d >= r ? 0 : Math.ceil(r - Math.sqrt(r * r - (r - d) * (r - d) + 0.01)) || (d === 0 && r > 1 ? 1 : 0); };
  for (let i = 0; i < h; i++) { const o = row(i); if (edge) rect(g, x + o - 1, y + i, w - 2 * o + 2, 1, edge); }
  if (edge) { rect(g, x + row(0), y - 1, w - 2 * row(0), 1, edge); rect(g, x + row(0), y + h, w - 2 * row(0), 1, edge); }
  for (let i = 0; i < h; i++) { const o = row(i); rect(g, x + o, y + i, w - 2 * o, 1, c); }
}
const LETTERS = 'Lexend, Verdana, sans-serif';
/** How wide and high a bubble is, in cells, whose words are `size` cells high. */
const roomFor = (g, text, size) => { g.font = `700 ${size}px ${LETTERS}`; return { w: Math.ceil(g.measureText(text).width) + 2 * Math.round(size * 0.55) + 2, h: Math.round(size * 1.45) + 2 }; };
/** What somebody says, in words `size` cells high: its middle over `x`, its bottom at `y`, and, with a `tail`, that points down from `tail[0]`, to the right (1) or the left (-1). */
function bubble(g, text, x, y, size, tail = null) {
  const { w, h } = roomFor(g, text, size), left = Math.round(x - w / 2), top = y - h;
  let k = Math.max(1, Math.round(size / 6));
  block(g, left, top, w, h, PAPER, { r: k + 1 });
  if (tail) { const [tx, side, long = k] = tail; k = long; for (let i = 0; i < 3 * k; i++) { const n = 3 * k - i; rect(g, tx + (side > 0 ? i : -i) - (side > 0 ? 1 : n), y + i, n + 1, 1, INK); rect(g, tx + (side > 0 ? i : -i) - (side > 0 ? 0 : n - 1), y + i - 1, Math.max(0, n - 1), 1, PAPER); } }
  rect(g, left + k, y - 1, w - 2 * k, 1, '#d9d3bd');
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(text, left + w / 2, top + h / 2 + size * 0.34);
}
const thrown = new Map();
/** A question as it is thrown, drawn once for each `text`, `s` of the screen's dots to a cell: { im, w, h }, in cells. */
function chip(text, size, s) {
  const key = `${text} ${size} ${s}`;
  if (!thrown.has(key)) {
    const im = document.createElement('canvas'), g = im.getContext('2d'), { w, h } = roomFor(g, text, size);
    im.width = Math.ceil((w + 2) * s); im.height = Math.ceil((h + 2) * s); g.setTransform(s, 0, 0, s, 0, 0); bubble(g, text, w / 2 + 1, h + 1, size);
    thrown.set(key, { im, w: w + 2, h: h + 2 });
  }
  return thrown.get(key);
}
/** A z, out of somebody asleep. */
const zed = (g, x, y, k) => { for (const [i, j, n] of [[0, 0, 4], [2, 1, 2], [1, 2, 2], [0, 3, 2], [0, 4, 4]]) rect(g, x + i * k, y + j * k, n * k, k, PAPER); };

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
function front(g, W, { seat, floor, ends, parts, lip, seams }) {
  const v = VELVET, bottom = floor - 5;
  block(g, ends - 4, seat + 4, W - 2 * ends + 8, bottom - seat - 4, v.low, { r: 1 });
  parts.forEach(([a, b]) => {
    const x = a, w = b - a; block(g, x, seat, w, bottom - seat - 1, v.base, { r: 4 });
    rect(g, x + 4, seat, w - 8, 1, v.shine); rect(g, x + 2, seat + 1, w - 4, 2, v.high); rect(g, x + 1, seat + 3, w - 2, lip - 3, v.mid); rect(g, x + 1, seat + lip, w - 2, 1, v.deep); rect(g, x + 1, seat + lip + 1, w - 2, 1, v.mid);
    rect(g, x, seat + 5, 1, bottom - seat - 12, v.mid); rect(g, x + w - 2, seat + 5, 2, bottom - seat - 11, v.low); rect(g, x + 4, bottom - 4, w - 8, 2, v.low);
  });
  for (const y of seams) { rect(g, ends - 3, y, W - 2 * ends + 6, 1, v.deep); rect(g, ends - 3, y + 1, W - 2 * ends + 6, 1, v.high); rect(g, ends - 3, y + 2, W - 2 * ends + 6, 1, v.mid); }
  for (const x of [0, W - ends]) {
    const y = seat - 20, h = bottom - y; block(g, x + 1, y, ends - 2, h, v.base, { r: Math.min(9, Math.floor(ends / 2) - 1) });
    rect(g, x + 6, y + 1, ends - 12, 1, v.shine); rect(g, x + 4, y + 2, ends - 8, 2, v.high); rect(g, x + 3, y + 4, ends - 7, 2, v.mid); rect(g, x + 2, y + 8, 1, h - 14, v.mid); rect(g, x + ends - 4, y + 8, 2, h - 12, v.low);
    if (ends >= 14) { const cx = x + ends / 2 - 0.5, cy = y + 11; for (const [r, col] of [[6, v.deep], [5, v.mid], [3, v.deep], [2, v.base]]) for (let j = -r; j <= r; j++) { const o = Math.floor(Math.sqrt((r + 0.4) ** 2 - j * j)); rect(g, cx - o, cy + j, 2 * o + 1, 1, col); } rect(g, cx - 4, cy - 3, 2, 1, v.shine); }
  }
}

/** Reelie's light, as strong as `lit`, from his lens at (`x`, `y`) to the screen (`to`, in cells): across the room to its near side, or, where it is over him, up to its foot. */
function beam(g, x, y, to, lit) {
  const over = y > to.b, from = Math.round(over ? y : x), end = Math.round(over ? to.b : to.r);
  g.fillStyle = `rgba(255,248,205,${lit})`;
  for (let at = from; at >= end; at--) {
    const f = (from - at) / Math.max(1, from - end), a = Math.round((over ? x - 4 : y - 3) * (1 - f) + (over ? to.x : to.y) * f), b = Math.round((over ? x + 4 : y + 3) * (1 - f) + (over ? to.r : to.b) * f);
    if (over) g.fillRect(a, at, b - a, 1); else g.fillRect(at, a, 1, b - a);
  }
}

/** Whether somebody at `x` stands under what is said in `box`, clear of its corners: on a laptop it is by the big words, far to his left, and its tail lay by itself on his head (25 Dec 2026). */
export const standsUnder = (box, x) => x - 6 >= box.x && x + 6 <= box.r;

/** From what Reelie says, which is the page's own words (their box ends at `from`), down to his head at `to`. */
function tail(g, x, from, to) {
  const top = Math.floor(from) - 2, h = Math.max(4, Math.round(to) - top);
  for (let i = 0; i < h; i++) { const n = Math.max(1, Math.round(7 * (1 - i / h))), at = x + Math.round((i / h) * 3) - 3; rect(g, at - 1, top + i, n + 2, 1, INK); if (n > 1) rect(g, at, top + i, n, 1, PAPER); }
}

/** How long, in ms, a question is in the air, lies there, and takes to turn over; how long after the one before it the next is thrown, at most; and how long all of them take. */
const FLIES = 520, LIES = 170, TURNS = 280, NEXT = 700, ALL = 2100;
/** Where each of them is cut in two to breathe: what is over it goes up a cell. */
const CHEST = { cat: 0.62, adult: 0.6, child: 0.6, reelie: 0.7 };
/** Who asks for what is on the screen over them, in turn: which of the reels it is (the first three, films.js), and what they say. */
const TURN = { child: [0, 'Why?'], cat: [1, 'Food?'], adult: [2, '3am?'] };
/** How long, in ms, a reel stays on the screen: as long as it plays, and as long again as its question takes to read. */
const STAYS = 7600;
/** Nobody knew that there was anything to touch. So once round, with nobody touching it, each of them has all that their price is for come out: so long after their reel began, and for so long. */
const SHOWS = 4700, LASTS = 6400;

/**
 * How big the reels of a pile are, in cells, and how many go beside each other: as big as they can be with `many` of them on a sofa `across` wide and the
 * pile no higher than `high`. Every other row is one fewer, half a reel along, as anything stacked is.
 */
export function pileOf(many, across, high) {
  for (let beside = 3; ; beside++) {
    const w = Math.floor(across / beside), h = Math.round((w - 1) / SHAPE) + 1;
    let rows = 0;
    for (let left = many; left > 0; rows++) left -= rows % 2 ? beside - 1 : beside;
    if (rows * h <= high || w < 9) return { beside, w, h, rows };
  }
}

/** Where `many` of them come to rest, the first first: [{ row, x }], `x` in reels from the left. Each on two others or the seat, as near `middle` as may be, and the higher the steeper. */
export function restOf(many, { beside, rows }, middle, steep) {
  const full = Array.from({ length: rows + 3 }, () => new Set()), rests = [], out = [];
  for (let row = 0; row < full.length; row++) for (let at = 0; at < (row % 2 ? beside - 1 : beside); at++) rests.push({ row, at, x: at + (row % 2 ? 0.5 : 0) });
  const held = ({ row, at }) => !row || (row % 2 ? [at, at + 1] : [at - 1, at].filter((k) => k >= 0 && k < beside - 1)).every((k) => full[row - 1].has(k));
  while (out.length < many) {
    let best = null;
    for (const one of rests) if (!full[one.row].has(one.at) && held(one)) { const far = Math.abs(one.x + 0.5 - middle) + one.row * steep + (one.row >= rows ? 1000 : 0); if (!best || far < best.far) best = { ...one, far }; }
    if (!best) break;
    full[best.row].add(best.at); out.push(best);
  }
  return out;
}

/** Wakes the picture in `room` (.sofa), sized to it, once the sheet with everybody on it is here (site/art/sofa.png). */
export async function startSofa(room) {
  const art = Object.assign(new Image(), { src: '/site/art/sofa.png' });
  await art.decode();
  const list = room.querySelector('.seats'), says = room.querySelector('[role="status"]'), pick = room.parentElement;
  const canvas = () => Object.assign(document.createElement('canvas'), { ariaHidden: 'true' });
  const people = room.querySelector('canvas'), heap = canvas(), air = canvas(), near = canvas(), back = canvas(), scratch = Object.assign(canvas(), { width: FILM.wide * 5, height: FILM.high * 5 });
  people.after(heap, air, near);
  const [g, hg, ag, ng, bg] = [people, heap, air, near, back].map((one) => one.getContext('2d'));
  const screen = room.querySelector('.sofa-screen'), shows = screen.querySelector('canvas'), asks = screen.querySelector('figcaption');
  let L = null, look = null, asking = null, pile = [], began = 0, going = 0, over = null, big = null, seen = true, said = [], frame = 0, timer = 0, drawn = '', finger = false, moved = -1e6, byItself = false, words = '';
  const shown = new Set();
  let on = { film: null, began: 0, moment: -1 }, turn = 'child', turning = false;   // what is on the screen, and whose turn it is
  const blinks = {};
  const { films, load } = startFilms(() => again());

  const seatOf = (name) => [...list.querySelectorAll(`[data-seat="${name}"]`)].find((el) => el.offsetWidth);
  const measure = () => {
    const box = room.getBoundingClientRect(), style = getComputedStyle(room), u = parseFloat(style.getPropertyValue('--cell')) || 4, W = Math.ceil(box.width / u), H = Math.ceil(box.height / u), sharp = Math.min(3, devicePixelRatio || 1);
    const at = (el) => { const b = el.getBoundingClientRect(); return { x: (b.left - box.left) / u, y: (b.top - box.top) / u, r: (b.right - box.left) / u, b: (b.bottom - box.top) / u }; };
    // the seats are the list's own columns, whoever is in them: somebody paying for the biggest has the others empty. One over another, they are one seat
    const row = at(list), many = Number(room.dataset.seats) || 3, there = SEATS.slice(0, many), wide = (row.r - row.x) / many, stacked = getComputedStyle(list).display === 'block', edge = (i) => Math.round(row.x + i * wide);
    const seat = Math.round(row.y), floor = Math.round(row.b) + 7, ends = Math.max(6, Math.round(row.x) - 1), thin = W < 250, late = pick.hasAttribute('data-late');
    for (const one of [people, near, back]) { one.width = W; one.height = H; one.style.width = `${W * u}px`; one.style.height = `${H * u}px`; one.style.imageRendering = 'pixelated'; }
    for (const one of [heap, air]) { one.width = Math.round(W * u * sharp); one.height = Math.round((seat + 2) * u * sharp); one.style.width = `${W * u}px`; one.style.height = `${(seat + 2) * u}px`; }
    L = {
      u, W, H, seat, floor, ends, thin, late, there, lit: Number(getComputedStyle(room).getPropertyValue('--lit')) || 1, s: u * sharp, lip: thin ? 7 : 8, back: thin ? 54 : 56, parts: there.map((_, i) => [edge(i), edge(i + 1)]),
      seams: stacked ? [...list.children].filter((el) => el.offsetWidth).slice(1).map((el) => Math.round(at(el).y)) : [], mid: Object.fromEntries(there.map((who, i) => [who, Math.round(row.x + (i + 0.5) * wide)])),
      up: Object.fromEntries(there.map((who) => [who, late ? pick.dataset.mine === who : Boolean(seatOf(who))])), says: says.textContent ? at(says) : null, screen: screen.offsetWidth ? at(screen) : null
    };
    if (!L.up[turn]) turn = there.find((who) => TURN[who] && L.up[who]) ?? turn;
    const low = stacked ? [[edge(0), edge(many)]] : L.parts;
    bg.clearRect(0, 0, W, H); rect(bg, 0, floor - 8, W, 3, 'rgba(255,253,244,0.35)'); rect(bg, 0, floor - 5, W, 1, 'rgba(20,16,30,0.45)'); rect(bg, 0, floor - 4, W, H - floor + 4, 'rgba(60,24,30,0.32)');
    for (let y = floor + 2, k = 0; y < H; y += 6, k++) { rect(bg, 0, y, W, 1, 'rgba(40,14,24,0.22)'); for (let x = (k * 37) % 60; x < W; x += 60) rect(bg, x, y - 6, 1, 6, 'rgba(40,14,24,0.22)'); }
    sofa(bg, W, L);
    ng.clearRect(0, 0, W, H); front(ng, W, { ...L, parts: low });
    drawn = words = '';
  };

  const howMany = (name) => Number(seatOf(name)?.querySelector('b')?.textContent) || 0;
  /** All that `name` asks, and where each comes to rest: as big as they can be, the fewer the bigger, and no higher than the four-year-old's chin. */
  const pileFor = (name) => {
    const { W, ends, seat, mid, thin } = L, from = ends - 2, across = W - 2 * from, many = howMany(name), most = pileOf(100, across, thin ? 84 : 64);
    const w = many > 60 ? 0 : Math.round(most.w * (many > 12 ? 1.25 : 2.1)), how = w ? { beside: Math.floor(across / w), w, h: Math.round((w - 1) / SHAPE) + 1, rows: 9 } : pileOf(many, across, thin ? 84 : 64);
    const left = from + (across - how.beside * how.w) / 2, asked = ASKS[name];
    let seed = 7; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    return restOf(many, how, (mid[name] - left) / how.w, many > 60 ? 1.1 : many > 12 ? 1.5 : 0.9).map(({ row, x }, i) => ({ film: films[i % films.length], im: chip(asked[i % asked.length], thin ? 8 : 6, L.s), x: Math.round(left + x * how.w), y: seat - (row + 1) * how.h, w: how.w, h: how.h, wait: i * Math.min(NEXT, ALL / many), spin: chance(), holds: i % 3 ? 8400 : 1400, turned: 0, moment: -1 }));
  };

  const who = (name, x, feet, pose, eyes, breath = 0) => {
    const o = cast[name], row = o.poses[pose] ?? o.poses.rest ?? 0, sx = o.x + ((eyes[1] + 1) * 3 + eyes[0] + 1) * o.w, sy = o.y + row * o.h, left = Math.round(x - o.w / 2), top = Math.round(feet - o.h), cut = Math.round(o.h * CHEST[name]);
    if (!breath) { g.drawImage(art, sx, sy, o.w, o.h, left, top, o.w, o.h); return; }
    g.drawImage(art, sx, sy, o.w, cut, left, top - 1, o.w, cut); g.drawImage(art, sx, sy + cut - 1, o.w, o.h - cut + 1, left, top + cut - 1, o.w, o.h - cut + 1);
  };
  const eyesOf = (x, y) => { if (!look || calm()) return [0, 0]; const dx = look.x - x, dy = look.y - y; return [dx > 14 ? 1 : dx < -14 ? -1 : 0, dy > 14 ? 1 : dy < -22 ? -1 : 0]; };
  /** Where somebody on the sofa looks: at whatever has just moved, and else at the screen, as anybody does. */
  const watches = (x, y, now) => { if (now - moved < 2600 || !L.screen) return eyesOf(x, y); const dx = (L.screen.x + L.screen.r) / 2 - x, dy = (L.screen.y + L.screen.b) / 2 - y; return [dx > 20 ? 1 : dx < -20 ? -1 : 0, dy < -20 ? -1 : 0]; };
  /** Whether `name`'s eyes are shut for a moment, as everybody's are every few seconds. */
  const blinking = (name, now) => { if (now > (blinks[name] ?? 0) + 150) blinks[name] = now + 1800 + Math.random() * 4200; return now >= blinks[name]; };

  /** Everybody, as they are at `now`: drawn again only where something of it is not as it was. */
  const paint = (now) => {
    const { W, seat, mid, thin, there, up } = L, still = calm(), t = now - began, busy = Boolean(asking) && !going, top = seat - L.back;
    const landed = busy ? pile.filter((p) => still || t > p.wait + FLIES).length / pile.length : 0, high = busy ? seat - Math.min(...pile.filter((p) => Math.abs(p.x + p.w / 2 - mid[asking]) < p.w).map((p) => p.y), seat) : 0;
    // whoever is under the pile climbs as it grows, so that nobody is lost in it
    const climbs = (over, most) => Math.round(landed * Math.max(0, Math.min(most, high - over)));
    const reelie = { x: thin ? mid.cat - 2 : Math.round((mid.adult + (mid.child ?? W - L.ends)) / 2) - 5, feet: top + (thin ? 11 : 8) - climbs(L.back - 4, 40) };
    const speaks = (name) => busy && asking === name && (still || t < pile.at(-1).wait + FLIES);
    const people = there.map((name) => {
      const x = mid[name], o = cast[name], asks = !busy && L.screen && name === turn, breath = still ? 0 : Number(Math.floor(now / 1500 + there.indexOf(name) * 0.37) % 2 === 0);
      if (name === 'reelie') return [name, x, seat + 2, 'rest', eyesOf(x, seat - 20), 0];
      if (!up[name]) return [name, x, seat + 3, name === 'cat' && look && !still && Math.abs(look.x - x) < 30 && Math.abs(look.y - seat + 20) < 40 ? 'peek' : 'sleep', name === 'cat' ? eyesOf(x, seat - 32) : [0, 0], breath];
      const lift = name === 'child' && asking === 'child' ? climbs(52, thin ? 24 : 5) : name === 'adult' ? climbs(56, 30) : 0, eyes = watches(x, seat - o.h * 0.68, now), shut = !still && blinking(name, now);
      const pose = speaks(name) ? (name === 'child' ? 'jump' : Math.floor(t / 110) % 2 && !still ? 'rest' : 'ask') : busy && asking === 'cat' && name === 'cat' && t > ALL + 700 ? 'sleep' : busy && asking === 'child' && name === 'adult' && t > 300 ? 'shut' : busy && asking === 'child' && name === 'child' ? 'ask' : asks && (still || now - on.began < 1500 && Math.floor(now / 160) % 3) ? 'ask' : shut && o.poses.blink !== undefined ? 'blink' : 'rest';
      return [name, x, seat + (name === 'adult' ? 4 : 3) - lift - (speaks(name) && name === 'child' && !still ? Math.floor(t / 130) % 2 * 3 : 0), pose, eyes, pose === 'jump' ? 0 : breath];
    });
    const eyes = eyesOf(reelie.x, reelie.feet - 18), mouth = busy && asking === 'child' && t > 900 ? 'oh' : 'rest', zs = still ? 1 : Math.floor(now / 700) % 3, light = L.screen && on.film ? (turning ? 0.2 : still || Math.floor(now / 330) % 2 ? 0.74 : 0.68) : 0;   // it dips once as the picture changes
    // whoever asked for what is on the screen says so, in a word
    const [x, y, size, off, lean, long] = (thin ? { child: [mid.child - 4, -97, 10, 6, 1], adult: [mid.adult - 34, -57, 7, 6, 1, 2], cat: [mid.cat + 28, -50, 7, -9, -1, 2] } : { child: [mid.child - 5, -93, 6, 5, 1], adult: [mid.adult - 44, -44, 6, 7, 1], cat: [mid.cat + 40, -34, 6, -8, -1] })[turn];
    const says = Math.min(turn === 'child' && L.screen ? Math.max(x, L.screen.r + Math.round(size * 2.2) + 2) : x, W - 13);   // the four-year-old's beside the screen, never behind it
    said = busy || !L.screen || !up[turn] || (turn === 'child' && says < L.screen.r + size * 2) ? [] : [[TURN[turn][1], says, Math.max(size * 2 + 3, seat + y), size, [says + off, lean, long]], ...(thin && turn === 'child' ? [['Hello!', reelie.x + 29, reelie.feet - 12, 7, [reelie.x + 18, -1]]] : [])];
    const now_ = JSON.stringify([people, reelie, eyes, mouth, zs, light]);
    if (now_ === drawn) return;
    drawn = now_;
    g.clearRect(0, 0, W, L.H); g.drawImage(back, 0, 0);
    if (light) beam(g, reelie.x - (thin ? 0 : 9), reelie.feet - (thin ? 27 : 17), L.screen, light * L.lit);
    if (!there.includes('reelie')) { who('reelie', reelie.x, reelie.feet, mouth, eyes); g.drawImage(back, 0, top + 2, W, 40, 0, top + 2, W, 40); }
    if (L.says && standsUnder(L.says, reelie.x)) tail(g, reelie.x, L.says.b, reelie.feet - 30);
    for (const one of people) { who(...one); if (one[3] === 'sleep' && !up[one[0]]) for (let i = 0; i <= zs; i++) zed(g, one[1] + (one[0] === 'cat' ? 8 : 20) + i * 7, one[2] - (one[0] === 'adult' ? 74 : one[0] === 'cat' ? 34 : 48) - i * 9, i > 1 ? 2 : 1); }
  };

  /** One reel of the pile where it lies, at the moment of it that it is at: drawn by itself, over what it was. */
  const lay = (p, moment) => {
    const { s } = L, x = Math.round(p.x * s), y = Math.round(p.y * s), w = Math.round((p.x + p.w) * s) - x, h = Math.round((p.y + p.h) * s) - y, edge = Math.max(1, Math.round(s / 2));
    hg.fillStyle = INK; hg.fillRect(x, y, w, h);
    if (p === over) { hg.fillStyle = '#ffcf4a'; hg.fillRect(x, y, w, h); }
    paintFilm(hg, p.film, { x: x + edge, y: y + edge, w: w - 2 * edge, h: h - 2 * edge }, moment, { scratch });
    p.moment = moment; p.gold = p === over;
  };
  /** The pile at `now`: whether any of it is still on its way. */
  const paintPile = (now) => {
    const { s, seat, mid } = L, still = calm(), t = now - began, at = asking ? '' : JSON.stringify(said);
    if (at && at === words) return false;
    words = at;
    ag.setTransform(1, 0, 0, 1, 0, 0); ag.clearRect(0, 0, air.width, air.height); ag.setTransform(s, 0, 0, s, 0, 0); ag.imageSmoothingEnabled = false;
    if (!asking) { for (const one of said) bubble(ag, ...one); return false; }
    if (going) {
      const left = Math.ceil(pile.length * (1 - (now - going) / 420));
      for (const p of pile.splice(Math.max(0, left))) hg.clearRect(Math.floor(p.x * s) - 1, Math.floor(p.y * s) - 1, Math.ceil(p.w * s) + 2, Math.ceil(p.h * s) + 2);
      if (pile.length) return true;
      hg.clearRect(0, 0, heap.width, heap.height); going = 0; asking = null; words = ''; again(); return false;
    }
    let moving = false;
    for (const p of pile) {
      const a = still ? 1 : (t - p.wait) / FLIES, ready = Boolean(p.film.strip), rx = p.x + p.w / 2, ry = p.y + p.h / 2, { im, w, h } = p.im;
      if (a < 1) moving = true;
      if (a < 0) continue;
      if (a < 1) { const mx = mid[asking], my = seat - cast[asking].h * 0.62; ag.drawImage(im, Math.round(mx + (rx - mx) * a - w / 2), Math.round(my + (ry - my) * a - Math.sin(Math.PI * a) * 34 * (0.6 + p.spin * 0.7) - h / 2), w, h); continue; }
      if (ready && !p.turned) p.turned = still ? 1 : Math.max(now, began + p.wait + FLIES + LIES);
      const f = p.turned ? (still ? 1 : (now - p.turned) / TURNS) : -1;
      if (f >= 1) { const moment = still ? p.film.frames - 1 : momentOf(now - p.turned, p.film.frames, { holds: p.holds }); if (moment !== p.moment || p.gold !== (p === over)) lay(p, moment); continue; }
      if (ready) moving = true;   // turning over: the question, thinner and thinner, and then the reel on its other side
      if (f < 0.5) { const thin = f > 0 ? 1 - 2 * f : 1; ag.drawImage(im, rx - (w * thin) / 2, Math.round(ry - h / 2), w * thin, h); continue; }
      const thin = 2 * f - 1; ag.fillStyle = INK; ag.fillRect(rx - (p.w * thin) / 2, p.y, p.w * thin, p.h); paintFilm(ag, p.film, { x: rx - ((p.w - 1) * thin) / 2, y: p.y + 0.5, w: (p.w - 1) * thin, h: p.h - 1 }, 0, { quick: true }); ag.imageSmoothingEnabled = false;
    }
    return moving;
  };
  /** Has the screen play `film`, turning over to it: as everything here does. */
  const put = (film) => {
    if (turning || on.film === film || !film.strip) return;
    const swap = () => { on = { film, began: performance.now(), moment: -1 }; asks.style.fontSize = ''; asks.textContent = film.words; for (let size = 1; size > 0.6 && (asks.offsetHeight > lines || asks.scrollWidth > asks.clientWidth); size -= 0.04) asks.style.fontSize = `${size}em`; again(); };
    if (!on.film || big || calm()) { swap(); return; }
    turning = true;
    const over = (from, to) => screen.animate([from, to].map((n) => ({ transform: `translateX(${(1 - n) * 50}%) scaleX(${n})` })), { duration: 130 }).finished.catch(() => {});
    over(1, 0.02).then(() => { turning = false; swap(); over(0.02, 1); });
  };
  /** What is on the screen at `now`: the reel somebody pressed, or points at, and else what the one whose turn it is has asked, and then the next. */
  const paintScreen = (now) => {
    if (byItself && asking && !going && now - began > LASTS) { byItself = false; hush(); }
    else if (!asking && !shown.has(turn) && !calm() && on.film === films[TURN[turn][0]] && now - on.began > SHOWS && films[Math.min(films.length, howMany(turn)) - 1]?.strip) { ask(turn); byItself = Boolean(asking); }
    if (!asking && !big && on.film === films[TURN[turn][0]] && now - on.began > STAYS && !calm()) { const all = Object.keys(TURN).filter((who) => L.up[who]); turn = all[(all.indexOf(turn) + 1) % all.length] ?? turn; }
    put(big ?? over?.film ?? films[TURN[turn][0]]);
    if (!on.film) return;
    const moment = calm() ? on.film.frames - 1 : momentOf(now - on.began, on.film.frames);
    if (moment !== on.moment) { on.moment = moment; shows.getContext('2d').drawImage(on.film.strip, 0, moment * FILM.high, FILM.wide, FILM.high, 0, 0, FILM.wide, FILM.high); }
  };

  const step = (now) => {
    frame = 0;
    if (!L) return;
    paint(now);
    const moving = paintPile(now);
    if (L.screen) paintScreen(now);
    if (moving) again(); else if (seen && !calm()) { clearTimeout(timer); timer = setTimeout(again, 110); }
  };
  const again = () => { clearTimeout(timer); frame ||= requestAnimationFrame(step); };

  const shut = () => { if (!big) return; big = null; screen.style.transform = ''; again(); };
  /** Plays `film` big: the screen comes forward, over where the reel lies (`x` cells from the left), and has it on. */
  const play = (film, x) => {
    if (!L.screen) return;
    const { u, W, seat, screen: { x: left, y: top, r, b } } = L, wide = (r - left) * u, high = (b - top) * u, one = parseFloat(shows.offsetWidth) / FILM.wide; let k = 1;
    for (let n = 0.5; n < 4; n += 0.5) if ((wide * (one + n)) / one < W * u - 12 && (high * (one + n)) / one < seat * u - 12) k = (one + n) / one;
    big = film; on.film = null; put(film);
    screen.style.transform = `translate(${Math.round(Math.max(6, Math.min(W * u - wide * k - 6, x * u - (wide * k) / 2)) - left * u)}px, ${Math.round(Math.max(6, Math.min(top * u, seat * u - high * k - 6)) - top * u)}px) scale(${k})`;
    again();
  };
  /** Whether something is open over the page, as where they sign in: nobody asks for anything behind it. */
  const under = () => Boolean(document.querySelector('dialog[open]'));
  const ask = (name) => {
    if (!L || !L.up[name] || L.late || (asking === name && !going) || under()) return;
    const many = pileFor(name);
    if (!many.length) return;
    shut(); hg.clearRect(0, 0, heap.width, heap.height); byItself = false; shown.add(name); if (TURN[name]) turn = name; asking = name; going = 0; over = null; pile = many; began = performance.now(); load(many.length); again();
  };
  const hush = () => { shut(); over = null; room.style.cursor = ''; if (!asking || going) return; if (calm()) { asking = null; pile = []; hg.clearRect(0, 0, heap.width, heap.height); } else going = performance.now(); again(); };

  /** A key is pressed: all that was flying is gone at once, so that nothing is in the way of what comes next. */
  const stop = () => { shut(); over = null; asking = null; going = 0; byItself = false; pile = []; hg.clearRect(0, 0, heap.width, heap.height); again(); };

  /** Where a press or a pointer is, in cells; whose part of the sofa that is, and which reel of the pile, if any. */
  const at = (e) => { const b = room.getBoundingClientRect(); return { x: (e.clientX - b.left) / L.u, y: (e.clientY - b.top) / L.u }; };
  const whose = ({ x, y }) => (y < L.seat - 104 || y > L.floor || x < 0 || x > L.W ? null : L.there.find((_, i) => x < L.parts[i][1]) ?? L.there.at(-1));
  const reelAt = ({ x, y }) => (going ? null : pile.find((p) => p.turned && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) ?? null);
  const inScreen = (e) => { if (!L.screen) return false; const b = screen.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; };

  addEventListener('pointermove', (e) => {
    if (!L || under()) return;
    look = at(e); moved = performance.now();
    if (e.pointerType === 'touch') return;
    if (!inScreen(e)) { const who = whose(look); if (who && L.up[who] && !(asking && reelAt(look))) ask(who); else if (!who && !byItself) hush(); }
    const was = over; over = inScreen(e) ? null : reelAt(look);
    if (was !== over) room.style.cursor = over ? 'pointer' : '';
    again();
  }, { passive: true });
  addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; if (L) { look = at(e); moved = performance.now(); again(); } }, { passive: true });   // his eyes go to a finger too
  room.addEventListener('click', (e) => {
    if (L && e.target.closest('a, button')) stop();
    if (!L || e.target.closest('a, button')) return;
    const here = at(e), reel = inScreen(e) ? null : reelAt(here);
    if (reel) { play(reel.film, reel.x + reel.w / 2); return; }
    if (big) { shut(); return; }
    if (inScreen(e)) { if (on.film) play(on.film, here.x); return; }
    if (!finger) return;
    const who = whose(here);
    if (who && who !== asking && L.up[who]) ask(who); else hush();
  });
  for (const el of list.querySelectorAll('[data-seat]')) { el.addEventListener('focusin', () => ask(el.dataset.seat)); el.addEventListener('focusout', hush); }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });

  const lines = asks.offsetHeight;   // the room its question has: a longer one is a little smaller
  const anew = () => { if (!room.offsetWidth) return; measure(); if (asking && L.up[asking] && !L.late) { const name = asking; asking = null; const from = began; ask(name); began = from; } else if (asking) { asking = null; pile = []; } again(); };
  new ResizeObserver(anew).observe(room);
  const changed = new MutationObserver(anew);
  changed.observe(list, { subtree: true, attributeFilter: ['hidden', 'data-seat'] }); changed.observe(pick, { attributeFilter: ['data-late', 'data-mine'] }); changed.observe(says, { childList: true, characterData: true, subtree: true });
  new IntersectionObserver(([one]) => { seen = one.isIntersecting; if (seen) again(); }).observe(room);
  onComfortChange(anew);
  anew();
  room.dataset.drawn = '';
  // the prices wait for none of the reels: three come now, and the rest once all is quiet, or, on a slow or a counted line, only as they are asked for
  await load(3);
  const line = navigator.connection;
  if (!line?.saveData && !/2g|3g/.test(line?.effectiveType ?? '')) setTimeout(() => load(), 1500);
}

// It runs by itself, before the page's other scripts (`first`, site/pages/plans.html): after them, on a slow phone, everybody came ten seconds after the prices (24 Dec 2026)
if (globalThis.document?.getElementById?.('sofa')) startSofa(document.getElementById('sofa'));
