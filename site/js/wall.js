// The wall on the prices page (/plans): one great screen of real reels, as many as somebody chooses a month. Choose 3 and it plays three; 40, or
// 100, and the screen pulls back until that many play on it; and with 100 they all turn round together, to somebody's own name, as those reels end.
// The three prices under it are its controls. Everything but `startWall` is sums and drawing, so that Node can test it and draw it.

import { calm, onComfortChange } from './calm.js';
import { lookAt } from './landscape.js';
import { paintReelie } from './letter.js';

/** One cell of a drawn answer to a pixel of its strip: how wide and high a film is, and how much wider than high. */
export const FILM = { wide: 107, high: 61 }, SHAPE = FILM.wide / FILM.high;

/** A run of numbers from 0 to 1, always the same for one `seed`: every visit has the same wall. */
const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** How `spare` places are used up by films bigger than one: `threes` three wide and three high (eight more each), `twos` two and two (three more each); null where it cannot be done. */
function biggerOf(spare, count) {
  for (let threes = Math.min(Math.floor(spare / 8), Math.max(1, Math.round(count / 30))); threes >= 0; threes--) if ((spare - threes * 8) % 3 === 0) return { threes, twos: (spare - threes * 8) / 3 };
  return null;
}

/** The grid that `count` films stand in on a wall `w` by `h`: { cols, rows, threes, twos }, each place as near the shape of a film as can be, with some films bigger than the rest. */
export function gridOf(count, w, h) {
  let best = null;
  for (let rows = 1; rows <= 24; rows++) for (let cols = 1; cols <= 36; cols++) {
    const spare = cols * rows - count, big = spare < 0 ? null : biggerOf(spare, count);
    if (!big || big.threes * 9 + big.twos * 4 > cols * rows * 0.7) continue;
    const off = Math.abs(Math.log(w / cols / (h / rows) / SHAPE)), wants = count <= 3 ? 0 : Math.abs(cols * rows / count - 1.42);
    const score = off * 3 + wants + (count > 3 && !big.threes ? 0.5 : 0);
    if (!best || score < best.score) best = { cols, rows, ...big, score };
  }
  return best;
}

/** Where each of `count` films stands on a wall `w` by `h`: [{ x, y, w, h }], the first the biggest, and always the same for one size. */
export function placesOf(count, w, h, gap = 0) {
  const { cols, rows, threes, twos } = gridOf(count, w, h), wide = (w + gap) / cols, high = (h + gap) / rows;
  const sizes = [...Array(threes).fill(3), ...Array(twos).fill(2)];
  for (let seed = 1; ; seed++) {
    const roll = dice(seed * 7919 + count), taken = new Uint8Array(cols * rows), at = [];
    const free = (x, y, n) => { for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) if (taken[j * cols + i]) return false; return true; };
    const take = (x, y, n) => { for (let j = y; j < y + n; j++) taken.fill(1, j * cols + x, j * cols + x + n); at.push([x, y, n]); };
    let all = true;
    for (const [i, n] of sizes.entries()) {
      let put = false;
      // the first by the middle, so that the wall pulls back from it, and the others wherever there is room
      for (let go = 0; go < 90 && !put; go++) {
        const x = i === 0 && count > 3 ? Math.round((cols - n) * (0.3 + 0.2 * roll())) : Math.floor(roll() * (cols - n + 1)), y = i === 0 && count > 3 ? Math.round((rows - n) / 2) : Math.floor(roll() * (rows - n + 1));
        if (count <= 3) { if (free(0, 0, n)) { take(0, 0, n); put = true; } } else if (free(x, y, n)) { take(x, y, n); put = true; }
      }
      if (!put) { all = false; break; }
    }
    if (!all) continue;
    const small = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (free(x, y, 1)) small.push([x, y, 1]);
    // the small ones are dealt out all over, so that two pictures of one reel are not side by side
    if (count > 3) for (let i = small.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [small[i], small[j]] = [small[j], small[i]]; }
    return [...at, ...small].map(([x, y, n]) => ({ x: x * wide, y: y * high, w: n * wide - gap, h: n * high - gap }));
  }
}

/** Where a place on the wall `to` is as seen by a camera that has the first film where it stood on the wall `from`: how the screen pulls back, and how it goes in again. */
export function seenFrom(place, [to], [from]) {
  const across = from.w / to.w, down = from.h / to.h;
  return { x: from.x + (place.x - to.x) * across, y: from.y + (place.y - to.y) * down, w: place.w * across, h: place.h * down };
}

const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });
const clamp = (v) => Math.max(0, Math.min(1, v));
export const eased = (t) => { const v = clamp(t); return v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2; };

/** Every film's place `t` of the way (0 to 1) from the wall `from` to the wall `to`: those on both go from one place to the other, and the rest come in from outside, or go out there. */
export function placesAt(from, to, t) {
  const n = Math.max(from.length, to.length), e = eased(t);
  return Array.from({ length: n }, (_, i) => between(from[i] ?? seenFrom(to[i], to, from), to[i] ?? seenFrom(from[i], from, to), e));
}

/** Which moment of its strip film `i` is at, `now` ms on the clock: once through in its own time, held a while at its end, and round again, no two together. */
export function momentOf(i, now, frames, { runs = 4200, holds = 1700 } = {}) {
  const at = (now + i * 1933) % (runs + holds);
  return Math.min(frames - 1, Math.floor((at / runs) * frames));
}

/** How long a wall that turns to their own name takes about it: the turn going over the wall, how long it is there, and how often. */
export const NAME = { after: 1300, sweeps: 900, turns: 420, stays: 3200, films: 7000 };

/** How far round a place whose middle is `along` the wall (0 the top left, 1 the bottom right) is, `since` ms after 100 films stand: 0 its film, 1 the name. */
export function turnedAt(along, since) {
  const { after, sweeps, turns, stays, films } = NAME, whole = 2 * (sweeps + turns) + stays + films, at = since - after;
  if (at < 0) return 0;
  const t = at % whole, there = clamp((t - along * sweeps) / turns), back = clamp((t - sweeps - turns - stays - along * sweeps) / turns);
  return there - back;
}

/**
 * Paints the wall on `g`, a canvas `w` by `h` in the page's pixels, `sharp` of the screen's to each: `films` ([{ strip, frames, words }], a strip
 * its moments one under another, null until it is here), `places` (placesAt), at `now` ms. `name` is a picture as big as the wall, and `turned(along)`
 * how far each place has turned to it. `lit` is the film pointed at. `words` writes a film's question in a place.
 */
export function paintWall(g, { w, h, sharp = 1, films, places, now = 0, still = false, name = null, turned = () => 0, lit = -1, scratch, words = null, only = null, dark = '#0b1322' }) {
  g.setTransform(sharp, 0, 0, sharp, 0, 0);
  if (!only) { g.fillStyle = dark; g.fillRect(0, 0, w, h); }
  const order = places.map((_, i) => i);
  if (lit >= 0) order.push(...order.splice(lit, 1));
  for (const i of order) {
    if (only && !only(i)) continue;
    const film = films[i], on = (v) => Math.round(v * sharp) / sharp;
    let { x, y, w: wide, h: high } = places[i];
    if (x > w || y > h || x + wide < 0 || y + high < 0) continue;
    const right = on(x + wide), foot = on(y + high); x = on(x); y = on(y); wide = right - x; high = foot - y;
    if (wide <= 0 || high <= 0) continue;
    const along = ((x + wide / 2) / w + (y + high / 2) / h) / 2, round = name ? turned(along) : 0, shown = Math.abs(1 - round * 2), named = round > 0.5;
    const left = x + (wide * (1 - shown)) / 2, across = wide * shown;
    if (only && shown < 1) { g.fillStyle = dark; g.fillRect(x, y, wide, high); }
    if (across < 0.5) continue;
    if (named) { g.imageSmoothingEnabled = false; g.drawImage(name, (x / w) * name.width, (y / h) * name.height, (wide / w) * name.width, (high / h) * name.height, left, y, across, high); continue; }
    if (!film?.strip) { g.fillStyle = '#16233c'; g.fillRect(left, y, across, high); continue; }
    // as much of the film as fills its place, from its middle
    const shape = wide / high, sw = shape > SHAPE ? FILM.wide : FILM.high * shape, sh = shape > SHAPE ? FILM.wide / shape : FILM.high;
    const moment = still ? film.frames - 1 : momentOf(i, now, film.frames), sx = (FILM.wide - sw) / 2, sy = moment * FILM.high + (FILM.high - sh) / 2, scale = (wide * sharp) / sw;
    if (scale >= 3 || !scratch) { g.imageSmoothingEnabled = scale < 1 ? true : false; g.imageSmoothingQuality = 'high'; g.drawImage(film.strip, sx, sy, sw, sh, left, y, across, high); }
    else {
      // small, a cell is a pixel and a bit: drawn bigger first and then down, so that no cell is wider than the next
      const big = Math.ceil(scale) + 1, s = scratch.getContext('2d');
      s.imageSmoothingEnabled = false; s.drawImage(film.strip, 0, moment * FILM.high, FILM.wide, FILM.high, 0, 0, FILM.wide * big, FILM.high * big);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(scratch, sx * big, ((FILM.high - sh) / 2) * big, sw * big, sh * big, left, y, across, high);
    }
    if (words && shown === 1) words(g, film.words, { x, y, w: wide, h: high }, i === lit);
  }
}

const FONT = "'Orange Kid'", CREAM = '#f8f7dd', GOLD = '#ffcc4d';

/** `text` on lines no wider than `wide`, by how wide `g` draws it. */
function linesOf(g, text, wide) {
  const lines = [''];
  for (const word of text.split(' ')) { const on = lines.at(-1) ? `${lines.at(-1)} ${word}` : word; if (lines.at(-1) && g.measureText(on).width > wide) lines.push(word); else lines[lines.length - 1] = on; }
  return lines;
}

/** A film's question along the foot of its place, as a reel says its words: only where there is room to read it. */
export function captionOn(g, text, { x, y, w, h }) {
  if (w < 170) return;
  const size = Math.round(Math.max(18, Math.min(38, w / 15))), pad = Math.round(size * 0.32), line = Math.round(size * 0.92);
  g.font = `${size}px ${FONT}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const lines = linesOf(g, text, w - pad * 4), high = lines.length * line + pad * 1.6;
  if (high > h * 0.55) return;
  g.fillStyle = 'rgba(11, 19, 34, 0.88)'; g.fillRect(x, y + h - high, w, high);
  g.fillStyle = CREAM; lines.forEach((words, i) => g.fillText(words, x + pad * 1.6, y + h - high + pad * 0.5 + (i + 1) * line - size * 0.12));
}

/** A star, a pixel to a letter: somebody's logo, before it is theirs. */
const STAR = ['......oo......', '......oo......', '.....oooo.....', '.....oooo.....', 'oooooooooooooo', '.oooooooooooo.', '..oooooooooo..', '...oooooooo...', '...oooooooo...', '..oooooooooo..', '..oooo..oooo..', '.ooo......ooo.', '.oo........oo.'];

/** The last picture of a reel with an ending of its maker's own, as big as the wall: painted on `canvas`, `w` by `h` of the page's pixels. */
export function paintName(canvas, w, h, sharp = 1) {
  canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
  const g = canvas.getContext('2d'); g.scale(sharp, sharp);
  g.fillStyle = '#1a2b4a'; g.fillRect(0, 0, w, h);
  g.font = `100px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const lines = w > h * 2 ? ['Your name here'] : ['Your', 'name', 'here'], widest = Math.max(...lines.map((words) => g.measureText(words).width));
  const starry = w > h * 2, size = Math.min(((w * 0.86) / widest) * 100, (h * (starry ? 0.62 : 0.86)) / lines.length / 0.8), line = size * 0.8;
  const dot = starry ? Math.max(3, Math.floor((h * 0.2) / STAR.length)) : 0, tall = lines.length * line * 0.86 + (starry ? STAR.length * dot + h * 0.06 : 0), top = (h - tall) / 2;
  if (starry) { g.fillStyle = '#ff7a5c'; STAR.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'o') g.fillRect(Math.round(w / 2 - (row.length * dot) / 2) + x * dot, Math.round(top) + y * dot, dot, dot); })); }
  g.font = `${size}px ${FONT}`; g.fillStyle = GOLD;
  lines.forEach((words, i) => g.fillText(words, w / 2, h - top - (lines.length - 1 - i) * line - size * 0.02));
}

/** How long the screen takes to pull back, and what it shows by itself, once, to somebody who has touched nothing yet: which price, and for how long (ms). */
const PULLS_MS = 1100, TOUR = [[0, 2200], [1, 3400], [2, 6400], [1, 0]];
const LOOKS_MS = 2600;

/**
 * Wakes the wall (`wall`, plansHtml in service/member.mjs) and has the prices in `list` work it: the one pointed at, come to with the keyboard, or
 * pressed, is lit, and its films play. Held still, it changes at once, and each film is its last picture.
 */
export function startWall(wall, list) {
  const [canvas, small] = wall.querySelectorAll('canvas'), g = canvas.getContext('2d'), scratch = document.createElement('canvas'), named = document.createElement('canvas');
  scratch.width = FILM.wide * 5; scratch.height = FILM.high * 5;
  const films = JSON.parse(wall.dataset.films).map(([words, src, frames]) => ({ words, src, frames, strip: null })), sizes = () => [...list.querySelectorAll('[data-reels]')].filter((one) => !one.hidden && one.offsetParent);
  let lit = null, from = [], to = [], began = 0, stood = 0, drew = 0, seen = [], size = [0, 0, 1], frame = 0, shown = true, tour = null, pointed = null, look = null, forget = 0;

  const load = (most) => {
    const some = films.slice(0, most).filter((film) => !film.asked);
    return Promise.all(some.map((film) => { film.asked = new Image(); film.asked.src = film.src; return film.asked.decode().then(() => { film.strip = film.asked; seen = []; wake(); }, () => {}); }));
  };
  const own = () => lit?.dataset.own !== undefined;
  const fit = () => {
    const w = wall.clientWidth, h = wall.clientHeight, sharp = Math.min(3, devicePixelRatio || 1);
    if (!w || (size[0] === w && size[1] === h && size[2] === sharp)) return;
    size = [w, h, sharp]; canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
    named.width = 0;
    if (lit) { to = from = placesOf(Math.min(films.length, Number(lit.dataset.reels)), w, h, 3); began = 0; }
    seen = [];
  };
  const paint = (now) => {
    frame = 0;
    fit();
    const [w, h, sharp] = size, still = calm(), t = began ? (now - began) / PULLS_MS : 1, moving = t < 1 && !still;
    if (!moving && began) { began = 0; from = to; stood = now; seen = []; if (own() && !named.width) paintName(named, w, h, sharp); }
    if (moving || !seen.length || now - drew > 70) {
      drew = now;
      const places = moving ? placesAt(from, to, t) : to, turned = own() && !moving && !still && named.width ? (along) => turnedAt(along, now - stood) : () => 0;
      const stateOf = (i) => { const p = places[i], along = ((p.x + p.w / 2) / w + (p.y + p.h / 2) / h) / 2; return `${still ? 'end' : momentOf(i, now, films[i].frames)} ${turned(along)} ${Boolean(films[i].strip)}`; };
      const next = moving ? [] : to.map((_, i) => stateOf(i));
      paintWall(g, { w, h, sharp, films, places, now, still, scratch, name: named.width ? named : null, turned, words: moving ? null : captionOn, only: moving || !seen.length ? null : (i) => next[i] !== seen[i] });
      seen = next;
    }
    if (shown && !document.hidden && (moving || !still)) wake();
  };
  const wake = () => { frame ||= requestAnimationFrame(paint); };

  const show = (one) => {
    if (one === lit || !one) return;
    const t = began ? (performance.now() - began) / PULLS_MS : 1, here = t < 1 ? placesAt(from, to, t) : to;
    lit?.removeAttribute('data-lit');
    lit = one; one.setAttribute('data-lit', '');
    const count = Math.min(films.length, Number(one.dataset.reels));
    fit();
    if (!size[0]) return;
    from = here.length ? here.slice(0, Math.max(here.length, count)) : placesOf(count, size[0], size[1], 3);
    to = placesOf(count, size[0], size[1], 3);
    began = performance.now(); seen = [];
    load(count).then(() => load(films.length));
    if (!calm() && here.length) small.animate?.([{ transform: 'none' }, { transform: 'translateY(-14px)', offset: 0.35 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    wake(); face();
  };

  // Reelie, on top of it: his eyes go where the mouse or a finger goes, and to the price that is lit once that is still
  const f = small.getContext('2d');
  const face = (shut = false) => {
    const box = small.getBoundingClientRect(), mid = [box.left + box.width / 2, box.top + box.height / 2], at = pointed ?? (lit ? (({ left, top, width }) => [left + width / 2, top + 30])(lit.getBoundingClientRect()) : null);
    look = calm() || !at ? null : lookAt(...mid, ...at);
    paintReelie(f, { look, shut });
  };
  const blink = () => { if (!calm() && !document.hidden) { face(true); setTimeout(() => face(), 130); } setTimeout(blink, 2600 + Math.random() * 2600); };
  setTimeout(blink, 2000);
  for (const kind of ['pointermove', 'pointerdown']) document.addEventListener(kind, ({ clientX, clientY }) => {
    pointed = [clientX, clientY]; clearTimeout(forget); forget = setTimeout(() => { pointed = null; face(); }, LOOKS_MS); face();
  }, { passive: true });

  const over = () => { clearTimeout(tour); tour = null; };
  const pick = (e) => { const one = e.target.closest?.('[data-reels]'); if (one && list.contains(one)) { over(); show(one); } };
  list.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') pick(e); });
  list.addEventListener('focusin', pick);
  list.addEventListener('click', pick);
  const go = (step) => { const [which, stays] = TOUR[step], all = sizes(); show(all[Math.min(which, all.length - 1)]); if (stays) tour = setTimeout(go, stays, step + 1); };
  new ResizeObserver(() => { seen = []; wake(); }).observe(wall);
  new IntersectionObserver(([{ isIntersecting }]) => { shown = isIntersecting; if (shown) wake(); }).observe(wall);
  document.addEventListener('visibilitychange', () => wake());
  onComfortChange(() => { seen = []; wake(); face(); });
  document.fonts?.load(`20px ${FONT}`).then(() => { named.width = 0; if (own() && size[0]) paintName(named, ...size); seen = []; wake(); }, () => {});
  if (calm()) show(sizes()[1] ?? sizes()[0]); else go(0);
}
