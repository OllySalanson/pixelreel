// "Can a butterfly cause a tornado?": each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run drawn-reels.
export const title = "THE BUTTERFLY";

export function draw(scene, t, px) {
  const K = "#1a1a24", SKY = "#a9d3e6";
  const s = px.seconds;
  const TAU = Math.PI * 2;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const frac = v => v - Math.floor(v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const R = Math.round;
  const mix = (a, b, k) => {
    let out = "#";
    for (let i = 1; i < 7; i += 2) {
      const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16);
      out += R(lerp(p, q, k)).toString(16).padStart(2, "0");
    }
    return out;
  };

  // ---------- things that come back from scene to scene ----------
  const CURL = [
    "......www.",
    ".....w...w",
    ".....ww..w",
    ".........w",
    "wwwwwwwww."
  ];
  const curl = (x, y, c, flip) => px.sprite(CURL, R(x), R(y), { w: c }, !!flip);

  function butterfly(cx, cy, z, open) {
    const at = (d, x, y) => [cx + d * x * z * open, cy + y * z];
    const P = (d, pts) => pts.map(p => at(d, p[0], p[1]));
    const edge = "#26202c", or = "#f08a24", hi = "#ffb347", lo = "#c9601a";
    px.outlined(() => {
      for (const d of [-1, 1]) {
        px.poly(P(d, [[1, 0], [12, 0], [17, 3], [18, 8], [15, 13], [10, 15], [6, 12], [2, 6]]), edge);
        px.poly(P(d, [[2, 1], [11, 1], [14, 4], [14, 8], [12, 11], [9, 11], [6, 8], [3, 4]]), lo);
        px.poly(P(d, [[2, 1], [11, 1], [13, 4], [12, 7], [9, 8], [6, 6], [3, 3]]), or);
        px.poly(P(d, [[1, -5], [5, -12], [13, -18], [20, -19], [23, -16], [22, -10], [18, -4], [13, 0], [1, 1]]), edge);
        px.poly(P(d, [[2, -4], [6, -10], [12, -14], [16, -14], [17, -10], [15, -5], [11, -2], [2, 0]]), or);
        px.poly(P(d, [[4, -6], [7, -10], [12, -13], [15, -13], [13, -10], [6, -5]]), hi);
      }
    });
    for (const d of [-1, 1]) {
      const vein = (a, b, c, e) => {
        const p = at(d, a, b), q = at(d, c, e);
        px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), edge);
      };
      vein(3, -3, 15, -8);
      vein(3, 2, 12, 8);
      if (z > 0.8) { vein(4, -5, 13, -13); vein(6, 1, 13, 3); }
      const big = z > 0.8 ? 2 : 1, wide = open < 0.6 ? 1 : big;
      for (const q of [[15, -16.3], [19.5, -16.5], [20.3, -12.5], [18.6, -7.8], [15.8, -3.4], [16, 5], [15.8, 9], [12.8, 12.7], [9.2, 12.8]]) {
        const p = at(d, q[0], q[1]);
        px.rect(R(p[0] - wide / 2), R(p[1] - big / 2), wide, big, "#ffffff");
      }
    }
    for (const d of [-1, 1]) {
      const x1 = R(cx + d * 4 * z), y1 = R(cy - 15.5 * z);
      px.line(cx, R(cy - 8 * z), x1, y1, K);
      px.set(x1 + d, y1, K);
    }
    px.outlined(() => {
      px.ellipse(cx, cy + 4 * z, 1.2 * z, 5 * z, "#5a4032");
      px.ellipse(cx, cy - 3 * z, 1.7 * z, 3.4 * z, "#5a4032");
      px.ellipse(cx, cy - 8 * z, 1.5 * z, 1.5 * z, "#5a4032");
    });
    px.line(cx, R(cy - 5 * z), cx, R(cy - 1 * z), "#93705a");
  }

  function daisy(cx, cy, z) {
    px.outlined(() => px.rect(cx - 1, cy, 3, 62 - cy, "#4c8f3f"));
    px.outlined(() => {
      for (let i = 0; i < 12; i++) {
        const a = (i + 0.5) / 12 * TAU - Math.PI / 2;
        const o = i % 2 ? i : 11 - i;
        const b = (o + 0.5) / 12 * TAU - Math.PI / 2;
        const ca = Math.cos(b || a), sa = Math.sin(b || a);
        const x = cx + ca * 11 * z, y = cy + sa * 4.2 * z;
        const rx = (2.6 + 2.6 * Math.abs(ca)) * z, ry = (1.7 + 1.2 * Math.abs(sa)) * z;
        px.ellipse(x, y, rx, ry, "#c3cbe0");
        px.ellipse(x - 0.4, y - 0.5, Math.max(0.8, rx - 0.9), Math.max(0.7, ry - 0.7), "#ffffff");
      }
      px.ellipse(cx, cy, 6 * z, 3 * z, "#d98f16");
      px.ellipse(cx - 0.6, cy - 0.6, 4.8 * z, 2 * z, "#ffd34d");
    });
  }

  function cloud(cx, cy, zx, zy, c) {
    const lobes = [[-12, 1, 7, 5], [-4, -3, 8, 6], [6, -2, 8, 6.5], [13, 2, 6, 4.5]];
    px.outlined(() => {
      for (const l of lobes) px.ellipse(cx + l[0] * zx, cy + l[1] * zy, l[2] * zx, l[3] * zy, c[2]);
      px.rect(R(cx - 13 * zx), R(cy + 1 * zy), R(27 * zx), R(5 * zy), c[2]);
      for (const l of lobes) px.ellipse(cx + (l[0] - 0.5) * zx, cy + (l[1] - 1) * zy, (l[2] - 1) * zx, (l[3] - 1) * zy, c[1]);
      px.ellipse(cx - 6 * zx, cy - 5.5 * zy, 4 * zx, 2 * zy, c[0]);
      px.ellipse(cx + 4 * zx, cy - 5.3 * zy, 4 * zx, 1.8 * zy, c[0]);
      px.ellipse(cx - 14 * zx, cy - 1 * zy, 2.6 * zx, 1.5 * zy, c[0]);
    });
  }
  const STORM = ["#8d97a8", "#667084", "#4a5266"];

  function tornado(cx, top, bot, full, wt, wb) {
    const bend = (k) => (Math.sin(k * 5.2 - 0.4) * 3.4 + Math.sin(k * 4 - s * 1.3) * 1.2) * Math.min(1, k * 2.5);
    top = R(top); bot = R(bot);
    if (bot - top < 2) return;
    const tones = ["#b4bac6", "#949cac", "#747c8e", "#585f72"];
    px.outlined(() => {
      for (let y = top; y <= bot; y++) {
        const k = cl((y - top) / (full - top));
        let hw = wb + (wt - wb) * (0.62 * Math.pow(1 - k, 3) + 0.38 * (1 - k));
        if (bot < full) hw *= Math.min(1, (bot - y + 2) / 6);
        const xc = cx + bend(k);
        for (let x = R(xc - hw); x <= R(xc + hw); x++) {
          const u = cl((x - xc) / (hw + 0.5), -1, 1);
          const a = Math.asin(u) / Math.PI;
          let i = u < -0.35 ? 0 : u < 0.35 ? 1 : 2;
          if (frac(a + y * 0.13 - s * 0.45) < 0.32) i++;
          px.set(x, y, tones[i]);
        }
      }
    });
    // leaves and bits of straw, round and round its foot
    if (bot >= full - 1) for (let i = 0; i < 11; i++) {
      const a = s * 2.4 + i * 2.399, up = (i * 7) % 11;
      const x = cx + bend(1) + Math.cos(a) * (6 + up * 0.5), y = full - 1 - up * 0.9 + Math.sin(a) * 1.2;
      if (Math.sin(a) < 0 && Math.abs(Math.cos(a)) < 0.35) continue;
      px.rect(R(x), R(y), i % 3 ? 1 : 2, 1, ["#6e4a2c", "#3f7a36", "#f2e2b0"][i % 3]);
    }
  }

  function sun(cx, cy, r) {
    if (r < 1) return;
    const len = r * 0.55 + 0.4 * Math.sin(s * 1.5);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      const c = Math.cos(a), d = Math.sin(a);
      px.line(R(cx + c * (r + 2)), R(cy + d * (r + 2)), R(cx + c * (r + 2 + len)), R(cy + d * (r + 2 + len)), "#f2a413", r > 3.5 ? 2 : 1);
    }
    px.outlined(() => {
      px.ellipse(cx, cy, r, r, "#f7b81e");
      px.ellipse(cx - r * 0.2, cy - r * 0.2, r * 0.7, r * 0.7, "#ffe066");
    });
  }

  function field(x, w, h) {
    px.rect(x, h, w, 61 - h, "#74ab54");
    px.rect(x, h, w, 1, "#5d9455");
    px.rect(x, h + 1, w, 4, "#b9cc74");
    px.rect(x, h + 5, w, 4, "#8fbf62");
  }

  function ball(x, y, r, c, rot) {
    px.outlined(() => {
      px.ellipse(x, y, r, r, c[2]);
      px.ellipse(x - 0.5, y - 0.5, r - 0.7, r - 0.7, c[1]);
    });
    if (r > 3) px.rect(R(x + Math.cos(rot) * 2.2 - 0.5), R(y + Math.sin(rot) * 2.2 - 0.5), 2, 2, "#ffe9c9");
    px.set(R(x - r * 0.45), R(y - r * 0.45), c[0]);
    if (r > 3) px.set(R(x - r * 0.45) + 1, R(y - r * 0.45), c[0]);
  }
  const RED = ["#ffb0a8", "#e23b3f", "#a82338"], BLUE = ["#b5dcff", "#2f78dc", "#1f4c9c"];

  // dots evenly spaced along a path fn(u) from a to b
  function trail(fn, a, b, step, gap, c) {
    let last = null, d = gap;
    for (let u = a; u <= b; u += step) {
      const p = fn(u);
      if (last) d += Math.hypot(p[0] - last[0], p[1] - last[1]);
      if (d >= gap) { px.rect(R(p[0] - 0.5), R(p[1] - 0.5), 2, 2, c); d = 0; }
      last = p;
    }
  }

  function rain(x0, x1, y0, y1, c) {
    let i = 0;
    for (let x = x0; x <= x1; x += 4, i++) {
      const y = y0 + frac(s * 0.9 + i * 0.37) * (y1 - y0);
      for (let j = 0; j < 3; j++) if (y + j <= y1) px.set(R(x - j * 0.5), R(y + j), c);
    }
  }

  // ---------- scene 0 ----------
  function s0() {
    px.rect(0, 0, 107, 61, SKY);
    field(0, 107, 46);
    tornado(86, 30, 51, 51, 15, 0.8);
    cloud(86, 27, 1.02, 0.9, STORM);
    const ys = [24, 32, 40];
    for (let i = 0; i < 3; i++) {
      const p = frac(s / 4.5 + i / 3);
      if (p > 0.93) continue;
      curl(49 + p * 5, ys[i], p < 0.4 ? "#ffffff" : p < 0.7 ? "#d8edf5" : "#c0e0ed");
    }
    daisy(27, 52, 1.1);
    butterfly(27, 37, 0.95, 0.7 + 0.3 * Math.cos((s - 10) * TAU / 2.5));
  }

  // ---------- scene 1 ----------
  function s1() {
    const ax = 53, ay = 15, ex = 29, ey = 33, L = Math.hypot(ex, ey);
    const ux = ex / L, uy = ey / L, off = 5.5, tilt = Math.atan2(uy, ux);
    // path to the right; the left one is its mirror
    const path = u => {
      if (u < 0.15) {
        const a = tilt * Math.pow(u / 0.15, 1.5);
        return [ax + off * Math.sin(a), ay - off * Math.cos(a)];
      }
      if (u < 0.74) {
        const d = L * Math.pow((u - 0.15) / 0.59, 1.4);
        return [ax + uy * off + ux * d, ay - ux * off + uy * d];
      }
      const v = cl((u - 0.74) / 0.26);
      const x0 = ax + uy * off + ex, y0 = ay - ux * off + ey;
      return [lerp(x0, 95, v), lerp(y0, 52, 0.6 * v + 0.4 * v * v)];
    };
    const mirror = u => { const p = path(u); return [106 - p[0], p[1]]; };
    const uA = cl((t - 0.27) / 0.17), uB = cl((t - 0.585) / 0.165);

    px.rect(0, 0, 107, 61, SKY);
    px.rect(0, 47, 107, 14, "#8fbf62");
    px.rect(0, 53, 107, 8, "#74ab54");

    // the house, end on
    px.outlined(() => {
      px.poly([[31, 47], [53, 20], [75, 47], [75, 55], [31, 55]], "#ecdcb4");
      px.rect(31, 46, 45, 9, "#ecdcb4");
      px.rect(72, 46, 4, 9, "#d3bd8c");
    });
    for (const b of [[44, 36], [40, 40], [61, 34], [64, 39], [46, 41], [58, 41], [34, 51], [69, 51], [46, 32]])
      px.rect(b[0], b[1], 3, 1, "#d3bd8c");
    px.outlined(() => {
      px.poly([[53, 15], [53, 22], [30, 48], [24, 48]], "#7f8ba3");
      px.poly([[53, 15], [82, 48], [76, 48], [53, 22]], "#5d6780");
    });
    for (let i = 1; i < 8; i++) {
      const d = i / 8, x = ex * d, y = ay + ey * d;
      px.line(R(ax - x + 1), R(y + 1), R(ax - x + 3), R(y + 3), "#5d6780");
      px.line(R(ax + x - 1), R(y + 1), R(ax + x - 3), R(y + 3), "#434b62");
    }
    const win = (x, y, w, h) => {
      px.outlined(() => px.rect(x, y, w, h, "#ffffff"));
      px.rect(x + 1, y + 1, w - 2, h - 2, "#5b9cc4");
      px.rect(x + 1, y + 1, 2, 2, "#c6e6f2");
      px.rect(x + (w >> 1), y, 1, h, "#ffffff");
      px.rect(x, y + (h >> 1), w, 1, "#ffffff");
    };
    win(49, 29, 9, 9);
    win(39, 44, 7, 7);
    win(61, 44, 7, 7);
    px.outlined(() => px.rect(50, 43, 7, 12, "#2f7a5c"));
    px.rect(51, 44, 5, 4, "#46997a");
    px.set(55, 50, "#ffd34d");

    // pond
    px.outlined(() => {
      px.ellipse(95, 55.5, 10.5, 4.3, "#2f7fb8");
      px.ellipse(95, 55, 9, 3.2, "#4a9fd2");
    });
    const w = R(Math.sin(s * 1.2));
    px.rect(88 + w, 57, 4, 1, "#a5dcf2");
    px.rect(98 - w, 53, 4, 1, "#a5dcf2");

    // flower bed
    px.outlined(() => {
      px.ellipse(11, 56, 10, 3.6, "#6d4830");
      px.ellipse(10, 55, 8, 2.2, "#8a5f3f");
    });
    const bloom = (x, y, base, c) => {
      const sway = R(0.7 * Math.sin(s * 1.1 + x));
      px.line(x, base, x + sway, y + 2, "#2f7a3c");
      px.set(x + 1, base - 2, "#2f7a3c");
      px.outlined(() => px.sprite([".p.p.", "ppppp", ".pyp.", "ppppp", ".p.p."], x - 2 + sway, y - 2, { p: c, y: "#ffd34d" }));
    };
    bloom(4, 47, 55, "#c06ad0");
    bloom(18, 47, 55, "#c06ad0");
    bloom(11, 44, 54, "#ffffff");

    // the ways they went
    trail(path, 0.1, uA * 0.95, 0.004, 4.5, "#e23b3f");
    trail(mirror, 0.1, uB * 0.95, 0.004, 4.5, "#e23b3f");

    // the breaths
    const puff = (p, flip) => {
      if (p <= 0 || p >= 1) return;
      const c = p > 0.85 ? "#d8edf5" : "#ffffff";
      const x = 20 + p * 16;
      curl(flip ? 97 - x : x, 3, c, flip);
      curl(flip ? 102 - x : x - 5, 10, c, flip);
    };
    puff((t - 0.18) / 0.13, false);
    puff((t - 0.5) / 0.12, true);

    // ball one, into the pond
    const a = path(uA);
    if (uA >= 1) {
      const bob = 0.6 * Math.sin(s * 1.6);
      ball(95, 52 + bob, 4, RED, 0.8);
      px.rect(89, 55, 13, 3, "#4a9fd2");
      px.rect(90, 55, 11, 1, "#a5dcf2");
    } else ball(a[0], a[1], 4, RED, uA * uA * 14 - 1);
    const sp = (t - 0.435) / 0.09;
    if (sp > 0 && sp < 1) {
      for (let i = 0; i < 7; i++) {
        const vx = (i - 3) * 3.6, h = 13 - Math.abs(i - 3) * 2.2;
        px.rect(R(95 + vx * sp), R(52 - h * 4 * sp * (1 - sp)), 2, 2, i % 2 ? "#ffffff" : "#4a9fd2");
      }
    }
    // ball two, put on the peak, into the flowers
    if (t > 0.45) {
      const drop = px.ease(0.45, 0.5);
      const b = mirror(uB);
      ball(b[0], uB > 0 ? b[1] : lerp(-7, ay - off, drop), 4, RED, -uB * uB * 14 - 1);
    }
    bloom(5, 54, 59, "#ff9ac0");
    bloom(17, 54, 59, "#ffd9f0");
  }

  // ---------- the rooftop in the sky: one puff of warm air, two ways to go ----------
  function sky() {
    const WHITE = ["#ffffff", "#eef4f8", "#c3d2de"];
    const tone = (a, b, k) => a.map((c, i) => mix(c, b[i], k));
    const dark = R(px.ease(0.76, 0.9) * 2) / 2;
    px.rect(0, 0, 107, 61, SKY);
    if (dark) for (let i = 0; i < 4; i++) px.rect(54 + i * 4, 0, 53 - i * 4, 47, mix(SKY, "#8b98a8", dark * (i + 1) / 4));
    sun(14, 10, 5);
    field(0, 107, 47);
    const patch = (x0, warm) => {
      px.poly([[x0 - 9, 49], [x0 + 9, 49], [x0 + 15, 61], [x0 - 15, 61]], "#8a5f3f");
      for (let i = 0; i < 5; i++) px.line(x0 - 7 + i * 4, 49, x0 - 12 + i * 6, 60, "#a8774e", 1);
      for (let i = 0; i < 4 + warm * 2; i++) {
        const q = frac(s * 0.28 + i * 0.4), x = x0 - 8 + i * (warm ? 3 : 4.5), y = 47 - (10 + 2 * warm) * q;
        if (q < 0.85) for (let n = 0; n < 5; n++) px.set(R(x + 1.1 * Math.sin(n * 1.4 + s * 2 + i)), R(y + n), q > 0.55 ? "#cfdcd6" : "#f3c98a");
      }
    };
    patch(27, 0); patch(76, 1);
    // a thermometer each: there is hardly anything in it
    const glass = (x, up) => {
      const y = 26, h = 23, on = px.ease(0.02, 0.12);
      px.outlined(() => { px.rect(x - 1, y, 4, h, "#ffffff"); px.ellipse(x + 0.5, y + h + 2, 3.6, 3.6, "#ffffff"); });
      px.ellipse(x + 0.5, y + h + 2, 2.6, 2.6, "#d8372f");
      const top = R((13 + up) * on);
      px.rect(x, y + h - top, 2, top + 1, "#d8372f");
      for (let i = 0; i < 5; i++) px.rect(x + 2, y + 3 + i * 4, 1, 1, "#8d97a8");
    };
    glass(5, 0); glass(99, 3);
    const rise = cl((t - 0.14) / 0.24);
    // this one runs out
    const out = cl((t - 0.44) / 0.14);
    if (rise > 0 && out < 1) {
      const y = lerp(46, 24, rise) + 2 * out, z = lerp(0.12, 0.46, rise);
      if (out < 0.35) cloud(27, y, z * (1 - 0.6 * out), z * (1 - 0.6 * out), WHITE);
      else for (const [a, b, w] of [[-7, 1, 4], [-1, -2, 5], [6, 1, 4], [1, 3, 3]]) px.rect(R(27 + a * (0.8 + out * 0.5)), R(y + b), Math.max(1, R(w * (1.5 - 1.2 * out))), out < 0.7 ? 2 : 1, "#eef4f8");
    }
    // and this one keeps on going
    const more = cl((t - 0.62) / 0.28);
    if (rise > 0) {
      const y = lerp(46, 24, rise) - 8 * more, z = lerp(0.12, 0.46, rise) + 0.6 * more;
      if (more >= 0.95) {
        rain(63, 92, y + 8, 47, "#2f5fae");
        const f = frac(s * 0.35);
        if (f < 0.12 || (f > 0.18 && f < 0.28)) px.outlined(() => px.poly([[76, 24], [81, 24], [78, 31], [82, 31], [73, 44], [76, 34], [72, 34]], "#ffd34d"));
      }
      cloud(77, y, z, z, tone(WHITE, STORM, R(px.ease(0.72, 0.9) * 3) / 3));
    }
  }

  // ---------- scene 2 ----------
  function s2() {
    px.rect(0, 0, 107, 61, "#ecdab2");
    for (let x = 14; x < 107; x += 20) px.rect(x, 0, 10, 61, "#e6d2a6");
    px.rect(0, 0, 3, 61, "#8a5a34");
    px.rect(104, 0, 3, 61, "#8a5a34");
    px.rect(0, 59, 107, 2, "#8a5a34");
    px.rect(3, 0, 1, 59, "#c9ab74");
    px.rect(3, 58, 101, 1, "#c9ab74");

    const T = [0.26, 0.34, 0.44, 0.54, 0.59, 0.64, 0.69, 0.735, 0.78, 0.82, 0.855];
    const Y = [3, 7, 13, 19, 25, 31, 37, 43, 49, 56, 56];
    const XR = [54, 54, 58, 51, 41, 35, 41, 31, 21, 12, 6];
    const XB = [58, 58, 62, 55, 65, 75, 81, 75, 85, 95, 100];
    const pos = (X, q) => {
      if (q <= T[0]) return [X[0], Y[0]];
      for (let i = 0; i < 10; i++) {
        if (q < T[i + 1]) {
          const v = (q - T[i]) / (T[i + 1] - T[i]);
          if (i === 0) return [X[0], lerp(Y[0], Y[1], v * v)];
          if (i === 9) return [lerp(X[9], X[10], 1 - (1 - v) * (1 - v)), 56];
          return [lerp(X[i], X[i + 1], v), lerp(Y[i], Y[i + 1], v) - 3.5 * 4 * v * (1 - v)];
        }
      }
      return [X[10], 56];
    };
    // while they are together the two trails run as one line
    const near = q => 1 - cl((q - 0.54) / 0.03);
    if (t > T[0]) {
      trail(q => { const p = pos(XB, q); return [p[0] - near(q), p[1]]; }, T[0], t, 0.0015, 3.6, "#2f78dc");
      trail(q => { const p = pos(XR, q); return [p[0] + near(q), p[1]]; }, T[0], t, 0.0015, 3.6, "#e23b3f");
    }

    for (let r = 0; r < 8; r++) {
      const y = 11 + r * 6;
      for (let x = r % 2 ? 23 : 13; x < 100; x += 20) {
        px.outlined(() => px.ellipse(x, y, 1.5, 1.5, "#7d8798"));
        px.set(x - 1, y - 1, "#d5dce6");
        px.set(x, y - 1, "#d5dce6");
      }
    }
    // the little shelf that slides away and lets them go
    const slide = px.ease(0.22, 0.265);
    const w = R(17 * (1 - slide));
    if (w > 0) px.rect(65 - w, 7, w, 1, K);
    px.outlined(() => { px.rect(47, 1, 2, 6, "#8a5a34"); px.rect(64, 1, 2, 6, "#8a5a34"); });

    const come = lerp(-3, 0, px.ease(0, 0.08));
    const b = pos(XB, t), a = pos(XR, t);
    ball(R(b[0]), R(b[1] + come), 2, BLUE, 0);
    ball(R(a[0]), R(a[1] + come), 2, RED, 0);
  }

  // ---------- scene 3 ----------
  function s3() {
    const DIGIT = { 0: ["ddd", "d.d", "d.d", "d.d", "ddd"], 1: [".d.", "dd.", ".d.", ".d.", "ddd"], 2: ["ddd", "..d", "ddd", "d..", "ddd"], 5: ["ddd", "d..", "ddd", "..d", "ddd"], 6: ["ddd", "d..", "ddd", "d.d", "ddd"], 7: ["ddd", "..d", ".d.", ".d.", ".d."], ".": ["...", "...", "...", "...", ".d."] };
    const digit = (ch, x, y, c) => DIGIT[ch].forEach((row, j) => [...row].forEach((q, i) => { if (q === "d") px.set(R(x) + i, R(y) + j, c); }));
    px.rect(0, 0, 107, 61, "#c9d8d2");
    px.rect(0, 58, 107, 3, "#a9bab4");
    // the big old computer, right across
    px.outlined(() => px.rect(2, 1, 103, 57, "#8fa3ad"));
    px.rect(2, 1, 103, 2, "#bccbd2");
    px.rect(2, 1, 2, 57, "#bccbd2");
    px.rect(102, 3, 3, 55, "#6c808b");
    const lit = ["#ffd34d", "#ff7a5c", "#7fe08a"];
    for (let r = 0; r < 14; r++) px.rect(52, 6 + r * 3, 2, 2, Math.sin(s * 1.6 + r * 2.1) > -0.1 ? lit[r % 3] : "#55656f");
    const run = cl((t - 0.6) / 0.36), fork = px.ease(0.78, 0.9);
    [0, 1].forEach((k) => {
      const X = k ? 57 : 7, W = 42, Y = 6, H = 33;
      px.outlined(() => px.rect(X - 1, Y - 1, W + 2, H + 2, "#34424c"));
      const bad = k === 1 ? fork : 0, good = k === 0 ? fork : 0, lvl = R(bad * 2) / 2, mid = run > 0.12 ? 0.25 * (1 - good) : 0;
      const on = px.ease(k ? 0.3 : 0.22, k ? 0.36 : 0.28);
      if (on < 0.5) { px.rect(X, Y, W, H, "#1f2a33"); return; }
      px.rect(X, Y, W, H, mix(SKY, "#8b98a8", Math.max(lvl, R(mid * 4) / 4)));
      px.rect(X, Y + 25, W, 8, "#74ab54");
      px.rect(X, Y + 25, W, 1, "#5d9455");
      px.rect(X, Y + 26, W, 2, "#b9cc74");
      // the sun, and the one cloud that comes over: the same in both, until it is not
      const sx = X + 31, sy = Y + 8;
      if (bad < 0.6) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; px.set(R(sx + Math.cos(a) * 7), R(sy + Math.sin(a) * 7), "#f2a413"); } px.outlined(() => px.ellipse(sx, sy, 4, 4, "#f7b81e")); px.ellipse(sx - 1, sy - 1, 2.4, 2.4, "#ffe066"); }
      const cx = lerp(X + 9, X + 21, cl(run / 0.5)) - (k ? 0 : 0) - 8 * good, z = 0.36 + 0.14 * cl(run / 0.5) + 0.3 * bad - 0.24 * good;
      const cy = Y + 13 - 2 * bad;
      if (bad > 0.9) {
        for (let i = 0; i < 9; i++) { const y = Y + 16 + frac(s * 0.9 + i * 0.37) * 10; px.rect(X + 5 + i * 4, R(y), 1, 3, "#2f5fae"); }
        const f = frac(s * 0.4); if (f < 0.14 || (f > 0.2 && f < 0.3)) px.outlined(() => px.poly([[X + 20, Y + 15], [X + 24, Y + 15], [X + 22, Y + 20], [X + 25, Y + 20], [X + 18, Y + 28], [X + 20, Y + 22], [X + 17, Y + 22]], "#ffd34d"));
      }
      cloud(cx, cy, z, z, bad > 0.4 ? STORM : ["#ffffff", "#eef4f8", "#c3d2de"]);
    });
    // what each was started off with
    const cut = cl((t - 0.42) / 0.16);
    [0, 1].forEach((k) => {
      const X = k ? 57 : 7, gone = k ? px.ease(0.56, 0.6) : 0;
      px.outlined(() => px.rect(X, 45, 42 - R(13 * gone), 9, "#ffffff"));
      if (t < (k ? 0.3 : 0.22)) return;
      [..."0.506127"].forEach((ch, i) => {
        const x = X + 4 + i * 5 - (i > 0 ? 1 : 0) - (i > 1 ? 1 : 0), q = k && i > 4 ? cl(cut * 1.5 - (7 - i) * 0.25) : 0;
        if (q >= 1) return;
        digit(ch, x + 4 * q, 47 - (q > 0 ? 8 * Math.sin(Math.min(1, q * 1.4) * Math.PI) : 0) + 14 * q * q, i > 4 ? "#d2521c" : K);
      });
    });
  }

  // ---------- scene 4 ----------
  function s4() {
    const PAGE = "#f8f1de", FOG = "#dde3e6";
    px.rect(0, 0, 107, 61, "#b98f6c");
    px.rect(0, 55, 107, 6, "#a87f5e");
    px.outlined(() => {
      px.rect(3, 5, 101, 52, PAGE);
      px.rect(3, 5, 101, 8, "#c8433f");
    });
    px.rect(3, 12, 101, 1, "#9c2f36");
    for (let x = 11; x < 100; x += 14) {
      px.rect(x, 7, 2, 3, K);
      px.rect(x, 2, 2, 6, "#d5dce6");
      px.rect(x + 1, 2, 1, 6, "#8d97a8");
    }
    const CL = ["...www...", ".wwwwww..", "wwwwwwwww", "wwwwwwwss", ".sssssss."];
    const kind = ["sun", "both", "rain", "both", "rain", "fog", "fog"];
    const haze = [0, 0, 0.3, 0.55, 0.78, 1, 1];
    for (let i = 0; i < 7; i++) {
      const x = 5 + i * 14, f = haze[i], k = kind[i];
      const m = c => f ? mix(c, FOG, f) : c;
      px.rect(x, 15, 13, 40, f === 1 ? "#b8c0c6" : m(K));
      if (k === "fog") {
        px.rect(x + 1, 16, 11, 38, FOG);
        px.rect(x + 1, 44, 11, 10, "#cfd7db");
      } else {
        px.rect(x + 1, 16, 11, 38, m(k === "rain" ? "#8fa2b4" : "#7cc4ea"));
        px.rect(x + 1, 45, 11, 9, m("#5fa04c"));
        if (!f) px.rect(x + 1, 45, 11, 2, "#93c868");
        const cx = x + 6;
        if (k !== "rain") {
          const cy = k === "sun" ? 29 : 24, c = m("#f7b81e");
          for (let j = 0; j < 8; j++) {
            const a = j / 8 * TAU;
            px.set(R(cx + Math.cos(a) * 5), R(cy + Math.sin(a) * 5), c);
            if (k === "sun") px.set(R(cx + Math.cos(a) * 5), R(cy + Math.sin(a) * 6), c);
          }
          px.outlined(() => px.ellipse(cx, cy, 2.6, 2.6, c), m(K));
          if (!f) px.rect(cx - 1, cy - 1, 2, 2, "#ffe88a");
        }
        if (k === "both")
          px.outlined(() => px.sprite(CL, x + 2, 28, { w: m("#ffffff"), s: m("#b9c8d6") }), m(K));
        if (k === "rain") {
          for (let j = 0; j < 4; j++) for (let n = 0; n < 2; n++) {
            const y = 30 + frac(s * 0.5 + j * 0.37 + n * 0.5) * 12;
            px.rect(x + 2 + j * 3 - (n ? 0 : 0), R(y), 1, 3, m("#2553a0"));
          }
          px.outlined(() => px.sprite(CL, x + 2, 24, { w: m("#66738a"), s: m("#475069") }), m(K));
        }
      }
      // fog drifting through the later days
      const bars = [0, 0, 0, 2, 4, 5, 5][i];
      for (let j = 0; j < bars; j++) {
        const y = bars < 3 ? 38 + j * 9 : 19 + j * 7 + (i * 3) % 4;
        const c = x + 6 + Math.sin(s * 0.5 + j * 2 + i) * 4;
        const a = Math.max(x + 1, R(c - 4)), b = Math.min(x + 11, R(c + 4));
        px.rect(a, y, b - a + 1, 2, "#eef2f3");
        if (b - a > 4) px.rect(a + 2, y - 1, b - a - 3, 1, "#eef2f3");
      }
      // each day is filled in, one after the other
      const show = px.ease(0.02 + i * 0.06, 0.09 + i * 0.06);
      const h = R(38 * (1 - show));
      if (h > 0) px.rect(x + 1, 54 - h, 11, h, PAGE);
    }
  }

  // ---------- scene 5 ----------
  function s5() {
    const half = (ox, c, f, sn, open) => {
      const lvl = R(c * 4) / 4;
      px.rect(ox, 0, 107 - ox, 61, lvl ? mix(SKY, "#8b98a8", lvl) : SKY);
      field(ox, 107 - ox, 41);
      if (sn > 0.02) sun(ox + 13, lerp(-12, 13, sn), 5);
      if (f > 0.02) tornado(ox + 43, 12, 12 + 33 * f, 45, 11, 0.8);
      if (c > 0.02) cloud(ox + 35, lerp(-14, 10, c), 0.92, 0.92, STORM);
      daisy(ox + 17, 55, 0.75);
      butterfly(ox + 17, 44, 0.64, open);
    };
    const flap = 1 - 0.65 * Math.sin(Math.PI * cl((t - 0.04) / 0.12));
    half(0,
      px.ease(0.17, 0.25) * (1 - px.ease(0.79, 0.86)),
      px.ease(0.23, 0.33) * (1 - px.ease(0.73, 0.81)),
      px.ease(0.84, 0.92), flap);
    // the one little breath that the flap made
    if (t > 0.1) curl(3 - px.ease(0.1, 0.2) * 2, 26, "#ffffff", true);
    half(55,
      px.ease(0.76, 0.84),
      px.ease(0.82, 0.92),
      px.ease(0.2, 0.3) * (1 - px.ease(0.71, 0.78)), 1);
    px.rect(51, 0, 1, 61, K);
    px.rect(52, 0, 2, 61, "#fbf6e6");
    px.rect(54, 0, 1, 61, K);
  }

  [s0, s1, sky, s2, s3, s4, s5][scene]();
}
