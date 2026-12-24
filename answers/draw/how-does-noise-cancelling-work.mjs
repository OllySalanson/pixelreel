// "How does noise-cancelling work?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does noise-cancelling work?', title = 'NOISE-CANCELLING';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Noise-cancelling headphones make a second sound that fights the noise. The two sounds meet and cancel each other out.',
  'A small microphone on your headphones listens to the noise around you. It sends what it heard to a chip inside.',
  'The chip flips that sound wave up and down, like ripples on a pond meeting and flattening each other. Now it has the mirror image.',
  'A speaker in the headphone plays that opposite sound very quickly. It reaches your ear just as the real noise does, and they cancel.',
  'Steady noises like a plane engine or train hum are easiest to predict and cancel. Sudden bangs and voices change too fast.',
  'The earcups also block sound physically, like putting your hands over your ears. Together, you hear far less, though not complete silence.',
  'So it works by listening first, flipping the sound, then playing it back. That is why the hum fades when you switch it on.'
];
export const seconds = [7.3, 8, 8.5, 8.1, 9, 8.8, 8];

export function draw(scene, t, px) {
  const K = "#1a1a24", RED = "#ff5a3c", BLUE = "#45b8ff";
  const NAVY = "#27304d", NAVY2 = "#303b5c";
  const Y1 = "#ffe08a", Y2 = "#f2b632", Y3 = "#c98a1e";
  const BG = "#cfe3e6", BG2 = "#c5dce0", BG3 = "#bad4d9";
  const M1 = "#dfe5ee", M2 = "#aab3c4", M3 = "#7c869b", M4 = "#4c5468";
  const COPPER = "#c98247", GOLD = "#e8c25a";
  const TAU = Math.PI * 2, R = Math.round;
  const SK1 = { l: "#dfa070", m: "#c98656", s: "#a9683f", d: "#7d4629", x: "#4a2618" };
  const SK2 = { l: "#ffdcc0", m: "#f3bf9b", s: "#d99a75", d: "#b06f50", x: "#6b3a2a" };
  const clamp = v => Math.max(0, Math.min(1, v));
  const soft = v => { const e = clamp(v); return e * e * (3 - 2 * e); };
  const mix = (a, b, k) => a + (b - a) * k;
  const E = (a, b) => px.ease(a, b);
  const sn = (x, L) => Math.sin(TAU * (x / L - px.seconds / 2.4));

  function outside() {
    px.rect(0, 0, 107, 61, BG);
    px.rect(0, 44, 107, 17, BG2);
    px.rect(0, 54, 107, 7, BG3);
  }

  // tip: the x where the wave dies away; the stroke gets thinner towards it
  function wave(x0, x1, fy, c, th = 3, tip = 999) {
    if (x1 < x0) return;
    px.outlined(() => {
      for (let x = R(x0); x <= x1; x++) {
        const a = fy(x - 0.5), b = fy(x + 0.5);
        const lo = R(Math.min(a, b)), hi = R(Math.max(a, b));
        const left = tip - x;
        const w = Math.min(th, left < 3 ? 1 : left < 7 ? 2 : th);
        px.rect(x, lo - (w > 2 ? 1 : 0), 1, hi - lo + w, c);
      }
    });
  }

  // what is left when both have cancelled: a thin line that fades away
  function hush(x0, x1, y) {
    const n = Math.max(1, x1 - x0);
    for (let x = x0; x <= x1; x++) {
      const k = (x - x0) / n;
      px.set(x, y, k < 0.4 ? "#b9c6e6" : k < 0.75 ? "#8493bd" : "#56648f");
    }
  }

  // Noise comes along the upper path (yr), its opposite along the lower (yb).
  // Between xa and xm the paths bend together, and there they flatten each other.
  // p: 0 nothing cancelled, 1 cancelled from xe onward. floor: what is left over.
  function merge(o) {
    const th = o.th || 3, fl = o.floor || 0;
    const xf = mix(o.ear + o.tp + 1, o.xe, o.p);
    const env = x => soft((xf - x) / o.tp);
    const go = x => soft((x - o.xa) / (o.xm - o.xa));
    const end = Math.min(o.ear, xf);
    if (!fl && xf < o.lip) hush(R(xf), o.lip, o.ax);
    const redEnd = Math.min(fl ? o.ear : end, o.redFront === undefined ? 999 : o.redFront);
    wave(o.x0, redEnd,
      x => mix(o.yr, o.ax, go(x)) - o.amp * Math.max(fl, env(x)) * sn(x, o.L),
      RED, th, fl ? 999 : xf);
    if (o.front > o.xb + 1) {
      wave(o.xb, Math.min(end, o.front),
        x => mix(o.yb, o.ax, go(x)) + o.amp * env(x) * sn(x, o.L), BLUE, th, xf);
    }
  }

  function wid(dy, D, Rr) {
    const q = Math.abs(dy) / Rr;
    return q >= 1 ? 0 : R(D * Math.pow(1 - Math.pow(q, 2.6), 1 / 2.6));
  }
  function half(cx, cy, D, Rr, c) {
    const n = Math.floor(Rr);
    for (let dy = -n; dy <= n; dy++) {
      const w = wid(dy, D, Rr);
      px.rect(cx - w, cy + dy, w + 1, 1, c);
    }
  }
  function shell(cx, cy, D, Rr, w) {
    px.outlined(() => {
      half(cx, cy, D, Rr, Y3);
      half(cx, cy - 1, D - 1, Rr - 1, Y2);
    });
    for (let dy = -R(Rr * 0.72); dy <= -1; dy++) {
      px.rect(cx - wid(dy, D, Rr) + 1, cy + dy, 1, 1, Y1);
    }
    half(cx, cy, D - w + 1, Rr - w + 1, K);
    half(cx, cy, D - w, Rr - w, NAVY);
  }

  function cushion(x, y, w, h) {
    px.outlined(() => {
      px.rect(x + 1, y, w - 2, h, "#736d82");
      px.rect(x, y + 1, w, h - 2, "#736d82");
      px.rect(x + 1, y, w - 2, Math.max(1, R(h * 0.25)), "#958fa5");
      px.rect(x + 1, y + h - (h > 5 ? 2 : 1), w - 2, h > 5 ? 2 : 1, "#57515f");
    });
  }

  function mic(x, y, r, lit) {
    const rx = Math.max(2, R(r * 0.8)), len = R(r * 1.7);
    const b = Math.max(1, R(r * 0.4));
    px.outlined(() => {
      px.rect(x, y - r + 1, len, 2 * r - 1, M2);
      px.rect(x, y - r + 1, len, b, M1);
      px.rect(x, y + r - b, len, b, M3);
      px.ellipse(x, y, rx, r, lit ? "#ffd0bf" : M1);
    });
    for (let i = -rx + 1; i <= rx - 1; i += 2) {
      for (let j = -r + 1; j <= r - 1; j += 2) {
        if ((i * i) / (rx * rx) + (j * j) / (r * r) < 0.8) {
          px.set(x + i, y + j, lit ? "#c9452e" : M4);
        }
      }
    }
    if (r > 5) px.rect(x + rx + 1, y - r + 1, 1, 2 * r - 1, M4);
  }

  function chip(x, y, w, h, leg, step) {
    const lh = Math.max(1, R(step / 2) - (step > 5 ? 0 : 1));
    const n = Math.floor((h - lh - 2) / step) + 1;
    const j0 = y + R((h - ((n - 1) * step + lh)) / 2);
    px.outlined(() => {
      for (let i = 0; i < n; i++) {
        const j = j0 + i * step;
        px.rect(x - leg, j, w + 2 * leg, lh, GOLD);
        if (lh > 1) px.rect(x - leg, j + lh - 1, w + 2 * leg, 1, "#b08a33");
      }
      px.rect(x, y, w, h, "#343a4c");
      px.rect(x, y, w, 1, "#5a647e");
      px.rect(x, y, 1, h, "#5a647e");
      px.rect(x, y + h - 1, w, 1, "#232836");
      px.rect(x + w - 1, y, 1, h, "#232836");
    });
  }

  // a straight wire that fills with colour from the left as the signal runs
  function wire(x0, x1, y, k, c, hh = 1) {
    px.rect(x0, y - hh - 1, x1 - x0, 2 * hh + 3, K);
    px.rect(x0, y - hh, x1 - x0, 2 * hh + 1, COPPER);
    const n = R((x1 - x0) * clamp(k));
    if (n > 0) px.rect(x0, y - hh, n, 2 * hh + 1, c);
  }

  // x is the open front of the cone
  function speaker(x, y, r, on) {
    const d = R(r * 0.7), m = R(r * 0.45), a = R(r * 0.4), b = Math.max(2, R(r * 0.25));
    const p = on && Math.sin(TAU * px.seconds / 1.2) > 0 ? 1 : 0;
    const band = Math.max(1, R(a / 3));
    px.outlined(() => {
      px.rect(x - d - m, y - a, m + 1, 2 * a + 1, M3);
      px.rect(x - d - m, y - a, m + 1, band, M2);
      px.rect(x - d - m, y + a - band + 1, m + 1, band, M4);
      px.rect(x - d - 1 + p, y - b, 2, 2 * b + 1, COPPER);
      px.poly([[x - d + p, y - b], [x, y - r], [x, y + r], [x - d + p, y + b]], M1);
      px.poly([[x - d + p, y + 1], [x, y + R(r * 0.25)], [x, y + r], [x - d + p, y + b]], M2);
      px.rect(x, y - r - 1, 2, 2 * r + 3, M3);
      px.rect(x, y - r - 1, 1, 2 * r + 3, M2);
    });
  }

  // x, y is the ear canal; the head is to the right
  function ear(x, y, s, c) {
    px.ellipse(x + s, y + 6 * s, 4.5 * s, 4.5 * s, c.m);
    px.ellipse(x - s, y - 3 * s, 7 * s, 9 * s, c.m);
    px.ellipse(x - 1.4 * s, y - 3.6 * s, 6 * s, 7.8 * s, c.l);
    px.ellipse(x - 0.4 * s, y - 2.8 * s, 5 * s, 6.8 * s, c.s);
    px.ellipse(x + 0.6 * s, y - 1.8 * s, 4.2 * s, 5.6 * s, c.m);
    px.ellipse(x + 1.2 * s, y - 0.2 * s, 3 * s, 3.6 * s, c.d);
    px.ellipse(x + 1.6 * s, y, 1.6 * s, 2 * s, c.x);
    px.ellipse(x + 5.2 * s, y - 4 * s, 1.8 * s, 5 * s, c.m);
    px.ellipse(x + 5 * s, y + 0.3 * s, 1.6 * s, 2.2 * s, c.m);
  }

  // a face from the front; cx is its middle, cy the height of the ear canal
  function face(cx, cy, s, mood) {
    const c = SK1, H = "#3a2a33", H2 = "#5a4250";
    const X = u => R(cx + u * s), Y = v => R(cy + v * s);
    px.outlined(() => {
      px.rect(X(-7), Y(11), R(14 * s), 40, c.s);
    });
    px.outlined(() => {
      px.ellipse(cx, cy - 7 * s, 17 * s, 13 * s, H);
      px.ellipse(cx, cy + 3 * s, 14.5 * s, 13.5 * s, c.s);
      px.ellipse(cx - 1.4 * s, cy + 2.6 * s, 13.1 * s, 12.9 * s, c.m);
      ear(X(-16), Y(0), 0.75 * s, c);
    });
    px.line(X(-11), Y(-14), X(-4), Y(-17), H2, 2);
    const ew = R(4 * s), eh = R(3 * s), ey = Y(-2);
    const lx = X(-8), rx = X(4);
    if (mood < 0.5) {
      for (const ex of [lx, rx]) {
        px.rect(ex, ey, ew, eh, "#ffffff");
        px.rect(ex, ey, 2, eh, "#3a2417");
        px.rect(ex, ey - 1, ew, 1, K);
      }
      px.line(X(-9), Y(-6), X(-4), Y(-4), H, 2);
      px.line(X(4), Y(-4), X(9), Y(-6), H, 2);
      px.line(X(-4), Y(11), X(-2), Y(10), K);
      px.line(X(-2), Y(10), X(2), Y(10), K);
      px.line(X(2), Y(10), X(4), Y(11), K);
    } else {
      for (const ex of [lx, rx]) {
        px.set(ex - 1, ey, K);
        px.rect(ex, ey + 1, ew, 1, K);
        px.set(ex + ew, ey, K);
      }
      px.line(X(-9), Y(-6), X(-4), Y(-6), H, 2);
      px.line(X(4), Y(-6), X(9), Y(-6), H, 2);
      px.line(X(-5), Y(9), X(-3), Y(11), K);
      px.line(X(-3), Y(11), X(3), Y(11), K);
      px.line(X(3), Y(11), X(5), Y(9), K);
    }
    px.line(X(1), Y(1), X(1), Y(4), c.s);
    px.rect(X(-1), Y(5), 3, 1, c.d);
  }

  // headband, far cup, and the near cup cut open; same middle as the face
  function phones(cx, cy, s, heard, on) {
    const X = u => R(cx + u * s), Y = v => R(cy + v * s);
    const arc = (a1, b1, a2, b2, c) => {
      const p = [], n = 28;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI * (1 + i / n);
        p.push([cx + a1 * s * Math.cos(a), cy - 7 * s + b1 * s * Math.sin(a)]);
      }
      for (let i = n; i >= 0; i--) {
        const a = Math.PI * (1 + i / n);
        p.push([cx + a2 * s * Math.cos(a), cy - 7 * s + b2 * s * Math.sin(a)]);
      }
      px.poly(p, c);
    };
    px.outlined(() => {
      arc(37, 16.4, 33.5, 13.4, M3);
      arc(37, 16.4, 35.8, 15.3, M2);
    });
    cushion(X(14), Y(-14), R(16 * s), R(28 * s));
    const seam = X(-30), D = 26 * s, Rr = 16 * s, w = R(3 * s);
    shell(seam, cy, D, Rr, w);
    px.rect(seam, Y(-11), R(18 * s), Y(11) - Y(-11) + 1, NAVY);
    cushion(seam + 1, Y(-16), R(20 * s), R(6 * s));
    cushion(seam + 1, Y(10), R(20 * s), R(6 * s));
    const ly = cy + R(6 * s), mx = seam - wid(ly - cy, D, Rr) + 1, mr = R(3 * s);
    const front = X(-41);
    px.line(mx + mr, ly, front - R(6 * s), ly, on ? BLUE : COPPER);
    mic(mx, ly, mr, heard);
    speaker(front, ly, R(5 * s), on);
  }

  function board(x, y, w, h) {
    px.outlined(() => {
      px.rect(x, y, w, h, "#2f8066");
      px.rect(x, y, w, 1, "#48a083");
      px.rect(x, y, 1, h, "#48a083");
    });
  }

  // ---------------------------------------------------------------- scenes
  if (scene === 0) {
    outside();
    // the loud noise stops at the cup wall, because the cup is drawn over it
    wave(0, 35, x => 37 - 8 * sn(x, 11), RED);
    phones(87, 43, 1, true, true);
    face(87, 43, 1, E(0.62, 0.78));
    merge({
      x0: 36, xb: 49, ear: 70, lip: 64, L: 11, tp: 9, th: 2, amp: 4,
      yr: 37, yb: 49, ax: 43, xa: 50, xm: 59,
      front: mix(56, 71, E(0.03, 0.34)), xe: 60, p: E(0.48, 0.8)
    });
    px.label("noise", 14, 53);
    px.rect(0, 0, 107, 18, "#22304a");
    px.rect(0, 18, 107, 1, K);
    return;
  }

  if (scene === 1) {
    outside();
    const xo = y => R(40 + 0.012 * (y - 36) * (y - 36));
    for (let y = 0; y < 61; y++) px.rect(xo(y) + 8, y, 107, 1, NAVY);
    px.outlined(() => {
      for (let y = -1; y < 62; y++) {
        px.rect(xo(y), y, 12, 1, Y2);
        px.rect(xo(y), y, 3, 1, y < 34 ? Y1 : Y2);
        px.rect(xo(y) + 9, y, 3, 1, Y3);
      }
    });
    board(74, 12, 35, 44);
    const heard = E(0.17, 0.3);
    wire(58, 79, 34, E(0.56, 0.7), RED);
    chip(81, 20, 20, 29, 3, 6);
    wave(0, mix(12, 36, E(0, 0.2)), x => 34 - 11 * sn(x, 16), RED);
    mic(43, 34, 10, heard > 0.5);
    const inChip = mix(83, 98, E(0.7, 0.84));
    if (inChip > 85) wave(84, inChip, x => 34 - 7 * sn(x, 11), RED);
    px.label("microphone", 25, 12);
    px.label("noise", 16, 53);
    return;
  }

  if (scene === 2) {
    px.rect(0, 0, 107, 61, "#2f8066");
    for (let i = 0; i < 6; i++) px.rect(0, 6 + i * 9, 107, 1, "#3b8f74");
    // the noise signal comes in on the left, its opposite leaves on the right
    px.rect(0, 16, 10, 6, K);
    px.rect(0, 17, 10, 4, RED);
    px.rect(97, 40, 10, 6, K);
    px.rect(97, 41, 10, 4, COPPER);
    const out = R(10 * E(0.5, 0.66));
    if (out > 0) px.rect(97, 41, out, 4, BLUE);
    chip(16, 4, 75, 53, 7, 8);
    px.rect(20, 7, 67, 47, "#2a3040");
    for (let x = 22; x < 84; x += 5) px.rect(x, 30, 3, 1, "#8b95b0");
    const L = 22, A = 7, mid = 30, off = 12;
    const s = 1 - 2 * E(0.12, 0.45);
    // threads that tie every peak to its mirrored dip
    const g = E(0.58, 0.8);
    if (g > 0) {
      const ph = px.seconds / 2.4;
      for (let n = -8; n < 8; n++) {
        const x = R(L * (0.25 + n + ph));
        if (x < 25 || x > 81) continue;
        const reach = R(18 * g);
        for (let d = 2; d <= reach; d += 3) {
          px.set(x, mid - d, "#c9d2e6");
          px.set(x, mid + d, "#c9d2e6");
        }
      }
    }
    wave(22, 84, x => mid - off - A * sn(x, L), RED);
    if (s < 0.98) {
      wave(22, 84, x => mid - s * (off + A * sn(x, L)), s > 0 ? RED : BLUE);
    }
    return;
  }

  if (scene === 3) {
    outside();
    // the loud noise outside, stopped by the wall that is drawn over it
    wave(0, 10, x => 18 - 10 * sn(x, 16), RED);
    px.rect(13, 0, 94, 61, NAVY);
    px.ellipse(62, 32, 30, 22, NAVY2);
    px.outlined(() => {
      px.rect(9, -2, 6, 66, Y2);
      px.rect(9, -2, 1, 66, Y1);
      px.rect(13, -2, 2, 66, Y3);
    });
    cushion(52, -3, 48, 8);
    cushion(52, 58, 48, 8);
    px.outlined(() => {
      px.rect(97, -2, 12, 66, SK1.m);
      px.rect(105, -2, 4, 66, SK1.s);
      ear(90, 32, 1.9, SK1);
    });
    wire(26, 31, 46, E(0, 0.08), BLUE);
    chip(18, 39, 8, 15, 1, 3);
    speaker(42, 46, 10, t > 0.08);
    merge({
      x0: 17, xb: 46, ear: 90, lip: 74, L: 16, tp: 15, amp: 7,
      yr: 18, yb: 46, ax: 32, xa: 48, xm: 65,
      front: mix(46, 91, E(0.08, 0.48)), xe: 69, p: E(0.52, 0.83)
    });
    return;
  }

  if (scene === 4) {
    px.rect(0, 0, 107, 30, BG);
    px.rect(0, 22, 107, 8, BG2);
    px.rect(0, 30, 107, 31, "#eadfca");
    px.rect(0, 54, 107, 7, "#dccfb5");

    const small = (cy, on) => {
      const c = SK2;
      shell(58, cy, 13, 12.5, 3);
      px.rect(58, cy - 8, 39, 17, NAVY);
      cushion(60, cy - 12, 37, 4);
      cushion(60, cy + 9, 37, 4);
      px.outlined(() => {
        px.rect(96, cy - 14, 13, 28, c.m);
        px.rect(104, cy - 14, 5, 28, c.s);
        ear(92, cy, 0.7, c);
      });
      speaker(56, cy + 4, 4, on);
    };

    // the bang: a jagged jolt, tallest at its front, trailing back to the drum
    const J = [0, 8, -6, 3, -8, 6, -2, 5, -5, 1, -3, 3, -1, 2, -2, 1, 0];
    const spike = (x, front, step) => {
      const u = Math.max(0, Math.min(15.99, (front - x) / step)), i = Math.floor(u);
      return mix(J[i], J[i + 1], u - i);
    };
    const bang = mix(33, 91, E(0.67, 0.81));

    // both noises outside go in before the cups, so the cup walls stay whole
    wave(37, 47, x => 11 - 6 * sn(x, 11), RED);
    if (bang > 35) {
      wave(33, Math.min(47, bang), x => 42 - spike(x, bang, 3.7), RED, 2);
    }
    small(15, t > 0.14);
    small(45, t > 0.76);
    px.rect(0, 30, 107, 1, K);

    // airliner with its engine under the wing
    px.outlined(() => {
      px.poly([[24, 11], [30, 3], [34, 3], [33, 13]], "#3f78b5");
      px.ellipse(18, 13, 15, 4, "#f4f6fa");
      px.rect(6, 15, 24, 1, M1);
      px.rect(10, 16, 16, 1, M2);
    });
    for (let i = 10; i < 27; i += 3) px.set(i, 12, "#3b5677");
    px.rect(5, 11, 2, 2, "#3b5677");
    px.outlined(() => {
      px.rect(10, 19, 9, 5, M3);
      px.rect(19, 20, 2, 3, M3);
      px.rect(10, 19, 9, 1, M1);
      px.rect(10, 20, 9, 1, M2);
      px.rect(9, 20, 1, 3, M4);
      px.rect(10, 20, 1, 3, M4);
    });
    px.outlined(() => {
      px.poly([[13, 15], [20, 15], [30, 22], [26, 22]], M2);
    });

    // the even hum is easy to match
    merge({
      x0: 49, xb: 59, ear: 91, lip: 85, L: 11, tp: 12, th: 2, amp: 3.6,
      yr: 11, yb: 19, ax: 15, xa: 62, xm: 73,
      front: mix(59, 92, E(0.14, 0.34)), xe: 76, p: E(0.32, 0.54)
    });

    // drum, struck once
    px.outlined(() => {
      px.ellipse(18, 54, 13, 3, "#2b7a72");
      px.rect(5, 45, 27, 10, "#3a9a8f");
      px.rect(5, 45, 5, 10, "#58b8ac");
      px.rect(26, 45, 6, 10, "#2b7a72");
      px.ellipse(18, 45, 13, 3, "#fff3d8");
    });
    for (let i = 0; i < 4; i++) {
      px.line(6 + i * 6, 49, 9 + i * 6, 54, GOLD);
      px.line(9 + i * 6, 54, 12 + i * 6, 49, GOLD);
    }
    const down = E(0.6, 0.67), up = E(0.68, 0.78);
    const tip = R(35 + 9 * down - 6 * up);
    px.outlined(() => {
      px.line(-3, 35, 16, tip, "#b9783f", 2);
      px.ellipse(18, tip, 2.4, 1.8, "#e0a565");
    });

    // the opposite sound comes out small and late, on its own path below
    const late = mix(58, 71, E(0.76, 0.85));
    if (late > 60) {
      wave(59, late, x => 49 + 0.32 * spike(x, late, 3.7), BLUE, 2);
    }
    if (bang > 50) {
      wave(49, bang,
        x => mix(42, 45, soft((x - 74) / 14)) - 0.65 * spike(x, bang, 3.7), RED, 2);
    }
    return;
  }

  if (scene === 5) {
    outside();
    const cx = 88, cy = 36, s = 1.2, canal = 69;
    const dy = R(mix(-62, 0, E(0.05, 0.28)));
    const seated = dy === 0;
    const bare = dy < -38;
    const path = x => mix(29, 36, soft((x - 42) / 15));
    const loud = x => path(x) - 9 * sn(x, 12);
    // the noise is behind the headphones, so the cup shuts it out as it lands
    if (!bare) wave(0, seated ? 26 : 63, loud, RED);
    phones(cx, cy + dy, s, seated && t > 0.4, t > 0.5);
    face(cx, cy, s, E(0.66, 0.82));
    if (bare) wave(0, canal, loud, RED);
    if (seated) {
      merge({
        x0: 27, xb: 43, ear: canal, lip: 62, L: 12, tp: 11, th: 2, amp: 4, floor: 0.36,
        yr: 29, yb: 43, ax: 36, xa: 42, xm: 57,
        redFront: mix(27, canal, E(0.27, 0.4)),
        front: mix(43, canal + 1, E(0.5, 0.66)), xe: 59, p: E(0.64, 0.83)
      });
    }
    return;
  }

  // scene 6: microphone, chip, speaker, ear, in one row in the order they work
  outside();
  const xo = y => R(17 + 0.004 * (y - 30) * (y - 30));
  // the same noise reaches the wall above and the microphone below
  wave(0, 19, x => 16 - 8 * sn(x, 13), RED);
  for (let y = 0; y < 61; y++) px.rect(xo(y) + 5, y, 107, 1, NAVY);
  px.outlined(() => {
    for (let y = -1; y < 62; y++) {
      px.rect(xo(y), y, 7, 1, Y2);
      px.rect(xo(y), y, 2, 1, y < 34 ? Y1 : Y2);
      px.rect(xo(y) + 5, y, 2, 1, Y3);
    }
  });
  wave(0, 14, x => 42 - 6 * sn(x, 13), RED);
  cushion(70, -3, 38, 8);
  cushion(70, 58, 38, 8);
  px.outlined(() => {
    px.rect(104, -2, 5, 66, SK1.m);
    ear(99, 29, 1.4, SK1);
  });

  const w1 = E(0.06, 0.18), flip = 1 - 2 * E(0.2, 0.36), w2 = E(0.36, 0.45);
  wire(25, 29, 42, w1, RED);
  wire(45, 50, 42, w2, BLUE);
  chip(31, 32, 14, 21, 2, 4);
  mic(18, 42, 5, t > 0.04);
  speaker(61, 42, 10, t > 0.44);
  if (w1 > 0.7) {
    wave(33, 42, x => 42 - 6 * flip * Math.sin(TAU * (x - 32.5) / 10), flip > 0 ? RED : BLUE);
  }
  merge({
    x0: 27, xb: 65, ear: 99, lip: 88, L: 13, tp: 12, amp: 6,
    yr: 16, yb: 42, ax: 29, xa: 66, xm: 80,
    front: mix(65, 100, E(0.45, 0.63)), xe: 83, p: E(0.62, 0.83)
  });
}
