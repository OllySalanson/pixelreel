// "Why does rain smell so good?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does rain smell so good?', title = 'RAIN SMELL';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Rain smells lovely because rain lifts earthy smells from dry soil into the air. That smell is called petrichor.',
  'Tiny bacteria in the soil make geosmin, an earthy scent. In dry weather, plants leave oils on stones and soil too.',
  'Rain hitting dry ground splashes tiny droplets into the air. Those droplets carry bacteria scent and plant oils.',
  'Damp air helps the scent reach your nose more easily. It spreads like steam from a kettle in a kitchen.',
  'Your nose detects geosmin in tiny amounts, almost nothing at all. So even a faint whiff of soil smells strong to you.',
  'So the smell is strongest after long dry spells. Rich soil and forest paths give more than concrete does.',
  'Next time rain hits dry ground, pause and breathe in. You\'re smelling soil and plants lifted by the rain.'
];
export const seconds = [7.3, 7.6, 7.5, 6.2, 7.8, 6.6, 6.5];

export function draw(scene, t, px) {
  const K = "#1a1a24", W = "#ffffff", R = Math.round, PI = Math.PI, S = px.seconds || 0;
  const E = (a, b) => px.ease(a, b), lerp = (a, b, q) => a + (b - a) * q, clamp = v => Math.max(0, Math.min(1, v));
  const SKIN = { a: ["#b8784e", "#dd9f6e", "#f3c294", "#8a4a34", "#e88a68"], b: ["#5e3524", "#86503a", "#a86c4a", "#3c1f18", "#a0564a"] };
  const HAIR = { a: ["#3a2018", "#5c3626", "#85553c"], b: ["#241f30", "#383046", "#5a5070"] };
  const TEAL = ["#226a62", "#349488", "#5cb8a8"], BLUE = ["#2f4a80", "#4268aa", "#6c96d8"], COAT = ["#c08a20", "#f0bc3c", "#ffdc78"];
  const SOIL = ["#4a2e1e", "#6b4228", "#8a5a38", "#b0805a"], EARTH = ["#6f37a8", "#a468dc", "#dcb8f8"], OIL = ["#b8700c", "#f0a51e", "#ffe08a"];
  const LEAF = ["#2a6b45", "#439358", "#79c06a", "#b4e08c"], STONE = ["#5c677a", "#8793a6", "#b3bfce", "#dbe3ec"], WATER = ["#2f74b8", "#5aa6e0", "#a9d8f4", "#e6f6ff"];
  const STORM = "#47677f", RAIN = "#a9d4ec", NO = "#e0443f";

  // ---------- shapes ----------
  const at = (T, v) => { for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return lerp(x, y, (v - a) / (b - a)); } return T[T.length - 1][1]; };
  const el = (x, y, rx, ry, c) => px.ellipse(x, y, rx, ry, c);
  const noise = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };

  // a face from the side, looking left: the line of its front, and of the back of its head, row by row
  const FRONT = [[0, -2], [1, -6], [2, -8.5], [4, -11], [7, -13], [12, -14.4], [15.5, -14.8], [18, -13.6], [19.5, -13.6], [21, -14.8], [23, -16.8], [25, -18.8], [26.4, -19.2], [27.6, -18.2], [28.6, -15.6], [29.4, -14.4], [30.6, -15], [31.8, -15.8], [32.8, -14.6], [33.6, -14.2], [34.6, -15], [35.8, -14], [36.8, -13], [38.4, -13.6], [40, -12.8], [41.4, -10.4], [42.6, -6]];
  const BACK = [[0, 6], [1, 9.5], [2, 12], [4, 15], [7, 17.6], [12, 19.4], [18, 19.4], [24, 17.8], [29, 15], [33, 12], [36, 9], [39, 3], [42.6, -5]];
  const LINE = [[7, -13], [8.5, -12], [10, -8.5], [12, -4.5], [14, -1], [17, 1], [21, 1.6], [24, 2.4], [26, 9.5], [30, 10], [34, 11]];
  /** (x, y) is the top of the head over its middle; `o` how open the eye is, `b` how full the chest. */
  function face(x, y, s, who, top, o = 0, b = 0) {
    const k = SKIN[who], h = HAIR[who], n = v => R(v * s), X = v => R(x + v * s), Y = v => R(y + v * s), rows = R(42.6 * s);
    const lift = R(b * 1.4 * s);
    px.outlined(() => {
      // shoulders and chest
      const q = b * 1.6;
      px.poly([[x - (15 + q) * s, y + 70 * s], [x - (14 + q) * s, y + 57 * s], [x - (9 + q) * s, y + 50 * s - lift], [x - 3 * s, y + 47 * s - lift], [x + 11 * s, y + 46 * s - lift], [x + 20 * s, y + 51 * s - lift], [x + 24 * s, y + 59 * s], [x + 25 * s, y + 70 * s]], top[1]);
      px.rect(X(-5), Y(36), n(16), n(13), k[0]);
      if (who === "b") el(x + 9 * s, y + 13 * s, 19 * s, 18 * s, h[1]);
      for (let r = 0; r <= rows; r++) { const v = r / s, a = R(x + at(FRONT, v) * s), z = R(x + at(BACK, v) * s); px.rect(a, R(y) + r, Math.max(1, z - a), 1, k[1]); }
    });
    // the light on the chest, and its shade behind
    px.poly([[x + 12 * s, y + 48 * s - lift], [x + 20 * s, y + 52 * s - lift], [x + 24 * s, y + 60 * s], [x + 25 * s, y + 70 * s], [x + 11 * s, y + 70 * s]], top[0]);
    px.poly([[x - 12 * s, y + 54 * s - lift], [x - 8 * s, y + 50.6 * s - lift], [x - 6 * s, y + 51 * s - lift], [x - 11 * s, y + 58 * s]], top[2]);
    px.rect(X(-5), Y(43), n(16), n(5) - lift, k[0]); px.rect(X(-4), Y(44), n(6), n(3) - lift, k[1]);
    px.poly([[x - 6 * s, y + 48 * s - lift], [x + 11 * s, y + 46.4 * s - lift], [x + 12 * s, y + 49 * s - lift], [x - 6 * s, y + 51 * s - lift]], top[2]);
    for (let r = 0; r <= rows; r++) {
      const v = r / s, a = R(x + at(FRONT, v) * s), z = R(x + at(BACK, v) * s), yy = R(y) + r;
      if (v > 9 && v < 39) px.rect(a + 1, yy, Math.max(1, n(2.4)), 1, k[2]);                                            // light along the front
      if (v > 26) { const w = R(lerp(3, 9, clamp((v - 26) / 14)) * s); px.rect(Math.max(a, z - w), yy, Math.min(w, z - a), 1, k[0]); }   // the jaw turns away
    }
    // hair: a cap over the top and the back, darker underneath, with light on its crown
    if (who === "a") {
      for (let r = 0; r <= R(33 * s); r++) {
        const v = r / s, z = R(x + at(BACK, v) * s) + 1, a = v < 7 ? R(x + at(FRONT, v) * s) : R(x + at(LINE, v) * s + (noise(r + 3) > 0.6 ? 1 : 0));
        if (z <= a) continue;
        px.rect(a, R(y) + r, z - a, 1, h[1]);
        const d = R(z - (3 + v * 0.16) * s); if (d > a) px.rect(d, R(y) + r, z - d, 1, h[0]);
      }
      for (const [u, v, w] of [[-8, 4, 9], [-10, 6, 6], [2, 3, 7], [4, 6, 6], [-3, 7.6, 5]]) px.rect(X(u), Y(v), n(w), 1, h[2]);
      for (const [u, v] of [[8, 12], [11, 16], [8, 20], [12, 9]]) px.line(X(u), Y(v), X(u + 2), Y(v + 4), h[0], 1);
    } else {
      for (let r = 0; r <= R(30 * s); r++) { const v = r / s, a = v < 7 ? R(x + at(FRONT, v) * s) - 1 : R(x + at(LINE, v) * s) - 1, z = R(x + 27 * s * Math.sqrt(Math.max(0, 1 - ((v - 13) / 18) ** 2)) + 1); if (z > a) px.rect(a, R(y) + r, z - a, 1, h[1]); }
      for (let i = 0; i < 26; i++) { const A = noise(i) * 2 * PI, q = Math.sqrt(noise(i + 50)), u = 9 + 16 * q * Math.cos(A), v = 13 + 15 * q * Math.sin(A); if (u > at(LINE, clamp(v / 34) * 34) + 2 && v < 28) { px.rect(X(u), Y(v), 2, 1, u + v > 26 ? h[0] : h[2]); px.set(X(u) - 1, Y(v) + 1, u + v > 26 ? h[0] : h[2]); } }
    }
    // ear
    el(x + 5.4 * s, y + 24.6 * s, 3.2 * s, 4.4 * s, k[0]); el(x + 5 * s, y + 24.2 * s, 2.5 * s, 3.6 * s, k[1]); px.line(X(5), Y(22), X(6.4), Y(24.6), k[3], 1); px.set(X(5), Y(26), k[3]);
    // cheek, brow, eye, nostril, mouth
    el(x - 6.4 * s, y + 28.4 * s, 3.2 * s, 1.8 * s, k[4]);
    const by = 15 - o * 1.6; px.line(X(-12.6), Y(by + 0.6), X(-10), Y(by - 0.6), h[0], Math.max(1, n(1.2))); px.line(X(-10), Y(by - 0.6), X(-6), Y(by + 0.4), h[0], Math.max(1, n(1.2)));
    if (o > 0.4) { px.rect(X(-12), Y(18.4), n(5), n(4), W); px.rect(X(-12), Y(18.6), n(2.6), n(3.8), K); px.set(X(-12) + 1, Y(18.6) + 1, W); px.rect(X(-12.4), Y(17.6), n(6), 1, K); }
    else { px.rect(X(-11.4), Y(21), n(4.4), 1, K); px.set(X(-7), Y(20.4), K); px.set(X(-6), Y(19.8), K); px.set(X(-12), Y(20.2), K); px.rect(X(-10.8), Y(19), n(3.6), 1, k[0]); }
    px.rect(X(-15.6), Y(27.4), Math.max(1, n(1.8)), Math.max(1, n(1.1)), k[3]); px.line(X(-13.6), Y(25), X(-13), Y(27), k[0], 1);
    px.line(X(-14), Y(33.2), X(-10), Y(33.4), k[3], 1); px.line(X(-10), Y(33.4), X(-7.6), Y(31.6), k[3], 1);
  }

  // ---------- smell, rain, ground ----------
  /** A ribbon of scent going up from (x, y), h cells high, broader as it climbs. */
  function ribbon(x, y, h, c, wide = 3, ph = 0) {
    for (let v = 0; v < h; v++) { const u = R(x + (1.2 + v * 0.07) * Math.sin(v * 0.3 - S * 2.6 + ph)), w = v > h - 3 ? 1 : wide; px.rect(u, R(y - v), w, 1, c[1]); px.set(u + (w > 1 ? w - 1 : 0), R(y - v), c[0]); if (w > 2) px.set(u, R(y - v), c[2]); }
  }
  /** One drifting along a curve from a to b by way of m, in long wisps, up to `g` of the way. It stops short of where it is going. */
  function drift(a, m, b, c, g, ph = 0, wide = 2) {
    const L = 60;
    for (let i = 0; i < L * g; i++) {
      const q = i / L, z = (((i - S * 13 + ph) % 20) + 20) % 20; if (z > 14) continue;
      const u = (1 - q) * (1 - q) * a[0] + 2 * q * (1 - q) * m[0] + q * q * b[0], v = (1 - q) * (1 - q) * a[1] + 2 * q * (1 - q) * m[1] + q * q * b[1] + 1.6 * Math.sin(i * 0.34 - S * 3 + ph), thick = z < 2 || z > 12 ? 1 : wide;
      px.rect(R(u), R(v), 2, thick + 1, c[0]); px.rect(R(u), R(v), 2, thick, c[1]); if (thick > 1) px.set(R(u), R(v), c[2]);
    }
  }
  function rain(x0, x1, y0, y1, n, c = RAIN, far) {
    for (let i = 0; i < n; i++) { const span = y1 - y0 + 8, v = y0 - 6 + ((i * 17.3 + S * (52 + (i % 3) * 8)) % span), u = x0 + ((i * 29.7) % (x1 - x0)); for (let q = 0; q < (i % 3 ? 5 : 4); q++) { const yy = R(v + q); if (yy >= y0 && yy < y1) px.set(R(u - q * 0.25), yy, i % 3 || !far ? c : far); }
      if (v + 6 > y1 && u > x0 + 2 && u < x1 - 2) { px.set(R(u) - 2, y1 - 2, c); px.set(R(u) + 1, y1 - 2, c); px.set(R(u) - 1, y1 - 1, W); } }
  }
  function cloud(x, y, w, c = ["#7f93a8", "#a9b9c9", "#d3dee8"]) {
    const P = [[-0.42, 1, 0.17, 4], [-0.2, -1.5, 0.2, 6], [0.06, -3, 0.2, 7], [0.28, -0.5, 0.18, 5.5], [0.44, 1.5, 0.13, 3.5]];
    px.outlined(() => { for (const [u, v, a, b] of P) el(x + u * w, y + v, a * w, b, c[1]); px.rect(R(x - w * 0.46), R(y + 1), R(w * 0.94), 4, c[1]); });
    for (const [u, v, a, b] of P) el(x + u * w - 1, y + v - 1.4, a * w - 2.4, b - 2.2, c[2]);
    px.rect(R(x - w * 0.44), R(y + 3), R(w * 0.9), 2, c[0]); for (const [u] of P) el(x + u * w + 2, y + 2.4, 3, 1.2, c[0]);
  }
  /** Earth from row y down, wet or dry, with stones and crumbs in it. */
  function earth(y, x0 = 0, x1 = 107, wet = 1) {
    px.rect(x0, y, x1 - x0, 61 - y, SOIL[wet > 0.5 ? 1 : 2]); px.rect(x0, y, x1 - x0, 1, SOIL[wet > 0.5 ? 2 : 3]);
    for (let i = 0; i < 46; i++) { const u = x0 + ((i * 37 + 5) % Math.max(4, x1 - x0 - 4)), v = y + 2 + ((i * 7 + (i >> 2) * 3) % Math.max(3, 58 - y)); if (v > 59) continue; if (i % 9 === 4 && v < 57) { px.rect(u, v, 4, 2, STONE[1]); px.rect(u, v, 2, 1, STONE[2]); px.rect(u + 1, v + 2, 3, 1, SOIL[0]); } else px.rect(u, v, 1 + (i % 3), 1, i % 2 ? SOIL[wet > 0.5 ? 0 : 1] : SOIL[wet > 0.5 ? 2 : 3]); }
  }
  function tuft(x, y, k = 1) { for (const [a, l, c] of [[-3, 5, 0], [-1, 8, 1], [1, 7, 2], [3, 5, 1]]) px.line(x + a * 0.4, y, R(x + a * k), R(y - l * k), LEAF[c], 1); }
  /** A leaf from its stalk at (x, y), l long, pointing along a. */
  function leaf(x, y, a, l, w) {
    const C = Math.cos(a), Z = Math.sin(a), P = (u, v) => [x + u * C - v * Z, y + u * Z + v * C];
    const side = s => [P(0, 0), P(l * 0.25, s * w * 0.8), P(l * 0.5, s * w), P(l * 0.78, s * w * 0.62), P(l, 0)];
    px.outlined(() => px.poly([...side(-1), ...side(1).reverse()], LEAF[1]));
    px.poly(side(C > 0 ? -1 : 1), LEAF[2]); const [ex, ey] = P(l * 0.92, 0); px.line(R(x), R(y), R(ex), R(ey), LEAF[3], 1);
    for (const u of [0.28, 0.5, 0.7]) for (const s of [-1, 1]) { const [p, q] = P(l * u, 0), [m, n] = P(l * (u + 0.14), s * w * 0.62); px.line(R(p), R(q), R(m), R(n), s < 0 === C > 0 ? LEAF[3] : LEAF[0], 1); }
  }
  function stone(x, y, rx, ry) { px.outlined(() => { el(x, y, rx, ry, STONE[1]); }); el(x - rx * 0.12, y - ry * 0.16, rx * 0.82, ry * 0.72, STONE[2]); el(x - rx * 0.34, y - ry * 0.42, rx * 0.36, ry * 0.26, STONE[3]); px.rect(R(x - rx * 0.6), R(y + ry * 0.62), R(rx * 1.2), 1, STONE[0]); for (const [u, v] of [[0.4, 0.1], [0.1, 0.4], [-0.5, 0.2], [0.6, -0.2]]) px.rect(R(x + u * rx), R(y + v * ry), 2, 1, STONE[0]); }
  /** A drop of water, or of oil, its point up. */
  function drop(x, y, r, c = WATER) { px.outlined(() => { el(x, y, r, r, c[1]); px.poly([[x - r * 0.86, y - r * 0.4], [x - r * 0.3, y - r * 1.5], [x, y - r * 2.3], [x + r * 0.3, y - r * 1.5], [x + r * 0.86, y - r * 0.4]], c[1]); }); if (r > 3) { px.poly([[x + r * 0.2, y + r * 0.86], [x + r * 0.9, y + r * 0.2], [x + r * 0.7, y - r * 0.5], [x + r * 0.5, y + r * 0.3]], c[0]); el(x - r * 0.42, y - r * 0.1, r * 0.22, r * 0.46, c[3]); px.set(R(x - r * 0.2), R(y - r * 0.9), c[3]); } else px.set(R(x) - 1, R(y) - 1, c[2]); }
  function cross(x, y, k) { px.outlined(() => { px.line(x - 3 * k, y - 3 * k, x + 3 * k, y + 3 * k, NO, 2); px.line(x + 3 * k, y - 3 * k, x - 3 * k, y + 3 * k, NO, 2); }); }

  if (scene === 0) {
    // rain comes down on dry ground, the smell of it goes up, and somebody breathes it in
    px.rect(0, 0, 107, 61, STORM); px.rect(0, 36, 107, 12, "#5b7f96"); px.poly([[0, 47], [0, 40], [14, 37], [30, 41], [46, 38], [66, 43], [66, 47]], "#3f6470");
    const wet = E(0.12, 0.4), g = E(0.2, 0.55); earth(47, 0, 107, 0); for (const [u, a] of [[9, 5], [25, -4], [42, 5], [57, -4]]) { px.line(u, 48, u + a, 53, SOIL[0], 1); px.line(u + a, 53, u + 1, 60, SOIL[0], 1); }
    for (let i = 0; i < 14; i++) if (wet > i / 14) el(4 + ((i * 23) % 62), 48, 4.4 * Math.min(1, wet * 14 - i), 1.4, SOIL[1]);
    rain(2, 60, 30, 47, 20, RAIN, "#7fb2d0"); for (const [i, u] of [9, 25, 41].entries()) ribbon(u, 47, R((13 + (i % 2) * 2) * g), EARTH, 3, i * 2);
    cloud(31, 25, 60); if (g > 0.6) drift([46, 46], [60, 44], [68, 38], EARTH, E(0.42, 0.62), 0, 2);
    face(88, 18, 0.8, "a", TEAL, 0, 0.5 + 0.5 * Math.sin(S * 1.6)); if (t > 0.4) px.label("petrichor", 30, 56); return;
  }
  if (scene === 1) {
    // close in on the soil, where tiny living things make one smell; and leaves drip the other on a stone
    const g = E(0.06, 0.7); px.rect(0, 0, 53, 61, "#bfe0ee"); earth(9, 0, 53, 1); for (const u of [5, 17, 34, 47]) tuft(u, 9, 0.8);
    px.outlined(() => { px.line(39, 41, 50, 53, "#a8703e", 5); }); px.line(39, 40, 49, 51, "#d0a068", 1);
    px.outlined(() => el(25, 27, 21, 19, STONE[1])); el(24.4, 26.4, 20, 18, STONE[3]); el(25, 27, 18, 16.4, "#38211a");
    for (let i = 0; i < 26; i++) { const A = noise(i + 9) * 2 * PI, q = Math.sqrt(noise(i + 77)) * 0.92; px.rect(R(25 + 16 * q * Math.cos(A)), R(27 + 14.6 * q * Math.sin(A)), 2, 1, i % 3 ? "#543226" : "#74492f"); }
    for (const [i, [u, v, a]] of [[16, 21, 0.5], [31, 18, -0.4], [35, 30, 1.1], [15, 34, -0.3], [26, 37, 0.25]].entries()) {
      const A = a + 0.14 * Math.sin(S * 2 + i), C = Math.cos(A), Z = Math.sin(A), l = 4.2; px.outlined(() => px.line(R(u - l * C), R(v - l * Z), R(u + l * C), R(v + l * Z), "#5cab72", 4)); px.line(R(u - l * C), R(v - l * Z - 1), R(u + l * C), R(v + l * Z - 1), "#c4f0c8", 1); px.set(R(u - 1), R(v), "#2f7a4a"); px.set(R(u + 2 * C), R(v + 2 * Z), "#2f7a4a");
      if (g > (i + 1) / 8) for (let n = 0; n < 3; n++) { const q = (S * 0.4 + n / 3 + i * 0.21) % 1, y = v - 5 - q * 8; if (((u - 25) / 17) ** 2 + ((y - 27) / 15) ** 2 < 1) { px.rect(R(u + 1 + 2 * Math.sin(q * 7 + i)), R(y), 2, 2, EARTH[q > 0.6 ? 2 : 1]); } }
    }
    px.line(14, 15, 19, 12, "#ffffff", 1);
    px.rect(53, 0, 54, 61, "#cfeaf4"); px.outlined(() => el(101, 6, 7, 6, "#ffd23f")); el(99.6, 5, 3.4, 3, "#ffee9e"); earth(50, 53, 107, 0); stone(82, 44, 19, 7);
    px.outlined(() => px.line(53, 5, 84, 9, "#7a5230", 2)); leaf(58, 7, 1.15, 21, 5.4); leaf(70, 8, 0.95, 21, 5.6); leaf(83, 9, 0.62, 19, 5);
    const tips = [[66, 27], [82, 26], [98, 21]]; for (const [i, [u, v]] of tips.entries()) { const q = (S * 0.42 + i * 0.34) % 1, f = q < 0.4 ? 0 : (q - 0.4) / 0.6, land = i ? 38 : 40, x = i === 2 ? u - 2 : u + 2; if (g > 0.08) drop(x, v + 2 + (land - v - 4) * f * f, q < 0.4 ? 1 + q * 2 : 1.9, OIL); }
    const m = 13 * g; if (m > 1) { el(83, 39.4, m, 1.9, OIL[1]); px.rect(R(83 - m * 0.6), 38, R(m * 0.7), 1, OIL[2]); }
    px.rect(53, 0, 1, 61, K); if (t > 0.15) px.label("bacteria", 21, 55); if (t > 0.3) px.label("plant oil", 82, 56); return;
  }
  if (scene === 2) {
    // one drop as big as a house: it lands, bubbles rise in it and burst, and tiny drops carry both smells up
    px.rect(0, 0, 107, 61, "#c9e2ee"); px.rect(0, 26, 107, 20, "#dbeef5"); for (let i = 0; i < 16; i++) { const u = (i * 31) % 107, v = (i * 19 + S * 40) % 48; px.rect(R(u), R(v), 1, 6, "#b3d3e4"); }
    const f = E(0.04, 0.34), s = E(0.34, 0.44), b = E(0.46, 0.62), cx = 53, y = 45, rx = 11 + 27 * s, ry = 13 - 2 * s, wob = s >= 1 ? 0.5 * Math.sin(S * 5) : 0;
    const grains = () => { for (let i = 0; i < 13; i++) { const u = 4 + i * 8, v = 48 + [1, 7, 3, 9, 0, 6, 2, 8, 4, 0, 7, 2, 9][i], c = i % 2 ? EARTH : OIL; px.rect(u, v, 3, 3, c[1]); px.rect(u, v, 2, 1, c[2]); px.rect(u + 1, v + 3, 2, 1, SOIL[0]); } };
    if (s <= 0) { earth(y, 0, 107, 0); grains(); const v = lerp(2, 34, f * f); drop(cx, v, 11); for (const u of [-7, 0, 7]) px.rect(cx + u, R(v) - 34 - Math.abs(u), 1, 6, WATER[1]); el(cx, 46, 3 + 8 * f, 0.9, SOIL[1]); }
    else {
      const pop = Math.sin(clamp(E(0.34, 0.54)) * PI);
      px.outlined(() => { el(cx, y + 1, rx, ry + wob, WATER[1]); if (pop > 0.12) for (const [u, v] of [[-1.02, 15], [-0.62, 21], [0.62, 21], [1.02, 15]]) px.poly([[cx + u * rx - 4, y - 2], [cx + u * rx * 1.14 - 1, y - v * pop], [cx + u * rx * 1.14 + 1, y - v * pop], [cx + u * rx + 4, y - 2]], WATER[1]); });
      el(cx - 1, y - 1, rx - 3, ry - 2.4, WATER[2]); el(cx, y + 3, rx - 3, ry - 3, WATER[1]); el(cx - rx * 0.4, y - ry * 0.52, rx * 0.22, 1, WATER[3]);
      if (pop > 0.12) for (const u of [-0.62, 0.62]) px.line(R(cx + u * rx * 1.1), R(y - 17 * pop), R(cx + u * rx), y - 4, WATER[2], 1);
      earth(y + 1, 0, 107, 1); grains();
      if (b > 0) {
        for (let i = 0; i < 8; i++) { const q = (S * 0.4 + i * 0.29) % 1, u = cx - 27 + i * 7.7, lim = ry * Math.sqrt(Math.max(0, 1 - ((u - cx) / rx) ** 2)), v = y - 1 - (lim - 3) * q, c = i % 2 ? EARTH : OIL; px.outlined(() => el(u, v, 2 + q, 2 + q, WATER[3]), WATER[0]); px.rect(R(u) - 1, R(v), 2, 2, c[1]); }
        for (let i = 0; i < 9; i++) { const q = (S * 0.3 + i * 0.41) % 1, z = q * b, side = (i % 9) - 4, u = cx + side * (6 + 5.4 * z) + (i % 2), v = y - ry - 1 - 23 * z * (1 - 0.15 * Math.abs(side) / 4), c = i % 2 ? EARTH : OIL; if (z < 0.06 || v < 15) continue; px.outlined(() => el(u, v, 2.6, 2.6, WATER[2])); px.rect(R(u) - 1, R(v) - 1, 3, 3, c[1]); px.set(R(u) - 1, R(v) - 1, c[2]); }
      }
    }
    if (b > 0.3) px.label("tiny drops fly up", cx, 6); return;
  }
  if (scene === 3) {
    // damp air carries it to a nose, as steam from a kettle gets all round a kitchen
    px.rect(0, 0, 53, 61, "#7e9fb2"); px.rect(0, 32, 53, 19, "#97b6c6"); earth(51, 0, 53, 1); rain(0, 53, 0, 51, 13, "#c3e2f2"); tuft(3, 51, 0.8);
    const g = E(0.06, 0.5); for (const [i, u] of [4, 11].entries()) ribbon(u, 50, R((7 + i * 3) * E(0.02, 0.25)), EARTH, 2, i); if (g > 0.3) drift([11, 47], [10, 34], [17, 33], EARTH, E(0.2, 0.46), 0, 2);
    for (let i = 0; i < 11; i++) { const u = 3 + ((i * 13 + S * 2) % 20), v = 14 + ((i * 11) % 32) + Math.sin(S * 1.5 + i); px.rect(R(u), R(v), 1, 2, WATER[3]); }
    face(35, 13, 0.74, "a", TEAL, 0, 0.5 + 0.5 * Math.sin(S * 1.6));
    px.rect(53, 0, 54, 61, "#f2e2c4"); for (let v = 4; v < 50; v += 9) px.rect(53, v, 54, 1, "#e4cfa8"); for (let u = 58; u < 107; u += 11) px.rect(u, 0, 1, 50, "#e4cfa8"); px.rect(53, 50, 54, 11, "#c08848"); px.rect(53, 50, 54, 1, "#e2b476"); px.rect(53, 53, 54, 1, "#8a5a30");
    // the kettle
    const C = ["#9c2e34", "#d4483f", "#f59a80"]; px.outlined(() => { px.line(60, 26, 61, 17, "#3a3f52", 3); px.line(61, 17, 71, 17, "#3a3f52", 3); px.line(71, 17, 72, 26, "#3a3f52", 3); px.poly([[73, 38], [81, 27], [85, 28], [77, 44]], C[1]); el(66, 39, 11, 11, C[1]); px.rect(56, 44, 21, 6, C[1]); });
    px.poly([[70, 30], [75, 34], [77, 40], [77, 49], [71, 49], [73, 40]], C[0]); el(61, 36, 2, 4.4, C[2]); px.rect(56, 47, 21, 3, "#3a3f52"); px.outlined(() => el(66, 28, 6, 2, C[0])); px.outlined(() => px.rect(65, 23, 3, 3, "#3a3f52")); px.line(75, 38, 82, 29, C[2], 1); px.rect(61, 16, 9, 1, "#6a7088");
    const w = E(0.14, 0.5); for (let i = 0; i < 10; i++) { const q = (S * 0.2 + i / 10) % 1; if (q >= w) continue; const u = 84 + 4 * Math.sin(q * 5) + 3 * q, v = 25 - 21 * q; el(u, v, 2 + 4 * q, 1.7 + 2.8 * q, "#cfd8e0"); el(u - 0.8, v - 0.8, 1.4 + 3.2 * q, 1.1 + 2.1 * q, W); }
    face(100, 21, 0.58, "a", TEAL, 0, 0.5 + 0.5 * Math.sin(S * 1.6)); px.rect(53, 0, 1, 61, K); px.label("damp air", 18, 7); if (t > 0.4) px.label("like steam", 73, 9); return;
  }
  if (scene === 4) {
    // a roomful of air with three specks in it, and a nose finds them: the eye opens and the meter goes to the top
    px.rect(0, 0, 107, 61, "#dcf0f8"); const g = E(0.08, 0.46), p = E(0.44, 0.62), wake = p > 0.3 ? 1 : 0; for (let i = 0; i < 60; i++) px.rect(R((i * 47 + S * 3) % 66), R(((i * 31) % 44) + 2 * Math.sin(S + i)), 1, 1, "#aacbdc");
    for (const [i, [u, v]] of [[9, 9], [30, 27], [38, 8]].entries()) { const q = clamp(g * 1.35 - i * 0.12), x = lerp(u, 53, q), y = lerp(v, 38, q * q) + 1.6 * Math.sin(S * 2 + i) * (1 - q); if (q >= 1) continue; px.outlined(() => el(x, y, 2, 2, EARTH[1])); px.set(R(x) - 1, R(y) - 1, EARTH[2]); if (q < 0.7) for (let a = 0; a < 16; a++) if ((a + Math.floor(S * 3)) % 4) px.set(R(x + 6.4 * Math.cos(a * PI / 8)), R(y + 6.4 * Math.sin(a * PI / 8)), EARTH[0]); }
    face(84, 2, 1.36, "a", TEAL, wake, 0.3); if (p > 0.3) for (let n = 0; n < 3; n++) { const r = 7 + n * 8 - ((S * 7) % 8); if (r < 1.5) continue; for (let a = 2.95; a < 3.95; a += 0.5 / r) { px.set(R(56 + r * Math.cos(a)), R(36 + r * Math.sin(a)), EARTH[1]); px.set(R(55 + r * Math.cos(a)), R(36 + r * Math.sin(a)), EARTH[n === 2 ? 2 : 1]); } }
    px.outlined(() => px.rect(4, 50, 52, 8, "#fff9ea")); for (let i = 0; i < 10; i++) { px.rect(6 + i * 5, 52, 4, 4, "#e6d8f0"); if (i < 1 || p > i / 10) { px.rect(6 + i * 5, 52, 4, 4, EARTH[1]); px.rect(6 + i * 5, 52, 3, 1, EARTH[2]); } }
    if (g < 0.9) px.label("a few specks", 27, 44); else px.label("smells strong!", 29, 44); return;
  }
  if (scene === 5) {
    // weeks of sun, then the rain: a path in the woods gives it all back, and concrete hardly any
    const r = E(0.36, 0.44), g = E(0.48, 0.8), wet = r > 0 ? 1 : 0, sky = wet ? "#8fa9ba" : "#a9daee"; px.rect(0, 0, 107, 61, sky);
    const tree = (x, y, h, w) => { px.outlined(() => { px.rect(x - 1, y - 8, 3, 10, "#6b4228"); for (let k = 0; k < 3; k++) px.poly([[x - w * (1 - k * 0.22), y - 6 - k * h * 0.26], [x, y - h * 0.55 - k * h * 0.225], [x + w * (1 - k * 0.22), y - 6 - k * h * 0.26]], LEAF[1]); }); for (let k = 0; k < 3; k++) { const W0 = w * (1 - k * 0.22), Y = y - 6 - k * h * 0.26; px.poly([[x + W0 * 0.2, Y], [x + 1, y - h * 0.5 - k * h * 0.225], [x + W0, Y]], LEAF[0]); px.line(R(x - W0 * 0.7), R(Y - 1.4), R(x - W0 * 0.2), R(Y - h * 0.18), LEAF[2], 1); } };
    px.poly([[0, 48], [0, 34], [20, 30], [53, 36], [53, 48]], wet ? "#5f8a78" : "#8cc79a"); tree(6, 48, 36, 9); tree(46, 48, 38, 9); tree(21, 47, 26, 7); earth(48, 0, 53, wet); for (const [u, c] of [[3, 0], [12, 1], [20, 0], [29, 1], [37, 0], [46, 1]]) { px.rect(u, 48, 4, 1, c ? "#d98a3a" : "#c2622c"); px.set(u + 1, 47, c ? "#f0b05a" : "#d98a3a"); } tuft(33, 48, 0.9); tuft(15, 48, 0.8);
    px.rect(53, 0, 54, 61, sky); px.outlined(() => px.rect(80, 12, 28, 37, "#b9c3d0")); px.rect(80, 12, 4, 37, "#d8e0e8"); for (let i = 0; i < 9; i++) { const u = 87 + (i % 3) * 7, v = 16 + Math.floor(i / 3) * 10; px.outlined(() => px.rect(u, v, 4, 6, "#35507a")); px.rect(u, v, 2, 2, "#8bb8e8"); }
    px.outlined(() => { px.rect(64, 20, 2, 28, "#4a5568"); px.rect(64, 19, 8, 2, "#4a5568"); px.rect(70, 21, 4, 2, "#ffe08a"); }); px.rect(53, 48, 54, 13, wet ? "#8b95a3" : "#aab3bf"); px.rect(53, 48, 54, 1, "#d3dae2"); for (const u of [62, 79, 96]) { px.rect(u, 49, 1, 12, "#69748a"); px.rect(u + 1, 49, 1, 12, "#c3ccd6"); }
    if (!wet) {
      for (let a = 0; a < 8; a++) { const A = a * PI / 4 + S * 0.2; px.line(R(25 + 9 * Math.cos(A)), R(11 + 8 * Math.sin(A)), R(25 + 12 * Math.cos(A)), R(11 + 10.6 * Math.sin(A)), "#f0842f", 1); } px.outlined(() => el(25, 11, 7, 7, "#ffc93e")); el(23.4, 9.4, 3.4, 3.4, "#fff0a8");
      drop(73, 11, 4); if (t > 0.08) cross(73, 9, 1.8);
      const n = 1 + Math.floor(E(0.02, 0.32) * 29.9), D = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"];
      px.rect(53, 0, 1, 61, K); px.outlined(() => { px.rect(43, 4, 21, 19, W); px.rect(43, 4, 21, 5, "#d4483f"); }); px.rect(43, 4, 21, 1, "#f07864"); for (const u of [47, 59]) px.outlined(() => px.rect(u, 2, 1, 3, STONE[2])); for (const [i, ch] of [...String(n).padStart(2, "0")].entries()) if (i || ch !== "0") for (let q = 0; q < 15; q++) if (D[ch][q] === "1") px.rect(47 + i * 8 + (q % 3) * 2, 11 + Math.floor(q / 3) * 2, 2, 2, K);
    } else { rain(0, 53, 12, 48, 16, "#cfe6f2"); rain(54, 107, 12, 48, 16, "#cfe6f2"); cloud(15, 5, 48); cloud(46, 4, 40); cloud(80, 5, 56); }
    if (g > 0) { for (const [i, u] of [4, 12, 21, 30, 39, 47].entries()) ribbon(u, 47, R((25 + (i % 3) * 4) * g), EARTH, 3, i * 1.7); ribbon(74, 47, R(7 * g), EARTH, 2, 0); }
    px.rect(53, wet ? 0 : 24, 1, 61, K); px.label("rich soil", 26, 55); px.label("concrete", 80, 55); return;
  }
  // stop, face up, and breathe in: soil from the ground, oil from the leaves
  px.rect(0, 0, 107, 61, "#8fb0c0"); px.rect(0, 30, 107, 22, "#a8c5d1"); px.poly([[0, 51], [0, 42], [18, 38], [44, 43], [70, 40], [107, 44], [107, 51]], "#6f9a88"); rain(0, 107, 0, 51, 24, "#d3e9f4"); earth(51, 0, 107, 1);
  const g = E(0.08, 0.4), b = 0.5 + 0.5 * Math.sin(S * 1.8 - 1); px.outlined(() => px.line(10, 51, 12, 24, "#2a6b45", 2)); leaf(12, 40, -2.75, 12, 4); leaf(11, 44, -0.4, 17, 4.6); leaf(12, 32, -2.5, 13, 4.4); leaf(12, 31, -0.7, 19, 5); leaf(12, 25, -1.7, 15, 4.4);
  stone(37, 51, 10, 4.6); el(36, 47.8, 6, 1.4, OIL[1]); px.rect(32, 47, 5, 1, OIL[2]); el(55, 56, 9, 1.8, WATER[1]); px.rect(50, 55, 6, 1, WATER[3]);
  if (g > 0.3) { drift([36, 45], [38, 26], [54, 29], OIL, E(0.2, 0.44), 0, 2); drift([50, 50], [42, 38], [55, 35], EARTH, E(0.3, 0.54), 7, 2); }
  face(80, 1 - b, 1.12, "b", COAT, 0, b); if (t > 0.3) px.label("breathe in", 29, 7);
}
