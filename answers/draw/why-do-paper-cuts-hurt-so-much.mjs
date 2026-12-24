// "Why do paper cuts hurt so much?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do paper cuts hurt so much?', title = 'PAPER CUTS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Paper cuts hurt so much because paper tears your skin, rather than slicing it cleanly, and your fingertips are full of nerves.',
  'Your fingers feel touch especially well. They pack in far more nerve endings than your back or your legs do.',
  'A knife slides through softly. Paper drags and frays skin, like a tiny saw through a ripe tomato, leaving a ragged tear.',
  'That ragged tear stays open and exposes the nerves underneath. So even a small movement, or dry air, brushes straight against them.',
  'And because the cut is shallow, it does not bleed much or seal itself quickly. You keep bending the finger, so it keeps reopening.',
  'That is why they sting for so long. Press it closed, keep it clean, and let the skin heal without bending it.'
];
export const seconds = [6.8, 6, 8.5, 7.9, 7.3, 7.2];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const S = '#d79a6c', S1 = '#edbd94', S2 = '#b87a4e', S3 = '#9a6039', NAIL = '#f7dccb', NAIL2 = '#e3b9a2';
  const IN = '#ec9a8c', IN2 = '#d97a70', IN3 = '#f5b7aa', CUT = '#a8262b', CUT2 = '#d9454a';
  const NV = '#ffd23f', NV2 = '#fff3b8', HOT = '#ff5a1f', PAPER = '#ffffff', PAPER2 = '#dfe5ee', PAPER3 = '#b9c4d4', BG = '#2f6f8f', BG2 = '#3a7f9f', BG3 = '#27607d', PULL = '#ffe27a';
  const N = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  function back() { px.rect(0, 0, 107, 61, BG); px.rect(0, 44, 107, 17, BG3); px.rect(0, 43, 107, 1, BG2); }

  // ---------- one finger, from the side, the hand it belongs to at the left ----------
  function fist(y, w) {   // the back of the hand, and the other fingers folded under it, each with its nail; y is the foot of the pointing finger
    for (let i = 2; i >= 0; i--) { const x = w - i * 5, q = y + 5 + i * 9; px.outlined(() => { px.rect(-4, q - 5, x, 10, i % 2 ? S2 : S); px.ellipse(x - 5, q, 6, 5, i % 2 ? S2 : S); }); px.outlined(() => px.rect(x - 17, q - 2, 6, 5, NAIL), S3); px.line(x - 3, q - 2, x - 3, q + 2, S3); }
  }
  function finger(tip, y, r) {
    fist(y + r, tip - 32); px.outlined(() => px.poly([[-4, y - r - 6], [12, y - r - 4], [24, y - r], [24, y + r], [-4, y + r]], S));
    px.outlined(() => { px.rect(-4, y - r, tip - r + 4, 2 * r + 1, S); px.ellipse(tip - r, y, r, r, S); });
    px.rect(0, y - r + 1, tip - r, 2, S1); for (let k = 0; k < 4; k++) { const e = Math.sqrt(Math.max(0, r * r - (r - 1 - k) ** 2)); px.rect(0, y + r - k, tip - r + R(e) - 1, 1, k < 2 ? S3 : S2); }
    px.poly([[tip - 19, y - r - 1], [tip - 7, y - r], [tip - 1, y - r + 5], [tip - 1, y - r + 8], [tip - 18, y - r + 3]], NAIL); px.line(tip - 19, y - r + 3, tip - 1, y - r + 9, S3); px.line(tip - 20, y - r, tip - 19, y - r + 3, S3); px.line(tip - 19, y - r - 1, tip - 8, y - r - 1, K); px.rect(tip - 17, y - r + 1, 9, 1, '#ffffff');
    const j = tip - 34; for (const d of [-2, 1]) { px.line(j + d, y - r + 1, j + d, y - r + 4, S2); px.line(j + d, y + r - 5, j + d, y + r - 1, S3); }
  }
  // a nerve: a stem with twigs to the endings; heat 0 to 1 turns it from yellow to orange
  function nerve(x0, y0, ends, heat, flow) {
    ends.forEach(([x, y], i) => { const mx = (x0 + x) / 2 + (i % 2 ? 2 : -2), c = heat > (i + 1) / (ends.length + 1) ? HOT : NV; px.line(x0, y0, R(mx), R((y0 + y) / 2 + (y0 === y ? 1 : 0)), c, 1); px.line(R(mx), R((y0 + y) / 2 + (y0 === y ? 1 : 0)), x, y, c, 1); px.rect(x - 1, y - 1, 2, 2, c === HOT ? '#ffffff' : NV2);
      if (flow && c === HOT) { const u = 1 - (sec * 0.8 + i * 0.37) % 1; px.rect(R(x0 + (x - x0) * u), R(y0 + (y - y0) * u), 2, 2, '#ffffff'); } });
  }
  function paper(x, y) {   // a sheet held level, its near edge at x, y, going off up and to the right
    px.outlined(() => px.poly([[x, y], [x + 16, y - 20], [x + 90, y - 20], [x + 90, y + 4]], PAPER));
    px.poly([[x + 1, y], [x + 90, y + 3], [x + 90, y + 5], [x, y + 1]], PAPER3);
    for (let i = 0; i < 4; i++) px.line(x + 11 + i * 3, y - 3 - i * 4, x + 90, y - 2 - i * 4, i % 2 ? PAPER2 : '#a9cdea');
  }

  if (scene === 0) {
    // a sheet of paper slides over the fingertip; under the skin the nerves there are packed close, and light up
    px.rect(0, 0, 107, 61, BG); px.rect(0, 0, 107, 17, '#8a2f3a'); const go = E(0.06, 0.34), sting = E(0.36, 0.6);
    const tip = 72, y = 41, r = 14; finger(tip, y, r);
    // cut away along its length: one nerve, branching to many ends in the tip
    const win = (c, k) => { px.rect(16, y - 5 - k, tip - 30, 13 + 2 * k, c); px.ellipse(16, y + 1, 5 + k, 6 + k, c); px.ellipse(tip - 14, y + 1, 9 + k, 6 + k, c); }; win(S3, 1); win(IN, 0); px.rect(16, y + 5, tip - 32, 2, IN2);
    const hue = (k) => (sting > k ? HOT : NV), arm = (pts, k) => { for (let i = 1; i < pts.length; i++) px.line(...pts[i - 1], ...pts[i], hue(k)); const [a, b] = pts[pts.length - 1]; px.rect(a, b, 2, 2, sting > k ? '#ffffff' : NV2); };
    px.line(12, y + 1, 38, y + 1, hue(0.85), 2);
    arm([[38, y + 1], [46, y - 1], [54, y - 1], [61, y - 3]], 0.3); arm([[38, y + 2], [46, y + 2], [56, y + 1], [64, y + 1]], 0.2); arm([[46, y + 2], [54, y + 4], [61, y + 4]], 0.4); arm([[46, y - 1], [52, y - 4]], 0.55); arm([[54, y - 1], [57, y - 4]], 0.45); arm([[56, y + 1], [60, y - 1]], 0.35); arm([[46, y + 2], [50, y + 5]], 0.6); arm([[42, y + 2], [43, y + 5]], 0.7); arm([[42, y], [45, y - 4]], 0.65);
    if (sting > 0.9) for (let i = 0; i < 3; i++) { const u = (sec * 0.7 + i / 3) % 1; px.rect(R(60 - 50 * u), y + 1, 2, 2, '#ffffff'); }
    const reach = R(26 * (1 - go)), saw = go >= 1 && t < 0.42 ? R(Math.sin(sec * 9)) : 0, back0 = R(3 * E(0.42, 0.5));
    if (go >= 1) { px.line(tip - 1, y - 4, tip - 5, y + 1, CUT); px.line(tip, y - 3, tip - 4, y + 2, CUT2); }
    paper(tip - 3 + reach + saw + back0, y + 1);
    if (sting > 0.5) for (const [a, b, c, d] of [[tip - 20, y - 17, tip - 21, y - 21], [tip - 9, y - 17, tip - 8, y - 21], [tip - 20, y + 16, tip - 21, y + 19], [tip - 9, y + 16, tip - 8, y + 19]]) px.line(a, b, c, d, PULL, 2);
    return;
  }
  if (scene === 1) {
    // as many endings as there are: crowded in a fingertip, far apart on a back
    back(); const a = E(0.12, 0.45), b = E(0.5, 0.75);
    // an open hand: thumb and four fingers, the pads of their ends full
    const F = [[13, 12, 34], [22, 6, 34], [31, 5, 34], [40, 9, 34]];
    px.outlined(() => { for (const [x, y0, y1] of F) { px.ellipse(x, y0 + 3, 4, 4, S); px.rect(x - 4, y0 + 3, 9, y1 - y0, S); } px.poly([[9, 32], [45, 32], [45, 44], [38, 64], [16, 64], [9, 50]], S); px.poly([[43, 48], [50, 34], [52, 30], [56, 31], [56, 36], [50, 50], [42, 58]], S); });
    for (const [x, y0] of F) { px.rect(x - 4, y0 + 4, 1, 26, S1); px.rect(x + 4, y0 + 4, 1, 26, S2); px.rect(x - 3, y0 + 13, 7, 1, S2); px.rect(x - 3, y0 + 21, 7, 1, S2); }
    px.line(14, 45, 38, 38, S2); px.line(14, 52, 34, 47, S2); px.line(20, 60, 30, 48, S2);
    const dot = (x, y) => { px.rect(x, y, 2, 2, NV); px.set(x, y, '#ffffff'); }, all = [];
    for (const [x, y0] of F) for (let j = 0; j < 5; j++) for (let i = 0; i < (j === 0 ? 2 : 3); i++) all.push([x - 3 + i * 3 + (j === 0 ? 1 : 0) - (j % 2 ? 0 : 0), y0 + 1 + j * 3 - (j === 0 ? 0 : 1)]);
    for (const [x, y] of [[52, 31], [50, 34], [53, 34], [55, 32], [49, 37], [52, 37], [55, 36], [48, 40], [51, 40], [54, 39]]) all.push([x, y]);
    for (const [x, y] of [[12, 30], [22, 29], [31, 30], [40, 30], [18, 41], [30, 38], [40, 44], [24, 53]]) all.push([x, y]);
    all.forEach(([x, y], i) => { if (a > i / all.length) dot(x, y); });
    // somebody's back, at the seaside
    px.outlined(() => { px.poly([[62, 66], [63, 38], [68, 32], [77, 28], [89, 28], [98, 32], [103, 38], [104, 66]], S); px.rect(77, 18, 12, 12, S); });
    px.outlined(() => { px.ellipse(83, 11, 12, 12, '#3a241b'); px.ellipse(70, 13, 2, 3, S); px.ellipse(96, 13, 2, 3, S); }); px.rect(77, 4, 6, 1, '#5a3a2c'); px.rect(77, 24, 12, 3, S2);
    px.rect(83, 34, 1, 27, S2); px.line(70, 42, 75, 49, S2); px.line(96, 42, 91, 49, S2); px.rect(64, 40, 2, 21, S1); px.rect(100, 40, 3, 21, S2);
    [[71, 37], [94, 38], [78, 46], [89, 55], [70, 57]].forEach(([x, y], i) => { if (b > i / 6) dot(x, y); });
    return;
  }
  // a block of skin cut through: the skin on top, the flesh under it. gap(y) is how wide it is open at each row, or 0
  function block(x0, x1, y0, cx, gap) {
    px.outlined(() => { for (let y = y0; y < 64; y++) for (let x = x0; x <= x1; x++) if (!gap || Math.abs(x + 0.5 - cx - gap(y)[1]) > gap(y)[0]) px.set(x, y, y < y0 + 3 ? S1 : y < y0 + 8 ? S : IN); });
    for (let x = x0; x <= x1; x += 1) { const y = y0 + 8 + R(Math.sin(x * 0.7) * 1); if (!gap || Math.abs(x + 0.5 - cx - gap(y)[1]) > gap(y)[0] + 1) px.rect(x, y, 1, 2, IN2); }
    for (let i = 0; i < 9; i++) { const x = x0 + 4 + N(i, 1) * (x1 - x0 - 8), y = y0 + 14 + N(i, 2) * (46 - y0); if (y < 58 && (!gap || Math.abs(x - cx) > gap(y)[0] + 4)) px.rect(R(x), R(y), 2, 1, IN3); }
  }
  if (scene === 2) {
    // a knife slides straight through a ripe tomato and leaves it flat; the edge of paper drags to and fro on a finger and leaves a rough tear
    back(); const k = E(0.03, 0.24), lift = E(0.24, 0.34), p = E(0.38, 0.84);
    px.rect(0, 0, 107, 27, '#f3e4c8'); px.rect(0, 22, 107, 5, '#b9835a'); px.rect(0, 22, 107, 1, '#d5a478'); px.rect(0, 27, 107, 1, K);
    const T = '#e0443f', T2 = '#b52d2d', T1 = '#ff8a78', cx = 22, half = (cy, up, x0) => { for (let y = 0; y <= 9; y++) { const w = R(13 * Math.sqrt(1 - (y / 9.6) ** 2)); px.rect(x0 - w, up ? cy - y : cy + y, 2 * w + 1, 1, T); } };
    px.outlined(() => half(12, false, cx)); px.rect(cx - 8, 20, 17, 1, T2);
    if (lift > 0) { px.outlined(() => px.ellipse(cx, 12, 13, 3, '#f7a08c')); px.ellipse(cx, 12, 11, 2, '#ee6a58'); for (const [a, b] of [[-7, 0], [-3, 1], [2, -1], [6, 0]]) px.rect(cx + a, 12 + b, 2, 1, '#ffe9a0'); }
    const ux = cx + R(29 * lift), uy = 11 + R(9 * lift) - R(6 * Math.sin(lift * Math.PI)); px.outlined(() => half(uy, true, ux)); px.rect(ux - 8, uy - 5, 3, 2, T1); px.rect(ux - 5, uy - 7, 3, 1, T1); px.outlined(() => { px.rect(ux - 4, uy - 10, 9, 2, '#4f9a3c'); px.rect(ux, uy - 12, 2, 2, '#4f9a3c'); });
    { const back1 = E(0.2, 0.3), a = R(44 - 38 * k + 62 * back1), y = R(12 + 6 * back1);   // the knife: through, and then laid down beside it
      px.outlined(() => { px.poly([[a, y], [a + 4, y - 3], [a + 24, y - 3], [a + 24, y + 1], [a + 2, y + 1]], '#dbe2ea'); px.rect(a + 24, y - 4, 40, 6, '#3a2a24'); }); px.rect(a + 5, y - 2, 18, 1, '#ffffff'); }
    if (lift > 0.9) px.label('clean cut', 86, 7);
    px.outlined(() => { px.poly([[-4, 36], [8, 36], [16, 38], [16, 60], [8, 66], [-4, 66]], S); px.rect(6, 38, 78, 20, S); px.poly([[84, 38], [96, 41], [100, 45], [100, 51], [96, 55], [84, 58]], S); });
    px.rect(16, 39, 68, 1, S1); px.rect(16, 56, 70, 2, S2); px.outlined(() => px.poly([[82, 42], [94, 42], [97, 45], [97, 51], [94, 54], [82, 54], [80, 51], [80, 45]], NAIL), S3); px.rect(94, 44, 3, 9, '#ffffff'); px.rect(81, 46, 2, 5, '#fff1e8');
    if (p > 0.6) px.label('ragged tear', 78, 33);
    const go = 74 - 34 * p, wob = p > 0 && p < 1 ? 3 * Math.sin(sec * 7) : 0, qx = R(go + wob);
    for (let x = 74; x > R(go); x--) { const m = 48 + [0, 1, 1, 0, -1, -2, -1, 0, 2, 1][(x >> 1) % 10], w = 1 + [1, 2, 1, 0, 2, 1][(x >> 1) % 6]; px.rect(x, m - w - 1, 1, 2 * w + 3, S2); px.rect(x, m - w, 1, 2 * w + 1, IN2); px.rect(x, m, 1, 1, CUT); if (x === 47 || x === 62) px.line(x, m - w - 1, x + 3, m - w - 3, S1); if (x === 54 || x === 69) px.line(x, m + w + 1, x + 2, m + w + 3, S1); }
    if (t > 0.34) { const y = 48, qq = qx - R(80 * (1 - E(0.34, 0.4))), W = 100; px.outlined(() => { px.poly([[qq, y - 2], [qq - 5, y - 17], [qq - W, y - 19], [qq - W, y - 6]], PAPER); for (let x = 0; x < W; x++) px.rect(qq - x, y - 4 - R(x * 4 / W), 1, 4 + [1, 0, 2, 0, 1, 2, 0][x % 7], PAPER); }); for (let i = 0; i < 3; i++) px.line(qq - 3 - i, y - 6 - i * 4, qq - W, y - 9 - i * 4, '#a9cdea'); px.line(qq - 12, y - 17, qq - 9, y - 5, '#f0a0a0'); }
    return;
  }
  if (scene === 3) {
    // the tear stands open with the nerves' ends bare in it, and moving air brushes them
    px.rect(0, 0, 107, 61, '#f8eed8'); const air = E(0.4, 0.55), torn = (y) => [y < 52 ? Math.max(1.5, 17 * (1 - (y - 20) / 34)) + (y > 45 ? 0 : [2, -1, 1, -2, 1.5, 0][((y / 3 | 0) * 5) % 6]) : -1, y > 45 ? 0 : [0, 2, -2, 1, 0, -1][((y / 3 | 0) * 5) % 6]];
    block(-2, 109, 20, 53, torn);
    const hot = E(0.5, 0.8);
    const bare = [[-1, 32], [-1, 38], [-1, 44], [1, 32], [1, 38], [1, 44]].map(([d, y]) => [R(53 + torn(y)[1] + d * (torn(y)[0] - 1)), y]);   // right out in the open
    nerve(6, 58, [...bare.slice(0, 3), [22, 40]], hot, true); nerve(100, 58, [...bare.slice(3), [84, 40]], hot, true);
    if (air > 0) for (let i = 0; i < 4; i++) for (let x = 0; x < 107 * air; x++) { const w = Math.max(0, 1 - Math.abs(x - 53) / 26), dip = w * w * (3 - 2 * w), y = 4 + i * 4 + dip * (6 + i * 7); if ((x + 200 - R(sec * 14) + i * 9) % 26 < 19) px.set(x, R(y + Math.sin(x * 0.12 + i) * 0.8), i === 3 ? '#3f8fbf' : '#7fb4d3'); }
    if (air > 0.5) px.label('dry air', 16, 6); px.label('nerves', 92, 54);
    return;
  }
  if (scene === 4) {
    // each time the finger bends, the cut over its joint is pulled open again
    back(); const c1 = E(0.12, 0.3) - E(0.36, 0.5) + E(0.58, 0.8), a = c1 * 0.8, jx = 56, jy = 26, r = 9;
    const at = (d, h, q = 0) => [R(jx + q + d * Math.cos(a) - h * Math.sin(a)), R(jy + d * Math.sin(a) + h * Math.cos(a))];
    // a hand from the side, closing and opening: the next finger behind, then this one, and the thumb below
    px.outlined(() => { px.poly([at(-4, -r, 6), at(34, -r + 2, 6), at(34, r - 3, 6), at(-4, r, 6)], S2); const [ex, ey] = at(34, 0, 6); px.ellipse(ex, ey, r - 2, r - 2, S2); });
    px.outlined(() => px.poly([[-4, jy - r - 6], [12, jy - r - 4], [24, jy - r], [30, jy + r], [26, 66], [-4, 66]], S));
    { const up = R(4 * c1); px.outlined(() => { px.poly([[8, 44], [24, 43], [44, 47 - up], [44, 57 - up], [22, 62], [8, 62]], S); px.ellipse(45, 52 - up, 7, 5, S); }); px.poly([[41, 48 - up], [48, 48 - up], [51, 51 - up], [41, 51 - up]], NAIL); px.line(41, 52 - up, 50, 52 - up, S3); px.line(26, 58, 40, 56 - up, S2); }
    px.outlined(() => { px.rect(-4, jy - r, jx + 4, 2 * r + 1, S); px.ellipse(jx, jy, r, r, S); px.poly([at(0, -r), at(28, -r + 1), at(28, r - 1), at(0, r)], S); const [ex, ey] = at(28, 0); px.ellipse(ex, ey, r - 1, r - 1, S); });
    px.rect(-4, jy - 5, 30, r + 6, S); px.rect(0, jy - r + 1, jx - 8, 2, S1); px.rect(28, jy + r - 2, jx - 34, 2, S2); { const [x0, y0] = at(6, r - 2), [x1, y1] = at(28, r - 3); px.line(x0, y0, x1, y1, S2, 2); }
    px.poly([at(22, -r), at(34, -r + 2), at(39, -r + 7), at(38, -r + 9), at(22, -r + 5)], NAIL); { const [x0, y0] = at(22, -r + 5), [x1, y1] = at(38, -r + 9); px.line(x0, y0, x1, y1, NAIL2); }
    const w = 1 + 4 * c1, tilt = R(3 * c1), skin = [S, S1, S2]; for (let q = -7; q <= 7; q++) { let y0 = jy - r - 2; while (y0 < jy && !skin.includes(px.get(jx + q + tilt, y0))) y0++; for (let d = 0; d < 5; d++) { const h = w * (1 - d / 5); if (Math.abs(q) <= h + 1) px.set(jx + q + tilt, y0 + d, Math.abs(q) > h ? S3 : d < 1 || h < 2 ? CUT : IN2); } }
    if (c1 > 0.25) { const L = R(4 + 6 * c1), y = 11; for (const d of [-1, 1]) { const x = R(jx + tilt + d * (w + 4)); px.rect(Math.min(x, x + d * L), y - 1, L + 1, 2, PULL); for (let i = 0; i <= 3; i++) px.rect(x + d * (L + 4 - i), y - 1 - i, 1, 2 * i + 2, PULL); } }
    return;
  }
  // scene 5: the whole hand; its cut pressed closed, rinsed clean, and covered so that it can rest
  back(); const press = E(0.04, 0.12) - E(0.34, 0.4), water = E(0.4, 0.46) - E(0.58, 0.63), on = E(0.65, 0.8), open = 1 - E(0.1, 0.3), fx = 64, cy = 27;
  const F = [[22, 20], [36, 11], [50, 8], [fx, 13]];
  px.outlined(() => { for (const [x, y0] of F) { px.ellipse(x, y0 + 5, 6, 6, S); px.rect(x - 6, y0 + 5, 13, 40, S); } px.poly([[16, 42], [71, 42], [71, 66], [16, 66]], S); px.poly([[68, 56], [78, 42], [82, 38], [87, 39], [88, 44], [80, 60], [70, 66]], S); });
  for (const [x, y0] of F) { px.rect(x - 6, y0 + 7, 1, 32, S1); px.rect(x + 6, y0 + 7, 1, 32, S2); px.rect(x - 4, y0 + 13 + (x === fx ? 7 : 0), 9, 1, S2); px.rect(x - 4, y0 + 25, 9, 1, S2); for (const [a, b] of [[4, 2], [6, 3]]) px.rect(x - b, y0 + a, 2 * b + 1, 1, S2); }
  px.line(20, 57, 60, 48, S2); px.line(64, 50, 58, 60, S2);
  px.rect(fx - 4, cy, 9, 1, CUT); if (open > 0.3) px.rect(fx - 3, cy + 1, 7, 1, IN2);
  if (press > 0.02) {   // the other hand's finger, from the side, on a clean pad
    const q = R((1 - press) * 50), D = '#8a5533', D1 = '#b27a54'; px.outlined(() => px.poly([[fx - 6 + q, cy - 6], [fx + 6 + q, cy - 7], [fx + 8 + q, cy + 5], [fx - 5 + q, cy + 6]], '#fbfbf6')); for (let x = fx - 4; x < fx + 7; x += 3) for (let k = -4; k < 5; k += 2) px.set(x + (k & 2 ? 1 : 0) + q, cy + k, '#cfd6d8');
    px.outlined(() => { px.poly([[fx + 26 + q, cy + 2], [fx + 60 + q, cy - 8], [fx + 60 + q, cy + 26], [fx + 30 + q, cy + 24]], D); }); for (const [a, b] of [[20, 9], [23, 18]]) { px.outlined(() => { px.rect(fx + a + q, cy + b - 4, 26, 8, D); px.ellipse(fx + a + q, cy + b, 5, 4, D); }); px.rect(fx + a + 6 + q, cy + b - 1, 5, 3, '#e6bfa3'); }
    px.outlined(() => { px.poly([[fx + 6 + q, cy - 5], [fx + 60 + q, cy - 22], [fx + 60 + q, cy - 4], [fx + 8 + q, cy + 5]], D); px.ellipse(fx + 6 + q, cy, 6, 5, D); }); px.ellipse(fx + 5 + q, cy - 2, 4, 2, '#e6bfa3'); px.line(fx + 14 + q, cy - 5, fx + 44 + q, cy - 14, D1); px.line(fx + 24 + q, cy - 8, fx + 26 + q, cy - 2, '#6b3f25');
  }
  if (water > 0.02) {   // the tap
    const up = R((1 - water) * 30); px.outlined(() => { px.rect(fx - 5, -4 - up, 11, 8, '#c9d1da'); px.rect(fx - 7, 4 - up, 15, 3, '#c9d1da'); }); px.rect(fx - 4, -2 - up, 2, 6, '#ffffff'); px.rect(fx + 4, -2 - up, 2, 7, '#97a3b1');
    if (water > 0.6) { px.rect(fx - 3, 8, 7, 34, '#8fd0f2'); px.rect(fx - 1, 8, 2, 34, '#e6f7ff'); px.rect(fx - 8, 13, 17, 2, '#8fd0f2'); for (let i = 0; i < 7; i++) { const u = (sec * 1.3 + i / 7) % 1, d = i % 2 ? 1 : -1; px.rect(R(fx + d * (6 + u * 9)), R(13 - Math.sin(u * 2.6) * 4 + u * 9), 2, 2, '#bfe6fa'); } for (const d of [-4, 0, 4]) px.rect(fx + d, 42 + ((R(sec * 9) + d + 8) % 7), 2, 3, '#8fd0f2'); }
  }
  if (on > 0) {   // the plaster, round the finger from the side
    const q = R((1 - on) * 48), P = '#f3cfa4', P2 = '#d9a871'; px.outlined(() => px.rect(fx - 8 + q, cy - 6, 17, 13, P)); px.rect(fx - 4 + q, cy - 5, 9, 11, '#fdeedd'); px.rect(fx - 8 + q, cy + 5, 17, 2, P2); for (let i = 0; i < 4; i++) for (const d of [-7, 7]) px.set(fx + d + q, cy - 4 + i * 3, P2);
  }
}
