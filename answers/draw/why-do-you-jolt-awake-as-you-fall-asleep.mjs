// "Why do you jolt awake as you fall asleep?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do you jolt awake as you fall asleep?', title = 'HYPNIC JERK';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'You jolt awake because your brain may think you\'re falling as you drift off, and orders your muscles to catch you.',
  'Falling asleep is not a switch, it\'s a slow loosening, with muscles relaxing, breathing slowing, and thoughts turning dreamy.',
  'Nobody is certain why, but one idea is that your brain keeps checking on you, as going suddenly limp could mean you\'ve fallen, or lost your balance.',
  'Sometimes it misjudges that normal loosening as a fall, like a smoke alarm fooled by toast, and fires a quick twitch.',
  'That twitch is the jolt itself, and your brain often adds a dream of a missed step or falling off something.',
  'Once you\'re properly asleep, that checking goes quiet, which may be why jerks strike only at the edge, not through the night.',
  'Being exhausted, stressed, over-caffeinated or exercising late makes the alarm oversensitive, so jerks happen more often and feel bigger.',
  'An occasional jerk is harmless, so knowing it\'s a false alarm, you can relax and drift back to sleep.'
];
export const seconds = [5.4, 6.6, 9.9, 7, 5.8, 8.3, 7.9, 5.8];

export function draw(scene, t, px) {
  const K = "#1a1a24", S = px.seconds || 0, R = Math.round, sin = Math.sin, cos = Math.cos, PIE = Math.PI;
  const E = (a, b) => px.ease(a, b);
  // tones run from dark to light
  const SK = ["#7d4630", "#b5714c", "#d99a6c", "#efbd90", "#fbdcb8"];
  const HR = ["#2c1a26", "#4a2c36", "#74464a", "#a87062"];
  const PJ = ["#4b3178", "#6d479f", "#8f64c4", "#b994e2"];
  const Q = ["#1d5450", "#2f7d70", "#46a08c", "#86d0b4"];
  const PI = ["#a34c68", "#d67a92", "#f0a0b0", "#ffcdd4"];
  const LN = ["#8088ac", "#b8bfda", "#dfe5f4", "#ffffff"];
  const CP = ["#1d2c58", "#2f4a8c", "#5b80cc"];
  const W = ["#1c2042", "#2a305a", "#343c6b"];
  const WD = ["#3f2a34", "#6b4540", "#96644e"];
  const BL = "#dd8568", RED = "#dc4a40", GO = "#f0b84a", GO1 = "#ffe9a0", GRN = "#48b862", TON = "#b5443f";

  // ---------- tools ----------
  function at(x, y, a = 0, k = 1, f = 1) {
    const c = cos(a) * k, s = sin(a) * k;
    const m = (u, v) => [x + u * f * c - v * s, y + u * f * s + v * c];
    m.k = k;
    return m;
  }
  const I = at(0, 0);
  const mixc = (a, b, f) => "#" + [1, 3, 5].map(i =>
    R(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
  function curve(P, open) {
    const n = P.length, o = [];
    const g = i => open ? P[Math.max(0, Math.min(n - 1, i))] : P[(i + n) % n];
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
      for (let j = 0; j < 6; j++) {
        const q = j / 6, w = q * q, e = w * q;
        o.push([0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * q +
          (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * w + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * e)));
      }
    }
    if (open) o.push(P[n - 1]);
    return o;
  }
  const via = (M, P) => P.map(p => M(p[0], p[1]));
  const blob = (M, P, c) => px.poly(curve(via(M, P)), c);
  const flat = (M, P, c) => px.poly(via(M, P), c);
  const disc = (M, u, v, a, b, c) => { const p = M(u, v); px.ellipse(p[0], p[1], a * M.k, b * M.k, c); };
  const dotAt = (M, u, v, c) => { const p = M(u, v); px.set(R(p[0]), R(p[1]), c); };
  function oval(M, u, v, a, b) {
    const o = [];
    for (let i = 0; i < 16; i++) o.push(M(u + a * cos(i * PIE / 8), v + b * sin(i * PIE / 8)));
    return o;
  }
  // a clean line one cell wide along a curve, with no doubled corners
  function stroke(M, P, c, w = 1) {
    const L = curve(via(M, P), true), C = [];
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1], b = L[i];
      const n = Math.max(1, Math.ceil(2 * Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
      for (let j = 0; j <= n; j++) {
        const p = [R(a[0] + (b[0] - a[0]) * j / n), R(a[1] + (b[1] - a[1]) * j / n)];
        const z = C[C.length - 1], y = C[C.length - 2];
        if (z && z[0] === p[0] && z[1] === p[1]) continue;
        if (y && Math.abs(y[0] - p[0]) === 1 && Math.abs(y[1] - p[1]) === 1) C.pop();
        C.push(p);
      }
    }
    C.forEach(p => px.rect(p[0], p[1], 1, w, c));
  }
  // visit every cell inside a shape
  function within(P, f) {
    let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
    P.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(106, Math.ceil(x1));
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(60, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let hit = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const a = P[i], b = P[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
      }
      if (hit) f(x, y);
    }
  }
  // paint a tone only where another tone already is: shading that never spills
  const on = (from, to, P) => within(P, (x, y) => { if (from.indexOf(px.get(x, y)) >= 0) px.set(x, y, to); });

  // ---------- faces ----------
  function eye(cx, cy, rx, ry, shut, lx, ly, lidc, pw, edge) {
    cx = R(cx); cy = R(cy);
    const inside = (x, y) => { const a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b <= 1.05; };
    const lid = cy - ry + 2 * ry * shut, ph = pw + 1;
    const x0 = R(cx + lx - (pw - 1) / 2), y0 = R(cy + ly - (ph - 1) / 2);
    for (let y = cy - 6; y <= cy + 6; y++)
      for (let x = cx - 6; x <= cx + 6; x++) {
        if (!inside(x, y)) continue;
        let c = LN[3];
        if (shut > 0.1 && y < lid - 0.5) c = lidc;
        else if (shut > 0.1 && y < lid + 0.5) c = K;
        else if (shut <= 0.1 && !inside(x, y - 1)) c = edge;
        else if (x >= x0 && x < x0 + pw && y >= y0 && y < y0 + ph && !(x === x0 && y === y0)) c = K;
        px.set(x, y, c);
      }
  }
  const FACE = [[-12, -7], [-5, -14], [6, -14], [12.6, -8], [13, -1], [12.2, 1.6], [13, 6], [10.4, 11.6], [5, 16], [-0.5, 15.6], [-7.6, 11], [-11.6, 5]];
  const FRINGE = [[-13.5, 3], [-16.5, -6], [-10, -17], [2, -20.5], [12.6, -15.4], [15.6, -6], [13.6, 0], [11.6, -6], [6, -9.6], [-1, -9], [-6.4, -5.4], [-9, 0], [-11, 4]];
  // turned a little to our right, lying tipped on the pillow
  function head(x, y, a, k, o) {
    const M = at(x, y, a, k), shut = o.shut || 0, wide = !!o.wide, look = o.look || [0.6, 0];
    px.outlined(() => blob(M, [[-15, -9], [-8, -18], [3, -20.5], [13, -15], [17, -4], [15, 8], [6, 15], [-7, 21], [-17, 23], [-21, 13], [-18, 2]], HR[1]));
    stroke(M, [[-17, 2], [-18.4, 11], [-15, 20]], HR[2]);
    stroke(M, [[-14, 7], [-14, 14], [-10, 19]], HR[0]);
    px.outlined(() => { disc(M, -11.5, 3, 3, 4.2, SK[2]); blob(M, FACE, SK[2]); });
    on(SK[2], SK[1], curve(via(M, [[10, -9], [15, -8], [15, 8], [11, 15], [4, 19], [-4, 17.5], [-9, 11.5], [-4, 13], [2, 14.4], [7, 12.4], [10.4, 7], [11, 0]])));
    on(SK[2], SK[1], curve(via(M, FRINGE.map(p => [p[0] + 0.6, p[1] + 1.9]))));
    on(SK[2], SK[1], oval(M, -11.5, 3.4, 1.5, 2.5));
    on(SK[2], BL, oval(M, -4, 8, 3.8, 2.5));
    on([SK[2], SK[1]], BL, oval(M, 11.4, 8, 1.6, 2));
    on([SK[2], BL], SK[3], oval(M, -5.4, 6.4, 2.4, 1.2));
    on(SK[2], SK[3], oval(M, 1.5, -5, 4, 1.4));
    on(SK[2], SK[3], oval(M, 3, 14, 1.8, 0.9));
    // nose
    stroke(M, [[6.6, 2], [7.8, 6]], SK[1]);
    stroke(M, [[7.8, 6.6], [6, 7.8], [4, 7.2]], SK[0]);
    dotAt(M, 5.6, 4.4, SK[3]); dotAt(M, 5.9, 5.6, SK[3]);
    // eyes
    if (shut > 0.8) {
      on([SK[2], SK[1]], SK[3], oval(M, 0.5, 0.4, 2.6, 1.3));
      stroke(M, [[-3.2, 1.6], [-0.8, 3.4], [1.8, 3.5], [4, 2]], K);
      stroke(M, [[8, 2.2], [10, 3.4], [12.2, 2]], K);
    } else {
      const p = M(0.4, 1.2), q = M(10, 1), h = wide ? 4.3 : 3.4;
      eye(p[0], p[1], 3.3 * k, h * k, shut, look[0], look[1], SK[3], k > 0.8 ? 3 : 2, K);
      eye(q[0], q[1], 2.4 * k, h * 0.94 * k, shut, look[0] * 0.7, look[1], SK[3], 2, K);
    }
    if (o.tired) {
      stroke(M, [[-2.6, 5.8], [0.4, 7], [3.2, 6]], SK[0]);
      stroke(M, [[8.8, 6], [10.4, 6.6], [12, 5.6]], SK[0]);
    }
    // brows
    const bw = k > 0.8 ? 2 : 1;
    if (wide) {
      stroke(M, [[-3.8, -5.4], [0.4, -7.6], [4.4, -7]], HR[0], bw);
      stroke(M, [[8.2, -7], [10.4, -7.4], [12.4, -5.4]], HR[0], bw);
    } else if (o.tired) {
      stroke(M, [[-3.8, -2.6], [0, -4], [4, -5.6]], HR[0], bw);
      stroke(M, [[8, -5.4], [10.4, -4.2], [12.4, -2.8]], HR[0], bw);
    } else {
      stroke(M, [[-3.6, -3.2], [0, -4.8], [4, -4]], HR[0], bw);
      stroke(M, [[8, -4], [10.4, -4.6], [12.4, -3.2]], HR[0], bw);
    }
    // mouth
    if (o.mouth === "oh") {
      const m = M(5, 11), mx = R(m[0]), my = R(m[1]);
      if (k > 0.8) { px.ellipse(mx, my, 2.2, 2.8, K); px.rect(mx - 1, my + 1, 3, 1, TON); }
      else px.ellipse(mx, my, 1.5, 1.9, K);
    } else if (o.mouth === "flat") stroke(M, [[2, 11.2], [5, 11.7], [8, 11]], K);
    else {
      stroke(M, [[1.2, 10.4], [3.6, 12], [6.8, 11.8], [9, 9.8]], K);
      stroke(M, [[3.6, 13.6], [6, 13.4]], SK[1]);
    }
    // the hair in front, with its sheen
    px.outlined(() => blob(M, FRINGE, HR[1]));
    on(HR[1], HR[0], curve(via(M, [[7, -20], [18, -16], [18, 1], [13, 1], [11.6, -8], [6, -12]])));
    stroke(M, [[-13, -5], [-8.4, -12.6], [0.6, -16.4]], HR[3], bw);
    stroke(M, [[-11, -4], [-6, -10], [1.4, -13.2]], HR[2]);
    stroke(M, [[-14, -1], [-13.4, -5]], HR[2]);
  }

  // ---------- hands, placed cell by cell ----------
  const TONE = { a: SK[0], b: SK[1], c: SK[2], d: SK[3], e: SK[4] };
  // hanging: wrist at the top, four fingers down, thumb on the right
  const HANG = [
    "...dccccb.......",
    "...dccccb.......",
    "..dccccccb......",
    "..dcccccccb.....",
    ".dccccccccb.....",
    ".dccccccccccb...",
    ".dcccccccccccb..",
    ".dcadcadcadcacb.",
    ".dcadcadcadbacb.",
    ".dcadcadcadbacb.",
    ".ddaddaddadcadb.",
    ".cbacbacbacb.db.",
    ".dcadcadcadb.eb.",
    ".ebadcadcadb....",
    "....ebadcaeb....",
    ".......eb......."];
  // resting: wrist at the left, fingers to the right, thumb on top
  const REST = [
    ".......ddddde...",
    "......dcccccb...",
    "....ddcaaaa.....",
    "...ddddddddddde.",
    "..dccccccccdccb.",
    "ddcccccaaaaaaa..",
    "cccccccdddddddde",
    "cccccccccccdcccb",
    "cccccccaaaaaaaa.",
    "cccccccddddddde.",
    "bcccccccccdcccb.",
    ".bbccccaaaaaaa..",
    "...bcccddddde...",
    "....bbbbbbbbb..."];
  // holding a dial: thumb over it, first finger under it, the rest folded
  const GRIP = [
    "........dddddd....",
    "......ddcccccccde.",
    ".....dccccccccccb.",
    "....dccccbbbbbbb..",
    "...dccccb.........",
    "..dccccb..........",
    "dddccccb..........",
    "cccccccb..........",
    "cccccccb..........",
    "cccccccb..........",
    "cccccccb..........",
    "ccccccccb......dd.",
    "ccccccccccdddddce.",
    "bcccccdccccccdccb.",
    ".bccccaaaaaaaaaa..",
    "..bccdddddddddb...",
    "...bccccccccccb...",
    "...bbaaaaaaaaa....",
    "....bcdddddddb....",
    "....bccccccccb....",
    ".....baaaaaaa.....",
    ".....bcdddddb.....",
    "......bbbbbb......"];
  // a placed hand turned about one of its own cells
  function turned(rows, ax, ay, x, y, a) {
    const c = cos(a), s = sin(a), X0 = R(x), Y0 = R(y);
    px.outlined(() => {
      for (let Y = Y0 - 24; Y <= Y0 + 24; Y++) for (let X = X0 - 24; X <= X0 + 24; X++) {
        const dx = X - x, dy = Y - y;
        const u = R(c * dx + s * dy + ax + 0.01), v = R(-s * dx + c * dy + ay + 0.01);
        if (v < 0 || v >= rows.length || u < 0 || u >= rows[0].length) continue;
        const ch = rows[Math.abs(v)][Math.abs(u)];
        if (ch !== ".") px.rect(X, Y, 1, 1, TONE[ch]);
      }
    });
  }
  // the hand flung open: wrist at 0,0, fingers to -y; four fingers, then the thumb
  const SOFT = [
    [[-3.8, -8], [-4.8, -12], [-4, -15.4]], [[-1.3, -9], [-1.8, -13.6], [-1.1, -17.4]],
    [[1.3, -9], [1.4, -13.4], [1.8, -17]], [[3.8, -8], [4.4, -11.8], [4.4, -14.8]],
    [[-3.4, -3], [-7, -6.6], [-7.2, -10.6]]];
  const OPEN = [
    [[-3.8, -8], [-6.4, -12], [-8.6, -15.4]], [[-1.4, -9.4], [-2.6, -14], [-3.4, -18.6]],
    [[1.3, -9.4], [2, -14], [2.8, -18.4]], [[3.8, -8.2], [6.2, -12], [8.2, -14.8]],
    [[-3.4, -2.6], [-8, -4.6], [-11.6, -8]]];
  const blend = (A, B, g) => A.map((c, i) => c.map((p, j) => [p[0] + (B[i][j][0] - p[0]) * g, p[1] + (B[i][j][1] - p[1]) * g]));
  function hand(M, F) {
    const k = M.k, palm = [[-3.2, 3], [-4.6, -3], [-5, -8], [-2.4, -10.2], [2.4, -10.2], [5, -8.2], [4.6, -3], [3.2, 3]];
    px.outlined(() => {
      blob(M, palm, SK[1]);
      px.poly(curve(palm.map(p => { const q = M(p[0] * 0.86, p[1] * 0.94); return [q[0] - 0.5, q[1] - 0.7]; })), SK[2]);
      F.forEach((c, i) => {
        const r = (i === 4 ? 1.8 : 1.55) * k, L = curve(via(M, c), true);
        L.forEach(p => px.ellipse(p[0], p[1], r, r, SK[1]));
        L.forEach(p => px.ellipse(p[0] - 0.35, p[1] - 0.5, r - 0.5, r - 0.5, SK[2]));
      });
    });
    F.forEach((c, i) => {
      const a = M(c[0][0], c[0][1]), b = M(c[1][0], c[1][1]), e = M(c[2][0], c[2][1]);
      if (i < 4) px.set(R(a[0] - 0.4), R(a[1] - 0.4), SK[3]);
      px.set(R(b[0] - 0.4), R(b[1] - 0.4), SK[3]);
      px.set(R(e[0] - 0.2), R(e[1] - 0.2), SK[4]);
    });
  }
  // a pyjama sleeve or leg with folds, ending cleanly in its cuff
  function sleeve(P, r0, r1, c = PJ) {
    const L = curve(P, true), n = L.length - 1, rad = i => r0 + (r1 - r0) * i / n, end = L[n];
    const body = i => i < 2 || Math.hypot(L[i][0] - end[0], L[i][1] - end[1]) >= r1 * 0.95;
    px.outlined(() => {
      L.forEach((p, i) => { if (body(i)) px.ellipse(p[0], p[1], rad(i), rad(i), c[1]); });
      L.forEach((p, i) => { if (body(i)) px.ellipse(p[0] - 0.6, p[1] - 0.9, rad(i) - 1.1, rad(i) - 1.1, c[2]); });
    });
    const side = i => {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      if (nx * 0.5 + ny < 0) { nx = -nx; ny = -ny; }
      return [nx, ny];
    };
    // light along the upper side, folds from the lower
    const hi = [];
    for (let i = 2; i <= n - 3; i += 2) { const s = side(i); if (body(i)) hi.push([L[i][0] - s[0] * rad(i) * 0.5, L[i][1] - s[1] * rad(i) * 0.5]); }
    if (hi.length > 1) stroke(I, hi, c[3]);
    [0.4, 0.56].forEach((f, j) => {
      const i = R(n * f), s = side(i), r = rad(i), p = L[i];
      stroke(I, [[p[0] + s[0] * r * 0.8, p[1] + s[1] * r * 0.8], [p[0] + s[0] * r * 0.1 + (j ? -1 : 1), p[1] + s[1] * r * 0.1]], c[0]);
    });
    const a = L[n - 2], d = Math.hypot(end[0] - a[0], end[1] - a[1]) || 1;
    const ux = (end[0] - a[0]) / d, uy = (end[1] - a[1]) / d, w = r1 + 0.6;
    px.outlined(() => px.poly([[end[0] - uy * w, end[1] + ux * w], [end[0] + uy * w, end[1] - ux * w],
      [end[0] + uy * w - ux * 3, end[1] - ux * w - uy * 3], [end[0] - uy * w - ux * 3, end[1] + ux * w - uy * 3]], c[3]));
  }
  // the near arm, over the quilt: flop hangs the hand over the side, up flings it open
  function reach(flop, up, jig = 0, dx = 0, ux = 53, hk = 0.88) {
    const mix = (a, b) => a + (b - a) * up;
    const wx = mix(52 + 2 * flop + dx, ux) + jig, wy = mix(47 - 3.5 * flop, 44.5);
    const P = [[37, 53], [mix(44 + dx * 0.4, 46), mix(50.5 - 1.5 * flop, 53)], [wx - mix(0, 0.4), wy + mix(0, 1)]];
    const L = curve(P, true);
    // its shadow on the quilt
    for (let y = 44; y < 56; y++) for (let x = 38; x < 66; x++) {
      const c = px.get(x, y);
      if ((c === Q[2] || c === Q[3]) && L.some(p => Math.abs(p[0] + 2 - x) < 3.6 && Math.abs(p[1] + 3.4 - y) < 3.4)) px.set(x, y, Q[1]);
    }
    if (up < 0.5) on([Q[2], Q[3]], Q[1], oval(I, wx + 9 - 5 * flop, 52, 9, 3.6));
    if (up > 0.5) hand(at(wx, wy, mix(PIE / 2 * (1 + flop), 0.1), hk), blend(SOFT, OPEN, up));
    else {
      const rot = flop * (1 - up) * PIE / 2 - up * PIE / 2;
      if (rot > PIE / 4) turned(HANG, 5.5, 0, wx, wy, rot - PIE / 2);
      else turned(REST, 0, 7.5, wx, wy, rot);
    }
    sleeve(P, 4, 3.6);
  }
  // a bare foot from the side: the leg comes from -v, the toes point to +u
  function footSide(x, y, a, k) {
    const M = at(x, y, a, k);
    px.outlined(() => blob(M, [[-2.8, -5], [2.6, -5], [4.8, -0.8], [8.6, 1], [11.2, 1.8], [11.6, 3.4], [9, 4.2], [4.2, 3.4], [-1, 4.3], [-3.9, 2.8], [-3.3, -1]], SK[2]));
    on(SK[2], SK[1], via(M, [[-5, 2.5], [12.4, 3], [12.4, 6], [-5, 6]]));
    stroke(M, [[2.2, -2.4], [5, 0.4], [7.6, 1.6]], SK[3]);
    if (k > 1) {
      on(SK[2], SK[3], oval(M, -0.4, -1.4, 1.3, 1.1));
      on(SK[1], BL, oval(M, -1.8, 3, 1.8, 1.4));
      on(SK[1], BL, oval(M, 7.6, 3.6, 1.4, 1.2));
      stroke(M, [[8.6, 1.2], [9.1, 2.9]], SK[0]);
      dotAt(M, 10.9, 2, SK[4]); dotAt(M, 10.3, 1.9, SK[4]);
    }
  }

  // ---------- the room and the bed ----------
  function room(win, glow) {
    px.rect(0, 0, 107, 61, W[1]);
    if (!win) { px.poly([[0, 21], [0, 40], [60, 61], [107, 61], [107, 46]], W[2]); return; }
    px.poly([[34, 0], [58, 0], [107, 34], [107, 61], [84, 61], [34, 15]], W[2]);
    if (glow) glow();
    px.outlined(() => px.rect(4, -2, 28, 17, LN[1]));
    px.rect(4, 14, 28, 1, LN[0]);
    px.rect(6, 0, 11, 12, W[0]); px.rect(19, 0, 11, 12, W[0]);
    px.ellipse(11, 6, 4, 4, GO1); px.ellipse(13, 5, 3.2, 3.4, W[0]);
    px.set(22, 3, LN[3]); px.set(27, 7, LN[1]); px.set(23, 9, LN[1]);
    px.outlined(() => px.rect(2, 15, 32, 2, LN[2]));
  }
  function bedBack() {
    px.outlined(() => { px.rect(-2, 25, 7, 40, WD[1]); px.rect(-2, 23, 5, 3, WD[1]); });
    px.rect(0, 24, 3, 1, WD[2]); px.rect(1, 27, 1, 28, WD[2]); px.rect(4, 27, 1, 30, WD[0]);
    px.outlined(() => blob(I, [[5, 41], [8, 31], [22, 31], [41, 32], [47, 40], [45, 52], [24, 59], [6, 57]], LN[2]));
    on(LN[2], LN[1], curve([[40, 30], [50, 36], [48, 56], [24, 62], [4, 60], [8, 54], [28, 54], [42, 48]]));
    stroke(I, [[9, 33.5], [20, 32.6], [34, 33]], LN[3], 2);
    stroke(I, [[45, 38], [42, 41], [41, 45]], LN[0]);
    stroke(I, [[7, 50], [10, 48], [10, 45]], LN[1]);
    px.outlined(() => blob(I, [[26, 55], [34, 49], [46, 48], [50, 62], [20, 63]], PJ[1]));
    stroke(I, [[29, 54], [34, 51.4], [40, 50.6]], PJ[3]);
  }
  const hump = (x, m, w) => Math.exp(-(x - m) * (x - m) / (w * w));
  function bedFront(kx = 86, kh = 0) {
    const br = 0.7 * sin(S * 1.6);
    const top = x => 50 - (4 + br) * hump(x, 56, 15) - 3 * hump(x, 88, 16) - kh * hump(x, kx, 9);
    const P = [];
    for (let x = 40; x <= 110; x += 2) P.push([x, top(x)]);
    const strip = (a, b) => P.map(p => [p[0], p[1] + a]).concat(P.slice().reverse().map(p => [p[0], p[1] + b + 0.9 * sin(p[0] * 0.33)]));
    px.outlined(() => px.poly(P.concat([[110, 64], [30, 64]]), Q[2]));
    on(Q[2], Q[1], P.map(p => [p[0], p[1] + 6 + 1.1 * sin(p[0] * 0.33)]).concat([[110, 64], [30, 64]]));
    on(Q[2], Q[3], strip(-2, 2));
    [50, 63, 76, 89, 102].forEach(x => {
      const y = top(x);
      stroke(I, [[x, y + 1], [x - 2.2, y + 5], [x - 3, 60]], Q[0]);
      stroke(I, [[x + 1.4, y + 2.4], [x, y + 5]], Q[3]);
    });
    // the sheet turned down over the edge
    px.outlined(() => px.poly([[39.5, top(40) - 0.8], [46, top(46) - 0.6], [38, 64], [28, 64]], LN[2]));
    on(LN[2], LN[1], [[43.6, 44], [49, 44], [41, 64], [34, 64]]);
    // the wooden side of the bed
    px.outlined(() => px.rect(-2, 56, 112, 8, WD[1]));
    px.rect(0, 56, 107, 1, WD[2]); px.rect(0, 60, 107, 1, WD[0]);
    [14, 72].forEach(x => px.rect(x, 58, 16, 1, WD[0]));
  }

  // ---------- the dream ----------
  function cloud(x, y, rx, ry, f) {
    if (f < 0.1) return;
    const P = [[0, 0, 0.82, 0.78], [-0.6, 0.12, 0.4, 0.52], [0.62, 0.12, 0.38, 0.5], [-0.42, -0.42, 0.44, 0.52],
      [0.1, -0.5, 0.44, 0.5], [0.52, -0.32, 0.42, 0.5], [-0.3, 0.5, 0.44, 0.46], [0.34, 0.48, 0.46, 0.46]];
    px.outlined(() => {
      P.forEach(p => px.ellipse(x + p[0] * rx * f, y + p[1] * ry * f, p[2] * rx * f, p[3] * ry * f, LN[1]));
      P.forEach(p => px.ellipse(x + p[0] * rx * f - 0.7, y + p[1] * ry * f - 1.1, Math.max(0.5, p[2] * rx * f - 1), Math.max(0.5, p[3] * ry * f - 1), LN[3]));
    });
  }
  const puff = (x, y, r) => px.outlined(() => px.ellipse(x, y, r, r, LN[3]));
  // a small limb in pyjamas with a bare end
  function tube(P, r, c0, c1, skin) {
    const L = curve(P, true), B = skin ? L.slice(0, -3) : L, e = L[L.length - 1];
    px.outlined(() => {
      if (skin) px.ellipse(e[0], e[1], r * 0.98, r * 0.98, SK[2]);
      B.forEach(p => px.ellipse(p[0], p[1], r, r, c0));
      B.forEach(p => px.ellipse(p[0] - 0.4, p[1] - 0.5, Math.max(0.5, r - 0.8), Math.max(0.5, r - 0.8), c1));
    });
    if (skin) px.set(R(e[0] - 0.5), R(e[1] - 0.6), SK[3]);
  }
  // the sleeper's own head, small; when falling the hair streams up
  function smallHead(x, y, k, falling) {
    x = R(x); y = R(y);
    const M = at(x, y, 0, k);
    px.outlined(() => {
      if (falling) blob(M, [[-4.8, 1], [-5.4, -4], [-4.8, -9.4], [-2.6, -6.8], [-0.4, -10], [1.6, -6.8], [4.6, -9], [5.2, -4], [4.6, 0]], HR[1]);
      else blob(M, [[-5, -3], [-3, -6], [1.5, -6.2], [4.6, -3.6], [4, 0], [0, 6], [-3, 8.5], [-6.4, 8], [-6, 2]], HR[1]);
      disc(M, 0, 0, 4.6, 4.7, SK[2]);
    });
    on(SK[2], SK[1], via(M, [[3.2, -2], [6, -2], [5, 6], [-2, 6], [0, 4], [2.6, 2.6]]));
    blob(M, [[-5, 0.5], [-5, -3], [-2, -5.4], [2, -5.4], [4.8, -3], [5, -0.6], [2.6, -2.8], [-2, -2.6], [-3.8, -0.6]], HR[1]);
    stroke(M, [[-3.6, -2.8], [-1, -4.6]], HR[3]);
    if (falling) {
      stroke(M, [[-4, -5], [-4, -7.6]], HR[3]);
      [x - 3, x + 1].forEach(e => { px.rect(e, y - 1, 2, 3, LN[3]); px.rect(e + 1, y, 1, 2, K); });
      px.rect(x - 1, y + 3, 2, 2, K);
    } else {
      px.rect(x, y - 1, 1, 2, K); px.rect(x + 3, y - 1, 1, 2, K);
      px.rect(x + 1, y + 3, 2, 1, K);
    }
  }
  // the sleeper as the brain imagines them: falling towards us, arms and legs flung out behind
  function faller(x, y, k) {
    x = R(x); y = R(y);
    const M = at(x, y, 0, k), w = 0.7 * sin(S * 4);
    const limb = (P, c0, c1) => tube(via(M, P), 2 * k, c0, c1, true);
    // the air rushing up past
    [[-13, -8, 5, 4], [12, -7, 5, 3], [-1, -11, 3, 4]].forEach(q => px.rect(x + q[0], y + R(q[1] - (S * 8) % q[2]) + 1, 1, q[3], LN[0]));
    limb([[-2, -2], [-4.4, -6], [-7.4 - w, -10.6]], PJ[0], PJ[1]);
    limb([[2, -2], [4.4, -6], [7.4 + w, -10.6]], PJ[0], PJ[1]);
    limb([[-4, 1], [-10, 1.6], [-16, -3.4 + w]], PJ[1], PJ[2]);
    limb([[4, 1], [10, 1.6], [16, -3.4 - w]], PJ[1], PJ[2]);
    px.outlined(() => blob(M, [[-6, -1], [-3, -4], [3, -4], [6, -1], [5.4, 4], [-5.4, 4]], PJ[2]));
    const h = M(0, 4.4);
    smallHead(h[0], h[1], k * 1.1, true);
  }

  // ---------- the brain on watch ----------
  const BX = 84, BY = 34, BK = 0.95;
  function glove(x, y) {
    px.outlined(() => {
      px.ellipse(x, y, 2.9, 2.7, LN[1]);
      px.ellipse(x - 0.5, y - 0.6, 2.2, 1.9, LN[3]);
    });
    px.rect(R(x), R(y), 3, 1, LN[0]);
  }
  function brainArm(P) {
    const L = curve(P, true), e = P[P.length - 1];
    px.outlined(() => {
      L.forEach(p => px.ellipse(p[0], p[1], 1.7, 1.7, PI[1]));
      L.forEach(p => px.ellipse(p[0] - 0.4, p[1] - 0.5, 1, 1, PI[2]));
    });
    glove(e[0], e[1]);
  }
  const ARC = ["k...k", ".kkk."];
  function brain(o) {
    const x = BX, y = BY + (o.dy || 0), k = BK, a = o.tip || 0, M = at(x, y, a, k), F = at(x, BY, 0, k);
    on([Q[2], Q[3]], Q[1], oval(I, x + 2, BY + 17, 17, 4));
    [-6.5, 6.5].forEach(u => {
      px.outlined(() => { disc(F, u, 12.6, 1.8, 2.6, PI[1]); disc(F, u - 0.6, 15.6, 3.8, 2.1, CP[0]); });
      const p = F(u - 2.6, 14.6); px.rect(R(p[0]), R(p[1]), 2, 1, CP[2]);
    });
    const L = [[0, 0, 16, 11], [-11, -5, 6.4, 6], [-4, -8, 7, 5.4], [5, -8, 7, 5.4], [11.4, -4.6, 6, 6], [-14, 2.4, 5, 5.6], [14, 2.6, 5, 5.6], [-9, 7, 6.4, 5], [9, 7, 6.4, 5], [0, 8.4, 7.6, 4.8]];
    px.outlined(() => {
      L.forEach(q => disc(M, q[0], q[1], q[2], q[3], PI[1]));
      L.forEach(q => disc(M, q[0] - 0.9, q[1] - 1.3, q[2] - 1, q[3] - 1, PI[2]));
    });
    // the folds, each with a lit ridge beside it
    [[-13, -6.4, 2, 1.1], [-16.4, 0.6, 1.2, 1.8], [-10.4, 5.4, 2, 1], [-1.6, 10.6, 2, 0.8], [11.4, -4.6, 1.4, 1], [15, 1.4, 1, 1.4], [8.4, 5.8, 1.6, 0.9]]
      .forEach(q => on(PI[2], PI[3], oval(M, q[0], q[1], q[2], q[3])));
    [[[-18, -2], [-14.4, -3], [-13, 0.6], [-15.4, 4]], [[-10.4, -7], [-10, -3.6], [-11.6, -1]], [[-14.6, 8], [-11, 6.8], [-8, 9.6]],
      [[18, -1], [14.6, -2.6], [12.8, 1], [15.4, 5]], [[11, -8], [10.2, -4.4], [12, -1.4]], [[14.6, 9], [11, 7], [8, 10]], [[-4, 12.4], [-0.6, 11.4], [3, 12.2]]]
      .forEach(P => stroke(M, P, PI[0]));
    // face
    const look = o.look || [-1, 1];
    [-5.4, 5.4].forEach(u => {
      const p = M(u, 0.8);
      if (o.shut) px.sprite(ARC, R(p[0]) - 2, R(p[1]) + 1, { k: K });
      else eye(p[0], p[1], 3.4, 4.2, 0, look[0], look[1], PI[1], 3, PI[0]);
    });
    const m = M(0, 7.6), mx = R(m[0]), my = R(m[1]);
    if (o.mouth === "oh") { px.ellipse(mx, my, 2.2, 2.6, K); px.rect(mx - 1, my + 1, 3, 1, TON); }
    else if (o.mouth === "smile") px.sprite(ARC, mx - 2, my - 1, { k: K });
    else px.rect(mx - 2, my, 5, 1, K);
    // the cap, with the chequered band of a British police officer
    const C = at(x, y - (o.lift || 0), a + (o.cap || 0), k);
    px.outlined(() => flat(C, [[-12, -7.4], [-12, -10.6], [-16.4, -14], [-13.4, -18], [-5, -20], [5, -20], [13.4, -18], [16.4, -14], [12, -10.6], [12, -7.4]], CP[1]));
    on(CP[1], CP[0], via(C, [[5, -21], [18, -20], [18, -11], [12, -11], [9, -14]]));
    stroke(C, [[-14, -14.6], [-11.6, -17], [-4, -18.6]], CP[2]);
    flat(C, [[-12, -10.8], [12, -10.8], [12, -7.4], [-12, -7.4]], CP[0]);
    for (let i = 0; i < 12; i++) for (let r = 0; r < 2; r++) {
      const p = C(-11.6 + i * 2.05, -10.2 + r * 1.2);
      px.rect(R(p[0]), R(p[1]), 2, 1, (i + r) % 2 ? LN[3] : K);
    }
    px.outlined(() => blob(C, [[-12.6, -7.4], [0, -8], [12.6, -7.4], [10.6, -5], [0, -4], [-10.6, -5]], CP[0]));
    stroke(C, [[-9, -6.4], [-3, -6]], CP[2]);
    const b = C(0, -14.6), bx = R(b[0]), by = R(b[1]);
    px.outlined(() => px.ellipse(bx, by, 2.3, 2.3, GO));
    px.rect(bx - 1, by - 1, 1, 2, GO1);
    if (!o.free) { const p = M(-15.4, 9), q = M(15.4, 9); glove(p[0], p[1]); glove(q[0], q[1]); }
  }

  // ---------- the smoke alarm on the ceiling ----------
  function alarm(x, k, mode, level) {
    px.outlined(() => {
      px.rect(R(x - 16 * k), -2, R(32 * k), R(3 * k) + 2, LN[2]);
      px.poly([[x - 14 * k, 3 * k], [x + 14 * k, 3 * k], [x + 13 * k, 5.6 * k], [x + 9.6 * k, 8 * k], [x - 9.6 * k, 8 * k], [x - 13 * k, 5.6 * k]], LN[1]);
    });
    px.rect(R(x - 15 * k), 0, R(18 * k), 1, LN[3]);
    px.rect(R(x + 9 * k), 0, R(6 * k), R(3 * k), LN[1]);
    if (level === undefined) {
      for (let i = -3; i <= 3; i++) if (i) px.rect(R(x + i * 3.4 * k), 4, 1, 3, LN[0]);
    } else {
      for (let i = 0; i < 6; i++) {
        const c = i < level ? [GRN, GRN, GO, GO, RED, RED][i] : LN[0];
        px.rect(R(x - 15 + i * 5), 5, 4, 4, K); px.rect(R(x - 15 + i * 5) + 1, 6, 3, 3, c);
      }
    }
    const y = R(8.8 * k), r = 2.4 * (k > 1 ? 1.3 : 1);
    px.outlined(() => px.ellipse(x, y, r, r, mode > 0 ? RED : mode < 0 ? LN[0] : GRN));
    px.set(x - 1, y - 1, mode < 0 ? LN[1] : LN[3]);
  }
  function waves(x, y, r, f) {
    [-1, 1].forEach(s => {
      for (let i = 0; i < 3; i++) {
        if (f < (i + 0.5) / 3) continue;
        const q = r + i * 2.6 + 0.4 * sin(S * 2.4), P = [];
        for (let a = -0.1; a <= 0.71; a += 0.16) P.push([q * cos(a), q * sin(a)]);
        stroke(at(x, y, 0, 1, s), P, RED);
      }
    });
  }
  function zeds(x, y, n) {
    for (let i = 0; i < n; i++) {
      const f = (S * 0.22 + i / n) % 1;
      if (f > 0.92) continue;
      const a = R(x + 11 * f + 1.5 * sin(f * 6)), b = R(y - 15 * f);
      px.rect(a, b, 5, 1, LN[3]); px.set(a + 3, b + 1, LN[3]); px.set(a + 2, b + 2, LN[3]);
      px.set(a + 1, b + 3, LN[3]); px.rect(a, b + 4, 5, 1, LN[3]);
    }
  }
  const HX = 25, HY = 38, HA = -0.35, HK = 0.95;

  // ---------- the scenes ----------
  if (scene === 0) {
    // the fall that is only thought, and the jolt that is real
    const j = E(0.46, 0.51), f = E(0.08, 0.2), jig = j * (1 - E(0.52, 0.68)) * 0.9 * sin(S * 18);
    room(false);
    bedBack();
    cloud(76, 31.5, 17, 12.5, f);
    if (f > 0.4) puff(46, 24, 1.3);
    if (f > 0.7) puff(53, 22.6, 2);
    if (f > 0.88) faller(76, 32 + 0.9 * sin(S * 3), 0.85);
    head(HX, 40 - 1.4 * j, HA + 0.12 * j, 0.92, j > 0.5 ? { wide: true, mouth: "oh", look: [0.7, 0] } : { shut: 1 });
    bedFront(76, 2.5 * j);
    if (j > 0.04) {
      // the leg kicks out from under the quilt, foot and all
      const ax = 84 + 13 * j, ay = 52 - 5 * j + jig * 0.6;
      on([Q[2], Q[3]], Q[1], oval(I, 90, 54, 13, 3.4));
      footSide(ax, ay, -PIE / 2 - 0.1, 1.4);
      sleeve([[77, 51.5], [(72 + ax) / 2, 51.4], [ax - 5, ay + 0.4]], 5.2, 4.6);
      px.outlined(() => blob(I, [[71, 46], [75.6, 43.4], [80, 46.6], [81, 52], [78, 57], [73, 57], [74.6, 51]], Q[3]));
      on(Q[3], Q[2], curve([[78, 46], [84, 46], [82, 60], [72, 60], [76.4, 54]]));
    }
    reach(0, j, jig, 0, 51, 0.8);
    return;
  }

  if (scene === 1) {
    // the light is let down little by little, and so is the sleeper
    const s = Math.min(1, Math.max(0, (t - 0.06) / 0.76)), l = 1 - s, lv = R(l * 8) / 8;
    room(true, () => {
      if (l < 0.03) return;
      const g = 0.3 + 0.7 * l;
      const c1 = mixc(W[1], "#5c4a62", lv), c2 = mixc(W[1], "#96705c", lv), c3 = mixc(W[1], "#d3a066", lv);
      const ring = r => oval(I, 86, 24, r * 1.25 * g, r * g);
      on([W[1], W[2]], c1, ring(78));
      on([c1], c2, ring(54));
      on([c2], c3, ring(33));
    });
    bedBack();
    head(HX, HY - 1.6 * l, HA + 0.24 * l, HK, { shut: Math.min(1, s * 1.05), mouth: s > 0.8 ? "smile" : "flat", look: [0.8, 0.4 * s] });
    bedFront();
    // the bedside table and the lamp
    px.outlined(() => px.rect(64, 54, 46, 10, WD[1]));
    px.rect(64, 54, 43, 1, WD[2]); px.rect(74, 55, 30, 2, WD[0]);
    px.outlined(() => px.rect(84, 28, 4, 8, LN[0])); px.rect(84, 30, 1, 6, LN[2]);
    px.outlined(() => blob(I, [[75, 43], [78, 36], [86, 34], [94, 36], [97, 43], [97, 53], [86, 54], [75, 53]], CP[1]));
    on(CP[1], CP[0], curve([[92, 33], [100, 38], [100, 56], [84, 56], [91, 51], [93, 43]]));
    stroke(I, [[77, 43], [79, 38], [84, 35.8]], CP[2]);
    // the whole shade dims together
    const c0 = mixc("#6a5560", "#dc9438", lv), cm = mixc("#8d7674", "#f4c054", lv), ch = mixc("#a98a80", "#ffeeb0", lv);
    px.outlined(() => px.poly([[77, 4], [95, 4], [104, 28], [68, 28]], cm));
    on(cm, c0, [[92, 3], [97, 3], [107, 29], [98, 29]]);
    on(cm, ch, [[79, 3], [88, 3], [92, 29], [73, 29]]);
    px.rect(77, 4, 18, 1, WD[2]); px.rect(68, 27, 36, 1, WD[2]);
    // the dimmer, and the hand that turns it
    const kx = 86, ky = 43, A = 0.4 * l;
    px.outlined(() => px.ellipse(kx, ky, 5.4, 5.4, LN[0]));
    px.ellipse(kx - 0.5, ky - 0.6, 4.4, 4.4, LN[1]);
    px.ellipse(kx - 1, ky - 1.2, 2.8, 2.6, LN[2]);
    const p = -PIE / 2 + 1.6 * l - 0.8;
    px.line(kx, ky, R(kx + 4.2 * cos(p)), R(ky + 4.2 * sin(p)), K, 2);
    const G = at(kx, ky, A), w = (u, v) => G(u - 13, v - 7.5);
    turned(GRIP, 13, 7.5, kx, ky, A);
    sleeve([[38, 54], [52, 53], w(-9, 9.5), w(1, 9.5)], 4.2, 3.9);
    if (s < 0.2) px.label("awake", 53, 8);
    if (s > 0.94) px.label("asleep", 53, 8);
    return;
  }

  if (scene === 2) {
    // the brain goes its rounds; an arm falls limp and the torch stops on it
    const flop = E(0.5, 0.58), lock = E(0.54, 0.65), q = t > 0.66;
    room(true);
    bedBack();
    head(HX, HY, HA, HK, { shut: 1 });
    bedFront();
    reach(flop, 0);
    const tx = (37 + 9 * sin(S * 1.1)) * (1 - lock) + 57 * lock, ty = 42 * (1 - lock) + 50 * lock;
    const G = [60, 24], ang = Math.atan2(ty - G[1], tx - G[0]), T = at(G[0], G[1], ang, 1);
    const cone = (m, r) => {
      const P = [T(9, -m), T(9, m)];
      for (let i = 0; i <= 8; i++) P.push([tx + r * cos(ang + PIE / 2 - i * PIE / 8), ty + r * sin(ang + PIE / 2 - i * PIE / 8)]);
      return P;
    };
    // the beam lightens whatever it falls on
    const B0 = "#545468", B1 = "#8c8566", UP = {};
    [[W[0], B1], [W[1], B1], [W[2], B1], [B0, B1], [Q[0], Q[1]], [Q[1], Q[2]], [Q[2], Q[3]], [PJ[0], PJ[1]], [PJ[1], PJ[2]], [PJ[2], PJ[3]],
      [SK[1], SK[2]], [SK[2], SK[3]], [SK[3], SK[4]], [WD[0], WD[1]], [WD[1], WD[2]], [LN[0], LN[1]], [LN[1], LN[2]], [LN[2], LN[3]], [HR[1], HR[2]], [HR[2], HR[3]]]
      .forEach(m => { UP[m[0]] = m[1]; });
    on([W[0], W[1], W[2]], B0, cone(4, 12));
    within(cone(3, 9.5), (x, y) => { const c = UP[px.get(x, y)]; if (c) px.set(x, y, c); });
    brain({ look: [-1, 1], mouth: q ? "oh" : "flat", lift: q ? 1.5 : 0, free: true });
    const g = at(BX, BY, 0, BK)(15.4, 9); glove(g[0], g[1]);
    // the arm held well out, the torch in the glove
    const AL = curve([[70, 35], [65.4, 30.6], [G[0] + 1, G[1] + 1]], true);
    px.outlined(() => {
      AL.forEach(p => px.ellipse(p[0], p[1], 1.8, 1.8, PI[1]));
      AL.forEach(p => px.ellipse(p[0] - 0.4, p[1] - 0.5, 1.1, 1.1, PI[2]));
    });
    px.outlined(() => flat(T, [[-7, -2], [4, -2], [4, 2], [-7, 2]], LN[0]));
    stroke(T, [[-6, -0.8], [3, -0.8]], LN[2]);
    px.outlined(() => flat(T, [[4, -2.2], [7, -4], [10, -4], [10, 4], [7, 4], [4, 2.2]], GO));
    stroke(T, [[9.6, -3], [9.6, 3]], GO1);
    glove(G[0], G[1]);
    if (q) px.label("fallen?", 47, 8);
    return;
  }

  if (scene === 3) {
    // the arm only flops; the brain sees a fall; the alarm goes; the hand jerks
    const flop = E(0.06, 0.16), think = E(0.35, 0.44), ring = E(0.48, 0.56), j = E(0.54, 0.59);
    const jig = j * (1 - E(0.6, 0.74)) * 0.9 * sin(S * 18);
    room(false);
    if (ring > 0.1) waves(84, 3, 18, ring);
    alarm(84, 1, ring > 0.2 ? 1 : 0);
    bedBack();
    head(HX, HY - 1.2 * j, HA + 0.12 * j, HK, j > 0.5 ? { wide: true, mouth: "oh", look: [0.8, 0] } : { shut: 1 });
    bedFront();
    cloud(44, 13.5, 18.5, 12.2, think);
    if (think > 0.5) puff(65, 21, 1.5);
    if (think > 0.88) faller(44, 14 + 0.8 * sin(S * 3), 0.87);
    brain({ look: think > 0.4 ? [-1, -1] : [-1, 1], mouth: think > 0.4 ? "oh" : "flat" });
    reach(flop, j, jig);
    if (t > 0.13 && t < 0.35) px.label("just floppy", 54, 30);
    if (j > 0.5) px.label("falling!", 13, 9);
    return;
  }

  if (scene === 4) {
    // down the dream stairs to a step that is not there
    const e1 = E(0.05, 0.16), e2 = E(0.15, 0.26), e3 = E(0.25, 0.36), e4 = E(0.35, 0.46), d = E(0.5, 0.58), j = E(0.53, 0.59);
    const ST = ["#8a5232", "#b8773f", "#d59652", "#f6cf92"];
    px.rect(0, 0, 107, 61, W[1]);
    px.outlined(() => { px.rect(-2, -2, 111, 49, LN[3]); for (let i = 0; i < 9; i++) px.ellipse(-2 + i * 14, 47, 8.6, 4.6, LN[3]); });
    px.rect(0, 0, 107, 46, LN[2]);
    for (let i = 0; i < 9; i++) px.ellipse(-2 + i * 14, 46, 7.6, 4.2, LN[2]);
    for (let x = 3; x < 107; x += 13) px.rect(x, 0, 5, 46, "#d2d9ec");
    // the banister behind, with no rail posts where the step is gone
    const rail = x => 17 + (x - 41) * 7 / 18;
    [[3, 16], [10, 16], [18, 23], [26, 23], [36, 30], [44, 30], [74, 44], [82, 44], [91, 47]].forEach(q => {
      const y = R(rail(q[0]));
      px.rect(q[0], y, 2, q[1] - y, LN[1]); px.rect(q[0] + 1, y, 1, q[1] - y, LN[0]);
    });
    px.outlined(() => px.poly([[-4, rail(-4)], [99, rail(99)], [99, rail(99) + 3], [-4, rail(-4) + 3]], WD[1]));
    stroke(I, [[-2, rail(-2) + 0.4], [48, rail(48) + 0.4], [97, rail(97) + 0.4]], WD[2]);
    px.outlined(() => { px.rect(97, 36, 5, 12, WD[1]); px.ellipse(99, 34, 2.6, 2.4, WD[1]); });
    px.rect(97, 37, 1, 11, WD[2]); px.rect(98, 33, 1, 2, WD[2]);
    // the stairs themselves, in two halves with nothing between
    px.outlined(() => { px.rect(-4, 16, 18, 33, ST[2]); px.rect(14, 23, 18, 26, ST[2]); px.rect(32, 30, 18, 19, ST[2]); });
    px.outlined(() => { px.rect(71, 44, 17, 5, ST[2]); px.rect(88, 47, 22, 2, ST[2]); });
    on(ST[2], ST[1], [[-5, 27], [51, 48.6], [51, 51], [-5, 51]]);
    px.rect(47, 33, 3, 16, ST[0]);
    [[-4, 16, 18], [14, 23, 18], [32, 30, 18], [71, 44, 17], [88, 47, 22]].forEach(q => {
      px.outlined(() => px.rect(q[0], q[1], q[2] + 1, 2, ST[3]));
      if (q[1] < 44) px.rect(q[0] + 1, q[1] + 3, q[2] - 2, 1, ST[0]);
    });
    // where the step ought to be
    [52, 58, 64].forEach(x => px.rect(x, 37, 4, 2, RED));
    px.rect(52, 41, 2, 3, RED); px.rect(67, 41, 2, 3, RED);
    // the dreamer, whole
    const up = e => 3 * sin(PIE * e);
    const hx = 7 + 6 * e1 + 9 * e2 + 8 * e3 + 10 * e4 + 15.5 * d;
    const hy = 2.5 + 3 * e1 + 4 * e2 + 3 * e3 + 4 * e4 + 15.5 * d + (d > 0.95 ? 0.5 * sin(S * 3) : 0);
    const nx = 10 + 8 * e1 + 18 * e3 + 24 * d, ny = 13 + 7 * e1 + 7 * e3 + 15.5 * d - up(e1) - up(e3);
    const bx = 5 + 22 * e2 + 18 * e4 + 0.5 * d, by = 13 + 7 * e2 + 7 * e4 - up(e2) - up(e4) - d;
    const leg = (fx, fy, a, c0, c1) => {
      const dx = fx - hx, dy = fy - hy, L = Math.hypot(dx, dy) || 1, D = Math.min(11.3, L);
      const b = Math.sqrt(Math.max(0, 32.5 - D * D / 4));
      footSide(fx, fy, a, 0.64);
      tube([[hx, hy], [(hx + fx) / 2 + dy / L * b, (hy + fy) / 2 - dx / L * b], [fx - dx / L * 1.4, fy - dy / L * 2]], 2.5, c0, c1, false);
    };
    const B = at(hx, hy, -0.08 * d);
    const lerp = (P, U) => P.map((p, i) => B(p[0] + (U[i][0] - p[0]) * d, p[1] + (U[i][1] - p[1]) * d));
    const sw = 1.2 * sin(t * 28) * (1 - d);
    tube(lerp([[1.6, -7], [2.6, -3], [5 - sw, 0]], [[-2, -7], [-7.4, -9.4], [-11, -15]]), 1.8, PJ[0], PJ[1], true);
    leg(bx, by, 0.6 * d, PJ[0], PJ[1]);
    leg(nx, ny, 0.3 * d, PJ[1], PJ[2]);
    px.outlined(() => blob(B, [[-3.6, -8.4], [0, -9.2], [3.6, -8.2], [4, -1], [3.4, 1.8], [-3.4, 1.8], [-4, -1]], PJ[2]));
    on(PJ[2], PJ[1], via(B, [[1.8, -10], [6, -10], [6, 3], [1, 3]]));
    stroke(B, [[-2.4, -7], [-2.6, -1]], PJ[3]);
    const hd = B(0.8, -13);
    smallHead(hd[0], hd[1], 1, d > 0.5);
    tube(lerp([[-0.6, -7], [-2.4, -3], [0.6 + sw, 0.6]], [[2, -7], [7.4, -9.4], [11, -15]]), 1.8, PJ[1], PJ[2], true);
    if (d > 0.6) {
      [[72, 14], [75, 18], [72, 23]].forEach(q => px.rect(q[0], q[1], 1, 5, LN[0]));
      px.label("no step!", 91, 11);
    }
    // the sleeper whose dream it is
    puff(38, 54.6, 1.4);
    px.outlined(() => blob(I, [[1, 51], [6, 45], [18, 44], [30, 47], [34, 55], [30, 65], [-2, 67]], LN[2]));
    on(LN[2], LN[1], curve([[28, 45], [38, 51], [34, 67], [0, 67], [8, 61], [26, 59]]));
    head(17, 51 - 1.2 * j, -0.32 + 0.12 * j, 0.66, j > 0.5 ? { wide: true, mouth: "oh", look: [0.4, 0] } : { shut: 1 });
    const top = x => 58.4 - 1.6 * hump(x, 50, 12) - (1.6 + 2 * j) * hump(x, 82, 11), P = [];
    for (let x = 26; x <= 110; x += 2) P.push([x, top(x)]);
    px.outlined(() => px.poly(P.concat([[110, 66], [22, 66]]), Q[2]));
    on(Q[2], Q[3], P.map(p => [p[0], p[1] - 1]).concat(P.slice().reverse().map(p => [p[0], p[1] + 1.6])));
    [40, 54, 68, 82, 96].forEach(x => stroke(I, [[x, top(x) + 1], [x - 1.6, top(x) + 4]], Q[1]));
    px.outlined(() => px.poly([[25, 57.6], [31, 56.8], [27, 66], [20, 66]], LN[2]));
    return;
  }

  if (scene === 5) {
    // on duty, one last twitch, then off duty with the lamp out
    const tw = E(0.04, 0.08) * (1 - E(0.15, 0.22)), under = E(0.24, 0.36), off = under > 0.5, live = tw > 0.5;
    room(true);
    if (live) waves(84, 3, 18, tw);
    alarm(84, 1, off ? -1 : live ? 1 : 0);
    bedBack();
    head(HX, HY - 1.2 * tw, HA + 0.12 * tw, HK, live ? { wide: true, mouth: "oh", look: [0.8, 0] } : { shut: 1 });
    bedFront();
    brain({ shut: off, mouth: live ? "oh" : off ? "smile" : "flat", look: [-1, 1], tip: -0.07 * under, cap: -0.1 * under,
      lift: -1.2 * under, dy: under * (0.6 + 0.6 * sin(S * 1.5)) });
    reach(E(0.23, 0.34), tw);
    if (off) zeds(46, 33, 2);
    px.label(off ? "off duty" : "on duty", 50, 9);
    return;
  }

  if (scene === 6) {
    // each thing that slides in lights more of the alarm, until it goes off
    const n = [E(0.06, 0.15), E(0.2, 0.29), E(0.36, 0.46)], lit = 1 + Math.floor((n[0] + n[1] + n[2]) * 5 / 3 + 0.05);
    const ring = E(0.57, 0.66), j = E(0.6, 0.65), jig = j * (1 - E(0.66, 0.8)) * 1.2 * sin(S * 17);
    const COF = "#5a3424", RD = "#9c2f34";
    room(false);
    if (ring > 0.1) waves(83, 4, 24, ring);
    alarm(83, 1.35, ring > 0.2 ? 1 : 0, lit);
    bedBack();
    head(HX, HY - 1.4 * j, HA + 0.14 * j, HK, j > 0.5 ? { wide: true, mouth: "oh", tired: true, look: [0.8, 0] } : { shut: 1, tired: true, mouth: "flat" });
    bedFront();
    px.outlined(() => px.rect(58, 52, 52, 12, WD[1]));
    px.rect(58, 52, 49, 1, WD[2]);
    px.rect(62, 57, 41, 1, WD[0]); px.outlined(() => px.ellipse(83, 59, 2, 1.2, GO));
    const slide = q => R(50 * (1 - q));
    if (n[0] > 0) {
      // a pile of work still to do, the pencil on top
      const x = 60 + slide(n[0]), y = 52;
      px.rect(x + 1, y, 16, 1, WD[0]);
      [[0, 0, RD, RED], [1, -6, CP[1], CP[2]]].forEach(b => {
        px.outlined(() => px.rect(x + b[0], y + b[1] - 5, 14, 5, b[2]));
        px.rect(x + b[0] + 3, y + b[1] - 4, 11, 3, LN[2]); px.rect(x + b[0] + 3, y + b[1] - 2, 11, 1, LN[1]);
        px.rect(x + b[0], y + b[1] - 5, 13, 1, b[3]);
      });
      px.outlined(() => { px.rect(x + 2, y - 14, 10, 2, GO); px.rect(x + 12, y - 14, 1, 2, SK[4]); px.rect(x + 1, y - 14, 1, 2, BL); });
      px.rect(x + 2, y - 14, 10, 1, GO1); px.set(x + 13, y - 13, K);
    }
    if (n[1] > 0) {
      // strong coffee
      const x = 78 + slide(n[1]), y = 52;
      px.rect(x + 1, y, 12, 1, WD[0]);
      px.outlined(() => stroke(I, [[x + 1, y - 10], [x - 2, y - 9], [x - 2, y - 5], [x + 1, y - 4]], CP[1], 2));
      px.outlined(() => {
        px.poly([[x, y - 12], [x + 10, y - 12], [x + 10, y - 3], [x + 8, y], [x + 2, y], [x, y - 3]], CP[1]);
        px.ellipse(x + 5, y - 12.4, 5.2, 1.9, CP[2]);
      });
      px.ellipse(x + 5, y - 12.2, 4, 1, COF);
      on(CP[1], CP[0], [[x + 7, y - 11], [x + 12, y - 11], [x + 12, y + 1], [x + 5, y + 1], [x + 7, y - 3]]);
      px.rect(x + 2, y - 9, 1, 6, CP[2]);
      // steam, rising in two soft wisps
      [3, 7].forEach((u, i) => {
        for (let q = 0; q < 6; q++) px.set(x + u + R(0.9 * sin(q * 0.9 + S * 1.8 + i)), y - 16 - q, LN[1]);
      });
    }
    if (n[2] > 0) {
      // a trainer, just off the foot
      const x = 90 + slide(n[2]), y = 52;
      px.rect(x + 1, y, 16, 1, WD[0]);
      px.outlined(() => {
        px.poly(curve([[x, y - 3], [x + 0.4, y - 9], [x + 1.4, y - 12], [x + 6, y - 11], [x + 8.6, y - 7.6], [x + 13, y - 6], [x + 15.4, y - 3], [x + 8, y - 2]]), RED);
        px.rect(x, y - 3, 16, 3, LN[3]);
      });
      on(RED, RD, [[x + 9, y - 5], [x + 17, y - 5], [x + 17, y - 2], [x, y - 2], [x, y - 4]]);
      px.rect(x, y - 1, 16, 1, LN[1]);
      px.rect(x + 2, y - 11, 4, 1, K);
      [[7, 9], [9, 7], [11, 6]].forEach(q => px.rect(x + q[0] - 1, y - q[1], 2, 1, LN[3]));
      stroke(I, [[x + 3, y - 4], [x + 5, y - 7]], LN[3]);
      stroke(I, [[x + 5, y - 4], [x + 7, y - 6]], LN[3]);
    }
    reach(0, j, jig, -8, 51, 0.84);
    // what each thing on the table stands for is said as it slides in
    if (ring > 0.6) px.label("touchy", 41, 9);
    else if (n[2] > 0.5) px.label("late exercise", 36, 9);
    else if (n[1] > 0.5) px.label("caffeine", 41, 9);
    else if (n[0] > 0.5) px.label("stress", 41, 9);
    return;
  }

  // scene 7: the alarm is hushed, the hand loosens, the eyes close
  const press = E(0.18, 0.24), hush = press > 0.5, down = E(0.28, 0.4), calm = E(0.32, 0.46), shut = E(0.5, 0.72);
  room(true);
  if (!hush) waves(84, 3, 18, 1);
  alarm(84, 1, hush ? 0 : 1);
  bedBack();
  head(HX, HY - 1.2 * (1 - calm), HA + 0.12 * (1 - calm), HK, calm < 0.5
    ? { wide: true, mouth: "oh", look: [0.9, -0.4] }
    : { shut: shut, mouth: "smile", look: [0.9, 0] });
  bedFront();
  brain({ look: down > 0.5 ? [-1, 1] : [0, -1], shut: t > 0.8, mouth: hush ? "smile" : "flat", free: true });
  const lg = at(BX, BY, 0, BK)(-15.4, 9);
  glove(lg[0], lg[1]);
  // up to quiet the lamp, then back down to its side
  const RISE = [[98, 37], [103.4, 28], [101.6, 16.6], [91 - 1.6 * press, 12]], LOW = [[97, 38], [99.4, 39.6], [99.6, 41], [98.6, 42.6]];
  brainArm(RISE.map((p, i) => [p[0] + (LOW[i][0] - p[0]) * down, p[1] + (LOW[i][1] - p[1]) * down]));
  reach(E(0.5, 0.64), 1 - calm);
  if (hush && t < 0.68) px.label("false alarm", 50, 9);
  if (shut > 0.95) zeds(46, 33, 2);
}
