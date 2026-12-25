// "Why do flamingos stand on one leg?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do flamingos stand on one leg?', title = 'ONE LEG';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Scientists think flamingos stand on one leg partly to keep warm in the water. Tucking one leg up stops heat escaping so quickly.',
  'A flamingo\'s legs are bare, with no warm feathers on them. So heat leaves through those legs much faster than through its body.',
  'With both legs in the water, even more heat would be lost. Tucking one leg into its warm feathers cuts that loss in half.',
  'Think of standing in a cold puddle with your bare feet in it. Pulling one foot out lets it warm up under your coat.',
  "It looks unsteady, but the flamingo's own weight settles its hip and knee in place. So standing on one leg takes hardly any effort.",
  'The tucked leg rests and warms up under the feathers. Flamingos swap legs now and then, sharing the work and the chill.',
  'One clue is the weather. When it is warmer, flamingos stand on one leg less often. That fits with a bird that is saving heat.'
];
export const seconds = [6.9, 6.9, 6.9, 6.4, 8.1, 6.8, 6.7];

export function draw(scene, t, px) {
  const K = "#1a1a24";
  const S = px.seconds;
  const PINK = { light: "#ffb9c0", mid: "#f78da0", shade: "#dd6680", deep: "#b04462" };
  const DOWN = "#fff0e8", TUFT = "#f0c4bc", COSY = "#ffd9bc";
  const HOT = ["#f0603a", "#ff9a3c", "#ffd45c"];
  const LEG = [
    ["#ff8468", "#d9584a"],
    ["#f98a80", "#d06064"],
    ["#e890a8", "#c0688a"],
    ["#b09ad6", "#8472b6"],
    ["#86b6f0", "#5a86cc"]
  ];
  const DAY = {
    sky: "#d5e9ee", low: "#d5e9ee", far: "#bcd9dc", top: "#4f97bb", water: "#3c7fa6",
    glint: "#c4ecf2", bed: "#7d6b52", bed2: "#9f8b69"
  };
  const DAWN = {
    sky: "#f4b9a2", low: "#fad6a8", far: "#c9a5bf", top: "#7f8dbd", water: "#5c70a6",
    glint: "#fbe3cf", bed: "#6e5c5e", bed2: "#8f7a76"
  };
  const mix = (a, b, k) => a + (b - a) * k;
  const rad = d => d * Math.PI / 180;
  const R = Math.round;

  // ---------- helpers ----------
  function snap() {
    const g = [];
    for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) g.push(px.get(x, y));
    return g;
  }

  // a coat with an opening: what is inside stays BEHIND the rim of the coat
  function pocket(coat, ring, lining, inside, uncut) {
    const g0 = snap();
    coat();
    const gA = snap();
    ring();
    const g1 = snap();
    lining();
    const g2 = snap();
    inside();
    for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) {
      const i = y * 107 + x;
      if (gA[i] === g0[i]) continue;
      const u = uncut ? uncut(x, y) : null;
      if (u) px.set(x, y, u === true ? gA[i] : u);
      else if (g2[i] === g1[i]) px.set(x, y, g1[i]);
    }
  }

  function curve(pts, r, c, ox, oy) {
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(n - 1, i + 2)];
      for (let j = 0; j <= 12; j++) {
        const u = j / 12, u2 = u * u, u3 = u2 * u;
        const f = q => 0.5 * (2 * b[q] + (d[q] - a[q]) * u +
          (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * u2 +
          (3 * b[q] - a[q] - 3 * d[q] + e[q]) * u3);
        px.ellipse(f(0) + ox, f(1) + oy, r, r, c);
      }
    }
  }

  function tuft(x, y, c) {
    x = R(x); y = R(y);
    px.set(x - 2, y, c);
    px.rect(x - 1, y + 1, 3, 1, c);
    px.set(x + 2, y, c);
  }

  // heat leaving: a wavy arrow whose ripple travels outwards
  function arrow(x, y, dir, len, amt) {
    if (amt < 0.15) return;
    x = R(x); y = R(y);
    // one plain colour, a thin straight shaft and an open head: a mark, not a creature. It slides out and back in place
    const n = Math.max(2, R(len * amt)) + 2, go = dir * R((S * 1.2) % 1.6);
    px.rect(dir > 0 ? x + go : x - n + 1 + go, y, n, 1, HOT[2]);
    for (let j = 1; j < 3; j++) { px.set(x + go + dir * (n - 1 - j), y - j, HOT[2]); px.set(x + go + dir * (n - 1 - j), y + j, HOT[2]); }
  }

  // a little heat creeping into the down and stopping there
  function creep(x, y, amt) {
    if (amt < 0.15) return;
    const n = Math.max(1, R(4 * amt));
    px.rect(x - 1, y, 2, n, HOT[0]);
    px.rect(x - 2, y + n, 4, 1, HOT[1]);
    px.rect(x - 1, y + n + 1, 2, 1, HOT[1]);
  }

  // a bird's leg from the knee down: the ankle bends backwards, the foot folds forwards
  function pose(k, big, f, toe) {
    const q = big ? [26, 22, 20, 18, 60, -88, -2, -1] : [15.5, 11.5, 14.5, 12, 66, -78, -1, 0];
    const N = [k[0] + q[6] * f, k[1] + q[7] * f];
    const a1 = rad(mix(5, q[4], f)), a2 = rad(mix(-3, q[5], f));
    const L1 = mix(q[0], q[1], f), L2 = mix(q[2], q[3], f);
    const A = [N[0] + Math.sin(a1) * L1, N[1] + Math.cos(a1) * L1];
    const F = [A[0] + Math.sin(a2) * L2, A[1] + Math.cos(a2) * L2];
    return { K: N, A: A, F: F, ta: 180 - toe * f - 35 * Math.sin(Math.PI * f), f: f };
  }

  // three toes with web between them
  function webFoot(F, ta, s, f, c) {
    const a = rad(ta), b = rad(ta - 90);
    const d = [Math.cos(a), Math.sin(a)], n = [Math.cos(b), Math.sin(b)];
    const P = (u, g) => [F[0] + (d[0] * u + n[0] * g) * s, F[1] + (d[1] * u + n[1] * g) * s];
    const T = [
      [mix(12, 9.5, f), mix(-0.5, -4.6, f)],
      [11, mix(2, 0, f)],
      [mix(7.5, 9.5, f), mix(4, 4.6, f)]
    ];
    const web = (p, q) => P((p[0] + q[0]) * 0.41, (p[1] + q[1]) * 0.43);
    px.poly([
      P(-2, -2), P(T[0][0], T[0][1]), web(T[0], T[1]), P(T[1][0], T[1][1]),
      web(T[1], T[2]), P(T[2][0], T[2][1]), P(-1.5, 2.2)
    ], c[1]);
    const w = f > 0.5 && s > 0.8 ? 2 : 1;
    T.forEach(q => {
      const e = P(q[0], q[1]);
      px.line(F[0], F[1], e[0], e[1], c[0], w);
    });
  }

  function drawLeg(p, r, cold, s) {
    const tone = u => LEG[Math.max(0, Math.min(4, Math.floor(mix(cold * 0.25, cold, u) * 4.99)))];
    const tube = (P, Q, rf, u0, u1) => {
      const n = Math.max(2, Math.ceil(Math.hypot(Q[0] - P[0], Q[1] - P[1])));
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i <= n; i++) {
          const v = i / n, c = tone(mix(u0, u1, v)), q = rf(v);
          const x = mix(P[0], Q[0], v), y = mix(P[1], Q[1], v);
          if (!pass) px.ellipse(x, y, q, q, c[0]);
          else px.ellipse(x + q * 0.45, y + q * 0.34, q * 0.48, q * 0.5, c[1]);
        }
      }
    };
    const drum = v => r + r * 0.7 * Math.max(0, Math.cos(v * Math.PI));
    const ax = R(p.A[0]), ay = R(p.A[1]);
    px.outlined(() => tube(p.K, p.A, drum, 0, 0.5));
    px.outlined(() => {
      webFoot(p.F, p.ta, s, p.f, tone(1));
      tube(p.A, p.F, () => r, 0.5, 1);
      const q = r < 2 ? 2.3 : r * 1.36;
      px.ellipse(ax, ay, q, q, tone(0.5)[0]);
    });
    // join shin to ankle with no line across
    const M = [mix(p.K[0], p.A[0], 0.76), mix(p.K[1], p.A[1], 0.76)];
    tube(M, p.A, () => r, 0.38, 0.5);
    px.ellipse(p.A[0] + r * 0.4, p.A[1] + r * 0.4, r * 0.75, r * 0.75, tone(0.5)[1]);
    px.ellipse(p.A[0] - r * 0.2, p.A[1] - r * 0.2, r * 0.75, r * 0.75, tone(0.5)[0]);
  }

  // down closing round the lower edge of a folded leg
  function nestle(p, r, size) {
    const k = Math.min(1, (p.f - 0.9) * 10);
    if (k <= 0.2) return;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        const x = mix(p.F[0] + size, p.A[0] + size * 0.4, u);
        const y = mix(p.F[1], p.A[1], u) + r + size * 0.75;
        px.ellipse(x, y + pass, size * k, size * k, pass ? DOWN : TUFT);
      }
    }
  }

  function reed(x, base, h, bend) {
    px.outlined(() => {
      let a = [x, base];
      for (let i = 1; i <= 8; i++) {
        const k = i / 8;
        const b = [x + bend * k * k, base - h * k + Math.abs(bend) * 0.25 * k * k];
        px.line(a[0], a[1], b[0], b[1], "#6f9a4c", 2);
        a = b;
      }
      px.ellipse(R(a[0]), R(a[1]) + 2, 1.6, 3.6, "#8a5a34");
    });
  }

  function pond(c, wl, ground, band, sun) {
    px.rect(0, 0, 107, 61, c.sky);
    if (c.low !== c.sky) px.rect(0, 17, 107, 20, c.low);
    if (sun) px.ellipse(sun, band, 10, 10, "#fff0bc");
    px.rect(0, band, 107, wl - band, c.far);
    px.rect(0, wl, 107, 61 - wl, c.water);
    px.rect(0, wl, 107, 3, c.top);
    px.rect(0, ground, 107, 61 - ground, c.bed);
    px.rect(0, ground, 107, 1, c.bed2);
    for (let i = 0; i < 5; i++) {
      px.rect(R((i * 24 + S * 2) % 118) - 10, wl, 10, 1, c.glint);
    }
    for (let i = 0; i < 6; i++) px.rect(5 + i * 18, ground + 3, 3, 1, c.bed2);
  }

  // ---------- the whole bird, facing left. It has its feathers on: with its belly open to see into, the first picture anybody met looked like a wound (25 Dec 2026) ----------
  function bird(bx, by, o) {
    const L = pose([bx - 7, by - 4], false, o.lf, -4);
    const Q = pose([bx + 9, by - 4], false, o.rf, 12);
    const at = a => a.map(p => [bx + p[0], by + p[1]]);
    const neck = o.up
      ? [[-17, -1], [-24, 1], [-27, -4], [-24, -11], [-22, -16], [-25, -21], [-29, -22]]
      : [[-17, -1], [-25, 6], [-32, 6], [-36, 1], [-34, -4], [-36, -6]];
    const hd = o.up ? [-30, -21] : [-37, -5];
    const hp = a => at(a.map(p => [hd[0] + p[0], hd[1] + p[1]]));

    pocket(() => {
      px.outlined(() => {
        px.poly(at([[14, -7], [33, 4], [31, 6], [12, 9]]), PINK.shade);
        px.ellipse(bx, by, 26, 10.5, PINK.shade);
        px.ellipse(bx - 1, by - 1, 24.5, 9.2, PINK.mid);
        px.ellipse(bx - 9, by - 4, 14, 5, PINK.light);
        curve(neck, 2.5, PINK.shade, bx, by);
        curve(neck, 1.9, PINK.mid, bx - 0.5, by - 0.4);
        px.ellipse(bx + hd[0], by + hd[1], 4.4, 3.4, PINK.mid);
        px.ellipse(bx + hd[0], by + hd[1] - 1.4, 2.8, 1.4, PINK.light);
        px.poly(hp([[-2, -2.5], [-6.5, 0], [-7.5, 3], [-4.5, 3], [-2, 2]]), "#ffe4d2");
        px.poly(hp([[-7.5, 2.5], [-4, 2.5], [-5, 6], [-6.5, 7]]), "#2a2430");
      });
      const ex = bx + hd[0], ey = by + hd[1] - 1;
      px.rect(ex - 1, ey, 2, 2, "#ffe27a");
      px.set(ex - 1, ey, K);
    },
    () => px.ellipse(bx + 1, by + 1.5, 21, 7.6, PINK.deep),
    () => px.ellipse(bx + 1, by + 1.5, 20, 6.6, DOWN),
    () => {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
        tuft(bx - 15 + i * 7 + (r % 2) * 3, by - 1 + r * 3, TUFT);
      }
      [[L, o.lc], [Q, o.rc]].forEach(q => {
        const w = q[0].f > 0.9 ? Math.max(0, 1 - q[1] * 2.2) : 0;
        if (w > 0.1) px.ellipse(q[0].K[0] + 4, by + 2, 14 * w, 6.5 * w, COSY);
      });
      drawLeg(Q, 1.5, o.rc, 0.64);
      drawLeg(L, 1.5, o.lc, 0.64);
      nestle(Q, 1.5, 1.8);
      nestle(L, 1.5, 1.8);
    }, () => true);
    // small feathers along its side
    [[-13, 2], [-5, 4], [3, 3], [11, 5], [19, 3], [-9, 6], [7, 7]].forEach(p => { px.rect(bx + p[0], by + p[1], 3, 1, PINK.shade); px.rect(bx + p[0] + 1, by + p[1] + 1, 1, 1, PINK.shade); });

    // folded wing lies over the top of the opening
    px.outlined(() => {
      px.poly(at([[-14, -5], [-6, -8], [6, -8.5], [16, -6.5], [25, -1], [30, 4],
        [22, 0], [12, -3.5], [0, -4], [-10, -3]]), "#ee6f86");
    }, PINK.deep);
    px.line(bx - 5, by - 6, bx + 9, by - 7, PINK.mid, 1);
    px.line(bx + 2, by - 5, bx + 14, by - 5, PINK.deep, 1);
    px.line(bx + 14, by - 5, bx + 23, by - 1, PINK.deep, 1);
  }

  // ---------- the close-up: belly cut open, two legs, the head hanging down ----------
  const KL = 42, KR = 68;
  function close(o) {
    const dx = o.dx || 0, dy = o.dy || 0, wind = o.wind || 0;
    const L = o.leftPose || pose([KL, 9], true, o.lf, 0);
    const Q = pose([KR + dx, 9 + dy], true, o.rf, 14);
    const k = o.k === undefined ? 1 : o.k;

    const sway = 1.2 * Math.sin(S * 0.9) - wind * (11 + 1.2 * Math.sin(S * 2));
    pond(DAY, 38, 54, 31, 0);
    reed(97, 60, 30, sway);
    reed(103, 60, 24, sway * 0.85);

    const coat = () => {
      const F = [];
      for (let x = 14; x <= 102; x += 8) {
        const q = (x - 57) / 50;
        F.push([x + dx, 4 + 25.5 * Math.sqrt(Math.max(0, 1 - q * q)) + dy]);
      }
      px.outlined(() => {
        F.forEach(p => px.ellipse(p[0], p[1], 4.8, 3, PINK.shade));
        px.ellipse(57 + dx, 4 + dy, 50, 26, PINK.shade);
        F.forEach(p => px.ellipse(p[0], p[1] - 1.4, 4.6, 2.6, PINK.mid));
        px.ellipse(56 + dx, 3 + dy, 49, 25, PINK.mid);
        px.ellipse(42 + dx, -3 + dy, 30, 18, PINK.light);
      });
      for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) {
        const x = 20 + i * 9 + (r % 2) * 4, y = 2 + r * 6;
        const a = (x - 57) / 45, b = (y - 4) / 21;
        if (a * a + b * b < 1) tuft(x + dx, y + dy, PINK.shade);
      }
    };
    const core = () => {
      px.ellipse(58 + dx, -4 + dy, 36, 15, LEG[0][1]);
      px.ellipse(57 + dx, -5 + dy, 34.5, 13.8, LEG[0][0]);
      px.ellipse(50 + dx, -8 + dy, 23, 10, "#ffb08c");
    };
    const inside = () => {
      for (let r = 0; r < 5; r++) for (let i = 0; i < 10; i++) {
        const x = 21 + i * 9 + (r % 2) * 4, y = 3 + r * 5;
        const a = (x - 58) / 40, b = (y - 4) / 20.5;
        if (a * a + b * b < 1) tuft(x + dx, y + dy, TUFT);
      }
      [[L, o.lc], [Q, o.rc]].forEach(q => {
        const w = q[0].f > 0.9 ? Math.max(0, 1 - q[1] * 2.2) : 0;
        if (w > 0.1) px.ellipse(q[0].K[0] + 8, q[0].K[1] + 9, 20 * w, 11 * w, COSY);
      });
      px.outlined(core);
      drawLeg(Q, 2.5, o.rc, 1 - 0.15 * Q.f);
      drawLeg(L, o.bones ? 3.2 : 2.5, o.lc, 1 - 0.15 * L.f);
      core();
      nestle(Q, 2.5, 3);
      nestle(L, 2.5, 3);
      if (o.bones) {
        const g = o.gap;
        const bone = (P, E, g0, g1) => {
          const ax = E[0] - P[0], ay = E[1] - P[1], len = Math.hypot(ax, ay);
          const ux = ax / len, uy = ay / len;
          const a = [P[0] + ux * g0, P[1] + uy * g0], b = [E[0] - ux * g1, E[1] - uy * g1];
          px.outlined(() => {
            px.line(a[0], a[1], b[0], b[1], "#fff6df", 2);
            px.ellipse(a[0], a[1], 1.8, 1.8, "#fff6df");
            px.ellipse(b[0], b[1], 1.8, 1.8, "#fff6df");
          }, "#8a3a34");
        };
        bone([64 + dx, dy], L.K, 0, 2 + g);
        bone(L.K, L.A, 2 + g, 2);
        bone(L.A, L.F, 2, 1);
      }
      if (o.creep) {
        creep(29, 7, o.creep);
        creep(56, 13, o.creep);
        creep(86, 8, o.creep);
      }
    };
    const edge = (1 - k) * 124;
    pocket(coat,
      () => px.ellipse(58 + dx, 4 + dy, 44, 23.5, PINK.deep),
      () => px.ellipse(58 + dx, 4 + dy, 43, 22.5, DOWN),
      inside,
      k < 1 ? (x, y) => {
        const v = x + y * 0.5;
        return v < edge - 1.5 ? true : v < edge ? PINK.deep : null;
      } : null);

    // neck and head hang down in front
    const nk = [[32, -8], [21, 0], [13, 8], [10, 15], [11, 21], [14, 25]];
    const h = [13 + dx, 26 + dy];
    const hp = a => a.map(p => [h[0] + p[0], h[1] + p[1]]);
    px.outlined(() => {
      curve(nk, 3.4, PINK.shade, dx, dy);
      curve(nk, 2.6, PINK.mid, dx - 0.6, dy - 0.5);
      px.ellipse(h[0], h[1], 4.8, 4.3, PINK.mid);
      px.ellipse(h[0] - 0.5, h[1] - 1.6, 3.2, 2, PINK.light);
      px.poly(hp([[-3, -3.5], [-7, 0], [-8.5, 4], [-5, 6], [-1, 3.5]]), "#ffe4d2");
      px.poly(hp([[-8.5, 4], [-4.6, 6], [-5, 10], [-7, 11], [-9, 8]]), "#2a2430");
    });
    const ex = R(h[0]) - 1, ey = R(h[1]) - 1;
    if (o.doze) {
      px.rect(ex - 1, ey + 1, 3, 1, K);
    } else {
      px.rect(ex - 1, ey - 1, 3, 3, "#ffe27a");
      px.rect(ex - 1, ey, 2, 2, K);
    }

    // heat leaving the bare legs
    [42, 49].forEach(y => {
      arrow(38, y, -1, 10, o.hL || 0);
      arrow(48, y, 1, 4, o.hL || 0);
      arrow(64, y, -1, 4, o.hR || 0);
      arrow(74, y, 1, 10, o.hR || 0);
    });
  }

  // ---------- the child in the puddle, seen from the side like the flamingo ----------
  function child() {
    const l = px.ease(0.5, 0.72);
    const chill = px.ease(0.05, 0.42);
    const warm = px.ease(0.68, 0.85);
    const SK = "#a86a44", SK2 = "#84492f", SK3 = "#c98a5e", HAIR = "#2f2434";
    const FOOT = [["#cf7a4e", "#9c5436"], ["#b07060", "#84504a"], ["#99748e", "#6f5270"], ["#8c80b4", "#65588a"]];
    const tone = c => FOOT[Math.max(0, Math.min(3, Math.floor(c * 3.99)))];
    const COAT = "#e8b23a", COAT2 = "#c0862a", COAT3 = "#f8d772";
    const NAVY = "#3a4a78", NAVY2 = "#2b375c";

    px.rect(0, 0, 107, 61, "#cddde5");
    for (let i = 0; i < 10; i++) px.ellipse(5 + i * 11, 32, 7, 3, "#a3bfa2");
    px.rect(0, 32, 107, 13, "#a3bfa2");
    px.rect(0, 45, 107, 16, "#b9b3a8");
    px.rect(0, 45, 107, 1, "#9d978d");
    px.ellipse(54, 55, 47, 5.6, "#7fbdd6");
    px.ellipse(54, 55.3, 45, 4.6, "#3c7fa6");
    const rp = (S / 3) % 1;
    px.rect(R(16 - rp * 4), 57, R(5 + rp * 4), 1, "#7fbdd6");
    px.rect(R(84 - rp * 3), 57, R(5 + rp * 4), 1, "#7fbdd6");

    const bareFoot = (A, deg, c) => {
      const a = rad(deg), b = rad(deg - 90);
      const P = (f, g) => [A[0] + Math.cos(a) * f + Math.cos(b) * g, A[1] + Math.sin(a) * f + Math.sin(b) * g];
      px.poly([P(-3, -1), P(-3.4, 2.5), P(-2.2, 4), P(8, 4), P(9.2, 3), P(8.6, 1.6), P(4, 0), P(2.6, -2)], c[0]);
      return P;
    };
    const leg = (hip, knee, deg, cold) => {
      const a = rad(deg);
      const A = [knee[0] + Math.cos(a) * 10.5, knee[1] + Math.sin(a) * 10.5];
      const c = tone(cold);
      let P;
      px.outlined(() => {
        px.line(hip[0], hip[1], knee[0], knee[1], SK, 6);
        px.line(knee[0], knee[1], A[0], A[1], SK, 5);
        px.ellipse(knee[0], knee[1], 2.8, 2.8, SK);
        P = bareFoot(A, deg + 90 - 5 * (90 - deg) / 125, c);
        const m = [mix(knee[0], A[0], 0.72), mix(knee[1], A[1], 0.72)];
        px.line(m[0], m[1], A[0], A[1], tone(cold * 0.7)[0], 5);
      });
      // toes, and a soft shine on the knee
      [[7, 2], [7, 3], [5.4, 3]].forEach(q => {
        const p = P(q[0], q[1]);
        px.set(R(p[0]), R(p[1]), c[1]);
      });
      px.set(R(knee[0]) - 1, R(knee[1]) - 1, SK3);
      px.outlined(() => px.line(hip[0], hip[1], mix(hip[0], knee[0], 0.55), mix(hip[1], knee[1], 0.55), NAVY, 8));
    };

    // hood hanging behind the neck
    px.outlined(() => px.ellipse(59, 21, 5.5, 3.6, COAT2));

    pocket(() => {
      px.outlined(() => {
        px.poly([[46, 20], [59, 20], [66, 24], [71, 30], [74, 37], [75, 47], [40, 47], [41, 32], [43, 24]], COAT);
        px.ellipse(66, 37, 11, 10, COAT);
        px.ellipse(69, 40, 8.5, 7.4, COAT);
        px.poly([[59, 20], [66, 24], [72, 30], [77, 37], [77.5, 43], [75, 47], [72, 47], [74.5, 41], [73, 35], [68, 28], [62, 23]], COAT2);
        px.poly([[46, 21], [43, 24], [42, 32], [39, 47], [41, 47], [44, 32], [46, 25]], COAT3);
      });
    },
    () => { px.poly([[46, 30], [64, 30], [71, 33], [74, 38], [74, 42], [71, 45], [42, 45], [43, 36]], "#8f5f22"); },
    () => { px.poly([[47, 31], [63.5, 31], [70, 34], [73, 38.5], [73, 41.5], [70.5, 44], [43, 44], [44, 36]], DOWN); },
    () => {
      [[70, 41], [64, 41], [66, 34], [54, 41], [45, 39], [73, 42]].forEach(p => tuft(p[0], p[1], TUFT));
      if (warm > 0.1) px.ellipse(68, 38, 9 * warm, 7 * warm, COSY);
      leg([57, 31], [58, 42], mix(90, -35, l), chill * (1 - warm));
      leg([50, 31], [48.5, 42], 90, chill);
      px.rect(47, 29, 13, 5, NAVY);
      px.line(53, 34, 53, 37, NAVY2, 1);
    });

    // heat leaving the wet feet
    arrow(35, 55, -1, 10, 1);
    arrow(65, 55, 1, 10, 1 - px.ease(0.47, 0.56));
    // water round the ankles
    px.rect(52, 53, 3, 1, "#7fbdd6");
    if (l < 0.1) px.rect(62, 53, 3, 1, "#7fbdd6");

    // near arm, held out for balance
    const up = R(2 * l);
    px.outlined(() => {
      px.ellipse(32, 30 - up, 2.7, 2.5, SK);
      px.ellipse(33, 27.6 - up, 1.2, 1.5, SK);
    });
    px.outlined(() => {
      px.line(53, 25, 46, 32 - up * 0.4, COAT, 7);
      px.line(46, 32 - up * 0.4, 37, 30 - up, COAT, 6);
      px.ellipse(46, 32 - up * 0.4, 3.2, 3.2, COAT);
    });
    px.line(51, 24, 45, 30 - up * 0.4, COAT3, 1);
    px.line(45, 30 - up * 0.4, 37, 28 - up, COAT3, 1);
    px.line(36, 28 - up, 36, 32 - up, COAT2, 1);

    // head in profile, looking left
    px.outlined(() => {
      px.rect(48, 17, 7, 4, SK2);
      px.ellipse(50, 13, 8, 7.4, SK);
      px.ellipse(46, 17.4, 3.6, 2.6, SK);
      px.ellipse(42.2, 14.4, 1.7, 1.4, SK);
      px.ellipse(53.5, 8.5, 6.5, 4.4, HAIR);
      [[46.5, 6.6], [50, 5], [54, 5.2], [57.5, 8], [59, 12], [58, 16]].forEach(p =>
        px.ellipse(p[0], p[1], 3.2, 3, HAIR));
    });
    [[47, 5], [51, 4], [56, 7]].forEach(p => px.rect(p[0], p[1], 2, 1, "#5a4458"));
    px.ellipse(54, 14, 1.7, 2.2, SK2);
    px.rect(53, 13, 1, 2, SK3);
    px.rect(47, 16, 2, 1, SK3);
    px.rect(44, 10, 3, 1, HAIR);
    if (S % 3.4 > 3.2) {
      px.rect(45, 14, 2, 1, K);
    } else {
      px.rect(45, 12, 2, 3, K);
      px.set(45, 12, "#ffffff");
    }
    if (warm > 0.4) {
      px.rect(43, 18, 3, 1, K);
      px.set(46, 17, K);
    } else {
      px.rect(43, 18, 2, 1, K);
    }
  }

  // ---------- a far-off flamingo that swaps legs too ----------
  function far(x, y, a, b, both = false) {
    const m = (a + b) / 2;
    const down = px.ease(a, m), up = both ? 0 : px.ease(m, b);
    const leg = (lx, amt) => {
      const h = R(10 * amt);
      if (h < 1) return;
      px.rect(lx - 1, y + 10, 3, h + 1, K);
      px.rect(lx, y + 10, 1, h + 1, "#f08a90");
      if (h > 8) px.rect(lx - 3, y + 21, 7, 1, DAWN.glint);
    };
    leg(x + 6, 1 - up);
    leg(x + 9, down);
    px.sprite([
      "..kkk.........",
      ".kpppk........",
      "kwpkpk........",
      "kbkkpk........",
      ".k.kpk........",
      "...kpkkkkk....",
      "...kpppllpkk..",
      "...kpplllppdk.",
      "...kpppppppddk",
      "....kdppppddk.",
      ".....kkkkkkk.."
    ], x, y, { k: K, p: PINK.mid, l: PINK.light, d: PINK.shade, w: "#ffe4d2", b: "#2a2430" });
  }

  // ---------- the scenes ----------
  if (scene === 0) {
    pond(DAY, 42, 55, 36, 0);
    const sw = 1.1 * Math.sin(S * 0.9);
    reed(7, 60, 31, sw);
    reed(13, 60, 21, sw * 0.9);
    reed(101, 60, 29, 1.1 * Math.sin(S * 0.9 + 1));
    bird(62, 30, {
      lf: 0, rf: px.ease(0.12, 0.36),
      lc: mix(0.75, 1, px.ease(0.2, 0.6)),
      rc: mix(0.8, 0.02, px.ease(0.36, 0.72)),
      up: false
    });
    // each leg has its own two arrows, so one leg up is half the heat gone
    [45, 52].forEach(y => {
      arrow(50, y, -1, 10, 1);
      arrow(76, y, 1, 10, 1 - px.ease(0.1, 0.2));
    });
    px.label("heat", 28, 49);
  } else if (scene === 1) {
    const cold = mix(0.15, 1, px.ease(0.42, 0.82));
    const h = px.ease(0.42, 0.62);
    close({
      k: px.ease(0.05, 0.3), lf: 0, rf: 0, lc: cold, rc: cold,
      hL: h, hR: h, creep: px.ease(0.7, 0.85)
    });
    if (t > 0.55) px.label("heat", 84, 35);
  } else if (scene === 2) {
    close({
      lf: 0, rf: px.ease(0.48, 0.72), lc: 1,
      rc: mix(1, 0.02, px.ease(0.66, 0.85)),
      hL: 1, hR: 1 - px.ease(0.46, 0.55)
    });
  } else if (scene === 3) {
    child();
  } else if (scene === 4) {
    // the body sways on a loose knee, then its weight settles and holds it
    const g = 1 - px.ease(0.2, 0.48);
    const w = R(3 * g * Math.sin(S * 2.4)), lift = R(2 * g);
    const b = pose([KL, 9], true, 0, 0);
    close({
      dx: w, dy: -lift, lf: 0, rf: 1, lc: 0.85, rc: 0.02,
      leftPose: {
        K: [KL + w, 9 - lift],
        A: [b.A[0] + w * 0.45, b.A[1] - lift * 0.4],
        F: b.F, ta: 180, f: 0
      },
      bones: true, gap: g * 1.8, wind: px.ease(0.55, 0.74), doze: t > 0.78
    });
    px.line(34 + w, 12 - lift, 39 + w, 9 - lift, K, 1);
    px.label("knee", 28 + w, 14 - lift);
    // the click as the joint locks: short lines round it, that stay
    if (t > 0.46) [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(q => px.line(KL + w + q[0] * 6, 9 + q[1] * 5, KL + w + q[0] * 9, 9 + q[1] * 8, "#ffffff", 1.6));
  } else if (scene === 5) {
    const early = px.ease(0, 0.35);
    close({
      rf: 1 - px.ease(0.42, 0.6), lf: px.ease(0.62, 0.8),
      rc: t < 0.5 ? mix(0.6, 0.02, early) : mix(0.02, 0.95, px.ease(0.6, 0.85)),
      lc: t < 0.5 ? mix(0.6, 1, early) : mix(1, 0.02, px.ease(0.72, 0.86)),
      hL: 1 - px.ease(0.58, 0.65), hR: px.ease(0.6, 0.74)
    });
  } else {
    // the day warms: the two behind put their other leg down, and the one in front, still on one, loses less by it
    pond(DAWN, 42, 55, 32, 0);
    const rise = px.ease(0.05, 0.5);
    px.ellipse(62, 32 - 21 * rise, 9, 9, "#ffd98a"); px.ellipse(62, 32 - 21 * rise, 7.4, 7.4, "#fff0bc");
    px.rect(0, 32, 107, 10, DAWN.far);
    px.rect(54, 35, 16, 1, "#fff0bc"); px.rect(57, 38, 10, 1, "#fff0bc");
    far(92, 16, 0.4, 0.9, true);
    far(79, 19, 0.55, 1.05, true);
    bird(44, 30, { rf: 1, lf: 0, lc: mix(1, 0.3, px.ease(0.2, 0.7)), rc: 0.02, up: true });
    [45, 52].forEach((y, i) => arrow(32, y, -1, 10, i ? 1 - px.ease(0.2, 0.5) : 1));
  }
}
