// "How do bees make honey?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do bees make honey?', title = 'HONEY';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Bees make honey from flower nectar. They dry the sugary liquid until it stays sweet for months.',
  'A worker bee sips nectar into a special stomach. She flies home carrying that sweet load for the hive.',
  'Inside, other bees pass it mouth to mouth. Their bodies add parts that break the sugar into simpler bits.',
  'Then they spread it thin and fan with their wings. That air carries water away, like a fan over washing.',
  'When thick enough, they seal it in wax cells. Little water left means germs struggle, so it won\'t go bad.',
  'The colony eats that stored food through cold months. So summer flowers still feed bees long after petals have gone.'
];
export const seconds = [5.9, 7.5, 6.9, 7.3, 7.1, 7.5];

export function draw(scene, t, px) {
  const S = px.seconds, K = "#1a1a24", PI = Math.PI;
  const R = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fract = v => v - Math.floor(v);
  const mix = (a, b, f) => a + (b - a) * f;
  const NEC = ["#f7f0b4", "#f8dd7e", "#f5bf45", "#ea9a1c", "#d97e0c"];
  const NLI = ["#fffce0", "#fdeeb0", "#fcdc84", "#fcc455", "#f9ae3a"];
  const NSH = ["#e3d88c", "#e2bf55", "#d99c28", "#c67610", "#b05e06"];
  const SKY = "#74bbdf", SKY2 = "#93cbe6", GRASS = "#7cc268", AIR = "#f2fafc";
  let CL = [0, 0, 107, 61];

  const line = (a, b, c, w) => px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), c, w || 1);

  // a tilted oval
  const blob = (cx, cy, a, b, ang, c) => {
    const p = [];
    for (let i = 0; i < 24; i++) {
      const q = i / 24 * 2 * PI, u = a * Math.cos(q), v = b * Math.sin(q);
      p.push([cx + u * Math.cos(ang) - v * Math.sin(ang), cy + u * Math.sin(ang) + v * Math.cos(ang)]);
    }
    px.poly(p, c);
  };

  // a point some way along a path of straight pieces
  const along = (pts, q) => {
    const n = pts.length - 1, g = Math.min(n - 1, Math.floor(q * n)), h = q * n - g;
    return [mix(pts[g][0], pts[g + 1][0], h), mix(pts[g][1], pts[g + 1][1], h)];
  };

  // ---------- the bee (x, y is the middle of her thorax, d = 1 faces right) ----------
  const bee = (x, y, s, d, o) => {
    o = o || {};
    const P = (u, v) => [x + d * u * s, y + v * s];
    const el = (u, v, a, b, c) => { const q = P(u, v); px.ellipse(q[0], q[1], a * s, b * s, c); };
    const wg = o.wing == null ? 0.3 : o.wing;
    const small = s < 0.8, thick = small ? 1 : 2;

    const wing = (ang, L, W, c, hi) => {
      const side = (k, m) => {
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const a = i / 12;
          const w = W * k * Math.pow(Math.max(0, Math.sin(PI * Math.pow(a, 1.5))), 0.8);
          pts.push(P(-1 - Math.cos(ang) * L * a * m + Math.sin(ang) * w,
                     -5 - Math.sin(ang) * L * a * m - Math.cos(ang) * w));
        }
        return pts;
      };
      px.outlined(() => {
        px.poly(side(1, 1).concat(side(-1, 1).reverse()), c);
        if (hi) {
          px.poly(side(0.7, 0.92).concat(side(0.1, 0.92).reverse()), hi);
          line(P(-1, -5), P(-1 - Math.cos(ang) * L * 0.8, -5 - Math.sin(ang) * L * 0.8), "#a9c3d3", 1);
        }
      });
    };
    wing(wg + 0.22, 21, 4.5, "#a9c3d3", null);
    wing(wg - 0.3, 15, 4, "#cfe4ee", null);
    wing(wg, 22, 5, "#cfe4ee", "#f2fafc");

    // feelers
    const an = o.ant || [[14.5, -7.5], [18.5, -6.5]];
    line(P(12, -2), P(an[0][0], an[0][1]), K, 1);
    line(P(an[0][0], an[0][1]), P(an[1][0], an[1][1]), K, 1);
    // the tongue starts inside the head, so it is plainly joined to the mouth
    if (o.tongue) {
      const root = P(11.5, 5.5);
      px.outlined(() => line(root, o.tongue, "#c4583a", thick));
      if (o.flow) line(root, o.tongue, NEC[1], 1);
    }
    // two jaws, closing on a point
    if (o.jaws) {
      const j = o.jaws;
      px.outlined(() => {
        line(P(10.5, 6), [j[0] - 1 - j[2], j[1]], "#7d563c", 2);
        line(P(13, 5), [j[0] + 3 + j[2], j[1] - 1], "#7d563c", 2);
      });
    }

    const al = 0.2;
    const hgt = p => 8 * Math.pow(Math.max(0, 1 - (p / 12) * (p / 12)), p > 0 ? 0.65 : 0.5);
    const ab = (p, q) => {
      const pp = Math.min(12, p + 1.5 * (1 - q * q)), w = q * hgt(pp);
      return P(-14 - pp * Math.cos(al) + w * Math.sin(al), 4 + pp * Math.sin(al) + w * Math.cos(al));
    };
    const band = (p0, p1, q0, q1, c) => {
      const pts = [];
      for (let i = 0; i <= 6; i++) pts.push(ab(p0 + (p1 - p0) * i / 6, q0));
      for (let i = 1; i <= 6; i++) pts.push(ab(p1, q0 + (q1 - q0) * i / 6));
      for (let i = 1; i <= 6; i++) pts.push(ab(p1 + (p0 - p1) * i / 6, q1));
      for (let i = 1; i < 6; i++) pts.push(ab(p0, q1 + (q0 - q1) * i / 6));
      px.poly(pts, c);
    };

    px.outlined(() => {
      const bands = [[-12, -6, 1], [-6, -3, 0], [-3, 1, 1], [1, 4, 0], [4, 7.5, 1], [7.5, 12, 0]];
      for (const b of bands) {
        band(b[0], b[1], -1, 1, b[2] ? "#e39a2c" : "#3b2a26");
        band(b[0], b[1], -0.78, -0.3, b[2] ? "#f7c95c" : "#5e443a");
        if (b[2]) band(b[0], b[1], 0.5, 1, "#b26a1c");
      }
      // furry thorax
      el(0, 0, 8, 7.2, "#c68a3e");
      el(1 * d, 3.6, 5.4, 2.8, "#94602a");
      el(0, 1, 6.2, 3.6, "#c68a3e");
      el(-1.8 * d, -2.8, 4.4, 2.8, "#e8b866");
      // head
      el(10.5, 2.5, 5, 5.8, "#5a3c2c");
      el(9.6, -0.6, 2.8, 2, "#7d563c");
      el(12.3, 1.6, 2.4, 3.4, K);
      const e = P(12.3, 1.6);
      px.rect(R(e[0] - 1.2 * s), R(e[1] - 2 * s), s >= 1 ? 2 : 1, s >= 1 ? 2 : 1, "#ffffff");
      // all the legs grow from the thorax, drawn over the body so the joints show
      const legs = small ? [
        [[-3.5, 4.2], [-6.5, 9], [-9.5, 15]],
        [[0, 5], [-0.8, 10], [-1.5, 15]],
        [[3.5, 4.2], [5.5, 9], [6, 15]]] : [
        [[-3.5, 4.2], [-5.6, 9.5], [-6.6, 15]],
        [[0, 5], [1, 10], [0, 15]],
        [[3.5, 4.2], [6, 9.5], [6.6, 15]]];
      legs.forEach((g, i) => {
        const st = o.step == null ? 0 : 1.7 * Math.sin(o.step + i * 2.1);
        line(P(g[0][0], g[0][1]), P(g[1][0] + st * 0.5, g[1][1]), "#3b2a26", thick);
        line(P(g[1][0] + st * 0.5, g[1][1]), P(g[2][0] + st, g[2][1]), "#3b2a26", thick);
      });
    });

    // her side cut open: a hole with a pale cut edge, dark inside, the stomach in it
    const open = o.open == null ? 1 : o.open;
    if (o.cut != null && open > 0.12) {
      const f = o.cut, c = P(-14.5, 4);
      const wx = 8.6 * s * open, wy = 5.9 * s * open;
      px.ellipse(c[0], c[1], wx, wy, K);
      if (wy > 2.5) px.ellipse(c[0], c[1], wx - 1, wy - 1, "#f3d6a8");
      if (wy > 3.5) px.ellipse(c[0], c[1], wx - 2, wy - 2, "#6e2a34");
      if (open > 0.7) {
        // the pipe from her mouth
        const pipe = [P(12.5, 7), P(6, 2.2), P(-7.5, 2.6), P(-10, 3.6)];
        for (let i = 0; i < 3; i++) line(pipe[i], pipe[i + 1], K, 4);
        for (let i = 0; i < 3; i++) line(pipe[i], pipe[i + 1], o.flow ? NEC[1] : "#e58a7c", 2);
        const cx = c[0] + 0.8 * s * d, cy = c[1];
        const rx = (2.6 + 3 * f) * s, ry = (1.7 + 1.7 * f) * s;
        px.ellipse(cx, cy, rx, ry, "#e58a7c");
        if (f > 0.05) {
          px.ellipse(cx, cy, rx - 1, ry - 1, NEC[1]);
          px.ellipse(cx - rx * 0.3, cy - ry * 0.3, rx * 0.35, ry * 0.3, NLI[0]);
        }
        if (o.flow) {
          for (let i = 0; i < 4; i++) {
            const p = along(pipe, fract(S * 0.45 + i / 4));
            px.rect(R(p[0]) - 1, R(p[1]) - 1, 2, 2, NLI[0]);
          }
        }
      }
    }
  };

  // ---------- honeycomb ----------
  const hex = (cx, cy, hw, r, c, y0, y1) => {
    const a = Math.max(Math.ceil(cy - r), y0 == null ? -99 : Math.ceil(y0), CL[1]);
    const b = Math.min(Math.floor(cy + r), y1 == null ? 199 : Math.floor(y1), CL[3] - 1);
    for (let y = a; y <= b; y++) {
      const dy = Math.abs(y - cy);
      const h = dy <= r / 2 ? hw : hw * (r - dy) / (r / 2);
      const x0 = Math.max(R(cx - h), CL[0]), x1 = Math.min(R(cx + h), CL[2]);
      if (x1 > x0) px.rect(x0, y, x1 - x0, 1, c);
    }
  };
  const crect = (x, y, w, h, c) => {
    const x0 = Math.max(R(x), CL[0]), x1 = Math.min(R(x) + w, CL[2]);
    const y0 = Math.max(R(y), CL[1]), y1 = Math.min(R(y) + h, CL[3]);
    if (x1 > x0 && y1 > y0) px.rect(x0, y0, x1 - x0, y1 - y0, c);
  };
  // q: l = how full, s = 0 nectar .. 4 honey, lid = wax laid as far as this x,
  // jy = the height at which her jaws are pulling the soft wax out
  const cell = (cx, cy, hw, r, m, q) => {
    const H = hw - m, Q = r * H / hw;
    hex(cx, cy, H + 1, r * (H + 1) / hw, "#8a5520");
    hex(cx, cy, H, Q, "#6b3f17");
    hex(cx, cy, H, Q, "#7d4c1e", cy + Q * 0.2);
    const s = clamp(R(q.s || 0), 0, 4), l = q.l || 0;
    if (l > 0.02) {
      const top = cy + Q - 2 * Q * l;
      hex(cx, cy, H, Q, NEC[s], top);
      hex(cx, cy, H, Q, NSH[s], Math.max(top, cy + Q * 0.55));
      hex(cx, cy, H, Q, NLI[s], top, top + 1);
      const gy = R(Math.max(top + 3, cy - Q * 0.35));
      if (gy < cy + Q * 0.4) crect(cx - H * 0.6, gy, 2, 3, NLI[s]);
    }
    if (q.lid != null) {
      const old = CL;
      for (let y = Math.max(Math.ceil(cy - r), old[1]); y <= Math.min(Math.floor(cy + r), old[3] - 1); y++) {
        const wob = q.jy == null ? 0 : 1.2 * Math.sin(y * 0.9) + 3.5 * Math.max(0, 1 - Math.abs(y - q.jy) / 4);
        const e = clamp(R(q.lid + wob), old[0], old[2]);
        if (e <= cx - H - 1) continue;
        CL = [old[0], y, e, y + 1];
        hex(cx, cy, H + 1, r * (H + 1) / hw, "#b98a3c");
        hex(cx, cy, H, Q, "#f3e2b0");
        hex(cx, cy, H, Q, "#fdf5d8", cy - Q, cy - Q * 0.72);
        hex(cx, cy, H, Q, "#dcc48a", cy + Q * 0.78);
        crect(cx - H * 0.6, cy - Q * 0.28, 4, 1, "#dcc48a");
        crect(cx + H * 0.1, cy - Q * 0.02, 5, 1, "#dcc48a");
        crect(cx - H * 0.7, cy + Q * 0.3, 5, 1, "#dcc48a");
        crect(cx + H * 0.3, cy + Q * 0.52, 3, 1, "#dcc48a");
        if (e < cx + H) {
          CL = [e, y, Math.min(e + 1, old[2]), y + 1];
          hex(cx, cy, H, Q, "#8a5520");
        }
      }
      CL = old;
    }
  };
  const comb = (cells, hw, r, m, fn) => {
    px.outlined(() => {
      for (const c of cells) hex(c[0], c[1], hw, r, "#d9ac50");
      for (const c of cells) hex(c[0], c[1], hw - 1, r * (hw - 1) / hw, "#f0cf80");
    });
    for (const c of cells) cell(c[0], c[1], hw, r, m, fn(c[0], c[1]));
  };
  const wideComb = y0 => {
    const out = [];
    for (let k = 0; y0 + 18 * k - 12 < 61; k++)
      for (let x = (k % 2 ? 6 : -4); x < 122; x += 20) out.push([x, y0 + 18 * k]);
    return out;
  };

  // ---------- flower ----------
  const PINK = ["#b23a78", "#e0559a", "#f58fc0"], FADED = ["#8a4766", "#b56f90", "#d19ab2"];
  const petal = (x, y, a, b, g, c) => {
    blob(x, y, a, b, g, c[0]);
    blob(x - 0.4, y - 0.4, a * 0.83, b * 0.72, g, c[1]);
    blob(x - 0.8, y - 0.8, a * 0.48, b * 0.34, g, c[2]);
  };
  const flower = (cx, cy, r, gy, nectar) => {
    px.outlined(() => {
      line([cx, cy], [cx, gy], "#4f9a48", 2);
      const ly = cy + (gy - cy) * 0.68;
      blob(cx + r * 0.45, ly, r * 0.45, r * 0.18, -0.5, "#4f9a48");
      blob(cx + r * 0.4, ly - 1, r * 0.3, r * 0.08, -0.5, GRASS);
    });
    px.outlined(() => {
      for (let i = 0; i < 8; i++) {
        const a = i * PI / 4 + 0.2;
        petal(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.42, r * 0.28, a, PINK);
      }
    });
    px.outlined(() => {
      px.ellipse(cx, cy, r * 0.3, r * 0.3, "#e39a2c");
      px.ellipse(cx - 0.5, cy - 0.5, r * 0.22, r * 0.22, "#f7c95c");
    });
    if (nectar) {
      px.ellipse(cx, cy, 2, 2, NEC[0]);
      px.set(R(cx) - 1, R(cy) - 1, "#ffffff");
    }
  };

  // ---------- the white wooden hive ----------
  const hive = (cx, y0, hw, rh, th) => {
    const y1 = y0 + rh + 2;
    px.outlined(() => {
      px.rect(cx - hw + 2, y1 + th * 3, 3, 4, "#94602a");
      px.rect(cx + hw - 5, y1 + th * 3, 3, 4, "#94602a");
      for (let i = 0; i < 3; i++) {
        const y = y1 + i * th;
        px.poly([[cx - hw + 1, y], [cx + hw - 1, y], [cx + hw + 1, y + th], [cx - hw - 1, y + th]], "#f2efe4");
        px.poly([[cx + hw - 3, y], [cx + hw - 1, y], [cx + hw + 1, y + th], [cx + hw - 2, y + th]], "#d3cfc4");
        px.rect(cx - hw, y + th - 1, 2 * hw + 1, 1, "#a9a49e");
      }
      px.poly([[cx - hw - 3, y0 + rh], [cx, y0], [cx + hw + 3, y0 + rh]], "#7f93a8");
      px.poly([[cx - hw - 3, y0 + rh], [cx, y0], [cx, y0 + 2], [cx - hw + 3, y0 + rh]], "#a6b7c8");
      px.rect(cx - hw - 3, y0 + rh, 2 * hw + 7, 2, "#64778c");
    });
    return y1 + th * 3;
  };

  // water leaving: little drops that climb out of the cell, lean with the wind and are gone
  const wisp = (x, y, len, lean, ph, c) => {
    const u = ((ph * 0.11 + x * 0.13) % 1 + 1) % 1, dx = R(x + lean * u * u - 2), dy = R(y - 4 - Math.max(0, len - 4) * u);
    if (len < 7) return;
    if (u > 0.86) { px.rect(dx + 2, dy + 2, 1, 1, c); return; }
    px.sprite(["..k..", ".kbk.", "kbbbk", "kwbbk", ".kkk."], dx, dy, { k: "#1f4f86", b: "#3f97de", w: "#dff3ff" });
  };

  const arrow = (x0, y, x1) => {
    x0 = R(x0); x1 = R(x1);
    if (x1 - x0 < 5) return;
    px.line(x0, y, x1, y, AIR, 1);
    px.line(x1, y, x1 - 3, y - 3, AIR, 1);
    px.line(x1, y, x1 - 3, y + 3, AIR, 1);
  };

  const inside = () => {
    px.rect(0, 0, 107, 61, "#7d6673");
    for (let x = 13; x < 107; x += 27) px.rect(x, 0, 1, 61, "#725c69");
  };

  // =====================================================================
  if (scene === 0) {
    // from the flower, by mouth into the comb, and there it dries to gold
    px.rect(0, 0, 107, 61, SKY);
    px.rect(0, 50, 107, 11, SKY2);
    const come = px.ease(0, 0.18), pour = px.ease(0.2, 0.36), dry = px.ease(0.42, 0.8);
    comb([[78, 46], [98, 46], [68, 64], [88, 64], [108, 64]], 10, 12, 3, (cx, cy) => ({
      l: (cx === 78 && cy < 50 ? 0.35 + 0.6 * pour : 0.95) - 0.29 * dry, s: 4 * dry
    }));
    flower(12, 40, 12, 64, true);
    const up = 20 * px.ease(0.42, 0.64);
    if (up > 2) {
      [73, 78, 83, 93, 98, 103].forEach((x, i) => wisp(x, 42, up, 0, S * 3 + (i % 3) * 0.5, AIR));
    }
    const by = 35 + 0.6 * Math.sin(S * 2);
    bee(47 + 5 * come, by, 0.85, 1, {
      wing: 0.24 + 0.12 * Math.sin(S * 11),
      tongue: t > 0.17 && t < 0.42 ? [74, 46] : null,
      flow: t > 0.17 && t < 0.42 ? 1 : 0
    });
    return;
  }

  if (scene === 1) {
    // she climbs (flower and ground drop away), flies on, and comes down by the hive
    const lift = 36 * (px.ease(0.5, 0.63) - px.ease(0.64, 0.84));
    const go = px.ease(0.62, 0.84), fill = px.ease(0.18, 0.48);
    px.rect(0, 0, 107, 61, SKY);
    const kx = R(118 - 96 * px.ease(0.5, 0.84));
    px.ellipse(kx, 12, 12, 4, SKY2);
    px.ellipse(kx + 8, 9, 8, 5, SKY2);
    px.ellipse(30 - 14 * go, 62 + lift, 60, 13, "#a9d69a");
    px.ellipse(110 - 14 * go, 63 + lift, 50, 12, "#a9d69a");
    px.rect(0, R(56 + lift), 107, 41, GRASS);
    const hx = R(130 - 40 * go);
    if (hx < 124) {
      const b = hive(hx, R(14 + lift), 12, 8, 10);
      px.rect(hx - 5, b - 5, 11, 3, K);
      const small = ["..ww..", ".kwwk.", "kykyky", ".kyky."];
      const sc = { w: "#f2fafc", k: K, y: "#f7c95c" };
      px.sprite(small, hx - 5, b - 13 + R(Math.sin(S * 2)), sc);
      px.sprite(small, hx + 3, b - 21 + R(Math.sin(S * 2 + 2)), sc, true);
    }
    if (t < 0.64) flower(80, R(43 + lift), 13, 64 + lift, t < 0.46);
    // still in the air when she reaches the hive, over her own shadow
    if (lift < 12 && t > 0.7) px.ellipse(40, 58 + lift, 17, 1.6, "#5c9f52");
    bee(42, 33 - 5 * px.ease(0.5, 0.63) + (0.3 + 0.7 * px.ease(0.5, 0.6)) * Math.sin(S * 3), 1.5, 1, {
      wing: 0.28 + (0.05 + 0.09 * px.ease(0.46, 0.56)) * Math.sin(S * 11),
      cut: fill,
      open: px.ease(0.03, 0.17),
      flow: t > 0.15 && t < 0.49 ? 1 : 0,
      tongue: t < 0.5 ? [79, 43] : null
    });
    return;
  }

  if (scene === 2) {
    // one drop of nectar held between two mouths, so close that the sugar in it shows
    inside();
    comb(wideComb(66), 10, 12, 3, () => ({ l: 0 }));
    const r = 4 + 9 * px.ease(0.02, 0.24), cx = 54, cy = 41;
    px.outlined(() => px.ellipse(cx, cy, r, r, NEC[2]));
    px.ellipse(cx, cy, r - 1, r - 1, NEC[1]);
    px.ellipse(cx - r * 0.08, cy - r * 0.08, r * 0.8, r * 0.8, NEC[0]);

    const nod = 0.5 * Math.sin(S * 2);
    const w = 0.28 + 0.03 * Math.sin(S * 2);
    bee(21, 35 + nod, 1.15, 1, { wing: w, tongue: [cx - r + 4, 44] });
    bee(87, 35 - nod, 1.15, -1, { wing: w, tongue: [cx + r - 4, 44] });
    // nectar goes out of one mouth and into the other
    if (t < 0.42) {
      const q = fract(S * 0.7);
      px.rect(R(mix(38, cx - r + 4, q)), 43, 2, 2, NLI[0]);
      px.rect(R(mix(cx + r - 5, 69, q)), 43, 2, 2, NLI[0]);
    }

    // sugar: two lumps stuck together, which come apart
    const f = px.ease(0.2, 0.36), off = R(3 * px.ease(0.64, 0.8));
    const cw = R(5 * f), ch = R(6 * f);
    const cube = (x, y) => {
      px.rect(x, y, cw, ch, "#dfe7f0");
      px.rect(x, y, cw, Math.min(2, ch), "#ffffff");
      if (cw > 3) {
        px.rect(x + cw - 1, y + 1, 1, ch - 1, "#b4c3d6");
        px.rect(x, y + ch - 1, cw, 1, "#b4c3d6");
        px.set(x + 1, y + 3, "#ffffff");
      }
    };
    if (cw >= 2) {
      for (const yc of [37, 46]) {
        const y = R(yc - ch / 2);
        if (off === 0) px.outlined(() => { cube(54 - cw, y); cube(54, y); });
        else {
          px.outlined(() => cube(54 - cw - off, y));
          px.outlined(() => cube(54 + off, y));
        }
      }
    }

    // bee spit: out of each mouth, along the tongue, into the join of each lump
    const spit = p => px.outlined(() => {
      px.rect(R(p[0]) - 1, R(p[1]) - 1, 2, 2, "#2fae98");
      px.set(R(p[0]) - 1, R(p[1]) - 1, "#b8f5e4");
    });
    if (t > 0.42) {
      const q = px.ease(0.42, 0.64);
      spit(along([[37, 44], [42, 42], [47, 32], [54, 31], [54, 37]], q));
      spit(along([[71, 44], [66, 42], [61, 50], [54, 51], [54, 46]], q));
      const m = fract(S * 0.4);
      if (t > 0.5) {
        spit([mix(38, 43, m), 44]);
        spit([mix(71, 66, m), 44]);
      }
    }

    if (t > 0.34) {
      px.line(40, 13, 48, 32, K, 1);
      px.label("sugar", 36, 9);
    }
    if (t > 0.62) {
      px.line(67, 13, 56, 33, K, 1);
      px.label("bee spit", 73, 9);
    }
    return;
  }

  if (scene === 3) {
    // she walks along laying a thin layer from her mouth, then stops and fans it dry
    inside();
    const walk = px.ease(0, 0.3), dry = px.ease(0.5, 0.84);
    const s = 1.15, bx = 70 - 42 * walk, mouth = bx - 14 * s;
    comb(wideComb(50), 10, 12, 3, cx => ({
      l: 0.42 * clamp((cx + 7 - mouth) / 11, 0, 1) - 0.16 * dry, s: 4 * dry
    }));
    const reach = px.ease(0.36, 0.52), sl = 1.5 * Math.sin(S * 2.4);
    if (reach > 0) {
      arrow(61, 7, 61 + (36 + sl) * reach);
      arrow(61, 15, 61 + (36 + sl) * reach);
    }
    const g = px.ease(0.5, 0.72);
    if (g > 0.08) {
      [69, 74, 79].forEach((x, i) => wisp(x, 52, 28 * g, 4, S * 3 + i * 0.5, "#a9dcf7"));
      [91, 96, 101].forEach((x, i) => wisp(x, 52, 18 * g, 2, S * 3 + i * 0.5, "#a9dcf7"));
    }
    const fan = px.ease(0.28, 0.36);
    bee(bx, 27, s, -1, {
      wing: 0.08 + 0.18 * fan + 0.16 * fan * Math.sin(S * 11),
      step: t < 0.3 ? S * 9 : null,
      tongue: t < 0.31 ? [mouth - 2, 46] : null,
      flow: t < 0.31 ? 1 : 0
    });
    if (t > 0.6) px.label("water", 95, 25);
    return;
  }

  if (scene === 4) {
    // her jaws draw a skin of soft wax across the full cells
    inside();
    const walk = px.ease(0.1, 0.83);
    const bx = 14 + 38 * walk, edge = bx + 17, busy = t < 0.84;
    const cells = [[-14, 44], [10, 44], [34, 44], [58, 44], [82, 44], [106, 44],
      [-2, 65], [22, 65], [46, 65], [70, 65], [94, 65], [118, 65]];
    comb(cells, 12, 14, 3, (cx, cy) => ({ l: 1, s: 4, lid: cy < 50 ? edge : null, jy: 38 }));
    const nod = (busy ? 0.6 : 0.3) * Math.sin(S * 5);
    bee(bx, 23 + nod, 1.2, 1, {
      wing: 0.24 + 0.02 * Math.sin(S * 2),
      step: busy && t > 0.1 ? S * 4 : null,
      jaws: [edge, 36 + nod, busy ? 0.7 + 0.7 * Math.sin(S * 5) : 0]
    });
    if (t > 0.74) {
      px.line(10, 16, 10, 37, K, 1);
      px.label("wax", 10, 12);
    }
    return;
  }

  // scene 5: winter outside, summer's honey inside
  const cold = px.ease(0.05, 0.4), snow = px.ease(0.3, 0.68), eat = px.ease(0.08, 0.82);
  px.rect(0, 0, 107, 61, [SKY, "#84b9d4", "#95b7cb", "#a5b5c6"][clamp(R(cold * 3), 0, 3)]);
  px.rect(0, 57, 107, 4, GRASS);

  // the same flower on the same thin stem: it nods over and lets its petals go
  const w = px.ease(0.1, 0.52), age = clamp(R(w * 2), 0, 2);
  const stem = ["#4f9a48", "#76923f", "#8f8a3a"][age];
  const hx = 13 + 8 * w, hy = 28 + 6 * w;
  px.outlined(() => {
    let last = [13, 59];
    for (let i = 1; i <= 14; i++) {
      const q = i / 14, p = 1 - q;
      const now = [
        p * p * p * 13 + 3 * p * p * q * 13 + 3 * p * q * q * 13 + q * q * q * hx,
        p * p * p * 59 + 3 * p * p * q * (44 - 4 * w) + 3 * p * q * q * (32 - 16 * w) + q * q * q * hy];
      line(last, now, stem, 2);
      last = now;
    }
    blob(17.5, 47 + 1.5 * w, 4.5 - 0.5 * w, 1.9 - 0.5 * w, -0.5 + 1.1 * w, stem);
    if (age === 0) blob(17.1, 46.2, 3, 0.9, -0.5 + 1.1 * w, GRASS);
  });
  const falling = [4, 0, 5, 7, 6], land = [3, 22, 9, 27, 17];
  const at = i => i * PI / 4 + 0.2;
  const gone = k => clamp((t - 0.05 - 0.07 * k) / 0.16, 0, 1);
  px.outlined(() => {
    for (let k = 0; k < 5; k++) {
      if (gone(k) > 0) continue;
      const a = at(falling[k]);
      petal(hx + Math.cos(a) * 6.2, hy + Math.sin(a) * 6.2, 4.2, 2.8, a, PINK);
    }
    for (let i = 1; i <= 3; i++) {
      const a = mix(at(i), PI / 2 + (i - 2) * 0.7, w), q = 6.2 - 0.9 * w;
      petal(hx + Math.cos(a) * q, hy + Math.sin(a) * q, 4.2 - 0.8 * w, 2.8 - 1.4 * w, a, age === 2 ? FADED : PINK);
    }
  });
  px.outlined(() => {
    px.ellipse(hx, hy, 3.3, 3.3, ["#e39a2c", "#b07a2c", "#7d563c"][age]);
    px.ellipse(hx - 0.5, hy - 0.5, 2.2, 2.2, ["#f7c95c", "#d9a24a", "#a87a4a"][age]);
  });
  for (let k = 0; k < 5; k++) {
    const f = gone(k);
    if (f <= 0) continue;
    const a = at(falling[k]);
    const x0 = hx + Math.cos(a) * 6.2, y0 = hy + Math.sin(a) * 6.2;
    const x = mix(x0, land[k], f) + 2 * Math.sin(f * PI * 2);
    const y = mix(y0, 56, f * f);
    const flat = PI * Math.round(a / PI) + (k % 2 ? 0.35 : -0.35);
    px.outlined(() => petal(x, y, 3.6, mix(2.6, 2.2, f), mix(a, flat, f), PINK));
  }

  // snow lies round the fallen petals, which still show pink
  const sh = R(3 * snow);
  if (sh > 0) {
    px.rect(0, 60 - sh, 107, 1 + sh, "#f2fafc");
    px.rect(0, 60, 107, 1, "#cfe4ee");
  }
  if (snow > 0.1) {
    for (let i = 0; i < 12; i++) {
      const fy = fract(S * 0.09 + i * 0.381) * 54;
      const fx = 2 + (i * 7) % 24 + 1.5 * Math.sin(S * 0.8 + i);
      px.rect(R(fx), R(fy), i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#f2fafc");
    }
  }

  hive(67, 5, 35, 8, 13);
  const rs = R(4 * snow);
  if (rs > 0) {
    px.outlined(() => {
      px.poly([[29, 13], [67, 5], [105, 13], [105, 13 - rs * 0.7], [67, 5 - rs], [29, 13 - rs * 0.7]], "#f2fafc");
    });
  }
  // the front cut away: dark inside, one row of big cells, two bees at the open one
  px.rect(35, 18, 65, 35, K);
  px.rect(36, 19, 63, 33, "#5d4a57");
  CL = [36, 19, 99, 52];
  const level = 1 - 0.6 * eat;
  comb([[45, 42], [67, 42], [89, 42], [34, 60], [56, 60], [78, 60], [100, 60]], 11, 12, 3, (cx, cy) => {
    if (cy > 50) return { l: 1, s: 4 };
    if (cx === 67) return { l: level, s: 4 };
    return { l: 1, s: 4, lid: 999 };
  });
  CL = [0, 0, 107, 61];
  const top = 42 + 8.73 - 17.45 * level;
  const tip = i => Math.max(39, top + 3) + 0.7 * Math.sin(S * 2.2 + i * 1.7);
  const up = [[13.5, -7], [16.5, -8.5]];
  bee(54, 31, 0.66, 1, { wing: 0.06, ant: up, tongue: [64, tip(0)] });
  bee(80, 31, 0.66, -1, { wing: 0.06, ant: up, tongue: [70, tip(1)] });
}
