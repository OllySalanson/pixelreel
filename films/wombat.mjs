// A film for whoever came for fun: the wombat, whose poo is square, and the people who went to find out why.
// Checked at its source: P. J. Yang and others, "Intestines of non-uniform stiffness mold the corners of wombat feces", Soft Matter 17 (2021), 475 to 488, and the Ig Nobel prize list for 2019 (physics).
import { K, R, bands, bubble, clamp, ease, land, lerp, moved, number, some } from './tools.mjs';

const FUR = '#a07d62', LIGHT = '#bd9a7c', DARK = '#7b5c47', POO = ['#6b4c28', '#8d6838', '#4a331a'];
const SKIES = [[12, '#7ec8ea'], [12, '#9ad6ee'], [20, '#c4e8ef']];

/** One of them, its face on, its top left corner at x, y: `n` cells each way, in `c` (front, top, side). */
function cube(px, x, y, n, c = POO) {
  x = R(x); y = R(y);
  const d = Math.max(2, R(n / 3));
  px.outlined(() => { px.poly([[x, y], [x + d, y - d], [x + n + d - 1, y - d], [x + n - 1, y]], c[1]); px.poly([[x + n, y], [x + n + d - 1, y - d], [x + n + d - 1, y + n - d], [x + n, y + n - 1]], c[2]); px.rect(x, y, n, n, c[0]); });
  px.rect(x, y, n, 1, c[1]); px.rect(x + 1, y + 2, 1, n > 7 ? 3 : 2, c[1]);
}
/** And one as nobody's wombat makes it: round, turned by `a`. */
function ball(px, x, y, r, a = 0, c = POO) {
  px.outlined(() => px.ellipse(x, y, r, r, c[0]));
  px.ellipse(x - r * 0.3, y - r * 0.35, r * 0.45, r * 0.4, c[1]); px.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, 1, 1, c[2]); px.ellipse(x - Math.cos(a) * r * 0.55, y - Math.sin(a) * r * 0.55, 0.5, 0.5, c[2]);
}

/** A wombat from the side, its feet on y: `way` 1 looking right, `eyes` 'open', 'shut', 'tight', 'back' or 'us', `up` how far its behind is lifted, `smile`. */
function wombat(px, x, y, { way = 1, eyes = 'open', up = 0, step = 0, smile = false, shake = 0, nod = 0 } = {}) {
  x = R(x + shake); y = R(y);
  const X = (d) => x + way * d, box = (d, j, w, h, c) => px.rect(way > 0 ? x + d : x - d - w + 1, y - j, w, h, c), hy = y - 20 + nod;
  px.outlined(() => {
    for (const [d, k, c] of [[-13, 1, DARK], [12, -1, DARK], [-20, -1, FUR], [5, 1, FUR]]) box(d + R(Math.sin(step + (k > 0 ? 0 : Math.PI)) * 2), 8, 7, 8, c);
    px.ellipse(X(-1), y - 17 - up / 2, 23, 13, FUR); px.ellipse(X(-14), y - 16 - up, 12, 12, FUR);
    px.poly([[X(14), hy - 10], [X(15), hy - 15], [X(20), hy - 11]], FUR); px.poly([[X(25), hy - 10], [X(28), hy - 15], [X(31), hy - 8]], FUR);
    px.ellipse(X(22), hy, 12, 10, FUR); px.ellipse(X(31), hy + 4, 6, 5, LIGHT);
  });
  px.ellipse(X(-3), y - 24 - up / 2, 17, 4, LIGHT); px.ellipse(X(-15), y - 23 - up, 7, 3, LIGHT); px.ellipse(X(-2), y - 7, 16, 2, DARK);
  px.ellipse(X(21), hy - 6, 7, 2, LIGHT); px.rect(X(way > 0 ? 16 : 17), hy - 12, 2, 2, '#d59a8a'); px.rect(X(way > 0 ? 27 : 28), hy - 12, 2, 2, '#d59a8a');
  for (let i = 0; i < 9; i++) px.rect(X(-18 + i * 4), y - 17 + (i % 3) * 3, 2, 1, i % 2 ? DARK : LIGHT);
  px.outlined(() => px.ellipse(X(35), hy + 1, 2, 3, '#3a2a2a')); px.set(X(35), hy - 1, '#8a7070');
  if (smile) { px.line(X(27), hy + 7, X(32), hy + 8, K); px.set(X(26), hy + 6, K); } else px.rect(way > 0 ? X(28) : X(32), hy + 8, 5, 1, K);
  if (eyes === 'shut' || eyes === 'tight') { px.rect(way > 0 ? X(23) : X(27), hy - 2, 5, 1, K); if (eyes === 'tight') { px.line(X(23), hy - 4, X(27), hy - 2, K); px.line(X(23), hy, X(27), hy - 2, K); } }
  else { px.ellipse(X(25), hy - 2, 3, 3, K); px.ellipse(X(25), hy - 2, 2, 2, '#ffffff'); px.rect(X(eyes === 'back' ? 23 : eyes === 'us' ? 25 : 26) - (way > 0 ? 0 : 1), hy - 3, 2, 3, K); }
}

/** Its own country: red ground, gum trees and a long way to see. */
function bush(px, from = 0) {
  bands(px, 0, SKIES);
  const far = from * 0.3;
  for (let i = -1; i < 6; i++) px.ellipse(i * 34 - (far % 34), 45, 22, 9 + (((i + Math.floor(far / 34)) % 2) + 2) % 2 * 4, '#a9b98a');
  px.rect(0, 42, px.W, 19, '#cf7d4a'); px.rect(0, 42, px.W, 1, '#e39a63');
  for (let i = 0; i < 44; i++) { const x = ((some(i) * 160 - from) % 160 + 160) % 160 - 10; px.rect(x, 44 + some(i + 60) * 16, 3, 1, i % 2 ? '#e39a63' : '#b2633a'); }
}
function gum(px, x, foot, tall) {
  px.outlined(() => { px.poly([[x - 2, foot], [x, foot - tall], [x + 3, foot - tall], [x + 4, foot]], '#e9dfcf'); px.line(x + 1, foot - tall * 0.55, x + 10, foot - tall * 0.85, '#e9dfcf', 2); });
  px.rect(x, foot - tall * 0.5, 2, 4, '#c2b098');
  for (const [i, j, a, b] of [[-7, -2, 9, 5], [7, -5, 10, 6], [14, 3, 7, 4]]) { px.outlined(() => px.ellipse(x + i, foot - tall + j, a, b, '#5f9468')); px.ellipse(x + i - 2, foot - tall + j - 2, a - 4, b - 3, '#7fb27f'); }
}

/** Two of the people who went to find out: standing, 34 cells high, in white coats, their feet on y. `back` how far they have turned to look behind them. */
function scientist(px, x, y, who, { way = -1, back = false, down = false, hand = 0, sad = false, hold = null, shut = false } = {}) {
  const [skin, shade, hair] = [['#8a5a3c', '#6d442c', '#1f1a20'], ['#f2c49e', '#d79a72', '#c9702f']][who];
  x = R(x); y = R(y);
  const X = (d) => x + way * d, face = back ? -way : way, F = (d) => x + face * d;
  px.outlined(() => {
    px.rect(x - 5, y - 7, 4, 7, '#3b4260'); px.rect(x + 1, y - 7, 4, 7, '#4a5278'); px.rect(X(4) - 3, y - 2, 6, 2, K); px.rect(X(-1) - 3, y - 2, 6, 2, K);
    px.poly([[x - 6, y - 21], [x + 6, y - 21], [x + 7, y - 6], [x - 7, y - 6]], '#f7f8fb'); px.ellipse(X(-5), y - 11, 4, 4, '#f7f8fb');
    if (who === 0) { px.ellipse(F(-1), y - 29, 8, 8, hair); px.ellipse(F(-7), y - 35, 3, 3, hair); }
    px.ellipse(x, y - 28, 7, 7, skin); px.ellipse(F(7), y - 26, 1, 1, skin);
    if (who === 1) { px.poly([[x - 7, y - 30], [x - 6, y - 36], [x + 1, y - 38], [x + 7, y - 35], [x + 7, y - 31], [x, y - 33]], hair); }
  });
  if (who === 0) { px.rect(x - 6, y - 35, 12, 3, hair); px.rect(F(-6) - 1, y - 33, 3, 8, hair); }
  px.poly([[X(-3), y - 21], [X(-7), y - 6], [X(-2), y - 6], [X(-1), y - 21]], '#d5d9e6'); px.rect(x - 1, y - 21, 3, 5, who ? '#4d9be6' : '#f2a63a'); px.rect(X(2) - 1, y - 14, 3, 2, '#d5d9e6');
  // glasses, eyes and mouth, all to the front of the face
  const ex = F(3), ey = y - 28 + (down ? 1 : 0);
  if (shut) px.rect(ex - 2, ey, 4, 1, K); else { px.ellipse(ex, ey, 2, 2, '#ffffff'); px.rect(ex + (face > 0 ? 0 : -1), ey + (down ? 1 : -1), 2, 2, K); }
  if (who) { px.rect(F(-4) - 2, ey - 1, 5, 1, K); px.rect(ex - 3, ey - 3, 7, 1, K); px.rect(ex - 3, ey + 3, 7, 1, K); px.rect(ex - 3, ey - 2, 1, 5, K); px.rect(ex + 3, ey - 2, 1, 5, K); }
  px.rect(ex - 1, y - 23, 4, 1, sad ? K : '#7a2f33'); px.rect(F(0) - 1, y - 25, 2, 1, shade);
  // an arm: down, or up to `hand` (0 to 1), or round behind
  const hx = back ? X(-9) : X(lerp(5, 13, hand)), hy = back ? y - 11 : y - lerp(9, 24, hand);
  px.outlined(() => { px.line(X(1), y - 18, hx, hy, '#e9ecf4', 4); px.ellipse(hx, hy, 2, 2, skin); });
  if (hold) hold(hx, hy);
}

/** 1: the animal, and what it does. */
function first(px, s) {
  bush(px); gum(px, 92, 46, 34);
  const drops = [0.62, 2.5, 3.5], going = drops.some((d) => s > d - 0.45 && s < d), just = drops.some((d) => s >= d && s < d + 0.25);
  drops.forEach((d, i) => {
    if (s < d) return;
    const u = s - d, top = 47 - i * 11, y = u < 0.28 ? lerp(34, top, (u / 0.28) ** 2) : top - Math.abs(Math.sin((u - 0.28) * 11)) * 5 * Math.max(0, 1 - (u - 0.28) * 2.4), x = lerp(28, 9, clamp(u / 0.28));
    cube(px, x, y, 10);
  });
  const later = s > 4.0;
  wombat(px, 57, 57, { eyes: going ? 'tight' : later ? 'us' : s < 1.0 ? 'us' : s < 2.0 || s > 3.7 ? 'back' : 'us', up: going ? 2 : just ? 4 : 0, shake: going ? (Math.sin(s * 60) > 0 ? 1 : 0) : 0, smile: !going, nod: going ? 1 : 0 });
  if (going) for (const [i, j] of [[88, 14], [94, 19], [97, 27]]) px.rect(i + (Math.sin(s * 40) > 0 ? 1 : 0), j, 2, 2, '#ffffff');
  if (s < 1.5) px.label('a wombat', 52, 16);
  else px.label('its poo', 17, s > 3.75 ? 12 : s > 2.75 ? 22 : 33);
  if (s > 4.2) for (const [i, j] of [[4, 20], [28, 26], [6, 40]]) { px.rect(i - 1, j, 3, 1, '#ffffff'); px.rect(i, j - 1, 1, 3, '#ffffff'); }
}

/** 2: the scan. */
function scan(px, s) {
  px.rect(0, 0, px.W, 61, '#bfe0e2'); px.rect(0, 0, px.W, 9, '#d8eff0'); px.rect(0, 50, px.W, 11, '#8fb9bf'); px.rect(0, 50, px.W, 1, '#6f9ca4');
  for (let i = 0; i < 9; i++) px.rect(i * 13 + 4, 9, 1, 41, '#aed3d6');
  // the machine: a wide white ring, and its patient in it
  px.outlined(() => { px.ellipse(23, 29, 22, 25, '#f4f7fb'); px.rect(6, 50, 34, 7, '#dfe6f0'); }); px.ellipse(23, 29, 20, 23, '#dfe6f0'); px.ellipse(23, 29, 18, 21, '#f4f7fb');
  px.outlined(() => px.ellipse(23, 31, 16, 17, '#1d2942'));
  const turn = s * 5; if (s < 3.6) for (let i = 0; i < 6; i++) { const a = turn + i * 0.24; px.rect(22.5 + Math.cos(a) * 18.5, 29 + Math.sin(a) * 21, 2, 2, i > 3 ? '#4fe08a' : '#a9f0c4'); }
  const inn = land(s, 0, 0.9), big = lerp(1.12, 0.92, inn), cross = s > 3.6, y = 35 + (1 - inn) * 5;
  px.outlined(() => { for (const d of [-9, 9]) px.ellipse(23 + d * big, y - 11 * big, 3, 4, FUR); px.ellipse(23, y, 13 * big, 11 * big, FUR); });
  px.ellipse(23, y - 6, 8, 2, LIGHT); px.ellipse(23, y + 4, 7, 5, LIGHT);
  px.outlined(() => px.ellipse(23, y + 1, 4, 3, '#3a2a2a')); px.rect(21, y - 1, 2, 1, '#8a7070'); px.rect(20, y + 7, 7, 1, K);
  for (const d of [-8, 7]) { px.ellipse(23 + d, y - 3, 3, 3, '#ffffff'); px.rect(23 + d + (cross ? 1 : 0), y - 4 + (cross ? 0 : 1), 2, 3, K); }
  if (cross) { px.line(11, y - 8, 18, y - 5, K, 2); px.line(34, y - 8, 27, y - 5, K, 2); } else { px.rect(12, y - 8, 6, 1, K); px.rect(28, y - 8, 6, 1, K); }
  px.outlined(() => { px.poly([[6, 46], [40, 46], [42, 52], [4, 52]], '#6aa6d8'); }); for (const d of [15, 31]) px.outlined(() => px.ellipse(d, 46, 4, 2, DARK));
  // the screen: what it saw, from behind
  px.outlined(() => { px.rect(47, 3, 30, 30, '#2f3a4d'); px.rect(60, 33, 4, 6, '#2f3a4d'); }); px.rect(49, 5, 26, 26, '#0f2b33');
  if (s < 2.2) { const row = (s * 34) % 26; px.rect(49, 5 + row, 26, 1, '#4fe08a'); for (let i = 0; i < 26; i++) if (some(i + Math.floor(s * 9)) > 0.5) px.rect(49 + i, 5 + some(i * 3 + Math.floor(s * 9)) * row, 1, 1, '#2f8f63'); }
  else {
    for (const [c, k] of [['#3fae78', 0], ['#17503f', 1]]) {   // its ears, its behind, its feet
      for (const d of [-6, 6]) { px.ellipse(62 + d, 14, 2.6 - k, 3 - k, c); px.ellipse(62 + d, 28, 3.4 - k, 2.4 - k, c); }
      px.ellipse(62, 21, 10 - k, 8 - k, c);
    }
    px.rect(62, 14, 1, 3, '#3fae78'); px.rect(62, 26, 1, 3, '#3fae78');
    const on = s > 3.2 || Math.floor(s * 6) % 2; if (on) { px.ellipse(62, 21, 4, 4, '#c8ffdf'); px.ellipse(62, 21, 2.4, 2.4, '#0f2b33'); }
    if (s > 3.25) px.label('round', 62, 8);
  }
  // and the two of them
  const back = s > 4.0 && s < 5.7;
  scientist(px, 79 + (s < 2.2 ? 1 : 0), 58, 1, { way: -1, back, down: back, hand: s > 2.6 && s < 4 ? 0.8 : 0 });
  scientist(px, 97, 59, 0, { way: -1, back: s > 4.25 && s < 5.7, down: s > 4.25 && s < 5.7 });
}

/** 3: from the inside. */
function gut(px, s) {
  px.rect(0, 0, px.W, 61, '#7a2f45'); for (let i = 0; i < 26; i++) px.ellipse(some(i) * 107, some(i + 40) * 61, 2 + some(i + 9) * 4, 1.5, i % 2 ? '#8a3a50' : '#6d283d');
  const rate = s < 3.4 ? 2.6 : lerp(2.6, 15, ease(s, 3.4, 4.6)), beat = s < 5.19 ? (Math.sin(s * rate) + 1) / 2 : 0, cx = 32, cy = 31, sq = clamp((s - 3.5) / 1.6), done = s > 5.19;
  const hx = 16, hy = 15 - beat * 3.5;
  // stretchy above and below, stiff at the sides
  px.outlined(() => { px.ellipse(cx, cy, 29, 27, '#e58a96'); });
  px.ellipse(cx, cy, 27, 25, '#f2a3ac');
  px.outlined(() => { px.poly([[cx - hx - 9, cy - 17], [cx - hx, cy - 14], [cx - hx, cy + 14], [cx - hx - 9, cy + 17]], '#8f9cc4'); px.poly([[cx + hx + 9, cy - 17], [cx + hx, cy - 14], [cx + hx, cy + 14], [cx + hx + 9, cy + 17]], '#8f9cc4'); });
  px.rect(cx - hx - 7, cy - 13, 1, 26, '#b3bee0'); px.rect(cx + hx + 7, cy - 13, 1, 26, '#6d7aa6');
  px.outlined(() => { px.poly([[cx - hx + 1, cy - 14], [cx + hx - 1, cy - 14], [cx + 9, cy - hy + 1], [cx - 9, cy - hy + 1]], '#f2a3ac'); px.poly([[cx - hx + 1, cy + 14], [cx + hx - 1, cy + 14], [cx + 9, cy + hy - 1], [cx - 9, cy + hy - 1]], '#f2a3ac'); px.rect(cx - hx, cy - hy + 1, hx * 2, hy * 2 - 2, '#5a2234'); }, '#5a2234');
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) px.rect(cx - 12 + i, cy + k * (hy + 2 + i * 2) - (k < 0 ? 0 : 1), 24 - i * 2, 1, '#dc7f8d');
  // what is in it: round, and then less and less so
  const r = 9 - beat * 0.8, pw = lerp(2, 9, done ? 4 : sq * 0.72);
  px.outlined(() => { for (let j = -10; j <= 10; j++) { const v = Math.abs(j) / (r + 0.3); if (v > 1) continue; const w = r * (1 - v ** pw) ** (1 / pw); px.rect(cx - w, cy + j, w * 2 + 1, 1, j < -5 ? POO[1] : j > 5 ? POO[2] : POO[0]); } });
  // everybody's face: the sides mean it, the others enjoy it
  for (const k of [-1, 1]) { const x = cx + k * (hx + 5); px.rect(x - 2, cy - 5, 2, 3, K); px.rect(x + 1, cy - 5, 2, 3, K); px.rect(x - 3, cy - 7, 7, 1, K); px.rect(x - 2, cy + 2, 5, 1, K); }
  for (const k of [-1, 1]) { const y = cy + k * 20 - (k > 0 ? 1 : 0) - k * beat * 2; px.rect(cx - 5, y - 1, 3, 1, K); px.rect(cx + 3, y - 1, 3, 1, K); px.set(cx - 6, y, K); px.set(cx - 2, y, K); px.set(cx + 2, y, K); px.set(cx + 6, y, K); px.rect(cx - 1, y + 1, 3, 2, '#a83a4e'); }
  if (s > 0.75) { px.line(cx + hx + 9, 43, 72, 47, '#fff6dd'); px.label('stiff', 83, 48); }
  if (s > 1.8) { px.line(cx + 17, 11, 68, 9, '#fff6dd'); px.label('stretchy', 85, 9); }
  if (s > 3.4) { const n = R(clamp((s - 3.45) / 1.55) ** 2.2 * 100000); px.outlined(() => px.rect(63, 17, 44, 21, '#2f3a4d')); number(px, done ? '100,000' : n >= 1000 ? `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, '0')}` : n, 85, 19, done ? '#ffd23f' : '#fff6dd', 1); px.label('squeezes', 85, 32); }
  if (done) { px.label('corners', cx, cy + 2); const u = clamp((s - 5.19) * 3); if (u < 1) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) px.rect(cx + i * (10 + u * 6) - 1, cy + j * (10 + u * 6) - 1, 3, 3, '#ffffff'); }
}

/** 4: what it is for, and why a round one would be no use. */
function rocks(px, s) {
  if (s < 3.35) {
    bush(px); gum(px, 14, 45, 30);
    px.outlined(() => px.poly([[33, 58], [36, 44], [43, 39], [60, 39], [67, 45], [70, 58]], '#a3a0ab')); px.poly([[60, 39], [67, 45], [70, 58], [60, 58]], '#7f7c8a'); px.rect(43, 39, 16, 1, '#c6c4cd');
    cube(px, 45, 29, 10);
    for (let i = 0; i < 3; i++) { const x = 44 + i * 6, k = Math.sin(s * 5 + i * 2); px.rect(x + k, 22 - i % 2, 1, 2, '#c9d98a'); px.rect(x - k, 19 - i % 2, 1, 2, '#c9d98a'); }
    const come = land(s, 0.2, 1.35);
    wombat(px, lerp(150, 104, come), 58, { way: -1, step: s < 1.35 ? s * 16 : 0, eyes: s > 2.4 ? 'us' : 'open', nod: s > 1.4 && s < 2.2 ? Math.abs(Math.sin(s * 9)) * 2 : 0 });
    if (s > 2.0) bubble(px, 50, 9, 46, 'I live here', 50, 24);
    return;
  }
  const u = s - 3.35, go = clamp((u - 0.5) / 1.8), cam = 150 * (go * go * (1.7 - 0.7 * go)), p = moved(px, -cam, 0);
  // a hill, from its rock at the top to the picnic at the bottom
  const land1 = (x) => 36 + clamp((x - 58) / 130) * 14;
  bands(px, 0, [...SKIES, [17, '#c4e8ef']]);
  for (let x = 0; x < px.W; x++) { const y = land1(x + cam); px.rect(x, y, 1, 61 - y, '#cf7d4a'); px.rect(x, y, 1, 1, '#e39a63'); }
  for (let i = 0; i < 60; i++) { const x = some(i) * 290, y = land1(x) + 3 + some(i + 60) * 18; p.rect(x, y, 3, 1, i % 2 ? '#e39a63' : '#b2633a'); }
  for (const x of [92, 216]) gum(p, x, land1(x) + 1, 30);
  p.outlined(() => p.poly([[34, 48], [38, 33], [54, 33], [59, 46]], '#a3a0ab')); p.rect(38, 33, 16, 1, '#c6c4cd');
  wombat(p, 0, 57, { eyes: u > 0.6 ? 'open' : 'us', smile: u < 0.6 });
  // a kangaroo, asleep on the way
  const kx = 128, ky = land1(kx) + 2, hit = go > 0.5 && go < 0.68, woke = go > 0.52, C = '#c98a55', D = '#a56c3e', g = hit ? 3 : 0;
  p.outlined(() => {
    p.poly([[kx + 8, ky + 4], [kx + 34, ky + 6], [kx + 36, ky + 8], [kx + 8, ky + 8]], D);   // its tail
    p.poly([[kx - 19, ky + 3], [kx - 31, ky + 1], [kx - 32, ky + 4], [kx - 18, ky + 7]], C); p.poly([[kx - 18, ky], [kx - 27, ky - 5], [kx - 29, ky - 2], [kx - 17, ky + 5]], C);   // ears
    p.ellipse(kx - 14, ky + 2, 7, 6, C); p.ellipse(kx - 13, ky - 4, 3, 3, C);   // its head, back, its nose up
    p.ellipse(kx + 3, ky + 1 + g, 14, 7 - g, C);
    p.poly([[kx + 10, ky], [kx + 15, ky - 15 - g], [kx + 19, ky - 15 - g], [kx + 17, ky + 2]], C); p.poly([[kx + 13, ky - 18 - g], [kx + 26, ky - 20 - g], [kx + 26, ky - 16 - g], [kx + 14, ky - 14 - g]], C);   // a leg, and one great foot
  });
  p.ellipse(kx + 1, ky - 1 + g, 10, 4 - g, '#eec79a'); p.rect(kx - 14, ky - 7, 3, 2, K); p.line(kx - 24, ky - 2, kx - 20, ky, '#e7a48a');
  p.outlined(() => { p.line(kx - 5, ky - 3 + g, kx - 1, ky - 7 + g * 2, C, 2); });
  if (woke) { p.ellipse(kx - 16, ky, 2, 3, '#ffffff'); p.rect(kx - 16, ky - 2, 2, 2, K); } else { p.rect(kx - 18, ky, 4, 1, K); for (let i = 0; i < 2; i++) { const v = (s * 0.8 + i / 2) % 1; p.rect(kx - 14 + v * 5, ky - 12 - v * 12, 3, 1, '#ffffff'); p.line(kx - 12 + v * 5, ky - 12 - v * 12, kx - 14 + v * 5, ky - 10 - v * 12, '#ffffff'); p.rect(kx - 14 + v * 5, ky - 9 - v * 12, 3, 1, '#ffffff'); } }
  // the picnic
  const bx = 200, by = 50, hitCake = u > 2.3;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) p.rect(bx - 24 + i * 5 + j, by + 2 + j * 3, 5, 3, (i + j) % 2 ? '#ffffff' : '#e2483d');
  [[bx - 24, 0], [bx + 28, 1]].forEach(([x, n]) => {
    const [skin, hair, top] = [['#f3c39c', '#8a4a2a', '#4d9be6'], ['#8a5a3c', '#1f1a20', '#f2c23a']][n];
    p.outlined(() => { p.poly([[x - 6, by + 8], [x - 5, by - 5], [x + 5, by - 5], [x + 6, by + 8]], top); p.ellipse(x, by - 11, 6, 6, skin); p.ellipse(x, by - 16, 6, 3, hair); });
    for (const d of [-3, 2]) { if (hitCake) { p.ellipse(x + d, by - 11, 1.5, 2, '#ffffff'); p.set(x + d, by - 11, K); } else p.rect(x + d - 1, by - 11, 3, 1, K); }
    p.outlined(() => p.rect(x - 2, by - 8, 4, hitCake ? 2 : 1, '#7a2f33'));
    if (hitCake) for (const [i, j] of [[-4, -9], [3, -14], [0, -2]]) p.rect(x + i, by + j, 2, 2, '#ffd9e4');
  });
  p.outlined(() => { p.rect(bx - 11, by - 6, 24, 9, '#f6b9cb'); p.rect(bx - 11, by - 8, 24, 3, '#fff6f8'); }); p.rect(bx - 11, by - 1, 24, 1, '#c96a86'); for (let i = 0; i < 5; i++) p.rect(bx - 9 + i * 5, by - 10, 2, 2, '#e2483d');
  // the round one itself
  const x = u < 0.5 ? 46 + Math.sin(u * 14) * u * 2 : lerp(46, bx + 1, go), hop = go > 0.55 ? Math.sin(clamp((go - 0.55) / 0.45) * Math.PI) * 26 : 0;
  const y = go >= 1 ? by - 11 : (x < 58 ? 27 : lerp(land1(x) - 6, by - 11, go > 0.55 ? (go - 0.55) / 0.45 : 0)) - hop + (x > 54 && x < 58 ? 2 : 0);
  ball(p, x, y, 5, x / 5);
  if (hitCake) { const v = clamp((u - 2.3) * 3.5); if (v < 1) for (let i = 0; i < 9; i++) { const a = -Math.PI * (i / 8); p.rect(bx + 1 + Math.cos(a) * (8 + v * 16), by - 8 + Math.sin(a) * (4 + v * 18) + v * v * 10, 3, 2, i % 2 ? '#fff6f8' : '#f6b9cb'); } }
}

/** 5: the trial, held with great seriousness. */
const DOUGH = ['#f0dcae', '#fff3d2', '#c9ae78'];
function slope(px, s) {
  px.rect(0, 0, px.W, 61, '#d9d3ea'); px.rect(0, 0, px.W, 8, '#e8e4f3'); px.rect(0, 52, px.W, 9, '#9a8fb8'); px.rect(0, 52, px.W, 1, '#7d719c');
  px.outlined(() => px.rect(58, 6, 26, 17, '#3f6f5c')); px.rect(59, 7, 24, 1, '#568a74'); px.outlined(() => { px.rect(63, 12, 6, 6, '#3f6f5c'); px.rect(64, 11, 4, 8, '#3f6f5c'); px.rect(62, 13, 8, 4, '#3f6f5c'); }, '#eaf5ee'); px.outlined(() => px.rect(75, 11, 7, 7, '#3f6f5c'), '#eaf5ee'); px.rect(72, 15, 1, 1, '#eaf5ee');
  const top = (x) => 33 + (x - 26) * 0.17;
  px.outlined(() => { px.poly([[26, 33], [92, 44], [92, 47], [26, 36]], '#c98d55'); px.rect(30, 37, 3, 18, '#a9713f'); px.rect(86, 46, 3, 9, '#a9713f'); }); px.line(26, 33, 92, 44, '#e6b27a');
  const fall = clamp((s - 2.6) / 0.35), dropY = (x, h) => lerp(12, top(x) - h, fall * fall), run = Math.max(0, s - 2.95);
  // round: down, off the end, and away
  const rx = 48 + run * run * 26 + run * 8, off = rx > 92, ry = off ? Math.min(47, 38 + (rx - 92) * 0.5) : top(rx) - 5;
  const gone = rx > 118;
  // square: down, a little slide, and there it stays
  const slide = land(run, 0, 1.3) * 12, cx = 33 + slide;
  const holding = s < 2.6;
  const up = ease(s, 1.45, 2.1);
  if (s < 1.25) { const k = Math.sin(s * 11); px.outlined(() => px.ellipse(40, 28 + k, 10 + k, 6 - k, DOUGH[0])); px.ellipse(38, 26 + k, 4, 2, DOUGH[1]); }
  else {
    const y = holding ? lerp(top(cx) - 9, 12, up) : dropY(cx, 9), z = holding ? lerp(top(rx) - 5, 15, up) : fall < 1 ? dropY(rx, 5) : ry;
    cube(px, cx, y, 9, DOUGH); if (!gone) ball(px, rx, z, 5, rx / 4, DOUGH);
    // two claws, down from the ceiling, to let go of both at once
    const reach = s < 2.6 ? lerp(0, 1, ease(s, 1.2, 1.5)) : 1 - ease(s, 2.75, 3.3), open = s < 1.5 || s > 2.6 ? 2 : 0, low = lerp(-14, holding ? y : 12, reach), high = lerp(-14, holding ? z - 5 : 11, reach);
    for (const [x, yy, w] of [[38, low, 7], [rx < 52 ? rx : 48, high, 6]]) px.outlined(() => { px.rect(x - 1, -2, 2, Math.max(0, yy - 3), '#8b93a8'); px.rect(x - w, yy - 5, w * 2, 2, '#aeb6c9'); px.rect(x - w - open, yy - 4, 2, 7, '#aeb6c9'); px.rect(x + w - 1 + open, yy - 4, 2, 7, '#aeb6c9'); });
  }
  if (s < 2.2) px.label('dough', 58, 29);
  scientist(px, 15, 56, 0, { way: 1, hand: s < 1.4 ? 0.95 + Math.sin(s * 11) * 0.08 : 0.2, sad: true, down: s < 1.4 || s > 2.7 });
  if (s > 4.2) px.label('stopped', 41, 20);
  // the other one was minding the round one
  const chase = s > 4.6 ? (s - 4.6) * 44 : 0;
  if (s < 5.6) scientist(px, 98 + chase, 56, 1, { way: s > 4.45 ? 1 : -1, sad: true, down: s > 3 && s < 4.45, hand: s > 4.6 ? 1 : 0 });
  if (s > 5.1) { px.label('still going', 88, 32); px.outlined(() => px.poly([[98, 38], [104, 41], [98, 44]], '#e2483d')); px.outlined(() => px.rect(88, 40, 10, 3, '#e2483d')); }
}

/** 6: the prize, and the telephone. */
function prize(px, s) {
  if (s < 2.7) {
    px.rect(0, 0, px.W, 61, '#3a2350'); px.poly([[20, 0], [44, 0], [70, 61], [6, 61]], '#5a3a74'); px.poly([[87, 0], [63, 0], [37, 61], [101, 61]], '#5a3a74'); px.poly([[53, 8], [70, 61], [37, 61]], '#7a549a');
    for (const [x, w] of [[0, 15], [92, 15]]) { px.outlined(() => px.rect(x, 0, w, 52, '#c93448')); for (let i = 1; i < 4; i++) px.rect(x + i * 4 - 1, 0, 2, 52, '#8f2234'); }
    px.outlined(() => px.rect(0, 0, px.W, 7, '#c93448')); for (let i = 0; i < 9; i++) px.ellipse(6 + i * 12, 7, 6, 3, '#c93448'); px.rect(0, 5, px.W, 1, '#ffd23f');
    px.rect(0, 52, px.W, 9, '#a9713f'); px.rect(0, 52, px.W, 1, '#d99a58');
    const up = Math.abs(Math.sin(s * 6)) * 2, lift = land(s, 0.5, 1.0);
    scientist(px, 33, 56 - up, 1, { way: 1, hand: 0.9, shut: true }); scientist(px, 74, 56 - (2 - up), 0, { way: -1, hand: 0.9, shut: true });
    const y = lerp(40, 26, lift) - up / 2;
    px.outlined(() => { px.rect(47, y + 13, 13, 4, '#7a4e2e'); px.rect(51, y + 8, 5, 5, '#f0b83a'); px.poly([[44, y - 1], [63, y - 1], [60, y + 6], [56, y + 9], [51, y + 9], [47, y + 6]], '#f0b83a'); }); px.rect(47, y + 1, 2, 5, '#ffe08a');
    cube(px, 49, y - 9, 8);
    for (let i = 0; i < 34; i++) px.rect(some(i) * 107 + Math.sin(s * 3 + i) * 2, ((some(i + 50) * 61 + s * (14 + some(i + 9) * 14)) % 61), 2, 1 + (i % 2), ['#ffd23f', '#6cc070', '#4d9be6', '#ff8a7a', '#ffffff'][i % 5]);
    px.label('Ig Nobel prize', 53, 56); return;
  }
  const u = s - 2.7;
  // two rooms and one telephone line
  px.rect(0, 0, 53, 61, '#6f8fd0'); px.rect(0, 0, 53, 6, '#86a4de'); px.rect(54, 0, 53, 61, '#f0c98a'); px.rect(54, 0, 53, 61, '#f0c98a'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) px.rect(58 + i * 9 + (j % 2) * 4, 4 + j * 11, 2, 2, '#e2a35c');
  px.rect(53, 0, 1, 61, K);
  // this end: very pleased
  px.outlined(() => { px.poly([[8, 61], [11, 47], [20, 43], [34, 43], [43, 48], [46, 61]], '#f7f8fb'); px.ellipse(27, 27, 13, 14, '#f2c49e'); px.poly([[14, 25], [14, 12], [25, 8], [38, 12], [40, 25], [34, 17], [20, 17]], '#c9702f'); });
  px.rect(24, 43, 6, 9, '#4d9be6'); for (const d of [21, 32]) { px.ellipse(d, 26, 5, 5, K); px.ellipse(d, 26, 4, 4, '#ffffff'); px.rect(d, 24, 2, 4, K); } px.rect(26, 26, 2, 1, K);
  px.outlined(() => px.poly([[21, 34], [33, 34], [30, 38], [24, 38]], Math.sin(s * 16) > 0 && u < 1.5 ? '#7a2f33' : '#ffffff')); px.ellipse(18, 33, 2, 2, '#ee9a7a'); px.ellipse(37, 33, 2, 2, '#ee9a7a');
  px.outlined(() => { px.rect(40, 19, 4, 18, '#2f3a4d'); px.ellipse(43, 37, 4, 4, '#f2c49e'); });
  if (u > 1.05) { const v = land(u, 1.05, 1.5); px.outlined(() => { px.line(10, 61, 10, lerp(66, 52, v), '#e9ecf4', 5); px.ellipse(10, lerp(64, 50, v), 4, 3, '#f2c49e'); }); cube(px, 4, lerp(54, 38, v), 10); }
  // that end: his mum, in her curlers
  const wide = u > 1.15, slow = u > 1.9, M = 80;
  px.outlined(() => { px.poly([[60, 61], [64, 48], [73, 44], [88, 44], [97, 49], [101, 61]], '#b86aa8'); px.ellipse(M, 28, 13, 14, '#f0bd95'); px.ellipse(M, 17, 14, 6, '#d9dbe4'); });
  for (let i = 0; i < 4; i++) px.outlined(() => px.ellipse(M - 11 + i * 7, 13 - (i % 3 ? 2 : 0), 3, 3, '#ff9ab8'));
  px.rect(M - 6, 47, 12, 1, '#fff6dd');
  for (const d of [-6, 5]) { if (wide) { px.ellipse(M + d, 27, 3, slow ? 3 : 4, '#ffffff'); px.rect(M + d - (slow ? 1 : 2), 26, 2, 3, K); } else { px.rect(M + d - 2, 26, 5, 1, K); px.set(M + d - 2, 27, K); px.set(M + d + 2, 27, K); } px.rect(M + d - 2, (wide ? 20 : 22), 5, 1, '#a9adbf'); }
  if (wide) { if (slow) px.rect(M - 3, 37, 7, 1, K); else px.outlined(() => px.ellipse(M, 37, 3, 3, '#7a2f33')); } else px.outlined(() => px.poly([[M - 5, 34], [M + 5, 34], [M + 3, 38], [M - 3, 38]], '#ffffff'));
  px.ellipse(M - 9, 33, 2, 2, '#ee9a7a'); px.ellipse(M + 9, 33, 2, 2, '#ee9a7a');
  px.outlined(() => { px.rect(M - 17, 20, 4, 18, '#c93448'); px.ellipse(M - 15, 38, 4, 4, '#f0bd95'); });
  if (u < 1.05) bubble(px, 27, 54, 40, 'We won!', 27, 40); else if (u > 1.2) bubble(px, 81, 54, 46, 'For what?', M, 42);
  px.label('mum', 98, 6);
}

const SCENES = [(s, px) => first(px, s), (s, px) => scan(px, s), (s, px) => gut(px, s), (s, px) => rocks(px, s), (s, px) => slope(px, s), (s, px) => prize(px, s)];

export const question = 'Which animal does square poo, and why?', title = 'SQUARE POO';
export const says = [
  'This is a wombat. And that is its poo.',
  "Scientists scanned one, to check. Its bottom is round, like everybody's.",
  'Its gut is stiff on two sides and stretchy on the others. A hundred thousand squeezes later: corners.',
  'Wombats leave them on rocks, to say: I live here. A round one might roll away.',
  'So the scientists made some out of dough, and dropped them on a slope. The square ones stopped sooner.',
  'They won a prize, called the Ig Nobel. Imagine ringing your mum.'
];
export const seconds = [5.15, 5.85, 7.05, 6.2, 6.75, 5.4];
export const draw = (scene, t, px) => SCENES[scene](px.seconds, px);
