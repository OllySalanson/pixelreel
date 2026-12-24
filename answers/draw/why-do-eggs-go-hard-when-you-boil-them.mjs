// "Why do eggs go hard when you boil them?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do eggs go hard when you boil them?', title = 'BOILED EGGS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Eggs go hard when you boil them. Heat makes their proteins unravel and stick into a solid tangle.',
  'Inside a raw egg, proteins float in water. Each is folded tight, like a tiny ball of string.',
  'When hot water heats them, those folded balls shake apart and open out. Protein strands stretch into the water around them.',
  'As they open, the strands bump into neighbours and stick fast. Soon they join into a net that holds the water still.',
  'That\'s why the clear white turns white and firm. Trapped water can\'t flow, so the whole thing slices like solid jelly.',
  'The yolk firms the same way, because it holds proteins too, mixed with fat. Cooked longer, it crumbles as it dries out.',
  'Leave it shorter and the net is loose, so the centre stays runny. That\'s the difference between a soft egg and a hard one.'
];
export const seconds = [5.6, 6.3, 7.5, 6.9, 6.3, 8, 7.3];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const SH = '#e2a876', SH1 = '#f4cba4', SH2 = '#c08350', RAW = '#f3e6b4', RAW1 = '#fbf4d6', RAW2 = '#dccb8c', WH = '#ffffff', WH2 = '#d9dfe8';
  const Y = '#ffb21c', Y1 = '#ffd766', Y2 = '#e08a0c', YH = '#ffe08a', YH1 = '#fff0bd', YH2 = '#e6bd55', WA = '#7cc4ec', WA1 = '#b9e2f7';
  const POT = '#aab5c2', POT1 = '#e3e9f0', POT2 = '#76838f', FL = '#ff8a1c', FL1 = '#ffd23e', PRO = '#e0554a', PRO1 = '#ff9c8c', TAB = '#c98f52', TAB1 = '#e6b67c', PL = '#5b8fd6', PL1 = '#8fbcf5';
  const mix = (a, b, f) => '#' + [1, 3, 5].map((i) => { const p = parseInt(a.substr(i, 2), 16), q = parseInt(b.substr(i, 2), 16); return R(p + (q - p) * f).toString(16).padStart(2, '0'); }).join('');
  const step = (f, n = 5) => Math.round(f * n) / n;

  // an egg lying down or standing: is u, v (from its middle, h its half height) inside it, narrower at the top
  const inEgg = (u, v, h, w) => { const q = v / h; if (Math.abs(q) >= 0.995) return false; const wide = w * Math.sqrt(1 - q * q) * (1 + 0.16 * q); return Math.abs(u) <= wide; };
  // an egg cut open: its shell, the white (0 clear and runny, 1 firm), the yolk (0 runny, 1 firm)
  function cut(x, y, h, w, white, yolk, o = {}) {
    const far = Math.ceil(h + 2), each = (hh, ww, f) => { for (let j = -far; j <= far; j++) for (let i = -far; i <= far; i++) if (inEgg(i, j, hh, ww)) f(x + i, y + j, i, j); };
    const c = mix(RAW, WH, step(white)), c1 = mix(RAW1, WH, step(white)), c2 = mix(RAW2, WH2, step(white)), r = o.r || h * 0.42, yy = y + h * 0.18 + (1 - white) * h * 0.12;
    if (!o.bare) { px.outlined(() => each(h, w, (X, Z) => px.set(X, Z, SH))); each(h, w, (X, Z, i, j) => px.set(X, Z, i + j < -h * 0.75 ? SH1 : i + j > h * 0.9 ? SH2 : SH)); each(h - 2.2, w - 2.2, (X, Z) => px.set(X, Z, K)); }
    else px.outlined(() => each(h - 3, w - 3, (X, Z) => px.set(X, Z, c)));
    each(h - 3, w - 3, (X, Z, i, j) => px.set(X, Z, i + j < -h * 0.62 ? c1 : i + j > h * 0.74 ? c2 : c));
    const a = mix(Y, YH, step(yolk)), a1 = mix(Y1, YH1, step(yolk)), a2 = mix(Y2, YH2, step(yolk));
    px.outlined(() => px.ellipse(x, yy, r, r, a), white > 0.5 ? a2 : Y2); px.ellipse(x, yy, r - 1, r - 1, a); px.ellipse(x - r * 0.35, yy - r * 0.35, r * 0.34, r * 0.26, a1);
    return [x, yy, r];
  }
  function flames(x0, x1, y, k = 1) { for (let x = x0, i = 0; x <= x1; x += 9, i++) { const h = (7 + 1.6 * Math.sin(sec * 6 + i * 2)) * k; px.outlined(() => px.poly([[x - 4, y], [x + 4, y], [x + 3, y - h * 0.5], [x, y - h], [x - 3, y - h * 0.45]], FL)); px.poly([[x - 2, y], [x + 2, y], [x, y - h * 0.55]], FL1); } }
  function bubbles(x0, x1, top, bottom, n, on) { for (let i = 0; i < n * on; i++) { const f = ((i * 0.37 + sec * 0.55) % 1), x = x0 + ((i * 23) % (x1 - x0)), y = bottom - (bottom - top) * f; px.ellipse(R(x + Math.sin(f * 9 + i)), R(y), 1.4, 1.4, '#ffffff'); px.set(R(x + Math.sin(f * 9 + i)), R(y), WA1); } }
  // three wavy lines of heat, each going up
  function heat(x, y, n = 3) { for (let k = 0; k < n; k++) for (let i = 0; i < 9; i++) px.rect(R(x + k * 7 + 1.4 * Math.sin(i * 0.8 - sec * 4)), y - i, 2, 1, FL); }

  // ---------- close to: protein strings in the water of the egg. f: 0 folded into a ball, 1 open. They always hang about the same middles ----------
  const MID = [[17, 15], [45, 12], [74, 16], [96, 12], [30, 34], [59, 32], [87, 36], [14, 50], [44, 51], [73, 52], [98, 53]];
  function string(i, f, wob) {
    const [mx, my] = MID[i], n = 46, P = []; const ang = i * 2.1, len = 17;
    // the ball unwinds from both its ends at once: it gets smaller as the strand gets longer
    const cx = mx + wob * Math.sin(sec * 2.4 + i), cy = my + wob * Math.cos(sec * 2 + i * 1.7), r = 6.4 * Math.sqrt(Math.max(0, 1 - f * 1.15));
    for (let k = 0; k <= n; k++) { const s = (k / n * 2 - 1) * f; P.push([cx + Math.cos(ang) * s * len + Math.sin(s * 5 + i) * 3.4 * -Math.sin(ang) * f, cy + Math.sin(ang) * s * len + Math.sin(s * 5 + i) * 3.4 * Math.cos(ang) * f]); }
    const put = (c, w) => { for (let k = 1; k <= n; k++) px.line(R(P[k - 1][0]), R(P[k - 1][1]), R(P[k][0]), R(P[k][1]), c, w); };
    px.outlined(() => { if (f > 0.25) put(PRO, 2); if (r > 1.6) px.ellipse(cx, cy, r, r, PRO); }); if (f > 0.25) put(PRO1, 1);
    if (r > 1.6) { px.ellipse(cx, cy, r, r, PRO); for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const d = Math.hypot(a, b); if (d > r - 0.6) continue; const q = i % 2 ? a : -a, wind = q + b * 0.4 < 1 ? (q + b + 20) % 4 : (q - b * 1.6 + 40) % 4; if (wind < 1) px.set(R(cx) + a, R(cy) + b, PRO1); else if (wind >= 2 && wind < 3) px.set(R(cx) + a, R(cy) + b, '#b83a34'); } }
    return P;
  }
  function drops(n, shake) { for (let i = 0; i < n; i++) { const x = (i * 37 + 9) % 107, y = (i * 23 + 5) % 61; px.rect(R(x + shake * 2 * Math.sin(sec * 3 + i * 2)), R(y + shake * 2 * Math.cos(sec * 2.6 + i)), 2, 2, WA); } }

  if (scene === 0) {
    // an egg cut open in boiling water: runny and clear, then white and firm
    const f = E(0.2, 0.74); px.rect(0, 0, 107, 61, '#33406b'); px.rect(0, 17, 107, 44, '#efe3cc'); px.rect(0, 53, 107, 8, '#6d5a63');
    px.outlined(() => px.poly([[8, 20], [99, 20], [96, 50], [92, 53], [15, 53], [11, 50]], POT)); px.poly([[12, 23], [95, 23], [92, 48], [89, 50], [18, 50], [15, 48]], WA); px.rect(12, 23, 83, 2, WA1); px.rect(8, 20, 91, 1, POT1); px.outlined(() => { px.rect(-3, 26, 11, 4, POT2); px.rect(99, 26, 11, 4, POT2); });
    bubbles(18, 88, 26, 48, 16, E(0.05, 0.3)); flames(24, 84, 61);
    cut(54, 36, 16, 14.5, f, f * 0.8, { r: 6.5 });
    return;
  }
  if (scene === 1) {
    // the raw egg, and close to in its clear part: strings folded up in balls, afloat in water
    px.rect(0, 0, 107, 61, '#cfe0ee'); cut(24, 31, 26, 21, 0, 0, { r: 9.5 });
    const go = E(0.12, 0.3); if (go > 0) { px.poly([[33, 14], [33 + 46 * go, 31 - 28 * go], [33 + 46 * go, 31 + 28 * go]], '#ffffff'); lens(33 + 45 * go, 31, 28 * go, () => { drops(26, 1); for (const i of [1, 2, 5, 6, 9]) string(i, 0, 1); px.set(0, 0, K); }); }
    if (go > 0) px.outlined(() => px.ellipse(33, 14, 2, 2, '#ffffff'));
    return;
  }
  function lens(x, y, r, paintIn) {   // what paintIn draws, seen only inside a ring
    const kept = []; for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) kept.push(px.get(i, j));
    px.rect(0, 0, 107, 61, '#e8f4fb'); paintIn(); const inside = []; for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) inside.push(px.get(i, j));
    for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) { const d = Math.hypot(i - x, j - y); px.set(i, j, d < r - 1.6 ? inside[j * 107 + i] : d < r - 0.4 ? '#ffffff' : d < r + 0.8 ? K : kept[j * 107 + i]); }
  }
  if (scene === 2) {
    // heat comes up from below; the balls shake and come open into long strands
    px.rect(0, 0, 107, 61, '#e8f4fb'); const f = E(0.26, 0.8); drops(30, 1 + f * 0.5); for (let i = 0; i < MID.length - 4; i++) string(i, f, 1 + 0.6 * Math.sin(f * Math.PI));
    px.rect(0, 50, 107, 11, '#ffe2c4'); px.rect(0, 50, 107, 1, K); for (const x of [8, 40, 74]) heat(x, 61, 4);
    return;
  }
  if (scene === 3) {
    // open strands bump, stick where they cross, and make a net that the water cannot get out of
    px.rect(0, 0, 107, 61, '#e8f4fb'); net(E(0.06, 0.62), E(0.5, 0.78)); return;
  }
  // the net: eight strands, four across and four down, drifting in from where they were; knots where they meet
  function net(f, tie) {
    const wob = 1.6 * (1 - f), at = (d, k, s) => { const c = d ? 12 + k * 28 : 7 + k * 16, bend = 2.4 * Math.sin(s * 0.13 + k * 1.9 + d); const away = (1 - f) * (k % 2 ? 1 : -1) * 13, tip = (1 - f) * (s - (d ? 30 : 53)) * (k % 2 ? 0.45 : -0.4); return d ? [c + bend + away + tip + wob * Math.sin(sec * 2 + k), s] : [s, c + bend + away * 0.7 + tip * 0.6 + wob * Math.cos(sec * 2 + k)]; };
    // the water, in the holes: it drifts until the net is tied, then only trembles
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const x = -2 + a * 28, y = -1 + b * 16, m = 1 - tie, w = 2 * m + 0.35; for (const [u, v] of [[-5, -2], [1, 2], [6, -2]]) { const X = R(x + u + w * 2.4 * Math.sin(sec * 1.6 + a * 3 + b + u)), Z = R(y + v + w * 1.4 * Math.cos(sec * 1.4 + a + b * 2 + u)); px.rect(X, Z, 3, 3, WA); px.set(X, Z, WA1); } }
    px.outlined(() => { for (let k = 0; k < 4; k++) { for (let s = -2; s < 108; s++) { const [x, y] = at(0, k, s); px.rect(R(x), R(y), 1, 2, PRO); } for (let s = -2; s < 63; s++) { const [x, y] = at(1, k, s); px.rect(R(x), R(y), 2, 1, PRO); } } });
    for (let k = 0; k < 4; k++) { for (let s = -2; s < 108; s++) { const [x, y] = at(0, k, s); px.set(R(x), R(y), PRO1); } for (let s = -2; s < 63; s++) { const [x, y] = at(1, k, s); px.set(R(x), R(y), PRO1); } }
    let n = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (n++ < 16 * tie) { const x = at(1, a, at(0, b, 12 + a * 28)[1])[0], y = at(0, b, x)[1]; px.outlined(() => px.ellipse(R(x) + 0.5, R(y) + 0.5, 2.2, 2.2, '#ffd23e')); px.set(R(x), R(y), '#fff3b0'); }
  }
  if (scene === 4) {
    // clear to white, then sliced: it holds its shape
    px.rect(0, 0, 107, 61, '#cfe0ee'); px.rect(0, 52, 107, 9, TAB); px.rect(0, 52, 107, 1, TAB1); const f = E(0.06, 0.4), sl = E(0.52, 0.76);
    if (sl <= 0) { px.outlined(() => px.ellipse(54, 51, 38, 3.4, PL)); px.ellipse(54, 50, 36, 2, PL1); cut(54, 27, 25, 22, f, f * 0.7, { r: 9.5 }); return; }
    px.outlined(() => px.ellipse(54, 51, 50, 4, PL)); px.ellipse(54, 50, 48, 2.4, PL1);
    for (let i = 0; i < 4; i++) { const x = R(54 + (i - 1.5) * (3 + 20 * sl)), r = [12, 15, 15, 12][i]; px.outlined(() => px.ellipse(x, 48 - r, r * 0.72, r, WH)); px.ellipse(x + 1, 49 - r, r * 0.72 - 1, r - 1, WH2); px.ellipse(x, 48 - r, r * 0.72 - 1.4, r - 1.4, WH); px.ellipse(x, 48 - r + 1, r * 0.4, r * 0.55, Y2); px.ellipse(x, 48 - r + 1, r * 0.4 - 1, r * 0.55 - 1, mix(Y, YH, 0.6)); }
    return;
  }
  if (scene === 5) {
    // the yolk, close to: runny, then firm, then dry and falling to crumbs
    px.rect(0, 0, 107, 61, '#cfe0ee'); px.rect(0, 54, 107, 7, TAB); px.rect(0, 54, 107, 1, TAB1); const f = E(0.06, 0.4), dry = E(0.56, 0.84), c = mix(Y, YH, step(f)), c1 = mix(Y1, YH1, step(f)), c2 = mix(Y2, YH2, step(f));
    px.outlined(() => { for (let j = -26; j <= 26; j++) for (let i = -46; i <= 46; i++) if (inEgg(j, i, 46, 25) ) px.set(50 + i, 29 + j, mix(RAW, WH, step(f))); }); for (let j = -26; j <= 26; j++) for (let i = -46; i <= 46; i++) if (inEgg(j, i, 46, 25) && j > 15 + 0.004 * i * i * -1 && !inEgg(j + 3, i, 46, 25)) px.set(50 + i, 29 + j, WH2);
    px.outlined(() => px.ellipse(56, 29, 19, 18, c), c2); px.ellipse(56, 29, 18, 17, c); if (f < 0.6) { px.ellipse(49, 21, 6, 3, c1); px.ellipse(44, 27, 2, 3, c1); }
    // runny: it oozes; dry: cracks, and crumbs fall
    if (f < 0.55) { const o = R(9 + 2 * Math.sin(sec * 2)); px.outlined(() => { px.rect(66, 40, 7, o, c); px.ellipse(69, 40 + o, 3.6, 3, c); }, c2); px.rect(67, 38, 5, o + 2, c); px.rect(67, 40, 1, o - 1, c1); }
    if (f > 0.7) for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 3.4 * Math.sqrt(i); px.rect(R(56 + r * Math.cos(a)), R(29 + r * Math.sin(a)), 2, 1, i % 2 ? c1 : c2); }
    if (dry > 0) { const L = [[[56, 12], [53, 20], [57, 27], [52, 35], [55, 46]], [[38, 27], [46, 29], [53, 26]], [[57, 27], [65, 31], [74, 29]], [[52, 35], [44, 40]], [[65, 31], [68, 40]]]; for (const l of L) for (let k = 1; k < l.length; k++) if (k / l.length < dry * 1.2) px.line(...l[k - 1], ...l[k], '#b98a2a'); }
    for (let i = 0; i < 9; i++) { const f0 = dry * 1.6 - i * 0.08; if (f0 > 0) { const y = Math.min(53, 44 + 16 * f0 * f0), x = 72 + i * 3.4 - (i % 3) * 5; px.outlined(() => px.rect(R(x), R(y) - 2, 3, 2, YH), YH2); } }
    return;
  }
  // two eggs in cups, cut across: the one out early runs down its cup, the one left in is firm to the middle
  px.rect(0, 0, 53, 61, '#cfe0ee'); px.rect(53, 0, 54, 61, '#f3dfae'); px.rect(52, 0, 1, 61, K); px.rect(0, 55, 107, 6, TAB); px.rect(0, 55, 107, 1, TAB1);
  const f = E(0.1, 0.4), late = E(0.44, 0.7), run = E(0.3, 0.6);
  for (const [x, soft] of [[26, true], [80, false]]) {
    const w = soft ? f : f, yk = soft ? 0 : late; px.outlined(() => { px.poly([[x - 14, 36], [x + 14, 36], [x + 10, 47], [x + 4, 50], [x + 4, 52], [x + 10, 55], [x - 10, 55], [x - 4, 52], [x - 4, 50], [x - 10, 47]], PL); });
    cut(x, 25, 23, 19, w, yk, { r: 9 }); px.outlined(() => px.poly([[x - 17, 37], [x + 17, 37], [x + 12, 48], [x + 5, 51], [x + 5, 53], [x + 11, 55], [x - 11, 55], [x - 5, 53], [x - 5, 51], [x - 12, 48]], PL)); px.rect(x - 16, 37, 33, 2, PL1);
    if (soft && run > 0) { const n = R(17 * run); px.outlined(() => { px.rect(x + 1, 31, 6, n, Y); px.ellipse(x + 3.5, 31 + n, 3.4, 2.6, Y); }, Y2); px.rect(x + 1, 28, 6, n + 3, Y); px.rect(x + 2, 31, 1, n, Y1); }
  }
}
