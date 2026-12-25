// "What actually is a hiccup?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'What actually is a hiccup?', title = 'HICCUP';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A hiccup is a sudden spasm of your diaphragm, under your lungs. Air rushes in, then your vocal cords snap shut.',
  'Something irritates the nerves running to your diaphragm. It might be a stretched stomach after eating too fast.',
  'That irritation sends a signal up your vagus nerve to your brain. The brain sends it straight back, no thinking needed.',
  'Your diaphragm pulls down hard, like a piston yanking down, so air rushes into your lungs. That\'s the gulp you feel.',
  'At the same moment, your vocal cords snap shut like a door slamming. The air hits them and makes that hic sound.',
  'Fizzy drinks, laughing, or a sudden chill can set it off too. Usually the irritation fades, so the hiccups stop by themselves.',
  'If hiccups last over two days, or keep coming back, see a doctor. For ordinary ones, just wait, they soon pass.'
];
export const seconds = [7, 6, 6.9, 6.8, 7.2, 7.9, 6.5];

export function draw(scene, t, px) {
  const r = Math.round, sec = px.seconds;
  const AIR = "#d6f6ff", INK = "#1a1a24", SIG = "#ffe14a", NV = "#b08a3e";
  const KID = { s: "#b9784f", l: "#d3946a", d: "#93583a", h: "#3a2420", hl: "#5e3c30" };
  const DOC = { s: "#f0c3a0", l: "#fbdcc0", d: "#cf9676", h: "#a9adb8", hl: "#d3d6de" };
  const GIRL = { s: "#f0c3a0", l: "#fbdcc0", d: "#cf9676", h: "#b9532a", hl: "#e0844a" };
  const DEEP = { s: "#93583a", l: "#b9784f", d: "#5e3c30", h: "#3a2420", hl: "#5e3c30" };
  const SH = "#5fb04e", SHD = "#3f8a43", SHL = "#8fd46a";
  const RIM = "#e79a8a", CAV = "#6e2836", FLESH = "#a04c56", TUBE = "#cfe0ea", RING = "#8fb0c2";
  const TONGUE = "#d9606a", CORD = "#fff0d8";
  const pul = (a, b, c, d) => px.ease(a, b) * (1 - px.ease(c, d));
  const sym = (l) => l.concat(l.map((p) => [-p[0], p[1]]).reverse());

  // a little world of its own: ox, oy is the top of the head, f = -1 faces left
  function K(ox, oy, s, f = 1) {
    const X = (x) => ox + f * x * s, Y = (y) => oy + y * s;
    return {
      s,
      T: (x, y) => [X(x), Y(y)],
      E: (x, y, a, b, c) => px.ellipse(X(x), Y(y), a * s, b * s, c),
      P: (pts, c) => px.poly(pts.map((p) => [X(p[0]), Y(p[1])]), c),
      R: (x, y, w, h, c) => {
        const a = X(x), b = X(x + w), x0 = r(Math.min(a, b)), x1 = r(Math.max(a, b)), y0 = r(Y(y));
        px.rect(x0, y0, Math.max(1, x1 - x0), Math.max(1, r(Y(y + h)) - y0), c);
      },
      L: (x0, y0, x1, y1, c, w = 1) => px.line(r(X(x0)), r(Y(y0)), r(X(x1)), r(Y(y1)), c, w)
    };
  }

  function bg() {
    px.rect(0, 0, 107, 61, "#46618f");
    px.ellipse(53, 72, 74, 40, "#4f6c9c");
  }

  // ---- marks ----
  function tip(x, y, ux, uy, h, c) {
    for (let i = 0; i < h; i++) {
      const cx = x - ux * i, cy = y - uy * i;
      px.line(r(cx - uy * i), r(cy + ux * i), r(cx + uy * i), r(cy - ux * i), c);
    }
  }
  function arrow(x0, y0, x1, y1, c, h = 4) {
    const dx = x1 - x0, dy = y1 - y0, n = Math.sqrt(dx * dx + dy * dy);
    if (n < h) return;
    const ux = dx / n, uy = dy / n;
    px.line(r(x0), r(y0), r(x1 - ux * (h - 1)), r(y1 - uy * (h - 1)), c);
    tip(r(x1), r(y1), ux, uy, h, c);
  }
  function arcs(cx, cy, side, rs, c) {
    for (const q of rs)
      for (let a = -0.58; a <= 0.58; a += 0.4 / q)
        px.set(r(cx + side * q * Math.cos(a)), r(cy + q * Math.sin(a)), c);
  }
  function lead(x0, x1, y) {
    const a = r(Math.min(x0, x1)), b = r(Math.max(x0, x1));
    px.rect(a, r(y) + 1, b - a + 1, 1, INK);
    px.rect(a, r(y), b - a + 1, 1, "#ffffff");
  }

  // ---- paths ----
  function at(p, f) {
    let total = 0;
    const len = [];
    for (let i = 1; i < p.length; i++) {
      const a = p[i][0] - p[i - 1][0], b = p[i][1] - p[i - 1][1];
      len.push(Math.sqrt(a * a + b * b));
      total += len[i - 1];
    }
    let left = total * Math.max(0, Math.min(1, f));
    for (let i = 1; i < p.length; i++) {
      if (left <= len[i - 1] || i === p.length - 1) {
        const g = len[i - 1] ? Math.min(1, left / len[i - 1]) : 1;
        return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * g, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * g, i, total];
      }
      left -= len[i - 1];
    }
    return [p[0][0], p[0][1], 1, total];
  }
  function trail(k, p, f, c, w) {
    const e = at(p, f);
    for (let i = 1; i <= e[2]; i++) {
      const b = i === e[2] ? e : p[i];
      k.L(p[i - 1][0], p[i - 1][1], b[0], b[1], c, w);
    }
    return e;
  }
  // a thin broken line of air that keeps moving along a path
  function flow(k, p, f, still) {
    if (f < 0.05) return;
    const n = Math.max(2, r(at(p, 1)[3] * k.s * f * 1.2)), mv = still ? 0 : sec * 7;
    for (let j = 0; j <= n; j++) {
      const g = (((j - mv) % 8) + 8) % 8;
      if (g < 2) continue;
      const q = at(p, (f * j) / n), c = k.T(q[0], q[1]);
      px.set(r(c[0]), r(c[1]), AIR);
    }
  }

  // ---- limbs: round at both ends ----
  function seg(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, n = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / n, ny = dx / n;
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1],
      [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
  }
  // shoulder S, elbow E, wrist W, hand H: one sleeve with a cuff
  function sleeve(S, E, W, H, R, c) {
    const dx = W[0] - E[0], dy = W[1] - E[1], n = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / n, uy = dy / n;
    px.outlined(() => {
      seg(W[0], W[1], 2.8, H[0], H[1], 3.2, c.s);
      seg(S[0], S[1], R, E[0], E[1], R - 0.5, c.a);
      seg(E[0], E[1], R - 0.5, W[0], W[1], 3.4, c.a);
      seg(S[0], S[1] - R * 0.45, 1, E[0] - 2, E[1] - R * 0.45, 1, c.hi);
      px.poly([[W[0] + ux * 1.3 - uy * 4, W[1] + uy * 1.3 + ux * 4], [W[0] + ux * 1.3 + uy * 4, W[1] + uy * 1.3 - ux * 4],
        [W[0] - ux * 1.3 + uy * 4, W[1] - uy * 1.3 - ux * 4], [W[0] - ux * 1.3 - uy * 4, W[1] - uy * 1.3 + ux * 4]], c.d);
    });
  }
  function fingers(x, y, n, w, p) {
    px.outlined(() => {
      for (let i = 0; i < n; i++) {
        px.rect(r(x) + (i === 0 || i === n - 1 ? 1 : 0), r(y) + i * 3, w, 3, p.s);
        px.rect(r(x) + 1, r(y) + i * 3, w - 2, 1, p.l);
        if (i) px.rect(r(x) + 2, r(y) + i * 3 - 1, w - 2, 1, p.d);
      }
    });
  }

  // ---- a head from the side; cut open at mouth and throat unless cut is false ----
  function prof(k, o) {
    const { E, P, R, L } = k, c = o.pal || KID, m = o.m || 0, w = Math.max(1, r(k.s * 0.8));
    const cut = o.cut !== false && !o.brain;
    px.outlined(() => {
      if (o.pony) {
        E(-12, 9.5, 3, 2.6, c.h);
        E(-13.6, 15.5, 2.8, 6, c.h);
      }
      E(0.5, 11.5, 12, 9.2, c.h);
      P([[-4, 18], [9, 19 + m * 0.7], [12.9, 19.3 + m], [13.1, 20.2 + m], [11.9, 21 + m], [12.3, 22.4 + m],
        [10.8, 23.8 + m], [7, 24.2 + m * 0.8], [1, 23 + m * 0.3], [-4, 20.5]], c.s);
      P([[12.3, 22.4 + m], [10.8, 23.8 + m], [7, 24.2 + m * 0.8], [1, 23 + m * 0.3], [1, 21.9 + m * 0.3],
        [7, 23 + m * 0.8], [10.6, 22.6 + m]], c.d);
      P([[10.8, 6.6], [12, 9], [12.4, 11.6], [11.9, 13], [14.8, 16.2], [14.5, 17.2], [12.6, 17.6], [13.5, 18.3],
        [13.2, 19], [9, 19.2], [-4, 19.5], [-5, 13], [-1, 12.6], [0, 9.2], [5, 7.6]], c.s);
      E(8, 5.9, 4.2, 2.4, c.h);
    });
    E(13, 15.4, 0.8, 0.7, c.l);
    L(12.8, 17.1, 14, 17, c.d, w);
    if (!o.hat) {
      E(-4, 5.4, 3.4, 1.1, c.hl);
      E(3.2, 4.1, 2.3, 0.8, c.hl);
      E(8.4, 5.2, 1.7, 0.7, c.hl);
    }

    if (cut) {
      px.outlined(() => P([[11, 18.4], [10, 18.2], [5, 17.6], [1, 17.6], [-0.6, 19.5], [-0.6, 25.4], [4.4, 25.4],
        [4.4, 22.4], [6, 21 + 0.5 * m], [11, 19.6 + 0.9 * m]], CAV), RIM);
      P([[13.4, 18.8], [10, 18.2], [5, 17.6], [1, 17.6], [-0.6, 19.5], [-0.6, 25.4], [4.4, 25.4],
        [4.4, 22.4], [6, 21 + 0.5 * m], [13.1, 19.4 + m]], CAV);
      P([[11.6, 20 + m], [9, 18.9 + 0.7 * m], [5.6, 19.2 + 0.5 * m], [4.4, 21.4], [4.8, 22.4],
        [7, 21.4 + 0.6 * m], [11, 20.6 + m]], TONGUE);
      if (k.s > 2) R(11.5, 18.4, 1, 0.9, "#ffffff");
      if (o.bite) E(8.2, 18.9 + 0.4 * m, 1.5, 1, "#e0a04e");
    } else {
      P([[13.5, 18.8], [9, 18.8], [9.2, 19.6 + 0.7 * m], [13.2, 19.6 + m]], CAV);
      if (o.smile) L(9.4, 19.2, 8.4, 17.8, CAV, w);
    }

    if (o.brain) {
      px.outlined(() => P([[-9.6, 10], [-8, 6.6], [-3.5, 4.4], [3, 4.3], [8, 6], [10.2, 8.6], [9.4, 10.2], [4, 11.6],
        [0.8, 13.2], [0.2, 17], [0.4, 23], [-6, 23], [-6, 17.6], [-9, 14]], CAV), RIM);
      P([[-5.8, 18.4], [0, 18.4], [0.4, 25.4], [-5.8, 25.4]], FLESH);
      const b = o.lit > 0.5 ? "#ffcdb4" : "#f0a8a6", f = "#b9606e";
      px.outlined(() => {
        P([[-3.8, 11], [-0.6, 11], [-1.4, 15], [-1.4, 18.6], [-5, 18.6], [-4.4, 15]], "#e8b0a0");
        E(-5.8, 13, 2.7, 2, "#e77f8e");
        E(-3.5, 8.6, 5.2, 3.5, b);
        E(4, 8.1, 4.9, 3, b);
        E(0.3, 7.5, 6, 2.8, b);
        E(1.4, 10.3, 3.9, 1.5, b);
      });
      E(-4, 6.5, 1.7, 0.8, "#ffe0d2");
      L(-7, 8, -5, 8.6, f); L(-5, 8.6, -5.2, 10.4, f);
      L(-2, 5.6, -1.6, 7.6, f); L(-1.6, 7.6, 0.6, 8.2, f);
      L(2.4, 5.8, 3.2, 7.4, f); L(3.2, 7.4, 5.8, 7.4, f);
      L(-2.6, 10, 1, 10, f); L(1, 10, 4.6, 9.4, f);
      L(6.6, 9.2, 7.6, 8.4, f);
      L(-7.4, 13, -4.6, 13, f);
    } else {
      E(-4, 15, 2.2, 2.8, c.d);
      E(-4.2, 14.8, 1.7, 2.3, c.s);
      E(-3.8, 15.2, 0.8, 1.2, c.d);
    }

    if (o.hat) {
      const dome = [];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * (i / 12);
        dome.push([0.5 - 12.3 * Math.cos(a), 8 - 8 * Math.sin(a)]);
      }
      px.outlined(() => {
        E(-0.5, -1.2, 2.8, 2.5, "#ffffff");
        P(dome, "#c8383e");
        E(-3.5, 3.8, 4.6, 2, "#e85a54");
        R(-12.4, 6.8, 25.6, 3.2, "#ffffff");
      });
      for (let i = -10; i <= 11; i += 3) L(i, 7.6, i, 9, RING);
    }

    const eye = o.eyes || "open", ex = 8.6, ey = 13.1;
    if (eye === "open" && (sec + 1.2) % 3.2 < 0.14) {
      L(ex - 1.8, ey + 0.4, ex + 1.8, ey + 0.4, INK, w);
    } else {
      const big = eye === "wide";
      E(ex, ey, big ? 2.4 : 2, big ? 2.8 : 2.3, "#ffffff");
      E(ex + 0.9, ey + 0.2, 1.1, 1.5, INK);
    }
    if (!o.brain && !o.hat) {
      const by = eye === "wide" ? 8.9 : 9.8;
      L(6.8, by, 10.4, by, c.h, w);
    }
  }

  // ---- a face from the front ----
  function head(ox, oy, s, o) {
    const { E, L, P, R } = K(ox, oy, s);
    const c = o.pal || KID, w = Math.max(1, r(s * 0.8)), M = "#5a1f2a", doc = c === DOC;
    px.outlined(() => {
      E(0, 9, 11.8, 9, c.h);
      E(-10.6, 14.5, 2.1, 2.7, c.s);
      E(10.6, 14.5, 2.1, 2.7, c.d);
      E(0, 12.5, 10.5, 10.5, c.d);
      E(-0.7, 12.2, 9.7, 9.9, c.s);
      E(-6.3, 17, 2.2, 1.6, c.l);
      if (doc) {
        E(0, 4.6, 10.4, 4.4, c.h);
        E(-10, 8.5, 1.8, 4, c.h);
        E(10, 8.5, 1.8, 4, c.h);
        E(-3.5, 3, 4.6, 1.7, c.hl);
      } else {
        E(-7.6, 5.6, 4.6, 4.2, c.h);
        E(7.6, 5.6, 4.6, 4.2, c.h);
        E(-2.8, 3.7, 5, 4.2, c.h);
        E(3.2, 3.8, 5, 4.2, c.h);
        E(-6.5, 3.8, 2, 1.2, c.hl);
        E(-1.5, 2, 2.2, 1.1, c.hl);
        E(5, 2.8, 1.8, 1, c.hl);
      }
    });
    const eye = o.eyes || "open", blink = eye === "open" && (sec + (doc ? 0.3 : 1.2)) % 3.2 < 0.14;
    for (const q of [-1, 1]) {
      const x = q * 4.3;
      if (eye === "laugh") {
        L(x - 2.2, 14.6, x, 12.6, INK, w);
        L(x, 12.6, x + 2.2, 14.6, INK, w);
      } else if (blink) L(x - 2, 14.4, x + 2, 14.4, INK, w);
      else {
        const big = eye === "wide";
        E(x, 14, big ? 2.6 : 2.1, big ? 2.9 : 2.3, "#ffffff");
        E(x + (o.look || 0), 14.3, 1.2, 1.5, INK);
      }
      const by = eye === "open" ? 10.4 : 9.6;
      L(x - 1.8, by, x + 1.8, by, doc ? "#7d818e" : c.h, w);
      if (doc) {
        const G = "#3b4a78";
        L(x - 3, 11.4, x + 3, 11.4, G);
        L(x - 3, 17, x + 3, 17, G);
        L(x - 3, 11.4, x - 3, 17, G);
        L(x + 3, 11.4, x + 3, 17, G);
      }
    }
    if (!doc) L(-0.8, 16.2, 0.8, 16.2, c.d, w);
    const m = o.mouth || "smile";
    if (m === "laugh") {
      P([[-5, 17.2], [5, 17.2], [4, 20], [1.8, 22], [-1.8, 22], [-4, 20]], M);
      R(-4, 17.2, 8, 1.2, "#ffffff");
      E(0, 21, 2, 1, TONGUE);
    } else if (m === "smile") {
      L(-3, 18.8, -1.5, 19.9, M, w);
      L(-1.5, 19.9, 1.5, 19.9, M, w);
      L(1.5, 19.9, 3, 18.8, M, w);
    } else {
      E(0, 19.3, 2.5, 2.5, M);
      E(0, 20.6, 1.5, 0.9, TONGUE);
    }
  }

  // ---- the boy: jumper, open chest, head turned to the side ----
  function kid(ox, oy, s, o) {
    const k = K(ox, oy, s), { E, P, R, L } = k;
    const d = o.d || 0, lw = 12 + 1.8 * d, hole = o.hole !== false;
    const top = 40 + 6.5 * d - 1.5 * (o.rise || 0), edge = 47 + 1.5 * d;
    const yd = (x) => top + (edge - top) * (x / 15) * (x / 15);
    const nw = hole ? 7.4 : 6.5;
    const side = o.raise
      ? [[18.5, 66], [18.5, 36], [17, 31]]
      : [[25, 66], [24, 37], [21, 32], [16, 29.5]];
    px.outlined(() => {
      P([[-6, 27], [-16, 29.5], [-21, 32], [-24, 37], [-25, 66]].concat(side, [[6, 27]]), SHD);
      P([[-6, 27], [-16, 29.5], [-21, 32], [-24, 37], [-25, 66], [16.5, 66], [16.5, 35], [13, 29], [6, 27]], SH);
      P([[-16, 30.2], [-20.4, 32.6], [-23, 37.4], [-23.6, 50], [-21.6, 50], [-21, 38.5], [-17, 33]], SHL);
      P([[-nw, 18], [-nw, 28], [0, 31.5], [nw, 28], [nw, 18]], KID.d);
      P([[-nw, 18], [-nw, 28], [0, 31.5], [3, 30], [3, 18]], KID.s);
    });
    L(-18.4, 43, -18.8, 66, SHD);
    if (!hole) { prof(k, o); return; }

    px.outlined(() => P(sym([[-6.8, 20], [-6.8, 28.2], [-11, 30.6], [-15, 35.6], [-16.2, 42], [-16.2, 52], [-13.2, 58], [-8, 60.2]]), RIM));
    P(sym([[-6, 20], [-6, 28.9], [-10.3, 31.4], [-14, 36.2], [-15.2, 42], [-15.2, 52], [-12.4, 57.2], [-7.6, 59.2]]), CAV);
    P([[-6, 20], [-6, 28.9], [-9, 30.8], [0, 34], [9, 30.8], [6, 28.9], [6, 20]], FLESH);

    prof(k, o);

    // stomach: moves down when the diaphragm does
    const wide = o.st !== undefined;
    if (wide) {
      const f = o.st, rx = 5 + 4.8 * f, ry = 3.4 + 4.4 * f, cy = 52 - 0.6 * f + 3 * d, y0 = yd(4) + 0.5;
      px.outlined(() => {
        E(-1.5 - 2 * f, cy + 3.2, 4 + 1.5 * f, 2 + f, "#c47a5c");
        R(2.6, y0, 2.6, cy - 2 - y0, "#e8a27a");
        E(4.5, cy, rx, ry, "#c47a5c");
        E(4.1, cy - 0.4, rx - 0.7, ry - 0.7, "#e8a27a");
        E(4.5 - rx * 0.4, cy - ry * 0.6, rx * 0.28, ry * 0.18, "#f9cda6");
      });
      E(4.8, cy + 0.4, rx - 2, ry - 1.8, "#8a4238");
      const T = [[-0.4, 0.6, 0.15, "#e0a04e"], [0.3, 0.65, 0.25, "#7fd04a"], [0, 0.1, 0.4, "#f5c878"],
        [0.75, 0.2, 0.5, "#e0a04e"], [-0.75, 0.05, 0.6, "#7fd04a"], [-0.4, -0.45, 0.72, "#e0a04e"], [0.35, -0.5, 0.82, "#f5c878"]];
      for (const q of T)
        if (f >= q[2]) E(4.8 + q[0] * (rx - 3.3), cy + 0.4 + q[1] * (ry - 2.8), 1.5, 1.4, q[3]);
    }

    // lungs
    for (const q of [-1, 1]) {
      const g = wide ? (q < 0 ? 4.4 : 5.2) : 2.9, c = 7.5, pts = [];
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI / 2;
        pts.push([c - (c - g) * Math.cos(a), 39 - 8 * Math.sin(a)]);
      }
      for (let i = 1; i <= 7; i++) {
        const a = (i / 7) * Math.PI / 2;
        pts.push([c + (lw - c) * Math.sin(a), 39 - 8 * Math.cos(a)]);
      }
      for (let i = 0; i <= 8; i++) {
        const x = lw + (g - lw) * (i / 8);
        pts.push([x, yd(x) - 0.2]);
      }
      const cy = 38.5 + 2.5 * d;
      px.outlined(() => P(pts.map((p) => [q * p[0], p[1]]), "#c45a72"));
      P(pts.map((p) => [q * (8.2 + (p[0] - 8.2) * 0.85) - 0.4, cy + (p[1] - cy) * 0.88 - 0.4]), "#e77f8e");
      E(q * 8.4 - 1.2, 34.4, 1.8, 1.5, "#ffb0b2");
      L(q * 6.8, 37, q * 9.6, 39.6 + d, "#a83d58");
      L(q * 6.8, 37, q * 6.6, 40 + 2.5 * d, "#a83d58");
    }

    if (o.gul) {
      // windpipe, whole and shut while he swallows
      const wo = Math.max(3, r(2.6 * s));
      px.outlined(() => {
        L(3.3, 33.6, -6, 36.6, TUBE, wo);
        L(3.3, 33.6, 7.6, 36.6, TUBE, wo);
        P([[2.3, 29], [5.5, 29], [4.9, 34.8], [1.8, 34.8]], TUBE);
        P([[2, 24.6], [6, 24.6], [5.6, 29.4], [2.3, 29.4]], TUBE);
      });
      for (const y of [27, 29.2, 31.2, 33.2]) R(2.6, y, 2.4, 0.7, RING);
      // food pipe, cut open all the way down to the stomach
      const G = [[1.4, 20.4], [-1, 24], [-1, 36], [3.9, yd(4) + 1.4]];
      const lumps = (o.food || []).map((f) => at(G, f));
      px.outlined(() => {
        trail(k, G.slice(1), 1, "#e8a27a", 4);
        for (const q of lumps) if (q[1] > 24) E(q[0], q[1], 2.7, 2.1, "#e8a27a");
      });
      trail(k, G, 1, CAV, 2);
      lumps.forEach((q, i) => {
        E(q[0], q[1], 1.7, 1.6, "#e0a04e");
        E(q[0], q[1] + 0.7, 1.2, 0.7, i % 2 ? "#6b3a22" : "#7fd04a");
      });
    } else if (!o.brain) {
      // voice box, windpipe and its two branches, cut open
      const big = s > 2, hb = big ? 3.9 : 3.1, ib = hb - 0.9;
      const wo = Math.max(3, r(3 * s)), wi = Math.max(1, r(1.2 * s));
      px.outlined(() => {
        L(0.4, 33.8, -6.2, 37, TUBE, wo);
        L(0.4, 33.8, 7, 37, TUBE, wo);
        P([[-0.2, 29], [4.2, 29], [2.7, 34.8], [-1.9, 34.8]], TUBE);
        P([[2 - hb, 24.4], [2 + hb, 24.4], [1.6 + hb, 29.8], [2.4 - hb, 29.8]], TUBE);
      });
      for (const y of [30.4, 32, 33.6]) {
        const xc = 2 - 1.6 * (y - 29) / 5.8;
        R(xc - 2.1, y, 1, 0.7, RING);
        R(xc + 1.1, y, 1, 0.7, RING);
      }
      L(0.4, 33.8, -6, 36.9, CAV, wi);
      L(0.4, 33.8, 6.8, 36.9, CAV, wi);
      P([[-0.4, 23.4], [4.4, 23.4], [2 + ib, 25], [2 + ib, 28.4], [3.2, 29.8], [1.6, 34.2], [-0.8, 34.2],
        [0.8, 29.8], [2 - ib, 28.4], [2 - ib, 25]], CAV);
      const c = o.cords || 0;
      if (big) {
        // two flaps growing from the walls, pale along the edge that meets
        const cw = ib * (0.42 + 0.58 * c) - 0.18 * c;
        for (const q of [-1, 1]) {
          const wall = 2 + q * ib, e = wall - q * cw, b = Math.min(1.1, cw * 0.6);
          const y1 = 26.2 - b / cw, y2 = 27.4 + (1.4 * b) / cw;
          px.outlined(() => {
            P([[wall + q * 0.3, 25.2], [e, 26.2], [e, 27.4], [wall + q * 0.3, 28.8]], "#ee8f92");
            P([[wall + q * 0.3, 27.3], [e, 27], [e, 27.4], [wall + q * 0.3, 28.8]], "#c9606e");
            P([[e, 26.2], [e + q * b, y1], [e + q * b, y2], [e, 27.4]], "#f9b9b2");
          });
        }
      } else {
        const h = Math.max(1.6, 2 / s), cw = ib * (0.25 + 0.8 * c);
        R(2 - ib, 27.3 - h / 2, cw, h, CORD);
        R(2 + ib - cw, 27.3 - h / 2, cw, h, CORD);
      }
    }

    // diaphragm
    const up = [], dn = [];
    for (let i = 0; i <= 14; i++) {
      const x = -15.2 + 30.4 * (i / 14);
      up.push([x, yd(x)]);
      dn.unshift([x, yd(x) + 3 - 0.8 * Math.abs(x / 15)]);
    }
    px.outlined(() => P(up.concat(dn), "#d93a34"));
    for (let i = 1; i < 14; i++) L(up[i - 1][0], up[i - 1][1] + 0.7, up[i][0], up[i][1] + 0.7, "#ff8a5a");

    // nerves, and the signal running along them
    if (o.nerve) {
      const nx = o.brain ? -8.6 : -7, yb = yd(nx) + 1;
      const n1 = o.n1 || 0, n2 = o.n2 || 0;
      const A = [[2.6, yd(2.6) + 7], [1.4, yd(1.4) + 3], [1.4, 31], [-0.4, 27], [-1.6, 22], [-2.2, 17.6]];
      const B = [[-4.4, 17.6], [-5, 22], [-5, 28], [nx, 32.5], [nx, yb]];
      const C = [[nx, yb], [nx, 32.5], [-5, 28], [-5, 21]];
      const list = o.brain ? [[A, n2], [B, n1]] : [[C, n1]];
      const on = o.brain ? n1 >= 1 : n1 > 0;
      for (const q of [-3.4, 3.2]) L(nx, yb - 0.6, nx + q, yd(nx + q) + 1.3, on ? SIG : NV);
      px.outlined(() => { for (const n of list) trail(k, n[0], 1, NV, 2); });
      for (const n of list) if (n[1] > 0) trail(k, n[0], n[1], SIG, 2);
      if (o.brain) {
        const tipAt = (x, y, dir) => {
          const c = k.T(x, y);
          px.outlined(() => tip(r(c[0]), r(c[1]), 0, dir, 4, SIG));
        };
        if (n2 > 0.52) tipAt(1.4, 32.6, -1);
        if (n2 > 0.02 && n2 < 1) { const e = at(A, n2); tipAt(e[0], e[1], -1); }
        if (n1 > 0.02) { const e = at(B, n1); tipAt(e[0], e[1], 1); }
      }
    }
  }

  // air: in at the lips, down the throat, into both lungs
  function breath(k, upF, dnF, h, still) {
    flow(k, [[12.6, 20], [9, 19.3], [5, 18.8], [2.7, 19.7], [2, 22], [2, 27.4]], upF, still);
    flow(k, [[2, 28.8], [0.4, 33.6], [-6.4, 37]], Math.min(1, dnF * 1.4), still);
    flow(k, [[2, 28.8], [0.4, 33.6], [7.2, 37]], Math.min(1, dnF * 1.4), still);
    if (dnF > 0.7)
      for (const x of [-7.2, 7.8]) {
        const c = k.T(x, 38);
        arrow(r(c[0]), r(c[1]), r(c[0]), r(c[1] + 7 * k.s * dnF), AIR, h);
      }
  }

  // a jumper and neck for the friends
  function bust(k, p, a, b, hi) {
    const { P } = k;
    px.outlined(() => {
      P([[-5, 26], [-11, 28.5], [-15, 32], [-16, 60], [16, 60], [15, 32], [11, 28.5], [5, 26]], b);
      P([[-5, 26], [-11, 28.5], [-15, 32], [-16, 60], [10, 60], [10, 31], [5, 26]], a);
      P([[-11, 29.4], [-14, 32.6], [-14.6, 42], [-12.8, 42], [-12.2, 33.6], [-9.6, 31]], hi);
      P([[-5, 18], [-5, 26.5], [0, 30], [5, 26.5], [5, 18]], p.d);
      P([[-5, 18], [-5, 26.5], [0, 30], [2, 28.6], [2, 18]], p.s);
    });
  }

  bg();

  if (scene === 0) {
    const cx = 40, oy = 17, s = 0.8;
    const d = pul(0.1, 0.16, 0.32, 0.46) + px.ease(0.54, 0.62);
    const shut = px.ease(0.77, 0.81), open = shut < 0.5;
    // the muscle rests high, then jerks a long way down
    kid(cx, oy, s, { d: 1.35 * d, rise: 2.4 * (1 - Math.min(1, d)), cords: shut, m: 0.3 + 1.9 * d, eyes: d > 0.4 ? "wide" : "open" });
    const k = K(cx, oy, s), my = 33, go = px.ease(0.56, 0.66);
    if (d > 0.5) for (const x of [cx - 24, cx + 24]) arrow(x, 46, x, 46 + r(11 * d), "#ffffff", 4);
    if (open && go > 0.1) arrow(80, my, 80 - 26 * go, my, AIR);
    // once it has shut, nothing flows
    if (open) breath(k, px.ease(0.58, 0.67), px.ease(0.62, 0.74), 3, false);
    if (!open) arcs(49, my, 1, [5, 8, 11].slice(0, t > 0.84 ? 3 : t > 0.82 ? 2 : 1), AIR);
    lead(71, cx + 4, 40);
    px.label("vocal cords", 86, 41);
    lead(70, cx + 10, 55);
    px.label("diaphragm", 84, 53);
  }

  if (scene === 1) {
    const cx = 38, oy = -3.3, s = 1.08, bites = [0.08, 0.26, 0.44, 0.62];
    let bob = 0, cut = 0;
    const food = [];
    for (const b of bites) {
      bob = Math.max(bob, pul(b - 0.05, b, b + 0.03, b + 0.1));
      if (t > b + 0.01) cut += 2;
      const u = (t - b - 0.05) / 0.17;
      if (u > 0 && u < 1) food.push(u);
    }
    const f = 0.12 + 0.88 * px.ease(0.12, 0.8);
    kid(cx, oy, s, {
      raise: true, st: f, rise: f, gul: true, food, nerve: true, n1: px.ease(0.22, 0.56),
      m: bob > 0.3 ? 2.2 * bob : t > 0.84 ? 0.4 : 0.7 + 0.5 * Math.sin(sec * 7),
      bite: cut > 0 && bob < 0.4 && t < 0.8, eyes: t > 0.8 ? "wide" : "open"
    });
    const bx = r(62 - cut + 4 * (1 - bob)), by = 20;
    sleeve([60, 37], [bx + 19, 43], [bx + 14, by + 9], [bx + 10, by + 3], 5, { a: SH, hi: SHL, d: SHD, s: KID.s });
    px.outlined(() => px.ellipse(bx + 9, by + 1, 4, 5, KID.d));
    px.outlined(() => {
      for (let j = -6; j <= 5; j++)
        for (let i = -8; i <= 8; i++) {
          if (i < -8 + cut + (cut ? r(1.4 * Math.cos(j * 1.1)) : 0)) continue;
          let c = null;
          if (j <= -2) {
            if ((i / 8.5) * (i / 8.5) + ((j + 1) / 5.6) * ((j + 1) / 5.6) <= 1)
              c = j <= -4 && i < 2 ? "#f5c878" : "#e0a04e";
            if (c && ((j === -4 && (i === 0 || i === 5)) || (j === -5 && i === -2))) c = "#fff0d8";
          } else if (j === -1) c = "#7fd04a";
          else if (j === 0) c = (i + 20) % 4 < 2 ? "#7fd04a" : "#6b3a22";
          else if (j <= 2) c = Math.abs(i) <= 7 ? "#6b3a22" : null;
          else c = Math.abs(i) <= (j === 5 ? 6 : 7) ? (j === 5 ? "#b9772f" : "#e0a04e") : null;
          if (c) px.set(bx + i, by + j, c);
        }
    });
    fingers(bx + 3, by - 4, 3, 8, KID);
    lead(21, 31, 22);
    px.label("nerve", 12, 22);
    lead(76, cx + (4.5 + 5 + 4.8 * f - 1) * s, 54);
    px.label("stomach", 88, 54);
  }

  if (scene === 2) {
    const upF = px.ease(0.1, 0.52), dnF = px.ease(0.58, 0.74), d = 0.75 * px.ease(0.75, 0.8);
    kid(50, -1.5, 1.05, {
      brain: true, lit: px.ease(0.5, 0.56), nerve: true, n2: upF, n1: dnF,
      st: 0.6, d, m: 0.2 + 2 * d, eyes: d > 0.4 ? "wide" : "open"
    });
    lead(77, 58, 8);
    px.label("brain", 87, 8);
    lead(25, 43, 23);
    px.label("nerves", 14, 23);
  }

  if (scene === 3) {
    const cx = 42, oy = -13, s = 1.3;
    const d = 0.1 * px.ease(0.02, 0.14) + 0.9 * px.ease(0.18, 0.32);
    kid(cx, oy, s, { d, m: 0.2 + 2 * d, eyes: d > 0.5 ? "wide" : "open" });
    // the pull
    const p = px.ease(0.24, 0.34);
    if (p > 0.6) arrow(cx, 53, cx, 53 + r(6 * p), "#ffffff", 4);
    // the air
    const a = px.ease(0.36, 0.5), sway = r(0.8 * Math.sin(sec * 3));
    if (a > 0.4) {
      arrow(93, 13, 93 - 28 * a + sway, 13, AIR);
      px.label("air", 99, 13);
    }
    breath(K(cx, oy, s), px.ease(0.46, 0.58), px.ease(0.55, 0.74), 4, false);
    lead(76, cx + 18, 51);
    px.label("diaphragm", 90, 51);
  }

  if (scene === 4) {
    const cx = 38, oy = -27, s = 2.5, k = K(cx, oy, s);
    const c = px.ease(0.3, 0.38), shut = c > 0.6, hic = t > 0.75;
    kid(cx, oy, s, { cords: c, m: 2.2, d: 1, eyes: t > 0.34 ? "wide" : "open" });
    if (!shut) {
      flow(k, [[13, 19.6], [9, 18.8], [5, 18.4], [2.2, 19.2], [1.1, 22], [1.1, 28]], 1, false);
      flow(k, [[13, 20.5], [9, 19.8], [5.5, 19.6], [3.7, 20.6], [2.9, 22.5], [2.9, 28]], 1, false);
      const w = r(Math.sin(sec * 3));
      arrow(101 + w, 23, 76 + w, 23, AIR, 5);
    } else {
      // the way is shut: the air bumps against the cords and goes no further
      const b = t > 0.5 && t < 0.78 ? r(1.6 * Math.abs(Math.sin(sec * 4))) : 0;
      for (const x of [0.7, 3.3]) {
        const p = k.T(x, 25), q = k.T(x, 19.6);
        arrow(r(p[0]), r(q[1]) - b, r(p[0]), r(p[1]) - b, AIR, 3);
      }
    }
    if (hic) {
      arcs(71, 23, 1, [5, 8, 11].slice(0, t > 0.81 ? 3 : t > 0.78 ? 2 : 1), AIR);
      px.label("hic!", 95, 23);
    }
    lead(71, cx + 11, 41);
    px.label("vocal cords", 86, 41);
  }

  if (scene === 5) {
    // the house wall is cut through: two friends in the warm, one out in the snow
    px.rect(74, 0, 33, 61, "#5f86b5");
    px.ellipse(92, 63, 26, 12, "#dfeaf5");
    const fr = (n) => Math.abs(Math.sin(n * 127.1) * 4375.85) % 1;
    for (let i = 1; i <= 22; i++) {
      const y = r(((fr(i + 50) * 66 + sec * (4 + 4 * fr(i + 90))) % 66) - 3);
      const x = r(77 + fr(i) * 28 + Math.sin(sec * 0.9 + i * 2));
      if (i % 4 === 0) {
        px.rect(x - 1, y, 3, 1, "#ffffff");
        px.rect(x, y - 1, 1, 3, "#ffffff");
      } else if (i % 4 === 1) px.rect(x, y, 2, 2, "#ffffff");
      else px.set(x, y, "#ffffff");
    }

    const hic = Math.max(pul(0.37, 0.39, 0.43, 0.47), 0.7 * pul(0.56, 0.58, 0.61, 0.65));
    const hop = r(2 * hic), big = hic > 0.4;

    // laughing, in the middle
    const laugh = t > 0.1 && !big;
    const jig = laugh ? r(Math.abs(Math.sin(sec * 6))) : 0;
    const mk = K(55, 14 - hop + jig, 0.9);
    bust(mk, KID, SH, SHD, SHL);
    head(55, 14 - hop + jig, 0.9, {
      mouth: big ? "o" : laugh ? "laugh" : "smile", eyes: big ? "wide" : laugh ? "laugh" : "open"
    });

    // the wall
    px.outlined(() => px.rect(71, -2, 4, 66, "#a8563f"));
    for (let y = 2; y < 61; y += 4) px.rect(71, y, 4, 1, "#7d3c30");

    // shivering, in the snow
    const sh = t > 0.2 && t < 0.74 ? Math.floor(sec * 7) % 2 : 0;
    const ck = K(92 + sh, 14 - hop, 0.85, -1);
    bust(ck, DEEP, "#7a5bb0", "#553c86", "#a184d0");
    prof(ck, { cut: false, pal: DEEP, hat: true, m: big ? 2 : 0.3 + 0.5 * sh, eyes: t > 0.2 && t < 0.7 ? "wide" : "open" });
    px.outlined(() => {
      seg(101 + sh, 45 - hop, 4, 101 + sh, 55 - hop, 4, "#7a5bb0");
      seg(101 + sh, 55 - hop, 4, 89 + sh, 53 - hop, 3.4, "#7a5bb0");
      seg(99 + sh, 53 - hop, 1, 91 + sh, 51.5 - hop, 1, "#a184d0");
      // a mitten: a cuff, the hand tucked under the arm, and a thumb
      px.rect(86 + sh, 50 - hop, 2, 6, "#f2ece0");
      px.rect(80 + sh, 50 - hop, 6, 5, "#c8383e"); px.rect(79 + sh, 51 - hop, 1, 3, "#c8383e");
      px.rect(82 + sh, 48 - hop, 2, 2, "#c8383e"); px.rect(80 + sh, 50 - hop, 5, 1, "#e85a54");
    });
    if (!big) {
      const u = (sec * 0.45) % 1;
      px.ellipse(80 - 2.5 * u, 31 - 3 * u, 0.8 + 1.3 * u, 0.7 + 1.1 * u, "#ffffff");
    }

    // sipping a fizzy drink
    const low = pul(0.29, 0.36, 0.7, 0.8);
    const gk = K(16, 14 - hop, 0.85);
    bust(gk, GIRL, "#e8b83a", "#b9862a", "#ffe08a");
    prof(gk, { cut: false, pal: GIRL, pony: true, m: big ? 2 : 0.4, eyes: big ? "wide" : "open", smile: low > 0.8 && !big });
    const gx = 35 + r(2 * low), gy = 38 + r(3 * low);
    sleeve([13, 46], [15, 57], [24, 53], [gx - 6, gy + 14], 4.4, { a: "#e8b83a", hi: "#ffe08a", d: "#b9862a", s: GIRL.s });
    px.outlined(() => px.line(gx - 1, gy + 5, gx - 7, gy - 7, "#ffffff", 2));
    // stripes, so it is a straw
    for (let i = 0; i < 4; i++) px.rect(gx - 7 + r(i * 1.5), gy - 6 + i * 3, 2, 1, "#3f97de");
    px.outlined(() => px.poly([[gx - 6, gy], [gx + 7, gy], [gx + 5, gy + 20], [gx - 4, gy + 20]], TUBE));
    px.poly([[gx - 5, gy + 4], [gx + 6, gy + 4], [gx + 4, gy + 19], [gx - 3, gy + 19]], "#6b3420");
    px.poly([[gx - 5, gy + 4], [gx - 2, gy + 4], [gx - 1, gy + 19], [gx - 3, gy + 19]], "#8f4a2a");
    px.rect(gx - 5, gy + 3, 11, 2, "#f6ead2");
    for (let i = 0; i < 11; i++) {
      const u = (sec * 0.45 + i * 0.29) % 1, z = i % 3 === 0 ? 2 : 1;
      px.rect(gx - 3 + ((i * 5) % 8), r(gy + 17 - u * 12), z, z, "#f6ead2");
    }
    for (let i = 0; i < 4; i++) {
      const u = (sec * 0.6 + i * 0.27) % 1;
      px.set(gx - 2 + i * 2, r(gy + 1 - 4 * u), "#ffffff");
    }
    fingers(gx - 7, gy + 9, 3, 7, GIRL);

    if (big) {
      arcs(27, 31 - hop, 1, [4, 7, 10], AIR);
      arcs(81, 31 - hop, -1, [3, 5], AIR);
      px.label("hic!", 55, 7);
    }
  }

  if (scene === 6) {
    // days go by in the window and are crossed off on the calendar
    const cyc = Math.min(t / 0.5, 1) * 2.25, ph = cyc % 1, day = ph < 0.5, u = (ph % 0.5) * 2;
    px.outlined(() => px.rect(39, 3, 17, 17, "#f4f6fa"));
    px.rect(41, 5, 13, 13, day ? "#8fd0f0" : "#1e2a50");
    if (day)
      px.sprite([
        "....y....",
        ".y.....y.",
        "...yyy...",
        "..yyyyy..",
        "y.yyyyy.y",
        "..yyyyy..",
        "...yyy...",
        ".y.....y.",
        "....y...."], 41 + r(4 * u), 5 + r(1 - Math.sin(Math.PI * u)), { y: "#ffd84a" });
    else {
      px.sprite([
        "..mmm.",
        ".mmm..",
        "mmm...",
        "mmm...",
        "mmm...",
        ".mmm..",
        "..mmm."], 43 + r(4 * u), 7, { m: "#eef0dc" });
      px.set(42, 6, "#eef0dc");
      px.set(52, 7, "#eef0dc");
      px.set(51, 13, "#eef0dc");
    }
    px.rect(41, 16, 13, 2, day ? SH : "#24503a");
    px.rect(41, 15, 6, 1, day ? SH : "#24503a");
    px.rect(38, 20, 19, 2, "#cdd4e0");

    px.outlined(() => px.rect(58, 4, 16, 15, "#f4f6fa"));
    px.rect(58, 4, 16, 3, "#c8383e");
    const now = Math.floor(cyc);
    for (let i = 0; i < 6; i++) {
      const x = 59 + (i % 3) * 5, y = 8 + Math.floor(i / 3) * 5;
      px.rect(x, y, 4, 4, i === now ? "#ffd84a" : "#cdd4e0");
      if (i < now)
        for (let j = 0; j < 4; j++) {
          px.set(x + j, y + j, "#c8383e");
          px.set(x + 3 - j, y + j, "#c8383e");
        }
    }

    let hop = 0;
    for (const b of [0.04, 0.15, 0.26, 0.37]) hop = Math.max(hop, pul(b, b + 0.02, b + 0.06, b + 0.09));
    const by = 10 - r(1.6 * hop);
    kid(23, by, 0.95, {
      hole: false, cut: false, m: 0.2 + 2 * hop, eyes: hop > 0.4 ? "wide" : "open", smile: t > 0.72
    });
    if (hop > 0.4) arcs(36, by + 19.5, 1, [4, 7, 10], AIR);

    const dx = 2 + r(76 * (1 - px.ease(0.4, 0.56)));
    if (dx < 77) {
      const ox = 86 + dx, s = 1.1, k = K(ox, 0, s);
      const TL = "#2f9d9a", TD = "#1f7478", TH = "#5cc4ba", ST = "#2c3350";
      const q4 = (l) => l.map((p) => [p[0] + dx, p[1]]);
      // body, sleeve, forearm and hand are one piece
      px.outlined(() => {
        px.ellipse(43 + dx, 45.5, 4.2, 4.4, DOC.s);
        px.rect(36 + dx, 41, 7, 2, DOC.l);
        px.rect(37 + dx, 44, 6, 2, DOC.s);
        px.rect(37 + dx, 47, 6, 2, DOC.s);
        px.poly(q4([[44, 42], [60, 41], [60, 51], [44, 49]]), DOC.s);
        px.poly(q4([[44, 42], [60, 41], [60, 43], [44, 44]]), DOC.l);
        k.P([[-6, 27], [-14, 29], [-18, 33], [-18, 60], [26, 60], [25, 37], [21, 31.5], [15, 29], [6, 27]], TD);
        k.P([[-6, 27], [-14, 29], [-18, 33], [-18, 60], [15, 60], [15, 36], [12, 28.6], [6, 27]], TL);
        px.poly(q4([[74, 32], [66, 35], [57, 39], [58, 53], [68, 53], [76, 50]]), TL);
        k.P([[-5.5, 18], [-5.5, 27], [0, 35], [5.5, 27], [5.5, 18]], DOC.d);
        k.P([[-5.5, 18], [-5.5, 27], [0, 35], [2, 32], [2, 18]], DOC.s);
      });
      px.rect(38 + dx, 43, 5, 1, DOC.d);
      px.rect(38 + dx, 46, 5, 1, DOC.d);
      px.line(58 + dx, 40, 59 + dx, 52, TD, 2);
      px.line(61 + dx, 40, 70 + dx, 36, TH, 2);
      px.line(67 + dx, 53, 75 + dx, 48, TD);
      px.line(67 + dx, 53, 67 + dx, 60, TD);
      k.L(-6, 27, 0, 35.6, TH);
      k.L(6, 27, 0, 35.6, TH);
      k.R(6, 43, 8, 1, TD);
      k.R(6, 43, 1, 8, TD);
      k.R(13, 43, 1, 8, TD);
      head(ox, 0, s, { pal: DOC, look: -0.8, mouth: "smile" });
      // stethoscope: a tip in each ear, two arms meeting on the chest, one tube to the hand
      px.outlined(() => {
        for (const q of [-1, 1]) {
          k.L(q * 11, 15.5, q * 10, 23, "#dfe3ea", 2);
          k.L(q * 10, 23, q * 4, 33, "#dfe3ea", 2);
          k.L(q * 4, 33, 0, 36.5, "#dfe3ea", 2);
        }
      });
      for (const q of [-1, 1]) k.E(q * 10.6, 14.8, 1.5, 1.5, ST);
      const x0 = ox, y0 = 41, x1 = 62 + dx, y1 = 76, x2 = 36 + dx, y2 = 48;
      let ax = x0, ay = y0;
      for (let i = 1; i <= 16; i++) {
        const v = i / 16, w = 1 - v;
        const qx = w * w * x0 + 2 * w * v * x1 + v * v * x2, qy = w * w * y0 + 2 * w * v * y1 + v * v * y2;
        px.line(r(ax), r(ay), r(qx), r(qy), ST, 2);
        ax = qx; ay = qy;
      }
      px.outlined(() => {
        px.ellipse(34 + dx, 45, 3.4, 3.8, "#9aa3b4");
        px.ellipse(33.5 + dx, 44.5, 2.2, 2.5, "#f4f6fa");
      });
    }
  }
}
