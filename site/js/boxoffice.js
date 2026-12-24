// The prices page's picture (/plans): the ticket window of a little cinema at night, seen from the customer's side of the counter. Reelie is behind the
// glass, and as many small reels lie round him as the ticket being pointed at buys, one for one: 3, 40 or 100. The tickets themselves are the page's own
// (plansHtml, service/member.mjs), and lie on the counter this draws. One of its pixels is four of the page's (--u), as in every scene.

import { createKit } from '../../src/kit.js';
import { calm, onComfortChange } from './calm.js';

const INK = '#1a1a24', NIGHT = ['#0b1220', '#101a33', '#172448', '#22305c', '#33406f'];
const WALL = { base: '#7a2638', lit: '#96364a', dark: '#561a2a', deep: '#3a1120' }, GOLD = { lit: '#fff0b0', base: '#ffcc4d', dark: '#c98a12', deep: '#7d5410' };
const WOOD = ['#5a2f1a', '#6e3c20', '#854a27', '#9c5a2f', '#b56f3b', '#cc8a4e'];
const REEL_INKS = [['#ff7d6b', '#c03a3a', '#ffc4b5'], ['#ffcc4d', '#c98a12', '#fff0b0'], ['#55d6be', '#23917c', '#c0f5ea'], ['#8bb8ff', '#3f68c4', '#d9e7ff'], ['#c79bff', '#7a4bc0', '#ecdcff'], ['#ffa552', '#c4661a', '#ffdcb0']];
/** The colours of the `k`th small reel: mixed, the same each time, and never those of the one beside it. */
const inksOf = (k) => REEL_INKS[(k * 7 + Math.floor(k / 5) + 3 * Math.round(seeded(k * 3 + 2))) % REEL_INKS.length];
const SMALL = ['..kkk..', '.kllak.', 'kldadak', 'klakaak', 'kadadsk', '.kassk.', '..kkk..'];
const seeded = (n) => { const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };

/** Reelie, close enough to see his hat: rows of letters, made once. The rim is a reel's, with its five holes, and the face is where it always is. */
const R = 23;
const BIG = (() => {
  const size = R * 2 + 3, mid = R + 1, holes = [0, 1, 2, 3, 4].map((k) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5; return [mid + Math.cos(a) * 17.6, mid + Math.sin(a) * 17.6]; });
  return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (__, x) => {
    const dx = x - mid, dy = y - mid, far = Math.hypot(dx, dy), slope = (-dx - dy * 1.25) / R;   // lit from the upper left
    if (far > R + 0.6) return '.';
    if (far > R - 0.5) return 'k';
    if (far < 12.4) return far > 11.4 && slope < -0.45 ? 'o' : slope > 0.62 ? 'h' : slope < -0.6 ? 'o' : 'y';
    if (far < 13.5) return 'k';
    const [hx, hy] = holes.reduce((a, b) => (Math.hypot(x - b[0], y - b[1]) < Math.hypot(x - a[0], y - a[1]) ? b : a)), near = Math.hypot(x - hx, y - hy);
    if (near < 3.4) return x - hx + (y - hy) < -2.2 ? 'n' : 'd';
    if (near < 4.5) return x - hx + (y - hy) > 1.6 ? 'l' : 'q';
    if (far > R - 2.2) return slope > 0.3 ? 'w' : slope < -0.35 ? 'q' : 'f';
    return slope > 0.55 ? 'l' : slope < -0.5 ? 'm' : 'f';
  }).join(''));
})();
const INKS = { k: INK, w: '#f3f8fc', l: '#d6e2ee', f: '#aebfd1', m: '#8094ab', q: '#5d7089', d: '#2b3a52', n: '#18243a', y: '#ffcc4d', h: '#ffe591', o: '#eda935' };
const HAT = ['....kkkkkkkkkk....', '..kkrrrrrrrrrrkk..', '.krrssrrrrrrrrxxk.', 'krrssrrrrrrrrrxxxk', 'krrsrrrrrrrrrrrxxk', 'krrsrrrrryrrrrrxxk', 'kyyyyyyyyyyyyyyyok', 'kyhyhyhyhyhyhyyyok', '.kkoooooooooooookk'];
const HAT_INKS = { k: INK, r: '#d63a3a', s: '#ff8a78', x: '#98222f', y: '#ffcc4d', h: '#fff0b0', o: '#c98a12' };

/**
 * Where each of `n` small reels rests, in a booth `wide` across: [x from its middle, y up from the counter], every one there to be counted. A heap for a few, and
 * for many as wide as the booth, with a dip in the middle that leaves Reelie's whole face out of it (from `eyes` up, `clear` each side).
 */
export function heap(n, wide, { eyes = 18, clear = 15, room = 40 } = {}) {
  if (n < 6) return [-34, 32, 40, -41, 25].slice(0, n).map((x) => [Math.max(4 - wide / 2, Math.min(wide / 2 - 4, x)), 0]);
  const holds = (f) => [0, 1, 2].reduce((sum, row) => sum + Math.max(0, f - row * 3), 0);
  for (const [apart, up, brim] of [[6, 5, 0.62], [6, 4, 0.62], [5, 4, 0.62], [5, 4, 1], [5, 3, 1], [4, 3, 1]]) {   // closer together, and then up to the brim, until it is no taller than the room
    const most = Math.floor((wide - 7) / apart) + 1, out = [];
    let foot = Math.min(most, 6);
    while (foot < most && holds(foot) < n) foot++;
    const mound = holds(foot) >= n;
    for (let row = 0; out.length < n && row < 60; row++) {
      const across = mound ? foot - row * 3 : brim === 1 ? most - row % 2 : Math.max(Math.ceil(most * brim), foot - Math.floor(row * 0.8)), y = row * up;
      for (let k = 0; k < across && out.length < n; k++) {
        const x = Math.round((k - (across - 1) / 2) * apart);
        if (!mound && y + 7 > eyes && Math.abs(x) < clear) continue;
        out.push([x, y + (seeded(row * 17 + k * 3) > 0.6 ? 1 : 0)]);
      }
    }
    if (Math.max(...out.map(([, y]) => y)) + 7 <= (brim === 1 ? room : Math.min(room, 40))) return out;   // a heap, and never two towers
    if (apart === 4) return out.filter(([, y]) => y + 7 <= room);   // on the narrowest screens the window is full before they are all in
  }
  return [];
}

/**
 * The scene, `w` by `h`, `t` seconds in. `sign` is where the page's heading is ([x, y, w, h]) and `counter` how far down the counter begins. `reels` is how many
 * are in the booth and `fell` how many seconds ago they began to fall; `look` is where Reelie looks, each way from -1 to 1.
 */
export function boxOffice(px, w, h, t, { sign, counter, reels = 3, fell = 9, gone = null, look = [0, 0], glad = null, still = false, nobody = false } = {}) {
  const cx = Math.round(w / 2), [sx, sy, sw, sh] = sign, wall = Math.min(w + 4, Math.max(sw + 14, 190)), wx = cx - Math.round(wall / 2), top = sy + sh + 6, inside = Math.min(w - 14, 138), left = cx - Math.round(inside / 2), high = counter - top;
  // the night
  NIGHT.forEach((c, k) => { const y0 = Math.round((counter * k) / NIGHT.length), y1 = Math.round((counter * (k + 1)) / NIGHT.length); px.rect(c, 0, y0, w, y1 - y0); if (k) px.dither(c, 0, y0 - 4, w, 4, 0.5); });
  for (let k = 0; k < w * 0.5; k++) { const x = Math.floor(seeded(k + 1) * w), y = Math.floor(seeded(k * 3 + 7) * (counter - 22)), on = still || Math.sin(t * 1.3 + k * 2.1) > -0.75; if (on) px.rect(k % 6 ? '#8fa3c4' : '#fdf6e3', x, y, 1, 1); if (on && k % 23 === 0) { px.rect('#8fa3c4', x - 1, y, 3, 1); px.rect('#8fa3c4', x, y - 1, 1, 3); px.rect('#fdf6e3', x, y, 1, 1); } }
  // two lamps sweep the sky, as on a first night
  if (wx > 24) for (const side of [-1, 1]) {
    const lean = side * (0.62 + (still ? 0 : Math.sin(t * 0.22 + side) * 0.16)), from = cx + side * Math.round(wall / 2 - 12);
    for (let y = counter - 10; y >= 0; y--) { const up = counter - 10 - y, x = Math.round(from + up * lean), half = 3 + Math.round(up * 0.11); px.rect('rgba(255,236,180,0.07)', x - half - 3, y, half * 2 + 7, 1); px.rect('rgba(255,240,196,0.10)', x - half, y, half * 2 + 1, 1); }
  }
  // the hills on either side, and the pines on them
  const ridge = (x, base, amp, k) => Math.round(base - amp * (Math.sin(x / 31 + k) * 0.6 + Math.sin(x / 13 + k * 2) * 0.25 + 0.5));
  for (const [c, base, amp, k] of [['#1d2c56', counter - 12, 12, 1.2], ['#14204a', counter - 5, 9, 4.1], ['#0e1734', counter + 2, 8, 2.4]]) for (let x = 0; x < w; x++) { const y = ridge(x, base, amp, k); px.rect(c, x, y, 1, counter - y); }
  for (let x = 6; x < w; x += 9) { const k = seeded(x), y = ridge(x, counter - 5, 9, 4.1) + 2, tall = 9 + Math.floor(k * 7); if (k > 0.35) for (let r = 0; r < tall; r++) { const half = Math.floor(((r % 4) + r / 2.4) / 2); px.rect('#0e1734', x - half, y - tall + r, half * 2 + 1, 1); } }
  // the little cinema: its stepped front, up to a star
  for (const [k, dw, up] of [[0, 0, 0], [1, 22, 4], [2, 52, 8]]) { const x = wx + dw, y = sy - 9 - up, ww = wall - dw * 2; if (ww < 20) continue; px.rect(INK, x - 1, y - 1, ww + 2, counter - y + 1); px.rect(GOLD.dark, x, y, ww, 2); px.rect(GOLD.base, x, y, ww, 1); px.rect(WALL.base, x, y + 2, ww, counter - y - 2); if (k < 2) px.rect(WALL.lit, x, y + 2, ww, 1); }
  for (let y = sy - 6; y < counter; y += 4) { const odd = ((y - sy) / 4) % 2 ? 0 : 5; px.rect(WALL.dark, wx, y, wall, 1); for (let x = wx + odd; x < wx + wall; x += 10) px.rect(WALL.dark, x, y, 1, 4); }
  px.rect(WALL.deep, wx, sy + sh + 4, wall, 2);   // the sign's shadow
  for (const x of [wx, wx + wall - 5]) { px.rect(INK, x - 1, sy + sh + 4, 7, counter - sy - sh - 4); px.rect(GOLD.dark, x, sy + sh + 4, 5, counter - sy - sh - 4); px.rect(GOLD.base, x + 1, sy + sh + 4, 2, counter - sy - sh - 4); px.rect(GOLD.lit, x + 1, sy + sh + 4, 1, counter - sy - sh - 4); }
  // a poster on each side of the window, under its own lamp
  const room = left - 4 - (wx + 6);
  if (room > 15) for (const [side, x] of [[0, wx + 6 + Math.floor((room - 15) / 2)], [1, left + inside + 4 + Math.floor((room - 15) / 2)]]) {
    const y = top + (high > 90 ? 18 : 11), tall = Math.min(28, high - 20);
    px.rect(WALL.lit, x - 1, y - 5, 17, 3); px.rect(INK, x + 4, y - 7, 7, 3); px.rect(GOLD.base, x + 5, y - 7, 5, 2); px.rect('#fff6d0', x + 5, y - 5, 5, 1);
    px.rect(INK, x - 1, y - 2, 17, tall + 4); px.rect(GOLD.base, x, y - 1, 15, tall + 2); px.rect(GOLD.dark, x + 14, y - 1, 1, tall + 2); px.rect(GOLD.dark, x, y + tall, 15, 1);
    if (side) { // the deep: a whale under a boat
      px.rect('#8bcff5', x + 1, y, 13, 8); px.rect('#24617e', x + 1, y + 8, 13, tall - 8); px.rect('#17465f', x + 1, y + 18, 13, tall - 18); px.rect('#d63a3a', x + 5, y + 6, 6, 2); px.rect('#fdf6e3', x + 7, y + 2, 1, 4); px.rect('#fdf6e3', x + 8, y + 3, 2, 3);
      px.rect('#0f2f45', x + 3, y + 13, 9, 5); px.rect('#0f2f45', x + 2, y + 14, 11, 3); px.rect('#b7c3d9', x + 3, y + 17, 7, 1); px.rect('#ffffff', x + 4, y + 14, 1, 1); px.rect('#0f2f45', x + 12, y + 11, 1, 3); px.rect('#0f2f45', x + 13, y + 11, 1, 1);
    } else { // the volcano
      px.rect('#2b2a52', x + 1, y, 13, tall); px.rect('#ff8c2a', x + 6, y + 2, 3, 9); px.rect('#ffcc4d', x + 7, y + 4, 1, 7); px.rect('#ff8c2a', x + 4, y + 3, 1, 2); px.rect('#ff8c2a', x + 10, y + 4, 1, 2); px.rect('#d63a3a', x + 3, y + 7, 1, 1); px.rect('#d63a3a', x + 11, y + 8, 1, 1);
      for (let r = 0; r < tall - 11; r++) { const half = Math.min(6, 2 + Math.floor(r / 2.5)); px.rect('#6a3a2a', x + 7 - half, y + 11 + r, half * 2 + 1, 1); px.rect('#8a4f3a', x + 7 - half, y + 11 + r, 2, 1); } px.rect('#ff8c2a', x + 6, y + 11, 3, 1); px.rect('#ff8c2a', x + 8, y + 12, 1, 6); px.rect('#ff8c2a', x + 5, y + 12, 1, 3);
    }
  }
  // the window: its gold frame, and the warm room behind the glass
  const arch = 5, frame = (c, g) => { for (let k = 0; k <= arch; k++) { const cut = [5, 3, 2, 1, 1, 0][k]; px.rect(c, left - g + cut, top - g + k, inside + g * 2 - cut * 2, 1); } px.rect(c, left - g, top - g + arch + 1, inside + g * 2, high + g - arch - 1); };
  frame(INK, 4); frame(GOLD.dark, 3); frame(GOLD.base, 2); frame(INK, 1); frame('#b8692f', 0);
  px.clip([[left, top, inside, high]], () => {
    for (const [c, rx, ry] of [['#cd7f38', 0.56, 1.02], ['#e09a48', 0.44, 0.84], ['#f0b45c', 0.32, 0.66], ['#fbcd78', 0.21, 0.5]]) for (let y = 0; y < high; y++) { const f = 1 - ((y - high * 0.42) / (high * ry)) ** 2; if (f <= 0) continue; const half = Math.round(inside * rx * Math.sqrt(f)); px.rect(c, cx - half, top + y, half * 2, 1); }
    for (let x = left + 3; x < left + inside; x += 8) for (let y = top + 12; y < counter; y += 6) px.rect('#a85c28', x + ((y - top) % 12 ? 4 : 0), y, 1, 1);   // the paper on its wall
    // a shelf on each side, and what a cinema keeps on it: tins of film, and rolls of tickets
    const wide = Math.round((inside - 62) / 2);
    if (wide > 20) for (const shelf of [counter - Math.min(26, Math.round(high * 0.46)), ...(high > 84 ? [counter - 58] : []), ...(high > 124 ? [counter - 90] : [])]) for (const side of [-1, 1]) {
      const x = side < 0 ? left : left + inside - wide; px.rect(INK, x, shelf, wide, 4); px.rect('#8a4f2a', x, shelf, wide, 3); px.rect('#c07a3e', x, shelf, wide, 1); px.rect('#7c3f1c', x, shelf + 4, wide, 1);
      let at = x + 2; for (let k = 0; at + 9 < x + wide; k++) { if ((k + (side > 0 ? 1 : 0) + (counter - shelf > 40 ? 1 : 0)) % 2) { const y = shelf - 9; px.circle(INK, at + 4, y + 4, 5); px.circle(['#55d6be', '#ff9c86', '#ffcc4d'][(k + (counter - shelf > 40 ? 2 : 0)) % 3], at + 4, y + 4, 4); px.circle('#fff6da', at + 4, y + 4, 2); px.rect(INK, at + 4, y + 4, 1, 1); at += 12; } else { for (let r = 0; r < 3; r++) { const y = shelf - 4 * (r + 1) + r; px.rect(INK, at, y - 1, 13, 5); px.rect('#8094ab', at + 1, y, 11, 3); px.rect('#cfdbe7', at + 1, y, 8, 1); px.rect(['#d63a3a', '#3f68c4', '#23917c'][(r + k) % 3], at + 4, y + 1, 5, 2); } at += 16; } }
    }
    if (high > 84) { const y = top + Math.min(26, high - 74); px.rect(INK, cx, top, 1, y - top); px.rect(INK, cx - 8, y, 17, 6); px.rect('#23917c', cx - 7, y + 1, 15, 4); px.rect('#55d6be', cx - 7, y + 1, 5, 3); px.rect('#fff6d0', cx - 4, y + 5, 9, 2); for (let k = 0; k < 12; k++) px.rect('rgba(255,246,208,0.16)', cx - 6 - k, y + 7 + k, 13 + k * 2, 1); }   // a lamp, where the ceiling is high
    const falls = reels > 60 ? 1.5 : 1, down = still ? 1 : Math.min(1, fell / falls), low = Math.max(0, Math.min(8, R * 2 + 12 - high)), rise = Math.round((reels > 20 ? 8 + low : 0) * down) - low, merry = glad !== null && glad < 1.2 && !still, bob = still ? 0 : merry ? -Math.round(5 * Math.abs(Math.sin(glad * 7))) : Math.round(Math.sin(t * 2.2));
    if (!nobody) {
      const rx = cx - R - 1, ry = counter - R * 2 + 3 - rise + bob, fx = cx, fy = ry + R + 1;
      px.sprite(BIG, rx, ry, 1, false, INKS);
      px.sprite(HAT, cx - 9 + 2, ry - 6, 1, false, HAT_INKS);
      const [lx, ly] = [Math.round(look[0] * 2), Math.round(look[1] * 2)], wide = reels > 60 && down > 0.5 && !merry, shut = !still && t % 4.1 > 3.95;
      for (const s of [-1, 1]) {
        const ex = fx + s * 5 - 1 + lx, ey = fy - 5 + ly;
        if (merry) { px.rect(INK, ex, ey + 1, 3, 1); px.rect(INK, ex - 1, ey + 2, 1, 2); px.rect(INK, ex + 3, ey + 2, 1, 2); } else if (shut) px.rect(INK, ex - 1, ey + 3, 5, 1); else { px.rect(INK, ex, ey, 3, wide ? 6 : 5); px.rect('#ffffff', ex, ey, 1, 2); }
        px.rect('#f08a4a', fx + s * 8 - 1, fy + 2, 3, 2);
      }
      if (wide) { px.rect(INK, fx - 2, fy + 4, 5, 4); px.rect('#a3303a', fx - 1, fy + 5, 3, 2); } else { px.rect(INK, fx - 4, fy + 3, 1, 1); px.rect(INK, fx + 4, fy + 3, 1, 1); px.rect(INK, fx - 3, fy + 4, 7, 1); px.rect('#a3303a', fx - 2, fy + 5, 5, 1); px.rect(INK, fx - 1, fy + 6, 3, 1); }
    }
    // those of the ticket before drop out of sight, and then come this one's, each to its own place
    if (gone && !still && gone.since < 0.3) for (const [k, [x, y]] of heap(gone.reels, inside - 4, { room: high - 2 }).entries()) { const [a, d, l] = inksOf(k); px.sprite(SMALL, cx + x - 3, counter - 7 - y + Math.round((gone.since / 0.3) ** 2 * (high * 0.9)), 1, false, { k: INK, a, d, l, s: d }); }
    const lie = heap(reels, inside - 4, { room: high - 2 }), n = lie.length;
    lie.map(([x, y], k) => [x, y, k]).sort((a, b) => b[1] - a[1]).forEach(([x, y, k]) => {
      const began = (k / n) * falls * 0.7, age = still ? 9 : fell - began; if (age < 0) return;
      const from = -(counter - top) - 8, rest = -7 - y, drop = Math.min(1, age / 0.42), at = rest + (from - rest) * (1 - drop * drop), [a, d, l] = inksOf(k);
      px.sprite(SMALL, cx + x - 3, counter + Math.round(at), 1, false, { k: INK, a, d, l, s: d });
    });
  });
  // the striped pelmet over it
  for (let x = 0; x < inside; x += 8) { const c = (x / 8) % 2 ? '#fff1d2' : '#d63a3a', dark = (x / 8) % 2 ? '#dcc59a' : '#98222f', ww = Math.min(8, inside - x); px.rect(INK, left + x, top, ww, 10); px.rect(c, left + x, top, ww, 7); px.rect(dark, left + x + ww - 2, top, 1, 7); px.rect(c, left + x + 1, top + 7, Math.max(0, ww - 3), 1); px.rect(c, left + x + 2, top + 8, Math.max(0, ww - 5), 1); px.rect(dark, left + x, top, ww, 2); }
  for (let k = 0; k < Math.min(26, high - 14); k++) { px.rect('rgba(255,255,255,0.28)', left + inside - 12 - Math.floor(k / 2), top + 12 + k, 3, 1); if (k < 18) px.rect('rgba(255,255,255,0.2)', left + inside - 6 - Math.floor(k / 2), top + 14 + k, 1, 1); }   // the shine of the glass
  // the sign, lit from inside, with its lamps running round it
  px.rect(INK, sx - 6, sy - 6, sw + 12, sh + 12); px.rect('#a3303a', sx - 5, sy - 5, sw + 10, sh + 10); px.rect('#d4504a', sx - 5, sy - 5, sw + 10, 1); px.rect('#7a1f2c', sx - 5, sy + sh + 4, sw + 10, 1);
  px.rect(INK, sx - 1, sy - 1, sw + 2, sh + 2); px.rect('#ffe7a8', sx, sy, sw, sh); px.rect('#fff6da', sx + 2, sy + 1, sw - 4, sh - 2);
  const lamps = [], step = 6, along = Math.floor((sw + 6) / step), up = Math.max(1, Math.floor((sh + 6) / step)), sp = (sw + 6) / along, su = (sh + 6) / up;
  for (let k = 0; k < along; k++) lamps.push([sx - 4 + Math.round(k * sp), sy - 4]); for (let k = 0; k < up; k++) lamps.push([sx + sw + 2, sy - 4 + Math.round(k * su)]);
  for (let k = along; k > 0; k--) lamps.push([sx - 4 + Math.round(k * sp), sy + sh + 2]); for (let k = up; k > 0; k--) lamps.push([sx - 4, sy - 4 + Math.round(k * su)]);
  lamps.forEach(([x, y], k) => { const on = (k + (still ? 0 : Math.floor(t * 2))) % 3; px.rect(on ? '#ffd766' : '#ffffff', x, y, 2, 2); if (!on) px.rect('#fff0b0', x, y, 2, 1); });
  // the counter you stand at: boards that widen as they come nearer, in the light of the window
  const deep = h - counter; let y = counter, board = 5;
  for (let k = 0; y < h - 7; k++, board = Math.round(board * 1.32)) {
    const tall = Math.min(board, h - 7 - y);
    px.rect(WOOD[2], 0, y, w, tall);
    for (const [c, share] of [[WOOD[3], 0.92], [WOOD[4], 0.62]]) { const half = Math.round(Math.min(w / 2, (inside * share) / 1.4 + (y - counter) * 0.8)); px.rect(c, cx - half, y, half * 2, tall); for (let q = 0; q < tall; q++) { const e = Math.floor(seeded(q + y * 3) * 7); px.rect(c, cx - half - e, y + q, e, 1); px.rect(c, cx + half, y + q, e, 1); } }
    for (let q = 0; q < w / 9; q++) { const gx = Math.floor(seeded(q * 5 + k * 31) * w), gy = y + 1 + Math.floor(seeded(q * 7 + k * 13) * Math.max(1, tall - 2)), near = Math.abs(gx - cx) < inside * 0.44 + (y - counter) * 0.8; px.rect(near ? WOOD[3] : WOOD[1], gx, gy, 5 + Math.floor(seeded(q + k) * 12), 1); }
    px.rect(WOOD[0], 0, y + tall - 1, w, 1); px.rect(WOOD[4], 0, y, w, 1);
    y += tall;
  }
  px.rect('#2c150c', 0, counter, w, 1); px.rect(WOOD[0], 0, counter + 1, w, 1);
  // the brass dish under the glass
  if (deep > 20) { px.rect(INK, cx - 13, counter - 1, 27, 5); px.rect(GOLD.dark, cx - 12, counter, 25, 3); px.rect(GOLD.deep, cx - 9, counter, 19, 2); px.rect(GOLD.base, cx - 12, counter, 3, 2); px.rect(GOLD.lit, cx - 11, counter + 3, 22, 1); px.rect(INK, cx - 11, counter + 4, 23, 1); }
  px.rect(WOOD[5], 0, h - 7, w, 1); px.rect(WOOD[1], 0, h - 6, w, 3); px.rect(WOOD[0], 0, h - 3, w, 3); px.rect('#2c150c', 0, h - 1, w, 1);
}

const UNIT = 4, SHOW = [[0.9, 0], [3.4, 1], [6.2, 2], [10.5, 0]];   // once, as the page opens: each ticket in turn, in seconds, with its reels

const TEAR_MS = 420, tearing = new WeakMap();
/** Tears off the end of the ticket that `key` is on (site.css): a copy of it goes, with the words it had, and the key itself is there again behind it, for what it has to say. */
function tear(key) {
  const one = key.closest('.ticket'), end = key.cloneNode(true);
  end.classList.add('is-torn');
  for (const name of ['href', 'data-choose', 'id']) end.removeAttribute(name);
  end.setAttribute('aria-hidden', 'true'); end.setAttribute('tabindex', '-1');
  one.append(end); one.classList.add('is-tearing');
  one.dispatchEvent(new CustomEvent('torn', { bubbles: true }));
  const off = new Promise((done) => { setTimeout(done, TEAR_MS); });
  tearing.set(key, off);
  setTimeout(() => { end.remove(); one.classList.remove('is-tearing'); tearing.delete(key); }, TEAR_MS + 60);
  return off;
}

/** Gives back once the end that `key` was pressed on is off, and at once where nothing is being torn. */
export const torn = (key) => tearing.get(key) ?? Promise.resolve();

/** Wakes the scene behind the tickets: `canvas` fills their section. The ticket pointed at, or come to by the keyboard, lifts (site.css), and its reels fall. */
export function startBoxOffice(canvas) {
  const g = canvas.getContext('2d'), px = createKit(g), section = canvas.parentElement, $ = (which) => section.querySelector(which);
  const tickets = () => [...section.querySelectorAll('.ticket')].filter((one) => one.getClientRects().length), begun = performance.now();
  let w = 0, h = 0, on = null, since = 0, gone = null, seen = false, taken = false, pointer = null, glad = null, ticking = false;
  const calls = (one) => Number(one?.dataset.reels) || 0;
  const point = (one) => {
    if (one === on || !one) return;
    if (on) { delete on.dataset.on; gone = { reels: calls(on), at: performance.now() }; }
    on = one; since = performance.now() + (gone ? 220 : 0);
    if (!calm()) on.dataset.on = '';
    paint();
  };
  const paint = (now = performance.now()) => {
    if (!w) return;
    const box = canvas.getBoundingClientRect(), of = (el) => { const r = el.getBoundingClientRect(); return [Math.round((r.left - box.left) / UNIT), Math.round((r.top - box.top) / UNIT), Math.round(r.width / UNIT), Math.round(r.height / UNIT)]; };
    const sign = of($('h1')), desk = $('#plans-pick:not([hidden])'); if (!desk) return;
    const counter = of(desk)[1] - 3, still = calm(), face = [w / 2, counter - 20];
    const at = pointer && now - pointer.when < 6000 ? [(pointer.x - box.left) / UNIT, (pointer.y - box.top) / UNIT] : on ? of(on).slice(0, 2).map((v, k) => v + of(on)[k + 2] / 2) : null;
    const look = at && !still ? at.map((v, k) => Math.max(-1, Math.min(1, (v - face[k]) / (k ? 26 : 40)))) : [0, 0.4];
    g.setTransform(UNIT, 0, 0, UNIT, 0, 0); g.imageSmoothingEnabled = false;
    boxOffice(px, w, h, still ? 1 : (now - begun) / 1000, { sign, counter, reels: on ? calls(on) : 0, fell: (now - since) / 1000, gone: gone && { reels: gone.reels, since: (now - gone.at) / 1000 }, look, glad: glad === null ? null : (now - glad) / 1000, still });
  };
  const size = () => {
    const box = canvas.getBoundingClientRect(), width = Math.round(box.width), height = Math.round(box.height);
    if (!width || !height) return;
    if (width !== canvas.width || height !== canvas.height) Object.assign(canvas, { width, height });
    w = Math.ceil(width / UNIT); h = Math.ceil(height / UNIT); paint();
  };
  const tick = () => {
    if (ticking || calm()) return;
    ticking = true; let last = 0;
    const frame = (now) => {
      if (!seen || calm() || document.hidden) { ticking = false; return; }
      requestAnimationFrame(frame);
      const lively = now - since < 2200 || (glad && now - glad < 1300) || (pointer && now - pointer.when < 400);
      if (now - last < (lively ? 32 : 125)) return;
      last = now;
      if (!taken) { const due = SHOW.filter(([s]) => (now - begun) / 1000 > s).pop(); if (due) { const all = tickets(); point(all[Math.min(due[1], all.length - 1)]); } }
      paint(now);
    };
    requestAnimationFrame(frame);
  };
  const theirs = (e) => { const one = e.target.closest?.('.ticket'); if (one) { taken = true; point(one); } };
  for (const what of ['pointerover', 'pointerdown', 'focusin']) section.addEventListener(what, theirs);
  section.addEventListener('torn', () => { glad = performance.now(); });
  // the free one is a link: it is torn off first, and then followed; pressed so as to open somewhere else, it is left to the browser
  section.addEventListener('click', (e) => {
    const key = e.target.closest?.('.ticket-tear');
    if (!key || calm() || tearing.has(key) || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const off = tear(key);
    if (!key.href) return;
    e.preventDefault();
    off.then(() => location.assign(key.href));
  }, { capture: true });
  const looks = (e) => { pointer = { x: e.clientX, y: e.clientY, when: performance.now() }; };
  addEventListener('pointermove', looks, { passive: true });
  addEventListener('pointerdown', looks, { passive: true });
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; tick(); }).observe(canvas);
  new ResizeObserver(size).observe(canvas);
  document.addEventListener('visibilitychange', tick);
  onComfortChange(() => { if (calm()) { taken = true; delete on?.dataset.on; } paint(); tick(); });
  if (calm()) on = tickets()[0] ?? null;
  size();
}
