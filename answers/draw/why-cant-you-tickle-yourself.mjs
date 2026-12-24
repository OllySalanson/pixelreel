// "Why can't you tickle yourself?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why can\'t you tickle yourself?', title = 'TICKLING';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'You can\'t tickle yourself because your brain expects your own touch and turns its volume down. It simply can\'t surprise itself.',
  'When you lift your hand, your brain keeps a copy of the plan. It predicts where you\'ll touch, and how lightly.',
  'Tickling needs a light touch your body cannot quite place. That small surprise is what makes you squirm and laugh.',
  'Your brain subtracts the expected feeling, like hearing your own voice as you speak and scarcely noticing it. Little gets through.',
  'Another person\'s fingers wobble and wander in ways you cannot forecast. The mismatch slips past that filter, so it feels new.',
  'Delay your own touch with a machine, even briefly, and it feels strange. Then you can tickle yourself, because timing seems wrong.',
  'Your ribs and feet have especially sensitive skin, full of nerves. Even there, tickling needs surprise before it sets you off.'
];
export const seconds = [6.5, 6.4, 6.5, 6.6, 7.8, 7, 7.3];

export function draw(scene, t, px) {
  const K = "#1a1a24", TAU = Math.PI * 2, r = Math.round, sec = px.seconds;
  const H = { b: "#d9976a", d: "#b06c46", l: "#efb98d", n: "#f8d9bd" };
  const F = { b: "#7e4c34", d: "#5a3226", l: "#a0694a", n: "#d9976a" };
  const RED = { b: "#d4473f", d: "#9f2f33", l: "#ec7464" };
  const GRN = { b: "#3f9d6a", l: "#69c48c" };
  const HAIR = { b: "#8a4b2a", d: "#64331f", l: "#b56a3c" };
  const JEAN = { b: "#4c6fa8", l: "#7596c9" };
  const SOLE = { b: "#e3a77b", d: "#b06c46", l: "#f5c9a2", p: "#e8987a" };
  const BL = { d: "#2456a6", m: "#4a94e0", l: "#7cc6f7", o: "#c8f4ff" };
  const YEL = "#ffd83d", ORA = "#f0962e", PALE = "#fff3a6", FLAG = "#3f7fc4";
  const STEEL = "#98a3b3", SHINE = "#d5dce6", BONE = "#f3e6c8";
  const YH = { b: YEL, d: ORA, l: PALE, n: PALE };
  const BH = { b: BL.l, d: BL.m, l: BL.o, n: BL.o };
  const lerp = (a, b, k) => a + (b - a) * k;
  const frac = v => v - Math.floor(v);
  const clamp = v => Math.max(0, Math.min(1, v));

  // where things stand; scenes 0 and 5 sit lower to leave the top free
  const low = scene === 0 || scene === 5;
  const fx = -8, fy = low ? 16 : 0, cx = 86, cy = low ? 37 : 21, ly = low ? 55 : 44;

  function mix(a, b, k) {
    k = r(clamp(k) * 4) / 4;
    let out = "#";
    for (let i = 1; i < 7; i += 2) {
      const v = r(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k));
      out += (v < 16 ? "0" : "") + v.toString(16);
    }
    return out;
  }
  function keys(a, v) {
    if (v <= a[0][0]) return a[0][1];
    for (let i = 1; i < a.length; i++) {
      if (v <= a[i][0]) {
        let k = (v - a[i - 1][0]) / (a[i][0] - a[i - 1][0]);
        k = k * k * (3 - 2 * k);
        return lerp(a[i - 1][1], a[i][1], k);
      }
    }
    return a[a.length - 1][1];
  }
  function along(p, u) {
    let tot = 0;
    const d = [];
    for (let i = 1; i < p.length; i++) {
      const q = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      d.push(q); tot += q;
    }
    let w = clamp(u) * tot;
    for (let i = 0; i < d.length; i++) {
      if (w <= d[i] || i === d.length - 1) {
        const k = d[i] ? Math.min(1, w / d[i]) : 0;
        return [lerp(p[i][0], p[i + 1][0], k), lerp(p[i][1], p[i + 1][1], k)];
      }
      w -= d[i];
    }
    return p[0];
  }
  function trail(p, g, c, w, dx) {
    if (g <= 0) return;
    const n = 14;
    let a = along(p, 0);
    for (let i = 1; i <= n; i++) {
      const b = along(p, g * i / n);
      px.line(r(a[0]) + dx, r(a[1]), r(b[0]) + dx, r(b[1]), c, w);
      a = b;
    }
  }
  function bg() {
    px.rect(0, 0, 107, 61, "#3a4a6e");
    px.ellipse(54, 74, 66, 48, "#43557f");
  }
  // a thin line that ties a label to the thing it names
  function pointer(x0, y0, x1, y1) {
    x0 = r(x0); y0 = r(y0); x1 = r(x1); y1 = r(y1);
    px.outlined(() => {
      px.line(x0, y0, x1, y1, "#ffffff");
      px.rect(x1 - 1, y1 - 1, 2, 2, "#ffffff");
    });
  }

  // ---------- a hand with real fingers. x, y is the tip of the middle finger ----------
  // f = 1: fingers point left; f = -1: fingers point right
  const TIP = [4, 1, 0, 2], ROW = [-7, -3, 1, 5];
  const tip = (i, ph) => TIP[i] + 1.4 * Math.sin(ph + i * 1.7);
  function hand(x, y, f, c, ph, s, out, arm) {
    s = s || 1; out = out || K; x = r(x); y = r(y);
    const X = a => r(x + a * f * s), Y = b => r(y + b * s), w = r(3 * s);
    px.outlined(() => {
      if (arm) px.line(X(18), Y(-1), r(arm[0]), r(arm[1]), c.b, 8);
      px.poly([[X(10), Y(-8)], [X(17), Y(-9)], [X(22), Y(-5)], [X(22), Y(4)], [X(17), Y(7)], [X(10), Y(6)]], c.b);
      px.line(X(17), Y(6), X(12), Y(10), c.b, w);
      px.line(X(12), Y(10), X(8), Y(10), c.b, w);
    }, out);
    for (let i = 0; i < 4; i++) {
      const q = X(tip(i, ph)), v = Y(ROW[i]);
      px.outlined(() => px.line(X(12), v, q, v, c.b, w), out);
    }
    const xa = Math.min(X(11), X(16)), xb = Math.max(X(11), X(16));
    px.rect(xa, Y(-7) - 1, xb - xa + 1, Y(5) - Y(-7) + 3, c.b);
    if (c.flat) return;
    for (let i = 0; i < 4; i++) {
      const q = X(tip(i, ph)), v = Y(ROW[i]);
      px.line(q + 3 * f, v - 1, X(10), v - 1, c.l);
      px.line(q - f, v, q, v, c.n);
      px.line(q + r(5 * s) * f, v, q + r(5 * s) * f, v + 1, c.d);
      px.line(X(13), v, X(13), v + 1, c.d);
    }
    px.line(X(14), Y(-7), X(17), Y(-7), c.l);
    px.line(X(14), Y(6), X(19), Y(4), c.d);
    px.line(X(9), Y(10) - 1, X(12), Y(10) - 1, c.l);
  }
  // the yellow feeling under the fingertips
  function touch(x, y, f, ph, k) {
    if (k < 0.15) return;
    [[4.6, 3.8, ORA], [3.1, 2.4, YEL]].forEach(e => {
      for (let i = 0; i < 4; i++)
        px.ellipse(r(r(x) + (tip(i, ph) - 2) * f), r(y) + ROW[i], e[0] * k, e[1] * k, e[2]);
    });
  }
  // the brain's guess on the sole: only the outline of a hand, with blue fingertips
  function ghost(x, y, f, ph) {
    x = r(x); y = r(y);
    const x0 = Math.max(0, f > 0 ? x - 5 : x - 26), x1 = Math.min(106, f > 0 ? x + 26 : x + 5);
    const y0 = Math.max(0, y - 13), y1 = Math.min(60, y + 15), sv = [];
    for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) sv.push(px.get(a, b));
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(q =>
      hand(x + q[0], y + q[1], f, { flat: true, b: BL.o }, ph, 1, BL.o));
    hand(x, y, f, { flat: true, b: FLAG }, ph, 1, BL.d);
    let n = 0;
    for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) {
      if (String(px.get(a, b)).toLowerCase() === FLAG) px.set(a, b, sv[n]);
      n++;
    }
    for (let i = 0; i < 4; i++) {
      const q = r(x + tip(i, ph) * f), v = y + ROW[i];
      px.rect(Math.min(q, q + 3 * f), v - 1, 4, 3, BL.l);
      px.line(q, v - 1, q + 2 * f, v - 1, BL.o);
    }
  }

  // ---------- the girl ----------
  const SX = cx - 11, SY = cy + 23;
  function body(idle) {
    px.outlined(() => px.poly([[cx - 19, 64], [cx - 17, cy + 22], [cx - 9, cy + 17], [cx + 9, cy + 17],
      [cx + 16, cy + 21], [cx + 19, 64]], RED.b));
    px.poly([[cx + 12, cy + 20], [cx + 16, cy + 21], [cx + 19, 64], [cx + 13, 64]], RED.d);
    px.line(cx - 14, cy + 21, cx - 9, cy + 19, RED.l);
    px.ellipse(cx, cy + 18, 5, 2, H.d);
    if (!low) {
      px.line(cx + 10, cy + 26, cx + 10, 63, K);
      if (idle) px.line(cx - 11, cy + 26, cx - 11, 63, K);
    }
  }
  // dark along the lower right side of a limb, light along the upper left
  function rim(a, b, o, dk, lt) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    if (nx * 0.5 + ny < 0) { nx = -nx; ny = -ny; }
    px.line(r(a[0] + nx * o), r(a[1] + ny * o), r(b[0] + nx * o), r(b[1] + ny * o), dk, 2);
    px.line(r(a[0] - nx * o), r(a[1] - ny * o), r(b[0] - nx * o), r(b[1] - ny * o), lt);
  }
  // a sleeve that bends at the elbow: cuff, elbow, shoulder
  function sleeve(c, e) {
    const S = [SX, SY];
    px.outlined(() => {
      px.line(r(c[0]), r(c[1]), r(e[0]), r(e[1]), RED.b, 9);
      px.line(r(e[0]), r(e[1]), SX, SY, RED.b, 9);
    });
    rim(e, S, 3, RED.d, RED.l);
    rim(c, e, 3, RED.d, RED.l);
    px.ellipse(SX + 4, SY + 1, 5, 5, RED.b);
  }
  function own(x, y, ph) {
    const wx = x + 19, wy = y - 1, d = Math.hypot(wx - SX, wy - SY);
    const e = [(wx + SX) / 2, (wy + SY) / 2 + Math.max(5, 0.7 * Math.sqrt(Math.max(0, 256 - d * d / 4)))];
    const c = [lerp(wx, e[0], 0.35), lerp(wy, e[1], 0.35)];
    hand(x, y, 1, H, ph, 1, K, c);
    sleeve(c, e);
  }
  function friend(x, y, ph) {
    const a = [r(x) - 25, r(y) - 3];
    hand(x, y, -1, F, ph, 1, K, a);
    px.outlined(() => px.line(a[0], a[1], a[0] - 18, a[1] - 8, GRN.b, 10));
    px.line(a[0], a[1] - 4, a[0] - 18, a[1] - 12, GRN.l, 2);
  }
  function head(o) {
    const s = o.s || 1;
    const X = a => o.x + a * s, Y = b => o.y + b * s;
    const E = (a, b, p, q, c) => px.ellipse(X(a), Y(b), p * s, q * s, c);
    const P = (p, c) => px.poly(p.map(q => [X(q[0]), Y(q[1])]), c);
    const L = (a, b, c, d, col, w) => px.line(r(X(a)), r(Y(b)), r(X(c)), r(Y(d)), col, Math.max(1, r((w || 1) * s)));
    const R = (a, b, w, h, c) => px.rect(r(X(a)), r(Y(b)), Math.max(1, r(w * s)), Math.max(1, r(h * s)), c);
    const W = (p, c) => { for (let i = 1; i < p.length; i++) L(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], c); };

    px.outlined(() => {
      E(-6, -4, 13, 13.6, HAIR.b); E(6, -4, 13, 13.6, HAIR.b); E(0, 0, 19, 17, HAIR.b);
      P([[-19, 0], [19, 0], [18, 13], [13, 17], [-13, 17], [-18, 13]], HAIR.b);
    });
    P([[14, 4], [19, 1], [18, 13], [13, 16.5], [12, 14]], HAIR.d);
    px.outlined(() => E(0, 5, 13.5, 12, H.b), HAIR.d);
    E(-4, 7, 7, 7, H.l);
    E(-2.4, 8, 8, 8, H.b);

    // face
    E(-9, 12, 2.4, 1.5, "#d97862");
    E(9, 12, 2.4, 1.5, "#d97862");
    const g = o.gaze || 0, m = o.mood;
    if (m === "laugh") {
      [-6, 6].forEach(e => { L(e - 3, 9, e, 6, K); L(e, 6, e + 3, 9, K); });
      P([[-6, 11.5], [6, 11.5], [5, 14], [2.5, 16], [-2.5, 16], [-5, 14]], "#6e1f2c");
      R(-4, 12, 9, 1, "#ffffff");
      E(0, 15, 2.4, 0.9, "#d97862");
    } else {
      [-6, 6].forEach(e => {
        R(e - 2, 6, 5, m === "oh" ? 5 : 4, "#ffffff");
        if (m === "bored") {
          R(e - 1 + g, 8, 3, 2, K);
          R(e - 2, 6, 5, 2, H.d);
          L(e - 2, 8, e + 2, 8, K);
          R(e - 1 + g, 8, 3, 2, K);
        } else {
          R(e - 1 + g, 7, 3, 3, K);
          R(e - 1 + g, 7, 1, 1, "#ffffff");
        }
        R(e - 2, 4, 5, 1, HAIR.d);
      });
      R(-1, 11, 3, 1, H.d);
      if (m === "oh") E(0, 14, 2, 1.8, "#6e1f2c");
      else if (m === "hope") {
        L(-4, 13, -3, 14, "#6e1f2c"); L(-3, 14, 3, 14, "#6e1f2c"); L(3, 14, 4, 13, "#6e1f2c");
      } else L(-3, 14, 3, 14, "#6e1f2c");
    }

    if (!o.cut) {
      P([[-15, 6], [-15, -8], [-8, -16], [8, -16], [15, -8], [15, 6], [12, 2], [5, 1], [-4, 2], [-12, 3]], HAIR.b);
      L(-13, -7, -7, -13, HAIR.l, 2);
      L(-5, -9, 0, -12, HAIR.l);
      L(3, -13, 7, -12, HAIR.l);
      return;
    }
    // the lid is off: bone, then the brain in its two halves
    const PM = "#e88fa0", PD = "#c76a80", PL = "#f9bcc4", FO = "#a94c66", ED = "#6b2a44";
    E(0, -7.2, 16.8, 10.3, K);
    E(0, -7.2, 15.8, 9.3, BONE);
    px.outlined(() => {
      E(-6.5, -7.2, 7.7, 7.9, PD); E(6.5, -7.2, 7.7, 7.9, PD); E(0, -7.2, 9, 7, PD);
      E(-6.8, -7.9, 7.1, 7, PM); E(6.2, -7.9, 7.1, 7, PM); E(0, -7.8, 8, 6.2, PM);
    }, ED);
    E(-8.5, -11.4, 3, 1.4, PL); E(4.5, -11.8, 2.8, 1.3, PL); E(-11, -7, 1.6, 1.6, PL);
    L(0, -13, 0, -1, FO);
    [-1, 1].forEach(q => {
      W([[4 * q, -13], [5 * q, -10], [3 * q, -8]], FO);
      W([[9 * q, -12], [8 * q, -9], [11 * q, -7]], FO);
      W([[4 * q, -5], [8 * q, -4], [11 * q, -2.5]], FO);
      W([[3 * q, -2.5], [6 * q, -1]], FO);
    });
    L(-18, -3, -17, -8, HAIR.l);
  }

  // what the brain holds: yellow hand = the touch it feels, blue hand = its guess
  const GLYPH = [
    "....naaaaaaa....",
    "........aaaaaa..",
    ".nnaaaaaaaaaaaa.",
    ".naaaaaaaaaaaaa.",
    "........aaaaaaaa",
    "nnaaaaaaaaaaaaaa",
    "naaaaaaaaaaaaaaa",
    "........aaaaaaaa",
    ".nnaaaaaaaaaaaaa",
    ".naaaaaaaaaaaaaa",
    "........aaaaaaa.",
    "....nnaaaaaaaa..",
    "....naaaaaaa...."
  ];
  function glyph(x, y, c, n, out, flip) {
    px.outlined(() => px.sprite(GLYPH, r(x) - 8, r(y) - 6, { a: c, n: n }, flip), out);
  }
  function mind(hx, hy, glow, yel, blu, bk, flip) {
    const by = hy - 7;
    const yellow = () => {
      if (yel) glyph(hx + yel[0], by + yel[1], YEL, "#ffffff", HAIR.b, flip);
    };
    if (yel && glow > 0.1)
      px.ellipse(hx + yel[0], by + yel[1], (yel[0] < -3 ? 9 : 13) * glow, 7.6 * glow, ORA);
    if (!flip) yellow();
    if (blu && bk > 0.15) {
      if (bk > 0.6) glyph(hx + blu[0], by + blu[1], BL.l, BL.o, BL.d, flip);
      else {
        px.ellipse(r(hx + blu[0]), r(by + blu[1]), 4, 4, BL.d);
        px.ellipse(r(hx + blu[0]), r(by + blu[1]), 3, 3, BL.l);
      }
    }
    if (flip) yellow();
  }

  // ---------- her leg and her foot, sole towards us ----------
  function leg() {
    px.outlined(() => px.line(34, ly + 9, 48, ly + 9, SOLE.b, 12));
    px.line(40, ly + 13, 46, ly + 13, SOLE.d, 2);
    px.outlined(() => px.poly([[46, ly], [58, ly + 1], [70, ly + 6], [90, ly + 9], [108, ly + 12], [108, 64], [46, 64]], JEAN.b));
    px.rect(46, ly + 1, 3, 64 - ly, JEAN.l);
    px.line(49, ly + 1, 49, 64, K);
    px.line(52, ly + 3, 64, ly + 6, JEAN.l);
  }
  const TOES = [[50, 13, 5, 7], [41, 11, 3.6, 6], [34, 13, 3.3, 5.5], [28, 16, 3, 5], [23, 20, 2.7, 4.5]];
  const SPLAY = [[3, 1], [1, -2], [-1, -1], [-2, 0], [-3, 1]];
  function toe(i, sq) {
    const w = Math.sin(sec * 5 + i * 1.9) * sq;
    return [r(TOES[i][0] + SPLAY[i][0] * sq) + fx, r(TOES[i][1] + SPLAY[i][1] * sq + w) + fy];
  }
  function foot(sq) {
    const E = (x, y, a, b, c) => px.ellipse(x + fx, y + fy, a, b, c);
    const P = (p, c) => px.poly(p.map(q => [q[0] + fx, q[1] + fy]), c);
    for (let i = 4; i >= 0; i--) {
      const p = toe(i, sq), T = TOES[i];
      px.outlined(() => {
        px.ellipse(p[0], p[1], T[2], T[3], SOLE.b);
        px.line(p[0], p[1], T[0] + fx, T[1] + 8 + fy, SOLE.b, r(T[2] * 1.5));
      });
      px.ellipse(p[0], p[1] - 1, T[2] * 0.62, T[3] * 0.55, SOLE.p);
      px.ellipse(p[0] - 1, p[1] - 2, T[2] * 0.36, T[3] * 0.3, SOLE.l);
    }
    px.outlined(() => {
      E(38, 28, 16, 10, SOLE.b);
      P([[22, 29], [54, 29], [51, 36], [47, 42], [47.5, 51], [27.5, 51], [25, 42]], SOLE.b);
      E(37.5, 50, 10, 9, SOLE.b);
    });
    P([[53, 31], [50, 36], [46, 42], [47, 51], [44, 56], [44, 43], [48, 36]], SOLE.d);
    E(46, 27, 6, 6, SOLE.p);
    E(31, 28, 7, 6, SOLE.p);
    E(37, 51, 7, 5.5, SOLE.p);
    E(29, 25, 4, 2, SOLE.l);
    E(44, 23, 3.6, 1.6, SOLE.l);
    E(34, 48, 3, 2, SOLE.l);
  }

  // ---------- a bird's feather: bare quill, down, slanting barbs with splits, dark tip ----------
  function quill(hx, hy, tx, ty) {
    const len = Math.hypot(tx - hx, ty - hy) || 1;
    const dx = (tx - hx) / len, dy = (ty - hy) / len;
    const pt = (a, w) => [hx + dx * a - dy * w, hy + dy * a + dx * w];
    const ln = (a, b, c, w) => px.line(r(a[0]), r(a[1]), r(b[0]), r(b[1]), c, w || 1);
    const dark = (-dy + 2 * dx) > 0 ? 1 : -1;
    const wide = k => Math.min(1, 0.4 + (k - 0.32) / 0.2) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (k - 0.7) / 0.3), 2)));
    px.outlined(() => {
      ln(pt(0, 0), pt(len * 0.4, 0), H.d);
      [-1, 1].forEach(q => {
        ln(pt(len * 0.32, 0), pt(len * 0.22, 2.6 * q), SHINE);
        ln(pt(len * 0.36, 0), pt(len * 0.28, 3.2 * q), SHINE);
      });
      for (let i = Math.ceil(len * 0.64); i <= len * 2 - 1; i++) {
        const a = i / 2, k = a / len;
        [-1, 1].forEach(q => {
          let w = (q === dark ? 4 : 3.2) * wide(k);
          const cut = q === dark ? len * 0.52 : len * 0.66;
          if (a > cut && a < cut + 3) w *= 0.3;
          const c = k > 0.84 ? "#666c8c" : q === dark ? SHINE : "#ffffff";
          ln(pt(a, 0), pt(a + w * 0.5, w * q), c, 2);
        });
      }
    });
    ln(pt(0, 0), pt(len * 0.9, 0), H.d);
  }
  function feather(hx, hy, tx, ty) {
    hx = r(hx); hy = r(hy);
    quill(hx, hy, tx, ty);
    px.outlined(() => {
      px.line(hx - 18, hy + 7, hx - 4, hy + 2, F.b, 6);
      px.ellipse(hx - 2, hy + 1, 4.6, 4.2, F.b);
      px.line(hx - 2, hy - 2, hx + 3, hy - 1, F.b, 3);
    });
    px.line(hx - 1, hy + 1, hx + 2, hy + 1, F.d);
    px.line(hx - 2, hy + 3, hx + 1, hy + 3, F.d);
    px.line(hx - 4, hy - 2, hx + 1, hy - 3, F.l);
    px.outlined(() => px.line(hx - 24, hy + 9, hx - 9, hy + 4, GRN.b, 8));
    px.line(hx - 22, hy + 5, hx - 9, hy + 1, GRN.l);
  }
  // the friend's feather with its tip at tx, ty; away slides the whole thing out to the left
  function tickler(tx, ty, away) {
    const L = 29, hx = 6 + (tx - 29) * 0.6, d = Math.min(L - 1, tx - hx);
    const hy = ty + Math.sqrt(L * L - d * d);
    feather(hx - away, hy + away * 0.15, tx - away, ty + away * 0.15);
  }
  function spot(x, y, k) {
    if (k <= 0.1) return;
    px.ellipse(r(x), r(y), 4.8 * k, 4 * k, ORA);
    px.ellipse(r(x), r(y), 3.3 * k, 2.7 * k, YEL);
  }

  // ==================== SCENES ====================
  const ph = sec * 6;

  if (scene === 0) {
    bg();
    const down = px.ease(0.5, 0.74), come = px.ease(0.2, 0.41);
    body(false);
    head({ x: cx, y: cy, cut: true, mood: down > 0.5 ? "bored" : "hope", gaze: -1 });
    mind(cx, cy, 1 - down, [-2, 0], [lerp(6, 1, come), 0], px.ease(0.12, 0.22), false);
    leg();
    foot(0.5 * (1 - down));
    const x = 28 + 2.4 * Math.sin(t * TAU * 2), y = 45 + 1.4 * Math.sin(t * TAU * 3);
    touch(x, y, 1, ph, 1 - 0.45 * down);
    own(x, y, ph);
    if (t < 0.2) {
      pointer(66, 26, 75, 29);
      px.label("Touch", 58, 24);
    } else {
      pointer(66, 26, lerp(85, 80, come), 29);
      px.label("Guess", 58, 24);
    }
  }

  else if (scene === 1) {
    bg();
    body(false);
    head({ x: cx, y: cy, cut: true, mood: "calm", gaze: -1 });
    mind(cx, cy, 0, null, [0, 0], px.ease(0.18, 0.36), false);
    leg();
    foot(0);
    const x = keys([[0.03, 54], [0.2, 43], [0.62, 43], [0.84, 33]], t);
    const y = keys([[0.03, 74], [0.2, 39], [0.62, 39], [0.84, 38]], t);
    const gx = keys([[0.42, 43], [0.6, 27]], t);
    const gy = keys([[0.42, 39], [0.6, 34]], t);
    if (t > 0.42) ghost(gx, gy, 1, 0);
    own(x, y, t < 0.62 ? 0.6 * Math.sin(sec * 2) : 0);
    if (t > 0.38) pointer(65, 20, 77, 15);
    if (t > 0.6) pointer(49, 23, 43, 26);
    if (t > 0.38) px.label("Guess", 57, 21);
  }

  else if (scene === 2) {
    bg();
    const laugh = t > 0.64, oh = t > 0.4;
    const sq = 0.5 * px.ease(0.36, 0.46) + 0.5 * px.ease(0.6, 0.72);
    const sh = laugh ? r(Math.sin(sec * 6)) : 0;
    body(true);
    head({ x: cx + sh, y: cy, mood: laugh ? "laugh" : oh ? "oh" : "calm", gaze: oh ? -1 : 1 });
    leg();
    foot(sq);
    const tx = keys([[0, 26], [0.17, 26], [0.27, 23], [0.36, 36], [0.44, 33], [0.52, 23], [0.6, 26], [0.68, 36], [0.76, 27], [0.84, 31]], t)
      + (t > 0.84 ? r(Math.sin(sec * 4) * 1.4) : 0);
    const ty = keys([[0, 36], [0.17, 36], [0.27, 39], [0.36, 28], [0.44, 31], [0.52, 27], [0.6, 30], [0.68, 37], [0.76, 27], [0.84, 31]], t);
    spot(tx, ty, px.ease(0.15, 0.22));
    tickler(tx, ty, 46 * (1 - px.ease(0, 0.17)));
  }

  else if (scene === 3) {
    px.rect(0, 0, 107, 61, "#3a4a6e");
    head({ x: 53, y: 41, s: 1.8, cut: true, mood: t < 0.5 ? "oh" : "bored", gaze: 0 });
    // where the guess lies over the touch, both are gone
    const grab = () => {
      const a = [];
      for (let y = 9; y < 48; y++) for (let x = 20; x < 90; x++) a.push(String(px.get(x, y)).toLowerCase());
      return a;
    };
    const j = px.ease(0.2, 0.55), k = 1 - px.ease(0.36, 0.6);
    const yx = r(lerp(30, 40, j)), bx = r(lerp(54, 44, j)), by = 27;
    const breath = 1 + 0.05 * Math.sin(sec * 3);
    const before = grab();
    if (k > 0.05) px.ellipse(yx + 12, by + 1, 14 * k * breath, 12 * k * breath, ORA);
    hand(yx, by, 1, YH, 0, 1.1, HAIR.b);
    const grow = px.ease(0.04, 0.16);
    if (grow > 0.05) {
      const s = lerp(0.6, 1.1, grow);
      const mid = grab();
      hand(bx + (1.1 - s) * 11, by, 1, BH, 0, s, BL.d);
      const after = grab();
      let n = 0;
      for (let y = 9; y < 48; y++) for (let x = 20; x < 90; x++) {
        if (mid[n] !== before[n] && after[n] !== mid[n])
          px.set(x, y, after[n] === BL.d ? "#fbdde2" : before[n]);
        n++;
      }
    }
    pointer(23, 11, yx + 6, by - 8);
    px.label("Touch", 15, 9);
    if (t > 0.15) {
      pointer(84, 11, bx + 23, by - 3);
      px.label("Guess", 92, 9);
    }
  }

  else if (scene === 4) {
    bg();
    const on = px.ease(0.42, 0.62), laugh = t > 0.64;
    const sh = laugh ? r(Math.sin(sec * 6)) : 0;
    const x = keys([[0, 32], [0.12, 36], [0.25, 38], [0.4, 30], [0.55, 38], [0.68, 35]], t) + Math.sin(sec * 3.1);
    const y = keys([[0, 29], [0.12, 33], [0.25, 46], [0.4, 28], [0.55, 43], [0.68, 27]], t) + Math.sin(sec * 4.3) * 0.8;
    body(true);
    head({ x: cx + sh, y: cy, cut: true, mood: laugh ? "laugh" : t > 0.38 ? "oh" : "calm", gaze: -1 });
    const dy = Math.max(-1, Math.min(1, (y - 36) / 9));
    mind(cx + sh, cy, on, on > 0.3 ? [-5, dy] : null, [6 * px.ease(0.36, 0.5), 0], 1, true);
    leg();
    foot(on);
    // the guess always goes where the hand has just been
    const gx = keys([[0.12, 34], [0.28, 36], [0.42, 38], [0.56, 32], [0.62, 32], [0.75, 37]], t);
    const gy = keys([[0.12, 31], [0.28, 30], [0.42, 47], [0.46, 47], [0.56, 28], [0.62, 28], [0.75, 48]], t);
    if (t > 0.1) ghost(gx, gy, -1, 0);
    touch(x, y, -1, ph, px.ease(0, 0.08));
    friend(x, y, ph);
    if (t > 0.74) {
      pointer(50, 36, 40, 45);
      px.label("Guess", 57, 33);
    }
  }

  else if (scene === 5) {
    bg();
    const up = px.ease(0.5, 0.58), laugh = t > 0.66;
    const guess = keys([[0.03, 0], [0.09, 1], [0.3, 1], [0.38, 0]], t);
    const sh = laugh ? r(Math.sin(sec * 5)) : 0;
    body(false);
    head({ x: cx + sh, y: cy, cut: true, mood: laugh ? "laugh" : t > 0.48 ? "oh" : "calm", gaze: -1 });
    mind(cx + sh, cy, up, up > 0.5 ? [0, 0] : null, [0, 0], guess, false);
    leg();
    foot(0.4 * px.ease(0.5, 0.62));

    // the shelf, hung on two rods, with the bracket that carries the swinging arm
    px.line(19, 0, 19, 14, STEEL);
    px.line(49, 0, 49, 14, STEEL);
    px.outlined(() => {
      px.rect(13, 15, 42, 2, STEEL);
      px.line(15, 17, 8, 22, STEEL, 2);
    });
    px.line(13, 15, 54, 15, SHINE);

    // the arm: pushed left at the top, it swings the feather right at the bottom
    const sw = px.ease(0.455, 0.54);
    const an = lerp(-0.14, 0.8, sw) + (sw > 0.9 ? 0.09 * Math.sin(sec * 5) : 0);
    const sn = Math.sin(an), cs = Math.cos(an);
    const tx = 8 + 26 * sn, ty = 22 + 26 * cs;
    spot(tx, ty, up);
    quill(8, 22, tx, ty);
    px.outlined(() => px.line(r(8 - 10 * sn), r(22 - 10 * cs), r(8 + 6 * sn), r(22 + 6 * cs), SHINE, 2));
    px.outlined(() => px.ellipse(8, 22, 2, 2, STEEL));
    px.set(8, 22, K);

    // seven dominoes: one push, one slow trip
    for (let i = 6; i >= 0; i--) {
      const x = 51 - i * 6, k = clamp((t - 0.1 - i * 0.05) / 0.1);
      const th = k * k * (i === 6 ? 80 : 60) * Math.PI / 180;
      if (th < 0.02) {
        px.outlined(() => px.rect(x, 4, 3, 11, BONE));
        px.line(x + 2, 5, x + 2, 14, H.d);
      } else {
        const q = (a, u) => [r(x + a * Math.cos(th) - u * Math.sin(th)), r(14 - a * Math.sin(th) - u * Math.cos(th))];
        const a = q(1, 1), b = q(1, 9.5);
        px.outlined(() => px.line(a[0], a[1], b[0], b[1], BONE, 3));
        const m = th < 0.5 ? 2 : 0, c = q(m, 1), d = q(m, 9.5);
        px.line(c[0], c[1], d[0], d[1], H.d);
      }
    }

    // her own finger gives the push
    const tp = r(keys([[0.03, 57], [0.12, 51], [0.24, 51], [0.36, 55]], t)), b = tp + 6;
    px.outlined(() => {
      px.line(b + 5, 13, 60, 40, H.b, 7);
      px.poly([[b + 1, 4], [b + 7, 4], [b + 9, 7], [b + 9, 13], [b + 7, 15], [b + 1, 15], [b, 13], [b, 5]], H.b);
      px.line(tp + 1, 6, b + 2, 6, H.b, 3);
    });
    px.line(tp + 2, 5, b + 6, 5, H.l);
    px.set(tp + 1, 6, H.n);
    [8, 11, 14].forEach(v => px.line(b, v, b + 4, v, H.d));
    px.line(b, 9, b + 3, 9, H.l);
    px.line(b, 12, b + 3, 12, H.l);
    sleeve([60, 37], [61, 48]);
    if (t > 0.54) {
      pointer(15, 49, 22, 44);
      px.label("Late", 9, 53);
    }
  }

  else {
    bg();
    const on = px.ease(0.7, 0.8), laugh = t > 0.77, oh = t > 0.71;
    const sh = laugh ? r(Math.sin(sec * 6)) : 0;
    body(false);
    head({ x: cx + sh, y: cy, mood: laugh ? "laugh" : oh ? "oh" : t > 0.5 ? "calm" : "bored", gaze: t > 0.5 && !oh ? 1 : -1 });
    leg();
    foot(on);
    // nerves come in through the ankle, fan out to the toes and end in the skin
    const T = [0, 1, 2, 3, 4].map(i => toe(i, on));
    const N = p => p.map(q => [q[0] + fx, q[1] + fy]);
    const trunk = [N([[53, 54], [47, 53], [44, 47], [42, 38]]), N([[47, 53], [38, 48], [31, 39]])];
    const main = [
      N([[42, 38], [46, 28]]).concat([T[0]]),
      N([[42, 38], [41, 27]]).concat([T[1]]),
      N([[42, 38], [36, 29]]).concat([T[2]]),
      N([[31, 39], [29, 28]]).concat([T[3]]),
      N([[31, 39], [25, 30]]).concat([T[4]])
    ];
    const twigs = [
      N([[46, 28], [51, 25]]), N([[44, 33], [50, 32]]), N([[41, 30], [44, 23]]), N([[37, 31], [33, 24]]),
      N([[30, 34], [35, 34]]), N([[27, 33], [24, 36]]), N([[36, 46], [30, 47]]), N([[34, 43], [28, 43]]),
      N([[43, 51], [37, 54], [32, 53]]), N([[39, 53], [38, 57]]), N([[43, 43], [38, 42]])
    ];
    const g1 = px.ease(0.06, 0.2), g2 = px.ease(0.14, 0.38), g3 = px.ease(0.26, 0.46);
    const shade = mix("#b06c46", ORA, on), core = mix("#fff0b8", YEL, on);
    trunk.forEach(p => trail(p, g1, shade, 1, 1));
    main.forEach(p => trail(p, g2, shade, 1, 1));
    twigs.forEach(p => trail(p, g3, core, 1, 0));
    main.forEach(p => trail(p, g2, core, 1, 0));
    trunk.forEach(p => trail(p, g1, core, 1, 0));
    // the endings
    const end = (p, g) => {
      if (g < 0.95) return;
      const q = p[p.length - 1], a = r(q[0]), b = r(q[1]);
      px.rect(a - 1, b - 1, 3, 3, shade);
      px.rect(a - 1, b - 1, 2, 2, core);
    };
    twigs.forEach(p => end(p, g3));
    main.forEach(p => end(p, g2));
    // once surprised, the feeling runs along the nerves towards the ankle
    if (on > 0.8) main.concat(trunk).forEach((p, i) => {
      const q = along(p, 1 - frac(sec * 0.6 + i * 0.23));
      px.ellipse(r(q[0]), r(q[1]), 1.4, 1.4, ORA);
      px.ellipse(r(q[0]), r(q[1]), 1, 1, PALE);
    });
    // her own hand tries first, and nothing happens; then it drops away
    const x = keys([[0.48, 27], [0.62, 54]], t) + (t < 0.48 ? 2 * Math.sin(t * TAU * 4) : 0);
    const y = keys([[0.48, 45], [0.62, 74]], t);
    if (t < 0.49) touch(x, y, 1, ph, 0.55);
    own(x, y, t < 0.6 ? ph : 0);
    // the surprise
    if (t > 0.56) {
      const w = t > 0.71 ? Math.sin(sec * 4) * 1.4 : 0;
      const tx = 28 + w, ty = 31;
      spot(tx, ty, on);
      tickler(tx, ty, 46 * (1 - px.ease(0.56, 0.71)));
    }
    if (t > 0.34) {
      pointer(49, 28, 44, 31);
      px.label("Nerves", 57, 26);
    }
  }
}
