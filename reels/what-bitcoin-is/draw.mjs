// "What is a bitcoin, actually?": each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run drawn-reels.
export const title = "THE NOTEBOOK";

export function draw(scene, t, px) {
  const s = px.seconds, R = Math.round, F = Math.floor, S = Math.sin, C = Math.cos, e = px.ease;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, frac = (v) => v - F(v);
  const hash = (n) => frac(Math.abs(S(n * 127.1 + 11.7) * 43758.5453));
  const INKY = "#141a2e", PAGE = "#f7efd9", RULE = "#c9d6e2", COVER = "#27407c", CLIT = "#4b6bb8", GOLD = "#ffd23f", GDK = "#d99a1c", GLT = "#fff0a0", RED = "#e0392f", GRN = "#35a853";
  const DIG = [["kkk", "k.k", "k.k", "k.k", "kkk"], [".k.", "kk.", ".k.", ".k.", "kkk"], ["kkk", "..k", "kkk", "k..", "kkk"], ["kkk", "..k", ".kk", "..k", "kkk"], ["k.k", "k.k", "kkk", "..k", "..k"], ["kkk", "k..", "kkk", "..k", "kkk"], ["kkk", "k..", "kkk", "k.k", "kkk"], ["kkk", "..k", "..k", ".k.", ".k."], ["kkk", "k.k", "kkk", "k.k", "kkk"], ["kkk", "k.k", "kkk", "..k", "kkk"]];

  // everybody's code is a little pattern of its own: Meg's is green, Sid's is blue
  const CODE = [["#2f9e57", "#c9f2cf", ["x.x.x", ".xxx.", "xx.xx", ".xxx.", "x.x.x"]], ["#2f6fd0", "#cfe4ff", ["xxxxx", "x...x", "..x..", "x...x", "xx.xx"]], ["#c04a9a", "#ffd3ee", [".x.x.", "xxxxx", "x.x.x", "..x..", ".xxx."]], ["#e07a2a", "#ffe2bd", ["xx.xx", "..x..", "xxxxx", "..x..", "x...x"]], ["#6a52c8", "#dcd3ff", ["..x..", ".x.x.", "x.x.x", ".x.x.", "xx.xx"]], ["#2aa3a3", "#cdf6f2", ["x...x", "xx.xx", ".xxx.", "xx.xx", "x.x.x"]]];
  function code(k, x, y, n, grey) {
    const [dark, light, rows] = CODE[k], a = grey ? "#9aa0ab" : dark, b = grey ? "#d5d8de" : light;
    px.rect(x, y, n, n, a);
    if (n >= 7) rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === "x") px.set(x + 1 + i, y + 1 + j, b); }));
    else if (n >= 5) for (const [i, j] of [[1, 1], [n - 2, 1], [R(n / 2) - 1, 2], [1, n - 2], [n - 2, n - 2]]) px.set(x + i, y + j, b);
    else if (n >= 3) px.rect(x + 1, y + 1, n - 2, n - 2, b);
  }
  const arrow = (x, y, w, c) => { px.rect(x, y, w, 1, c); for (let i = 1; i < 3; i++) { px.set(x + w - 1 - i, y - i, c); px.set(x + w - 1 - i, y + i, c); } };
  // one bitcoin sign on a gold square
  const bit = (x, y, big) => { px.rect(x, y, big ? 9 : 7, big ? 9 : 7, GOLD); px.rect(x, y + (big ? 8 : 6), big ? 9 : 7, 1, GDK); px.sprite(big ? [".kkkk..", ".k...k.", ".kkkk..", ".k...k.", ".k...k.", ".kkkk.."] : ["kkk..", "k..k.", "kkk..", "k..k.", "kkk.."], x + 1, y + (big ? 1 : 1), { k: "#7a4a08" }); };

  // the notebook: rings along the top, a blue cover round it, ruled lines. Each line says whose code to whose.
  const LINES = [[2, 3], [4, 0], [5, 2], [3, 4], [1, 5]];
  function pad(x, y, w, h, o = {}) {
    x = R(x); y = R(y); w = R(w); h = R(h);
    px.outlined(() => { px.rect(x, y, w, h, COVER); });
    px.rect(x, y, w, 1, CLIT); px.rect(x, y, 1, h, CLIT);
    px.rect(x + 1, y + 2, w - 2, h - 3, PAGE);
    for (let i = x + 2; i < x + w - 2; i += w > 30 ? 5 : 3) { px.rect(i, y - 1, 1, h > 12 ? 4 : 2, "#c3c8d4"); }
    const lh = o.lh ?? 9, n = o.n ?? 5, top = y + (o.top ?? 5);
    for (let r = 0; r < n; r++) {
      const ly = top + r * lh; if (ly + lh - 2 > y + h) break;
      if (lh > 4) px.rect(x + 2, ly + lh - 1, w - 4, 1, RULE);
      const it = (o.lines ?? LINES)[r]; if (!it) continue;
      const g = o.glow ? o.glow(r) : 0, k = lh - 2;
      if (g) px.rect(x + 2, ly - 1, w - 4, lh, g === 2 ? "#ffc9b8" : GLT);
      if (lh >= 8) {
        const a = x + F(w * 0.1), b = x + F(w * 0.52), part = it[2] ?? 1;
        code(it[0], a, ly, k);
        if (part > 0.35) arrow(a + k + 3, ly + F(k / 2), Math.max(3, R((b - a - k - 6) * cl((part - 0.35) / 0.4))), INKY);
        if (part > 0.8) code(it[1], b, ly, k);
        if (o.bits && part >= 1) bit(x + w - 13, ly);
      } else if (lh >= 5) {
        const a = x + 3, b = x + w - 3 - k, part = it[2] ?? 1; code(it[0], a, ly, k);
        if (part > 0.4) { const l = Math.max(2, R((b - a - k - 2) * cl((part - 0.4) / 0.4))); px.rect(a + k + 1, ly + F(k / 2), l, 1, INKY); if (part > 0.75) { px.set(b - 3, ly + F(k / 2) - 1, INKY); px.set(b - 3, ly + F(k / 2) + 1, INKY); } }
        if (part > 0.8) code(it[1], b, ly, k);
      }
    }
  }
  const pencil = (x, y) => { px.outlined(() => { px.poly([[x, y], [x + 5, y - 2], [x + 14, y - 11], [x + 11, y - 14], [x + 2, y - 5]], "#f0b429"); px.poly([[x + 11, y - 14], [x + 14, y - 11], [x + 16, y - 13], [x + 13, y - 16]], "#e8798a"); px.poly([[x, y], [x + 5, y - 2], [x + 2, y - 5]], "#f3d9b0"); }); px.set(x, y, INKY); px.set(x + 1, y - 1, INKY); };
  const tick = (x, y, c = GRN, w = 2) => { px.line(x, y + 2, x + 2, y + 4, c, w); px.line(x + 2, y + 4, x + 6, y - 1, c, w); };
  const desk = (a = "#1f4a55", b = "#245561") => { px.rect(0, 0, 107, 61, a); for (let y = 6; y < 61; y += 9) px.rect(0, y, 107, 1, b); };

  // ---------- 0: pop goes the coin, and there is the notebook ----------
  function scene0() {
    px.rect(0, 0, 107, 61, "#1f4a55");
    const up = e(0.42, 0.6);
    if (up > 0) pad(12, lerp(64, 21, up), 83, 46, { lh: 9, top: 5, n: 4, bits: true, glow: (r) => (t > 0.76 + r * 0.05 ? 1 : 0) });
    const pop = cl((t - 0.24) / 0.1), cx = 53, cy = 40;
    if (pop <= 0) {
      const w = Math.max(2, 18 * Math.abs(C(s * 1.5))), lit = w > 9;
      px.outlined(() => { px.ellipse(cx + 2, cy, w, 18, GDK); px.ellipse(cx, cy, w, 18, GOLD); });
      if (lit) { px.ellipse(cx, cy, w * 0.8, 14.5, GDK); px.ellipse(cx, cy, w * 0.74, 13.5, "#ffdf66"); const k = w / 18, X = (v) => R(cx + v * k); px.rect(X(-5), cy - 8, Math.max(2, R(3 * k)), 17, "#a8690f"); px.rect(X(-5), cy - 8, R(9 * k), 3, "#a8690f"); px.rect(X(-5), cy - 1, R(9 * k), 3, "#a8690f"); px.rect(X(-5), cy + 6, R(9 * k), 3, "#a8690f"); px.rect(X(3), cy - 6, Math.max(1, R(3 * k)), 5, "#a8690f"); px.rect(X(3), cy + 2, Math.max(1, R(3 * k)), 5, "#a8690f"); px.rect(X(-2), cy - 11, Math.max(1, R(2 * k)), 3, "#a8690f"); px.rect(X(-2), cy + 9, Math.max(1, R(2 * k)), 3, "#a8690f"); }
    } else if (pop < 1) for (let i = 0; i < 18; i++) { const a = i * 0.349, d = 15 + 12 * pop; const y = cy + S(a) * d * 0.8; if (y > 18) px.line(R(cx + C(a) * d), R(y), R(cx + C(a) * (d + 5 * (1 - pop))), R(cy + S(a) * (d + 5 * (1 - pop)) * 0.8), i % 2 ? GOLD : GLT, 2); }
  }

  // ---------- the world, and its copies ----------
  const X = (l) => (l + 172) / 354 * 107, Y = (l) => (80 - l) / 138 * 61;
  const LAND = [
    [-165, 65, -155, 71, -125, 70, -95, 73, -80, 73, -65, 60, -56, 52, -66, 44, -75, 39, -81, 30, -80, 25, -84, 30, -97, 27, -97, 20, -88, 21, -87, 15, -79, 8, -84, 9, -95, 15, -106, 21, -113, 30, -122, 36, -125, 48, -135, 58, -150, 60, -165, 55],
    [-70, 78, -30, 80, -20, 72, -42, 60, -53, 67], [-79, 9, -70, 12, -60, 8, -50, 0, -35, -6, -39, -15, -48, -26, -58, -36, -66, -46, -70, -55, -74, -50, -72, -32, -70, -18, -81, -6],
    [-16, 15, -17, 22, -9, 32, 0, 36, 11, 37, 20, 32, 32, 31, 37, 20, 43, 11, 51, 11, 42, -2, 39, -10, 35, -22, 27, -33, 18, -34, 12, -18, 13, -5, 9, 4, -5, 5, -13, 9],
    [-9, 37, -9, 43, -1, 44, -4, 48, 4, 52, 9, 56, 5, 60, 12, 66, 25, 71, 42, 67, 60, 70, 80, 73, 105, 77, 140, 73, 170, 70, 180, 66, 163, 58, 157, 51, 153, 60, 140, 54, 133, 43, 128, 36, 121, 38, 121, 30, 110, 20, 107, 11, 103, 2, 99, 10, 95, 17, 88, 22, 80, 14, 77, 8, 73, 18, 66, 25, 56, 27, 59, 22, 52, 16, 43, 13, 35, 29, 36, 36, 27, 37, 23, 37, 19, 41, 12, 44, 4, 43, -2, 37],
    [-5, 50, 2, 51, -1, 55, -3, 59, -6, 57, -3, 54], [131, 32, 140, 35, 143, 43, 139, 40], [96, 5, 105, -6, 116, -8, 118, 2, 108, 1], [131, -1, 141, -3, 149, -9, 138, -8],
    [114, -22, 122, -17, 131, -12, 137, -12, 142, -11, 146, -19, 153, -26, 150, -37, 140, -37, 130, -32, 116, -34], [173, -36, 177, -39, 171, -45, 168, -46]
  ];
  const TOWNS = [[-1, 53], [-75, 42], [-120, 40], [-98, 32], [-105, 55], [-60, -12], [-60, -33], [15, 48], [28, 60], [60, 56], [100, 60], [78, 22], [112, 32], [138, 38], [30, 5], [24, -27], [2, 18], [45, 24], [135, -24], [106, 12], [-150, 64], [-72, 2], [140, 64], [148, -34], [110, 48], [10, 30], [-100, 22], [36, 42], [-82, 62], [80, 42], [174, -41], [115, -3]];
  function mini(x, y, blink) { x = R(x); y = R(y); px.rect(x - 4, y - 3, 9, 8, INKY); px.rect(x - 3, y - 2, 7, 6, COVER); px.rect(x - 3, y - 1, 7, 5, PAGE); px.rect(x - 2, y, 5, 1, blink ? GDK : "#b9b2a0"); px.rect(x - 2, y + 2, 5, 1, blink ? GDK : "#b9b2a0"); for (let i = -2; i < 4; i += 2) px.set(x + i, y - 2, "#e6e9f0"); if (blink) { px.rect(x - 3, y - 1, 7, 1, GLT); px.rect(x - 3, y + 1, 7, 1, GLT); px.rect(x - 3, y + 3, 7, 1, GLT); } }
  function world(n, blink) {
    px.rect(0, 0, 107, 61, "#16304f"); for (let i = 0; i < 14; i++) px.rect(R(hash(i) * 100), R(hash(i + 30) * 60), 4, 1, "#1c3b5f");
    for (const l of LAND) { const p = []; for (let i = 0; i < l.length; i += 2) p.push([X(l[i]), Y(l[i + 1])]); px.poly(p.map(([a, b]) => [a, b + 1]), "#2b5548"); px.poly(p, "#4c8565"); }
    TOWNS.map((p, i) => [p, i]).filter(([, i]) => i < n).sort((a, b) => b[0][1] - a[0][1]).forEach(([p]) => mini(X(p[0]), Y(p[1]), blink));
  }
  function bank() {
    px.rect(0, 0, 107, 61, "#8fc3de"); px.rect(0, 53, 107, 8, "#8f8b96"); px.rect(0, 53, 107, 1, "#c7c3cc");
    const A = "#d9d2c2", B = "#b7ae9b", W = "#f0ebdf";
    px.outlined(() => {
      px.poly([[10, 17], [53.5, 1], [97, 17]], A); px.rect(10, 17, 87, 5, W); px.rect(14, 22, 79, 27, "#5b5668");
      px.rect(10, 49, 87, 4, W); px.rect(6, 53, 95, 4, A);
    });
    px.poly([[22, 15], [53.5, 4], [85, 15]], B); px.ellipse(53, 11, 3.4, 3.4, W); px.sprite([".kk", "k..", "kk.", "k..", "kkk"], 52, 9, { k: "#5b5668" });
    px.rect(10, 21, 87, 1, B); px.rect(10, 52, 87, 1, B);
    for (const x of [15, 28, 72, 85]) { px.rect(x, 22, 7, 27, W); px.rect(x + 5, 22, 2, 27, B); px.rect(x + 2, 24, 1, 23, A); px.rect(x - 1, 22, 9, 2, A); px.rect(x - 1, 47, 9, 2, A); }
    pad(38, 25, 31, 23, { lh: 6, top: 4, n: 3, glow: () => 0 });
  }
  function scene1() {
    if (t < 0.5) return bank();
    const n = 1 + F(cl((t - 0.54) / 0.24) * (TOWNS.length - 1) + 0.001);
    world(n, t > 0.8);
  }

  // ---------- people ----------
  function meg(x, by) {
    px.outlined(() => {
      px.rect(x - 7, by - 12, 14, 12, CODE[0][0]); px.rect(x - 7, by - 12, 4, 12, "#59c47c");
      px.rect(x - 5, by - 25, 10, 13, "#f3cba9"); px.rect(x - 6, by - 26, 12, 4, "#c5421f"); px.rect(x - 5, by - 27, 10, 1, "#c5421f"); px.rect(x - 7, by - 24, 2, 14, "#c5421f"); px.rect(x + 5, by - 24, 2, 14, "#a5351a"); px.rect(x - 5, by - 22, 2, 1, "#c5421f");
    });
    px.rect(x - 3, by - 19, 1, 2, INKY); px.rect(x + 2, by - 19, 1, 2, INKY); px.rect(x - 2, by - 15, 4, 1, "#a8463c"); px.set(x - 3, by - 16, "#a8463c"); px.set(x + 2, by - 16, "#a8463c");
  }
  function sid(x, by) {
    px.outlined(() => {
      px.rect(x - 7, by - 12, 14, 12, CODE[1][0]); px.rect(x - 7, by - 12, 4, 12, "#62a9ec");
      px.rect(x - 5, by - 24, 10, 12, "#e9b896"); px.rect(x - 6, by - 26, 12, 4, "#24468c"); px.rect(x - 5, by - 27, 10, 1, "#24468c"); px.rect(x - 7, by - 23, 6, 1, "#1a2f60");
      px.rect(x - 5, by - 16, 10, 5, "#f4f4f2"); px.rect(x - 3, by - 11, 6, 2, "#f4f4f2");
    });
    px.rect(x - 3, by - 20, 1, 2, INKY); px.rect(x + 2, by - 20, 1, 2, INKY); px.rect(x - 2, by - 15, 4, 1, "#a8463c");
  }
  const card = (k, x, y) => { px.outlined(() => px.rect(x - 5, y - 5, 11, 11, "#ffffff")); code(k, x - 3, y - 3, 7); };
  // ---------- 2: one line, and it turns up in every copy ----------
  function scene2() {
    desk();
    meg(10, 61); sid(97, 61); card(0, 10, 24); card(1, 97, 24);
    const w = 19, h = 17, all = e(0.74, 0.8);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const mid = r === 1 && c === 1, part = mid ? cl((t - 0.42) / 0.26) : all >= 1 ? 1 : 0;
      const ln = [[2, 3], [4, 5]]; if (part > 0) ln.push([0, 1, part]);
      pad(23 + c * 21, 3 + r * 19.5, w, h, { lh: 5, top: 3, n: 3, lines: ln, glow: (i) => (i === 2 && (all >= 1 || mid) ? 1 : 0) });
    }
    if (t > 0.36 && t < 0.72) { const k = cl((t - 0.42) / 0.26); pencil(R(lerp(47, 60, k)), R(36 + S(s * 9) * 0.8)); }
  }

  // ---------- 3: write what you like in yours ----------
  function strip(x, y, red) { px.outlined(() => { px.rect(x, y, 30, 9, red ? "#ffc9b8" : GLT); }); code(2, x + 1, y + 1, 7); for (let i = 0; i < 2; i++) bit(x + 11 + i * 9, y + 1); }
  function scene3() {
    desk();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      pad(66 + c * 21, 3 + r * 19.5, 19, 17, { lh: 5, top: 3, n: 3, lines: [[2, 3], [4, 5], [0, 1]] });
      const k = t - 0.62 - (r * 2 + c) * 0.025; if (k > 0) { px.outlined(() => { px.ellipse(66 + c * 21 + 15, 3 + r * 19.5 + 13, 5, 5, GRN); }); tick(R(66 + c * 21 + 12), R(3 + r * 19.5 + 11), "#ffffff", 1); }
    }
    const wr = cl((t - 0.08) / 0.2), bad = t > 0.54;
    pad(3, 4, 47, 54, { lh: 10, top: 6, n: 4, lines: [[2, 3], [4, 5], [0, 1]] });
    if (wr > 0) { px.rect(5, 39, 43, 11, bad ? "#ffc9b8" : GLT); code(2, 7, 41, 7); for (let i = 0; i < 3; i++) if (wr > 0.3 + i * 0.25) bit(18 + i * 9, 41); }
    if (t > 0.04 && t < 0.32) pencil(R(lerp(8, 42, wr)), R(48 + S(s * 9) * 0.8));
    // off goes a copy, and it bounces off all the others
    const go = cl((t - 0.36) / 0.14), fall = cl((t - 0.5) / 0.14);
    if (go > 0 && fall <= 0) strip(R(lerp(10, 33, go * go)), R(lerp(40, 22, go)), false);
    if (fall > 0) strip(R(33 - 8 * fall), R(22 + 28 * fall * fall - 9 * S(fall * 3.1416)), true);
    if (t > 0.5 && t < 0.6) for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; px.line(R(64 - C(a) * 1), R(26 + S(a) * 4), R(64 - C(a) * 4), R(26 + S(a) * 9), GLT, 1); }
    if (t > 0.66) { const x = 40, y = 54; px.outlined(() => { px.line(x - 5, y - 5, x + 5, y + 5, RED, 3); px.line(x - 5, y + 5, x + 5, y - 5, RED, 3); }); }
  }

  // ---------- 4: the key is a number ----------
  const NUM = "74093618527710463925584016239705";
  function key(x, y, ghost) {
    const g = ghost ? ["#3b7280", "#3b7280"] : [GOLD, GDK];
    if (ghost) { for (let i = 0; i < 40; i++) if (i % 3) { const a = i / 40 * 6.283; px.set(R(x + 11 + C(a) * 11), R(y + S(a) * 11), g[0]); } for (let i = 22; i < 84; i += 3) { px.rect(x + i, y - 5, 2, 1, g[0]); px.rect(x + i, y + 5, 2, 1, g[0]); } px.rect(x + 84, y - 5, 1, 4, g[0]); px.rect(x + 84, y + 1, 1, 4, g[0]); return; }
    px.outlined(() => {
      px.ellipse(x + 11, y, 12, 12, GOLD); px.rect(x + 20, y - 5, 65, 11, GOLD); px.rect(x + 66, y + 5, 6, 9, GOLD); px.rect(x + 76, y + 5, 7, 7, GOLD); px.rect(x + 22, y - 7, 4, 15, GDK);
    });
    px.outlined(() => px.ellipse(x + 10, y, 5, 5, "#1f4a55")); px.rect(x + 27, y - 5, 57, 1, GLT); px.rect(x + 27, y + 5, 39, 1, GDK); px.rect(x + 71, y + 6, 1, 7, GDK); px.rect(x + 82, y + 6, 1, 5, GDK);
    const go = F(s * 1.2); for (let i = 0; i < 13; i++) px.sprite(DIG[+NUM[(i + go) % 32]], x + 29 + i * 4, y - 2, { k: "#8a5408" });
  }
  function lock(x, y, open) { px.outlined(() => { px.rect(x - 4, y - (open ? 9 : 6), 2, 7, "#aeb6c4"); px.rect(x + 3, y - (open ? 9 : 6), 2, open ? 4 : 7, "#aeb6c4"); px.rect(x - 4, y - (open ? 10 : 7), 9, 2, "#aeb6c4"); px.rect(x - 6, y, 13, 11, open ? GRN : "#e0a52c"); }); px.rect(x - 1, y + 3, 3, 3, INKY); px.rect(x, y + 5, 1, 4, INKY); }
  function scene4() {
    desk();
    const line = e(0.4, 0.5), open = t > 0.62 && t < 0.8, lost = e(0.78, 0.9), use = e(0.55, 0.62) * (1 - e(0.76, 0.8));
    if (line > 0) {
      const y = R(lerp(64, 36, line));
      px.outlined(() => px.rect(4, y, 99, 21, PAGE)); px.rect(4, y + 19, 99, 1, RULE); if (open) px.rect(4, y + 1, 99, 18, GLT);
      px.outlined(() => px.rect(8, y + 4, 11, 11, "#ffffff")); code(0, 10, y + 6, 7); bit(24, y + 5, true);
      const a = open ? e(0.64, 0.7) : 0; if (a > 0) { px.outlined(() => px.rect(38, y + 9, R(24 * a), 2, INKY), PAGE); arrow(38, y + 9, R(24 * a), INKY); px.rect(38, y + 10, R(22 * a), 1, INKY); if (a > 0.9) { px.outlined(() => px.rect(65, y + 4, 11, 11, "#ffffff")); code(1, 67, y + 6, 7); } }
      lock(91, y + 7, open);
    }
    if (lost < 1) key(R(9 + 0 * use), R(16 + S(s * 0.9) * 0.8 + 4 * use + 60 * lost * lost), false);
    if (lost > 0.4) key(9, 16, true);
    if (t > 0.13 && t < 0.4) for (const [x, y] of [[14, 3], [50, 5], [90, 8]]) { const k = 1 + F(s * 2 + x) % 2; px.rect(x - k, y, 2 * k + 1, 1, "#ffffff"); px.rect(x, y - k, 1, 2 * k + 1, "#ffffff"); }
  }

  // ---------- where they come from: whoever adds a page is paid in new ones ----------
  function scene5() {
    desk("#22304f", "#26365a");
    const WIN = 2, turn = e(0.36, 0.46), who = t > 0.5, made = e(0.56, 0.64), drop = e(0.66, 0.8);
    pad(32, 3, 43, 25, { lh: 6, top: 4, n: 3, lines: turn >= 1 ? [[0, 1], [5, 3], [2, 4]] : [[2, 3], [4, 5], [3, 0]], glow: () => (turn >= 1 ? 1 : 0) });
    if (turn > 0 && turn < 1) { const h = R(22 * turn); px.outlined(() => px.rect(33, 26 - h, 41, h + 1, "#fffaf0")); }
    for (let i = 0; i < 4; i++) {
      const x = 2 + i * 26, win = who && i === WIN;
      px.outlined(() => { px.rect(x, 34, 25, 18, win ? GOLD : "#aeb6c4"); px.rect(x + 9, 52, 7, 3, "#7d8596"); px.rect(x + 5, 55, 15, 3, "#aeb6c4"); });
      px.rect(x + 2, 36, 21, 14, win ? "#3a3410" : "#0e1428");
      // each keeps its own copy, and a new page comes to every one
      if (!(win && drop > 0.45)) { const g = turn >= 1; px.rect(x + 7, 38, 11, 10, g ? "#ffef9c" : PAGE); px.rect(x + 7, 38, 11, 1, CLIT); for (let y = 41; y < 47; y += 2) px.rect(x + 9, y, 7, 1, g ? GDK : "#8794ad"); }
      if (F(s * 2 + i * 0.7) % 3) px.rect(x + 2, 51, 2, 1, "#35d06a");
    }
    // new ones: they were not there a moment ago
    if (made > 0) {
      const x = 2 + WIN * 26;
      for (let k = 0; k < 3; k++) {
        const p = cl(made * 1.8 - k * 0.4), d = cl(drop * 1.5 - k * 0.25), m = d * d * (3 - 2 * d); if (p <= 0) continue;
        const bx = R(lerp(80 + k * 9, x + 2 + k * 7, m)), by = R(lerp(12, 40, m));
        if (p < 1) { const r = 2 + 5 * p; for (let q = 0; q < 8; q++) px.set(R(bx + 3 + C(q * 0.785) * r), R(by + 3 + S(q * 0.785) * r), "#fff6c0"); }
        if (p > 0.4) px.outlined(() => bit(bx, by, false));
      }
    }
  }

  // ---------- 6: lines, thousands of copies, nobody in charge ----------
  function scene6() {
    const k = e(0.3, 0.55), here = [X(-1), Y(53)];
    world(k > 0.6 ? 1 + F(cl((t - 0.45) / 0.3) * (TOWNS.length - 1) + 0.001) : 0, true);
    if (k < 1) { const w = lerp(83, 7, k), h = lerp(52, 6, k), cx = lerp(53.5, here[0], k), cy = lerp(31, here[1], k); if (w > 16) { if (k < 0.02) px.rect(0, 0, 107, 61, "#1f4a55"); pad(cx - w / 2, cy - h / 2, w, h, { lh: Math.max(3, R(lerp(9, 2, k))), top: Math.max(2, R(lerp(6, 2, k))), n: 5, bits: w > 50, glow: () => 1 }); } }
  }
  [scene0, scene1, scene2, scene3, scene5, scene4, scene6][scene]();
}
