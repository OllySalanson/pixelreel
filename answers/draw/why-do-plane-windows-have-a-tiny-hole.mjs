// "Why do plane windows have a tiny hole?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do plane windows have a tiny hole?', title = 'WINDOW HOLE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'The tiny hole lets cabin air through the middle pane, so only the outer pane takes the push. The middle one rests, as a spare.',
  'Each window is really three panes stacked together, with a strong outer pane, a middle pane and an inner pane.',
  'The tiny hole sits in that middle pane. Air slips through it, so pressure on both sides stays almost the same.',
  'Outside, the air is thin and pushes weakly. Inside, cabin air pushes hard outward, trying to force the window out.',
  'So the outer pane takes most of that push. The middle pane waits as a spare if the outer pane cracks.',
  'The pane nearest you barely holds pressure at all. It is just there to stop the middle pane getting scratched.',
  'So that dot at the bottom of the window is not damage. It is a vent keeping the panes balanced.'
];
export const seconds = [8.4, 7.3, 7.3, 8.7, 7, 7, 5.8];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const SKY = '#6db3e3', SKY2 = '#8cc6ec', SKY3 = '#b4dcf4', CABIN = '#f3e7d2', CABIN2 = '#e6d5b8', CABIN3 = '#d2bd98';
  const AIR = '#e8661c', GAP = '#d9eef7', GL = '#a9dbec', GLH = '#eafaff', GLS = '#6fb2cc';
  const METAL = '#b9c4cf', METAL2 = '#8f9dab', METAL3 = '#6d7a88', FOAM = '#e9c25c', FOAM2 = '#d3a53d';

  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, f) => { const p = hex(a), q = hex(b); return `#${p.map((v, i) => R(v + (q[i] - v) * f).toString(16).padStart(2, '0')).join('')}`; };

  // ---------- out of doors, high up ----------
  function sky(x0) {
    px.rect(x0, 0, 107 - x0, 61, SKY);
    px.rect(x0, 24, 107 - x0, 37, SKY2);
    px.rect(x0, 42, 107 - x0, 19, SKY3);
  }
  function cloud(x, y, s) {
    px.ellipse(x, y + 1, R(11 * s), R(4 * s), '#d3e8f5');
    px.ellipse(x - R(5 * s), y - 1, R(6 * s), R(4 * s), '#ffffff');
    px.ellipse(x + R(4 * s), y - R(3 * s), R(7 * s), R(5 * s), '#ffffff');
    px.ellipse(x, y, R(10 * s), R(3 * s), '#ffffff');
  }

  // ---------- marks: air is orange, dots for the air and arrows for its push ----------
  function dot(x, y) { px.rect(R(x), R(y), 2, 2, AIR); }
  function push(x0, x1, y, w) {   // a straight arrow along, its tip at x1
    const d = x1 > x0 ? 1 : -1, h = w + 1;
    if ((x1 - x0) * d < h + 1) return;
    for (let i = 0; i <= h; i++) px.rect(x1 - d * i, y - i, 1, 2 * i + 1, AIR);
    const a = x1 - d * (h + 1), half = (w - 1) / 2;
    px.rect(Math.min(x0, a), y - half, Math.abs(a - x0) + 1, w, AIR);
  }

  // ---------- the window cut through from top to bottom: cabin on the left, sky on the right ----------
  // a pane seen edge on; bow is how far its middle is pushed out, hole the row a hole through it begins
  function slab(x, y0, y1, w, bow, hole) {
    const mid = (y0 + y1) / 2, h = (y1 - y0) / 2, at = (y) => x + R(bow * (1 - ((y - mid) / h) ** 2));
    const open = (y) => hole && y >= hole && y < hole + 6;
    px.outlined(() => { for (let y = y0; y <= y1; y++) if (!open(y)) px.rect(at(y), y, w, 1, GL); });
    for (let y = y0; y <= y1; y++) { if (open(y)) continue; px.set(at(y), y, GLH); if (w > 2) px.set(at(y) + w - 1, y, GLS); }
  }
  function wall(xa, xb, y0, y1, up) {   // the side of the plane, cut: its lining, its stuffing and its metal skin
    px.outlined(() => px.rect(xa, y0, xb - xa + 1, y1 - y0 + 1, FOAM));
    for (let y = y0 + 2; y < y1 - 1; y += 4) for (let x = xa + 5 + ((y >> 2) % 2) * 3; x < xb - 7; x += 6) px.rect(x, y, 2, 1, FOAM2);
    px.rect(xa, y0, 3, y1 - y0 + 1, '#fbf5e8'); px.rect(xa + 3, y0, 1, y1 - y0 + 1, CABIN3);
    px.rect(xb - 5, y0, 6, y1 - y0 + 1, METAL); px.rect(xb - 1, y0, 2, y1 - y0 + 1, METAL2); px.rect(xb - 6, y0, 1, y1 - y0 + 1, METAL3);
    const e = up ? y1 - 2 : y0; px.rect(xa + 14, e, xb - xa - 13, 3, METAL); px.rect(xa + 14, up ? e : e + 2, xb - xa - 13, 1, METAL2);
  }
  function wing() {   // seen from in front, going off to the right
    px.outlined(() => { px.poly([[80, 47], [104, 41], [106, 41], [106, 44], [80, 56]], METAL); px.poly([[103, 42], [105, 30], [107, 30], [107, 43]], '#d9484f'); });
    px.poly([[80, 53], [106, 43], [106, 44], [80, 56]], METAL2); px.line(82, 48, 101, 43, '#e9eef3');
  }
  function seat(x) {
    px.outlined(() => { px.rect(x - 14, 20, 14, 45, '#2f5d9b'); px.rect(x - 12, 18, 10, 3, '#2f5d9b'); });
    px.rect(x - 3, 21, 3, 40, '#234878'); px.rect(x - 14, 20, 13, 12, '#e9eef4'); px.rect(x - 14, 31, 13, 1, '#c3ccd6');
  }
  function passenger(x, y) {   // looking out, to the right
    const S = '#b9784a', S2 = '#99603a', H = '#2b1c18', T1 = '#d9484f', T2 = '#b2343d';
    px.outlined(() => {
      px.poly([[x - 15, y + 30], [x - 13, y + 18], [x - 5, y + 14], [x + 5, y + 14], [x + 12, y + 19], [x + 14, y + 30]], T1);
      px.rect(x - 4, y + 8, 9, 8, S2);
      px.ellipse(x, y, 11, 12, S);
      px.rect(x + 10, y, 2, 6, S); px.rect(x + 12, y + 2, 1, 4, S); px.set(x + 13, y + 4, S);
      px.ellipse(x - 2, y - 5, 12, 9, H); px.rect(x - 13, y - 6, 9, 13, H);
    });
    px.poly([[x - 15, y + 30], [x - 13, y + 22], [x - 8, y + 18], [x - 7, y + 30]], T2);
    px.ellipse(x + 4, y + 2, 7, 9, S); px.rect(x - 2, y - 3, 8, 12, S);
    for (let i = 0; i < 7; i++) px.rect(x - 4 + i * 2, y - 7 + (i % 2), 2, 2, H);
    px.ellipse(x - 4, y + 2, 2, 3, S); px.rect(x - 4, y + 1, 1, 3, S2);
    px.rect(x + 6, y - 1, 3, 4, '#ffffff'); px.rect(x + 8, y - 1, 1, 4, K); px.rect(x + 7, y, 2, 2, K);
    px.rect(x + 5, y - 4, 5, 1, H); px.line(x + 6, y + 8, x + 10, y + 7, '#7c4427'); px.set(x + 5, y + 7, '#7c4427');
  }

  // ---------- a pane taken out and turned a little: its rounded face, and its edge ----------
  const wide = (dy, hw, hh) => R(hw * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(dy) / (hh + 0.4), 4)), 0.3));
  function pane(cx, cy, hw, hh, thick, hole) {
    const face = []; // see through: what is behind it, a little lighter
    for (let y = -hh; y <= hh; y++) { const w = wide(y, hw, hh); for (let x = -w; x <= w; x++) { const c = px.get(cx + x, cy + y); if (c) face.push([cx + x, cy + y, mix(c, '#d6f4fc', 0.5)]); } }
    px.outlined(() => { for (let k = thick; k >= 0; k--) for (let y = -hh; y <= hh; y++) { const w = wide(y, hw, hh); px.rect(cx - w + k, cy + y, 2 * w + 1, 1, k ? GLS : GL); } });
    for (const [x, y, c] of face) px.set(x, y, c);
    for (let y = -hh; y <= hh; y++) { const w = wide(y, hw, hh); px.set(cx - w, cy + y, GLH); px.set(cx + w, cy + y, GLH); }
    const gl = R(hh * 0.42); for (let i = 0; i < gl; i++) { const x = cx - R(hw * 0.6) + (i >> 1), y = cy - R(hh * 0.28) - i; px.rect(x, y, 2, 1, '#ffffff'); px.set(x + 4, y, '#ffffff'); }
    if (hole) { px.ellipse(cx + 1, hole.y, hole.rx + 1, hole.ry + 1, K); px.ellipse(cx + 1, hole.y, hole.rx, hole.ry, '#40596b'); px.ellipse(cx + 2, hole.y, hole.rx - 1, hole.ry - 1, SKY3); }
  }
  function cabinSide(x1) {
    px.rect(0, 0, x1, 61, CABIN); px.rect(0, 46, x1, 15, CABIN2); px.rect(0, 45, x1, 1, CABIN3);
  }

  // ---------- the window as you see it from your seat ----------
  function windowFront(cx, cy, hw, hh) {
    px.rect(0, 0, 107, 61, CABIN); px.rect(0, 0, 107, 3, CABIN2);
    for (const [k, c] of [[5, CABIN3], [4, '#fffaf0'], [2, CABIN2], [0, K]]) for (let y = -hh - k; y <= hh + k; y++) { const w = wide(y, hw + k, hh + k); px.rect(cx - w, cy + y, 2 * w + 1, 1, c); }
    const inside = (x, y) => Math.abs(y - cy) < hh && Math.abs(x - cx) < wide(y - cy, hw, hh);
    for (let y = cy - hh; y <= cy + hh; y++) for (let x = cx - hw; x <= cx + hw; x++) {
      if (!inside(x, y)) continue;
      let c = y < cy - 6 ? SKY : y < cy + 8 ? SKY2 : SKY3;
      for (const [ax, ay, r] of [[-4, -14, 6], [2, -17, 7], [8, -14, 6]]) { const u = (x - cx - ax - Math.sin(sec * 0.2) * 2) / r, v = (y - cy - ay) / (r * 0.6); if (u * u + v * v < 1) c = '#ffffff'; }
      // the wing, going away from you and up at its tip
      const f = (x - cx + hw) / 44, top = cy + 5 - f * 9, low = cy + 19 - f * 18; const on = f <= 1 && y >= top && y <= low;
      if (on) c = y < top + 1 || y > low - 1 ? K : y > low - 2 - 3 * (1 - f) ? METAL2 : R(y - top) === R(5 * (1 - f)) + 2 ? METAL : '#e3e9ee';
      if (x >= cx + 15 && x <= cx + 19 && y >= cy - 13 && y <= cy) { const lean = R((cy - y) / 6); if (x >= cx + 15 + lean && x <= cx + 17 + lean) c = x === cx + 16 + lean && y > cy - 12 ? '#d9484f' : K; }
      px.set(x, y, c);
    }
    for (let i = 0; i < 9; i++) { px.rect(cx - 20 + (i >> 1), cy + 0 - i - 8, 2, 1, '#e4f5fd'); px.set(cx - 16 + (i >> 1), cy - i - 8, '#e4f5fd'); }
  }
  function pointing(x, y) {   // a hand coming in from the right, its finger's tip at x, y
    const S = '#f0bf98', S2 = '#d2966c', S3 = '#fbe0ca';
    px.outlined(() => {
      px.rect(x + 1, y - 2, 18, 5, S); px.rect(x, y - 1, 2, 3, S);
      px.ellipse(x + 23, y + 3, 9, 8, S); px.rect(x + 28, y - 3, 12, 12, S);
      px.rect(x + 37, y - 5, 60, 17, '#3f8f7c');
    });
    px.rect(x + 3, y + 2, 15, 1, S2); px.rect(x + 1, y - 1, 3, 2, S3);
    for (let i = 0; i < 3; i++) { px.ellipse(x + 17, y + 5 + i * 3, 4, 1, i % 2 ? S : S2); px.rect(x + 14, y + 4 + i * 3, 7, 2, S); px.rect(x + 14, y + 6 + i * 3, 8, 1, S2); }
    px.rect(x + 37, y - 5, 3, 17, '#5fb5a0'); px.rect(x + 40, y + 9, 60, 3, '#2f7061');
  }

  // where each bit of air is, for a few dozen of them
  const N = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

  if (scene === 0) {
    // the hole, and the air that goes through it to push on the outer pane alone
    sky(78); px.rect(0, 0, 107, 18, SKY); px.rect(0, 0, 46, 61, CABIN); px.rect(0, 0, 107, 17, '#2d6fa8');
    cloud(96, 27, 0.7); wing(); px.rect(46, 17, 32, 44, GAP);
    seat(12); passenger(20, 34);
    wall(46, 79, 17, 20, true); wall(46, 79, 56, 61, false);
    const a = E(0.12, 0.35), b = E(0.45, 0.68);
    slab(47, 22, 54, 2, 0, 0); slab(58, 22, 54, 4, 0, 44); slab(73, 22, 54, 5, b * 3, 0);
    // air going along the hole
    for (let i = 0; i < 5; i++) { const u = (sec * 0.35 + i / 5) % 1; if (u < a) dot(51 + u * 19, 46 + Math.sin(u * 6 + i) * 0.4); }
    for (let i = 0; i < 3; i++) push(62, 62 + R(9 * b) + (i === 1 && b > 0.9 ? 1 : 0), 27 + i * 7, 3);
    return;
  }
  if (scene === 1) {
    const s = E(0.18, 0.6);
    sky(0); cloud(92, 12, 1); cloud(60, 50, 1.1);
    cabinSide(12 + R(4 * s)); px.outlined(() => px.rect(12 + R(4 * s), -2, 3, 66, '#fbf5e8'));
    const o = 49 + R(39 * s), m = 45 + R(14 * s), n = 41 - R(8 * s);
    pane(o, 26, 10, 23, 5, null); pane(m, 26, 10, 23, 3, { y: 40, rx: 3, ry: 4 }); pane(n, 26, 10, 23, 1, null);
    if (s > 0.95) { px.label('inside', 34, 56); px.label('outside', 88, 56); }
    return;
  }
  if (scene === 2) {
    // the middle pane, close: cabin air goes through its hole into the space before the outer pane, until there is as much on either side
    sky(0); cloud(60, 12, 0.9); px.rect(0, 0, 26, 61, CABIN); px.outlined(() => px.rect(24, -2, 2, 66, '#fbf5e8'));
    pane(111, 30, 20, 34, 0, null);
    const even = E(0.2, 0.82), all = 44;
    const drawAir = (front) => { for (let i = 0; i < all; i++) {
      const lx = 2 + N(i, 1) * 24, y0 = 4 + ((i * 7) % all) / all * 52, rx = 73 + N(i, 3) * 13, y1 = i < 4 ? 8 + i * 14 : 4 + (((i >> 1) * 9) % 20) / 20 * 52, there = i < 4, goes = !there && i % 2 === 0;
      const k = goes ? Math.max(0, Math.min(1, even * 2.6 - i / all * 1.7)) : 0; let x, y;
      if (there) { x = rx; y = y1; } else if (k < 0.5) { const u = k * 2; x = lx + (48 - lx) * u; y = y0 + (43 - y0) * u; } else if (k < 0.75) { x = 48 + (k - 0.5) * 4 * 22; y = 43; } else { const u = (k - 0.75) * 4; x = 70 + (rx - 70) * u; y = 43 + (y1 - 43) * u; }
      x += Math.sin(sec * 1.1 + i) * 1.2; y += Math.cos(sec * 0.9 + i * 2) * 1.2;
      if ((x < 49) === front) dot(x, y);
    } };
    drawAir(false); pane(47, 30, 17, 28, 5, { y: 43, rx: 4, ry: 6 }); drawAir(true);
    if (t > 0.12) for (let i = 0; i < 7; i++) { const u = (sec * 0.22 + i / 7) % 1, x = R(22 + u * 58), y = R(43 + Math.sin(u * 6 + i) * (Math.abs(x - 47) < 8 ? 0.5 : 2)); px.rect(x, y, 3, 3, AIR); }   // the stream through it
    px.label('air', 12, 6);
    return;
  }
  if (scene === 3) {
    sky(78); cloud(95, 14, 0.8); wing(); px.rect(0, 0, 46, 61, CABIN); px.rect(46, 0, 32, 61, GAP);
    wall(46, 79, 0, 6, true); wall(46, 79, 55, 61, false);
    const thin = E(0.08, 0.3), hard = E(0.42, 0.7), shove = hard * 3;
    slab(47, 8, 53, 2, 0, 0); slab(58, 8, 53, 4, 0, 44); slab(73, 8, 53, 5, shove, 0);
    for (let i = 0; i < 46; i++) { const x = 1 + (i % 7) * 6 + N(i, 1) * 3 + Math.sin(sec * 1.3 + i), y = 3 + Math.floor(i / 7) * 9 + N(i, 2) * 4 + Math.cos(sec * 1.1 + i * 2); if (hard <= 0.15 || x < 4 || ![14, 30, 46].some((a) => Math.abs(y + 0.5 - a) < 9)) dot(x, y); }
    for (let i = 0; i < 4; i++) dot(85 + (i % 2) * 12 + N(i, 5) * 6 + Math.sin(sec * 0.8 + i) * 1.5, 5 + i * 10 + Math.cos(sec * 0.7 + i));
    for (let i = 0; i < 3; i++) push(98, 98 - R(16 * thin), 18 + i * 10, 1);
    for (let i = 0; i < 3; i++) { const x1 = 8 + R(37 * hard), y = 14 + i * 16; if (hard > 0.15) push(8, x1, y, 7); }
    return;
  }
  if (scene === 4) {
    // as it is, the outer pane takes the push; and beside it, if that one cracked, the middle one would
    const later = E(0.5, 0.7), b = 54 + R(53 * (1 - later));
    const half = (x0, x1, from, broken, p) => {
      for (const [y, h, c] of [[0, 24, SKY], [24, 18, SKY2], [42, 19, SKY3]]) px.rect(x0, y, x1 - x0, h, c);
      px.rect(x0, 0, from + 9 - x0, 61, CABIN); px.rect(from + 9, 0, 32, 61, GAP);
      wall(from + 8, from + 43, 0, 14, true); wall(from + 8, from + 43, 55, 61, false);
      slab(from + 9, 16, 53, 2, 0, 0); slab(from + 22, 16, 53, 4, broken ? 3 * p : 0, 44); if (!broken) slab(from + 38, 16, 53, 5, 3 * p, 0);
      if (broken) {   // the outer pane broken across: two pieces with a jagged gap between them, the sky showing
        const lo = (x) => 30 + [0, 3, 1, 4, 2][x], hi = (x) => 40 + [3, 0, 2, 0, 3][x]; px.rect(from + 37, 16, 6, 38, '#8cc4ec');
        px.outlined(() => { for (let x = 0; x < 5; x++) { px.rect(from + 38 + x, 16, 1, lo(x) - 16, x === 0 ? GLH : x === 4 ? GLS : GL); px.rect(from + 38 + x, hi(x), 1, 54 - hi(x), x === 0 ? GLH : x === 4 ? GLS : GL); } });
      }
      for (let i = 0; i < 3; i++) push(from + (broken ? 12 : 27), from + (broken ? 12 : 27) + R((broken ? 9 : 10) * p) + (i === 1 && p > 0.9 ? 1 : 0), 21 + i * 9, 3);
      if (!broken) for (let i = 0; i < 4; i++) dot(from + 13 + ((sec * 0.3 + i / 4) % 1) * 21, 46);
    };
    const before = [];   // the sky, until the second picture has come over it from the right
    if (b > 54) { sky(52); cloud(81, 20, 1.1); for (let y = 0; y < 61; y++) for (let x = 54; x < b; x++) before.push([x, y, px.get(x, y)]); }
    half(54, 107, 54, true, E(0.7, 0.84)); px.rect(52, 0, 2, 61, K);
    if (b > 54) { px.rect(52, 0, 2, 24, SKY); px.rect(52, 24, 2, 18, SKY2); px.rect(52, 42, 2, 19, SKY3); for (const [x, y, c] of before) px.set(x, y, c); if (b < 107) px.rect(b - 1, 0, 1, 61, K); }
    half(0, 52, 0, false, E(0.12, 0.35)); px.rect(0, 0, 52, 12, '#24425a'); px.rect(0, 12, 52, 1, K); px.label('most days', 26, 6);
    if (b < 62) { px.rect(54, 0, 53, 12, '#24425a'); px.rect(54, 12, 53, 1, K); px.label('the spare holds', 81, 6); }
    return;
  }
  if (scene === 5) {
    sky(0); cloud(98, 12, 0.8);
    px.rect(0, 0, 20, 61, CABIN); px.outlined(() => px.rect(17, -2, 3, 66, '#fbf5e8'));
    pane(78, 31, 19, 26, 4, { y: 43, rx: 3, ry: 4 }); pane(45, 30, 20, 28, 1, null); px.label('near you', 43, 54); px.label('middle', 88, 55);
    // a toy car run up and down the near pane: its scratches stay there
    const go = E(0.3, 0.85), come = R(30 * (1 - E(0.02, 0.2))), path = [[38, 50], [54, 40], [36, 32], [55, 22], [42, 14]], L = go * (path.length - 1);
    for (let i = 0; i < path.length - 1; i++) { const u = Math.max(0, Math.min(1, L - i)); if (!u) break; const [a, b] = [path[i], path[i + 1]], ex = R(a[0] + (b[0] - a[0]) * u), ey = R(a[1] + (b[1] - a[1]) * u); px.line(a[0], a[1], ex, ey, '#ffffff'); px.line(a[0], a[1] + 1, ex, ey + 1, '#5f8ea3'); }
    const i = Math.min(path.length - 2, Math.floor(L)), u = L - i, x = R(path[i][0] + (path[i + 1][0] - path[i][0]) * u) - come, y = R(path[i][1] + (path[i + 1][1] - path[i][1]) * u);
    const S = '#7d4a2e', S2 = '#5f3620', S3 = '#a56a46';
    px.outlined(() => { px.poly([[-4, 66], [-4, 46], [x - 24, y + 2], [x - 16, y + 12]], '#e8b23a'); px.poly([[x - 25, y + 1], [x - 13, y - 7], [x - 8, y + 2], [x - 16, y + 13]], S); px.ellipse(x - 14, y + 1, 7, 7, S); });
    px.outlined(() => { px.rect(x - 9, y - 3, 18, 5, '#d93a3f'); px.rect(x - 5, y - 7, 10, 5, '#d93a3f'); px.ellipse(x - 5, y + 2, 2, 2, '#2b2f38'); px.ellipse(x + 5, y + 2, 2, 2, '#2b2f38'); });
    px.rect(x - 4, y - 6, 4, 3, '#cfeefa'); px.rect(x + 1, y - 6, 3, 3, '#cfeefa'); px.set(x - 5, y + 2, '#c9d2da'); px.set(x + 5, y + 2, '#c9d2da');
    px.outlined(() => { px.poly([[x - 17, y - 5], [x - 9, y - 10], [x, y - 11], [x + 2, y - 9], [x, y - 7], [x - 9, y - 6], [x - 12, y - 2], [x - 5, y - 2], [x - 2, y], [x - 4, y + 2], [x - 12, y + 3]], S); });   // finger on its roof, thumb on its side
    px.rect(x - 1, y - 10, 2, 2, S3); px.rect(x - 5, y - 1, 2, 2, S3); px.rect(x - 18, y - 3, 7, 7, S); px.line(x - 12, y - 6, x - 4, y - 7, S2);
    return;
  }
  // scene 6: the little dot you see, and what it is doing
  const near = E(0.05, 0.25), big = E(0.4, 0.62);
  windowFront(37, 29, 27, 25);
  const hx = 37, hy = 48;
  px.sprite(['.www.', 'wkkkw', 'wkkkw', 'wkkkw', '.www.'], hx - 2, hy - 2, { w: '#ffffff' });
  pointing(R(hx + 5 + (1 - near) * 60), hy + 1);
  if (big > 0.05) {
    const r = R(16 * big), mx = 87, my = 19;
    px.line(hx + 1, hy - 3, mx - R(r * 0.95), my, K); px.line(hx + 3, hy - 1, mx - R(r * 0.4), my + R(r * 0.95), K);
    px.ellipse(mx, my, r + 2, r + 2, K); px.ellipse(mx, my, r + 1, r + 1, '#ffd45a');
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r) continue; const inGlass = x >= -4 && x <= 4, open = y >= -4 && y <= 4;
      px.set(mx + x, my + y, inGlass && !open ? (x === -4 || x === 4 || y === -5 || y === 5 ? K : x === -3 ? GLH : x === 3 ? GLS : GL) : GAP);
    }
    if (big > 0.9) for (let i = 0; i < 22; i++) { const dirn = i % 2 ? 1 : -1, q = ((sec * 0.12 + N(i, 7)) % 1) * 2 - 1, x = q * 14 * dirn, wide2 = Math.min(1, Math.max(0, (Math.abs(x) - 5) / 10)), y = (i % 2 ? 1.5 : -2) + wide2 * (N(i, 8) - 0.5) * 20; if (x * x + y * y < 190) dot(mx + x, my + y); }
  }
}
