// "How does soap actually clean things?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does soap actually clean things?', title = 'SOAP';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Soap cleans by trapping grease and dirt in tiny balls water can carry away. It doesn\'t just wash them around.',
  'Grease clings to skin and plates, and plain water mostly slides off it. So the dirt simply stays where it is.',
  'Each soap molecule has two ends, one that loves water, one that loves grease. Think of a tiny double-sided magnet.',
  'The grease-loving tails dive into grease, while the water-loving heads face outwards. So the dirt gets wrapped up.',
  'That little ball rolls easily through water instead of sticking fast. Rinsing carries it, dirt and all, down the sink.',
  'Rubbing helps those tails reach into the grease and loosen it from the surface. Without rubbing, much dirt would stay behind.',
  'That\'s why water alone shifts dust, but a greasy pan needs soap. Soap gives grease a way to leave with the water.'
];
export const seconds = [6.1, 6.8, 7.3, 6.4, 7.1, 7.1, 6.6];

export function draw(scene, t, px) {
  const K = "#1a1a24";
  const W = "#86c5e3", WD = "#74b7d9", WL = "#b9e2f3";
  const G0 = "#fffbe0", G1 = "#ffe27a", G2 = "#f2c03a", G3 = "#c98f1c";
  const D1 = "#45434e", D2 = "#7b7887";
  const P0 = "#efffF6".toLowerCase(), P1 = "#a4f0c6", P2 = "#46c98d", P3 = "#23976b", TL = "#0f5a58";
  const s = px.seconds, PI = Math.PI, R0 = Math.round;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const e = (a, b) => { const v = clamp((t - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const mod = (a, b) => ((a % b) + b) % b;
  const E = (x, y, a, b, c) => px.ellipse(R0(x), R0(y), a, b, c);

  // ---------- the shared world ----------
  const water = (deep) => {
    px.rect(0, 0, 107, 61, W);
    for (let x = 0; x < 107; x++) {
      const y = deep + R0(2 * Math.sin(x * 0.12 + 1));
      px.rect(x, y, 1, 61 - y, WD);
    }
  };
  // light streaks showing which way the water runs
  const flow = (x0, x1, list, speed) => {
    const w = x1 - x0;
    for (const [y, b, l] of list) {
      const x = R0(mod(b + speed * s, w));
      const len = Math.min(l, w - x);
      if (len > 0) px.rect(x0 + x, y, len, 1, WL);
    }
  };
  const bubble = (x, lo, hi, ph) => {
    const y = R0(hi - mod(ph + s * 4, hi - lo));
    px.rect(x, y - 1, 2, 1, WL); px.rect(x, y + 2, 2, 1, WL);
    px.rect(x - 1, y, 1, 2, WL); px.rect(x + 2, y, 1, 2, WL);
  };
  const plate = (y) => {
    px.rect(0, y, 107, 61 - y, "#e6e1d6");
    px.rect(0, y + 1, 107, 2, "#fdfcf7");
    px.rect(0, 59, 107, 2, "#cbc4b7");
    px.rect(0, y, 107, 1, K);
  };
  // a grey bit of grit, size 1 to 3
  const chunk = (x, y, z) => {
    x = R0(x); y = R0(y);
    if (z <= 1) { px.rect(x, y, 2, 2, D1); px.set(x, y, D2); }
    else if (z === 2) {
      px.rect(x - 1, y, 4, 2, D1); px.rect(x, y - 1, 2, 1, D1);
      px.set(x, y, D2);
    } else {
      px.rect(x - 2, y - 1, 6, 3, D1); px.rect(x - 1, y - 2, 3, 1, D1);
      px.rect(x, y + 2, 3, 1, D1); px.rect(x - 1, y - 1, 2, 1, D2);
    }
  };
  const dirt = (cx, cy, rx, ry, rot) => {
    const L = ry >= 13 ? [[0.42, 0.1, 3], [-0.38, 0.32, 2], [0.02, -0.42, 2], [0.1, 0.55, 1], [-0.5, -0.12, 1]]
      : ry >= 6.5 ? [[0.3, 0.1, 2], [-0.36, 0.2, 1], [0.0, -0.38, 1]]
        : [[0.15, 0.05, 1]];
    const c = Math.cos(rot), n = Math.sin(rot);
    for (const [a, b, z] of L) chunk(cx + (a * c - b * n) * rx, cy + (a * n + b * c) * ry, z);
  };
  // glossy grease; st = 1 stuck down with a spreading foot, 0 = free
  const lump = (cx, cy, rx, ry, fl, st) => px.outlined(() => {
    E(cx, cy, rx, ry, G3);
    if (st > 0.25) {
      const w = R0(rx * 0.9 * (st - 0.25) / 0.75), y = R0(cy);
      px.rect(R0(cx) - w, y, 2 * w + 1, Math.max(1, fl - y + 2), G3);
      for (const d of [-1, 1]) E(cx + d * (w + 1), fl, 1 + 2.5 * st, 2.6 * st, G3);
    }
    E(cx - rx * 0.08, cy - ry * 0.1, rx * 0.86, ry * 0.84, G2);
    E(cx - rx * 0.24, cy - ry * 0.28, rx * 0.52, ry * 0.48, G1);
    E(cx - rx * 0.4, cy - ry * 0.5, Math.max(1, rx * 0.22), Math.max(0.6, ry * 0.13), G0);
    if (ry >= 7) px.line(R0(cx + rx * 0.62), R0(cy + ry * 0.4), R0(cx + rx * 0.42), R0(cy + ry * 0.62), G1, 1);
  });
  // soap molecules: {x, y, a (where the tail points), r, len}
  const soaps = (list) => {
    list.forEach((m, i) => {
      const c = Math.cos(m.a), n = Math.sin(m.a);
      const wide = m.r >= 2.2 ? 2 : 1, amp = m.r >= 3 ? 1.3 : m.r >= 2.2 ? 0.9 : 0.7;
      let ax = m.x + c * (m.r - 1), ay = m.y + n * (m.r - 1);
      for (let q = 0; q <= m.len + 0.01; q += 1) {
        const o = amp * Math.sin(q * 1.15 + 0.3 * Math.sin(s * 1.6 + i)) * Math.min(1, q / 2);
        const bx = m.x + c * (m.r + q) - n * o, by = m.y + n * (m.r + q) + c * o;
        px.line(R0(ax), R0(ay), R0(bx), R0(by), TL, wide);
        ax = bx; ay = by;
      }
    });
    list.forEach((m) => {
      const x = R0(m.x), y = R0(m.y);
      px.outlined(() => {
        px.ellipse(x, y, m.r, m.r, m.r > 2 ? P3 : P2);
        if (m.r > 2) px.ellipse(x - 1, y - 1, m.r * 0.65, m.r * 0.65, m.r >= 3 ? P2 : P1);
        else px.set(x + 1, y + 1, P3);
        px.set(x - 1, y - 1, P0);
        if (m.r >= 3) {
          px.set(x, y - 1, P1); px.set(x - 1, y, P1);
          px.set(x - 2, y - 1, P1); px.set(x - 1, y - 2, P1);
        }
      });
    });
  };
  // grease on a surface being wrapped, lifted and carried
  const trap = (o) => {
    const rx = lerp(o.R * 1.3, o.R, o.op), ry = o.R;
    const cx = lerp(o.x0, o.x1, o.mv);
    const cy = lerp(lerp(o.fl - o.R * 0.55, o.y1, o.op), o.y2, o.mv);
    const rot = o.mv * o.turn, near = o.hr + 0.8, n = o.S.length * 2;
    lump(cx, cy, rx, ry, o.fl, 1 - o.op);
    dirt(cx, cy, rx, ry, rot);
    o.floor();
    if (o.mark) o.mark(cx, cy, rx, ry);
    const list = [];
    o.S.forEach(([dx, dy], j) => {
      for (const side of [-1, 1]) {
        const a = -PI / 2 + side * (2 * j + 1) / n * PI + rot;
        const k = o.k(j);
        const bob = Math.sin(s * 1.4 + j * 1.7 + side) * 0.6;
        const x = lerp(o.x0 + side * dx, cx + Math.cos(a) * (rx + near), k);
        const y = Math.min(o.fl - o.hr - 1,
          lerp(o.fl - dy + bob, cy + Math.sin(a) * (ry + near), k));
        list.push({ x, y, a: Math.atan2(cy - y, cx - x), r: o.hr, len: o.len });
      }
    });
    soaps(list);
    return list;
  };
  const ball = (cx, cy, R, hr, n, len, rot, mark) => {
    lump(cx, cy, R, R, 0, 0);
    dirt(cx, cy, R, R, rot);
    if (mark) mark();
    const list = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI + rot;
      list.push({ x: cx + Math.cos(a) * (R + hr + 0.8), y: cy + Math.sin(a) * (R + hr + 0.8), a: a + PI, r: hr, len });
    }
    soaps(list);
  };

  // ---------- 0: the whole answer ----------
  if (scene === 0) {
    water(42);
    flow(0, 107, [[21, 10, 12], [44, 34, 14], [49, 88, 10], [53, 58, 13]], 9);
    const mv = e(0.5, 0.85), op = e(0.16, 0.42);
    const bx = R0(lerp(41, 64, mv));
    if (mv > 0.1) {
      const l = R0(15 * mv);
      px.rect(bx - 21 - l, 35, l, 1, "#ffffff");
      px.rect(bx - 23 - R0(l * 1.2), 41, R0(l * 1.2), 1, "#ffffff");
      px.rect(bx - 21 - l, 47, l, 1, "#ffffff");
    }
    trap({
      x0: 41, x1: 64, y1: 37, y2: 37, fl: 56, R: 11, hr: 2.3, len: 6, turn: PI / 2,
      S: [[5, 34], [14, 31], [22, 28], [32, 22], [36, 4], [22, 4]],
      k: (j) => j < 3 ? e(0.02 + j * 0.03, 0.2 + j * 0.03) : e(0.34 + (5 - j) * 0.03, 0.52 + (5 - j) * 0.03),
      op, mv, floor: () => plate(56),
      mark: (cx, cy, rx, ry) =>
        px.line(83, 37, R0(cx + rx * 0.66), R0(cy - ry * 0.45 * (1 - op)), K, 1)
    });
    px.label("grease", 93, 37);
    if (t > 0.8) {
      px.line(25, 27, 50, 27, K, 1);
      px.label("soap", 17, 27);
    }
    return;
  }

  // ---------- 1: water runs over grease and off ----------
  if (scene === 1) {
    const slope = (x) => 42 + (x - 54) * 0.22;
    const dome = (x, c, w, h) => {
      const v = (x - c) / w;
      return Math.abs(v) >= 1 ? 0 : h * Math.pow(1 - v * v, 0.6) * (1 + 0.05 * Math.sin(x * 0.42));
    };
    const gx = 44, gw = 28, gh = 16;
    const base = (x) => slope(x) - dome(x, gx, gw, gh);
    px.rect(0, 0, 107, 61, "#dcebf0");
    px.poly([[0, 18], [107, 41], [107, 61], [0, 61]], "#cfe2ea");
    px.outlined(() => px.poly([[-3, slope(-3)], [110, slope(110)], [110, 66], [-3, 66]], "#fdfcf7"));
    px.poly([[-3, slope(-3) + 4], [110, slope(110) + 4], [110, 66], [-3, 66]], "#e6e1d6");

    const layer = (c, w, h, col) => {
      for (let x = Math.ceil(c - w); x <= c + w; x++) {
        const q = dome(x, c, w, h), y0 = R0(slope(x) - q), y1 = R0(slope(x));
        if (y1 > y0) px.rect(x, y0, 1, y1 - y0, col);
      }
    };
    px.outlined(() => {
      layer(gx, gw, gh, G3);
      layer(gx - 1.5, gw * 0.9, gh * 0.84, G2);
      layer(gx - 8, gw * 0.5, gh * 0.68, G1);
    });
    for (let x = 28; x < 37; x++) px.rect(x, R0(slope(x)) - 10, 1, x > 29 && x < 35 ? 2 : 1, G0);
    for (let x = 60; x < 65; x++) px.set(x, R0(slope(x)) - 3, G1);
    for (const [x, h, z] of [[27, 5, 1], [46, 5, 3], [54, 10, 1], [57, 4, 2], [44, 11, 1]])
      chunk(x, slope(x) - h, z);

    const xf = lerp(10, 150, e(0.16, 0.78)), xt = lerp(-70, 84, e(0.24, 0.85));
    const cols = [];
    for (let x = -2; x <= 108; x++) {
      if (x <= xt || x >= xf) continue;
      const thick = 8 * Math.sqrt(Math.min(1, (xf - x) / 6)) * Math.pow(Math.min(1, (x - xt) / 14), 0.6);
      const b = base(x);
      const sm = (base(x - 5) + base(x - 2.5) + b + base(x + 2.5) + base(x + 5)) / 5;
      const f = thick / 8;
      const h = thick + (b - Math.min(sm, b)) * f + 0.8 * f * Math.sin(x * 0.3 - s * 3);
      const y0 = R0(b - h), y1 = R0(b);
      if (y1 > y0) cols.push([x, y0, y1]);
    }
    px.outlined(() => { for (const [x, y0, y1] of cols) px.rect(x, y0, 1, y1 - y0, W); });
    for (const [x, y0, y1] of cols) {
      const h = y1 - y0;
      if (h > 4) px.rect(x, y1 - 2, 1, 2, "#4a9fcb");
      px.rect(x, y0, 1, 1, WL);
      if (h > 5 && mod(x - s * 14, 23) < 6) px.rect(x, y0 + 2, 1, 1, "#ffffff");
    }
    // the pointer comes up from below, out of the water's way
    px.rect(38, 34, 1, 15, K);
    px.label("grease", 38, 53);
    if (t > 0.55) px.label("water", 91, 33);
    return;
  }

  // ---------- 2: the two ends ----------
  if (scene === 2) {
    px.rect(0, 0, 107, 46, W);
    px.rect(0, 46, 107, 15, WD);
    flow(0, 107, [[16, 60, 10], [22, 4, 8], [44, 30, 11], [55, 74, 10]], 5);
    bubble(9, 34, 58, 2); bubble(17, 46, 58, 9);
    const ph = e(0.18, 0.38), pg = e(0.42, 0.76);
    const xg = lerp(99, 50, pg);
    for (let y = 0; y < 61; y++) {
      const hump = 1 - Math.pow((y - 31) / 31, 2);
      const b = Math.max(48, R0(xg + 1.8 * Math.sin(y * 0.22 + s * 1.2) - hump * 26 * pg * (1 - pg)));
      if (b >= 107) continue;
      px.rect(b, y, 107 - b, 1, y > 45 ? G2 : G1);
      if (y > 3 && y < 42) px.rect(b + 2, y, 2, 1, G0);
      px.set(b, y, K);
    }
    for (const [dx, y, z] of [[14, 52, 3], [31, 50, 2], [46, 53, 3], [50, 17, 1]]) chunk(xg + dx, y, z);
    // water snug round the head that loves it
    if (ph > 0.05) px.ellipse(32, 31, 13 + 2.6 * ph, 13 + 2.6 * ph, WL);

    const pts = [];
    for (let i = 0; i <= 7; i++)
      pts.push([R0(43 + i * 7.2), R0(31 + (i % 2 ? 5 : -5) * (i ? 1 : 0) + Math.sin(s * 1.8 + i * 0.8))]);
    px.outlined(() => {
      for (let i = 0; i < 7; i++)
        px.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], TL, 4);
      for (const p of pts) px.ellipse(p[0], p[1], 2.3, 2.3, TL);
      px.ellipse(32, 31, 13, 13, P3);
      px.ellipse(31, 30, 11.3, 11.3, P2);
      px.ellipse(29, 28, 7.2, 7.2, P1);
      px.ellipse(27, 25, 2.5, 1.6, P0);
    });
    for (let i = 1; i < 7; i++)
      px.line(pts[i][0], pts[i][1] - 1, pts[i + 1][0], pts[i + 1][1] - 1, P2, 1);
    px.label("water", 20, 9);
    if (pg > 0.8) px.label("grease", 80, 9);
    return;
  }

  // ---------- 3: tails dive in, heads face out ----------
  if (scene === 3) {
    water(36);
    bubble(4, 40, 50, 3); bubble(101, 14, 50, 15); bubble(98, 20, 50, 32);
    const list = trap({
      x0: 53, x1: 53, y1: 28, y2: 28, fl: 52, R: 15, hr: 3.2, len: 7.4, turn: 0,
      S: [[7, 44], [20, 40], [28, 18], [36, 31], [42, 13], [31, 5]],
      k: (j) => j < 3 ? e(0.04 + j * 0.06, 0.28 + j * 0.06) : e(0.6 + (5 - j) * 0.035, 0.77 + (5 - j) * 0.035),
      op: e(0.44, 0.66), mv: 0, floor: () => plate(52)
    });
    // the word stays with one molecule all the way in
    const m = list[2];
    px.line(22, 10, R0(m.x - 5), R0(m.y), K, 1);
    px.label("soap", 14, 9);
    return;
  }

  // ---------- 4: down the sink ----------
  if (scene === 4) {
    const ST = "#c6ccd6", SH = "#929bab", HI = "#f3f6f9";
    px.rect(0, 0, 107, 61, "#f1ece0");
    px.rect(0, 15, 107, 46, "#8a95aa");
    // the steel sink and its pipe, cut open
    px.outlined(() => {
      px.rect(-3, 11, 113, 4, ST);
      px.poly([[4, 12], [102, 12], [102, 27], [96, 34], [94, 34], [94, 66], [72, 66], [72, 34], [10, 34], [4, 28]], ST);
    });
    px.rect(0, 11, 107, 1, HI);
    px.rect(12, 32, 60, 2, SH);
    px.rect(92, 35, 2, 26, SH);
    px.rect(72, 34, 1, 27, HI);
    px.outlined(() => px.poly([[8, 13], [98, 13], [98, 25], [93, 30], [90, 30], [90, 66], [76, 66], [76, 30], [13, 30], [8, 25]], "#e3e8ee"));
    px.outlined(() => px.rect(15, 9, 5, 9, W));
    // the rinse water, dipping over the plughole
    const top = [[8, 17], [66, 17], [75, 18], [80, 20], [83, 21], [86, 20], [91, 18], [98, 17]];
    px.poly(top.concat([[98, 25], [93, 30], [90, 30], [90, 66], [76, 66], [76, 30], [13, 30], [8, 25]]), W);
    for (let i = 0; i < top.length - 1; i++)
      px.line(top[i][0], top[i][1], top[i + 1][0], top[i + 1][1], WL, 1);
    px.rect(16, 10, 1, 13, WL);
    px.rect(18, 10, 1, 10, WL);
    const sp = R0(Math.sin(s * 2.5));
    px.rect(11 - sp, 16, 3, 1, "#ffffff");
    px.rect(21 + sp, 16, 3, 1, "#ffffff");
    flow(22, 75, [[20, 8, 8], [23, 36, 9], [28, 20, 8]], 14);
    for (const [x, b] of [[78, 4], [83, 18], [88, 29]])
      px.rect(x, 25 + R0(mod(b + s * 14, 38)), 1, 5, WL);
    // the tap
    px.outlined(() => {
      px.rect(2, 2, 6, 9, ST);
      px.rect(3, 1, 16, 6, ST);
      px.rect(14, 2, 7, 6, ST);
      px.rect(13, 7, 9, 2, SH);
      px.rect(4, 2, 14, 1, HI);
      px.rect(3, 3, 1, 8, HI);
      px.rect(8, 6, 6, 1, SH);
      px.rect(7, 7, 1, 4, SH);
      px.rect(20, 3, 1, 4, SH);
    });
    // the path: along the bottom of the sink, round the edge, down the pipe
    const path = (d, o) => {
      if (d < 64) return [14 + d, 26 - o];
      if (d < 72) {
        const a = (d - 64) / 8 * PI / 2;
        return [78 + 5 * Math.sin(a) + (o - 2) * Math.sin(a), 31 - 5 * Math.cos(a) - o * Math.cos(a)];
      }
      return [83 + o - 2, 31 + d - 72];
    };
    const go = 82 * e(0.04, 0.85);
    const dots = [];
    for (let i = 0; i < 6; i++) {
      const o = i === 0 ? 2 : (i % 2 ? 5 : 0);
      const p = path(2 + i * 9 + go, o);
      dots.push([R0(p[0]), R0(p[1] + 0.6 * Math.sin(s * 2 + i * 2))]);
    }
    // sight lines from one tiny ball to its close-up
    const cx = 38, cy = 45, [qx, qy] = dots[0];
    const dl = Math.max(1, Math.hypot(qx - cx, qy - cy));
    const nx = -(qy - cy) / dl, ny = (qx - cx) / dl;
    for (const d of [-1, 1])
      px.line(R0(qx + nx * 5 * d), R0(qy + ny * 5 * d), R0(cx + nx * 13 * d), R0(cy + ny * 13 * d), "#ffffff", 1);
    for (const [x, y] of dots) {
      if (y > 66) continue;
      px.outlined(() => px.sprite([".gGg.", "GyyyG", "gydyg", "GyyyG", ".gGg."], x - 2, y - 2,
        { g: P2, G: P3, y: G1, d: D1 }));
    }
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * 2 * PI;
      px.set(R0(qx + Math.cos(a) * 5.4), R0(qy + Math.sin(a) * 5.4), "#ffffff");
    }
    // the close-up: grease and grit, wrapped in soap, rolling
    px.outlined(() => {
      px.ellipse(cx, cy, 14, 14, "#ffffff");
      px.ellipse(cx, cy, 13, 13, W);
    });
    ball(cx, cy, 7, 1.8, 10, 4, s * 0.45, () => px.line(21, 45, 34, 45, K, 1));
    px.line(21, 45, 24, 45, K, 1);
    px.label("grease", 12, 45);
    return;
  }

  // ---------- 5: rubbing ----------
  if (scene === 5) {
    water(38);
    bubble(4, 10, 30, 6); bubble(101, 6, 30, 14);
    const fl = 53, st = 35;
    const rub = 7 * Math.sin(s * 3.2) * (1 - e(0.7, 0.84));
    const sx = R0(lerp(25, 67, e(0.04, 0.82)) + rub);
    // the grease that has not been rubbed yet: one stuck sheet
    const topAt = (x) => 45 + R0(0.8 * Math.sin(x * 0.35));
    px.outlined(() => {
      for (let x = sx - 1; x < 111; x++) px.rect(x, topAt(x), 1, fl - topAt(x) + 1, G2);
    });
    for (let x = sx - 1; x < 107; x++) {
      px.rect(x, topAt(x), 1, 2, G1);
      px.rect(x, fl - 2, 1, 2, G3);
      if (x % 17 < 5) px.set(x, topAt(x) + 1, G0);
    }
    for (const [x, y, z] of [[57, 49, 2], [67, 49, 1], [77, 49, 3], [88, 49, 1], [97, 49, 2], [103, 48, 1]])
      if (x > sx + 2) chunk(x, y, z);
    plate(fl);
    // soap waiting on top: without rubbing its tails only touch
    const wait = [];
    [53, 62, 71, 80, 89, 97, 104].forEach((x, i) => {
      if (x > sx + 16) wait.push({ x, y: 38.5 + 0.4 * Math.sin(s * 1.5 + i), a: PI / 2, r: 1.8, len: 4 });
    });
    soaps(wait);
    // rubbed loose: wrapped balls come out behind the sponge
    [[10, 43, 0.2, 0.46], [21, 23, 0.4, 0.66], [31, 43, 0.6, 0.84]].forEach(([x, y, a, b], i) => {
      const k = e(a, b);
      if (k <= 0) return;
      const bob = 0.6 * Math.sin(s * 1.3 + i * 2) * k;
      ball(lerp(sx - 12, x, k), lerp(43, y, k) + (i === 1 ? bob : 0), 5, 1.5, 9, 3, (1 - k) * 2 + i);
    });
    // the sponge, pressed on the plate behind and on the grease in front
    const M = "#f58fab", ML = "#ffc6d4", MD = "#c95f80";
    px.outlined(() => {
      px.poly([[sx - 25, st + 1], [sx - 24, st], [sx + 24, st], [sx + 25, st + 1], [sx + 25, 46], [sx + 24, 47],
        [sx + 5, 47], [sx - 2, 52], [sx - 24, 52], [sx - 25, 51]], M);
      px.rect(sx - 24, st, 48, 2, ML);
      px.rect(sx - 25, st + 2, 2, 13, ML);
      px.rect(sx - 23, 51, 20, 1, MD);
      px.rect(sx + 6, 46, 18, 1, MD);
      px.rect(sx + 24, st + 2, 1, 10, MD);
    });
    for (const [x, y, w] of [[-20, 13, 3], [-13, 11, 2], [-7, 13, 2], [-21, 8, 2], [-15, 7, 1], [22, 7, 2], [2, 10, 2], [-2, 13, 1]])
      px.rect(sx + x, st + y, w, Math.min(w, 2), "#b34d70");
    // the hand: wrist, back of the hand, thumb, four fingers over the sponge
    const SK = "#a96c46", SL = "#cb8d62", SD = "#85502f", NL = "#efc3a8";
    const hx = sx + 3;
    const fingers = [[-16, 5], [-7, 7], [2, 6], [11, 3]];
    px.outlined(() => {
      px.poly([[hx - 8, -9], [hx + 10, -9], [hx + 11, st - 17], [hx + 17, st - 12], [hx + 18, st - 4], [hx - 16, st - 4], [hx - 16, st - 12], [hx - 9, st - 17]], SK);
      px.line(hx - 13, st - 10, hx - 23, st - 3, SK, 7);
      px.ellipse(hx - 23, st - 2, 3.5, 3.5, SK);
      for (const [fx, len] of fingers) {
        px.rect(hx + fx, st - 5, 8, len + 5, SK);
        px.rect(hx + fx + 1, st + len, 6, 1, SK);
      }
    });
    px.rect(hx - 7, -9, 2, st - 7, SL);
    px.rect(hx + 9, -9, 2, st - 8, SD);
    px.line(hx - 8, st - 15, hx - 14, st - 11, SL, 2);
    px.line(hx - 17, st - 10, hx - 24, st - 5, SL, 1);
    px.line(hx - 16, st - 4, hx - 18, st - 2, SD, 1);
    px.rect(hx - 25, st - 3, 3, 3, NL);
    fingers.forEach(([fx, len], i) => {
      const x = hx + fx, end = st + len;
      px.rect(x, st - 4, 1, len + 4, SL);
      px.rect(x + 7, st - 4, 1, len + 4, SD);
      px.rect(x + 2, st - 6, 4, 1, SD);
      px.rect(x + 2, st - 7, 3, 1, SL);
      if (i) px.rect(x - 1, st - 6, 1, 3, SD);
      px.rect(x + 2, end - 3, 4, 3, NL);
    });
    // a rolled sleeve
    const cuff = st - 21;
    px.outlined(() => {
      px.rect(hx - 13, -10, 28, cuff + 10, "#7a5bb5");
      px.rect(hx - 13, -10, 3, cuff + 10, "#9d83d3");
      px.rect(hx + 12, -10, 3, cuff + 10, "#573e8a");
      px.rect(hx - 13, cuff - 4, 28, 1, "#573e8a");
    });
    return;
  }

  // ---------- 6: water alone, and water with soap ----------
  water(38);
  flow(0, 48, [[16, 30, 9], [24, 8, 11], [32, 40, 9]], -9);
  flow(51, 107, [[14, 6, 9], [24, 30, 11], [31, 18, 9], [38, 40, 8]], 9);
  const pan = () => {
    px.outlined(() => {
      px.poly([[1, 33], [5, 33], [8, 48], [94, 48], [97, 33], [111, 31], [111, 36], [101, 38], [97, 56], [5, 56]], "#555b6b");
      px.rect(7, 53, 89, 3, "#3b404d");
    });
    px.rect(9, 49, 85, 1, "#8b93a5");
    px.line(3, 35, 6, 50, "#8b93a5", 1);
    px.line(99, 34, 107, 33, "#8b93a5", 1);
  };
  const mv = e(0.7, 0.86);
  if (mv > 0.15) {
    const bx = R0(lerp(72, 91, mv)), l = R0(11 * mv);
    px.rect(bx - 16 - l, 18, l, 1, "#ffffff");
    px.rect(bx - 15 - l, 24, l, 1, "#ffffff");
    px.rect(bx - 11 - l, 30, l, 1, "#ffffff");
  }
  trap({
    x0: 72, x1: 91, y1: 31, y2: 17, fl: 48, R: 8, hr: 2.3, len: 4, turn: 0.9,
    S: [[5, 31], [13, 28], [18, 20], [18, 11], [18, 3]],
    k: (j) => j < 3 ? e(0.36 + j * 0.03, 0.5 + j * 0.03) : e(0.6 + (4 - j) * 0.03, 0.73 + (4 - j) * 0.03),
    op: e(0.52, 0.68), mv,
    floor: () => {
      // left half: the same grease, held fast whatever the water does
      lump(32, 43.6, 10.4, 8, 48, 1);
      dirt(32, 43.6, 10.4, 8, 0);
      pan();
      const shine = R0(30 * e(0.74, 0.86));
      if (shine > 0) px.rect(57, 49, shine, 1, "#eef3f9");
    }
  });
  // loose dust: a grey layer on the pan, swept off as a cloud by plain water
  const go = e(0.06, 0.36);
  const dx0 = lerp(14, 17, go), dy0 = lerp(46, 22, go);
  if (go > 0.1) {
    E(dx0 - 5 * go, dy0 + 1, 8 * go, 4 * go, "#9db3bf");
    E(dx0 + 5 * go, dy0, 8 * go, 4.6 * go, "#9db3bf");
    E(dx0, dy0 - 1, 7 * go, 5.4 * go, "#9db3bf");
  }
  const GREY = ["#6a6670", "#d9d6d6", "#8f8b94", "#eeebea"];
  for (let i = 0; i < 44; i++) {
    const row = i < 22 ? 0 : i < 36 ? 1 : 2;
    const hx = row === 0 ? 9 + (i % 11) : row === 1 ? 10 + ((i * 5) % 9) : 12 + ((i * 3) % 6);
    const hy = 46 - row - (i < 22 && i > 10 ? 1 : 0);
    const a = i * 2.4, r = Math.sqrt((i + 0.5) / 44);
    const x = lerp(hx, 17 + Math.cos(a) * r * 13 + Math.sin(s * 1.1 + i) * 0.7, go);
    const y = lerp(hy, 22 + Math.sin(a) * r * 6 + Math.sin(s * 1.3 + i * 2) * 0.6, go);
    px.rect(R0(x), R0(y), i % 5 === 0 ? 2 : 1, 1, GREY[i % 4]);
  }
  px.rect(48, 0, 3, 48, K);
  px.rect(49, 0, 1, 47, "#e8eef0");
  px.label("dust", 17, R0(dy0 - 13));
  px.label("soap", 64, 8);
}
