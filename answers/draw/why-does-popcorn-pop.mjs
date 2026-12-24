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
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = v => { const k = clamp(v); return k * k * (3 - 2 * k); };
  const tri = a => Math.abs((((a % 2) + 2) % 2) - 1);
  const hash = (i, j) => {
    const q = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
    return q - Math.floor(q);
  };

  // ---------- the setting ----------
  function background(cy, ry) {
    px.rect(0, 0, 107, 61, "#4b7d92");
    px.ellipse(53.5, cy, 50, ry, "#5a8fa3");
  }

  function pan(y0, thick, heat) {
    const under = y0 + thick, room = 60 - under;
    px.rect(0, under, 107, 61 - under, "#3b2734");
    if (heat > 0.02) {
      const cols = ["#e2511d", "#ff9a2a", "#ffe069"], size = [1, 0.68, 0.36];
      for (let l = 0; l < 3; l++) for (let x = 0; x < 107; x++) {
        const i = Math.floor(x / 10), fx = (x - i * 10 + 0.5 - 5) / 5;
        const d = Math.abs(fx - 0.22 * Math.sin(sec * 2.1 + i * 1.7));
        const tall = room * (0.86 + 0.14 * Math.sin(sec * 2.7 + i * 2.3));
        const h = Math.round(heat * size[l] * tall * (1 - Math.pow(Math.min(1, d), 1.7)) + (l === 0 ? heat : 0));
        if (h > 0) px.rect(x, 61 - h, 1, h, cols[l]);
      }
    }
    px.rect(0, y0, 107, thick, "#555a69");
    px.rect(0, y0, 107, 1, INK);
    px.rect(0, y0 + 1, 107, 1, heat > 0.5 ? "#d07a52" : "#8d93a3");
    px.rect(0, y0 + thick - 1, 107, 1, INK);
  }

  // ---------- steam in the air: soft puffs that melt together ----------
  function disc(x, y, n, c) {
    const X = Math.floor(x), Y = Math.floor(y);
    for (let j = -n; j <= n; j++) {
      const w = Math.floor(Math.sqrt(Math.max(0, n * n + 0.8 * n - j * j)));
      px.rect(X - w, Y + j, 2 * w + 1, 1, c);
    }
  }
  function puffs(list) {
    for (const p of list) {
      const n = Math.round(p[2]);
      if (n >= 2) disc(p[0], p[1], n, "#a9cfdb");
    }
    for (const p of list) {
      const n = Math.round(p[2]);
      if (n >= 3) disc(p[0] - 1, p[1] - 1, n - 1, "#e4f4f8");
    }
  }

  // steam rushing out sideways from behind the burst; front = how far it has got
  function steamOut(cx, cy, front, size, minY, maxY) {
    if (front < 0.03) return;
    const slopes = [-0.1, 0.08, -0.42, -0.36, 0.24, 0.26, -0.6, -0.55, -0.26, -0.2, 0.05, -0.05];
    const list = [];
    for (let i = 0; i < slopes.length; i++) {
      const p = (sec * 0.26 + i * 0.37) % 1, side = i % 2 ? 1 : -1;
      const far = (6 + 60 * p) * front;
      const r = size * (0.5 + 0.5 * front) * (0.65 + 0.35 * Math.sin(i * 2.4));
      const y = clamp(cy + slopes[i] * far, minY + r + 1, maxY - r - 1);
      list.push([cx + side * far, y, r]);
    }
    puffs(list);
  }

  // the first steam, hissing from the two ends of the crack
  function jets(K, str, minY) {
    if (str < 0.05) return;
    const from = [[0.52, -0.72, 0.6, -0.75], [-0.84, -0.26, -1, -0.3]], list = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) {
      const f = from[j], p = (sec * 0.7 + i / 5 + j * 0.1) % 1, far = p * 15 * str;
      const r = (2 + 2.4 * p) * Math.min(1, (1 - p) * 4) * str;
      list.push([K.cx + f[0] * K.R + f[2] * far, Math.max(minY + r + 1, K.cy + f[1] * K.R + f[3] * far), r]);
    }
    puffs(list);
  }

  // steam drifting up off the hot popcorn
  function steamRise(str) {
    if (str < 0.05) return;
    const path = [[17, 7], [90, 100], [31, 24], [75, 83], [53, 52], [13, 5], [94, 102]], list = [];
    for (let i = 0; i < path.length; i++) {
      const p = (sec * 0.25 + i * 0.29) % 1;
      list.push([lerp(path[i][0], path[i][1], p), 22 - 32 * p, 5 * str * (0.75 + 0.25 * Math.sin(i * 2 + 1))]);
    }
    puffs(list);
  }

  // ---------- round things ----------
  // a soft round steam bubble, D cells across
  function steamBall(cx, cy, size) {
    let D = Math.round(size);
    if (D < 2) return;
    if (D === 3) D = 4;
    const x0 = Math.round(cx - D / 2), y0 = Math.round(cy - D / 2), r = D / 2;
    if (D === 2) { px.rect(x0, y0, 2, 2, "#d8edf5"); return; }
    for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
      const dx = i + 0.5 - r, dy = j + 0.5 - r, dd = dx * dx + dy * dy;
      if (dd > r * r - 0.3) continue;
      let c = "#d8edf5";
      if (dd > (r - 1) * (r - 1)) c = dx + dy > r * 0.5 ? "#93c0d2" : "#b4d6e3";
      else if (D > 7 && Math.hypot(dx + 0.3 * r, dy + 0.3 * r) > r * 0.95) c = "#c3e0eb";
      px.set(x0 + i, y0 + j, c);
    }
    if (D >= 5) {
      const o = Math.round(D * 0.25);
      px.rect(x0 + o, y0 + o, D > 7 ? 3 : 1, D > 10 ? 2 : 1, "#ffffff");
    }
  }

  const WATER = { b: "#1d5590", a: "#4aa8ea", w: "#c6ecff", d: "#2f86cc" };
  const DROP = ["..b..", "..b..", ".bab.", "bwaab", "bwaab", "baadb", ".bbb."];
  const DROPLET = [".bb.", "bwab", "badb", ".bb."];
  // stage 2 = a drop, 1 = what is left of one, 0 = none
  function drop(x, y, stage) {
    if (stage < 1) return;
    const rows = stage > 1 ? DROP : DROPLET;
    const X = Math.round(x - rows[0].length / 2), Y = Math.round(y - rows.length / 2);
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const c = WATER[rows[j][i]];
      if (c) px.set(X + i, Y + j, c);
    }
  }

  // ---------- the kernel: a seed lying on its side, tip down to the right ----------
  // p runs along it (0 = middle of the round end, 1.8 = tip), q across, in units of R
  const CO = Math.cos(0.5306), SI = Math.sin(0.5306);

  function makeK(cx, floor, R, bulge = 0) {
    const r = R * (1 + bulge);
    return { cx, cy: floor - r, R: r, floor };
  }

  function half(p) {
    if (p < -0.92 || p > 1.8) return -1;
    if (p < 0) return Math.sqrt(Math.max(0, 1 - (p / 0.92) * (p / 0.92)));
    if (p < 0.506) return Math.sqrt(1 - p * p);
    if (p < 1.55) return 0.862 - 0.586 * (p - 0.506);
    const e = (p - 1.55) / 0.25;
    return 0.25 * Math.sqrt(Math.max(0, 1 - e * e));
  }

  function core(p) {
    if (p < -0.75 || p > 1.4) return -1;
    if (p < 0) return 0.83 * Math.sqrt(Math.max(0, 1 - (p / 0.75) * (p / 0.75)));
    if (p < 0.42) return Math.sqrt(0.6889 - p * p);
    return 0.665 - 0.586 * (p - 0.506);
  }

  function inCore(X, Y, R) {
    return Math.abs(-X * SI + Y * CO) / R <= core((X * CO + Y * SI) / R);
  }

  function shellTone(X, Y, R, p, q, whole) {
    const h = Math.max(0.05, half(p));
    const np = Math.min(p, 0.5), nq = p < 0.5 ? q : q / h * 0.862;
    const nz = Math.sqrt(Math.max(0, 1 - np * np - nq * nq));
    const L = -(np * CO - nq * SI) * 0.58 - (np * SI + nq * CO) * 0.62 + nz * 0.53;
    if (p > 1.42) return L > -0.15 ? "#f3dcae" : "#c79a5c";
    if (whole) {
      const a = X / R + 0.4, b = Y / R + 0.5;
      const along = (a * 0.77 - b * 0.64) / 0.24, across = (a * 0.64 + b * 0.77) / 0.09;
      if (along * along + across * across < 1) return "#fff2c0";
      const g = (p - 1) / 0.62, w = q / 0.2;
      if (g * g + w * w < 1) return L > -0.12 ? "#ffd98a" : "#e6ac58";
    }
    return L > 0.7 ? "#ffd052" : L > 0.22 ? "#f5b02e" : L > -0.28 ? "#d98420" : "#a9591a";
  }

  // three ragged tears running out from one spot: which scrap, how near a tear, how far out
  function tearAt(u0, v0) {
    const B = -0.95, P2 = Math.PI * 2, u = u0 - 0.12, v = v0 + 0.12, r = Math.hypot(u, v);
    const z = (tri(r * 3.4) * 2 - 1) * 0.1 * Math.min(1, r * 5);
    let a = Math.atan2(v, u) + z / Math.max(r, 0.1);
    while (a < B) a += P2;
    while (a >= B + P2) a -= P2;
    const d = Math.min(a - B, B + P2 - a, Math.abs(a - 1.35), Math.abs(a - 3.3)) * r;
    return [a < 1.35 ? 0 : a < 3.3 ? 1 : 2, d, r];
  }

  // an old crack in the top of the shell, where steam leaks
  const leakX = (Y, R) => R * 0.12 + tri((Y + R) * 0.16) * 5 - 2.5;

  // tiny packed grains of starch
  function grains(X, Y) {
    const sx = 4, sy = 3.5, j0 = Math.floor(Y / sy);
    let best = 99;
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      const off = (j & 1) * 0.5, i0 = Math.floor(X / sx - off);
      for (let i = i0 - 1; i <= i0 + 1; i++) {
        const dx = X - (i + 0.5 + off + (hash(i, j) - 0.5) * 0.3) * sx;
        const dy = Y - (j + 0.5 + (hash(i + 31, j + 17) - 0.5) * 0.3) * sy;
        best = Math.min(best, dx * dx + dy * dy);
      }
    }
    return best < 2.7 ? "#f8eed3" : "#e7d5a7";
  }

  function goo(X, Y, R) {
    if (!inCore(X + 2.4, Y + 2.4, R)) return "#e2b75f";
    if (!inCore(X - 3.2, Y - 3.2, R) && inCore(X - 1.7, Y - 1.7, R)) return "#fff0bd";
    return "#f4d582";
  }

  // o: hole = how far the front is cut away, melt, crack, leak, inside()
  function kernel(K, o) {
    const { cx, cy, R, floor } = K;
    const hole = o.hole === undefined ? 1 : o.hole, melt = o.melt || 0, crack = o.crack || 0;
    const cut = hole > 0.02, shrink = 1 - 2 / R;
    px.outlined(() => {
      const shell = [];
      const x0 = Math.floor(cx - R - 1), x1 = Math.ceil(cx + R * 1.7);
      const y0 = Math.floor(cy - R - 1), y1 = Math.min(floor - 1, Math.ceil(cy + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5 - cx, Y = y + 0.5 - cy;
        const p = (X * CO + Y * SI) / R, q = (-X * SI + Y * CO) / R, h = half(p);
        if (h < 0 || Math.abs(q) > h) continue;
        const hp = cut ? (p - 0.25) / hole : 9, hq = cut ? q / hole : 9;
        if (cut && Math.abs(hq) <= core(hp + 0.25)) {
          let c;
          if (melt > 0.99) c = goo(X, Y, R);
          else {
            const front = R - (2 * R + 4) * melt + 1.6 * Math.sin(X * 0.4 + sec * 1.2);
            c = melt > 0.01 && Y > front ? (Y < front + 1.3 ? "#fff0bd" : goo(X, Y, R)) : grains(X, Y);
          }
          px.set(x, y, c);
          continue;
        }
        let c = shellTone(X, Y, R, p, q, hole < 0.98);
        if (cut && Math.abs(hq * shrink) <= core(hp * shrink + 0.25)) c = "#7a3f17";
        if (crack > 0.01) {
          const k = tearAt(X / R, Y / R);
          if (k[2] < crack * 1.9 && k[1] * R < 0.95) c = "#4a2410";
        }
        if (o.leak && Y < -R * 0.1) {
          const d = Math.abs(X - leakX(Y, R));
          if (hole > 0.6) {
            if (d < 1.6) c = "#e4f4f8";
            else if (d < 2.7) c = "#4a2410";
          } else if (d < Math.max(0.6, R * 0.055)) c = "#4a2410";
        }
        shell.push([x, y, c]);
      }
      if (o.inside) o.inside();
      for (const s of shell) px.set(s[0], s[1], s[2]);
    });
  }

  // ---------- water spread through the starch, each bit becoming one bubble of steam ----------
  // place along and across the kernel, full size, and whether a drop is drawn there
  const SITES = [
    [0.05, 0, 0.3, 1], [-0.5, 0, 0.25, 1], [0.5, 0.33, 0.22, 1], [-0.357, -0.457, 0.23, 1],
    [0.52, -0.34, 0.22, 1], [-0.376, 0.481, 0.22, 1], [0.081, 0.574, 0.25, 1], [0.82, 0, 0.22, 1],
    [0.106, -0.601, 0.22, 0], [1.18, 0, 0.14, 0], [0.475, 0, 0.11, 0]
  ];
  function site(K, i) {
    const s = SITES[i];
    return [K.cx + (s[0] * CO - s[1] * SI) * K.R, K.cy + (s[0] * SI + s[1] * CO) * K.R];
  }

  // g = 0 all water, 0.45 bubbles leaving the drops, 1 all steam and no room left
  function contents(K, g, shake) {
    const R = K.R, n = SITES.length, soft = [];
    for (let i = 0; i < n; i++) {
      const s = SITES[i], at = site(K, i);
      let k = clamp(g * 1.25 - 0.25 * i / n);
      if (!s[3]) k = clamp(k * 2 - 1);
      if (s[3]) {
        const jog = shake > 0.3 ? 0.6 * Math.sin(sec * 4 + i * 2) : 0;
        drop(at[0] + jog, at[1], k < 0.62 ? 2 : k < 0.8 ? 1 : 0);
      }
      if (k > 0.14) {
        const D = 2 * s[2] * R * k * 1.03 + 0.5 * Math.sin(sec * 2 + i * 1.9);
        const up = s[3] ? 5 * R / 22 * (1 - smooth((k - 0.5) / 0.5)) : 0;
        soft.push([at[0], Math.max(K.cy - 0.74 * R + D / 2, at[1] - up), D]);
      }
    }
    for (const b of soft) steamBall(b[0], b[1], b[2]);
  }

  // ---------- the popped piece ----------
  const WHITE = "#fffdf2", CREAM = "#f8ebc8", TAN = "#dfc07c";
  // lobes: x, y from the middle, size; the front ones fold over the scraps of shell
  const BACK = [
    [0, -13, 9], [-15, -12, 10], [16, -13, 9], [-30, -5, 11], [31, -6, 11],
    [-24, 7, 10], [26, 6, 10], [-9, 0, 11], [10, -1, 11], [0, 10, 10]
  ];
  const FRONT = [
    [-34, 5, 7], [37, 4, 6.5], [-11, 0, 6.5], [11, 0, 6.5], [-6, 13, 7.5], [8, 12, 7.5]
  ];
  // scraps: middle on the kernel (in R), where each ends up, its turn and size
  const SCRAPS = [
    { c: [0.8, 0.4], to: [22, 12.5], rot: -0.3, s: 0.85 },
    { c: [-0.4, 0.5], to: [-20, 12], rot: -0.4, s: 0.9 },
    { c: [-0.15, -0.55], to: [-1, -6], rot: 0.35, s: 0.66 }
  ];

  // e = 0 the torn kernel still shut, 1 fully puffed; F = middle and scale of the popped piece
  function pop(K, F, e, o = {}) {
    const R = K.R, who = [], tone = [], floor = K.floor;
    const ox = lerp(K.cx + 0.2 * R, F.x, e), oy = lerp(K.cy + 0.1 * R, F.y, e);
    const f = (0.15 + 0.85 * e) * F.s;

    const lobe = (l, i, n) => {
      if (n < 1.5) return;
      const lx = ox + l[0] * f, ly = oy + l[1] * f, m = n * 1.08 + 1;
      const turn = 0.8 + 1.1 * Math.sin(i * 2.1), ux = Math.cos(turn), uy = Math.sin(turn);
      for (let y = Math.max(0, Math.floor(ly - m)); y <= Math.min(floor - 1, Math.ceil(ly + m)); y++) {
        for (let x = Math.max(0, Math.floor(lx - m)); x <= Math.min(106, Math.ceil(lx + m)); x++) {
          const dx = x + 0.5 - lx, dy = y + 0.5 - ly, d = Math.hypot(dx, dy);
          const rad = n * (1 + 0.06 * Math.sin(3 * Math.atan2(dy, dx) + i * 1.3));
          if (d > rad) continue;
          const at = y * 107 + x, q = Math.hypot(dx + 0.3 * n, dy + 0.32 * n) / n;
          let c = q < 1 ? WHITE : q < 1.22 ? CREAM : TAN;
          if (n > 6 && q < 1) {
            const gx = dx + 0.12 * n, gy = dy + 0.12 * n, gd = Math.hypot(gx, gy);
            if (Math.abs(gd - 0.5 * n) < 0.6 && gx * ux + gy * uy > 0.5 * gd) c = CREAM;
          }
          if (who[at] && d > rad - 1.1) c = TAN;
          who[at] = 9;
          tone[at] = c;
        }
      }
    };
    const wob = i => (o.wob || 0) * Math.sin(sec * 3 + i * 1.7);

    BACK.forEach((l, i) => lobe(l, i, l[2] * F.s * (0.4 + 0.6 * e) + wob(i)));

    // the scraps of shell, carried apart by the foam
    for (const k of [2, 1, 0]) {
      const S = SCRAPS[k], sc = lerp(1, S.s, e), a = S.rot * e, ca = Math.cos(a), sa = Math.sin(a);
      const mx = lerp(K.cx + S.c[0] * R, F.x + S.to[0] * F.s, e);
      const my = lerp(K.cy + S.c[1] * R, F.y + S.to[1] * F.s, e), reach = 1.35 * R * sc + 1;
      for (let y = Math.max(0, Math.floor(my - reach)); y <= Math.min(floor - 1, Math.ceil(my + reach)); y++) {
        for (let x = Math.max(0, Math.floor(mx - reach)); x <= Math.min(106, Math.ceil(mx + reach)); x++) {
          const dx = (x + 0.5 - mx) / sc, dy = (y + 0.5 - my) / sc;
          const X = dx * ca + dy * sa + S.c[0] * R, Y = -dx * sa + dy * ca + S.c[1] * R;
          const p = (X * CO + Y * SI) / R, q = (-X * SI + Y * CO) / R, h = half(p);
          if (h < 0 || Math.abs(q) > h) continue;
          const w = tearAt(X / R, Y / R);
          if (w[0] !== k) continue;
          const at = y * 107 + x;
          who[at] = k + 1;
          tone[at] = e > 0.15 && w[1] * R * sc < 2 ? "#ffe49a" : shellTone(X, Y, R, p, q, true);
        }
      }
    }

    FRONT.forEach((l, i) => lobe(l, i + 20, l[2] * F.s * smooth((e - 0.2) / 0.65) + wob(i + 5)));

    px.outlined(() => {
      for (let y = 0; y < floor; y++) for (let x = 0; x < 107; x++) {
        const at = y * 107 + x, w = who[at];
        if (!w) continue;
        let c = tone[at];
        if (w < 9) {
          const near = [x > 0 ? who[at - 1] : 0, x < 106 ? who[at + 1] : 0, who[at - 107], y < floor - 1 ? who[at + 107] : 0];
          if (near.some(v => v && v !== w)) c = "#4a2410";
        }
        px.set(x, y, c);
      }
      if (o.inside) o.inside();
    });
  }

  // bubbles in the foam, seen where the popped piece is cut open
  const HOLES = [
    [0, 0, 4.5], [-9, -3, 3.8], [8.5, -4, 4], [-4, -8.5, 3], [3, -9, 2.6], [-7, 5, 3.5],
    [1.5, 8.5, 3], [9, 4.5, 3.4], [-13.5, 3, 2], [14, 1, 2], [-4, 10.3, 1.5], [-10, -8.5, 1.5]
  ];
  function foamCut(cx, cy, open, set, wob) {
    if (open < 0.05) return;
    const rx = 18 * open, ry = 13.5 * open;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const X = x + 0.5 - cx, Y = y + 0.5 - cy;
      const d = Math.sqrt((X / rx) * (X / rx) + (Y / ry) * (Y / ry));
      if (d > 1) continue;
      let c = WHITE;
      if (d > 1 - 1.3 / ry) c = "#b98a48";
      else for (let i = 0; i < HOLES.length; i++) {
        const h = HOLES[i], r = h[2];
        const dx = X - h[0] - wob * Math.sin(sec * 2.6 + i * 1.7);
        const dy = Y - h[1] - wob * Math.cos(sec * 2.2 + i * 2.3);
        const l = Math.hypot(dx, dy);
        if (l > r) continue;
        if (set * 1.05 > (i + 1) / HOLES.length) {
          // an empty hollow with a firm edge
          c = Math.hypot(dx - 0.32 * r, dy - 0.32 * r) > r * 0.95 ? "#cfa964" : "#f0deb4";
        } else {
          c = l > r - 1 ? "#b4d6e3" : dx + dy < -r * 0.6 ? "#ffffff" : "#d8edf5";
        }
        break;
      }
      px.set(x, y, c);
    }
  }

  function pointer(x0, y0, x1, y1) {
    px.line(x0, y0, x1, y1, INK);
    px.rect(x1 - 1, y1, 2, 2, INK);
  }

  // ---------- the scenes ----------
  if (scene === 0) {
    background(47, 26);
    pan(53, 3, 1);
    const strain = ease(0.34, 0.5) * (1 - ease(0.62, 0.67));
    const K = makeK(48.5, 53, 16.5, strain * (0.035 + 0.01 * Math.sin(sec * 3)));
    const F = { x: 53.5, y: 36.6, s: 0.75 }, e = ease(0.66, 0.84);
    steamOut(53.5, 37, ease(0.68, 0.84), 6, 18, 53);
    if (e < 0.01) {
      jets(K, ease(0.6, 0.66), 18);
      const hole = 1 - ease(0.5, 0.58);
      kernel(K, {
        hole, melt: ease(0.08, 0.36), crack: ease(0.55, 0.65),
        inside: () => { if (hole > 0.02) contents(K, ease(0.18, 0.48), ease(0.05, 0.15)); }
      });
    } else pop(K, F, e);
    return;
  }

  if (scene === 1) {
    background(28, 30);
    pan(50, 4, 0);
    // drops the last little way and knocks on the pan
    const fall = Math.round(-3 * (1 - ease(0, 0.06)) - 2 * Math.sin(Math.PI * clamp((t - 0.06) / 0.07)));
    const K = makeK(47, 50 + fall, 22);
    const wet = ease(0.66, 0.84) * 9;
    kernel(K, {
      hole: ease(0.36, 0.52), melt: 0,
      inside: () => {
        for (let i = 0; i < 8; i++) {
          const at = site(K, i);
          drop(at[0], at[1], wet > i + 0.9 ? 2 : wet > i + 0.3 ? 1 : 0);
        }
      }
    });
    if (t > 0.16) {
      pointer(19, 40, 28, 36);
      px.label("shell", 12, 42);
    }
    if (t > 0.55) {
      pointer(82, 14, 56, 17);
      px.label("starch", 92, 12);
    }
    return;
  }

  if (scene === 2) {
    background(28, 30);
    pan(50, 4, ease(0, 0.17));
    const K = makeK(47, 50, 22);
    kernel(K, {
      melt: ease(0.5, 0.84),
      inside: () => contents(K, 0.45 * ease(0.3, 0.68), ease(0.15, 0.35))
    });
    return;
  }

  if (scene === 3) {
    background(28, 30);
    pan(50, 4, 1);
    const strain = ease(0.36, 0.7);
    const K = makeK(47, 50, 22, strain * (0.055 + 0.013 * Math.sin(sec * 2.8)));
    kernel(K, {
      melt: 1,
      inside: () => contents(K, lerp(0.45, 1, ease(0.03, 0.6)), 1)
    });
    if (t > 0.45) {
      pointer(82, 14, 61, 25);
      px.label("steam", 92, 12);
    }
    return;
  }

  if (scene === 4) {
    background(28, 30);
    pan(50, 4, 1);
    const K = makeK(48, 50, 19, (1 - ease(0.4, 0.5)) * (0.05 + 0.02 * ease(0, 0.34) + 0.012 * Math.sin(sec * 3)));
    const F = { x: 53.5, y: 28, s: 1 }, e = ease(0.46, 0.8);
    steamOut(53.5, 28, ease(0.5, 0.78), 7, -8, 50);
    if (e < 0.01) {
      jets(K, ease(0.34, 0.42), -8);
      const hole = 1 - ease(0.07, 0.19);
      kernel(K, {
        hole, melt: 1, crack: ease(0.18, 0.36),
        inside: () => { if (hole > 0.02) contents(K, 1, 1); }
      });
    } else pop(K, F, e, { wob: 0.5 * ease(0.55, 0.7) });
    return;
  }

  if (scene === 5) {
    background(28, 30);
    pan(50, 4, 1 - ease(0.12, 0.36));
    const K = makeK(48, 50, 19), F = { x: 53.5, y: 28, s: 1 };
    // soft, hot and wobbling at first; the steam goes, and it stands still
    const soft = 1 - ease(0.3, 0.62);
    steamRise(1 - ease(0.26, 0.6));
    pop(K, F, 1, {
      wob: 0.8 * soft,
      inside: () => foamCut(53.5, 26.5, ease(0.03, 0.18), ease(0.3, 0.68), 0.8 * soft)
    });
    return;
  }

  // scene 6: the hard ones left at the bottom
  background(28, 30);
  pan(50, 4, 1);
  const up = ease(0.1, 0.28), close = ease(0.2, 0.36);
  if (up < 0.99) {
    const lift = Math.round(56 * up), s = 0.55;
    pop(makeK(51, 50 - lift, 18 * s), { x: 53.5, y: 50 - lift - 22 * s, s }, 1);
  }
  const size = lerp(9.5, 17.5, close);
  const A = makeK(lerp(13, 22, close), 50, size), B = makeK(lerp(88.5, 74, close), 50, size);
  const openA = ease(0.36, 0.48), openB = ease(0.6, 0.72), leak = ease(0.42, 0.54);
  const mouthX = A.cx + leakX(-A.R + 1, A.R), mouthY = A.cy - A.R + 1;

  // steam slipping away through the crack
  if (leak > 0.05) {
    const list = [];
    for (let i = 0; i < 9; i++) {
      const p = (sec * 0.35 + i / 9) % 1;
      list.push([mouthX - p * 7 + 1.6 * Math.sin(p * 5) * p, mouthY + 1 - p * 21, leak * (2 + 2.4 * p)]);
    }
    puffs(list);
  }
  kernel(A, {
    hole: openA, melt: 1, leak: true,
    inside: () => {
      if (openA < 0.5) return;
      const wet = [[5, 2], [6, t > 0.66 ? 1 : 2], [2, t > 0.8 ? 1 : 2], [7, 1]];
      for (const w of wet) {
        const at = site(A, w[0]);
        drop(at[0], at[1], w[1]);
      }
      for (let i = 0; i < 4; i++) {
        const p = (sec * 0.3 + i / 4) % 1, x0 = A.cx - 1, y0 = A.cy + 5;
        steamBall(lerp(x0, mouthX, p) + 1.4 * Math.sin(p * 6), lerp(y0, mouthY + 4, p), leak * (4 + 3 * Math.sin(Math.PI * p)));
      }
    }
  });
  kernel(B, {
    hole: openB, melt: 0,
    // one last speck of water in all that starch
    inside: () => {
      if (openB < 0.3) return;
      const at = site(B, 0);
      drop(at[0], at[1], 1);
    }
  });
  if (t > 0.5) {
    pointer(36, 14, 29, 16);
    px.label("cracked", 46, 11);
  }
  if (t > 0.72) {
    pointer(93, 16, 84, 27);
    px.label("dry", 97, 12);
  }
}
