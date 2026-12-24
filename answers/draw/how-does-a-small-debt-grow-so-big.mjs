// "How does a small debt grow so big?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a small debt grow so big?', title = 'DEBT GROWS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A debt grows big because interest adds to itself. Fees pile on, and small payments barely touch the amount owed.',
  'Interest is charged on what you owe. Then you pay interest on that interest too, like a snowball rolling downhill.',
  'Pay only the minimum, and most of it goes on interest, with only a little off the debt. So the balance falls very slowly, month after month.',
  'Miss a payment, and a late fee may be added at once. Another fee can follow if that payment bounces.',
  'Fall behind, and you may lose a cheap rate. The card\'s usual rate, often far higher, then makes every month cost more.',
  'Owe one hundred pounds at high interest, with fees added. A year later, you may owe far more than that.',
  'If you can, pay more than the minimum, and on time. If you can\'t, a debt charity will help you for free, and the sooner you ask, the easier it is.'
];
export const seconds = [7.5, 6.1, 8.3, 6.4, 6.3, 6.3, 6.4];

export function draw(scene, t, px) {
  const K = "#1a1a24", S = px.seconds || 0, R = Math.round, E = (a, b) => px.ease(a, b);
  const WHITE = "#ffffff", RED = "#d63a3a";
  const WALL = "#5b4a70", WALL2 = "#504063";
  const BR0 = "#4a2c20", BR1 = "#6e4229", BR2 = "#94603a", OAK = "#b97e50";
  const G0 = "#7f8a9c", G1 = "#aab4c4", G2 = "#d4dce6";
  const GD = "#c98a1e", GOLD = "#ffc93e", GL = "#ffe99a";
  // shade, base, light, cheek, crease
  const SKA = ["#b87344", "#dda070", "#f2c298", "#e08a68", BR1];
  const SKB = [BR0, BR1, BR2, "#8a4a38", "#2e1810"];
  const BLUE = ["#2a5296", "#3f7fd6", "#7fb2f0"];
  const GREEN = ["#2b6a50", "#3f9a70", "#7cc89c"];
  const HAIRA = [BR0, BR1, BR2], HAIRB = [G0, G1, G2];
  // sheets of what is owed: gap, base, light, far end
  const W = [G0, "#ebe4d6", "#fffaf0", G2];
  const P = ["#a85e62", "#eeaaa2", "#fbd2ca", "#d48a86"];
  const O = ["#a84c18", "#f0842f", "#ffb46a", "#d06a22"];

  const POUND = ["..rrr.", ".r...r", ".r....", "rrrr..", ".r....", ".r....", "rrrrrr"];
  // the pound sign on a coin: hook open to the right, short bar through the stem, long foot
  const COIN = ["..rr.", ".r..r", ".r...", "rrr..", ".r...", ".r...", "rrrrr"];
  const COINBIG = ["...rrr.", "..r...r", "..r....", "..r....", "rrrrr..", "..r....", "..r....", "..r....", "rrrrrrr"];
  const BIG = ["...rrrr.", "..rr..rr", "..rr....", "..rr....", "rrrrrr..", "..rr....", "..rr....", ".rr.....", "rrrrrrrr", "rrrrrrrr"];
  // first finger along the top, the others curled below; a coin goes in the gap
  const HOLD = [
    ".....lllllss..",
    "...llssssssss.",
    "..lsssssssssd.",
    ".lssssssssdd..",
    ".lsssssss.....",
    "lssssssss.....",
    "lssssssss.....",
    "lssssssss.....",
    "lssssssss.....",
    "lssssssss.....",
    "sssssssss.....",
    ".ssssssssd....",
    ".sssssssssss..",
    "..ddsssssssd..",
    "....dddddd...."
  ];
  const THUMB = [
    "....llll.",
    "..lssssss",
    "lssssssss",
    ".dssssdd."
  ];
  const GRIP = [
    "..lssss",
    ".lsssss",
    "lsskkkk",
    "lssssss",
    "ssskkkk",
    "sssssss",
    "ssskkkk",
    ".ssssss",
    "..ddddd"
  ];
  // a hand laid on a shoulder, four fingers hanging over the front;
  // the gaps between them are filled by the outline
  const PAT = [
    "..lllllss..",
    ".lllsssssss",
    "llsssssssss",
    "lsssssssssd",
    "ls.ls.ls.sd",
    "ls.ls.ls.sd",
    "ls.ls.ls.sd",
    "ls.ls.ls.sd",
    "dd.ls.ls.dd",
    "...dd.dd..."
  ];

  // ---------- plain shapes ----------
  function disc(x, y, r, c) {
    x = R(x); y = R(y);
    const n = Math.floor(r);
    for (let d = -n; d <= n; d++) {
      const h = Math.floor(Math.sqrt(r * r - d * d));
      px.rect(x - h, y + d, 2 * h + 1, 1, c);
    }
  }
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
  function limb(x0, y0, r0, x1, y1, r1, k) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.4, y0 - 0.9, r0 - 0.9, x1 - 0.4, y1 - 0.9, r1 - 0.9, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (uy > 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55),
      R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  }
  // the point a share f of the way along a bent path
  function along(pts, f) {
    const len = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i][0] - pts[i - 1][0], b = pts[i][1] - pts[i - 1][1];
      const l = Math.sqrt(a * a + b * b);
      len.push(l); total += l;
    }
    let d = f * total;
    for (let i = 0; i < len.length; i++) {
      if (d <= len[i] || i === len.length - 1) {
        const q = Math.min(1, d / (len[i] || 1));
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q];
      }
      d -= len[i];
    }
    return pts[0];
  }
  function arrow(x, y, a, len, c, w, hd) {
    if (len < hd + 1) return;
    const C = Math.cos(a), N = Math.sin(a), q = (u, v) => [x + u * C - v * N, y + u * N + v * C];
    px.outlined(() => px.poly([q(0, -w), q(len - hd, -w), q(len - hd, -w - hd * 0.6), q(len, 0),
      q(len - hd, w + hd * 0.6), q(len - hd, w), q(0, w)], c));
  }
  function cross(x, y, h) {
    px.outlined(() => {
      px.line(x - h, y - h, x + h, y + h, RED, 2);
      px.line(x + h, y - h, x - h, y + h, RED, 2);
    });
  }

  // ---------- the room ----------
  function room() {
    px.rect(0, 0, 107, 61, WALL);
    px.rect(0, 42, 107, 19, WALL2);
  }
  function table() {
    px.rect(0, 54, 107, 1, K);
    px.rect(0, 55, 107, 6, BR2);
    px.rect(0, 55, 107, 1, OAK);
    px.rect(8, 58, 13, 1, BR1);
    px.rect(60, 59, 17, 1, BR1);
    px.rect(92, 57, 11, 1, BR1);
  }

  // ---------- money ----------
  function coin(x, y, r, plain) {
    x = R(x); y = R(y);
    px.outlined(() => disc(x, y, r, GD));
    disc(x, y, r - 1, GOLD);
    if (r < 4) {
      // a small one: the whole rim, and a shine on its face
      px.rect(x - 1, y - 1, 2, 1, GL);
      px.set(x - 1, y, GL);
      return;
    }
    const a = R(r * 0.65), b = R(r * 0.15);
    px.line(x - a, y - b, x - b, y - a, GL, 1);
    if (plain) return;
    if (r >= 5) px.sprite(COINBIG, x - 3, y - 4, { r: BR0 });
    else px.sprite(COIN, x - 2, y - 3, { r: BR0 });
  }
  // coins in the order they are drawn; one that is partly covered shows no letter
  function heap(list) {
    list.forEach((p, i) => {
      const covered = list.some((q, j) => j > i &&
        Math.abs(R(q[0]) - R(p[0])) < 8 && Math.abs(R(q[1]) - R(p[1])) < 8);
      coin(p[0], p[1], 4.4, covered);
    });
  }
  function dishBack(cx, y) {
    px.outlined(() => px.ellipse(cx, y, 9, 2, G0));
  }
  function dishFront(cx, y) {
    const H = [9, 9, 8, 7, 5];
    px.outlined(() => {
      for (let j = 0; j < 5; j++) px.rect(cx - H[j], y + 1 + j, 2 * H[j] + 1, 1, j > 3 ? G0 : G1);
    });
    px.rect(cx - 9, y + 1, 19, 1, G2);
    px.rect(cx - 7, y + 3, 4, 1, G2);
    px.rect(cx + 4, y + 2, 4, 2, G0);
  }

  // ---------- the pile of bills ----------
  function bill(cx, by) {
    const x = R(cx) - 6, y = R(by) - 15;
    px.outlined(() => px.rect(x, y, 13, 15, W[2]));
    px.rect(x + 11, y + 3, 2, 12, W[1]);
    px.rect(x, y, 13, 3, RED);
    px.rect(x + 2, y + 1, 5, 1, W[2]);
    px.sprite(POUND, x + 3, y + 5, { r: RED });
    px.rect(x + 2, y + 13, 8, 1, G1);
  }
  // the same bill held close
  function bigBill(cx, by) {
    const x = cx - 8, y = by - 17;
    px.outlined(() => px.rect(x, y, 17, 17, W[2]));
    px.rect(x + 15, y + 4, 2, 13, W[1]);
    px.rect(x, y, 17, 4, RED);
    px.rect(x + 2, y + 1, 7, 1, W[2]);
    px.sprite(BIG, x + 4, y + 6, { r: RED });
  }
  function slab(x, y, w, c, face) {
    if (face) {
      for (let j = 1; j <= 6; j++) {
        px.rect(x + j, y - j, w - 2 * j, 1, c[2]);
        px.rect(x + w - j - 4, y - j, 4, 1, c[1]);
      }
      px.rect(x + 9, y - 5, Math.min(8, w - 18), 1, RED);
      px.rect(x + 7, y - 3, w - 16, 1, c[0]);
    }
    px.rect(x, y, w, 1, face ? c[1] : c[2]);
    px.rect(x, y + 1, w, 1, c[1]);
    px.rect(x + w - 5, y, 5, 2, c[3]);
    px.rect(x, y + 2, w, 1, c[0]);
  }
  const OFF = [0, 1, -1, 1, 0, -1, 1, 0, -1, 1, 0, -1];
  function pile(cx, base, n, w, cs, slide) {
    const x0 = R(cx - w / 2);
    if (base === 59) px.rect(x0 - 3, 59, w + 8, 1, BR1);
    if (n > 1) px.outlined(() => {
      for (let i = 0; i < n - 1; i++)
        slab(x0 + OFF[i % 12], base - 3 * (i + 1), w, cs[i % cs.length], i === n - 2);
    });
    px.outlined(() => slab(x0 + OFF[(n - 1) % 12] + (slide || 0), base - 3 * n, w, cs[(n - 1) % cs.length], true));
    bill(cx, base);
  }

  // ---------- people ----------
  function hand(rows, x, y, k, flip) {
    px.outlined(() => px.sprite(rows, R(x), R(y), { s: k[1], d: k[0], l: k[2], k: k[4] }, !!flip));
  }
  // shoulder, elbow on the table, forearm up to a cuff, and a hand;
  // a held coin sits at (hx + 12, hy + 7), the thumb in front of it
  function reach(sx, sy, ex, ey, hx, hy, c, k, held) {
    const wx = hx + 1, wy = hy + 13;
    px.outlined(() => limb(sx, sy, 4, ex, ey, 4.2, c));
    // the sleeve runs into the jumper at the shoulder with no seam
    px.rect(sx - 5, sy, 5, 3, c[1]);
    px.outlined(() => limb(ex, ey, 4.2, wx, wy, 3.8, c));
    hand(HOLD, hx, hy, k, false);
    if (held) coin(hx + 12, hy + 7, 4.4);
    hand(THUMB, hx, hy + 7, k, false);
    // the cuff goes square across the wrist
    const dx = wx - ex, dy = wy - ey, L = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / L, uy = dy / L;
    const q = (a, b) => [wx - uy * a + ux * b, wy + ux * a + uy * b];
    px.outlined(() => px.poly([q(-5, -1.5), q(5, -1.5), q(5, 1.5), q(-5, 1.5)], c[2]));
    px.poly([q(1.5, -1.5), q(5, -1.5), q(5, 1.5), q(1.5, 1.5)], c[1]);
  }
  function torso(x, y, c, k) {
    px.outlined(() => px.poly([[x - 6, y + 13], [x + 6, y + 13], [x + 14, y + 16], [x + 18, y + 21],
      [x + 20, 66], [x - 20, 66], [x - 18, y + 21], [x - 14, y + 16]], c[1]));
    px.poly([[x + 11, y + 16], [x + 14, y + 17], [x + 17, y + 21], [x + 19, 66], [x + 13, 66]], c[0]);
    px.line(x - 15, y + 19, x - 10, y + 16, c[2], 1);
    px.line(x - 16, y + 21, x - 17, y + 27, c[2], 1);
    px.line(x - 11, y + 24, x - 12, 62, c[0], 1);
    px.outlined(() => px.rect(x - 4, y + 9, 9, 6, k[0]));
    px.rect(x - 6, y + 15, 13, 2, c[2]);
    px.rect(x - 5, y + 17, 11, 1, c[0]);
  }
  const CURLS = [[-8, -7, 5.3], [-4, -11, 5.3], [2, -12, 5.3], [7, -9, 5.3], [9, -4, 4.3], [-9, -3, 4.3], [0, -7, 7.4]];
  const CROWN = [7, 5, 3, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0];
  function head(x, y, k, o) {
    const h = o.hair, lx = o.lx || 0, ly = o.ly || 0, mood = o.mood;
    px.outlined(() => {
      px.ellipse(x - 10, y + 2, 2, 3, k[1]);
      px.ellipse(x + 10, y + 2, 2, 3, k[0]);
      if (o.curly) CURLS.forEach(q => disc(x + q[0], y + q[1], q[2], h[1]));
      else {
        CROWN.forEach((v, i) => px.rect(x - 11 + v, y - 15 + i, 23 - 2 * v, 1, h[1]));
        px.rect(x - 1, y - 16, 5, 1, h[1]);
      }
      rr(x - 9, y - 9, 19, 21, 6, k[0]);
    });
    rr(x - 9, y - 9, 17, 20, 6, k[1]);
    px.rect(x - 11, y + 2, 1, 2, k[0]);
    px.rect(x - 8, y - 5, 16, 1, k[0]);
    // hair over the forehead
    if (o.curly) {
      px.rect(x - 9, y - 10, 19, 4, h[1]);
      [-7, -2, 3, 7].forEach(a => disc(x + a, y - 7, 2.3, h[1]));
      disc(x + 8, y - 9, 3.3, h[0]);
      disc(x + 10, y - 4, 2.3, h[0]);
      [[-8, -9], [-4, -13], [1, -14], [-3, -8], [3, -9]].forEach(q => {
        px.rect(x + q[0], y + q[1], 3, 1, h[2]);
        px.set(x + q[0] - 1, y + q[1] + 1, h[2]);
      });
      [[-5, -10], [0, -11], [5, -12], [-9, -5]].forEach(q => px.rect(x + q[0], y + q[1], 2, 1, h[0]));
    } else {
      px.rect(x - 9, y - 10, 19, 5, h[1]);
      px.rect(x - 10, y - 5, 4, 2, h[1]);
      px.rect(x - 10, y - 3, 2, 2, h[1]);
      px.rect(x - 2, y - 5, 5, 1, h[1]);
      px.rect(x + 6, y - 12, 3, 2, h[0]);
      px.rect(x + 7, y - 10, 4, 7, h[0]);
      px.rect(x + 9, y - 3, 2, 2, h[0]);
      px.line(x - 8, y - 8, x - 3, y - 13, h[2], 1);
      px.line(x - 7, y - 7, x - 4, y - 10, h[2], 1);
      px.line(x - 2, y - 8, x + 2, y - 12, h[2], 1);
      px.line(x + 2, y - 6, x + 6, y - 10, h[0], 1);
    }
    // cheeks and nose
    px.rect(x - 8, y, 1, 4, k[2]);
    px.rect(x - 7, y + 5, 3, 2, k[3]);
    px.rect(x + 4, y + 5, 3, 2, k[3]);
    px.rect(x - 1, y + 1, 1, 3, k[2]);
    px.rect(x - 1, y + 4, 3, 1, k[0]);
    px.set(x + 1, y + 3, k[0]);
    // eyes
    const blink = S % 3.3 > 3.12;
    [-6, 3].forEach(e => {
      if (mood === "smile") {
        px.rect(x + e + 1, y, 2, 1, K);
        px.set(x + e, y + 1, K);
        px.set(x + e + 3, y + 1, K);
      } else if (blink) {
        px.rect(x + e, y + 1, 4, 1, K);
      } else {
        px.rect(x + e, y - 2, 4, 1, K);
        px.rect(x + e, y - 1, 4, 4, WHITE);
        px.rect(x + e + 1 + lx, y + ly, 2, 3, K);
      }
    });
    // brows
    const b = o.curly ? G0 : h[0];
    if (mood === "worry" || mood === "strain") {
      px.rect(x - 7, y - 3, 2, 1, b); px.rect(x - 5, y - 4, 2, 1, b);
      px.rect(x + 6, y - 3, 2, 1, b); px.rect(x + 4, y - 4, 2, 1, b);
    } else {
      px.rect(x - 6, y - 4, 4, 1, b);
      px.rect(x + 3, y - 4, 4, 1, b);
    }
    // mouth
    if (mood === "smile") {
      px.rect(x - 4, y + 6, 9, 2, K);
      px.rect(x - 3, y + 8, 7, 1, K);
      px.rect(x - 2, y + 9, 5, 1, K);
      px.rect(x - 3, y + 7, 7, 1, WHITE);
      px.rect(x - 2, y + 8, 5, 1, RED);
    } else if (mood === "strain") {
      // a wobbly, worried line
      px.set(x - 4, y + 8, k[4]);
      px.rect(x - 3, y + 7, 2, 1, k[4]);
      px.rect(x - 1, y + 8, 2, 1, k[4]);
      px.rect(x + 1, y + 7, 2, 1, k[4]);
      px.rect(x + 3, y + 8, 2, 1, k[4]);
    } else if (mood === "worry") {
      px.rect(x - 2, y + 7, 5, 1, k[4]);
      px.set(x - 3, y + 8, k[4]);
      px.set(x + 3, y + 8, k[4]);
    } else {
      px.rect(x - 3, y + 8, 7, 1, k[4]);
    }
  }

  // ================= 0: a small coin beside a pile that keeps growing =================
  if (scene === 0) {
    room();
    let n = 3, slide = 0;
    [0.12, 0.22, 0.38, 0.47, 0.74].forEach(a => {
      if (t >= a) { n++; slide = R(18 * (1 - E(a, a + 0.07))); }
    });
    torso(17, 35, BLUE, SKA);
    head(17, 35, SKA, { hair: HAIRA, lx: 1, ly: n > 5 ? -1 : 0, mood: n > 4 ? "worry" : "flat" });
    table();
    pile(81, 59, n, 44, [W, W, W, P, P, O, O, P], slide);
    const go = E(0.36, 0.48), f = E(0.5, 0.6), back = E(0.61, 0.71);
    // the forearm swings on the elbow: out over the dish, then back
    const hx = R(32 + 4 * go - 6 * back), hy = R(31 - go + back);
    dishBack(47, 53);
    if (f > 0) coin(48 - f, 37 + 12 * f, 4.4);
    dishFront(47, 53);
    reach(26, 51, 33, 55, hx, hy, BLUE, SKA, f <= 0);
    if (t > 0.1) px.label("owed", 81, 59 - 3 * n - 12);
    if (t > 0.71) px.label("paid", 47, 40);
    return;
  }

  // ================= 1: the snowball, a bill at its heart, interest in layers =================
  if (scene === 1) {
    const top = x => 30.5 + 0.36 * x;
    const N0 = "#f6fbff", N1 = "#e3eef7", N2 = "#cfe0ee", N3 = "#9fbcd8";
    px.rect(0, 0, 107, 61, "#8cc3e6");
    px.rect(0, 26, 107, 35, "#a6d3ee");
    px.ellipse(30, 48, 44, 20, "#bcdff2");
    px.ellipse(96, 56, 40, 24, "#bcdff2");
    const fir = (x, y) => {
      px.outlined(() => {
        for (let j = 0; j < 5; j++) px.poly([[x, y + j * 7], [x + 4 + j * 3, y + 10 + j * 7], [x - 4 - j * 3, y + 10 + j * 7]], "#3b8468");
      }, "#1f4a44");
      for (let j = 0; j < 5; j++) {
        const w = 4 + j * 3, v = y + j * 7;
        px.poly([[x + 1, v + 3], [x + w - 1, v + 10], [x + 2, v + 10]], "#2a6354");
        px.poly([[x, v], [x - w * 0.7, v + 7], [x - 1, v + 5]], N0);
      }
    };
    fir(87, 27);
    fir(101, 19);
    for (let i = 0; i < 9; i++)
      px.set((i * 29 + 7) % 107, Math.floor((i * 13 + S * 3) % 58), N0);
    const f = E(0, 0.78), r = 11 + 14 * f, x = 13 + 63 * f, y = top(x) - r * 1.063;
    for (let u = 0; u < 107; u++) {
      const v = R(top(u));
      px.rect(u, v, 1, 61 - v, N0);
      px.rect(u, v + 7, 1, 61, N1);
      px.rect(u, v + 18, 1, 61, N2);
      if (u < x) {
        px.rect(u, v, 1, 1, N3);
        px.rect(u, v + 1, 1, 3, N2);
      } else if (u < x + r * 0.8) px.rect(u, v + 1, 1, 2, N2);
    }
    // loose snow thrown up behind
    if (f > 0.02 && f < 0.97) for (let i = 0; i < 5; i++) {
      const p = (S * 1.4 + i / 5) % 1, u = x - r * 0.4 - 11 * p - i;
      px.rect(R(u), R(top(u) - 1 - 18 * p * (1 - p)), 2, 1, N0);
    }
    const g = (f - 1) * 7, D = Math.PI / 180;
    // the outside is a little lumpy, as packed snow is
    px.outlined(() => {
      disc(x, y, r, N3);
      [12, 47, 95, 131, 170, 214, 251, 288, 325].forEach(a =>
        disc(x + (r - 1.7) * Math.cos(a * D + g), y + (r - 1.7) * Math.sin(a * D + g), 2.5, N3));
    });
    disc(R(x) - R(0.06 * r), R(y) - R(0.06 * r), r * 0.9, N2);
    disc(R(x) - R(0.14 * r), R(y) - R(0.14 * r), r * 0.78, N1);
    disc(R(x) - R(0.36 * r), R(y) - R(0.4 * r), r * 0.4, N0);
    // the older, smaller ball still to be seen inside
    if (r > 18.5) {
      disc(x, y, 16.6, N3);
      disc(x, y, 15.6, N1);
      disc(R(x) - 2, R(y) - 2, 12.5, N0);
    }
    const A2 = [180, 236, 262, 290, 318, 346, 14, 42, 70, 98, 126, 153];
    const J2 = [0, 0.4, -0.3, 0.5, 0, -0.4, 0.4, 0, 0.5, -0.3, 0.3, -0.2];
    for (let i = 0; i < 12; i++) {
      const j = (i * 5) % 12;
      if (r > 19 + i * 0.28) {
        const a = A2[j] * D + g, q = Math.min(20.3 + J2[j], r - 3.4);
        coin(x + q * Math.cos(a), y + q * Math.sin(a), 2.6);
      }
    }
    for (let i = 0; i < 5; i++) if (r > 12.6 + i * 0.6) {
      const a = (210 + i * 72) * D + g, q = Math.min(12.8, r - 4.5);
      coin(x + q * Math.cos(a), y + q * Math.sin(a), 4.4);
    }
    bill(x, R(y) + 8);
    if (t > 0.78) {
      // thin plain lines, each stopping at the edge of its coin
      px.line(33, 8, R(x) - 16, R(y) - 9, "#ffd84d", 1);
      px.line(36, 17, R(x) - 24, R(y) - 1, "#ffd84d", 1);
    }
    if (t > 0.12) px.label("interest", 22, 7);
    if (t > 0.52) px.label("on interest", 22, 16);
    return;
  }

  // ================= 2: nine coins to interest, one to the debt =================
  if (scene === 2) {
    room();
    const five = E(0.5, 0.62);
    torso(53, 30, BLUE, SKA);
    head(53, 30, SKA, { hair: HAIRA, lx: t < 0.5 ? -1 : 1, ly: 0, mood: t > 0.6 ? "worry" : "flat" });
    table();
    // the one coin is paid, and one thin sheet slides off the top
    const off = t < 0.82;
    pile(90, 59, off ? 12 : 11, 28, [W, W, P, W, P, W], off ? R(32 * E(0.62, 0.82)) : 0);
    arrow(43, 13, Math.PI, 12 * E(0.06, 0.18), O[1], 1.8, 6);
    arrow(67, 23, 0, 7 * E(0.46, 0.54), O[1], 0.6, 4);
    // the sack, open at the top
    px.rect(2, 59, 37, 1, BR1);
    px.outlined(() => px.ellipse(19, 26, 13, 4, BR0));
    // the first three drop down inside, the next three reach the brim, the last three heap up
    const AIM = [[14, 28], [24, 28], [19, 28], [11, 23], [27, 23], [19, 25], [13, 19], [25, 19], [19, 17]];
    // where each one starts: the upper row goes first, then the row on the table
    const FROM = [[44, 48], [49, 48], [54, 48], [59, 48], [41, 54], [46, 54], [51, 54], [56, 54], [61, 54]];
    const fl = i => E(0.02 + i * 0.048, 0.13 + i * 0.048);
    const at = i => along([FROM[i], [40, FROM[i][1] - 1], [38, 22], [32, 13], AIM[i]], fl(i));
    [0, 1, 2].forEach(i => { if (fl(i) >= 1) coin(AIM[i][0], AIM[i][1], 4.4, true); });
    heap([6, 7, 8, 3, 4, 5].filter(i => fl(i) >= 1).map(i => AIM[i]));
    // one just dropping in goes behind the front of the sack
    for (let i = 0; i < 9; i++) if (fl(i) > 0.8 && fl(i) < 1) {
      const p = at(i);
      coin(p[0], p[1], 4.4);
    }
    px.outlined(() => px.poly([[6, 27], [12, 30], [19, 31], [26, 30], [32, 27], [31, 34], [35, 43], [35, 53],
      [31, 58], [7, 58], [3, 53], [3, 43], [7, 34]], OAK));
    px.poly([[28, 31], [31, 30], [31, 34], [35, 43], [35, 53], [31, 58], [25, 58], [30, 50], [29, 40]], BR2);
    px.line(8, 37, 6, 44, SKA[1], 2);
    px.line(6, 45, 6, 50, SKA[1], 1);
    px.line(13, 34, 12, 39, BR2, 1);
    px.line(24, 34, 25, 39, BR2, 1);
    px.line(19, 34, 19, 37, BR2, 1);
    px.line(7, 28, 12, 30, SKA[1], 2);
    px.line(12, 30, 19, 31, SKA[1], 2);
    px.line(19, 31, 26, 30, SKA[1], 2);
    px.line(26, 30, 31, 28, SKA[1], 2);
    px.sprite(BIG, 15, 42, { r: BR1 });
    // the coins of the payment; they go round his face, not across it
    const row = [[66 + 4 * five, 54 - 6 * Math.sin(Math.PI * five)]];
    [8, 7, 6, 5, 4, 3, 2, 1, 0].forEach(i => { if (fl(i) <= 0) row.push(FROM[i]); });
    [8, 7, 6, 5, 4, 3, 2, 1, 0].forEach(i => { if (fl(i) > 0 && fl(i) <= 0.8) row.push(at(i)); });
    heap(row);
    px.label("interest", 17, 7);
    if (t > 0.44) px.label("debt", 90, 7);
    return;
  }

  // ================= 3: the pay day goes by, and fees land =================
  if (scene === 3) {
    room();
    table();
    px.rect(8, 53, 51, 1, K);
    px.outlined(() => px.rect(5, 5, 51, 48, W[2]));
    px.rect(5, 51, 51, 1, G1);
    px.rect(5, 52, 51, 1, W[1]);
    px.rect(5, 5, 51, 9, RED);
    px.rect(5, 5, 51, 1, "#f2776c");
    px.rect(5, 12, 51, 2, "#a02a30");
    for (let i = 0; i < 8; i++) {
      const u = 8 + i * 6;
      px.outlined(() => px.rect(u, 3, 2, 5, G1));
      px.rect(u, 3, 1, 5, G2);
    }
    const day = Math.floor(18.99 * E(0, 0.17));
    for (let i = 0; i < 35; i++) {
      const u = 7 + (i % 7) * 7, v = 16 + Math.floor(i / 7) * 7;
      const gone = i < day;
      px.rect(u, v, 6, 6, gone ? G1 : G2);
      px.rect(u, v + 5, 6, 1, gone ? G0 : G1);
    }
    coin(31, 33, 6.4);
    if (day > 17) cross(31, 33, 7);
    pile(82, 59, 7, 40, [W, W, P, W, P, W, W], 0);
    // a fee: an orange paper bill, red strip on top, writing below, one corner turned up
    const fee = (a, x, y) => {
      const q = E(a, a + 0.12);
      if (q <= 0) return;
      const v = R(y - 45 * (1 - q));
      px.outlined(() => {
        px.rect(x, v, 28, 14, O[1]);
        for (let i = 0; i < 3; i++) px.rect(x, v + 14 + i, 27 - i, 1, O[1]);
      });
      px.rect(x, v + 3, 1, 14, O[2]);
      px.rect(x + 26, v + 3, 2, 11, O[3]);
      for (let i = 0; i < 3; i++) px.rect(x + 24, v + 13 + i, 3 - i, 1, O[2]);
      px.rect(x, v, 28, 3, RED);
      px.rect(x + 2, v + 1, 9, 1, W[2]);
      px.rect(x + 4, v + 13, 17, 1, O[0]);
      px.rect(x + 4, v + 15, 11, 1, O[0]);
      if (q >= 1) px.label("+ fee", x + 14, v + 8);
    };
    // the second one lands tucked in behind the first
    fee(0.56, 70, 5);
    fee(0.22, 68, 22);
    return;
  }

  // ================= 4: a missed month, and every bill after it is far bigger =================
  if (scene === 4) {
    px.rect(0, 0, 53, 61, "#47648a");
    px.rect(0, 30, 53, 31, "#3f5a7e");
    px.rect(53, 0, 54, 61, "#864656");
    px.rect(53, 30, 54, 31, "#783d4d");
    const C = [9, 27, 45, 62, 80, 97];
    const L = [
      ["..rrr", "...r.", "...r.", "r..r.", ".rr.."],
      [".rrrr", ".r...", ".rrr.", ".r...", ".r..."],
      ["r...r", "rr.rr", "r.r.r", "r...r", "r...r"],
      [".rrr.", "r...r", "rrrrr", "r...r", "r...r"],
      ["r...r", "rr.rr", "r.r.r", "r...r", "r...r"],
      ["..rrr", "...r.", "...r.", "r..r.", ".rr.."]
    ];
    // a month's bill, standing on the shelf: h cells tall, red strip on top
    const owed = (cx, h, dear) => {
      if (h < 4) return;
      const x = cx - 6, y = 47 - h, c = dear ? O : W;
      px.outlined(() => px.rect(x, y, 13, h, dear ? O[1] : W[2]));
      if (dear) px.rect(x, y + 3, 1, h - 3, O[2]);
      px.rect(x + 11, y + 3, 2, h - 3, dear ? O[3] : W[1]);
      px.rect(x, y, 13, 3, RED);
      px.rect(x + 2, y + 1, 5, 1, W[2]);
      if (!dear) {
        if (h >= 12) px.sprite(POUND, x + 3, y + 4, { r: RED });
        return;
      }
      if (h >= 17) px.sprite(BIG, x + 2, y + 5, { r: BR0 });
      // line after line of what is charged
      for (let j = 18, i = 0; j < h - 1; j += 3, i++) px.rect(x + 2, y + j, i % 2 ? 6 : 8, 1, c[0]);
    };
    owed(C[0], 12, false);
    owed(C[1], R(12 * E(0.02, 0.08)), false);
    owed(C[2], R(12 * E(0.07, 0.14)), false);
    owed(C[3], R(34 * E(0.4, 0.52)), true);
    owed(C[4], R(34 * E(0.53, 0.65)), true);
    owed(C[5], R(34 * E(0.67, 0.8)), true);
    px.rect(0, 47, 107, 14, BR2);
    px.rect(0, 47, 107, 1, K);
    px.rect(0, 48, 107, 1, OAK);
    for (let i = 0; i < 6; i++) {
      const x = C[i] - 6;
      px.outlined(() => px.rect(x, 50, 13, 10, W[2]));
      px.rect(x, 50, 13, 2, i < 3 ? BLUE[1] : RED);
      px.rect(x + 11, 52, 2, 8, W[1]);
      px.sprite(L[i], x + 4, 53, { r: K });
    }
    if (t > 0.15) cross(45, 40, 5);
    arrow(31, 29, -Math.PI / 4, 21 * E(0.32, 0.44), O[1], 1.8, 8);
    px.rect(53, 0, 1, 61, K);
    px.label("cheap rate", 26, 7);
    if (t > 0.4) px.label("high rate", 80, 7);
    return;
  }

  // ================= 5: one bill, and a year later =================
  if (scene === 5) {
    const c = 22;
    px.rect(0, 0, 45, 61, WALL);
    px.rect(0, 42, 45, 19, WALL2);
    px.rect(45, 0, 62, 61, "#864656");
    px.rect(45, 42, 62, 19, "#783d4d");
    // then: one bill in his hands
    torso(c, 28, BLUE, SKA);
    head(c, 28, SKA, { hair: HAIRA, lx: 0, ly: 0, mood: "flat" });
    px.outlined(() => limb(c - 17, 64, 4.6, c - 13, 55, 4, BLUE));
    px.outlined(() => limb(c + 17, 64, 4.6, c + 13, 55, 4, BLUE));
    bigBill(c, 60);
    hand(GRIP, c - 14, 47, SKA, false);
    hand(GRIP, c + 8, 47, SKA, true);
    px.rect(45, 0, 1, 61, K);

    // and what it grows into: the whole of him, sinking under a tower of sheets
    px.rect(46, 57, 61, 4, "#66333f");
    let n = 1, slide = 0;
    [0.14, 0.24, 0.34, 0.44, 0.54, 0.64, 0.74].forEach(a => {
      if (t >= a) { n++; slide = R(14 * (1 - E(a, a + 0.07))); }
    });
    // b: the underside of the pile; h: his hips. Both come down as it gets heavier
    const m = 81, d = E(0.12, 0.82), b = R(24 + 8 * d), h = R(43 + 6 * d);
    const TR = ["#2b2f4a", "#454c74", "#6a72a0"];
    const shake = d > 0.5 ? R(0.7 * Math.sin(S * 7)) : 0;
    // legs: the knees buckle in towards each other while the feet slide apart
    [-1, 1].forEach(s => {
      const kx = m + s * (4 - 1.6 * d) + shake, ky = (h + 58) / 2, fx = m + s * (4 + 5 * d);
      px.outlined(() => {
        cap(m + s * 4, h, 2.6, kx, ky, 2.4, TR[1]);
        cap(kx, ky, 2.4, fx, 56, 2, TR[1]);
      });
      px.line(R(kx) + 1, R(ky) + 1, R(fx) + 1, 56, TR[0], 1);
      px.line(R(m + s * 4) - 1, h + 1, R(kx) - 1, R(ky), TR[2], 1);
      const sx = R(fx) - 3 + s;
      px.outlined(() => px.rect(sx, 57, 6, 3, BR1));
      px.rect(sx + 1, 57, 3, 1, BR2);
      px.rect(sx, 59, 6, 1, BR0);
    });
    // jumper
    px.outlined(() => rr(m - 7, b + 11, 15, h - b - 9, 2, BLUE[1]));
    px.rect(m + 5, b + 13, 3, h - b - 13, BLUE[0]);
    // each arm: out from the shoulder to a bent elbow, then up to the pile
    [-1, 1].forEach(s => {
      px.outlined(() => limb(m + s * 6, b + 14, 2.4, m + s * 11, b + 12, 2.4, BLUE));
      px.rect(s < 0 ? m - 6 : m + 3, b + 13, 4, 2, BLUE[1]);
      px.outlined(() => limb(m + s * 11, b + 12, 2.4, m + s * 11, b + 3, 2, BLUE));
    });
    // his head, pressed down between his shoulders
    const y = b + 1, sore = n > 4;
    px.outlined(() => {
      px.rect(m - 8, y + 6, 2, 3, SKA[1]);
      px.rect(m + 7, y + 6, 2, 3, SKA[0]);
      rr(m - 6, y - 1, 13, 14, 4, SKA[0]);
      px.rect(m - 7, y - 1, 15, 5, HAIRA[1]);
    });
    rr(m - 6, y - 1, 12, 13, 4, SKA[1]);
    px.rect(m - 7, y - 1, 15, 5, HAIRA[1]);
    px.rect(m - 7, y + 4, 2, 2, HAIRA[1]);
    px.rect(m + 4, y - 1, 4, 5, HAIRA[0]);
    px.rect(m + 6, y + 4, 2, 2, HAIRA[0]);
    px.line(m - 5, y + 3, m - 3, y + 1, HAIRA[2], 1);
    px.line(m - 1, y + 3, m + 1, y + 1, HAIRA[2], 1);
    [-5, 3].forEach(e => {
      px.rect(m + e, y + 6, 3, 3, WHITE);
      px.rect(m + e + (e < 0 ? 1 : 0), y + (n > 1 ? 6 : 7), 2, 2, K);
    });
    if (n > 1) {
      // brows up in the middle
      px.set(m - 5, y + 5, HAIRA[0]); px.rect(m - 4, y + 4, 2, 1, HAIRA[0]);
      px.set(m + 5, y + 5, HAIRA[0]); px.rect(m + 3, y + 4, 2, 1, HAIRA[0]);
    } else {
      px.rect(m - 5, y + 5, 3, 1, HAIRA[0]);
      px.rect(m + 3, y + 5, 3, 1, HAIRA[0]);
    }
    px.rect(m, y + 7, 2, 1, SKA[0]);
    px.rect(m - 5, y + 9, 2, 1, SKA[3]);
    px.rect(m + 4, y + 9, 2, 1, SKA[3]);
    if (sore) {
      // teeth gritted
      px.rect(m - 3, y + 9, 7, 3, K);
      px.rect(m - 2, y + 10, 5, 1, WHITE);
    } else if (n > 1) {
      px.rect(m - 1, y + 10, 3, 1, SKA[4]);
      px.set(m - 2, y + 11, SKA[4]);
      px.set(m + 2, y + 11, SKA[4]);
    } else px.rect(m - 2, y + 10, 5, 1, SKA[4]);
    // the tower, leaning further with every sheet
    const LEAN = [0, 1, 2, 4, 5, 7, 8, 9], CS = [W, P, O, P, P, O, P, P];
    if (n > 1) px.outlined(() => {
      for (let i = 0; i < n - 1; i++) slab(66 + LEAN[i], b - 3 * (i + 1), 31, CS[i], i === n - 2);
    });
    px.outlined(() => slab(66 + LEAN[n - 1] + slide, b - 3 * n, 31, CS[n - 1], true));
    bill(m, b);
    const FIST = ["ldldl", "sdsds", "sssss", "ssssd", ".sdd."];
    hand(FIST, m - 13, b - 2, SKA, false);
    hand(FIST, m + 9, b - 2, SKA, false);
    px.label("owes £100", c, 7);
    if (t > 0.56) px.label("a year later", 60, 7);
    return;
  }

  // ================= 6: paid extra and with help, a pile taller than they are goes down, two sheets for every coin =================
  room();
  const help = E(0.38, 0.5), glad = t > 0.72;
  torso(12, 34, GREEN, SKB);
  head(12, 34, SKB, { hair: HAIRB, curly: true, lx: 1, ly: 0, mood: t > 0.5 ? "smile" : "flat" });
  torso(37, 32, BLUE, SKA);
  head(37, 32, SKA, { hair: HAIRA, lx: t > 0.36 && t < 0.52 ? -1 : 1, ly: 0, mood: glad ? "smile" : t < 0.3 ? "worry" : "flat" });
  if (help > 0) {
    // the helper's arm comes across and his hand lies over the boy's shoulder
    const hx = R(10 + 12 * help), hy = R(62 - 20 * help);
    px.outlined(() => limb(hx - 14, hy + 15, 4.6, hx - 3, hy + 5, 3.6, GREEN));
    hand(PAT, hx, hy, SKB, false);
    px.outlined(() => px.rect(hx - 3, hy + 1, 3, 8, GREEN[2]));
    px.rect(hx - 3, hy + 6, 3, 3, GREEN[1]);
  }
  table();
  const AIM = [[63, 49], [73, 49], [68, 49], [65, 46], [71, 46], [68, 42]];
  // thirteen sheets, and two go with every coin until a single sheet is left
  let n = 13, slide = 0;
  for (let i = 0; i < 6; i++) {
    const land = 0.19 + i * 0.11;
    if (t >= land) {
      const q = E(land, land + 0.08);
      n = q >= 1 ? 11 - 2 * i : q > 0.5 ? 12 - 2 * i : 13 - 2 * i; slide = q >= 1 ? 0 : R(30 * ((q * 2) % 1));
    }
  }
  pile(91, 59, n, 26, [W, P, W, P, O, W, P], slide);
  // all but gone
  if (t > 0.86) px.outlined(() => { px.line(83, 29, 88, 34, "#3fae5a", 3); px.line(88, 34, 98, 22, "#3fae5a", 3); });
  dishBack(68, 53);
  const paid = [];
  for (let i = 0; i < 6; i++) {
    const a = 0.1 + i * 0.11, q = E(a, a + 0.09);
    if (q > 0) paid.push([68 + (AIM[i][0] - 68) * q, 31 + (AIM[i][1] - 31) * q]);
  }
  heap(paid);
  dishFront(68, 53);
  reach(46, 48, 53, 55, 56, 24, BLUE, SKA, true);
  if (t > 0.06) px.label("pay extra", 57, 7);
  if (t > 0.4) px.label("ask for help", 17, 7);
}
