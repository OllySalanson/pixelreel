// The picture on the prices page (plansHtml, service/member.mjs): a cat, somebody who cannot sleep and a four-year-old on one long sofa, whose three
// seats are the three prices. What one of them asked is there over their head as its cartoon (films.js), which plays once and stays. Point at any of them,
// or tap them, and they ask a few at once, each of which turns over into its own cartoon; press one and it plays big. Nothing is ever over a face, a price or a key (`placeFor`). Whoever's price is not for them, or not for sale, is asleep. Everybody is drawn in whole cells, on one
// canvas over another: the sofa and whoever is on it; what is in the air; and the front of the sofa, where the words are.

import { calm, onComfortChange } from './calm.js';
import { FILM, momentOf, paintFilm, startFilms } from './films.js';
import { CAST as cast } from './sofa-cast.js';

const INK = '#1a1a24', PAPER = '#fffdf4', SEATS = ['cat', 'adult', 'child', 'reelie'];
/** What each of them asks as they are pointed at, the nearest first, and which of the first forty films (service/wall.mjs, counted from 0) that turns over into: the thing itself, every time. */
export const ASKS = {
  cat: [['Food?', 21], ['Bird?', 1], ['Fish?', 26]],
  adult: [['Eggs?', 35], ['Wi-Fi?', 19], ['Teeth?', 14], ['Bees?', 29], ['Onions?', 12]],
  child: [['Poo?', 32], ['Moon?', 37], ['Why?', 8], ['Space?', 34], ['But why?', 4]],
  reelie: [['Why?', 9], ['How?', 13]]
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

/** The tail of what somebody says in `box` ({ x, y, w, h }, cells), out of the side of it nearest to `to` ([x, y], by their head) and leaning that way: always one size, in ink, and paper within. */
function tail(g, { x, y, w, h }, to, long = 8) {
  const beside = to[1] < y + h - 4 && (to[0] < x || to[0] > x + w), on = beside && to[0] < x ? -1 : 1;
  const [edge, from, lean] = beside ? [on > 0 ? x + w - 1 : x, Math.max(y + 7, Math.min(y + h - 7, to[1])), to[1] - y - h / 2] : [y + h - 1, Math.max(x + 9, Math.min(x + w - 9, to[0])), to[0] - Math.max(x + 9, Math.min(x + w - 9, to[0]))];
  const side = Math.abs(lean) < 3 ? 0 : Math.sign(lean);
  for (let i = 0; i < long; i++) {   // its far side goes straight on, and its near side comes to that: in steps, as all that is drawn here
    const n = long - i, at = from + (side > 0 ? i - long / 2 : side < 0 ? -long / 2 : -Math.ceil(n / 2)), out = Math.round(edge) + i * on;
    const put = (u, v, many, colour) => (beside ? rect(g, u, v, 1, many, colour) : rect(g, v, u, many, 1, colour));
    put(out, at - 1, n + 2, INK); if (n > 1) put(out - on, at, n, PAPER);
  }
}

/** How much of the wall each of them takes up, from the middle of their seat and up from it, in cells: [left, right, high]. Nothing anybody asks is ever over these. */
export const HEADS = { cat: [[-28, 28, 47]], adult: [[-24, 25, 77], [-36, 36, 44]], child: [[-32, 36, 97]], reelie: [[-14, 14, 30]] };
/** Where the tail of what each of them says may come to: over their head, and at each side of it, clear of a hand that is up. */
export const MOUTHS = { cat: [[0, 49], [-30, 34], [30, 34]], adult: [[0, 79], [-26, 56], [27, 56]], child: [[-29, 80], [-34, 62]], reelie: [[0, 32]] };

/**
 * Where on the wall a box `w` by `h` cells goes for somebody whose head has its sides at `mouths` ([[x, y]]): as near to one of them as it can be, over it or beside it, never on
 * anything in `taken` ([{ x, y, r, b }]) and never off the wall (`room`, the same): { x, y, w, h, to }, `to` the one it is nearest. Null where there is no such place, or none nearer than `most`: by somebody
 * else, it would be theirs.
 */
export function placeFor(w, h, mouths, taken, room, most = 60, gap = 3) {
  let best = null;
  for (let y = Math.ceil(room.y); y + h <= room.b; y++) for (let x = Math.ceil(room.x); x + w <= room.r; x++) {
    let far = Infinity, to = null;
    for (const [mx, my] of mouths) {
      const over = y + h <= my - 3, aside = Math.max(x - mx, mx - x - w, 0);
      if (!over && (!aside || y > my - 4)) continue;   // under their chin, nobody says anything
      const one = over ? aside * 1.5 + (my - y - h) + Math.abs(x + w / 2 - mx) * 0.2 : aside * 1.5 + Math.abs(y + h * 0.5 - my) * 0.7 + 4;
      if (one < far) { far = one; to = [mx, my]; }
    }
    if (!to || far > most || (best && far >= best.far) || taken.some((one) => x < one.r + gap && x + w > one.x - gap && y < one.b + gap && y + h > one.y - gap)) continue;
    best = { x, y, w, h, to, far };
  }
  return best;
}

/** How long, in ms, a word is in the air, lies there, and takes to turn over into its film; how long after the one before it the next is thrown; how long they all stay once the last has turned over, or where their films are still on the way; and how long they take to go. */
const FLIES = 520, LIES = 220, TURNS = 280, NEXT = 240, LASTS = 9000, WAITS = 30000, GOES = 260;
/** Who asks for what is on the wall when the page opens, and which of the first three films it is (films.js): the first of these who is awake and has room for it. It plays once and stays, still, and nobody else asks for anything till they are pointed at: a picture that changed by itself took the eye off the prices. */
const FIRST = { child: 0, cat: 1, adult: 2 };
/** How long, in ms, a pointer rests on somebody before they begin: one on its way to a key wakes nobody. */
const RESTS = 140;
/** Where each of them is cut in two to breathe: what is over it goes up a cell. */
const CHEST = { cat: 0.62, adult: 0.6, child: 0.6, reelie: 0.7 };

/** Wakes the picture in `room` (.sofa), sized to it, once the sheet with everybody on it is here (site/art/sofa.png). */
export async function startSofa(room) {
  const art = Object.assign(new Image(), { src: '/site/art/sofa.png' });
  await art.decode();
  const list = room.querySelector('.seats'), says = room.querySelector('[role="status"]'), pick = room.parentElement;
  const canvas = () => Object.assign(document.createElement('canvas'), { ariaHidden: 'true' });
  const people = room.querySelector('canvas'), air = canvas(), near = canvas(), back = canvas(), scratch = Object.assign(canvas(), { width: FILM.wide * 5, height: FILM.high * 5 });
  people.after(air, near);
  const [g, ag, ng, bg] = [people, air, near, back].map((one) => one.getContext('2d'));
  const box = room.querySelector('.sofa-asks'), shows = box.querySelector('canvas'), asks = box.querySelector('figcaption');
  let L = null, look = null, moved = -1e6, seen = true, frame = 0, timer = 0, drawn = '', finger = false, resting = 0;
  // what one of them asked, on the wall: whose it is, its film, where it is, whether it is `on`, and since when
  let one = { who: 'child', film: null, on: false, since: 0, moment: -1, at: null };
  let few = null;   // the few that somebody pointed at has asked, all at once: { who, began, going, all: [{ film, im, x, y, w, h, wait, turned }] }
  const blinks = {};
  const { films, load } = startFilms(() => again());

  const seatOf = (name) => [...list.querySelectorAll(`[data-seat="${name}"]`)].find((el) => el.offsetWidth);
  const measure = () => {
    const all = room.getBoundingClientRect(), style = getComputedStyle(room), u = parseFloat(style.getPropertyValue('--cell')) || 4, W = Math.ceil(all.width / u), H = Math.ceil(all.height / u), sharp = Math.min(3, devicePixelRatio || 1);
    const at = (el) => { const b = el.getBoundingClientRect(); return { x: (b.left - all.left) / u, y: (b.top - all.top) / u, r: (b.right - all.left) / u, b: (b.bottom - all.top) / u }; };
    // the seats are the list's own columns, whoever is in them: somebody paying for the biggest has the others empty. One over another, they are one seat
    const row = at(list), many = Number(room.dataset.seats) || 3, there = SEATS.slice(0, many), wide = (row.r - row.x) / many, stacked = getComputedStyle(list).display === 'block', edge = (i) => Math.round(row.x + i * wide);
    const hall = at(room.querySelector('.sofa-room')), thin = W < 250, floor = Math.round(hall.b) - (thin ? 10 : 12), seat = floor - (thin ? 26 : 32), ends = thin ? 7 : 18, sl = thin ? 2 : Math.round(row.x), sr = thin ? W - 2 : Math.round(sl + (row.r - row.x) * 0.63), part = (sr - sl - 2 * ends) / many, shelf = thin ? { x: Math.round(row.x), y: Math.round(hall.y) + 72, r: Math.round(row.x) + 144 } : { x: Math.round(row.r) - 146, y: seat + 2, r: Math.round(row.r) }, tw = 107 * (thin ? 1 : 1), th = 61, telly = { x: shelf.x + 6, y: shelf.y - th - 5, r: shelf.x + 6 + tw, b: shelf.y - 5 }, late = pick.hasAttribute('data-late');
    for (const one of [people, near, back]) { one.width = W; one.height = H; one.style.width = `${W * u}px`; one.style.height = `${H * u}px`; one.style.imageRendering = 'pixelated'; }
    air.width = Math.round(W * u * sharp); air.height = Math.round((seat + 2) * u * sharp); air.style.width = `${W * u}px`; air.style.height = `${(seat + 2) * u}px`;
    const mid = Object.fromEntries(there.map((who, i) => [who, Math.round(sl + ends + (i + 0.5) * part)]));
    // what is on the wall already: everybody's heads, and the page's own words
    const words = [...room.querySelectorAll('#plans-title, .sofa-lead, #plans-says')].filter((el) => el.offsetWidth).map((el) => { const range = document.createRange(); range.selectNodeContents(el); return at(range); });
    L = {
      u, W, H, seat, floor, ends, thin, late, there, mid, s: u * sharp, lip: thin ? 7 : 8, back: thin ? 54 : 56, parts: there.map((_, i) => [Math.round(sl + ends + i * part), Math.round(sl + ends + (i + 1) * part)]), sl, sr, shelf, telly,
      seams: stacked ? [...list.children].filter((el) => el.offsetWidth).slice(1).map((el) => Math.round(at(el).y)) : [],
      up: Object.fromEntries(there.map((who) => [who, late ? pick.dataset.mine === who : Boolean(seatOf(who))])), wall: { x: 2, y: Math.round(hall.y) + 1, r: W - 2, b: seat },
      taken: [...words, { x: telly.x - 4, y: telly.y - 6, r: shelf.r, b: shelf.y + (thin ? 10 : 4) }, ...there.flatMap((who) => HEADS[who].map(([a, b, high]) => ({ x: mid[who] + a, y: seat - high, r: mid[who] + b, b: seat })))], small: thin ? [55, 32] : [54, 31]
    };
    // a cell of the film that is not a whole number of the screen's dots would be drawn wider than the next: there it is drawn big, and the browser makes it smaller
    const dots = parseFloat(style.getPropertyValue('--film')) * (devicePixelRatio || 1), whole = Math.abs(dots - Math.round(dots)) < 0.01, k = whole ? 1 : 4;
    if (shows.width !== FILM.wide * k) { shows.width = FILM.wide * k; shows.height = FILM.high * k; one.moment = -1; }
    shows.style.imageRendering = whole ? '' : 'auto';
    const low = stacked ? [[edge(0), edge(many)]] : L.parts;
    bg.clearRect(0, 0, W, H); rect(bg, 0, floor - 8, W, 3, 'rgba(255,253,244,0.35)'); rect(bg, 0, floor - 5, W, 1, 'rgba(20,16,30,0.45)'); rect(bg, 0, floor - 4, W, H - floor + 4, 'rgba(60,24,30,0.32)');
    for (let y = floor + 2, k = 0; y < H; y += 6, k++) { rect(bg, 0, y, W, 1, 'rgba(40,14,24,0.22)'); for (let x = (k * 37) % 60; x < W; x += 60) rect(bg, x, y - 6, 1, 6, 'rgba(40,14,24,0.22)'); }
    bg.save(); bg.translate(sl, 0); sofa(bg, sr - sl, { ...L, parts: L.parts.map((p) => p.map((x) => x - sl)) }); bg.restore();
    // the shelf, the telly on it, and Reelie beside it
    rect(bg, shelf.x, shelf.y, shelf.r - shelf.x, 5, '#8a5a35'); rect(bg, shelf.x, shelf.y, shelf.r - shelf.x, 1, '#c08a55'); rect(bg, shelf.x, shelf.y + 5, shelf.r - shelf.x, 1, INK);
    if (thin) for (const x of [shelf.x + 14, shelf.r - 18]) { rect(bg, x, shelf.y + 6, 4, 6, '#6b3f24'); } else { block(bg, shelf.x + 3, shelf.y + 6, shelf.r - shelf.x - 6, floor - shelf.y - 8, '#8a5a35', { r: 1 }); rect(bg, Math.round((shelf.x + shelf.r) / 2), shelf.y + 6, 1, floor - shelf.y - 8, INK); }
    block(bg, telly.x - 4, telly.y - 4, tw + 8, th + 8, '#3a3f55', { r: 3 }); rect(bg, telly.x - 1, telly.y - 1, tw + 2, th + 2, INK); rect(bg, telly.x, telly.y, tw, th, '#1a5245');
    ng.clearRect(0, 0, W, H); ng.save(); ng.translate(sl, 0); front(ng, sr - sl, { ...L, seams: [], parts: L.parts.map((p) => p.map((x) => x - sl)) }); ng.restore();
    drawn = '';
  };
  const mouthsOf = (name) => MOUTHS[name].map(([x, up]) => [L.mid[name] + x, L.seat - up]);

  /** Has `who` ask for `film`, on the wall beside them and clear of every head and word: it plays once. Whether there was room for it. */
  const askFor = (who, film) => {
    asks.textContent = film.words; box.hidden = false;
    const w = Math.ceil(box.offsetWidth / L.u) + 2, h = Math.ceil(box.offsetHeight / L.u) + 2, at = L.up[who] && !says.textContent ? placeFor(w, h, mouthsOf(who), L.taken, L.wall) : null;
    box.hidden = !at; drawn = '';
    if (at) { box.style.left = `${(at.x + 1) * L.u}px`; box.style.bottom = `${room.offsetHeight - (at.y + h - 1) * L.u}px`; }
    one = { who, film, on: Boolean(at), since: performance.now(), moment: -1, at };
    return one.on;
  };
  /** What is on the wall goes at once: somebody has pointed at one of them, or there is something to say. */
  const clear = () => { one.on = false; box.hidden = true; drawn = ''; };
  /** Paints the moment of the film on the wall that it has got to by `now`, and has the first of them who can ask where nothing is there. */
  const paintOne = (now) => {
    if (!one.on && !few && !L.nobody && films.slice(0, 3).every((film) => film.strip)) L.nobody = !Object.entries(FIRST).some(([who, film]) => askFor(who, films[film]));
    if (!one.on) return;
    const moment = calm() ? one.film.frames - 1 : Math.max(0, momentOf(now - one.since, one.film.frames));
    if (moment !== one.moment) { one.moment = moment; const sg = shows.getContext('2d'); sg.imageSmoothingEnabled = false; sg.drawImage(one.film.strip, 0, moment * FILM.high, FILM.wide, FILM.high, 0, 0, shows.width, shows.height); }
  };

  const who = (name, x, feet, pose, eyes, breath = 0) => {
    const o = cast[name], row = o.poses[pose] ?? o.poses.rest ?? 0, sx = o.x + ((eyes[1] + 1) * 3 + eyes[0] + 1) * o.w, sy = o.y + row * o.h, left = Math.round(x - o.w / 2), top = Math.round(feet - o.h), cut = Math.round(o.h * CHEST[name]);
    if (!breath) { g.drawImage(art, sx, sy, o.w, o.h, left, top, o.w, o.h); return; }
    g.drawImage(art, sx, sy, o.w, cut, left, top - 1, o.w, cut); g.drawImage(art, sx, sy + cut - 1, o.w, o.h - cut + 1, left, top + cut - 1, o.w, o.h - cut + 1);
  };
  const eyesOf = (x, y) => { if (!look || calm()) return [0, 0]; const dx = look.x - x, dy = look.y - y; return [dx > 14 ? 1 : dx < -14 ? -1 : 0, dy > 14 ? 1 : dy < -22 ? -1 : 0]; };
  /** Where somebody on the sofa looks: at whatever has just moved, and else at what is on the wall, as anybody does. */
  const watches = (x, y, now) => { if (now - moved < 2600 || !one.on) return eyesOf(x, y); const dx = one.at.x + one.at.w / 2 - x, dy = one.at.y + one.at.h / 2 - y; return [dx > 20 ? 1 : dx < -20 ? -1 : 0, dy < -20 ? -1 : 0]; };
  /** Whether `name`'s eyes are shut for a moment, as everybody's are every few seconds. */
  const blinking = (name, now) => { if (now > (blinks[name] ?? 0) + 150) blinks[name] = now + 1800 + Math.random() * 4200; return now >= blinks[name]; };

  /** Everybody, as they are at `now`: drawn again only where something of it is not as it was. */
  const paint = (now) => {
    const { W, seat, mid, there, up } = L, still = calm(), t = few ? now - few.began : 0, speaks = few && !few.going && t < few.all.length * 1900 + FLIES / 2;
    const people = there.map((name) => {
      const x = mid[name], o = cast[name], breath = still ? 0 : Number(Math.floor(now / 1500 + there.indexOf(name) * 0.37) % 2 === 0);
      if (name === 'reelie') return [name, x, seat + 2, 'rest', eyesOf(x, seat - 20), 0];
      if (!up[name]) return [name, x, seat + 3, name === 'cat' && look && !still && Math.abs(look.x - x) < 30 && Math.abs(look.y - seat + 20) < 40 ? 'peek' : 'sleep', name === 'cat' ? eyesOf(x, seat - 32) : [0, 0], breath];
      const asking = few?.who === name && speaks, pose = asking && (still || Math.floor(now / 150) % 3) ? (few && name === 'child' ? 'jump' : 'ask') : !still && blinking(name, now) ? 'blink' : 'rest';
      return [name, x, seat + (name === 'adult' ? 4 : 3), pose, watches(x, seat - o.h * 0.68, now), pose === 'jump' ? 0 : breath];
    });
    const zs = still ? 1 : Math.floor(now / 700) % 3, now_ = JSON.stringify([people, zs, one.on && one.at, one.on, one.moment, Math.floor(now / 260) % 2]);
    if (now_ === drawn) return;
    drawn = now_;
    g.clearRect(0, 0, W, L.H); g.drawImage(back, 0, 0);
    const rx = Math.round((L.telly.r + L.shelf.r) / 2) + 2; who('reelie', rx, L.shelf.y, one.on && now - one.since < 4200 && Math.floor(now / 260) % 2 && !still ? 'oh' : 'rest', eyesOf(rx, L.shelf.y - 16));
    if (one.on && one.film.strip) { g.imageSmoothingEnabled = false; g.drawImage(one.film.strip, 0, Math.max(0, one.moment) * FILM.high, FILM.wide, FILM.high, L.telly.x, L.telly.y, FILM.wide, FILM.high); }
    for (const one of people) { who(...one); if (one[3] === 'sleep' && !up[one[0]]) for (let i = 0; i <= zs; i++) zed(g, one[1] + (one[0] === 'cat' ? 8 : 20) + i * 7, one[2] - (one[0] === 'adult' ? 74 : one[0] === 'cat' ? 34 : 48) - i * 9, i > 1 ? 2 : 1); }
    if (one.on) tail(g, one.at, one.at.to);
  };

  /** The few that somebody has asked, at `now`: whether any of it is still on its way. */
  const paintFew = (now) => {
    const { s } = L, still = calm();
    ag.setTransform(1, 0, 0, 1, 0, 0); ag.clearRect(0, 0, air.width, air.height);
    if (!few) return false;
    ag.setTransform(s, 0, 0, s, 0, 0);
    const t = now - few.began, going = few.going ? (now - few.going) / GOES : 0;
    if (!few.going && !still && now - Math.max(few.began, ...few.all.map((p) => p.turned)) > (few.all.every((p) => p.turned) ? LASTS : WAITS)) few.going = now;
    if (going >= 1) { few = null; one.since = now; return false; }
    let moving = Boolean(few.going);
    for (const p of few.all) {
      const a = still ? 1 : (t - p.wait) / FLIES, rx = p.x + p.w / 2, ry = p.y + p.h / 2, { im, w, h } = p.im, ready = Boolean(p.film.strip);
      if (a < 1) moving = true;
      if (a < 0) continue;
      ag.imageSmoothingEnabled = false;
      if (a < 1) { const [mx, my] = mouthsOf(few.who)[0], e = 1 - (1 - a) ** 2; ag.drawImage(im, Math.round(mx + (rx - mx) * e - w / 2), Math.round(my + (ry - my) * e - Math.sin(Math.PI * e) * 14 - h / 2), w, h); continue; }   // up and over, clear of whoever is between
      if (ready && !p.turned) p.turned = still ? 1 : Math.max(now, few.began + p.wait + FLIES + LIES);
      const f = p.turned ? (still ? 1 : (now - p.turned) / TURNS) : -1, shut = Math.max(0, 1 - going);
      if (f < 0.5) { const thin = (f > 0 ? 1 - 2 * f : 1) * shut; ag.drawImage(im, rx - (w * thin) / 2, Math.round(ry - h / 2), w * thin, h); if (ready) moving = true; continue; }
      if (f < 1) moving = true;
      const thin = Math.min(1, 2 * f - 1) * shut, W = p.w * thin, line = p === look?.on ? '#ffcf4a' : INK;
      ag.fillStyle = line; ag.fillRect(rx - W / 2, p.y, W, p.h);
      paintFilm(ag, p.film, { x: rx - W / 2 + thin, y: p.y + 1, w: W - 2 * thin, h: p.h - 2 }, still ? p.film.frames - 1 : momentOf(now - p.turned, p.film.frames), { sharp: s, scratch, quick: thin < 1 });
    }
    return moving;
  };

  const step = (now) => {
    frame = 0;
    if (!L) return;
    paintOne(now); paint(now);
    const moving = paintFew(now);
    if (moving) again(); else if (seen && !calm()) { clearTimeout(timer); timer = setTimeout(again, 110); }
  };
  const again = () => { clearTimeout(timer); frame ||= requestAnimationFrame(step); };

  /** Whether something is open over the page, as where they sign in: nobody asks for anything behind it. */
  const under = () => Boolean(document.querySelector('dialog[open]'));
  /** Has `name` ask a few at once, each to a place of its own on the wall, near them first. What was on the wall makes room. */
  const ask = (name) => {
    if (!L || !L.up[name] || L.late || says.textContent || (few?.who === name && !few.going) || under()) return;
    const taken = [...L.taken], [w, h] = L.small, all = [];
    for (const [words, film] of ASKS[name]) all.push({ film: films[film], im: chip(words, L.thin ? 8 : 6, L.s), x: L.telly.x, y: L.telly.y, w: FILM.wide, h: FILM.high, wait: all.length * 1900, turned: 0 });
    if (!all.length) return;
    clear(); few = { who: name, began: performance.now(), going: 0, all }; load(40); again();
  };
  const hush = () => { clearTimeout(resting); resting = 0; if (!few || few.going) return; few.going = performance.now(); if (calm()) few = null; again(); };
  /** A key is pressed: all that was flying is gone at once, so that nothing is in the way of what comes next. */
  const stop = () => { clearTimeout(resting); few = null; again(); };

  /** Where a press or a pointer is, in cells; whose part of the sofa that is, down to the seat and no further, as their price and its key are under it; and which of the few, if any. */
  const at = (e) => { const b = room.getBoundingClientRect(); return { x: (e.clientX - b.left) / L.u, y: (e.clientY - b.top) / L.u }; };
  const whose = ({ x, y }) => L.there.find((name) => HEADS[name].some(([a, b, high]) => x >= L.mid[name] + a - 3 && x <= L.mid[name] + b + 3 && y >= L.seat - high - 3 && y <= L.seat + 2)) ?? null;
  const filmAt = ({ x, y }) => (few && !few.going ? few.all.find((p) => p.turned && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) ?? null : null);

  addEventListener('pointermove', (e) => {
    if (!L || !room.offsetWidth || under()) return;
    look = at(e); moved = performance.now();
    if (e.pointerType === 'touch') return;
    look.on = filmAt(look);
    const name = whose(look);
    clearTimeout(resting); resting = 0;
    if (name && name !== few?.who) resting = setTimeout(() => ask(name), RESTS); else if (!name && few && look.y > L.seat + 2) hush();
    room.style.cursor = look.on ? 'pointer' : '';
    again();
  }, { passive: true });
  addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; if (L) { look = at(e); moved = performance.now(); again(); } }, { passive: true });   // his eyes go to a finger too
  room.addEventListener('click', (e) => {
    if (L && e.target.closest('a, button')) stop();
    if (!L || e.target.closest('a, button')) return;
    const here = at(e), p = filmAt(here), name = whose(here);
    if (p) { const { who } = few; few = null; askFor(who, p.film); again(); return; }   // the one pressed plays big, with its question
    if (finger && name) { if (few?.who === name) hush(); else ask(name); } else if (finger) hush();
  });

  const anew = () => { if (!room.offsetWidth) return; measure(); few = null; if (one.on) { const { since } = one; if (askFor(one.who, one.film)) one.since = since; } else box.hidden = true; again(); };
  new ResizeObserver(anew).observe(room);
  const changed = new MutationObserver(anew);
  changed.observe(list, { subtree: true, attributeFilter: ['hidden', 'data-seat'] }); changed.observe(pick, { attributeFilter: ['data-late', 'data-mine'] }); changed.observe(says, { childList: true, characterData: true, subtree: true });
  new IntersectionObserver(([one]) => { seen = one.isIntersecting; if (seen) again(); }).observe(room);
  onComfortChange(anew);
  document.fonts?.addEventListener('loadingdone', () => { thrown.clear(); anew(); });   // the letters came after the words were measured and drawn in others
  anew();
  room.dataset.drawn = '';
  // the prices wait for none of the films: three come now, and the rest once all is quiet, or, on a slow or a counted line, only as they are asked for
  await load(3);
  const line = navigator.connection;
  if (!line?.saveData && !/2g|3g/.test(line?.effectiveType ?? '')) setTimeout(() => load(40), 1500);
}

// It runs by itself, before the page's other scripts (`first`, site/pages/plans.html): after them, on a slow phone, everybody came ten seconds after the prices (24 Dec 2026)
if (globalThis.document?.getElementById?.('sofa')) startSofa(document.getElementById('sofa'));
