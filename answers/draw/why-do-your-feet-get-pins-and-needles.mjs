// "Why do your feet get pins and needles?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do your feet get pins and needles?', title = 'PINS AND NEEDLES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A pressed nerve stops sending clear messages, so your foot goes numb. When pressure lifts, it wakes and fires odd signals.',
  'Sitting cross-legged for a while puts pressure on a nerve in your leg. At first, that nerve simply stops working properly.',
  'Think of messages squeezed like water in a hose somebody is standing on. Little gets through, so your brain hears almost nothing.',
  'When you move and the pressure lifts, the nerve starts again all at once. Recovering nerves misfire, and your brain reads that as pricking.',
  'Moving also lets blood flow normally again, which helps the nerve recover. The tingling fades as its signals settle down properly.',
  'So shake your foot gently and move about until feeling returns. If pins and needles keep happening without pressure, get medical advice.'
];
export const seconds = [8, 8, 6.7, 8.1, 7.6, 7.9];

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
    const e = P([[34, 5.4]])[0]; px.rect(R(e[0]), R(e[1]), Math.max(2, R(3 * k)), Math.max(1, R(1.6 * k)), NAIL); const a = P([[1, 17]])[0]; px.ellipse(a[0], a[1], 2.4 * k, 2.4 * k, SK1); px.ellipse(a[0] + 0.6 * k, a[1] + 0.6 * k, 1.6 * k, 1.6 * k, SK);
    for (const u of [28, 31]) { const q = P([[u, 4]])[0]; px.rect(R(q[0]), R(q[1]), 1, Math.max(1, R(2.6 * k)), SK2); }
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
  function over(up) { const q = (x, y) => [x - up * 0.5, y - up]; px.outlined(() => px.poly([q(24, -20), q(54, -20), q(67, 40), q(71, 90), q(41, 90), q(38, 40)], SHO)); px.poly([q(24, -20), q(30, -20), q(43, 40), q(46, 90), q(41, 90), q(38, 40)], SHO1); px.poly([q(49, -20), q(54, -20), q(67, 40), q(71, 90), q(66, 90), q(62, 40)], SHO2); px.line(...q(47, 22).map(R), ...q(55, 26).map(R), SHO2); px.line(...q(49, 34).map(R), ...q(58, 36).map(R), SHO2); }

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
    px.rect(0, 0, 107, 61, BG); px.rect(0, 50, 107, 11, '#b98a55'); px.rect(0, 50, 107, 1, '#cfa06a'); const sit = E(0.04, 0.2), dy = R(-6 * (1 - sit));
    if (t > 0.4) { px.rect(0, 0, 107, 61, BG); leg(); const on = E(0.44, 0.6), gone = E(0.64, 0.84); nerve(LEG, gone > 0.02 ? 1.0 - 0.55 * gone : 2, 3); if (gone < 0.02) beads(LEG, 0, 1, 6, 0.3); over(R(80 * (1 - on))); return; }
    px.outlined(() => { px.poly([[41, 22 + dy], [66, 22 + dy], [70, 46], [37, 46]], TOP); }); px.poly([[41, 22 + dy], [47, 22 + dy], [43, 46], [37, 46]], TOP1); px.poly([[62, 22 + dy], [66, 22 + dy], [70, 46], [65, 46]], TOP2);
    head(53, 11 + dy, 1);
    // both legs crossed, a bare foot out at each side
    const y = dy; px.outlined(() => px.poly([[29, 51 + y], [17, 52 + y], [11, 55 + y], [11, 59 + y], [28, 58 + y]], SK)); px.rect(12, 56 + y, 3, 2, NAIL);
    px.outlined(() => px.poly([[64, 40 + y], [86, 43 + y], [94, 48 + y], [91, 53 + y], [70, 54 + y], [44, 58 + y], [26, 59 + y], [26, 51 + y], [44, 50 + y]], SHO)); px.poly([[64, 40 + y], [86, 43 + y], [94, 48 + y], [88, 47 + y], [64, 43 + y]], SHO1); px.poly([[26, 59 + y], [44, 58 + y], [44, 56 + y], [26, 57 + y]], SHO2);
    px.outlined(() => px.poly([[78, 51 + y], [90, 52 + y], [96, 55 + y], [96, 59 + y], [78, 58 + y]], SK)); px.rect(92, 56 + y, 3, 2, NAIL);
    px.outlined(() => px.poly([[43, 40 + y], [21, 43 + y], [13, 48 + y], [16, 53 + y], [36, 53 + y], [62, 57 + y], [81, 59 + y], [81, 51 + y], [62, 49 + y], [46, 48 + y]], SHO)); px.poly([[43, 40 + y], [21, 43 + y], [13, 48 + y], [18, 47 + y], [23, 45 + y], [43, 43 + y]], SHO1); px.poly([[36, 53 + y], [62, 57 + y], [81, 59 + y], [81, 57 + y], [62, 55 + y], [36, 51 + y]], SHO2);
    px.outlined(() => { px.poly([[41, 24 + y], [36, 26 + y], [27, 40 + y], [30, 43 + y], [34, 42 + y], [43, 32 + y]], TOP); px.poly([[66, 24 + y], [71, 26 + y], [80, 41 + y], [77, 44 + y], [73, 43 + y], [64, 32 + y]], TOP); }); px.outlined(() => { px.ellipse(30, 43 + y, 3, 2.4, SK); px.ellipse(77, 44 + y, 3, 2.4, SK); });
    return;
  }
  if (scene === 2) {
    // a hose somebody stands on, and the nerve squashed in just the same way
    px.rect(0, 0, 107, 61, '#a9dcf0'); px.rect(0, 24, 107, 8, '#62b257'); px.rect(0, 24, 107, 1, '#8fd07f'); px.rect(0, 31, 107, 30, '#f3dfae'); px.rect(0, 30, 107, 1, K);
    const st = E(0.24, 0.4), by = R(-14 + 14 * st), sq = st > 0.95;
    const tube = (y, c, c1, c2, pinch) => { px.outlined(() => { for (let x = -1; x < 108; x++) { const d = Math.abs(x - 52), h = pinch && d < 13 ? 2 + R(5 * Math.max(0, (d - 7) / 6)) : 7; px.rect(x, y + 7 - h, 1, h, c); } }); for (let x = 0; x < 107; x++) { const d = Math.abs(x - 52), h = pinch && d < 13 ? 2 + R(5 * Math.max(0, (d - 7) / 6)) : 7; px.rect(x, y + 7 - h, 1, Math.min(2, h), c1); if (h > 4) px.rect(x, y + 6, 1, 1, c2); } };
    tube(18, '#2f9a5a', '#7fd49a', '#1f6d3e', sq);
    // a welly on it
    px.outlined(() => { px.poly([[43, by - 3], [57, by - 3], [57, by + 12], [68, by + 15], [70, by + 21], [43, by + 21]], '#e0443f'); px.rect(42, by + 21, 29, 2, '#3a4152'); }); px.rect(44, by - 3, 3, 23, '#ff8f7f');
    // the water out of its end: a gush, then a drip
    for (let k = 0; k < 9; k++) { const f = (k / 9 + sec * 0.9) % 1; if (!sq || k % 5 === 0) px.rect(R(74 + 33 * f), 20 + ((k * 3) % 3), sq ? 1 : 3, 1, '#d7f3ff'); if (k < 8) px.rect(R(40 * f), 20 + ((k * 3) % 3), 3, 1, '#d7f3ff'); }
    // the nerve below
    const yy = 47, sw = E(0.5, 0.64), p2 = sw > 0.95, arr = R(-9 + 9 * sw);
    px.outlined(() => { for (let x = -1; x < 108; x++) { const d = Math.abs(x - 52), h = p2 && d < 13 ? 2 + R(5 * Math.max(0, (d - 7) / 6)) : 7; px.rect(x, yy + 7 - h, 1, h, p2 && x > 52 ? OFF : N); } }); for (let x = 0; x < 107; x++) { const d = Math.abs(x - 52), h = p2 && d < 13 ? 2 + R(5 * Math.max(0, (d - 7) / 6)) : 7; px.rect(x, yy + 7 - h, 1, Math.min(2, h), p2 && x > 52 ? OFF1 : N1); }
    if (sw > 0) px.outlined(() => { px.rect(49, yy - 10 + arr, 7, 7, '#ffffff'); px.poly([[45, yy - 3 + arr], [59, yy - 3 + arr], [52, yy + 4 + arr]], '#ffffff'); });
    for (let k = 0; k < 7; k++) { const f = (k / 7 + sec * 0.35) % 1, x = 106 * f; if (p2 && x > 42 && k % 7) continue; if (p2 && x > 40 && x < 64) continue; px.outlined(() => px.ellipse(R(x), yy + 3, 1.5, 1.5, '#ffffff')); }
    px.label('nerve', 84, 40);
    return;
  }
  if (scene === 3) {
    // let go: the nerve comes back, and misfires all over
    px.rect(0, 0, 107, 61, BG); leg(); const off = E(0.06, 0.28), fire = E(0.36, 0.64), wake = E(0.26, 0.42);
    nerve(LEG, wake > 0.98 ? 2 : 0.44 + 0.56 * wake, 3);
    if (off < 1) over(R(116 * off));
    const S = [[96, 20], [92, 40], [90, 28], [97, 10], [80, 34], [98, 32], [84, 45], [87, 17], [72, 30], [102, 44]], n = R(S.length * fire); for (let i = 0; i < n; i++) star(S[i][0], S[i][1], 3.2 + 0.9 * Math.sin(sec * 5 + i * 1.7));
    if (fire > 0.6) beads(LEG, 0.8, 0, 5, 0.4);
    return;
  }
  if (scene === 4) {
    // blood comes back down the leg beside the nerve, and the sparks die away
    px.rect(0, 0, 107, 61, BG); leg(); const V = [[-4, 38], [22, 39], [50, 40], [76, 39], [90, 42], [96, 36], [98, 24], [99, 15]], at = along(V), go = E(0.06, 0.46), n = 140;
    px.outlined(() => { for (let i = 0; i <= n; i++) { const [x, y] = at(i / n), w = i / n < go ? 5 : 2; px.rect(R(x) - 1, R(y - w / 2), 2, w, i / n < go ? BLOOD : '#c49a8d'); } }); for (let i = 0; i <= n * go; i++) { const [x, y] = at(i / n); px.set(R(x), R(y - 2), BLOOD1); px.set(R(x), R(y + 2), BLOOD2); }
    for (let k = 0; k < 8; k++) { const f = (k / 8 + sec * 0.16) % 1; if (f < go - 0.03) { const [x, y] = at(f); px.ellipse(R(x), R(y), 2, 1.2, BLOOD2); px.rect(R(x) - 1, R(y), 2, 1, BLOOD1); } }
    nerve(LEG, 2, 3); const S = [[93, 18], [90, 29], [97, 9], [80, 31], [101, 30], [84, 45], [87, 16], [71, 27]], left = R(S.length * (1 - E(0.5, 0.84))); for (let i = 0; i < left; i++) star(S[i][0], S[i][1], 3.2 + 0.7 * Math.sin(sec * 5 + i * 1.7));
    if (left < 1) beads(LEG, 0, 1, 5, 0.16);
    return;
  }
  // up on one leg: the foot is shaken till the sparks have gone, then put down
  px.rect(0, 0, 107, 61, BG); px.rect(0, 54, 107, 7, '#b98a55'); px.rect(0, 54, 107, 1, '#cfa06a'); const down = E(0.6, 0.74), left = R(6 * (1 - E(0.2, 0.6))), sh = t < 0.6 ? 3 * Math.sin(sec * 8) : 0;
  const kx = 58, ky = R(39 - 0 * down), fx = R(76 - 16 * down + sh), fy = R(43 + 7 * down);
  px.outlined(() => px.poly([[41, 34], [50, 34], [48, 51], [41, 51]], SHO)); px.rect(41, 35, 2, 16, SHO1); px.outlined(() => px.poly([[40, 50], [48, 50], [48, 54], [36, 54], [36, 52]], SK));
  px.outlined(() => { px.poly([[48, 33], [57, 33], [kx + 3, ky + 1], [fx - 1, fy - 5], [fx - 4, fy + 1], [kx - 6 + 3 * down, ky + 5]], SHO); }); 
  px.outlined(() => px.poly([[fx - 4, fy - 3], [fx + 1, fy - 4], [fx + 6, fy - 1], [fx + 9, fy + 1], [fx + 9, fy + 4], [fx - 4, fy + 4]], SK)); px.rect(fx + 7, fy + 1, 2, 1, NAIL);
  px.outlined(() => { px.poly([[41, 17], [57, 17], [58, 36], [40, 36]], TOP); }); px.rect(41, 18, 3, 17, TOP1); px.rect(55, 18, 2, 17, TOP2);
  px.outlined(() => { px.poly([[41, 18], [36, 21], [29, 27], [31, 30], [40, 27]], TOP); px.poly([[57, 18], [62, 21], [70, 25], [69, 28], [57, 27]], TOP); }); px.outlined(() => { px.ellipse(28, 29, 2.4, 2.4, SK); px.ellipse(71, 27, 2.4, 2.4, SK); });
  head(49, 9, t > 0.6 ? 1 : -1);
  if (t < 0.6) for (const [x0, d] of [[fx + 13, 1], [fx - 9, -1]]) for (let i = -3; i <= 3; i++) px.rect(R(x0 + d * (2 - Math.abs(i) * 0.4)), fy + i, 1, 1, '#ffffff');
  const S = [[2, -9], [9, -7], [-3, 7], [7, 7], [12, 6], [-6, -8]]; for (let i = 0; i < left; i++) star(fx + S[i][0], fy + S[i][1], 2.6);
}
