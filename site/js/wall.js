// The wall on the prices page (/plans): one great screen of real reels, as many as somebody chooses a month. Choose 3 and it plays three; 40, or
// 100, and the screen pulls back until that many play on it; and with 100 they all turn round together, to somebody's own name, as those reels end.
// The three prices under it are its controls. Everything but `startWall` is sums and drawing, so that Node can test it and draw it.

import { calm, onComfortChange } from './calm.js';
import { lookAt } from './landscape.js';
import { paintReelie } from './letter.js';

/** One cell of a drawn answer to a pixel of its strip: how wide and high a film is, and how much wider than high. */
export const FILM = { wide: 107, high: 61 }, SHAPE = FILM.wide / FILM.high;
/** How far apart two films stand on the wall, in the page's pixels. */
export const GAP = 3;

/** The films come in three packs (site/art/wall-<n>.films, scripts/wall.mjs), each up to its `n`th: what 3 plays is here first, and what 100 does last. */
export const PACKS = [3, 40, 100];

/** The films in a pack: [{ words, png }]. It is how long its list is (four bytes, the biggest first), the list ([[words, how long its picture is]]), and then the pictures. */
export function unpack(bytes) {
  const from = 4 + new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  let at = from;
  return JSON.parse(new TextDecoder().decode(bytes.subarray(4, from))).map(([words, long]) => ({ words, png: bytes.subarray(at, at += long) }));
}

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
    const off = Math.abs(Math.log(w / cols / (h / rows) / SHAPE)), wants = Math.abs(cols * rows / count - 1.42);
    const score = off * 3 + wants + (big.threes ? 0 : 0.5);
    if (!best || score < best.score) best = { cols, rows, ...big, score };
  }
  return best;
}

/**
 * Where up to three films stand, each of them whole with its question under it, which `under(i, wide)` says how high it stands: whichever way fills the wall
 * most of a big one with the rest beside it, under it, or one over another beside it. The wall round them is as dark as a room.
 */
function wholeOf(count, w, h, gap, under) {
  const rest = Array.from({ length: count - 1 }, (_, k) => k + 1), known = new Map();
  const high = (i, wide) => { const key = `${i} ${Math.floor(wide)}`; if (!known.has(key)) known.set(key, under(i, Math.floor(wide))); return wide / SHAPE + known.get(key); };
  /** The widest up to `most` at which `tall(wide)` is no taller than the wall. */
  const widest = (most, tall) => { if (tall(most) <= h) return most; let [on, off] = [0, most]; while (off - on > 1) { const mid = (on + off) / 2; if (tall(mid) <= h) on = mid; else off = mid; } return on; };
  const tallest = (wide) => Math.max(0, ...rest.map((i) => high(i, wide))), piled = (wide) => rest.reduce((sum, i) => sum + high(i, wide), gap * (rest.length - 1));
  const big = widest(w, (wide) => high(0, wide)), stood = (wide) => high(0, wide) + gap + tallest((wide - gap * (rest.length - 1)) / rest.length);
  if (!rest.length) return [{ x: (w - big) / 2, y: (h - high(0, big)) / 2, w: big, h: high(0, big) }];
  let best = null;
  // the rest no less than this much of the first, or they are stamps beside it
  const keep = (W, V, places) => { const area = W * W + rest.length * V * V; if (V >= W * 0.4 && (!best || area > best.area)) best = { area, places }; };
  for (let k = 0; k <= 48; k++) {
    const W = big * (1 - k / 64), first = high(0, W), beside = Math.min(W, (w - W - gap * rest.length) / rest.length), over = Math.min(W, w - W - gap);
    if (beside > 20) {
      const V = widest(beside, tallest), room = (w - W - rest.length * V) / (count + 1), side = room > gap ? room : 0, apart = Math.max(room, gap);
      keep(W, V, [{ x: side, y: (h - first) / 2, w: W, h: first }, ...rest.map((i, n) => ({ x: side + W + apart + n * (V + apart), y: (h - tallest(V)) / 2, w: V, h: high(i, V) }))]);
    }
    if (over > 20) {
      const V = widest(over, piled), x = (w - W - V - gap) / 2;
      let y = (h - piled(V)) / 2;
      keep(W, V, [{ x, y: (h - first) / 2, w: W, h: first }, ...rest.map((i) => { const at = { x: x + W + gap, y, w: V, h: high(i, V) }; y += at.h + gap; return at; })]);
    }
  }
  const W = widest(w, stood), V = (W - gap * (rest.length - 1)) / rest.length, first = high(0, W), x = (w - W) / 2, y = (h - stood(W)) / 2;
  keep(W, V, [{ x, y, w: W, h: first }, ...rest.map((i, n) => ({ x: x + n * (V + gap), y: y + first + gap, w: V, h: high(i, V) }))]);
  return best.places;
}

/** Where each of `count` films stands on a wall `w` by `h`: [{ x, y, w, h }], the first the biggest, and always the same for one size. Up to three are shown whole (wholeOf). */
export function placesOf(count, w, h, { gap = GAP, under = () => 0 } = {}) {
  if (count <= 3) return wholeOf(count, w, h, gap, under);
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
        const x = i === 0 ? Math.round((cols - n) * (0.3 + 0.2 * roll())) : Math.floor(roll() * (cols - n + 1)), y = i === 0 ? Math.round((rows - n) / 2) : Math.floor(roll() * (rows - n + 1));
        if (free(x, y, n)) { take(x, y, n); put = true; }
      }
      if (!put) { all = false; break; }
    }
    if (!all) continue;
    const small = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (free(x, y, 1)) small.push([x, y, 1]);
    // the small ones are dealt out all over, so that two pictures of one reel are not side by side
    for (let i = small.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [small[i], small[j]] = [small[j], small[i]]; }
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

/**
 * Which moment of its strip film `i` of `count` is at, `now` ms on the clock: once through in its own time, held a while at its end, and round again, no two
 * together. On a wall of many most are held, so that it can be looked at, and the prices under it read.
 */
export function momentOf(i, now, frames, count = 3) {
  const runs = 4200, holds = count > 3 ? 8400 : 1700;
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
 * how far each place has turned to it. `quick` paints them roughly, as they fly past, `said` is how far up their questions are, and `only(i)` which films are to be painted again, where not all of them.
 */
export function paintWall(g, { w, h, sharp = 1, films, places, now = 0, still = false, name = null, turned = () => 0, scratch, quick = false, said = 0, only = null, dark = '#0b1322' }) {
  g.setTransform(sharp, 0, 0, sharp, 0, 0);
  if (!only) { g.fillStyle = dark; g.fillRect(0, 0, w, h); }
  for (const i of places.keys()) {
    if (only && !only(i)) continue;
    const film = films[i], on = (v) => Math.round(v * sharp) / sharp;
    let { x, y, w: wide, h: high } = places[i];
    if (x > w || y > h || x + wide < 0 || y + high < 0) continue;
    const right = on(x + wide), foot = on(y + high); x = on(x); y = on(y); wide = right - x; high = foot - y;
    if (wide <= 0 || high <= 0) continue;
    const along = ((x + wide / 2) / w + (y + high / 2) / h) / 2, round = name ? turned(along) : 0, shown = Math.abs(1 - round * 2), named = round > 0.5;
    const left = x + (wide * (1 - shown)) / 2, across = wide * shown;
    if (only) { g.fillStyle = dark; g.fillRect(x, y, wide + GAP, high + GAP); }   // and the gaps beside it, which the name closes
    if (across < 0.5) continue;
    if (named) {
      // all the way round, it closes up with the next, and only a faint line says that it is a film of its own
      const more = shown === 1 ? GAP : 0;
      g.imageSmoothingEnabled = false; g.drawImage(name, (x / w) * name.width, (y / h) * name.height, ((wide + more) / w) * name.width, ((high + more) / h) * name.height, left, y, across + more, high + more);
      if (more) { g.fillStyle = 'rgba(20, 27, 45, 0.14)'; g.fillRect(x + wide, y, GAP, high + GAP); g.fillRect(x, y + high, wide, GAP); }
      continue;
    }
    if (!film?.strip) { g.fillStyle = '#16233c'; g.fillRect(left, y, across, high); continue; }
    // its question along the foot of it, where it is big enough to read, and over that as much of the film as fills what is left, from its middle
    const whole = high, caption = said > 0 && shown === 1 && film.words ? captionOf(g, film.words, { w: wide, h: high }) : null;
    if (caption) high = on(high - caption.high * said);
    const shape = wide / high, sw = shape > SHAPE ? FILM.wide : FILM.high * shape, sh = shape > SHAPE ? FILM.wide / shape : FILM.high;
    const moment = still ? film.frames - 1 : momentOf(i, now, film.frames, places.length), sx = (FILM.wide - sw) / 2, sy = moment * FILM.high + (FILM.high - sh) / 2, scale = (wide * sharp) / sw;
    if (quick || scale >= 3 || !scratch) { g.imageSmoothingEnabled = scale < 1; g.imageSmoothingQuality = quick ? 'low' : 'high'; g.drawImage(film.strip, sx, sy, sw, sh, left, y, across, high); }
    else {
      // small, a cell is a pixel and a bit: drawn bigger first and then down, so that no cell is wider than the next
      const big = Math.ceil(scale) + 1, s = scratch.getContext('2d');
      s.imageSmoothingEnabled = false; s.drawImage(film.strip, 0, moment * FILM.high, FILM.wide, FILM.high, 0, 0, FILM.wide * big, FILM.high * big);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(scratch, sx * big, ((FILM.high - sh) / 2) * big, sw * big, sh * big, left, y, across, high);
    }
    if (caption) writeCaption(g, caption, { x, y, w: wide, h: whole }, said);
  }
}

const FONT = "'Orange Kid'", CREAM = '#f8f7dd', NIGHT = '#0b1322';

/** `text` on lines no wider than `wide`, by how wide `g` draws it. */
function linesOf(g, text, wide) {
  const lines = [''];
  for (const word of text.split(' ')) { const on = lines.at(-1) ? `${lines.at(-1)} ${word}` : word; if (lines.at(-1) && g.measureText(on).width > wide) lines.push(word); else lines[lines.length - 1] = on; }
  return lines;
}

/** A film's question as it stands along the foot of its place, under the picture, as a reel says its words: { lines, size, high }, or null where there is no room to read it. */
export function captionOf(g, text, { w, h }) {
  if (w < 170) return null;
  const size = Math.round(Math.max(18, Math.min(38, w / 15))), pad = Math.round(size * 0.32), line = Math.round(size * 0.92);
  g.font = `${size}px ${FONT}`;
  const lines = linesOf(g, text, w - pad * 4), high = lines.length * line + pad * 1.8;
  return high > h * 0.5 ? null : { lines, size, pad, line, high };
}

/** Writes it, `said` of it up (0 to 1), in the place `x`, `y`, `w` by `h`. */
export function writeCaption(g, { lines, size, pad, line, high }, { x, y, w, h }, said = 1) {
  const top = y + h - high * said;
  g.save(); g.beginPath(); g.rect(x, top, w, high * said); g.clip();
  g.fillStyle = NIGHT; g.fillRect(x, top, w, high);
  g.font = `${size}px ${FONT}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = CREAM;
  lines.forEach((words, i) => g.fillText(words, x + pad * 1.6, top + pad * 0.6 + (i + 1) * line - size * 0.12));
  g.restore();
}

/**
 * Where a film pointed at comes forward to, on a wall `w` by `h`, from its own `place`: big enough to be seen and its question read, over its neighbours
 * and all on the wall. `under(wide)` is how high its question stands at a width. Null where it is as big as that already.
 */
export function forwardOf(place, w, h, under) {
  const wide = Math.round(Math.min(w * 0.72, 330, (h - under(330)) * SHAPE)), high = Math.round(wide / SHAPE + under(wide));
  if (place.w >= wide * 0.8) return null;
  const into = (v, most) => Math.round(Math.max(0, Math.min(most, v)));
  return { x: into(place.x + place.w / 2 - wide / 2, w - wide), y: into(place.y + place.h / 2 - high / 2, h - high), w: wide, h: high };
}

/** A star, a pixel to a letter: somebody's logo, before it is theirs. */
const STAR = ['......oo......', '......oo......', '.....oooo.....', '.....oooo.....', 'oooooooooooooo', '.oooooooooooo.', '..oooooooooo..', '...oooooooo...', '...oooooooo...', '..oooooooooo..', '..oooo..oooo..', '.ooo......ooo.', '.oo........oo.'];

/** The last picture of a reel with its maker's own name and logo on it, as big as the wall: painted on `canvas`, `w` by `h` of the page's pixels. */
export function paintName(canvas, w, h, sharp = 1) {
  canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
  const g = canvas.getContext('2d'); g.scale(sharp, sharp);
  g.fillStyle = '#ffcc4d'; g.fillRect(0, 0, w, h);
  g.font = `100px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // its letters are 0.72 of their size high, and 0.16 under the line
  const lines = w > h * 1.9 ? ['Your name here'] : ['Your name', 'here'], widest = Math.max(...lines.map((words) => g.measureText(words).width));
  const dot = Math.max(3, Math.floor((h * 0.26) / STAR.length)), star = STAR.length * dot, gap = h * 0.07, room = h * 0.86 - star - gap;
  const size = Math.min(((w * 0.88) / widest) * 100, room / (0.72 + (lines.length - 1) * 0.8)), tall = star + gap + size * (0.72 + (lines.length - 1) * 0.8), top = (h - tall) / 2;
  g.fillStyle = '#e8433f'; STAR.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'o') g.fillRect(Math.round(w / 2 - (row.length * dot) / 2) + x * dot, Math.round(top) + y * dot, dot, dot); }));
  g.font = `${size}px ${FONT}`; g.fillStyle = '#141b2d';
  lines.forEach((words, i) => g.fillText(words, w / 2, top + star + gap + size * (0.72 + i * 0.8)));
}

/** How long the screen takes to pull back, and what it shows by itself, once, to somebody who has touched nothing yet: which price, and for how long (ms). */
const PULLS_MS = 1100, TOUR = [[0, 2200], [1, 3400], [2, 6400], [1, 0]];
const LOOKS_MS = 2600, SAYS_MS = 260, ART = '/site/art/';

/**
 * Wakes the wall (`wall`, plansHtml in service/member.mjs) and has the prices in `list` work it: the one pointed at, come to with the keyboard, or
 * pressed, is lit, and its films play. Held still, it changes at once, and each film is its last picture. Gives back what to call once the prices
 * there have changed.
 */
export function startWall(wall, list) {
  const [canvas, front, small] = wall.querySelectorAll('canvas'), g = canvas.getContext('2d'), scratch = document.createElement('canvas'), named = document.createElement('canvas');
  scratch.width = FILM.wide * 5; scratch.height = FILM.high * 5;
  const films = Array.from({ length: PACKS.at(-1) }, () => ({ words: '', frames: 1, strip: null })), asked = new Set(), sizes = () => [...list.children].filter((one) => one.offsetParent), reelsOf = (one) => Math.min(films.length, Number(one?.querySelector('b').textContent) || 3);
  let lit = null, count = 0, from = [], to = [], began = 0, stood = 0, drew = 0, seen = [], size = [0, 0, 1], frame = 0, shown = true, tour = null, pointed = null, look = null, forget = 0;

  /** Fetches the packs the first `most` films are in, one after another. One that does not come is asked for again when it is next wanted. */
  const load = async (most) => {
    for (const [k, last] of PACKS.entries()) {
      const first = PACKS[k - 1] ?? 0;
      if (first >= most) return;
      if (asked.has(last)) continue;
      asked.add(last);
      try {
        const got = unpack(new Uint8Array(await (await fetch(`${ART}wall-${last}.films`)).arrayBuffer()));
        await Promise.all(got.map(async ({ words, png }, i) => {
          const strip = new Image();
          strip.src = `data:image/png;base64,${btoa(String.fromCharCode(...png))}`;
          await strip.decode();
          Object.assign(films[first + i], { words, strip, frames: strip.naturalHeight / FILM.high });
        }));
        if (k === 0 && count <= 3) size = [0, 0, 1];   // their questions are known now, and the room they want
        seen = []; wake();
      } catch { asked.delete(last); }
    }
  };
  const own = () => lit?.dataset.own !== undefined;
  const standing = (many) => placesOf(many, size[0], size[1], { under: (i, wide) => captionOf(g, films[i].words, { w: wide, h: 1e4 })?.high ?? 0 });
  const fit = () => {
    // fewer of the screen's own dots while it moves, when nobody can count them, so that a slow phone keeps up
    const w = canvas.clientWidth, h = canvas.clientHeight, sharp = Math.min(began && !calm() ? 1.5 : 3, devicePixelRatio || 1);
    if (!w || (size[0] === w && size[1] === h && size[2] === sharp)) return;
    const same = size[0] === w && size[1] === h;
    size = [w, h, sharp]; canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
    seen = [];
    if (same) return;
    named.width = 0;
    to = from = standing(reelsOf(lit)); began = 0;
  };
  const paint = (now) => {
    frame = 0;
    fit();
    const still = calm(), t = began ? (now - began) / PULLS_MS : 1, moving = t < 1 && !still;
    if (!moving && began) { began = 0; from = to; stood = now; seen = []; fit(); }
    if (!moving && own() && !named.width) paintName(named, ...size);
    if (moving || !seen.length || now - drew > 60) {
      const [w, h, sharp] = size;
      drew = now;
      const said = still ? 1 : moving ? clamp(1 - t * 6) : eased((now - stood) / SAYS_MS), places = moving ? placesAt(from, to, t) : to, turned = own() && !moving && !still && named.width ? (along) => turnedAt(along, now - stood) : () => 0;
      const stateOf = (i) => { const p = places[i], along = ((p.x + p.w / 2) / w + (p.y + p.h / 2) / h) / 2; return `${still ? 'end' : momentOf(i, now, films[i].frames, to.length)} ${turned(along)} ${Boolean(films[i].strip)}`; };
      const next = moving ? [] : to.map((_, i) => stateOf(i));
      paintWall(g, { w, h, sharp, films, places, now, still, scratch, quick: moving, name: named.width ? named : null, turned, said, only: moving || !seen.length ? null : (i) => next[i] !== seen[i] });
      seen = said < 1 ? [] : next;
    }
    if (shown && !document.hidden && (moving || !still)) wake();
  };
  const wake = () => { frame ||= requestAnimationFrame(paint); };

  /** Lights a price and has its films play; with none on the page, as where a card did not pay, three play and nothing is lit. */
  const show = (one = null) => {
    if (one === lit && count === reelsOf(one)) return;
    forward(null);
    const t = began ? (performance.now() - began) / PULLS_MS : 1, here = t < 1 ? placesAt(from, to, t) : to;
    lit?.removeAttribute('data-lit');
    lit = one; one?.setAttribute('data-lit', '');
    count = reelsOf(one);
    fit();
    if (!size[0]) return;
    to = standing(count); from = here.length ? here : to;
    began = here.length ? performance.now() : 0; seen = []; stood = performance.now();
    load(navigator.connection?.saveData ? count : films.length);
    if (!calm() && here.length) small.animate?.([{ transform: 'none' }, { transform: 'translateY(-14px)', offset: 0.35 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    wake(); face();
  };

  // the film pointed at, or tapped, comes forward with its question, and plays from its start
  let ahead = null, back = 0;
  const p = front.getContext('2d');
  const forward = (i) => {
    const film = films[i], [w, h, sharp] = size, place = to[i];
    const at = film?.strip && !began && !(own() && turnedAt(((place.x + place.w / 2) / w + (place.y + place.h / 2) / h) / 2, performance.now() - stood)) ? forwardOf(place, w, h, (wide) => captionOf(p, film.words, { w: wide, h })?.high ?? 0) : null;
    if (i === ahead?.i || (!at && !ahead)) return;
    front.hidden = !at;
    ahead = at && { i, at, since: performance.now() };
    if (!at) return;
    front.width = Math.round(at.w * sharp); front.height = Math.round(at.h * sharp);
    Object.assign(front.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.w}px`, height: `${at.h}px` });
    if (!calm()) front.animate?.([{ transform: `translate(${place.x + place.w / 2 - at.x - at.w / 2}px, ${place.y + place.h / 2 - at.y - at.h / 2}px) scale(${place.w / at.w})` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
    play();
  };
  const play = () => {
    if (!ahead) return;
    const { i, at, since } = ahead, gone = performance.now() - since;
    p.imageSmoothingEnabled = false;
    paintWall(p, { w: at.w, h: at.h, sharp: size[2], films: [films[i]], places: [{ x: 0, y: 0, w: at.w, h: at.h }], now: Math.min(gone, 4100), still: calm(), said: 1 });
    if (!calm() && gone < 4200) setTimeout(play, 90);
  };
  const filmAt = ({ clientX, clientY }) => { const box = canvas.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top; return to.findIndex((at) => x >= at.x && x < at.x + at.w + GAP && y >= at.y && y < at.y + at.h + GAP); };
  wall.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') forward(filmAt(e)); });
  wall.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') forward(null); });
  wall.addEventListener('click', (e) => { over(); const i = filmAt(e), again = i === ahead?.i && matchMedia('(hover: none)').matches; forward(again ? null : i); clearTimeout(back); if (matchMedia('(hover: none)').matches) back = setTimeout(forward, 6000, null); });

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
  const pick = (e) => { const one = e.target.closest?.('li'); if (one && list.contains(one)) { over(); show(one); } };
  list.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') pick(e); });
  list.addEventListener('focusin', pick);
  list.addEventListener('click', pick);
  const go = (step) => { const [which, stays] = TOUR[step], all = sizes(); show(all[Math.min(which, all.length - 1)]); if (stays) tour = setTimeout(go, stays, step + 1); };
  new ResizeObserver(() => { seen = []; wake(); }).observe(wall);
  new IntersectionObserver(([{ isIntersecting }]) => { shown = isIntersecting; if (shown) wake(); }).observe(wall);
  document.addEventListener('visibilitychange', () => wake());
  onComfortChange(() => { seen = []; wake(); face(); });
  document.fonts?.load(`20px ${FONT}`).then(() => { size = [0, 0, 1]; seen = []; wake(); }, () => {});
  const rest = () => { const all = sizes(); show(all[Math.min(1, all.length - 1)]); };
  if (calm()) rest(); else go(0);
  // the prices changed under it, as who is looking became known: what is lit is one of those there, and plays as many as it says now
  return () => { if (sizes().includes(lit)) show(lit); else { over(); rest(); } };
}
