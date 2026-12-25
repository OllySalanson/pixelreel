// "Why does shaken cola explode?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does shaken cola explode?', title = 'SHAKEN COLA';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Shaken cola bursts out because shaking mixes tiny bubbles through it, and opening lets dissolved gas rush into them fast.',
  'That gas is squeezed into the cola under high pressure. A sealed can keeps it dissolved, almost invisible.',
  'Shaking creates thousands of tiny bubbles all through the drink. Those bubbles give escaping gas many places to gather.',
  'Gas finds it easiest to join a bubble that is already there. So each tiny bubble is ready to become a growing pocket.',
  'Opening suddenly drops the pressure, so each pocket expands and shoots upward. They carry cola with them as foam.',
  'Wait before opening, and the biggest bubbles rise and pop quietly. Less gas escapes together, so the fizz stays manageable.'
];
export const seconds = [9.2, 7, 7.3, 7.3, 7.8, 9.3];

export function draw(scene, t, px) {
  const K = "#1a1a24";
  const R1 = "#f2685a", R2 = "#d42f35", R3 = "#a81f30", R4 = "#7c1728";
  const L1 = "#e6ebf0", M2 = "#b4bfca", M3 = "#8f9ba9", M4 = "#66717f";
  const H1 = "#6c7988", H2 = "#5b6776";
  const C0 = "#3b1814", C1 = "#4a2118", C2 = "#6b3420", C3 = "#8f5030";
  const F1 = "#fffaea", F2 = "#f7e3b8", F3 = "#dcb47e", F4 = "#c2925f", B = "#8a5233", DIM = "#a06a48";
  const G0 = "#5fa8b8", G1 = "#68b0bf", G2 = "#73b9c6", MARK = "#d8f0f2";
  const SKA = { b: "#8d5a3a", l: "#a9714b", d: "#6b4029", n: "#dba98c", s: "#f2b632", sd: "#cf8f22" };
  const SKB = { b: "#f0b48c", l: "#ffd2ac", d: "#cf8a66", n: "#ffe3d2", s: "#3f6fc0", sd: "#2d4f94" };
  const s = px.seconds;
  const fr = v => v - Math.floor(v);
  const rd = Math.round;
  const TAU = Math.PI * 2;

  function back(cy, ry) {
    px.rect(0, 0, 107, 61, G0);
    px.ellipse(53, cy, 51, ry, G1);
    px.ellipse(53, cy + 3, 41, ry - 5, G2);
  }

  // a disc that is round at every whole radius
  function disc(x, y, r, c) {
    for (let d = -r; d <= r; d++) {
      const h = Math.floor(Math.sqrt((r + 0.35) * (r + 0.35) - d * d));
      px.rect(x - h, y + d, h * 2 + 1, 1, c);
    }
  }

  // a bubble inside the cola
  function bub(x, y, r) {
    x = rd(x); y = rd(y);
    if (r < 0.3) return;
    if (r < 0.8) { px.set(x, y, F3); return; }
    if (r < 1.3) { px.rect(x, y, 2, 2, F3); px.set(x, y, F1); return; }
    if (r < 1.9) {
      px.rect(x, y - 1, 2, 4, F3);
      px.rect(x - 1, y, 4, 2, F3);
      px.rect(x, y, 2, 2, B);
      px.set(x, y, F1);
      return;
    }
    const R = rd(r);
    disc(x, y, R, F3);
    disc(x, y, R - 1, B);
    px.set(x - 1, y - 1, F1);
    if (R > 2) { px.set(x, y - 1, F1); px.set(x - 1, y, F1); }
  }

  // one bubble of the foam outside the can
  function bead(x, y, r, glass, rim) {
    x = rd(x); y = rd(y); r = rd(r);
    if (r < 1) return;
    disc(x, y, r, rim);
    if (r === 1) { px.set(x, y, F1); return; }
    disc(x, y, r - 1, glass ? B : F2);
    px.set(x - 1, y - 1, F1);
    if (r > 2) { px.set(x, y - 1, F1); px.set(x - 1, y, F1); }
  }

  // foam floating on the cola: rows of little round bubbles
  const FROTH = [".ccc.", "cwccs", "cccss", ".sss."];
  function froth(X, S, rows, slosh) {
    const bands = rows > 4 ? [[3, 4, 2], [0, 4, 0]] : [[0, rows, 0]];
    bands.forEach(b => {
      for (let dx = -18; dx <= 18; dx++) {
        const y = S + b[0] + rd(slosh * dx / 18);
        for (let r = 0; r < b[1]; r++) {
          const ch = FROTH[r][(dx + 18 + b[2]) % 5];
          if (ch !== ".") px.set(X + dx, y + r, ch === "w" ? F1 : ch === "c" ? F2 : F3);
        }
      }
    });
  }

  // the can, its front cut away; S is the surface of the cola
  function can(X, T, S, open, slosh, head, inside) {
    px.outlined(() => {
      px.poly([[X - 21, T + 1], [X + 21, T + 1], [X + 24, T + 5], [X + 26, T + 8], [X + 27, T + 12],
        [X + 27, T + 14], [X - 27, T + 14], [X - 27, T + 12], [X - 26, T + 8], [X - 24, T + 5]], R2);
      px.poly([[X + 13, T + 5], [X + 23, T + 4], [X + 26, T + 8], [X + 27, T + 13], [X + 20, T + 13]], R3);
      px.line(X - 22, T + 6, X - 25, T + 12, R1, 2);
      px.rect(X - 27, T + 13, 55, 90, R2);
      px.rect(X - 21, T + 9, 43, 90, L1);
      px.set(X - 21, T + 9, R2); px.set(X + 21, T + 9, R3);
      px.rect(X - 19, T + 11, 39, 90, K);
      px.set(X - 19, T + 11, L1); px.set(X + 19, T + 11, L1);
      px.rect(X - 18, T + 12, 37, 90, H1);
      px.rect(X + 8, T + 12, 11, 90, H2);
      for (let dx = -18; dx <= 18; dx++) {
        const y = S + rd(slosh * dx / 18);
        px.rect(X + dx, y, 1, 90, C1);
        px.rect(X + dx, y, 1, 2, C3);
      }
      px.rect(X - 18, S + 7, 3, 80, C2);
      px.rect(X + 10, S + 7, 9, 80, C0);
      inside();
      if (head > 0) froth(X, S, head, slosh);
      // side walls over the contents
      px.rect(X - 19, T + 12, 1, 90, K);
      px.rect(X + 19, T + 12, 1, 90, K);
      px.rect(X - 21, T + 12, 2, 90, L1);
      px.rect(X + 20, T + 12, 2, 90, M2);
      px.rect(X - 27, T + 13, 6, 90, R2);
      px.rect(X - 25, T + 12, 2, 90, R1);
      px.rect(X + 22, T + 13, 6, 90, R3);
      px.rect(X + 26, T + 13, 2, 90, R4);
      for (let i = 0; i < 6; i++) {
        px.rect(X - 27 + i, T + 21 - i, 1, 7, F2);
        px.rect(X + 22 + i, T + 16 + i, 1, 7, F3);
      }
      // rim and lid
      px.ellipse(X, T + 1, 22, 6, M3);
      px.rect(X - 22, T, 45, 2, M3);
      px.ellipse(X, T, 22, 6, L1);
      px.ellipse(X, T, 20, 5, M4);
      px.ellipse(X, T + 1, 18, 4, M2);
      // the mouth: a scored patch when shut, a dark hole when open
      if (open > 0.6) {
        px.ellipse(X - 8, T + 2, 8, 3, L1);
        px.ellipse(X - 8, T + 1, 8, 3, K);
      } else {
        px.ellipse(X - 8, T + 1, 8, 3, M3);
        px.ellipse(X - 8, T + 1, 7, 2, L1);
        px.ellipse(X - 7, T + 1, 6, 1, M2);
        if (open > 0.15) px.ellipse(X - 6, T + 1, 5, 2, K);
      }
    });
  }

  // the ring pull: 0 flat, 1 tilted, 2 pulled right up
  const TABS = [
    { y: -2, rows: [
      ".llllllllllll.",
      "lllllllddddlll",
      "lmmllllddddllb",
      "lllllllddddlbb",
      ".bbbbbbbbbbbb."] },
    { y: -6, rows: [
      "..........lll.",
      "........llddl.",
      "......lllddlb.",
      "....lllllllb..",
      "..lllllllb....",
      ".lmmlllb......",
      "llmmlb........",
      ".bbb.........."] },
    { y: -9, rows: [
      "......lll.",
      ".....lddlb",
      "....llddlb",
      "....lddllb",
      "...llddlb.",
      "...lllllb.",
      "..lllllb..",
      ".llllllb..",
      ".lmmllb...",
      "llmmlb....",
      ".bbbb....."] }
  ];
  const GRIP = [[13, 1], [10, -2], [7, -5]];
  function tab(X, T, pose) {
    const q = TABS[pose];
    px.outlined(() => px.sprite(q.rows, X + 1, T + q.y, { l: L1, b: M2, m: M3, d: M4 }));
  }

  // dissolved gas: faint specks, always in the same places
  function speckAt(i) {
    return [-16 + Math.floor(fr(i * 0.7549 + 0.1) * 33), 4 + Math.floor(fr(i * 0.5698 + 0.3) * 32)];
  }
  function specks(X, S, from) {
    for (let i = from; i < 54; i++) {
      const p = speckAt(i);
      px.set(X + p[0], S + p[1], DIM);
    }
  }

  // tiny bubbles all through the drink, down to a depth
  function field(X, S, front, churn) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 8; c++) {
        const d = r * 5 + 2 * Math.sin(c * 12.9 + r * 7.2);
        if (d > front) continue;
        const x = X - 16 + c * 4.4 + 1.5 * Math.sin(c * 3.7 + r * 5.1) + 0.6 * Math.sin(s * 1.1 + c + r * 2);
        const y = S + 7 + d + 0.6 * Math.cos(s * 0.9 + c * 2 + r) + churn * Math.sin(c * 1.3 + s * 2.4);
        const k = (c * 3 + r * 5) % 7;
        bub(Math.max(X - 16, Math.min(X + 15, x)), y, k === 0 ? 1.5 : k % 2 ? 1 : 0.5);
      }
    }
  }

  // bubbles streaming up in clean lanes
  function stream(X, S, rise, swell) {
    const ph = [0, 5, 2, 7, 3];
    const up = v => S + 4 + ((v - rise) % 55 + 55) % 55;
    for (let c = 0; c < 4; c++) {
      for (let j = 0; j < 5; j++) {
        bub(X - 11 + c * 7, up([8, 9, 0, 1][c] + j * 11), (c + j) % 2 ? 1 : 0.6);
      }
    }
    for (let c = 0; c < 5; c++) {
      for (let j = 0; j < 5; j++) {
        const R = (c + j) % 3 === 0 ? 2 : 3;
        bub(X - 14 + c * 7, up(ph[c] + j * 11), 1 + (R - 1) * swell);
      }
    }
  }

  // foam boiling over the lid and down the side, in the order it gets there
  const SPILL = [
    [-4, 4, 2], [-8, 5, 2], [-12, 4, 2], [-15, 2, 2], [-10, 6, 2], [-17, 4, 3], [-14, 6, 2],
    [-20, 6, 3], [-17, 8, 2], [-23, 8, 2], [-25, 10, 3], [-22, 11, 2], [-24, 14, 3], [-26, 17, 2],
    [-23, 18, 2], [-25, 20, 2], [-24, 23, 2], [-26, 25, 1], [-24, 27, 1]
  ];

  // cola and foam bursting out of the mouth: a jet made of round bubbles
  function erupt(X, T, g, H, W, sp) {
    const mx = X - 8, my = T + 2;
    px.outlined(() => {
      SPILL.forEach((b, i) => {
        const k = Math.min(1, (sp * 1.2 - i / SPILL.length) * 6);
        if (k <= 0) return;
        bead(X + b[0], T + b[1] + rd(0.6 * Math.sin(s * 1.6 + i * 2)), b[2] * k, i % 6 === 3, F3);
      });
      if (g < 0.04) return;
      const h = H * g, w = W * g;
      px.poly([[mx - 5, my], [mx - 3 - w * 0.5, my - h * 0.75], [mx + 3 + w * 0.5, my - h * 0.75], [mx + 5, my]], F3);
      // brown cola carried up in the middle of it
      px.line(mx - 3, my, rd(mx - 4 - w * 0.1), rd(my - h * 0.45), C3, 1);
      px.line(mx, my, mx, rd(my - h * 0.5), C3, 2);
      px.line(mx + 3, my, rd(mx + 4 + w * 0.1), rd(my - h * 0.45), C3, 1);
      const N = 36;
      for (let i = 0; i < N; i++) {
        const p = fr(i * 0.618 + s * 0.38);
        const lat = fr(i * 0.7549 + 0.2) * 2 - 1;
        const x = mx + lat * (3 + w * p);
        const y = my - h * (1 - (1 - p) * (1 - p));
        let r = 1.7 + 2.2 * p + (i % 3 === 0 ? 0.5 : 0) - (i % 4 === 1 ? 0.8 : 0);
        r = Math.min(4, r) * Math.min(1, (1 - p) / 0.15) * (0.6 + 0.4 * g);
        bead(x, y, r, i % 5 === 2, lat > 0.3 ? F4 : F3);
      }
    }, C1);
  }

  // loose blobs of foam and drops of cola flung out and falling
  function spray(X, T, g, H, W) {
    const mx = X - 8, my = T + 2;
    const reach = (g - 0.35) / 0.65 * 1.3;
    if (reach <= 0) return;
    const at = i => {
      const q = 1.3 * fr(i * 0.618 + s * 0.36);
      const dir = (i % 2 ? 1 : -1) * (0.4 + 0.6 * fr(i * 0.37 + 0.15));
      const k = (q - 0.45) / 0.45;
      const x = rd(mx + dir * W * q);
      const y = rd(my - H * (0.7 + 0.3 * fr(i * 0.53)) * (1 - k * k));
      const hidden = q < 0.28 || q > reach || (Math.abs(x - X) < 31 && y > T - 4);
      return hidden ? null : [x, y];
    };
    for (let i = 0; i < 24; i++) {
      if (i % 3 !== 1) continue;
      const a = at(i);
      if (!a) continue;
      px.rect(a[0], a[1], 2, 3, C2);
      px.set(a[0], a[1], C3);
    }
    px.outlined(() => {
      for (let i = 0; i < 24; i++) {
        if (i % 3 === 1) continue;
        const a = at(i);
        if (a) bead(a[0], a[1], i % 3 === 0 ? 2 : 1, false, F3);
      }
    }, C1);
  }

  // the part of the gripping hand that is behind the can
  function gripBack(X, T, k) {
    px.outlined(() => {
      px.poly([[X + 20, T + 13], [X + 32, T + 10], [X + 50, T + 10], [X + 50, T + 62], [X + 20, T + 62]], k.b);
      px.rect(X + 30, T + 12, 14, 2, k.l);
      px.poly([[X + 20, T + 40], [X + 50, T + 36], [X + 50, T + 62], [X + 20, T + 62]], k.d);
    });
  }

  // thumb across the front, fingertips coming round the far edge
  function gripFront(X, T, k) {
    for (let j = 0; j < 4; j++) {
      const y = T + 15 + j * 8;
      px.outlined(() => {
        px.ellipse(X - 27, y + 3, 5, 3, k.b);
        px.rect(X - 30, y, 5, 2, k.l);
        px.rect(X - 30, y + 5, 6, 2, k.d);
        px.rect(X - 26, y + 2, 3, 3, k.n);
      });
    }
    px.outlined(() => {
      px.poly([[X + 21, T + 19], [X + 34, T + 17], [X + 50, T + 17], [X + 50, T + 40], [X + 40, T + 36], [X + 32, T + 30], [X + 21, T + 28]], k.b);
      px.ellipse(X + 21, T + 23, 5, 4, k.b);
      px.poly([[X + 21, T + 26], [X + 33, T + 28], [X + 41, T + 34], [X + 50, T + 37], [X + 50, T + 40], [X + 40, T + 36], [X + 32, T + 30], [X + 21, T + 28]], k.d);
      px.line(X + 23, T + 21, X + 42, T + 19, k.l, 2);
      px.rect(X + 18, T + 21, 4, 4, k.n);
    });
    px.outlined(() => {
      px.rect(X + 45, T + 8, 20, 60, k.s);
      px.rect(X + 45, T + 41, 20, 27, k.sd);
      px.rect(X + 45, T + 8, 2, 60, k.sd);
    });
  }

  // a hand with its first finger hooked under the tab
  function hook(fx, fy, k) {
    if (fx > 112) return;
    fx = rd(fx); fy = rd(fy);
    px.outlined(() => {
      px.poly([[fx + 24, fy - 3], [fx + 62, fy - 3], [fx + 62, fy + 25], [fx + 38, fy + 26], [fx + 26, fy + 25]], k.b);
      px.poly([[fx + 28, fy + 21], [fx + 62, fy + 19], [fx + 62, fy + 25], [fx + 38, fy + 26], [fx + 28, fy + 25]], k.d);
      px.ellipse(fx + 3, fy, 3, 3, k.b);
      px.rect(fx + 3, fy - 3, 24, 7, k.b);
      px.rect(fx + 3, fy - 3, 28, 2, k.l);
      px.rect(fx + 3, fy + 2, 22, 2, k.d);
      for (let j = 0; j < 3; j++) {
        const y = fy + 5 + j * 7;
        px.ellipse(fx + 22, y + 3, 3, 3, k.b);
        px.rect(fx + 22, y, 10, 6, k.b);
        px.rect(fx + 22, y, 8, 2, k.l);
        px.rect(fx + 22, y + 4, 8, 2, k.d);
      }
    });
    // thumb folded over the curled fingers
    px.outlined(() => {
      px.poly([[fx + 25, fy + 7], [fx + 42, fy + 5], [fx + 42, fy + 14], [fx + 25, fy + 13]], k.b);
      px.ellipse(fx + 25, fy + 10, 3, 3, k.b);
      px.line(fx + 26, fy + 8, fx + 38, fy + 7, k.l, 1);
      px.rect(fx + 26, fy + 12, 14, 1, k.d);
      px.rect(fx + 23, fy + 9, 3, 2, k.n);
    });
    px.outlined(() => {
      px.rect(fx + 41, fy - 6, 26, 36, k.s);
      px.rect(fx + 41, fy - 6, 2, 36, k.sd);
      px.rect(fx + 43, fy + 24, 24, 6, k.sd);
    });
  }

  // ---------------------------------------------------------------- scenes

  if (scene === 0) {
    back(48, 26);
    const X = 61 + rd(Math.sin(s * TAU * 0.6) * (1 - px.ease(0.3, 0.45)));
    const T = 39, S = T + 12;
    const g = 0.8 + 0.2 * px.ease(0, 0.3);
    // shake marks
    [[29, -1, 4], [24, -1, 3], [94, 1, 4], [99, 1, 3]].forEach(m => {
      px.line(m[0], 52 - m[2], m[0] + m[1] * 2, 52, MARK, 1);
      px.line(m[0] + m[1] * 2, 52, m[0], 52 + m[2], MARK, 1);
    });
    can(X, T, S, 1, 0, 0, () => stream(X, S, s * 9, 1));
    tab(X, T, 1);
    spray(X, T, g, 16, 40);
    erupt(X, T, g, 18, 9, 0.5 + 0.5 * px.ease(0.1, 0.7));
  }

  if (scene === 1) {
    back(36, 32);
    const X = 53, T = 14, S = T + 19;
    can(X, T, S, 0, 0, 0, () => {
      specks(X, S, 24);
      // gas from the space at the top goes down into the drink and fades
      for (let i = 0; i < 24; i++) {
        const c = i % 12, e = speckAt(i);
        const x0 = X - 17 + c * 3, y0 = T + 13 + 3 * Math.floor(i / 12) + (c % 2);
        const st = 0.08 + 0.3 * fr(i * 0.618);
        const k = px.ease(st, st + 0.28);
        const x = rd(x0 + (X + e[0] - x0) * k), y = rd(y0 + (S + e[1] - y0) * k);
        if (y < S - 1) px.rect(x, y, 2, 2, F1);
        else px.set(x, y, k < 0.92 ? F3 : DIM);
      }
      // the squeeze: pressing down on the drink
      if (t > 0.16) {
        const y = T + 12 + (Math.sin(s * 2.2) > 0 ? 1 : 0);
        [-14, -5, 5, 14].forEach(o => {
          px.rect(X + o - 1, y, 3, 2, L1);
          px.rect(X + o - 2, y + 2, 5, 1, L1);
          px.rect(X + o - 1, y + 3, 3, 1, L1);
          px.set(X + o, y + 4, L1);
        });
      }
    });
    tab(X, T, 0);
    // a ring that follows some of the gas down
    const go = px.ease(0.14, 0.55);
    const rx = X + 9, ry = T + 16 + rd(18 * go);
    px.outlined(() => {
      for (let a = 0; a < 40; a++) {
        px.set(rx + rd(5 * Math.cos(a / 40 * TAU)), ry + rd(5 * Math.sin(a / 40 * TAU)), F1);
      }
      px.line(rx + 6, ry, 86, 37, F1, 1);
    });
    [[-2, -1], [1, -2], [2, 1], [-1, 2], [0, 0]].forEach(o => {
      px.set(rx + o[0], ry + o[1], go < 0.4 ? F1 : F3);
    });
    px.label("gas", 94, 37);
  }

  if (scene === 2) {
    back(36, 32);
    const env = px.ease(0, 0.05) * (1 - px.ease(0.55, 0.68));
    const w = s * TAU * 0.5;
    const X = 53, T = 14 + rd(3 * Math.sin(w) * env), S = T + 19;
    const slosh = 3 * Math.sin(w + 1) * env;
    // up and down
    px.rect(10, 20, 3, 9, MARK);
    px.poly([[6, 20], [11, 14], [16, 20]], MARK);
    px.rect(10, 38, 3, 9, MARK);
    px.poly([[6, 47], [16, 47], [11, 53]], MARK);
    const front = 48 * px.ease(0.02, 0.62);
    gripBack(X, T, SKA);
    can(X, T, S, 0, slosh, Math.min(4, rd(front / 4)), () => {
      specks(X, S, 0);
      if (front > 1) field(X, S, front, 1.2 * env);
    });
    tab(X, T, 0);
    gripFront(X, T, SKA);
  }

  if (scene === 3) {
    back(36, 32);
    const X = 53, T = 14, S = T + 19;
    can(X, T, S, 0, 0, 4, () => { specks(X, S, 0); field(X, S, 48, 0); });
    tab(X, T, 0);

    // a magnifying glass held over the can's wall
    const CX = 73, CY = 31, R = 25;
    px.outlined(() => {
      px.line(92, 50, 110, 68, C3, 7);
      px.line(93, 49, 110, 66, DIM, 2);
    });
    px.outlined(() => {
      px.ellipse(CX, CY, 28, 28, M3);
      px.ellipse(CX - 1, CY - 1, 27, 27, L1);
    });
    px.ellipse(CX, CY, 26, 26, K);

    const spots = [
      { y: 17, r: rd(1 + 3 * px.ease(0.25, 0.8)), a0: -0.1, a1: 0.5 },
      { y: 32, r: rd(2 + 4 * px.ease(0.12, 0.82)), a0: 0, a1: 1.1 },
      { y: 47, r: rd(1 + 3 * px.ease(0.32, 0.83)), a0: -0.4, a1: 0.5 }
    ];
    spots.forEach(p => { p.x = 86 - p.r; });
    const edge = y => {
      let e = 84 + 0.8 * Math.sin(y * 0.7) + 0.5 * Math.sin(y * 1.9);
      spots.forEach(p => {
        const d = Math.abs(y - p.y);
        if (d < 4) e += Math.sqrt(16 - d * d) * 0.7;
      });
      return rd(e);
    };
    const half = y => Math.floor(Math.sqrt(Math.max(0, (R + 0.4) * (R + 0.4) - (y - CY) * (y - CY))));
    for (let y = CY - R; y <= CY + R; y++) {
      px.rect(CX - half(y), y, half(y) * 2 + 1, 1, C1);
    }
    px.ellipse(66, 32, 13, 17, "#522619");
    for (let y = CY - R; y <= CY + R; y++) {
      const right = CX + half(y), e = edge(y);
      for (let x = e - 1; x <= right; x++) {
        px.set(x, y, x < e ? K : x >= 94 ? R2 : x >= 92 ? R1 : x >= 90 ? L1 : x < e + 2 ? M3 : M2);
      }
    }
    // gas in the cola drifting in to each rough spot
    spots.forEach((b, n) => {
      for (let i = 0; i < 9; i++) {
        const p = fr(i / 9 + n * 0.3 + s * 0.13);
        const a = b.a0 + (b.a1 - b.a0) * fr(i * 0.618 + n * 0.2);
        const far = b.r + 2 + (n === 1 ? 20 : 11) * (1 - p);
        const x = rd(b.x - Math.cos(a) * far), y = rd(b.y + Math.sin(a) * far);
        if (Math.hypot(x - CX, y - CY) > 22 || x >= edge(y) - 2) continue;
        px.set(x, y, p < 0.25 ? DIM : F3);
        if (p > 0.55) px.set(x, y, F2);
      }
    });
    // whole, round bubbles clinging in the pits
    spots.forEach(p => {
      const x = p.x, y = p.y, r = p.r;
      px.outlined(() => {
        disc(x, y, r, F2);
        if (r > 1) disc(x, y, r - 1, "#b87a4c");
        if (r > 3) disc(x, y, r - 2, "#94593a");
      });
      if (r > 4) {
        px.rect(x - 3, y - 3, 3, 1, F1);
        px.rect(x - 3, y - 2, 2, 1, F1);
        px.set(x - 4, y, F1);
      } else if (r > 1) {
        px.set(x - 1, y - 1, F1);
        if (r > 2) { px.set(x, y - 1, F1); px.set(x - 1, y, F1); }
      } else {
        px.set(x, y, F1);
      }
    });
    const big = spots[1];
    const vx = 66 - big.x, vy = 22 - big.y, vd = Math.hypot(vx, vy);
    px.line(66, 22, rd(big.x + vx / vd * (big.r + 2)), rd(big.y + vy / vd * (big.r + 2)), F1, 1);
    px.label("gas", 62, 17);
  }

  if (scene === 4) {
    back(36, 32);
    const X = 53;
    const T = 14 + rd(16 * px.ease(0.16, 0.4));
    const open = px.ease(0.05, 0.14);
    const pose = t < 0.06 ? 1 : t < 0.27 ? 2 : 1;
    const swell = px.ease(0.13, 0.45);
    const S = T + 19 - rd(7 * px.ease(0.13, 0.34));
    const g = px.ease(0.15, 0.55);
    const after = Math.max(0, s - 0.95);
    const rise = s * 1.2 + 10 * after * after / (after + 0.6);
    can(X, T, S, open, 0, rd(4 * px.ease(0.15, 0.35)), () => stream(X, S, rise, swell));
    hook(X + GRIP[pose][0] + 64 * px.ease(0.24, 0.38), T + GRIP[pose][1], SKA);
    tab(X, T, pose);
    spray(X, T, g, 23, 40);
    erupt(X, T, g, 25, 10, px.ease(0.35, 0.82));
  }

  if (scene === 5) {
    back(36, 32);
    const X = 53, T = 14, S = T + 19;
    const open = px.ease(0.56, 0.64);
    const pose = t < 0.53 ? 0 : t < 0.58 ? 1 : t < 0.7 ? 2 : 1;
    const g = px.ease(0.64, 0.8);
    can(X, T, S, open, 0, rd(3 * g), () => {
      specks(X, S, 0);
      const tm = Math.max(0, s - 0.3);
      // tiny ones, slow
      for (let i = 0; i < 14; i++) {
        const d = 6 + fr(i * 0.7549 + 0.37) * 46;
        const y = d - 3.4 * tm;
        if (y > 2) bub(X - 15 + fr(i * 0.618 + 0.13) * 30, S + y, i % 3 ? 0.6 : 1);
      }
      // the biggest rise first and pop at the surface
      const ph = [0, 5, 2, 7, 3];
      for (let c = 0; c < 5; c++) {
        for (let j = 0; j < 4; j++) {
          const r = (c + j) % 3 === 0 ? 2 : 3;
          const x = X - 14 + c * 7;
          const d = 6 + ph[c] + j * 8.5;
          const hit = (d - r + 1) / 8;
          if (tm < hit) {
            bub(x, S + d - 8 * tm, r);
          } else {
            const k = (tm - hit) / 0.8;
            if (k < 0.4) {
              px.rect(x - 2, S - 1, 5, 1, F3);
              px.rect(x - 1, S - 2, 3, 1, F2);
            } else if (k < 1) {
              px.set(x - 3, S - 2, F1);
              px.set(x - 1, S - 4, F1);
              px.set(x + 1, S - 4, F1);
              px.set(x + 3, S - 2, F1);
            }
          }
        }
      }
      // after opening: only a few small risers
      if (g > 0.2) {
        for (let i = 0; i < 8; i++) {
          const y = 27 * (1 - fr(i * 0.618 + s * 0.12));
          if (y > 4) bub(X - 14 + ((i * 11) % 29), S + y, i % 2 ? 1 : 0.6);
        }
      }
    });
    const wait = 14 * (1 - px.ease(0.42, 0.5)) + 64 * px.ease(0.68, 0.83);
    hook(X + GRIP[pose][0] + wait, T + GRIP[pose][1], SKB);
    tab(X, T, pose);
    // only a little fizz, low inside the open mouth
    if (g > 0.1) {
      const m = X - 8;
      for (let i = 0; i < 5; i++) {
        const y = T + 2 + (i % 2) - (Math.sin(s * 2 + i * 1.8) > 0.3 ? 1 : 0);
        px.rect(m - 5 + i * 2, y, 2, 2, F3);
        px.set(m - 5 + i * 2, y, F1);
      }
      px.outlined(() => {
        for (let i = 0; i < 4; i++) {
          const p = fr(i / 4 + s * 0.35);
          if (p > g || p < 0.12 || p > 0.9) continue;
          const dir = [-1, 0.6, -0.4, 1][i];
          const x = rd(m + dir * 7 * p), y = rd(T - 1 - 7 * 4 * p * (1 - p) * (i % 2 ? 1 : 0.8));
          px.rect(x, y, 2, 2, i % 2 ? F1 : F2);
        }
      }, C1);
    }
  }
}
