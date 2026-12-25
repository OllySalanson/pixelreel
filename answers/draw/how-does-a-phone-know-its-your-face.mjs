// "How does a phone know it's your face?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a phone know it\'s your face?', title = 'FACE UNLOCK';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Some phones map your face in depth, then check it against the face you saved when you set them up.',
  'At setup, the phone spreads thousands of tiny infrared dots over your face. Together, they show your nose, eyes and chin in depth.',
  'It turns that shape into numbers and saves them as a private template, not a photo. Later, it does the same sum and compares.',
  'When you look at it, the phone flashes those dots again and reads your shape from how they land. It works in the dark too.',
  'Your face changes a little every day, so the match need not be perfect. Glasses, a beard or a slight turn can still pass.',
  'Phones with only a plain camera can often be fooled by a printed photo. The dots can\'t, as a flat photo has no real nose or eye sockets to measure.',
  'If it cannot match you, perhaps because your face is covered, it stays locked. Then your PIN is the backup, and that is why it\'s there.'
];
export const seconds = [6.5, 8.7, 7.8, 6.9, 8.1, 7.8, 8.3];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const WALL = '#dfe8f2', WALL1 = '#cdd9e6', SK = '#d9a072', SK2 = '#b57b4e', HAIR = '#4a2f24', HAIR1 = '#6b4838', TOP = '#3f9482', TOP1 = '#6fc0ae', EYE = '#ffffff', IRIS = '#7a5230', LIP = '#a5553f';
  const CASE = '#3a4152', SCR = '#1d2a4d', SCR1 = '#2c3d6b', GO = '#46c37b', NO = '#e0443f', DEPTH = ['#3b5bd6', '#3fa0dc', '#58c9a0', '#ffd23e', '#ff8a2e'], PAPER = '#fffaf0', SUN = '#ffc93e', SUN1 = '#ffe89a';

  /** Somebody's face from the front. o.turn slides what is on it round to one side; o.glasses, o.beard, o.scarf, o.dim for the dark. */
  function face(x, y, k, o = {}) {
    const P = (u, v) => [x + u * k, y + v * k], D = o.dim, c = (a, b) => (D ? b : a), S = (L, q) => px.poly(L.map(([u, v]) => P(u, v)), q), el = (u, v, a, b, q) => px.ellipse(x + u * k, y + v * k, a * k, b * k, q), m = (o.turn ?? 0) * 5, far = (e) => (e * m > 0 ? Math.abs(m) * 0.3 : 0), skin = c(SK, '#4a4560'), skin2 = c(SK2, '#383550'), hair = c(HAIR, '#1c1a30');
    px.outlined(() => { S([[-6, 14], [6, 14], [6, 22], [-6, 22]], skin2); S([[-6, 19], [6, 19], [19, 24], [22, 44], [-22, 44], [-19, 24]], c(TOP, '#27405a')); }); if (!D) S([[-19, 24], [-15, 23], [-18, 44], [-22, 44]], TOP1);
    px.outlined(() => { if (m < 3) el(15 + Math.min(0, m) * 0.3, 1, 3, 4, skin); if (m > -3) el(-15 + Math.max(0, m) * 0.3, 1, 3, 4, skin); el(0, 0, 15, 17, skin); }); px.outlined(() => { el(0, -11, 15.4, 8, hair); S([[-15.6, -10], [-10 + m * 0.3, -8], [-15, 3]], hair); S([[15.6, -10], [10 + m * 0.3, -8], [15, 3]], hair); }); el(-4 + m, -15, 7, 2, c(HAIR1, '#2b2844'));
    if (o.beard) { S([[-14.6, -1], [-12.6, 4], [-9, 8], [-4, 8.6], [4, 8.6], [9, 8], [12.6, 4], [14.6, -1], [13.4, 8], [9.6, 14], [4, 17], [-4, 17], [-9.6, 14], [-13.4, 8]], HAIR); for (const [u, v] of [[-10, 9], [-7, 13], [-2, 15], [3, 14], [7, 12], [10, 8]]) { const p = P(u, v); px.rect(R(p[0]), R(p[1]), 1, 2, HAIR1); } el(0, 11.2, 4.4, 1.7, skin); }
    for (const e of [-1, 1]) { const u = e * (6.4 - far(e) * 0.8) + m, w = 3.4 - far(e); el(u, 1, w, 2.8, c(EYE, '#8f96c4')); el(u + m * 0.16, 1, 2, 2.2, c(IRIS, '#2a2742')); const p = P(u + m * 0.16, 1); if (k > 1.3) px.ellipse(p[0], p[1], k, 1.1 * k, K); else px.rect(R(p[0] - 0.5), R(p[1] - 0.5), 2, 2, K); const a = P(u - w, -4.2), b = P(u + w, -4.2); px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), hair, k > 0.9 ? 2 : 1); }
    S([[-1.4 + m, 3], [1.4 + m, 3], [2.6 + m * 1.3, 7.4], [-2.4 + m * 1.3, 7.4]], skin2); if (!o.beard) px.rect(R(x + (m - 3.4) * k), R(y + 11 * k), R(7 * k), 1, c(LIP, '#2a2742')); else px.rect(R(x + (m - 2.6) * k), R(y + 11.4 * k), R(5.4 * k), 1, LIP);
    if (o.glasses) { for (const e of [-1, 1]) { const u = e * 6.6 + m; for (let i = 0; i < 40; i++) { const a = (i * Math.PI) / 20, p = P(u + 5 * Math.cos(a), 1 + 4.4 * Math.sin(a)); px.set(R(p[0]), R(p[1]), K); } } const a = P(-2 + m, 0), b = P(2 + m, 0); px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), K); }
    if (o.scarf) { px.outlined(() => S([[-15.6, 4], [15.6, 4], [15, 14], [18, 22], [-18, 22], [-15, 14]], '#c94f7c')); for (const v of [9, 14, 19]) px.line(R(x - 14 * k), R(y + v * k), R(x + 14 * k), R(y + (v - 1) * k), '#e58aac'); }
  }
  /** How far forward each part of a face stands, 0 to 4: the tip of the nose most, the eye sockets and the edges least. */
  function depth(u, v) { const q = Math.hypot(u / 15, v / 17); let d = 3.3 - 3 * q ** 2.4; d += 1.9 * Math.exp(-((u / 2.4) ** 2) - ((v - 5) / 4) ** 2); for (const e of [-1, 1]) d -= 2.2 * Math.exp(-(((u - e * 6.4) / 3.4) ** 2) - ((v - 1) / 3) ** 2); d += 1.9 * Math.exp(-((u / 4.4) ** 2) - ((v - 14) / 3) ** 2); return Math.max(0, Math.min(4, R(d))); }
  /** The dots, out from the nose as far as shown (0 to 1), each the colour of how near it is; turn is how far round the face is, and flat gives them all one colour. None is drawn over an eye, so that it stays an eye. */
  function dots(x, y, k, shown, o = {}) { if (shown <= 0) return; const m = (o.turn ?? 0) * 5, step = 3 / k; for (let v = -16; v <= 16; v += step) for (let u = -15 + (R(v / step) % 2 ? step / 2 : 0); u <= 15; u += step) { if (Math.hypot(u / 14.6, v / 16.6) > 1 || Math.hypot((u - m) / 17, (v - 5) / 21) > shown * 1.4 || (!o.flat && [-1, 1].some((e) => Math.hypot((u - e * 6.4 - m) / 4, (v - 1) / 3.2) < 1))) continue; const X = R(x + u * k), Y = R(y + v * k), c = DEPTH[o.flat ? 2 : depth(u - m, v)]; px.set(X, Y, c); if (k > 1.1) { px.set(X + 1, Y, c); px.set(X, Y + 1, c); px.set(X + 1, Y + 1, c); } } }
  /** A phone seen edge on, held up in a hand: its glass and its sensor on the side d points to. */
  function edge(x, y, h, d, glow, o = {}) { const c = (a, b) => (o.dim ? b : a); px.outlined(() => px.rect(x - 2, y, 4, h, o.dim ? '#5a6488' : CASE)); px.rect(d > 0 ? x + 2 : x - 3, y + 2, 1, h - 4, glow); px.rect(d > 0 ? x + 1 : x - 3, y + 3, 2, 2, NO); const P = (L) => L.map(([u, v]) => [x + d * u, y + h + v]); px.outlined(() => { px.poly(P([[-20, 24], [-9, -6], [0, 0], [-6, 26]]), c(TOP, '#27405a')); }); px.outlined(() => px.poly(P([[-9, -10], [-4, -14], [-1, -13], [3, -11], [3, -1], [-3, 2], [-9, -2]]), c(SK, '#5d5878'))); for (const v of [-8, -5]) px.rect(d > 0 ? x : x - 4, y + h + v, 4, 1, c(SK2, '#383550')); }
  function phone(x, y, w, h, c = SCR) { px.outlined(() => px.rect(R(x - w / 2), R(y - h / 2), w, h, CASE)); px.rect(R(x - w / 2) + 1, R(y - h / 2) + 2, w - 2, h - 4, c); px.set(R(x), R(y - h / 2) + 1, '#9fc4ff'); }
  function lock(x, y, open, c) { px.outlined(() => { px.rect(x - 4, y, 9, 7, c); }); const u = open ? 4 : 0; px.line(x - 2 + u, y - 1, x - 2 + u, y - 4, c); px.line(x - 1 + u, y - 5, x + 1 + u, y - 5, c); px.line(x + 2 + u, y - 4, x + 2 + u, open ? y - 3 : y - 1, c); px.rect(x, y + 2, 1, 3, K); }
  function tick(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y, x - k, y + 2 * k, GO, 2); px.line(x - k, y + 2 * k, x + 4 * k, y - 4 * k, GO, 2); }); }
  function cross(x, y, k = 1) { px.outlined(() => { px.line(x - 3 * k, y - 3 * k, x + 3 * k, y + 3 * k, NO, 2); px.line(x + 3 * k, y - 3 * k, x - 3 * k, y + 3 * k, NO, 2); }); }
  /** Rays from the phone to the face, a few dots long each. */
  function rays(x0, y0, x1, ys, shown) { for (const y1 of ys) for (let i = 0; i < 9; i++) { const f = (i / 9 + sec * 0.35) % 1; if (f < shown) px.rect(R(x0 + (x1 - x0) * f), R(y0 + (y1 - y0) * f), 1, 1, '#c2456a'); } }
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'], digit = (n, x, y, c) => { for (let i = 0; i < 15; i++) if (DIG[n][i] === '1') px.set(x + (i % 3), y + Math.floor(i / 3), c); };

  if (scene === 0) {
    // it looks at you, and opens
    px.rect(0, 0, 107, 61, WALL); for (let u = 8; u < 107; u += 14) px.rect(u, 17, 1, 44, WALL1); const g = E(0.08, 0.5), ok = t > 0.6; face(80, 39, 1.02, { turn: -1.1 }); dots(80, 39, 1.02, g, { turn: -1.1 }); rays(38, 27, 64, [28, 36, 44, 52], E(0.04, 0.2)); edge(34, 23, 30, 1, ok ? GO : '#9fc4ff'); px.outlined(() => px.ellipse(14, 34, 9, 9, ok ? '#cdeedd' : SCR)); lock(14, 33, ok, ok ? GO : '#ffffff'); px.rect(0, 0, 107, 17, '#3a3f78'); return;
  }
  if (scene === 1) {
    // thousands of dots, each the colour of how near it is
    px.rect(0, 0, 107, 61, WALL); face(38, 31, 1.56, { turn: 0.8 }); dots(38, 31, 1.56, E(0.06, 0.62), { turn: 0.8 }); rays(90, 31, 62, [21, 31, 41, 51], E(0.04, 0.16)); edge(94, 26, 27, -1, '#9fc4ff'); for (let i = 0; i < 5; i++) px.outlined(() => px.rect(74 + i * 6, 14, 5, 4, DEPTH[4 - i])); px.label('near', 77, 9); px.label('far', 101, 9); return;
  }
  if (scene === 2) {
    // the shape becomes numbers in a locked box, dot by dot; the photo is not kept
    px.rect(0, 0, 107, 61, WALL); face(18, 26, 0.86); dots(18, 26, 0.86, 1); const g = E(0.08, 0.6);
    px.outlined(() => px.poly([[35, 27], [41, 27], [41, 24], [46, 29], [41, 34], [41, 31], [35, 31]], GO)); px.outlined(() => px.rect(50, 14, 31, 33, CASE)); px.rect(52, 16, 27, 29, SCR); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const n = r * 6 + c; if (n / 24 > g) continue; digit((n * 7 + 3) % 10, 54 + c * 4, 17 + r * 7, DEPTH[(n * 3) % 5]); } if (g < 1) for (let j = 0; j < 4; j++) { const n = Math.floor(g * 24) + j, q = 1 - (j + 1 - ((g * 24) % 1)) / 4; if (n > 23) continue; const u = 14 + ((n * 5) % 9), v = 18 + ((n * 7) % 18); px.outlined(() => px.rect(R(u + (54 + (n % 6) * 4 - u) * q), R(v + (18 + Math.floor(n / 6) * 7 - v) * q - 6 * Math.sin(Math.PI * q)), 2, 2, DEPTH[(n * 3) % 5])); }
    if (t > 0.62) lock(65, 7, false, SUN); const s = E(0.5, 0.64); if (s > 0) { px.outlined(() => px.rect(86, 18, 18, 23, PAPER)); px.rect(88, 20, 14, 15, '#9cc6ee'); px.outlined(() => px.ellipse(95, 28, 4, 4.6, SK)); px.rect(91, 22, 9, 3, HAIR); px.rect(93, 28, 1, 1, K); px.rect(97, 28, 1, 1, K); px.rect(90, 33, 11, 2, TOP); if (t > 0.66) cross(95, 29, 2); }
    px.label('numbers', 62, 53); if (t > 0.66) px.label('not a photo', 92, 53); return;
  }
  if (scene === 3) {
    // in the dark, the same dots
    px.rect(0, 0, 107, 61, '#12172e'); px.outlined(() => px.rect(4, 5, 19, 20, '#27305a')); px.ellipse(15, 13, 4, 4, '#f4f0d0'); px.ellipse(13, 12, 3.4, 3.4, '#27305a'); px.rect(13, 5, 1, 20, K); for (const [u, v] of [[7, 9], [8, 20], [20, 21]]) px.set(u, v, '#ffffff'); { const c = E(0.06, 0.2); px.poly([[41, 27], [41 + 20 * c, 27 - 17 * c], [41 + 20 * c, 28 + 21 * c], [41, 29]], '#1c2548'); } face(76, 30, 1.2, { dim: true, turn: -1.1 }); dots(76, 30, 1.2, E(0.1, 0.5), { turn: -1.1 }); rays(42, 28, 58, [16, 26, 36, 46], E(0.06, 0.2)); const ok = t > 0.58; edge(38, 23, 28, 1, ok ? GO : '#9fc4ff', { dim: true }); px.outlined(() => px.ellipse(14, 42, 8, 8, ok ? '#cdeedd' : SCR1), '#6a78a8'); lock(14, 41, ok, ok ? GO : '#ffffff'); return;
  }
  if (scene === 4) {
    // near enough: glasses, a beard, a turn of the head
    px.rect(0, 0, 107, 61, WALL); px.rect(36, 0, 35, 61, WALL1); const on = [0.04, 0.26, 0.48]; for (let i = 0; i < 3; i++) { const x = 18 + i * 35.5, o = [{ glasses: true }, { beard: true }, { turn: 1.4 }][i]; face(x, 22, 0.78, o); if (t > on[i]) dots(x, 22, 0.78, E(on[i], on[i] + 0.2), o); px.rect([0, 36, 72][i], 43, 35, 18, i === 1 ? WALL1 : WALL); if (t > on[i] + 0.22) tick(R(x), 53, 1.3); } px.rect(35, 0, 1, 61, K); px.rect(71, 0, 1, 61, K); return;
  }
  if (scene === 5) {
    // a photo is flat, so every dot is as near as the next
    px.rect(0, 0, 54, 61, WALL); px.rect(54, 0, 53, 61, WALL1); const g = E(0.06, 0.4); px.outlined(() => { px.poly([[-2, 62], [-2, 48], [4, 46], [7, 62]], TOP); px.poly([[44, 62], [46, 46], [52, 48], [52, 62]], TOP); }); px.outlined(() => px.rect(7, 11, 38, 40, PAPER)); px.rect(10, 14, 32, 31, '#9cc6ee'); const old = []; for (let j = 0; j < 61; j++) for (let i = 0; i < 54; i++) if (i < 10 || i > 41 || j < 14 || j > 44) old.push([i, j, px.get(i, j)]); face(26, 29, 0.78); for (let j = 15; j < 15 + 30 * g; j += 3) for (let i = 11 + (j % 2) * 2; i < 42; i += 3) px.set(i, j, DEPTH[2]); for (const [i, j, c] of old) px.set(i, j, c); for (let i = 0; i < 4; i++) for (const x of [4, 42]) px.outlined(() => px.rect(x, 33 + i * 4, 6, 3, SK));
    face(78, 32, 0.94); dots(78, 32, 0.94, E(0.3, 0.6)); px.rect(53, 0, 1, 61, K); if (t > 0.44) cross(47, 13, 1.3); if (t > 0.64) tick(97, 14, 1.2); px.label('flat photo', 24, 5); px.label('real face', 76, 5); return;
  }
  // sun in its eyes and a scarf on: it stays shut, and the PIN opens it
  px.rect(0, 0, 107, 61, '#bfe3f5'); px.rect(0, 50, 107, 11, '#7fbf6a'); px.outlined(() => px.ellipse(9, 9, 6, 6, SUN)); px.ellipse(7, 7, 3, 3, SUN1); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + sec * 0.1; px.line(R(9 + 8 * Math.cos(a)), R(9 + 8 * Math.sin(a)), R(9 + 11 * Math.cos(a)), R(9 + 11 * Math.sin(a)), SUN); } face(33, 33, 0.9, { scarf: true });
  const typed = Math.min(4, Math.floor(E(0.3, 0.66) * 4.99)), ok = t > 0.72; px.outlined(() => { px.poly([[60, 66], [58, 44], [62, 40], [98, 40], [102, 44], [100, 66]], SK); }); phone(80, 30, 36, 57, ok ? '#cdeedd' : SCR); lock(88, 9, ok, ok ? GO : '#ffffff'); px.label('PIN', 71, 10); for (let i = 0; i < 4; i++) px.outlined(() => px.rect(70 + i * 6, 18, 3, 3, i < typed ? SUN : SCR), i < typed ? SUN : '#8fa0cc'); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const n = r * 3 + c, hit = !ok && typed < 4 && n === [4, 1, 8, 6][typed] && t > 0.28; if (r === 3 && c !== 1) continue; px.rect(66 + c * 10, 25 + r * 8, 9, 7, hit ? SUN : '#e3e9f4'); digit(r === 3 ? 0 : n + 1, 69 + c * 10, 26 + r * 8, K); }
  for (let i = 0; i < 3; i++) px.outlined(() => px.rect(97, 44 + i * 5, 4, 4, SK)); if (t > 0.06 && !ok) cross(54, 22, 1.4);
}
