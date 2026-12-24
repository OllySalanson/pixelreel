// "What does a candle flame actually burn?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'What does a candle flame actually burn?', title = 'WAX VAPOUR';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'It burns wax vapour, not the wick or the solid candle itself. Heat turns some wax into an invisible gas.',
  'The flame\'s heat melts the wax near the top. That makes a little pool of liquid wax around the wick.',
  'Liquid wax climbs the wick through tiny spaces, like water up a sponge. Near the flame, heat turns it to vapour.',
  'The vapour mixes with oxygen in the air and burns. It gives out heat and light, plus water and carbon dioxide.',
  'The gas burns round the edges, where it meets the air. Down near the wick, that\'s the faint blue bit.',
  'The yellow glow mostly comes from tiny specks of soot, so hot that they shine. Snuff out the flame, and the last vapour drifts off as smoke.',
  'Blowing sweeps the hot vapour away, so the flame dies and the wick smoulders. Relight it, and the heat gets the wax flowing again.'
];
export const seconds = [6.8, 6.3, 7.3, 7.5, 6.2, 7.6, 8.2];

export function draw(scene, t, px) {
  const sec = px.seconds || 0;
  const R = Math.round, S = Math.sin, PI = Math.PI;
  const K = "#1a1a24";
  const GOLD = "#f7b02e", GHI = "#ffd970", GLO = "#d98a1c";
  const W1 = "#fff4d6", W2 = "#f8e4b6", W3 = "#ecd39c", W4 = "#d6b579", W5 = "#b8935a";
  const CUT = "#fffaec", BR = "#8a6234";
  const CH1 = "#4a3632", CH2 = "#302224", ST1 = "#d2c9b8", ST2 = "#9a8f80";
  const GAS = "#cb9c86", AIR = "#8fd8ff", HEAT = "#ffa45c", OUT = "#d8ccff";
  const frac = v => v - Math.floor(v);
  const mod = (a, n) => ((a % n) + n) % n;
  const mix = (a, b, k) => a + (b - a) * k;

  // ---------- helpers ----------
  function bg(cx, cy, rx, ry) {
    px.rect(0, 0, 107, 61, "#26325c");
    px.ellipse(cx, cy, rx, ry, "#2d3b6b");
    px.ellipse(cx, cy, R(rx * 0.66), R(ry * 0.78), "#36467a");
  }

  // half-width of a candle flame, 0 at its foot to 1 at its tip
  function prof(v) {
    if (v <= 0) return 0.3;
    if (v >= 1) return 0;
    if (v < 0.28) return 0.3 + 0.7 * S(PI / 2 * Math.pow(v / 0.28, 0.75));
    return Math.pow(Math.cos((v - 0.28) / 0.72 * PI / 2), 1.3);
  }

  function flame(cx, by, h, w, o) {
    o = o || {};
    if (h < 3) return;
    const lean = o.lean || 0;
    const sw = o.sway == null ? 1 : o.sway;
    const xc = y => {
      const v = Math.max(0, Math.min(1, (by - y) / h));
      return cx + sw * S(sec * 2.4 - v * 2) * v * v + lean * Math.pow(v, 1.3);
    };
    const lay = (b, hh, ww, cf) => {
      for (let y = R(b - hh); y <= R(b); y++) {
        const hw = ww * prof((b - y) / hh);
        const x0 = R(xc(y) - hw), x1 = R(xc(y) + hw);
        px.rect(x0, y, x1 - x0 + 1, 1, typeof cf === "function" ? cf(y) : cf);
      }
    };
    const cols = o.cols || ["#f58a1f", "#ffcb38", "#fff0a0"];
    const rim = o.rim || 0;
    const dz = o.dz == null ? 0.45 : o.dz, dw = o.dw == null ? 0.6 : o.dw;
    px.outlined(() => {
      lay(by, h, w, y => ((by - y) / h < rim ? "#fff6c4" : cols[0]));
      lay(by - 1, h * 0.9, w * 0.82, cols[1]);
      lay(by - 2, h * 0.78, w * 0.64, cols[2]);
      if (dz > 0) {
        lay(by, h * dz, w * dw, "#c4713a");
        lay(by, h * dz * 0.86, w * dw * 0.8, "#8f5240");
      }
      // the blue foot
      const blue = o.blue == null ? 0.8 : o.blue;
      const rows = Math.max(1, R(h * (o.bh || 0.17) * blue));
      for (let y = by - rows; y <= by; y++) {
        const hw = w * prof((by - y) / h);
        const x0 = R(xc(y) - hw), x1 = R(xc(y) + hw);
        const k = 1 - (by - y) / rows;
        const bw = Math.max(1, Math.min(R(hw), R(w * (o.bt || 0.22) * (0.35 + 0.65 * k))));
        px.rect(x0, y, bw, 1, "#3f74e0");
        px.rect(x1 - bw + 1, y, bw, 1, "#3f74e0");
        if (bw > 1) {
          px.rect(x0 + 1, y, bw - 1, 1, "#86b4ff");
          px.rect(x1 - bw + 1, y, bw - 1, 1, "#86b4ff");
        }
      }
    });
  }

  // vapour: thin wavy lines rising all through the dark middle of the flame, gone before the bright edge
  function vapour(cx, by, h, w, y0, half, dz, dw, o) {
    const H = h * dz, gap = 4, len = o.wide > 1 ? 5 : 3;
    for (let k = -4; k <= 4; k++) {
      const x0 = k === 0 ? 0 : (Math.abs(k) - 1) * gap + half + 3;
      for (let y = R(by - H) + 1; y < by - 1; y++) {
        if (k === 0 && (half > 3 || y > y0 - 2)) break;
        const v = (by - y) / H, room = w * dw * prof(v) - 1.5;
        const x = Math.sign(k) * x0 + 0.9 * Math.sin(y * 0.9 + sec * 2 + k);
        if (Math.abs(x) > room || frac((y + sec * 5) / (len + 3) + Math.abs(k) * 0.4) > len / (len + 3)) continue;
        if (o.amt < 1 && v > o.amt * 1.1) continue;
        px.set(R(cx + x), y, v > 0.7 ? GAS : "#f0cdb6");
      }
    }
  }

  function candle(cx, top, w, r, o) {
    const H = 63 - top;
    px.outlined(() => {
      px.rect(cx - w, top, 2 * w + 1, H, W3);
      px.rect(cx - w, top, R(w * 0.3), H, W2);
      px.rect(cx + R(w * 0.5), top, w - R(w * 0.5) + 1, H, W4);
      px.rect(cx + R(w * 0.82), top, w - R(w * 0.82) + 1, H, W5);
      px.ellipse(cx, top, w, r, W1);
    });
    if (o.drip) {
      const dx = cx - w + 3;
      px.rect(dx + 3, top + 3, 1, o.drip - 1, W4);
      px.rect(dx, top + 1, 3, o.drip, W1);
      px.set(dx + 1, top + 1 + o.drip, W1);
      px.set(dx, top + 1 + o.drip, W4);
      px.set(dx + 2, top + 1 + o.drip, W4);
    }
    const p = R(o.pool);
    const pry = Math.max(1, R((r - 1) * Math.min(1, p / (w * 0.6))));
    px.ellipse(cx, top, p + 1, pry, GLO);
    px.ellipse(cx, top, p, pry, GOLD);
    const c = o.cut || 0;
    if (c > 4) {
      // the front of the candle sliced away
      px.rect(cx - c - 1, top, 2 * c + 3, H, BR);
      px.rect(cx - c, top, 2 * c + 1, H, CUT);
      px.rect(cx - c, top, 2, H, W3);
      const d = Math.max(1, R(o.depth));
      for (let pass = 0; pass < 2; pass++) {
        const dd = d + (pass ? 0 : 1), pp = p + (pass ? 0 : 1);
        for (let y = 0; y <= dd; y++) {
          const hw = Math.min(c - 2, R(pp * Math.sqrt(Math.max(0, 1 - Math.pow(y / (dd + 0.6), 2)))));
          px.rect(cx - hw, top + y, 2 * hw + 1, 1,
            pass ? (y === 0 ? GHI : (y > d * 0.68 ? GLO : GOLD)) : GHI);
        }
      }
    }
    if (p > 5) {
      px.rect(cx - R(p * 0.75), top - 1, Math.max(2, R(p * 0.25)), 1, W1);
      px.rect(cx + R(p * 0.5), top - 1, Math.max(1, R(p * 0.12)), 1, W1);
    }
  }

  // o.deep: how deep the pool is, when the candle is cut and the wick shows inside it
  function wick(cx, y0, ys, half, o) {
    o = o || {};
    const sh = y => (y < y0 + 3 ? 1 : 0);
    px.outlined(() => {
      for (let y = y0; y <= ys; y++) {
        const ch = y < o.char;
        px.rect(cx - half + sh(y), y, 2 * half + 1, 1, ch ? CH1 : ST1);
        px.set(cx + half + sh(y), y, ch ? CH2 : ST2);
        if (y % 3 === 0) px.rect(cx + sh(y), y, half, 1, ch ? CH2 : ST2);
      }
      if (o.ember) {
        px.rect(cx - half + 1, y0, 2 * half + 1, 2, "#ff6a2a");
        px.set(cx + 1, y0, GHI);
      }
    });
    px.rect(cx - half - 1, ys + 1, 2 * half + 3, 1, GLO);
    const deep = o.deep != null;
    if (deep) {
      for (let y = ys + 1; y <= 60; y++) {
        const wet = y <= ys + o.deep;
        px.rect(cx - half - 1, y, 2 * half + 3, 1, wet ? BR : ST2);
        px.rect(cx - half, y, 2 * half + 1, 1, wet ? GLO : ST1);
        if (y % 3 === 0) px.rect(cx, y, half + 1, 1, wet ? BR : ST2);
      }
    }
    if (o.flow != null) {
      // liquid wax creeping up, stopping short of the dry burnt tip
      const s = Math.floor(sec * 5);
      const end = deep ? 60 : ys - 1;
      for (let y = Math.max(y0 + 4, o.flow); y <= end; y++) {
        if ((y + s) % 5 < 2) px.rect(cx, y, half, 1, y > ys ? GHI : GOLD);
      }
    }
  }

  // plain thin arrow, straight or on the exact diagonal
  function arrow(x, y, dx, dy, len, c) {
    x = R(x); y = R(y); len = R(len);
    if (len < 4) return;
    const tx = x + dx * len, ty = y + dy * len;
    px.line(x, y, tx, ty, c);
    for (let i = 1; i <= 3; i++) {
      if (dx && dy) {
        px.set(tx - dx * i, ty, c);
        px.set(tx, ty - dy * i, c);
      } else if (i < 3) {
        px.set(tx - dx * i + (dx ? 0 : i), ty - dy * i + (dy ? 0 : i), c);
        px.set(tx - dx * i - (dx ? 0 : i), ty - dy * i - (dy ? 0 : i), c);
      }
    }
  }

  function airIn(cx, by, h, w, ys, amt) {
    if (amt < 0.05) return;
    const sh = R(1.2 * S(sec * 2.4));
    for (const y of ys) {
      const tip = R(w * prof((by - y) / h)) + 5 + sh + R((1 - amt) * 14);
      for (const s of [-1, 1]) arrow(cx + s * (tip + 9), y, -s, 0, 9, AIR);
    }
  }

  function pointer(x0, x1, y) {
    px.outlined(() => px.line(x0, y, x1, y, CUT));
  }

  function smoke(cx, y0, amt, lift, drift) {
    if (amt <= 0) return;
    const yTop = R(y0 - (y0 + 2) * amt);
    const yBot = R(y0 - (lift || 0));
    for (let y = yTop; y <= yBot; y++) {
      const d = y0 - y;
      const x = R(cx + S(d * 0.22 - sec * 1.8) * Math.min(3, d * 0.1) - (drift || 0) * Math.min(1, d / 14));
      const w = 2 + Math.floor(Math.min(4, d * 0.13));
      px.rect(x - (w >> 1), y, w, 1, "#aeb0c6");
      px.rect(x - (w >> 1), y, Math.max(1, w >> 1), 1, "#dcdce8");
    }
  }

  // a hand coming in from the right, pinching something at its left
  function hand(hx, hy) {
    px.outlined(() => {
      px.rect(hx + 9, hy - 1, 30, 11, "#8a4fa0");
      px.rect(hx + 9, hy - 1, 2, 11, "#b27cc6");
      px.ellipse(hx + 6, hy + 4, 4, 5, "#f2c29c");
      px.rect(hx, hy, 7, 3, "#f2c29c");
      px.rect(hx, hy + 4, 6, 3, "#f2c29c");
    });
    px.rect(hx + 1, hy + 3, 5, 1, "#d29562");
    px.rect(hx + 4, hy + 7, 4, 1, "#d29562");
  }

  // ---------- scenes ----------
  if (scene === 0) {
    bg(53, 45, 48, 26);
    candle(53, 51, 36, 4, { cut: 26, pool: 22, depth: 6, drip: 5 });
    flame(53, 48, 29, 15, {
      dz: 0.68, dw: 0.72, sway: 0.7, cols: ["#f58a1f", "#ffcb38", "#ffe27a"]
    });
    wick(53, 38, 51, 1, { char: 47, deep: 6, flow: 43 });
    vapour(53, 48, 29, 15, 38, 1, 0.68, 0.72,
      { n: 2, wide: 2, amt: mix(0.62, 1, px.ease(0.55, 0.8)) });
    pointer(29, 44, 38);
    px.label("vapour", 18, 37);
    return;
  }

  if (scene === 1) {
    bg(53, 26, 52, 32);
    const m = px.ease(0.15, 0.78);
    const depth = 1 + 10 * m;
    candle(53, 44, 36, 5, { cut: 28, pool: 3 + 21 * m, depth: depth, drip: 9 });
    flame(53, 36, 33, 12, { dz: 0.5, dw: 0.66 });
    wick(53, 25, 44, 1, { char: 35, deep: R(depth), flow: 30 });
    vapour(53, 36, 33, 12, 25, 1, 0.5, 0.66, { n: 2, wide: 1, amt: 1 });
    // heat leaves the side of the flame and lands on the wax that melts
    const g = px.ease(0.02, 0.18);
    if (g > 0.05) {
      const n = R(0.5 + 0.5 * S(sec * 3));
      for (const s of [-1, 1]) {
        arrow(53 + s * (14 + n), 26 + n, s, 1, 10 * g, HEAT);
        arrow(53 + s * (12 + n), 31 + n, s, 1, 5 * g, HEAT);
      }
    }
    return;
  }

  if (scene === 2) {
    bg(53, 24, 52, 32);
    candle(53, 48, 44, 5, { cut: 33, pool: 28, depth: 8, drip: 8 });
    flame(53, 44, 42, 20, {
      dz: 0.74, dw: 0.72, sway: 0.6, cols: ["#f58a1f", "#ffcb38", "#ffe27a"]
    });
    const top = 22, wetTop = 30;
    const level = R(mix(63, wetTop, px.ease(0.03, 0.6)));
    const s = Math.floor(sec * 6);
    // a plaited cotton string: wax fills the gaps between its strands
    const row = y => {
      const bend = y < 24 ? 2 : (y < 28 ? 1 : 0);
      const lim = y === top ? 2 : (y === top + 1 ? 4 : 5);
      const ch = y < 39;
      for (let d = -lim; d <= lim; d++) {
        const a = Math.abs(d);
        const q = mod(y + a + (d < 0 ? 3 : 0), 6);
        if (a === 5 && q < 2) continue;
        let c;
        if (q < 2) {
          if (y < wetTop) c = K;
          else if (y >= level) c = mod(y + s, 9) < 2 ? "#fff0a0" : GOLD;
          else c = "#b9792a";
        } else if (ch) {
          c = q === 2 ? "#7a5a4e" : (q === 5 || d > 3 ? CH2 : CH1);
        } else {
          c = q === 2 ? "#f1e9d8" : (q === 5 || d > 3 ? ST2 : ST1);
        }
        px.set(53 + d + bend, y, c);
      }
    };
    px.outlined(() => {
      for (let y = top; y <= 48; y++) row(y);
    });
    for (let y = 49; y <= 60; y++) {
      px.rect(47, y, 13, 1, BR);
      row(y);
    }
    if (t > 0.03) {
      const n = R(0.5 + 0.5 * S(sec * 3));
      arrow(31 + n, 52, 1, 0, 10, BR);
      arrow(75 - n, 52, -1, 0, 10, BR);
    }
    vapour(53, 44, 42, 20, 28, 5, 0.74, 0.72,
      { n: 3, wide: 2, amt: mix(0.4, 1, px.ease(0.58, 0.82)) });
    if (t > 0.74) {
      pointer(24, 42, 28);
      px.label("vapour", 13, 27);
    }
    return;
  }

  if (scene === 3) {
    bg(53, 32, 52, 32);
    // light and warmth spreading out
    const g = px.ease(0.48, 0.66);
    if (g > 0.05) {
      px.ellipse(53, 36, R(46 * g), R(28 * g), "#454169");
      px.ellipse(53, 36, R(31 * g), R(22 * g), "#66506a");
    }
    candle(53, 56, 36, 4, { pool: 28, drip: 3 });
    airIn(53, 52, 35, 15, [39, 47], px.ease(0.08, 0.3));
    flame(53, 52, 35, 15, {
      rim: 1.1 * px.ease(0.3, 0.5), dz: 0.64, dw: 0.68, sway: 0.7,
      cols: ["#f58a1f", "#ffcb38", "#ffbe34"]
    });
    wick(53, 40, 56, 1, { char: 51, flow: 45 });
    vapour(53, 52, 35, 15, 40, 1, 0.64, 0.68, { n: 2, wide: 2, amt: 1 });
    const n = R(0.5 + 0.5 * S(sec * 3));
    if (g > 0.05) {
      for (const s of [-1, 1]) {
        arrow(53 + s * (19 + n), 29 - n, s, -1, 8 * g, HEAT);
        arrow(53 + s * (28 + n), 35 - n, s, -1, 8 * g, HEAT);
      }
    }
    // the unseen gases made by the burning go up from the tip
    const w = px.ease(0.66, 0.82);
    if (w > 0.05) {
      arrow(46, 14 - n, 0, -1, 8 * w, OUT);
      arrow(53, 13 - n, 0, -1, 8 * w, OUT);
      arrow(60, 14 - n, 0, -1, 8 * w, OUT);
    }
    if (t > 0.12) px.label("air", 14, 42);
    if (w > 0.4) px.label("new gases", 82, 9);
    return;
  }

  if (scene === 4) {
    bg(53, 28, 52, 32);
    candle(53, 57, 38, 4, { pool: 30, drip: 2 });
    airIn(53, 53, 49, 23, [15, 27, 39], px.ease(0.2, 0.42));
    flame(53, 53, 49, 23, {
      rim: 1.1 * px.ease(0.02, 0.36), sway: 0.8, dz: 0.58, dw: 0.62,
      cols: ["#f58a1f", "#ffd23e", "#ffbe34"],
      blue: mix(0.45, 1, px.ease(0.56, 0.78)), bh: 0.24, bt: 0.24
    });
    wick(53, 37, 57, 2, { char: 51, flow: 43 });
    vapour(53, 53, 49, 23, 37, 2, 0.58, 0.62, { n: 3, wide: 2, amt: 1 });
    if (t > 0.24) px.label("air", 11, 26);
    if (t > 0.6) {
      pointer(71, 85, 48);
      px.label("blue", 94, 47);
    }
    return;
  }

  if (scene === 5) {
    bg(50, 28, 56, 32);
    const A = 26, X = 74, by = 45;
    const cols = ["#ef8420", "#f79a2a", "#ffb236"];
    const a = 0.5 + 0.5 * px.ease(0.1, 0.5);

    // loose specks of soot: dark low down, glowing as they rise
    const soot = (cx, h, w) => {
      const bits = [];
      for (let i = 0; i < 30; i++) {
        const p = frac(sec * 0.08 + i * 0.5698 + 0.13 * S(i * 7.1));
        const lat = 2 * frac(i * 0.7549 + 0.09 * S(i * 3.7)) - 1;
        const v = mix(0.36, 0.9, p);
        const edge = w * prof(v);
        const dx = lat * 0.74 * edge + 0.5 * S(sec * 1.5 + i);
        bits.push([R(cx + dx), R(by - h * v), a * Math.min(1, p / 0.3 + 0.1),
          Math.min(2, Math.floor(edge - Math.abs(dx)) - 1), i]);
      }
      for (const q of bits) {
        if (q[2] > 0.62 && q[3] >= 1) px.ellipse(q[0], q[1], q[3], q[3], "#ffcf3c");
      }
      for (const q of bits) {
        const hh = q[2];
        const c = hh < 0.22 ? CH2 : hh < 0.42 ? "#a02c18" : hh < 0.62 ? "#e8541c" : "#fff2ae";
        px.rect(q[0], q[1], q[4] % 2 ? 2 : 1, q[4] % 3 === 0 ? 2 : 1, c);
      }
    };

    // twin candles; the left one burns on
    candle(A, 48, 19, 4, { pool: 14, drip: 5 });
    flame(A, by, 39, 14, { cols: cols, dz: 0.38, dw: 0.6, sway: 0.4 });
    wick(A, 35, 48, 1, { char: 44, flow: 39 });
    vapour(A, by, 39, 14, 35, 1, 0.38, 0.6, { n: 2, wide: 1, amt: 1 });
    soot(A, 39, 14);

    // the right one is covered, goes out, and smokes when the cover lifts
    const lift = px.ease(0.76, 0.85);
    const yb = R(-4 + 15 * px.ease(0.48, 0.6) + 35 * px.ease(0.62, 0.72) - 21 * lift);
    const xs = X + R(7 * lift);
    const out = t >= 0.74;
    const sc = 1 - 0.5 * px.ease(0.55, 0.7);
    smoke(X, 34, lift, 0, 13);
    candle(X, 48, 19, 4, { pool: 14, drip: 5 });
    if (!out) flame(X, by, 39 * sc, 14 * sc, { cols: cols, dz: 0.38, dw: 0.6, sway: 0.4 });
    wick(X, 35, 48, 1, { char: 44, ember: out, flow: out ? null : 39 });
    if (!out) {
      if (sc > 0.95) vapour(X, by, 39, 14, 35, 1, 0.38, 0.6, { n: 2, wide: 1, amt: 1 });
      soot(X, 39 * sc, 14 * sc);
    }
    if (t > 0.48) {
      px.outlined(() => {
        px.rect(xs, yb - 20, 15, 2, "#7a849c");
        px.rect(xs, yb - 20, 15, 1, "#dfe6f2");
        px.rect(xs - 1, yb - 20, 3, 3, "#aab4c8");
        for (let i = 0; i <= 19; i++) {
          const hw = i > 17 ? 12 : R(2 + 9 * Math.pow(i / 17, 0.8));
          const y = yb - 19 + i;
          px.rect(xs - hw, y, 2 * hw + 1, 1, "#aab4c8");
          px.rect(xs - hw + 1, y, Math.max(1, R(hw * 0.5)), 1, "#dfe6f2");
          px.rect(xs + R(hw * 0.4), y, hw - R(hw * 0.4) + 1, 1, "#7a849c");
        }
      });
      px.rect(xs - 11, yb - 2, 23, 1, "#7a849c");
      hand(xs + 11, yb - 21);
    }
    if (t > 0.2) {
      pointer(33, 42, 24);
      px.label("soot", 49, 23);
    }
    return;
  }

  // ---------- scene 6 ----------
  bg(63, 28, 50, 32);
  const b = px.ease(0.02, 0.1) * (1 - px.ease(0.37, 0.45));
  const blowing = b > 0.4;
  const A = 45, B = 71;
  const lifeA = 1 - px.ease(0.18, 0.31);
  const re = px.ease(0.72, 0.83);
  const lifeB = Math.max(1 - px.ease(0.22, 0.35), re);

  smoke(A + 1, 32, px.ease(0.38, 0.54), 0);
  if (t < 0.82) smoke(B + 1, 32, px.ease(0.42, 0.57), 36 * px.ease(0.7, 0.81));

  for (const c of [[A, lifeA], [B, lifeB]]) {
    const cx = c[0], life = c[1], lit = life > 0.22;
    const h = 25 * life, w = 4 + 4 * life;
    candle(cx, 43, 11, 3, { cut: 7, pool: 5, depth: 5 });
    if (lit) flame(cx, 40, h, w, { lean: Math.min(12, h * 0.55) * b, dz: 0.52, dw: 0.66, sway: 0.7 });
    wick(cx, 33, 43, 1, { char: 40, deep: 5, ember: !lit, flow: lit && b < 0.3 ? 37 : null });
    if (lit && b < 0.3 && life > 0.8) {
      vapour(cx, 40, h, w, 33, 1, 0.52, 0.66, { n: 1, wide: 1, amt: 1 });
    } else if (b > 0.3) {
      // the vapour is swept off sideways, away from the wick
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 17; i++) {
          if (frac(i / 8 - sec * 1.2 + j * 0.4) < 0.62) {
            px.set(cx + 4 + i, R(38 - j * 3 - i * 0.2), GAS);
          }
        }
      }
    }
  }

  // breath: short straight strokes fanning out from the lips
  if (b > 0.25) {
    for (let i = 0; i < 9; i++) {
      const p = frac(sec * 0.6 + i * 0.111);
      const y = R(30 + (i % 3 - 1) * (1 + p * 4));
      px.rect(R(29 + p * 56), y, 5, 1, "#dcdce8");
    }
  }

  // child, side on: watches, blows, watches again
  const SK = "#b9774a", SKS = "#94593a", SKL = "#d29562";
  const LIP = "#a04c42";
  const f = R(2 * b);
  px.outlined(() => {
    px.rect(3, 33, 14, 14, SKS);
    px.poly([[0, 45], [5, 43], [17, 43], [24, 48], [28, 61], [0, 61]], "#2f8f83");
    px.poly([[17, 43], [24, 48], [28, 61], [21, 61], [18, 50]], "#226b63");
    px.rect(3, 42, 15, 3, "#4fb5a6");
    px.ellipse(10 + f, 22, 14, 15, SKS);
    px.ellipse(11 + f, 21, 13, 14, SK);
    px.ellipse(18 + f, 33, 5, 4, SK);
    px.rect(17 + f, 25, 6, 8, SK);
    px.poly([[22 + f, 18], [26 + f, 23], [26 + f, 25], [22 + f, 26]], SK);
    if (blowing) {
      // small pursed lips, only just past the face, with a little opening
      px.sprite(["ll.", "lll", ".dd", "lll"], 22 + f, 28, { l: LIP, d: CH2 });
    } else {
      px.rect(21 + f, 28, 3, 2, LIP);
      px.rect(21 + f, 30, 3, 2, LIP);
    }
    px.poly([[0, 5], [6 + f, 3], [14 + f, 3], [20 + f, 7], [23 + f, 13], [22 + f, 15],
      [17 + f, 13], [12 + f, 16], [10 + f, 23], [6 + f, 31], [0, 34]], CH2);
  });
  px.line(5 + f, 7, 13 + f, 6, CH1, 2);
  px.line(3 + f, 12, 9 + f, 10, CH1);
  // ear
  px.ellipse(8 + f, 24, 2, 3, SKL);
  px.rect(8 + f, 23, 1, 3, SKS);
  if (blowing) {
    // eye squeezed nearly shut with the effort
    px.rect(17 + f, 20, 5, 1, K);
    px.set(16 + f, 19, K);
    px.rect(17 + f, 16, 5, 1, CH2);
    // a full round cheek: soft light on top, a short curve of shade below
    px.ellipse(17 + f, 28, 3, 2, "#c58455");
    px.rect(16 + f, 27, 2, 1, SKL);
    px.rect(15 + f, 32, 4, 1, SKS);
    px.set(14 + f, 31, SKS);
    px.set(19 + f, 31, SKS);
  } else {
    px.rect(18 + f, 18, 3, 5, CUT);
    px.rect(19 + f, 18, 2, 5, K);
    px.set(19 + f, 19, CUT);
    px.rect(17 + f, 17, 4, 1, K);
    px.rect(17 + f, 14, 5, 1, CH2);
    // a closed, small smile
    px.ellipse(15 + f, 28, 2, 1, "#c58455");
    px.rect(19 + f, 30, 5, 1, CH2);
    px.set(18 + f, 29, CH2);
  }
  px.set(24 + f, 25, SKS);

  // a grown-up's hand brings a lit match
  if (t > 0.5) {
    const tx = R(112 - 36 * px.ease(0.5, 0.67) + 10 * px.ease(0.76, 0.85));
    const ty = 30;
    px.outlined(() => {
      px.line(tx, ty, tx + 9, ty + 4, W4, 2);
      px.rect(tx, ty, 2, 2, CH2);
    });
    hand(tx + 7, ty + 2);
    flame(tx, ty + 1, 10, 3, { dz: 0, sway: 0.5, blue: 0.5 });
  }
}
