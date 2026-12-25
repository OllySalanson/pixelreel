// "How do touchscreens feel your finger?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do touchscreens feel your finger?', title = 'TOUCHSCREEN';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Touchscreens feel your finger because your body completes a tiny electric circuit. The screen notices where that circuit changes.',
  'Just under the glass, a grid of see-through wires holds a faint charge. The phone checks it again and again, many times a second.',
  'Your body carries electricity easily, unlike dry air. So as your finger comes close, the charge under the glass feels its pull.',
  'Touch the glass, and your finger pulls hardest, straight through it, like a magnet through paper. The charge at that spot dips slightly.',
  'A tiny chip reads that dip across the grid and pinpoints the spot. So the phone knows exactly where you touched.',
  "Thick gloves don't work, because they hold your finger too far away to pull on the charge. A special stylus pulls just as a finger does.",
  'So every tap pulls on a tiny charge at one spot. The screen simply reports where that was.'
];
export const seconds = [7.4, 6.8, 8.3, 9.1, 6.5, 7.7, 5.2];

export function draw(scene, t, px) {
  const K = "#1a1a24", Y = "#ffe14d", S = px.seconds;
  const NAVY = "#1f3358", LAYER = "#2f5fa0", BOWL = "#1a3866", RING = "#f4fbff", HOT = "#ff7a26";
  // shade, base, light, nail, crease
  const SKA = ["#8a5030", "#b87344", "#d69460", "#f0c8a8", "#5e3320"];
  const SKB = ["#c98868", "#f0b890", "#ffd8b8", "#ffe8dc", "#8e5a42"];
  const SKC = ["#4a2a1c", "#6e4029", "#8f5a3a", "#d8a58c", "#2e1810"];
  const CORAL = ["#a83a38", "#d9534a", "#f07c6c"];
  const GREEN = ["#2f6a3a", "#4c9a50", "#7cc070"];
  const ICON = ["#e05548", "#4fae5a", "#3f7fd0", "#f0943a", "#9a5cc0", "#e87aa5"];
  const ICOND = ["#8a3230", "#2f6c3a", "#264f85", "#9a5c28", "#5e3a7c", "#96506c"];
  const GLYPH = [
    [".w.w.", "wwwww", "wwwww", ".www.", "..w.."],
    ["w....", "www..", "wwwww", "www..", "w...."],
    ["wwwww", "ww.ww", "w.w.w", "wwwww", "....."],
    ["..w..", ".www.", "wwwww", ".www.", "..w.."],
    ["..www", "..w.w", "..w..", "www..", "ww..."],
    ["..w..", ".www.", "wwwww", ".w.w.", ".w.w."]
  ];
  const R = Math.round;
  const clamp = v => Math.max(0, Math.min(1, v));

  function backdrop() {
    px.rect(0, 0, 107, 61, "#4f9a9c");
    px.rect(0, 46, 107, 15, "#458b8e");
  }
  // rounded rectangle, row by row so that corners are clean
  function rr(x, y, w, h, r, c) {
    for (let i = 0; i < r; i++) {
      const q = r - i - 0.5;
      const ins = R(r - Math.sqrt(r * r - q * q));
      px.rect(x + ins, y + i, w - 2 * ins, 1, c);
      px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c);
    }
    px.rect(x, y + r, w, h - 2 * r, c);
  }
  function cap(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1],
      [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  }
  // a rounded limb: shade below, base, light along the upper side
  function limb(x0, y0, r0, x1, y1, r1, k) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.4, y0 - 0.9, r0 - 0.9, x1 - 0.4, y1 - 0.9, r1 - 0.9, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (uy > 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55),
      R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  }
  function crease(x0, y0, x1, y1, c) { px.line(R(x0), R(y0), R(x1), R(y1), c, 1); }
  function dot(x, y) { px.rect(R(x), R(y), 2, 2, Y); }
  function bead(x, y) {
    x = R(x); y = R(y);
    px.rect(x, y - 1, 2, 4, K);
    px.rect(x - 1, y, 4, 2, K);
    px.rect(x, y, 2, 2, Y);
  }
  function along(pts, f) {
    let total = 0;
    const len = [];
    for (let i = 1; i < pts.length; i++) {
      const l = Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2));
      len.push(l); total += l;
    }
    let d = f * total;
    for (let i = 0; i < len.length; i++) {
      if (d <= len[i] || i === len.length - 1) {
        const k = clamp(d / (len[i] || 1));
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
      }
      d -= len[i];
    }
    return pts[0];
  }
  function ring(cx, cy, r, c, half) {
    for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++)
      for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) {
        const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
        if (Math.abs(d - r) < half) px.set(x, y, c);
      }
  }
  // the screen's own mark for "touched here"
  function mark(x, y) {
    px.ellipse(x, y, 7, 7, NAVY);
    ring(x, y, 6, RING, 0.75);
    px.ellipse(x, y, 3, 3, HOT);
  }

  // ---------- the phone seen from the front ----------
  function icon(n, x, y) {
    rr(x, y, 7, 7, 1, ICON[n]);
    px.sprite(GLYPH[n], x + 1, y + 1, { w: "#ffffff" });
  }
  function frontPhone(x, y, mode) {
    const w = 50;
    px.outlined(() => {
      px.rect(x - 1, y + 13, 2, 7, "#59627a");
      px.rect(x - 1, y + 23, 2, 7, "#59627a");
      px.rect(x + w - 1, y + 9, 2, 9, "#59627a");
      rr(x, y, w, 80, 6, "#3a4152");
    });
    px.rect(x + 6, y, w - 12, 1, "#6c7690");
    px.rect(x, y + 6, 1, 70, "#6c7690");
    rr(x + 3, y + 3, w - 6, 80, 4, NAVY);
    px.rect(x + 24, y + 5, 2, 2, K);
    if (mode === "icons") {
      // the middle is left clear, for the touch to be seen
      for (let j = 0; y + 11 + j * 11 < 61; j++)
        for (let i = 0; i < 4; i++) {
          if (j < 2 && (i === 1 || i === 2)) continue;
          icon((i + j * 3 + (j > 1 ? 1 : 0)) % 6, x + 5 + i * 11, y + 11 + j * 11);
        }
    }
    if (mode === "dock") {
      px.rect(x + 3, y + 42, w - 6, 40, "#294370");
      for (let i = 0; i < 4; i++) icon([1, 4, 0, 5][i], x + 5 + i * 11, y + 45);
    }
  }
  // a hand from the right, seen from its back, pointing left; (x, y) is the fingertip
  function frontHand(x, y, k, sl) {
    px.outlined(() => {
      limb(x + 54, y + 3, 11, x + 78, y + 6, 10, k);
      limb(x + 42, y + 2, 13, x + 54, y + 3, 12, k);
      limb(x + 36, y - 13, 3.5, x + 46, y - 9, 4, k);
      limb(x + 31, y - 8, 4, x + 46, y - 5, 4.5, k);
      limb(x + 28, y - 2, 4.5, x + 44, y, 5, k);
      limb(x + 30, y + 15, 4, x + 50, y + 12, 6, k);
      limb(x + 1, y, 4.6, x + 40, y + 6, 5.6, k);
      px.ellipse(x + 1, y - 0.5, 3, 2.3, k[3]);
    });
    // creases that part the folded fingers from each other
    crease(x + 34, y - 10, x + 47, y - 7, k[4]);
    crease(x + 29, y - 5, x + 47, y - 2, k[4]);
    crease(x + 26, y - 1, x + 43, y + 1, k[4]);
    crease(x + 15, y, x + 15, y + 4, k[0]);
    crease(x + 17, y, x + 17, y + 4, k[0]);
    px.outlined(() => {
      px.poly([[x + 68, y - 9], [x + 120, y - 7], [x + 120, y + 21], [x + 66, y + 18]], sl[1]);
      px.poly([[x + 67, y + 12], [x + 120, y + 15], [x + 120, y + 21], [x + 66, y + 18]], sl[0]);
      px.poly([[x + 68, y - 9], [x + 72, y - 9], [x + 70, y + 18], [x + 66, y + 18]], sl[2]);
    });
  }
  // charge travelling up the finger and hand; spans are [tail, reach]
  function frontFlow(x, y, spans) {
    const path = [[x + 3, y - 1], [x + 40, y + 5], [x + 63, y + 3]];
    for (let i = 0; i < 7; i++) {
      const p = (S * 0.14 + i / 7) % 1;
      if (spans.some(s => p >= s[0] && p < s[1])) {
        const q = along(path, p);
        bead(q[0], q[1]);
      }
    }
  }
  // a single file of charge crossing the screen
  function file(x0, y0, x1, y1, n, on) {
    for (let i = 0; i < n; i++) {
      const p = (S * 0.35 + i / n) % 1;
      if (p < on) dot(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p);
    }
  }

  // ---------- the phone cut open, seen close from the side ----------
  // glass is rows 38 to 43, the charged layer rows 44 to 52
  function cutPhone() {
    px.outlined(() => {
      px.poly([[6, 38], [18, 27], [119, 27], [119, 38]], "#59627a");
      rr(4, 38, 125, 20, 3, "#3a4152");
    });
    px.poly([[11, 37], [21, 28], [119, 28], [119, 37]], NAVY);
    for (let i = 0; i < 7; i++) {
      const x = 19 + i * 14;
      px.poly([[x, 35], [x + 5, 30], [x + 12, 30], [x + 7, 35]], ICON[i % 6]);
    }
    px.rect(4, 41, 1, 13, "#6c7690");
    px.rect(8, 38, 99, 6, "#cfeef5");
    px.rect(8, 38, 99, 1, "#f2fcff");
    px.rect(8, 43, 99, 1, "#9fd0e0");
    px.rect(8, 44, 99, 9, LAYER);
    px.rect(8, 53, 99, 2, NAVY);
    px.rect(8, 55, 99, 2, "#59627a");
  }
  // a round hollow in the top of the layer
  function bowl(cx, half, depth) {
    const n = R(depth);
    for (let k = 0; k < n; k++) {
      const q = (k + 0.5) / n, w = R(half * Math.sqrt(1 - q * q));
      px.rect(R(cx) - w, 44 + k, 2 * w, 1, BOWL);
    }
  }
  // three rows of charge; move says where the middle of each one has got to
  function layerDots(move) {
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 3; j++)
        dot(move(12 + i * 5, j) - 1, 45 + j * 3);
  }
  // charge bunching up below something that comes near
  function bunch(c, cx, g) {
    const d = cx - c;
    return c + g * d * 0.42 * Math.exp(-(d * d) / 260);
  }
  // charge moving aside to leave the hollow empty; it is only pushed closer together
  function part(c, j, cx, half, depth, reach) {
    const off = 2 + j * 3, d = c - cx, a = Math.abs(d);
    if (depth <= off || a >= reach) return c;
    const h = half * Math.sqrt(1 - (off / depth) * (off / depth)) + 1.5;
    return cx + (d < 0 ? -1 : 1) * (h + a * (reach - h) / reach);
  }
  // the pull between finger and layer: three thin lines
  function pull(cx, y0, y1, fan, p, dashed) {
    const n = Math.max(1, y1 - y0);
    for (let s = -1; s <= 1; s++)
      for (let i = 0; i <= n * p; i++) {
        if (dashed && i % 4 > 1) continue;
        px.set(R(cx + s * (3 + fan * i / n)), y0 + i, HOT);
      }
  }
  // a soft round shadow lying on the screen, the icons darker inside it
  function shadow(cx, rx) {
    for (let y = 31; y <= 36; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const a = (x - cx) / rx, b = (y - 33.5) / 3;
        if (a * a + b * b >= 1) continue;
        const i = ICON.indexOf(px.get(x, y));
        px.set(x, y, i >= 0 ? ICOND[i] : "#14233f");
      }
  }

  // finger and hand from the side; the finger climbs one cell for every two across
  function sideHand(x, y, k, sl) {
    px.outlined(() => {
      limb(x + 41, y - 4, 5, x + 50, y - 10, 6, k);
      limb(x + 42, y - 19, 13, x + 64, y - 30, 13, k);
      limb(x, y, 6, x + 32, y - 16, 7.5, k);
      limb(x + 30, y - 4, 4.8, x + 47, y - 12, 6.5, k);
      cap(x - 3.4, y - 2.8, 1.5, x + 3, y - 6, 1.5, k[3]);
      cap(x + 28, y - 5, 1.1, x + 31, y - 6.5, 1.1, k[3]);
    });
    crease(x + 15, y - 11, x + 17, y - 7, k[0]);
    crease(x + 17, y - 12, x + 19, y - 8, k[0]);
    crease(x + 29, y - 9, x + 45, y - 17, k[4]);
    px.outlined(() => {
      const ax = x + 60, ay = y - 9, bx = x + 44, by = y - 42;
      px.poly([[ax, ay], [bx, by], [bx + 50, by - 25], [ax + 50, ay - 25]], sl[1]);
      px.poly([[ax, ay], [bx, by], [bx + 4, by - 2], [ax + 4, ay - 2]], sl[2]);
    });
  }
  // a thick knitted glove with thumb and ribbed cuff, the end of one finger cut open
  function gloveHand(x, y) {
    const P = ["#5e3480", "#8a4fb0", "#a970cc"], CUFF = "#f3e3c4", RIB = "#cdb48e";
    // s runs along the finger from its tip, u across it (minus is the upper side)
    const at = (s, u) => [x + 0.894 * s + 0.447 * u, y - 0.447 * s + 0.894 * u];
    const tube = (f, s0, u0, r0, s1, u1, r1, c) => {
      const a = at(s0, u0), b = at(s1, u1);
      f(a[0], a[1], r0, b[0], b[1], r1, c);
    };
    const strip = (s0, s1, u0, u1, c) => px.poly([at(s0, u0), at(s1, u0), at(s1, u1), at(s0, u1)], c);
    // the cut wool, thick all round
    px.outlined(() => {
      tube(cap, 0, 0, 9.5, 24, 0, 9.7, P[1]);
      tube(cap, 0, 0, 8.4, 24, 0, 8.6, P[2]);
    });
    for (let a = 105; a <= 255; a += 25) {
      const g = a * Math.PI / 180, q = at(7.5 * Math.cos(g), 7.5 * Math.sin(g));
      px.set(R(q[0]), R(q[1]), P[0]);
    }
    for (let s = 2; s < 18; s += 4)
      [-7.6, 7.6].forEach(u => {
        const q = at(s, u);
        px.set(R(q[0]), R(q[1]), P[0]);
      });
    // the finger inside, with its nail and its joint
    px.outlined(() => {
      tube(limb, 0.6, 0, 4.7, 24, 0, 5.4, SKA);
      tube(cap, -1.8, -2.6, 1.1, 3, -3.2, 1.1, SKA[3]);
    });
    [12, 14].forEach(s => {
      const a = at(s, -1), b = at(s, 3);
      crease(a[0], a[1], b[0], b[1], SKA[0]);
    });
    // the rest of the glove, whole, from a zigzag cut edge
    px.outlined(() => {
      tube(limb, 30, 14, 6, 42, 11, 7, P);
      tube(limb, 34, -1, 13, 50, -1, 13, P);
      px.poly([at(18, -9.7), at(21, -6), at(17.5, -2), at(21, 2), at(17.5, 6), at(20, 9.7), at(35, 9.7), at(35, -9.7)], P[1]);
      strip(21, 34, 6.8, 9.7, P[0]);
      strip(21, 34, -7.4, -6.2, P[2]);
    });
    // knitting
    [[25, -3], [25, 3], [31, -4], [31, 2], [37, -8], [37, -2], [43, -9], [43, -3], [43, 3]].forEach(v => {
      const q = at(v[0], v[1]), a = R(q[0]), b = R(q[1]);
      px.set(a - 1, b, P[2]);
      px.set(a, b + 1, P[2]);
      px.set(a + 1, b, P[2]);
    });
    px.outlined(() => tube(limb, 20, 11, 5, 37, 8, 6.5, P));
    px.outlined(() => {
      strip(47, 66, -15, 15, CUFF);
      for (let u = -13; u < 15; u += 4) strip(47, 66, u, u + 1.4, RIB);
    });
  }
  // a pen-like stylus held between thumb and finger; (x, y) is its soft tip
  function stylus(x, y) {
    px.outlined(() => {
      limb(x - 44, y - 24, 14, x - 25, y - 21, 11, SKB);
      limb(x - 25, y - 27, 5.5, x - 2, y - 20, 4.2, SKB);
    });
    px.outlined(() => {
      limb(x - 34, y - 10, 4.6, x - 9, y - 9, 3.8, SKB);
    });
    px.outlined(() => {
      cap(x, y, 2.6, x - 14, y - 42, 3, "#b9c2cf");
      px.line(R(x - 2), R(y - 4), R(x - 15), R(y - 42), "#eef3f8", 2);
      cap(x, y, 2.6, x - 1, y - 3, 2.8, "#4a4a5c");
    });
    px.outlined(() => {
      limb(x - 36, y - 16, 6.5, x - 6, y - 14.5, 4.4, SKB);
      px.ellipse(x - 5, y - 15.5, 2.2, 1.6, SKB[3]);
    });
  }

  // ==================== scenes ====================
  backdrop();

  if (scene === 0) {
    const e = 1 - px.ease(0, 0.14);
    const x = 32 + 5 * e, y = 39 + 2 * e;
    const seen = px.ease(0.62, 0.76);
    frontPhone(8, 20, "icons");
    const on = px.ease(0.14, 0.35);
    if (on > 0) {
      file(12, 39, 27, 39, 3, on);
      file(32, 28, 32, 34, 1, on);
      file(32, 59, 32, 45, 3, on);
    }
    if (seen > 0.05) ring(32.5, 39.5, 5 + 4 * seen, RING, 1);
    frontHand(x, y, SKA, CORAL);
    frontFlow(x, y, [[0, px.ease(0.2, 0.55)]]);
  }

  else if (scene === 1) {
    const ob = (u, v, y) => [8 + u * 70 + (1 - v) * 20, y + v * 13];
    const pts = (y, iu, iv) => {
      const ru = 0.05, rv = 0.2, out = [];
      const cs = [[1 - iu - ru, 1 - iv - rv, 0], [iu + ru, 1 - iv - rv, 90],
        [iu + ru, iv + rv, 180], [1 - iu - ru, iv + rv, 270]];
      cs.forEach(c => {
        for (let a = 0; a <= 90; a += 22.5) {
          const g = (c[2] + a) * Math.PI / 180;
          out.push(ob(c[0] + Math.cos(g) * ru, c[1] + Math.sin(g) * rv, y));
        }
      });
      return out;
    };
    const slab = (y, th, top, side) => px.outlined(() => {
      for (let k = th; k >= 1; k--) px.poly(pts(y + k, 0, 0), side);
      px.poly(pts(y, 0, 0), top);
    });
    const rim = (y, c) => {
      const p = pts(y, 0.02, 0.09);
      for (let i = 0; i < p.length; i++) {
        const q = p[(i + 1) % p.length];
        crease(p[i][0], p[i][1], q[0], q[1], c);
      }
    };
    const g = px.ease(0, 0.2), l = px.ease(0.1, 0.32);
    const gy = R(39 - 36 * g), ly = R(39 - 18 * l);
    // sheets go down first and the phone over them, so while they lift you see through them
    slab(gy, 2, "#a9d6de", "#cfeef5");
    slab(ly, 1, LAYER, "#5b8fd0");
    slab(39, 5, "#59627a", "#3a4152");
    px.poly(pts(39, 0.03, 0.1), NAVY);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 6; i++) {
        const u = 0.15 + i * 0.135, v = 0.2 + j * 0.34;
        px.poly([ob(u, v, 39), ob(u + 0.09, v, 39), ob(u + 0.09, v + 0.24, 39), ob(u, v + 0.24, 39)], ICON[(i + j * 2) % 4]);
      }
    const cam = ob(0.085, 0.5, 39);
    px.rect(R(cam[0]) - 1, R(cam[1]), 3, 2, K);
    if (l > 0.02 && l < 0.95) rim(ly, "#5b8fd0");
    // a grid of wires, a charge at every crossing, and the phone reading one wire after another for as long as it is on
    const sweep = px.ease(0.3, 0.58) * 1.1, wire = (u, v, u2, v2, c) => { const [ax, ay] = ob(u, v, ly), [bx, by] = ob(u2, v2, ly); crease(R(ax), R(ay), R(bx), R(by), c); };
    if (l > 0.6) {
      const read = t > 0.6 ? Math.floor(S * 4) % 10 : -1;
      for (let i = 0; i < 10; i++) wire(0.065 + i * 0.094, 0.1, 0.065 + i * 0.094, 0.93, i === read ? RING : "#4a7fc0");
      for (let j = 0; j < 4; j++) { const [x, y] = ob(0.04, (2 + j * 3) / 13, ly); px.rect(R(x), R(y), 64, 1, "#7fb0e0"); }
    }
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 10; i++) {
        const u = 0.065 + i * 0.094, v = (2 + j * 3) / 13;
        if (u < sweep) dot(8 + u * 70 + (1 - v) * 20, ly + 2 + j * 3);
      }
    if (g > 0.02) rim(gy, "#cfeef5");
    const sh = 0.03 * Math.sin(S * 0.8);
    px.poly([ob(0.2 + sh, 0.17, gy), ob(0.29 + sh, 0.17, gy), ob(0.29 + sh, 0.8, gy), ob(0.2 + sh, 0.8, gy)], "#f2fcff");
    px.poly([ob(0.34 + sh, 0.17, gy), ob(0.37 + sh, 0.17, gy), ob(0.37 + sh, 0.8, gy), ob(0.34 + sh, 0.8, gy)], "#f2fcff");
  }

  else if (scene === 2) {
    // the finger comes near and hovers; the charge below bunches up towards it
    const a = px.ease(0, 0.36), b = px.ease(0.72, 0.85), g = px.ease(0.3, 0.8);
    const x = 60 - 11 * a - b, y = 10 + 13 * a + 3 * b;
    cutPhone();
    shadow(x + 1.5, 6 + 2 * a + b);
    layerDots(c => bunch(c, 49.5, g));
    const p = px.ease(0.48, 0.78);
    if (p > 0.03) pull(R(x + 1), R(y + 8), 45, 4, p, true);
    sideHand(x, y, SKA, CORAL);
  }

  else if (scene === 3) {
    // touching: the pull goes through the glass, the layer dips, charge moves inside the finger
    const a = 1 - px.ease(0, 0.13), dip = 7 * px.ease(0.18, 0.84);
    const g = 1 - px.ease(0.13, 0.4);
    const x = 48, y = 31 - 5 * a;
    cutPhone();
    if (a > 0.05) shadow(x + 1.5, 9);
    if (dip > 0.5) bowl(49.5, 15, dip);
    layerDots((c, j) => part(bunch(c, 49.5, g), j, 49.5, 15, dip, 42));
    if (a > 0.05) pull(49, R(y + 8), 45, 4, 1, true);
    else pull(49, 38, 46, 4, 1, false);
    sideHand(x, y, SKA, CORAL);
    const reach = px.ease(0.13, 0.56);
    for (let i = 0; i < 8; i++) {
      const p = (S * 0.11 + i / 8) % 1;
      if (p >= reach) continue;
      const q = along([[48, 32], [x + 31, y - 16], [x + 49, y - 25]], p);
      bead(q[0], q[1]);
    }
  }

  else if (scene === 4) {
    const sx = 29, sy = 30, WIRE = "#7fb0e0";
    const e = 1 - px.ease(0, 0.1), dr = 8.5 * px.ease(0.05, 0.16);
    frontPhone(8, 4, "plain");
    px.rect(11, 13, 44, 48, LAYER);
    if (dr > 0.5) px.ellipse(sx, sy, dr, dr, BOWL);
    for (let i = 0; i < 6; i++) px.rect(15 + i * 7, 13, 1, 48, WIRE);
    for (let j = 0; j < 7; j++) px.rect(11, 16 + j * 7, 44, 1, WIRE);
    // the wires are read one after another
    const c = px.ease(0.06, 0.28), r = px.ease(0.22, 0.44);
    if (c > 0.01 && c < 0.99) px.rect(15 + 7 * Math.floor(c * 5.99), 13, 1, 48, RING);
    if (r > 0.01 && r < 0.99) px.rect(11, 16 + 7 * Math.floor(r * 6.99), 44, 1, RING);
    // the charge on every crossing, but for those in the dip
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 6; i++) {
        const cx = 15 + i * 7, cy = 16 + j * 7;
        if (Math.sqrt((cx - sx) * (cx - sx) + (cy - sy) * (cy - sy)) < dr) continue;
        px.rect(cx - 1, cy, 3, 1, Y);
        px.rect(cx, cy - 1, 1, 3, Y);
      }
    // the two wires that felt it cross under the fingertip, and the ring closes in
    if (t > 0.28) px.rect(sx - 1, 13, 3, 48, HOT);
    if (t > 0.42) {
      px.rect(11, sy - 1, 44, 3, HOT);
      ring(sx, sy, 9 + 6 * (1 - px.ease(0.42, 0.6)), RING, 0.95);
    }
    frontHand(sx + 8 * e, sy + 4 * e, SKA, CORAL);
  }

  else if (scene === 5) {
    const come = px.ease(0.5, 0.67), on = px.ease(0.67, 0.84), dip = 4 * on;
    // the glove presses, lifts, presses again: the charge below never stirs
    const lift = 4 * (1 - px.ease(0, 0.12)) + 3 * Math.sin(Math.PI * px.ease(0.2, 0.44));
    cutPhone();
    if (dip > 0.5) bowl(29.5, 8, dip);
    layerDots((c, j) => part(c, j, 29.5, 8, dip, 22));
    if (on > 0.05) pull(29, 38, 45, 2, on, false);
    gloveHand(55, 27.5 - lift);
    if (come > 0.01) {
      stylus(29 - 44 * (1 - come), 34 - 14 * (1 - come));
      for (let i = 0; i < 4; i++) {
        const p = (S * 0.13 + i / 4) % 1;
        if (p < on) {
          const q = along([[28, 32], [23, 19], [2, 17]], p);
          bead(q[0], q[1]);
        }
      }
    }
  }

  else {
    // three taps in a slanting trail, the finger on the last
    const A = [45, 17], B = [33, 27], C = [21, 38];
    const s = 1 - px.ease(0, 0.09), e1 = px.ease(0.22, 0.34), e2 = px.ease(0.44, 0.58);
    // between taps the hand swings a little out of the way
    const lift = 4 * (Math.sin(Math.PI * e1) + Math.sin(Math.PI * e2));
    const x = A[0] + (B[0] - A[0]) * e1 + (C[0] - B[0]) * e2 + 10 * s + lift;
    const y = A[1] + (B[1] - A[1]) * e1 + (C[1] - B[1]) * e2 + 5 * s + lift;
    frontPhone(8, 4, "dock");
    if (t > 0.09) mark(A[0], A[1]);
    if (t > 0.34) mark(B[0], B[1]);
    if (t > 0.58) ring(C[0], C[1], 6 + 2 * px.ease(0.58, 0.7), RING, 0.95);
    frontHand(x, y, SKC, GREEN);
    frontFlow(x, y, [
      [px.ease(0.22, 0.34), px.ease(0.09, 0.22)],
      [px.ease(0.44, 0.56), px.ease(0.34, 0.44)],
      [0, px.ease(0.58, 0.8)]
    ]);
  }
}
