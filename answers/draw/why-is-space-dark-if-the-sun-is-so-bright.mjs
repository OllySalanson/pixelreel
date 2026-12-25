// "Why is space dark if the Sun is so bright?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why is space dark if the Sun is so bright?', title = 'DARK SPACE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Space looks dark even though sunlight passes through it, because there\'s almost nothing there for light to bounce off. So that light never reaches your eyes.',
  'On Earth, air scatters sunlight in every direction. So the whole sky glows, even where you aren\'t looking at the Sun.',
  'In space there\'s next to no air, and hardly any dust either. So sunlight just travels straight on, instead of spreading out.',
  'A torch beam shows in dusty air because the dust catches the light. Remove the dust, and only the bright spot it hits remains.',
  'On the Moon, with no air at all, the daytime sky stays black. The ground shines where sunlight lands, but the sky itself stays dark.',
  'Your eyes work like a camera out there, catching light only from what it hits. If nothing bright is in view, you see darkness, even in sunshine.',
  'So darkness in space doesn\'t mean there\'s no sunlight. It just means there\'s nothing between you and the Sun to scatter that light toward you.'
];
export const seconds = [7.3, 7, 8.3, 7.4, 9.8, 8.4, 6.6];

export function draw(scene, t, px) {
  const K = "#1a1a24", W = "#ffffff", NT = "#0b0f1f", STAR = "#5f6c99";
  const S = px.seconds || 0, R = Math.round, E = (a, b) => px.ease(a, b);
  // light has the Sun's own colours everywhere
  const SUN = ["#e8912a", "#ffc23a", "#ffdc62", "#fff6cf"];
  const RED = ["#8f2a30", "#d8433e", "#f07c6c"];
  const SKY = ["#7cc6ee", "#a9dcf6", "#d6f0fb"];
  const HAIR = ["#241813", "#3d2a22", "#6b4a38", "#93694c"];
  // shade, base, light, blush
  const SKIN_A = ["#5e3422", "#8f5a38", "#b87a4e", "#a85a40"];
  const SKIN_G = ["#b87a4e", "#e0a878", "#f6cda0", "#e08a6c"];
  const SKIN_H = ["#c98868", "#f0b890", "#ffd8b8", "#ffe8dc", "#8e5a42"];
  const SUIT = ["#2b3146", "#98a2b8", "#e3e8f0", "#ffffff"];
  const TONGUE = RED[2];

  const hash = i => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };

  // ---------- shapes ----------
  function rr(x, y, w, h, r, c) {
    for (let i = 0; i < r; i++) {
      const q = r - i - 0.5, ins = R(r - Math.sqrt(r * r - q * q));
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
  // a rounded limb, lit from above and from the side f (1 is the left)
  function limb(x0, y0, r0, x1, y1, r1, k, f = 1) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.5 * f, y0 - 0.6, r0 - 0.8, x1 - 0.5 * f, y1 - 0.6, r1 - 0.8, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (-f * ux - uy < 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.5), R(y0 + uy * r0 * 0.5),
      R(x1 + ux * r1 * 0.5), R(y1 + uy * r1 * 0.5), k[2], 1);
  }
  // a small set of brushes round a point, which can be turned to face the other way
  function G(ox, oy, f) {
    const X = u => ox + f * u;
    return {
      r: (u, v, w, h, c) => px.rect(f > 0 ? ox + u : ox - u - w + 1, oy + v, w, h, c),
      e: (u, v, a, b, c) => px.ellipse(X(u), oy + v, a, b, c),
      p: (L, c) => px.poly(L.map(q => [X(q[0]), oy + q[1]]), c),
      l: (a, b, c, d, col, w) => px.line(R(X(a)), R(oy + b), R(X(c)), R(oy + d), col, w || 1),
      m: (a, b, r0, c, d, r1, k) => limb(X(a), oy + b, r0, X(c), oy + d, r1, k, f)
    };
  }
  // put a cell into shade by swapping its flat colour for the dark one in a table
  function dim(pick) {
    for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) {
      const map = pick(x, y);
      if (!map) continue;
      const c = map[String(px.get(x, y)).toLowerCase()];
      if (c) px.set(x, y, c);
    }
  }

  // ---------- the sky's things ----------
  function stars(n, x0, y0, w, h) {
    for (let i = 0; i < n; i++)
      px.set(R(x0 + hash(i) * w), R(y0 + hash(i + 50) * h), i % 4 ? STAR : W);
  }
  function sun(x, y, r, n, len) {
    px.outlined(() => {
      const h = Math.min(0.21, 2.3 / r);
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) * 2 * Math.PI / n;
        const v = r + (i % 2 ? len : len * 0.65) - 0.5 + 0.5 * Math.sin(S * 1.3 + i * 2);
        px.poly([[x + (r - 1) * Math.cos(a - h), y + (r - 1) * Math.sin(a - h)],
          [x + (r - 1) * Math.cos(a + h), y + (r - 1) * Math.sin(a + h)],
          [x + v * Math.cos(a), y + v * Math.sin(a)]], SUN[1]);
      }
      px.ellipse(x, y, r, r, SUN[0]);
    });
    px.ellipse(x, y, r - 1.3, r - 1.3, SUN[1]);
    px.ellipse(x - r * 0.05, y - r * 0.05, r * 0.76, r * 0.76, SUN[2]);
    px.ellipse(x - r * 0.1, y - r * 0.1, r * 0.48, r * 0.48, SUN[3]);
    if (r > 15) for (let i = 0; i < 16; i++) {
      const a = i * 0.79 + 0.2, q = i % 2 ? 0.86 : 0.64;
      px.rect(R(x + r * q * Math.cos(a)) - 1, R(y + r * q * Math.sin(a)), 3, 1, i % 2 ? SUN[0] : SUN[1]);
    }
  }
  // a straight ray of light, in long dashes that run from its start to its end; f is how far it has got
  function ray(x0, y0, x1, y1, f = 1, ph = 0, thin = false) {
    if (f <= 0) return;
    const dx = x1 - x0, dy = y1 - y0, flat = Math.abs(dx) >= Math.abs(dy);
    const n = Math.max(1, R(Math.max(Math.abs(dx), Math.abs(dy))));
    for (let i = 0; i <= n * f; i++) {
      const p = (((i - S * 26 + ph) % 18) + 18) % 18;
      if (p >= 13) continue;
      const x = R(x0 + dx * i / n), y = R(y0 + dy * i / n);
      if (thin) { px.set(x, y, SUN[0]); continue; }
      px.set(x, y, p >= 10 ? SUN[3] : SUN[2]);
      px.set(flat ? x : x + 1, flat ? y + 1 : y, SUN[0]);
    }
  }
  // the ray between two things, leaving out the room each of them takes up
  function link(p, q, ra, rb, f, ph, thin) {
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.sqrt(dx * dx + dy * dy) || 1;
    ray(p[0] + dx / L * ra, p[1] + dy / L * ra, q[0] - dx / L * rb, q[1] - dy / L * rb, f, ph, thin);
  }
  function glint(x, y) {
    const q = Math.sin(S * 3 + x) > 0 ? 2 : 1;
    px.rect(x - q, y, 2 * q + 1, 1, SUN[3]);
    px.rect(x, y - q, 1, 2 * q + 1, SUN[3]);
  }
  // a bit of air; when light strikes it, light leaves it every way at once
  function bit(x, y, lit, ph, far) {
    if (lit) {
      const r = 4 + ((S * 0.8 + ph) % 1) * far;
      for (let i = 0; i < 8; i++) {
        const c = Math.cos(i * Math.PI / 4), s = Math.sin(i * Math.PI / 4);
        px.line(R(x + r * c), R(y + r * s), R(x + (r + 2.6) * c), R(y + (r + 2.6) * s), SUN[0], 1);
      }
    }
    px.outlined(() => px.ellipse(x, y, 2, 2, lit ? SUN[3] : "#5b9be0"), "#274f8c");
    px.rect(x - 1, y - 1, 2, 1, lit ? W : SKY[1]);
    if (lit) px.rect(x, y + 2, 1, 1, SUN[1]);
  }
  function ball(x, y, r) {
    px.outlined(() => px.ellipse(x, y, r, r, "#4a1420"));
    px.ellipse(x - 0.1 * r, y - 0.14 * r, 0.86 * r, 0.84 * r, RED[0]);
    px.ellipse(x - 0.14 * r, y - 0.2 * r, 0.76 * r, 0.72 * r, RED[1]);
    px.ellipse(x - 0.24 * r, y - 0.36 * r, 0.48 * r, 0.42 * r, RED[2]);
    px.rect(R(x - 0.45 * r), R(y - 0.6 * r), r > 6 ? 3 : 2, r > 6 ? 2 : 1, W);
  }

  // ---------- faces: turned three-quarters to the left, lit from the left ----------
  function features(g, v0, sk, br, o) {
    const b = o.brow || 0, shut = (S + 0.5) % 3.3 < 0.15;
    // cheeks
    g.r(-11, v0 + 6, 2, 1, sk[3]);
    g.r(1, v0 + 6, 4, 2, sk[3]);
    g.r(1, v0 + 6, 2, 1, sk[2]);
    // nose
    g.r(-6, v0 + 2, 1, 3, sk[2]);
    g.r(-5, v0 + 5, 2, 1, sk[0]);
    g.r(-4, v0 + 4, 1, 1, sk[0]);
    for (const [u, w] of [[-10, 4], [-2, 5]]) {
      if (shut) { g.r(u, v0 + 3, w, 1, K); continue; }
      const off = R((o.lx || 0) * (w - 3)), v = v0 + 1, up = (o.ly || 0) < 0 ? 0 : 1;
      g.r(u, v, w, 4, W);
      g.r(u, v + 3, 1, 1, sk[1]);
      g.r(u + w - 1, v + 3, 1, 1, sk[1]);
      g.r(u + off, v + up, 3, 3, K);
      g.r(u + off, v + up, 1, 1, W);
      g.r(u, v0, w, 1, K);
    }
    g.r(-10, v0 - 2 - b, 4, 1, br);
    g.r(-11, v0 - 1 - b, 1, 1, br);
    g.r(-2, v0 - 2 - b, 5, 1, br);
    g.r(3, v0 - 1 - b, 1, 1, br);
    const m = v0 + 7, mouth = o.mouth || "smile";
    if (mouth === "flat") {
      g.r(-7, m + 1, 6, 1, K);
      g.r(-6, m + 3, 4, 1, sk[0]);
    } else if (mouth === "smile") {
      g.r(-7, m + 1, 6, 1, K);
      g.r(-8, m, 1, 1, K);
      g.r(-1, m, 1, 1, K);
      g.r(-6, m + 2, 4, 1, sk[3]);
    } else if (mouth === "oh") {
      g.r(-6, m, 3, 1, K);
      g.r(-7, m + 1, 5, 2, K);
      g.r(-6, m + 3, 3, 1, K);
      g.r(-6, m + 2, 3, 1, TONGUE);
    } else {
      g.r(-9, m, 10, 1, K);
      g.r(-8, m + 1, 8, 1, K);
      g.r(-7, m + 1, 6, 1, W);
      g.r(-7, m + 2, 6, 1, K);
      g.r(-6, m + 2, 4, 1, TONGUE);
      g.r(-6, m + 3, 4, 1, K);
    }
  }

  // ---------- the astronaut: (ox, oy) is the middle of the helmet ----------
  function astro(ox, oy, f, o) {
    const g = G(ox, oy, f), D = SUIT[0], M = SUIT[1], B = SUIT[2], H = SUIT[3], sk = SKIN_A;
    // the pack on the back
    px.outlined(() => g.p([[-17, 12], [-15, 8], [16, 8], [18, 12], [18, 38], [-17, 38]], M));
    g.p([[9, 8], [16, 8], [18, 12], [18, 38], [9, 38]], D);
    // shoulders and chest
    px.outlined(() => g.p([[-10, 14], [10, 14], [19, 19], [24, 28], [26, 48], [-26, 48], [-23, 28], [-18, 19]], B));
    g.p([[3, 14], [10, 14], [19, 19], [24, 28], [26, 48], [6, 48], [8, 32], [7, 22]], M);
    g.p([[7, 14], [10, 14], [19, 19], [24, 28], [26, 48], [10, 48], [12, 32], [11, 22]], D);
    g.p([[-17, 20], [-11, 17], [-9, 19], [-15, 24], [-19, 34], [-22, 30]], H);
    g.l(-14, 27, -15, 48, M);
    g.l(15, 27, 16, 48, K);
    g.p([[-22, 29], [-15, 30], [-15, 32], [-23, 31]], RED[1]);
    g.l(-10, 21, -6, 23, M);
    // the box on the chest
    if (oy < 35) {
      px.outlined(() => g.r(-9, 23, 15, 14, "#4a70ad"));
      g.r(-9, 23, 15, 1, "#86aee0");
      g.r(-9, 23, 1, 14, "#86aee0");
      g.r(-6, 26, 3, 3, RED[1]);
      g.r(-6, 26, 1, 1, RED[2]);
      g.r(-1, 26, 3, 3, "#3fae5a");
      g.r(-6, 31, 9, 2, K);
    }
    // an arm held up into the light
    if (o.hand) {
      const [a, b] = o.hand, k = [M, B, H];
      px.outlined(() => g.m(a + 1, b + 11, 5, a + 9, b + 27, 6.5, k));
      g.l(a + 1, b + 14, a + 6, b + 13, M);
      px.outlined(() => g.p([[a - 5, b + 5], [a + 5, b + 5], [a + 6, b + 9], [a - 4, b + 9]], RED[1]));
      g.l(a - 4, b + 6, a - 1, b + 6, RED[2]);
      g.l(a + 3, b + 8, a + 5, b + 8, RED[0]);
      px.outlined(() => {
        g.m(a - 7, b - 9, 1.8, a - 4, b - 3, 2, k);
        g.m(a - 2.5, b - 11, 1.8, a - 1.5, b - 4, 2, k);
        g.m(a + 2, b - 11, 1.8, a + 1.5, b - 4, 2, k);
        g.m(a + 6.5, b - 9, 1.8, a + 4, b - 3, 2, k);
        g.m(a + 9.5, b - 2, 1.9, a + 4, b + 2, 2.2, k);
        g.e(a, b, 5.8, 5.4, M);
        g.e(a - 0.7, b - 0.5, 5, 4.8, B);
      });
      g.e(a - 2.5, b - 1, 2, 1.6, H);
      g.l(a - 3, b + 2, a + 2, b + 1, M);
      g.l(a + 2, b + 1, a + 3, b + 4, M);
      g.l(a - 6, b - 6, a - 5, b - 6, M);
      g.l(a - 2, b - 7, a - 1, b - 7, M);
      g.l(a + 2, b - 7, a + 3, b - 7, M);
      g.l(a + 5, b - 6, a + 6, b - 6, M);
    }
    // neck ring
    px.outlined(() => g.e(0, 15.5, 12, 3, M));
    g.l(-9, 17, -3, 18, H);
    g.l(5, 18, 10, 17, D);
    // helmet
    px.outlined(() => g.e(0, 0, 17, 16.5, D));
    g.e(-1.6, -0.6, 15.2, 15.6, M);
    g.e(-2.6, -1, 14.1, 15, B);
    g.e(-4, -4.5, 10.6, 10.6, H);
    px.outlined(() => g.e(14, 3, 2, 4, M));
    g.r(14, 1, 2, 5, D);
    // the glass
    g.e(-1.5, 1, 14.2, 13.2, K);
    g.e(-1.5, 1, 13.2, 12.2, M);
    g.e(-1.5, 1, 12.4, 11.4, "#2c4277");
    g.e(-2.3, 1.4, 11.3, 10.8, "#18244a");
    // the face inside it
    g.e(-1, 0, 10, 9.6, HAIR[0]);
    g.l(-7, -7, -3, -8, HAIR[2]);
    g.l(0, -8, 3, -7, HAIR[2]);
    g.e(7.5, 3, 1.7, 2.4, sk[0]);
    g.e(-2.2, 3, 9.2, 9, sk[0]);
    g.e(-3, 2.6, 8.4, 8.6, sk[1]);
    g.e(-5.5, -3.4, 3.6, 1.4, sk[2]);
    features(g, 0, sk, HAIR[0], o);
    // what shines back off the glass
    g.l(-12, -3, -8, -7, SKY[1], 2);
    g.r(-13, 0, 1, 3, SKY[1]);
    g.l(8, -5, 9, -1, STAR);
  }

  // ---------- the girl: (ox, oy) is the middle of the head ----------
  function girl(ox, oy, f, o) {
    const g = G(ox, oy, f), sk = SKIN_G;
    // long hair behind
    px.outlined(() => {
      g.e(2, -2, 15.5, 14.5, HAIR[0]);
      g.p([[-12, 0], [17, 0], [20, 14], [21, 30], [8, 34], [-11, 27], [-13, 12]], HAIR[0]);
    });
    // jumper
    px.outlined(() => g.p([[-8, 16], [9, 16], [18, 19], [24, 27], [27, 45], [-25, 45], [-22, 27], [-16, 19]], RED[1]));
    g.p([[11, 17], [18, 19], [24, 27], [27, 45], [13, 45], [12, 30]], RED[0]);
    g.p([[-16, 21], [-10, 18], [-12, 22], [-17, 30], [-19, 38], [-21, 28]], RED[2]);
    g.l(-13, 28, -14, 45, RED[0]);
    g.l(-10, 24, -5, 26, RED[0]);
    g.e(0.5, 17, 8.5, 3.8, RED[0]);
    g.e(0.5, 16, 6.4, 3, sk[0]);
    g.p([[-5, 9], [6, 9], [6, 17], [-5, 17]], sk[0]);
    // a lock in front of the shoulder
    px.outlined(() => g.p([[10, 4], [17, 1], [20, 14], [20, 27], [16, 32], [12, 26], [12, 14]], HAIR[1]));
    g.p([[17, 6], [20, 14], [20, 27], [17, 30]], HAIR[0]);
    g.l(13, 14, 14, 25, HAIR[2]);
    // face
    px.outlined(() => g.e(-1.5, 1.5, 10.8, 12, sk[0]));
    g.e(-2.5, 1.1, 9.7, 11.4, sk[1]);
    g.e(-5, -4, 4.4, 2.2, sk[2]);
    // hair that frames it, parted at the side
    px.outlined(() => g.p([[-13, 3], [-13, -5], [-9, -12], [-2, -15], [7, -15], [14, -10], [16, -2], [15, 10],
      [11, 12], [10, 2], [7, -4], [0, -7], [-5, -9], [-9, -5], [-11, -1]], HAIR[1]));
    g.p([[13, -9], [16, -2], [15, 10], [12, 11], [13, 0]], HAIR[0]);
    g.l(-10, -7, -5, -12, HAIR[2], 2);
    g.l(-3, -12, 5, -13, HAIR[3], 2);
    g.l(5, -13, 10, -9, HAIR[2]);
    g.l(-4, -10, 3, -9, HAIR[0]);
    g.l(3, -9, 9, -4, HAIR[0]);
    g.l(12, 0, 12, 8, HAIR[2]);
    features(g, 1, sk, HAIR[0], o);
  }

  // ---------- the Moon's ground ----------
  function crater(x, y, r, c) {
    px.ellipse(x + r * 0.13, y + r * 0.08, r * 1.16, r * 0.44, c[1]);
    px.ellipse(x, y, r * 1.12, r * 0.42, c[0]);
    px.ellipse(x, y, r * 0.9, r * 0.3, NT);
    px.ellipse(x + r * 0.25, y + r * 0.06, r * 0.63, r * 0.22, c[1]);
    px.ellipse(x + r * 0.42, y + r * 0.08, r * 0.4, r * 0.14, c[2]);
  }

  // =====================================================================
  if (scene === 0) {
    // rays cross the black and leave it black; they show where they land
    px.rect(0, 0, 107, 61, NT);
    stars(16, 26, 22, 80, 36);
    ray(8, 25, 108, 18, 1, 0);
    ray(12, 34, 60, 32, 1, 7);
    ray(14, 46, 38, 47, 1, 13);
    ray(12, 54, 39, 58, 1, 4);
    sun(-5, 42, 20, 20, 5);
    const bob = Math.sin(S * 1.2) > 0 ? 1 : 0;
    astro(77, 40 + bob, 1, { hand: [-31, 8], lx: 0, brow: t > 0.6 ? 1 : 0, mouth: t > 0.45 ? "grin" : "smile" });
    glint(61, 32 + bob);
    glint(40, 47 + bob);
    return;
  }

  if (scene === 1) {
    // each bit of air that is struck sends light every way, and daylight spreads from it
    const HILL = "#7fb39a", FIELD = "#5f9e4a", HEDGE = "#3f7a42", MEAD = "#8dc66e", TRUNK = "#7a5236", MID = "#4f8dbd";
    px.rect(0, 0, 107, 18, SKY[0]);
    px.rect(0, 18, 107, 15, SKY[1]);
    px.rect(0, 33, 107, 28, SKY[2]);
    px.poly([[-2, 47], [16, 42], [44, 46], [64, 41], [86, 46], [109, 43], [109, 63], [-2, 63]], HILL);
    px.poly([[-2, 50], [30, 49], [60, 47], [90, 50], [109, 48], [109, 63], [-2, 63]], FIELD);
    for (let i = 0; i < 12; i++) px.ellipse(46 + i * 5, 51 + (i % 3 === 0 ? 1 : 0), 3, 2, HEDGE);
    px.poly([[-2, 54], [40, 53], [75, 52], [109, 55], [109, 63], [-2, 63]], MEAD);
    px.ellipse(90, 58, 10, 1.6, FIELD);
    for (let i = 0; i < 9; i++) px.rect(R(54 + hash(i) * 50), R(55 + hash(i + 9) * 5), 1, 2, FIELD);
    px.outlined(() => px.poly([[98, 50], [102, 50], [103, 58], [97, 58]], TRUNK));
    px.outlined(() => {
      px.ellipse(100, 47, 8, 6, HEDGE);
      px.ellipse(95, 49, 5, 4, HEDGE);
    });
    px.ellipse(101, 46, 6, 4.4, FIELD);
    px.ellipse(103, 44, 3, 1.8, MEAD);
    girl(26, 33, -1, { lx: 0.5, ly: -1, brow: 1, mouth: t > 0.6 ? "grin" : "oh" });

    const A = [[60, 9], [58, 29], [77, 39], [38, 6], [12, 8]], from = [0.14, 0.14, 0.14, 0.23, 0.3];
    if (t < 0.7) {
      const night = {
        [SKY[0]]: "#1c3358", [SKY[1]]: "#223d66", [SKY[2]]: "#2a4872",
        [HILL]: "#33566b", [FIELD]: "#2c5348", [HEDGE]: "#1f3d3c", [MEAD]: "#3c6650", [TRUNK]: HAIR[1],
        [SKIN_G[0]]: HAIR[2], [SKIN_G[1]]: SKIN_G[0], [SKIN_G[2]]: SKIN_G[1], [SKIN_G[3]]: SKIN_G[0],
        [RED[1]]: "#b0353a", [RED[2]]: RED[1], [HAIR[2]]: HAIR[1], [HAIR[3]]: HAIR[2]
      };
      const dusk = Object.assign({}, night, { [SKY[0]]: MID, [SKY[1]]: MID, [SKY[2]]: MID });
      const rad = from.map(s => -6 + 74 * E(s, 0.62));
      dim((x, y) => {
        let d = 999;
        for (let i = 0; i < 5; i++) {
          const u = x - A[i][0], v = y - A[i][1];
          d = Math.min(d, Math.sqrt(u * u + v * v) - rad[i]);
        }
        return d < 0 ? null : d < 5 ? dusk : night;
      });
    }
    const a = E(0.02, 0.14), b = E(0.15, 0.24), c = E(0.24, 0.32), C = [93, 12];
    link(C, A[0], 13, 4, a, 0);
    link(C, A[1], 13, 4, a, 6);
    link(C, A[2], 13, 4, a, 12);
    link(A[0], A[3], 4, 4, b, 3, true);
    link(A[1], [41, 34], 4, 0, b, 9, true);
    link(A[3], A[4], 4, 4, c, 5, true);
    sun(C[0], C[1], 11, 14, 5);
    const lit = [a > 0.9, a > 0.9, a > 0.9, b > 0.9, c > 0.9];
    A.forEach((p, i) => bit(p[0], p[1], lit[i], i * 0.37, 4));
    if (t > 0.3) px.label("air", 96, 35);
    return;
  }

  if (scene === 2) {
    // the same view with the air taken away: every ray runs straight on and out of the picture
    px.rect(0, 0, 107, 61, NT);
    stars(20, 44, 1, 62, 58);
    const go = E(0.02, 0.4), C = [93, 12];
    [[18, -2], [-3, 15], [50, 62], [72, 62], [92, 62], [110, 50]].forEach((q, i) => link(C, q, 12, 0, go, i * 5));
    sun(C[0], C[1], 11, 14, 5);
    astro(25, 36 + (Math.sin(S * 1.2) > 0 ? 1 : 0), -1, { lx: 0.4, ly: -1, brow: 1, mouth: t > 0.75 ? "smile" : "oh" });
    if (t > 0.4) px.label("straight past", 60, 24);
    return;
  }

  if (scene === 3) {
    // dust makes the beam; hoover up the dust and only the cat is lit
    const WALL = "#2a2740", GAP = "#211e33", EDGE = "#36324f", FL = "#3f3342", FL1 = "#54444f";
    const clean = E(0.48, 0.68), h = E(0.34, 0.46);
    px.rect(0, 0, 107, 61, WALL);
    for (const y of [11, 23, 35, 47]) { px.rect(0, y, 107, 1, GAP); px.rect(0, y + 1, 107, 1, EDGE); }
    // a shelf with old tins
    px.rect(5, 7, 8, 8, FL); px.rect(5, 7, 8, 1, FL1); px.rect(5, 7, 1, 8, FL1);
    px.rect(16, 9, 6, 6, EDGE); px.rect(16, 9, 6, 1, FL1);
    px.rect(2, 15, 27, 2, FL1); px.rect(2, 17, 27, 1, GAP);
    // floorboards
    px.rect(0, 50, 107, 11, FL);
    px.rect(0, 50, 107, 1, FL1);
    for (let i = 0; i < 6; i++) px.line(10 + i * 20, 51, i * 24 - 4, 61, GAP, 1);
    // the beam, only as strong as the dust in it
    if (clean < 0.95) {
      const c = clean < 0.35 ? ["#6a6048", "#8a7c52"] : clean < 0.7 ? ["#4b4448", "#5a5049"] : ["#332f45", "#3b364a"];
      px.poly([[41, 23], [90, 8], [90, 50], [41, 39]], c[0]);
      px.poly([[41, 26], [90, 16], [90, 42], [41, 36]], c[1]);
    }
    // the patch of light on the wall and floor, with the cat's shadow in it
    px.ellipse(90, 29, 21, 21, SUN[0]);
    px.ellipse(90, 29, 20, 20, "#ffe9a0");
    for (const y of [11, 23, 35, 47]) {
      const w = Math.floor(Math.sqrt(400 - (y - 29) * (y - 29))) - 1;
      px.rect(90 - w, y, 2 * w, 1, "#d3a050");
    }
    for (let y = 11; y < 49; y++) for (let x = 84; x < 107; x++) {
      if ((x - 90) * (x - 90) + (y - 29) * (y - 29) > 370) continue;
      const a = (x - 94) / 13, b = (y - 26) / 11, c = (x - 97) / 11, d = (y - 47) / 13;
      if (a * a + b * b < 1 || c * c + d * d < 1) px.set(x, y, "#d3a050");
    }
    px.ellipse(87, 56, 18, 4, "#d3a050");
    px.ellipse(98, 58, 10, 2.4, GAP);
    // the dust
    for (let i = 0; i < 85; i++) {
      const x0 = 2 + hash(i) * 74, y0 = 3 + hash(i + 100) * 46;
      const q = Math.max(0, Math.min(1, clean * 1.6 - hash(i + 200) * 0.6));
      if (q >= 1) continue;
      const x = R(x0 + (65 - x0) * q + Math.sin(S * 0.8 + i)), y = R(y0 + (40 - y0) * q + Math.cos(S * 0.7 + i * 2));
      if ((x - 90) * (x - 90) + (y - 29) * (y - 29) < 460) continue;
      const inside = x > 41 && y > 23 - (x - 41) * 0.3 && y < 38 + (x - 41) * 0.23;
      const big = i % 3 === 0 ? 2 : 1;
      px.rect(x, y, big, i % 6 === 0 ? 2 : 1, inside && clean < 0.7 ? SUN[3] : "#6d6a86");
    }
    // the cat
    const C = ["#a8541c", "#e08a35", "#f7b564", "#fbe6c8"], tail = R(Math.sin(S * 1.1));
    px.outlined(() => {
      limb(97, 56, 2.8, 103, 51, 2.6, C);
      limb(103, 51, 2.6, 103 + tail, 43, 2.2, C);
    });
    px.outlined(() => {
      px.ellipse(94, 51, 8.5, 7.5, C[0]);
      px.ellipse(87, 46, 10, 11, C[0]);
      px.rect(79, 44, 6, 13, C[1]);
      px.rect(87, 44, 6, 13, C[0]);
      px.ellipse(82, 57, 4, 2.4, C[1]);
      px.ellipse(90, 57, 4, 2.4, C[1]);
    });
    px.ellipse(84, 45, 6.5, 9, C[1]);
    px.poly([[80, 37], [90, 37], [88, 46], [85, 50], [81, 45]], C[3]);
    px.rect(79, 46, 2, 9, C[2]);
    px.rect(87, 48, 3, 8, C[1]);
    px.rect(85, 50, 1, 8, K);
    px.rect(80, 57, 1, 2, K); px.rect(83, 57, 1, 2, K); px.rect(89, 57, 1, 2, K); px.rect(92, 57, 1, 2, K);
    px.line(97, 46, 94, 48, C[1], 1); px.line(100, 50, 96, 51, C[1], 1);
    px.outlined(() => {
      px.poly([[74, 23], [74, 8], [84, 16]], C[1]);
      px.poly([[88, 16], [98, 8], [98, 23]], C[0]);
      px.ellipse(86, 25, 13, 10.5, C[0]);
      px.ellipse(86, 29, 13, 7.6, C[0]);
    });
    px.ellipse(84.6, 25, 11.4, 9.8, C[1]);
    px.ellipse(84.6, 28.6, 11.4, 7, C[1]);
    px.poly([[76, 19], [76, 12], [81, 16]], SKIN_H[0]);
    px.poly([[91, 16], [96, 12], [96, 19]], SKIN_H[0]);
    px.ellipse(78, 20, 3, 1.8, C[2]);
    px.ellipse(76, 30, 2.4, 2.6, C[2]);
    px.rect(85, 15, 2, 6, C[0]); px.rect(81, 16, 2, 4, C[0]); px.rect(89, 16, 2, 4, C[0]);
    px.line(95, 30, 97, 29, C[0], 1);
    const EYE = ["..kkk..", ".kgggk.", "kgwkggk", "kggkggk", "kggkggk", ".kgkgk.", "..kkk.."];
    for (const x of [77, 88]) px.sprite(EYE, x, 22, { k: K, g: "#a8e06a", w: W });
    px.ellipse(83.4, 31.4, 3.4, 2.6, C[3]);
    px.ellipse(88.6, 31.4, 3.4, 2.6, C[3]);
    px.poly([[84, 28], [88, 28], [86, 30]], "#d86a6a");
    px.rect(86, 30, 1, 2, K);
    px.rect(83, 32, 3, 1, K); px.rect(87, 32, 3, 1, K);
    px.line(79, 31, 70, 29, C[0], 1); px.line(79, 33, 70, 34, C[0], 1);
    px.line(93, 31, 102, 29, C[3], 1); px.line(93, 33, 102, 34, C[3], 1);
    // the hoover, its ribbed hose and its nozzle
    if (h > 0) {
      const x = R(-78 * (1 - h));
      px.ellipse(x + 48, 60, 18, 1.6, GAP);
      px.outlined(() => {
        cap(x + 53, 52, 2.2, x + 59, 57, 2.2, SUIT[1]);
        cap(x + 59, 57, 2.2, x + 64, 57, 2.2, SUIT[1]);
        cap(x + 64, 57, 2.2, x + 66, 54, 2.2, SUIT[1]);
        cap(x + 66, 54, 2.2, x + 66, 48, 2.2, SUIT[1]);
      });
      px.rect(x + 65, 48, 1, 7, SUIT[2]);
      for (let i = 0; i < 3; i++) px.rect(x + 64, 50 + i * 2, 5, 1, SUIT[0]);
      for (let i = 0; i < 3; i++) px.rect(x + 59 + i * 2, 55, 1, 5, SUIT[0]);
      px.outlined(() => px.poly([[x + 57, 41], [x + 74, 41], [x + 69, 48], [x + 63, 48]], SUIT[1]));
      px.poly([[x + 69, 43], [x + 73, 43], [x + 69, 48], [x + 67, 48]], "#6d6a86");
      px.line(x + 60, 44, x + 63, 47, SUIT[2], 1);
      px.rect(x + 57, 41, 17, 1, SUIT[0]);
      px.rect(x + 58, 42, 15, 1, SUIT[2]);
      px.outlined(() => px.rect(x + 44, 45, 8, 2, SUIT[0]));
      px.outlined(() => {
        px.ellipse(x + 46, 53.5, 11, 6.5, RED[0]);
        px.rect(x + 35, 53, 23, 5, RED[0]);
      });
      px.ellipse(x + 45, 52.6, 9.6, 5.2, RED[1]);
      px.ellipse(x + 42, 50, 4.6, 1.6, RED[2]);
      px.rect(x + 35, 54, 23, 1, K);
      for (const u of [39, 53]) {
        px.outlined(() => px.ellipse(x + u, 57, 3, 3, SUIT[0]));
        px.rect(x + u - 1, 56, 2, 2, SUIT[1]);
      }
    }
    // the torch in its hand
    const TB = ["#264f85", "#3f7fd0", "#86b4ee"];
    px.outlined(() => limb(-4, 38, 8, 9, 35, 7.5, SKIN_H));
    px.outlined(() => {
      px.rect(5, 26, 26, 11, TB[1]);
      px.poly([[30, 26], [37, 20], [37, 42], [30, 36]], TB[1]);
    });
    px.rect(5, 27, 25, 2, TB[2]);
    px.rect(5, 33, 25, 4, TB[0]);
    px.poly([[31, 34], [37, 36], [37, 42], [31, 37]], TB[0]);
    px.line(31, 26, 36, 22, TB[2], 2);
    px.rect(30, 26, 1, 11, K);
    px.outlined(() => px.rect(37, 19, 3, 24, SUIT[1]));
    px.rect(37, 20, 1, 12, SUIT[2]);
    px.rect(37, 37, 3, 6, SUIT[0]);
    px.rect(39, 21, 2, 20, SUN[3]);
    px.outlined(() => px.rect(22, 24, 5, 2, RED[1]));
    px.outlined(() => limb(5, 31, 3.6, 18, 24.5, 2.6, SKIN_H));
    px.rect(17, 22, 3, 2, SKIN_H[3]);
    px.line(11, 27, 12, 29, SKIN_H[0], 1);
    px.outlined(() => {
      for (let i = 3; i >= 0; i--) {
        const x = 11 + i * 4.8;
        limb(x, 31.5, 2.5, x, 40 - (i === 3 ? 1 : 0), 2.7, SKIN_H);
      }
      limb(4, 40, 4, 11, 41, 3, SKIN_H);
    });
    for (let i = 0; i < 4; i++) {
      const x = R(11 + i * 4.8);
      if (i < 3) px.rect(x + 2, 31, 1, 11, SKIN_H[4]);
      px.rect(x - 1, 30, 3, 2, SKIN_H[3]);
      px.rect(x - 1, 36, 2, 1, SKIN_H[0]);
    }
    const PU = ["#5a3a86", "#8a5bb5", "#b48ad6"];
    px.outlined(() => px.poly([[-3, 26], [5, 28], [6, 47], [-3, 50]], PU[1]));
    px.poly([[-3, 42], [6, 41], [6, 47], [-3, 50]], PU[0]);
    px.rect(0, 29, 4, 2, PU[2]);
    px.line(3, 30, 4, 45, PU[0], 1);
    if (t < 0.42) px.label("dust", 56, 8);
    if (t > 0.72) px.label("no dust", 56, 8);
    return;
  }

  if (scene === 4) {
    // the Sun climbs: light creeps down over everything, and the sky does nothing at all
    const up = E(0.04, 0.4), MOON = [W, "#a9acb6", "#e0e0dc"];
    px.rect(0, 0, 107, 61, NT);
    sun(14, 58 - 45 * up, 8, 14, 5);
    // the Earth, lit from the Sun's side
    px.outlined(() => px.ellipse(97, 12, 8, 8, "#16274a"));
    px.ellipse(95.4, 12, 6.3, 7.4, "#4f9ad8");
    px.poly([[91, 9], [95, 6], [98, 8], [96, 12], [93, 12]], "#5fb06a");
    px.poly([[94, 14], [98, 14], [97, 18], [95, 18]], "#5fb06a");
    px.rect(92, 7, 4, 1, W); px.rect(90, 13, 5, 1, W); px.rect(95, 16, 4, 1, W);
    // hills and plain, each hill black on the side away from the Sun
    px.outlined(() => px.poly([[-2, 42], [8, 38], [20, 41], [36, 35], [50, 40], [68, 37], [88, 41], [99, 37], [109, 40], [109, 63], [-2, 63]], MOON[2]));
    px.poly([[36, 35], [50, 40], [46, 43], [42, 40], [39, 41]], NT);
    px.poly([[8, 38], [20, 41], [16, 43], [12, 41], [10, 41]], NT);
    px.poly([[99, 37], [109, 40], [109, 43], [104, 42], [102, 40]], NT);
    px.line(25, 40, 34, 36, MOON[0], 2);
    px.line(0, 42, 6, 39, MOON[0], 2);
    px.line(92, 40, 97, 38, MOON[0], 2);
    crater(23, 52, 15, MOON);
    crater(5, 46, 4, MOON);
    crater(44, 59, 5, MOON);
    crater(99, 47, 5, MOON);
    // rocks, each with its hard black shadow
    px.poly([[46, 48], [54, 44], [72, 50], [66, 53], [50, 50]], NT);
    px.outlined(() => px.poly([[42, 48], [43, 42], [47, 39], [52, 41], [54, 46], [51, 49], [45, 50]], MOON[1]));
    px.poly([[43, 47], [44, 42], [47, 40], [49, 42], [47, 47]], MOON[0]);
    px.poly([[51, 41], [54, 46], [51, 49], [49, 49], [50, 45]], NT);
    px.outlined(() => px.poly([[99, 60], [100, 55], [103, 53], [107, 55], [109, 60]], MOON[1]));
    px.poly([[100, 59], [101, 55], [103, 54], [104, 56], [103, 59]], MOON[0]);
    astro(73, 33, 1, { lx: 0.3, ly: -1, brow: 1, mouth: t > 0.8 ? "smile" : "oh" });
    if (t < 0.42) {
      const front = 12 + 62 * E(0.16, 0.38);
      const night = {
        [W]: "#6b738c", [MOON[1]]: "#3d4358", [MOON[2]]: "#4a4f62", [SUIT[1]]: "#3d4358", [SUIT[2]]: "#565d75",
        [SKIN_A[0]]: "#3a2230", [SKIN_A[1]]: SKIN_A[0], [SKIN_A[2]]: SKIN_A[1], [SKIN_A[3]]: SKIN_A[0],
        [HAIR[2]]: HAIR[0], [RED[1]]: RED[0], [RED[2]]: RED[1]
      };
      dim((x, y) => (x > 86 && y < 24) || y + x * 0.08 < front ? null : night);
    }
    if (up > 0.95) px.label("still black!", 45, 8);
    return;
  }

  if (scene === 5) {
    // light that goes by is never seen; off the ball and into the eye, it is
    px.rect(0, 0, 107, 61, NT);
    stars(14, 42, 14, 62, 46);
    const there = E(0.42, 0.54), hit = E(0.54, 0.62), see = hit > 0.9, D = "#3d4358";
    const bx = R(104 - 47 * there), by = R(-14 + 47 * there), stop = there > 0.8;
    ray(50, 4, 50, stop ? by - 7 : 62, 1, 0);
    ray(57, 4, 57, stop ? by - 10 : 62, 1, 8);
    ray(69, 2, 69, 62, 1, 13);
    sun(58, -6, 14, 16, 6);
    ball(bx, by, 9);
    astro(16, 29, -1, { lx: see ? 0 : 0.5, brow: see ? 1 : 0, mouth: see ? "grin" : "flat" });
    ray(46, 32, 28, 31, hit, 4);
    // a camera, seen from behind, with its picture on the screen
    px.outlined(() => {
      px.poly([[78, 38], [80, 34], [87, 34], [89, 38]], SUIT[1]);
      px.rect(93, 35, 5, 3, RED[1]);
      rr(73, 37, 28, 22, 2, D);
    });
    px.rect(81, 35, 6, 2, K);
    px.rect(80, 34, 7, 1, W);
    px.rect(74, 37, 26, 4, SUIT[2]);
    px.rect(74, 37, 26, 1, W);
    px.rect(74, 40, 26, 1, SUIT[1]);
    px.rect(73, 41, 1, 16, "#565d75");
    px.rect(75, 42, 19, 16, K);
    px.rect(76, 43, 17, 14, NT);
    px.rect(75, 58, 19, 1, "#565d75");
    if (there > 0.95) ball(84, 50, 5);
    // the glove that holds it
    const GL = [SUIT[1], SUIT[2], SUIT[3]];
    px.outlined(() => {
      limb(107, 44, 3.4, 98, 36.5, 2.4, GL);
      limb(112, 62, 9, 106, 49, 6.5, GL);
      limb(104, 53, 3.4, 97, 47, 2.5, GL);
    });
    px.line(102, 38, 101, 41, SUIT[1], 1);
    px.line(101, 48, 99, 51, SUIT[1], 1);
    px.outlined(() => px.poly([[99, 57], [108, 53], [108, 58], [101, 62]], RED[1]));
    px.line(101, 57, 106, 55, RED[2], 1);
    px.label("it sees", 84, 28);
    return;
  }

  // scene 6: one Sun over two people, air on one side and nothing on the other
  const y1 = E(0.03, 0.15), y2 = E(0.15, 0.24), z1 = E(0.2, 0.4), C = [53, 4];
  px.rect(0, 0, 53, 18, SKY[0]);
  px.rect(0, 18, 53, 15, SKY[1]);
  px.rect(0, 33, 53, 28, SKY[2]);
  px.poly([[-2, 49], [14, 45], [34, 48], [53, 44], [53, 61], [-2, 61]], "#5f9e4a");
  px.poly([[-2, 53], [30, 53], [53, 50], [53, 61], [-2, 61]], "#8dc66e");
  girl(21, 38, -1, { lx: 0.4, ly: -1, brow: 1, mouth: "grin" });
  // on this side light strikes the air and goes every way
  const P = [27, 9], Q = [40, 21], U = [45, 40];
  link(C, P, 10, 4, y1, 0);
  link(C, U, 10, 4, y1, 7);
  link(P, Q, 4, 4, y2, 3, true);
  link(U, [35, 41], 4, 0, y2, 9, true);
  bit(P[0], P[1], y1 > 0.9, 0, 2);
  bit(Q[0], Q[1], y2 > 0.9, 0.4, 2);
  bit(U[0], U[1], y1 > 0.9, 0.7, 2);
  // on this side it runs straight through
  px.rect(53, 0, 54, 61, NT);
  stars(12, 60, 20, 45, 24);
  const MG = [W, SUIT[1], SUIT[2]];
  px.outlined(() => px.poly([[54, 50], [64, 47], [80, 49], [98, 46], [109, 49], [109, 63], [54, 63]], MG[2]));
  crater(60, 55, 4, MG);
  crater(102, 52, 4, MG);
  ray(62, 4, 108, 4, z1, 0);
  ray(58, 12, 67, 27, z1, 6);
  ray(55, 13, 58, 50, z1, 11);
  astro(82, 38, 1, { lx: 0.2, ly: -1, brow: z1 > 0.5 ? 1 : 0, mouth: "smile" });
  if (z1 > 0.95) glint(67, 28);
  px.rect(53, 0, 1, 61, K);
  sun(C[0], C[1], 9, 14, 5);
  if (y1 > 0.5) px.label("air", 9, 9);
  if (t > 0.5) px.label("nothing", 88, 14);
}
