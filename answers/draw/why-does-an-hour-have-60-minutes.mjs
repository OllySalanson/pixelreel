// "Why does an hour have 60 minutes?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does an hour have 60 minutes?', title = 'WHY SIXTY?';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'An hour has sixty minutes because Babylonians counted in sixties long ago. We kept their counting, and swapping it never caught on.',
  'Sixty divides neatly by two, three, four and five. So the hour splits into equal parts without awkward leftovers.',
  'Like cutting a cake for many people, where each slice stays fair. Babylonians loved numbers that shared out so cleanly.',
  'They split a full circle into three hundred and sixty degrees. That was handy for measuring stars in the sky.',
  'Later astronomers used that same sixty counting for time. So minutes and seconds picked up those Babylonian parts.',
  'Once clocks spread everywhere, that old hour came with them. Changing now would confuse half hours and simple quarters.',
  'So a thirty minute timer is just half that neat hour of sixty parts. It still fits our day perfectly today.'
];
export const seconds = [8.7, 7, 7.3, 5.9, 7, 7.2, 6.7];

export function draw(scene, t, px) {
  const K = "#1a1a24", W = "#ffffff", R = Math.round, PI = Math.PI, S = px.seconds || 0;
  const E = (a, b) => px.ease(a, b), lerp = (a, b, q) => a + (b - a) * q, clamp = v => Math.max(0, Math.min(1, v));
  const SKIN = { a: ["#b8784e", "#dd9f6e", "#f3c294", "#8a4a34", "#e88a68"], b: ["#5e3524", "#86503a", "#a86c4a", "#3c1f18", "#a0564a"], c: ["#94603a", "#bf8656", "#dda878", "#6a3a26", "#c86a4c"], d: ["#d08e6c", "#f0b894", "#ffd9bc", "#a0604a", "#ec8a78"] };
  const HAIR = { a: ["#3a2018", "#5c3626", "#85553c"], b: ["#241f30", "#383046", "#5a5070"], c: ["#17131d", "#2c2433", "#51455f"], g: ["#8a8f9c", "#b9bfca", "#e2e6ec"] };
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
    if (who === "a" || who === "c") {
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

  function cloud(x, y, w, c = ["#7f93a8", "#a9b9c9", "#d3dee8"]) {
    const P = [[-0.42, 1, 0.17, 4], [-0.2, -1.5, 0.2, 6], [0.06, -3, 0.2, 7], [0.28, -0.5, 0.18, 5.5], [0.44, 1.5, 0.13, 3.5]];
    px.outlined(() => { for (const [u, v, a, b] of P) el(x + u * w, y + v, a * w, b, c[1]); px.rect(R(x - w * 0.46), R(y + 1), R(w * 0.94), 4, c[1]); });
    for (const [u, v, a, b] of P) el(x + u * w - 1, y + v - 1.4, a * w - 2.4, b - 2.2, c[2]);
    px.rect(R(x - w * 0.44), R(y + 3), R(w * 0.9), 2, c[0]); for (const [u] of P) el(x + u * w + 2, y + 2.4, 3, 1.2, c[0]);
  }
  // ---------- the hour of sixty ----------
  const FACE = ["#e2d6bc", "#fbf4e2", "#ffffff"], RIM = ["#3b4560", "#5d6c8c", "#93a4c2"], RED = ["#8e2630", "#cf3f42", "#f07a6c"], GOLD = ["#b8740e", "#f3ae28", "#ffdf80"], CLAY = ["#7f4f2e", "#b67c4c", "#d6a06c", "#eec391"], GREEN = "#2a9162";
  const GLYPH = { 0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111", 4: "101101111001001", 5: "111100111001111", 6: "111100111101111", 7: "111001001001001", 8: "111101111101111", 9: "111101111001111" };
  const wide = (s, k) => String(s).length * 4 * k - k;
  /** Figures in blocks, k cells to a dot, about x, from y down. */
  function num(s, x, y, k, c) { let u = R(x - wide(s, k) / 2); for (const ch of String(s)) { for (let i = 0; i < 15; i++) if (GLYPH[ch][i] === "1") px.rect(u + (i % 3) * k, R(y) + Math.floor(i / 3) * k, k, k, c); u += 4 * k; } }
  /** A round thing with the light on it from the upper left. */
  function ball(x, y, rx, ry, c) { px.outlined(() => el(x, y, rx, ry, c[0])); el(x - 0.7, y - 0.7, rx - 1, ry - 1, c[1]); el(x - rx * 0.22, y - ry * 0.26, rx * 0.62, ry * 0.58, c[2]); }
  const hand = (x, y, q, l, c, w) => px.line(R(x), R(y), R(x + l * Math.sin(q * 2 * PI)), R(y - l * Math.cos(q * 2 * PI)), c, w);
  /** A clock, r cells across its half, with its sixty marks, `n` of them lit in `lit`; `at` is where its two hands are, in turns. */
  function clock(x, y, r, n = 0, at = null, lit = RED[1], rim = RIM) {
    px.outlined(() => el(x, y, r, r, rim[1])); el(x + 0.6, y + 0.6, r - 0.6, r - 0.6, rim[0]); el(x - 0.6, y - 0.6, r - 1, r - 1, rim[2]); el(x, y, r - 1.4, r - 1.4, rim[1]);
    el(x, y, r - 2.6, r - 2.6, FACE[0]); el(x + 0.7, y + 0.9, r - 3.2, r - 3.2, FACE[1]);
    for (let i = 0; i < 60; i++) { const a = (i * PI) / 30 - PI / 2, five = i % 5 === 0, q = r - 4.4; for (let z = 0; z < (five ? 3 : 1.8); z++) px.set(R(x + (q - z) * Math.cos(a)), R(y + (q - z) * Math.sin(a)), i < n ? lit : five ? "#7f8798" : "#b9bdc6"); }
    if (at) { hand(x, y, at[0], r * 0.42, K, 2); hand(x, y, at[1], r * 0.66, K, 1); el(x, y, 1.4, 1.4, RED[1]); }
  }
  /** What a Babylonian has that nobody else here does: a long beard in curls, and a gold band round his hair. Over face(x, y, s, "c"). */
  function scribe(x, y, s) {
    const X = v => R(x + v * s), Y = v => R(y + v * s), B = ["#17131d", "#2c2433", "#51455f"];
    px.outlined(() => px.poly([[x + 7 * s, y + 25 * s], [x + 1 * s, y + 30 * s], [x - 8 * s, y + 31.4 * s], [x - 14.4 * s, y + 31 * s], [x - 15 * s, y + 36 * s], [x - 15 * s, y + 53 * s], [x - 2 * s, y + 55 * s], [x + 6 * s, y + 44 * s], [x + 9 * s, y + 33 * s]], B[1]));
    for (let v = 38; v < 53; v += 3.4) for (let u = -13; u < 4 - (v - 38) * 0.35; u += 3.4) { px.set(X(u), Y(v), B[2]); px.set(X(u) + 1, Y(v), B[2]); px.set(X(u) + 1, Y(v) + 1, B[0]); }
    px.rect(X(-13.6), Y(34), Math.max(2, R(5 * s)), 1, "#c0564a");
    px.poly([[x - 14 * s, y + 8 * s], [x + 18.4 * s, y + 9.6 * s], [x + 19 * s, y + 13 * s], [x - 14.6 * s, y + 11.6 * s]], GOLD[1]); px.line(X(-13.6), Y(8.2), X(18), Y(9.8), GOLD[2], 1); px.line(X(-14), Y(11.6), X(19), Y(13), GOLD[0], 1); el(x - 9 * s, y + 10 * s, 1.4, 1.4, RED[1]);
  }
  /** Somebody from the front: head about (x, y), k its size; `m` how they are: "wait", "glad", "lost". */
  function head(x, y, k, skin, hair, coat, m, o = {}) {
    const X = v => R(x + v * k), Y = v => R(y + v * k), n = v => Math.max(1, R(v * k)), lx = o.lx ?? 0, ly = o.ly ?? 0;
    px.outlined(() => { px.poly([[x - 13 * k, y + 30 * k], [x - 12 * k, y + 17 * k], [x - 5 * k, y + 12.4 * k], [x + 5 * k, y + 12.4 * k], [x + 12 * k, y + 17 * k], [x + 13 * k, y + 30 * k]], coat[1]); px.rect(X(-3), Y(8), n(6), n(6), skin[0]);
      if (o.long) { el(x, y, 11.4 * k, 12.4 * k, hair[0]); px.rect(X(-11), Y(0), n(22), n(11), hair[0]); } if (o.puff) el(x, y - 4 * k, 12.6 * k, 10.6 * k, hair[1]); el(x, y, 9 * k, 10.4 * k, skin[1]); });
    px.poly([[x + 5 * k, y + 13 * k], [x + 12 * k, y + 17 * k], [x + 13 * k, y + 30 * k], [x + 6 * k, y + 30 * k]], coat[0]); px.rect(X(-9), Y(16.6), n(6), 1, coat[2]);
    px.rect(X(-3), Y(9.6), n(6), n(2.4), skin[0]); el(x + 1.4 * k, y + 0.6 * k, 7.6 * k, 9.4 * k, skin[0]); el(x - 0.6 * k, y - 0.2 * k, 7.8 * k, 9.4 * k, skin[1]); el(x - 3 * k, y - 1.6 * k, 3.4 * k, 4 * k, skin[2]); el(x, y + 1.4 * k, 6.4 * k, 6 * k, skin[1]);
    // hair over the brow
    if (o.puff) { el(x, y - 9 * k, 10 * k, 4.6 * k, hair[1]); for (const [u, v] of [[-8, -9], [-3, -12], [3, -11], [8, -8], [-10, -4], [10, -4], [0, -8.6]]) px.rect(X(u), Y(v), 2, 1, u + v > -4 ? hair[0] : hair[2]); }
    else { px.poly([[x - 9.6 * k, y - 1 * k], [x - 9.4 * k, y - 8 * k], [x - 4 * k, y - 12 * k], [x + 4 * k, y - 12 * k], [x + 9.6 * k, y - 7 * k], [x + 9.8 * k, y - 1 * k], [x + 6.4 * k, y - 6 * k], [x - 2 * k, y - 7 * k], [x - 7 * k, y - 5 * k]], hair[1]); px.line(X(-6), Y(-9.4), X(1), Y(-10.6), hair[2], 1); }
    if (o.long) { px.rect(X(-10.4), Y(-3), n(2.6), n(13), hair[1]); px.rect(X(8), Y(-3), n(2.6), n(13), hair[0]); }
    el(x - 5.4 * k, y + 4.4 * k, 1.8 * k, 1.1 * k, "#e88a68"); el(x + 5.4 * k, y + 4.4 * k, 1.8 * k, 1.1 * k, "#d9775c");
    const lost = m === "lost", glad = m === "glad";
    for (const d of [-1, 1]) {
      if (glad) { px.line(X(d * 3.8) - 1, Y(1), X(d * 3.8), Y(1) - 1, K, 1); px.set(X(d * 3.8) + 1, Y(1), K); }
      else { px.rect(X(d * 3.8) - 1, Y(-1), 3, n(3.4), W); px.rect(X(d * 3.8) + lx, Y(-1) + 1 + ly, Math.max(1, n(1.7)), Math.max(2, n(2)), K); }
      px.line(X(d * 6), Y(lost ? (d < 0 ? -2.8 : -4.6) : -3.8), X(d * 2.4), Y(lost ? (d < 0 ? -4 : -5.4) : -4.2), hair[0], 1);
    }
    px.line(X(0), Y(2), X(-0.6), Y(3.6), skin[3], 1);
    if (glad) { px.poly([[x - 4 * k, y + 5 * k], [x + 4 * k, y + 5 * k], [x + 2.4 * k, y + 8 * k], [x - 2.4 * k, y + 8 * k]], "#7c2630"); px.rect(X(-3), Y(5), n(6), 1, W); }
    else if (lost) { px.line(X(-3), Y(7), X(-0.6), Y(6), K, 1); px.line(X(-0.6), Y(6), X(1.4), Y(7), K, 1); px.set(X(2.6), Y(6), K); }
    else px.rect(X(-2.4), Y(6.2), n(5), 1, skin[3]);
  }
  /** A hand from the right with something to write with in it, whose tip is at (x, y). */
  function writing(x, y, skin, sleeve) {
    const ex = 70, ey = 66, a = Math.atan2(ey - y, ex - x - 14), nx = -Math.sin(a), ny = Math.cos(a), at2 = (q, w) => [lerp(x + 14, ex, q) + nx * w, lerp(y - 2, ey, q) + ny * w];
    px.outlined(() => { px.poly([at2(0, -3.6), at2(0.5, -4.6), at2(0.5, 4.6), at2(0, 3.6)], skin[1]); px.poly([at2(0.34, -6.4), at2(1, -11), at2(1, 11), at2(0.34, 6.4)], sleeve[1]); });
    px.poly([at2(0.4, 2.6), at2(1, 4), at2(1, 11), at2(0.4, 6.2)], sleeve[0]); px.poly([at2(0.36, -6), at2(0.44, -6.4), at2(0.44, 6), at2(0.36, 6)], sleeve[2]);
    px.outlined(() => px.poly([[x, y], [x + 1.6, y - 3], [x + 11, y - 12], [x + 13.4, y - 10], [x + 3.4, y - 0.6]], "#d8b45c")); px.line(R(x + 2), R(y - 3), R(x + 11), R(y - 12), "#f6dd92", 1);
    px.outlined(() => { el(x + 13, y - 3.6, 5.4, 5, skin[1]); el(x + 8, y - 5, 3.4, 2.2, skin[1]); }); el(x + 13, y - 1.6, 4.6, 2.8, skin[0]); el(x + 12, y - 5.4, 3.4, 2, skin[2]);
    for (const v of [-3.4, -1, 1]) { px.outlined(() => px.poly([[x + 7.4, y + v - 1], [x + 13, y + v - 1.4], [x + 13, y + v + 0.8], [x + 7.6, y + v + 0.8]], skin[1])); px.rect(R(x + 8), R(y + v - 1), 4, 1, skin[2]); }
  }

  if (scene === 0) {
    // a scribe presses a mark for every ten, and at sixty they are one big mark; then the same sixty is on a clock on somebody's wall
    const n = clamp(t / 0.44) * 6.2, tens = Math.min(5, Math.floor(n)), all = n >= 6, w = E(0.52, 0.64), cut = R(107 - 55 * w);
    px.rect(0, 0, 107, 61, "#c9793c"); for (let i = 0; i < 9; i++) px.rect(0, 6 + i * 6, 107, 1, i % 2 ? "#d08646" : "#c17036"); el(20, 30, 40, 26, "#dc9850"); px.rect(0, 54, 107, 7, "#7a4526"); px.rect(0, 54, 107, 1, "#a8663a"); px.rect(0, 0, 107, 16, "#5f2f22"); px.rect(0, 16, 107, 1, "#8c4a30");
    face(84, 19, 0.86, "c", ["#8a5a2a", "#d9b878", "#f4deaa"], 0.9); scribe(84, 19, 0.86);
    px.outlined(() => px.poly([[4, 24], [8, 20], [42, 19], [47, 23], [47, 53], [43, 57], [8, 57], [3, 53]], CLAY[1])); px.poly([[6, 23], [9, 21], [42, 20], [44, 22], [44, 51], [40, 54], [8, 54], [5, 51]], CLAY[2]); px.poly([[6, 23], [9, 21], [42, 20], [43, 21], [9, 23], [7, 26], [7, 48], [5, 50]], CLAY[3]); for (const [u, v] of [[12, 53], [38, 27], [41, 47], [9, 41]]) px.rect(u, v, 2, 1, CLAY[1]);
    const ten = (x, y) => { px.poly([[x + 5, y - 4], [x + 6, y + 5], [x - 4, y + 1]], CLAY[3]); px.poly([[x + 4, y - 5], [x + 2, y], [x + 4, y + 5], [x - 5, y]], CLAY[0]); px.poly([[x + 3, y - 4], [x + 1, y], [x - 4, y]], "#5c3620"); }, P = i => [13 + (i % 3) * 12, 28 + Math.floor(i / 3) * 12];
    if (all) { px.poly([[13, 23], [39, 23], [28, 31], [27, 45], [25, 45], [24, 31]], CLAY[3]); px.poly([[12, 22], [38, 22], [27, 30], [26, 44], [24, 44], [23, 30]], CLAY[0]); px.poly([[14, 23], [25, 23], [25, 42], [23, 30]], "#5c3620"); } else for (let i = 0; i < tens; i++) ten(...P(i));
    if (tens || all) num(all ? 60 : tens * 10, 25, 46, 2, all ? RED[0] : "#6b3f22");
    if (w < 1 && t < 0.6) { const q = n - Math.floor(n), [u, v] = all ? [27, 40] : P(tens), up = all ? 6 : 7 * Math.abs(2 * q - 1); writing(u + 1 + (all ? 8 : 0), v - 1 - up * 0.8, SKIN.c, ["#8a5a2a", "#d9b878", "#f4deaa"]); }
    if (w > 0) { px.rect(cut, 17, 107 - cut, 44, "#5f86a8"); for (let u = cut + 4; u < 107; u += 9) px.rect(u, 17, 1, 44, "#557b9d"); px.rect(cut, 17, 2, 44, K); const m = Math.floor(60 * E(0.64, 0.88)); clock(cut + 28, 39, 20, m, null); num(m, cut + 28.5, 34, 2, RED[1]); }
    return;
  }
  if (scene === 1) {
    // four alarm clocks on a shelf, cut into two, three, four and five: every piece is a whole number of minutes, on the card under it
    px.rect(0, 0, 107, 61, "#7fb9c9"); for (let u = 6; u < 107; u += 14) for (let v = 5; v < 40; v += 12) { px.set(u, v, "#a6d4de"); px.set(u + 7, v + 6, "#a6d4de"); } px.rect(0, 40, 107, 3, "#e0a868"); px.rect(0, 43, 107, 2, "#b87a40"); px.rect(0, 45, 107, 1, K); px.rect(0, 46, 107, 15, "#5a8ea2");
    const C = [["#e8574e", "#ffc845"], ["#4a86d8", "#ffc845", "#3fae74"], ["#f08a3c", "#3f9c92", "#ffc845", "#9a62c8"], ["#e8574e", "#4a86d8", "#ffc845", "#3fae74", "#9a62c8"]];
    for (let k = 0; k < 4; k++) {
      const x = 13.4 + k * 26.6, y = 27, p = k + 2, g = E(0.05 + k * 0.17, 0.19 + k * 0.17), rung = g >= 1 && t < 0.27 + k * 0.17 ? Math.round(Math.sin(S * 40)) : 0;
      px.outlined(() => { px.line(R(x - 6), 37, R(x - 8), 39, RIM[1], 2); px.line(R(x + 6), 37, R(x + 8), 39, RIM[1], 2); el(x - 6 + rung, y - 11.4, 3.4, 2.6, GOLD[1]); el(x + 6 + rung, y - 11.4, 3.4, 2.6, GOLD[1]); }); px.rect(R(x - 7) + rung, R(y - 13), 2, 1, GOLD[2]); px.rect(R(x + 5) + rung, R(y - 13), 2, 1, GOLD[2]);
      px.outlined(() => el(x, y, 11.4, 11.4, RIM[1])); el(x - 0.5, y - 0.5, 10.6, 10.6, RIM[2]); el(x, y, 10, 10, FACE[1]);
      for (let v = -10; v <= 10; v++) for (let u = -10; u <= 10; u++) { const q = ((Math.atan2(u, -v) / (2 * PI)) + 1) % 1, d = u * u + v * v; if (d < 92 && q < g) px.set(R(x + u), y + v, C[k][Math.min(p - 1, Math.floor(q * p))]); }
      for (let i = 0; i < p; i++) if (i / p <= g && g > 0) { const a = (i * 2 * PI) / p - PI / 2; px.line(R(x), y, R(x + 9.4 * Math.cos(a)), R(y + 9.4 * Math.sin(a)), W, 1); }
      num(p, x, 3, 2, K); if (g >= 1) { px.outlined(() => px.rect(R(x - 9), 44, 18, 13, FACE[1])); px.rect(R(x - 9), 56, 18, 1, FACE[0]); num(60 / p, x, 46, 2, GREEN); }
    } return;
  }
  if (scene === 2) {
    // one cake, five of them waiting, and every slice as big as the next
    px.rect(0, 0, 107, 61, "#f2c26a"); for (let u = -4; u < 107; u += 12) px.poly([[u, 0], [u + 6, 0], [u + 6, 40], [u, 40]], "#f5cc80"); const n = 5 * E(0.3, 0.82), cx = 53, cy = 45;
    const WHO = [[SKIN.b, HAIR.b, TEAL, { puff: 1 }], [SKIN.a, HAIR.a, COAT, { long: 1 }], [SKIN.c, HAIR.b, ["#8e2630", "#cf3f42", "#f07a6c"], {}], [SKIN.b, HAIR.b, BLUE, { long: 1 }], [SKIN.d, HAIR.g, ["#4d7a3a", "#74a856", "#a4cf80"], {}]];
    for (let i = 0; i < 5; i++) { const has = n >= [2, 0, 4, 1, 3][i] + 0.9; head(11 + i * 21.2, 13 + (has ? -Math.abs(Math.round(1.4 * Math.sin(S * 7 + i))) : 0), 0.86, WHO[i][0], WHO[i][1], WHO[i][2], has ? "glad" : "wait", { ...WHO[i][3], lx: Math.sign(cx - 11 - i * 21.2), ly: 1 }); }
    px.rect(0, 32, 107, 29, "#f7f1e6"); px.rect(0, 31, 107, 1, K); px.rect(0, 32, 107, 1, W); for (let u = 3; u < 107; u += 10) px.rect(u, 58, 5, 3, "#e8d9c4");
    // a slice from the front: its point towards us
    const slice = (x, y) => { px.outlined(() => px.poly([[x - 7, y - 5], [x + 7, y - 5], [x + 7, y - 1], [x, y + 7], [x - 7, y - 1]], "#e2a75c")); px.poly([[x - 7, y - 5], [x + 7, y - 5], [x, y + 2]], "#f58fae"); px.poly([[x - 6, y - 5], [x + 2, y - 5], [x - 2, y - 2]], "#ffbccd"); px.line(R(x - 7), R(y - 1), R(x), R(y + 5), "#fff1da", 1); px.line(R(x), R(y + 5), R(x + 7), R(y - 1), "#f3dcb8", 1); el(x, y - 4.4, 1.6, 1.4, RED[1]); px.set(R(x) - 1, R(y - 5), "#ffb0a8"); };
    for (let i = 0; i < 5; i++) { const x = 11 + i * 21.2; px.outlined(() => el(x, 40, 9.4, 4.4, "#cfd8e4")); el(x - 0.4, 39.6, 8.4, 3.4, W); }
    const left = 5 - Math.floor(n + 0.02), rx = 17, ry = 8, hi = 7, A = i => PI / 2 + ((i + 0.5) * 2 * PI) / 5;
    // the cake itself, a wedge fewer for each that has gone
    px.outlined(() => el(cx, cy + 6.4, 22, 8, "#b7c3d2")); el(cx, cy + 5.8, 20.6, 6.8, "#dfe6ef");
    const on = i => i >= 5 - left, P = (a, q = 1, z = 0) => [cx + rx * q * Math.cos(a), cy + ry * q * Math.sin(a) + z];
    if (left > 0) {
      for (let i = 0; i < 5; i++) if (on(i)) { const a = A(i) - PI / 5, b = A(i) + PI / 5, arc = Array.from({ length: 9 }, (_, q) => a + ((b - a) * q) / 8); px.outlined(() => px.poly([[cx, cy], ...arc.map(q => P(q)), ...arc.toReversed().map(q => P(q, 1, hi)), [cx, cy + hi]], "#e2a75c")); }
      for (let i = 0; i < 5; i++) if (on(i)) { const a = A(i) - PI / 5, b = A(i) + PI / 5, arc = Array.from({ length: 9 }, (_, q) => a + ((b - a) * q) / 8); px.poly([[cx, cy], ...arc.map(q => P(q)), ...arc.toReversed().map(q => P(q, 1, hi)), [cx, cy + hi]], "#e2a75c"); for (const q of arc) { const [u, v] = P(q); px.rect(R(u) - 1, R(v) + 3, 2, 1, "#fff1da"); } }
      for (let i = 0; i < 5; i++) if (on(i)) { const a = A(i) - PI / 5, b = A(i) + PI / 5, arc = Array.from({ length: 9 }, (_, q) => a + ((b - a) * q) / 8); px.poly([[cx, cy], ...arc.map(q => P(q))], "#f58fae"); for (const q of arc) { const [u, v] = P(q); if (Math.sin(q) > -0.1) px.rect(R(u) - 1, R(v), 2, q > PI / 2 ? 2 : 3, "#f58fae"); } }
      const g = 5 * E(0.05, 0.26); for (let i = 0; i < 5; i++) { if (!on(i) && !on((i + 4) % 5)) continue; if (i < g) { const [u, v] = P(A(i) - PI / 5); px.line(cx, cy, R(u), R(v), "#a83f62", 1); if (Math.sin(A(i) - PI / 5) > 0) px.rect(R(u), R(v), 1, hi, "#a86f34"); } if (on(i)) { const [u, v] = P(A(i), 0.62); el(u, v - 0.6, 1.8, 1.5, RED[1]); px.set(R(u) - 1, R(v) - 1, "#ffb0a8"); } }
    }
    for (let i = 0; i < 5; i++) { const f = clamp(n - i); if (f <= 0) continue; const [u, v] = P(A(i), 0.5), k = [1, 3, 0, 4, 2][i], x = 11 + k * 21.2, y = 38; slice(lerp(u, x, f), lerp(v, y, f) - 9 * Math.sin(f * PI)); }
    return;
  }
  if (scene === 3) {
    // a watcher of the sky: the star goes once round, and each small step of the way is counted, 360 of them
    px.rect(0, 0, 107, 61, "#1c2750"); px.rect(0, 0, 107, 22, "#17204a"); el(34, 66, 80, 26, "#2c3d74"); for (let i = 0; i < 46; i++) { const b = (S * 1.4 + i) % 5 < 0.5; px.set((i * 43) % 106, (i * 29) % 50, i % 4 && !b ? "#7f90cc" : W); }
    const f = E(0.06, 0.74), x = 33, y = 30, r = 27, lit = Math.round(120 * f), a = f * 2 * PI - PI / 2;
    el(x, y, r - 2, r - 2, "#263566"); for (let i = 0; i < 120; i++) { const q = (i * PI) / 60 - PI / 2, big = i % 10 === 0, l = big ? 6 : i % 5 === 0 ? 4 : 2.6; for (let z = 0; z < l; z++) px.set(R(x + (r - z) * Math.cos(q)), R(y + (r - z) * Math.sin(q)), i < lit ? (big ? GOLD[2] : GOLD[1]) : big ? "#8292cc" : "#56669f"); }
    num(Math.round(360 * f), x + 0.5, 21, 2, W); px.label("degrees", x, 39);
    px.outlined(() => { px.poly([[52, 63], [52, 56], [60, 56], [60, 50], [109, 50], [109, 63]], "#9a6438"); }); px.rect(60, 50, 47, 1, "#d09a60"); px.rect(52, 56, 8, 1, "#d09a60"); for (const [u, v] of [[64, 54], [76, 57], [88, 54], [100, 57], [56, 59]]) px.rect(u, v, 5, 1, "#7a4a28");
    face(86, 10, 0.92, "c", ["#5d2f66", "#8f4f98", "#c186c6"], 1); scribe(86, 10, 0.92);
    const u = x + (r + 0.6) * Math.cos(a), v = y + (r + 0.6) * Math.sin(a), w = 1 + 0.16 * Math.sin(S * 6); px.outlined(() => px.poly([[u, v - 6 * w], [u + 1.7, v - 1.7], [u + 6 * w, v], [u + 1.7, v + 1.7], [u, v + 6 * w], [u - 1.7, v + 1.7], [u - 6 * w, v], [u - 1.7, v - 1.7]], GOLD[2])); el(u, v, 1.6, 1.6, W); return;
  }
  if (scene === 4) {
    // the hour's sixty; then one of them, looked at closely, is sixty again
    px.rect(0, 0, 107, 61, "#35507a"); for (let u = 0; u < 107; u += 10) px.rect(u, 0, 1, 61, "#3d5a86"); px.rect(0, 57, 107, 4, "#2a4066"); const n = Math.floor(60 * E(0.04, 0.32)), g = E(0.46, 0.58), m = Math.floor(60 * E(0.6, 0.88)), x = R(lerp(53, 25, E(0.36, 0.45))), y = 25, wx = lerp(x + 1, 82, g), wy = lerp(7, 26, g), wr = lerp(3, 22, g);
    clock(x, y, 22, n, null); num(n, x + 0.5, y - 5, 2, RED[1]);
    if (g > 0) {
      // out of its first minute comes a stopwatch, with that minute in it
      px.poly([[x, 5], [wx, wy - wr], [wx, wy + wr], [x + 1, 9]], "#4f73a6"); px.poly([[x, 6], [wx, wy - wr * 0.6], [wx, wy + wr * 0.5], [x + 1, 8]], "#6a8fc0"); px.outlined(() => el(x + 0.5, 7, 2.8, 3.2, GOLD[1])); px.rect(x, 5, 1, 4, RED[1]);
      px.outlined(() => { px.rect(R(wx - 3), R(wy - wr - 4), 7, 4, GOLD[1]); if (g >= 1) px.poly([[96, 6], [99, 3], [102, 6], [99, 9]], GOLD[1]); });
      if (g < 1) { px.outlined(() => el(wx, wy, wr, wr, GOLD[1])); if (wr > 5) el(wx, wy, wr - 2.6, wr - 2.6, FACE[1]); }
      else { px.rect(80, 0, 2, 4, GOLD[2]); clock(82, 26, 22, m, null, "#e07a1c", GOLD); num(m, 82.5, 21, 2, "#d96f14"); const q = (m / 60) * 2 * PI - PI / 2; for (let z = 11; z < 18; z++) px.set(R(82 + z * Math.cos(q)), R(26 + z * Math.sin(q)), K); }
    }
    if (n >= 60 && (g > 0 || x === 53)) px.label("60 minutes", x, 53); if (m >= 60) px.label("60 seconds", 82, 53); return;
  }
  if (scene === 5) {
    // the same hour up on every wall in town; then a new clock of a hundred, and somebody who can make nothing of it
    px.rect(0, 0, 107, 61, "#8fcbe6"); px.rect(0, 0, 107, 18, "#7bbede"); cloud(43, 9, 24, ["#c4dcea", "#e6f2f8", W]); px.rect(0, 52, 107, 9, "#6fa85a"); px.rect(0, 52, 107, 1, "#a4d080");
    const h = 0.25 + 0.25 * t, H = [(1 + h) / 12, h], s = E(0.44, 0.55), cut = R(108 - 45 * s), flies = (x, y, r, a, b) => { const q = E(a, b); if (t > a) clock(lerp(19, x, q), lerp(27, y, q) - 10 * Math.sin(q * PI), lerp(12.6, r, q), 0, H); };   // out of the tower, and on to its own place
    px.outlined(() => { px.rect(4, 15, 30, 42, "#d8c8a8"); px.poly([[1, 15], [19, -3], [37, 15]], "#4c5f94"); }); px.rect(28, 16, 6, 41, "#b7a482"); px.rect(4, 16, 2, 41, "#efe4cc"); px.poly([[4, 14], [18, 0], [19, 0], [9, 14]], "#7185ba"); for (const v of [40, 46, 52]) { px.rect(8, v, 5, 1, "#b7a482"); px.rect(22, v - 3, 4, 1, "#b7a482"); } px.outlined(() => px.poly([[14, 57], [14, 46], [19, 42], [24, 46], [24, 57]], "#7a4a2c")); clock(19, 27, 12.6, 0, H);
    px.outlined(() => { px.rect(37, 34, 25, 23, "#d8735a"); px.poly([[35, 34], [40, 26], [59, 26], [64, 34]], "#7c3b34"); }); px.rect(37, 35, 2, 22, "#f0967c"); flies(49.6, 39, 8.6, 0.05, 0.15); for (const u of [39, 54]) { px.outlined(() => px.rect(u, 49, 6, 5, "#ffe49a")); }
    px.outlined(() => { px.rect(83, 26, 4, 30, "#3c4660"); px.rect(79, 54, 12, 3, "#3c4660"); }); px.rect(84, 26, 1, 28, "#6d7a9a"); flies(85, 21, 12.6, 0.2, 0.31);
    if (s > 0) { px.rect(cut, 0, 107 - cut + 1, 61, "#6d5a94"); px.rect(cut, 0, 2, 61, K); const x = cut + 23; for (let v = 4; v < 61; v += 8) px.rect(cut + 2, v, 48, 1, "#7867a0");
      px.outlined(() => el(x, 24, 16.6, 14.6, GOLD[1])); el(x - 0.6, 23.4, 15.6, 13.6, GOLD[2]); el(x, 24, 14.8, 12.8, FACE[1]); num(100, x + 0.5, 13, 1, RED[1]); num(50, x + 0.5, 30, 1, RED[1]); num(25, x + 10.4, 22, 1, RED[1]); num(75, x - 9.4, 22, 1, RED[1]); hand(x, 24, S * 0.9, 5, K, 1); hand(x, 24, S * 0.09, 3.4, K, 1); px.rect(x, 24, 1, 1, RED[1]);
      head(x, 51, 0.92, SKIN.a, HAIR.a, TEAL, "lost", { long: 1, ly: -1, lx: Math.round(Math.sin(S * 3)) }); if (t > 0.6) for (const [u, d] of [[-16, 0], [16, 1]]) { const v = 47 + Math.round(1.4 * Math.sin(S * 4 + d * 2)); px.outlined(() => { px.rect(x + u - 2, v - 5, 5, 2, GOLD[1]); px.rect(x + u + 1, v - 4, 2, 4, GOLD[1]); px.rect(x + u - 1, v - 1, 3, 2, GOLD[1]); px.rect(x + u - 1, v + 1, 2, 2, GOLD[1]); px.rect(x + u - 1, v + 5, 2, 2, GOLD[1]); }); } }
    if (t > 0.58) px.label("100 instead?", 86, 5); return;
  }
  // a kitchen timer turned to thirty, half of its ring, and what is in the oven comes up while it counts
  const f = E(0.06, 0.4), x = 30, y = 29, up = E(0.4, 0.86);
  px.rect(0, 0, 107, 61, "#8fc3b4"); for (let v = 3; v < 50; v += 9) for (let u = (v % 2) * 6; u < 107; u += 12) { px.rect(u, v, 11, 8, "#9bcdbe"); px.rect(u, v, 11, 1, "#b4ddd0"); } px.rect(0, 51, 107, 10, "#c98d54"); px.rect(0, 51, 107, 1, K); px.rect(0, 52, 107, 2, "#e8b57c");
  px.outlined(() => { px.poly([[x - 22, 54], [x - 14, 50], [x - 10, 57], [x - 20, 59]], RED[0]); px.poly([[x + 22, 54], [x + 14, 50], [x + 10, 57], [x + 20, 59]], RED[0]); px.rect(x - 4, 0, 9, 4, RIM[1]); }); px.outlined(() => el(x, y, 27, 26.4, RED[1])); el(x + 1, y + 1.2, 26, 25.2, RED[0]); el(x - 0.8, y - 0.8, 25.6, 25, RED[1]); px.line(x - 20, y - 14, x - 13, y - 20, RED[2], 2); px.line(x - 22, y - 9, x - 21, y - 11, RED[2], 2); el(x, y, 21.6, 21, FACE[0]); el(x + 0.6, y + 0.8, 20.8, 20.2, FACE[1]);
  for (let v = -18; v <= 18; v++) for (let u = -18; u <= 18; u++) { const q = ((Math.atan2(u, -v) / (2 * PI)) + 1) % 1; if (u * u + v * v < 300 && q < 0.5 * f) px.set(x + u, y + v, u < 2 ? GOLD[0] : GOLD[1]); } for (let i = 0; i < 60; i++) { const a = (i * PI) / 30 - PI / 2; for (let z = 0; z < (i % 5 ? 1 : 2); z++) px.set(R(x + (19.6 - z) * Math.cos(a)), R(y + (19 - z) * Math.sin(a)), i % 5 ? "#a9aebb" : K); }
  px.outlined(() => hand(x, y, 0.5 * f, 15, RED[1], 2)); ball(x, y, 3, 3, RED); num(Math.round(30 * f), x - 11, 24, 2, K); if (f >= 1) px.label("half", x + 10, 30);
  px.outlined(() => px.rect(64, 6, 42, 47, "#aab6c6")); px.rect(64, 6, 42, 2, "#dbe3ec"); px.rect(104, 8, 2, 45, "#7f8da2"); for (let i = 0; i < 4; i++) ball(70 + i * 10, 12.5, 2.6, 2.6, ["#3b4560", "#5d6c8c", "#b9c6da"]);
  px.outlined(() => px.rect(68, 20, 34, 28, "#2a2030")); px.rect(70, 22, 30, 24, "#e0702a"); px.rect(70, 22, 30, 8, "#f59a40"); px.rect(70, 22, 30, 3, "#ffc566"); px.outlined(() => px.rect(71, 17, 28, 1, "#dbe3ec")); px.rect(70, 43, 30, 1, "#5c2a18");
  const hi = 3 + 8 * up, crust = up > 0.55 ? ["#8a4a20", "#c47a3a", "#eab070"] : ["#c79a58", "#ecca8c", "#fbe8bc"]; px.outlined(() => { for (const u of [77.5, 85, 92.5]) el(u, 38 - hi * 0.34, 4.8, hi * 0.6, crust[1]); px.rect(73, R(38 - hi * 0.3), 24, 4, crust[1]); px.poly([[72, 37], [98, 37], [96, 43], [74, 43]], "#6d7a92"); }); for (const u of [77.5, 85, 92.5]) { el(u - 1, 37.4 - hi * 0.5, 3, Math.max(1, hi * 0.28), crust[2]); } px.rect(73, 38, 24, 1, "#a9b6cb"); px.rect(74, 42, 22, 1, "#4a566c");
  if (up > 0.7) for (const u of [78, 86, 94]) for (let v = 0; v < 6; v++) px.set(R(u + 1.4 * Math.sin(v * 0.9 + S * 5 + u)), 27 - v, "#ffe7b8");
}
