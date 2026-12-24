// "How does a phone charge with no wire?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a phone charge with no wire?', title = 'WIRELESS CHARGING';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Your phone charges without a wire. Magnetic fields carry energy from the pad through the air into it.',
  'Inside the pad is a flat coil of wire. Power switching back and forth makes its magnetic field keep changing.',
  'A phone made for this has a coil too. Each time the field changes, it pushes electricity round that coil, one way and then the other.',
  'That electricity arrives as alternating current, back and forth. Inside the phone it\'s changed to the steady kind your battery can store.',
  'So the coils need to line up fairly closely. Move the phone too far, and the field weakens, so charging slows or stops.',
  'That\'s why a wireless pad works through a thin case, but is usually slower than a cable. Some of the power is lost on the way, as heat.'
];
export const seconds = [6.5, 6.4, 8.9, 7.7, 7.4, 9];

export function draw(scene, t, px) {
  const K = "#1a1a24", S = px.seconds || 0, PI = Math.PI, R = Math.round;
  const E = (a, b) => px.ease(a, b);
  const md = (a, b) => ((a % b) + b) % b;
  const WALL = "#2f3f68", WALL2 = "#2a385e";
  const WOOD = "#7d5236", WL = "#96694a", WD = "#6a442c";
  const PD = "#39405a", PM = "#566079", PF = "#646f8a", PL = "#97a3ba", IN = "#2d3348";
  const FR = "#97a2b6", FL = "#d3dbe8", FD = "#626c82", SCR = "#1d2a4d", SCL = "#2b3c6a";
  const CO = "#d9823f", COL = "#ffb873", COD = "#9c5426";
  const F1 = "#c9a4ff", F2 = "#efe2ff", GLOW = "#4b3f7a";
  const GOLD = "#ffc93e", GL = "#ffe99a";
  const OK = "#2fa866", OKL = "#74d99a", NO = "#e0443f", NOL = "#ff8a7c";
  const WH = "#f6f4ee", WHD = "#c4c8d2";
  const ORG = "#f0842f", ORL = "#ffb066", ORD = "#b85c1c";

  // ---------- grounds ----------
  function room(y) {
    px.rect(0, 0, 107, 61, WALL);
    px.rect(0, y - 9, 107, 9, WALL2);
    px.rect(0, y, 107, 61 - y, WOOD);
    px.rect(0, y, 107, 1, WL);
    for (let v = y + 7; v < 61; v += 9) px.rect(0, v, 107, 1, WD);
  }
  function woodTop(x, w) {
    px.rect(x, 0, w, 61, WOOD);
    for (let v = 13; v < 61; v += 15) px.rect(x, v, w, 1, WD);
  }

  // ---------- small helpers ----------
  function rr(x, y, w, h, r, c) {
    for (let i = 0; i < r; i++) {
      const q = r - i - 0.5, ins = R(r - Math.sqrt(r * r - q * q));
      px.rect(x + ins, y + i, w - 2 * ins, 1, c);
      px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c);
    }
    px.rect(x, y + r, w, h - 2 * r, c);
  }
  function bead(x, y) {
    x = R(x); y = R(y);
    px.rect(x, y - 1, 2, 4, K);
    px.rect(x - 1, y, 4, 2, K);
    px.rect(x, y, 2, 2, GOLD);
    px.set(x, y, GL);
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
        const k = Math.max(0, Math.min(1, d / (len[i] || 1)));
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
      }
      d -= len[i];
    }
    return pts[0];
  }
  function cable(pts) {
    px.outlined(() => {
      for (let i = 1; i < pts.length; i++)
        px.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], WHD, 2);
    });
  }
  function cableBeads(pts, n, speed) {
    for (let i = 0; i < n; i++) {
      const c = along(pts, md(S * speed + i / n, 1));
      bead(c[0], c[1]);
    }
  }
  function arrow(x0, x1, y, both) {
    const s = x1 > x0 ? 1 : -1;
    px.outlined(() => {
      px.rect(Math.min(x0, x1) + (both ? 3 : s > 0 ? 0 : 3), y - 1, Math.abs(x1 - x0) - (both ? 6 : 3), 3, GOLD);
      px.poly([[x1, y + 0.5], [x1 - 5 * s, y - 3.5], [x1 - 5 * s, y + 4.5]], GOLD);
      if (both) px.poly([[x0, y + 0.5], [x0 + 5 * s, y - 3.5], [x0 + 5 * s, y + 4.5]], GOLD);
    });
  }
  // an arrow lying along the front of a coil; f says which way and how strongly
  function arcArrow(cx, cy, rx, ry, f) {
    const n = Math.abs(f), s = f > 0 ? 1 : -1;
    if (n < 0.2) return;
    const h = 0.2 + 0.36 * n;
    px.outlined(() => {
      for (let q = -h; q <= h; q += 0.03) {
        const a = PI / 2 + s * q;
        px.rect(R(cx + rx * Math.cos(a)), R(cy + ry * Math.sin(a)), 2, 3, GOLD);
      }
      const a = PI / 2 + s * h, u = R(cx + rx * Math.cos(a)), v = R(cy + ry * Math.sin(a));
      px.poly([[u - 6 * s, v + 0.5], [u + s, v - 3.5], [u + s, v + 5]], GOLD);
    });
  }

  // ---------- the coil: one flat copper wire wound inwards ----------
  // the big one, shaded all round its thickness
  function coil(cx, cy, r, q, n, p) {
    for (let y = Math.floor(cy - r * q) - 1; y <= cy + r * q + 1; y++)
      for (let x = Math.floor(cx - r) - 1; x <= cx + r + 1; x++) {
        const dx = x - cx, dy = (y - cy) / q, d = Math.sqrt(dx * dx + dy * dy);
        if (d > r) continue;
        let a = Math.atan2(dy, dx);
        if (a < 0) a += 2 * PI;
        const v = (r - d) / p - a / (2 * PI);
        if (v < 0) continue;
        const m = Math.floor(v), f = v - m;
        if (m >= n || f > 0.64) continue;
        const face = -(0.6 * Math.cos(a) + 0.8 * Math.sin(a));
        const lit = -(f / 0.32 - 1) * face;
        px.set(x, y, lit > 0.33 ? COL : lit < -0.4 ? COD : CO);
      }
  }
  function coilBeads(cx, cy, r, q, turns, p, m, swing) {
    for (let i = 0; i < m; i++) {
      const A = Math.max(0, (i + 0.5) / m * 2 * PI * turns + swing);
      const d = r - p * A / (2 * PI) - p * 0.32;
      bead(cx + d * Math.cos(A) - 0.5, cy + d * q * Math.sin(A) - 0.5);
    }
  }
  // the small or slanting one: a round wire two cells thick, lit along its upper left
  function wire(cx, cy, r, q, n, p) {
    const m = R(2 * PI * n * r * 1.6);
    const pass = (size, c) => {
      for (let i = 0; i <= m; i++) {
        const A = 2 * PI * n * i / m, d = r - p * A / (2 * PI);
        px.rect(R(cx + d * Math.cos(A) - 1), R(cy + d * q * Math.sin(A) - 1), size, size, c);
      }
    };
    pass(2, CO);
    pass(1, COL);
  }
  function wireBeads(cx, cy, r, q, p, m, swing) {
    for (let i = 0; i < m; i++) {
      const A = Math.max(0, (i + 0.5) / m * 2 * PI + swing), d = r - p * A / (2 * PI);
      bead(cx + d * Math.cos(A) - 1, cy + d * q * Math.sin(A) - 1);
    }
  }

  // ---------- the pad ----------
  function padShadow(cx, cy, rx, ry, th) { px.ellipse(cx + 3, cy + th + 2, rx + 1, ry, WD); }
  function padSide(cx, cy, rx, ry, th, hx, hy) {
    px.outlined(() => {
      for (let i = th; i >= 0; i--) px.ellipse(cx, cy + i, rx, ry, PD);
    });
    px.ellipse(cx, cy, rx, ry, PL);
    px.ellipse(cx + 0.8, cy + 0.6, rx - 1.2, ry - 0.9, PM);
    if (hx) {
      px.ellipse(cx, cy, hx, hy, K);
      px.ellipse(cx, cy + 0.5, hx - 1, hy - 1, IN);
    } else px.ellipse(cx, cy, rx - 5, ry - 5 * ry / rx - 0.5, PF);
  }
  function padTop(cx, cy, r, open) {
    px.ellipse(cx + 2, cy + 2, r + 1, r + 1, WD);
    px.outlined(() => px.ellipse(cx, cy, r, r, PM));
    px.ellipse(cx, cy, r, r, PL);
    px.ellipse(cx + 0.8, cy + 0.8, r - 1.2, r - 1.2, PM);
    px.ellipse(cx, cy, r - 3, r - 3, PF);
    if (open) {
      px.ellipse(cx, cy, 11, 11, K);
      px.ellipse(cx, cy, 10, 10, GLOW);
      wire(cx, cy, 8.5, 1, 2, 4);
    }
  }
  // rings of field spreading over the pad, seen from above; they stay on the pad
  function rings(cx, cy, r0, span, ymin) {
    for (let j = 0; j < 2; j++) {
      const r = r0 + md(S * 2 + j * span / 2, span);
      for (let i = 0; i < 240; i++) {
        if (Math.floor(i / 10) % 2) continue;
        const a = i * PI / 120, x = R(cx + r * Math.cos(a)), y = R(cy + r * Math.sin(a));
        if (y >= ymin) px.set(x, y, i % 10 < 3 ? F2 : F1);
      }
    }
  }

  // ---------- the wall socket, with a plug pushed in ----------
  function socket(x, y, w, h) {
    const ph = h > 13 ? 8 : 7, py = y + h - ph - 1;
    px.outlined(() => rr(x, y, w, h, 2, WH));
    px.rect(x + 2, y + h - 1, w - 4, 1, WHD);
    px.rect(x + w - 1, y + 2, 1, h - 4, WHD);
    px.rect(x + w - 6, y + 1, 4, 3, WHD);
    px.rect(x + w - 5, y + 1, 2, 1, NO);
    px.outlined(() => rr(x + 3, py, 11, ph, 2, PM));
    px.rect(x + 5, py, 7, 1, PL);
    px.rect(x + 3, py + 2, 1, ph - 4, PL);
    px.rect(x + 6, py + 3, 5, 2, PD);
  }

  // ---------- the phone ----------
  // lying down, seen aslant: P(u, v) is a place on its face
  function slab(bx, by, W, H, sh, th) {
    const P = (u, v) => [bx + u - v * sh, by + v];
    const face = (dy, c) => px.poly([[3, 0], [W - 3, 0], [W, 2], [W, H - 2], [W - 3, H], [3, H], [0, H - 2], [0, 2]]
      .map(p => { const q = P(p[0], p[1]); return [q[0], q[1] + dy]; }), c);
    px.outlined(() => {
      for (let i = th; i > 0; i--) face(i, i === th ? FD : FR);
      face(0, FR);
    });
    const a = P(3, 0), b = P(W - 4, 0), c = P(1, 3), d = P(1, H - 3);
    px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), FL, 1);
    px.line(R(c[0]), R(c[1]), R(d[0]), R(d[1]), FL, 1);
    px.poly([P(4, 2), P(W - 4, 2), P(W - 4, H - 2), P(4, H - 2)], SCR);
    return P;
  }
  function quad(P, u, v, w, h, c) {
    px.poly([P(u, v), P(u + w, v), P(u + w, v + h), P(u, v + h)], c);
  }
  // seen from straight above
  function phoneTop(x, y, w, h, button, cam) {
    px.outlined(() => {
      if (button) px.rect(x + w - 1, y + 9, 2, 6, FD);
      rr(x, y, w, h, 4, FR);
    });
    px.rect(x + 4, y, w - 8, 1, FL);
    px.rect(x, y + 4, 1, h - 8, FL);
    px.rect(x + w - 1, y + 4, 1, h - 8, FD);
    rr(x + 2, y + 2, w - 4, h - 4, 3, SCR);
    px.poly([[x + 2, y + h - 12], [x + w - 10, y + h - 3], [x + 5, y + h - 3], [x + 2, y + h - 6]], SCL);
    if (cam) px.rect(x + R(w / 2) - 1, y + 3, 2, 2, K);
  }
  function batteryUp(x, y, w, h, f) {
    px.outlined(() => {
      px.rect(x, y, w, h, WH);
      px.rect(x + R(w / 2) - 3, y - 3, 6, 3, WH);
    });
    px.rect(x + w - 1, y, 1, h, WHD);
    px.rect(x + 2, y + 2, w - 4, h - 4, SCL);
    const v = Math.max(1, R((h - 4) * f)), top = y + h - 2 - v;
    px.rect(x + 2, top, w - 4, v, OK);
    px.rect(x + 2, top, 2, v, OKL);
    px.rect(x + 2, top, w - 4, 1, OKL);
  }
  function batteryFlat(x, y, f, bad) {
    px.outlined(() => {
      px.rect(x, y, 15, 8, WH);
      px.rect(x + 15, y + 2, 2, 4, WH);
    });
    px.rect(x + 1, y + 1, 13, 6, SCL);
    const v = Math.max(1, R(13 * f));
    px.rect(x + 1, y + 1, v, 6, bad ? NO : OK);
    px.rect(x + 1, y + 1, v, 2, bad ? NOL : OKL);
  }

  // =================================================================
  if (scene === 0) {
    room(33);
    socket(87, 19, 17, 13);
    padShadow(44, 45, 38, 12, 2);
    cable([[95, 31], [95, 40], [92, 45], [85, 48], [74, 48]]);
    padSide(44, 45, 38, 12, 2, 0, 0);
    // shadow of the phone on the pad
    px.poly([[30, 40], [74, 40], [71, 53], [19, 53]], PD);
    // the field, rising out of the pad and round through the phone
    const g = E(0.12, 0.42), off = Math.floor(S * 7);
    for (let k = 0; k < 3; k++)
      for (const u of [-1, 1])
        for (let y = 55; y >= 19; y--) {
          const q = (55 - y) / 36;
          if (q > g || g <= 0) continue;
          const m = md(y + off + k * 3, 8);
          if (m > 5) continue;
          px.rect(R(43 + u * (6 + k * 7 + (11 + 3 * k) * Math.sin(PI * q))), y, 2, 1, m === 0 ? F2 : F1);
        }
    const P = slab(24, 28, 54, 19, 0.55, 3);
    px.poly([P(4, 2), P(11, 2), P(5, 17), P(4, 17)], SCL);
    const cam = P(47, 9);
    px.rect(R(cam[0]), R(cam[1]), 2, 2, K);
    px.outlined(() => {
      quad(P, 13, 4, 26, 11, WH);
      quad(P, 38, 7, 4, 5, WH);
    });
    quad(P, 15, 6, 22, 7, SCL);
    const f = 0.12 + 0.86 * E(0.28, 0.84);
    quad(P, 15, 6, 22 * f, 7, OK);
    quad(P, 15, 6, 22 * f, 2, OKL);
    return;
  }

  // =================================================================
  if (scene === 1) {
    const w = 1.7, f = Math.sin(w * S), pos = -Math.cos(w * S), n = Math.abs(f);
    const lift = E(0.02, 0.2), power = t > 0.24, g = E(0.42, 0.62);
    room(20);
    socket(83, 3, 18, 15);
    padShadow(37, 38, 34, 17, 3);
    // the cable runs from the plug right in under the rim
    const run = [[91, 17], [91, 29], [88, 36], [82, 40], [66, 41]];
    cable(run);
    if (power) cableBeads(run, 6, 0.28);
    padSide(37, 38, 34, 17, 3, 30, 14.5);
    px.outlined(() => px.rect(63, 38, 7, 3, CO));
    px.rect(63, 38, 7, 1, COL);
    px.rect(63, 40, 7, 1, COD);
    coil(37, 38, 27, 0.48, 3, 6);
    if (power) coilBeads(37, 38, 27, 0.48, 3, 6, 8, 0.5 * pos);
    // the field: loops up through the coil and down outside it
    if (g > 0) {
      const loops = [[13, 22, 10], [9, 28, 19], [5, 34, 28]], off = R(pos * 5) + 50;
      for (let k = 0; k < 3; k++)
        for (const u of [-1, 1]) {
          const a = (loops[k][1] - loops[k][0]) / 2, mid = (loops[k][1] + loops[k][0]) / 2;
          const h = loops[k][2] * g * (0.4 + 0.6 * n);
          for (let i = 0; i <= 160; i++) {
            const m = md(Math.floor(i / 5) + off, 6);
            if (m === 5) continue;
            const b = PI * i / 160;
            px.set(R(37 + u * (mid - a * Math.cos(b))), R(33 - h * Math.sin(b)), m === 0 ? F2 : F1);
          }
        }
    }
    if (power) arcArrow(37, 38, 24, 11.5, f);
    if (lift < 1) padSide(37, 38 - R(66 * lift), 34, 17, 3, 0, 0);
    if (lift > 0.95) px.label("coil", 37, 38);
    if (t > 0.34) px.label("back and forth", 86, 53);
    return;
  }

  // =================================================================
  if (scene === 2) {
    const w = 1.587, f = Math.sin(w * S), pos = -Math.cos(w * S), n = Math.abs(f), on = t > 0.4;
    room(34);
    // the open pad with its coil
    padShadow(55, 46, 40, 11, 2);
    padSide(55, 46, 40, 11, 2, 35, 8.9);
    wire(55, 46.5, 31, 0.235, 2, 12.5);
    wireBeads(55, 46.5, 31, 0.235, 12.5, 6, 0.5 * pos);
    // the field between the two coils: it swells, shrinks and turns about
    const off = R(pos * 7) + 60, long = 2 + R(3 * n);
    for (let i = 0; i < 7; i++)
      for (let y = 27; y < 42; y++) {
        const m = md(y + off, 7);
        if (m > long) continue;
        const x = 55 + (i - 3) * 8.2 + (i - 3) * 1.3 * Math.sin((y - 25) / 18 * PI);
        px.rect(R(x), y, 2, 1, m === 0 ? F2 : F1);
      }
    arcArrow(55, 46, 28, 8.5, f);
    // the phone, with a round window cut in its screen
    const P = slab(27, 2, 72, 21, 0.7, 3);
    quad(P, 6, 4, 5, 3, "#4fae5a");
    quad(P, 6, 14, 5, 3, "#3f7fd0");
    quad(P, 61, 4, 5, 3, ORG);
    quad(P, 62, 14, 5, 3, "#e87aa5");
    const cam = P(65, 9);
    px.rect(R(cam[0]), R(cam[1]), 2, 2, K);
    px.ellipse(55.5, 12.5, 27, 8.6, K);
    px.ellipse(55.5, 12.5, 26, 7.6, IN);
    wire(55.5, 12.5, 22, 0.3, 1.9, 10);
    if (on) {
      wireBeads(55.5, 12.5, 22, 0.3, 10, 5, 0.55 * pos);
      arcArrow(55, 12.5, 22, 9, f);
    }
    px.label("phone", 12, 8);
    px.label("pad", 11, 40);
    return;
  }

  // =================================================================
  if (scene === 3) {
    const pos = -Math.cos(2.6 * S), come = t > 0.08, go = t > 0.5;
    const PCB = "#2f6b52", PCL = "#3f8a69";
    woodTop(0, 107);
    // a whole phone lying on its face, its back cut open
    rr(7, 7, 99, 43, 7, WD);
    px.outlined(() => {
      px.rect(60, 1, 14, 3, FD);
      rr(4, 3, 99, 43, 7, FR);
    });
    px.rect(11, 3, 85, 1, FL);
    px.rect(4, 10, 1, 29, FL);
    px.rect(11, 45, 85, 1, FD);
    px.rect(102, 10, 1, 29, FD);
    // its two cameras and the flash
    px.outlined(() => rr(7, 6, 11, 23, 3, PF));
    px.rect(10, 6, 5, 1, PL);
    for (const y of [12, 22]) {
      px.ellipse(12, y, 4, 4, K);
      px.ellipse(12, y, 2.6, 2.6, "#264f85");
      px.rect(11, y - 1, 1, 1, WH);
    }
    px.outlined(() => px.rect(11, 34, 3, 3, WH));
    // the hole cut in the back
    rr(20, 6, 80, 37, 4, K);
    rr(21, 7, 78, 35, 3, IN);
    px.rect(50, 7, 34, 35, PCB);
    px.rect(50, 7, 34, 1, PCL);
    px.rect(54, 37, 12, 1, PCL);
    px.rect(66, 34, 1, 4, PCL);
    px.rect(72, 34, 1, 5, PCL);
    px.rect(72, 38, 8, 1, PCL);
    px.rect(53, 36, 4, 3, WHD);
    px.rect(77, 37, 4, 3, WHD);
    // the coil
    px.outlined(() => px.ellipse(36, 25, 14.5, 14.5, PD));
    px.ellipse(36, 25, 14, 14, IN);
    coil(36, 25, 13.6, 1, 3, 4.1);
    // copper tracks, coil to chip and chip to battery
    for (const q of [[50, 16], [73, 12]]) {
      px.outlined(() => px.rect(q[0], 23, q[1], 5, CO));
      px.rect(q[0], 23, q[1], 1, COL);
      px.rect(q[0], 27, q[1], 1, COD);
    }
    if (come) {
      coilBeads(36, 25, 13.6, 1, 2, 4.1, 6, 0.5 * pos);
      bead(54 + 3 * pos, 25);
      bead(60 + 3 * pos, 25);
    }
    if (go) for (let i = 0; i < 2; i++) bead(71 + 15 * md(S * 0.55 + i / 2, 1), 25);
    // the chip between them
    px.outlined(() => {
      for (let i = 0; i < 3; i++) {
        px.rect(66 + i * 3, 16, 1, 2, FL);
        px.rect(66 + i * 3, 33, 1, 2, FL);
      }
      rr(65, 18, 9, 15, 1, PM);
    });
    px.rect(66, 18, 7, 1, PL);
    px.rect(65, 19, 1, 13, PL);
    px.rect(67, 20, 5, 11, PD);
    px.rect(68, 21, 2, 2, go ? OKL : PL);
    batteryUp(85, 12, 13, 28, 0.1 + 0.86 * E(0.55, 0.86));
    if (come) arrow(46, 61, 12, true);
    if (go) arrow(65, 82, 12, false);
    if (t > 0.2) px.label("back and forth", 48, 53);
    if (t > 0.56) px.label("one way", 84, 53);
    return;
  }

  // =================================================================
  if (scene === 4) {
    const go = E(0.32, 0.56), pos = -Math.cos(2.2 * S);
    for (let i = 0; i < 2; i++) {
      const cx = i ? 73 : 26, X = cx + (i ? R(19 * go) : 0), xa = i ? 54 : 0;
      const far = i === 1 && go > 0.45;
      woodTop(xa, 53);
      padTop(cx, 39, 17, true);
      rings(cx, 39, 12, 5, 0);
      phoneTop(X - 12, 14, 24, 44, true, false);
      batteryFlat(X - 8, 19, i ? 0.24 + 0.14 * E(0.05, 0.36) : 0.24 + 0.74 * E(0.05, 0.84), far);
      // the phone's coil: the field fills it only while it lies over the other
      px.ellipse(X, 39, 10, 10, K);
      px.ellipse(X, 39, 9.4, 9.4, far ? IN : GLOW);
      wire(X, 39, 8.5, 1, 2, 4);
      if (!far) wireBeads(X, 39, 8.5, 1, 4, 4, 0.5 * pos);
    }
    px.rect(52, 0, 2, 61, K);
    if (t > 0.3) px.outlined(() => {
      px.line(38, 7, 41, 10, OK, 2);
      px.line(41, 10, 47, 4, OK, 2);
    });
    if (t > 0.6) px.outlined(() => {
      px.line(59, 4, 66, 11, NO, 2);
      px.line(66, 4, 59, 11, NO, 2);
    });
    px.label("lined up", 21, 8);
    if (t > 0.52) px.label("too far", 88, 8);
    return;
  }

  // =================================================================
  // a race: in its case on the pad, and on a cable
  const warm = E(0.7, 0.82), hot = t > 0.7;
  woodTop(0, 107);
  const feed = [[-4, 53], [5, 52], [13, 47]];
  cable(feed);
  cableBeads(feed, 2, 0.25);
  padTop(26, 36, 22, false);
  rings(26, 36, 15, 6, hot ? 39 : 0);
  // the thin case, all round the phone
  px.outlined(() => rr(12, 14, 28, 44, 5, ORG));
  px.rect(17, 14, 18, 1, ORL);
  px.rect(12, 19, 1, 34, ORL);
  px.rect(39, 19, 1, 34, ORD);
  px.rect(17, 57, 18, 1, ORD);
  phoneTop(15, 17, 22, 38, false, true);
  batteryUp(19, 27, 14, 24, 0.08 + 0.42 * E(0.05, 0.84));

  // warmth coming off the pad: plain wavy lines, rising
  if (hot) {
    const len = R(21 * warm);
    for (const x of [2, 7, 43, 48])
      for (let i = 0; i < len; i++)
        px.rect(x + R(1.2 * Math.sin((i - S * 3) * 0.6)), 36 - i, 2, 1, "#ff8a66");
  }

  // the same phone on a cable
  const lead = [[111, 26], [100, 28], [96, 33], [96, 52], [91, 57], [78, 57], [74, 56]];
  cable(lead);
  cableBeads(lead, 6, 0.2);
  px.ellipse(77, 51, 10, 3, WD);
  phoneTop(64, 14, 22, 38, true, true);
  px.outlined(() => px.rect(72, 53, 6, 5, WH));
  px.rect(77, 53, 1, 5, WHD);
  batteryUp(68, 24, 14, 24, 0.08 + 0.9 * E(0.05, 0.7));
  px.rect(52, 0, 2, 61, K);
  px.label("in its case", 26, 8);
  if (t > 0.58) px.label("faster", 75, 8);
}
