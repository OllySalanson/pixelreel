// "How does a compass know where north is?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a compass know where north is?', title = 'COMPASS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Its needle feels Earth\'s magnetic field and swings to line up with it. The red end points roughly north.',
  'The needle is a tiny magnet, balanced so it can spin freely. Earth\'s field twists it round, without touching it at all.',
  'Deep below us, hot liquid iron swirls in Earth\'s core as the planet turns. That moving iron creates the magnetic field your needle feels.',
  'So Earth acts as if a huge magnet were buried deep inside it. Its field spreads out near one pole and comes back in near the other.',
  'Put a small magnet near a big one and it twists to match, as dropped iron filings swing into lines. Your needle does the same thing.',
  'It points to magnetic north, which sits near, but not exactly at, the top of the Earth. So maps need a small correction for the difference.',
  'Iron and steel nearby pull the needle too, so a bridge or a car can send it wrong. Use a compass away from metal, with a map.'
];
export const seconds = [5.8, 7.4, 7.9, 7.2, 7.6, 8.3, 8.1];

export function draw(scene, t, px) {
  const S = px.seconds, PI = Math.PI, D = PI / 180;
  const SPACE = "#16203f", STAR = "#5d6fa6";
  const DIM = "#c98f2e", HOT = "#ffe28a";
  const RED = ["#f2695a", "#d8362f", "#9c1f2a"], GREY = ["#eef2f7", "#c3cbd8", "#8690a3"];
  const clamp = (v) => Math.max(0, Math.min(1, v));

  // a needle that overshoots, then settles
  const swing = (from, to, a, b) => {
    const u = clamp((t - a) / (b - a));
    const f = (1 - u * u) * (1 - u * u) * Math.cos(u * 7.85);
    return to + (from - to) * f;
  };

  // ---------- field lines: a clean one-cell line with bright dashes flowing along it
  const path = (pts, dim = DIM, hot = HOT) => {
    const c = [], o = [];
    for (const p of pts) {
      const x = Math.round(p[0]), y = Math.round(p[1]), l = c[c.length - 1];
      if (l && l[0] === x && l[1] === y) continue;
      c.push([x, y, p[2] !== false]);
    }
    for (let i = 0; i < c.length; i++) {
      const a = o[o.length - 1], n = c[i + 1];
      if (a && n && Math.abs(a[0] - n[0]) === 1 && Math.abs(a[1] - n[1]) === 1) continue;
      o.push(c[i]);
    }
    for (let i = 0; i < o.length; i++) {
      if (!o[i][2]) continue;
      if (o[i][0] < 0 || o[i][0] > 106 || o[i][1] < 0 || o[i][1] > 60) continue;
      const k = (((i - S * 7) % 12) + 12) % 12;
      px.set(o[i][0], o[i][1], k < 4 ? hot : dim);
    }
  };
  // true dipole line, running from the south end to the north end
  const dipole = (cx, cy, R, L, side, sx, rmin, vis) => {
    const a0 = Math.asin(Math.sqrt(Math.min(1, rmin / L))), n = 800, pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, th = PI - a0 - (PI - 2 * a0) * u;
      const s = Math.sin(th), r = L * s * s;
      pts.push([cx + side * sx * R * r * s, cy - R * r * Math.cos(th), vis ? vis(u) : true]);
    }
    path(pts);
  };

  // ---------- the Earth
  const LAND = [
    [[-168, 66], [-156, 71], [-125, 70], [-95, 69], [-82, 68], [-95, 60], [-92, 57], [-82, 55], [-79, 52], [-78, 58], [-74, 62], [-65, 59], [-56, 52], [-65, 45], [-70, 42], [-76, 35], [-81, 31], [-80, 25], [-83, 29], [-90, 30], [-97, 27], [-97, 21], [-91, 18], [-87, 21], [-88, 16], [-83, 14], [-82, 9], [-78, 8], [-85, 10], [-95, 16], [-105, 20], [-112, 28], [-117, 33], [-124, 40], [-124, 48], [-134, 57], [-150, 60], [-165, 55], [-160, 60]],
    [[-78, 8], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-39, -15], [-48, -27], [-57, -36], [-65, -42], [-68, -54], [-74, -50], [-72, -30], [-71, -18], [-80, -5]],
    [[-6, 35], [10, 37], [20, 32], [32, 31], [43, 12], [51, 11], [40, -4], [40, -15], [33, -26], [27, -34], [18, -34], [12, -17], [9, 0], [8, 5], [-8, 5], [-17, 14], [-16, 22], [-10, 30]],
    [[-9, 37], [-9, 43], [-2, 43], [-4, 48], [4, 52], [8, 57], [10, 54], [20, 55], [24, 59], [30, 60], [22, 61], [24, 66], [17, 61], [16, 56], [12, 56], [5, 59], [6, 62], [15, 69], [28, 71], [42, 67], [60, 69], [75, 73], [105, 77], [140, 73], [170, 69], [180, 66], [163, 60], [157, 52], [155, 59], [140, 54], [130, 43], [122, 40], [121, 30], [108, 21], [106, 10], [98, 10], [94, 17], [80, 14], [77, 8], [72, 20], [57, 25], [56, 18], [44, 12], [35, 29], [36, 36], [27, 37], [24, 38], [20, 41], [13, 45], [17, 40], [15, 38], [9, 44], [3, 43], [-1, 37]],
    [[-6, 50], [2, 51], [0, 53], [-2, 56], [-3, 59], [-6, 57], [-3, 54], [-5, 52]],
    [[-10, 52], [-6, 52], [-6, 55], [-9, 54]],
    [[-23, 64], [-14, 64], [-15, 66.5], [-23, 66]],
    [[44, -25], [47, -25], [50, -15], [44, -17]],
    [[114, -22], [122, -18], [131, -12], [136, -12], [140, -17], [142, -11], [146, -19], [153, -26], [150, -37], [140, -38], [131, -32], [116, -35]]
  ];
  const GREENLAND = [[-55, 82], [-30, 83], [-20, 76], [-24, 70], [-42, 60], [-52, 65], [-58, 75], [-70, 78]];
  const inside = (p, x, y) => {
    let r = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], b = p[j];
      if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
    }
    return r;
  };
  const SEA = ["#4a9bdc", "#2f78c0", "#235a99"], GRASS = ["#7cc25a", "#559c48", "#3b7540"];
  const SAND = ["#ecd48a", "#d0b066", "#a5874c"], ICE = ["#f7fbff", "#d8e6f2", "#aec4da"];
  const globe = (cx, cy, R, lon0, lat0) => {
    const c0 = Math.cos(lat0 * D), s0 = Math.sin(lat0 * D);
    const y0 = Math.max(0, Math.ceil(cy - R)), y1 = Math.min(60, Math.floor(cy + R));
    for (let y = y0; y <= y1; y++) {
      const Y = -(y - cy) / R;
      let runC = null, runX = 0;
      for (let x = 0; x <= 107; x++) {
        let c = null;
        const X = (x - cx) / R, q = 1 - X * X - Y * Y;
        if (x <= 106 && q >= 0) {
          const Z = Math.sqrt(q);
          const lat = Math.asin(Math.max(-1, Math.min(1, Y * c0 + Z * s0))) / D;
          let lon = lon0 + Math.atan2(X, Z * c0 - Y * s0) / D;
          if (lon > 180) lon -= 360;
          if (lon < -180) lon += 360;
          const l = -X * 0.5 + Y * 0.6 + Z * 0.62;
          const k = l > 0.72 ? 0 : l > 0.32 ? 1 : 2;
          let set = SEA;
          if (lat > 79 + 1.6 * Math.sin(lon * 0.11) || lat < -70 || inside(GREENLAND, lon, lat)) set = ICE;
          else {
            for (const p of LAND) {
              if (inside(p, lon, lat)) {
                set = lat > 15 && lat < 32 && lon > -18 && lon < 58 ? SAND : GRASS;
                break;
              }
            }
          }
          c = set[k];
        }
        if (c !== runC) {
          if (runC) px.rect(runX, y, x - runX, 1, runC);
          runC = c;
          runX = x;
        }
      }
    }
  };
  const space = (minY) => {
    px.rect(0, 0, 107, 61, SPACE);
    const st = [[6, 24], [14, 9], [97, 21], [101, 47], [4, 52], [88, 7], [30, 5], [10, 38], [94, 34], [72, 3]];
    for (const s of st) if (s[1] >= minY) px.set(s[0], s[1], STAR);
  };

  // ---------- magnets, needles, the compass. Angle 0 is up, clockwise.
  const needle = (cx, cy, len, w, a) => {
    const dx = Math.sin(a), dy = -Math.cos(a), nx = Math.cos(a), ny = Math.sin(a);
    const s = nx + ny > 0 ? 1 : -1;
    const T = [cx + dx * len, cy + dy * len], B = [cx - dx * len, cy - dy * len];
    const lit = [cx - s * nx * w, cy - s * ny * w], shd = [cx + s * nx * w, cy + s * ny * w], C = [cx, cy];
    px.outlined(() => {
      px.poly([B, lit, C], GREY[0]);
      px.poly([B, shd, C], GREY[2]);
      px.line(cx, cy, Math.round(B[0]), Math.round(B[1]), GREY[1]);
      px.poly([T, lit, C], RED[0]);
      px.poly([T, shd, C], RED[2]);
      px.line(cx, cy, Math.round(T[0]), Math.round(T[1]), RED[1]);
    });
    px.rect(cx - 1, cy - 1, 3, 3, "#7a5420");
    px.set(cx, cy, "#e0b252");
    px.set(cx - 1, cy - 1, "#e0b252");
  };
  const compass = (cx, cy, r, a, under) => {
    px.outlined(() => {
      px.ellipse(cx, cy, r, r, "#9a6a22");
      px.ellipse(cx - 0.5, cy - 0.5, r - 1, r - 1, "#e0b252");
    });
    px.ellipse(cx, cy, r - 2.5, r - 2.5, "#7a5420");
    px.ellipse(cx, cy, r - 3.5, r - 3.5, "#d9cda9");
    px.ellipse(cx + 0.5, cy + 0.5, r - 4.2, r - 4.2, "#f7f0dc");
    if (under) under();
    for (let i = 1; i < 8; i++) {
      const q = (i * PI) / 4, m = r - 5;
      px.set(Math.round(cx + Math.sin(q) * m), Math.round(cy - Math.cos(q) * m), "#6b7088");
      if (i % 2 === 0) px.set(Math.round(cx + Math.sin(q) * (m - 1)), Math.round(cy - Math.cos(q) * (m - 1)), "#6b7088");
    }
    px.set(cx, cy - r + 4, "#33406b");
    px.rect(cx - 1, cy - r + 5, 3, 1, "#33406b");
    needle(cx, cy, r - 6, 3, a);
  };
  const barMagnet = (cx, cy, w, h, a, shadow) => {
    const dx = Math.sin(a), dy = -Math.cos(a), nx = Math.cos(a), ny = Math.sin(a);
    const s = nx + ny > 0 ? 1 : -1;
    const P = (u, v) => [cx + dx * u + nx * v, cy + dy * u + ny * v];
    const quad = (u0, u1, v0, v1, c) => px.poly([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], c);
    if (shadow) {
      const q = [P(-h / 2, -w / 2), P(h / 2, -w / 2), P(h / 2, w / 2), P(-h / 2, w / 2)];
      px.poly(q.map((p) => [p[0] + 2, p[1] + 3]), shadow);
    }
    px.outlined(() => {
      quad(-h / 2, 0, -w / 2, w / 2, GREY[1]);
      quad(-h / 2, 0, -s * w / 2, -s * w / 4, GREY[0]);
      quad(-h / 2, 0, s * w / 4, s * w / 2, GREY[2]);
      quad(0, h / 2, -w / 2, w / 2, RED[1]);
      quad(0, h / 2, -s * w / 2, -s * w / 4, RED[0]);
      quad(0, h / 2, s * w / 4, s * w / 2, RED[2]);
    });
  };

  // ================= 0: compass on the Earth, needle swings into line with the field
  if (scene === 0) {
    space(20);
    const cx = 53, cy = 62, R = 42, c0 = Math.cos(18 * D), s0 = Math.sin(18 * D);
    px.ellipse(cx, cy, R + 1.6, R + 1.6, "#2f4a86");
    px.outlined(() => globe(cx, cy, 41.6, 10, 18));
    // a point at distance r, angle th from the pole, turned phi from the viewer
    const spot = (r, th, phi) => {
      const q = r * Math.sin(th), W = r * Math.cos(th);
      return [cx + R * q * Math.sin(phi), cy - R * (W * c0 - q * Math.cos(phi) * s0)];
    };
    // each line comes in from space, crosses the rim and runs on to the pole
    for (const f of [[80, 1.9], [60, 1.5], [40, 1.3]]) {
      for (const s of [-1, 1]) {
        const pts = [], land = Math.asin(Math.sqrt(1 / f[1]));
        for (let th = PI / 2; th > land; th -= 0.003) {
          const q = Math.sin(th);
          pts.push(spot(f[1] * q * q, th, s * f[0] * D));
        }
        for (let th = land; th > 0.05; th -= 0.005) pts.push(spot(1, th, s * f[0] * D));
        path(pts);
      }
    }
    const mid = [];
    for (let th = 0.6; th > 0.05; th -= 0.005) mid.push(spot(1, th, 0));
    path(mid);
    // the pole they all run to
    px.outlined(() => px.ellipse(53, 22, 2, 1.4, "#ffcf4a"));
    const tremble = Math.sin(S * 3) * 0.05 * (1 - px.ease(0.6, 0.8));
    compass(53, 44, 15, swing(-2.0, 0, 0.2, 0.72) + tremble, () => {
      // the same field runs on across the dial
      for (const lo of [-13, 0, 13]) {
        const pts = [];
        for (let th = 1.75; th > 0.17; th -= 0.006) {
          const p = spot(1, th, lo * D);
          const d = (p[0] - 53) * (p[0] - 53) + (p[1] - 44) * (p[1] - 44);
          pts.push([p[0], p[1], d < 102]);
        }
        path(pts, "#dcae52", "#b9761c");
      }
    });
    return;
  }

  // ================= 1: the needle is a magnet, level on its pin, seen from above
  if (scene === 1) {
    px.rect(0, 0, 107, 61, "#33496a");
    px.ellipse(57, 37, 39, 25, "#293c59");
    px.outlined(() => {
      px.ellipse(53, 34, 37, 25, "#9a6a22");
      px.rect(16, 30, 75, 4, "#9a6a22");
      px.ellipse(53, 30, 37, 25, "#e0b252");
    });
    px.ellipse(53, 30, 33.5, 22, "#7a5420");
    px.ellipse(53, 32, 33, 20, "#f7f0dc");
    for (let i = 0; i < 12; i++) {
      const q = (i * PI) / 6;
      px.rect(Math.round(53 + Math.sin(q) * 29), Math.round(32 - Math.cos(q) * 17), 2, 1, "#6b7088");
    }
    const PY = 25, sq = 0.66, aT = 0.95, len = 24, W = 5;
    const a = swing(aT - 2.3, aT, 0.53, 0.84) + 2 * PI * px.ease(0.27, 0.53)
      + 0.04 * Math.sin(S * 2) * (1 - px.ease(0.2, 0.3));
    // for a moment the needle shows itself as a plain bar magnet
    const bar = px.ease(0.03, 0.12) * (1 - px.ease(0.2, 0.3));
    const at = (ang, cx, cy, u, v) => [
      cx + Math.sin(ang) * u + Math.cos(ang) * v,
      cy + sq * (-Math.cos(ang) * u + Math.sin(ang) * v)
    ];
    const shape = (cx, cy) => ({
      T: at(a, cx, cy, len, 0), T1: at(a, cx, cy, len, -W * bar), T2: at(a, cx, cy, len, W * bar),
      B: at(a, cx, cy, -len, 0), B1: at(a, cx, cy, -len, -W * bar), B2: at(a, cx, cy, -len, W * bar),
      L: at(a, cx, cy, 0, -W), R: at(a, cx, cy, 0, W)
    });
    // its shadow lies on the dial, below it
    const sh = shape(56, 36);
    px.poly([sh.T1, sh.T2, sh.R, sh.L], "#d9cda9");
    px.poly([sh.B1, sh.B2, sh.R, sh.L], "#d9cda9");
    // Earth's field sweeping in, the middle line right through the needle
    const sweep = -115 + 230 * px.ease(0.48, 0.64);
    if (sweep > -114) {
      for (let v = -95; v <= 95; v += 19) {
        const pts = [];
        for (let u = -115; u <= 115; u += 0.5) {
          const p = at(aT, 53, PY, u, v);
          pts.push([p[0], p[1], u < sweep]);
        }
        path(pts, "#c07d1c", "#ffcf4a");
      }
    }
    // the pin
    px.outlined(() => {
      px.ellipse(53, 35, 5, 2, "#9a6a22");
      px.poly([[50, 35], [56, 35], [54, 26], [52, 26]], GREY[1]);
      px.poly([[54, 35], [56, 35], [54, 26]], GREY[2]);
    });
    px.line(51, 34, 52, 28, GREY[0]);
    // the needle, with a little thickness
    const n = shape(53, PY), C = [53, PY];
    const dn = (p, d) => [p[0], p[1] + d];
    const s = Math.cos(a) + Math.sin(a) > 0;
    const lit = s ? n.L : n.R, shd = s ? n.R : n.L;
    const Tl = s ? n.T1 : n.T2, Ts = s ? n.T2 : n.T1, Bl = s ? n.B1 : n.B2, Bs = s ? n.B2 : n.B1;
    px.outlined(() => {
      for (const d of [2, 1]) {
        px.poly([dn(n.B1, d), dn(n.B2, d), dn(n.R, d), dn(n.L, d)], "#5d667a");
        px.line(53, PY + d, Math.round(n.B[0]), Math.round(n.B[1]) + d, "#5d667a");
        px.poly([dn(n.T1, d), dn(n.T2, d), dn(n.R, d), dn(n.L, d)], "#74141f");
        px.line(53, PY + d, Math.round(n.T[0]), Math.round(n.T[1]) + d, "#74141f");
      }
      px.poly([n.B, Bl, lit, C], GREY[0]);
      px.poly([n.B, Bs, shd, C], GREY[1]);
      px.line(53, PY, Math.round(n.B[0]), Math.round(n.B[1]), GREY[1]);
      px.poly([n.T, Tl, lit, C], RED[0]);
      px.poly([n.T, Ts, shd, C], RED[1]);
      px.line(53, PY, Math.round(n.T[0]), Math.round(n.T[1]), RED[1]);
    });
    px.outlined(() => px.ellipse(53, PY - 1, 2, 1.5, "#e0b252"));
    px.set(52, PY - 2, "#f7f0dc");
    return;
  }

  // ================= 2: the Earth opens, liquid iron swirls, whole loops swell out of the core
  if (scene === 2) {
    space(0);
    const cx = 53, cy = 30, CORE = 0.546, INNER = 0.19;
    const R = 29.6 - 9 * px.ease(0.46, 0.64);
    const k = 0.78 * px.ease(0.02, 0.16);
    // distance from Earth's centre on the cut faces, 9 where the surface is still whole
    const cut = (x, y) => {
      if (k < 0.05) return 9;
      const h = (x - cx) / R / k, Y = (y - cy) / R;
      const r = Math.sqrt(h * h + Y * Y);
      return r < 0.985 ? r : 9;
    };
    const rock = ["#b8522e", "#a2432a", "#8a3626", "#6f2a20"];
    const iron = ["#ffe07a", "#fbad38", "#ec7f20", "#cc561b", "#a03c18"];
    px.outlined(() => {
      globe(cx, cy, R, 10, 8);
      if (k < 0.05) return;
      const x0 = Math.floor(cx - R * k), x1 = Math.ceil(cx + R * k);
      for (let y = 0; y <= 60; y++) {
        for (let x = x0; x <= x1; x++) {
          const r = cut(x, y);
          if (r > 1) continue;
          const near = [cut(x - 1, y), cut(x + 1, y), cut(x, y - 1), cut(x, y + 1)];
          const dark = x < cx ? 1 : 0;
          let c;
          if (Math.max(near[0], near[1], near[2], near[3]) > 1) c = "#4a2a1e";
          else if (r >= CORE) {
            if (Math.min(near[0], near[1], near[2], near[3]) < CORE) c = "#5a1c14";
            else c = rock[(r > 0.84 ? 2 : r > 0.69 ? 1 : 0) + dark];
          } else {
            const th = Math.atan2((y - cy) / R, (x - cx) / R / k), q = (r - INNER) / (CORE - INNER);
            const v = Math.sin(3 * (th - S * 0.7) + 4.5 * q + Math.sin(5 * th + S * 0.8 + 5 * q));
            c = iron[(v > 0.72 ? 0 : v > 0.1 ? 1 : v > -0.6 ? 2 : 3) + dark];
          }
          px.rect(x, y, 1, 1, c);
        }
      }
    });
    // the solid inner core, a whole ball
    if (k > 0.12) {
      const b = INNER * R, w = Math.min(1, k / 0.5);
      px.outlined(() => px.ellipse(cx, cy, b * w, b, "#ffd466"), "#5a1c14");
      px.ellipse(cx - 0.18 * b * w, cy - 0.18 * b, 0.7 * b * w, 0.7 * b, "#ffe9a6");
      px.ellipse(cx - 0.36 * b * w, cy - 0.36 * b, 0.28 * b * w, 0.28 * b, "#fffbe8");
    }
    // every loop starts and ends on the core, and swells out through the rock into space
    const g = px.ease(0.52, 0.83);
    if (g > 0.03) {
      for (const L of [1.55, 2.2, 3.05]) for (const s of [-1, 1]) {
        dipole(cx, cy, R, 0.58 + (L - 0.58) * g, s, k, CORE);
      }
    }
    return;
  }

  // ================= 3: Earth as one huge magnet
  if (scene === 3) {
    space(0);
    const cx = 53, cy = 30, R = 21;
    const g = px.ease(0.4, 0.83);
    if (g > 0) {
      for (const L of [1.3, 1.75, 2.4, 3.4, 8]) for (const s of [-1, 1]) {
        dipole(cx, cy, R, L, s, 1, 0.96, (u) => u <= g);
      }
    }
    px.outlined(() => globe(cx, cy, 20.6, 10, 8));
    const e = px.ease(0.1, 0.32);
    if (e > 0.12) {
      px.outlined(() => px.ellipse(cx, cy, 10.5 * e, 15.5 * e, "#6b3226"));
      px.ellipse(cx + 0.5, cy + 0.5, 9 * e, 14 * e, "#8a4430");
      barMagnet(cx, cy, 8 * e, 22 * e, PI);
    }
    return;
  }

  // ================= 4: small magnet, filings and compass all line up with the big one
  if (scene === 4) {
    const PAPER = "#ece5d2", SHADE = "#d6ccb2";
    px.rect(0, 0, 107, 61, PAPER);
    const mx = 56, my = 30, off = 15, smx = 89;
    const drop = px.ease(0.34, 0.47), line = px.ease(0.47, 0.7);
    if (drop > 0) {
      let id = 0;
      const filing = (x, y, dx, dy) => {
        id++;
        const h = Math.abs(Math.sin(id * 91.7));
        if (h > drop) return;
        if ((x - smx) * (x - smx) + (y - 30) * (y - 30) < 175) return;
        // the ones close to the magnet swing round first
        const far = Math.sqrt((x - mx) * (x - mx) + (y - my) * (y - my)) / 58;
        const w = clamp(line * 2 - far), b = 1 - w * w * (3 - 2 * w);
        const X = x + Math.sin(id * 12.9) * 1.8 * b, Y = y + Math.sin(id * 78.2) * 1.8 * b;
        const A = Math.atan2(dy, dx) + Math.sin(id * 43.7) * 1.5 * b;
        const ux = Math.cos(A) * 2, uy = Math.sin(A) * 2;
        px.line(Math.round(X - ux), Math.round(Y - uy), Math.round(X + ux), Math.round(Y + uy), id % 3 ? "#4a4f5c" : "#737a8a");
      };
      // u runs along the magnet, v away from it
      for (const deg of [14, 32, 50, 70, 92, 114, 134, 146, 158]) {
        let v = Math.sin(deg * D) * 3, u = off + Math.cos(deg * D) * 3;
        for (let i = 0; i < 170 && u > 0; i++) {
          const a1 = u - off, a2 = u + off;
          const r1 = Math.pow(v * v + a1 * a1, 1.5), r2 = Math.pow(v * v + a2 * a2, 1.5);
          let bv = v / r1 - v / r2, bu = a1 / r1 - a2 / r2;
          const m = Math.sqrt(bv * bv + bu * bu) || 1;
          bv /= m;
          bu /= m;
          if (i % 6 === 3 && (v > 11 || u > 22) && v < 32 && u < 58 && u > 1) {
            filing(mx + u, my + v, bu, bv);
            filing(mx + u, my - v, bu, -bv);
            filing(mx - u, my + v, -bu, bv);
            filing(mx - u, my - v, -bu, -bv);
          }
          v += bv;
          u += bu;
        }
      }
    }
    barMagnet(mx, my, 16, 36, PI / 2, SHADE);
    // the small magnet comes near and twists until it lies the same way
    const sx = 95 - (95 - smx) * px.ease(0, 0.16);
    barMagnet(sx, 30, 8, 20, swing(PI / 2 - 2.3, PI / 2, 0.13, 0.44), SHADE);
    // the compass does the same
    const c = px.ease(0.68, 0.78);
    if (c > 0) compass(Math.round(-18 + 37 * c), 30, 14, swing(-0.5, PI / 2, 0.7, 0.85));
    return;
  }

  // ================= 5: two poles, two lines from the compass, and the gap between
  if (scene === 5) {
    px.rect(0, 0, 107, 61, SPACE);
    px.set(8, 6, STAR);
    px.set(22, 4, STAR);
    px.set(102, 5, STAR);
    const NAVY = "#33406b";
    const cx = 53, R = 180, cy = 193, pole = 24, mxp = 69, ccy = 45, tilt = 20;
    px.ellipse(cx, cy, R + 1.7, R + 1.7, "#2f4a86");
    px.outlined(() => globe(cx, cy, 179.7, 49, tilt));
    // lines meeting at the magnetic pole
    const mX = (mxp - cx) / R, mC = Math.sqrt(1 - mX * mX);
    const M = [mX, mC * Math.cos(tilt * D), mC * Math.sin(tilt * D)];
    const e1 = [mC, (-mX * M[1]) / mC, (-mX * M[2]) / mC];
    const e2 = [
      M[1] * e1[2] - M[2] * e1[1],
      M[2] * e1[0] - M[0] * e1[2],
      M[0] * e1[1] - M[1] * e1[0]
    ];
    for (const f of [0.3, -0.25, -0.7, -1.2]) {
      const pts = [], cf = Math.cos(f), sf = Math.sin(f);
      for (let b = 0.75; b >= 0.01; b -= 0.002) {
        const cb = Math.cos(b), sb = Math.sin(b);
        const P = [0, 1, 2].map((i) => M[i] * cb + (e1[i] * cf + e2[i] * sf) * sb);
        pts.push([cx + R * P[0], cy - R * P[1], P[2] > 0]);
      }
      path(pts);
    }
    const down = [];
    for (let y = 0; y <= pole; y += 0.5) down.push([mxp, y]);
    path(down);

    const aim = Math.atan2(mxp - 53, ccy - pole);
    const up = px.ease(0.4, 0.55), gap = px.ease(0.63, 0.8), sight = px.ease(0.22, 0.34);
    // straight up from the compass to the top of the Earth
    const trueLine = () => {
      if (up < 0.02) return;
      const top = Math.round(41 - 41 * up);
      for (let y = 41; y >= top; y--) {
        if (y % 4 === 0) continue;
        px.set(53, y, y < 12 ? "#f7fbff" : NAVY);
      }
    };
    compass(53, ccy, 14, swing(-1.5, aim, 0.02, 0.32), trueLine);
    trueLine();
    needle(53, ccy, 8, 3, swing(-1.5, aim, 0.02, 0.32));
    // where the red end points
    for (let i = 11; i < 11 + 14 * sight; i++) {
      if (i % 4 === 2) continue;
      px.set(Math.round(53 + Math.sin(aim) * i), Math.round(ccy - Math.cos(aim) * i), RED[1]);
    }
    px.outlined(() => px.ellipse(mxp, pole, 2, 1.4, "#ffcf4a"));
    if (up > 0.5) px.outlined(() => px.ellipse(53, pole, 2, 1.4, "#f7fbff"));
    // the difference: an arrow from one to the other
    if (gap > 0.5) {
      const a = 55, b = 55 + Math.round(12 * gap);
      px.outlined(() => {
        px.rect(a, 18, b - a + 1, 1, "#ff9a4d");
        for (let i = 1; i < 3; i++) {
          px.rect(a + i, 18 - i, 1, 2 * i + 1, "#ff9a4d");
          px.rect(b - i, 18 - i, 1, 2 * i + 1, "#ff9a4d");
        }
      });
    }
    if (up > 0.6) px.label("true", 44, 8);
    px.label("magnetic", 83, 8);
    return;
  }

  // ================= 6: a steel bridge drags one needle off, the other stays true on its map
  const STEEL = "#8593ab", LIGHT = "#b4c0d2", DARK = "#5d6980";
  const TURF = "#6d8f63", BLADE = "#5c7c55", STONE = "#b0a693", STONE2 = "#8c8271";
  px.rect(0, 0, 107, 61, "#b3d3e6");
  // a slow cloud
  const drift = Math.round(S * 0.6);
  px.ellipse(18 + drift, 10, 9, 2.5, "#d3e8f2");
  px.ellipse(15 + drift, 8, 4, 3, "#d3e8f2");
  px.ellipse(21 + drift, 7, 5, 4, "#d3e8f2");
  px.ellipse(90, 42, 52, 12, "#93b39a");
  px.rect(50, 38, 57, 23, "#5b9cc9");
  for (let i = 0; i < 7; i++) {
    const x = 58 + ((i * 17 + S * 2.5) % 52);
    px.rect(Math.round(x), 41 + ((i * 5) % 13), 5, 1, "#7db5da");
  }
  // the bank, high on the left where the road runs
  px.rect(0, 23, 53, 38, TURF);
  px.outlined(() => px.rect(-2, 21, 55, 2, "#77736c"));
  // the stone end of the bridge goes right down into the bank
  px.outlined(() => {
    px.rect(51, 26, 8, 32, STONE);
    px.rect(57, 26, 2, 32, STONE2);
    for (let y = 30; y < 56; y += 5) px.rect(51, y, 8, 1, STONE2);
  });
  px.poly([[0, 50], [48, 50], [60, 49], [70, 53], [84, 56], [107, 58], [107, 61], [0, 61]], TURF);
  for (const p of [[4, 35], [14, 28], [43, 30], [3, 54], [46, 47], [58, 56], [98, 60]]) {
    px.set(p[0], p[1], BLADE);
    px.set(p[0] + 1, p[1] - 1, BLADE);
    px.set(p[0] + 2, p[1], BLADE);
  }
  // steel leg standing in the river
  px.outlined(() => {
    px.rect(95, 48, 12, 5, STONE);
    px.rect(95, 51, 12, 2, STONE2);
  });
  px.outlined(() => {
    px.rect(97, 25, 8, 23, STEEL);
    px.rect(97, 25, 2, 23, LIGHT);
    px.rect(103, 25, 2, 23, DARK);
  });
  for (let y = 29; y < 47; y += 4) {
    px.rect(100, y, 2, 2, DARK);
    px.set(100, y, LIGHT);
  }
  // the truss
  px.outlined(() => {
    px.line(52, 20, 60, 6, STEEL, 2);
    px.line(62, 20, 75, 7, STEEL, 2);
    px.line(78, 7, 91, 20, STEEL, 2);
    px.line(94, 20, 107, 7, STEEL, 2);
    for (const x of [60, 76, 92]) px.rect(x, 5, 2, 16, STEEL);
    px.rect(60, 5, 50, 3, STEEL);
    px.rect(60, 5, 50, 1, LIGHT);
    px.rect(60, 7, 50, 1, DARK);
  });
  // the deck that carries the road
  px.outlined(() => {
    px.rect(51, 21, 58, 5, STEEL);
    px.rect(51, 21, 58, 1, LIGHT);
    px.rect(51, 25, 58, 1, DARK);
  });
  for (let x = 54; x < 107; x += 4) px.set(x, 23, DARK);

  // a big folded map slides under the compass that is away from the metal
  const m = px.ease(0.6, 0.82);
  if (m > 0) {
    const oy = Math.round((1 - m) * 56);
    const PALE = "#f6eed6", FOLD = "#e6dabb", RIVER = "#5aa5d8", ROAD = "#d2603c", HILL = "#c79a63";
    px.outlined(() => {
      px.poly([[3, 9 + oy], [17, 6 + oy], [17, 66 + oy], [3, 66 + oy]], PALE);
      px.poly([[17, 6 + oy], [31, 9 + oy], [31, 66 + oy], [17, 66 + oy]], FOLD);
      px.poly([[31, 9 + oy], [45, 6 + oy], [45, 66 + oy], [31, 66 + oy]], PALE);
    });
    // a wood
    px.ellipse(10, 15 + oy, 5, 3, "#9cc47c");
    px.ellipse(13, 17 + oy, 3, 2, "#9cc47c");
    // a hill, drawn in rings
    px.ellipse(38, 17 + oy, 5.5, 4.5, HILL);
    px.ellipse(38, 17 + oy, 4.5, 3.5, PALE);
    px.ellipse(38, 17 + oy, 2.5, 1.8, HILL);
    px.ellipse(38, 17 + oy, 1.5, 0.8, PALE);
    // a river
    px.line(24, 10 + oy, 22, 16 + oy, RIVER, 2);
    px.line(22, 16 + oy, 26, 21 + oy, RIVER, 2);
    px.line(26, 21 + oy, 24, 30 + oy, RIVER, 2);
    // roads
    px.line(4, 26 + oy, 18, 23 + oy, ROAD);
    px.line(18, 23 + oy, 31, 25 + oy, ROAD);
    px.line(31, 25 + oy, 44, 28 + oy, ROAD);
    px.line(6, 26 + oy, 6, 58 + oy, ROAD);
    px.line(42, 28 + oy, 42, 58 + oy, HILL);
  }
  // one compass goes up to the steel, the other stays well away from it
  const near = Math.round(60 + 12 * px.ease(0.02, 0.24));
  const pulled = px.ease(0.4, 0.5);
  compass(near, 45, 14, swing(0, 1.2, 0.12, 0.48) + Math.sin(S * 4) * 0.05 * pulled);
  compass(24, 45, 14, Math.sin(S * 1.6) * 0.03);
  // the steel's pull: one plain arrow from the compass to the bridge's leg, nudging that way
  const reach = px.ease(0.2, 0.42);
  if (reach > 0.1) {
    const x0 = 87, len = Math.round(5 * reach), go = Math.round(0.5 + 0.5 * Math.sin(S * 3)), y = 39;
    px.outlined(() => {
      px.rect(x0 + go, y - 1, len, 3, "#ffd35a");
      for (let i = 0; i < 4; i++) px.rect(x0 + go + len + i - 1, y - 3 + i, 1, 7 - 2 * i, "#ffd35a");
    });
  }
}
