// "Why do stars twinkle?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do stars twinkle?', title = 'STARLIGHT';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Stars twinkle because moving air above us bends their light this way and that. The star itself stays steady.',
  'The light travels a huge distance to reach us, arriving as a neat, straight beam. We see the star as just a tiny point.',
  'Above us the air is never still, with warm and cold patches always moving and mixing. It works like heat shimmer rising off a hot road on a summer day.',
  'Those patches are thinner or thicker than the air beside them, so they bend the light a little differently. Each patch acts like a tiny lens in a rippling stream.',
  'So the beam seems to wiggle as it comes down, sometimes landing full on your eye and sometimes missing. That is the twinkle, bright then dim, bright then dim again.',
  'Planets look steadier because they are much closer, so they appear as small discs, not points. The wobbling averages out across the whole disc.',
  'From space there is no moving air to bend the light at all. So telescopes up there see stars shining perfectly steady.'
];
export const seconds = [6.3, 7.4, 8.9, 9.3, 9.1, 8.2, 7.1];

// The scenes with a face, looking up: the light, and what of it reaches the eye.
function lookingUp(scene, t, px) {
  const sec = px.seconds, PI = Math.PI, TAU = PI * 2;
  const K = "#1a1a24", NIGHT = "#151d40", NIGHT2 = "#1b2650";
  const mix = (a, b, f) => a + (b - a) * f;
  const mod = (a, n) => ((a % n) + n) % n;

  function night(list) {
    px.rect(0, 0, 107, 61, NIGHT);
    px.rect(0, 46, 107, 15, NIGHT2);
    list.forEach(p => px.set(p[0], p[1], "#7f8bb8"));
  }

  function hill(dy) {
    px.poly([[0, 57 + dy], [25, 55 + dy], [55, 57 + dy], [85, 55 + dy], [107, 57 + dy], [107, 62 + dy], [0, 62 + dy]], "#173a38");
    px.poly([[0, 60 + dy], [30, 58 + dy], [60, 60 + dy], [107, 58 + dy], [107, 62 + dy], [0, 62 + dy]], "#12302f");
  }

  function star(x, y, r) {
    const shape = (R, c) => {
      const pts = [];
      for (let i = 0; i < 16; i++) {
        const a = i * PI / 8;
        const q = i % 4 === 0 ? R : i % 2 === 0 ? R * 0.62 : R * 0.36;
        pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
      }
      px.poly(pts, c);
    };
    px.outlined(() => {
      shape(r, "#ffdf7a");
      px.line(x - r, y, x + r, y, "#ffdf7a");
      px.line(x, y - r, x, y + r, "#ffdf7a");
      px.ellipse(x, y, r * 0.42, r * 0.42, "#fff2b8");
    });
    px.ellipse(x, y, Math.max(1, r * 0.27), Math.max(1, r * 0.27), "#ffffff");
  }

  // ---------- light: a broad band of parallel rays falling straight down,
  // bent below the row ya; cold patches gather it, warm ones spread it ----------
  function makeBeam(o) {
    const k = TAU / o.lam, A = o.gain * o.lam / TAU;
    o.X = (u, y) => {
      const f = y <= o.ya ? 0 : Math.min(1.15, (y - o.ya) / (o.ye - o.ya));
      return o.ex + u - A * Math.sin(k * u - TAU * o.p) * f;
    };
    o.start = u => o.y0 + o.lean * Math.abs(u);
    return o;
  }

  function beamFill(o) {
    for (let y = Math.max(0, Math.floor(o.y0)); y < o.y1; y++) {
      const b = [];
      for (let i = 0; i < 109; i++) b.push(0);
      for (let u = -o.W; u <= o.W; u += 0.2) {
        if (y < o.start(u)) continue;
        const x = Math.round(o.X(u, y));
        if (x >= 0 && x < 107) b[x + 1] += 0.2;
      }
      for (let x = 0; x < 107; x++) {
        if (b[x + 1] <= 0) continue;
        const l = b[x] || b[x + 1], r = b[x + 2] || b[x + 1];
        const d = (l + 2 * b[x + 1] + r) / 4;
        px.set(x, y, d < 0.62 ? "#232b58" : d < 1.45 ? "#363c70" : d < 2.2 ? "#7a6a60" : d < 3.4 ? "#bd9a52" : "#ffe694");
      }
    }
  }

  function beamRays(o, gap, holes) {
    let i = 0;
    for (let u = -o.W + 0.5; u <= o.W; u += gap, i++) {
      for (let y = Math.max(0, Math.ceil(o.start(u))); y < o.y1; y++) {
        const x = Math.round(o.X(u, y));
        if (holes && holes.some(h => Math.abs(x - h[0]) <= h[2] && Math.abs(y - h[1]) <= h[3])) continue;
        px.set(x, y, mod(y - sec * 14 + i * 7, 24) < 4 ? "#ffffff" : "#f3d47c");
      }
    }
  }

  // ---------- moving air: one wide layer right across the sky ----------
  function airTemp(o, x, y) {
    return Math.cos(TAU / o.lam * (x - o.ex) - TAU * o.p +
      0.6 * Math.sin(y * 0.5 + sec * 0.9) + 0.25 * Math.sin(y * 0.21 - sec * 0.6));
  }

  function airLayer(o, top, bot) {
    for (let x = 0; x < 107; x++) {
      const a = top + 1.2 * Math.sin(x * 0.13 + sec * 0.8) + 0.7 * Math.sin(x * 0.31 - sec * 1.1);
      const b = bot + 1.2 * Math.sin(x * 0.11 - sec * 0.7 + 2) + 0.7 * Math.sin(x * 0.27 + sec);
      const lit = Math.abs(x - o.ex) <= o.W;
      for (let y = Math.max(0, Math.round(a)); y <= Math.round(b); y++) {
        const c = airTemp(o, x, y);
        const rim = y < a + 1 || y > b - 1;
        let col;
        if (rim) col = c > 0 ? "#28467c" : "#5d3a50";
        else if (lit) col = c > 0.45 ? "#5b90d4" : c > 0 ? "#3f6fb5" : c > -0.45 ? "#b5614a" : "#d9845a";
        else col = c > 0.45 ? "#3a66a8" : c > 0 ? "#2f5590" : c > -0.45 ? "#7d4850" : "#985a52";
        px.set(x, y, col);
      }
    }
  }

  // a breath of wind: a thin line that ends in a curl
  function wind(x, y, len, r, c) {
    [[0, 0, 1], [3, 3, 0.7], [-1, 6, 0.85]].forEach(q => px.rect(Math.round(x + q[0]), Math.round(y - 3 + q[1]), Math.round(len * q[2]), 1, c));
  }

  // ---------- the girl, in profile, head tipped back to look up; (ex, ey) is the front of her eye ----------
  function girl(ex, ey, s, glint) {
    const a = 1.05, ca = Math.cos(a), sa = Math.sin(a);
    const lx = -7.8, ly = -1;
    const cx = ex - s * (lx * ca - ly * sa), cy = ey - s * (lx * sa + ly * ca);
    const p = q => [cx + s * (q[0] * ca - q[1] * sa), cy + s * (q[0] * sa + q[1] * ca)];
    const b = q => [cx + s * q[0], cy + s * q[1]];
    const P = (l, c) => px.poly(l.map(p), c);
    const B = (l, c) => px.poly(l.map(b), c);
    const L = (m, n, c, w) => {
      const u = p(m), v = p(n);
      px.line(u[0], u[1], v[0], v[1], c, w || 1);
    };
    const HAIR = "#3a2430", HAIR2 = "#5f3d49";
    const SK = "#b9754a", SKL = "#d49263", SKD = "#925538";
    px.outlined(() => {
      B([[-6, 3], [8, 4], [9, 17], [-4, 17]], SKD);
      B([[-7, 13], [2, 15], [11, 11], [18, 15], [22, 22], [23, 40], [-11, 40], [-10, 20]], "#c8443c");
      P([[-5, -12], [-7.5, -9], [-9, -5], [-9.4, -3], [-8.6, -1], [-12.4, 3], [-9.6, 4.4],
         [-10.6, 6], [-9.4, 7], [-10.2, 8.5], [-8.8, 9.7], [-9.2, 12], [-6, 13.2], [3, 10],
         [8, 7], [10, 0], [7, -10], [0, -13]], SK);
      P([[-6, 13.2], [3, 10], [8, 7], [6, 4], [1, 8], [-5, 11.2]], SKD);
      P([[-5, -11], [-7.5, -9], [-9, -5], [-9.4, -3], [-7.8, -3.6], [-5, -7]], SKL);
      P([[-8.6, -1], [-12.4, 3], [-10, 3], [-7.8, 0.9]], SKL);
      P([[-6.8, -9.4], [-5.4, -12.8], [0, -14.6], [7, -13], [12, -8], [13, -1], [11, 5],
         [7, 8.5], [5, 6], [4.4, 1], [1.4, -1], [-1, -4], [-2.5, -7.5]], HAIR);
    });
    P([[-3.8, -11.4], [-2, -13], [4, -12.4], [7, -10], [1, -10.8]], HAIR2);
    const ear = p([3, 1.2]);
    px.ellipse(ear[0], ear[1], 2.2 * s, 2.2 * s, SKD);
    px.ellipse(ear[0], ear[1] - 0.3 * s, 1.4 * s, 1.4 * s, SK);
    const ck = p([-4.2, 5]);
    px.ellipse(ck[0], ck[1], 1.7 * s, 1.7 * s, "#c9694e");
    L([-9.3, 7], [-6, 6.2], "#6b2c2a");
    L([-8, -5.8], [-3.4, -6], HAIR, s > 1.4 ? 2 : 1);
    // the eye
    P([[-3.2, -0.8], [-7.6, -3.2], [-8.5, -1.2], [-7.6, 1.1]], "#f6f4ee");
    P([[-6, -2.4], [-7.6, -3.1], [-8.5, -1.2], [-7.6, 0.7], [-6, 0]], "#6b3f22");
    const pu = p([-7.4, -1.2]);
    px.ellipse(pu[0], pu[1], Math.max(0.6, 0.75 * s), Math.max(0.6, 0.75 * s), "#120c10");
    L([-3.4, -0.4], [-7.6, 1.5], SKD);
    L([-2.8, -1], [-8.6, -3.6], K, s > 1.4 ? 2 : 1);
    // the light that gets into it
    if (glint >= 0) {
      const X = Math.round(ex), Y = Math.round(ey);
      const n = Math.round((s > 1.4 ? 11 : 8) * (0.1 + 0.9 * glint));
      px.line(X - n, Y, X + n, Y, "#fff2b8");
      px.line(X, Y - n, X, Y + n, "#fff2b8");
      if (n > 4) px.ellipse(X, Y, n * 0.36, n * 0.36, "#fff2b8");
      if (n > 3) px.rect(X - 1, Y - 1, 3, 3, "#ffffff");
      px.set(X, Y, "#ffffff");
    }
  }

  // star, moving air and eye, all in one picture
  function starAirEye(o) {
    const bm = makeBeam({
      ex: o.ex, W: o.W, lam: o.lam, p: o.p, gain: 1.12, ya: (o.top + o.bot) / 2, ye: o.ey,
      y0: o.sy + 3, lean: 0.2, y1: 61
    });
    beamFill(bm);
    airLayer(bm, o.top, o.bot);
    for (let i = 0; i < 3; i++) {
      wind(mod(12 + i * 46 + o.lam * o.p, 138) - 24, o.bot - 2, 13, 2.6, "#cfe0f5");
    }
    beamRays(bm, 3.2);
    star(o.ex, o.sy, 6);
    if (o.hill) hill(0);
    const g = (1 + Math.cos(TAU * o.p)) / 2;
    girl(o.ex, o.ey, o.s, g * g);
  }

  // =====================================================================
  if (scene === 0) {
    night([[8, 24], [22, 20], [35, 26], [72, 21], [88, 25], [100, 20], [6, 47], [18, 52]]);
    starAirEye({
      ex: 53, sy: 24, ey: 49, s: 1.1, W: 23, lam: 26, p: 4 * t,
      top: 31, bot: 40, hill: true
    });
    px.label("moving air", 89, 45);
    return;
  }

  if (scene === 1) {
    px.rect(0, 0, 107, 61, NIGHT);
    [[8, 9], [20, 30], [13, 46], [30, 5], [92, 8], [101, 27], [90, 44], [82, 53], [24, 52], [99, 50]]
      .forEach(p => px.set(p[0], p[1], "#7f8bb8"));
    const go = px.ease(0.04, 0.36);
    const sx = 53, sy = Math.round(mix(30, 9, go));
    const r = mix(20, 2, go);
    const rise = Math.round(26 * (1 - px.ease(0.1, 0.38)));
    const front = px.ease(0.36, 0.66);
    if (front > 0.02) {
      const bm = makeBeam({
        ex: sx, W: 20.5, lam: 26, p: 0, gain: 0, ya: 60, ye: 61,
        y0: sy + 3, lean: 0.2, y1: Math.round(mix(sy + 6, 61, front))
      });
      beamFill(bm);
      beamRays(bm, 4);
    }
    if (r > 4) {
      const flames = (R1, R2, turn, c) => {
        const pts = [];
        for (let i = 0; i < 36; i++) {
          const a = i * TAU / 36 + turn;
          const q = i % 2 ? R2 : R1 * (1 + 0.05 * Math.sin(i * 2.4 + sec * 1.6));
          pts.push([sx + Math.cos(a) * q, sy + Math.sin(a) * q]);
        }
        px.poly(pts, c);
      };
      px.outlined(() => {
        flames(r * 1.28, r * 1.04, sec * 0.05, "#e08a3c");
        flames(r * 1.14, r * 0.98, 0.08 - sec * 0.05, "#f7b84a");
        px.ellipse(sx, sy, r, r, "#ffdf7a");
      });
      px.ellipse(sx - r * 0.06, sy - r * 0.06, r * 0.82, r * 0.82, "#fff2b8");
      px.ellipse(sx - r * 0.12, sy - r * 0.12, r * 0.58, r * 0.58, "#ffffff");
    } else {
      star(sx, sy, 4);
    }
    hill(rise);
    girl(53, 49 + rise, 1.1, front > 0.9 ? 0.2 : -1);
    px.label("star", Math.round(sx + r * 1.25 + 11), sy);
    return;
  }

  if (scene === 4) {
    night([[7, 7], [19, 12], [32, 5], [74, 6], [88, 11], [100, 5], [8, 40], [15, 53], [99, 38], [96, 51]]);
    // bright when p is whole, dim when it is a half: timed to the words
    const keys = [[0, 0.5], [0.38, 1], [0.6, 1.5], [0.76, 2], [0.83, 2.5], [0.885, 3], [0.945, 3.5], [1, 4]];
    let p = 4;
    for (let i = 0; i < keys.length - 1; i++) {
      if (t >= keys[i][0] && t < keys[i + 1][0]) {
        p = mix(keys[i][1], keys[i + 1][1], (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
      }
    }
    starAirEye({
      ex: 50, sy: 9, ey: 45, s: 1.7, W: 31, lam: 32, p: p,
      top: 17, bot: 27, hill: false
    });
    return;
  }

  // scene 6: above the air
  px.rect(0, 0, 107, 61, "#10142c");
  [[32, 5], [45, 36], [8, 36], [28, 41], [99, 8], [102, 22], [88, 5], [20, 29], [50, 6]]
    .forEach(p => px.set(p[0], p[1], "#aab4dc"));
  // the Earth far below, with all the moving air hugging it
  px.ellipse(53, 161, 114, 114, "#28467c");
  for (let y = 46; y < 61; y++) for (let x = 0; x < 107; x++) {
    const d = Math.sqrt((x - 53) * (x - 53) + (y - 161) * (y - 161));
    if (d > 113 || d < 109) continue;
    const c = Math.cos(x * 0.33 - sec * 0.9 + 0.7 * Math.sin(d * 1.3 + sec));
    px.set(x, y, c > 0.3 ? "#5b90d4" : c > -0.35 ? "#3f6fb5" : "#d9845a");
  }
  px.ellipse(53, 161, 109.5, 109.5, "#2c5fa0");
  const roll = sec * 0.4;
  px.ellipse(26 + roll, 59, 13, 2, "#4f8a4a");
  px.ellipse(33 + roll, 60, 11, 2, "#4f8a4a");
  px.ellipse(80 + roll, 60, 11, 2, "#4f8a4a");
  px.ellipse(54 + roll, 55, 9, 1, "#e8eef6");
  px.ellipse(60 + roll, 56, 7, 1, "#e8eef6");

  const sx = 12, sy = 14, ang = 0.17, D = 43;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const mx = sx + D * ca, my = sy + D * sa;
  const q = p => [mx + p[0] * ca - p[1] * sa, my + p[0] * sa + p[1] * ca];
  const P = (l, c) => px.poly(l.map(q), c);
  const L = (a, b, c, w) => {
    const u = q(a), v = q(b);
    px.line(u[0], u[1], v[0], v[1], c, w || 1);
  };
  // solar panels on their struts
  px.outlined(() => {
    L([15, -11], [15, 11], "#858fa3", 2);
    P([[8, -20], [22, -20], [22, -10], [8, -10]], "#3a5fa8");
    P([[8, 10], [22, 10], [22, 20], [8, 20]], "#2f4c8a");
  });
  [-1, 1].forEach(g => {
    L([15, 10.5 * g], [15, 19.5 * g], "#8fb2e8");
    L([8.5, 15 * g], [21.5, 15 * g], "#8fb2e8");
  });
  // small dish aerial
  px.outlined(() => {
    L([31, 9], [31, 13], "#858fa3");
    const a = q([31, 14]);
    px.ellipse(a[0], a[1], 3, 1.6, "#e6ebf2");
  });
  // tube, wider at the back, with its lid open at the front
  px.outlined(() => {
    P([[0, -7], [-6, -16], [-4, -17], [3, -8]], "#b9c2d0");
    P([[0, -7.5], [25, -7.5], [25, 7.5], [0, 7.5]], "#b9c2d0");
    P([[24, -9.5], [41, -9.5], [43, -7], [43, 7], [41, 9.5], [24, 9.5]], "#b9c2d0");
    P([[0, -7.5], [25, -7.5], [25, -3.5], [0, -3.5]], "#eef2f8");
    P([[24, -9.5], [41, -9.5], [43, -7], [43, -4.5], [24, -4.5]], "#eef2f8");
    P([[0, 3.5], [25, 3.5], [25, 7.5], [0, 7.5]], "#858fa3");
    P([[24, 4.5], [43, 4.5], [43, 7], [41, 9.5], [24, 9.5]], "#858fa3");
    const rim = [];
    for (let i = 0; i < 20; i++) {
      const a = i * PI / 10;
      rim.push([Math.cos(a) * 3.2, Math.sin(a) * 7.6]);
    }
    P(rim, "#d5dce6");
  });
  const hole = [];
  for (let i = 0; i < 20; i++) {
    const a = i * PI / 10;
    hole.push([Math.cos(a) * 2.2, Math.sin(a) * 6.4]);
  }
  P(hole, K);
  L([24, -9], [24, 9], "#5a6377");
  L([12, -7], [12, 7], "#8f99ac");
  L([34, -9], [34, 9], "#8f99ac");
  // parallel, perfectly straight light into the open end
  const front = px.ease(0.04, 0.42);
  if (front > 0.2) {
    const len = D * front, w = 5;
    const at = (d, v) => [sx + d * ca - v * sa, sy + d * sa + v * ca];
    px.poly([at(0, -w), at(len, -w), at(len, w), at(0, w)], "#4b4a72");
    for (let i = 0; i < 5; i++) {
      const v = -w + i * w / 2;
      const a = at(0, v), b = at(len, v);
      for (let x = Math.round(a[0]); x <= Math.round(b[0]); x++) {
        const y = Math.round(a[1] + (x - a[0]) * sa / ca);
        px.set(x, y, mod(x - sec * 14 + i * 7, 24) < 4 ? "#ffffff" : "#f3d47c");
      }
    }
  }
  star(sx, sy, 8);
  px.label("air", 96, 47);
}

// The air over a road, the patches that bend light, a planet beside a star, and a telescope above it all.
function outThere(scene, t, px) {
  const sec = px.seconds, PI = Math.PI, TAU = PI * 2;
  const K = "#1a1a24", NIGHT = "#151d40", DOT = "#7f8bb8";
  const GOLD = "#ffe694", GOLD2 = "#f0c763", GOLD3 = "#c9a05c";
  const mix = (a, b, f) => a + (b - a) * f;
  const mod = (a, n) => ((a % n) + n) % n;

  function night(list) {
    px.rect(0, 0, 107, 61, NIGHT);
    list.forEach(p => px.set(p[0], p[1], DOT));
  }

  function hill(dy) {
    px.poly([[0, 56 + dy], [25, 55 + dy], [55, 56 + dy], [85, 55 + dy], [107, 56 + dy], [107, 62 + dy], [0, 62 + dy]], "#1f4a3e");
    px.poly([[0, 59 + dy], [30, 58 + dy], [60, 59 + dy], [107, 58 + dy], [107, 62 + dy], [0, 62 + dy]], "#173a34");
  }

  function star(x, y, r) {
    const shape = (R, c) => {
      const pts = [];
      for (let i = 0; i < 16; i++) {
        const a = i * PI / 8;
        const q = i % 4 === 0 ? R : i % 2 === 0 ? R * 0.62 : R * 0.36;
        pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]);
      }
      px.poly(pts, c);
    };
    px.outlined(() => {
      shape(r, "#ffdf7a");
      px.line(x - r, y, x + r, y, "#ffdf7a");
      px.line(x, y - r, x, y + r, "#ffdf7a");
      px.ellipse(x, y, r * 0.42, r * 0.42, "#fff2b8");
    });
    px.ellipse(x, y, Math.max(1, r * 0.27), Math.max(1, r * 0.27), "#ffffff");
  }

  // a breath of wind: three short straight strokes, one under another, drifting. Never a round head with a tail
  function wind(x, y, len, r, c) {
    [[0, 0, 1], [3, 3, 0.7], [-1, 6, 0.85]].forEach(q => px.rect(Math.round(x + q[0]), Math.round(y - 3 + q[1]), Math.round(len * q[2]), 1, c));
  }








  // =====================================================================
  if (scene === 2) {
    // patches of warm and cold air, turning through each other
    const g = (x, y, cx, cy, a, b) =>
      Math.exp(-((x - cx) * (x - cx) / a + (y - cy) * (y - cy) / b));
    for (let y = 0; y < 42; y++) for (let x = 0; x < 107; x++) {
      const X = x + 5 * Math.sin(y * 0.13 + sec * 0.45) + 2.5 * Math.sin(y * 0.27 - sec * 0.6 + x * 0.05);
      const Y = y + sec * 1.6 + 4 * Math.sin(x * 0.11 - sec * 0.35);
      let f = Math.sin(X * 0.15) + Math.sin(Y * 0.2 + 1.5 * Math.sin(X * 0.07 + 1));
      f += -2.8 * g(x, y, 22, 10, 260, 60) + 2.8 * g(x, y, 83, 22, 300, 60) + 1.8 * g(x, y, 54, 39, 700, 70);
      px.set(x, y, f < -0.55 ? "#3f6fb5" : f < 0 ? "#6da0de" : f < 0.55 ? "#eda877" : "#d87a50");
    }
    const sway = Math.round(2 * Math.sin(sec * 0.7));
    wind(44 + sway, 14, 13, 3, "#f4f8ff");
    wind(10 - sway, 28, 13, 3, "#f4f8ff");
    // summer hedges and fields
    [[4, 37, 7, 4], [16, 38, 8, 3], [29, 37, 6, 3], [40, 38, 6, 2], [66, 38, 8, 2], [85, 38, 7, 3], [97, 37, 9, 4]]
      .forEach(h => {
        px.ellipse(h[0], h[1], h[2], h[3], "#3f6b34");
        px.ellipse(h[0] - 1, h[1] - 1, h[2] * 0.6, h[3] * 0.5, "#578a42");
      });
    // far things seen through the hot air tremble a little
    const hot = px.ease(0.46, 0.6);
    for (let y = 32; y < 40; y++) {
      const off = Math.round(1.1 * hot * Math.sin(y * 0.9 + sec * 3));
      if (off === 0) continue;
      const row = [];
      for (let x = 0; x < 107; x++) row.push(px.get(x, y));
      for (let x = 0; x < 107; x++) px.set(x, y, row[Math.max(0, Math.min(106, x - off))]);
    }
    px.rect(0, 40, 107, 21, "#7fae52");
    px.rect(0, 47, 107, 14, "#6b9a45");
    // the hot road
    px.poly([[47, 40], [58, 40], [106, 61], [-1, 61]], K);
    px.poly([[48, 40], [57, 40], [103, 61], [2, 61]], "#5a5b66");
    px.poly([[48, 40], [57, 40], [73, 47], [32, 47]], "#6e6f7a");
    px.rect(52, 41, 1, 1, "#f4f2e8");
    px.rect(52, 44, 1, 2, "#f4f2e8");
    px.rect(52, 49, 2, 3, "#f4f2e8");
    px.rect(51, 55, 3, 5, "#f4f2e8");
    // heat rising off it: plain wavy lines, climbing
    const H = 20 * hot;
    [[20, 55], [30, 53], [40, 55], [66, 55], [76, 53], [86, 55]].forEach((b, i) => {
      for (let j = 0; j < H; j++) {
        const y = b[1] - j;
        const x = Math.round(b[0] + 1.8 * Math.sin(y * 0.55 + sec * 3 + i * 0.5));
        px.rect(x, y, 2, 1, "#fff6e0");
      }
    });
    // the sun that heats the road
    px.outlined(() => px.ellipse(66, 9, 6, 6, "#ffd95e"));
    px.ellipse(65, 8, 3, 3, "#fff0a8");
    px.label("cold air", 22, 10);
    px.label("warm air", 84, 22);
    return;
  }

  if (scene === 3) {
    px.rect(0, 0, 107, 61, NIGHT);
    const CY = 28, RX = 24, RY = 13;
    // how far out a cell lies in a patch: under 1 is inside
    const inside = (x, y, cx, ph) => {
      const dx = (x - cx) / RX, dy = (y - CY) / RY, a = Math.atan2(dy, dx);
      const R = 1 + 0.04 * Math.sin(3 * a + sec * 1.1 + ph) + 0.03 * Math.sin(5 * a - sec * 0.8 + ph);
      return Math.pow(Math.pow(Math.abs(dx), 2.6) + Math.pow(Math.abs(dy), 2.6), 1 / 2.6) / R;
    };
    const patches = [
      { cx: 27, ph: 0, lx: 31, m: 0.0272, main: "#3f6fb5", lit: "#5085c9", rim: "#2f5590", dot: "#86b4ea", name: [11, 6] },
      { cx: 80, ph: 2, lx: 73, m: -0.019, main: "#a9573f", lit: "#c06b4b", rim: "#7d4343", dot: "#e39a76", name: [96, 8] }
    ];
    const front = Math.round(61 * px.ease(0.2, 0.52));
    patches.forEach(b => {
      const m = b.m * (1 + 0.05 * Math.sin(sec * 1.2 + b.ph));
      // straight above the patch, bent inside it, straight again below
      const h = y => y < 17 ? 1 : y < 40 ? 1 - m * (y - 17) * (y - 17) / 46 : 1 - m * 11.5 - m * (y - 40);
      for (let y = 0; y < front; y++) {
        const q = Math.max(0.1, h(y)), d = 1 / q;
        const a = Math.round(b.lx - 13 * q), e = Math.round(b.lx + 13 * q);
        px.rect(a, y, e - a + 1, 1,
          d < 0.9 ? "#30365f" : d < 1.4 ? "#4a4c74" : d < 2 ? "#8a7660" : d < 3.4 ? GOLD3 : GOLD2);
      }
      for (let y = 12; y < 45; y++) for (let x = Math.max(0, b.cx - 27); x < Math.min(107, b.cx + 28); x++) {
        const d = inside(x, y, b.cx, b.ph);
        if (d >= 1) continue;
        const up = (x - b.cx) / RX + (y - CY) / RY;
        px.set(x, y, d > 0.92 ? b.rim : up < -0.45 ? b.lit : b.main);
      }
      // cold air is thick with specks, warm air is thin
      for (let j = 0; j < 13; j++) for (let i = 0; i < 7; i++) {
        if (b.ph && (i * 2 + j) % 5 !== 0) continue;
        const x = Math.round(b.cx - 24 + j * 4 + 1.3 * Math.sin(i * 5.1 + j * 2.3 + sec * 0.7));
        const y = Math.round(CY - 11 + i * 3.7 + 1.1 * Math.sin(j * 4.7 + i * 1.9 + sec * 0.9));
        if (inside(x, y, b.cx, b.ph) > 0.86) continue;
        if (Math.abs(x - b.name[0]) <= b.name[1] && Math.abs(y - CY) <= 5) continue;
        px.set(x, y, b.dot);
      }
      for (let i = 0; i < 5; i++) {
        const v = -12 + i * 6;
        for (let y = 0; y < front; y++) {
          const x = Math.round(b.lx + v * Math.max(0.1, h(y)));
          px.rect(x, y, 2, 1, mod(y - sec * 14 + i * 7, 24) < 4 ? "#ffffff" : GOLD);
        }
      }
    });
    px.label("cold", 11, CY);
    px.label("warm", 96, CY);
    return;
  }

  if (scene === 5) {
    night([[4, 8], [53, 5], [54, 36], [102, 7], [103, 40], [6, 43], [53, 20]]);
    hill(2);
    const b = 0.5 + 0.5 * Math.cos(TAU * 4 * t);
    const RIM = "#cfd8ea", LINK = "#7d8abb";
    // a round close-up of one dot in the sky
    const closeUp = (cx, r) => {
      px.line(cx, 51, cx - r * 0.75, 23 + r * 0.66, LINK);
      px.line(cx, 51, cx + r * 0.75, 23 + r * 0.66, LINK);
      px.outlined(() => px.ellipse(cx, 23, r, r, RIM));
      px.ellipse(cx, 23, r - 1.5, r - 1.5, "#0e1330");
    };
    // the star: still only a point, and it twinkles
    closeUp(30, 19);
    star(30, 23, 3 + Math.round(3 * b));
    const n = 1 + Math.round(2 * b);
    px.line(30 - n, 51, 30 + n, 51, "#ffdf7a");
    px.line(30, 51 - n, 30, 51 + n, "#ffdf7a");
    px.set(30, 51, "#ffffff");
    // the planet: a round disc, smooth and still
    const open = px.ease(0.05, 0.42);
    const R = mix(8, 19, open), r = mix(4, 12, open), cx = 77, cy = 23;
    closeUp(cx, R);
    const bands = [
      [-0.7, "#b98f6a", "#8f6a50"], [-0.42, "#ead9b4", "#bfa888"],
      [-0.16, "#b5714a", "#86503a"], [0.16, "#f3e6c6", "#c9b592"],
      [0.42, "#b5714a", "#86503a"], [0.7, "#ead9b4", "#bfa888"],
      [9, "#b98f6a", "#8f6a50"]
    ];
    px.outlined(() => {
      for (let y = Math.floor(cy - r); y <= cy + r; y++) {
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          const nx = (x - cx) / r, ny = (y - cy) / r;
          if (nx * nx + ny * ny > 1.03) continue;
          let i = 0;
          while (ny > bands[i][0]) i++;
          const ax = nx + 0.16, ay = ny + 0.16;
          let c = ax * ax + ay * ay > 0.92 ? bands[i][2] : bands[i][1];
          const qx = (nx - 0.3) / 0.24, qy = (ny - 0.38) / 0.15;
          if (r > 8 && qx * qx + qy * qy < 1) c = "#c8503a";
          px.set(x, y, c);
        }
      }
    });
    // in the sky it is a little round dot
    px.rect(76, 49, 3, 5, "#f3e6c6");
    px.rect(75, 50, 5, 3, "#f3e6c6");
    px.rect(76, 52, 3, 1, "#c9b592");
    px.label("star", 44, 51);
    px.label("planet", 93, 51);
    return;
  }

  // scene 6: above the air
  px.rect(0, 0, 107, 61, "#10142c");
  [[32, 5], [45, 38], [8, 36], [28, 40], [99, 8], [102, 24], [88, 5], [20, 30], [50, 6], [98, 46], [89, 54]]
    .forEach(p => px.set(p[0], p[1], "#aab4dc"));
  // the Earth far below, wrapped in all its moving air
  for (let y = 44; y < 61; y++) for (let x = 0; x < 107; x++) {
    const d = Math.sqrt((x - 34) * (x - 34) + (y - 196) * (y - 196));
    if (d > 150) continue;
    if (d < 141) {
      px.set(x, y, d > 140 ? "#4c86c4" : "#2c5fa0");
      continue;
    }
    const c = Math.cos(x * 0.25 - sec * 0.9 + 0.9 * Math.sin(d * 0.5 + sec * 0.4)) +
      0.5 * Math.sin(d * 0.7 + 1.2 * Math.sin(x * 0.1) + sec * 0.3);
    px.set(x, y, c > 0.5 ? "#5b90d4" : c > 0 ? "#3f6fb5" : c > -0.5 ? "#b5614a" : "#d9845a");
  }
  // land and wisps of cloud
  const roll = Math.round(sec * 0.4);
  [[8, 59, 14, 1], [6, 60, 19, 1], [44, 58, 7, 1], [41, 59, 13, 1], [43, 60, 15, 1]]
    .forEach(q => px.rect(q[0] + roll, q[1], q[2], q[3], "#4f8a4a"));
  [[22, 57, 6, 1], [26, 58, 8, 1], [31, 59, 4, 1], [37, 57, 3, 1], [12, 58, 4, 1], [15, 59, 5, 1]]
    .forEach(q => px.rect(q[0] + roll, q[1], q[2], q[3], "#e8eef6"));

  const sx = 12, sy = 14, ang = 0.17, D = 43;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const mx = sx + D * ca, my = sy + D * sa;
  const q = p => [mx + p[0] * ca - p[1] * sa, my + p[0] * sa + p[1] * ca];
  const P = (l, c) => px.poly(l.map(q), c);
  const L = (a, b, c, w) => {
    const u = q(a), v = q(b);
    px.line(u[0], u[1], v[0], v[1], c, w || 1);
  };
  // straight, steady light, running up to the open end and no further
  const front = px.ease(0.04, 0.42);
  if (front > 0.2) {
    const len = (D - 2) * front, w = 5;
    const at = (d, v) => [sx + d * ca - v * sa, sy + d * sa + v * ca];
    px.poly([at(0, -w), at(len, -w), at(len, w), at(0, w)], "#4a4c74");
    for (let i = 0; i < 4; i++) {
      const v = -w + i * w * 2 / 3;
      const a = at(0, v), b = at(len, v);
      for (let x = Math.round(a[0]); x <= Math.round(b[0]); x++) {
        const y = Math.round(a[1] + (x - a[0]) * sa / ca);
        px.set(x, y, mod(x - sec * 14 + i * 7, 24) < 4 ? "#ffffff" : GOLD);
      }
    }
  }
  // solar panels on their struts
  px.outlined(() => {
    L([15, -11], [15, 11], "#858fa3", 2);
    P([[8, -20], [22, -20], [22, -10], [8, -10]], "#3a5fa8");
    P([[8, 10], [22, 10], [22, 20], [8, 20]], "#2f4c8a");
  });
  [-1, 1].forEach(g => {
    L([15, 10.5 * g], [15, 19.5 * g], "#8fb2e8");
    L([8.5, 15 * g], [21.5, 15 * g], "#8fb2e8");
  });
  // small dish aerial
  px.outlined(() => {
    L([31, 9], [31, 13], "#858fa3");
    const a = q([31, 14]);
    px.ellipse(a[0], a[1], 3, 1.6, "#e6ebf2");
  });
  // tube, wider at the back, with its lid open at the front
  px.outlined(() => {
    P([[0, -7], [-6, -16], [-4, -17], [3, -8]], "#b9c2d0");
    P([[0, -7.5], [25, -7.5], [25, 7.5], [0, 7.5]], "#b9c2d0");
    P([[24, -9.5], [41, -9.5], [43, -7], [43, 7], [41, 9.5], [24, 9.5]], "#b9c2d0");
    P([[0, -7.5], [25, -7.5], [25, -3.5], [0, -3.5]], "#eef2f8");
    P([[24, -9.5], [41, -9.5], [43, -7], [43, -4.5], [24, -4.5]], "#eef2f8");
    P([[0, 3.5], [25, 3.5], [25, 7.5], [0, 7.5]], "#858fa3");
    P([[24, 4.5], [43, 4.5], [43, 7], [41, 9.5], [24, 9.5]], "#858fa3");
    const rim = [];
    for (let i = 0; i < 20; i++) {
      const a = i * PI / 10;
      rim.push([Math.cos(a) * 3.6, Math.sin(a) * 7.8]);
    }
    P(rim, "#d5dce6");
  });
  const hole = [];
  for (let i = 0; i < 20; i++) {
    const a = i * PI / 10;
    hole.push([Math.cos(a) * 2.6, Math.sin(a) * 6.6]);
  }
  P(hole, K);
  L([24, -9], [24, 9], "#5a6377");
  L([12, -7], [12, 7], "#8f99ac");
  L([34, -9], [34, 9], "#8f99ac");
  star(sx, sy, 8);
  px.label("air", 34, 51);
}

export function draw(scene, t, px) {
  return [0, 1, 4].includes(scene) ? lookingUp(scene, t, px) : outThere(scene, t, px);
}
