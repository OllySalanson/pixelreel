// "How do the holes get into Swiss cheese?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do the holes get into Swiss cheese?', title = 'CHEESE HOLES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'The holes are bubbles of gas made by friendly bacteria inside ageing cheese. Nobody drills or pokes them in afterwards.',
  'When cheese is made, soft curds are pressed into a big wheel. Tiny bacteria were mixed into the milk before that.',
  'Bacteria feed on the cheese as it rests, giving off carbon dioxide gas. Some of it leaks out, but a lot stays inside.',
  'Small pockets of gas grow around tiny specks left from the milk, such as hay dust. More specks make more holes.',
  'The wheels rest in a warm room for weeks. The gas pockets swell, and each becomes a round hole.',
  'Big bubbles make big holes, while many tiny ones stay small. So one piece can look much holier than another.',
  'The bacteria that made the gas also give Swiss cheese its nutty taste. So the holes aren\'t just gaps: they show flavour was made inside.'
];
export const seconds = [7.4, 7, 6.7, 7, 7.4, 6.6, 7];

export function draw(scene, t, px) {
  const K = "#1a1a24";
  const S = px.seconds;
  const lerp = (a, b, k) => a + (b - a) * k;
  const PINK = ["#ffb3c8", "#ea6f96", "#b03f6b"];

  // ---------- round things, always truly round ----------
  // visits every cell of a disc D cells across; u, v run from -1 to 1
  const cells = (x, y, D, f) => {
    D = Math.round(D);
    if (D < 1) return;
    const h = Math.floor(D / 2), r = D / 2;
    const x0 = Math.round(x) - h, y0 = Math.round(y) - h;
    for (let i = 0; i < D; i++) {
      const dy = i + 0.5 - r, w = Math.sqrt(r * r - dy * dy);
      const a = Math.ceil(r - 0.5 - w), b = Math.floor(r - 0.5 + w);
      for (let j = a; j <= b; j++) f(x0 + j, y0 + i, (j + 0.5 - r) / r, dy / r);
    }
  };
  const disc = (x, y, D, c) => cells(x, y, D, (X, Y) => px.set(X, Y, c));
  // sizes that make a clean circle: 4, then odd numbers
  const size = d => d < 2.5 ? 0 : d < 4.5 ? 4 : 2 * Math.round((d - 1) / 2) + 1;

  const bubble = (x, y, d) => {
    const D = size(d);
    if (!D) return;
    x = Math.round(x); y = Math.round(y);
    disc(x, y, D, "#3f7fa8");
    cells(x, y, D - 2, (X, Y, u, v) =>
      px.set(X, Y, D > 5 && u * 0.6 + v * 0.8 > 0.45 ? "#93cfe6" : "#d3f1fa"));
    if (D >= 5) {
      const g = Math.max(1, Math.round(D * 0.2));
      if (D >= 13) px.rect(x - g - 1, y - g, 3, 2, "#ffffff");
      else if (D >= 9) px.rect(x - g, y - g, 2, 1, "#ffffff");
      else px.set(x - g, y - g, "#ffffff");
    }
  };
  const hole = (x, y, d) => {
    const D = size(d);
    if (!D) return;
    cells(x, y, D, (X, Y, u, v) =>
      px.set(X, Y, u * 0.6 + v * 0.8 < 0.1 ? "#8f5a1c" : "#b9792c"));
    cells(x, y, D - 2, (X, Y, u, v) => {
      const s = u * 0.6 + v * 0.8;
      px.set(X, Y, s < -0.3 ? "#a86c22" : s < 0.35 ? "#c48832" : "#e0a846");
    });
  };

  // a round-ended rod (or a ball), lit from the upper left
  const blob = (x, y, ax, ay, r, c, ol) => {
    const R = r + 1.35, L = ax * ax + ay * ay;
    const ex = Math.abs(ax) + R, ey = Math.abs(ay) + R;
    for (let Y = Math.floor(y - ey); Y <= Math.ceil(y + ey); Y++) {
      for (let X = Math.floor(x - ex); X <= Math.ceil(x + ex); X++) {
        let k = L ? ((X - x) * ax + (Y - y) * ay) / L : 0;
        k = Math.max(-1, Math.min(1, k));
        const nx = X - x - ax * k, ny = Y - y - ay * k;
        const d = Math.sqrt(nx * nx + ny * ny);
        if (d > R) continue;
        if (d > r + 0.35) { px.set(X, Y, ol); continue; }
        const s = (nx * 0.55 + ny * 0.83) / r;
        px.set(X, Y, s < -0.6 ? c[0] : s > 0.55 ? c[2] : c[1]);
      }
    }
  };
  const bug = (x, y, ax, ay) => {
    x = Math.round(x); y = Math.round(y);
    blob(x, y, ax, ay, 2, PINK, K);
    px.set(x - 1, y, K);
    px.set(x + 1, y, K);
  };
  // the same bacterium very close, from the side, with a mouth that opens.
  // f = 1 faces left, f = -1 faces right; m = how wide the mouth is
  const eater = (x, y, a, r, m, f) => {
    x = Math.round(x); y = Math.round(y);
    px.outlined(() => {
      for (let v = -r - 1; v <= r + 1; v++) {
        for (let u = -a - r - 1; u <= a + r + 1; u++) {
          const k = Math.max(-a, Math.min(a, u));
          const d = Math.sqrt((u - k) * (u - k) + v * v);
          if (d > r + 0.35) continue;
          const open = -a + 2 - u;
          if (open > 0 && Math.abs(v - r * 0.2) < open * m) continue;
          const s = ((u - k) * f * 0.55 + v * 0.83) / r;
          px.set(x + u * f, y + v, s < -0.6 ? PINK[0] : s > 0.55 ? PINK[2] : PINK[1]);
        }
      }
    });
    const ex = x + (-a + 4) * f;
    if (r > 6) {
      px.rect(ex - 1, y - 6, 3, 4, K);
      px.set(ex - 1, y - 6, "#ffffff");
    } else {
      px.rect(ex - 1, y - 3, 2, 3, K);
      px.set(ex - 1, y - 3, "#ffffff");
    }
  };

  // ---------- the things of this world ----------
  const room = (wall, ty) => {
    px.rect(0, 0, 107, 61, wall);
    px.rect(0, ty, 107, 61 - ty, "#74493a");
    px.rect(0, ty, 107, 1, "#946250");
  };
  // half a wheel, its cut side facing us
  const wheel = (cx, ty, rx, ry, h) => {
    px.rect(cx - rx + 1, ty + h, 2 * rx + 4, 3, "#523127");
    px.outlined(() => {
      px.ellipse(cx, ty, rx, ry, "#dfa23a");
      px.rect(cx - rx, ty, 2 * rx + 1, h - 1, "#c98a2e");
      px.rect(cx - rx + 1, ty + h - 1, 2 * rx - 1, 1, "#c98a2e");
    });
    px.ellipse(cx - 7, ty - 2, rx - 14, ry - 4, "#f0c04e");
    px.rect(cx - rx, ty, 2 * rx + 1, 2, "#c98a2e");
    px.rect(cx - rx + 2, ty + 2, 2 * rx - 3, h - 4, "#f5cc5c");
    px.rect(cx - rx + 2, ty + 2, 2 * rx - 6, h - 6, "#ffe38a");
  };
  const lens = (x, y, R, fill) => {
    const hx = x + R * 0.86 + 1, hy = y + R * 0.5 + 1;
    px.outlined(() => px.line(hx, hy, hx + 20, hy + 11, "#a63d34", 5));
    px.line(hx + 1, hy - 1, hx + 20, hy + 9, "#d0665a", 1);
    blob(x, y, 0, 0, R + 2, ["#eef4f8", "#bccad6", "#8797a6"], K);
    disc(x, y, 2 * R + 1, K);
    disc(x, y, 2 * R - 1, fill);
  };

  // x, y, width when tiny, width when swollen (shared by scenes 3 and 4)
  const P = [
    [53, 30, 9, 13], [20, 32, 7, 15], [72, 36, 9, 17], [38, 43, 9, 15],
    [88, 28, 5, 11], [36, 28, 5, 9], [60, 46, 7, 9], [88, 45, 5, 11],
    [19, 47, 5, 7], [64, 26, 5, 7], [49, 47, 5, 7], [28, 25, 5, 5],
    [78, 47, 5, 7]
  ];

  // ---------- scene 0: the whole answer ----------
  if (scene === 0) {
    room("#3f6284", 48);
    wheel(53, 28, 45, 9, 27);
    const g = lerp(0.4, 1, px.ease(0, 0.65));
    [[20, 38, 13], [37, 43, 15], [48, 35, 7], [30, 34, 5],
     [14, 48, 5], [26, 48, 7], [50, 48, 5]].forEach(h =>
      hole(h[0], h[1], Math.max(5, h[2] * g)));

    const X = 77, Y = 39;
    lens(X, Y, 17, "#ffe38a");
    const d = size(lerp(5, 13, px.ease(0.06, 0.7)));
    const BX = X + 6, BY = Y + 6;
    const B = [[-8, -7, 1.8, -1.8], [4, -10, 2.5, 0.3], [-9, 6, 0.6, 2.4]];
    // little bubbles slip out from under each bacterium and join the big one
    B.forEach((b, i) => {
      const x = X + b[0], y = Y + b[1];
      const dx = BX - x, dy = BY - y, L = Math.sqrt(dx * dx + dy * dy);
      const n = i === 0 ? 2 : 1;
      for (let j = 0; j < n; j++) {
        const f = (S * 0.35 + i * 0.37 + j / n + 0.2) % 1;
        const q = lerp(2, L - d / 2 + 2, f);
        bubble(x + dx / L * q, y + dy / L * q, 5);
      }
    });
    bubble(BX, BY, d);
    B.forEach((b, i) =>
      bug(X + b[0] + 0.4 * Math.sin(S * 1.6 + i * 2), Y + b[1], b[2], b[3]));
    return;
  }

  // ---------- scene 1: milk, made into curds, with bacteria all through ----------
  if (scene === 1) {
    room("#3f6284", 46);
    const cx = 40, rx = 36, ry = 6, ty = 13, by = 47;
    const arc = x => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) * ((x - cx) / rx)));
    const p = px.ease(0.12, 0.5);

    // shadows on the table
    px.ellipse(cx + 3, 50, 38, 6, "#523127");
    px.ellipse(95, 50, 10, 2, "#523127");

    // the bottle of milk it all comes from
    px.outlined(() => {
      px.rect(84, 25, 17, 24, "#f1f4f8");
      px.rect(85, 49, 15, 1, "#cdd7e2");
      px.poly([[88, 13], [96, 13], [100, 25], [84, 25]], "#f1f4f8");
      px.rect(88, 9, 9, 6, "#f1f4f8");
      px.rect(87, 5, 11, 4, "#bccad6");
    });
    px.rect(97, 26, 4, 23, "#cdd7e2");
    px.rect(94, 9, 3, 6, "#cdd7e2");
    px.line(95, 15, 98, 25, "#cdd7e2", 2);
    px.rect(86, 27, 2, 15, "#ffffff");
    px.rect(86, 44, 2, 2, "#ffffff");
    px.rect(87, 8, 11, 1, "#8797a6");
    px.rect(88, 5, 4, 2, "#eef4f8");

    // the inside of the steel hoop
    px.outlined(() => {
      px.ellipse(cx, ty, rx, ry, "#5d6b78");
      px.rect(cx - rx, ty, 2 * rx + 1, by - ty, "#5d6b78");
      px.ellipse(cx, by, rx, ry, "#5d6b78");
    });

    // curds: loose lumps, then squashed into one
    const pb = Math.round(lerp(8, 22, p));
    const top = Math.max(15, pb + 2);
    const q = p < 0.45 ? 0 : p < 0.85 ? 1 : 2;
    const gap = ["#b3a468", "#d8c78e", "#ecdca8"][q];
    const mid = ["#e4d5a4", "#ebdcae", "#f1e3b6"][q];
    const hi = ["#fffaea", "#fcf2d2", "#f7ebc4"][q];
    for (let x = cx - rx + 1; x < cx + rx; x++) {
      px.rect(x, top, 1, Math.max(1, Math.round(by + arc(x) - top)), gap);
    }
    const rh = (by + 1 - top) / 5, loose = 1 - p;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 9; c++) {
        const lx = Math.round(10 + c * 8 + (r % 2 ? 4 : 0) + loose * 1.4 * Math.sin(c * 5 + r * 3));
        if (lx > 70) continue;
        const ly = Math.round(by + 1 + arc(lx) * 0.6 - rh * (r + 0.5) + loose * Math.sin(c * 3 + r * 7));
        const wide = Math.sin(c * 7 + r * 4) > 0 ? 5 : 4;
        px.ellipse(lx, ly, wide, rh / 2, mid);
        px.ellipse(lx - 1, ly - 1, wide - 2, Math.max(1, rh / 2 - 1), hi);
      }
    }

    // the press: a round wooden plate on a steel rod
    px.outlined(() => {
      px.ellipse(cx, pb, 33, 5, "#9a6231");
      px.rect(cx - 33, pb - 5, 67, 5, "#9a6231");
      px.ellipse(cx, pb - 5, 33, 5, "#c98c4d");
    });
    px.ellipse(cx, pb - 5, 33, 5, "#c98c4d");
    px.ellipse(cx - 5, pb - 6, 22, 2, "#dba566");
    px.outlined(() => px.rect(cx - 5, -3, 11, pb - 1, "#8797a6"));
    px.rect(cx - 4, 0, 2, Math.max(0, pb - 4), "#d3dde6");

    // the front of the hoop, cut away in the middle
    const isSide = x => x < cx - 27 || x > cx + 27;
    px.outlined(() => {
      for (let x = cx - rx; x <= cx + rx; x++) {
        const a = Math.round(arc(x));
        const y0 = isSide(x) ? ty + a : by + a - 4;
        px.rect(x, y0, 1, by + a - y0 + 1, x > cx + 27 ? "#8393a2" : "#a3b2bf");
      }
    });
    for (let x = cx - rx; x <= cx + rx; x++) {
      const a = Math.round(arc(x));
      px.set(x, isSide(x) ? ty + a : by + a - 4, "#e4ecf2");
    }
    px.rect(cx - rx + 2, ty + 5, 2, by - ty - 5, "#d3dde6");

    // look closer: bacteria all through the milky curd
    const s = px.ease(0.5, 0.7);
    if (s > 0) {
      const X = Math.round(lerp(94, 50, s)), Y = Math.round(lerp(92, 37, s));
      lens(X, Y, 17, "#fdfaf0");
      px.ellipse(X - 4, Y, 5, 2, "#f1ead4");
      px.ellipse(X + 9, Y + 6, 4, 2, "#f1ead4");
      [[-8, -7, 2.2, 0.9], [4, -10, 2.5, -0.5], [11, -1, 0.5, 2.5],
       [1, 0, 2, 0.8], [-9, 5, 2.2, 0.5], [4, 9, 2.5, -0.5]].forEach((b, i) =>
        bug(X + b[0], Y + b[1] + 0.5 * Math.sin(S * 1.5 + i * 2), b[2], b[3]));
    }
    return;
  }

  // ---------- scene 2: bacteria eat cheese, gas comes off ----------
  if (scene === 2) {
    px.rect(0, 0, 107, 61, "#ffe38a");
    px.ellipse(40, 62, 30, 7, "#fbd670");
    px.ellipse(44, -2, 28, 7, "#fbd670");
    px.ellipse(-2, 12, 9, 8, "#fbd670");
    px.ellipse(108, 40, 8, 10, "#fbd670");

    // gas: small bubbles slip out behind each bacterium and fill one pocket
    const X = 80, Y = 38;
    const D = t < 0.38 ? 0 : size(lerp(4, 29, px.ease(0.38, 0.8)));
    const speed = 0.55, start = 0.9;
    for (let j = 0; j < 2; j++) {
      const f = (S * speed + j / 2) % 1;
      if (S - f / speed > start) {
        bubble(lerp(50, X - D / 2 + 2, f), Y, 5);
      }
      const g = (S * speed + j / 2 + 0.25) % 1;
      if (S - g / speed > start) {
        const ex = X - D * 0.2, ey = Y - D * 0.38, h = 1 - g;
        bubble(h * h * 79 + 2 * h * g * 67 + g * g * ex,
               h * h * 13 + 2 * h * g * 14 + g * g * ey, 5);
      }
    }
    if (D) {
      disc(X, Y, D + 2, "#dba53c");
      bubble(X, Y, D);
    }

    // they have no mouths: tiny specks of the cheese round them soak in
    for (let j = 0; j < 7; j++) {
      const f = (S * 0.3 + j / 7) % 1, y = 37 + ((j * 5) % 7 - 3) * 4 * (1 - 0.7 * f);
      px.rect(Math.round(lerp(1, 21, f)), Math.round(y), 2, 2, "#d08a24");
      if (j < 4) px.rect(Math.round(lerp(107, 96, (f + 0.4) % 1)), Math.round(13 + (j % 3 - 1) * 4), 2, 2, "#d08a24");
    }
    eater(37, 37, 7, 9, 0, 1);
    eater(86, 13, 4, 5, 0, -1);
    px.rect(40, 31, 3, 4, K); px.set(40, 31, "#ffffff"); px.rect(36, 37, 4, 1, K);
    px.rect(82, 10, 2, 3, K); px.set(82, 10, "#ffffff");

    px.label("bacteria", 37, 18);
    if (D >= 21) px.label("gas", X, Y);
    return;
  }

  // ---------- scene 3: tiny pockets, each round a speck of hay ----------
  if (scene === 3) {
    room("#3f6284", 48);
    wheel(53, 20, 45, 10, 34);
    P.forEach((h, i) => {
      const from = 0.02 + i * 0.034;
      const d = h[2] * px.ease(from, from + 0.12);
      // each one nudges up against the firm cheese and gets nowhere
      const push = h[2] > 5 && t > from + 0.14 && t < 0.86 &&
        Math.sin(S * 2.4 + i * 1.3) > 0.3 ? 1 : 0;
      if (push) disc(h[0], h[1], size(d), "#edbf50");
      bubble(h[0], h[1] - push, d);
      const x = Math.round(h[0]), y = Math.round(h[1]) - push;
      px.rect(x - 1, y, i % 3 ? 3 : 2, 1, "#6b5a1e");
    });
    if (t < 0.4) px.label("specks", 28, 39);
    return;
  }

  // ---------- scene 4: warm weeks, pockets swell into holes ----------
  if (scene === 4) {
    room("#a8604a", 48);
    const s = px.ease(0, 0.14);
    const cx = Math.round(lerp(53, 48, s));
    const g = px.ease(0.28, 0.68);
    wheel(cx, 20, 45, 10 + Math.round(2 * g), 34);
    P.forEach((h, i) => {
      const x = h[0] + cx - 53;
      const d = lerp(h[2], h[3], g);
      if (t > 0.68 + (i % 7) * 0.02) hole(x, h[1], d);
      else bubble(x, h[1], d);
    });
    // thermometer, hanging clear on the wall
    const tx = Math.round(lerp(114, 101, s));
    px.outlined(() => {
      px.rect(tx - 2, 3, 5, 11, "#f3eee0");
      disc(tx, 15, 7, "#f3eee0");
    });
    const m = Math.round(lerp(1, 7, px.ease(0.12, 0.36)));
    disc(tx, 15, 5, "#d8392f");
    px.rect(tx - 1, 13 - m, 3, m + 1, "#d8392f");
    px.set(tx - 1, 14, "#ff8a78");
    return;
  }

  // ---------- scene 5: big bubbles, big holes; tiny ones, tiny holes ----------
  if (scene === 5) {
    room("#3f6284", 46);
    // a wedge cut from the wheel: point on the left, rind on the right
    const wedge = x => {
      px.rect(x + 1, 53, 47, 3, "#523127");
      px.outlined(() => {
        px.poly([[x, 20], [x + 34, 7], [x + 44, 20]], "#dfa23a");
        px.rect(x, 20, 45, 33, "#c98a2e");
      });
      px.poly([[x + 12, 18], [x + 32, 10], [x + 37, 18]], "#f0c04e");
      px.rect(x, 22, 41, 29, "#f5cc5c");
      px.rect(x, 22, 38, 27, "#ffe38a");
      px.rect(x + 41, 20, 4, 33, "#b87832");
    };
    wedge(4);
    wedge(57);
    const a = px.ease(0, 0.25);
    [[12, 33, 17], [28, 39, 17], [28, 26, 7], [11, 46, 5]].forEach((h, i) => {
      const d = Math.max(5, h[2] * lerp(0.3, 1, a));
      if (t > 0.29 + i * 0.025) hole(4 + h[0], h[1], d);
      else bubble(4 + h[0], h[1], d);
    });
    const b = px.ease(0.18, 0.4);
    [[5, 26, 5], [14, 25, 5], [23, 27, 7], [33, 25, 5], [9, 33, 7],
     [18, 34, 5], [27, 35, 5], [35, 32, 5], [4, 40, 5], [13, 41, 5],
     [21, 41, 7], [30, 42, 5], [35, 39, 5], [8, 46, 5], [16, 47, 5],
     [26, 47, 5], [35, 46, 5]].forEach((h, i) => {
      const d = lerp(4, h[2], b);
      if (t > 0.45 + i * 0.009) hole(57 + h[0], h[1], d);
      else bubble(57 + h[0], h[1], d);
    });
    return;
  }

  // ---------- scene 6: the nutty taste ----------
  px.rect(0, 0, 107, 61, "#4b7f8a");
  px.rect(0, 51, 107, 10, "#3f6d78");
  const SK = "#a96b43", SD = "#8a5233", SL = "#c48757";
  const H = "#33242f", HL = "#553e4d";
  const JM = "#d4553f", JD = "#a83a30", JL = "#ee7d5e";
  const up = px.ease(0.02, 0.13) - px.ease(0.25, 0.37);
  const bitten = t > 0.18;
  const opening = up > 0.3 && !bitten;
  const chewing = t > 0.18 && t < 0.46;
  const happy = t >= 0.46;
  const X = 32, Y = 26;

  // shoulders, short neck, collar
  px.outlined(() => px.ellipse(X, 63, 27, 20, JM));
  px.ellipse(X - 11, 56, 9, 7, JL);
  px.ellipse(X - 9, 58, 10, 8, JM);
  px.line(12, 57, 14, 61, JD);
  px.outlined(() => px.rect(X - 5, 36, 11, 9, SD));
  px.ellipse(X, 46, 8, 2, JD);

  // hair, ears, head
  px.outlined(() => {
    disc(X, Y - 5, 31, H);
    disc(X - 13, Y - 8, 11, H); disc(X + 13, Y - 8, 11, H);
    disc(X - 8, Y - 15, 11, H); disc(X + 8, Y - 15, 11, H);
    disc(X, Y - 16, 9, H);
  });
  px.outlined(() => { disc(X - 13, Y + 1, 5, SK); disc(X + 13, Y + 1, 5, SD); });
  px.outlined(() => px.ellipse(X, Y, 12, 13, SK));
  px.ellipse(X, Y, 12, 13, SD);
  px.ellipse(X - 1, Y - 1, 11, 12, SK);
  px.ellipse(X - 5, Y - 5, 4, 3, SL);
  [[-10, -10, 7], [-5, -12, 7], [0, -13, 9], [5, -12, 7], [10, -10, 7]].forEach(c =>
    disc(X + c[0], Y + c[1], c[2], H));
  [[-10, -16], [-2, -18], [-14, -9], [-5, -13], [6, -16]].forEach(c => {
    px.rect(X + c[0], Y + c[1], 3, 1, HL);
    px.set(X + c[0] - 1, Y + c[1] + 1, HL);
  });

  // face
  px.rect(X - 8, Y - 5, 5, 1, H);
  px.rect(X + 3, Y - 5, 5, 1, H);
  if (happy) {
    [X - 6, X + 5].forEach(x => {
      px.rect(x - 1, Y - 2, 3, 1, K);
      px.set(x - 2, Y - 1, K);
      px.set(x + 2, Y - 1, K);
    });
  } else {
    [X - 7, X + 4].forEach(x => {
      px.rect(x, Y - 3, 3, 4, K);
      px.set(x, Y - 3, "#ffffff");
    });
  }
  px.rect(X - 1, Y + 2, 3, 1, SD);
  px.set(X + 1, Y + 1, SD);
  px.rect(X - 10, Y + 3, 3, 2, "#c4694c");
  px.rect(X + 7, Y + 3, 3, 2, "#c4694c");
  if (opening) {
    px.ellipse(X, Y + 8, 5, 3, "#5a2024");
    px.rect(X - 3, Y + 6, 7, 1, "#ffffff");
  } else if (chewing) {
    const c = Math.sin(S * 7) > 0 ? 1 : 0;
    px.rect(X - 2, Y + 7 + c, 5, 1, "#5a2024");
    px.rect(X + 6, Y + 5 + c, 3, 2, SL);
  } else {
    px.rect(X - 3, Y + 8, 7, 1, "#5a2024");
    px.set(X - 4, Y + 7, "#5a2024");
    px.set(X + 4, Y + 7, "#5a2024");
    px.set(X - 5, Y + 6, "#5a2024");
    px.set(X + 5, Y + 6, "#5a2024");
  }

  // what it tastes of: a walnut opened up and an almond
  const CL = "#f7f3e6";
  if (t > 0.35) px.outlined(() => disc(53, 26, 4, CL));
  if (t > 0.37) px.outlined(() => disc(58, 19, 5, CL));
  const c = px.ease(0.36, 0.44);
  if (c > 0.2) {
    px.outlined(() => {
      [[83, 14, 20, 11], [73, 11, 10, 8], [92, 11, 11, 8],
       [72, 18, 9, 6], [94, 18, 9, 6]].forEach(e =>
        px.ellipse(lerp(83, e[0], c), lerp(15, e[1], c), e[2] * c, e[3] * c, CL));
    });
  }
  if (t > 0.43) {
    // half a walnut: thick shell, dark hollow, two wrinkled halves of kernel
    px.sprite([
      ".........k.........",
      ".......kkskk.......",
      ".....kksssSSkk.....",
      "...kkssshhhSSSkk...",
      "..ksshhnnhnnhhSSk..",
      ".ksshnllnhnllnhSSk.",
      ".kshnlggnhnggnnhSk.",
      "kshnngnlnhnlngnnhSk",
      "kshnlngnnhnngnlnhSk",
      "ksshngnnhhhnngnhSdk",
      "kshnlnggnhnggnlnhdk",
      "kshnngnnnhnnngnnhdk",
      ".kshnnglnhnlgnnhdk.",
      ".ksshnnnnhnnnnhSdk.",
      "..kSshhnnhnnhhSdk..",
      "...kkSSshhhSSdkk...",
      ".....kkdddddkk.....",
      ".......kkkkk......."
    ], 66, 5, {
      k: K, s: "#c99055", S: "#a8703a", d: "#7d4f26",
      h: "#5a3418", n: "#ecc98f", l: "#fbe5b8", g: "#b98248"
    });
  }
  if (t > 0.48) {
    px.sprite([
      ".....k.....",
      "....kbk....",
      "...kabck...",
      "..kaabbck..",
      "..kabcbck..",
      ".kaabcbbck.",
      ".kabbcbbck.",
      "kaabbcbbcck",
      "kabcbbbcbck",
      "kabcbbbcbck",
      "kabcbbbcbck",
      ".kabbcbbck.",
      ".kbbbcbcck.",
      "..kkbcckk..",
      "....kkk...."
    ], 88, 7, { k: K, a: "#dc9a5a", b: "#b9713a", c: "#864c24" });
  }

  // the slice of cheese: up to the mouth, bitten, and back out to the side
  const sx = Math.round(lerp(57, 30, up)), sy = Math.round(lerp(29, 28, up));
  const hx = sx + 15, hy = sy + 25;
  px.outlined(() => px.line(53, 71, hx - 2, hy + 5, JM, 9));
  // a mouth-shaped bite in the near edge, with three round tooth marks
  const bite = (u, v) => {
    const off = Math.abs(v - 11);
    if (off <= 5 && u <= 2 + 4 * (1 - off / 5)) return true;
    return [[2, 6], [6, 11], [2, 16]].some(b =>
      (u - b[0]) * (u - b[0]) + (v - b[1]) * (v - b[1]) < 15.2);
  };
  px.outlined(() => {
    for (let v = 0; v < 24; v++) {
      for (let u = 0; u < 34; u++) {
        if (bitten && bite(u, v)) continue;
        px.set(sx + u, sy + v,
          u >= 31 ? "#c98a2e" : v >= 22 ? "#dba53c" : v >= 20 ? "#f5cc5c" : "#ffe38a");
      }
    }
  });
  hole(sx + 20, sy + 8, 9);
  hole(sx + 28, sy + 4, 5);
  hole(sx + 27, sy + 15, 7);
  hole(sx + 13, sy + 17, 5);

  // the hand: palm under the slice, thumb in front
  px.outlined(() => {
    px.ellipse(hx, hy, 6, 4, SK);
    px.line(hx + 1, hy - 2, hx + 4, hy - 6, SK, 4);
  });
  px.rect(hx - 4, hy - 1, 3, 1, SL);
  px.rect(hx - 3, hy + 3, 7, 1, SD);
  px.rect(hx + 3, hy - 7, 2, 2, SL);
}
