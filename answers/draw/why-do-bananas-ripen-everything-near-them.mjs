// "Why do bananas ripen everything near them?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do bananas ripen everything near them?', title = 'BANANAS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Bananas give off ethylene, a gas that tells nearby fruit to ripen. They make much more once they start ripening themselves.',
  'Ethylene is fruit\'s own ripening signal, made inside it as it grows. It switches on softening, sweetening and colour change.',
  'Ripening makes more ethylene, which makes more ripening, so it speeds itself up. Bananas are good at giving it off.',
  'Apples, avocados and tomatoes listen out for that same gas. When it reaches them, they start softening and ripening too.',
  'Trapped in a bowl or paper bag, the gas hangs around the fruit instead of drifting away. So those all ripen faster together, though grapes and strawberries don\'t.',
  'Keep bananas apart from other fruit if you want them to last longer. Put a ripe one in a bag to hurry that fruit instead.',
  'That\'s why one soft banana can hurry the bunch beside it along. It\'s not touch spreading ripeness, it\'s gas in the air.'
];
export const seconds = [9.2, 9.2, 6.8, 8.1, 8, 7.8, 7.3];

export function draw(scene, t, px) {
  const WALL = "#5b8fae", TAB = "#8a5a4a", TABL = "#a87058", TABD = "#6e4438";
  const G0 = ["#c2e27a", "#86bf50", "#4f8a42"], G1 = ["#e6ea7c", "#c4cf50", "#8a9a3c"];
  const YE = ["#fff09a", "#fbd040", "#d0962e"], OR = ["#ffb870", "#f08038", "#b85028"];
  const RE = ["#ff8a68", "#e03c36", "#9a2436"];
  const A0 = ["#86b45a", "#4a7f40", "#2f5a3a"], A1 = ["#7a7650", "#4f5038", "#383e2e"], A2 = ["#7c6254", "#54423a", "#382c2a"];
  const BROWN = "#6b4630", SPOT = "#8a5428";
  const GE = "#84c8c8", GB = "#b2e4da", GL = "#d8f5ea";
  const sec = px.seconds || 0, D = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const fract = v => v - Math.floor(v);
  const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const p4 = v => v * v * v * v;

  const bg = ty => {
    px.rect(0, 0, 107, 61, WALL);
    px.rect(0, ty, 107, 61 - ty, TAB);
    px.rect(0, ty, 107, 1, TABL);
  };

  // ---- gas: soft lobes that melt into one another, never a hard edge
  const gas = blobs => {
    for (const [x, y, r] of blobs) if (r > 0.6) px.ellipse(x, y, r, r * 0.92, GE);
    for (const [x, y, r] of blobs) if (r > 1.5) px.ellipse(x - 0.2, y - 0.3, r - 1, (r - 1) * 0.92, GB);
    for (const [x, y, r] of blobs) if (r > 2.6) px.ellipse(x - r * 0.25, y - r * 0.32, r * 0.38, r * 0.28, GL);
  };
  const arc = (ax, ay, bx, by, lift) => p => [lerp(ax, bx, p), lerp(ay, by, p) - 4 * p * (1 - p) * lift];
  // a trail of vapour whose billows drift along the path from its start to its end
  const plume = (path, n, r, reach = 2, v = 0.09) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const p = fract(i / n + sec * v), [x, y] = path(p);
      const taper = Math.min(1, p / 0.14 + 0.1, (1 - p) / 0.16 + 0.1) * clamp((reach - p) / 0.1, 0, 1);
      const rr = r * (0.8 + 0.32 * Math.abs(Math.sin(i * 2.4 + 0.5))) * taper;
      out.push([x + 0.3 * Math.sin(sec + i), y + (i % 2 ? 1 : -1) * r * 0.27 * taper + 0.4 * Math.sin(sec * 1.1 + i * 1.7), rr]);
    }
    return out;
  };
  // a cloud that swells out from a source and then hangs there, slowly turning over
  const cloud = (list, sx, sy, from, to) => list.map(([x, y, r], i) => {
    const a = from + (to - from) * 0.6 * i / list.length, s = px.ease(a, a + (to - from) * 0.4);
    return [lerp(sx, x, s) + 1.1 * Math.sin(sec * 0.6 + i * 2.1), lerp(sy, y, s) + 0.8 * Math.sin(sec * 0.8 + i * 1.3), r * s];
  });

  // ---- banana: a thick tapering arc, stem at angle a0, tip at a1
  const prof = u => u < 0.1 ? 0.34 : u < 0.28 ? 0.34 + 0.66 * sm((u - 0.1) / 0.18) :
    u < 0.74 ? 1 : 1 - 0.66 * Math.pow((u - 0.74) / 0.26, 2);
  const SP = [[.5, .1, 1.3], [.36, -.3, 1], [.64, .35, 1.2], [.28, .3, 1], [.73, -.2, 1.1], [.43, .5, .9], [.57, -.4, .9], [.8, .3, .9], [.22, -.1, .8]];
  // peel turns from the middle towards both ends; k = 0 green, 1 yellow all over
  const frontOf = k => -0.06 + 0.64 * k;
  const ripeAt = k => (u, v) => {
    const d = Math.abs(u - 0.5) + 0.018 * Math.sin(v * 4 + u * 9), f = frontOf(k);
    return d < f - 0.05 ? 2 : d < f + 0.04 ? 1 : 0;
  };
  const YELLOW = () => 2;
  const banana = (cx, cy, R, a0, a1, W, stepAt, spots = 0, cut = false) => {
    cx = Math.round(cx); cy = Math.round(cy);
    const m = (a0 + a1) / 2 * D, s = (a1 - a0) * D, e = R + W + 2, len = R * Math.abs(s);
    px.outlined(() => {
      for (let y = Math.max(-1, Math.floor(cy - e)); y <= Math.min(61, cy + e); y++) {
        for (let x = Math.max(-1, Math.floor(cx - e)); x <= Math.min(107, cx + e); x++) {
          const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
          if (r < R - W - 1 || r > R + W + 1) continue;
          const th = Math.atan2(dy, dx), dd = th - m;
          const u = 0.5 + Math.atan2(Math.sin(dd), Math.cos(dd)) / s;
          if (u < 0 || u > 1) continue;
          const w = W * prof(u), v = (r - R) / w;
          if (Math.abs(v) >= 1) continue;
          if (u < 0.035 || u > 0.968) { px.set(x, y, BROWN); continue; }
          let st = stepAt(u, v);
          if (cut) {
            const q = p4((u - 0.5) / 0.26) + p4(v / 0.8);
            if (q < 1) {
              const F = st === 0 ? ["#fbfbe4", "#eef0cc", "#dde2b0"] : ["#fff8dc", "#fbe6a6", "#eccb80"];
              let c = q > 0.7 ? F[0] : v > 0.36 ? F[2] : F[1];
              if (q < 0.5 && Math.abs(v) < 0.06 && fract(u * 22) < 0.35) c = "#b98a4c";
              px.set(x, y, c);
              continue;
            }
          }
          if (u < 0.09) st = Math.min(st, 1);
          const L = -(0.55 * Math.cos(th) + 0.83 * Math.sin(th)) * v;
          let c = [G0, G1, YE][st][L > 0.3 ? 0 : L < -0.35 ? 2 : 1];
          if (st === 2) for (let i = 0; i < SP.length; i++) {
            const g = clamp(spots - i, 0, 1);
            if (g <= 0) break;
            const p = SP[i], du = (u - p[0]) * len, dv = (v - p[1]) * w, q = p[2] * Math.max(1, W / 6) * g;
            if (du * du * 0.6 + dv * dv < q * q) c = SPOT;
          }
          px.set(x, y, c);
        }
      }
    });
  };
  const onBanana = (cx, cy, R, a0, a1, u, off) => {
    const a = (a0 + (a1 - a0) * u) * D;
    return [cx + (R + off) * Math.cos(a), cy + (R + off) * Math.sin(a)];
  };
  // bananas hanging from one crown; ks are ripeness [near, middle, far]
  const bunch = (x, y, R, W, ks, spots, crown) => {
    for (let i = ks.length - 1; i >= 0; i--) {
      const a = 245 - 28 * i;
      banana(x - R * Math.cos(a * D), y - R * Math.sin(a * D), R, a, a - 130, W, ks[i] >= 1 ? YELLOW : ripeAt(ks[i]), spots);
    }
    px.outlined(() => {
      px.ellipse(x, y, 3, 2, crown);
      px.rect(x - 2, y - 3, 4, 2, BROWN);
    });
  };

  // ---- whole fruit standing on row "by"; a = ripeness 0..1, starting on the upper left
  const avo = (nx, ny) => {
    for (let k = 0; k <= 10; k++) {
      const f = k / 10, yy = -0.54 + 0.83 * f, rr = 0.45 + 0.25 * f;
      if (nx * nx + (ny - yy) * (ny - yy) < rr * rr) return true;
    }
    return false;
  };
  const fruit = (kind, cx, by, r, a) => {
    const pal = kind === "tomato" ? [G0, G1, OR, RE] : kind === "apple" ? [G0, G1, YE] : [A0, A1, A2];
    const n = pal.length, q = 0.05 * clamp(a, 0, 1);
    const kx = kind === "tomato" ? 1.1 : kind === "apple" ? 1 : 0.7, ky = kind === "tomato" ? 0.92 : 1;
    const hx = Math.round(r * kx * (1 + q)), hy = Math.round(r * ky * (1 - q));
    const cy = by - hy, top = cy - hy;
    const inside = (nx, ny) => {
      if (kind === "tomato") return nx * nx + ny * ny < 1;
      if (kind === "apple") {
        if (Math.abs(ny) >= 1) return false;
        const ax = Math.abs(nx);
        if (ax < 0.34 && ny < -1 + 0.26 * (1 - ax / 0.34)) return false;
        if (ax < 0.2 && ny > 0.92) return false;
        return ax < Math.sqrt(1 - Math.pow(Math.abs(ny), 2.4)) * (1 - 0.13 * ny);
      }
      return avo(nx * 0.7, ny * 0.99);
    };
    px.outlined(() => {
      if (kind === "apple") {
        px.line(cx, top + 4, cx + 1, top - 3, BROWN, 2);
        px.poly([[cx + 2, top - 1], [cx + 5, top - 5], [cx + 10, top - 5], [cx + 7, top - 1]], "#4f8a42");
      }
      if (kind === "tomato") px.rect(cx - 1, top - 3, 2, 5, "#2f6a3c");
      if (kind === "avocado") px.rect(cx - 1, top - 1, 3, 2, BROWN);
      for (let y = top - 1; y <= by + 1; y++) {
        for (let x = cx - hx - 2; x <= cx + hx + 2; x++) {
          const nx = (x - cx) / (hx + 0.4), ny = (y - cy) / (hy + 0.4);
          if (!inside(nx, ny)) continue;
          const loc = a * 1.35 - 0.35 * clamp(0.5 + 0.5 * (nx * 0.8 + ny * 0.6), 0, 1);
          const p = pal[clamp(Math.floor(loc * n), 0, n - 1)];
          if (kind === "avocado") {
            // dull, pebbly skin
            let g = nx > 0.5 || ny > 0.78 || nx + ny > 1.05 ? 2 : 1;
            if ((x * 2 + y * 3) % 7 === 0) g -= 1;
            else if (Math.hypot(nx + 0.38, (ny - 0.05) * 1.1) < 0.36 && (x + y * 2) % 4 === 0) g = 0;
            px.set(x, y, p[g]);
            continue;
          }
          const d = Math.hypot(nx + 0.35, ny + 0.4);
          px.set(x, y, p[d < 0.52 ? 0 : d > 1.14 ? 2 : 1]);
        }
      }
      if (kind === "tomato") {
        const s = r / 9, ty = top + 1;
        for (const [ex, ey] of [[-6, 1], [-3.5, 4], [0.5, 5], [4, 4], [6, 1]])
          px.line(cx, ty, Math.round(cx + ex * s), Math.round(ty + ey * s), "#2f6a3c", 2);
      }
    });
    if (kind !== "avocado") px.rect(Math.round(cx - r * 0.55), Math.round(cy - r * 0.38), 2, 2, "#fff8e0");
  };

  // ---- paper bag with a clear window in its front; c = 0 open, 1 scrunched shut
  const WB = [0, 0, 0, -1, -1, 0, 0, 1, 1, 0, 0, 0, -1, 0, 0, 0];
  const JG = [0, 1, 2, 1, 0, -1, 0, 1];
  const bagGeo = (b, c) => {
    const hw = y => {
      const shut = y < b.ny ? 6 + (b.ny - y) * 1.1 : 6 + (b.H - 6) * Math.sin(clamp((y - b.ny) / 15, 0, 1) * Math.PI / 2);
      return lerp(b.H, shut, c);
    };
    const wob = (y, o) => y < b.yb - 4 ? WB[((y >> 2) + o) & 15] : 0;
    return {
      hw, top: Math.round(lerp(b.to, b.tc, c)),
      L: y => Math.round(b.cx - hw(y)) + wob(y, 0),
      R: y => Math.round(b.cx + hw(y)) + wob(y, 5),
      tooth: x => Math.abs(((x + 200) % 4) - 2)
    };
  };
  const bagBack = (b, c) => {
    const g = bagGeo(b, c), tb = g.top - Math.round(4 * (1 - c));
    px.ellipse(b.cx, b.yb + 1, b.H + 3, 2, TABD);
    px.outlined(() => {
      for (let y = tb; y <= b.yb; y++) for (let x = g.L(y) + 1; x < g.R(y); x++) {
        if (y < tb + g.tooth(x)) continue;
        px.set(x, y, y < g.top + 2 ? "#96683e" : "#6a4836");
      }
    });
  };
  const bagFront = (b, c) => {
    const g = bagGeo(b, c);
    px.outlined(() => {
      for (let y = g.top; y <= b.yb; y++) {
        const l = g.L(y), r = g.R(y), h = Math.max(1, g.hw(y));
        const win = (x, e) => p4((x - b.cx) / (b.ww + e)) + p4((y - b.wy) / (b.wh + e)) < 1;
        for (let x = l; x <= r; x++) {
          if (y < g.top + g.tooth(x) || win(x, 0)) continue;
          const k = (x - b.cx) / h, d = Math.min(x - l, r - x);
          let col = k < -0.3 ? "#e2b982" : k > 0.45 ? "#b98650" : "#d0a068";
          if (win(x, 2)) col = "#f6e3c0";
          else if (c > 0.4 && y < b.ny + 8 + JG[(x + 3) & 7]) {
            const f = fract((k + 1) * 3.5);
            col = f < 0.32 ? "#ecc894" : f > 0.7 ? "#96683e" : "#d0a068";
            if (c > 0.6 && (y === b.ny || y === b.ny + 1)) col = f < 0.4 ? "#96683e" : "#6f4a2e";
          }
          else if (y > b.yb - 2) col = "#96683e";
          else if (y < g.top + g.tooth(x) + 1) col = "#ecc894";
          else if (d < 6 && Math.floor((y + d) / 9) % 3 !== 1) {
            const e = (y + d) % 9;
            if (e === 0) col = "#96683e"; else if (e === 1) col = "#ecc894";
          }
          px.set(x, y, col);
        }
      }
    });
    // shine on the clear window: nothing gets out this way
    const gx = Math.round(b.cx + b.ww - 11), gy = Math.round(b.wy - b.wh + 3);
    px.line(gx, gy, gx + 7, gy + 7, "#ffffff", 2);
    px.line(gx + 5, gy, gx + 8, gy + 3, "#ffffff");
  };

  if (scene === 0) {
    bg(50);
    px.ellipse(25, 56, 18, 2, TABD);
    px.ellipse(63, 56, 14, 2, TABD);
    px.ellipse(91, 56, 13, 2, TABD);
    const more = px.ease(0.6, 0.84);
    bunch(19, 23, 17, 5.4, [1, 1, 1], 4 + 5 * more, "#b8a040");
    fruit("tomato", 91, 55, 11, lerp(0.05, 0.62, px.ease(0.3, 0.85)));
    fruit("tomato", 63, 55, 11, lerp(0.62, 1, px.ease(0.1, 0.6)));
    gas([
      ...plume(arc(33, 34, 88, 33, 10.5), 16, 2.6 + 0.6 * more),
      ...plume(arc(37, 36, 60, 34, 9), 8, 2.4 + 0.6 * more, 2, 0.13)
    ]);
    px.label("gas", 96, 22);
  }

  else if (scene === 1) {
    bg(47);
    px.ellipse(53, 57, 33, 2, TABD);
    banana(53, -2, 46, 155, 25, 13.4, ripeAt(px.ease(0.4, 0.85)), 0, true);
    const spread = 1.2 * px.ease(0.02, 0.42), rise = 1.2 * px.ease(0.12, 0.42);
    const B = [];
    for (const s of [-1, 1]) {
      B.push(...plume(p => onBanana(53, -2, 46, 155, 25, 0.5 + s * (0.21 * p - 0.02), -4.8), 6, 2.9, spread, 0.1));
      B.push(...plume(p => onBanana(53, -2, 46, 155, 25, 0.5 + s * (0.19 * p - 0.01), 5), 6, 2.3, spread, 0.08));
      const a = onBanana(53, -2, 46, 155, 25, 0.5 + s * 0.11, -5);
      B.push(...plume(p => [lerp(a[0], 53 + s * 15, p) + 1.6 * Math.sin(p * 6), lerp(a[1], 11, p)], 8, 2.6, rise, 0.1));
    }
    gas(B);
    if (t > 0.2) px.label("gas", 53, 19);
  }

  else if (scene === 2) {
    bg(47);
    px.ellipse(53, 57, 33, 2, TABD);
    const g = Math.pow(Math.min(1, t / 0.76), 2), k = 0.27 + 0.73 * g, f = frontOf(k);
    banana(53, -2, 46, 155, 25, 13.4, ripeAt(k), 9 * px.ease(0.77, 0.86));
    const B = [], big = clamp((g - 0.2) / 0.5, 0, 1);
    const top = u => onBanana(53, -2, 46, 155, 25, u, -13.4 * prof(u) - 1);
    for (const s of [-1, 1]) {
      const land = top(0.5 + s * Math.min(0.36, f + 0.04));
      const a = top(0.5 + s * f * 0.25), b = top(0.5 + s * 0.04);
      B.push(...plume(arc(a[0], a[1], land[0], land[1], 7 + 6 * g), 10, 1.9 + 1.3 * g, 2, 0.11));
      if (big > 0) B.push(...plume(arc(b[0], b[1], land[0], land[1], 10 + 8 * g), 14, 3.2 * big, 2, 0.09));
    }
    gas(B);
  }

  else if (scene === 3) {
    bg(47);
    px.ellipse(18, 57, 15, 2, TABD);
    px.ellipse(45, 56, 12, 2, TABD);
    px.ellipse(68, 56, 12, 2, TABD);
    px.ellipse(92, 56, 12, 2, TABD);
    bunch(16, 29, 14, 5.4, [1, 1], 5, "#b8a040");
    fruit("apple", 45, 55, 10, 0.97 * px.ease(0.4, 0.66));
    fruit("tomato", 68, 55, 10, px.ease(0.48, 0.77));
    fruit("avocado", 92, 55, 15, 0.97 * px.ease(0.54, 0.85));
    const go = 1.2 * px.ease(0.02, 0.52);
    gas([
      ...plume(arc(22, 30, 86, 31, 14), 20, 3, go * 0.95, 0.08),
      ...plume(arc(22, 31, 64, 34, 11), 14, 2.7, go * 1.1, 0.1),
      ...plume(arc(23, 32, 38, 36, 7), 6, 2.3, go * 1.3, 0.13)
    ]);
    px.label("avocado", 87, 11);
  }

  else if (scene === 4) {
    bg(49);
    const B = { cx: 53, H: 37, to: 17, tc: 4, ny: 12, yb: 57, ww: 32, wy: 38, wh: 16 };
    const c = px.ease(0.15, 0.31), ripe = px.ease(0.44, 0.85);
    bagBack(B, c);
    // open: the gas drifts up and away, and is gone before the neck shuts
    const out = 1 - px.ease(0.06, 0.16);
    if (out > 0.05) gas(plume(p => [50 + 2.2 * Math.sin(p * 6), lerp(33, 4, p)], 10, 3.2 * out, 2, 0.12));
    // shut: it stays, and fills the bag round the fruit
    gas(cloud([[46, 28, 4.6], [54, 26, 5], [62, 28, 5], [70, 26, 5], [78, 29, 4.8], [63, 34, 4.4], [82, 36, 4], [43, 36, 4],
      [72, 33, 4.4], [27, 28, 3.6], [63, 42, 3.4], [33, 25, 3.4], [83, 47, 3], [25, 48, 3]], 40, 36, 0.27, 0.62));
    banana(46, 38, 16, 245, 115, 5.4, YELLOW, 6);
    fruit("tomato", 73, 53, 9, ripe);
    fruit("apple", 52, 53, 9.6, 0.97 * ripe);
    bagFront(B, c);
  }

  else if (scene === 5) {
    bg(49);
    const B = { cx: 81, H: 22, to: 18, tc: 5, ny: 13, yb: 57, ww: 18.5, wy: 38, wh: 15.5 };
    const up = px.ease(0.05, 0.25), over = px.ease(0.18, 0.44), down = px.ease(0.5, 0.65);
    const c = px.ease(0.65, 0.75), R = 13;
    const mx = lerp(lerp(42, 78, over), 68, down), my = lerp(lerp(51, 10, up), 38, down);
    const turn = sm(down / 0.7), m = (90 + 90 * turn) * D;
    const theBanana = () => banana(mx - R * Math.cos(m), my - R * Math.sin(m), R, 155 + 90 * turn, 25 + 90 * turn, 4.4, YELLOW, 6);
    px.ellipse(15, 55, 12, 2, TABD);
    if (up < 0.6) px.ellipse(42, 56, 13 - 8 * up, 2, TABD);
    fruit("tomato", 15, 54, 9, 0);
    bagBack(B, c);
    gas(cloud([[74, 28, 4], [82, 27, 4.4], [90, 28, 4.4], [96, 32, 3.8], [82, 34, 4], [77, 39, 3.4], [66, 27, 3.2], [91, 34, 3.8], [97, 46, 2.8]], 72, 38, 0.6, 0.8));
    fruit("tomato", 88, 53, 8.6, px.ease(0.67, 0.85));
    if (down > 0) theBanana();
    bagFront(B, c);
    if (down <= 0) theBanana();
    const near = 1 - px.ease(0.03, 0.13);
    if (near > 0.05) gas(plume(arc(40, 44, 20, 34, 9), 8, 2.5 * near, 2, 0.12));
  }

  else {
    bg(49);
    px.ellipse(23, 57, 17, 2, TABD);
    px.ellipse(77, 57, 20, 2, TABD);
    bunch(70, 20, 18, 5.4, [0.999 * px.ease(0.24, 0.62), 0.999 * px.ease(0.36, 0.76), 0.62 * px.ease(0.5, 0.85)], 0, "#8a9a3c");
    banana(23, 31, 19, 155, 25, 6.4, YELLOW, 9);
    const go = 1.2 * px.ease(0.02, 0.44);
    gas([
      ...plume(arc(22, 41, 90, 33, 25), 24, 3, go * 0.95, 0.07),
      ...plume(arc(25, 42, 58, 28, 11), 12, 2.9, go * 1.05, 0.1),
      ...plume(arc(29, 42, 56, 42, 9), 8, 2.4, go * 1.2, 0.12)
    ]);
    px.label("gas", 17, 19);
  }
}
