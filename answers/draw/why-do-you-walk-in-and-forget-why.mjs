// "Why do you walk in and forget why?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do you walk in and forget why?', title = 'WHY FORGET?';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'One idea is that a doorway tells your brain one event is ending. The errand belonged back there, not in this new room.',
  'Your brain sorts life into little places and stories. When the place changes, it quietly closes the last story first.',
  'Your short-term memory can only hold a few things. So a cup of tea, a noise, or a new room can push your errand out.',
  'If the doorway idea is right, a new room is like turning a page in a book. The old page closes, and what was written there fades fast.',
  'So people often walk back to where they had the thought. It feels as if that should work, but when it was tested, going back didn\'t help much at all.',
  'Most people do it now and then. Saying your errand aloud can help. If you keep having trouble with your memory, talk to your doctor.'
];
export const seconds = [7.9, 8.2, 7.5, 7.5, 9.9, 8.8];

export function draw(scene, t, px) {
  const K = "#1a1a24", WH = "#ffffff", R = Math.round, sec = px.seconds || 0;
  const E = (a, b) => px.ease(a, b), mixn = (a, b, q) => a + (b - a) * q;
  // skin: shade, base, light, crease, blush
  const PA0 = "#d39a72", PA = "#f2c7a2", PA2 = "#ffe3c6", PC = "#8e5a42", PB = "#e8a184";
  const SKIN = [PA0, PA, PA2];
  const H0 = "#7a2f20", H1 = "#a8482c", H2 = "#d07a4e";
  const V0 = "#573b86", V1 = "#7d5bb5", V2 = "#a98bd8", PURPLE = [V0, V1, V2];
  const FR = "#3d4a66", TONGUE = "#c4504e";
  const Y1 = "#ecca84", Y2 = "#dfb86c", Y3 = "#c79c54";
  const B0 = "#3a587c", B1 = "#476a92", B2 = "#6288ae";
  const W0 = "#7d5228", W1 = "#b9824c", W2 = "#dcae78";
  const F0 = "#6e4829", F1 = "#8a5f3a";
  const GL = "#6f8fb0", RN = "#d6ecff", GR = "#aab5c2", ST0 = "#7c8896", ST2 = "#e8edf2";
  const GO0 = "#a97a1f", GO = "#e6b23a", GO2 = "#ffe08a";
  const RED0 = "#a82c2f", RED = "#d8433e", RED2 = "#ef7a68";
  const PAP = "#f8f4e8", PAP1 = "#d9d2be", PAP2 = "#b3a88e";

  // ---------- tools ----------
  function disc(cx, cy, rx, ry, c) {
    for (let j = -ry; j <= ry; j++) {
      const q = 1 - Math.pow(j / (ry + 0.5), 2);
      const w = Math.max(0, R((rx + 0.5) * Math.sqrt(q) - 0.5));
      px.rect(cx - w, cy + j, 2 * w + 1, 1, c);
    }
  }
  function ring(cx, cy, r, c) {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++)
        if (Math.abs(Math.sqrt(i * i + j * j) - r) < 0.45) px.set(cx + i, cy + j, c);
  }
  function cap(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1],
      [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  }
  // a rounded limb: shade below, base, light along the upper left side
  function limb(x0, y0, r0, x1, y1, r1, k) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.7, y0 - 0.6, r0 - 0.8, x1 - 0.7, y1 - 0.6, r1 - 0.8, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (ux + uy > 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55),
      R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  }
  function ln(x0, y0, x1, y1, c, w) { px.line(R(x0), R(y0), R(x1), R(y1), c, w || 1); }

  // ---------- the two rooms ----------
  function yellow(x0, y0, w, h) {
    px.rect(x0, y0, w, h, Y1);
    for (let x = 2; x < 107; x += 8)
      if (x >= x0 && x + 2 <= x0 + w) px.rect(x, y0, 2, h, Y2);
  }
  function blue(x0, y0, w, h, top) {
    px.rect(x0, y0, w, h, B1);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 12; i++) {
        const x = 4 + i * 10 + (j % 2) * 5, y = 3 + j * 9;
        if (x > x0 && x < x0 + w - 1 && y >= Math.max(y0, top || 0) && y + 2 < y0 + h) {
          px.set(x, y, B2); px.set(x - 1, y + 1, B2); px.set(x + 1, y + 1, B2); px.set(x, y + 2, B2);
        }
      }
  }
  function around(f, ox0, oy, ox1, top) {
    f(0, 0, 107, oy, top);
    f(0, oy, ox0, 61 - oy, top);
    f(ox1, oy, 107 - ox1, 61 - oy, top);
  }
  function rainWindow(x, y, w, h) {
    px.outlined(() => {
      px.rect(x, y, w, h, WH);
      px.rect(x - 2, y + h - 1, w + 4, 3, WH);
    });
    px.rect(x + w - 1, y, 1, h - 1, GR);
    px.rect(x - 2, y + h + 1, w + 4, 1, GR);
    px.rect(x + 2, y + 2, w - 4, h - 5, GL);
    const n = Math.floor((w - 4) / 1.6);
    for (let i = 0; i < n; i++) {
      const f = (sec * 0.8 + ((i * 37) % 10) / 10) % 1;
      px.rect(x + 2 + ((i * 5) % (w - 4)), y + 2 + Math.floor(f * (h - 7)), 1, 2, RN);
    }
    px.rect(x + R(w / 2) - 1, y + 2, 1, h - 5, WH);
    px.rect(x + 2, y + R(h / 2) - 1, w - 4, 1, WH);
  }
  function lamp(x, y) {
    px.poly([[x - 8, y + 10], [x + 8, y + 10], [x + 22, 62], [x - 22, 62]], B2);
    px.outlined(() => px.rect(x - 1, y + 10, 2, 60, GO0));
    px.outlined(() => {
      px.poly([[x - 5, y], [x + 5, y], [x + 8, y + 10], [x - 8, y + 10]], GO);
      px.poly([[x - 5, y], [x - 2, y], [x - 3.5, y + 10], [x - 8, y + 10]], GO2);
      px.poly([[x + 3, y], [x + 5, y], [x + 8, y + 10], [x + 5, y + 10]], GO0);
    });
  }
  function frame(ox0, oy, ox1, w, th, yb) {
    const all = ox1 - ox0 + 2 * w, h = yb - oy;
    px.outlined(() => {
      px.rect(ox0 - w, oy - th, all, th, W1);
      px.rect(ox0 - w, oy, w, h, W1);
      px.rect(ox1, oy, w, h, W1);
    });
    px.rect(ox0 - w, oy - th, all, 1, W2);
    px.rect(ox0 - w, oy - th, 1, h + th, W2);
    px.rect(ox1, oy, 1, h, W2);
    px.rect(ox0 - 1, oy, 1, h, W0);
    px.rect(ox1 + w - 1, oy - th + 1, 1, h + th - 1, W0);
    px.rect(ox0, oy - 1, ox1 - ox0, 1, W0);
    ln(ox0 - w, oy - th, ox0 - 1, oy - 1, W0);
    ln(ox1 + w - 1, oy - th, ox1, oy - 1, W0);
  }
  // the door itself, standing open into the room beyond
  function leaf(ox0, oy, w) {
    px.outlined(() => px.poly([[ox0 - 2, oy - 2], [ox0 + w, oy + 4], [ox0 + w, 70], [ox0 - 2, 70]], W1));
    px.poly([[ox0 + 1, oy + 6], [ox0 + w - 3, oy + 8], [ox0 + w - 3, oy + 18], [ox0 + 1, oy + 18]], W0);
    px.rect(ox0 + 1, oy + 27, w - 3, 40, W0);
    px.rect(ox0 + w - 1, oy + 5, 1, 60, W2);
    px.outlined(() => px.rect(ox0 + w - 3, oy + 21, 2, 2, GO));
  }

  // ---------- the errand ----------
  function umb(x, y, k, a, sx) {
    const an = a || 0, ca = Math.cos(an), sa = Math.sin(an), wx = sx === undefined ? 1 : sx;
    const P = (u, v) => [x + u * k * ca - v * k * sa, y + u * k * sa + v * k * ca];
    const Q = l => l.map(p => P(p[0] * wx, p[1]));
    const wd = Math.max(1, R(1.1 * k));
    const shaft = [[0, -3], [0, 8.4], [0.9, 9.8], [2.4, 9.9], [3.4, 8.6], [3.4, 7.8]].map(p => P(p[0], p[1]));
    px.outlined(() => {
      for (let i = 1; i < shaft.length; i++)
        ln(shaft[i - 1][0], shaft[i - 1][1], shaft[i][0], shaft[i][1], W0, wd);
    });
    if (wd > 1) { const p = P(0, 0), q = P(0, 8); ln(p[0], p[1], q[0], q[1], W2); }
    const arc = [];
    for (let i = 0; i <= 12; i++) {
      const g = Math.PI - Math.PI * i / 12;
      arc.push([9 * Math.cos(g), -8 * Math.sin(g)]);
    }
    px.outlined(() => {
      const p = P(0, -8), q = P(0, -9.8);
      ln(p[0], p[1], q[0], q[1], RED0, k > 1.3 ? 2 : 1);
      px.poly(Q(arc.concat([[6.3, -1.7], [3.6, 0], [0, -1.9], [-3.6, 0], [-6.3, -1.7]])), RED);
      px.poly(Q([[3.6, 0], [3.3, -4.5], [2.3, -7.7]].concat(arc.slice(8), [[6.3, -1.7]])), RED0);
      px.poly(Q([[-7.2, -3], [-5.6, -5.4], [-3.4, -6.7], [-4.3, -4.6], [-5.2, -2.6]]), RED2);
    });
    if (k >= 0.7) {
      const r = Q([[-1.6, -7.4], [-3.3, -4.5], [-3.6, -0.8]]);
      ln(r[0][0], r[0][1], r[1][0], r[1][1], RED0);
      ln(r[1][0], r[1][1], r[2][0], r[2][1], RED0);
    }
  }
  function furled(x, y) {
    px.outlined(() => {
      ln(x, y + 1, x, y - 7, W0, 2);
      ln(x, y - 7, x + 1, y - 9, W0, 2);
      ln(x + 1, y - 9, x + 3, y - 9, W0, 2);
      ln(x + 4, y - 8, x + 4, y - 6, W0, 1);
    });
    px.outlined(() => {
      px.poly([[x - 4, y], [x + 4, y], [x + 3, y + 8], [x + 1, y + 18], [x - 1, y + 18], [x - 3, y + 8]], RED);
      px.poly([[x + 1, y], [x + 4, y], [x + 3, y + 8], [x + 1, y + 18]], RED0);
      px.poly([[x - 4, y], [x - 2, y], [x - 2, y + 9], [x - 3, y + 8]], RED2);
    });
  }
  // a puffy thought, rx and ry its half width and half height
  function cloud(x, y, rx, ry) {
    const puffs = [[0, 0, 0.82, 0.8], [-0.55, -0.35, 0.44, 0.52], [0.08, -0.48, 0.5, 0.52], [0.6, -0.18, 0.4, 0.55],
      [-0.66, 0.25, 0.34, 0.45], [-0.2, 0.46, 0.48, 0.5], [0.46, 0.44, 0.45, 0.46]];
    px.outlined(() => {
      for (const p of puffs) px.ellipse(x + p[0] * rx, y + p[1] * ry, p[2] * rx, p[3] * ry, WH);
    });
    px.ellipse(x + 0.5 * rx, y + 0.62 * ry, 0.32 * rx, 0.17 * ry, RN);
    px.ellipse(x + 0.74 * rx, y + 0.2 * ry, 0.15 * rx, 0.2 * ry, RN);
  }
  function ask(x, y) {
    px.rect(x - 2, y - 5, 4, 2, RED); px.rect(x - 3, y - 4, 2, 2, RED);
    px.rect(x + 1, y - 4, 2, 3, RED); px.rect(x - 1, y - 1, 2, 3, RED);
    px.rect(x - 1, y + 3, 2, 2, RED);
  }

  // ---------- the boy: head and shoulders, (x, y) the middle of the face ----------
  function person(x, y, k, o) {
    const T = o.turn || 0, A = o.tip || 0, q = Math.abs(T), sg = T >= 0 ? 1 : -1;
    const ca = Math.cos(A), sa = Math.sin(A), s = 2.5 * T, f = 2.5 * T;
    const P = (u, v) => [x + (u * ca - (v - 14) * sa) * k, y + (14 + u * sa + (v - 14) * ca) * k];
    const S = (l, c) => px.poly(l.map(p => P(p[0], p[1])), c);
    const B = (l, c) => px.poly(l.map(p => [x + p[0] * k, y + p[1] * k]), c);
    const el = (u, v, a, b, c) => { const p = P(u, v); px.ellipse(p[0], p[1], a * k, b * k, c); };
    // neck and jumper
    px.outlined(() => {
      B([[-5, 10], [5.5, 10], [6.5, 22], [-6.5, 22]], PA0);
      B([[-7, 18.5], [7, 18.5], [17, 22], [23, 27], [26, 48], [-26, 48], [-23, 27], [-17, 22]], V1);
      B([[-17, 22.5], [-8, 19.5], [-12, 23], [-19, 28], [-21, 36], [-24, 36], [-23, 27.5]], V2);
      B([[16, 22], [23, 27], [26, 48], [15, 48], [17, 32], [12, 25]], V0);
      B([[-5, 17], [5, 17], [4, 20.5], [0, 22], [-4, 20.5]], PA0);
      B([[-7.5, 17.5], [-4.6, 20.4], [0, 22], [4.6, 20.4], [7.5, 17.5], [8.8, 20], [5, 23.8], [0, 25.2], [-5, 23.8], [-8.8, 20]], V2);
    });
    ln(x - 15 * k, y + 32 * k, x - 17 * k, y + 46 * k, V0);
    // head, ears and hair, one outline round them all
    const nearU = -sg * (14.8 - 6 * q);
    px.outlined(() => {
      if (q <= 0.3) el(sg * 14.8, 2, 2.8, 4, sg > 0 ? PA0 : PA);
      S([[-14.5, -6], [-14.5, 3], [-13, 9], [-8.5 + s, 14.5], [-3 + s, 17], [3 + s, 17], [8.5 + s, 14.5],
        [13 + s * 0.3, 9], [14.5, 3], [14.5, -6], [10, -14], [-10, -14]], PA);
      S([[14.5, -6], [14.5, 3], [13 + s * 0.3, 9], [8.5 + s, 14.5], [3 + s, 17], [-2 + s, 17], [4 + s, 14.7],
        [8.8 + s, 9.8], [11.8, 3], [12, -6]], PA0);
      S([[-11.5 + f, -9], [12 + f, -9], [12 + f, -4.8], [9 + f, -8.5], [4 + f, -6.4], [1 + f, -9.4],
        [-4 + f, -6.4], [-7 + f, -9.4], [-11.5 + f, -5]], PA0);
      if (q > 0.25)
        S([[-16 * sg, -5], [nearU, -5], [nearU, 5], [-12.5 * sg, 9], [-15 * sg, 6]], sg > 0 ? H1 : H0);
      S([[-15.5, 1], [-16.5, -6], [-15, -13], [-10, -18.5], [-4, -20.5], [0, -22.5], [2, -20.8], [7, -20.5],
        [13, -16.5], [16.3, -9.5], [15.5, 1], [13.6, -1], [Math.min(13.6, 12.6 + f), -6], [9 + f, -10], [4 + f, -8],
        [1 + f, -11], [-4 + f, -8], [-7 + f, -11], [Math.max(-13, -11.5 + f), -6.5], [-13.4, -1]], H1);
      S([[7, -20], [13, -16.5], [16.3, -9.5], [15.5, 1], [13.6, -1], [Math.min(13.6, 12.6 + f), -6],
        [11, -9.5], [12, -12], [8, -17]], H0);
      S([[-13.5, -9], [-11, -14.5], [-5.5, -17.6], [0.5, -18], [-1, -15.8], [-6, -14.6], [-10, -11.6], [-11.8, -8.5]], H2);
      el(nearU, 2, 2.8, 4, sg > 0 ? PA : PA0);
    });
    el(nearU + 0.3 * sg, 2.4, 1.1, 2, PB);
    for (const m of [[4, -8.4, 6.5, -14], [-4, -8.4, -2, -13]]) {
      const a = P(m[0] + f, m[1]), b = P(m[2] + f, m[3]);
      ln(a[0], a[1], b[0], b[1], H0);
    }
    // cheeks
    el(-8.2 + 2.6 * T, 9, 2.4, 1.3, PB);
    el(8 + 2.6 * T, 9, 2, 1.2, PB);
    el(-9 + 2.6 * T, 7.4, 1.6, 0.9, PA2);
    // eyes behind round glasses, kept level unless the head is truly tipped
    const r = Math.max(3, R(4.6 * k)), look = o.look || [0, 0];
    const blink = (sec % 3.1) > 1.5 && (sec % 3.1) < 1.65;
    const eyes = [-1, 1].map(e => {
      const eu = e * 6.3 * (1 - 0.12 * q) + 3.4 * T, c = P(eu, 1);
      return [R(c[0]), R(c[1]), eu, e];
    });
    if (Math.abs(eyes[0][1] - eyes[1][1]) <= 1) eyes[0][1] = eyes[1][1] = R(P(3.4 * T, 1)[1]);
    for (const g of eyes) {
      const cx = g[0], cy = g[1], eu = g[2], e = g[3];
      const ry = r - 1 - (r > 3 && !o.wide ? 1 : 0);
      if (blink) px.rect(cx - r + 2, cy + 1, 2 * r - 3, 1, PC);
      else {
        disc(cx, cy, r - 1, ry, WH);
        const p = r >= 5 ? 3 : 2, ph = p + (r >= 4 ? 1 : 0);
        const ex = R(cx + look[0] * (r - 2.2) - (p - 1) / 2), ey = R(cy + look[1] * (r - 2.8) - (ph - 1) / 2);
        px.rect(ex, ey, p, ph, K);
        if (ph > 2) px.set(ex, ey, WH);
        if (r > 3 && !o.wide) px.rect(cx - r + 3, cy - ry - 1, 2 * r - 5, 1, PC);
      }
      ring(cx, cy, r, FR);
      const br = o.brow || [0, 0], inn = P(eu - e * 2.5, -6 + br[0]), out = P(eu + e * 3.4, -5.8 + br[1]);
      ln(inn[0], inn[1], out[0], out[1], H0, k > 0.78 ? 2 : 1);
    }
    const gap = eyes[1][0] - eyes[0][0] - 2 * r - 1;
    if (gap > 0) px.rect(eyes[0][0] + r + 1, R((eyes[0][1] + eyes[1][1]) / 2) - 1, gap, 1, FR);
    const ne = eyes[sg > 0 ? 0 : 1], ear = P(nearU + sg * 2.4, 0.6);
    if (sg * (ne[0] - sg * (r + 1) - ear[0]) > 0) ln(ne[0] - sg * (r + 1), ne[1], ear[0], ear[1], FR);
    // nose
    const n = P(3.9 * T, 6.2), nx = R(n[0]), ny = R(n[1]);
    if (k >= 0.75) {
      px.rect(nx - 1, ny - 2, 2, 3, PA2);
      px.rect(nx + 1, ny - 1, 1, 2, PA0);
      px.rect(nx - 1, ny + 1, 3, 1, PC);
    } else {
      px.set(nx, ny - 1, PA2);
      px.rect(nx, ny, 2, 1, PC);
    }
    // mouth
    const m = P(3.2 * T, 12), mx = R(m[0]), my = R(m[1]), w = Math.max(2, R(3.4 * k));
    let mo = o.mouth || "smile";
    if (mo === "talk") mo = Math.floor(sec * 4) % 2 ? "oh" : "smile";
    if (mo === "smile" || mo === "sad" || mo === "flat") {
      px.rect(mx - w + 1, my, 2 * w - 1, 1, K);
      const d = mo === "smile" ? -1 : 1;
      if (mo !== "flat") { px.set(mx - w, my + d, K); px.set(mx + w, my + d, K); }
      if (k > 0.7) px.rect(mx - 1, my + 2, 3, 1, PA0);
    } else if (mo === "oh") {
      const a = Math.max(1, R(1.7 * k)), b = Math.max(1, R(2 * k));
      disc(mx, my, a, b, K);
      px.rect(mx - a + 1, my + b - 1, 2 * a - 1, 1, TONGUE);
    } else {
      px.rect(mx - w - 1, my - 2, 2 * w + 3, 1, K);
      px.rect(mx - w - 1, my - 1, 2 * w + 3, 1, K);
      px.rect(mx - w, my - 1, 2 * w + 1, 1, WH);
      px.rect(mx - w, my, 2 * w + 1, 1, K);
      px.rect(mx - w + 1, my, 2 * w - 1, 1, WH);
      px.rect(mx - w + 1, my + 1, 2 * w - 1, 1, K);
      px.rect(mx - w + 2, my + 1, 2 * w - 3, 1, TONGUE);
      px.rect(mx - w + 2, my + 2, 2 * w - 3, 1, K);
    }
  }

  // ---------- hands ----------
  // a fist closed round an upright stick: thumb across the top, three fingers below it
  const FIST = [
    "...lllbb....",
    "..lllbbbbs..",
    ".lbbbbbbbbs.",
    ".bdddddbbbbs",
    "lllbbbbdbbbs",
    "lbbbbbsdbbbs",
    "dddddddbbbbs",
    "lllbbbbdbbbs",
    "lbbbbbsdbbbs",
    "dddddddbbbs.",
    ".llbbbdbbbs.",
    ".sbbbsdbbs..",
    "..ssssssss.."];
  const GRIP = [
    "..bbbbbbbbb..",
    ".llbbllbllbb.",
    ".lbdlbbdlbdbs",
    ".lbdlbbdlbdbs",
    ".lbdlbbdlbdbs",
    ".lbdlbbdlbdss",
    ".bsdbbsdbsds.",
    "..s..ss..s..."];
  // an open palm held up, thumb on the right
  const PALM = [
    "........lbb.........",
    "....lbb.lbs.lbb.....",
    "....lbs.lbs.lbs.....",
    "lbb.lbs.lbs.lbs.....",
    "lbs.lbs.lbs.lbs.....",
    "lbs.lbs.lbs.lbs.....",
    "lbs.lbs.lbs.lbs..lbb",
    "lbs.lbs.lbs.lbs.lbbs",
    "lbbdlbbdlbbdlbs.lbbs",
    "lbbbbbbbbbbbbbbdlbs.",
    "lbhhbbbbbbbbbbbbbbs.",
    "lbhhbbbbbbbddbbbbs..",
    ".lbbbbbbbddbbbbbbs..",
    ".lbbbdddbbbhhbbbs...",
    ".sbbbbbbbbbhhbbs....",
    "..sbbbbbbbbbbbs.....",
    "...sbbbbbbbbbs......",
    "....lbbbbbbbs.......",
    "....lbbbbbbbs.......",
    "....lbbbbbbbs......."];
  function sleeve(x0, y0, r0, x1, y1, r1) {
    px.outlined(() => limb(x0, y0, r0, x1, y1, r1, PURPLE));
    const a = mixn(x1, x0, 0.35), b = mixn(y1, y0, 0.35);
    ln(a - 1, b, a + r1 * 0.7, b + 1.5, V0);
  }
  // a card held up: fingertips round its far edge, the palm below, the thumb in front
  function heldCard(cx, cy) {
    px.outlined(() => {
      for (let i = 0; i < 3; i++) limb(cx - 5, cy + i * 4, 1.6, cx - 9.5, cy + i * 4, 1.5, SKIN);
    });
    px.outlined(() => limb(cx, cy + 19, 4, cx + 1, cy + 11, 5.6, SKIN));
    sleeve(cx - 1, 80, 7, cx, cy + 25, 5.6);
    px.outlined(() => px.rect(cx - 8, cy - 10, 17, 21, PAP));
    px.rect(cx + 8, cy - 10, 1, 21, PAP1);
    px.rect(cx - 8, cy + 10, 17, 1, PAP1);
    umb(cx, cy - 1, 0.75);
    px.outlined(() => limb(cx + 5, cy + 14, 2.8, cx + 7, cy + 7, 2, SKIN));
    px.rect(cx + 6, cy + 5, 2, 2, PA2);
  }

  // =====================================================================
  if (scene === 0) {
    const go = E(0.06, 0.58), after = E(0.54, 0.64), walk = go > 0 && go < 1;
    const x = mixn(39, 88, go), y = mixn(46, 38, go) + (walk ? Math.sin(sec * 9) * 0.8 : 0), k = mixn(0.6, 0.8, go);
    const ox0 = 6, oy = 24, ox1 = 50;
    // the old room, seen through the doorway
    yellow(ox0, oy, ox1 - ox0, 37);
    px.rect(ox0, oy, ox1 - ox0, 2, Y3);
    px.rect(ox0, 51, ox1 - ox0, 2, W2);
    px.rect(ox0, 53, ox1 - ox0, 8, F1);
    px.rect(ox0, 53, ox1 - ox0, 1, F0);
    px.rect(ox0, 57, ox1 - ox0, 1, F0);
    leaf(ox0, oy, 6);
    // the thought goes with him as far as the frame, is squeezed against it, and stays
    const bump = E(0.22, 0.28) - E(0.3, 0.38);
    const bx = R(22 + 14 * E(0.08, 0.28) - 6 * E(0.32, 0.46));
    const by = R(36.5 + (after > 0 ? Math.sin(sec * 1.6) * 0.6 : 0));
    cloud(bx, by, 14 - 2 * bump, 11);
    umb(bx, by, 0.86);
    // the new room
    around(blue, ox0, oy, ox1, 21);
    px.poly([[107, 26], [107, 61], [56, 61]], B2);
    px.poly([[56, 24], [60, 28], [60, 61], [56, 61]], B0);
    frame(ox0, oy, ox1, 5, 4, 70);
    if (after > 0.9) {
      px.outlined(() => px.ellipse(71.5, 37.5, 1.6, 1.6, WH));
      cloud(65.5, 27.5, 8.4, 7.4);
      ask(65, 28);
    }
    person(x, y, k, {
      turn: mixn(0.45, -0.35, after), tip: -0.05 * after,
      look: after > 0.5 ? [-0.6 + 0.3 * Math.sin(sec * 1.6), -1] : [1, 0],
      brow: after > 0.5 ? [-1.8, -0.4] : [0, 0], wide: after > 0.5, mouth: after > 0.5 ? "oh" : "smile"
    });
    px.rect(0, 0, 107, 18, B1);
    return;
  }

  // =====================================================================
  if (scene === 1) {
    const PI0 = "#c46f82", PI = "#ef9fae", PI2 = "#ffd0d8";
    const S0 = "#a3552f", S1 = "#c9764a", S2 = "#dc8d5e";
    const go = E(0.04, 0.42), shut = E(0.5, 0.76), walk = go > 0 && go < 1;
    // the old room, its floor running out under the door frame
    yellow(5, 9, 42, 38);
    px.rect(5, 45, 42, 2, W2);
    px.rect(5, 47, 42, 9, F1);
    px.rect(5, 50, 42, 1, F0);
    px.rect(5, 53, 42, 1, F0);
    rainWindow(35, 16, 11, 16);
    cloud(20, 26, 13, 10.5);
    umb(20, 26, 0.82);
    // the shutter
    const yb = R(mixn(14, 55, shut));
    px.rect(5, 9, 42, yb - 9, S1);
    for (let v = yb - 9; v > 8; v -= 5) {
      px.rect(5, v, 42, 1, S0);
      px.rect(5, v + 1, 42, 1, S2);
    }
    px.rect(5, yb - 4, 42, 4, S0);
    px.rect(5, yb - 3, 42, 1, S2);
    px.rect(5, yb - 5, 42, 1, K);
    px.rect(5, yb, 42, 1, K);
    // the new room
    blue(47, 0, 60, 51);
    blue(0, 0, 47, 9);
    px.rect(0, 9, 5, 47, B1);
    px.rect(47, 51, 60, 5, W1);
    px.rect(47, 51, 60, 1, W2);
    px.rect(0, 56, 107, 5, F1);
    px.rect(0, 56, 107, 1, K);
    px.rect(0, 59, 107, 1, F0);
    frame(5, 9, 47, 4, 2, 56);
    // the box the shutter rolls out of
    px.outlined(() => px.rect(0, 1, 52, 8, W1));
    px.rect(0, 1, 52, 2, W2);
    px.rect(0, 7, 52, 2, W0);

    const bx = 81, by = R(16 + 1.4 * shut);
    const lobes = [[-15, 1, 9, 9], [-9, -5, 10, 8], [0, -7, 11, 8], [9, -5, 10, 8], [15, 1, 8, 8], [3, 3, 16, 8], [-8, 5, 10, 6]];
    for (const l of lobes) px.ellipse(bx + l[0] + 3, by + l[1] + 4, l[2], l[3], B0);
    // its arm comes from behind its side, bends at a real elbow, and ends in a glove
    const PINK = [PI0, PI, PI2], hx = 36, hy = yb - 2, wx = hx + 5, sx = bx - 16, sy = by + 5;
    const vx = wx - sx, vy = hy - sy, d = Math.sqrt(vx * vx + vy * vy);
    const h = Math.sqrt(Math.max(6, 20.5 * 20.5 - d * d / 4));
    const ex = (sx + wx) / 2 + vy / d * h, ey = (sy + hy) / 2 - vx / d * h;
    px.outlined(() => {
      limb(sx, sy, 3.8, ex, ey, 3.3, PINK);
      limb(ex, ey, 3.3, wx, hy, 2.6, PINK);
    });
    const ul = Math.sqrt((ex - wx) * (ex - wx) + (ey - hy) * (ey - hy)) || 1, ux = (ex - wx) / ul, uy = (ey - hy) / ul;
    px.outlined(() => {
      cap(wx + ux * 2, hy + uy * 2, 3, wx + ux * 4, hy + uy * 4, 3.5, GR);
      cap(wx + ux * 2 - 0.7, hy + uy * 2 - 0.6, 2.3, wx + ux * 4 - 0.7, hy + uy * 4 - 0.6, 2.8, WH);
    });
    px.outlined(() => px.sprite(GRIP, hx - 7, hy - 4, { b: WH, l: WH, s: GR, d: ST0 }));
    // the brain
    px.outlined(() => {
      px.poly([[bx + 2, by + 8], [bx + 9, by + 8], [bx + 8, by + 14], [bx + 4, by + 14]], PI);
      px.rect(bx + 7, by + 9, 1, 5, PI0);
    });
    px.outlined(() => px.ellipse(bx + 14, by + 9, 8, 5, PI0));
    for (let i = 0; i < 3; i++) px.rect(bx + 10 + i, by + 9 + i * 2, 9 - i * 2, 1, PI);
    px.outlined(() => {
      for (const l of lobes) px.ellipse(bx + l[0], by + l[1], l[2], l[3], PI0);
      for (const l of lobes) px.ellipse(bx + l[0] - 0.8, by + l[1] - 1.1, l[2] - 1, l[3] - 1, PI);
    });
    px.ellipse(bx - 13, by - 8, 3.4, 1.6, PI2);
    px.ellipse(bx - 1, by - 12, 4, 1.4, PI2);
    const folds = [
      [[-22, -1], [-19, -4], [-17, -3], [-15, -6]],
      [[-21, 5], [-18, 3], [-16, 5]],
      [[-10, -11], [-8, -7], [-4, -9], [-2, -6]],
      [[2, -14], [2, -10], [5, -8], [5, -4], [8, -1], [6, 3], [8, 6]],
      [[9, -11], [10, -8], [14, -9]],
      [[11, -4], [14, -2], [17, -4], [20, -1]],
      [[11, 2], [14, 4], [18, 3]]];
    for (const pass of [[1, PI2], [0, PI0]])
      for (const l of folds)
        for (let i = 1; i < l.length; i++)
          ln(bx + l[i - 1][0], by + l[i - 1][1] + pass[0], bx + l[i][0], by + l[i][1] + pass[0], pass[1]);
    const pulling = shut > 0 && shut < 1;
    for (const e of [-10, -1]) {
      disc(bx + e, by + 1, 4, 4, K);
      disc(bx + e, by + 1, 3, 3, WH);
      const lx = shut > 0 ? -1 : R(mixn(-1, 0, go)), ly = shut > 0 ? 1 : R(go);
      px.rect(bx + e - 1 + lx, by + ly, 3, 3, K);
      px.set(bx + e - 1 + lx, by + ly, WH);
    }
    if (pulling) { ln(bx - 14, by - 5, bx - 8, by - 3, K); ln(bx - 3, by - 3, bx + 3, by - 5, K); }
    px.rect(bx - 8, by + 8, 5, 1, K);
    if (!pulling) { px.set(bx - 9, by + 7, K); px.set(bx - 3, by + 7, K); }
    // the boy, out of one room and into the next
    person(mixn(21, 80, go), mixn(50, 46, go) + (walk ? Math.sin(sec * 9) * 0.8 : 0), 0.6, {
      turn: go < 1 ? 0.45 : 0.3, look: [1, 0], mouth: "smile"
    });
    if (shut >= 1) px.label("closed", 24, 28);
    return;
  }

  // =====================================================================
  if (scene === 2) {
    const G0 = "#2f6a3a", G1 = "#4c9a50", G2 = "#8acb7c", BAND = "#2f7fc4";
    const a = E(0.06, 0.18), b = E(0.24, 0.34), c = E(0.48, 0.61);
    const fall = Math.max(0, Math.min(1, (t - 0.59) / 0.2)), hurt = c > 0.7;
    blue(0, 0, 107, 61);
    px.poly([[0, 0], [34, 0], [96, 61], [40, 61], [0, 22]], B2);
    const load = 0.35 + 0.2 * a + 0.2 * b + 0.25 * c;
    const top = x => 21 + 5 * load * Math.pow((x - 54) / 38, 2);
    for (let x = 21; x < 97; x++) px.rect(x, R(top(Math.min(92, x - 4))) + 5, 1, 4, B0);
    px.ellipse(59, 47, 14, 15, B0);
    person(54, 43.5, 0.85, {
      turn: hurt ? -0.4 : 0.15, tip: hurt ? -0.04 : 0,
      look: hurt ? [-1, fall > 0.5 ? 0.6 : -0.6] : [0.3 * a + 0.4 * b - 0.4, -1],
      brow: hurt ? [-1.8, -0.6] : [-0.6, 0], wide: hurt, mouth: hurt ? "oh" : "flat"
    });
    // the shelf, bending under its load
    px.outlined(() => {
      for (let x = 16; x <= 92; x++) {
        const y = R(top(x));
        px.rect(x, y, 1, 4, W1);
        px.rect(x, y, 1, 1, W2);
        px.rect(x, y + 3, 1, 1, W0);
      }
    });
    for (const x of [22, 38, 64, 80]) px.rect(x, R(top(x)) + 2, 6, 1, W0);
    const seat = x => R(top(Math.max(16, Math.min(92, x))));

    const mug = (x, y) => {
      px.outlined(() => px.ellipse(x + 8, y - 7, 4, 4, PAP1));
      px.ellipse(x + 8, y - 7, 2.2, 2.2, K);
      px.ellipse(x + 8, y - 7, 1.2, 1.2, B1);
      px.outlined(() => {
        px.poly([[x - 8, y - 13], [x + 7, y - 13], [x + 7, y - 3], [x + 5, y - 1], [x - 6, y - 1], [x - 8, y - 3]], PAP);
        px.ellipse(x - 0.5, y - 13, 7.5, 2, PAP);
      });
      px.rect(x + 4, y - 11, 3, 8, PAP1);
      px.rect(x - 7, y - 7, 14, 3, BAND);
      px.rect(x - 6, y - 10, 2, 8, WH);
      px.ellipse(x - 0.5, y - 13, 5.5, 1.2, W0);
      for (const u of [-4, 0, 4])
        for (let i = 0; i < 4; i++)
          px.set(x + u + R(Math.sin(i * 1.1 - sec * 2.4) * 0.9), y - 17 - i, RN);
    };
    const bell = (x, y, sw) => {
      px.outlined(() => px.ellipse(x - sw, y - 2, 2.4, 1.6, GO0));
      px.outlined(() => {
        px.rect(x - 2 + sw, y - 19, 4, 7, W0);
        px.rect(x - 2 + sw, y - 19, 1, 6, W2);
      });
      px.outlined(() => {
        px.poly([[x - 4 + sw, y - 13], [x + 4 + sw, y - 13], [x + 6, y - 6], [x + 9, y - 3], [x - 9, y - 3], [x - 6, y - 6]], GO);
        px.poly([[x + 2 + sw, y - 13], [x + 4 + sw, y - 13], [x + 6, y - 6], [x + 9, y - 3], [x + 4, y - 3], [x + 3, y - 7]], GO0);
        px.poly([[x - 3 + sw, y - 12], [x - 1 + sw, y - 12], [x - 3, y - 5], [x - 6, y - 4], [x - 5, y - 6]], GO2);
      });
    };
    // a new room: a little door standing open, its warm light and its mat, doing the shoving
    const door = (x, y) => {
      px.outlined(() => px.rect(x - 9, y - 21, 18, 21, W0));
      px.rect(x - 7, y - 19, 14, 19, GO2);
      px.rect(x - 7, y - 5, 14, 5, GO);
      px.rect(x - 3, y - 15, 5, 5, WH);
      px.rect(x - 2, y - 14, 3, 3, BAND);
      // the door itself, swung towards us
      px.outlined(() => px.poly([[x + 2, y - 19], [x + 8, y - 21], [x + 8, y], [x + 2, y - 2]], G1));
      px.poly([[x + 2, y - 19], [x + 3, y - 19], [x + 3, y - 2], [x + 2, y - 2]], G2);
      px.rect(x + 7, y - 20, 1, 19, G0);
      px.rect(x + 4, y - 10, 1, 2, GO2);
    };
    const S = 23;
    const x1 = R(54 - S * c + 62 * (1 - a)), x2 = R(78 - S * c + 42 * (1 - b)), x3 = R(79 + 42 * (1 - c));
    if (a > 0) mug(x1, seat(x1));
    if (b > 0) {
      const ringing = b > 0.8 && c < 0.4;
      bell(x2, seat(x2), ringing ? R(Math.sin(sec * 9)) : 0);
      if (ringing) for (const v of [-15, -10, -5]) ln(x2 + 12, seat(x2) + v, x2 + 15, seat(x2) + v + (v + 10) / 5, WH);
    }
    if (c > 0) door(x3, seat(x3));
    // the errand, over the edge and down towards us
    const sx = 31 - 21 * c, ux = sx + 7 * fall, uy = mixn(seat(sx + 2) - 10, 44, fall * fall);
    if (fall > 0.3) {
      px.rect(R(ux - 14), R(uy - 11), 1, 6, WH);
      px.rect(R(ux - 11), R(uy - 17), 1, 7, WH);
      px.rect(R(ux - 7), R(uy - 22), 1, 6, WH);
    }
    umb(ux, uy, 0.88 + 0.42 * fall, -0.14 * c - 0.28 * fall);
    px.label(c > 0.95 ? "full!" : "short memory", 87, 39);
    return;
  }

  // =====================================================================
  if (scene === 3) {
    const T0 = "#5c3f2d", T1 = "#6f4d38", C0 = "#6d2a30", C1 = "#963f44", INK = "#8a93a8";
    const f = E(0.26, 0.58), fade = E(0.6, 0.84);
    // the table and the cover
    px.rect(0, 0, 107, 61, T1);
    for (const v of [2, 20, 39, 58]) px.rect(0, v, 107, 1, T0);
    px.rect(4, 58, 103, 3, T0);
    px.outlined(() => px.rect(1, 5, 104, 53, C1));
    px.rect(1, 56, 104, 2, C0);
    px.rect(103, 5, 2, 53, C0);
    const off = d => (d < 9 ? R((9 - d) * (9 - d) / 81 * 2) : 0);
    const tone = d => (d < 2 ? PAP2 : d < 5 ? PAP1 : PAP);
    const page = side => {
      for (let d = 0; d < 48; d++)
        px.rect(side > 0 ? 54 + d : 52 - d, 4 + off(d), 1, 51, tone(d));
    };
    px.outlined(() => {
      px.rect(5, 53, 97, 4, PAP1);
      page(-1); page(1);
      px.rect(53, 7, 1, 50, PAP2);
    });
    px.rect(5, 55, 97, 1, PAP2);
    // left: the rainy window and its words
    rainWindow(16, 9, 24, 19);
    for (let i = 0; i < 5; i++) px.rect(10, 35 + i * 4, i === 4 ? 20 : 34, 1, PAP2);
    // right: the errand
    px.outlined(() => yellow(63, 9, 35, 36));
    px.rect(63, 40, 35, 5, Y2);
    umb(80, 27, 1.5);
    px.rect(63, 48, 35, 1, INK);
    px.rect(63, 51, 22, 1, INK);

    let ex = 101.5, lift = 0;
    if (f > 0) {
      // keep what is on the leaf, then lay the next page open below it
      const cells = [];
      for (let d = 0; d < 48; d++) {
        const col = [];
        for (let v = 0; v < 51; v++) col.push(px.get(54 + d, 4 + off(d) + v));
        cells.push(col);
      }
      page(1);
      px.outlined(() => px.rect(63, 9, 35, 36, B1));
      px.poly([[87, 22], [95, 22], [98, 37], [84, 37]], B2);
      px.rect(63, 37, 35, 2, W2);
      px.rect(63, 39, 35, 6, F1);
      px.rect(63, 42, 35, 1, F0);
      px.poly([[67, 40], [82, 40], [86, 43], [71, 43]], F0);
      px.outlined(() => px.rect(65, 11, 19, 28, W2));
      px.outlined(() => px.rect(67, 13, 15, 26, W1));
      px.rect(81, 13, 1, 26, W0);
      for (const p of [[69, 15, 5, 9], [75, 15, 5, 9], [69, 28, 5, 9], [75, 28, 5, 9]]) {
        px.rect(p[0], p[1], p[2], p[3], W0);
        px.rect(p[0] + 1, p[1] + 1, p[2] - 1, p[3] - 1, W1);
        px.rect(p[0] + 1, p[1] + p[3] - 1, p[2] - 1, 1, W2);
      }
      px.outlined(() => px.rect(79, 25, 2, 2, GO));
      px.outlined(() => px.rect(91, 22, 1, 18, W0));
      px.outlined(() => {
        px.poly([[89, 15], [93, 15], [95, 22], [87, 22]], GO);
        px.rect(89, 16, 1, 6, GO2);
      });
      px.rect(63, 48, 35, 1, PAP2);
      px.rect(63, 51, 26, 1, PAP2);

      const mix = (p, q, m) => "#" + [1, 3, 5].map(i =>
        R(parseInt(p.slice(i, i + 2), 16) * (1 - m) + parseInt(q.slice(i, i + 2), 16) * m).toString(16).padStart(2, "0")).join("");
      const m = R((0.35 + 0.47 * fade) * 20) / 20;
      const g1 = mix("#6b4a4a", PAP, m), g2 = mix(RED, PAP, m), g3 = mix(Y1, PAP, m), g4 = mix(RED0, PAP, m);
      const ghost = c => (c === PAP || c === PAP1 || c === PAP2 ? null
        : c === K || c === W0 || c === INK ? g1 : c === RED || c === RED2 ? g2 : c === RED0 ? g4 : g3);
      const bend = 1.5 * Math.sin(Math.PI * f);
      px.outlined(() => {
        let xx = 0, zz = 0;
        for (let d = 0; d < 48; d++) {
          const th = Math.PI * f + bend * (d / 47 - 0.5), co = Math.cos(th);
          xx += co; zz += Math.sin(th);
          const X = Math.floor(53.5 + xx), top = 4 + off(d) - R(Math.max(0, zz) * 0.1);
          const steep = Math.abs(co), base = d < 5 ? tone(d) : steep > 0.6 ? PAP : steep > 0.25 ? PAP1 : PAP2;
          for (let v = 0; v < 51; v++) {
            const c = cells[d][v];
            if (co > 0) px.set(X, top + v, c === PAP ? base : c);
            else px.set(X, top + v, ghost(c) || base);
          }
        }
        ex = 53.5 + xx; lift = Math.max(0, zz) * 0.1;
      });
    }
    // his own hand, that turns it: at the corner from the start, gone when the page is down
    const away = E(0.62, 0.78);
    if (away < 1) {
      const come = E(0.04, 0.22), hx = ex + mixn(-5, 5, f), hy = mixn(46, 37, come) - lift + 40 * away;
      const cx = hx + 4, cy = hy + 14, DK = SKIN;
      const base = [[-5, -4], [-1.4, -5.6], [2.4, -5.2], [6, -3]], tip = [[-3, -3], [1.4, -5.4], [5.8, -4], [10, 0.5]];
      px.outlined(() => {
        limb(cx + 3, cy + 12, 6, cx + 0.5, cy, 6.8, DK);
        for (let i = 3; i >= 0; i--)
          limb(cx + base[i][0], cy + base[i][1], 2.6, hx + tip[i][0], hy + tip[i][1], 2.1, DK);
        limb(cx - 4, cy + 3, 3, cx - 10, cy - 3, 2.3, DK);
        px.ellipse(cx, cy + 0.5, 5.2, 5, PA);
        px.ellipse(cx - 2, cy - 1, 2.6, 1.6, PA2);
      });
      for (let i = 0; i < 3; i++)
        ln(cx + (base[i][0] + base[i + 1][0]) / 2, cy + (base[i][1] + base[i + 1][1]) / 2,
          hx + (tip[i][0] + tip[i + 1][0]) / 2, hy + (tip[i][1] + tip[i + 1][1]) / 2 + 1, PC);
      for (let i = 0; i < 4; i++) {
        px.rect(R(hx + tip[i][0]) - 1, R(hy + tip[i][1]) - 1, 2, 2, PB);
        px.rect(R(cx + base[i][0]) - 1, R(cy + base[i][1]) + 1, 2, 1, PA2);
      }
      px.rect(R(cx - 10) - 1, R(cy - 3) - 1, 2, 2, PB);
      px.outlined(() => {
        limb(cx + 4, cy + 17, 8, cx + 9, cy + 34, 10, PURPLE);
        px.poly([[cx - 5, cy + 9], [cx + 10, cy + 7], [cx + 11, cy + 11], [cx - 4, cy + 13]], V2);
      });
    }
    return;
  }

  // =====================================================================
  if (scene === 4) {
    const go = E(0.02, 0.37), walk = go > 0 && go < 1, seek = E(0.42, 0.5), lost = E(0.63, 0.73);
    const ox0 = 68, oy = 9, ox1 = 101;
    blue(ox0, oy, ox1 - ox0, 52);
    px.rect(ox0, oy, ox1 - ox0, 2, B0);
    lamp(87, 16);
    around(yellow, ox0, oy, ox1);
    // light from the window, and the shadow under its sill
    px.rect(5, 34, 31, 2, Y3);
    px.rect(107 - 45, 9, 1, 52, Y3);
    rainWindow(5, 4, 26, 27);
    frame(ox0, oy, ox1, 5, 4, 70);
    const x = mixn(84, 39, go), y = mixn(45, 42, go) + (walk ? Math.sin(sec * 9) * 0.8 : 0), k = mixn(0.68, 0.85, go);
    if (seek > 0.5) {
      px.outlined(() => px.ellipse(43, 20.5, 1.4, 1.4, WH));
      cloud(48, 10.5, 10.5, 8);
      if (t > 0.56) ask(48, 11);
    }
    person(x, y, k, {
      turn: mixn(-0.5, 0.2, seek), tip: 0.04 * lost,
      look: seek > 0.5 ? [0.4 + 0.4 * Math.sin(sec * 1.7), -1] : [-1, 0],
      brow: lost > 0.3 ? [-2, 0.8] : seek > 0.5 ? [-0.8, -0.8] : [0, 0],
      wide: seek > 0.5, mouth: lost > 0.3 ? "sad" : seek > 0.5 ? "flat" : "smile"
    });
    if (lost > 0) {
      const hy = R(31 + 34 * (1 - lost) + Math.sin(sec * 1.7) * 0.5);
      px.outlined(() => px.sprite(PALM, 1, hy, { l: PA2, b: PA, s: PA0, d: PC, h: PA2 }));
      sleeve(6, 84, 7.5, 9, hy + 24, 5.8);
      px.outlined(() => px.sprite(PALM, 58, hy, { l: PA0, b: PA, s: PA2, d: PC, h: PA2 }, true));
      sleeve(72, 84, 7.5, 69, hy + 24, 5.8);
    }
    return;
  }

  // =====================================================================
  const go = E(0.06, 0.5), walk = go > 0 && go < 1, reach = E(0.53, 0.63);
  const up = E(0.64, 0.7), swing = E(0.7, 0.78), open = E(0.76, 0.84);
  const ox0 = 8, oy = 9, ox1 = 45;
  yellow(ox0, oy, ox1 - ox0, 52);
  px.rect(ox0, oy, ox1 - ox0, 2, Y3);
  leaf(ox0, oy, 7);
  around(blue, ox0, oy, ox1);
  px.poly([[56, 0], [78, 0], [107, 40], [107, 61], [88, 61], [56, 18]], B2);
  px.rect(51, 9, 3, 52, B0);
  frame(ox0, oy, ox1, 5, 4, 70);
  // the umbrella stand, the umbrella waiting in it
  px.poly([[93, 46], [107, 46], [107, 61], [95, 61]], B0);
  const hx = reach < 1 ? mixn(84, 97, reach) : mixn(mixn(97, 95, up), 86, swing);
  const hy = reach < 1 ? mixn(74, 33, reach) : mixn(mixn(33, 23, up), 31.5, swing);
  const shutUp = swing <= 0;
  if (shutUp) furled(up > 0 ? R(hx) : 97, up > 0 ? R(hy + 2) : 35);
  px.outlined(() => {
    px.poly([[89, 45], [105, 45], [103, 66], [91, 66]], GR);
    px.poly([[100, 45], [105, 45], [103, 66], [99, 66]], ST0);
    px.poly([[91, 47], [93, 47], [94, 66], [92, 66]], ST2);
  });
  px.rect(89, 47, 16, 1, ST0);
  px.rect(89, 45, 11, 1, ST2);

  const x = mixn(34, 52, go), y = mixn(45, 42, go) + (walk ? Math.sin(sec * 9) * 0.8 : 0), k = mixn(0.7, 0.85, go);
  const happy = swing > 0.5;
  if (reach <= 0) {
    // what he is saying, all the way; its tail comes to his mouth from outside his face
    const bx = R(x + 27), by = 26;
    px.outlined(() => {
      px.ellipse(bx, by, 12, 11, WH);
      px.poly([[bx - 9, by + 5], [x + 14.5 * k + 1, y + 9 * k], [bx - 2, by + 9]], WH);
    });
    px.ellipse(bx + 4, by + 8.4, 4, 1, RN);
    umb(bx, by, 0.86);
  }
  person(x, y, k, {
    turn: 0.35, tip: 0, look: happy ? [0.9, -1] : [1, 0],
    brow: happy ? [-1, -1] : [0, 0], mouth: happy ? "grin" : reach > 0 ? "smile" : "talk"
  });
  heldCard(R(x - 28 * k), R(mixn(40, 36, go)));
  if (reach > 0) {
    // up it comes, over it swings, and it opens above him
    const wx = 74 + (hx - 74) * 0.72;
    px.outlined(() => limb(wx, hy + 15, 3.8, hx, hy + 5, 3.5, SKIN));
    sleeve(73, 76, 7.5, wx - 0.5, hy + 18, 5.2);
    if (!shutUp) {
      const a = Math.PI * (1 - swing), uk = 1 + 0.45 * swing + 0.45 * open, g = 5.5 * uk;
      umb(hx + g * Math.sin(a), hy - g * Math.cos(a), uk, a, 0.3 + 0.7 * open);
    }
    px.outlined(() => px.sprite(FIST, R(hx - 6), R(hy - 6), { b: PA, l: PA2, s: PA0, d: PC }));
  }
  if (t > 0.05 && t < 0.52) px.label("say it", 88, 8);
  if (t > 0.62) px.label("a note", 29, 18);
}
