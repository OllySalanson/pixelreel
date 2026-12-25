// "Why does time speed up as you get older?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does time speed up as you get older?', title = 'TIME SPEEDS UP';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Nobody is certain why. One idea is that each year becomes a smaller part of your life. At ten it\'s a tenth; at fifty, a fiftieth.',
  'Your brain keeps new things, not routine days. Adult weeks blur together, so looking back, whole months hold little to stretch them out.',
  'When you\'re young, nearly everything is new, so each day is stored in detail. That\'s why a childhood summer can feel huge, though it lasted weeks.',
  'You\'re also paying less attention than you did. A child notices every bus ride, while an adult is lost in thought, so time slips past.',
  'So time isn\'t really speeding up in the moment. It drags in a queue, but in memory a routine year can shrink to almost nothing.',
  'That\'s why new things make time feel longer again. Travel, learn something, take a different route home, and your brain starts keeping proper notes.'
];
export const seconds = [8.6, 7.8, 8.2, 7.9, 7.5, 8.5];

export function draw(scene, t, px) {
  const K = "#1a1a24", S = px.seconds || 0, R = Math.round, WH = "#ffffff";
  const E = (a, b) => px.ease(a, b);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const rnd = i => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  // shade, base, light, brightest, crease
  const SK = ["#9a6238", "#c98d5c", "#e2ae7c", "#f6d3a8", "#6a3d24"];
  const BLUSH = "#d07a56", MOU = "#6a1f2a", COR = "#ef7a68", RED = "#d8433e", RED0 = "#a02e34";
  const NAV = ["#364766", "#50658c", "#7f95bb"], YEL = ["#b98420", "#e6b23a", "#ffdc7a"];
  const WD = "#a9743f", WD1 = "#cf9a60", WD2 = "#74481f";
  const SKY = "#a9d8ee", SKY1 = "#d2edf8", SEA = "#4a9ac8", SAND = "#f0d79a", GR = "#6fae5a", GR1 = "#9bd07e", GR0 = "#4a8a48";
  const PAP = "#f4ecd6", PAP1 = "#fdf8ea", PAP2 = "#d9cca8";
  const G0 = "#6f7686", G1 = "#a9b0bf", G2 = "#d3d7df", DK = "#2b303b", FR = NAV[0];
  const KID = { bun: true, hair: ["#2c1815", "#4e2e26", "#835442"], ew: 6, eh: 6, brow: "#2c1815",
    cap: [[-14.5, 6], [-14.8, -4], [-12, -12], [-6, -16.5], [0, -17.4], [4, -17.4], [9, -15], [13.5, -9], [14.2, -3], [11.5, -6], [8, -10], [1, -10.5], [-5, -7.5], [-8.5, -2], [-9, 3], [-10.5, 7]] };
  const OLD = { glasses: true, hair: ["#6f7480", "#979da9", "#d3d7df"], ew: 6, eh: 5, brow: "#6f7480",
    cap: [[-14.6, 3], [-15, -5], [-12.5, -13], [-6, -17.6], [-1, -18.6], [5, -18.6], [10, -16.5], [14, -11], [14.4, -5], [12, -8], [6, -9.5], [0, -8.5], [-4, -10], [-8, -7], [-9.5, -1], [-10, 3], [-12, 6]] };

  // ---------- building blocks ----------
  function rr(x, y, w, h, r, c) {
    for (let i = 0; i < r; i++) {
      const q = r - i - 0.5, ins = R(r - Math.sqrt(r * r - q * q));
      px.rect(x + ins, y + i, w - 2 * ins, 1, c);
      px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c);
    }
    px.rect(x, y + r, w, h - 2 * r, c);
  }
  function cap(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1], [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  }
  // a rounded limb: shade below and right, base, light along the upper left
  function limb(x0, y0, r0, x1, y1, r1, k) {
    const a = Math.min(0.9, r0 * 0.4), b = Math.min(0.9, r1 * 0.4);
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - a * 0.6, y0 - a * 0.8, r0 - a, x1 - b * 0.6, y1 - b * 0.8, r1 - b, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (ux * 0.5 + uy * 0.85 > 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.5), R(y0 + uy * r0 * 0.5), R(x1 + ux * r1 * 0.5), R(y1 + uy * r1 * 0.5), k[2], 1);
  }
  function ring(cx, cy, r, c, half) {
    for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++)
      for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) {
        const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
        if (Math.abs(d - r) < half) px.set(x, y, c);
      }
  }
  // a sleeve with a fold and a cuff; (x1, y1) is the cuff
  function sleeve(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let nx = -dy / L, ny = dx / L;
    if (nx * 0.5 + ny * 0.85 < 0) { nx = -nx; ny = -ny; }
    const P = (a, s) => { const r = r0 + (r1 - r0) * a; return [x0 + dx * a + nx * r * s, y0 + dy * a + ny * r * s]; };
    const Q = (a, b, s, u, cc) => px.poly([P(a, s), P(b, s), P(b, u), P(a, u)], cc);
    px.outlined(() => { Q(0, 1, -1, 1, c[1]); Q(0, 1, 0.35, 1, c[0]); Q(0, 1, -0.78, -0.42, c[2]); });
    const A = P(0.52, -0.3), B = P(0.66, 0.7);
    px.line(R(A[0]), R(A[1]), R(B[0]), R(B[1]), c[0], 1);
    const m = 1 - Math.min(0.5, 3.5 / L);
    px.outlined(() => { Q(m, 1.03, -1.15, 1.15, c[1]); Q(m, 1.03, -1.15, -0.2, c[2]); Q(m, 1.03, 0.55, 1.15, c[0]); });
  }

  // ---------- people ----------
  function body(x, y, k, c) {
    const po = (L, cc) => px.poly(L.map(p => [x + p[0] * k, y + p[1] * k]), cc);
    px.outlined(() => {
      po([[-6, 16], [6, 16], [16, 20], [23, 28], [26, 70], [-26, 70], [-23, 28], [-16, 20]], c[1]);
      po([[12, 18.5], [16, 20], [23, 28], [26, 70], [17, 70], [17, 32]], c[0]);
      po([[-15, 20.5], [-8, 17.8], [-14, 24], [-19, 34], [-21, 29]], c[2]);
    });
    px.outlined(() => {
      po([[-6, 9], [6, 9], [7, 17], [0, 21], [-7, 17]], SK[0]);
      po([[-6, 9], [-1, 9], [-2, 19], [-7, 17]], SK[1]);
    });
    px.line(R(x - 9 * k), R(y + 18 * k), R(x - 1 * k), R(y + 23 * k), c[2], 1);
    px.line(R(x + 9 * k), R(y + 18 * k), R(x + 1 * k), R(y + 23 * k), c[0], 1);
  }
  // a head turned to one side: d from -1 (left) to 1 (right)
  function head(x, y, k, who, o) {
    const d = o.d, q = d < 0 ? -1 : 1, f = Math.abs(d), fx = d * 4.4, tip = o.tip || 0, H = who.hair, tiny = k < 0.7;
    const el = (u, v, a, b, c) => px.ellipse(x + u * k, y + v * k, a * k, b * k, c);
    const po = (L, c) => px.poly(L.map(p => [x + p[0] * q * k, y + p[1] * k]), c);
    const blink = t < 0.88 && S % 3.1 > 2.92 ? 1 : 0, shut = Math.max(o.shut || 0, blink);
    if (who.bun) {
      px.outlined(() => { el(-q * 4, -19, 6.4, 5.4, H[0]); el(-q * 4 - 0.9, -19.7, 5.2, 4.4, H[1]); });
      el(-q * 4 - 2, -21.3, 2.2, 1.1, H[2]);
    }
    px.outlined(() => {
      el(0, -2, 14, 14.5, SK[0]);
      el(fx * 0.5, 6, 11, 10.4, SK[0]);
      el(-1.5, -2.5, 12.3, 13.6, SK[1]);
      el(fx * 0.5 - 1, 5.5, 9.8, 9.6, SK[1]);
    });
    el(fx - 4, -6, 5, 2.2, SK[2]);
    if (who.bun) { el(fx - 6.8, 8.6, 2.6, 1.6, BLUSH); el(fx + 7, 8.6, 1.8, 1.4, BLUSH); }
    el(fx - 7.6, 6.2, 2, 1.2, SK[2]);
    // hair, its dark side away from the light, a sheen on the near side
    px.outlined(() => po(who.cap, H[1]));
    for (let yy = Math.max(0, R(y - 20 * k)); yy <= Math.min(60, R(y + 8 * k)); yy++)
      for (let xx = Math.max(0, R(x + 5 * k)); xx <= Math.min(106, R(x + 16 * k)); xx++)
        if ((xx - x) / k > 6 - (yy - y) / k * 0.15 && px.get(xx, yy) === H[1]) px.set(xx, yy, H[0]);
    el(-6, -13, 3.8, 1.3, H[2]);
    px.line(R(x - 11 * k), R(y - 8 * k), R(x - 10 * k), R(y - 10 * k), H[2], 1);
    px.line(R(x - 1 * k), R(y - 15 * k), R(x + 3 * k), R(y - 13 * k), H[0], 1);
    // the near ear
    const ea = -q * (13.5 - 3.4 * f);
    px.outlined(() => { el(ea, 3, 2.6, 3.8, SK[1]); }, SK[4]);
    el(ea, 3.3, 1.1, 2, SK[0]);
    // eyes
    const ew = Math.max(4, R(who.ew * k)), eh = Math.max(3, R(who.eh * k)), lk = o.look || [0, 0], gr = 4.8 * k;
    const ex = s => R(x + (fx + q * (s < 0 ? -6.2 : 5.2)) * k), ey = R(y + (1.2 + tip) * k);
    [-1, 1].forEach(s => {
      const w = s > 0 && ew > 4 ? ew - 1 : ew, cx = ex(s), x0 = cx - (w >> 1), y0 = ey - (eh >> 1);
      if (shut > 0.8) {
        px.rect(x0, ey + 1, w, 1, K); px.set(x0 - 1, ey, K); px.set(x0 + w, ey, K);
      } else {
        const h = Math.max(2, R(eh * (1 - shut))), yt = y0 + eh - h;
        if (yt > y0) px.rect(x0, y0, w, yt - y0, SK[0]);
        px.rect(x0, yt, w, h, WH);
        if (h > 3) { px.set(x0, yt + h - 1, SK[0]); px.set(x0 + w - 1, yt + h - 1, SK[0]); }
        const pw = w > 4 ? 3 : 2, ph = Math.min(h, eh > 4 ? 4 : 3);
        const pxx = x0 + R((w - pw) * (clamp(lk[0], -1, 1) + 1) / 2), pyy = yt + R((h - ph) * (clamp(lk[1], -1, 1) + 1) / 2);
        px.rect(pxx, pyy, pw, ph, K);
        if (ph > 3) px.rect(pxx, pyy + ph - 1, pw, 1, WD2);
        if (ph > 2) px.set(pxx, pyy, WH);
        px.rect(x0, yt - 1, w, 1, K);
      }
      // small glasses are square frames, so that they stay crisp
      if (who.glasses && tiny) {
        px.rect(x0, y0 - 1, w, 1, FR); px.rect(x0, y0 + eh, w, 1, FR);
        px.rect(x0 - 1, y0, 1, eh, FR); px.rect(x0 + w, y0, 1, eh, FR);
      }
      const by = ey - eh / 2 - (who.glasses ? 3 : 2.6) * k - (o.raise || 0) * k, tl = (o.tilt || 0) * k, inn = s < 0 ? q : -q;
      px.line(R(cx - inn * w * 0.55), R(by + tl), R(cx + inn * w * 0.5), R(by - tl), who.brow, who.glasses && k > 0.8 ? 2 : 1);
    });
    if (who.glasses) {
      const a = ex(-1), b = ex(1);
      if (tiny) {
        px.rect(Math.min(a, b) + 3, ey, Math.max(1, Math.abs(b - a) - 6), 1, FR);
        px.line(R(a - q * 3), ey, R(x + ea * k + q * 2 * k), ey, FR, 1);
      } else {
        ring(a, ey, gr, FR, 0.55); ring(b, ey, gr, FR, 0.55);
        px.line(R(a + q * gr), ey - 1, R(b - q * gr), ey - 1, FR, 1);
        px.line(R(a - q * gr), ey, R(x + ea * k + q * 2 * k), R(y + 1.5 * k), FR, 1);
      }
    }
    // nose
    const nx = x + (fx + q * 0.2) * k, ny = y + tip * k;
    if (tiny) px.rect(R(nx), R(ny + 6.4 * k), 2, 1, SK[0]);
    else {
      px.poly([[nx, ny + 2.5 * k], [nx + q * 2.7 * k, ny + 7.2 * k], [nx - q * 1.4 * k, ny + 8 * k]], SK[0]);
      px.line(R(nx - 1.2 * k), R(ny + 4 * k), R(nx - 1.2 * k), R(ny + 6 * k), SK[2], 1);
      px.rect(R(nx - 1), R(ny + 8 * k), 3, 1, SK[4]);
    }
    // mouth
    const mx = R(x + (fx + q * 0.6) * k), my = R(y + (11.8 + tip * 0.6) * k), w = Math.max(2, R(3.6 * k)), big = k > 0.75, m = o.mouth;
    if (m === "flat" || m === "sad" || m === "smile") {
      px.rect(mx - w + 1, my, 2 * w - 1, 1, K);
      if (m !== "flat") { const v = m === "sad" ? 1 : -1; px.set(mx - w, my + v, K); px.set(mx + w, my + v, K); }
      if (big) px.rect(mx - 1, my + 2, 3, 1, SK[0]);
    }
    if (m === "oh") {
      if (tiny) { px.rect(mx - 1, my - 1, 3, 3, K); px.rect(mx, my + 1, 1, 1, RED0); }
      else { px.ellipse(mx, my + 0.4, 2.4 * k, 2.8 * k, K); px.ellipse(mx, my + 1.2, 1.3 * k, 1.3 * k, RED0); }
    }
    if (m === "grin") {
      px.outlined(() => {
        px.rect(mx - w, my - 1, 2 * w + 1, big ? 2 : 1, WH);
        px.rect(mx - w + 1, my + (big ? 1 : 0), 2 * w - 1, 1, MOU);
        if (big) px.rect(mx - w + 2, my + 2, 2 * w - 3, 1, COR);
      });
      if (big) { px.set(mx - w - 1, my - 2, K); px.set(mx + w + 1, my - 2, K); }
    }
    if (who.glasses && big) {
      px.line(mx - w - 2, my - 3, mx - w - 3, my - 1, SK[0], 1);
      px.line(mx + w + 2, my - 3, mx + w + 3, my - 1, SK[0], 1);
    }
  }
  // the back of a hand, four fingers to the right and the thumb out of sight behind;
  // (x, y) is the row of knuckles, (x0, y0) where the arm comes from
  function gripHand(x, y, s, c, x0, y0) {
    const L = [9, 11, 10.5, 8];
    px.outlined(() => {
      limb(x - 11 * s, y + 7 * s, 4.8 * s, x - 5 * s, y + 1.5 * s, 6 * s, SK);
      px.ellipse(x - 3 * s, y + s, 6 * s, 7.6 * s, SK[0]);
      px.ellipse(x - 3.6 * s, y, 5.4 * s, 6.8 * s, SK[1]);
      for (let i = 3; i >= 0; i--) limb(x, y + (-4.8 + i * 3.9) * s, 2.3 * s, x + L[i] * s, y + (-4.9 + i * 3.8) * s, 2 * s, SK);
    });
    for (let i = 0; i < 3; i++)
      px.line(R(x - s), R(y + (-2.8 + i * 3.9) * s), R(x + Math.min(L[i], L[i + 1]) * s), R(y + (-2.9 + i * 3.8) * s), SK[4], 1);
    if (s > 0.8) for (let i = 0; i < 4; i++) {
      const fy = R(y - 5.4 + i * 3.85);
      px.rect(R(x - 2), fy, 2, 1, SK[3]);
      px.rect(R(x + L[i] * 0.5), fy, 1, 2, SK[0]);
      px.rect(R(x + L[i]), fy, 2, 2, SK[3]);
    }
    sleeve(x0, y0, 8 * s, x - 9 * s, y + 6 * s, 6 * s, c);
  }

  // ---------- photographs, 24 by 14 with a white edge ----------
  function snap(k, x, y) {
    x = R(x); y = R(y);
    px.outlined(() => px.rect(x, y, 24, 14, WH));
    const X = x + 1, Y = y + 1, B = c => px.rect(X, Y, 22, 12, c);
    if (k === "desk") {
      B(G2);
      px.rect(X, Y + 9, 22, 3, G1); px.rect(X, Y + 9, 22, 1, G0);
      px.rect(X + 5, Y + 1, 10, 6, G0); px.rect(X + 6, Y + 2, 8, 4, G1); px.rect(X + 6, Y + 2, 3, 1, WH);
      px.rect(X + 9, Y + 7, 2, 1, G0); px.rect(X + 7, Y + 8, 6, 1, G0);
      px.rect(X + 5, Y + 10, 10, 1, G2);
      px.rect(X + 17, Y + 6, 3, 3, G0); px.rect(X + 20, Y + 7, 1, 1, G0);
    }
    if (k === "ice") {
      B("#ffd0da");
      px.poly([[X + 7, Y + 6], [X + 15, Y + 6], [X + 11, Y + 12]], WD1);
      px.line(X + 9, Y + 7, X + 12, Y + 10, WD, 1);
      px.ellipse(X + 11, Y + 4, 4, 3.2, COR);
      px.rect(X + 7, Y + 6, 9, 1, RED);
      px.rect(X + 9, Y + 2, 2, 1, WH);
    }
    if (k === "crab") {
      B(SAND);
      px.rect(X, Y, 22, 2, SEA); px.rect(X, Y + 2, 22, 1, WH);
      for (const s of [-1, 1]) {
        px.line(X + 11 + s * 4, Y + 7, X + 11 + s * 7, Y + 5, RED, 1);
        px.ellipse(X + 11 + s * 8, Y + 4.5, 1.7, 1.6, RED);
        px.line(X + 11 + s * 4, Y + 9, X + 11 + s * 7, Y + 11, RED, 1);
        px.line(X + 11 + s * 5, Y + 8, X + 11 + s * 8, Y + 9, RED, 1);
      }
      px.ellipse(X + 11, Y + 8, 5, 3, RED);
      px.rect(X + 8, Y + 6, 3, 1, COR);
      px.rect(X + 9, Y + 4, 1, 2, K); px.rect(X + 13, Y + 4, 1, 2, K);
    }
    if (k === "kite") {
      B(SKY);
      px.ellipse(X + 4, Y + 3, 3, 1.4, WH);
      px.poly([[X + 13, Y + 1], [X + 17, Y + 4], [X + 13, Y + 9], [X + 9, Y + 4]], RED);
      px.poly([[X + 13, Y + 1], [X + 13, Y + 4], [X + 9, Y + 4]], COR);
      px.poly([[X + 13, Y + 4], [X + 17, Y + 4], [X + 13, Y + 9]], YEL[1]);
      px.line(X + 12, Y + 9, X + 6, Y + 11, K, 1);
    }
    if (k === "tent") {
      B("#2a3a5c");
      px.ellipse(X + 18, Y + 3, 1.6, 1.6, YEL[2]);
      px.set(X + 3, Y + 2, WH); px.set(X + 6, Y + 5, WH); px.set(X + 14, Y + 1, WH);
      px.rect(X, Y + 10, 22, 2, GR0);
      px.poly([[X + 3, Y + 11], [X + 10, Y + 2], [X + 18, Y + 11]], YEL[1]);
      px.poly([[X + 10, Y + 2], [X + 18, Y + 11], [X + 14, Y + 11]], YEL[0]);
      px.poly([[X + 7, Y + 11], [X + 10, Y + 5], [X + 12, Y + 11]], WD2);
    }
    if (k === "fish") {
      B(SEA);
      px.poly([[X + 13, Y + 6], [X + 18, Y + 2], [X + 18, Y + 10]], YEL[0]);
      px.ellipse(X + 9, Y + 6, 5.4, 3.6, YEL[1]);
      px.rect(X + 6, Y + 3, 5, 1, YEL[2]);
      px.rect(X + 9, Y + 3, 2, 7, WH);
      px.rect(X + 5, Y + 5, 2, 2, K);
      px.set(X + 2, Y + 3, SKY1); px.set(X + 1, Y + 1, SKY1);
    }
    if (k === "dog") {
      B(GR1);
      px.ellipse(X + 11, Y + 6, 5, 5, WD);
      px.ellipse(X + 5.5, Y + 5, 2, 4, WD2); px.ellipse(X + 16.5, Y + 5, 2, 4, WD2);
      px.ellipse(X + 11, Y + 8, 3, 2.4, WD1);
      px.rect(X + 8, Y + 4, 1, 2, K); px.rect(X + 14, Y + 4, 1, 2, K);
      px.rect(X + 10, Y + 6, 3, 2, K);
      px.rect(X + 10, Y + 9, 3, 2, COR);
    }
    if (k === "hill") {
      B(SKY);
      px.poly([[X + 1, Y + 12], [X + 8, Y + 2], [X + 15, Y + 12]], G0);
      px.poly([[X + 1, Y + 12], [X + 8, Y + 2], [X + 8, Y + 12]], G1);
      px.poly([[X + 6, Y + 5], [X + 8, Y + 1], [X + 10.5, Y + 5]], WH);
      px.poly([[X + 9, Y + 12], [X + 16, Y + 6], [X + 21, Y + 9], [X + 21, Y + 12]], GR);
    }
    if (k === "guitar") {
      B(SAND);
      px.rect(X + 11, Y + 5, 8, 2, WD2); px.rect(X + 18, Y + 4, 3, 4, WD2);
      px.ellipse(X + 5, Y + 6, 4, 4.4, WD); px.ellipse(X + 10, Y + 6, 3, 3.2, WD);
      px.rect(X + 3, Y + 3, 3, 1, WD1); px.rect(X + 9, Y + 3, 2, 1, WD1);
      px.ellipse(X + 9, Y + 6, 1.3, 1.3, K); px.rect(X + 4, Y + 5, 1, 3, K);
      px.rect(X + 5, Y + 6, 13, 1, G2);
    }
    if (k === "soup") {
      B(RED0);
      px.line(X + 12, Y + 4, X + 19, Y + 1, WD1, 1); px.line(X + 13, Y + 5, X + 20, Y + 2, WD1, 1);
      px.ellipse(X + 10, Y + 5, 7, 2, YEL[2]);
      px.rect(X + 6, Y + 4, 3, 1, YEL[1]); px.rect(X + 10, Y + 5, 3, 1, YEL[1]);
      px.poly([[X + 3, Y + 6], [X + 18, Y + 6], [X + 14, Y + 11], [X + 7, Y + 11]], WH);
      px.poly([[X + 14, Y + 6], [X + 18, Y + 6], [X + 14, Y + 11], [X + 12, Y + 11]], G2);
    }
  }
  const SLOTS = [[50, 6], [77, 6], [50, 23], [77, 23], [50, 40], [77, 40]];
  // the album, the same one in both scenes; fat is how many leaves are filled below the page
  function album(fat) {
    px.outlined(() => {
      rr(41, 1, 66, 59, 2, "#8a3440");
      px.rect(43, 1, 62, 1, "#b85560");
    });
    px.outlined(() => {
      for (let i = fat; i > 0; i--) px.rect(45 + i, 3 + i, 58, 53, i % 2 ? PAP2 : PAP);
      px.rect(45, 3, 58, 53, PAP);
      px.poly([[45, 3], [90, 3], [45, 48]], PAP1);
      px.rect(45, 3, 2, 53, PAP2);
      px.rect(45, 55, 58, 1, PAP2);
    });
    for (let y = 7; y < 56; y += 7) {
      px.rect(47, y, 1, 2, K);
      px.rect(41, y, 6, 1, G2); px.rect(41, y + 1, 6, 1, G0);
    }
    // the little corners that wait for photographs
    for (const [x, y] of SLOTS) for (const a of [0, 1]) for (const b of [0, 1]) {
      px.rect(a ? x + 21 : x, b ? y + 13 : y, 3, 1, PAP2);
      px.rect(a ? x + 23 : x, b ? y + 11 : y, 1, 3, PAP2);
    }
  }
  function stuck(k, x, y) {
    px.rect(R(x) + 1, R(y) + 15, 25, 1, PAP2);
    px.rect(R(x) + 25, R(y) + 1, 1, 14, PAP2);
    snap(k, x, y);
  }
  // a photograph slides in from the right to its own place
  const slide = (x, q) => 109 + (x - 109) * (1 - (1 - q) * (1 - q));

  // ---------- 0: the same cake, cut in ten and cut in fifty ----------
  function cake(cx, cy, n, q, out) {
    const rx = 15, ry = 10, h = 6, IC = "#fdeec4", IC1 = "#ecc377", SP = "#e0a860", SP0 = "#b97d40", PL = "#e8ecf2", few = n < 20;
    px.ellipse(cx + 2, cy + h + 3, rx + 3, ry + 1, "#7d5230");
    px.outlined(() => {
      px.ellipse(cx, cy + h + 1, rx + 2.4, ry + 1.4, G1);
      px.ellipse(cx - 0.4, cy + h, rx + 2.2, ry + 1.2, PL);
    });
    const arc = u => R(ry * Math.sqrt(1 - (u / rx) * (u / rx)));
    px.outlined(() => {
      for (let u = -14; u <= 14; u++) {
        const e = arc(u), dark = u > 5;
        px.rect(cx + u, cy, 1, e + h, dark ? SP0 : SP);
        px.rect(cx + u, cy + e + 3, 1, 1, dark ? IC1 : IC);
        px.rect(cx + u, cy + e, 1, [2, 1, 2, 3, 2, 1][(u + 18) % 6], dark ? IC1 : IC);
      }
      for (let v = -10; v <= 10; v++) for (let u = -14; u <= 14; u++) {
        const r = Math.sqrt((u / rx) * (u / rx) + (v / ry) * (v / ry));
        if (r > 0.985) continue;
        const g = (Math.atan2(v / ry, u / rx) - Math.PI / 2) / (2 * Math.PI) + 0.5 / n, f = ((g % 1) + 1) % 1;
        const i = Math.floor(f * n), done = i < n * q, rim = r > 0.86;
        let c = rim ? WH : IC;
        if (done) { if (i % 2 === 1 && (few || r > 0.5)) c = IC1; }
        else if (rim && Math.floor(f * 36) % 3 === 0) c = IC1;
        px.set(cx + u, cy + v, c);
      }
    });
    if (out <= 0) return;
    const u0 = few ? -4 : 0, u1 = few ? 4 : 1;
    const top = u => few ? R(Math.abs(u) * 2.05) : (u ? 5 : 1);
    // the place it came from: sponge walls, and the plate below them
    for (let u = u0; u <= u1; u++)
      for (let y = top(u); y < arc(u) + h; y++) {
        const j = y - top(u);
        px.set(cx + u, cy + y, few ? (j >= h ? PL : j === 3 ? IC1 : u <= 0 ? SP0 : SP) : "#7d5230");
      }
    const dy = R(4 * out);
    px.outlined(() => {
      for (let u = u0; u <= u1; u++) {
        const a = cy + dy + top(u), b = cy + dy + arc(u), dark = few && u > 1;
        px.rect(cx + u, a, 1, Math.max(1, b - a), RED);
        px.rect(cx + u, b, 1, h, dark ? SP0 : SP);
        px.rect(cx + u, b, 1, 2, RED0);
        px.rect(cx + u, b + 3, 1, 1, dark ? IC1 : IC);
        if (few) px.set(cx + u, b - 1, COR);
      }
    }, few ? K : MOU);
    if (few) px.line(cx - 1, cy + dy + 4, cx - 2, cy + dy + 7, COR, 1);
  }
  if (scene === 0) {
    const WALL = "#2f4a6b";
    px.rect(0, 0, 107, 61, WALL);
    px.poly([[0, 34], [22, 19], [52, 19], [10, 47], [0, 47]], "#385779");
    px.poly([[54, 47], [82, 19], [107, 19], [107, 26], [86, 47]], "#385779");
    const c1 = E(0.06, 0.3), o1 = E(0.27, 0.36), c2 = E(0.4, 0.64), o2 = E(0.61, 0.72);
    body(11, 34, 0.6, YEL);
    body(63, 33, 0.6, NAV);
    px.rect(0, 47, 107, 14, WD);
    px.rect(0, 47, 107, 1, K);
    px.rect(0, 48, 107, 1, WD1);
    px.rect(0, 55, 107, 1, "#94632f");
    head(11, 34, 0.6, KID, { d: 0.7, look: [1, 0.6], mouth: o1 > 0.5 ? "grin" : "smile", raise: 1 });
    head(63, 33, 0.6, OLD, { d: 0.7, look: [1, 0.6], mouth: o2 > 0.5 ? "oh" : "smile", raise: o2 > 0.5 ? 1.8 : 0 });
    cake(37, 40, 10, c1, o1);
    cake(89, 40, 50, c2, o2);
    gripHand(14, 53, 0.6, YEL, -3, 66);
    gripHand(66, 53, 0.6, NAV, 51, 67);
    px.label("age 10", 37, 23);
    px.label("age 50", 89, 23);
    px.rect(0, 0, 107, 18, WALL);
    return;
  }

  // ---------- 1: a grown-up year, day upon day the same ----------
  if (scene === 1) {
    px.rect(0, 0, 107, 61, "#8fa3ad");
    px.poly([[0, 0], [30, 0], [0, 34]], "#a5b7bf");
    px.rect(0, 52, 107, 9, "#6d808b");
    px.outlined(() => { rr(-6, 17, 54, 50, 12, "#4f7468"); });
    px.rect(6, 18, 28, 1, "#7fa494");
    px.rect(0, 27, 2, 34, "#6a9080");
    const add = E(0.04, 0.36) * 6.4, go = E(0.44, 0.7);
    body(19, 27, 1, NAV);
    head(19, 27, 1, OLD, { d: 0.8, tip: 1, look: [1, 0.7], shut: 0.3, mouth: go > 0.8 ? "sad" : "flat", tilt: go > 0.6 ? 1 : 0, raise: go > 0.6 ? 0.8 : 0 });
    album(1);
    const end = SLOTS[2];
    SLOTS.forEach((s, i) => {
      const q = clamp(add - i);
      if (q <= 0) return;
      const x = slide(s[0], q), y = s[1];
      stuck("desk", x + (end[0] - x) * go, y + (end[1] - y) * go);
    });
    if (go > 0.97) stuck("desk", end[0], end[1]);
    gripHand(35, 47, 1, NAV, 7, 73);
    if (go > 0.95) px.label("one year", 89, 30);
    return;
  }

  // ---------- 2: a child's year in the same album ----------
  if (scene === 2) {
    px.rect(0, 0, 107, 61, SKY);
    px.ellipse(2, 2, 10, 10, SKY1);
    px.outlined(() => px.ellipse(2, 2, 7, 7, YEL[2]));
    px.rect(0, 35, 107, 11, SEA);
    for (let i = 0; i < 4; i++) px.rect(R(i * 13 - 3 + Math.sin(S * 0.9 + i) * 1.5), 37 + (i % 3) * 3, 6, 1, SKY);
    px.rect(0, 45, 107, 1, WH);
    px.rect(0, 46, 107, 15, SAND);
    const add = E(0.04, 0.66) * 6.4, n = Math.min(6, Math.floor(add)), A = ["ice", "crab", "kite", "tent", "fish", "dog"];
    const at = SLOTS[clamp(n, 0, 5)];
    body(19, 27, 1, YEL);
    head(19, 27, 1, KID, { d: 0.8, look: [1, clamp((at[1] - 24) / 17, -1, 1)], mouth: add > 0.8 ? "grin" : "oh", raise: 1.2 });
    album(1 + Math.min(2, Math.floor(n / 2)));
    A.forEach((k, i) => {
      const q = clamp(add - i);
      if (q > 0) stuck(k, slide(SLOTS[i][0], q), SLOTS[i][1]);
    });
    gripHand(35, 47, 1, YEL, 7, 73);
    return;
  }

  // ---------- 3: one bus, two windows ----------
  if (scene === 3) {
    const BUS = "#b8403c", BUS0 = RED0, BUS1 = COR, SEAT = "#35568a", SEAT1 = NAV[2];
    // the child's window: everything sharp
    px.rect(0, 0, 52, 36, SKY);
    const roll = (x, v, span) => ((x - S * v) % span + span) % span - 20;
    for (let i = 0; i < 2; i++) { const u = roll(i * 48 + 30, 3, 96); px.ellipse(u, 9, 7, 2.4, WH); px.ellipse(u - 2, 7, 4, 2.4, WH); }
    for (let i = 0; i < 3; i++) px.ellipse(roll(i * 36, 5, 108), 26, 20, 7, GR1);
    px.rect(0, 25, 52, 11, GR);
    for (let i = 0; i < 3; i++) {
      const u = roll(i * 36 + 14, 11, 108);
      px.outlined(() => { px.ellipse(u, 23, 6, 4.4, GR0); px.ellipse(u - 1.4, 22, 3.6, 2.4, GR); });
    }
    // the kite hangs in view for a good while, then is left behind
    const kx = 40 - 23 * clamp(t / 0.35) - 40 * E(0.34, 0.5), ky = 14 + Math.sin(S * 2) * 0.8;
    if (kx > -14) {
      px.outlined(() => {
        px.poly([[kx, ky - 8], [kx + 7, ky - 1], [kx, ky + 9], [kx - 7, ky - 1]], RED);
        px.poly([[kx, ky - 8], [kx, ky - 1], [kx - 7, ky - 1]], COR);
        px.poly([[kx, ky - 1], [kx + 7, ky - 1], [kx, ky + 9]], YEL[1]);
      });
      px.line(R(kx + 1), R(ky + 10), R(kx + 4), R(ky + 13), K, 1);
      px.line(R(kx + 4), R(ky + 13), R(kx + 10), R(ky + 14), K, 1);
    }
    const dx = -22 + 48 * E(0.42, 0.78), run = S * 9, dy = 15.5 + Math.sin(run) * 0.6, FUR = [WD2, WD, WD1];
    if (dx > -20) {
      px.outlined(() => {
        limb(dx - 10, dy - 2, 1.5, dx - 15, dy - 6 + Math.sin(S * 7), 1.2, FUR);
        for (const [a, p] of [[-9, 0], [-6, 2.6], [4, 1.6], [7, 4.2]]) limb(dx + a, dy + 2, 1.9, dx + a + 3.4 * Math.sin(run + p), dy + 8.5, 1.4, FUR);
        limb(dx - 8, dy, 4, dx + 5, dy - 0.5, 4.5, FUR);
        limb(dx + 6, dy - 2, 3.4, dx + 10, dy - 5, 3.8, FUR);
        px.ellipse(dx + 14, dy - 3.6, 3, 2.1, WD1);
      });
      px.ellipse(dx + 7.4, dy - 4, 1.7, 3.2, WD2);
      px.rect(R(dx + 11), R(dy - 7), 2, 2, K);
      px.rect(R(dx + 16), R(dy - 5), 2, 2, K);
      px.line(R(dx + 5), R(dy - 3), R(dx + 8), R(dy + 1), RED, 1);
    }
    px.line(5, 13, 12, 6, SKY1, 1); px.line(5, 17, 9, 13, SKY1, 1);
    // the grown-up's window: the same sky and grass, smeared
    px.rect(52, 0, 55, 25, "#b7c8d2");
    px.rect(52, 24, 55, 12, "#93b08a");
    for (let i = 0; i < 58; i++) {
      const row = 5 + (i % 29), u = ((rnd(i) * 100 - S * 46) % 100 + 100) % 100 + 25, w = 12 + 20 * rnd(i + 70);
      const x0 = Math.max(55, R(u)), x1 = Math.min(105, R(u + w));
      if (x1 > x0) px.rect(x0, row, x1 - x0, 1, row < 22 ? [SKY1, "#a3b6c2", i % 2 ? "#c49a94" : "#a3b6c2"][i % 3] : ["#7f9f78", "#93b08a", row < 27 ? "#7f9f78" : "#b7c8d2"][i % 3]);
    }
    // the side of the bus round the glass
    px.rect(0, 0, 107, 4, BUS); px.rect(0, 0, 3, 61, BUS); px.rect(50, 0, 7, 61, BUS); px.rect(104, 0, 3, 61, BUS); px.rect(0, 35, 107, 26, BUS);
    for (const x of [3, 57]) {
      px.rect(x, 4, 47, 1, K); px.rect(x, 34, 47, 1, K); px.rect(x, 4, 1, 31, K); px.rect(x + 46, 4, 1, 31, K);
      px.set(x + 1, 5, K); px.set(x + 45, 5, K); px.set(x + 1, 33, K); px.set(x + 45, 33, K);
      px.rect(x, 35, 47, 1, BUS1);
    }
    px.rect(0, 1, 107, 1, BUS1);
    px.rect(0, 38, 107, 1, BUS0);
    for (const x of [1, 58]) {
      px.outlined(() => { rr(x, 42, 48, 30, 5, SEAT); px.rect(x + 5, 42, 38, 1, SEAT1); });
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) px.rect(x + 3 + i * 6 + (j % 2) * 3, 46 + j * 4, 2, 1, j % 2 ? SEAT1 : YEL[1]);
    }
    px.outlined(() => { px.rect(52, -1, 3, 64, YEL[1]); px.rect(52, -1, 1, 64, YEL[2]); px.rect(54, -1, 1, 64, YEL[0]); });
    px.outlined(() => { rr(51, 41, 5, 6, 1, RED); px.rect(52, 42, 2, 1, COR); });
    // the child follows each thing with eyes and finger
    const seen = t < 0.45 ? kx : dx + 6, near = clamp((seen - 18) / 24, -1, 1);
    body(17, 46, 0.85, YEL);
    head(17, 46, 0.85, KID, { d: 0.5 + 0.25 * near, tip: -0.8, look: [near, -1], mouth: "grin", raise: 1.4 });
    px.outlined(() => {
      limb(45, 48, 3.6, 45, 42, 4.4, SK);
      px.ellipse(45, 40, 4.8, 5, SK[0]); px.ellipse(44.5, 39.4, 4, 4.2, SK[1]);
      limb(42, 38, 2.1, 40, 28, 1.8, SK);
      for (let i = 0; i < 3; i++) limb(44.4 + i * 2.2, 36.6 + i * 0.6, 1.6, 44.2 + i * 2.1, 40 + i * 0.4, 1.5, SK);
      limb(41, 43, 1.8, 45, 42.4, 1.6, SK);
    });
    px.rect(43, 36, 1, 4, SK[4]); px.rect(46, 37, 1, 4, SK[4]); px.rect(48, 38, 1, 3, SK[4]);
    px.rect(40, 27, 1, 2, SK[3]);
    sleeve(43, 66, 5, 45, 48, 4.4, YEL);
    // the grown-up is somewhere else, cheek in hand
    body(84, 46, 0.85, NAV);
    head(84, 46, 0.85, OLD, { d: -0.6, tip: 1.2, look: [-0.5, 1], shut: 0.4, mouth: "flat", tilt: 0.8 });
    px.outlined(() => {
      limb(104, 63, 4.4, 99, 57, 4.6, SK);
      px.ellipse(98, 56, 4.6, 4.8, SK[0]); px.ellipse(97.4, 55.4, 3.8, 4, SK[1]);
      for (let i = 2; i >= 0; i--) limb(95.6 + i * 2.8, 54, 1.9, 94.4 + i * 3, [46.5, 45, 47][i], 1.6, SK);
      limb(96, 58.5, 1.9, 91, 59.5, 1.6, SK);
    });
    px.line(96, 47, 97, 54, SK[4], 1); px.line(99, 48, 100, 54, SK[4], 1);
    for (let i = 0; i < 3; i++) px.set(R(94 + i * 3), [46, 44, 46][i], SK[3]);
    sleeve(115, 73, 7, 104, 62, 5.4, NAV);
    px.outlined(() => { px.ellipse(70, 13, 9.6, 6, WH); px.ellipse(65, 14, 5.6, 5, WH); px.ellipse(76, 13, 5.6, 5, WH); });
    px.outlined(() => px.ellipse(77, 22, 1.9, 1.6, WH));
    px.outlined(() => px.rect(80, 26, 2, 1, WH));
    const dots = t > 0.85 ? 3 : Math.floor(S * 1.5) % 4;
    for (let i = 0; i < 3; i++) px.rect(63 + i * 6, 12, 3, 3, dots > i ? K : G2);
    return;
  }

  // ---------- 4: the clock crawls now; the year in the hand shrinks ----------
  if (scene === 4) {
    const W0 = "#b9a884", W1 = "#d8caa8", W2 = "#e8dcbf";
    px.rect(0, 0, 107, 61, W1);
    px.poly([[30, 0], [76, 0], [30, 46], [0, 46], [0, 30]], W2);
    px.rect(0, 50, 107, 11, W0); px.rect(0, 49, 107, 1, "#94835f");
    // the clock on the wall
    px.ellipse(18, 21, 13, 13, W0);
    px.outlined(() => { px.ellipse(16, 19, 12.6, 12.6, G0); px.ellipse(15.5, 18.4, 11.8, 11.8, G1); });
    px.ellipse(16, 19, 10.6, 10.6, G2); px.ellipse(15.6, 18.6, 10, 10, WH);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      px.rect(R(16 + 8.8 * Math.sin(a)), R(19 - 8.8 * Math.cos(a)), i % 3 ? 1 : 2, 1, K);
    }
    px.line(16, 19, 12, 16, K, 2);
    px.line(16, 19, 22, 16, K, 1);
    const a = 0.6 * t;
    px.line(16, 19, R(16 + 8 * Math.sin(a)), R(19 - 8 * Math.cos(a)), RED, 1);
    px.rect(15, 18, 3, 3, K); px.set(16, 19, RED);
    // the one who waits
    const turn = t > 0.47, s = E(0.4, 0.74), small = s > 0.75;
    body(44, 34, 0.9, NAV);
    head(44, 34, 0.9, OLD, turn
      ? { d: 0.75, look: [1, 0.4], mouth: small ? "oh" : "flat", raise: small ? 1.6 : 0.4, tilt: small ? 0.8 : 0 }
      : { d: -0.65, tip: -0.6, look: [-1, -1], shut: t > 0.44 ? 1 : 0.2, mouth: "sad", tilt: 1 });
    // the queue barrier, and what overtakes nobody
    px.outlined(() => { px.rect(-2, 54, 64, 4, "#3f6fb0"); px.rect(-2, 54, 64, 1, "#79a3d8"); px.rect(-2, 57, 64, 1, "#2c4f85"); });
    px.outlined(() => { px.rect(59, 50, 4, 14, G1); px.rect(59, 50, 1, 14, G2); px.rect(62, 50, 1, 14, G0); px.rect(58, 48, 6, 2, G0); });
    const sx = R(9 + 8 * t), sy = 53;
    px.outlined(() => {
      px.poly([[sx - 7, sy + 1], [sx + 10, sy + 1], [sx + 11, sy - 3], [sx + 9, sy - 5], [sx + 6, sy - 4], [sx + 5, sy - 2], [sx - 4, sy - 2]], SAND);
      px.rect(sx + 6, sy - 7, 1, 4, SAND); px.rect(sx + 10, sy - 7, 1, 4, SAND);
      px.ellipse(sx, sy - 4, 4.8, 4.4, WD2); px.ellipse(sx - 0.5, sy - 4.5, 4, 3.6, WD);
    });
    ring(sx, sy - 4, 2, WD1, 0.5);
    px.set(sx, sy - 4, WD2);
    px.set(sx + 6, sy - 7, K); px.set(sx + 10, sy - 7, K);
    // the year held up in the hand: twelve months, however small it gets
    const k = 1 - 0.75 * s, INK = "#6b5c40";
    const cw = Math.max(2, R(6 * k)), ch = Math.max(1, R(4 * k)), g = Math.max(1, R(2 * k)), hd = Math.max(2, R(5 * k));
    const W = 4 * cw + 5 * g, H = hd + 3 * ch + 4 * g, X = 82 - (W >> 1), Y = 45 - H;
    if (s > 0.15) {
      for (let i = 0; i < 34; i += 4) px.rect(65 + i, 20, Math.min(2, 34 - i), 1, INK);
      for (let i = 0; i < 25; i += 4) { px.rect(65, 20 + i, 1, 2, INK); px.rect(98, 20 + i, 1, 2, INK); }
    }
    px.outlined(() => {
      limb(92, 60, 7, 101, 66, 6, SK);
      px.ellipse(87, 58, 8.6, 7.6, SK[0]); px.ellipse(86.4, 57.4, 7.8, 6.8, SK[1]);
      limb(92, 54, 2.9, 92.4, 46.5, 2.6, SK);
      limb(92.4, 46.5, 2.6, 86, 44.5, 2.2, SK);
      for (let i = 2; i >= 0; i--) limb(93.6 - i * 0.6, 53.4 + i * 3.7, 2.4, 85 + i * 0.6, 53.8 + i * 3.5, 2.2, SK);
    });
    for (let i = 0; i < 2; i++) px.line(85, R(55.8 + i * 3.6), 94, R(55.6 + i * 3.6), SK[4], 1);
    px.rect(92, 49, 2, 1, SK[0]);
    for (let i = 0; i < 3; i++) px.rect(92, R(52.4 + i * 3.7), 2, 1, SK[3]);
    px.outlined(() => {
      px.rect(X, Y, W, H, WH);
      px.rect(X, Y, W, hd, RED);
      if (k > 0.5) { px.rect(X, Y, W, 1, COR); px.rect(X + W - 1, Y + hd, 1, H - hd, G2); }
    });
    for (let i = 0; i < 12; i++) px.rect(X + g + (i % 4) * (cw + g), Y + hd + g + Math.floor(i / 4) * (ch + g), cw, ch, k > 0.4 ? G1 : G0);
    px.outlined(() => {
      limb(82, 59, 3.4, 76, 52, 2.8, SK);
      limb(76, 52, 2.8, 79.6, 46, 2.3, SK);
    });
    px.rect(79, 44, 2, 2, SK[3]);
    px.rect(75, 51, 3, 1, SK[0]);
    sleeve(118, 78, 9, 102, 64, 7, NAV);
    if (s > 0.9) for (const q of [-1, 1]) {
      const ax = 82 + q * 6, ay = 32;
      px.line(82 + q * 12, 26, ax, ay, INK, 1);
      px.line(ax, ay, ax + q * 3, ay, INK, 1);
      px.line(ax, ay, ax, ay - 3, INK, 1);
    }
    px.label("now", 15, 39);
    px.label("looking back", 82, 10);
    return;
  }

  // ---------- 5: a new road, and new pictures on the line ----------
  const go = E(0.02, 0.9), off = go * 74, F = v => v - off * 0.45, N = v => v - off;
  px.rect(0, 0, 107, 61, SKY);
  for (const [cx, cy] of [[44, 27], [100, 25], [128, 29]]) { px.ellipse(F(cx), cy, 8, 2, SKY1); px.ellipse(F(cx) - 2, cy - 2, 4, 2, SKY1); }
  for (const [mx, h] of [[58, 18], [92, 22], [126, 16]]) {
    const u = F(mx);
    px.poly([[u - 26, 48], [u, 48 - h], [u + 26, 48]], NAV[2]);
    px.poly([[u - 26, 48], [u, 48 - h], [u + 3, 48]], "#a3b3c8");
    if (h > 20) px.poly([[u - 6, 48 - h + 5.4], [u, 48 - h], [u + 6, 48 - h + 5.4], [u + 2, 48 - h + 4], [u - 1, 48 - h + 7]], WH);
  }
  px.rect(0, 45, 107, 16, GR);
  px.rect(0, 45, 107, 1, GR1);
  // the sea at the end of the road
  const sea = R(N(142));
  if (sea < 114) {
    px.rect(sea, 38, 107, 16, SEA);
    px.rect(sea, 38, 107, 1, SKY1);
    px.poly([[sea - 7, 54], [sea, 38], [sea + 3, 46], [sea + 5, 54]], SAND);
    for (let i = 0; i < 5; i++) px.rect(R(sea + 8 + i * 8 + Math.sin(S + i) * 1.4), 42 + (i * 3) % 9, 5, 1, SKY);
    const b = R(N(165)), by = R(Math.sin(S * 1.6) * 0.7);
    px.outlined(() => {
      px.rect(b, 25 + by, 1, 15, WD2);
      px.poly([[b + 1, 26 + by], [b + 1, 38 + by], [b + 10, 38 + by]], WH);
      px.poly([[b - 1, 28 + by], [b - 1, 38 + by], [b - 7, 38 + by]], G2);
    });
    px.outlined(() => {
      px.poly([[b - 10, 41 + by], [b + 12, 41 + by], [b + 8, 47 + by], [b - 7, 47 + by]], RED);
      px.poly([[b - 8, 45 + by], [b + 10, 45 + by], [b + 8, 47 + by], [b - 7, 47 + by]], RED0);
      px.rect(b - 9, 41 + by, 20, 1, COR);
    });
  }
  px.rect(0, 54, 107, 7, SAND);
  px.rect(0, 54, 107, 1, WD1);
  for (let i = 0; i < 6; i++) {
    const u = R(N(36 + i * 17));
    px.rect(u + 1, 51, 1, 3, GR0);
    px.outlined(() => px.rect(u, 49, 3, 2, [RED, YEL[2], WH][i % 3]));
  }
  // the signpost where the road parts
  const sp = R(N(84));
  px.outlined(() => { px.rect(sp, 26, 3, 30, G2); px.rect(sp + 2, 26, 1, 30, G1); px.rect(sp, 24, 3, 2, K); });
  px.outlined(() => { px.poly([[sp + 3, 28], [sp + 15, 28], [sp + 19, 31], [sp + 15, 34], [sp + 3, 34]], WH); px.rect(sp + 3, 33, 12, 1, G1); });
  px.outlined(() => { px.poly([[sp, 36], [sp - 11, 36], [sp - 15, 39], [sp - 11, 42], [sp, 42]], G1); });

  // the bicycle, whole, seen from the side
  const FRM = [RED0, RED, COR], TRO = [WD2, "#86694a", "#ad8d66"], turnA = off / 10.5, BX = 22, BY = 50;
  px.rect(2, 58, 54, 3, WD1);
  for (const wx of [11, 46]) {
    const wy = 48;
    for (let i = 0; i < 4; i++) {
      const a = turnA + i * Math.PI / 4;
      px.line(R(wx - 8 * Math.cos(a)), R(wy - 8 * Math.sin(a)), R(wx + 8 * Math.cos(a)), R(wy + 8 * Math.sin(a)), G0, 1);
    }
    px.outlined(() => ring(wx, wy, 9.9, DK, 1.1));
    ring(wx, wy, 8, G1, 0.5);
    px.outlined(() => px.rect(wx - 1, wy - 1, 2, 2, G2));
  }
  // one leg: hip, knee that bends forwards, foot on the pedal
  const pa = off / 7 + 0.5, hip = [16, 41];
  function leg(a, c) {
    const fx = BX + 4 * Math.cos(a), fy = BY + 4 * Math.sin(a), ax = fx, ay = fy - 1;
    const ux = ax - hip[0], uy = ay - hip[1], D = Math.sqrt(ux * ux + uy * uy) || 1, h = Math.sqrt(Math.max(0, 81 - D * D / 4));
    const kx = (hip[0] + ax) / 2 + uy / D * h, ky = (hip[1] + ay) / 2 - ux / D * h;
    px.outlined(() => { px.rect(R(fx) - 2, R(fy), 6, 2, DK); px.rect(R(fx) - 1, R(fy) - 1, 3, 1, DK); });
    px.outlined(() => { limb(kx, ky, 2.6, ax, ay - 1, 1.9, c); limb(hip[0], hip[1], 3.4, kx, ky, 2.7, c); });
    px.rect(R(fx) - 1, R(fy), 4, 1, G0);
  }
  leg(pa + Math.PI, [WD2, WD2, TRO[1]]);
  px.outlined(() => {
    limb(11, 48, 1.2, BX, BY, 1.2, FRM);
    limb(11, 48, 1.1, 17, 43, 1.1, FRM);
    limb(17, 43, 1.3, BX, BY, 1.3, FRM);
    limb(18, 43, 1.3, 40, 39, 1.3, FRM);
    limb(BX, BY, 1.3, 41, 41, 1.3, FRM);
    limb(40, 37, 1.4, 46, 48, 1.2, FRM);
  });
  px.outlined(() => px.ellipse(BX, BY, 2.4, 2.4, G1));
  px.outlined(() => { px.rect(39, 32, 2, 5, G1); px.rect(39, 32, 1, 5, G2); });
  px.outlined(() => { px.rect(43, 35, 3, 4, YEL[2]); px.rect(42, 35, 1, 4, G0); });
  px.outlined(() => { px.poly([[9, 41], [21, 42], [21, 44], [14, 45], [9, 44]], DK); });

  // the rider, whole
  const hy = 19 + (t < 0.88 ? R(Math.sin(S * 2.5) * 0.5) : 0);
  px.outlined(() => px.rect(16, 27, 6, 4, SK[0]));
  px.outlined(() => {
    px.poly([[14, 29], [23, 29], [27, 32], [25, 41], [10, 42], [10, 33]], NAV[1]);
    px.poly([[23, 29], [27, 32], [25, 41], [20, 42], [22, 34]], NAV[0]);
    px.poly([[14, 30], [17, 30], [12, 35], [12, 41], [10, 41], [10, 33]], NAV[2]);
  });
  leg(pa, TRO);
  head(19, hy, 0.6, OLD, { d: 0.75, look: [1, -0.2], mouth: "grin", raise: 0.8 });
  // a cycle helmet over the grey hair
  const P = L => L.map(p => [19 + p[0] * 0.6, hy + p[1] * 0.6]);
  px.outlined(() => {
    px.poly(P([[-15.5, -5], [-15, -12], [-9, -18.5], [-2, -20.6], [3, -20.6], [9, -19], [15, -12], [17, -7], [6, -8], [-5, -7]]), YEL[1]);
    px.poly(P([[7, -19.5], [9, -19], [15, -12], [17, -7], [9, -8], [10, -13]]), YEL[0]);
    px.poly(P([[-13, -11], [-8, -17], [-3, -19], [-7, -14], [-11, -8]]), YEL[2]);
  });
  for (const v of [[[-1, -17], [-3, -12]], [[4, -17], [3, -12]], [[9, -15], [8, -11]]]) {
    const L = P(v);
    px.line(R(L[0][0]), R(L[0][1]), R(L[1][0]), R(L[1][1]), K, 1);
  }
  const ST = P([[-6, 8], [-2, 14]]);
  px.line(R(ST[0][0]), R(ST[0][1]), R(ST[1][0]), R(ST[1][1]), DK, 1);
  // handlebar, near arm, and a fist closed over the grip
  px.outlined(() => px.rect(33, 32, 8, 2, DK));
  px.outlined(() => {
    limb(18, 33, 3.4, 26, 38, 2.9, NAV);
    limb(26, 38, 2.9, 32, 35, 2.4, NAV);
  });
  px.line(24, 36, 26, 39, NAV[0], 1);
  px.outlined(() => { px.poly([[31, 32], [33, 32], [34, 37], [32, 38]], NAV[2]); });
  px.outlined(() => {
    px.ellipse(36, 33.6, 2.8, 2.8, SK[0]);
    px.rect(34, 31, 4, 5, SK[1]);
    px.rect(34, 31, 4, 1, SK[3]);
  });
  px.rect(35, 33, 1, 3, SK[4]); px.rect(37, 33, 1, 3, SK[4]);

  // new days, pegged up one by one
  px.line(0, 3, 106, 3, WD2, 1);
  px.line(0, 4, 106, 4, WD1, 1);
  ["hill", "guitar", "soup"].forEach((k, i) => {
    const q = E(0.2 + i * 0.2, 0.28 + i * 0.2);
    if (q <= 0) return;
    const X = 32 + i * 25;
    snap(k, X, 6 + (1 - q) * 18);
    if (q > 0.9) for (const u of [4, 18]) px.outlined(() => { px.rect(X + u, 2, 2, 5, YEL[1]); px.rect(X + u, 2, 1, 5, YEL[2]); });
  });
}
