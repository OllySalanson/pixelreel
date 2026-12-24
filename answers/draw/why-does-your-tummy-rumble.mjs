// "Why does your tummy rumble?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does your tummy rumble?', title = 'TUMMY RUMBLES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Your tummy rumbles because muscles squeeze food, drink and air along. That movement makes the noise, not hunger alone.',
  'Your stomach and intestines squeeze in waves all day. They push the mix along, and that squeezing makes the sound.',
  'It\'s louder when your tummy is partly empty. More air sloshes with liquid, like water in a half-full bottle.',
  'When a meal is due, those squeezes get stronger. They clear the last bits and get you ready to eat again.',
  'It keeps going between meals, too. Those waves sweep leftovers along, so your gut doesn\'t stay grubby.',
  'Odd rumbles are normal. But diarrhoea, trapped wind or a stomach bug can speed things up and make them louder.',
  'So a rumble usually just means things are moving. If pain, vomiting or diarrhoea won\'t settle, get checked promptly.'
];
export const seconds = [7.3, 6.7, 6.3, 5.5, 6, 6.5, 7.7];

export function draw(scene, t, px) {
  const W = 107, H = 61, K = '#1a1a24', sec = px.seconds;
  const E = (a, b) => px.ease(a, b);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const sm = (a, b, v) => { const u = cl((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const mod = (a, b) => ((a % b) + b) % b;
  const lerp = (a, b, u) => a + (b - a) * u;
  const R = Math.round;

  // one palette for the whole reel: the stomach is salmon, the intestine is mauve
  const CAV = '#fbe6cf', CAV2 = '#f3d3b4';
  const SP = ['#ffb9b0', '#f08a8c', '#cf5f6e', '#d8475c', '#9c3348'];
  const GP = ['#f7c4d6', '#e294b4', '#b9668c', '#b83a74', '#7c2a55'];
  const LQ = '#e9ad3f', LQH = '#ffd97f', LQD = '#cc8c2c';
  const AIR = '#d8eff6', AIRS = '#93c4d6', WHITE = '#ffffff', SND = '#e8622c';
  const FOOD = [
    ['#3f7a2e', '#74b84c', '#b4e07f'],
    ['#a8481a', '#f07f2e', '#ffb873'],
    ['#6b3f22', '#a86c3c', '#d29a62'],
    ['#a5751a', '#ffe25a', '#fff6b8']
  ];

  // ---------- tubes ----------
  const curve = (pts, s0, w, pal) => {
    const o = []; let s = s0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
      const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.3));
      const end = n + (i === pts.length - 2 ? 1 : 0);
      for (let k = 0; k < end; k++) {
        const u = k / n;
        const f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
        const p = { x: f(0), y: f(1), r: Math.max(0.5, f(2)), s: 0, q: 0 };
        if (o.length) { const l = o[o.length - 1]; s += Math.hypot(p.x - l.x, p.y - l.y); }
        p.s = s; o.push(p);
      }
    }
    o.w = w; o.pal = pal || SP;
    return o;
  };
  const at = (P, s) => { for (let i = 0; i < P.length; i++) if (P[i].s >= s) return P[i]; return P[P.length - 1]; };

  const STOM = [[30, 13, 9], [30, 19, 9.6], [26, 26, 8.6], [17, 29.5, 6.6], [8, 28.5, 4.3], [1, 26, 1.8]];
  const OESO = [[17, -30, 2.3], [17, -10, 2.3], [19, 3, 2.3], [25, 12, 2.3]];
  const make = (ox, oy, k, w, ip, iw) => {
    const tr = a => a.map(p => [ox + p[0] * k, oy + p[1] * k, p[2] * k]);
    const S = curve(tr(STOM), 0, w, SP), O = curve(tr(OESO), 0, w * 0.8, SP);
    O.forEach(p => { p.s = -99; });
    const Ls = S[S.length - 1].s;
    const I = curve(ip, Ls, iw, GP);
    const all = S.concat(I);
    return { S, O, I, all, Ls, L: all[all.length - 1].s, parts: [O, I, S] };
  };

  const gut = (parts, sq, inside, clip) => {
    const N = W * H, m = new Array(N).fill(0), col = new Array(N).fill(null);
    parts.forEach(P => {
      const bd = new Array(N).fill(1e9), bi = new Array(N).fill(-1), C = P.pal;
      P.forEach((p, i) => {
        p.q = sq(p.s);
        const B = Math.ceil(p.r * 1.3 + P.w + 2);
        const x0 = Math.max(0, Math.floor(p.x - B)), x1 = Math.min(W - 1, Math.ceil(p.x + B));
        const y0 = Math.max(0, Math.floor(p.y - B)), y1 = Math.min(H - 1, Math.ceil(p.y + B));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y), j = y * W + x;
          if (d < bd[j]) { bd[j] = d; bi[j] = i; }
        }
      });
      for (let j = 0; j < N; j++) {
        if (bi[j] < 0 || (clip && !clip[j])) continue;
        const p = P[bi[j]], x = j % W, y = (j - x) / W, dx = x - p.x, dy = y - p.y, d = Math.sqrt(bd[j]);
        const r = p.r * (1 - p.q), RR = p.r * (1 - p.q * 0.7) + P.w;
        if (d <= r) { m[j] = 3; col[j] = inside(x, y, p, dy, r); }
        else if (d <= RR && m[j] !== 3) {
          m[j] = 1;
          const lit = (dx + dy) / (d || 1);
          if (d <= r + 1) col[j] = C[4];
          else if (p.q > 0.3) col[j] = C[3];
          else if (lit < -0.55 && d > RR - 1.3) col[j] = C[0];
          else if (lit > 0.55 && d > RR - 1.3) col[j] = C[2];
          else col[j] = C[1];
        }
      }
    });
    px.outlined(() => {
      for (let j = 0; j < N; j++) if (col[j]) px.set(j % W, (j - j % W) / W, col[j]);
    });
    return m;
  };

  const put = (m, x, y, c) => {
    x = R(x); y = R(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    if (!m || m[y * W + x] === 3) px.set(x, y, c);
  };
  const oval = (m, cx, cy, rx, ry, c) => {
    if (rx <= 0.2 || ry <= 0.2) return;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const a = (x - cx) / rx, b = (y - cy) / ry;
        if (a * a + b * b <= 1) put(m, x, y, c);
      }
  };
  const blob = (m, cx, cy, r, c) => oval(m, cx, cy, r, r, c);
  const bit = (m, x, y, kind, z) => {
    if (z < 0.45) return;
    const c = FOOD[mod(kind, 4)], r = 2.1 * z;
    blob(m, x, y, r + 0.6, c[0]);
    blob(m, x, y, r - 0.3, c[1]);
    if (z > 0.6) put(m, x - r * 0.4, y - r * 0.4, c[2]);
    if (z > 1.25) { put(m, x - r * 0.4 + 1, y - r * 0.4, c[2]); put(m, x - r * 0.4, y - r * 0.4 + 1, c[2]); }
  };
  // what a lump is once the stomach has churned it: a speck in the mush
  const crumb = (m, x, y, kind) => {
    const c = FOOD[mod(kind, 4)];
    x = R(x); y = R(y);
    put(m, x, y, c[1]); put(m, x + 1, y, c[1]); put(m, x, y + 1, c[1]); put(m, x + 1, y + 1, c[0]);
  };
  const bubble = (m, x, y, r) => {
    if (r < 0.7) return;
    blob(m, x, y, r, AIRS); blob(m, x, y, r - 0.8, AIR); put(m, x - r * 0.35, y - r * 0.35, WHITE);
  };
  const pocket = (P, m, s, len, k) => {
    for (let pass = 0; pass < 3; pass++)
      for (let u = -len; u <= len; u += 1) {
        const p = at(P, s + u), e = u / (len + 1);
        const r = p.r * (1 - p.q) * k * Math.sqrt(1 - e * e);
        if (pass === 0) blob(m, p.x, p.y, r + 0.8, AIRS);
        else if (pass === 1) blob(m, p.x, p.y, r, AIR);
        else if (Math.abs(u) < len * 0.5) put(m, p.x - r * 0.45, p.y - r * 0.45, WHITE);
      }
  };
  const waves = (g, v, lam, aS, aI, wd) => s => {
    if (s < 0) return 0;
    const u = mod(s - v + lam / 2, lam) - lam / 2;
    const a = s < g.Ls ? aS * sm(g.Ls * 0.15, g.Ls * 0.45, s) : aI;
    return a * Math.exp(-u * u / (wd * wd));
  };
  const juice = (g, lev) => (x, y, p, dy, r) => {
    if (p.s < 0) return '#e7a09c';
    if (p.s < g.Ls) {
      const l = lev(x);
      if (y < l) return AIR;
      if (y < l + 1) return LQH;
    }
    return dy > r * 0.5 ? LQD : LQ;
  };
  // a place in the tube, a little to one side of its middle
  const lane = (P, s, o) => {
    const p = at(P, s), a = at(P, s - 1.5), b = at(P, s + 1.5);
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, q = o * p.r * (1 - p.q) * 0.9;
    return { x: p.x - (b.y - a.y) / l * q, y: p.y + (b.x - a.x) / l * q };
  };
  // lumps in the stomach, crumbs and air in the intestine, riding between the squeezes
  const flow = (g, m, v, lam, lev, z, kinds) => {
    const a = Math.floor(-v / lam) - 1, b = Math.ceil((g.L - v) / lam);
    for (let n = a; n <= b; n++) {
      const base = v + n * lam, sa = base + 0.76 * lam;
      if (sa > g.Ls + 7 && sa < g.L + 6) pocket(g.all, m, sa, 4 * z, 0.72);
      [[0.12, -0.4], [0.22, 0.45], [0.32, -0.15], [0.43, 0.4], [0.53, -0.35]].forEach((q, j) => {
        const s = base + q[0] * lam;
        if (s < g.Ls * 0.3 || s > g.L) return;
        const c = lane(g.all, s, q[1]), kind = kinds[mod(n * 2 + j, kinds.length)];
        if (s > g.Ls * 0.88) { crumb(m, c.x, c.y, kind); return; }
        if (j % 2) return;
        const y = Math.max(c.y, lev(c.x) + 2);
        const k = z * sm(g.Ls * 0.3, g.Ls * 0.3 + 6, s) * (1 - 0.4 * sm(g.Ls * 0.55, g.Ls * 0.88, s));
        if (k < 0.5 && s > g.Ls * 0.55) crumb(m, c.x, y, kind);
        else bit(m, c.x, y, kind, k);
      });
    }
  };
  const arc = (cx, cy, r, mid, half, grow) => {
    if (grow < 0.06) return;
    const h = half * grow;
    for (let a = mid - h; a <= mid + h; a += 0.4 / r) {
      px.set(R(cx + Math.cos(a) * r), R(cy + Math.sin(a) * r), SND);
      px.set(R(cx + Math.cos(a) * (r + 1)), R(cy + Math.sin(a) * (r + 1)), SND);
    }
  };
  const inBody = () => {
    px.rect(0, 0, W, H, CAV2);
    px.ellipse(53, 30, 64, 40, CAV);
  };

  // ---------- a window cut in the tummy, with a slot above it for the food pipe ----------
  const hole = (cx, cy, rx, ry, slot) => {
    const f = new Array(W * H).fill(false);
    const v = (x, y) => Math.pow(Math.abs((x - cx) / rx), 3) + Math.pow(Math.abs((y - cy) / ry), 3) <= 1 ||
      (!!slot && x >= slot[0] && x <= slot[1] && y >= slot[2] && y <= slot[3]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (v(x, y)) {
      f[y * W + x] = true;
      px.set(x, y, v(x - 2, y - 2) ? CAV : CAV2);
    }
    return f;
  };
  const rim = (f, c2) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (f[y * W + x]) continue;
      let near = 9;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
        const X = x + a, Y = y + b;
        if (X < 0 || Y < 0 || X >= W || Y >= H || !f[Y * W + X]) continue;
        near = Math.min(near, Math.max(Math.abs(a), Math.abs(b)));
      }
      if (near === 1) px.set(x, y, K);
      else if (near === 2 && c2) px.set(x, y, c2);
    }
  };

  // ---------- people ----------
  const limb = (pts, w, c) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) + 1;
      for (let k = 0; k <= n; k++) px.ellipse(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), w, w, c);
    }
  };
  const head = (cx, cy, sk, back, front, brow, mood) => {
    px.outlined(() => {
      back();
      px.ellipse(cx - 11, cy + 1, 2.2, 3, sk[0]);
      px.ellipse(cx + 11, cy + 1, 2.2, 3, sk[1]);
      px.ellipse(cx, cy, 11, 10, sk[1]);
      px.ellipse(cx - 1, cy - 0.6, 9.8, 9.2, sk[0]);
      front();
    });
    const shut = mod(sec, 3) > 2.82;
    [-6, 4].forEach(e => {
      if (shut) px.rect(cx + e, cy + 2, 2, 1, K);
      else { px.rect(cx + e, cy, 2, 3, K); px.set(cx + e, cy, WHITE); }
    });
    px.rect(cx - 1, cy + 3, 2, 1, sk[1]);
    px.rect(cx - 8, cy + 4, 2, 1, sk[2]);
    px.rect(cx + 6, cy + 4, 2, 1, sk[2]);
    if (mood === 'sad') {
      px.set(cx - 7, cy - 2, brow); px.rect(cx - 6, cy - 3, 2, 1, brow); px.set(cx - 4, cy - 4, brow);
      px.set(cx + 6, cy - 2, brow); px.rect(cx + 4, cy - 3, 2, 1, brow); px.set(cx + 3, cy - 4, brow);
      px.rect(cx - 2, cy + 6, 4, 1, K); px.set(cx - 3, cy + 7, K); px.set(cx + 2, cy + 7, K);
    } else {
      px.rect(cx - 7, cy - 3, 3, 1, brow); px.rect(cx + 4, cy - 3, 3, 1, brow);
      if (mood === 'open') {
        px.rect(cx - 4, cy + 5, 8, 1, K);
        px.rect(cx - 3, cy + 6, 6, 1, SP[4]);
        px.rect(cx - 2, cy + 7, 4, 1, SP[1]);
        px.set(cx - 4, cy + 6, K); px.set(cx + 3, cy + 6, K);
      } else if (mood === 'smile') {
        px.set(cx - 4, cy + 5, K); px.rect(cx - 3, cy + 6, 6, 1, K); px.set(cx + 3, cy + 5, K);
      } else px.rect(cx - 2, cy + 6, 4, 1, K);
    }
  };

  // ==================== SCENES ====================
  if (scene === 0) {
    const rum = E(0.55, 0.8);
    const s0 = '#f0b48a', s1 = '#ffd3ac', s2 = '#d48f68', blue = '#2c6e9b', blueD = '#235a80', trim = '#f1f4ea';
    px.rect(0, 0, W, H, '#cfe9e6');
    const half = y => 35.5 - 1.4 * Math.sin((y - 18) / 42 * Math.PI) + 0.7 * rum * Math.sin(sec * 8 + y * 0.25);
    px.outlined(() => {
      for (let y = 16; y < H; y++) {
        const h = half(y), a = R(53.5 - h), b = R(53.5 + h);
        px.rect(a, y, b - a, 1, s0);
        px.rect(a, y, 2, 1, s1);
        px.rect(b - 3, y, 3, 1, s2);
      }
    });
    const f = hole(53.5, 37.2, 30, 13.2);
    const g = make(51.2, 23.6, 0.63, 2.3,
      [[52, 40, 1.5], [46, 35.3, 2.5], [38.5, 31.2, 2.7], [32, 33, 2.7], [30, 38.5, 2.7], [34, 43.5, 2.7],
       [42, 45.8, 2.7], [50, 50, 2.7], [58, 58, 2.7]], 1.8);
    const v = 5 + sec * 8, lam = 27;
    const lev = x => 33.6 + 0.8 * Math.sin(x * 0.35 + sec * 4);
    const m = gut(g.parts, waves(g, v, lam, 0.6, 0.64, 5.5), juice(g, lev), f);
    bit(m, 67, 38 + Math.sin(sec * 2) * 0.7, 1, 0.95);
    bit(m, 73, 38.5 + Math.sin(sec * 2 + 2) * 0.7, 0, 0.95);
    flow(g, m, v, lam, lev, 0.85, [0, 1, 2]);
    [0, 1, 2].forEach(i => bubble(m, 65 + i * 4, 45 - mod(sec * 4 + i * 4, 11), 1.5));
    rim(f, SP[2]);
    // belly button, then the top of the shorts
    px.ellipse(53.5, 54.5, 2.6, 1.6, s2);
    px.rect(52, 54, 4, 1, SP[4]);
    px.rect(53, 55, 2, 1, SP[4]);
    px.rect(16, 57, 75, 4, K);
    px.rect(17, 58, 73, 3, '#4d7f58');
    px.rect(17, 58, 73, 1, '#6fa678');
    // bare arms, bent up to the hem
    const mir = (x, s) => s > 0 ? x : 106 - x;
    [1, -1].forEach(s => {
      px.outlined(() => {
        limb([[mir(4, s), 24], [mir(5, s), 36], [mir(18, s), 24]], 3.5, s > 0 ? s0 : s2);
        if (s > 0) limb([[4, 34], [15, 24]], 1, s1);
      });
    });
    // the T-shirt: sleeves with cuffs, armpits, and a gathered hem
    const hem = x => 19 + R(Math.sin((x - 16) / 74 * Math.PI));
    const edge = y => R(14 - (y - 9) * 0.4);
    px.outlined(() => {
      px.rect(0, 0, W, 10, blue);
      for (let y = 9; y <= 25; y++) {
        const e = edge(y), c = y > 22 ? trim : blue;
        px.rect(0, y, e + 1, 1, c);
        px.rect(106 - e, y, e + 1, 1, c);
      }
      for (let x = 16; x <= 90; x++) {
        const b = hem(x);
        px.rect(x, 9, 1, b - 11, blue);
        px.rect(x, b - 2, 1, 3, trim);
      }
    });
    for (let x = 17; x <= 90; x += 3) px.rect(x, hem(x) - 1, 1, 2, AIRS);
    for (let x = 1; x <= 7; x += 3) { px.rect(x, 24, 1, 2, AIRS); px.rect(106 - x, 24, 1, 2, AIRS); }
    [1, -1].forEach(s => {
      px.line(mir(15, s), 9, mir(12, s), 0, blueD, 1);
      px.line(mir(23, s), 16, mir(29, s), 14, blueD, 1);
      px.line(mir(26, s), 16, mir(35, s), 15, blueD, 1);
      px.line(mir(18, s), 16, mir(19, s), 14, blueD, 1);
    });
    [44, 53, 62].forEach(x => px.line(x, 17, x + 2, 15, blueD, 1));
    // fists holding the hem
    [1, -1].forEach(s => {
      const x = mir(19, s);
      px.outlined(() => { px.ellipse(x, 21.5, 4.2, 3.3, s0); px.rect(x - 3, 19, 6, 1, s1); });
      [-2, 0, 2].forEach(d => px.rect(x + d, 21, 1, 3, s2));
    });
    const w = 0.5 * Math.sin(sec * 4);
    const g1 = 0.8 + 0.2 * E(0.5, 0.68), g2 = 0.55 + 0.45 * E(0.6, 0.8);
    arc(26, 50, 13 + w, Math.PI, 0.45, g1);
    arc(26, 50, 18 + w, Math.PI, 0.42, g2);
    arc(81, 50, 13 + w, 0, 0.45, g1);
    arc(81, 50, 18 + w, 0, 0.42, g2);
    return;
  }

  if (scene === 1) {
    inBody();
    const g = make(44, 0, 0.85, 3,
      [[45.2, 22.2, 1.6], [39, 18.8, 2.7], [32.8, 20.5, 2.8], [30, 27, 2.8], [30.5, 35, 2.8], [36, 40.4, 2.8],
       [47, 41.6, 2.8], [62, 41.6, 2.8], [78, 41.6, 2.8], [92, 41.6, 2.8], [98.5, 48, 2.8], [92, 54.4, 2.8],
       [78, 54.4, 2.8], [62, 54.4, 2.8], [46, 54.4, 2.8], [30, 54.4, 2.8], [15, 54.4, 2.8], [8, 48.8, 2.8],
       [11, 43, 2.8], [16.5, 37, 2.8], [11, 31, 2.8], [-12, 30.5, 2.8]], 1.6);
    const lam = 26, v = 6 + sec * 9, a = 0.55 + 0.45 * E(0.05, 0.3);
    const lev = x => 13 + 0.7 * Math.sin(x * 0.35 + sec * 3);
    const m = gut(g.parts, waves(g, v, lam, 0.6 * a, 0.72 * a, 5), juice(g, lev), null);
    bit(m, 66, 18 + Math.sin(sec * 1.8) * 0.8, 1, 1.1);
    bit(m, 73, 20 + Math.sin(sec * 1.8 + 2) * 0.8, 0, 1.1);
    bit(m, 68, 24 + Math.sin(sec * 1.8 + 4) * 0.8, 2, 1);
    flow(g, m, v, lam, lev, 0.75, [0, 1, 2, 3]);
    [0, 1].forEach(i => bubble(m, 63 + i * 7, 26 - mod(sec * 4 + i * 6, 12), 1.6));
    px.label('stomach', 93, 15);
    px.label('intestine', 14, 17);
    return;
  }

  if (scene === 2) {
    inBody();
    const g = make(44, 2, 1.35, 4, [[45.3, 37.1, 2.4], [40, 37.3, 4.4], [37.3, 46, 4.6], [38, 72, 4.6]], 3.4);
    const drop = E(0.17, 0.42), sl = E(0.38, 0.58);
    const tilt = 0.26 * sl * Math.sin(sec * 3.6);
    // the air stays up in the round top of the stomach; the low end is always full of liquid
    const lev = x => x < 67 ? -99 : lerp(11, 30, drop) + (x - 83) * tilt + (0.3 + 0.6 * sl) * Math.sin(x * 0.5 + sec * 4);
    const m = gut(g.parts, waves(g, 8 + sec * 9, 44, 0.22, 0.2, 8), juice(g, lev), null);
    [[25, 15], [33, 13], [30, 23], [24, 21], [34, 19], [19, 30], [26, 29], [11, 29]].forEach((b, i) => {
      const x0 = 44 + b[0] * 1.35, y0 = 2 + b[1] * 1.35, bob = 0.6 * Math.sin(sec * 1.8 + i);
      if (i === 2 || i === 5) {
        const x = x0 + sl * 1.5 * Math.sin(sec * 3.6 + i);
        bit(m, x, Math.max(y0, lev(x) + 4) + bob, i, lerp(1.6, 1.15, drop));
        return;
      }
      // the rest are churned to crumbs, and the runny mush drains away
      const d = i * 0.015, brk = E(0.02 + d, 0.2 + d);
      if (brk > 0.25) {
        let s0 = 0, best = 1e9;
        g.S.forEach(p => { const e = Math.hypot(p.x - x0, p.y - y0); if (e < best) { best = e; s0 = p.s; } });
        [-0.5, 0.4, -0.1, 0.7].forEach((o, j) => {
          const u = E(0.1 + d, 0.34 + d + j * 0.04);
          if (u > 0.99) return;
          const c = lane(g.all, lerp(s0, g.L, u), o), k = sm(0, 0.35, u);
          const x = lerp(x0 + Math.cos(j * 1.6 + i) * 3 * brk, c.x, k);
          const y = lerp(y0 + Math.sin(j * 1.6 + i) * 3 * brk + bob, c.y, k);
          crumb(m, x, Math.max(y, lev(x) + 2), i);
        });
      }
      bit(m, x0, Math.max(y0 + bob, lev(x0) + 3), i, 1.4 * (1 - brk));
    });
    [[76, 0], [82, 7], [88, 3], [73, 11], [79, 14]].forEach((b, i) => {
      const y = 49 - mod(sec * 6 + b[1], 18);
      if (y > lev(b[0]) + 1) bubble(m, b[0] + Math.sin(sec * 2 + i), y, 1.3 + (i % 3) * 0.5 * sl);
    });
    const w = 0.5 * Math.sin(sec * 4);
    arc(62, 38, 17 + w, -2.18, 0.34, E(0.44, 0.58));
    arc(62, 38, 22 + w, -2.18, 0.36, E(0.5, 0.64));
    arc(82, 30, 26 + w, 0.88, 0.26, E(0.44, 0.58));
    // beside it, in its own panel, the half-full bottle sloshing in step
    const inn = E(0.58, 0.76);
    if (inn > 0.01) {
      const dx = -R(28 * (1 - inn)), bx = 13 + dx + R(1.2 * Math.sin(sec * 3.6 + 1));
      px.rect(dx, 0, 27, H, '#f6e4b2');
      px.rect(dx, 53, 27, 8, '#cfa468');
      px.rect(dx + 27, 0, 1, H, K);
      px.outlined(() => {
        px.rect(bx - 4, 6, 9, 5, '#3c8f6a');
        px.rect(bx - 4, 6, 9, 1, '#6fc096');
        px.rect(bx - 3, 11, 7, 5, AIR);
        px.poly([[bx - 4, 15], [bx + 4, 15], [bx + 9, 21], [bx + 9, 55], [bx + 7, 57], [bx - 7, 57], [bx - 9, 55], [bx - 9, 21]], AIR);
      });
      for (let x = bx - 7; x <= bx + 7; x++) {
        const l = 37 + (x - bx) * tilt * 1.5 + 0.5 * Math.sin(x * 0.7 + sec * 4);
        for (let y = 24; y <= 55; y++) if (y >= l) px.set(x, y, y < l + 1 ? '#b9e6f8' : (x > bx + 4 ? '#3585bb' : '#4fa9dc'));
      }
      px.rect(bx - 6, 23, 1, 9, WHITE);
      px.rect(bx - 6, 43, 1, 8, '#b9e6f8');
      [0, 1, 2].forEach(i => px.set(bx - 2 + i * 3, R(54 - mod(sec * 6 + i * 5, 12)), WHITE));
    }
    return;
  }

  if (scene === 3) {
    px.rect(0, 0, W, H, '#f7e7bd');
    px.rect(0, 47, W, 14, '#ecd6a0');
    const sk = ['#93603d', '#74462c', '#b0644a'], sh = '#2f9aa0', shD = '#227a82', shL = '#55bcbf';
    const ST = '#dfe7ee', STD = '#a9b7c4', HN = '#b8452f', HL = '#dd6b4e', hair = '#2c2230';
    const mir = (x, s) => s > 0 ? x : 108 - x;
    // knife in the child's right hand, fork in the left
    px.outlined(() => {
      px.poly([[17, 6], [17, 29], [14, 29], [10, 25], [10, 14], [12, 9], [15, 6]], ST);
      px.rect(16, 8, 2, 21, STD);
      px.rect(13, 30, 4, 22, HN);
      px.rect(13, 30, 1, 22, HL);
    });
    px.outlined(() => {
      [88, 91, 94, 97].forEach(x => px.rect(x, 7, 2, 11, ST));
      px.rect(88, 17, 11, 5, ST);
      px.rect(97, 17, 2, 5, STD);
      px.rect(90, 22, 7, 2, STD);
      px.rect(92, 24, 3, 7, ST);
      px.rect(92, 30, 4, 22, HN);
      px.rect(92, 30, 1, 22, HL);
    });
    // each arm and its fist in one piece, then the sleeve over it
    [1, -1].forEach(s => {
      const c = s > 0 ? sk[0] : sk[1], fx = mir(15, s);
      px.outlined(() => {
        limb([[mir(27, s), 38], [mir(23, s), 49], [mir(16, s), 43]], 3.4, c);
        px.ellipse(fx, 40, 5, 4.9, sk[0]);
      });
      [37, 40, 43].forEach(y => px.rect(fx - 3, y, 6, 1, sk[1]));
      px.outlined(() => limb([[mir(36, s), 29], [mir(27, s), 39]], 5.2, s > 0 ? sh : shD));
    });
    px.outlined(() => {
      px.rect(48, 19, 12, 6, sk[1]);
      px.poly([[38, 23], [70, 23], [77, 27], [81, 44], [81, 63], [27, 63], [27, 44], [31, 27]], sh);
      px.poly([[75, 27], [77, 27], [81, 44], [81, 63], [79, 63], [79, 44]], shD);
      px.line(33, 28, 31, 35, shL, 1);
    });
    // a big window on the tummy, with the food pipe running down into it
    const f = hole(54, 45, 23, 13.8, [49, 59, 27, 40]);
    const k = 0.62, ox = 43.5, oy = 32;
    const g = make(ox, oy, k, 2.5, [[44.3, 48.1, 1.5], [40.2, 45.6, 2.7], [37.2, 49.2, 2.9], [37.8, 55, 2.9], [42, 66, 2.9]], 1.9);
    const strong = E(0.12, 0.38);
    const v = 2 + sec * 7, lam = 20;
    const lev = x => oy + k * (27 + 11 * E(0.36, 0.77)) + 0.4 * Math.sin(x * 0.6 + sec * 4);
    const m = gut(g.parts, waves(g, v, lam, 0.14 + 0.64 * strong, 0.2 + 0.4 * strong, 4.8), juice(g, lev), f);
    [0.36, 0.46, 0.56, 0.66, 0.76, 0.86].forEach((h, i) => {
      const late = 5 - i, u = E(0.32 + late * 0.04, 0.62 + late * 0.035);
      const s = lerp(h * g.Ls, g.Ls + 3 + i * 4, u), p = at(g.all, s);
      const low = s < g.Ls ? Math.max(0, p.r * (1 - p.q) - 2) * 0.8 : 0;
      if (s > g.Ls * 0.88) {
        const c = lane(g.all, s, i % 2 ? 0.4 : -0.4);
        crumb(m, c.x, c.y, [2, 1][i % 2]);
      } else bit(m, p.x, p.y + low, [2, 1][i % 2], lerp(0.8, 0.5, u));
    });
    rim(f, shL);
    // the squeezes growing: one line beside the stomach, then two, then three
    const pale = [px.get(36, 38), px.get(36, 40), px.get(75, 50), px.get(75, 54), px.get(46, 36), SND];
    for (let n = 0; n < 1 + (strong > 0.45) + (strong > 0.9); n++) for (const [mid, half, out] of [[0.1, 0.3, 0], [3.75, 0.34, 1]]) {
      const r = 12.5 + out + n * 2.4 + 0.5 * Math.sin(sec * 5);
      for (let a = -half; a <= half; a += 0.03) { const x = R(61 + Math.cos(mid + a) * r), y = R(46 + Math.sin(mid + a) * r); if (pale.includes(px.get(x, y))) px.set(x, y, SND); }
    }
    const curl = () => {
      px.ellipse(54, 5, 9.5, 3.2, hair);
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + i / 8 * Math.PI;
        px.ellipse(54 + Math.cos(a) * 11, 10 + Math.sin(a) * 6, 3, 3, hair);
      }
      [[45, 5], [51, 3], [58, 3], [47, 4]].forEach(c => px.rect(c[0], c[1], 2, 1, '#54455c'));
    };
    head(54, 12, sk, () => {}, curl, hair, t > 0.76 ? 'open' : t > 0.36 ? 'smile' : 'flat');
    return;
  }

  if (scene === 4) {
    inBody();
    const T = curve([[-14, 31, 17.5], [20, 30, 17.5], [54, 30.5, 17.5], [88, 31, 17.5], [122, 30, 17.5]], 0, 6, GP);
    const ws = lerp(20, 84, E(0.14, 0.85)) + 0.5 * Math.sin(sec * 2);
    const sq = s => { const u = (s - ws) / 10; return 0.82 * Math.exp(-u * u); };
    // the lining is healthy pink all along; only the puddle and the scraps are left over
    const inside = (x, y, p, dy, r) => {
      const e = dy / p.r;
      if (p.s > ws + 2) {
        const top = r * (0.62 + 0.04 * Math.sin(p.s * 0.3 + sec * 2));
        if (dy > top) return dy < top + 1 ? '#dfae62' : dy > r * 0.86 ? '#a56c34' : '#c98f45';
      }
      if (dy < -r * 0.8) return '#f7bfd0';
      return mod(R(x + 14 - 5 * e * e), 11) === 0 ? '#f0adc2' : '#ffd3df';
    };
    const m = gut([T], sq, inside, null);
    // a leaf, a shred of carrot, a crust, a bit of sweetcorn: each its own shape
    const shape = [[1.55, 0.8], [1.35, 0.7], [1.05, 0.95], [0.9, 1.05]];
    const scrap = (x, y, kind, z) => {
      const c = FOOD[kind], rx = 2.1 * z * shape[kind][0], ry = 2.1 * z * shape[kind][1];
      oval(m, x, y, rx + 0.8, ry + 0.8, c[0]);
      oval(m, x, y, rx - 0.2, ry - 0.2, c[1]);
      if (kind === 0) for (let a = -rx + 1; a <= rx - 1; a++) put(m, x + a, y, c[2]);
      else { put(m, x - rx * 0.4, y - ry * 0.4, c[2]); put(m, x - rx * 0.4 + 1, y - ry * 0.4, c[2]); }
    };
    // where it lies, what it is, how big, where it ends up in the heap
    [[34, 0, 1.4, 13, 3.5], [42, 3, 1, 16, 7.5], [49, 2, 1.6, 19, 3.8], [57, 1, 1.1, 16, 11],
     [64, 1, 1.5, 25, 3.5], [72, 0, 1.1, 21, 9], [79, 3, 1.4, 20, 13], [86, 2, 1.2, 26, 8],
     [94, 0, 1.4, 25, 12], [101, 1, 1.1, 22, 16.5], [108, 2, 1.5, 31, 3.8], [115, 3, 1.1, 30, 8]].forEach((b, i) => {
      const push = ws + b[3], s = Math.max(b[0], push), p = at(T, s);
      const up = lerp(3.5, b[4], sm(0, 7, push - b[0]));
      const roll = push > b[0] ? 0.6 * Math.sin(sec * 3 + i) : 0;
      scrap(p.x, p.y + p.r * (1 - p.q) - up + roll, b[1], b[2]);
    });
    // the squeeze is what makes the sound, so the sound goes along with it
    const c = at(T, ws), gr = E(0.08, 0.26), w = 0.5 * Math.sin(sec * 4);
    [-1, 1].forEach(d => {
      arc(c.x, c.y + d * 11, 8 + w, d * Math.PI / 2, 0.48, gr);
      arc(c.x, c.y + d * 11, 12 + w, d * Math.PI / 2, 0.5, gr);
    });
    return;
  }

  if (scene === 5) {
    inBody();
    const T = curve([[-12, 14, 8], [20, 14, 8], [48, 14, 8], [66, 14.5, 8], [78, 20, 8], [82.5, 31, 8],
      [78, 42, 8], [66, 47.5, 8], [48, 48, 8], [20, 48, 8], [-12, 48, 8]], 0, 2.6, GP);
    const g = { Ls: 0, all: T, L: T[T.length - 1].s };
    const late = Math.max(0, t - 0.45);
    const lam = 44, v = 6 + 30 * t + 190 * late * late;
    const wind = E(0.22, 0.46), sick = E(0.46, 0.62), fast = E(0.55, 0.82);
    const sB = 52, bX = 40;
    const wv = waves(g, v, lam, 0, 0.45 + 0.23 * fast, 7.5);
    const sq = s => {
      const u = (s - sB) / 14, b = Math.exp(-u * u);
      return wv(s) * (1 - 0.9 * b * (0.4 + 0.6 * wind)) - 0.25 * wind * b;
    };
    const m = gut([T], sq, (x, y, p, dy, r) => dy > r * 0.5 ? LQD : LQ, null);
    const germ = (x, y, z, ph) => {
      if (z < 0.25) return;
      x = R(x); y = R(y);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.2 * Math.sin(sec * 2 + ph), q = 6.2 * z;
        px.line(x, y, R(x + Math.cos(a) * q), R(y + Math.sin(a) * q), '#3c1a63', 1);
      }
      blob(null, x, y, 4.3 * z, '#3c1a63');
      blob(null, x, y, 3.4 * z, '#9a58d6');
      blob(null, x - 1, y - 2 * z, 1.2 * z, '#c795f2');
      if (z > 0.8) {
        px.rect(x - 3, y - 1, 2, 2, WHITE); px.set(x - 2, y, K);
        px.rect(x + 1, y - 1, 2, 2, WHITE); px.set(x + 1, y, K);
        px.rect(x - 1, y + 2, 3, 1, K);
      }
    };
    // the trapped wind, swelling at the top of the gut
    const rx = lerp(6, 17, wind), ry = lerp(2.8, 7.2, wind) + 0.2 * Math.sin(sec * 3);
    const cy = lerp(10, 11.6, wind);
    oval(m, bX, cy, rx, ry, AIRS);
    oval(m, bX, cy, rx - 1.1, ry - 1.1, AIR);
    for (let x = R(bX - rx * 0.55); x < bX - rx * 0.05; x++) put(m, x, cy - ry * 0.55, WHITE);
    put(m, bX - rx * 0.62, cy - ry * 0.3, WHITE);
    // crumbs slip along the floor beneath it, small bubbles join it, germs swarm beyond it
    const a = Math.floor(-v / lam) - 1, b = Math.ceil((g.L - v) / lam);
    for (let n = a; n <= b; n++) {
      const base = v + n * lam;
      [[0.11, -0.4, 0], [0.2, 0.45, 1], [0.31, -0.2, 2], [0.7, 0.4, 1], [0.8, -0.1, 0], [0.9, 0.45, 2]].forEach(q => {
        const s = base + q[0] * lam;
        if (s < 1 || s > g.L) return;
        const near = sm(31, 18, Math.abs(s - sB));
        const c = lane(T, s, lerp(q[1], 0.84, near));
        bit(m, c.x, c.y, 1 + mod(n + q[2], 3), 0.68);
      });
      const sb = base + 0.68 * lam;
      if (sb > 1 && sb < g.L) {
        const c = lane(T, sb, -0.5);
        bubble(m, c.x, c.y, 1.9 * (1 - sm(27, 19, Math.abs(sb - sB))));
      }
      const sg = base + 0.5 * lam;
      if (sg > 1 && sg < g.L) {
        const c = lane(T, sg, 0.1);
        germ(c.x, c.y, sick * sm(sB + 19, sB + 28, sg), n);
      }
    }
    const w = 0.5 * Math.sin(sec * 4);
    arc(74, 31, 22 + w, 0, 0.36, 0.35 + 0.65 * E(0.5, 0.66));
    arc(74, 31, 26 + w, 0, 0.42, E(0.6, 0.76));
    arc(74, 31, 30 + w, 0, 0.47, E(0.68, 0.84));
    if (wind > 0.3) px.label('wind', 32, 32);
    if (sick > 0.5) px.label('germs', 59, 32);
    return;
  }

  // ---------- scene 6 ----------
  px.rect(0, 0, W, H, '#d9eaec');
  px.rect(0, 47, W, 14, '#c2d9de');
  const open = 1 - E(0.34, 0.46), sore = E(0.42, 0.54), come = E(0.5, 0.64), reach = E(0.7, 0.84);
  const M = R(20 * (1 - come));
  const ps = ['#f3c3a0', '#d99c78', '#ee9c88'], ds = ['#c78c5f', '#a56c45', '#c8705a'];
  const jm = '#b8593f', jd = '#93432f', jl = '#d67c5e';
  px.outlined(() => limb([[53 + M, 31], [59 + M, 46], [58 + M, 63]], 4.2, jd));
  px.outlined(() => {
    px.rect(26 + M, 19, 12, 6, ps[1]);
    px.poly([[17 + M, 23], [49 + M, 23], [55 + M, 28], [57 + M, 44], [57 + M, 63], [9 + M, 63], [9 + M, 44], [11 + M, 28]], jm);
    px.poly([[53 + M, 28], [55 + M, 28], [57 + M, 44], [57 + M, 63], [54 + M, 63], [54 + M, 44]], jd);
  });
  px.rect(26 + M, 24, 13, 1, jl);
  if (open > 0.12) {
    // the gentle, normal movement inside; the window closes before he feels sore
    const f = hole(33 + M, 46.5, 18.5 * open, 12.4 * open, [32.5 + M - 5 * open, 32.5 + M + 5 * open, lerp(46, 28, open), 46]);
    const g = make(23.6 + M, 34.6, 0.53, 2.1,
      [[24.3 + M, 48.4, 1.4], [20.9 + M, 46.4, 2.3], [18.6 + M, 50, 2.5], [19.6 + M, 56, 2.5], [25 + M, 64, 2.5]], 1.6);
    const v = 4 + sec * 5;
    const lev = x => 43.5 + 0.5 * Math.sin(x * 0.5 + sec * 3);
    const m = gut(g.parts, waves(g, v, 18, 0.52, 0.5, 4.4), juice(g, lev), f);
    flow(g, m, v, 18, lev, 0.7, [0, 2]);
    rim(f, jl);
    const w = 0.5 * Math.sin(sec * 3);
    arc(32 + M, 47, 36 + w, Math.PI, 0.17, open);
    arc(32 + M, 47, 41 + w, Math.PI, 0.2, open);
    arc(32 + M, 47, 36 + w, 0, 0.17, open);
    arc(32 + M, 47, 41 + w, 0, 0.2, open);
  }
  // his own hand goes to the sore tummy
  const hx = M + lerp(8, 27, sore), hy = lerp(63, 50, sore);
  px.outlined(() => {
    limb([[14 + M, 31], [6 + M, 46], [hx - 2, hy]], 4.2, jm);
    limb([[12 + M, 31], [5 + M, 44]], 1.2, jl);
  });
  px.outlined(() => {
    px.ellipse(hx + 3, hy, 4.4, 3.4, ps[0]);
    px.rect(R(hx) + 4, R(hy) - 1, 4, 1, ps[1]);
    px.rect(R(hx) + 4, R(hy) + 1, 4, 1, ps[1]);
  });
  const mx = 32 + M;
  head(mx, 12, ps, () => {}, () => {
    px.ellipse(mx, 4.4, 9.5, 3.4, '#b9bec6');
    px.ellipse(mx - 10, 8, 2, 4, '#b9bec6');
    px.ellipse(mx + 10, 8, 2, 4, '#8f96a1');
    px.rect(mx - 6, 2, 7, 1, '#e3e6ea');
  }, '#8f96a1', t > 0.42 ? 'sad' : 'smile');

  if (come > 0.01) {
    const D = R(50 * (1 - come));
    const bl = '#4b80c4', bd = '#3661a0', bh = '#7ba8de', tube = '#232a45', hair = '#30222c';
    // she comes in holding the stethoscope up, then reaches out with it
    const A = Math.PI * lerp(1.45, 1.05, reach), ca = Math.cos(A), sa = Math.sin(A);
    const ex = 65 + D, ey = 50;
    const gx = ex + 14 * ca, gy = ey + 14 * sa, cx = ex + 23 * ca, cy = ey + 23 * sa;
    px.outlined(() => {
      limb([[101 + D, 44], [102 + D, 63]], 3.2, ds[1]);
      limb([[96 + D, 33], [100 + D, 42]], 4.8, bd);
    });
    px.outlined(() => {
      px.rect(76 + D, 23, 12, 5, ds[1]);
      px.poly([[70 + D, 27], [94 + D, 27], [99 + D, 32], [101 + D, 46], [101 + D, 63], [66 + D, 63], [66 + D, 46], [66 + D, 32]], bl);
      px.poly([[96 + D, 32], [99 + D, 32], [101 + D, 46], [101 + D, 63], [97 + D, 63], [97 + D, 46]], bd);
      px.poly([[77 + D, 27], [87 + D, 27], [82 + D, 32]], ds[1]);
    });
    // stethoscope: from both ears, joining on the chest, one tube to the round end
    px.line(72 + D, 18, 81 + D, 35, tube, 1);
    px.line(92 + D, 18, 83 + D, 35, tube, 1);
    const tubes = curve([[81 + D, 35, 1], [82 + D, 47, 1], [lerp(79, 74, reach) + D, lerp(54, 57, reach), 1],
      [lerp(74, 60, reach) + D, lerp(52, 57.5, reach), 1], [lerp(72, 48, reach) + D, lerp(40, 55, reach), 1],
      [cx + 1, cy + 3, 1]], 0, 1);
    tubes.forEach(p => px.rect(R(p.x), R(p.y), 2, 2, tube));
    // upper arm and sleeve, then the forearm over them
    px.outlined(() => limb([[67 + D, 41], [ex, ey]], 3, ds[0]));
    px.outlined(() => {
      limb([[70 + D, 33], [67 + D, 42]], 5, bl);
      limb([[68 + D, 31], [65 + D, 40]], 1, bh);
    });
    px.outlined(() => limb([[ex, ey], [gx - 2 * ca, gy - 2 * sa]], 3, ds[0]));
    px.outlined(() => {
      px.ellipse(cx, cy, 4.8, 4.8, '#8795a5');
      px.ellipse(cx, cy, 3.5, 3.5, '#e6edf2');
    });
    px.ellipse(cx, cy, 1.6, 1.6, '#8795a5');
    px.set(R(cx) - 2, R(cy) - 2, WHITE);
    px.outlined(() => {
      px.ellipse(gx, gy, 3.8, 3.4, ds[0]);
      limb([[gx, gy], [gx + 4.5 * ca, gy + 4.5 * sa]], 1.2, ds[0]);
    });
    px.rect(R(gx) - 1, R(gy), 3, 1, ds[1]);
    px.rect(R(gx) - 1, R(gy) + 2, 3, 1, ds[1]);
    head(82 + D, 15, ds, () => {
      px.ellipse(82 + D, 14, 13.4, 11.6, hair);
      px.rect(69 + D, 14, 5, 11, hair);
      px.rect(91 + D, 14, 5, 11, hair);
    }, () => {
      px.ellipse(82 + D, 7.5, 9.6, 3.2, hair);
      px.ellipse(73 + D, 10.5, 2, 3, hair);
      px.ellipse(91 + D, 10.5, 2, 3, hair);
      px.rect(76 + D, 6, 6, 1, '#5b4553');
    }, hair, 'smile');
    px.rect(70 + D, 16, 2, 3, tube);
    px.rect(92 + D, 16, 2, 3, tube);
  }
}
