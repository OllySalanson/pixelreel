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

export function draw(scene, t, px) {
  const sec = px.seconds, PI = Math.PI, r0 = Math.round;
  const INK = "#1a1a24", YEL = "#ffd54a", PALE = "#ffe88a", WHITE = "#fffbe6", GHOST = "#d8c48a";
  const COS = 0.94, SIN = 0.342;
  // the same air in every scene: warm and cold, each with an edge and a core
  const WE = "#8a4a5e", WC = "#ab6068", CE = "#2d5c90", CC = "#3b74aa", RIM = "#7299c6", MIX = "#4b4c80";

  function kf(a) {
    for (let i = 0; i < a.length - 1; i++) {
      if (t <= a[i + 1][0]) return a[i][1] + (a[i + 1][1] - a[i][1]) * px.ease(a[i][0], a[i + 1][0]);
    }
    return a[a.length - 1][1];
  }

  function sky() {
    px.rect(0, 0, 107, 61, "#232c5e");
    if (scene === 1) {
      px.ellipse(53, 90, 100, 50, "#29346b");
      px.ellipse(53, 97, 95, 43, "#303d79");
    }
    const d = [[5, 41], [8, 57], [98, 6], [42, 5], [3, 29], [33, 46], [27, 33], [60, 4], [3, 50]];
    for (const p of d) {
      if (scene === 0 && p[1] < 20) continue;
      px.set(p[0], p[1], "#7583bd");
    }
  }

  function star(x, y, R) {
    px.ellipse(x, y, R * 1.35, R * 1.35, "#3d4b8c");
    const a = [];
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? R * 0.42 : R, an = i * PI / 4;
      a.push([x + Math.cos(an) * rr, y + Math.sin(an) * rr]);
    }
    px.outlined(() => {
      px.poly(a, YEL);
      px.ellipse(x, y, R * 0.45, R * 0.45, PALE);
    });
    px.rect(r0(x) - 1, r0(y) - 1, 3, 3, WHITE);
  }

  // ---- lines of light ----
  function dist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function at(p, d) {
    for (let i = 0; i < p.length - 1; i++) {
      const l = dist(p[i], p[i + 1]);
      if (d <= l) {
        const f = l ? d / l : 0;
        return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f];
      }
      d -= l;
    }
    return p[p.length - 1];
  }
  function len(p) {
    let L = 0;
    for (let i = 0; i < p.length - 1; i++) L += dist(p[i], p[i + 1]);
    return L;
  }
  function stroke(p, c, w) {
    for (let i = 0; i < p.length - 1; i++)
      px.line(r0(p[i][0]), r0(p[i][1]), r0(p[i + 1][0]), r0(p[i + 1][1]), c, w);
  }
  function beam(p) {
    stroke(p, YEL, 3);
    stroke(p, WHITE, 1);
  }
  function dashes(p, from) {
    const L = len(p);
    for (let d = from; d < L - 1; d += 5) {
      const a = at(p, d), b = at(p, Math.min(L, d + 1.6));
      px.line(r0(a[0]), r0(a[1]), r0(b[0]), r0(b[1]), GHOST, 1);
    }
  }

  // ---- the air over us: patches laid along the way from the star S to the eye E ----
  function makeAir(S, E) {
    const D = dist(S, E), c = (E[0] - S[0]) / D, s = (E[1] - S[1]) / D;
    const P = 13, Q = 24;
    const uv = (x, y) => [(x - S[0]) * c + (y - S[1]) * s, -(x - S[0]) * s + (y - S[1]) * c];
    const xy = (u, v) => [S[0] + u * c - v * s, S[1] + u * s + v * c];
    const edge = v => 17 + 0.004 * v * v + 2 * Math.sin(v * 0.13 + sec * 0.8) + Math.sin(v * 0.29 - sec * 0.6);
    function paint() {
      for (let x = 0; x < 107; x++) {
        const k = Math.max(0, 46 - x);
        const top = scene === 0 ? 19 + k * k * 0.02 + 0.8 * Math.sin(x * 0.15 + sec * 0.5) : -5;
        for (let y = 0; y < 61; y++) {
          if (y < top) continue;
          const q = uv(x, y), e = edge(q[1]);
          if (q[0] < e) continue;
          let col;
          if (q[0] - e < 1.5 || y - top < 1.2) col = RIM;
          else {
            const F = Math.sin(PI * (q[0] - e) / P) * Math.cos(PI * q[1] / Q + 0.5 * Math.sin(q[0] * 0.09 + sec * 0.5))
              + 0.32 * Math.sin(PI * q[1] / Q);
            col = F > 0.42 ? WC : F > 0 ? WE : F > -0.42 ? CE : CC;
          }
          px.set(x, y, col);
        }
      }
    }
    // straight through space, then a bend wherever one patch meets the next
    function path(T) {
      const q = uv(T[0], T[1]), a = edge(0), p = [S, xy(a, 0)];
      for (let n = 1; n < 6; n++) {
        let v = 0, u = a + n * P, z = 0;
        for (let i = 0; i < 3; i++) {
          z = 2.7 * (n % 2 ? 1 : -1) * Math.max(0, Math.min(1, (q[0] - 3 - u) / 6));
          v = q[1] * (u - a) / (q[0] - a) + z;
          u = edge(v) + n * P;
        }
        if (u > q[0] - 3) break;
        p.push(xy(u, v));
      }
      p.push(T);
      return p;
    }
    return { paint: paint, path: path };
  }

  function loc(ex, ey, s, x, y) {
    return [ex + s * (x * COS - y * SIN), ey + s * (x * SIN + y * COS)];
  }

  // a head in profile, looking up and to the left; (ex, ey) is the eye,
  // lit (0 to 1) is how much starlight is getting into it
  function face(ex, ey, s, who, lit) {
    const c = who === 0
      ? { b: "#a9694a", l: "#c4835e", d: "#7f4b38", h: "#2f2333", hl: "#50394f", hd: "#241b28", i: "#6b3f22", il: "#a8703a", sh: "#3fa37a", sd: "#2c7a5c" }
      : { b: "#eebf9c", l: "#fad9bc", d: "#cc9173", h: "#b4b8c6", hl: "#dfe2ea", hd: "#9297aa", i: "#3f7fae", il: "#6cb4e0", sh: "#8a5cae", sd: "#66418a" };
    const P = (a, col) => px.poly(a.map(q => loc(ex, ey, s, q[0], q[1])), col);
    const E = (x, y, rx, ry, col) => { const q = loc(ex, ey, s, x, y); px.ellipse(q[0], q[1], rx * s, ry * s, col); };
    const V = (a, col) => px.poly(a.map(q => [ex + s * q[0], ey + s * q[1]]), col);
    const Ln = (a, b, d, e, col, w) => {
      const q = loc(ex, ey, s, a, b), z = loc(ex, ey, s, d, e);
      px.line(r0(q[0]), r0(q[1]), r0(z[0]), r0(z[1]), col, w);
    };
    px.outlined(() => {
      V([[-1, 13], [1, 32], [20, 32], [18, 10]], c.d);
      V([[-12, 33], [-6, 24.5], [0, 21.5], [9, 24], [18, 19], [28, 23], [33, 33]], c.sh);
      V([[14, 33], [18, 23], [28, 24], [33, 33]], c.sd);
      if (who === 0) {
        const bumps = [[-1, -15, 3.5], [5, -17, 3.5], [12, -18, 4], [18, -15, 4.5], [22, -9, 4.8], [23, -1, 4.6], [19, 6, 4.6]];
        for (const q of bumps) E(q[0], q[1], q[2], q[2], c.h);
      }
      P([[0, -14], [-3, -11], [-4.6, -8], [-5, -4.5], [-4, -1.5], [-5.5, 1.5], [-8.6, 4.4], [-9.2, 5.8], [-8, 7.2],
         [-5.2, 8], [-6.4, 10], [-5.4, 11.6], [-6.2, 13], [-4.6, 14.6], [-5, 17], [-3.4, 19.2], [0, 20], [4, 19.4],
         [10, 15.5], [13, 10], [18, 8], [22, 2], [22, -8], [14, -16], [6, -17]], c.b);
      P([[14.5, 8.5], [11.5, 16], [4, 19.6], [0, 20], [-3.4, 19.2], [1, 17.4], [6, 14.5], [9, 9.5]], c.d);
      P([[-3, -11], [-4.6, -8], [-5, -4.5], [-3, -5.5], [-1, -10.5]], c.l);
      P([[-5.5, 1.5], [-8.6, 4.4], [-8.6, 5.8], [-5.8, 4.6], [-4, 2.4]], c.l);
      E(2.5, 8, 3, 2.2, c.l);
      P([[-3.6, -11], [3, -10.5], [7.5, -6], [8, 1], [10, 1], [11, -2], [14, -1], [15, 7], [13.5, 11], [18, 10],
         [23, 5], [25, -3], [22, -12], [15, -18], [6, -18.5], [0, -16.5]], c.h);
      P([[14, 3], [15, 7], [13.5, 11], [18, 10], [23, 5], [25, -3], [23.5, -8], [21, -1], [18, 4]], c.hd);
      P([[2, -15], [7, -17], [13, -16], [18, -11], [15, -12.5], [11, -14], [6, -14.5]], c.hl);
      E(11.5, 3, 2.8, 3.8, c.b);
      E(11.8, 3.2, 1.4, 2.2, c.d);
      if (who === 1) {
        P([[-6.6, 8.4], [-4, 7.8], [1, 9.5], [3, 12.4], [-1, 11.4], [-6.4, 10.8]], c.h);
      }
    });
    if (who === 0) Ln(-5, 11.8, 0, 10.8, INK, 1); else Ln(-5, 12.4, -1, 12.6, "#8a4a40", 1);
    const n = loc(ex, ey, s, -6.2, 6.4);
    px.set(r0(n[0]), r0(n[1]), c.d);
    Ln(-3.2, -6.4, 3.6, -6.8, who === 0 ? c.h : "#8d92a4", s > 1.3 ? 2 : 1);
    // the eye: white, iris and pupil always in plain view
    px.ellipse(ex, ey - 0.7 * s, 4.3 * s, 4.1 * s, INK);
    px.ellipse(ex, ey + 0.5 * s, 4.3 * s, 4 * s, c.d);
    px.ellipse(ex, ey, 3.6 * s, 3.5 * s, "#f6f4ee");
    px.ellipse(ex - 1.1 * s, ey, 2.4 * s, 3 * s, lit > 0.5 ? c.il : c.i);
    px.ellipse(ex - 1.2 * s, ey, 1.6 * s, 2.1 * s, INK);
    // the star's sparkle in the pupil
    const gx = r0(ex - 1.3 * s), gy = r0(ey - 0.4 * s);
    if (lit > 0.5) {
      px.rect(gx - 1, gy, 3, 1, WHITE);
      px.rect(gx, gy - 1, 1, 3, WHITE);
    } else if (lit > 0.12) px.set(gx, gy, PALE);
  }

  // one beam that lands on the eye (m = 0), above it (m = -1) or below it (m = 1)
  function twinkle(S, R, ex, ey, s, who, m, seen) {
    const E = [ex - 3.7 * s, ey];
    const up = loc(ex, ey, s, -4.2, -9.3), down = loc(ex, ey, s, -6.6, 9.8);
    const target = k => {
      const T = k < 0 ? up : down, f = Math.abs(k);
      return [E[0] + (T[0] - E[0]) * f, E[1] + (T[1] - E[1]) * f];
    };
    const air = makeAir(S, E);
    sky();
    air.paint();
    face(ex, ey, s, who, 1 - Math.min(1, Math.abs(m) * 2.2));
    [-1, 0, 1].forEach((k, i) => {
      if (t >= seen[i] && Math.abs(m - k) > 0.3) dashes(air.path(target(k)), 36);
    });
    const T = target(m);
    beam(air.path(T));
    if (Math.abs(m) > 0.45) {
      px.ellipse(r0(T[0]), r0(T[1]), 2, 2, PALE);
      px.rect(r0(T[0]) - 1, r0(T[1]) - 1, 2, 2, WHITE);
    }
    star(S[0], S[1], R);
  }

  if (scene === 0) {
    const m = kf([[0, 0], [0.2, 0], [0.35, -1], [0.46, -1], [0.6, 1], [0.7, 1], [0.82, 0], [1, 0]]);
    twinkle([10, 28], 5.5, 80, 42, 1.2, 0, m, [0, 0, 0]);
    px.label("air", 42, 53);
  }

  if (scene === 1) {
    // light leaves the star every way at once; one ray of it meets the eye
    const S = [9, 9], ex = 75, ey = 35, s = 1.5, E = [ex - 3.7 * s, ey];
    const D = dist(S, E), th = Math.atan2(E[1] - S[1], E[0] - S[0]);
    const far = 14 + 112 * t;
    sky();
    for (let k = 1; k < 18; k++) {
      const a = th + k * PI / 9, cx = Math.cos(a), sy = Math.sin(a);
      const hx = r0(S[0] + cx * far), hy = r0(S[1] + sy * far);
      px.line(r0(S[0] + cx * 6), r0(S[1] + sy * 6), hx, hy, "#8c8166", 1);
      px.rect(hx, hy, 2, 2, GHOST);
    }
    const f = Math.min(1, far / D);
    face(ex, ey, s, 1, f >= 1 ? 1 : 0);
    const H = [S[0] + (E[0] - S[0]) * f, S[1] + (E[1] - S[1]) * f];
    beam([S, H]);
    if (f < 1) px.ellipse(r0(H[0]), r0(H[1]), 2, 2, WHITE);
    star(S[0], S[1], 4);
  }

  if (scene === 2) {
    // patches of air high over a house: warm ones rise, cold ones sink, edges blend
    const blobs = [
      [27, 27 + Math.sin(sec * 0.6), 14, 8, 1],
      [80, 15 + Math.sin(sec * 0.5 + 2), 14, 8, -1],
      [23, 7 + Math.sin(sec * 0.5 + 1), 12, 6, -1],
      [82, 36 + Math.sin(sec * 0.6 + 3), 12, 6, 1]
    ];
    const travel = [[57, 4, 8, 1], [59, 32, 7, 1], [103, 20, 8, 1], [103, 48, 7, 1],
      [44, 14, 7, -1], [46, 42, 7, -1], [4, 24, 7, -1], [4, 52, 7, -1]];
    for (const b of travel) {
      const go = (b[1] + sec * 3.2) % 56;
      const y = b[3] > 0 ? 46 - go : go - 10;
      const z = Math.max(0.15, Math.min(1, (46 - y) / 11));
      blobs.push([b[0], y, b[2] * z, b[2] * 0.95 * z, b[3]]);
    }
    const amp = 1 + 1.8 * px.ease(0, 0.8), mid = 0.12 + 0.09 * px.ease(0.3, 0.85);
    for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) {
      const X = x + amp * 1.5 * Math.sin(y * 0.25 + sec * 0.6);
      const Y = y + amp * 1.1 * Math.sin(x * 0.19 - sec * 0.5);
      let f = 0;
      for (const b of blobs) {
        const dx = (X - b[0]) / b[2], dy = (Y - b[1]) / b[3], q = dx * dx + dy * dy;
        if (q < 5) f += b[4] * Math.exp(-q);
      }
      px.set(x, y, f > 0.58 ? WC : f > mid ? WE : f < -0.58 ? CC : f < -mid ? CE : MIX);
    }
    px.outlined(() => {
      px.rect(14, 48, 11, 10, "#d8b48a");
      px.rect(21, 48, 4, 10, "#b48a68");
      px.poly([[11, 48], [19, 42], [28, 48]], "#5d4070");
      px.rect(16, 51, 3, 3, PALE);
    });
    px.outlined(() => {
      px.rect(90, 50, 2, 8, "#6e4a38");
      px.ellipse(91, 48, 5, 4.4, "#2f6a50");
      px.ellipse(89.8, 46.8, 2.8, 2.2, "#458a63");
    });
    px.outlined(() => {
      px.ellipse(53, 84, 100, 30, "#3f7358");
      px.ellipse(53, 87, 100, 30, "#2f5a4a");
    });
    px.label("warm", 27, 27);
    px.label("cold", 80, 15);
  }

  if (scene === 3) {
    // two loose patches of air: the thick cold one gathers light, the thin warm one spreads it
    px.rect(0, 0, 107, 61, "#3a4076");
    px.ellipse(20, 31, 60, 5, "#404780");
    px.ellipse(95, 30, 40, 4, "#404780");
    const amt = 0.35 + 0.65 * px.ease(0.36, 0.74);
    const patches = [
      { cy: 16, b: 13.6, r: 9, o1: -2.6, o2: -8, e: CE, c: CC, dot: "#b4dcf0", gap: 5 },
      { cy: 46, b: 13, r: 8, o1: 1.8, o2: 6.6, e: WE, c: WC, dot: "#f0b49c", gap: 10 }
    ];
    patches.forEach((p, k) => {
      const root = y => Math.sqrt(Math.max(0, 1 - Math.pow((y - p.cy) / p.b, 2)));
      const XL = y => 50 - root(y) * (21 + 1.6 * Math.sin(y * 0.3 + sec * 0.9 + k * 2));
      const XR = y => 50 + root(y) * (21 + 1.6 * Math.sin(y * 0.27 - sec * 0.8 + k * 3));
      px.outlined(() => {
        for (let y = Math.ceil(p.cy - p.b); y <= p.cy + p.b; y++) {
          const a = r0(XL(y)), b = r0(XR(y));
          if (b - a > 1) px.rect(a, y, b - a, 1, p.e);
        }
      }, k ? "#6a3750" : "#234a78");
      px.ellipse(47, p.cy - 1.5, 15 + 0.7 * Math.sin(sec * 0.9 + k), p.b - 4.5, p.c);
      // the air itself: crowded in the cold patch, sparse in the warm one
      let n = 0;
      for (let y = p.cy - 10; y <= p.cy + 10; y += p.gap) for (let x = 32; x <= 68; x += p.gap) {
        n++;
        const u = x + (n % 2) * 2 + Math.sin(n * 2.7) * 1.2 + Math.sin(sec * 0.9 + n * 1.7) * (k ? 1.4 : 0.6);
        const v = y + Math.cos(n * 3.9) * 1.1 + Math.cos(sec * 0.8 + n * 2.3) * (k ? 1.4 : 0.6);
        if (u > XL(v) + 2 && u < XR(v) - 3) px.set(r0(u), r0(v), p.dot);
      }
      for (const d of [-1, 1]) {
        const y0 = p.cy + d * p.r, w = 0.5 * Math.sin(sec * 1.1 + k * 2 + d);
        const y1 = y0 + d * p.o1 * amt, y2 = y0 + d * p.o2 * amt + w;
        for (let x = 71; x < 107; x += 5) px.rect(x, y0, 2, 1, "#a79c8c");
        beam([[-3, y0], [XL(y0), y0], [XR(y1), y1], [110, y2]]);
      }
    });
    px.label("cold", 14, 16);
    px.label("warm", 14, 46);
  }

  if (scene === 4) {
    const m = kf([[0, -1], [0.05, -1], [0.14, -0.35], [0.22, -0.9], [0.33, 0], [0.49, 0], [0.6, 1], [0.67, 1],
      [0.74, 0], [0.8, 0], [0.855, -0.9], [0.91, 0], [0.93, 0], [0.985, 1], [1, 1]]);
    twinkle([9, 9], 4, 75, 35, 1.5, 1, m, [0, 0.36, 0.62]);
    px.label("air", 34, 51);
  }

  if (scene === 5) {
    // the same telescope turned on a star, then on a planet
    px.rect(0, 0, 107, 61, "#1f264f");
    px.ellipse(53, 92, 110, 50, "#252d5c");
    const cy = 24;
    for (const cx of [28, 79]) {
      px.outlined(() => {
        px.ellipse(cx, cy, 22, 22, "#8a5a2c");
        px.ellipse(cx - 0.6, cy - 0.6, 21, 21, "#d9a648");
        px.ellipse(cx - 1, cy - 1, 20, 20, "#f0cc78");
      });
      px.ellipse(cx, cy, 19.6, 19.6, INK);
      px.ellipse(cx, cy, 18.4, 18.4, "#1c2350");
      px.ellipse(cx + 2, cy + 3, 14, 13, "#222a5a");
    }
    // the star: one point, so all of it jumps, swells and shrinks together
    const jx = 2.6 * Math.sin(sec * 1.7), jy = 2 * Math.sin(sec * 2.3 + 1);
    star(28 + jx, cy + jy, 5 + 2 * Math.sin(sec * 2));
    // the planet: a true round disc that stays put; only its bands ripple, faintly
    const R = 11.4, X0 = 79;
    px.outlined(() => {
      for (let y = -11; y <= 11; y++) {
        const w = r0(Math.sqrt(R * R - y * y));
        px.rect(X0 - w, cy + y, w * 2 + 1, 1, "#f0d9ae");
      }
    });
    for (let y = -11; y <= 11; y++) {
      const w = r0(Math.sqrt(R * R - y * y));
      for (let x = -w; x <= w; x++) {
        const v = y + 0.55 * Math.sin(x * 0.55 + sec * 1.4);
        const dark = (v > -7.6 && v < -5.2) || (v > -2.6 && v < 0.4) || (v > 4.6 && v < 6.6) || v > 9.4;
        const shade = (x + 3) * (x + 3) + (y + 3) * (y + 3) > 132;
        px.set(X0 + x, cy + y, dark ? (shade ? "#a06a48" : "#c98f5c") : (shade ? "#d3b083" : "#f0d9ae"));
      }
    }
    px.ellipse(X0 + 4, cy + 2.5, 2.6, 1.5, "#b9503f");
    px.label("star", 28, 53);
    px.label("planet", 79, 53);
  }

  if (scene === 6) {
    const S = [12, 10];
    px.rect(0, 0, 107, 61, "#1f264f");
    px.ellipse(50, 80, 110, 50, "#232b58");
    const far = [[34, 5], [97, 7], [6, 31], [101, 34], [30, 33], [46, 6], [42, 39], [16, 38]];
    for (const q of far) px.set(q[0], q[1], "#7583bd");
    // the Earth, and the moving air that hugs it, far below
    for (let x = 0; x < 107; x++) {
      const surf = 56 + (x - 53) * (x - 53) / 320, top = surf - 11.5;
      for (let y = Math.ceil(top); y < 61; y++) {
        const d = y - top, g = y - surf;
        let col;
        if (g >= 0) {
          const land = Math.sin(x * 0.11 + 0.6) + 0.3 * Math.sin(x * 0.31) > 0.25;
          col = g < 1 ? INK : land ? (g < 2 ? "#62ad68" : "#4f9a5a") : (g < 2 ? "#4a92cc" : "#357ab4");
        } else if (d < 1.2) col = RIM;
        else {
          const F = 0.9 * Math.sin(x * 0.22 + 1.1 * Math.sin(d * 0.45 + sec * 0.7) + sec * 0.35)
            + 0.45 * Math.sin(d * 0.6 - x * 0.07 - sec * 0.5);
          col = F > 0.55 ? WC : F > 0 ? WE : F > -0.55 ? CE : CC;
        }
        px.set(x, y, col);
      }
    }

    // the space telescope, its open end toward the star
    const C = [72, 22], L = dist(S, C);
    const c = (C[0] - S[0]) / L, s = (C[1] - S[1]) / L;
    const q = (a, b) => [C[0] - a * c + b * s, C[1] - a * s - b * c];
    const box = (a0, a1, b0, b1, col) => px.poly([q(a0, b0), q(a1, b0), q(a1, b1), q(a0, b1)], col);
    const seam = (a, b0, b1, col) => {
      const u = q(a, b0), v = q(a, b1);
      px.line(r0(u[0]), r0(u[1]), r0(v[0]), r0(v[1]), col, 1);
    };
    const oval = (a, ra, rb, col) => {
      const o = [];
      for (let i = 0; i < 24; i++) {
        const an = i / 24 * PI * 2;
        o.push(q(a + Math.cos(an) * ra, Math.sin(an) * rb));
      }
      px.poly(o, col);
    };
    for (const d of [1, -1]) {
      px.outlined(() => {
        box(1, 3, d * 5, d * 10, "#8a96aa");
        box(-5, 9, d * 9.5, d * 16, d > 0 ? "#4a7fc4" : "#3a68a8");
      });
      seam(2, d * 10, d * 15.5, "#27467c");
      const u = q(-4.5, d * 12.8), v = q(8.5, d * 12.8);
      px.line(r0(u[0]), r0(u[1]), r0(v[0]), r0(v[1]), "#27467c", 1);
    }
    px.outlined(() => {
      px.poly([q(18, 6.5), q(25, 13), q(23.5, 14.6), q(16.5, 7.8)], "#bcc6d4");
    });
    px.outlined(() => {
      box(-4, 19, -7, 7, "#bcc6d4");
      box(-4, 19, 2, 7, "#e9eef4");
      box(-4, 19, -7, -3, "#8a96aa");
      box(-20, -4, -8.5, 8.5, "#b0bac9");
      box(-20, -4, 3, 8.5, "#dbe2ea");
      box(-20, -4, -8.5, -4, "#7d899d");
      oval(19, 4.2, 7, "#e9eef4");
    });
    oval(19, 3.2, 5.9, INK);
    seam(-4, -8, 8, "#5f6a80");
    seam(-12, -8, 8, "#6d788c");
    seam(7, -6.5, 6.5, "#6d788c");

    // one straight, still beam, fading as it goes down into the dark mouth
    const f = 0.35 + 0.65 * px.ease(0.02, 0.3);
    const M = q(20.4, 0), I = q(18, 0);
    if (f > 0.98) px.line(r0(M[0]), r0(M[1]), r0(I[0]), r0(I[1]), "#a8843a", 3);
    beam([S, [S[0] + (M[0] - S[0]) * f, S[1] + (M[1] - S[1]) * f]]);
    star(S[0], S[1], 5.5);
    px.label("air", 31, 52);
  }
}
