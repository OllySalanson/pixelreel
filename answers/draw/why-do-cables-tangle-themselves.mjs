// "Why do cables tangle themselves?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do cables tangle themselves?', title = 'TANGLED CABLES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Cables tangle because shaking makes loops, and a loose end slips through one. That passing through makes a knot.',
  'Most cables are long, thin and bendy, so they fold easily. Pick one up and the ends swing about freely.',
  'Cables remember bends from how they were coiled. Twisting one end stores a twist, waiting to spring out as a loop.',
  'A loop is like one coil of a garden hose. Fling the cable in a drawer, and a loose end can flop over a loop.',
  'Shake it again, and another end may pass through another loop. Friction grips each crossing, so the knot will not simply fall open.',
  'Longer cables tangle more because they have more chances to loop and cross. Short cords have less slack to loop.',
  'Wind a cable into neat coils, and keep the ends together. Less shaking and fewer loose loops means fewer tangles later.'
];
export const seconds = [8.1, 7.8, 7, 6.1, 7.6, 7.5, 8];

export function draw(scene, t, px) {
  const K = "#1a1a24", S = px.seconds || 0, E = (a, b) => px.ease(a, b), rd = Math.round, PI = Math.PI;
  const CREAM = "#efe2c6", SHADE = "#d8c7a2", BLUE = "#3d5f92";
  const mix = (a, b, k) => a + (b - a) * k;
  const mixP = (p, q, k) => [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2] || 0, q[2] || 0, k)];
  const blend = (A, B, k) => A.map((p, i) => mixP(p, B[i], k));
  const shake = (P, a) => P.map((p, i) => [p[0] + a * 1.2 * Math.sin(S * 6 + i * 0.6), p[1] + a * Math.cos(S * 5 + i * 0.8), p[2]]);
  const move = (P, dx, dy) => P.map(p => [p[0] + dx, p[1] + dy, p[2]]);
  // take the points of A, fill the rest from full, and give each its depth
  const withZ = (A, full, Z) => full.map((p, i) => [(A[i] || p)[0], (A[i] || p)[1], Z[i]]);
  let fl = [0, 0, 106, 60]; // the floor that shadows may fall on

  const disc = (x, y, r, c) => {
    for (let d = -r; d <= r; d++) {
      const w = Math.floor(Math.sqrt(r * r + r * 0.8 - d * d));
      px.rect(x - w, y + d, 2 * w + 1, 1, c);
    }
  };
  const shadowDisc = (x, y, r) => {
    for (let d = -r; d <= r; d++) {
      if (y + d < fl[1] || y + d > fl[3]) continue;
      const w = Math.floor(Math.sqrt(r * r + r * 0.8 - d * d));
      const a = Math.max(fl[0], x - w), b = Math.min(fl[2], x + w);
      if (b >= a) px.rect(a, y + d, b - a + 1, 1, SHADE);
    }
  };
  // where one strand presses on another, the lower one goes dark beside it
  const DARK = {
    "#e5463c": "#8c2129", "#ff9a80": "#8c2129", "#a52a30": "#8c2129",
    "#5a6488": "#3a4160", "#929dc0": "#3a4160", "#d5dde6": "#8d99ab"
  };
  const pressDisc = (x, y, r) => {
    for (let d = -r; d <= r; d++) {
      const w = Math.floor(Math.sqrt(r * r + r * 0.8 - d * d));
      for (let e = -w; e <= w; e++) {
        const X = x + e, Y = y + d;
        if (X < 0 || Y < 0 || X > 106 || Y > 60) continue;
        const c = DARK[px.get(X, Y)];
        if (c) px.set(X, Y, c);
      }
    }
  };

  // A plug, worked out cell by cell so that its edges stay clean at any angle.
  const plug = (p, d, pk, w, big) => {
    let ux = d[0], uy = d[1];
    if (Math.abs(uy) < 0.17) { ux = ux < 0 ? -1 : 1; uy = 0; }
    else if (Math.abs(ux) < 0.17) { uy = uy < 0 ? -1 : 1; ux = 0; }
    let nx = -uy, ny = ux;
    if (nx + ny > 0) { nx = -nx; ny = -ny; }
    const cx = rd(p[0]), cy = rd(p[1]);
    const a = rd(4 * pk + 1), b = a + rd(3 * pk), h = Math.floor(w);
    const m = big ? Math.max(1, h - 1) : Math.max(1, h - 2), r = b + 3;
    px.outlined(() => {
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          const u = x * ux + y * uy, v = x * nx + y * ny;
          if (u < -0.5 || u >= b - 0.5) continue;
          let c;
          if (u < a - 0.5) {
            const lim = (u < 0.7 || u > a - 1.3) ? h - 0.6 : h + 0.4;
            if (Math.abs(v) > lim) continue;
            if (v > h - 1.6 && v <= h - 0.6 && u > 1.6 && u < a - 2.4) c = "#929dc0";
            else c = v > -0.5 ? "#5a6488" : "#3a4160";
          } else {
            if (Math.abs(v) > m + 0.4) continue;
            c = v > -0.5 ? "#d5dde6" : "#8d99ab";
          }
          px.set(cx + x, cy + y, c);
        }
      }
    });
    if (big && m > 1) {
      const u = a + rd(1.6 * pk);
      for (const v of [-1, 1]) px.set(rd(cx + ux * u + nx * v), rd(cy + uy * u + ny * v), "#3a4160");
    }
  };

  // A cable through points [x, y, depth]; where it crosses itself the greater depth lies on top.
  const cable = (P, o) => {
    const R = o.R || 2, pk = o.pk || 2, W = Math.max(pk + 1.5, R + 1);
    const last = P.length - 1, hi = o.hi == null ? last : Math.min(last, o.hi);
    const plugA = o.a !== false, plugB = o.b !== false, plen = 7 * pk + 1;
    const bigA = !!o.swap, bigB = !o.swap;
    const at = u => {
      const i = Math.max(0, Math.min(last - 1, Math.floor(u))), f = u - i;
      const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(last, i + 2)];
      const cr = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f);
      return [cr(0), cr(1), mix(b[2] || 0, c[2] || 0, f)];
    };
    const Q = [];
    for (let u = 0; u < hi;) {
      Q.push(at(u));
      const i = Math.min(last - 1, Math.floor(u));
      u += 0.6 / Math.max(1.5, Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
    }
    Q.push(at(hi));
    const dirOf = (p, q) => {
      const x = p[0] - q[0], y = p[1] - q[1], l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
    const back = Math.min(6, Q.length - 1);
    const pA = Q[0], pB = Q[Q.length - 1];
    const dA = dirOf(pA, Q[back]);
    let dB = dirOf(pB, Q[Q.length - 1 - back]);
    if (o.rail) {
      // the plug lies along the path still ahead of it
      let u = hi, q = pB, L = 0;
      while (u < last && L < plen) {
        u = Math.min(last, u + 0.05);
        const r = at(u);
        L += Math.hypot(r[0] - q[0], r[1] - q[1]);
        q = r;
      }
      if (L < plen) {
        const e = dirOf(at(last), at(last - 0.3));
        q = [q[0] + e[0] * (plen - L), q[1] + e[1] * (plen - L)];
      }
      dB = dirOf(q, pB);
    }
    const ext = plen + 1, X = [];
    if (plugA) for (let l = ext; l > 0.3; l -= 0.7) X.push([pA[0] + dA[0] * l, pA[1] + dA[1] * l, pA[2]]);
    const n0 = X.length;
    for (const q of Q) X.push(q);
    const n1 = X.length;
    if (plugB) for (let l = 0.7; l < ext; l += 0.7) X.push([pB[0] + dB[0] * l, pB[1] + dB[1] * l, pB[2]]);

    if (!o.noShadow) {
      const lf = o.lift || 0;
      for (let i = 0; i < X.length; i += 2) shadowDisc(rd(X[i][0] + 1 + lf), rd(X[i][1] + 2 + lf * 2), R + 1);
    }

    const len = [0];
    for (let i = 1; i < X.length; i++) len.push(len[i - 1] + Math.hypot(X[i][0] - X[i - 1][0], X[i][1] - X[i - 1][1]));
    const go = (i, l, s) => {
      let L = 0;
      while (L < l && i + s >= n0 && i + s < n1) {
        L += Math.abs(len[i + s] - len[i]);
        i += s;
      }
      return i;
    };

    const tube = (i0, i1, j0, j1) => {
      const m0 = go(j0, 3, -1), m1 = go(j1, 3, 1);
      for (let i = i0; i <= i1; i++) disc(rd(X[i][0]), rd(X[i][1]), R + 1, K);
      for (let i = j0; i <= j1; i++) disc(rd(X[i][0]), rd(X[i][1]), R, "#a52a30");
      for (let i = m0; i <= m1; i++) {
        const x = rd(X[i][0]), y = rd(X[i][1]);
        if (R === 1) px.set(x, y, "#e5463c");
        disc(x - 1, y, R - 1, "#e5463c");
        disc(x, y - 1, R - 1, "#e5463c");
      }
      if (!o.stripe) {
        for (let i = m0; i <= m1; i++) {
          const x = rd(X[i][0]), y = rd(X[i][1]);
          if (R === 1) {
            const d = dirOf(X[Math.min(n1 - 1, i + 2)], X[Math.max(n0, i - 2)]);
            if (Math.abs(d[0]) >= Math.abs(d[1])) px.set(x, y - 1, "#ff9a80");
            else px.set(x - 1, y, "#ff9a80");
          } else if (R === 2) {
            px.set(x - 1, y - 1, "#ff9a80");
          } else {
            px.set(x - 1, y - 2, "#ff9a80");
            px.set(x - 2, y - 1, "#ff9a80");
          }
        }
      } else {
        // two painted stripes on opposite sides, so a twist shows as a barber's pole
        const T = len[n1 - 1] || 1;
        for (let i = m0; i <= m1; i++) {
          const d = dirOf(X[Math.min(n1 - 1, i + 2)], X[Math.max(n0, i - 2)]);
          const f = o.stripe(len[i], T);
          for (const side of [0, PI]) {
            for (const k of [-0.42, -0.21, 0, 0.21, 0.42]) {
              const g = f + side + k;
              if (Math.cos(g) > 0.05) {
                const w = (R - 0.6) * Math.sin(g);
                px.set(rd(X[i][0] - d[1] * w), rd(X[i][1] + d[0] * w), "#fff0dc");
              }
            }
          }
        }
      }
    };

    // find the places where the cable crosses itself
    const hits = [];
    let underA = false, underB = false;
    for (let a = 0; a + 3 < X.length; a += 3) {
      const p = X[a], q = X[a + 3], ax = q[0] - p[0], ay = q[1] - p[1];
      for (let b = a + 12; b + 3 < X.length; b += 3) {
        const r = X[b], ex = r[0] - p[0], ey = r[1] - p[1];
        if (Math.abs(ex) > 7 || Math.abs(ey) > 7) continue;
        const s = X[b + 3], bx = s[0] - r[0], by = s[1] - r[1];
        const den = ax * by - ay * bx;
        if (Math.abs(den) < 1e-6) continue;
        const f = (ex * by - ey * bx) / den, g = (ex * ay - ey * ax) / den;
        if (f < 0 || f >= 1 || g < 0 || g >= 1) continue;
        const sin = Math.min(1, Math.abs(den) / ((Math.hypot(ax, ay) * Math.hypot(bx, by)) || 1));
        const cos = Math.sqrt(1 - sin * sin);
        const aTop = X[a + 1][2] > X[b + 1][2];
        const over = aTop ? a + 1 : b + 1, under = aTop ? b + 1 : a + 1;
        const onPlug = under < n0 || under >= n1;
        if (over < n0 || over >= n1) continue;
        if (under < n0) underA = true;
        if (under >= n1) underB = true;
        const uw = onPlug ? W + 1.5 : R + 1;
        hits.push([over, Math.min(14, (uw + (R + 1) * cos) / Math.max(0.4, sin) + 1), X[over][2]]);
      }
    }
    hits.sort((m, n) => m[2] - n[2]);

    tube(n0, n1 - 1, n0, n1 - 1);
    if (plugA && underA) plug(pA, dA, pk, W, bigA);
    if (plugB && underB) plug(pB, dB, pk, W, bigB);
    for (const h of hits) {
      const e = h[1] + R + 2;
      const c0 = go(h[0], h[1] - 1, -1), c1 = go(h[0], h[1] - 1, 1);
      for (let i = c0; i <= c1; i += 2) pressDisc(rd(X[i][0]), rd(X[i][1]), R + 2);
      tube(go(h[0], h[1], -1), go(h[0], h[1], 1), go(h[0], e, -1), go(h[0], e, 1));
    }
    if (plugA && !underA) plug(pA, dA, pk, W, bigA);
    if (plugB && !underB) plug(pB, dB, pk, W, bigB);
  };

  // The walls of the open drawer, seen from above, and the blue chest it slides out of.
  const frame = (top, dx) => {
    px.rect(0, 0, 3 + dx, 61, "#c08a4e");
    px.rect(3 + dx, 0, 1, 61, K);
    px.rect(103 + dx, 0, 1, 61, K);
    px.rect(104 + dx, 0, 8, 61, "#a87240");
    px.rect(0, 57, 107, 4, "#4f76ae");
    px.rect(0, 57, 107, 1, K);
    px.rect(0, 58, 107, 1, "#7fa3d3");
    px.outlined(() => {
      px.rect(48 + dx, 60, 12, 1, "#d9a83c");
      px.rect(49 + dx, 60, 6, 1, "#ffe08a");
    });
    px.rect(0, 0, 107, top, BLUE);
    px.rect(0, top - 1, 107, 1, K);
  };
  const drawer = (top, dx) => {
    px.rect(0, 0, 107, 61, CREAM);
    px.rect(4 + dx, 0, 2, 61, SHADE);
    px.rect(0, top, 107, 2, SHADE);
    frame(top, dx);
    fl = [6 + dx, top + 2, 102 + dx, 56];
  };

  // A fist from above, closed round something level at height y; u is the width of a finger.
  const hand = (x, y, s, c, u, roll) => {
    x = rd(x); y = rd(y);
    const r = rd(roll), a = rd(1.5 * u), W = 2 * u, reach = [0, 2, 2, 1];
    px.outlined(() => {
      px.poly([[x - a + 1, y - 3 * u - 2], [x + a - 1, y - 3 * u - 2], [x + W - 1, y - u - 2], [x + W - 1, y], [x - W, y], [x - W, y - u - 2]], s[1]);
      const ah = 87 - 3 * u;
      px.rect(x - a, y - 90, 2 * a, ah, c[1]);
      px.rect(x - a, y - 90, rd(u * 0.75), ah, c[0]);
      px.rect(x + a - 2, y - 90, 2, ah, c[2]);
      px.rect(x - a - 1, y - 3 * u - 5, 2 * a + 2, 4, c[0]);
      px.rect(x - a - 1, y - 3 * u - 2, 2 * a + 2, 1, c[2]);
      for (let i = 0; i < 4; i++) {
        const fx = x - W + i * u, b = y + u + reach[i] + r;
        px.rect(fx, y - u - 1, u, b - y + u + 1, s[1]);
        px.rect(fx + 1, b, u - 2, 1, s[1]);
        px.rect(fx + u - 1, y - u, 1, b - y + u, s[2]);
      }
    });
    px.rect(x - a + 1, y - 3 * u, u, 1, s[0]);
    for (let i = 0; i < 4; i++) {
      const fx = x - W + i * u, b = y + u + reach[i] + r;
      px.rect(fx + 1, y - u - 2 + rd(r / 2), u - 2, 2, s[0]);
      px.rect(fx + 1, b - 3, 1, 2, s[0]);
    }
  };

  if (scene === 0) {
    const a = 1 - E(0.36, 0.5), dx = rd(a * 1.3 * Math.sin(S * 6));
    drawer(18, dx);
    const Z = [0, -0.9, -1, -0.2, 1, 0.5, 0, -0.5, -1, -0.5, 0.3, 1, 0.8, 0.2, -0.4, -0.6, -1, 0, 0.7, 1, 1];
    // a loose bend, the end sweeping over, the wide open loop, the knot
    const W = [[22, 51], [32, 50], [40, 45], [46, 37], [52, 29], [61, 24.5], [72, 24], [83, 25], [92, 30], [95, 38], [92, 46], [85, 51], [78, 52], [70, 52], [62, 51], [53, 50], [45, 49]];
    const M = [[22, 51], [33, 51], [41, 47], [46, 38], [51, 29], [61, 24.5], [74, 24], [86, 27], [91, 36], [87, 46], [77, 51.5], [64, 52], [52, 49], [42, 45], [34, 41], [26, 34], [22, 27]];
    const L = [[22, 51], [33, 51], [41, 47], [46, 38], [51, 29], [60, 24.5], [72, 24], [83, 28], [87, 38], [80, 48], [64, 52], [48, 48.5], [34, 43], [24, 37], [23, 28.5], [33, 24], [48, 31], [60, 36], [70, 38], [79, 38], [86, 38]];
    const F = [[22, 51], [32, 51], [40, 47], [45, 39], [49, 31], [57, 25], [67, 25], [75, 31], [76, 40], [69, 48.5], [57, 51.5], [44, 48], [33, 42], [26, 35], [28, 27], [37, 25.5], [47, 31.5], [57, 36.5], [66, 38], [76, 38], [85, 38]];
    let P = blend(withZ(W, L, Z), withZ(M, L, Z), E(0.03, 0.2));
    P = blend(P, withZ(L, L, Z), E(0.18, 0.38));
    P = blend(P, withZ(F, F, Z), E(0.62, 0.83));
    // the plug goes under, waits in the middle of the loop, then climbs out over the far side
    const hi = 14.3 + 2.7 * E(0.41, 0.58) + 3 * E(0.66, 0.84);
    cable(shake(P, a * 0.9), { R: 2, hi: hi, rail: true });
    frame(18, dx);
    return;
  }

  if (scene === 1) {
    px.rect(0, 0, 107, 61, "#cfe0e2");
    px.rect(0, 30, 107, 31, CREAM);
    px.rect(0, 30, 107, 1, "#fff6e0");
    px.rect(0, 58, 107, 3, SHADE);
    const base = 42, top = 13;
    const level = mix(base, top, E(0.44, 0.74));
    const raised = base - level;
    const A = 0.48 * E(0.56, 0.74);
    const seg = 4.7;
    const half = s => {
      const out = [];
      let x = 54 + s * 12, y = level;
      const wave = s > 0 ? 31 : 27;
      for (let j = 1; j <= 8; j++) {
        const fade = 1 - 0.55 * ((j - 1) / 7) * ((j - 1) / 7);
        const lie = s * (PI / 2 + 1.3 * fade * Math.sin((j - 0.5) * seg * 2 * PI / wave));
        const hang = s * 1.25 * Math.exp(-(j - 1) * 0.6) + A * Math.sin(S * 2.7 - j * 0.38 + (s > 0 ? 0.8 : 0)) * Math.min(1, j / 3);
        let k = Math.max(0, Math.min(1, (1.5 * raised - seg * j) / 10 + 0.5));
        if (raised < 0.5) k = 0;
        k = k * k * (3 - 2 * k);
        const f = mix(lie, hang, k);
        x += seg * Math.sin(f);
        y = Math.min(47, y + seg * Math.cos(f));
        out.push([x, y, 0]);
      }
      return out;
    };
    const P = half(-1).reverse().concat([[42, level, 0], [54, level, 0], [66, level, 0]], half(1));
    cable(P, { R: 1, pk: 1.3, noShadow: true });
    const hy = t < 0.42 ? mix(-16, base, E(0.2, 0.4)) : level;
    hand(54, hy, ["#d99a6c", "#b87548", "#8a5230"], ["#6fc3a8", "#3f9c82", "#2b7463"], 6, 0);
    return;
  }

  if (scene === 2) {
    px.rect(0, 0, 107, 61, CREAM);
    px.rect(0, 57, 107, 4, "#e4d4b2");
    const Y = 42;
    const p1 = E(0.05, 0.2), p2 = E(0.21, 0.29), p3 = E(0.33, 0.4), pop = E(0.76, 0.85);
    // three strokes: the fist rolls down over the plug, lets go, reaches back up
    let tw = 0, roll = -6 * E(0.27, 0.35);
    if (t >= 0.36) {
      const u = (t - 0.36) / 0.12;
      if (u >= 3) {
        tw = 1;
        roll = 6;
      } else {
        const n = Math.floor(u), f = u - n;
        const v = Math.min(1, f / 0.7), g = v * v * (3 - 2 * v);
        tw = (n + g) / 3;
        roll = f < 0.7 ? mix(-6, 6, g) : (n === 2 ? 6 : mix(6, -6, (f - 0.7) / 0.3));
      }
    }
    const TW = 6 * PI, spin = -0.4 + TW * tw;
    // the old coils pull out, spring half back, then are held straight for the twist
    const amp = mix(mix(mix(13, 1, p1), 4.5, p2), 0, p3), bx = mix(13, 0, p1);
    const wob = 1 + 0.05 * Math.sin(S * 6) * (E(0.83, 0.86) - E(0.88, 0.98));
    const P = [[-14, Y, -0.1], [0, Y, -0.05]];
    for (let i = 0; i <= 48; i++) {
      const th = i * PI / 8;
      const xw = 8 + 3.06 * th + bx * Math.sin(th), yw = Y - amp * (1 - Math.cos(th));
      let xl, yl = Y;
      if (i < 16) xl = 8 + 7.6 * i / 16;
      else if (i <= 32) {
        xl = 36 + 6.5 * (th - 3 * PI) + 20 * Math.sin(th);
        yl = Y - 15 * wob * (1 - Math.cos(th));
      } else xl = 56.4 + (i - 32) * 0.55;
      P.push([mix(xw, xl, pop), mix(yw, yl, pop), i * 0.02]);
    }
    P.push([69, Y, 1]);
    px.rect(67, Y + 7, 37, 2, SHADE);
    // most of the stored twist turns into the loop
    const held = mix(tw, 1 / 3, pop);
    cable(P, { R: 3, a: false, b: false, stripe: (s, T) => -0.4 + TW * held * s / T });
    // the plug turns: its flat metal end shows its face, then its thin edge
    const c = Math.abs(Math.cos(spin)), h = rd(1.4 + 2.6 * c);
    px.outlined(() => {
      px.rect(92, Y - h, 10, 2 * h + 1, "#8d99ab");
      px.rect(92, Y - h, 10, h + 1, "#d5dde6");
      px.rect(64, Y - 3, 4, 7, "#3a4160");
      px.rect(66, Y - 4, 27, 9, "#3a4160");
      px.rect(67, Y - 5, 25, 11, "#3a4160");
      px.rect(67, Y - 5, 25, 6, "#5a6488");
    });
    if (c > 0.6) {
      px.rect(97, Y - 2, 2, 1, "#3a4160");
      px.rect(97, Y + 2, 2, 1, "#3a4160");
    }
    if (Math.cos(spin) > 0) {
      px.rect(67, rd(Y + 4 * Math.sin(spin)), 25, Math.abs(Math.sin(spin)) > 0.75 ? 1 : 2, "#fff0dc");
    }
    hand(78, Y + roll * 0.6, ["#ffd9bd", "#f0b48f", "#c98464"], ["#f5cf62", "#dca93a", "#ad7c24"], 5, roll * 0.4);
    return;
  }

  // Scenes 3 and 4 share one cable. Point 0 is the end that flips over; the far end is the one that threads.
  const ZK = [0.6, 1, 0.6, -0.7, -0.8, 0, 0.8, 1, 0.7, 0, -0.5, -0.9, -1, -0.3, 0, 0.4, 1, 0.9, -0.6, -1, -1];
  const D = [[23, 23], [29, 27], [37, 34], [48, 41], [60, 44], [71, 40], [77, 31], [77, 21], [72, 13], [61, 11.5], [50, 16], [41, 25], [31, 31], [23, 38], [25, 47], [35, 51], [46, 47], [55, 39], [65, 29], [76, 21.5], [84, 19]];
  const C = [[23, 23], [29, 27], [38, 35], [50, 43], [63, 47], [76, 45], [86, 36], [87, 22], [78, 12.5], [65, 11], [52, 16], [41, 25], [31, 31.5], [23, 38], [16, 45], [8, 52]];

  if (scene === 3) {
    const bump = E(0.5, 0.54) - E(0.68, 0.82);
    const dx = rd(bump * 1.3 * Math.sin(S * 6));
    drawer(4, dx);
    const N = [[84, 46], [76, 50], [66, 47], [62, 39], [67, 30], [72, 21], [67, 13], [56, 11], [46, 14.5], [41, 23], [47, 33], [46, 42], [35, 48], [24, 47], [14, 46.5], [6, 46.5]];
    const flat = N.map((p, i) => i > 13 ? p : [84 - 60 * i / 13, 48 - 9 * Math.exp(-(i - 6.5) * (i - 6.5) / 9)]);
    const N2 = [[90, 38], [93, 31], [92, 23], [87, 16], [79, 12], [70, 11], [61, 11], [52, 13], [45, 18.5], [42, 26], [42.5, 34], [41, 42], [34, 47.5], [24, 47.5], [14, 47], [6, 47]];
    const D1 = [[62, 49], [69, 47], [75, 42], [78, 35], [79, 27], [77, 19], [70, 12.5], [60, 11], [50, 14], [44, 22], [43, 31], [41, 40], [34, 47], [24, 47.5], [14, 47], [6, 47]];
    const lift = 1 - E(0.44, 0.54);
    const z = A => withZ(A, C, ZK);
    let P = blend(z(blend(flat, N, 0.35)), z(N), E(0.02, 0.3));
    P = blend(P, z(N2), E(0.53, 0.63));
    P = blend(P, z(D1), E(0.62, 0.71));
    P = blend(P, z(C), E(0.7, 0.84));
    P = move(shake(P, bump * 0.5), 0, -2 * lift);
    cable(P, { R: 3, pk: 2, hi: 12.9, rail: true, lift: lift, swap: true });
    frame(4, dx);
    return;
  }

  if (scene === 4) {
    const a = 1 - E(0.12, 0.28);
    const again = E(0.66, 0.72) - E(0.84, 0.95);
    const dx = rd((a + again) * 1.3 * Math.sin(S * 6));
    drawer(4, dx);
    const swing = E(0.02, 0.14), shrink = E(0.34, 0.5);
    const full = D.map((p, i) => {
      if (i < 14) return mixP(C[i], p, shrink);
      if (i < 16) return mixP(C[i], p, swing);
      return [p[0], p[1], 0];
    });
    // pulled tight: every strand squeezes on the next, and the two ends tug but cannot get out
    const T = D.map((p, i) => {
      if (i === 0) return [23 - 1.5 * again, 23 - again];
      if (i === 20) return [84 + 1.5 * again, 19];
      return [54 + (p[0] - 54) * 0.86, 30 + (p[1] - 30) * 0.86];
    });
    const P = blend(withZ(full, D, ZK), withZ(T, D, ZK), E(0.5, 0.65));
    const hi = 12.9 + 4.3 * E(0.08, 0.33) + 2.8 * E(0.38, 0.53);
    cable(shake(P, a * 0.5 + again * 0.25), { R: 3, pk: 2, hi: hi, rail: true, swap: true });
    frame(4, dx);
    return;
  }

  if (scene === 5) {
    const a = 1 - E(0.6, 0.78);
    const dx = rd(a * 1.3 * Math.sin(S * 6));
    drawer(4, dx);
    // a plank across the drawer: short cord above it, long cable below it
    px.rect(4 + dx, 17, 99, 4, K);
    px.rect(4 + dx, 18, 99, 1, "#dba566");
    px.rect(4 + dx, 19, 99, 1, "#a87240");
    px.rect(4 + dx, 21, 99, 1, SHADE);
    // the short cord can only slide about
    const slide = rd((a + 0.5 * (E(0.8, 0.84) - E(0.9, 0.97))) * 2 * Math.sin(S * 5 + 1));
    fl = [6 + dx, 6, 102 + dx, 16];
    cable(move([[24, 12, 0], [32, 11, 0], [40, 11, 0], [48, 12, 0]], dx + slide, 0), { R: 2 });
    fl = [6 + dx, 22, 102 + dx, 56];
    // the long cable lies in three rows, which slump across each other
    const rows = [[22, 52], [31, 52], [40, 51.5], [50, 51.5], [60, 51.5], [70, 52], [80, 51.5], [88, 49], [90, 45], [86, 41], [76, 39.5], [65, 39.5], [54, 39], [43, 39.5], [32, 39.5], [22, 38], [17, 33.5], [22, 29], [32, 27.5], [42, 27], [52, 27.5], [62, 27.5], [71, 27], [78, 27.5], [84, 27.5]];
    const heap = [[22, 52], [28, 51.5], [35, 46], [42, 38], [50, 30.5], [59, 26.5], [69, 28.5], [76, 35], [79, 43], [75, 50.5], [67, 51], [60, 45], [55, 38], [46, 30], [36, 26.5], [25, 28], [18, 33.5], [20, 41], [29, 44.5], [40, 46], [51, 47], [61, 45.5], [70, 40], [76, 34], [84, 32.5]];
    const P = rows.map((p, i) => {
      const q = E(0.1 + 0.012 * i, 0.34 + 0.012 * i);
      return [mix(p[0], heap[i][0], q) + dx, mix(p[1], heap[i][1], q), i * 0.04];
    });
    cable(shake(P, a * 0.5), { R: 2 });
    frame(4, dx);
    return;
  }

  // scene 6
  const amp = E(0.6, 0.64) - E(0.76, 0.9);
  const dx = rd(amp * 1.3 * Math.sin(S * 6));
  drawer(4, dx);
  const d = 1 - E(0.04, 0.36);
  const P = [
    [mix(78, 80, d), mix(25.5, 17, d), 2],
    [70, mix(27, 20, d), 2],
    [60, mix(24.5, 21.5, d), 2],
    [50, mix(22.7, 21.5, d), 2]
  ];
  for (let k = 0; k <= 27; k++) {
    const sw = k * 35, f = (90 + sw) * PI / 180;
    const r = (6.5 + sw / 60) * (1 - 0.18 * d) + d * 4 * Math.sin(f * 1.37 + 1);
    P.push([
      40 + d * 9 * Math.sin(f * 0.5) + r * Math.cos(f),
      29 + d * 2 * Math.cos(f * 0.7) - r * Math.sin(f),
      k * 0.02
    ]);
  }
  P.push([62, mix(38.5, 43, d), 0.6], [70, mix(34, 45, d), 0.6], [78, mix(35.5, 46, d), 0.6]);
  cable(move(P, dx, 0), { R: 2 });
  frame(4, dx);

  // a soft strap: it goes round the back, bends over the front, and its tail hangs loose
  const q = E(0.38, 0.52), g = E(0.5, 0.6), rows = rd(18 * q);
  if (rows > 0) {
    px.outlined(() => {
      px.rect(73 + dx, 22, 3, 2, "#1f6e4d");
      if (rows > 16) px.rect(73 + dx, 38, 3, 2, "#1f6e4d");
    });
    if (g > 0.1) {
      px.outlined(() => {
        px.poly([[68 + dx, 36], [73 + dx, 37], [70 + dx, 38 + 11 * g], [65 + dx, 37 + 10 * g]], "#2f9e6e");
      });
      px.line(68 + dx, 38, rd(66 + dx), rd(36 + 10 * g), "#7fdcae");
    }
    px.outlined(() => {
      for (let r = 0; r < rows; r++) {
        const v = (r - 8.5) / 9, bow = rd(3 * Math.sqrt(Math.max(0, 1 - v * v)));
        const x = 71 - bow + dx;
        px.rect(x, 22 + r, 5, 1, "#2f9e6e");
        px.rect(x, 22 + r, 1, 1, "#7fdcae");
        px.rect(x + 4, 22 + r, 1, 1, "#1f6e4d");
      }
    });
  }
}
