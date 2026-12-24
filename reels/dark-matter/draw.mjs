// "What is dark matter?": each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run drawn-reels.
export const title = "WHO'S GOT THE BALL?";

export function draw(scene, t, px) {
  const CX = 51, CY = 36, RX = 38, RY = 14, TAU = Math.PI * 2;
  const S = px.seconds, R = Math.round, sin = Math.sin, cos = Math.cos;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const park3 = scene < 2 || scene === 6, OY = park3 ? 35 : CY, OR = park3 ? 12 : RY, PX = park3 ? 59 : CX, PR = park3 ? 32 : RX;
  const orbit = (a) => [PX + PR * cos(a), OY + OR * sin(a)];

  // ---------- THE PARK ----------
  const GLOW = ["#d4f04e", "#9cc23e", "#64903a", "#3d6436", "#28503a"];

  function park() {
    px.rect(0, 0, 107, 61, "#0f2633");
    px.sprite(["..a...", "...aa.", "....aa", "....aa", "...aa.", "..a..."], 95, 18, { a: "#f2ecc8" });
    const T = "#071217";
    [[3, 24, 8, 6], [15, 25, 7, 5], [26, 24, 7, 6], [38, 25, 8, 5], [50, 24, 7, 5],
     [62, 25, 8, 6], [74, 24, 7, 6], [85, 25, 6, 5], [106, 25, 4, 6]]
      .forEach((e) => px.ellipse(e[0], e[1], e[2], e[3], T));
    px.rect(0, 25, 107, 3, T);
    px.rect(0, 27, 107, 34, "#12302c");
    px.ellipse(PX, 43, 38, 15, "#173a32");
    px.ellipse(PX, 43, 27, 9, "#0c211f");
    [[4, 33], [9, 56], [3, 48], [98, 31], [84, 57], [20, 58], [103, 34], [6, 40]].forEach((g) => {
      px.set(g[0], g[1], "#20493a");
      px.set(g[0] + 1, g[1] - 1, "#20493a");
      px.set(g[0] + 2, g[1], "#20493a");
    });
  }

  function arcTrail(a, len, cols, fat) {
    const n = Math.max(1, Math.ceil(len * 40));
    for (let i = n; i >= 0; i--) {
      const q = i / n, p = orbit(a + len * q);
      const c = cols[Math.min(cols.length - 1, Math.floor(q * cols.length))];
      const w = q < 0.35 ? fat : q < 0.7 ? Math.max(1, fat - 1) : 1;
      px.rect(R(p[0]) - (w > 2 ? 1 : 0), R(p[1]) - (w > 1 ? 1 : 0), w, w, c);
    }
  }

  function groundGlow(a, X, Y) {
    const s = 1 + 0.2 * sin(a);
    px.ellipse(X, Y + 7 * s, 13 * s, 4 * s, "#1d4a30");
    px.ellipse(X, Y + 7 * s, 8 * s, 2.4 * s, "#2f6a34");
  }

  // a small dog built in the round, so it turns properly as it runs
  function dog(a, X, Y, run, plain) {
    const hx = sin(a), hz = -cos(a), wx = cos(a), wz = sin(a), s = 1 + 0.2 * sin(a);
    const P = (f, w, u) => [X + s * (f * hx + w * wx), Y + s * ((f * hz + w * wz) * 0.4 - u)];
    const blob = (f, w, u, r, c) => { const p = P(f, w, u); px.ellipse(p[0], p[1], r * s, r * s, c); };
    const limb = (p, q, c, w) => px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), c, w);
    const FUR = "#0d1b20";
    const ring = [];
    for (let i = 0; i < 36; i++) {
      const th = i / 36 * TAU, r = 3.4;
      const f = -0.67 * r * sin(th), w = r * cos(th), u = 0.74 * r * sin(th);
      ring.push({ p: P(f, w, u), front: f * hz + w * wz >= -0.2 });
    }
    if (!plain) px.ellipse(X, Y, 5.5 * s, 5 * s, "#24502f");
    if (!plain) ring.forEach((o) => { if (!o.front) px.rect(R(o.p[0]), R(o.p[1]), 2, 2, "#9cc23e"); });

    px.outlined(() => {
      const g = run ? S * 15 : 0;
      [[-3.5, 1.3, 0], [-3.5, -1.3, 0.9], [-11, 1.3, 3.1], [-11, -1.3, 4]].forEach((l) => {
        const k = run ? 2.6 * sin(g + l[2]) : 0;
        limb(P(l[0], l[1], -4), P(l[0] + k, l[1], -7.2), FUR, 2);
      });
      for (let i = 0; i <= 6; i++) blob(-3 - i * 1.4, 0, -2.4, 2.7 - i * 0.07, FUR);
      const wag = 1.8 * sin(S * 6);
      limb(P(-12, 0, -1.5), P(-14.6, wag, 2), FUR, 1);
      blob(0, 0, 0, 2.5, plain ? FUR : "#35562a");
      blob(2.6, 0, 2.6, 2.8, FUR);
      blob(5, 0, 1.7, 1.5, FUR);
      [1, -1].forEach((e) => {
        const b1 = P(2.4, e * 1.2, 4.2), b2 = P(0.4, e * 2.2, 4), tip = P(1, e * 2.2, 7);
        px.poly([b1, b2, tip], FUR);
        limb(b1, tip, FUR, 1);
      });
    }, "#33604c");

    [1, -1].forEach((e) => {
      if (0.8 * hz + e * 0.6 * wz > -0.05) {
        const p = P(4.1, e * 1.5, 3.5);
        px.set(R(p[0]), R(p[1]), "#efffc8");
      }
    });
    if (hz > -0.5) {
      const n = P(6.4, 0, 2);
      px.set(R(n[0]), R(n[1]), "#a3c070");
    }
    if (!plain) {
    ring.forEach((o) => { if (o.front) px.rect(R(o.p[0]), R(o.p[1]), 2, 2, "#e2fb58"); });
    ring.forEach((o, i) => { if (o.front && i % 3 === 0) px.set(R(o.p[0]), R(o.p[1]), "#fbffcf"); });
    }
  }

  function bush(dx, lit) {
    px.outlined(() => {
      px.ellipse(103 + dx, 50, 11, 9, "#12351f");
      px.ellipse(97 + dx, 53, 6, 6, "#12351f");
      px.ellipse(104 + dx, 43, 7, 6, "#12351f");
      px.ellipse(103 + dx, 42, 5, 4, "#1a4828");
      px.ellipse(97 + dx, 50, 4, 3, "#1a4828");
      px.ellipse(104 + dx, 50, 5, 4, "#1a4828");
      if (lit) px.ellipse(100 + dx, 49, 7, 6, "#37702f");
      [[101, 39], [104, 41], [99, 43], [95, 49], [98, 52], [103, 47], [105, 52], [94, 54], [101, 56], [104, 57]]
        .forEach((l) => {
          px.rect(l[0] + dx, l[1], 2, 1, "#2a6636");
          px.set(l[0] + dx - 1, l[1] + 1, "#2a6636");
        });
      if (lit) {
        [[96, 47, 2, 2], [99, 45, 3, 1], [102, 49, 2, 3], [97, 51, 3, 1], [100, 53, 2, 1], [104, 46, 1, 2]]
          .forEach((h) => px.rect(h[0] + dx, h[1], h[2], h[3], "#9cc23e"));
        [[98, 48, 3, 2], [101, 46, 2, 2], [100, 51, 2, 2]]
          .forEach((h) => px.rect(h[0] + dx, h[1], h[2], h[3], "#e2fb58"));
        px.set(99 + dx, 48, "#fbffcf");
        px.set(101 + dx, 46, "#fbffcf");
      }
    });
  }

  // the ball flies round at the height of somebody's hand; its light goes with it over the grass
  const UP = 5;
  function ball(X, Y, big) {
    px.ellipse(X, Y, big + 2.6, big + 2.6, "#24502f");
    px.outlined(() => px.ellipse(X, Y, big, big, "#b9dc45"), "#4d7a2c");
    px.ellipse(X - 0.6, Y - 0.6, big - 1.2, big - 1.2, "#e2fb58");
    px.rect(R(X - big * 0.5), R(Y - big * 0.6), 2, 1, "#ffffff");
  }
  function whirl(a, withDog = true) {
    const p = orbit(a), n = 26;
    px.ellipse(p[0], p[1] + 6, 9, 2.8, "#1d4a30");
    px.ellipse(p[0], p[1] + 6, 5, 1.6, "#2f6a34");
    if (withDog) waiting();
    for (let i = n; i > 3; i--) {
      const q = i / n, b = orbit(a + 1.3 * q), w = q < 0.4 ? 3 : q < 0.75 ? 2 : 1;
      px.rect(R(b[0]) - (w > 1 ? 1 : 0), R(b[1]) - UP - (w > 1 ? 1 : 0), w, w, GLOW[Math.min(4, 1 + Math.floor(q * 4))]);
    }
    ball(p[0], p[1] - UP, 3.4 + 0.7 * sin(a));
  }
  const DX = 18, DY = 50;
  const waiting = () => dog(Math.PI / 2 - 0.25, DX, DY, false, true);

  // ---------- SPACE ----------
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mixed = {};
  function violet(c) {
    if (!mixed[c]) {
      const a = hex(c), b = hex("#7a55cc");
      mixed[c] = "#" + a.map((v, i) => R(v * 0.76 + b[i] * 0.24).toString(16).padStart(2, "0")).join("");
    }
    return mixed[c];
  }

  function space() { px.rect(0, 0, 107, 61, "#0c0f22"); }

  function farStars() {
    [[6, 8], [17, 14], [30, 5], [44, 11], [60, 6], [72, 13], [86, 5], [99, 11], [103, 27], [4, 27],
     [97, 41], [7, 52], [22, 57], [39, 55], [63, 57], [80, 54], [101, 55], [92, 20], [12, 20], [52, 3]]
      .forEach((p, i) => px.set(p[0], p[1], i % 3 ? "#39426e" : "#6a76a8"));
  }

  const WIND = 2.7;
  function galaxy(rot, inCloud) {
    for (let y = CY - 13; y <= CY + 13; y++) {
      for (let x = CX - 35; x <= CX + 35; x++) {
        const u = (x - CX) / 34, v = (y - CY) / 12.5, r = Math.sqrt(u * u + v * v);
        const bx = (x - CX) / 10, by = (y - CY + 0.5) / 6, b = bx * bx + by * by;
        let c = null;
        if (b < 0.22) c = "#fff6d0";
        else if (b < 0.55) c = "#ffe08a";
        else if (b < 1) c = "#f2b750";
        else if (b < 1.4) c = "#c08a5a";
        else if (r <= 1) {
          const ph = cos(2 * (Math.atan2(v, u) + rot - WIND * Math.log(r + 0.03)));
          const val = ph * 0.55 + (1 - r) * 1.3 - 0.35;
          if (val > 0.68) c = "#dfeaff";
          else if (val > 0.4) c = "#9db8f2";
          else if (val > 0.12) c = "#5f7fd0";
          else if (val > -0.15) c = "#3a4f9c";
          else if (val > -0.45) c = "#232f68";
        }
        if (c) px.set(x, y, inCloud && inCloud(x, y) ? violet(c) : c);
      }
    }
    for (let i = 0; i < 26; i++) {
      const q = Math.sqrt((i * i * 0.137 + i * 0.7549) % 1), a = i * 2.4 - rot;
      px.set(R(CX + 9 * q * cos(a)), R(CY - 0.5 + 5.2 * q * sin(a)), i % 3 ? "#e39a3c" : "#ffffff");
    }
    for (let i = 0; i < 34; i++) {
      const r = 0.42 + (i * 0.37 % 1) * 0.5;
      const a = -rot + WIND * Math.log(r + 0.03) + Math.PI * (i % 2) + 0.16 * sin(i * 2.3);
      const x = R(CX + 34 * r * cos(a)), y = R(CY + 12.5 * r * sin(a));
      if (i % 4 === 1) px.rect(x, y, 2, 1, "#ff9fc0"); else px.set(x, y, "#ffffff");
    }
  }

  function star(x, y, i, edge, pale) {
    x = R(x); y = R(y);
    const warm = i % 2 === 1;
    const rim = pale ? "#4a568a" : warm ? "#e0964a" : "#6f9be8", body = pale ? "#7d8abc" : warm ? "#ffd987" : "#c4dcff";
    px.outlined(() => {
      px.line(x - 4, y, x + 4, y, rim);
      px.line(x, y - 4, x, y + 4, rim);
      px.ellipse(x, y, 3, 3, rim);
      px.ellipse(x, y, 2, 2, body);
      px.rect(x - 1, y - 1, 2, 2, pale ? "#aab6de" : "#ffffff");
    }, edge || "#1a1a24");
  }

  const BASE = 80 / 180 * Math.PI;
  const starAngle = (i, rot) => BASE + i * TAU / 5 - rot;
  const STREAK = ["#a9bcf0", "#6b7fc4", "#3c4a86"];

  // ---------- SCENES ----------
  if (scene === 0) {
    park();
    whirl(2.2 + TAU * 4.4 * (1 - t));
    bush(0, false);
    return;
  }

  if (scene === 1) {
    park();
    const go = 0.5;
    if (t < go) {
      whirl(Math.PI / 2 + TAU * (go - t) * 9 / 2.6);
      bush(0, false);
    } else {
      // let go: straight on, the way it was heading, and into the bush
      const k = clamp((t - go) / 0.09), X = PX + 42 * k, Y = OY + OR - UP;
      for (let i = 0; i < 44; i++) {
        const p = orbit(i / 44 * TAU);
        px.rect(R(p[0]), R(p[1]) - UP, 2, 1, "#3d6436");
      }
      for (let x = PX; x < X - 4; x += 1) if (x % 6 < 4) px.rect(x, R(Y), 1, 1, "#64903a");
      if (k < 1) {
        px.ellipse(X, Y + 11, 11, 3.2, "#1d4a30");
        ball(X, Y, 4);
      }
      // and there goes the dog
      const run = clamp((t - 0.68) / 0.2), dx = DX + (88 - DX) * run;
      if (run > 0) dog(Math.PI / 2, dx, DY, run < 1, true); else waiting();
      const hit = (from, long) => (t > from ? clamp(1 - (t - from) / long) : 0), amp = Math.max(hit(0.575, 0.12), hit(0.85, 0.12));
      bush(R(sin(S * 17) * 1.7 * amp), k >= 1);
      for (const from of [0.58, 0.86]) {
        if (t < from) continue;
        const q = (t - from) * 7;
        [[-9, 17], [-5, 22], [-13, 13], [2, 20], [-2, 15]].forEach((v, i) => {
          const x = R(98 + v[0] * q), y = R(41 - v[1] * q + 15 * q * q);
          if (y < 58) px.rect(x, y, 2, 1, i % 2 ? "#2a6636" : "#64903a");
        });
      }
    }
    return;
  }

  if (scene === 2) {
    const rot = TAU * 0.4 * (t - 1);
    space();
    farStars();
    galaxy(rot, null);
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4 - rot, q = 0.9 + 0.22 * ((i * i * 0.137 + i * 0.7549) % 1);
      px.set(R(CX + RX * q * cos(a)), R(CY + RY * q * sin(a)), i % 4 ? "#8ea6e6" : "#ffd987");
    }
    for (let i = 0; i < 5; i++) {
      const a = starAngle(i, rot);
      arcTrail(a, 0.36, STREAK, 1);
      const p = orbit(a);
      star(p[0], p[1], i);
    }
    return;
  }

  if (scene === 3) {
    const rot = TAU * 2.5 * (t - 1);
    space();
    farStars();
    galaxy(rot, null);
    for (let i = 0; i < 5; i++) arcTrail(starAngle(i, rot), 0.85, STREAK, 3);

    const from = 0.68, period = 0.128;
    if (t > from) {
      const age = (t - from) / period;
      for (let i = 0; i < 5; i++) {
        const a = starAngle(i, 0), p = orbit(a);
        let vx = RX * sin(a), vy = -RY * cos(a);
        const m = Math.sqrt(vx * vx + vy * vy);
        vx /= m; vy /= m;
        let L = 0;
        while (L < 130) {
          const x = p[0] + vx * L, y = p[1] + vy * L;
          if (x < -4 || x > 111 || y < -4 || y > 65) break;
          L++;
        }
        const reach = Math.min(1, age) * L;
        for (let d = 6; d < reach; d += 0.5) {
          if (d % 6 < 3.5) px.set(R(p[0] + vx * d), R(p[1] + vy * d), "#b8c4ea");
        }
        const g = (age % 1) * L;
        if (g > 5) {
          star(p[0] + vx * g, p[1] + vy * g, i, "#262f57", true);
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      const p = orbit(starAngle(i, rot));
      star(p[0], p[1], i);
    }
    return;
  }

  if (scene === 4) {
    const rot = TAU * 2.8 * (t - 1);
    const grow = px.ease(0.3, 0.68);
    const depth = (x, y) => {
      const u = (x - CX) / 51, v = (y - 34) / 28, th = Math.atan2(v, u);
      const d = Math.sqrt(u * u + v * v);
      return (d + 0.03 * sin(5 * th + S * 0.5) + 0.022 * sin(9 * th - S * 0.4 + d * 6)) / Math.max(0.001, grow);
    };
    space();
    if (grow > 0.02) {
      for (let y = 0; y < 61; y++) {
        for (let x = 0; x < 107; x++) {
          const d = depth(x, y);
          if (d < 1) px.set(x, y, d < 0.45 ? "#4c3790" : d < 0.68 ? "#3b2b72" : d < 0.86 ? "#2b2056" : "#1c173a");
        }
      }
    }
    farStars();
    galaxy(rot, grow > 0.02 ? (x, y) => depth(x, y) < 1 : null);
    for (let i = 0; i < 5; i++) arcTrail(starAngle(i, rot), 0.5, STREAK, 2);

    // the cloud is made of something: specks of it everywhere, inside the galaxy and far outside
    for (let i = 0; i < 90; i++) {
      const q = 0.12 + 0.82 * Math.sqrt((i * i * 0.137 + i * 0.7549) % 1), a = i * 2.4 + S * 0.03;
      const x = R(CX + 51 * q * cos(a)), y = R(34 + 28 * q * sin(a));
      if (depth(x, y) < 0.97) px.set(x, y, i % 3 ? "#8f6fe0" : "#c9aef5");
    }
    for (let i = 0; i < 5; i++) {
      const p = orbit(starAngle(i, rot)), k = clamp((t - 0.72 - i * 0.03) / 0.05);
      // one after another, it has got them
      if (k > 0) {
        px.ellipse(p[0], p[1], 7.5 * k, 7.5 * k, "#7a5cd0");
        px.ellipse(p[0], p[1], 6 * k, 6 * k, "#a98cf0");
      }
      star(p[0], p[1], i, k >= 1 ? "#f5e8ff" : null);
    }
    return;
  }

  if (scene === 5) {
    const AX = -2, SL = 0.234, BX = 53, BY = 26, BR = 6, WX = 92, MY = 30;
    const E = 28 + 80 * px.ease(0.07, 0.2), on = t > 0.07;
    const k = (WX - AX) / (BX - AX), shY = MY + (BY - MY) * k, shR = BR * k;
    px.rect(0, 0, 107, 61, "#12152b");
    for (const [x, y, w, h, c] of [[22, 10, 26, 9, "#1f1a40"], [60, 7, 24, 8, "#1f1a40"], [46, 52, 30, 9, "#1f1a40"], [40, 14, 14, 5, "#2b2056"], [66, 50, 15, 5, "#2b2056"], [18, 18, 11, 4, "#2b2056"]]) px.ellipse(x + 1.6 * sin(S * 0.4 + x), y, w, h, c);
    for (let y = 0; y < 61; y++) {
      for (let x = 27; x < 107; x++) {
        let c = null;
        const wall = x >= 78;
        let mortar = false;
        if (wall) {
          const v = (y - MY) / (1 + (x - 78) / 29 * 0.16) + 60;
          const row = Math.floor(v / 6);
          mortar = v - row * 6 < 1 || (x - 78 + (row % 2) * 5) % 10 === 0;
          c = mortar ? "#232642" : "#30345a";
        }
        if (on && x < E) {
          const px1 = (x - WX) / 13, py1 = (y - MY) / 22, pool = px1 * px1 + py1 * py1;
          const sx = (x - WX) / 6.2, sy = (y - shY) / shR, shadow = sx * sx + sy * sy < 1;
          if (wall && pool < 1) {
            if (!shadow) {
              c = pool > 0.86 ? (mortar ? "#cfb968" : "#e2cd7c") : (mortar ? "#ead58c" : "#fff0b4");
            }
          } else if (x >= 28 && x < WX) {
            const h = (x - AX) * SL, dy = Math.abs(y - MY);
            const f = (x - AX) / (BX - AX);
            const dark = x > BX && Math.abs(y - (MY + (BY - MY) * f)) < BR * f;
            if (dy < h && !dark) c = dy < h * 0.62 ? "#e3c455" : "#c4a340";
          }
        }
        if (c) px.set(x, y, c);
      }
    }

    // light streaks: the ball stops them, the cloud does not
    if (t > 0.2) {
      [-0.2, -0.15, -0.1, -0.05, 0.01, 0.05, 0.09, 0.13, 0.17, 0.21, 0.11, 0.07].forEach((m, i) => {
        const d = ((S * 0.4 + i * 0.381) % 1) * 84, x = AX + d;
        const hits = Math.abs(MY + m * (BX - AX) - BY) < BR + 0.5;
        if (x < 30 || x > 77 || (hits && x > BX - 9)) return;
        px.line(R(x), R(MY + m * d), R(x + 4), R(MY + m * (d + 4)), "#fff6c4");
      });
    }

    // specks of it everywhere, in the light and out of it: none of them stops any
    for (let i = 0; i < 95; i++) {
      const h = (k) => { const v = sin(i * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); };
      const x = R(20 + 72 * h(1) + 1.5 * sin(S * 0.5 + i)), y = R(2 + 57 * h(2) + 1.2 * cos(S * 0.4 + i * 2));
      if (Math.hypot(x - BX, y - BY) < BR + 2) continue;
      const inLight = on && x < E && Math.abs(y - MY) < (x - AX) * SL;
      px.set(x, y, inLight ? "#7038c0" : i % 3 ? "#8f6fe0" : "#c9aef5");
      if (i % 4 === 0) px.set(x + 1, y, inLight ? "#7038c0" : "#8f6fe0");
    }

    // the cricket ball
    px.outlined(() => {
      px.ellipse(BX, BY, BR, BR, "#7d1820");
      px.ellipse(BX - 1, BY - 0.5, 4.8, 5, "#b3242c");
      px.ellipse(BX - 3, BY - 2, 1.6, 2, "#e2645a");
      for (let i = -5; i <= 5; i++) {
        const x = BX + 1 + R(i * 0.3);
        px.set(x, BY + i, "#5c1016");
        px.set(x + (i % 2 ? 1 : -1), BY + i, "#f6ead0");
      }
    });

    // the arm, behind the torch
    px.outlined(() => {
      px.poly([[-2, 48], [2, 36], [16, 35], [17, 41], [12, 47], [9, 53], [-2, 58]], "#a5683f");
      px.poly([[-2, 48], [0, 42], [4, 41], [3, 48], [-2, 54]], "#c78858");
      px.poly([[-2, 47], [1, 46], [12, 51], [9, 62], [-2, 62]], "#2f7f86");
      px.poly([[-2, 47], [1, 46], [5, 48], [1, 62], [-2, 62]], "#4aa3a6");
      px.line(1, 46, 12, 51, "#1f5a62", 2);
    });

    // the torch
    px.outlined(() => {
      px.rect(0, 25, 17, 11, "#c23a34");
      px.rect(0, 26, 17, 2, "#ea7a68");
      px.rect(0, 33, 17, 3, "#8a2428");
      px.poly([[16, 25], [23, 21], [23, 39], [16, 35]], "#c23a34");
      px.poly([[16, 26], [23, 22], [23, 25], [16, 28]], "#ea7a68");
      px.poly([[16, 33], [23, 35], [23, 39], [16, 35]], "#8a2428");
      px.rect(23, 21, 4, 19, "#9aa3b8");
      px.rect(23, 22, 4, 4, "#d5dcea");
      px.rect(23, 35, 4, 5, "#666f88");
      px.ellipse(27, 30, 1.6, 7.5, on ? "#fffbe0" : "#6f7890");
    });

    // fingers round the handle
    for (let i = 0; i < 4; i++) {
      const x = 2 + i * 4;
      px.outlined(() => {
        px.rect(x - 1, 31, 3, 7, "#a5683f");
        px.ellipse(x, 31, 1.5, 2, "#c78858");
        px.rect(x - 1, 31, 1, 5, "#c78858");
      }, "#53301e");
    }

    if (t > 0.25) px.label("dark matter", 68, 53);
    return;
  }

  // scene 6
  park();
  const a6 = 2.2 + TAU * 3.4 * (1 - t);
  const show = px.ease(0.6, 0.82);
  const question = () => {
    const dots = [[-6, -7], [-5, -10], [-2, -12], [1, -12], [4, -10], [5, -7], [4, -4], [2, -2], [0, 0], [0, 3], [0, 8]];
    dots.forEach((d, i) => {
      const k = show * (dots.length + 1) - i;
      if (k <= 0) return;
      const x = PX + d[0], y = CY + d[1];
      px.rect(x - 1, y, 4, 2, "#2b2850");
      px.rect(x, y - 1, 2, 4, "#2b2850");
      const c = k < 0.6 ? "#7d68b8" : sin(S * 1.3 + i * 0.9) > 0 ? "#dccdff" : "#c2adf2";
      px.rect(x, y, 2, 2, c);
    });
  };
  if (sin(a6) < 0) {
    whirl(a6);
    question();
  } else {
    question();
    whirl(a6);
  }
  bush(0, false);
}
