// "How do banks make money from savings?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do banks make money from savings?', title = 'HOW BANKS EARN';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Banks lend savers\' money out for more interest than they pay savers. They keep the difference as profit.',
  'Your deposit doesn\'t just sit in a vault. The bank keeps some handy, then lends out most of the rest to earn money.',
  'Borrowers pay higher rates than savers earn. The extra covers bad loans and running costs, and what\'s left is profit.',
  'A shop buys cheap and sells dear, keeping the gap. Banks buy savings cheap and lend dear, keeping theirs too.',
  'Savers take a low rate for safety and easy access. The bank finds borrowers and chases repayments for them.',
  'Savers don\'t earn all their money makes. Compare accounts, because a higher rate returns more of that gap to you.'
];
export const seconds = [6.1, 6.3, 7.8, 7.3, 7, 6.8];

export function draw(scene, t, px) {
  const K = "#1a1a24", W = "#ffffff", CR = "#4a2a20", REC = "#5f5a58";
  const S = px.seconds || 0, PI = Math.PI, R = Math.round;
  const E = (a, b) => px.ease(a, b);
  // every ramp runs shade, base, light (money has a fourth: the seam between coins)
  const ST = ["#8c8370", "#bdb39b", "#e2dac5", "#fbf6e8"];
  const STEEL = ["#4f5b73", "#6b7890", "#95a2b6", "#c3cedb"];
  const GOLD = ["#c07f1c", "#f2b632", "#ffdf7a", "#7a4a10"];
  const GRN = ["#1f7a4a", "#35ad68", "#8fe0a8", "#11553a"];
  const BLU = ["#2a569e", "#3f7fd6", "#74a9ee"];
  const ORG = ["#b8561c", "#f0842f", "#ffae62"];
  const NAV = ["#20283f", "#35415f", "#54638a"];
  const WOOD = ["#7d4c28", "#a8703e", "#cf9a5e"];
  const RED = ["#96302c", "#d9483b", "#f07c6c"];
  const PUR = ["#5b3a86", "#8a5fc0", "#c3a4e6"];
  const SA = ["#bd7a55", "#d9a072", "#efc196"];
  const SB = ["#5e3626", "#85523a", "#a9714f"];
  const SC = ["#dd9a7c", "#f2c4a0", "#ffdfc2"];
  const SKY = "#3e7c8c", HILL = "#37707f", GRASS = "#5f9a5a", GRASS1 = "#7db56c";
  const WALL = "#3d6f74", WALL1 = "#356267";

  const SAVER = { k: SA, hair: ["#4a2f24", "#7a5238"], style: "short", top: BLU };
  const BORROWER = { k: SB, hair: ["#2a2430", "#4b4152"], style: "curly", top: ORG };
  const CLERK = { k: SC, hair: ["#2a2430", "#4b4152"], style: "bob", top: NAV, wear: "suit" };
  const KEEPER = { k: SC, hair: [ST[2], W], style: "short", top: [ST[1], ST[2], ST[3]], wear: "apron", tache: true };

  // ---------- plain shapes, row by row so that edges are clean ----------
  function rr(x, y, w, h, r, c) {
    for (let i = 0; i < r; i++) {
      const q = r - i - 0.5, ins = R(r - Math.sqrt(r * r - q * q));
      px.rect(x + ins, y + i, w - 2 * ins, 1, c);
      px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c);
    }
    px.rect(x, y + r, w, h - 2 * r, c);
  }
  function oval(cx, cy, rx, ry, c) {
    for (let d = -ry; d <= ry; d++) {
      const q = 1 - (d * d) / ((ry + 0.35) * (ry + 0.35));
      const w = Math.floor((rx + 0.35) * Math.sqrt(Math.max(0, q)));
      px.rect(cx - w, cy + d, 2 * w + 1, 1, c);
    }
  }
  const disc = (cx, cy, r, c) => oval(cx, cy, r, r, c);
  function cap(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1],
      [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  }

  // ---------- money ----------
  const curve = (c, hw) => { const a = Math.abs(c); return a <= hw - 3 ? 0 : a < hw ? 1 : 2; };
  // one coin lying flat, its lowest row at yb: round top face, milled edge
  function coinBody(x, yb, hw, p, seam) {
    const yt = yb - 7;
    for (let c = -hw; c <= hw; c++) {
      const o = curve(c, hw);
      const side = c > hw - 3 ? p[0] : (c === -hw + 1 || c === -hw + 2) ? p[2] : p[1];
      px.rect(x + c, yt + 5 - o, 1, 3, side);
      if (c > -hw + 2 && c <= hw - 3 && (c + hw) % 2 === 0) px.rect(x + c, yt + 6 - o, 1, 1, p[0]);
      px.rect(x + c, yt + o, 1, 5 - 2 * o, p[2]);
      if (seam) px.rect(x + c, yb - o + 1, 1, 1, p[3]);
    }
    px.rect(x - hw + 3, yt + 1, 2 * hw - 5, 1, p[1]);
    px.rect(x - hw + 2, yt + 2, 2 * hw - 3, 1, p[1]);
    px.rect(x - hw + 3, yt + 3, 2 * hw - 5, 1, p[1]);
    px.rect(x - 1, yt + 2, 3, 1, p[0]);
  }
  function coin(x, yb, hw, p) {
    x = R(x); yb = R(yb);
    px.outlined(() => coinBody(x, yb, hw, p, false));
  }
  // a pile; f may be part way to the next coin, which is then still falling
  function pile(x, base, f, hw, cols, sh) {
    x = R(x); base = R(base);
    const n = Math.floor(f + 0.0001), fr = f - n;
    if (sh && n > 0) px.rect(x - hw + 3, base + 2, 2 * hw + 1, 1, sh);
    if (n > 0) px.outlined(() => {
      for (let i = 0; i < n; i++) coinBody(x, base - 4 * i, hw, cols ? cols[i] : GOLD, i > 0);
    });
    if (fr > 0.02) coin(x, base - 4 * n - (1 - fr) * 8, hw, cols ? cols[n] : GOLD);
  }
  // the places where coins ought to be and are not
  function ghost(x, base, n, hw) {
    for (let i = 0; i < n; i++) {
      const yb = base - 4 * i;
      for (let c = -hw; c <= hw; c++) {
        if ((c + hw) % 4 > 1) continue;
        const o = curve(c, hw);
        px.set(x + c, yb + 1 - o, ST[3]);
        if (i === n - 1) px.set(x + c, yb - 8 + o, ST[3]);
      }
      px.rect(x - hw - 1, yb - 3, 1, 2, ST[3]);
      px.rect(x + hw + 1, yb - 3, 1, 2, ST[3]);
    }
  }
  const POUND = ["..ppp.", ".p...p", ".p....", "pppp..", ".p....", ".p....", "pppppp"];
  const BIGPOUND = ["...pppp.", "..pp..pp", "..pp....", "..pp....", "pppppp..", "..pp....", "..pp....", ".pp.....", "pppppppp"];

  // ---------- people ----------
  // from the chest up; y is the top of the hair, d is where the eyes look
  function bust(cx, y, p, o = {}) {
    cx = R(cx); y = R(y);
    const k = p.k, c = p.top, h = p.hair, d = o.d || 0;
    px.outlined(() => {
      rr(cx - 14, y + 23, 29, 60, 6, c[0]);
      rr(cx - 14, y + 23, 25, 60, 6, c[1]);
    });
    px.rect(cx - 9, y + 23, 4, 1, c[2]);
    px.rect(cx - 12, y + 25, 2, 1, c[2]);
    px.rect(cx - 14, y + 29, 1, 24, c[2]);
    px.rect(cx - 9, y + 33, 1, 40, c[0]);
    px.rect(cx + 9, y + 33, 1, 40, c[0]);
    if (p.wear === "suit") {
      px.poly([[cx - 5, y + 23], [cx + 5, y + 23], [cx, y + 37]], ST[3]);
      px.rect(cx - 1, y + 26, 3, 8, ORG[1]);
      px.rect(cx + 1, y + 26, 1, 8, ORG[0]);
      px.line(cx - 6, y + 24, cx, y + 38, K, 1);
      px.line(cx + 6, y + 24, cx, y + 38, K, 1);
      px.rect(cx, y + 38, 1, 30, K);
    } else if (p.wear === "apron") {
      px.rect(cx - 6, y + 24, 2, 7, GRN[1]);
      px.rect(cx + 5, y + 24, 2, 7, GRN[0]);
      px.rect(cx - 6, y + 30, 13, 40, GRN[1]);
      px.rect(cx - 6, y + 30, 13, 1, GRN[2]);
    } else {
      px.rect(cx - 6, y + 24, 13, 2, c[2]);
      px.rect(cx - 4, y + 26, 9, 1, c[0]);
    }
    px.outlined(() => {
      if (p.style === "bob") rr(cx - 11, y, 23, 24, 8, h[0]);
      px.rect(cx - 3, y + 18, 7, 7, k[0]);
      if (p.style !== "bob") {
        px.rect(cx - 10, y + 10, 3, 5, k[1]);
        px.rect(cx + 8, y + 10, 3, 5, k[0]);
      }
      rr(cx - 8, y + 2, 17, 19, 6, k[0]);
      rr(cx - 8, y + 2, 15, 18, 6, k[1]);
      if (p.style === "short") {
        rr(cx - 9, y, 19, 8, 4, h[0]);
        px.rect(cx - 9, y + 4, 19, 3, h[0]);
        px.rect(cx - 9, y + 6, 2, 5, h[0]);
        px.rect(cx + 8, y + 6, 2, 5, h[0]);
        px.rect(cx - 7, y + 7, 9, 1, h[0]);
        px.rect(cx - 7, y + 8, 5, 1, h[0]);
      } else if (p.style === "curly") {
        for (const a of [-7, -3.5, 0, 3.5, 7]) px.ellipse(cx + a, y + 4 + Math.abs(a) * 0.3, 4, 4, h[0]);
        px.rect(cx - 8, y + 4, 17, 4, h[0]);
        px.ellipse(cx - 9, y + 8, 2, 4, h[0]);
        px.ellipse(cx + 9, y + 8, 2, 4, h[0]);
      } else {
        rr(cx - 9, y + 1, 19, 8, 4, h[0]);
        px.rect(cx - 10, y + 6, 3, 12, h[0]);
        px.rect(cx + 8, y + 6, 3, 12, h[0]);
      }
    });
    // light on the hair
    if (p.style === "curly") {
      for (const q of [[-7, 4], [-3, 2], [1, 1], [-5, 6], [-1, 5], [4, 4]]) px.rect(cx + q[0], y + q[1], 2, 1, h[1]);
      px.rect(cx - 10, y + 15, 2, 2, GOLD[1]);
      px.rect(cx + 9, y + 15, 2, 2, GOLD[1]);
    } else {
      px.rect(cx - 4, y + 2, 7, 1, h[1]);
      px.rect(cx - 7, y + 4, 4, 1, h[1]);
      if (p.style === "bob") px.rect(cx - 9, y + 8, 1, 7, h[1]);
    }
    // the face
    px.rect(cx - 6, y + 14, 2, 1, k[2]);
    px.rect(cx - 1, y + 9, 3, 1, k[2]);
    const brow = p.tache ? ST[1] : h[0];
    px.rect(cx - 6, y + 9, 4, 1, brow);
    px.rect(cx + 3, y + 9, 4, 1, brow);
    const b = S % 3;
    if (b > 0.42 && b < 0.56) {
      px.rect(cx - 6, y + 12, 4, 1, K);
      px.rect(cx + 3, y + 12, 4, 1, K);
    } else {
      px.rect(cx - 6, y + 11, 4, 3, W);
      px.rect(cx + 3, y + 11, 4, 3, W);
      px.rect(cx - 5 + d, y + 11, 2, 3, K);
      px.rect(cx + 4 + d, y + 11, 2, 3, K);
    }
    px.rect(cx - 1 + d, y + 14, 3, 1, k[0]);
    px.rect(cx - 7, y + 16, 3, 1, k[0]);
    if (p.tache) px.rect(cx - 4, y + 15, 9, 2, h[0]);
    if (o.mood === "happy") {
      px.rect(cx - 4, y + 16, 9, 1, CR);
      px.rect(cx - 3, y + 17, 7, 1, W);
      px.rect(cx - 2, y + 18, 5, 1, CR);
    } else if (o.mood === "sad") {
      px.rect(cx - 2, y + 17, 5, 1, CR);
      px.set(cx - 3, y + 18, CR); px.set(cx + 3, y + 18, CR);
    } else if (o.mood === "smile") {
      px.rect(cx - 2, y + 18, 5, 1, CR);
      px.set(cx - 3, y + 17, CR); px.set(cx + 3, y + 17, CR);
    } else px.rect(cx - 2, y + 17, 5, 1, CR);
  }

  // a forearm in its sleeve, from the elbow to a flat cuff at the wrist
  function sleeve(p, ex, ey, wx, wy, r) {
    const c = p.top, dx = ex - wx, dy = ey - wy, L = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / L, uy = dy / L;
    let nx = -uy, ny = ux;
    if (ny < -0.2 || (Math.abs(ny) <= 0.2 && nx < 0)) { nx = -nx; ny = -ny; }
    const q = r + 1.2;
    const band = (a, b, f0, f1, col) => {
      const ra = r + (q - r) * a / L, rb = r + (q - r) * b / L;
      px.poly([[wx + ux * a + nx * ra * f0, wy + uy * a + ny * ra * f0],
        [wx + ux * b + nx * rb * f0, wy + uy * b + ny * rb * f0],
        [wx + ux * b + nx * rb * f1, wy + uy * b + ny * rb * f1],
        [wx + ux * a + nx * ra * f1, wy + uy * a + ny * ra * f1]], col);
    };
    px.outlined(() => {
      band(0, L, -1, 1, c[1]);
      band(0, L, 0.4, 1, c[0]);
      band(0, 3, -1.1, 1.1, c[2]);
    });
  }
  // an open palm held out flat, seen from the side; money stands on it at (x, y)
  // g = 1: the fingers point right and the arm comes from the left
  function palm(x, y, g, p, s, ex, ey) {
    const k = p.k, X = u => x + u * g * s, Y = v => y + v * s;
    const c = (u0, v0, r0, u1, v1, r1, col) => cap(X(u0), Y(v0), r0 * s, X(u1), Y(v1), r1 * s, col);
    px.outlined(() => {
      c(-15, 6, 3.4, -6, 5, 4, k[0]);
      c(-6, 5, 4, 3, 4.6, 3.4, k[0]);
      c(3, 4.6, 3.2, 11, 3.6, 2.5, k[0]);
      c(11, 3.6, 2.5, 14, 1.6, 1.8, k[0]);
      c(-15, 5.2, 2.7, -6, 4.2, 3.3, k[1]);
      c(-6, 4.2, 3.3, 3, 3.8, 2.7, k[1]);
      c(3, 3.8, 2.5, 11, 2.8, 1.9, k[1]);
      c(11, 2.8, 1.9, 14, 1.2, 1.5, k[1]);
      c(-12, 3, 2.4, -10.5, -4, 1.9, k[1]);
    });
    px.line(R(X(2)), R(Y(5.4)), R(X(11)), R(Y(4.4)), CR, 1);
    px.line(R(X(-13)), R(Y(3.5)), R(X(-11.4)), R(Y(-3)), k[2], 1);
    px.line(R(X(10)), R(Y(1.6)), R(X(13)), R(Y(0.6)), k[2], 1);
    sleeve(p, ex, ey, X(-15), Y(6), 4.8 * s);
  }
  // a hand that holds something thin: fingers behind it, thumb in front
  // (x, y) is the tip of the thumb, a is the way it points
  function grip(x, y, a, p, s, thing) {
    const k = p.k, C = Math.cos(a), N = Math.sin(a);
    const P = (u, v) => [x + (u * C - v * N) * s, y + (u * N + v * C) * s];
    const c = (u0, v0, r0, u1, v1, r1, col) => {
      const m = P(u0, v0), n = P(u1, v1);
      cap(m[0], m[1], r0 * s, n[0], n[1], r1 * s, col);
    };
    px.outlined(() => {
      c(-14, 6, 2.6, -6, 10, 2, k[0]);
      c(-11, 6, 2.6, -1, 8.7, 2.1, k[1]);
    });
    thing();
    px.outlined(() => {
      c(-10, 2, 6, -18, 3, 4.6, k[0]);
      c(-10.3, 1.2, 5, -18, 2.2, 3.7, k[1]);
      c(-8, -2.5, 3, 0, 0, 2.3, k[1]);
    });
    const q0 = P(-3, 2.4), q1 = P(-8, 1.6), n0 = P(-0.3, -0.6);
    px.line(R(q0[0]), R(q0[1]), R(q1[0]), R(q1[1]), k[0], 1);
    px.rect(R(n0[0]) - 1, R(n0[1]) - 1, 2, 2, k[2]);
    const e = P(-38, 4), w = P(-17, 3);
    sleeve(p, e[0], e[1], w[0], w[1], 5.4 * s);
  }
  // a fist with one finger out, pointing left; (x, y) is the fingertip
  function pointing(x, y, p, ex, ey) {
    const k = p.k;
    px.outlined(() => {
      cap(x + 11, y + 3.5, 4.8, x + 18, y + 4, 3.8, k[0]);
      cap(x + 8, y + 5.5, 2.6, x + 12, y + 6, 3, k[0]);
      cap(x + 10.5, y + 2.6, 4, x + 18, y + 3.2, 3, k[1]);
      cap(x + 7.8, y + 3.4, 2, x + 11, y + 3.6, 2.2, k[1]);
      cap(x + 1.5, y, 1.9, x + 11, y + 0.4, 2.4, k[1]);
    });
    px.line(R(x + 6), R(y + 2.4), R(x + 11), R(y + 2.6), CR, 1);
    px.line(R(x + 7), R(y + 5), R(x + 11), R(y + 5.2), CR, 1);
    px.line(R(x + 1), R(y - 1), R(x + 9), R(y - 1), k[2], 1);
    sleeve(p, ex, ey, x + 17, y + 3.8, 4.8);
  }

  // ---------- the bank ----------
  function bank(cx, top, base, hw, open) {
    const big = hw >= 16, ph = big ? 13 : R(hw * 0.6);
    const e = top + ph, c0 = e + 5, c1 = base - 5, H = c1 - c0 + 1;
    px.outlined(() => {
      px.poly([[cx - hw - 1, e], [cx, top], [cx + hw + 1, e]], ST[2]);
      px.rect(cx - hw - 1, e, 2 * hw + 3, 2, ST[3]);
      px.rect(cx - hw + 1, e + 2, 2 * hw - 1, 3, ST[2]);
      px.rect(cx - hw + 1, c0, 2 * hw - 1, H, REC);
      px.rect(cx - hw, c1 + 1, 2 * hw + 1, 2, ST[2]);
      px.rect(cx - hw - 2, c1 + 3, 2 * hw + 5, 3, ST[1]);
    });
    px.poly([[cx - hw + 6, e - 1], [cx, top + 3], [cx + hw - 6, e - 1]], ST[1]);
    px.line(cx - hw + 1, e - 1, cx - 1, top + 1, ST[3], 1);
    px.rect(cx - hw + 1, e + 4, 2 * hw - 1, 1, ST[0]);
    px.rect(cx - hw, c1 + 1, 2 * hw + 1, 1, ST[3]);
    px.rect(cx - hw - 2, c1 + 3, 2 * hw + 5, 1, ST[2]);
    if (big) {
      disc(cx, e - 6, 5, GOLD[0]);
      disc(cx, e - 6, 4, GOLD[2]);
      px.sprite(POUND, cx - 3, e - 9, { p: CR });
    } else {
      disc(cx, e - 3, 2, GOLD[1]);
      px.rect(cx - 1, e - 4, 1, 1, GOLD[2]);
    }
    if (open) px.rect(cx - 7, c0, 15, H, CR);
    else {
      const w = big ? 4 : 2;
      px.rect(cx - w - 1, c0 + 3, 2 * w + 3, H - 3, K);
      px.rect(cx - w, c0 + 4, 2 * w + 1, H - 4, WOOD[0]);
      px.rect(cx, c0 + 4, 1, H - 4, K);
      px.rect(cx - 1, c0 + 4 + R(H / 2), 1, 2, GOLD[1]);
      px.rect(cx + 1, c0 + 4 + R(H / 2), 1, 2, GOLD[1]);
    }
    const at = big ? [hw - 3, hw - 10] : [hw - 2, hw - 6], q = big ? 2 : 1;
    for (const a of at) for (const g of [-1, 1]) {
      const x = cx + g * a;
      px.rect(x - q, c0, 2 * q + 1, H, ST[2]);
      px.rect(x - q, c0, 1, H, ST[3]);
      px.rect(x + q, c0, 1, H, ST[1]);
      if (big) {
        px.rect(x + 1, c0 + 2, 1, H - 4, ST[1]);
        px.rect(x - 3, c0, 7, 2, ST[3]);
        px.rect(x - 3, c0 + 2, 7, 1, ST[0]);
        px.rect(x - 3, c1 - 1, 7, 2, ST[2]);
      }
    }
  }

  // ---------- grounds ----------
  function outdoors(x, w, g) {
    px.rect(x, 0, w, 61, SKY);
    px.rect(x, 39, w, 22, HILL);
    px.rect(x, g, w, 61 - g, GRASS);
    px.rect(x, g, w, 1, GRASS1);
  }
  function counter(x, w, y, lip, c) {
    px.rect(x, y - 1, w, 1, K);
    px.rect(x, y, w, lip - y, c[1]);
    px.rect(x, lip, w, 1, c[2]);
    px.rect(x, lip + 1, w, 61 - lip, c[0]);
  }
  // a straight arrow, h half the shaft, hh half the head
  function arrow(x0, x1, y, h, hh, c) {
    x0 = R(x0); x1 = R(x1);
    const d = x1 < x0 ? -1 : 1, n = Math.abs(x1 - x0);
    if (n < hh + 1) return;
    const a = Math.min(x0, x1 - d * hh), w = n - hh + 1;
    px.outlined(() => {
      px.rect(a, y - h, w, 2 * h + 1, c[1]);
      for (let i = 0; i <= hh; i++) px.rect(x1 - d * i, y - i, 1, 2 * i + 1, c[1]);
    });
    px.rect(a, y - h, w, 1, c[2]);
    px.rect(a, y + h, w, 1, c[0]);
    for (let i = 1; i <= hh; i++) {
      px.set(x1 - d * i, y - i, c[2]);
      px.set(x1 - d * i, y + i, c[0]);
    }
  }
  function steelWall(w) {
    px.rect(0, 0, w, 61, STEEL[1]);
    px.rect(0, 58, w, 3, STEEL[0]);
    for (const y of [2, 55]) for (let x = 2; x < w; x += 11) px.rect(x, y, 1, 1, STEEL[2]);
  }
  // the round mouth of the vault: steel ring, bolts, dark room behind
  function vault(cx, cy, r, q) {
    px.outlined(() => disc(cx, cy, r, STEEL[2]));
    disc(cx - 1, cy - 1, r - 1, STEEL[3]);
    disc(cx, cy, r - 1, STEEL[2]);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6 + 0.26, m = (r + q) / 2 + 0.5;
      px.rect(R(cx + Math.cos(a) * m), R(cy + Math.sin(a) * m), 1, 1, K);
    }
    disc(cx, cy, q + 1, K);
    disc(cx, cy, q, NAV[0]);
    disc(cx + 1, cy - 1, q - 3, NAV[1]);
  }

  // ==================================================================
  if (scene === 0) {
    outdoors(0, 107, 49);
    const a = E(0.06, 0.26), b = E(0.34, 0.5), c = E(0.56, 0.76);
    bank(53, 19, 59, 20, true);
    bust(12, 28, SAVER, { d: 1, mood: b > 0.7 ? "happy" : "smile" });
    bust(95, 28, BORROWER, { d: -1, mood: "plain" });
    const ar = E(0.18, 0.32);
    if (ar > 0.3) arrow(73, 73 - 12 * ar, 43, 2, 5, ORG);
    if (b > 0.5) arrow(45, 45 - 9 * b, 47, 1, 3, BLU);
    pile(53, 56, 4 * c, 6);
    // he holds out an open hand and two coins come to it from the bank
    palm(28, 54, 1, SAVER, 0.9, 0, 66);
    if (b > 0) pile(50 - 22 * b, 54 - 3 * Math.sin(PI * b), 2, 6);
    // she lifts up everything she has to pay
    const oy = 44 * (1 - a);
    if (a > 0) {
      palm(81, 54 + oy, -1, BORROWER, 0.9, 109, 66 + oy);
      pile(81, 54 + oy, 6, 6);
    }
    if (t > 0.16) px.label("borrower pays", 87, 22);
    if (t > 0.4) px.label("saver gets", 17, 22);
    return;
  }

  if (scene === 1) {
    // outside: a house and a car that the lent money buys
    outdoors(61, 46, 46);
    px.rect(61, 53, 46, 8, STEEL[0]);
    px.rect(61, 53, 46, 1, STEEL[2]);
    const hf = E(0.28, 0.5);
    if (hf > 0) {
      px.outlined(() => {
        px.rect(88, 13, 5, 9, RED[0]);
        for (let i = 0; i < 12; i++) {
          const ins = R((11 - i) * 0.6);
          px.rect(64 + ins, 16 + i, 34 - 2 * ins, 1, STEEL[1]);
        }
        px.rect(66, 28, 30, 23, "#c4674a");
      });
      px.rect(87, 13, 7, 1, ST[2]);
      for (let j = 0; j < 4; j++) {
        const ins = R((11 - j * 3) * 0.6);
        px.rect(65 + ins, 16 + j * 3, 32 - 2 * ins, 1, STEEL[2]);
        for (let x = 68 + ins + (j % 2) * 2; x < 95 - ins; x += 5) px.rect(x, 17 + j * 3, 1, 2, STEEL[0]);
      }
      px.rect(66, 28, 30, 1, RED[0]);
      for (let j = 0; j < 7; j++)
        for (let x = 67 + (j % 2) * 3; x < 95; x += 6) px.rect(x, 30 + j * 3, 3, 1, "#a9523a");
      px.rect(94, 29, 2, 22, "#a9523a");
      for (const wx of [69, 84]) {
        px.rect(wx - 1, 29, 10, 9, K);
        px.rect(wx, 30, 8, 7, W);
        px.rect(wx + 1, 31, 3, 5, BLU[2]);
        px.rect(wx + 5, 31, 2, 5, BLU[2]);
        px.rect(wx + 1, 34, 3, 2, BLU[1]);
      }
      px.rect(67, 40, 7, 11, K);
      px.rect(68, 41, 5, 10, GRN[0]);
      px.rect(68, 41, 1, 10, GRN[1]);
      px.rect(69, 42, 3, 2, BLU[2]);
      px.rect(71, 46, 1, 1, GOLD[2]);
      // it is built from the ground up
      if (hf < 1) {
        const lv = R(46 - 35 * hf);
        px.rect(61, 0, 46, lv, SKY);
        if (lv > 39) px.rect(61, 39, 46, lv - 39, HILL);
        if (lv > 28) px.rect(66, lv, 30, 1, K);
      }
    }
    const cf = E(0.5, 0.72);
    if (cf > 0) {
      const x = R(74 + 38 * (1 - cf));
      px.outlined(() => {
        px.poly([[x + 7, 47], [x + 12, 39], [x + 24, 39], [x + 29, 47]], RED[1]);
        rr(x, 46, 31, 10, 3, RED[1]);
      });
      px.rect(x + 12, 39, 12, 1, RED[2]);
      px.rect(x + 2, 46, 25, 1, RED[2]);
      px.rect(x + 1, 53, 29, 2, RED[0]);
      px.poly([[x + 10, 46], [x + 13, 41], [x + 17, 41], [x + 17, 46]], BLU[2]);
      px.poly([[x + 20, 46], [x + 20, 41], [x + 23, 41], [x + 26, 46]], BLU[2]);
      // the driver
      px.rect(x + 13, 42, 4, 4, SB[1]);
      px.rect(x + 13, 41, 4, 1, K);
      px.rect(x + 16, 42, 1, 3, K);
      px.rect(x + 14, 43, 1, 1, K);
      px.rect(x + 18, 47, 1, 6, RED[0]);
      px.rect(x + 20, 48, 3, 1, K);
      px.rect(x, 48, 2, 2, GOLD[2]);
      px.rect(x + 29, 48, 2, 2, RED[0]);
      for (const u of [7, 24]) {
        disc(x + u, 55, 4, K);
        disc(x + u, 55, 2, STEEL[2]);
        px.rect(x + u - 1, 54, 1, 1, STEEL[3]);
      }
    }
    // the vault
    steelWall(61);
    px.rect(61, 0, 1, 61, K);
    vault(39, 25, 21, 18);
    for (let d = 10; d <= 18; d++) {
      const w = Math.floor(Math.sqrt(18.35 * 18.35 - d * d));
      px.rect(39 - w, 25 + d, 2 * w + 1, 1, d === 10 ? STEEL[2] : STEEL[0]);
    }
    // its thick door, swung right back so that we see the inner side
    px.outlined(() => {
      px.rect(12, 13, 10, 4, STEEL[1]);
      px.rect(12, 33, 10, 4, STEEL[1]);
    });
    px.rect(12, 13, 10, 1, STEEL[3]);
    px.rect(12, 33, 10, 1, STEEL[3]);
    px.outlined(() => {
      oval(10, 25, 5, 20, STEEL[0]);
      px.rect(6, 5, 5, 41, STEEL[0]);
      oval(6, 25, 5, 20, STEEL[3]);
    });
    oval(6, 25, 4, 18, STEEL[2]);
    oval(6, 25, 3, 15, STEEL[1]);
    px.rect(6, 14, 1, 23, STEEL[3]);
    for (const y of [17, 25, 33]) {
      px.rect(4, y, 5, 1, STEEL[3]);
      px.rect(4, y + 1, 5, 1, STEEL[0]);
    }
    const N = 7, fl = [];
    for (let i = 0; i < N; i++) fl.push(E(0.1 + i * 0.08, 0.3 + i * 0.08));
    let nb = 5, na = 5;
    for (let i = 0; i < N; i++) if (fl[i] > 0) { if (i < 5) nb--; else na--; }
    pile(33, 37, na, 5);
    pile(45, 37, nb, 5);
    for (let i = 0; i < N; i++) {
      const f = fl[i];
      if (f <= 0 || f >= 1) continue;
      const sx = i < 5 ? 45 : 33, sy = 37 - 4 * (i < 5 ? 4 - i : 9 - i);
      const car = i > 3, tx = car ? 90 : 80, ty = car ? 48 : 40;
      coin(sx + (tx - sx) * f, sy + (ty - sy) * f - 16 * Math.sin(PI * f), 5, GOLD);
    }
    if (t > 0.36) px.label("some stays", 38, 53);
    if (t > 0.53) px.label("most is lent", 84, 8);
    return;
  }

  if (scene === 2) {
    px.rect(0, 0, 107, 61, WALL);
    px.rect(0, 34, 107, 10, WALL1);
    const away = E(0.1, 0.22), paper = E(0.34, 0.43), clerk = E(0.55, 0.64);
    const g0 = E(0.2, 0.34), g1 = E(0.48, 0.57), gone = E(0.57, 0.66), g2 = E(0.65, 0.76);
    bank(90, 13, 42, 12, false);
    bust(13, 14, SAVER, { d: g0 < 1 ? 1 : 0, mood: g0 > 0.7 ? "happy" : "smile" });
    if (paper > 0) {
      // a loan that was never paid back: its paper, crossed out in red
      const y = R(32 * (1 - paper));
      px.outlined(() => px.rect(28, 14 + y, 21, 32, ST[3]));
      px.rect(47, 14 + y, 2, 32, ST[1]);
      px.rect(28, 14 + y, 1, 32, W);
      px.sprite(BIGPOUND, 34, 16 + y, { p: CR });
      const s1 = E(0.42, 0.47), s2 = E(0.46, 0.51);
      if (s1 > 0) px.outlined(() => {
        px.line(32, 28 + y, R(32 + 12 * s1), R(28 + 11 * s1) + y, RED[1], 3);
        if (s2 > 0) px.line(44, 28 + y, R(44 - 12 * s2), R(28 + 11 * s2) + y, RED[1], 3);
      });
    }
    if (clerk > 0) bust(63, 14 + 34 * (1 - clerk), CLERK, { mood: g2 > 0.8 ? "happy" : "smile", d: g2 > 0.8 ? 0 : 1 });
    counter(0, 107, 43, 57, WOOD);
    px.rect(0, 47, 107, 1, WOOD[0]);
    // the money that never came back leaves only its empty places
    if (t > 0.42) ghost(38, 54, 2, 7);
    // the borrower's hand sets the whole payment down in front of the bank
    const lift = R(3 * (1 - E(0, 0.1)));
    if (away < 1) palm(90 + 44 * away, 54 - lift, -1, BORROWER, 0.8, 116 + 44 * away, 66);
    const part = (n, below, to, f) => {
      if (n < 1) return;
      const x = 90 + (to - 90) * f, y = 54 - lift - 4 * below * (1 - f) - 3 * Math.sin(PI * f);
      pile(x, y, n, 7, null, f === 0 && (below > 0 || away < 1) ? null : WOOD[0]);
    };
    part(2, 0, 90, 0);
    part(3, 2, 63, g2);
    part(gone < 0.3 ? 2 : gone < 0.75 ? 1 : 0, 5, 38, g1);
    part(3, 7, 13, g0);
    if (t > 0.46) px.label("unpaid loans", 38, 8);
    if (t > 0.66) px.label("wages", 64, 8);
    if (t > 0.79) px.label("profit", 90, 8);
    return;
  }

  if (scene === 3) {
    const a = E(0.06, 0.18), b = E(0.2, 0.46), ha = E(0.47, 0.6), hb = E(0.64, 0.82);
    const two = [GOLD, GOLD, GRN, GRN, GRN];
    const apple = (x, y) => {
      px.outlined(() => {
        px.ellipse(x - 2, y, 4, 5, RED[0]);
        px.ellipse(x + 2, y, 4, 5, RED[0]);
        px.ellipse(x - 2, y - 1, 3.6, 4, RED[1]);
        px.ellipse(x + 1, y - 1, 3.6, 4, RED[1]);
      });
      px.rect(x - 4, y - 3, 2, 2, RED[2]);
      px.rect(x - 1, y - 5, 3, 1, RED[0]);
      px.rect(x, y - 8, 1, 4, CR);
      px.rect(x + 1, y - 8, 3, 1, GRN[1]);
      px.rect(x + 2, y - 7, 2, 1, GRN[0]);
    };
    // the bank's side: a little is handed in, a lot is handed back
    outdoors(53, 54, 41);
    bank(80, 3, 43, 20, false);
    counter(53, 54, 43, 48, [ST[0], ST[1], ST[3]]);
    if (ha > 0) {
      const x = 69 - 32 * (1 - ha);
      palm(x, 42, 1, SAVER, 0.75, x - 28, 50);
      pile(x, 42, 2, 6);
    }
    if (hb > 0) {
      const x = 92 + 36 * (1 - hb);
      palm(x, 42, -1, BORROWER, 0.75, x + 28, 50);
      pile(x, 42, 5, 6, two);
    }
    // the shop's side
    px.rect(0, 0, 53, 61, WALL);
    px.rect(0, 28, 53, 14, WALL1);
    px.outlined(() => {
      px.rect(0, 8, 2, 36, WOOD[1]);
      px.rect(50, 8, 2, 36, WOOD[1]);
    });
    bust(26, 13, KEEPER, { d: t < 0.2 ? -1 : t < 0.48 ? 1 : 0, mood: b > 0.8 ? "happy" : "smile" });
    px.outlined(() => {
      for (let i = 0; i < 8; i++) {
        const col = i % 2 ? W : RED[1];
        px.rect(i * 7 - 2, 0, 7, 8, col);
        px.rect(i * 7 - 1, 8, 5, 1, col);
        px.rect(i * 7, 9, 3, 1, col);
      }
    });
    for (let i = 0; i < 8; i++) {
      px.rect(i * 7 - 2, 6, 7, 2, i % 2 ? ST[2] : RED[0]);
      px.rect(i * 7 - 2, 0, 1, 6, i % 2 ? ST[3] : RED[2]);
    }
    counter(0, 53, 42, 48, WOOD);
    // a crate of apples in front of the shopkeeper
    for (const u of [20, 26, 32]) {
      px.outlined(() => disc(u, 38, 3, RED[1]));
      px.rect(u - 2, 36, 2, 1, RED[2]);
      px.rect(u, 34, 1, 2, CR);
    }
    px.outlined(() => px.rect(17, 40, 19, 7, WOOD[1]));
    px.rect(17, 40, 19, 1, WOOD[2]);
    px.rect(17, 43, 19, 1, WOOD[0]);
    px.rect(18, 41, 1, 6, WOOD[2]);
    px.rect(34, 41, 1, 6, WOOD[0]);
    const na = R(2 * a), nb = R(5 * b);
    pile(8, 46, na, 6, null, WOOD[0]);
    if (na > 0) apple(8, 46 - 4 * na - 6);
    pile(44, 46, nb, 6, two, WOOD[0]);
    if (nb > 0) apple(44, 46 - 4 * nb - 6);
    px.rect(53, 0, 1, 61, K);
    px.label("shop", 26, 55);
    px.label("bank", 80, 55);
    return;
  }

  if (scene === 4) {
    // first what the saver likes: the savings shut in the vault, and cash whenever it is wanted
    steelWall(107);
    bust(87, 17, SAVER, { d: -1, mood: t > 0.24 ? "happy" : "plain" });
    vault(17, 31, 14, 11);
    pile(18, 39, 3, 5);
    const shut = E(0.08, 0.27), rx = R(2 + 10 * shut), dx = 5 + rx;
    px.outlined(() => {
      px.rect(1, 23, 5, 4, STEEL[1]);
      px.rect(1, 35, 5, 4, STEEL[1]);
      oval(dx, 31, rx, 12, STEEL[2]);
    });
    if (rx > 4) {
      oval(dx - 1, 30, rx - 2, 10, STEEL[3]);
      oval(dx, 31, rx - 3, 9, STEEL[2]);
      const turn = PI / 4 + E(0.25, 0.35) * PI * 0.75, q = rx / 12;
      px.outlined(() => {
        for (let i = 0; i < 4; i++) {
          const an = turn + i * PI / 2, ex = R(dx + Math.cos(an) * 7 * q), ey = R(31 + Math.sin(an) * 7);
          px.line(dx, 31, ex, ey, STEEL[1], 1);
          px.rect(ex, ey, 1, 1, STEEL[3]);
        }
        disc(dx, 31, rx > 8 ? 2 : 1, STEEL[1]);
      });
      px.rect(dx - 1, 30, 1, 1, STEEL[3]);
    }
    // the cash machine
    px.outlined(() => rr(34, 14, 24, 32, 2, NAV[1]));
    px.rect(36, 14, 20, 1, NAV[2]);
    px.rect(34, 16, 1, 27, NAV[2]);
    px.rect(57, 16, 1, 28, NAV[0]);
    px.rect(36, 44, 20, 2, NAV[0]);
    px.rect(36, 17, 13, 11, K);
    px.rect(37, 18, 11, 9, BLU[1]);
    px.rect(37, 18, 11, 1, BLU[2]);
    px.rect(39, 21, 7, 1, W);
    px.rect(39, 23, 5, 1, W);
    px.rect(51, 17, 5, 3, K);
    px.rect(52, 18, 3, 1, GRN[1]);
    px.rect(50, 22, 7, 9, STEEL[0]);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) px.rect(51 + i * 2, 23 + j * 2, 1, 1, STEEL[3]);
    px.rect(35, 30, 15, 3, STEEL[2]);
    px.rect(35, 30, 15, 1, STEEL[3]);
    px.rect(36, 31, 13, 1, K);
    const len = R(12 * E(0.33, 0.44)), grab = E(0.38, 0.52);
    const note = () => {
      if (len < 2) return;
      px.outlined(() => px.rect(37, 32, 11, len, PUR[1]));
      px.rect(37, 32, 1, len, PUR[2]);
      px.rect(47, 32, 1, len, PUR[0]);
      px.rect(37, 31 + len, 11, 1, PUR[0]);
      if (len > 9) px.sprite(POUND, 40, 23 + len - 2, { p: W });
      px.rect(36, 31, 13, 1, K);
    };
    if (grab > 0) grip(40, 42 + 26 * (1 - grab), -PI / 2, SAVER, 0.85, note);
    else note();
    const next = E(0.57, 0.65), up = E(0.64, 0.73), pay = E(0.8, 0.9), o = R(108 * (1 - next)), dn = R(52 * (1 - up));
    if (next <= 0) {
      if (t > 0.2) px.label("safe", 16, 8);
      if (t > 0.36) px.label("easy access", 46, 8);
      return;
    }
    // then what the bank does for it: its clerk goes after the borrower, who pays up
    outdoors(o, 107, 48);
    if (o > 0) px.rect(o - 1, 0, 1, 61, K);
    if (up <= 0) return;
    bank(54, 2 + dn, 50 + dn, 20, false);
    bust(86, 17 + dn, BORROWER, { d: -1, mood: pay > 0.6 ? "smile" : "sad" });
    bust(20, 17 + dn, CLERK, { d: 1, mood: pay > 0.8 ? "happy" : "plain" });
    grip(35, 47 + dn, -0.3, CLERK, 0.8, () => {
      const x = 30, y = 34 + dn;
      px.outlined(() => px.rect(x, y, 15, 21, ST[3]));
      px.rect(x + 14, y, 1, 21, ST[1]);
      px.rect(x, y + 20, 15, 1, ST[1]);
      px.sprite(BIGPOUND, x + 4, y + 3, { p: CR });
      px.rect(x + 6, y + 17, 6, 1, ST[0]);
    });
    if (pay > 0) {
      const oy = 30 * (1 - pay);
      palm(64, 53 + oy, -1, BORROWER, 0.8, 92, 63 + oy);
      pile(64, 53 + oy, 4, 6);
    }
    return;
  }

  // scene 5: the same hundred coins in two jars, and what each has gained
  px.rect(0, 0, 107, 61, WALL);
  px.rect(0, 40, 107, 15, WALL1);
  const reach = E(0.6, 0.74);
  bust(92, 18, SAVER, { d: -1, mood: t > 0.66 ? "happy" : "plain" });
  if (reach > 0) {
    // shoulder, elbow on the table, and a finger to the fuller jar
    const oy = 24 * (1 - reach);
    px.outlined(() => {
      cap(103, 46, 4.6, 104, 58, 5, BLU[0]);
      cap(102.4, 45.4, 3.8, 103, 57, 4, BLU[1]);
    });
    pointing(77, 43 + oy, SAVER, 105, 55 + oy * 0.5);
  }
  px.rect(0, 54, 107, 1, K);
  px.rect(0, 55, 107, 6, WOOD[1]);
  px.rect(0, 55, 107, 1, WOOD[2]);
  px.rect(0, 60, 107, 1, WOOD[0]);
  const jar = (x, n) => {
    px.rect(x + 4, 59, 33, 1, WOOD[0]);
    px.outlined(() => {
      rr(x, 18, 34, 40, 4, "#bfe0e6");
      px.rect(x + 3, 15, 28, 4, "#bfe0e6");
      rr(x + 2, 13, 30, 3, 1, "#e6f6f8");
    });
    px.rect(x + 3, 16, 28, 1, "#8fbcc6");
    px.rect(x + 3, 19, 28, 9, "#d9f0f3");
    // a hundred little round coins
    px.rect(x + 2, 28, 31, 29, "#8f5a14");
    for (let i = 0; i < 100; i++) {
      const j = Math.floor(i / 10), cx = x + 2 + (i % 10) * 3 + (j % 2 ? 0 : 1), cy = 54 - j * 3;
      px.rect(cx, cy + 1, 3, 1, GOLD[1]);
      px.rect(cx + 1, cy, 1, 1, GOLD[2]);
      px.rect(cx + 1, cy + 2, 1, 1, GOLD[0]);
    }
    // the extra ones fall in through the open top
    for (let i = 0; i < n; i++) {
      const f = E(0.14 + i * 0.12, 0.3 + i * 0.12);
      if (f <= 0) continue;
      const cx = x + 6 + i * 7, cy = R(-5 + 28 * f);
      px.outlined(() => disc(cx, cy, 3, GRN[1]));
      px.rect(cx - 1, cy - 3, 3, 1, GRN[2]);
      px.rect(cx - 2, cy - 2, 1, 1, GRN[2]);
      px.rect(cx - 3, cy - 1, 1, 3, GRN[2]);
      px.rect(cx - 1, cy + 3, 3, 1, GRN[0]);
      px.rect(cx + 2, cy + 2, 1, 1, GRN[0]);
      px.rect(cx + 3, cy - 1, 1, 3, GRN[0]);
      px.rect(cx - 1, cy - 1, 2, 1, W);
      px.rect(cx - 1, cy, 1, 1, W);
    }
    px.rect(x + 1, 22, 1, 30, W);
    px.rect(x + 32, 23, 1, 31, "#8fbcc6");
  };
  jar(4, 1);
  jar(41, 4);
  if (t > 0.3) px.label("1 more", 21, 7);
  if (t > 0.64) px.label("4 more", 57, 7);
  const k1 = E(0.68, 0.73), k2 = E(0.72, 0.8);
  if (k1 > 0) {
    px.outlined(() => {
      px.line(73, 8, R(73 + 4 * k1), R(8 + 4 * k1), GRN[1], 3);
      if (k2 > 0) px.line(77, 12, R(77 + 9 * k2), R(12 - 9 * k2), GRN[1], 3);
    });
    if (k2 >= 1) px.line(77, 11, 85, 3, GRN[2], 1);
  }
}
