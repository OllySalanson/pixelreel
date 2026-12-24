// "How does your phone know which way is up?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does your phone know which way is up?', title = 'WHICH WAY IS UP?';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Your phone knows up from down because it can feel Earth\'s gravity pulling on a tiny weight inside it.',
  'That weight shifts as you turn the phone, just as a plumb line on a string swings toward the ground.',
  'Tiny sensors notice that shift and measure how strong the pull is in each direction inside the phone.',
  'Hold it upright and gravity pulls along the screen, toward its bottom edge. Lay it flat and the pull points through the screen.',
  'Software compares those readings many times a second and turns the picture so words stay upright for you.',
  'A second sensor, the gyroscope, notices quick turns, while the gravity pull keeps it honest when you settle still.',
  'That\'s why photos, maps and games spin round when you tilt your phone, and lock when you switch rotation off.'
];
export const seconds = [4.9, 5, 5.4, 7.4, 5.4, 6.3, 5.5];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, P = Math.PI / 2;
  const BG = '#f3dfae', BG1 = '#e6cd92', FLOOR = '#b98a55', FLOOR1 = '#cfa06a';
  const BODY = '#3a4152', BODY1 = '#66718a', SKY = '#8fd0ee', GRASS = '#62b257', GRASS1 = '#4a9444', ROOF = '#d9483b', WALL = '#fff3dc', DOOR = '#7a4a2a', SUN = '#ffd23e';
  const W = '#9a5fe0', W1 = '#c9a2f7', W2 = '#6b3aa8', SP = '#5b6775', GOLD = '#e0a52e', GOLD1 = '#ffd878', IN = '#fdf6e3', ARR = '#f0642f';

  // the picture on every phone: a house on the grass under the sun, so that anybody sees which way up it is
  function house(u, v) {
    if ((u - 8) ** 2 + (v + 8) ** 2 < 9.5) return SUN;
    if (v >= -8 && v < -1 && Math.abs(u + 1) <= (v + 8) * 1.25 + 0.5) return ROOF;
    if (v >= -1 && v < 8 && Math.abs(u + 1) <= 6) { if (Math.abs(u + 3) < 1.6 && v > 2) return DOOR; if (Math.abs(u - 2) < 1.6 && v > 0.5 && v < 4) return SKY; return WALL; }
    return v >= 7 ? (v >= 9 ? GRASS1 : GRASS) : SKY;
  }
  // chunky letters: "Hi!"
  const HI = ['X..X.X.X', 'X..X...X', 'XXXX.X.X', 'X..X.X..', 'X..X.X.X'];
  function hi(u, v) { const c = Math.floor((u + 16) / 4), r = Math.floor((v + 10) / 4); return HI[r]?.[c] === 'X' ? '#2c3a78' : v > 13 ? GRASS : '#fff7e2'; }

  // a phone at x, y, half its width and height, turned by a; what is on its screen is turned by b against it
  function phone(x, y, hw, hh, a, show, b = 0) {
    const c = Math.cos(a), s = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), far = Math.ceil(Math.hypot(hw, hh)) + 1;
    const each = (f) => { for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) { const u = i * c + j * s, v = -i * s + j * c; if (Math.abs(u) <= hw && Math.abs(v) <= hh && !(Math.abs(u) > hw - 1.5 && Math.abs(v) > hh - 1.5)) f(R(x + i), R(y + j), u, v); } };
    px.outlined(() => each((X, Y) => px.set(X, Y, BODY)));
    each((X, Y, u, v) => {
      if (Math.abs(u) <= hw - 2 && Math.abs(v) <= hh - 4) px.set(X, Y, show(u * cb + v * sb, -u * sb + v * cb));
      else if (u < -hw + 1 || v < -hh + 1) px.set(X, Y, BODY1);
      else if (Math.abs(u) < 2.5 && Math.abs(v + hh - 2) < 0.8) px.set(X, Y, BODY1);
    });
  }
  // the tiny weight on its springs in its frame, turned by a: it always sinks to the ground by sag cells
  function weight(x, y, h, a, sag = 3, o = {}) {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], dx = o.dx || 0, dy = o.dx === undefined ? sag : o.dy, w = Math.max(2, R(h * 0.4)), r = h - 2;
    const each = (f) => { const far = Math.ceil(h * 1.5); for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) { const u = i * c + j * s, v = -i * s + j * c; if (Math.abs(u) <= h && Math.abs(v) <= h) f(R(x + i), R(y + j), u, v); } };
    px.outlined(() => each((X, Y) => px.set(X, Y, GOLD)));
    each((X, Y, u, v) => px.set(X, Y, Math.abs(u) <= r && Math.abs(v) <= r ? IN : v < -r || u < -r ? GOLD1 : GOLD));
    const du = dx * c + dy * s, dv = -dx * s + dy * c;   // where it has sunk to, as the frame sees it
    for (const [fu, fv, tu, tv] of [[-r, 0, du - w, dv], [r, 0, du + w, dv], [0, -r, du, dv - w], [0, r, du, dv + w]]) {
      const n = 6, across = Math.abs(fu) > 0; let last = at(fu, fv);
      for (let k = 1; k <= n; k++) { const f = k / n, z = k === n ? 0 : (k % 2 ? 1 : -1) * (h > 14 ? 3 : 1.4), p = at(fu + (tu - fu) * f + (across ? 0 : z), fv + (tv - fv) * f + (across ? z : 0)); px.line(R(last[0]), R(last[1]), R(p[0]), R(p[1]), SP); last = p; }
    }
    const box = (f) => { const far = Math.ceil(w * 1.5); for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) { const u = i * c + j * s, v = -i * s + j * c; if (Math.abs(u) <= w && Math.abs(v) <= w) f(R(x + dx + i), R(y + dy + j), i, j); } };
    px.outlined(() => box((X, Y) => px.set(X, Y, W)));
    box((X, Y, i, j) => { if (i + j < -w) px.set(X, Y, W1); else if (i + j > w) px.set(X, Y, W2); });
  }
  function down(x, y0, y1, w = 1) { if (y1 - y0 < 5) return; px.outlined(() => { px.rect(x - w, y0, 2 * w + 1, y1 - y0 - 4, ARR); for (let k = 0; k < 5; k++) px.rect(x - (4 - k) - w + 1, y1 - 5 + k, 2 * (4 - k) + 2 * w - 1, 1, ARR); }); }
  function bubble(x, y, r, on = false) { px.outlined(() => px.ellipse(x, y, r + (on ? 1 : 0), r + (on ? 1 : 0), on ? ARR : '#ffffff')); px.ellipse(x, y, r - 1, r - 1, IN); }
  function room() { px.rect(0, 0, 107, 61, BG); px.rect(0, 56, 107, 5, FLOOR); px.rect(0, 56, 107, 1, FLOOR1); }

  if (scene === 0) {
    px.rect(0, 0, 107, 61, BG); px.rect(0, 0, 107, 17, '#4a3a86');
    const a = P * E(0.14, 0.46), b = -P * E(0.56, 0.68), sag = 4;
    // out of the phone, seen large
    px.poly([[28, 38], [76, 19], [76, 58]], BG1); 
    phone(26, 39, 12, 20, a, (u, v) => house(u * 1.1, v * 1.1), b);
    px.outlined(() => px.ellipse(R(26 - 14 * Math.sin(a)), R(39 + 14 * Math.cos(a)), 2, 2, W));
    bubble(79, 39, 20); weight(79, 38, 12, a, sag);
    down(79, 45, 57);
    return;
  }
  if (scene === 1) {
    room(); const a = -0.55 * E(0.08, 0.3) + 1.15 * E(0.42, 0.7), X = 80;
    phone(24, 29, 13, 22, a, () => '#27324a'); weight(24, 29, 9, a, 3);
    // a plumb line on a board turned just as the phone is
    const c = Math.cos(a), s = Math.sin(a), each = (f) => { for (let j = -27; j <= 27; j++) for (let i = -27; i <= 27; i++) { const u = i * c + j * s, v = -i * s + j * c; if (Math.abs(u) <= 13 && Math.abs(v) <= 22) f(X + i, 29 + j, u, v); } };
    px.outlined(() => each((x, y) => px.set(x, y, '#c98f52'))); each((x, y, u) => { if (u < -11.5) px.set(x, y, '#e6b67c'); else if (Math.abs(((u + 40) % 9) - 4) < 0.6) px.set(x, y, '#a9713a'); });
    const nx = R(X + 17 * s), ny = R(29 - 17 * c); px.line(nx, ny, nx, ny + 22, '#ffffff'); px.outlined(() => px.ellipse(nx, ny, 1, 1, '#aab5c2'));
    px.outlined(() => px.poly([[nx - 4, ny + 21], [nx + 4, ny + 21], [nx + 4, ny + 26], [nx, ny + 32], [nx - 4, ny + 26]], GOLD)); px.rect(nx - 3, ny + 22, 2, 4, GOLD1);
    down(52, 14, 53, 2);
    px.label('gravity', 52, 6);
    return;
  }
  if (scene === 2) {
    px.rect(0, 0, 107, 61, BG); const a = 0.95 * E(0.14, 0.55), sx = Math.sin(a), sy = Math.cos(a);
    px.poly([[15, 26], [37, 3], [37, 47]], BG1);
    phone(14, 26, 8, 15, a, () => '#27324a'); px.outlined(() => px.ellipse(14, 26, 2, 2, W));
    // the frame, as the phone sees it, and the weight pulled across it
    px.outlined(() => px.rect(36, 3, 46, 44, GOLD)); px.rect(36, 3, 46, 1, GOLD1); px.rect(36, 3, 1, 44, GOLD1); px.rect(39, 6, 40, 38, IN);
    const x = 59 + R(8 * sx), y = 25 + R(8 * sy), w = 8, zig = (x0, y0, x1, y1, up) => { let l = [x0, y0]; for (let k = 1; k <= 7; k++) { const f = k / 7, z = k === 7 ? 0 : k % 2 ? 3 : -3, p = [x0 + (x1 - x0) * f + (up ? z : 0), y0 + (y1 - y0) * f + (up ? 0 : z)]; px.line(R(l[0]), R(l[1]), R(p[0]), R(p[1]), SP); l = p; } };
    zig(39, 25, x - w, y, 0); zig(78, 25, x + w, y, 0); zig(59, 6, x, y - w, 1); zig(59, 43, x, y + w, 1);
    px.outlined(() => px.rect(x - w, y - w, 2 * w + 1, 2 * w + 1, W)); px.rect(x - w, y - w, 2 * w + 1, 2, W1); px.rect(x - w, y - w, 2, 2 * w + 1, W1); px.rect(x - w, y + w - 1, 2 * w + 1, 2, W2);
    // how much of the pull goes each way
    const gauge = (gx, gy, gw, gh, k, up) => { px.outlined(() => px.rect(gx, gy, gw, gh, '#ffffff')); const n = R((up ? gh : gw) * k); if (n > 0) px.rect(gx, gy, up ? gw : n, up ? n : gh, ARR); for (let i = 1; i < 6; i++) up ? px.rect(gx + gw - 2, gy + R(gh * i / 6), 2, 1, K) : px.rect(gx + R(gw * i / 6), gy + gh - 2, 1, 2, K); };
    gauge(89, 4, 7, 42, sy * 0.96, true); gauge(37, 51, 44, 7, sx * 0.96, false);
    px.label('down', 93, 53); px.label('sideways', 18, 54);
    return;
  }
  if (scene === 3) {
    px.rect(0, 0, 107, 61, BG); px.rect(53, 0, 54, 61, '#cfe3d2'); px.rect(52, 0, 1, 61, K);
    phone(26, 30, 15, 26, 0, () => '#27324a'); weight(26, 25, 10, 0, 4); down(26, 38, 55);
    // the same phone, up and then laid flat on a table with its screen uppermost: its corners go from one place to the other
    const lay = E(0.46, 0.66), mix = (p, q) => [p[0] + (q[0] - p[0]) * lay, p[1] + (q[1] - p[1]) * lay], TL = mix([65, 4], [70, 30]), TR = mix([95, 4], [103, 30]), BL = mix([65, 56], [57, 48]), BR = mix([95, 56], [94, 48]);
    if (lay > 0.05) { const y = R(61 - 36 * lay); px.rect(53, y, 54, 61 - y, FLOOR); px.rect(53, y, 54, 1, FLOOR1); }
    const pull = E(0.68, 0.84), thick = R(5 * lay), put = (f) => { for (let k = 0; k <= 70; k++) { const g = k / 70, a = [TL[0] + (BL[0] - TL[0]) * g, TL[1] + (BL[1] - TL[1]) * g], b = [TR[0] + (BR[0] - TR[0]) * g, TR[1] + (BR[1] - TR[1]) * g]; for (let m = 0; m <= 60; m++) { const h = m / 60; f(R(a[0] + (b[0] - a[0]) * h), R(a[1] + (b[1] - a[1]) * h), h * 30 - 15, g * 52 - 26); } } };
    if (pull > 0.5) down(80, 48, 60, 1);
    px.outlined(() => put((x, y) => px.rect(x, y, 1, 1 + thick, BODY)));
    const sunk = 4 * (1 - lay), half = 4.4 - 0.9 * lay;
    put((x, y, u, v) => { const w = v + 5; px.set(x, y, Math.abs(u) > 13 || Math.abs(v) > 22 ? (Math.abs(u) > 14 || Math.abs(v) > 25 ? BODY1 : BODY) : Math.abs(u) <= half && Math.abs(w - sunk) <= half ? (u + w - sunk < -4 ? W1 : u + w - sunk > 4 ? W2 : W) : Math.abs(u) <= half + 1 && Math.abs(w - sunk) <= half + 1.2 ? K : Math.abs(u) <= 8 && Math.abs(w) <= 8 ? (Math.abs(u) < 0.8 || Math.abs(w - sunk) < 0.8 ? SP : IN) : Math.abs(u) <= 10 && Math.abs(w) <= 10 ? GOLD : Math.abs(u) <= 11 && Math.abs(w) <= 11 ? K : '#27324a'); });
    if (pull > 0) { const y1 = R(5 + 32 * Math.min(1, pull * 1.6)); px.outlined(() => px.rect(79, 5, 3, y1 - 5, ARR)); }
    return;
  }
  if (scene === 4) {
    room(); const a = P * E(0.08, 0.34), b = -P * E(0.5, 0.68);
    phone(60, 29, 20, 27, a, hi, b);
    bubble(14, 40, 13); weight(14, 39, 7, a, 2);
    return;
  }
  if (scene === 5) {
    room(); const q = t < 0.12 ? 0 : t < 0.5 ? 0.9 * Math.sin((t - 0.12) / 0.38 * Math.PI * 2) : 0, still = t >= 0.52, a = q + P * E(0.42, 0.5) * 0;
    phone(29, 29, 13, 23, a, house);
    if (!still && t > 0.12) for (const k of [0, 1]) for (const r of [27, 30]) for (let i = -5; i <= 5; i++) { const an = (k ? P : -P) + i * 0.06 * (r === 27 ? 1 : 0.7); px.rect(R(29 + r * Math.sin(an)), R(29 - r * Math.cos(an)), 1, 2, ARR); }
    bubble(83, 13, 12, !still && t > 0.12); bubble(83, 47, 12, still);
    // the gyroscope: a little weight kept shaking from side to side, that a turn throws off its line
    { const sh = R(3 * Math.sin(sec * 9)), off = R(q * 6), gx = 83 + sh, gy = 13 + off, zig = (x0, x1) => { let l = [x0, 13]; for (let k = 1; k <= 5; k++) { const f = k / 5, p = [x0 + (x1 - x0) * f, 13 + off * f + (k === 5 ? 0 : k % 2 ? 1.5 : -1.5)]; px.line(R(l[0]), R(l[1]), R(p[0]), R(p[1]), SP); l = p; } }; zig(73, gx - 4); zig(93, gx + 4); px.outlined(() => px.ellipse(gx, gy, 4, 4, '#2fa89a')); px.rect(gx - 2, gy - 3, 2, 2, '#9be8dc'); }
    weight(83, 46, 6, a, 2);
    px.label('gyroscope', 83, 30);
    return;
  }
  px.rect(0, 0, 107, 61, BG); const a = P * E(0.1, 0.32), b = -P * E(0.4, 0.52), lock = E(0.6, 0.7);
  phone(27, 25, 15, 24, a, house, b); phone(80, 25, 15, 24, a, house, 0);
  if (t > 0.38) { const n = R(20 * E(0.38, 0.54)); px.outlined(() => { for (let i = 0; i <= n; i++) { const an = -2.2 + i * 0.22; px.rect(R(27 + 6 * Math.sin(an)), R(51 - 6 * Math.cos(an)), 2, 2, ARR); } const an = -2.2 + n * 0.22, x = 27 + 6 * Math.sin(an), y = 51 - 6 * Math.cos(an); if (n > 16) px.poly([[R(x) - 3, R(y) - 1], [R(x) + 4, R(y) - 2], [R(x) + 1, R(y) + 4]], ARR); }); }
  if (lock > 0) { const y = R(48 + 16 * (1 - lock)); px.outlined(() => { px.rect(76, y - 6, 2, 6, '#aab5c2'); px.rect(83, y - 6, 2, 6, '#aab5c2'); px.rect(77, y - 8, 7, 2, '#aab5c2'); px.rect(73, y, 15, 10, GOLD); }); px.rect(73, y, 15, 1, GOLD1); px.rect(80, y + 3, 1, 4, K); px.rect(79, y + 3, 3, 2, K); }
}
