// "Why does popcorn pop?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does popcorn pop?', title = 'POP!';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Popcorn pops because water inside each kernel turns to steam, which can\'t get out until the shell splits.',
  'A kernel has a hard, tight shell. Packed inside is starch, along with a tiny drop of water.',
  'So when you heat it, that water gets hot enough to boil, and the starch turns soft and gooey.',
  'Steam wants far more room than water, but the shell holds it in, like the lid on a pressure cooker.',
  'At about 180 Celsius, or 356 Fahrenheit, the shell gives way. The steam swells suddenly, puffing the soft starch outwards.',
  'That foam of starch cools almost at once and sets firm, which gives you the white, crunchy fluff.',
  'And those hard ones left at the bottom? Often their shells leaked, or they\'d too little water to pop.'
];
export const seconds = [6.1, 6.8, 6.1, 6.5, 11.6, 6.1, 5.9];

export function draw(scene, t, px) {
  const INK = "#1a1a24", sec = px.seconds;
  const ease = (a, b) => px.ease(a, b);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hash = (i, j) => {
    const q = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
    return q - Math.floor(q);
  };

  // a clean round disc, n cells from its middle cell to its edge
  function disc(x, y, n, c) {
    if (n < 0) return;
    const X = Math.floor(x), Y = Math.floor(y);
    for (let j = -n; j <= n; j++) {
      const w = Math.floor(Math.sqrt(Math.max(0, n * n + 0.8 * n - j * j)));
      px.rect(X - w, Y + j, 2 * w + 1, 1, c);
    }
  }

  // ---------- the setting ----------
  function background(cy, ry) {
    px.rect(0, 0, 107, 61, "#4b7d92");
    px.ellipse(53.5, cy, 50, ry, "#5a8fa3");
  }

  function pan(y0, thick, heat) {
    const under = y0 + thick;
    px.rect(0, under, 107, 61 - under, "#3b2734");
    const room = 60 - under;
    if (heat > 0.02) {
      const cols = ["#e2511d", "#ff9a2a", "#ffe069"], size = [1, 0.68, 0.36];
      for (let l = 0; l < 3; l++) {
        for (let x = 0; x < 107; x++) {
          const i = Math.floor(x / 10);
          const fx = (x - i * 10 + 0.5 - 5) / 5;
          const d = Math.abs(fx - 0.22 * Math.sin(sec * 2.1 + i * 1.7));
          const tall = room * (0.86 + 0.14 * Math.sin(sec * 2.7 + i * 2.3));
          const h = Math.round(heat * size[l] * tall * (1 - Math.pow(Math.min(1, d), 1.7)) + (l === 0 ? heat : 0));
          if (h > 0) px.rect(x, 61 - h, 1, h, cols[l]);
        }
      }
    }
    px.rect(0, y0, 107, thick, "#555a69");
    px.rect(0, y0, 107, 1, INK);
    px.rect(0, y0 + 1, 107, 1, heat > 0.5 ? "#d07a52" : "#8d93a3");
    px.rect(0, y0 + thick - 1, 107, 1, INK);
  }

  // ---------- steam in the air ----------
  function puff(x, y, r) {
    const n = Math.round(r);
    if (n < 1) return;
    if (n === 1) { disc(x, y, 1, "#e4f4f8"); return; }
    disc(x, y, n, "#a9cfdb");
    disc(x - 1, y - 1, n - 1, "#e4f4f8");
  }

  // steam streaming away on every side of the burst
  function steamOut(cx, cy, s, str, minY) {
    if (str < 0.05) return;
    const dirs = [-2.95, -0.22, -2.55, -0.58, -3.2, 0.06, -2.3, -0.85];
    for (let i = 0; i < dirs.length; i++) {
      const p = (sec * 0.28 + i * 0.37) % 1;
      const r = 5 * s * str * Math.pow(Math.sin(Math.PI * p), 0.7);
      const x = cx + Math.cos(dirs[i]) * (34 + 22 * p) * s;
      const y = cy + Math.sin(dirs[i]) * (20 + 14 * p) * s;
      puff(x, Math.max(minY + r + 1, y), r);
    }
  }

  // steam spurting from the first gap at the top of the shell
  function gapJet(cx, top, s, str) {
    if (str < 0.05) return;
    for (let i = 0; i < 6; i++) {
      const p = (sec * 0.55 + i / 6) % 1, side = i % 2 ? 1 : -1;
      puff(cx + side * p * 22 * s, top - 2 * Math.sin(Math.PI * p), str * s * (1.4 + 2.6 * Math.sin(Math.PI * p)));
    }
  }

  // steam drifting up off something hot
  function steamRise(str) {
    if (str < 0.05) return;
    const xs = [9, 97, 19, 88, 49];
    for (let i = 0; i < xs.length; i++) {
      const p = (sec * 0.22 + i * 0.29) % 1;
      puff(xs[i] + 2 * Math.sin(p * 5 + i), 25 - 30 * p, 4.4 * str * Math.sin(Math.PI * p));
    }
  }

  // ---------- the kernel ----------
  // half width of a kernel: round crown (v = 0), narrow tip (v = 1)
  function kw(v) {
    if (v < 0 || v > 1) return -1;
    if (v < 0.38) {
      const q = (0.38 - v) / 0.38;
      return Math.sqrt(Math.max(0, 1 - q * q));
    }
    const u = (v - 0.38) / 0.62;
    const round = 1 - 0.8 * Math.pow(u, 1.7);
    const waist = 0.2 + 0.4 * (Math.cos(Math.PI * u) + 1);
    return round * 0.6 + waist * 0.4;
  }

  function makeK(cx, top, H, R, bulge = 0) {
    return { cx, top: top - H * bulge, H: H * (1 + bulge), R: R * (1 + bulge), th: 4 * H / 43, s: H / 43 };
  }

  // nearest seeds of a jittered honeycomb, for grains and foam holes
  function comb(X, Y, sx, sy, jit) {
    let d1 = 99, d2 = 99, bx = 0, by = 0;
    const j0 = Math.floor(Y / sy);
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      const off = (j & 1) * 0.5, i0 = Math.floor(X / sx - off);
      for (let i = i0 - 1; i <= i0 + 1; i++) {
        const h = hash(i, j), g = hash(i + 31, j + 17);
        const dx = X - (i + 0.5 + off + (h - 0.5) * jit) * sx;
        const dy = Y - (j + 0.5 + (g - 0.5) * jit) * sy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) { d2 = d1; d1 = d; bx = dx; by = dy; }
        else if (d < d2) d2 = d;
      }
    }
    return { d1, d2, dx: bx, dy: by };
  }

  // hard packed grains, melting from the bottom up into slow, glossy goo
  function starch(lx, ly, H, melt) {
    const front = -(H + 5) * melt + 1.8 * Math.sin(lx * 0.4 + sec * 1.2);
    if (melt > 0.01 && (melt > 0.99 || ly > front)) {
      if (melt < 0.99 && ly < front + 1.3) return "#fff0bd";
      const w = Math.sin(lx * 0.24 + 1.7 * Math.sin(ly * 0.17 + sec * 0.4)) *
        Math.sin(ly * 0.23 + 1.4 * Math.sin(lx * 0.15 - sec * 0.3) + 1);
      return w > 0.68 ? "#fff0bd" : w < -0.68 ? "#e6be68" : "#f4d68c";
    }
    const c = comb(lx, ly, 6.8, 6, 0.45);
    if (c.d2 - c.d1 < 1.1) return "#c9ad76";
    const k = c.dx + c.dy;
    return k < -2 ? "#fffaea" : k > 2.3 ? "#e3d0a0" : "#f3e6c4";
  }

  function shellTone(lx, v, R, front) {
    if (front) {
      const a = (lx + 0.42 * R) / (0.17 * R), b = (v - 0.21) / 0.075;
      if (a * a + b * b < 1) return "#fff2c0";
    }
    if (v > 0.93) return lx > R * 0.08 ? "#c79a5c" : "#ecc98c";
    const d = Math.hypot((lx + 0.34 * R) / R, (v - 0.26) / 0.62);
    return d < 0.46 ? "#ffd052" : d < 0.86 ? "#f5b02e" : d < 1.13 ? "#d98420" : "#a9591a";
  }

  // o: a = how far the halves have swung open, hole = how far the front is cut away
  function kernel(K, o) {
    const { cx, top, H, R, th } = K, tip = top + H, a = o.a || 0;
    const aL = a, aR = a * 0.92, sep = o.sep || [0, 0];
    const hole = o.hole === undefined ? 1 : o.hole;
    const ih = H - th * 2.2, mid = -H * 0.55;
    const inner = (lx, ly, g) => {
      const w = kw((ly + H - th + g) / (ih + 2 * g));
      return w > 0 && Math.abs(lx) <= (R - th + g) * w;
    };
    const jags = [0, 1, -0.6, 0.8, -1, 0.3];
    px.outlined(() => {
      const shell = [];
      if (a > 0.001 && sep[1] - sep[0] < 1) {
        const L = H * 0.84;
        px.poly([
          [cx - 1, tip - 4], [cx - Math.sin(aL) * L - 2, tip - Math.cos(aL) * L],
          [cx + Math.sin(aR) * L + 2, tip - Math.cos(aR) * L], [cx + 1, tip - 4]
        ], o.fill || "#f4d68c");
      }
      const reach = a > 0.001 ? R * 2.3 + 6 : R + 2;
      const x0 = Math.max(0, Math.floor(cx - reach)), x1 = Math.min(106, Math.ceil(cx + reach));
      const y0 = Math.max(0, Math.floor(top - 3)), y1 = Math.min(60, Math.ceil(tip) + (a > 0.1 ? 9 : 2));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const Y = y + 0.5 - tip;
        for (let s = -1; s <= 1; s += 2) {
          const X = x + 0.5 - cx - (s < 0 ? sep[0] : sep[1]);
          const ang = s < 0 ? -aL : aR, co = Math.cos(ang), si = Math.sin(ang);
          const lx = X * co + Y * si, ly = -X * si + Y * co;
          const v = (ly + H) / H;
          if (v < 0 || v > 1) continue;
          const j = jags[Math.abs(Math.floor(ly / 2)) % 6];
          if ((s < 0) !== (lx + j < 0)) continue;
          if (Math.abs(lx) > R * kw(v)) continue;
          const hx = hole > 0.01 ? lx / hole : 0, hy = hole > 0.01 ? (ly - mid) / hole + mid : 0;
          if (hole > 0.01 && inner(hx, hy, 0)) {
            px.set(x, y, o.fill || starch(lx, ly, H, o.melt || 0));
          } else {
            let c = shellTone(lx, v, R, hole < 0.98);
            if (hole > 0.01 && inner(hx, hy, 1.2)) c = "#7a3f17";
            if (o.crack && v < o.crack * 0.2 && Math.abs(lx + j) < 0.9) c = "#4a2410";
            if (o.leak && v < 0.44) {
              const z = Math.abs((((ly * 0.16) % 2) + 2) % 2 - 1) * 5 - 2.5;
              const d = Math.abs(lx - R * 0.26 - z);
              if (hole > 0.6) {
                if (d < 1.5) c = "#e4f4f8";
                else if (d < 2.6) c = "#4a2410";
              } else if (d < 1) c = "#4a2410";
            }
            shell.push([x, y, c]);
          }
          break;
        }
      }
      if (o.inside) o.inside();
      for (const q of shell) px.set(q[0], q[1], q[2]);
    });
  }

  // ---------- water and steam inside ----------
  function bubble(x, y, r) {
    if (r < 0.6) return;
    const n = Math.max(1, Math.round(r - 0.4));
    if (n === 1) { disc(x, y, 1, "#e3f3f8"); return; }
    disc(x, y, n, "#6fa3c2");
    disc(x, y, n - 1, "#d3eaf3");
    if (n > 2) {
      disc(x - 0.5, y - 0.5, n - 2, "#e9f6fa");
      const g = Math.floor(n * 0.45);
      px.rect(Math.floor(x) - g, Math.floor(y) - g, 2, 1, "#ffffff");
      px.rect(Math.floor(x) - g, Math.floor(y) - g + 1, 1, 1, "#ffffff");
    }
  }

  function drop(cx, cy, r, boil) {
    const n = Math.round(r - 0.3);
    if (n < 1) return;
    const X = Math.floor(cx), Y = Math.floor(cy);
    const inD = (dx, dy) => {
      if (dy >= 0) return dx * dx + dy * dy <= n * n + 0.8 * n;
      const k = 1 + dy / (1.85 * n);
      return k > 0 && Math.abs(dx) <= (n + 0.2) * k;
    };
    for (let dy = -2 * n - 1; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) {
      if (!inD(dx, dy)) continue;
      const edge = !inD(dx - 1, dy) || !inD(dx + 1, dy) || !inD(dx, dy - 1) || !inD(dx, dy + 1);
      let c = dx + dy > n * 0.6 ? "#2f86cc" : "#4aa8ea";
      if (n > 2 && dx < -n * 0.25 && dx > -n * 0.7 && dy > -n * 0.4 && dy < n * 0.4) c = "#c6ecff";
      if (edge && n > 1) c = "#1d5590";
      px.set(X + dx, Y + dy, c);
    }
    if (boil > 0.1 && n > 2) {
      for (let i = 0; i < 4; i++) {
        const p = (sec * 0.6 + i / 4) % 1;
        const bx = X + [-0.4, 0.35, 0, 0.5][i] * n * (1 - p * 0.6), by = Y + n * 0.5 - p * n * 1.3;
        const big = boil > 0.6 && i % 2 === 0 ? 2 : 1;
        px.rect(Math.floor(bx), Math.floor(by), big, big, "#eefaff");
      }
    }
  }

  // small bubbles setting off from the drop
  function simmer(K, str) {
    if (str < 0.05) return;
    const cy = K.top + K.H * 0.5;
    for (let i = 0; i < 6; i++) {
      const p = (sec * 0.3 + i / 6) % 1;
      const ang = [-2.35, -0.8, -2.9, -0.25, -1.95, -1.2][i];
      const d = (8 + 6 * p) * K.s;
      bubble(K.cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, str * K.s * 3.4 * Math.sin(Math.PI * p));
    }
  }

  // where the grown steam bubbles sit: packed tight, pressing on the shell
  const BUBBLES = [
    [0, 0.44, 5], [0, 0.15, 5], [-1, 0.47, 5], [1, 0.47, 5], [-0.85, 0.2, 4.6],
    [0.85, 0.2, 4.6], [0, 0.72, 4], [-1, 0.7, 4], [1, 0.7, 4], [0, 0.9, 2.5]
  ];

  function steam(K, e) {
    const n = BUBBLES.length, ih = K.H - K.th * 2.2;
    const sx = K.cx, sy = K.top + K.H * 0.52;
    for (let i = 0; i < n; i++) {
      let k = clamp(e * 1.7 - 0.7 * i / n);
      k = k * k * (3 - 2 * k);
      if (k < 0.03) continue;
      const b = BUBBLES[i], big = b[2] * K.s, r = big * (0.3 + 0.7 * k);
      const tx = K.cx + b[0] * ((K.R - K.th) * kw(b[1]) - big), ty = K.top + K.th + b[1] * ih;
      const dx = tx - sx, dy = ty - sy, len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const push = 0.7 * k * Math.sin(sec * 2.6 + i * 1.9);
      bubble(sx + dx * k + dx / len * push, sy + dy * k + dy / len * push, r);
    }
  }

  // ---------- the popped flake ----------
  // tones from hot and gooey to cool and set
  const FOAM = [
    ["#fff3c4", "#f5dc98", "#d9ac5a"],
    ["#fff8da", "#f7e5b4", "#dcb878"],
    ["#fffcee", "#f8ecd0", "#dac292"],
    ["#ffffff", "#f7f0de", "#d8c9a4"]
  ];
  const tones = v => FOAM[Math.round(3 * clamp(v))];

  // ragged lobes round a middle, back ones first
  const LOBES = [
    [-40, 5, 7], [-29, -17, 9], [-36, -6, 10], [3, -17, 8], [-14, -21, 11], [43, 3, 7],
    [20, -20, 12], [36, -9, 11], [33, 9, 8], [-28, 10, 9], [27, 2, 8],
    [-19, -5, 12], [15, -2, 13], [-13, 14, 8], [11, 15, 8], [-3, 5, 11]
  ];

  // o: fx, fy, fr = scales; val(d) = how set it is, d = 0 outside to 1 at the heart;
  // stm = steam bubble still in each lobe; part, face, dx = a piece snapped off
  function foam(cx, cy, o) {
    const L = LOBES.map((l, i) => {
      const n = Math.max(1, Math.round(l[2] * o.fr - 0.3 + (o.wob || 0) * Math.sin(sec * 3 + i * 1.7)));
      const d = 1 - Math.min(1, Math.hypot(l[0], l[1] * 1.6) / 42);
      return {
        x: Math.floor(cx + l[0] * o.fx), y: Math.floor(cy + l[1] * o.fy), n,
        rr: n * n + 0.8 * n, c: tones(o.val(d))
      };
    });
    let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
    for (const l of L) {
      x0 = Math.min(x0, l.x - l.n); x1 = Math.max(x1, l.x + l.n);
      y0 = Math.min(y0, l.y - l.n); y1 = Math.max(y1, l.y + l.n);
    }
    y0 = Math.max(0, y0); y1 = Math.min(60, y1);
    const part = o.part || 0, shift = Math.round(o.dx || 0), zig = [0, 1, 2, 1, 0, -1, -2, -1];
    px.outlined(() => {
      for (let y = y0; y <= y1; y++) {
        const split = Math.floor(cx) + 1 + zig[Math.floor(y / 2) % 8];
        for (let x = x0; x <= x1; x++) {
          if (part < 0 && x >= split) break;
          if (part > 0 && x < split) continue;
          let hit = null, under = false;
          for (let i = L.length - 1; i >= 0; i--) {
            const l = L[i], dx = x - l.x, dy = y - l.y;
            if (dx * dx + dy * dy > l.rr) continue;
            if (hit) { under = true; break; }
            hit = l;
          }
          if (!hit) continue;
          const dx = x - hit.x, dy = y - hit.y, n = hit.n, dist = Math.sqrt(dx * dx + dy * dy);
          const q = Math.hypot(dx + 0.3 * n, dy + 0.35 * n) / n;
          let c = q < 0.5 ? hit.c[0] : q < 1.03 ? hit.c[1] : hit.c[2];
          if (under && dist > n - 0.6) c = hit.c[2];
          const sr = o.stm ? n * 0.62 * o.stm : 0;
          if (sr > 1.4 && dist < sr) {
            c = dist > sr - 1 ? "#6fa3c2" : dx + dy < -sr * 0.7 ? "#ffffff" : "#d3eaf3";
          }
          if (part < 0 && o.face > 0.05) {
            const h = (y - (cy - 4.5 * o.fy)) / (20.5 * o.fy);
            const w = Math.abs(h) < 1 ? 18 * o.face * Math.sqrt(1 - h * h) : 0;
            const f = split - x;
            if (f <= w) {
              if (f > w - 1.2) c = "#d8c9a4";
              else {
                const m = comb(x - cx, y - cy, 6, 5.4, 0.4);
                c = m.d1 < 2.1 ? (m.dx + m.dy < -0.9 ? "#9c8558" : "#cdb888") : "#fffdf2";
              }
            }
          }
          px.set(x + shift, y, c);
        }
      }
    }, o.line || INK);
  }

  // kernel from "shut and full of steam" to "popped", shared by scenes 0, 4 and 5
  function burst(K, o) {
    const e = o.e, fs = o.fs, tip = K.top + K.H, lift = 7 * K.s * e;
    const low = tones(o.val(0.7))[2];
    kernel(Object.assign({}, K, { top: K.top - lift }), {
      a: o.a, sep: o.sep, melt: o.melt, crack: o.crack, fill: e > 0.25 ? low : null,
      inside: () => { if (e < 0.25 && o.inside) o.inside(); }
    });
    if (e < 0.02) return;
    const from = K.top + K.H * 0.46, cy = from + (tip - 22.7 * fs - from) * e;
    const f = {
      fx: fs * (0.42 + 0.58 * Math.pow(e, 1.4)) * (1 + ((o.wide || 1) - 1) * e),
      fy: fs * (0.45 + 0.55 * e), fr: fs * (o.fat || 1) * (0.42 + 0.58 * e),
      val: o.val, wob: o.wob, stm: o.stm || 0, line: e < 0.18 ? low : INK
    };
    const sep = o.sep || [0, 0];
    if (sep[1] - sep[0] < 1) foam(K.cx, cy, f);
    else {
      foam(K.cx, cy, Object.assign({}, f, { part: -1, dx: sep[0], face: o.face }));
      foam(K.cx, cy, Object.assign({}, f, { part: 1, dx: sep[1] }));
    }
  }

  // ---------- the scenes ----------
  if (scene === 0) {
    background(47, 26);
    pan(52, 3, 1);
    const e = ease(0.65, 0.83);
    const strain = ease(0.42, 0.6) * (1 - ease(0.62, 0.7));
    const K = makeK(53.5, 20, 32, 17.5, 0.02 * strain);
    gapJet(53.5, 22, 0.65, ease(0.58, 0.64) * (1 - ease(0.7, 0.78)));
    steamOut(53.5, 38, 0.82, ease(0.7, 0.84), 19);
    burst(K, {
      a: 0.07 * ease(0.58, 0.65) + 0.93 * ease(0.66, 0.84), e,
      fs: 0.6, wide: 1.25, fat: 1.1, melt: ease(0.05, 0.4), crack: ease(0.5, 0.58),
      val: () => ease(0.7, 0.85), wob: 0.25, stm: 1 - ease(0.74, 0.85),
      inside: () => {
        simmer(K, ease(0.12, 0.2) * (1 - ease(0.26, 0.34)));
        steam(K, ease(0.24, 0.56));
        drop(K.cx, K.top + K.H * 0.56, 4 * (1 - ease(0.26, 0.46)), 1);
      }
    });
    return;
  }

  if (scene === 1) {
    background(28, 30);
    pan(49, 5, 0);
    // drops the last little way and knocks on the pan
    const fall = -4 * (1 - ease(0, 0.06)) - 2 * Math.sin(Math.PI * clamp((t - 0.06) / 0.07));
    const K = makeK(53.5, 6 + Math.round(fall), 43, 22);
    kernel(K, {
      hole: ease(0.38, 0.55), melt: 0,
      inside: () => drop(K.cx, K.top + 23.5, 4.8 * ease(0.68, 0.8), 0)
    });
    if (t > 0.16) {
      px.line(27, 38, 37, 34, INK);
      px.rect(37, 33, 2, 2, INK);
      px.label("shell", 16, 40);
    }
    if (t > 0.55) {
      px.line(77, 38, 65, 33, INK);
      px.rect(64, 32, 2, 2, INK);
      px.label("starch", 90, 40);
    }
    return;
  }

  if (scene === 2) {
    background(28, 30);
    pan(49, 5, ease(0, 0.17));
    const K = makeK(53.5, 6, 43, 22);
    const boil = ease(0.2, 0.5);
    kernel(K, {
      melt: ease(0.45, 0.84),
      inside: () => {
        simmer(K, ease(0.36, 0.6));
        drop(K.cx, K.top + 23.5, 4.8 + boil, boil);
      }
    });
    return;
  }

  if (scene === 3) {
    background(28, 30);
    pan(49, 5, 1);
    const strain = ease(0.4, 0.7);
    const K = makeK(53.5, 6, 43, 22, 0.045 * strain + 0.014 * strain * Math.sin(sec * 2.6));
    kernel(K, {
      melt: 1,
      inside: () => {
        simmer(K, 1 - ease(0, 0.1));
        steam(K, ease(0.04, 0.62));
        drop(K.cx, K.top + 23.5, 5.8 * (1 - ease(0.05, 0.34)), 1);
      }
    });
    if (t > 0.5) {
      px.line(78, 38, 68, 29, INK);
      px.rect(67, 28, 2, 2, INK);
      px.label("steam", 90, 40);
    }
    return;
  }

  if (scene === 4) {
    background(28, 30);
    pan(49, 5, 1);
    const shut = 1 - ease(0.36, 0.44);
    const K = makeK(53.5, 6, 43, 22, shut * (0.045 + 0.02 * ease(0, 0.34) + 0.014 * Math.sin(sec * 3.4)));
    steamOut(53.5, 28, 1, ease(0.6, 0.8), 0);
    burst(K, {
      a: 0.07 * ease(0.34, 0.44) + 0.93 * ease(0.53, 0.79),
      e: ease(0.51, 0.79), fs: 0.88, melt: 1, crack: ease(0.17, 0.34),
      val: () => 0, wob: 0.6, stm: 1 - ease(0.68, 0.84),
      inside: () => steam(K, 1)
    });
    gapJet(53.5, 5, 1, ease(0.36, 0.42) * (1 - ease(0.52, 0.6)));
    return;
  }

  if (scene === 5) {
    background(28, 30);
    pan(49, 5, 1 - ease(0, 0.2));
    const K = makeK(53.5, 6, 43, 22);
    const p = ease(0.14, 0.62), snap = ease(0.67, 0.77);
    steamRise(1 - ease(0.2, 0.55));
    burst(K, {
      a: 1, e: 1, fs: 0.88, melt: 1,
      wob: 0.8 * (1 - ease(0.15, 0.45)),
      val: d => p * 1.8 - d * 0.8,
      sep: [Math.round(-6 * snap), Math.round(5 * snap)], face: snap
    });
    // crisp crumbs from the break
    if (snap > 0.5) {
      const f = ease(0.7, 0.83);
      const crumbs = [[50, 18, 46, 3], [56, 10, 47, 2], [54, 26, 47, 2]];
      for (const c of crumbs) {
        const y = Math.round(c[1] + (c[2] - c[1]) * f * f);
        px.outlined(() => {
          px.rect(c[0], y, c[3], 2, "#f7f0de");
          px.set(c[0], y, "#ffffff");
        });
      }
    }
    return;
  }

  // scene 6: the two that stayed hard
  background(28, 30);
  pan(49, 5, 1);
  const A = makeK(28.5, 11, 38, 19.4), B = makeK(78.5, 11, 38, 19.4);
  const openA = ease(0.34, 0.47), openB = ease(0.6, 0.74);
  const leak = ease(0.4, 0.52);
  const mouthX = A.cx + A.R * 0.26 + 1.5, mouthY = A.top + 1;
  kernel(A, {
    hole: openA, melt: 1, leak: true,
    inside: () => {
      if (openA < 0.3) return;
      const dx = A.cx - 5, dy = A.top + 25.5;
      for (let i = 0; i < 4; i++) {
        const p = (sec * 0.3 + i / 4) % 1;
        const sx = dx + 3, sy = dy - 9;
        bubble(sx + (mouthX - sx) * p + 1.5 * Math.sin(p * 6), sy + (mouthY + 3 - sy) * p, leak * (1.4 + 1.2 * Math.sin(Math.PI * p)));
      }
      drop(dx, dy, 5 - 1.8 * ease(0.45, 0.84), 1);
    }
  });
  if (leak > 0.05) {
    for (let i = 0; i < 5; i++) {
      const p = (sec * 0.32 + i / 5) % 1;
      puff(mouthX + 2.5 * Math.sin(p * 4 + i) * p + p * 6, mouthY - 1 - p * 13, leak * (1 + 2.8 * p));
    }
  }
  kernel(B, {
    hole: openB, melt: 0,
    inside: () => {
      if (openB > 0.3) drop(B.cx, B.top + B.H * 0.55, 1.4, 0);
    }
  });
  // the popped ones are lifted away and the hard ones are left behind
  const popped = [[53, 17, 0.42, 0.02], [17, 13, 0.36, 0.05], [90, 14, 0.36, 0.08]];
  for (const f of popped) {
    const up = ease(f[3], f[3] + 0.2);
    if (up < 0.99) {
      foam(f[0], f[1] - 40 * up, { fx: f[2], fy: f[2], fr: f[2] * 1.08, val: () => 1 });
    }
  }
  if (t > 0.72) px.label("dry", 98, 43);
}
