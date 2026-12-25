// "Why do your feet get pins and needles?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do your feet get pins and needles?', title = 'PINS AND NEEDLES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A pressed nerve stops sending clear messages, so your foot goes numb. When pressure lifts, it wakes and fires odd signals.',
  'Sitting cross-legged for a while puts pressure on a nerve in your leg. At first, that nerve simply stops working properly.',
  'Think of messages squeezed like water in a hose somebody is standing on. Little gets through, so your brain hears almost nothing.',
  'When you move and the pressure lifts, the nerve wakes up again, bit by bit. Recovering nerves misfire, and your brain reads that as pricking.',
  'Moving also lets blood flow normally again, which helps the nerve recover. The tingling fades as its signals settle down properly.',
  'So shake your foot gently, and wait until feeling returns before you stand on it. If pins and needles keep happening without pressure, get medical advice.'
];
export const seconds = [8, 8, 6.7, 9.4, 7.6, 7.9];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const BG = '#cfe0ee', SK = '#c98a5e', SK1 = '#e2ab80', SK2 = '#a06a42', NAIL = '#f0c9ab', SHO = '#3f6fb5', SHO1 = '#6b98d8', SHO2 = '#2b4f86';
  const N = '#ffd23e', N1 = '#fff3b0', OFF = '#8d8577', OFF1 = '#b0a795', SPK = '#e0443f', BLOOD = '#d8433c', BLOOD1 = '#ff8a7a', BLOOD2 = '#9d2a2a', HAIR = '#3a2a22', TOP = '#e0713a', TOP1 = '#f59a62', TOP2 = '#b0521f';

  // a line of points, and how far along it one is
  const along = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (f) => { const d = Math.max(0, Math.min(1, f)) * L.at(-1); let i = 1; while (i < P.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; }; };
  // a nerve: a thick yellow cord, grey and dull past the point f = dead
  function nerve(P, dead = 2, wide = 2) { const at = along(P), n = 140; px.outlined(() => { for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); px.rect(R(x - wide / 2), R(y - wide / 2), wide, wide, i / n > dead ? OFF : N); } }); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); px.set(R(x - wide / 2), R(y - wide / 2), i / n > dead ? OFF1 : N1); } }
  // messages: bright beads running along it, from f = a to b
  function beads(P, a, b, n, speed, dir = 1) { const at = along(P); for (let k = 0; k < n; k++) { let f = ((k / n + sec * speed) % 1 + 1) % 1; if (dir < 0) f = 1 - f; const [x, y] = at(a + (b - a) * f); px.outlined(() => px.ellipse(R(x), R(y), 1.4, 1.4, '#ffffff')); } }
  function star(x, y, r, c = SPK) { px.outlined(() => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, q = k % 2 ? r * 0.62 : r; px.line(R(x - q * Math.cos(a)), R(y - q * Math.sin(a)), R(x + q * Math.cos(a)), R(y + q * Math.sin(a)), c); } }); px.rect(R(x), R(y), 1, 1, '#ffffff'); }

  // a bare foot from its side, its toes to the right, its heel standing at x, y
  function foot(x, y, k = 1, dx = 0) {
    const P = (pts) => pts.map(([u, v]) => [x + u * k + dx, y - v * k]);
    px.outlined(() => { px.poly(P([[-6, 40], [8, 40], [8, 20], [12, 15], [24, 10], [33, 7], [36, 5], [37, 2], [36, 0], [-6, 0], [-9, 3], [-9, 8], [-6, 14]]), SK); });
    px.poly(P([[-6, 40], [-3, 40], [-3, 14], [-6, 9], [-9, 8], [-6, 14]]), SK1); px.poly(P([[8, 20], [12, 15], [24, 10], [33, 7], [33, 5.6], [24, 8], [11, 12.6], [7, 18]]), SK1); px.poly(P([[-8, 2], [36, 2], [36, 0], [-6, 0]]), SK2);
    // the toes, the big one nearest
    for (const [u, v, r] of [[28, 8.4, 2], [30.4, 7.4, 2.1], [32.6, 6.2, 2.2], [34.8, 3.6, 3.4]]) { const q = P([[u, v]])[0]; px.outlined(() => px.ellipse(q[0], q[1], r * k, r * k, SK)); px.set(R(q[0] - r * 0.4), R(q[1] - r * 0.5), SK1); }
    const e = P([[36.6, 5]])[0]; px.rect(R(e[0]), R(e[1]), 2, 2, NAIL); const a = P([[1, 17]])[0]; px.ellipse(a[0], a[1], 2.4 * k, 2.4 * k, SK1); px.ellipse(a[0] + 0.6 * k, a[1] + 0.6 * k, 1.6 * k, 1.6 * k, SK);
  }
  // a child from the front, on the floor or on their feet; bright and awake
  function head(x, y, mood) {
    px.outlined(() => px.rect(x - 2, y + 6, 6, 6, SK2)); px.outlined(() => { px.ellipse(x + 0.5, y, 7.5, 7.6, SK); px.rect(x - 9, y, 2, 3, SK); px.rect(x + 9, y, 2, 3, SK); });
    px.outlined(() => { px.ellipse(x + 0.5, y - 5, 8, 3.6, HAIR); px.rect(x - 7, y - 4, 2, 4, HAIR); px.rect(x + 7, y - 4, 2, 4, HAIR); }); px.rect(x - 4, y - 1, 10, 2, SK); px.rect(x - 4, y + 5, 10, 1, SK);
    px.rect(x - 3, y + 1, 2, 2, K); px.rect(x + 3, y + 1, 2, 2, K);
    if (mood > 0) { px.rect(x - 1, y + 5, 4, 1, K); px.set(x - 2, y + 4, K); px.set(x + 3, y + 4, K); } else if (mood < 0) px.rect(x - 1, y + 4, 4, 2, K); else px.rect(x - 1, y + 5, 4, 1, K);
  }

  // ---------- a leg from the hip to the toes, lying along the picture, and the nerve down the middle of it ----------
  // the foot stands up at the end of it, sole to the right, toes at the top, as when you sit on the floor with your legs out
  const LEG = [[-4, 29], [22, 30], [50, 32], [76, 33], [86, 34], [91, 28], [94, 20], [97, 13]];
  function leg() {
    px.outlined(() => { px.poly([[-6, 14], [24, 16], [36, 19], [50, 18], [66, 22], [78, 26], [83, 23], [89, 12], [92, 6], [96, 4], [101, 5], [103, 9], [102, 24], [101, 40], [99, 47], [93, 50], [86, 48], [78, 43], [66, 44], [52, 48], [40, 46], [30, 46], [22, 48], [-6, 50]], SK); });
    px.poly([[22, 16], [36, 19], [50, 18], [66, 22], [78, 26], [78, 28], [66, 24], [50, 21], [36, 22], [22, 19]], SK1); px.poly([[83, 23], [89, 12], [92, 6], [94, 6], [91, 13], [85, 24]], SK1); px.poly([[22, 48], [30, 46], [40, 46], [52, 48], [66, 44], [78, 43], [78, 41], [66, 42], [52, 45], [40, 44], [22, 46]], SK2); px.poly([[103, 9], [102, 24], [101, 40], [99, 40], [100, 24], [101, 9]], SK2);
    px.rect(92, 5, 3, 2, NAIL); px.rect(96, 9, 5, 1, SK2);
    px.outlined(() => px.poly([[-6, 11], [20, 13], [22, 50], [-6, 53]], SHO)); px.poly([[-6, 11], [20, 13], [20, 16], [-6, 14]], SHO1); px.poly([[-6, 53], [22, 50], [22, 47], [-6, 50]], SHO2);
  }
  // the other leg, crossed over it: dx cells to the side, lifted by up
  function over(up) { const q = (x, y) => [x - up * 0.4, y - up], Q = (L) => L.map(([x, y]) => q(x, y));
    px.outlined(() => px.poly(Q([[43, 38], [57, 38], [60, 47], [68, 52], [74, 56], [74, 61], [47, 61], [45, 55]]), SK)); px.poly(Q([[43, 42], [46, 42], [49, 60], [47, 61], [45, 55]]), SK1); px.rect(...q(71, 56).map(R), 3, 2, NAIL); for (const u of [66, 69]) px.rect(...q(u, 58).map(R), 1, 3, SK2);
    px.outlined(() => px.poly(Q([[24, -20], [54, -20], [63, 42], [39, 45]]), SHO)); px.poly(Q([[24, -20], [30, -20], [44, 44], [39, 45]]), SHO1); px.poly(Q([[49, -20], [54, -20], [63, 42], [58, 43]]), SHO2); for (const [x, y] of [[44, 14], [47, 28]]) px.line(...q(x, y).map(R), ...q(x + 8, y + 3).map(R), SHO2); }

  if (scene === 0) {
    // the foot is grey and dull while its nerve is squashed; let go, and it fills with sparks
    px.rect(0, 0, 107, 61, BG); px.rect(0, 0, 107, 17, '#2f4f8a'); px.rect(0, 57, 107, 4, '#b98a55'); px.rect(0, 57, 107, 1, '#cfa06a');
    const off = E(0.42, 0.56); foot(38, 57, 1.05);
    const P = [[39, 14], [39, 26], [38, 40], [44, 47], [56, 51], [70, 54]]; nerve(P, off > 0.5 ? 2 : 0.2, 2);
    px.rect(0, 0, 107, 17, '#2f4f8a');
    if (off < 1) { const o = R(18 * off); px.outlined(() => { px.poly([[29 - o, 21], [36 - o, 24], [29 - o, 27]], '#ffffff'); px.rect(12 - o, 23, 17, 3, '#ffffff'); px.poly([[51 + o, 21], [44 + o, 24], [51 + o, 27]], '#ffffff'); px.rect(51 + o, 23, 17, 3, '#ffffff'); }); }
    if (off > 0.5) { const n = R(8 * E(0.52, 0.8)), S = [[52, 44], [66, 49], [44, 53], [76, 54], [59, 54], [34, 45], [60, 45], [28, 51]]; for (let i = 0; i < n; i++) star(S[i][0], S[i][1], 3 + 0.8 * Math.sin(sec * 5 + i * 2)); }
    return;
  }
  if (scene === 1) {
    // cross-legged on the floor: the top leg squashes the one beneath, and the nerve in it goes dull from there on
    px.rect(0, 0, 107, 61, BG); px.rect(0, 50, 107, 11, '#b98a55'); px.rect(0, 50, 107, 1, '#cfa06a'); const sit = E(0.04, 0.2), dy = R(-3 * (1 - sit)) + 0;
    if (t > 0.4) { px.rect(0, 0, 107, 61, BG); leg(); const on = E(0.44, 0.6), gone = E(0.64, 0.84); nerve(LEG, gone > 0.02 ? 1.0 - 0.55 * gone : 2, 3); if (gone < 0.02) beads(LEG, 0, 1, 6, 0.3); over(R(84 * (1 - on))); return; }
    px.outlined(() => { px.poly([[41, 22 + dy], [66, 22 + dy], [68, 46 + dy], [39, 46 + dy]], TOP); }); px.poly([[41, 22 + dy], [46, 22 + dy], [44, 46 + dy], [39, 46 + dy]], TOP1); px.poly([[62, 22 + dy], [66, 22 + dy], [68, 46 + dy], [64, 46 + dy]], TOP2);
    head(53, 12 + dy, 1);
    // cross-legged: each thigh goes out to its knee, each shin comes back across, a bare foot under the other knee
    const y = dy; px.outlined(() => { px.poly([[44, 38 + y], [40, 47 + y], [18, 53 + y], [12, 49 + y], [15, 43 + y]], SHO); px.poly([[63, 38 + y], [67, 47 + y], [89, 53 + y], [95, 49 + y], [92, 43 + y]], SHO); }); px.poly([[44, 38 + y], [15, 43 + y], [13, 46 + y], [44, 41 + y]], SHO1); px.poly([[63, 38 + y], [92, 43 + y], [94, 46 + y], [63, 41 + y]], SHO1);
    px.outlined(() => px.poly([[40, 51 + y], [30, 52 + y], [23, 56 + y], [23, 59 + y], [40, 59 + y]], SK)); px.outlined(() => px.poly([[93, 47 + y], [95, 52 + y], [90, 55 + y], [40, 60 + y], [38, 51 + y], [70, 48 + y]], SHO)); px.poly([[90, 55 + y], [40, 60 + y], [40, 58 + y], [90, 53 + y]], SHO2);
    px.outlined(() => px.poly([[66, 51 + y], [77, 52 + y], [84, 56 + y], [84, 59 + y], [66, 59 + y]], SK)); px.outlined(() => px.poly([[14, 47 + y], [12, 52 + y], [17, 55 + y], [67, 60 + y], [69, 51 + y], [37, 48 + y]], SHO)); px.poly([[14, 47 + y], [37, 48 + y], [69, 51 + y], [69, 53 + y], [37, 50 + y], [13, 49 + y]], SHO1); px.rect(81, 56 + y, 3, 2, NAIL); px.rect(24, 56 + y, 3, 2, NAIL);
    px.outlined(() => { px.poly([[41, 24 + y], [36, 26 + y], [27, 40 + y], [30, 43 + y], [34, 42 + y], [43, 32 + y]], TOP); px.poly([[66, 24 + y], [71, 26 + y], [80, 41 + y], [77, 44 + y], [73, 43 + y], [64, 32 + y]], TOP); }); px.outlined(() => { px.ellipse(30, 43 + y, 3, 2.4, SK); px.ellipse(77, 44 + y, 3, 2.4, SK); });
    return;
  }
  if (scene === 2) {
    // a hose somebody stands on, and the nerve squashed in just the same way: from the right, nothing gets by to the left
    px.rect(0, 0, 107, 61, '#cfe0ee'); px.rect(0, 25, 107, 6, '#d9b98a'); px.rect(0, 25, 107, 1, '#ecd4ad'); px.rect(0, 31, 107, 30, '#f7ecd0'); px.rect(0, 30, 107, 1, K);
    const st = E(0.24, 0.4), by = R(-14 + 14 * st), sq = st > 0.95, thick = (x, on) => { const d = Math.abs(x - 56); return on && d < 13 ? 2 + R(5 * Math.max(0, (d - 7) / 6)) : 7; };
    const cord = (y, x0, c, c1, on) => { px.outlined(() => { for (let x = x0; x < 108; x++) { const h = thick(x, on); px.rect(x, y + 7 - h, 1, h, c); } }); for (let x = x0; x < 107; x++) px.rect(x, y + 7 - thick(x, on), 1, Math.min(2, thick(x, on)), c1); };
    cord(18, 27, '#2f9a5a', '#7fd49a', sq); px.outlined(() => { px.rect(22, 18, 6, 7, N); px.poly([[14, 20], [22, 18], [22, 25], [14, 23]], N); }); px.rect(22, 18, 6, 2, N1);
    // the water, on its way, and out of the end: a gush, then a drip
    for (let k = 0; k < 12; k++) { const x = 106 - 78 * ((k / 12 + sec * 0.4) % 1); if (sq && x < 66) continue; px.rect(R(x), 21, 4, 1, '#d7f3ff'); }
    if (!sq) for (let k = 0; k < 16; k++) { const f = (k / 16 + sec * 0.9) % 1; px.rect(R(12 - 14 * f), R(21 + ((k % 5) - 2) * f * 2 + 3 * f * f), 3, 1, k % 3 ? '#4fb4e0' : '#ffffff'); } else { const f = (sec * 0.8) % 1; px.rect(13, R(24 + 5 * f), 2, 2, '#4fb4e0'); }
    // a welly on it
    px.outlined(() => { px.poly([[47, by - 3], [61, by - 3], [61, by + 12], [70, by + 15], [72, by + 21], [47, by + 21]], '#e0443f'); px.rect(46, by + 21, 27, 2, '#3a4152'); }); px.rect(48, by - 3, 3, 23, '#ff8f7f');
    // the nerve below, a foot at its one end and the brain at its other
    const y = 45, sw = E(0.5, 0.64), p2 = sw > 0.95, arr = R(-9 + 9 * sw); cord(y, 18, N, N1, p2);
    if (sw > 0) px.outlined(() => { px.rect(53, y - 10 + arr, 7, 7, '#ffffff'); px.poly([[49, y - 3 + arr], [63, y - 3 + arr], [56, y + 4 + arr]], '#ffffff'); });
    for (let k = 0; k < 8; k++) { let x = 90 - 68 * ((k / 8 + sec * 0.26) % 1); if (p2) { x = 66 + k * 4 + (k > 5 ? 99 : 0); } px.outlined(() => px.ellipse(R(x), y + 3, 1.5, 1.5, '#ffffff')); }
    px.outlined(() => { px.ellipse(11, 46, 9.6, 7.6, '#f0a0ae'); px.ellipse(16, 52, 5, 4, '#f0a0ae'); }); px.ellipse(8, 42, 4, 2, '#ffc9d2'); for (const [a, b, c, d] of [[4, 46, 8, 48], [8, 48, 11, 45], [11, 45, 15, 47], [6, 51, 10, 52], [13, 41, 16, 43]]) px.line(a, b, c, d, '#cc7486');
    px.outlined(() => px.poly([[91, 36], [99, 36], [99, 48], [106, 51], [109, 55], [109, 58], [90, 58], [89, 53], [91, 48]], SK)); px.poly([[91, 36], [93, 36], [93, 48], [91, 53], [89, 53], [91, 48]], SK1);
    return;
  }
  if (scene === 3) {
    // let go: the nerve comes back, and misfires all over
    px.rect(0, 0, 107, 61, BG); leg(); const off = E(0.06, 0.28), fire = E(0.36, 0.64), wake = E(0.26, 0.42);
    nerve(LEG, wake > 0.98 ? 2 : 0.44 + 0.56 * wake, 3);
    if (off < 1) over(R(116 * off));
    const S = [[86, 14], [103, 26], [80, 23], [103, 12], [84, 46], [101, 43], [92, 4]], n = R(S.length * fire); for (let i = 0; i < n; i++) star(S[i][0], S[i][1], 3.4 + 0.9 * Math.sin(sec * 5 + i * 1.7));
    if (fire > 0.6) beads(LEG, 0.8, 0, 5, 0.4);
    return;
  }
  if (scene === 4) {
    // blood comes back down the leg beside the nerve, and the sparks die away
    px.rect(0, 0, 107, 61, BG); leg(); const V = [[-4, 38], [22, 39], [50, 40], [76, 39], [90, 42], [96, 36], [98, 24], [99, 15]], at = along(V), go = E(0.06, 0.46), n = 140;
    px.outlined(() => { for (let i = 0; i <= n; i++) { const [x, y] = at(i / n), w = i / n < go ? 5 : 2; px.rect(R(x) - 1, R(y - w / 2), 2, w, BLOOD); } }); for (let i = 0; i <= n * go; i++) { const [x, y] = at(i / n); px.set(R(x), R(y - 2), BLOOD1); px.set(R(x), R(y + 2), BLOOD2); }
    for (let k = 0; k < 8; k++) { const f = (k / 8 + sec * 0.16) % 1; if (f < go - 0.03) { const [x, y] = at(f); px.rect(R(x) - 1, R(y), 3, 1, BLOOD1); } }
    nerve(LEG, 2, 3); const S = [[86, 14], [80, 23], [103, 12], [84, 47], [92, 4]], left = R(S.length * (1 - E(0.5, 0.84))); for (let i = 0; i < left; i++) star(S[i][0], S[i][1], 3.2 + 0.7 * Math.sin(sec * 5 + i * 1.7));
    if (left < 1) beads(LEG, 0, 1, 5, 0.16);
    return;
  }
  // up on one leg: the foot is shaken till the sparks have gone, then put down
  px.rect(0, 0, 107, 61, BG); px.rect(0, 54, 107, 7, '#b98a55'); px.rect(0, 54, 107, 1, '#cfa06a'); const down = E(0.6, 0.74), left = R(6 * (1 - E(0.2, 0.6))), sh = t < 0.6 ? 3 * Math.sin(sec * 8) : 0;
  const kx = 58, ky = R(39 - 0 * down), fx = R(76 - 16 * down + sh), fy = R(43 + 7 * down);
  px.outlined(() => px.poly([[41, 34], [50, 34], [48, 51], [41, 51]], SHO)); px.rect(41, 35, 2, 16, SHO1); px.outlined(() => px.poly([[40, 50], [48, 50], [48, 54], [36, 54], [36, 52]], SK));
  if (down > 0.9) { px.outlined(() => px.poly([[50, 34], [58, 34], [58, 51], [51, 51]], SHO)); px.outlined(() => px.poly([[51, 50], [59, 50], [63, 52], [63, 54], [51, 54]], SK)); } else px.outlined(() => { px.poly([[48, 33], [57, 33], [kx + 3, ky + 1], [fx - 1, fy - 5], [fx - 4, fy + 1], [kx - 6 + 3 * down, ky + 5]], SHO); }); 
  if (down <= 0.9) px.outlined(() => px.poly([[fx - 6, fy - 3], [fx + 1, fy - 4], [fx + 6, fy - 1], [fx + 9, fy + 1], [fx + 9, fy + 4], [fx - 6, fy + 3]], SK));
  px.outlined(() => { px.poly([[41, 17], [57, 17], [58, 36], [40, 36]], TOP); }); px.rect(41, 18, 3, 17, TOP1); px.rect(55, 18, 2, 17, TOP2);
  px.outlined(() => { px.poly([[41, 18], [36, 21], [29, 27], [31, 30], [40, 27]], TOP); px.poly([[57, 18], [62, 21], [70, 25], [69, 28], [57, 27]], TOP); }); px.outlined(() => { px.ellipse(28, 29, 2.4, 2.4, SK); px.ellipse(71, 27, 2.4, 2.4, SK); });
  head(49, 9, t > 0.6 ? 1 : -1);
  if (t < 0.6) for (const [x0, d] of [[fx + 13, 1], [fx - 9, -1]]) for (let i = -3; i <= 3; i++) px.rect(R(x0 + d * (2 - Math.abs(i) * 0.4)), fy + i, 1, 1, '#ffffff');
  const S = [[2, -9], [9, -7], [-3, 7], [7, 7], [12, 6], [-6, -8]]; for (let i = 0; i < left; i++) star(fx + S[i][0], fy + S[i][1], 2.6);
}
