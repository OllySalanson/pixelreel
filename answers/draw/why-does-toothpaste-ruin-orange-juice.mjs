// "Why does toothpaste ruin orange juice?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does toothpaste ruin orange juice?', title = 'ORANGE JUICE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Toothpaste ruins orange juice because it dulls the sweet taste a little and adds a bitter taste to the sour one.',
  'Your tongue has buds that notice sweetness, and a foamy toothpaste ingredient upsets them. They go a bit quiet for a while.',
  'That ingredient may also wash away fatty stuff on your tongue, like washing-up liquid on a greasy plate. Some scientists think that fat helps hold some bitter tastes back.',
  'Orange juice is sour, but its sugar normally balances that. After brushing, a bitter taste joins the sour one and takes over.',
  'Saliva rinses the toothpaste away, so sweet taste returns in minutes. The juice hasn\'t changed, but your tongue has changed back.',
  'So give it a little while after brushing, and the juice tastes right again. If you have your juice first, wait an hour before you brush, as its acid softens your teeth.'
];
export const seconds = [7.3, 7.5, 7.8, 8.8, 7.7, 7];

export function draw(scene, t, px) {
  const OL = "#1a1a24", W = "#ffffff", S = px.seconds, R = Math.round;
  const T = [7.3, 7.5, 7.8, 8.8, 7.7, 7.0][scene];
  const L = (a, b, k) => a + (b - a) * k;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const E = (a, b) => px.ease(a, b);
  const K = (a) => {
    for (let i = 0; i < a.length - 1; i++) {
      if (t < a[i + 1][0]) {
        let u = clamp((t - a[i][0]) / (a[i + 1][0] - a[i][0]));
        u = u * u * (3 - 2 * u);
        return L(a[i][1], a[i + 1][1], u);
      }
    }
    return a[a.length - 1][1];
  };

  // cell palettes: line, base, light, dark
  const GOLD = ["#a8690f", "#ffc933", "#ffe684", "#e09a1c"];
  const MID = ["#8a6a40", "#d0b070", "#e2cc98", "#b08c50"];
  const GREY = ["#77706a", "#b0aaa2", "#cbc6bf", "#8e8880"];
  const LIME = ["#6f7f10", "#c6e03a", "#eaf79a", "#94ad1e"];
  const LIMED = ["#6a7048", "#a9b27c", "#c3ca9c", "#878f5e"];
  const PURP = ["#4c2178", "#9a55d8", "#cf9bf5", "#7335ae"];
  const PURPD = ["#54456a", "#8f7ca8", "#ab9bc0", "#6f5d88"];
  const COAT = ["#f07cc4", "#ffc4ea", "#c45aa6"];
  const pick = (k) => (k < 0.33 ? GREY : k < 0.66 ? MID : GOLD);

  // ---------- small things ----------
  const cube = (x, y) => {
    x = R(x); y = R(y);
    px.outlined(() => px.sprite([
      "..wwwwww",
      ".wwwwwwd",
      "ffffffdd",
      "ffgfffdd",
      "ffffffdd",
      "fgfffgd.",
      "ffffff.."
    ], x - 4, y - 8, { w: W, f: "#fff0c8", g: "#f0d080", d: "#d9a94a" }));
  };
  // the same sugar, seen closer
  const bigCube = (x, y) => {
    x = R(x); y = R(y);
    px.outlined(() => {
      px.rect(x - 6, y - 8, 9, 8, "#fff0c8");
      for (let k = 0; k < 3; k++) {
        px.rect(x - 5 + k, y - 9 - k, 9, 1, W);
        px.rect(x + 3 + k, y - 8 - k, 1, 8, "#d9a94a");
      }
    });
    for (const g of [[-4, -6], [0, -5], [-3, -2], [1, -2]]) px.rect(x + g[0], y + g[1], 1, 1, "#f0d080");
  };
  const drop = (x, y) => {
    px.outlined(() => px.sprite([
      "...l...",
      "..ll...",
      "..lgg..",
      ".llggg.",
      ".lgggg.",
      ".lgggd.",
      "..gdd.."
    ], R(x) - 3, R(y) - 3, { l: LIME[2], g: LIME[1], d: LIME[3] }));
  };
  const gem = (x, y) => {
    px.outlined(() => px.sprite([
      "...l...",
      "..llg..",
      ".llggg.",
      "lllgggd",
      ".ggddd.",
      "..gdd..",
      "...d..."
    ], R(x) - 3, R(y) - 3, { l: PURP[2], g: PURP[1], d: PURP[3] }));
  };
  // list of [x, y, r]
  const bubbles = (list) => {
    if (!list.length) return;
    px.outlined(() => {
      for (const b of list) {
        const x = R(b[0]), y = R(b[1]), r = b[2];
        px.ellipse(x, y, r, r, "#8fd3c6");
        px.ellipse(x - 0.5, y - 0.5, Math.max(1, r - 1), Math.max(1, r - 1), "#d6f7ee");
        if (r >= 2.5) px.rect(x - 2, y - 2, 2, 1, W);
        if (r >= 4) px.rect(x - 3, y - 1, 1, 2, W);
      }
    });
  };
  const tag = (text, x, y, l) => {
    if (l) px.outlined(() => px.line(R(l[0]), R(l[1]), R(l[2]), R(l[3]), W));
    px.label(text, R(x), R(y));
  };
  // a fist: palm at x, fingers to the left (or to the right if flipped), wrist below
  const hand = (x, y, sk, flip, wr) => {
    x = R(x); y = R(y);
    const r = (dx, dy, w, h, c) => px.rect(flip ? x - dx - w + 1 : x + dx, y + dy, w, h, c);
    px.outlined(() => {
      if (wr) {
        r(0, 9, 5, wr + 1, sk[0]);
        if (!flip) r(3, 9, 2, wr + 1, sk[2]);
      }
      r(0, 0, 4, 11, sk[0]);
      r(3, 1, 2, 9, flip ? sk[1] : sk[2]);
      for (let i = 0; i < 4; i++) {
        const s = i === 3 ? 1 : 0;
        r(-7 + s, i * 3, 8 - s, 2, sk[0]);
        r(-7 + s, i * 3, 4, 1, sk[1]);
      }
    });
  };

  // a glass that can tip: (ox, oy) middle of the rim, th the tilt, lv how full, z its size
  const glass = (ox, oy, th, lv, tip, z) => {
    z = z || 1;
    const a = [Math.sin(th), Math.cos(th)], b = [Math.cos(th), -Math.sin(th)];
    const pt = (u, v) => [R(ox + (b[0] * u + a[0] * v) * z), R(oy + (b[1] * u + a[1] * v) * z)];
    px.outlined(() => px.poly([pt(-6, 0), pt(6, 0), pt(4, 22), pt(-4, 22)], "#e6f6f8"));
    const inner = [pt(-5, 1), pt(5, 1), pt(3, 20), pt(-3, 20)];
    const yl = R(L(oy + (3 + (1 - lv) * 17) * z, inner[0][1] + 0.5, tip));
    const clip = (y) => {
      const out = [];
      for (let i = 0; i < 4; i++) {
        const A = inner[i], B = inner[(i + 1) % 4];
        const ia = A[1] >= y, ib = B[1] >= y;
        if (ia) out.push(A);
        if (ia !== ib) out.push([A[0] + (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]), y]);
      }
      return out;
    };
    const p1 = clip(yl), p2 = clip(yl + 2);
    if (p1.length > 2) px.poly(p1, "#ffc152");
    if (p2.length > 2) px.poly(p2, "#ff9a1f");
    const h0 = pt(-4, 3), h1 = pt(-3, 15);
    px.line(h0[0], h0[1], h1[0], h1[1], W);
  };

  const eye = (ex, ey, s, kind, brow) => {
    if (kind === "open") {
      px.ellipse(ex, ey, 3, 3, W);
      px.rect(ex - 1, ey - 1, 3, 4, OL);
      px.set(ex - 1, ey - 1, W);
      px.rect(ex - 2, ey - 3, 5, 1, OL);
    } else if (kind === "happy") {
      px.line(ex - 3, ey + 1, ex - 1, ey - 1, OL);
      px.line(ex - 1, ey - 1, ex + 1, ey - 1, OL);
      px.line(ex + 1, ey - 1, ex + 3, ey + 1, OL);
    } else {
      for (let k = 0; k < 2; k++) {
        px.line(ex + s * 3, ey - 3 + k, ex - s * 2, ey + k, OL);
        px.line(ex - s * 2, ey + k, ex + s * 3, ey + 3 + k, OL);
      }
    }
    if (brow) px.rect(ex - 3, ey - 6, 7, 1, brow);
  };

  // ---------- the woman of scene 5 ----------
  const woman = (cx, cy, o) => {
    const sk = o.skin, hr = o.hair;
    px.outlined(() => {
      px.ellipse(cx, cy + 28, 22, 11, o.shirt[1]);
      px.ellipse(cx - 2, cy + 28, 19, 10, o.shirt[0]);
      px.rect(cx - 5, cy + 13, 11, 8, sk[2]);
    });
    px.outlined(() => {
      px.ellipse(cx, cy - 20, 7, 6, hr[2]);
      px.ellipse(cx - 1, cy - 21, 5, 4, hr[0]);
      px.ellipse(cx, cy - 4, 19, 16, hr[2]);
      px.ellipse(cx - 1, cy - 5, 17, 14, hr[0]);
    });
    px.outlined(() => {
      px.ellipse(cx - 16, cy + 1, 3, 4, sk[0]);
      px.ellipse(cx + 16, cy + 1, 3, 4, sk[2]);
      px.ellipse(cx, cy, 16, 17, sk[2]);
      px.ellipse(cx - 1, cy - 1, 15, 16, sk[0]);
    });
    px.ellipse(cx - 4, cy - 2, 10, 10, sk[1]);
    px.ellipse(cx - 6, cy - 13, 9, 4, hr[0]);
    px.ellipse(cx + 7, cy - 13, 8, 4, hr[0]);
    px.ellipse(cx, cy - 15, 6, 4, hr[0]);
    px.line(cx - 12, cy - 12, cx - 3, cy - 16, hr[1]);
    px.line(cx - 9, cy - 11, cx - 1, cy - 14, hr[1]);
    px.line(cx + 4, cy - 15, cx + 12, cy - 12, hr[1]);
    px.rect(cx - 3, cy - 24, 4, 1, hr[1]);
    px.ellipse(cx - 10, cy + 5, 2.5, 1.5, o.blush);
    px.ellipse(cx + 10, cy + 5, 2.5, 1.5, o.blush);
    eye(cx - 7, cy - 2, -1, o.eyes, hr[2]);
    eye(cx + 7, cy - 2, 1, o.eyes, hr[2]);
    px.rect(cx - 1, cy + 3, 4, 2, sk[2]);
    px.rect(cx - 1, cy + 2, 2, 2, sk[1]);
    px.line(cx - 9, cy + 7, cx - 8, cy + 10, sk[2]);
    px.line(cx + 9, cy + 7, cx + 8, cy + 10, sk[2]);
    const my = cy + 9;
    if (o.mouth === "smile") {
      px.rect(cx - 6, my - 2, 13, 1, OL);
      px.rect(cx - 7, my - 3, 1, 1, OL);
      px.rect(cx + 7, my - 3, 1, 1, OL);
      px.rect(cx - 6, my - 1, 13, 1, OL);
      px.rect(cx - 5, my - 1, 11, 2, W);
      px.rect(cx - 5, my + 1, 11, 1, OL);
      px.rect(cx - 4, my + 1, 9, 1, "#b03a4c");
      px.rect(cx - 3, my + 2, 7, 1, OL);
    } else {
      px.ellipse(cx + 4, my, 4, 2, OL);
    }
  };

  // ---------- one taste cell: a tall body with a nucleus and taste hairs ----------
  const cell = (cx, p, h, y0, y1, small) => {
    const prof = (y) => {
      const u = (y - y0) / (y1 - y0);
      let w = small ? 3 + Math.sin(Math.PI * u) : 7 + 2.4 * Math.sin(Math.PI * u);
      const ra = small ? 2 : 4, rb = small ? 3 : 6;
      const a = y - y0, b = y1 - y;
      if (a < ra) w -= ra - Math.sqrt(Math.max(0, ra * ra - (ra - a - 0.5) * (ra - a - 0.5)));
      if (b < rb) w -= rb - Math.sqrt(Math.max(0, rb * rb - (rb - b - 0.5) * (rb - b - 0.5)));
      return Math.max(1, R(w));
    };
    px.outlined(() => {
      const hairs = small ? [[-3, 1], [0, 1], [3, 1]] : [[-6, 2], [-1, 3], [5, 2]];
      for (const q of hairs) px.rect(cx + q[0], y0 - 1 - h, q[1], h + 3, p[2]);
      for (let y = y0; y <= y1; y++) {
        const w = prof(y);
        px.rect(cx - w, y, 2 * w + 1, 1, p[3]);
        px.rect(cx - w, y, Math.max(1, 2 * w + 1 - (small ? 1 : 3)), 1, p[1]);
      }
    });
    if (small) {
      px.ellipse(cx, y0 + 6, 2, 2, p[0]);
      px.set(cx - 1, y0 + 5, p[2]);
      return;
    }
    for (let y = y0 + 4; y <= y1 - 7; y++) px.rect(cx - prof(y) + 2, y, 2, 1, p[2]);
    px.ellipse(cx + 1, y0 + 12, 4, 4, p[0]);
    px.ellipse(cx + 1, y0 + 12, 3, 3, p[3]);
    px.rect(cx - 1, y0 + 10, 2, 1, p[2]);
  };

  // the same cell seen closer, for scene 1
  const bigCell = (cx, p, h) => {
    const y0 = 28, y1 = 50;
    const prof = (y) => {
      const v = (y - y0 + 1) / (y1 - y0 + 2);
      return R(14.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * v - 1), 2.6)), 0.385));
    };
    px.outlined(() => {
      for (const q of [[-10, 0], [-2, 0], [6, 0]]) {
        px.rect(cx + q[0], y0 - h, 5, h + 4, p[2]);
        px.rect(cx + q[0] + 1, y0 - h - 1, 3, 1, p[2]);
        px.rect(cx + q[0] + 4, y0 - h, 1, h + 4, p[3]);
      }
      for (let y = y0; y <= y1; y++) {
        const w = prof(y);
        px.rect(cx - w, y, 2 * w + 1, 1, p[3]);
        px.rect(cx - w, y, Math.max(1, 2 * w - 3), 1, p[1]);
      }
    });
    for (let y = y0 + 5; y <= y1 - 8; y++) px.rect(cx - prof(y) + 3, y, 3, 1, p[2]);
    px.ellipse(cx + 2, 40, 6, 6, p[0]);
    px.ellipse(cx + 2, 40, 5, 5, p[3]);
    px.rect(cx - 1, 37, 3, 1, p[2]);
    px.rect(cx - 2, 38, 1, 2, p[2]);
  };

  // ---------- the cut-open taste bud, scenes 2 to 4 ----------
  const SW = 20, BI = 53, SO = 86, SURF = 28, SP = 36;
  const top = (x) => (Math.min(Math.abs(x - SW), Math.abs(x - BI), Math.abs(x - SO)) > 11 ? SURF + 1 : SURF);

  // signals running along the nerve
  const beads = (cx, total, phase, on, big, p) => {
    const n = R(total / 18);
    for (let k = 0; k < n; k++) {
      const d = (S * SP + phase + k * 18) % total;
      const te = t - d / (SP * T);
      if (!on(te)) continue;
      const inStalk = d < 5;
      const x = R(inStalk ? cx : cx + d - 5), y = R(inStalk ? 50 + d : 55);
      if (big(te)) {
        const w = inStalk ? 1 : 2;
        px.rect(x - w, y - 1, w * 2 + 1, 4, p[3]);
        px.rect(x - w, y - 1, 2, 1, p[2]);
      } else {
        px.rect(x - 1, y - 1, 3, 3, p[3]);
        px.set(x - 1, y - 1, p[2]);
      }
    }
  };

  const FB = [];
  for (let i = 0; i < 6; i++) FB.push([4 + i * 6.4, 25, i % 2 ? 4 : 5]);
  for (let i = 0; i < 4; i++) FB.push([10 + i * 7, 20, 4]);
  // the foam bank; it goes on to the left, so it can also wash across
  const foam = (dx) => {
    const out = [];
    for (let i = -6; i < 6; i++) {
      const x = 4 + i * 6.4 + dx;
      if (x > -7) out.push([x, 25, (i + 10) % 2 ? 4 : 5]);
    }
    for (let i = -5; i < 4; i++) {
      const x = 10 + i * 7 + dx;
      if (x > -7) out.push([x, 20 + 0.6 * Math.sin(S * 1.6 + i * 2), 4]);
    }
    bubbles(out);
  };

  const mouthBack = () => {
    px.rect(0, 0, 107, 61, "#5c2434");
    px.ellipse(53, -4, 74, 16, "#4b1c2b");
    px.ellipse(53, -6, 60, 10, "#3d1623");
  };
  const juiceBack = (front) => {
    for (let y = 0; y < 31; y++) {
      const w = front >= 107 ? 107 : R(front + 2 * Math.sin(y * 0.3 + S));
      if (w <= 0) continue;
      px.rect(0, y, w, 1, y < 13 ? "#ffb13b" : "#ff9a1f");
      if (front < 107) px.rect(w, y, 1, 1, "#d9780f");
    }
    [[4, 4], [38, 13], [69, 20], [101, 14], [36, 4], [101, 5]].forEach((p, i) => {
      const x = p[0] + R(1.5 * Math.sin(S * 0.7 + i * 2));
      if (x + 5 < front) px.rect(x, p[1], 3, 1, "#ffc766");
    });
  };

  // the coating: a soft skin domed over the bitter cell, its hairs showing through
  const film = (gap) => {
    const g = gap && gap[1] - gap[0] >= 1 ? [R(gap[0]), R(gap[1])] : null;
    const H = (x) => {
      const u = (x - BI) / 18;
      let h = 7.4 * Math.sqrt(Math.max(0, 1 - u * u));
      if (g) {
        if (x >= g[0] && x < g[1]) return 0;
        h = Math.min(h, (x < g[0] ? g[0] - x : x - g[1] + 1) * 1.3);
      }
      return R(h);
    };
    px.outlined(() => {
      for (let x = 35; x < 72; x++) if (H(x) > 0) px.rect(x, SURF - H(x), 1, H(x) + 1, COAT[0]);
    });
    for (let x = 35; x < 72; x++) {
      const h = H(x);
      if (h > 0) px.rect(x, SURF - h, 1, h > 4 ? 2 : 1, COAT[1]);
    }
    for (const q of [47, 48, 52, 53, 54, 58, 59]) if (H(q) > 5) px.rect(q, SURF - 3, 1, 4, COAT[2]);
  };

  const world = (o) => {
    mouthBack();
    if (o.juice > 0) juiceBack(o.juice);
    if (o.water) {
      const wf = o.water[0], lvl = o.water[1], amp = o.water[2];
      const end = Math.min(108, R(wf));
      const wt = (x) => Math.min(27, R(SURF - (SURF - lvl) * Math.sqrt(clamp((wf - x) / 9)) + amp * Math.sin(x * 0.35 - S * 3)));
      if (end > 0) {
        px.outlined(() => {
          for (let x = -1; x < end; x++) px.rect(x, wt(x), 1, 32 - wt(x), "#7cc8ee");
        });
        for (let x = 0; x < end; x++) px.rect(x, wt(x), 1, lvl < 20 ? 2 : 1, "#d2f1ff");
      }
    }
    // tongue flesh
    px.outlined(() => {
      for (let x = -1; x < 108; x++) px.rect(x, top(x), 1, 63 - top(x), "#e87d89");
    });
    for (let x = 0; x < 107; x++) px.rect(x, top(x), 1, 2, "#f79a9f");
    px.rect(0, 52, 107, 9, "#cf6475");
    // the bud that holds all the cells
    px.ellipse(53, 41, 51, 11, "#b84c60");
    px.ellipse(53, 41, 50, 10, "#ffc2c0");
    // nerve
    px.outlined(() => {
      for (const c of [SW, BI, SO]) px.rect(c - 2, 47, 5, 9, "#f6dccb");
      px.rect(SW - 2, 53, 92, 6, "#f6dccb");
    });
    px.rect(SW - 2, 58, 92, 1, "#d3ab9a");
    const no = () => false;
    beads(SW, 108, 3, o.sweetOn || no, no, GOLD);
    beads(BI, 72, 12, o.bitterOn || no, o.bitterBig || no, PURP);
    beads(SO, 36, 3, o.sourOn || no, o.sourBig || no, LIME);
    cell(SW, o.sweetPal, R(o.sweetHair), 29, 50);
    cell(BI, o.bitterPal, R(o.bitterHair), 29, 50);
    cell(SO, o.sourPal, R(o.sourHair), 29, 50);
    film(o.gap);
  };

  const CX = [9, 20, 31];
  // sugar: rests on the tongue, or is lifted by the foam as its front passes
  const cubeY = (i, front) => L(i === 1 ? 22 : 28, 17, clamp((front - CX[i] + 6) / 9));
  const cubes = (front, dx) => {
    CX.forEach((x, i) => {
      if (x + dx > -6) cube(x + dx, cubeY(i, front));
    });
  };

  // foam bubbles that each tear off a piece of the coating and carry it away
  const lift = (t0, t1) => {
    const F = [[43, 9], [47, -9], [52, 7], [56, -9], [61, 9], [64, -9]];
    for (let i = 0; i < 6; i++) {
      const ti = t0 + (t1 - t0) * (i + 0.6) / 6;
      if (t < ti - 0.1) continue;
      const a = E(ti - 0.1, ti), b = E(ti, ti + 0.2);
      const x = L(L(37, 44 + i * 3.7, a), F[i][0], b);
      const y = L(L(20, 22, a) - 3 * Math.sin(Math.PI * a), F[i][1], b) + 0.6 * b * Math.sin(S * 1.5 + i);
      if (y < -7) continue;
      bubbles([[x, y, 4]]);
      if (b > 0.02) {
        px.rect(R(x) - 1, R(y) - 1, 4, 3, COAT[0]);
        px.rect(R(x) - 1, R(y) - 1, 2, 1, COAT[1]);
      }
    }
  };

  // =====================================================
  if (scene === 0) {
    px.rect(0, 0, 107, 61, "#8fd0dc");
    const skin = ["#a8683f", "#bd7d50", "#854d2c"];
    const shirt = ["#e8574a", "#bd3d38"];
    const hr = ["#2e2130", "#54405a"];
    const wake = t > 0.64;
    const C = 53 + (wake && t < 0.82 ? R(0.8 * Math.sin(S * 7)) : 0);

    // body and both sleeves, one joined shape
    px.outlined(() => {
      px.ellipse(53, 63, 40, 10, shirt[0]);
      px.line(8, 56, 15, 66, shirt[0], 8);
      px.line(99, 56, 92, 66, shirt[0], 8);
      px.line(101, 56, 95, 66, shirt[1], 3);
    });
    // hair, head
    px.outlined(() => {
      for (const h of [[-23, 33, 4], [-21, 28, 5], [-14, 25, 5], [-7, 24, 5], [0, 24, 5], [7, 24, 5], [14, 25, 5], [21, 28, 5], [23, 33, 4]]) {
        px.ellipse(C + h[0], h[1], h[2], h[2], hr[0]);
      }
    });
    px.outlined(() => {
      px.ellipse(C - 23, 40, 3, 5, skin[0]);
      px.ellipse(C + 23, 40, 3, 5, skin[2]);
      px.ellipse(C, 39, 23, 19, skin[2]);
      px.ellipse(C - 1, 38, 21, 18, skin[0]);
    });
    px.ellipse(C - 5, 36, 14, 10, skin[1]);
    for (const h of [[-20, 27, 5], [-14, 24, 4], [-7, 23, 4], [0, 23, 4], [7, 23, 4], [14, 24, 4], [20, 27, 5]]) {
      px.ellipse(C + h[0], h[1], h[2], h[2], hr[0]);
    }
    for (const h of [[-21, 25], [-15, 22], [-8, 21], [-1, 22], [6, 21], [13, 22], [19, 25], [-11, 25], [3, 25]]) {
      px.rect(C + h[0], h[1], 3, 1, hr[1]);
    }
    eye(C - 11, 32, -1, wake ? "squeeze" : "open", null);
    eye(C + 11, 32, 1, wake ? "squeeze" : "open", null);
    px.rect(C - 1, 33, 4, 2, skin[2]);
    px.rect(C - 1, 32, 2, 2, skin[1]);

    // toothpaste froth all the way round the lips
    const ring = [];
    for (let k = 0; k <= 16; k++) {
      const a = Math.PI * (0.93 + 1.14 * k / 16);
      ring.push([C + 18.5 * Math.cos(a), 48 + 10 * Math.sin(a), k % 3 === 1 ? 3 : 2]);
    }
    ring.push([C - 18, 53, 2.5], [C + 18, 53, 2.5]);
    bubbles(ring);
    // open mouth, big tongue
    px.outlined(() => px.ellipse(C, 48, 17, 9, "#6b1c30"));
    px.outlined(() => {
      px.rect(C - 16, 51, 33, 6, "#e87d89");
      px.ellipse(C, 56, 16, 8, "#e87d89");
    });
    px.rect(C - 15, 51, 31, 2, "#f79a9f");
    // the three tastes on the tongue
    cell(C - 10, pick(1 - E(0.3, 0.46)), 2, 50, 59, true);
    cell(C, wake ? PURP : PURPD, wake ? 4 : 2, 50, 59, true);
    cell(C + 10, wake ? LIME : LIMED, wake ? 4 : 2, 50, 59, true);
    // froth creeps in over the sweet one
    const f = E(0.18, 0.42);
    if (f > 0.3) {
      const d = -5 * (1 - f), r = 3 * f;
      bubbles([[C - 15 + d, 48, r], [C - 11 + d, 47, r], [C - 7 + d, 48, r]]);
    }

    // juice in one hand
    glass(17, 28, 0, L(0.9, 0.66, E(0.34, 0.7)), 0, 1.2);
    hand(10, 37, skin, true, 5);
    // toothbrush with the same froth in the other
    px.outlined(() => {
      px.rect(93, 20, 4, 35, "#2f9e8f");
      px.rect(87, 21, 6, 12, W);
    });
    px.rect(93, 21, 1, 33, "#7fd6c8");
    for (let y = 23; y < 33; y += 2) px.rect(88, y, 5, 1, "#d6f7ee");
    bubbles([[86, 23, 3], [85, 27, 3], [86, 31, 3]]);
    hand(97, 37, skin, false, 5);

    // what is in the juice flies from the glass to the tongue
    const fly = (t0, t1, x1, y1, up, fn) => {
      const u = E(t0, t1);
      if (u <= 0) return;
      const x = L(17, x1, u), y = L(36, y1, u) - 9 * Math.sin(Math.PI * u);
      const r = 6 * Math.min(1, (1 - u) * 5);
      if (r > 2) {
        px.outlined(() => px.ellipse(R(x), R(y - up), r, r, "#ff9a1f"));
        px.rect(R(x) - 3, R(y - up) - 4, 3, 1, "#ffc152");
      }
      fn(x, y + (u >= 1 ? 0.6 * Math.sin(S * 2 + x1) : 0));
    };
    fly(0.36, 0.54, C - 11, 46, 5, cube);
    fly(0.48, 0.64, C, 42, 0, gem);
    fly(0.54, 0.7, C + 10, 42, 0, drop);
    return;
  }

  if (scene === 1) {
    const s = E(0.4, 0.62), dx = -78 * (1 - s), front = 66 + dx;
    const q = 1 - E(0.48, 0.64);
    mouthBack();
    px.outlined(() => px.rect(-2, SURF, 111, 36, "#e87d89"));
    px.rect(0, SURF, 107, 2, "#f79a9f");
    px.rect(0, 52, 107, 9, "#cf6475");
    px.ellipse(42, 41, 25, 12, "#b84c60");
    px.ellipse(42, 41, 24, 11, "#ffc2c0");
    px.outlined(() => {
      px.rect(40, 47, 5, 9, "#f6dccb");
      px.rect(40, 53, 70, 6, "#f6dccb");
    });
    px.rect(40, 58, 70, 1, "#d3ab9a");
    beads(42, 72, 3, (e) => e > 0.22 && e < 0.5, () => true, GOLD);
    bigCell(42, pick(q), R(L(4, 9, q)));
    if (s > 0) {
      const fb = [];
      for (let i = 0; i < 8; i++) fb.push([i * 8.8 + dx, 24, 6]);
      for (let i = 0; i < 7; i++) fb.push([5 + i * 9 + dx, 18 + 0.6 * Math.sin(S * 1.6 + i * 2), 5]);
      bubbles(fb.filter((b) => b[0] > -8));
    }
    const BX = [25, 42, 59], REST = [28, 18, 28];
    const by = (i) => L(REST[i], 13, clamp((front - BX[i] + 8) / 12));
    const up = 1 - E(0.13, 0.22);
    BX.forEach((x, i) => bigCube(x, by(i) - up * (34 + i * 4)));

    if (t < 0.18) {
      // begin on the tongue and dive into the sweet cell
      const shot = [];
      for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) shot.push(px.get(x, y));
      px.rect(0, 0, 107, 61, "#a8683f");
      px.outlined(() => px.ellipse(53, 30, 51, 33, "#b5525a"));
      px.ellipse(53, 30, 45, 27, "#3d1623");
      for (let x = 14; x < 93; x++) {
        const u = (x - 53) / 45;
        const y = R(30 - 27 * Math.sqrt(Math.max(0, 1 - u * u)));
        px.rect(x, y, 1, 8, (x - 14) % 11 === 1 ? "#cbc6bf" : W);
      }
      px.outlined(() => px.ellipse(53, 47, 38, 27, "#e87d89"));
      px.ellipse(50, 44, 32, 21, "#f79a9f");
      for (let j = 0; j < 5; j++) {
        for (let i = -3; i <= 3; i++) {
          const x = 53 + i * 9 + (j % 2 ? 4 : 0), y = 27 + j * 7;
          const u = (x - 53) / 34, v = (y - 47) / 23;
          if (u * u + v * v < 1) px.ellipse(x, y, 1.5, 1.5, "#ffc2c0");
        }
      }
      cell(31, GOLD, 3, 36, 56);
      cell(53, PURPD, 3, 36, 56);
      cell(75, LIMED, 3, 36, 56);
      const k = E(0.03, 0.18), r = 92 * k;
      if (r > 2) {
        const ox = R(11 * (1 - k)), oy = R(-7 * (1 - k));
        for (let y = 0; y < 61; y++) {
          for (let x = 0; x < 107; x++) {
            const d = Math.sqrt((x - 31) * (x - 31) + (y - 46) * (y - 46));
            if (d > r + 2.4) continue;
            if (d > r + 1.3) px.set(x, y, OL);
            else if (d > r) px.set(x, y, W);
            else {
              const sx = Math.max(0, Math.min(106, x + ox)), sy = Math.max(0, Math.min(60, y + oy));
              px.set(x, y, shot[sy * 107 + sx]);
            }
          }
        }
      }
      return;
    }
    if (t > 0.23) tag("sugar", 80, 8, [71, 9, 67, by(2) - 6]);
    if (t > 0.6) tag("toothpaste", 87, 22, [73, 23, 69, 24]);
    return;
  }

  if (scene === 2) {
    const t0 = 0.16, t1 = 0.56;
    const g = [43, L(43, 64, clamp((t - t0) / (t1 - t0)))];
    const w = E(0.56, 0.66), bare = w > 0.5;
    world({
      juice: 0, gap: g,
      sweetPal: GREY, sweetHair: 2,
      bitterPal: bare ? PURP : PURPD, bitterHair: L(2, 5, w),
      sourPal: LIMED, sourHair: 3,
      bitterOn: (e) => e > 0.61, bitterBig: () => true
    });
    foam(0);
    cubes(200, 0);
    for (const x of [47, 59]) {
      const near = t > t0 && t < t1 + 0.06 ? clamp(1 - Math.abs(g[1] - x) / 9) : 0;
      gem(x, L(17, 20, w) - 4 * near);
    }
    lift(t0, t1);
    // the name goes with the coating as it is carried off
    const m = E(0.5, 0.62);
    tag("fat", 88, L(20, 8, m), [78, L(21, 9, m), L(73, 68, m), L(25, 9, m)]);
    if (t > 0.64) tag("bitter", 84, 20, [75, 21, 66, 20]);
    return;
  }

  if (scene === 3) {
    // foam washes across the sweet and bitter cells, then draws back
    const dx = K([[0, -48], [0.42, -48], [0.56, 28], [0.66, 0]]), front = 40 + dx;
    const g = [34, t < 0.56 ? Math.max(34, Math.min(64, front + 2)) : 64];
    const q = 1 - E(0.46, 0.58), w = E(0.6, 0.7);
    const sh = R(L(4, 6, w));
    world({
      juice: 107, gap: g,
      sweetPal: pick(q), sweetHair: L(2, 6, q),
      bitterPal: PURP, bitterHair: L(2, 5, w), sourPal: LIME, sourHair: sh,
      sweetOn: (e) => e < 0.48,
      bitterOn: (e) => e > 0.62, bitterBig: (e) => e > 0.62,   // it joins in once the foam has been
      sourOn: () => true, sourBig: (e) => e > 0.62
    });
    if (t > 0.42) foam(dx);
    cubes(front, 0);
    for (const x of [47, 59]) {
      gem(x, L(L(17, 20, w), 15, clamp((front - x + 5) / 7)));
    }
    for (const x of [80, 92]) drop(x, 25 - sh);
    if (t > 0.04) px.label("sour", 86, 8);
    if (t > 0.62) px.label("bitter", 53, 8);
    return;
  }

  if (scene === 4) {
    const wf = L(-6, 132, E(0.0, 0.42));
    const lvl = L(14, 22, E(0.42, 0.55));
    const j = E(0.45, 0.61), k = E(0.2, 0.4);
    const on = (e) => e > 0.58;
    const act = t < 0.24 || on(t);
    world({
      juice: 112 * j, water: [wf, lvl, lvl < 20 ? 0.9 : 0.4],
      gap: [Math.max(43, Math.min(64, wf - 12)), 64],
      sweetPal: pick(k), sweetHair: L(2, 6, k),
      bitterPal: act ? PURP : PURPD, bitterHair: wf < 50 ? 5 : 2,
      sourPal: act ? LIME : LIMED, sourHair: wf < 84 ? 6 : 4,
      sweetOn: on, bitterOn: on, sourOn: on
    });
    const list = [];
    FB.forEach((b, i) => {
      const x = Math.max(b[0], wf - 2 - (i % 5) * 4);
      const u = clamp((x - b[0]) / 10);
      if (x < 113) list.push([x, L(b[1], 25 - (i % 3) * 4, u) + 0.6 * Math.sin(S * 1.6 + i * 2), b[2]]);
    });
    bubbles(list);
    if (j > 0) {
      const dx = -110 * (1 - j);
      cubes(-100, dx);
      for (const x of [47, 59]) if (x + dx > -5) gem(x + dx, 17);
      for (const x of [80, 92]) if (x + dx > -5) drop(x + dx, 21);
    }
    if (t > 0.26) tag("saliva", 70, 8, t > 0.55 ? [71, 15, 74, 22] : null);
    return;
  }

  // ---------- scene 5 ----------
  px.rect(0, 0, 107, 61, "#cfe6e0");
  for (let x = 13; x < 107; x += 20) px.rect(x, 0, 1, 61, "#bfdad3");
  for (let y = 10; y < 61; y += 20) px.rect(0, y, 107, 1, "#bfdad3");

  // in the line's own order: brushed, a little while on the clock, juice; then juice, the clock once round for the hour, and only then the brush
  // clock: eight, a quarter past, a quarter past nine
  const ck = K([[0, 0], [0.07, 0], [0.24, 0.5], [0.62, 0.5], [0.8, 2.5]]);
  const QX = 13, QY = 14;
  px.outlined(() => {
    px.ellipse(QX, QY, 11, 11, "#3f7f9e");
    px.ellipse(QX, QY, 9, 9, W);
  });
  const a0 = t < 0.5 ? 0 : 0.5 * Math.PI, a1 = ck * Math.PI;
  if (a1 - a0 > 0.08) {
    const pie = [[QX, QY]];
    for (let i = 0; i <= 14; i++) {
      const a = L(a0, a1, i / 14);
      pie.push([QX + 8.4 * Math.sin(a), QY - 8.4 * Math.cos(a)]);
    }
    px.poly(pie, "#ffd98a");
  }
  for (const q of [[0, -8], [0, 8], [-8, 0], [8, 0]]) px.set(QX + q[0], QY + q[1], "#7d8a94");
  const ha = (8 + ck * 0.5) / 12 * 2 * Math.PI;
  px.line(QX, QY, R(QX + 5 * Math.sin(ha)), R(QY - 5 * Math.cos(ha)), OL, 2);
  px.line(QX, QY, R(QX + 7.4 * Math.sin(a1)), R(QY - 7.4 * Math.cos(a1)), "#d8463c", 1);
  px.set(QX, QY, OL);

  const m = K([[0, 0], [0.24, 0], [0.3, 1], [0.38, 1], [0.43, 0], [0.49, 0], [0.54, 1], [0.6, 1], [0.65, 0]]);
  const kh = K([[0, 1], [0.13, 1], [0.2, 0], [0.7, 0], [0.8, 1]]);
  const bm = K([[0, 1], [0.07, 1], [0.13, 0], [0.8, 0], [0.86, 1]]);
  const fo = K([[0, 1], [0.1, 1], [0.25, 0], [0.86, 0], [0.9, 1]]);
  const lv = K([[0, 0.95], [0.3, 0.95], [0.38, 0.7], [0.54, 0.7], [0.6, 0.45]]);
  const skin = ["#f0bf9c", "#f9d3b4", "#d69a78"];
  const shirt = ["#5a6fc0", "#43549a"];

  woman(46, 30, {
    skin, hair: ["#b9bcc8", "#dfe2ea", "#8b8fa0"],
    shirt, blush: "#eb9d88",
    eyes: m > 0.6 ? "happy" : "open", mouth: m > 0.75 ? "sip" : "smile"
  });

  // where the glass is
  const tip = clamp((m - 0.3) / 0.7), th = 1.05 * tip;
  const gx = L(76, 55, m), gy = L(31, 35, m) - 6 * Math.sin(Math.PI * m);
  // where the brush is: P the handle end, Q the head
  const wig = bm > 0.95 ? 2 * Math.sin(S * 7) : 0;
  const P = [L(98, 65, bm) + wig, L(48, 41, bm)];
  const Q = [L(92, 44, bm) + wig, L(28, 36, bm)];
  // where the hand is: on the glass, or round the end of the brush
  const h1 = [gx + 11.5 * Math.sin(th) + 5 * (1 - tip) + 1.5, gy + 11.5 * Math.cos(th) + 3 * tip - 5.5];
  const hk = L(0.4, 0.08, bm);
  const h2 = [L(P[0], Q[0], hk) + 1.5, L(P[1], Q[1], hk) - 5.5];
  const hx = L(h1[0], h2[0], kh), hy = L(h1[1], h2[1], kh);

  // arm comes up from behind the table
  px.outlined(() => {
    px.line(63, 62, R(hx + 2), R(hy + 11), shirt[1], 8);
    px.line(62, 61, R(hx + 1), R(hy + 10), shirt[0], 6);
  });
  // table, all the way across
  px.outlined(() => px.rect(-2, 52, 111, 12, "#b98a63"));
  px.rect(0, 52, 107, 3, "#d9ad84");
  px.rect(0, 59, 107, 2, "#9a6f4d");

  const brush = () => {
    const lx = Q[0] - P[0], ly = Q[1] - P[1], len = Math.sqrt(lx * lx + ly * ly);
    const ux = lx / len, uy = ly / len, nx = uy, ny = -ux;
    px.outlined(() => {
      px.line(R(Q[0] + nx * 3), R(Q[1] + ny * 3), R(Q[0] - ux * 6 + nx * 3), R(Q[1] - uy * 6 + ny * 3), W, 3);
      px.line(R(P[0]), R(P[1]), R(Q[0]), R(Q[1]), "#2f9e8f", 3);
    });
    px.line(R(P[0] + ux * 3), R(P[1] + uy * 3), R(Q[0] - ux * 9), R(Q[1] - uy * 9), "#7fd6c8", 1);
  };
  const cup = () => {
    px.outlined(() => px.poly([[90, 39], [105, 39], [103, 53], [92, 53]], "#f2c14e"));
    px.rect(92, 40, 2, 11, "#ffe09a");
    px.rect(101, 40, 2, 12, "#cf9a2c");
  };
  const inCup = bm < 0.3;
  if (inCup) brush();
  cup();
  glass(R(gx), R(gy), th, lv, tip);
  if (!inCup) brush();
  if (fo > 0.35) {
    const r = 2.6 * fo;
    bubbles([[39, 41, r], [43, 43, r], [48, 43, r], [52, 41, r]]);
  }
  hand(hx, hy, skin);
}
