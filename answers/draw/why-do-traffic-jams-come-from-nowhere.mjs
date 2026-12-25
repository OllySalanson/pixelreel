// "Why do traffic jams come from nowhere?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do traffic jams come from nowhere?', title = 'TRAFFIC JAM';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'On a busy road, one driver braking too hard can be enough to start a whole traffic jam.',
  'The driver behind takes a moment to notice. By then they\'re closer, so they have to brake harder.',
  'It\'s like people queuing too close, where one little stumble becomes a pile-up further back, until somebody stops dead.',
  'Pulling away again is slow, because each driver waits for space. So cars pile in faster than they escape.',
  'That means the jam itself creeps backwards down the road, even though every car in it is heading forwards.',
  'So when you reach it, the driver who braked is long gone, and there\'s nothing to see.',
  'You can help by leaving a good gap. Then you can ease off gently, and the braking needn\'t spread.'
];
export const seconds = [4.9, 5.4, 7.3, 7.3, 6.1, 4.9, 6.3];

export function draw(scene, t, px) {
  const K = "#1a1a24";
  const R = Math.round;
  const mod = (a, n) => ((a % n) + n) % n;
  const mix = (a, b, p) => a + (b - a) * p;
  const E = (a, b) => px.ease(a, b);

  // l light, b body, s side in shade, d dark
  const PAL = {
    yellow: { l: "#ffe27a", b: "#f2b92c", s: "#d99a22", d: "#b97a1a" },
    blue: { l: "#7cc0f0", b: "#3b86cf", s: "#2f70b4", d: "#255a99" },
    purple: { l: "#b99fe2", b: "#7e5cb8", s: "#694a9e", d: "#533a85" },
    orange: { l: "#ffb27a", b: "#e8752f", s: "#c95f27", d: "#a84a1f" },
    white: { l: "#ffffff", b: "#d9dde6", s: "#c3c9d4", d: "#9aa3b5" }
  };
  // hair, hair shine, face, face shade, clothes
  const DRV = {
    yellow: { h: "#8d93a3", n: "#c3c9d4", f: "#f0c39c", s: "#c98d62", c: "#533a85" },
    blue: { h: "#2a1c1c", n: "#54403c", f: "#9a6240", s: "#7a4a30", c: "#3fb0a0" },
    purple: { h: "#b5502a", n: "#e08a50", f: "#f0c39c", s: "#c98d62", c: "#255a99" },
    white: { h: "#8d93a3", n: "#c3c9d4", f: "#9a6240", s: "#7a4a30", c: "#b5502a" }
  };
  const SKY = "#c4e6f0", GLASS = "#c4e6f0", ROAD = "#5c6170", PAINT = "#e9e5d3";
  const LIT = "#ff3b30", UNLIT = "#8c2230", LAMP = "#fff0b8";
  const HALO = "#f79a86", HOT = "#ff7a64", JAM = "#84424f", JAM2 = "#a04a55";
  const TYRE = "#2c2d38", HUB = "#c3c9d4", SHADE = "#474b59";

  // distance covered at speed v, braking to a stop between a and b
  function slowAt(v, a, b, u) {
    if (u < a) return v * u;
    const q = Math.min(u, b) - a;
    return v * (a + q - q * q / (2 * (b - a)));
  }
  // distance covered when easing from speed v0 to v1 between a and b
  function easeOff(v0, v1, a, b, u) {
    if (u < a) return v0 * u;
    const q = Math.min(u, b) - a;
    return v0 * a + v0 * q + (v1 - v0) * q * q / (2 * (b - a)) + v1 * Math.max(0, u - b);
  }

  // ---------- the road seen from the side ----------
  function sideBg(G, ry, tall, dashY, period) {
    px.rect(0, 0, 107, 61, SKY);
    const h1 = tall ? 26 : 17, w1 = tall ? 42 : 34;
    const h2 = tall ? 17 : 11, w2 = tall ? 30 : 27;
    for (let k = 0; k < 4; k++)
      px.ellipse(R(mod(k * 48 - G * 0.06, 192) - 42), ry - 2, w1, h1, "#aed9c8");
    for (let k = 0; k < 4; k++)
      px.ellipse(R(mod(k * 46 + 20 - G * 0.15, 184) - 38), ry - 1, w2, h2, "#97cba8");
    if (tall) {
      for (let k = 0; k < 3; k++) {
        const x = R(mod(k * 58 + 14 - G * 0.4, 174) - 30);
        px.rect(x - 1, ry - 16, 3, 14, "#80705c");
        px.ellipse(x, ry - 23, 9.3, 9.3, "#6aa980");
        px.ellipse(x - 2, ry - 25, 6.3, 6.3, "#7fba90");
      }
    }
    px.rect(0, ry - 3, 107, 3, "#7db588");
    if (tall) {
      for (let k = 0; k < 9; k++)
        px.rect(R(mod(k * 14 - G, 126)) - 8, ry - 6, 2, 5, "#9aa3b5");
      px.rect(0, ry - 8, 107, 2, HUB);
    }
    px.rect(0, ry, 107, 61 - ry, ROAD);
    px.rect(0, ry + 1, 107, 1, PAINT);
    for (let k = -1; k < 107 / period + 2; k++)
      px.rect(R(k * period - mod(G, period)), dashY, R(period * 0.45), 2, PAINT);
  }

  // heads in profile. a: white of the eye, o: open mouth, j: corner of a smile
  const HEADS = {
    blue: [
      "..hhhhh..",
      ".hhnhhhh.",
      "hhnhhfff.",
      "hhhhfaef.",
      ".hhsfaeff",
      "..hffjfff",
      "..hfffmm.",
      "...ffoo..",
      "...sff..."
    ],
    purple: [
      "..hhhhhh.",
      ".hhnhhhhh",
      ".hhhhfff.",
      ".hhffaef.",
      ".hhsfaeff",
      ".hhhffff.",
      "..hhhhmm.",
      "...hhooh.",
      "...hhh..."
    ],
    yellow: [
      "..hhhhhh.",
      ".hhnhhhhh",
      "hhnhhfff.",
      "hhhhfaef.",
      "hhhsfaeff",
      "hhhhffff.",
      "hhhfffmm.",
      ".hhffoo..",
      "...sff..."
    ]
  };

  // one hatchback, 40 long and 30 high, standing on row y.
  // k: how far the nose dips, g: brake strength 0..3, lean: driver thrown forward
  function tilt(o) {
    const X = R(o.x);
    return (u, h) => [X + R(u + (h - 6) * o.k), o.y - R(h - (u - 20) * o.k)];
  }
  function hatchGlow(o) {
    if (!o.g) return;
    const r = [0, 3.3, 5.3, 8.3][o.g], c = tilt(o)(0, 13);
    px.ellipse(c[0], c[1], r, r + 1, HALO);
    px.ellipse(c[0], c[1], r - 2, r - 1, HOT);
  }
  function hatch(o) {
    const X = R(o.x), y = o.y;
    if (X > 110 || X < -48) return;
    const p = PAL[o.n], v = DRV[o.n], T = tilt(o), lit = o.g > 0;
    const alarm = o.mood === "alarm", smile = o.mood === "smile";
    const poly = (pts, c) => px.poly(pts.map(q => T(q[0], q[1])), c);
    const seg = (u0, h0, u1, h1, c, w) => {
      const a = T(u0, h0), b = T(u1, h1);
      px.line(a[0], a[1], b[0], b[1], c, w || 1);
    };
    px.rect(X + 2, y, 37, 2, SHADE);
    px.outlined(() => {
      poly([[1, 17], [7, 28], [23, 28], [34, 17]], GLASS);
      seg(28, 17, 30, 22, K);
      const a = T(16, 27), hx = a[0] + o.lean, hy = a[1] + (o.lean > 0 ? 1 : 0);
      const hand = T(28, 20);
      px.rect(hx + 1, hy + 8, 8, 4, v.c);
      px.line(hx + 7, hy + 9, hand[0], hand[1], v.c);
      px.rect(hand[0], hand[1] - 1, 2, 2, v.f);
      px.sprite(HEADS[o.n], hx, hy, {
        h: v.h, n: v.n, f: v.f, s: v.s, e: K, m: v.s,
        a: alarm ? "#ffffff" : v.f,
        o: alarm ? "#4a1f1f" : (o.n === "purple" ? v.h : v.f),
        j: smile ? v.s : v.f
      });
      // roof and pillars
      poly([[5, 28], [8, 30], [22, 30], [25, 28]], p.b);
      seg(8, 30, 22, 30, p.l);
      poly([[0, 17], [5, 28], [8, 28], [4, 17]], p.b);
      poly([[14, 17], [14, 29], [15, 29], [15, 17]], p.b);
      seg(24, 29, 34, 18, p.b, 2);
      // lower body
      poly([[0, 18], [34, 18], [38, 16], [40, 13], [40, 7], [39, 5], [1, 5], [0, 8]], p.b);
      poly([[0, 8], [40, 8], [39, 5], [1, 5]], p.d);
      seg(0, 18, 34, 18, p.l);
      seg(34, 18, 38, 16, p.l);
      seg(14, 16, 14, 9, p.d);
      seg(27, 16, 27, 11, p.d);
      seg(17, 15, 19, 15, PAINT);
      poly([[0, 10], [0, 16], [2, 16], [2, 10]], lit ? LIT : UNLIT);
      if (lit) seg(1, 12, 1, 14, LAMP);
      poly([[37, 11], [40, 11], [40, 13], [38, 15], [37, 15]], LAMP);
      // wheels
      const ang = (o.G + o.x) / 6;
      for (const u of [9, 31]) {
        const cx = X + u, cy = y - 6;
        px.ellipse(cx, cy - 1, 6.3, 6.3, K);
        px.ellipse(cx, cy, 5.3, 5.3, TYRE);
        px.ellipse(cx, cy, 3.3, 3.3, HUB);
        for (let j = 0; j < 2; j++) {
          const b = ang + j * Math.PI / 2;
          px.line(R(cx - Math.cos(b) * 2), R(cy - Math.sin(b) * 2),
            R(cx + Math.cos(b) * 2), R(cy + Math.sin(b) * 2), "#7b8394");
        }
        px.set(cx, cy, TYRE);
      }
    });
  }

  // ---------- the road seen from behind and to the right (scenes 0 and 5) ----------
  // rb: row of the road at x = 9. bend: the road turns away and goes over a hill
  function slopeRoad(rb, G, bend) {
    const road = (x, off) => rb - 0.25 * (x - 9) + off;
    const strip = (x0, x1, o0, o1, c) => px.poly([
      [x0, road(x0, o0)], [x1, road(x1, o0)], [x1, road(x1, o1)], [x0, road(x0, o1)]], c);
    const chain = (pts, c, w) => {
      for (let i = 1; i < pts.length; i++)
        px.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, w || 1);
    };
    const end = bend ? 62 : 109;

    px.rect(0, 0, 107, 61, SKY);
    px.rect(0, 18, 107, 43, "#8fc07f");
    px.rect(0, 18, 107, 2, "#97cba8");
    // trees grow as they come towards us
    const tx = [0, 1, 2, 3, 4].map(k => mod(k * 26 + 12 - G * 0.6, 130) - 14).sort((a, b) => b - a);
    for (const x of tx) {
      const base = road(x, -17), H = base - 20;
      if (H < 3) continue;
      const r = H * 0.33, w = Math.max(1, R(H * 0.12));
      px.rect(R(x - w / 2), R(base - H * 0.5), w, R(H * 0.5) + 2, "#80705c");
      px.ellipse(R(x), R(base - H + r), r, r, "#5f9f76");
      if (r > 2) px.ellipse(R(x - r * 0.25), R(base - H + r * 0.8), r * 0.6, r * 0.6, "#7fba90");
    }
    // tarmac
    if (bend) {
      px.poly([[-2, road(-2, -11)], [62, road(62, -11)], [74, 28], [83, 24], [87, 21], [88, 18],
        [101, 18], [103, 22], [106, 27], [109, 30], [109, 62], [-2, 62]], ROAD);
      chain([[62, 33], [74, 30], [84, 26], [88, 22], [89, 18]], PAINT);
      chain([[100, 18], [102, 22], [105, 27], [109, 31]], PAINT);
      chain([[62, 27], [74, 24], [82, 21], [85, 18]], HUB);
    } else {
      px.poly([[-2, road(-2, -11)], [109, road(109, -11)], [109, 62], [-2, 62]], ROAD);
    }
    strip(-2, end, -10, -9, PAINT);
    // crash barrier
    for (let k = 0; k < 9; k++) {
      const x = R(mod(k * 14 - G, 126)) - 8;
      if (x < end) px.rect(x, R(road(x, -15)), 2, 4, HUB);
    }
    strip(-2, end, -16, -14.5, HUB);
    // lane lines
    for (let k = -1; k < 7; k++) {
      const x = k * 20 - mod(G, 20);
      if (!bend || x < 62) strip(x, x + 9, 3.5, 5, PAINT);
      if (!bend || x < 84) strip(x + 6, x + 15, 16, 17.8, PAINT);
    }
    if (bend) {
      px.line(80, 42, 86, 39, PAINT, 2);
      px.line(92, 35, 95, 32, PAINT);
      px.line(98, 28, 98, 25, PAINT);
    }
    return road;
  }

  // one whole car from behind and to the right. xf, yf: its near back corner on the road
  function quarter(name, xf, yf, s, g, roll) {
    const X = R(xf), Y = R(yf);
    if (X > 118 || X < -30) return;
    const p = PAL[name], v = DRV[name];
    const q = (a, b) => [X + R(a * s), Y + R(b * s)];
    // l along the car from its tail, w across from its right side, h up
    const P = (l, w, h) => q(l - w, -0.25 * l - 0.4 * w - h);
    const face = (pts, c) => px.poly(pts.map(a => P(a[0], a[1], a[2])), c);
    const at = (pts, c) => px.poly(pts.map(a => q(a[0], a[1])), c);
    const seg = (a, b, c, d, col) => {
      const m = q(a, b), n = q(c, d);
      px.line(m[0], m[1], n[0], n[1], col);
    };
    const wheels = () => {
      for (const l of [5, 17]) {
        const c = P(l, 0, 3);
        px.ellipse(c[0], c[1], 3.6 * s, 3.6 * s, K);
        px.ellipse(c[0], c[1], 2.7 * s, 2.7 * s, TYRE);
        if (s > 0.95) px.rect(c[0] - 1, c[1] - 1, 3, 3, HUB);
        else px.ellipse(c[0], c[1], 1, 1, HUB);
        px.set(c[0] + R(Math.cos(roll / 4)), c[1] + R(Math.sin(roll / 4)), TYRE);
      }
    };
    const lampH = s > 0.9 ? 4 : 3;
    const lamps = [q(-8, -11), q(-2, -8)];

    face([[0, -2, 0], [22, -2, 0], [22, 8, 0], [0, 8, 0]], SHADE);
    // the glow sits behind the tail, never over the car
    if (g) {
      const c = q(-4, -7);
      const rx = [0, 5.6, 7.3, 9.3][g] * s, ry = [0, 5.3, 6.6, 8][g] * s;
      px.ellipse(c[0], c[1], rx, ry, HALO);
      if (g > 1) px.ellipse(c[0], c[1], rx - 1.5, ry - 1.5, HOT);
    }
    px.outlined(() => {
      // back tyre on the far side
      face([[0, 8, 3], [0, 6, 3], [0, 6, 0], [0, 8, 0]], TYRE);
      // bonnet
      face([[15, 0, 8], [20, 0, 7], [22, 0, 6], [22, 8, 6], [20, 8, 7], [15, 8, 8]], p.l);
      // side
      face([[0, 0, 2], [22, 0, 2], [22, 0, 6], [20, 0, 7], [15, 0, 8], [0, 0, 8]], p.s);
      face([[0, 0, 2], [22, 0, 2], [22, 0, 3], [0, 0, 3]], p.d);
      // tail
      face([[0, 0, 2], [0, 0, 8], [0, 8, 8], [0, 8, 2]], p.b);
      face([[0, 0, 2], [0, 0, 3], [0, 8, 3], [0, 8, 2]], p.d);
      // cabin: side, back, roof
      at([[1, -8], [16, -12], [11, -18], [2, -16]], p.s);
      at([[1, -8], [-7, -11], [-4, -19], [2, -16]], p.b);
      at([[2, -16], [11, -18], [5, -21], [-4, -19]], p.l);
      // windows
      at([[0, -10], [-5, -12], [-3, -17], [1, -15]], GLASS);
      at([[3, -10], [6, -11], [6, -16], [3, -15]], "#a9cfdb");
      at([[8, -11], [14, -13], [10, -17], [8, -16]], "#a9cfdb");
      const hd = q(8, -15);
      px.sprite([
        ".hh.",
        "hhff",
        "hhff",
        ".ff.",
        "cccc"
      ], hd[0], hd[1], { h: v.h, f: v.f, c: v.c });
      seg(1, -8, 16, -12, p.b);
      seg(-7, -11, 0, -8, p.l);
      seg(9, -9, 9, -6, p.d);
      // number plate
      const pl = q(-5, -7);
      px.rect(pl[0], pl[1], s > 0.9 ? 3 : 2, 2, PAL.yellow.l);
      for (const c of lamps) px.rect(c[0], c[1], 3, lampH, UNLIT);
      wheels();
    });
    if (g) {
      const r = [0, 2.2, 2.7, 3.2][g] * s;
      for (const c of lamps) px.ellipse(c[0] + 1, c[1] + lampH / 2 - 0.5, r, r + 0.5, HOT);
      for (const c of lamps) {
        px.rect(c[0], c[1], 3, lampH, LIT);
        px.rect(c[0] + 1, c[1] + 1, 1, lampH - 2, LAMP);
      }
      wheels();
    }
  }

  // ---------- the motorway seen from above ----------
  const TOP = [
    ".lllllllllllllllll.",
    "rllwwwwwwwwwlllllly",
    "rbwwllllllwvwbbbbby",
    "bbwwbbbbbbvwwbbbbbb",
    "bbwwbbbbbbwwwbbbbbb",
    "bbwwbbbbbbwwwbbbbbb",
    "rbwwbbbbbbwwwbbbbby",
    "rddwwwwwwwwwddddddy",
    ".ddddddddddddddddd."
  ];
  const TOPB = [
    "..lllllllllllllllllllll..",
    ".rlllwwwwwbwwwwwwllllllly",
    "rrblwwllllllllwwwblllllyy",
    "rrbwwllllllllbwvvwbbbbbyy",
    "bbbwwlbbbbbbbbwvvwwbbbbbb",
    "bbbwwlbbbbbbbbwwvwwbbbbbb",
    "bbbwwlbbbbbbbbwwwwwbbbbbb",
    "bbbwwbbbbbbbbbwwwwwbbbbbb",
    "rrbwwbbbbbbbbbwwwwbbbbbyy",
    "rrbbwwddddddddwwwbbbbbbyy",
    ".rdddwwwwwdwwwwwwdddddddy",
    "..ddddddddddddddddddddd.."
  ];
  // brake light falling on the road behind a car, in a round pool
  function pool(xf, y, h, rx) {
    const cx = R(xf) - 1, cy = y + (h - 1) / 2;
    px.ellipse(cx, cy, rx, h / 2 + 1.5, JAM);
    px.ellipse(cx, cy, rx - 2.5, h / 2 - 1, JAM2);
  }
  function plan(big, name, xf, y, on) {
    const x = R(xf), p = PAL[name];
    const w = big ? 25 : 19, h = big ? 12 : 9, m = big ? 16 : 12;
    if (x > 112 || x < -w - 6) return;
    px.outlined(() => {
      px.sprite(big ? TOPB : TOP, x, y, {
        l: p.l, b: p.b, d: p.d, w: "#35506a", v: "#7fa3b8",
        r: on ? LIT : UNLIT, y: LAMP
      });
      px.set(x + m, y - 1, p.b);
      px.set(x + m, y + h, p.d);
    });
    if (on) {
      for (const q of (big ? [2, 8] : [1, 6])) {
        px.rect(x - 3, y + q, 2, 2, HOT);
        px.rect(x - 1, y + q, big ? 3 : 2, 2, LIT);
      }
    }
  }
  // drives up, stops at S at time A, pulls away at time D
  function path(u, S, A, D, v, b1, b2) {
    if (u < A) {
      const s = A - u;
      return S - (s > b1 ? v * (s - b1 / 2) : v * s * s / (2 * b1));
    }
    if (u <= D) return S;
    const q = u - D;
    return S + (q < b2 ? v * q * q / (2 * b2) : v * (q - b2 / 2));
  }

  // ---------- big wheel for the close-up ----------
  function bigWheel(cx, cy, ang) {
    px.ellipse(cx, cy, 8.3, 8.3, TYRE);
    px.ellipse(cx, cy, 5.3, 5.3, "#aab1bf");
    px.ellipse(cx, cy, 4.3, 4.3, "#d5dae3");
    for (let k = 0; k < 3; k++) {
      const a = ang + k * Math.PI / 3;
      px.line(R(cx - Math.cos(a) * 3.4), R(cy - Math.sin(a) * 3.4),
        R(cx + Math.cos(a) * 3.4), R(cy + Math.sin(a) * 3.4), "#7b8394");
    }
    px.ellipse(cx, cy, 1, 1, "#4a5064");
  }

  // =====================================================
  if (scene === 0) {
    // three whole cars with road between them: one brakes too hard, and each behind harder still
    const G = slowAt(170, 0.25, 0.9, t);
    const road = slopeRoad(59, G, false);
    const car = (name, x, g) => quarter(name, x, road(R(x), 0), 1, g, G + x);
    car("yellow", mix(85, 82, E(0.22, 0.5)), t >= 0.22 ? 2 : 0);
    car("blue", mix(42, 47, E(0.25, 0.65)), t >= 0.46 ? 3 : 0);
    car("purple", mix(-2, 12, E(0.35, 0.82)), t >= 0.66 ? 3 : 0);
    return;
  }

  // =====================================================
  if (scene === 1) {
    const move = E(0.5, 0.66), press = E(0.68, 0.82);
    const G = slowAt(260, 0.55, 1.1, t);
    sideBg(G, 46, false, 58, 36);
    const X = R(-3 + 12 * E(0.08, 0.78));
    const Y = press > 0.5 ? 1 : 0;
    const yx = R(96 - 6 * E(0.05, 0.7));
    const lit = t > 0.05;
    const yp = PAL.yellow, bp = PAL.blue;

    // the car in front
    px.rect(yx + 2, 55, 40, 2, SHADE);
    if (lit) {
      px.ellipse(yx - 1, 30, 7.3, 8.3, HALO);
      px.ellipse(yx - 1, 30, 4.3, 6.3, HOT);
    }
    px.outlined(() => {
      px.poly([[yx + 9, 8], [125, 8], [125, 49], [yx + 2, 49], [yx, 45], [yx, 26], [yx + 3, 21]], yp.b);
      px.rect(yx + 10, 8, 40, 1, yp.l);
      px.poly([[yx + 11, 11], [125, 11], [125, 21], [yx + 7, 21]], GLASS);
      px.rect(yx + 4, 23, 40, 1, yp.l);
      px.rect(yx + 1, 43, 40, 6, yp.d);
      px.rect(yx, 26, 5, 9, lit ? LIT : UNLIT);
      if (lit) px.rect(yx + 1, 28, 2, 5, LAMP);
      bigWheel(yx + 17, 47, (G + yx) / 8);
    });

    // the car behind, cut open
    const P = pts => pts.map(q => [q[0] + X, q[1] + Y]);
    const L = (a, b, c, d, col, w) => px.line(R(a) + X, R(b) + Y, R(c) + X, R(d) + Y, col, w || 1);
    px.rect(0, 55, 71 + X, 2, SHADE);
    px.outlined(() => {
      px.poly(P([[-34, 8], [30, 8], [34, 10], [49, 26], [65, 29], [72, 33], [74, 37], [74, 45], [72, 49], [-34, 49]]), bp.b);
      px.poly(P([[-34, 8], [30, 8], [31, 9], [-34, 9]]), bp.l);
      px.poly(P([[50, 27], [65, 30], [70, 33], [50, 30]]), bp.l);
      px.poly(P([[-34, 45], [74, 45], [72, 49], [-34, 49]]), bp.d);
      px.poly(P([[68, 34], [72, 34], [74, 38], [69, 38]]), LAMP);
      px.ellipse(61 + X, 47, 9.3, 9.3, K);
      bigWheel(61 + X, 47, (G + X) / 8);
    });
    // the opening, with a pale cut edge
    px.outlined(() => {
      px.poly(P([[-10, 12], [29, 12], [44, 27], [50, 30], [50, 44], [-10, 44]]), "#7a83a0");
    }, "#f4ecd8");
    px.poly(P([[-10, 13], [29, 13], [40, 25], [-10, 25]]), GLASS);
    px.rect(-3 + X, 12 + Y, 3, 14, "#39405a");
    px.rect(-10 + X, 43 + Y, 60, 2, "#39405a");

    // seat
    px.outlined(() => {
      px.poly(P([[4, 22], [9, 21], [13, 37], [26, 36], [27, 41], [7, 42]]), "#9a7a60");
      px.rect(4 + X, 15 + Y, 4, 6, "#9a7a60");
      px.poly(P([[4, 22], [6, 22], [10, 40], [7, 41]]), "#b8977a");
    });

    // dashboard
    const DK = "#2b2f42";
    px.poly(P([[40, 25], [44, 27], [50, 30], [50, 32], [44, 30]]), DK);

    // two pedals, each a small pad on a thin arm hanging from under the dashboard
    const push = 2 * press;
    L(50, 34, 48, 39, DK, 1);
    L(47, 38, 46, 42, DK, 2);
    L(48, 31, 45 + push, 35, DK, 1);
    L(44 + push, 33, 43 + push, 37, DK, 2);
    L(43 + push, 33, 42 + push, 37, HUB, 1);

    // steering wheel: a whole ring seen at a slant, its top tipped towards the windscreen
    L(35, 27, 44, 30, DK, 1);
    for (let y = 18; y <= 35; y++) {
      for (let x = 27; x <= 41; x++) {
        const dx = x - 34, dy = y - 26.5;
        const al = dx * 0.4 - dy * 0.92, ac = dx * 0.92 + dy * 0.4;
        const outer = (al / 6.6) * (al / 6.6) + (ac / 4) * (ac / 4);
        const inner = (al / 4.8) * (al / 4.8) + (ac / 2.2) * (ac / 2.2);
        if (outer <= 1 && inner > 1) px.set(x + X, y + Y, ac < 0 && al > 1 ? "#4a5064" : K);
      }
    }
    L(31, 28, 37, 26, K, 1);
    px.rect(33 + X, 26 + Y, 2, 2, K);

    // driver: the foot leaves the low pedal, then pushes the brake
    const lean = R(2 * press);
    const lift = Math.sin(move * Math.PI) * 1.5;
    const ax = mix(38, 36, move) + push, ay = mix(41, 40, move) - lift;
    const ftx = mix(43, 40, move) + push, fty = mix(40, 35.6, move) - lift * 0.5;
    const kx = mix(31, 30, move) + press, ky = mix(34, 33, move);
    const TR = "#d8c08a", TRD = "#b39a66", SW = "#3fb0a0", SWL = "#6fd0bf";
    const SK = "#9a6240", SKD = "#7a4a30";
    px.outlined(() => {
      L(ax, ay, ftx, fty, "#e06a3c", 3);
      L(kx, ky, ax, ay - 1, TRD, 4);
      L(16, 37, kx, ky, TR, 5);
      px.ellipse(R(kx) + X, R(ky) + Y, 2.3, 2.3, TR);
      px.rect(16 + X + lean, 22 + Y, 4, 4, SKD);
      px.poly(P([[13 + lean, 25], [21 + lean, 25], [23 + lean, 30], [21, 38], [11, 38], [11 + lean, 30]]), SW);
      px.poly(P([[13 + lean, 26], [15 + lean, 26], [13 + lean, 33], [12, 33]]), SWL);
      const alarmed = t > 0.42;
      px.sprite([
        "...hhhhhh...",
        "..hhnnhhhh..",
        "hhhnhhhhhhh.",
        "hhhhhhffff..",
        "hhhhhffaaf..",
        ".hhhsffwef..",
        "..hhsffwefff",
        "..hhffffffff",
        "...hffffmm..",
        "....ffffoo..",
        "....sffff..."
      ], 9 + X + lean, 13 + Y, {
        h: "#2a1c1c", n: "#54403c", f: SK, s: SKD,
        a: alarmed ? "#ffffff" : SKD, w: "#ffffff", e: K,
        m: SKD, o: alarmed ? "#4a1f1f" : SK
      });
    });
    // arm, with the hand closed round the near side of the rim
    px.outlined(() => {
      L(17 + lean, 28, 23 + lean, 31, SW, 3);
      L(23 + lean, 31, 29, 28, SW, 3);
      px.ellipse(31 + X, 27 + Y, 2.3, 2.3, SK);
    });
    L(17 + lean, 27, 22 + lean, 30, SWL, 1);
    return;
  }

  // =====================================================
  if (scene === 2) {
    const G = slowAt(260, 0.3, 0.84, t);
    const Y = 54;
    sideBg(G, 44, true, 57, 18);
    const b1 = t > 0.08, b2 = t > 0.28, b3 = t > 0.5;
    const x1 = mix(58, 95, E(0.05, 0.7)) + 3 * t;
    const x2 = mix(5, 53, E(0.08, 0.74));
    const x3 = mix(-52, 5, E(0.1, 0.82));
    // tyre marks left by the last car, fixed to the road
    if (b3) {
      const len = Math.max(0, G - slowAt(260, 0.3, 0.84, 0.5)) + 3;
      px.rect(R(x3 + 31 - len), Y - 1, R(len), 2, "#33363f");
    }
    const cars = [
      { n: "yellow", x: x1, y: Y, g: b1 ? 1 : 0, k: 0.02 * E(0.08, 0.2), lean: 0, G: G },
      { n: "blue", x: x2, y: Y, g: b2 ? 2 : 0, k: 0.07 * E(0.28, 0.42), lean: 0, G: G },
      {
        n: "purple", x: x3, y: Y, g: b3 ? 3 : 0, k: 0.14 * E(0.5, 0.64),
        lean: R(E(0.5, 0.64)), G: b3 ? -x3 : G, mood: b3 ? "alarm" : ""
      }
    ];
    for (const o of cars) hatchGlow(o);
    for (const o of cars) hatch(o);
    return;
  }

  // =====================================================
  if (scene === 3) {
    // close above the queue: it packs in from the left, only a few get away
    px.rect(0, 0, 107, 61, "#9ccb8c");
    px.rect(0, 3, 107, 56, ROAD);
    px.rect(0, 4, 107, 1, PAINT);
    px.rect(0, 57, 107, 1, PAINT);
    const names = [
      ["white", "blue", "yellow", "purple", "white"],
      ["purple", "orange", "white", "blue", "yellow"],
      ["blue", "yellow", "purple", "orange", "white"]
    ];
    const laneY = [8, 25, 42], dx = [0, -5, 3], dt = [0, 0.06, -0.05];
    const base = [0.62, 0.28, 0.84];
    const all = [];
    for (let n = 0; n < 3; n++) {
      for (let i = 0; i < 5; i++) {
        const S = 76 + dx[n] - i * 29;
        const A = i === 0 ? -0.3 : 0.21 * i + dt[n];
        const D = base[n] + 0.56 * i;
        all.push({
          n: names[n][i], x: path(t, S, A, D, 170, 0.12, 0.55),
          y: laneY[n], on: t > A - 0.08 && t < D
        });
      }
    }
    for (const c of all) if (c.on) pool(c.x, c.y, 12, 7.3);
    for (let k = 0; k < 7; k++) {
      px.rect(3 + k * 16, 22, 8, 1, PAINT);
      px.rect(3 + k * 16, 39, 8, 1, PAINT);
    }
    for (const c of all) plan(true, c.n, c.x, c.y, c.on);
    return;
  }

  // =====================================================
  if (scene === 4) {
    // further up: the red stretch slides left, every car rolls right
    px.rect(0, 0, 107, 61, "#9ccb8c");
    for (let k = 0; k < 7; k++) px.rect(4 + k * 12, 2 + (k * 5) % 7, 3, 1, "#8dbd7d");
    px.rect(0, 11, 107, 45, ROAD);
    px.rect(0, 12, 107, 1, PAINT);
    px.rect(0, 54, 107, 1, PAINT);
    const tree = (x, y, r) => {
      px.outlined(() => { px.ellipse(x, y, r + 0.3, r + 0.3, "#4f9465"); });
      px.ellipse(x - 1, y - 1, r - 1.7, r - 1.7, "#6bb07c");
      px.ellipse(x - 1, y - 2, 1.3, 1.3, "#8fcb95");
    };
    tree(93, 5, 4); tree(101, 5, 3);
    tree(15, 61, 5); tree(24, 61, 4); tree(60, 61, 5); tree(92, 61, 4);

    const u = 0.5 * t;
    const names = [
      ["white", "blue", "purple", "yellow", "white", "blue", "purple"],
      ["yellow", "orange", "white", "blue", "purple", "yellow", "white"],
      ["blue", "purple", "yellow", "white", "blue", "purple", "yellow"]
    ];
    const laneY = [15, 29, 43], dx = [0, -5, 3], dt = [0, 0.015, -0.01];
    const all = [];
    for (let n = 0; n < 3; n++) {
      for (let j = 0; j < 7; j++) {
        const i = j - 1;
        const S = 67 + dx[n] - i * 23;
        const A = -0.2 + 0.2 * i + dt[n];
        const D = A + 0.46;
        all.push({
          n: names[n][j], x: path(u, S, A, D, 150, 0.12, 0.15),
          y: laneY[n], on: u > A - 0.06 && u < D
        });
      }
    }
    for (const c of all) if (c.on) pool(c.x, c.y, 9, 7.3);
    for (let k = 0; k < 8; k++) {
      px.rect(3 + k * 14, 26, 6, 1, PAINT);
      px.rect(3 + k * 14, 40, 6, 1, PAINT);
    }
    for (const c of all) plan(false, c.n, c.x, c.y, c.on);
    px.label("jam", R(76 - 57 * t), 7);
    return;
  }

  // =====================================================
  if (scene === 5) {
    // the road of scene 0: the yellow car brakes, then drives off over the hill,
    // and cars go on joining a queue with nothing in front of it
    const road = slopeRoad(56, 0, true);
    const Z = 0.85;

    // the yellow car follows the bend and gets smaller
    const q = E(0.16, 0.74), r = 1 - q;
    const cx = r * r * 93 + 2 * r * q * 104 + q * q * 93;
    const cy = r * r * 36.5 + 2 * r * q * 32 + q * q * 21;
    const yp = PAL.yellow, yv = DRV.yellow;
    const cols = {
      l: yp.l, b: yp.b, d: yp.d, w: GLASS, h: yv.h, c: yv.c,
      r: UNLIT, p: "#ffffff", t: TYRE
    };
    if (q < 0.4) {
      const s = Z - 0.3 * q;
      quarter("yellow", cx - 7 * s, cy, s, t < 0.14 ? 1 : 0, cx);
    } else if (q < 0.78) {
      px.outlined(() => {
        px.sprite([
          "...lllllll...",
          "..bwwwwwwwb..",
          "..bwwwhhwwb..",
          ".bbwwwhhwwbb.",
          ".bbwwccccwbb.",
          "lllllllllllll",
          "rrbbbbbbbbbrr",
          "rrbbbdddbbbrr",
          "bbbbbbbbbbbbb",
          "ddddddddddddd",
          ".ttt.....ttt."
        ], R(cx) - 6, R(cy) - 11, cols);
      });
    } else {
      px.outlined(() => {
        px.sprite([
          "..lllll..",
          ".bwwhhwb.",
          ".bwwccwb.",
          "lllllllll",
          "rbbbbbbbr",
          "rbbdddbbr",
          "ddddddddd",
          ".tt...tt."
        ], R(cx) - 4, R(cy) - 8, cols);
      });
    }

    // the queue it left behind, still growing
    const car = (name, x, g) => quarter(name, x, road(R(x), 0), Z, g, x);
    car("blue", mix(53, 56, E(0, 0.12)), 2);
    car("purple", mix(0, 25, E(0, 0.36)), t > 0.14 ? 2 : 0);
    car("white", mix(-46, -6, E(0.22, 0.62)), t > 0.42 ? 2 : 0);

    if (t > 0.68) px.label("started it", 91, 9);
    return;
  }

  // =====================================================
  {
    // the same cars as scene 2, but with room between them
    const G = easeOff(170, 70, 0.45, 0.9, t);
    const Y = 54;
    sideBg(G, 44, true, 57, 18);
    const back = E(0.04, 0.32);
    const lit = t > 0.4;
    const yel = mix(64, 94, back) - 15 * E(0.42, 0.82);
    const blu = mix(12, 4, back);
    const cars = [
      { n: "yellow", x: yel, y: Y, g: lit ? 2 : 0, k: 0.05 * E(0.4, 0.52), lean: 0, G: G },
      { n: "blue", x: blu, y: Y, g: 0, k: 0, lean: 0, G: G, mood: "smile" }
    ];
    for (const o of cars) hatchGlow(o);
    for (const o of cars) hatch(o);
    if (yel - blu - 40 > 26) px.label("gap", R((blu + 40 + yel) / 2), 50);
  }
}
