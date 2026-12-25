// "How does a QR code still work when torn?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a QR code still work when torn?', title = 'QR CODE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A torn QR code can still work because it hides spare clues inside. So a scanner can rebuild the bits that are missing.',
  'The information isn\'t stored in just one place in that square. It\'s spread out, with spare clues tucked among the black and white blocks.',
  'First, the scanner finds the three big corners to get its bearings. Then it reads whatever blocks are still clear and undamaged.',
  'The spare clues let it work out the gaps, like guessing a word you half-heard across a noisy room. It fills in the missing bits.',
  'Some QR codes carry more spares than others. The toughest can lose nearly a third of their pattern and still work, but they look more crowded.',
  'But the spares can\'t help if too much is gone. Rip off just one big corner, and many scanners can\'t even find their bearings.',
  'Still, a torn code is often worth a try, if you\'re sure who put it there. The spares doing the quiet rebuilding might be exactly enough to save it.'
];
export const seconds = [6.5, 7, 7.4, 7, 7.7, 7.1, 6.6];

export function draw(scene, t, px) {
  const OUT = "#1a1a24", INK = "#20222e", PAPER = "#f7f3e8", EDGE = "#e2dccb", RIM = "#cfc6b0";
  const GOLD = "#d97a00", GOLDM = "#f5a524", GOLDL = "#ffd766", GLEAM = "#ffe9a3";
  const BLUE = "#2458a8", BLUEL = "#bfdcf8";
  const MINT = "#d3f2cc", HOLE = "#9dbac4", UNREAD = "#cbcbc6";
  const BG = "#3b7f95", PLANK = "#357488", SHADE = "#2c6276", BEAM = "#7fc0d0";
  const BODY = "#454c66", BODYL = "#6d7696", SCREEN = "#d3e6ea";
  const GREEN = "#2fb45c", RED = "#d8433b", WHITE = "#ffffff";
  const sec = px.seconds || 0;

  const frac = (v) => v - Math.floor(v);
  const H = (c, r, s) => frac(Math.sin(c * 12.9898 + r * 78.233 + s * 37.719) * 43758.5453);

  // the code is built of tiles, two blocks wide and four high
  const tcOf = (c) => (c < 6 ? Math.floor(c / 2) : Math.floor((c - 1) / 2));
  const trOf = (r) => Math.max(0, Math.floor((r - 1) / 4));

  function isSpare(tc, tr, mode) {
    if (mode === 0) return (tc + tr) % 2 === 0;
    const m = (2 * tc + tr) % 5;
    return mode === 1 ? m === 0 : (m === 0 || m === 1 || m === 3);
  }

  // 0/1 fixed pattern light/dark, 2/3 information light/dark, 4/5 spare light/dark
  function kind(c, r, N, mode) {
    if (c < 0 || r < 0 || c >= N || r >= N) return 0;
    const f = [[0, 0], [N - 7, 0], [0, N - 7]];
    for (let i = 0; i < 3; i++) {
      const d = Math.max(Math.abs(c - f[i][0] - 3), Math.abs(r - f[i][1] - 3));
      if (d <= 4) return d === 4 || d === 2 ? 0 : 1;
    }
    if (c === 6 || r === 6) return (c + r) % 2 === 0 ? 1 : 0;
    if (N === 41) {
      const d = Math.max(Math.abs(c - 34), Math.abs(r - 34));
      if (d <= 2) return d === 1 ? 0 : 1;
    }
    if (c === 8 && r === N - 8) return 1;
    const seed = mode === 1 ? 4 : 1;
    const dark = ((c + r) % 2 === 0) !== (H(c, r, seed) < 0.4) ? 1 : 0;
    if ((r === 8 && (c <= 8 || c >= N - 8)) || (c === 8 && (r <= 8 || r >= N - 8))) return dark;
    return (isSpare(tcOf(c), trOf(r), mode) ? 4 : 2) + dark;
  }
  const K = (c, r) => kind(c, r, 21, 0);

  // torn edges: above 0 means the paper is gone there
  const J = [0, 2, -1, 1, 3, 0, -2, 1, -1, 2, 0, -2, 3, 1, -1, 0, 2];
  function jag(d) {
    const i = d / 4 + 40, a = Math.floor(i), f = i - a;
    return J[a % 17] * (1 - f) + J[(a + 1) % 17] * f;
  }
  const smallCut = (u, v) => u + v - 64 - jag(u - v);
  const wideCut = (u, v) => u + v - 58 - jag(u - v);
  const halfCut = (u, v) => u - (25 - v * 0.15) - jag(v);
  const missing = (c, r, cut) => cut(2 * c + 0.5, 2 * r + 0.5) > -1;

  const wave = (tc, tr) => Math.sin(sec * 1.3 - (tc + tr * 2) * 0.7) > 0.93;
  function goldAt(c, r, k) {
    if (k & 1) return GOLD;
    return wave(tcOf(c), trOf(r)) ? GLEAM : GOLDL;
  }
  const litBy = (c, r, a, b) => t >= a + (b - a) * H(tcOf(c), trOf(r), 7);
  function tone(c, r, k, a, b) {
    if (k >= 4 && litBy(c, r, a, b)) return goldAt(c, r, k);
    return k & 1 ? INK : PAPER;
  }

  function background() {
    px.rect(0, 0, 107, 61, BG);
    px.rect(0, 27, 107, 1, PLANK);
    px.rect(0, 47, 107, 1, PLANK);
    if (scene !== 0) px.rect(0, 7, 107, 1, PLANK);
  }

  // a printed sheet of paper, cell by cell, with its torn edge
  function sheet(o) {
    const size = o.N * o.S, m = 3;
    const mt = o.mt === undefined ? m : o.mt, mb = o.mb === undefined ? m : o.mb;
    const pap = o.pap || PAPER, edge = o.edge || EDGE, rim = o.rim || RIM;
    for (let v = -mt; v < size + mb; v++) {
      for (let u = -m; u < size + m; u++) {
        const q = o.cut ? o.cut(u, v) : -9;
        if (q > 0) continue;
        let c;
        if (o.flat) c = o.flat;
        else if (q > -2) c = rim;
        else if (u >= 0 && v >= 0 && u < size && v < size) {
          const mc = Math.floor(u / o.S), mr = Math.floor(v / o.S);
          const k = kind(mc, mr, o.N, o.mode);
          c = o.col ? o.col(mc, mr, k) : tone(mc, mr, k, o.a, o.b);
          if (c === PAPER) c = pap;
        } else c = (u >= size + m - 1 || v >= size + mb - 1) ? edge : pap;
        px.set(o.x + u, o.y + v, c);
      }
    }
  }
  function paper(o) {
    sheet(Object.assign({}, o, { x: o.x + 2, y: o.y + 2, flat: SHADE }));
    px.outlined(() => sheet(o));
  }
  function tornPaper(x, y, mt, mb, a, b) {
    paper({ x: x, y: y, N: 21, S: 2, mt: mt, mb: mb, mode: 0, cut: smallCut, a: a, b: b });
  }

  // the code as the phone sees it
  function view(ox, oy, S, fn) {
    for (let r = -1; r <= 21; r++) {
      for (let c = -1; c <= 21; c++) {
        px.rect(ox + c * S, oy + r * S, S, S, fn(c, r, K(c, r)));
      }
    }
  }

  // the hole heals from its torn edge outwards: each lost block comes back
  // gold, then settles into the black or white it used to be
  function seen(c, r, k, la, lb, fa, fb, dur) {
    const s = c + r;
    if (missing(c, r, smallCut)) {
      const w = Math.max(0, Math.min(1, (s - 30 + 2.5 * H(c, r, 3)) / 14));
      const at = fa + (fb - fa) * w;
      if (t < at) return HOLE;
      if (t < at + dur) return k & 1 ? GOLD : GOLDL;
      return k & 1 ? INK : MINT;
    }
    // a gleam runs through the spares towards the hole while it heals
    if (k >= 4 && t > fa - 0.2 && t < fb && litBy(c, r, la, lb)) {
      if (frac((s - 150 * (t - fa)) / 30) > 0.86) return k & 1 ? GOLDM : GLEAM;
    }
    return tone(c, r, k, la, lb);
  }

  function smallPhone(X, Y, fn) {
    px.outlined(() => {
      px.rect(X + 1, Y, 29, 41, BODY);
      px.rect(X, Y + 1, 31, 39, BODY);
      px.rect(X + 1, Y + 1, 1, 38, BODYL);
      px.rect(X + 2, Y, 26, 1, BODYL);
      px.rect(X + 13, Y + 1, 5, 1, OUT);
      px.rect(X + 3, Y + 3, 25, 35, SCREEN);
    });
    view(X + 5, Y + 5, 1, fn);
  }
  function bigPhone(fn) {
    px.outlined(() => {
      px.rect(57, 2, 46, 62, BODY);
      px.rect(56, 3, 48, 62, BODY);
      px.rect(55, 4, 50, 62, BODY);
      px.rect(58, 2, 44, 1, BODYL);
      px.rect(55, 5, 1, 60, BODYL);
      px.rect(76, 4, 8, 1, OUT);
      px.rect(57, 6, 46, 60, SCREEN);
    });
    view(59, 9, 2, fn);
  }

  // four corner marks round one big square of the code
  function bracket(fx, fy, p, c, S) {
    const th = S || 2;
    const L = Math.round((th === 2 ? 5 : 3) * p), w = 7 * th + 4, x = fx - 2, y = fy - 2;
    if (L < 1) return;
    px.rect(x, y, L, th, c);
    px.rect(x, y, th, L, c);
    px.rect(x + w - L, y, L, th, c);
    px.rect(x + w - th, y, th, L, c);
    px.rect(x, y + w - th, L, th, c);
    px.rect(x, y + w - L, th, L, c);
    px.rect(x + w - L, y + w - th, L, th, c);
    px.rect(x + w - th, y + w - L, th, L, c);
  }

  function mark(cx, cy, r, p, good) {
    if (p <= 0.05) return;
    const q = Math.max(1, Math.round(r * p));
    px.outlined(() => px.ellipse(cx, cy, q, q, good ? GREEN : RED));
    if (p < 0.7) return;
    const w = r > 4 ? 2 : 1;
    if (good) {
      const ax = cx - Math.round(r * 0.5), bx = cx - Math.round(r * 0.1), by = cy + Math.round(r * 0.45);
      px.line(ax, cy, bx, by, WHITE, w);
      px.line(bx, by, cx + Math.round(r * 0.5), cy - Math.round(r * 0.45), WHITE, w);
    } else {
      const d = Math.round(r * 0.4);
      px.line(cx - d, cy - d, cx + d, cy + d, WHITE, w);
      px.line(cx + d, cy - d, cx - d, cy + d, WHITE, w);
    }
  }

  background();

  if (scene === 0) {
    tornPaper(10, 18, 1, 1, 0.2, 0.42);
    const X = 69, Y = 19;
    px.rect(X + 2, Y + 3, 32, 40, SHADE);
    smallPhone(X, Y, (c, r, k) => seen(c, r, k, 0.2, 0.42, 0.54, 0.74, 0.07));
    mark(X + 15, Y + 32, 4, px.ease(0.77, 0.85), true);
    return;
  }

  if (scene === 1) {
    // the whole code, and one patch of it blown up beside it
    const col = (c, r, k) => {
      const tc = tcOf(c), tr = trOf(r);
      if (k === 2 || k === 3) {
        const at = tc === 9 && tr === 4 ? 0.08 : 0.33 + 0.25 * H(tc, tr, 5);
        if (t >= at) return k & 1 ? BLUE : BLUEL;
      } else if (k >= 4) {
        const at = tc === 6 && tr === 4 ? 0.62 : 0.64 + 0.17 * H(tc, tr, 9);
        if (t >= at) return goldAt(c, r, k);
      }
      return k & 1 ? INK : PAPER;
    };
    paper({ x: 6, y: 9, N: 21, S: 2, mode: 0, col: col });

    // the beam from the small frame to the close-up
    px.poly([[49, 34], [59, 4], [59, 45], [49, 51]], BEAM);
    px.rect(31, 34, 18, 1, BEAM);
    px.rect(31, 51, 18, 1, BEAM);
    px.rect(31, 34, 1, 18, BEAM);
    px.rect(48, 34, 1, 18, BEAM);

    px.rect(62, 7, 41, 41, SHADE);
    px.outlined(() => {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        px.rect(60 + c * 5, 5 + r * 5, 5, 5, col(13 + c, 13 + r, K(13 + c, 13 + r)));
      }
    });
    if (t >= 0.08) {
      px.rect(94, 46, 2, 3, BLUEL);
      px.label("info", 95, 53);
    }
    if (t >= 0.62) {
      px.rect(64, 46, 2, 3, GOLDL);
      px.label("spares", 65, 53);
    }
    return;
  }

  if (scene === 2) {
    tornPaper(6, 9, 3, 3, 5, 6);
    const s = px.ease(0.5, 0.83) * 21;
    const found = [0.15, 0.23, 0.31];
    bigPhone((c, r, k) => {
      if (missing(c, r, smallCut)) return HOLE;
      if (!(k & 1)) return PAPER;
      let on = s > r + 0.5;
      if (c < 7 && r < 7) on = t > found[0] + 0.03;
      else if (c > 13 && r < 7) on = t > found[1] + 0.03;
      else if (c < 7 && r > 13) on = t > found[2] + 0.03;
      return on ? INK : UNREAD;
    });
    const spots = [[0, 0], [28, 0], [0, 28]];
    for (let i = 0; i < 3; i++) {
      const p = px.ease(found[i], found[i] + 0.07);
      bracket(6 + spots[i][0], 9 + spots[i][1], p, GREEN);
      bracket(59 + spots[i][0], 9 + spots[i][1], p, GREEN);
    }
    if (s > 0.05 && s < 20.95) {
      const y = 9 + Math.round(s * 2);
      for (let x = 3; x <= 50; x++) {
        if (smallCut(x - 6, y - 9) <= 0) px.rect(x, y, 1, 2, GREEN);
      }
      px.rect(57, y, 46, 2, GREEN);
    }
    return;
  }

  if (scene === 3) {
    // the paper stays torn; on the phone the hole heals
    tornPaper(6, 9, 3, 3, 0.0, 0.16);
    bigPhone((c, r, k) => seen(c, r, k, 0.0, 0.16, 0.26, 0.75, 0.1));
    bracket(59, 9, 1, GREEN);
    bracket(87, 9, 1, GREEN);
    bracket(59, 37, 1, GREEN);
    return;
  }

  if (scene === 4) {
    // two new codes, each on its own coloured paper, given the same tear
    const fall = Math.round(px.ease(0.55, 0.75) * 52);
    const codes = [
      { x: 6, y: 9, N: 21, S: 2, mode: 1, a: 0.06, b: 0.2,
        pap: "#f9dcd8", edge: "#e8c0bb", rim: "#d3a29d" },
      { x: 59, y: 9, N: 41, S: 1, mode: 2, a: 0.16, b: 0.45,
        pap: "#dcecf6", edge: "#bcd3e2", rim: "#9db8ca" }
    ];
    for (let i = 0; i < 2; i++) {
      const base = codes[i];
      if (fall === 0) {
        paper(base);
      } else {
        paper(Object.assign({}, base, { cut: wideCut }));
        if (fall < 52) {
          px.outlined(() => sheet(Object.assign({}, base, {
            x: base.x + Math.min(2, fall), y: base.y + fall,
            cut: (u, v) => -wideCut(u, v) + 0.01
          })));
        }
      }
    }
    const p = px.ease(0.74, 0.83);
    mark(44, 47, 6, p, false);
    mark(97, 47, 6, p, true);
    return;
  }

  if (scene === 5) {
    // the code rips in two; both halves stay whole and in view
    const rip = px.ease(0.12, 0.42);
    const dx = Math.round(rip * 12), dy = Math.round(rip * 4);
    const base = { x: 6, y: 9, N: 21, S: 2, mode: 0, a: -2, b: -1 };
    if (dx === 0) {
      paper(base);
    } else {
      paper(Object.assign({}, base, { cut: halfCut }));
      paper(Object.assign({}, base, {
        x: 6 + dx, y: 9 + dy,
        cut: (u, v) => -halfCut(u, v) + 0.01
      }));
    }
    const X = 71, Y = 10;
    px.rect(X + 2, Y + 3, 32, 40, SHADE);
    smallPhone(X, Y, (c, r, k) => {
      if (missing(c, r, halfCut) && t > 0.2 + (r + 1) * 0.006) return HOLE;
      return tone(c, r, k, -2, -1);
    });
    bracket(X + 5, Y + 5, 1, GREEN, 1);
    bracket(X + 5, Y + 19, 1, GREEN, 1);
    bracket(X + 19, Y + 5, 1, t > 0.25 ? RED : GREEN, 1);
    mark(X + 15, Y + 32, 4, px.ease(0.5, 0.62), false);
    return;
  }

  // scene 6: a hand lifts the phone to the torn code
  tornPaper(6, 9, 3, 3, 0.26, 0.44);
  const up = px.ease(0, 0.25);
  const bob = up >= 1 ? Math.round(Math.sin(sec * 1.3) * 0.7) : 0;
  const X = 67, Y = Math.round(34 - 30 * up) + bob;
  const SKIN = "#b9784a", SKINL = "#d39563", SKIND = "#95592f", NAIL = "#ecc09c";

  // the palm and the backs of the fingers, behind the phone
  px.outlined(() => {
    px.rect(X - 4, Y + 15, 10, 1, SKIN);
    px.rect(X - 5, Y + 16, 12, 26, SKIN);
    px.rect(X + 30, Y + 30, 7, 15, SKIN);
    px.poly([[X - 5, Y + 40], [X + 36, Y + 40], [X + 36, Y + 45], [X + 28, Y + 53], [X + 7, Y + 53], [X - 5, Y + 43]], SKIN);
    px.rect(X + 8, Y + 50, 20, 20, SKIN);
    px.rect(X + 24, Y + 50, 4, 20, SKIND);
    px.rect(X + 8, Y + 50, 2, 20, SKINL);
  });
  px.outlined(() => {
    px.rect(X + 5, Y + 54, 26, 40, "#c8483f");
    px.rect(X + 5, Y + 54, 26, 2, "#e46d5f");
    px.rect(X + 26, Y + 56, 5, 38, "#9c332f");
  });

  smallPhone(X, Y, (c, r, k) => seen(c, r, k, 0.26, 0.44, 0.5, 0.72, 0.07));

  // four fingers curl round the edge, side by side, growing out of the hand
  const reach = [2, 3, 3, 1];
  for (let i = 0; i < 4; i++) {
    const fy = Y + 15 + i * 6, n = reach[i], e = X + n, back = i ? 5 : 4;
    px.rect(X - 2, fy - 1, n + 2, 1, OUT);
    px.rect(X - 2, fy + 5, n + 2, 1, OUT);
    px.rect(e, fy, 1, 5, OUT);
    px.rect(e + 1, fy + 1, 1, 3, OUT);
    px.rect(X - back, fy, n + back, 5, SKIN);
    px.rect(e, fy + 1, 1, 3, SKIN);
    px.rect(X - 4, fy, n + 3, 1, SKINL);
    px.rect(X - 3, fy + 4, n + 3, 1, SKIND);
    px.rect(e - 1, fy + 1, 2, 2, NAIL);
  }

  // the thumb lies along the other edge and runs down into the palm
  px.outlined(() => {
    px.poly([[X + 28, Y + 29], [X + 30, Y + 26], [X + 33, Y + 26], [X + 36, Y + 30], [X + 36, Y + 43], [X + 30, Y + 43]], SKIN);
  });
  px.rect(X + 30, Y + 42, 7, 3, SKIN);
  px.rect(X + 31, Y + 33, 1, 8, SKINL);
  px.rect(X + 30, Y + 28, 3, 3, NAIL);

  mark(X + 15, Y + 32, 4, px.ease(0.76, 0.84), true);
}
