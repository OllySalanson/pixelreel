// "Why don't spiders stick to their own webs?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why don\'t spiders stick to their own webs?', title = 'SPIDER WEB';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Spiders don\'t stick because they mostly walk on the dry spokes of the web, and their hairy legs barely catch on the sticky spiral.',
  'A spider knows its web by touch through its legs. Each vibration tells it where something has landed or moved.',
  'A garden spider\'s round web has two sorts of threads, doing different jobs. Dry threads hold it up, while the spiral carries glue.',
  'Its feet have claws and fine hairs that grip dry threads. They lift cleanly away, without catching on the glue.',
  'It places each foot carefully, like stepping stones over mud. It grips a dry thread, lifts, and steps again without touching glue.',
  'When it does touch the sticky spiral, as it must while building, its hairy legs touch as little as possible. Any glue they meet slides to the hair tips and slips off.',
  'So a fly gets trapped in glue meant for it, while the spider runs safely across. The trap was made only for its dinner.'
];
export const seconds = [5.8, 6.5, 6.7, 6.8, 7.8, 8, 6.6];

export function draw(scene, t, px) {
  const DRY = "#f4f7fb", DRYS = "#b4c5d6", GOLD = "#dba53a", BEAD = "#ffd052", BEADS = "#d18f26", SHINE = "#fff6c4";
  const INK = "#1a1a24", HAIR = "#4a2817";
  const R = Math.round, sec = px.seconds;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const line = (a, b, c, d, col, w) => px.line(R(a), R(b), R(c), R(d), col, Math.max(1, R(w || 1)));
  const wrig = Math.sin(sec * 5);

  // calm background
  px.rect(0, 0, 107, 61, "#3f6f8a");
  px.ellipse(86, 72, 62, 26, "#467893");
  px.ellipse(12, 68, 44, 17, "#4b7e99");

  // a drop of glue, without its outline
  function drop(x, y, r) {
    x = R(x); y = R(y);
    if (r === 0) {
      px.rect(x - 1, y - 1, 2, 2, BEAD);
      px.set(x - 1, y - 1, SHINE);
    } else if (r === 1) {
      px.rect(x - 1, y - 1, 3, 3, BEAD);
      px.set(x - 1, y - 1, SHINE);
      px.set(x + 1, y + 1, BEADS);
    } else if (r === 2) {
      px.ellipse(x, y, 2, 2, BEADS);
      px.rect(x - 1, y - 2, 3, 3, BEAD);
      px.set(x - 1, y - 1, SHINE);
    } else {
      px.ellipse(x, y, r, r, BEADS);
      px.ellipse(x, y - 1, r - 1, r - 1, BEAD);
      px.rect(x - 2, y - 2, 2, 1, SHINE);
      px.set(x - 1, y - 3, SHINE);
    }
  }

  // ---------- part of the web: two dry spokes run across, glue threads run up and down ----------
  function makeWeb(hy, z, top, g0, gap, wave) {
    const off = x => z === 1 ? 12.5 + 0.065 * x : 22 + 0.03 * x;
    const gx = (g, y) => {
      const d = Math.abs(y - hy), o = off(g);
      if (d <= o) { const u = d / o; return g - 3 * z * (1 - u * u); }
      const u = clamp((d - o) / (2 * o), 0, 1);
      return g - 4 * u - 3 * z * 4 * u * (1 - u);
    };
    const spokeY = (s, x) => hy + s * off(x) + (wave ? wave(x) : 0);
    const spokes = () => {
      for (const s of [-1, 1]) {
        let last = null;
        for (let x = 0; x < 107; x++) {
          const y = R(spokeY(s, x));
          const a = last === null ? y : Math.min(last, y), b = last === null ? y : Math.max(last, y);
          px.rect(x, b + z, 1, 1, DRYS);
          px.rect(x, a, 1, b - a + z, DRY);
          last = y;
        }
      }
    };
    const paint = () => {
      for (let g = g0 - gap * 3; g < 122; g += gap) {
        if (z === 1) {
          for (let y = top; y < 61; y++) px.set(R(gx(g, y)), y, GOLD);
          for (let k = -9; k <= 9; k++) {
            const y = hy + k * 5;
            if (y < top + 1 || y > 62 || Math.abs(Math.abs(k * 5) - off(g)) < 2.5) continue;
            drop(gx(g, y), y, 1);
          }
        } else {
          px.outlined(() => {
            for (let y = top; y < 61; y++) px.rect(R(gx(g, y)), y, 2, 1, GOLD);
            for (const d of [-30, -16, -8, 0, 8, 16, 30]) drop(gx(g, hy + d), hy + d, 2);
          });
        }
      }
      if (z === 1) spokes(); else px.outlined(spokes);
      if (top > 0) px.rect(0, top - 1, 107, 1, DRY);
    };
    return { gx, spokeY, paint };
  }

  // eight feet: each stays put on a dry spoke, clear of the glue, then steps on
  function gait(u, z, f0, web) {
    const S = 7 * z, base = [3, 1, -2, -4], ph = [0.75, 0.5, 0.25, 0], out = [];
    for (let i = 3; i >= 0; i--) {
      for (const s of [-1, 1]) {
        const v = u + ph[i] - s * 0.25 + 1e-6;
        const n = Math.floor(v), f = v - n;
        const sw = f < 0.751 ? 0 : smooth((f - 0.751) / 0.249);
        const x = f0 + S * (base[i] + n + sw);
        out.push({ i, s, x, y: web.spokeY(s, x) - s * 3 * z * Math.sin(Math.PI * sw) });
      }
    }
    return out;
  }
  const bodyAt = (u, z, f0) => f0 + 7 * z * (u - 0.5);

  // ---------- garden spider from above, facing right ----------
  function spider(cx, cy, z, feet) {
    cx = R(cx); cy = R(cy);
    const hip = [4, 1.5, -1.5, -4];
    const kfx = [0.42, 0.14, 0.14, 0.4], kfy = [0.56, 0.64, 0.64, 0.6];
    const afx = [0.74, 0.5, 0.5, 0.72], afy = [0.85, 0.88, 0.88, 0.85];
    for (const f of feet) {
      const hx = cx + hip[f.i] * z, hy = cy + f.s * 3 * z;
      const dx = f.x - hx, dy = f.y - hy;
      const kx = hx + dx * kfx[f.i], ky = hy + dy * kfy[f.i];
      const ax = hx + dx * afx[f.i], ay = hy + dy * afy[f.i];
      px.outlined(() => {
        line(hx, hy, kx, ky, "#b5652b", 2 * z);
        line(kx, ky, ax, ay, "#dc9145", 2 * z);
        line(ax, ay, f.x, f.y, "#b5652b", z === 1 ? 1 : 3);
        px.rect(R(kx - z / 2), R(ky - z / 2), 2 * z, 2 * z, "#7a3f1e");
      });
      const n = z === 1 ? 3 : 4;
      px.rect(R(f.x) - (n >> 1), R(f.y) - (n >> 1), n, n, "#2c1a18");
    }
    const box = (x, y, w, h, c) => px.rect(R(cx + x * z), R(cy + y * z), R(w * z), R(h * z), c);
    // feelers beside the mouth
    px.outlined(() => {
      for (const s of [-1, 1]) line(cx + 4 * z, cy + s * 2 * z, cx + 8 * z, cy + s * 2 * z, "#dc9145", z);
    });
    // abdomen with its pale cross
    px.outlined(() => {
      px.ellipse(cx - 14 * z, cy, 9 * z, 6 * z, "#8f4722");
      px.ellipse(cx - 12 * z, cy, 7 * z, 7 * z, "#8f4722");
      px.ellipse(cx - 14 * z, cy - z, 8 * z, 5 * z, "#b9632d");
      px.ellipse(cx - 12 * z, cy - z, 6 * z, 6 * z, "#b9632d");
      px.ellipse(cx - 14 * z, cy - 3 * z, 6 * z, 2 * z, "#d98743");
    });
    box(-20, -1, 2, 1, "#fbe9c4");
    box(-17, -1, 3, 1, "#fbe9c4");
    box(-13, -1, 5, 1, "#fbe9c4");
    box(-11, -5, 1, 3, "#fbe9c4");
    box(-11, 1, 1, 3, "#fbe9c4");
    // head end
    px.outlined(() => {
      px.ellipse(cx, cy, 6 * z, 5 * z, "#8a4a26");
      px.ellipse(cx, cy - z, 5 * z, 3.6 * z, "#b86f3c");
      px.ellipse(cx - z, cy - 2 * z, 3 * z, 1.6 * z, "#d98743");
    });
    box(2, -3, 2, 2, INK);
    box(2, 1, 2, 2, INK);
    box(5, -1, 1, 1, INK);
    box(5, 1, 1, 1, INK);
    px.rect(R(cx + 2 * z), R(cy - 3 * z), 1, 1, "#ffffff");
    px.rect(R(cx + 2 * z), R(cy + z), 1, 1, "#ffffff");
  }

  // ---------- fly from above, facing left; stuck = where its six feet are glued ----------
  function fly(bx, by, w, stuck) {
    bx = R(bx); by = R(by);
    const X = v => R(bx + v), Y = v => R(by + v);
    const ends = stuck || [
      [bx - 9, by - 4], [bx - 9, by - 8], [bx + 3, by - 12],
      [bx - 9, by + 4], [bx - 9, by + 8], [bx + 3, by + 12]
    ];
    for (let q = 0; q < 2; q++) {
      const s = q ? 1 : -1, a = ends[q * 3], b = ends[q * 3 + 1], c = ends[q * 3 + 2];
      line(X(-3), Y(2 * s), a[0], a[1], INK);
      line(X(-1), Y(3 * s), X(-4), Y(7 * s), INK);
      line(X(-4), Y(7 * s), b[0], b[1], INK);
      line(X(1), Y(3 * s), X(1), Y(8 * s), INK);
      line(X(1), Y(8 * s), c[0], c[1], INK);
    }
    for (const s of [-1, 1]) {
      const q = w * 0.7;
      px.outlined(() => {
        px.poly([[X(0), Y(s)], [X(3), Y(s * 6 + q)], [X(8), Y(s * 8 + q)], [X(11), Y(s * 6 + q)], [X(9), Y(s * 3)], [X(3), Y(s)]], "#cfe4ef");
        px.line(X(2), Y(s * 2), X(8), Y(s * 6 + q), "#9fbfd2", 1);
      });
    }
    px.outlined(() => {
      px.ellipse(X(4), Y(0), 4.5, 3, "#3f4757");
      px.ellipse(X(3.5), Y(-0.7), 3.4, 1.7, "#606c80");
      px.ellipse(X(-1), Y(0), 3.5, 3.2, "#4c5666");
      px.ellipse(X(-1.5), Y(-0.8), 2.4, 1.8, "#7c899c");
      px.ellipse(X(-5.5), Y(0), 2, 2.7, "#3f4757");
      px.rect(X(-7), Y(-3), 3, 2, "#d4452f");
      px.rect(X(-7), Y(1), 3, 2, "#d4452f");
    });
    px.set(X(-7), Y(-3), "#ff9a7d");
    px.set(X(-7), Y(1), "#ff9a7d");
    if (stuck) for (const e of ends) drop(e[0], e[1], 1);
  }
  const feetOn = (web, cy) => {
    const out = [];
    for (const s of [-1, 1]) {
      out.push([web.gx(81, cy + 4 * s), cy + 4 * s]);
      out.push([web.gx(81, cy + 8 * s), cy + 8 * s]);
      out.push([web.gx(95, cy + 12 * s), cy + 12 * s]);
    }
    return out;
  };

  // ---------- the same spider from the side, close up ----------
  // one leg: hip, knee, ankle, foot
  function limb(P, W, far) {
    const C = far ? ["#8f4f28", "#6b371b", "#a8663a"] : ["#c97a38", "#945026", "#eaad66"];
    const segs = [];
    for (let i = 0; i < 3; i++) {
      const a = P[i], b = P[i + 1];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      let nx = -dy, ny = dx;
      if (nx + ny < 0) { nx = -nx; ny = -ny; }
      const at = (u, k) => {
        const w = (W[i] + (W[i + 1] - W[i]) * u) / 2;
        return [R(a[0] + dx * L * u + nx * w * k), R(a[1] + dy * L * u + ny * w * k)];
      };
      segs.push({ L, dx, dy, nx, ny, at });
    }
    // fine hairs down both sides
    const hl = far ? 2 : 3;
    for (const g of segs) {
      const n = Math.max(1, R(g.L / 5));
      for (let j = 0; j < n; j++) {
        for (const k of [-1, 1]) {
          const p = g.at((j + 0.5) / n, k * 0.9);
          line(p[0], p[1], p[0] + g.nx * k * hl + g.dx * 3, p[1] + g.ny * k * hl + g.dy * 3, HAIR);
        }
      }
    }
    const strip = (g, u0, u1, k0, k1, c) => px.poly([g.at(u0, k0), g.at(u1, k0), g.at(u1, k1), g.at(u0, k1)], c);
    px.outlined(() => {
      for (let i = 0; i < 4; i++) px.ellipse(R(P[i][0]), R(P[i][1]), W[i] / 2, W[i] / 2, C[0]);
      for (const g of segs) {
        strip(g, 0, 1, -1, 1, C[0]);
        strip(g, 0, 1, 0.35, 1, C[1]);
        strip(g, 0.05, 0.95, -0.75, -0.3, C[2]);
      }
      if (!far) {
        const bands = [[0.6, 0.8], [0.4, 0.65], [0.25, 0.5]];
        for (let i = 0; i < 3; i++) {
          strip(segs[i], bands[i][0], bands[i][1], -1, 1, "#6b371b");
          strip(segs[i], bands[i][0], bands[i][1], -0.75, -0.3, "#96562c");
        }
      }
    });
  }
  // the dark toe at the end of a standing leg
  function toe(x, y0, y1, w) {
    px.outlined(() => px.poly([[x - 2, y0], [x + 2, y0], [x + w, y1], [x - w, y1]], "#5a2f20"));
  }

  // body, head and the legs that stand still
  function standing(ox, feet, yEnd, yToe, w) {
    const b = R(0.6 * Math.sin(sec * 1.5));
    const [rear, mid, far] = feet;
    // legs on the far side, darker
    toe(far, yEnd, yToe, w);
    limb([[32 + ox, 22], [far - 2, 5], [far + 2, 22], [far, yEnd]], [6, 6, 5, 4], true);
    toe(mid, yEnd, yToe, w);
    limb([[20 + ox, 26], [21 + ox, 31], [mid, yEnd - 4], [mid, yEnd]], [5, 5, 4, 4], true);
    // round abdomen behind
    px.outlined(() => {
      px.ellipse(-2 + ox, 19 + b, 15, 13, "#8f4722");
      px.ellipse(-3 + ox, 17 + b, 13, 10, "#b9632d");
      px.ellipse(-4 + ox, 12 + b, 9, 4, "#d98743");
    });
    // jaw, tucked up under the face
    px.outlined(() => px.ellipse(35 + ox, 31 + b, 3, 4, "#6b371b"));
    // bristles and head end
    px.line(18 + ox, 16 + b, 17 + ox, 11 + b, HAIR, 1);
    px.line(25 + ox, 15 + b, 26 + ox, 10 + b, HAIR, 1);
    px.outlined(() => {
      px.ellipse(24 + ox, 25 + b, 14, 10, "#8a4a26");
      px.ellipse(23 + ox, 23 + b, 12, 7, "#b86f3c");
      px.ellipse(21 + ox, 19 + b, 8, 3, "#d98743");
    });
    px.ellipse(29 + ox, 21 + b, 3, 3, INK);
    px.rect(27 + ox, 19 + b, 2, 2, "#ffffff");
    px.ellipse(35 + ox, 20 + b, 1, 1, INK);
    px.set(34 + ox, 19 + b, "#ffffff");
    // near back leg
    toe(rear, yEnd, yToe, w);
    limb([[18 + ox, 32], [rear - 3, 9], [rear - 5, 25], [rear, yEnd]], [7, 6, 5, 4], false);
  }

  // the near front leg, the one to watch
  function frontLeg(ox, fx, fy, clawSets) {
    // a brush of fine hairs round the claws
    for (const q of [[-3, -8, 5], [-2, -6, 7], [0, 0, 7], [2, 7, 7], [3, 9, 5]]) {
      line(fx + q[0], fy, fx + q[1], fy + q[2], HAIR);
    }
    for (const pts of clawSets) {
      const W = [3, 3, 2, 2];
      px.outlined(() => {
        for (let i = 0; i < pts.length - 1; i++) {
          line(fx + pts[i][0], fy + pts[i][1], fx + pts[i + 1][0], fy + pts[i + 1][1], "#7d4630", W[i]);
        }
      });
      for (let i = 0; i < 2; i++) {
        line(fx + pts[i][0] - 1, fy + pts[i][1], fx + pts[i + 1][0] - 1, fy + pts[i + 1][1], "#c08a62");
      }
    }
    const hx = 29 + ox;
    limb([
      [hx, 33],
      [hx + (fx - hx) * 0.53, 10 + (fy - 38) * 0.3],
      [fx - 6, 21 + (fy - 38) * 0.8],
      [fx, fy]
    ], [8, 7, 6, 6], false);
  }

  // ================= scenes =================
  if (scene === 0) {
    const web = makeWeb(40, 1, 20, 25, 14, null);
    web.paint();
    fly(90, 40 + wrig * 0.8, wrig, feetOn(web, 40));
    const u = 3 * px.ease(0.03, 0.83);
    spider(bodyAt(u, 1, 28.5), 40, 1, gait(u, 1, 28.5, web));
  }

  if (scene === 1) {
    const landed = t >= 0.42;
    const front = 88 - 38 * px.ease(0.43, 0.68);
    const wave = x => {
      if (!landed) return 0;
      const env = clamp((x - front) / 7, 0, 1) * clamp((106 - x) / 12, 0, 1);
      return 2.2 * env * Math.sin(x * 0.6 + sec * 7);
    };
    const web = makeWeb(31, 1, 0, 25, 14, wave);
    web.paint();
    if (landed) {
      fly(90, 31 + wrig * 0.8, wrig, feetOn(web, 31));
    } else {
      const k = px.ease(0.26, 0.42);
      fly(106 - 16 * k, -14 + 45 * k, wrig, null);
    }
    // it feels the shaking in its front feet, then steps towards it
    const u = 0.75 + px.ease(0.7, 0.84);
    const feet = gait(u, 1, 28.5, web);
    if (t < 0.28) {
      const q = Math.sin(t / 0.28 * Math.PI * 2);
      for (const f of feet) if (f.i === 0) f.y -= f.s * 4 * Math.max(0, f.s < 0 ? q : -q);
    }
    spider(bodyAt(u, 1, 28.5), 31, 1, feet);
  }

  if (scene === 2) {
    const T = (t - 0.8) * 6.7;
    const b = T > 0 ? R(2 * Math.exp(-T * 2.5) * Math.sin(T * 9)) : 0;
    const HX = 50, HY = 30 + b, K = 0.56;
    // two plant stems the web is strung between
    const leaf = (pts, vein) => {
      px.outlined(() => px.poly(pts, "#5f9e4c"));
      px.line(vein[0], vein[1], vein[2], vein[3], "#8cc46a", 1);
    };
    leaf([[3, 47], [7, 43], [13, 42], [10, 47]], [5, 46, 11, 43]);
    leaf([[103, 17], [99, 12], [93, 11], [97, 16]], [101, 15, 95, 12]);
    px.outlined(() => {
      px.poly([[-2, -2], [4, -2], [3, 20], [5, 40], [4, 63], [-2, 63]], "#7a5a3a");
      px.poly([[108, -2], [102, -2], [103, 22], [101, 42], [102, 63], [108, 63]], "#7a5a3a");
    });
    px.rect(1, 0, 1, 61, "#a47e52");
    px.rect(104, 0, 1, 61, "#a47e52");
    // dry frame and dry spokes
    px.line(4, 3, 102, 3, DRY, 1);
    px.line(4, 57, 102, 57, DRY, 1);
    const order = [0, 4, 8, 2, 6, 10, 1, 5, 9, 3, 7, 11];
    const grown = 3 + 9 * px.ease(0.02, 0.32);
    for (let i = 0; i < 12; i++) {
      const m = clamp(grown - i, 0, 1);
      if (m <= 0) continue;
      const a = (15 + 30 * order[i]) * Math.PI / 180, c = Math.cos(a), s = K * Math.sin(a);
      const r = Math.min((c > 0 ? 102 - HX : HX - 4) / Math.abs(c), 27 / Math.abs(s));
      line(HX, HY, HX + (r * c) * m, HY + (30 + r * s - HY) * m, DRY);
    }
    if (t > 0.3) {
      for (let j = 0; j < 12; j++) {
        const a = (15 + 30 * j) * Math.PI / 180, c = a + Math.PI / 6, r = 10;
        line(HX + r * Math.cos(a), HY + K * r * Math.sin(a), HX + r * Math.cos(c), HY + K * r * Math.sin(c), DRY);
      }
    }
    // one glue thread, wound from the outside in, laid over the spokes
    const V = j => {
      const a = (165 + 30 * j) * Math.PI / 180, r = 45 - 11 * j / 12;
      return [HX + r * Math.cos(a), HY + K * r * Math.sin(a)];
    };
    const on = j => {
      const n = Math.floor(j), p = V(n), q = V(n + 1), f = j - n;
      return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    };
    const prog = 30 * px.ease(0.4, 0.7);
    for (let j = 0; j < prog; j++) {
      const p = V(j), e = on(Math.min(j + 0.9999, prog));
      line(p[0], p[1], e[0], e[1], GOLD);
    }
    for (let j = 0; j < prog; j++) {
      const p = V(j), q = V(j + 1);
      const n = Math.max(1, R(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        if (j + u <= prog) { const e = on(j + u); drop(e[0], e[1], 0); }
      }
    }
    // the fly is caught with all six feet on the glue thread
    if (t >= 0.8) {
      const feet = [];
      for (const s of [-1, 1]) feet.push(on(18.5 + s * 0.8), on(6.5 + s * 1.25), on(6.5 + s * 0.75));
      fly(84, HY + wrig * 0.8, wrig, feet);
    } else if (t > 0.66) {
      const k = px.ease(0.67, 0.8);
      fly(108 - 24 * k, -14 + 44 * k, wrig, null);
    }
  }

  if (scene === 3) {
    // a glue thread hangs beside it, untouched
    px.outlined(() => {
      px.rect(98, -1, 2, 63, GOLD);
      for (const y of [4, 14, 24, 34, 55]) drop(99, y, 3);
    });
    // the dry thread it stands on
    px.outlined(() => {
      px.rect(-2, 43, 111, 5, DRY);
      px.rect(-2, 46, 111, 2, DRYS);
    });
    standing(0, [5, 23, 45], 40, 49, 1);
    const g = clamp(px.ease(0.3, 0.42) - px.ease(0.56, 0.63) + px.ease(0.79, 0.85), 0, 1);
    const up = 1 - px.ease(0.15, 0.32) + px.ease(0.61, 0.7) - px.ease(0.73, 0.8);
    const open = [
      [[-3, -1], [-5, 4], [-7, 9], [-10, 12], [-12, 13]],
      [[3, -1], [5, 4], [5, 9], [3, 13], [1, 14]]
    ];
    const shut = [
      [[-3, -1], [-5, 5], [-5, 10], [-7, 12], [-9, 11]],
      [[3, -1], [4, 5], [4, 10], [2, 12], [0, 11]]
    ];
    const sets = open.map((c, i) => c.map((p, j) => [
      p[0] + (shut[i][j][0] - p[0]) * g,
      p[1] + (shut[i][j][1] - p[1]) * g
    ]));
    frontLeg(0, 72, 38 - 13 * up, sets);
    px.label("glue", 84, 10);
    px.label("dry", 33, 53);
  }

  if (scene === 4) {
    const web = makeWeb(31, 2, 0, 8, 28, null);
    web.paint();
    const u = 2 * px.ease(0.03, 0.83);
    spider(bodyAt(u, 2, 15), 31, 2, gait(u, 2, 15, web));
  }

  if (scene === 5) {
    // first the front foot comes down in one gap, then it steps over a drop into the next
    const k1 = px.ease(0.12, 0.34);
    const k2 = clamp((t - 0.6) / 0.21, 0, 1), s2 = smooth(k2);
    const lift = 13 * Math.sin(Math.PI * s2);
    let fx = 64 + 10 * k1, fy = 22 + 14 * k1 * k1;
    if (k2 > 0) { fx = 74 + 16 * s2; fy = 36 - lift; }
    const T = (t - 0.64) * 8;
    let pull = 0;
    if (k2 > 0 && k2 < 0.5 && lift < 3) pull = Math.min(2, lift);
    else if (k2 > 0 && T > 0) pull = 1.6 * Math.exp(-T * 4) * Math.cos(T * 9);
    const ty = x => 46 - pull * Math.max(0, 1 - Math.abs(x - 74) / 24);
    // the glue thread and its drops
    px.outlined(() => {
      for (let x = -1; x < 108; x++) {
        px.rect(x, R(ty(x)) - 1, 1, 3, GOLD);
        px.set(x, R(ty(x)) - 1, BEAD);
      }
      for (let x = 2; x < 112; x += 16) drop(x, ty(x), 4);
    });
    const ox = R(4 * s2);
    standing(ox, [10, 26, 42], 37, 45, 0);
    frontLeg(ox, R(fx), R(fy), [
      [[-2, -1], [-3, 4], [-1, 8]],
      [[2, -1], [3, 4], [1, 8]]
    ]);
  }

  if (scene === 6) {
    const web = makeWeb(31, 1, 0, 25, 14, null);
    web.paint();
    if (t >= 0.13) {
      fly(90, 31 + wrig * 0.8, wrig, feetOn(web, 31));
    } else {
      const k = px.ease(0, 0.13);
      fly(100 - 10 * k, 8 + 23 * k, wrig, null);
    }
    const u = 5.5 * px.ease(0.28, 0.84);
    spider(bodyAt(u, 1, 28.5), 31, 1, gait(u, 1, 28.5, web));
  }
}
