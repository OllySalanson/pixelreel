// "How do you stop a door squeaking?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do you stop a door squeaking?', title = 'SQUEAKY DOOR';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A dab of oil on the hinges stops a squeaky door. The squeak is two dry metal parts rubbing together.',
  'Open it slowly to hear which hinge complains. Wipe away dust first, because oil trapped in dirt makes grinding paste.',
  'Tap the hinge pin up using a hammer and screwdriver. Coat it with oil, then slide it back in.',
  'If the pin won\'t move, drip oil onto the hinge ends instead. Swing the door to work it in.',
  'Use proper lubricant, sewing machine oil, or petroleum jelly. Thin spray for damp soon dries out, so the squeak returns.',
  'Still squeaking? Tighten the hinge screws, lifting the door to take its weight. A bent hinge may need replacing.',
  'Wipe off the extra oil so dust doesn\'t gather. A quiet door just needs oil worked in, not force.'
];
export const seconds = [6.6, 7.7, 5.4, 5.2, 7.9, 6.6, 6.4];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const WALL = '#dfe9e4', WALL1 = '#cbdad3', FR = '#f7f2e6', FR1 = '#ffffff', FR2 = '#d5cdb8';
  const D = '#2f8f83', D1 = '#4db3a5', D2 = '#226b62', ST = '#aab5c2', ST1 = '#e3e9f0', ST2 = '#76838f', ST3 = '#55616d', RUST = '#b3622e', RUST1 = '#d88a4a';
  const OIL = '#f2b21c', OIL1 = '#ffe07a', RED = '#e0443f', CAN = '#d9483b', CAN1 = '#ff8f7f', CAN2 = '#a12f2a', SK = '#c98a5e', SK1 = '#e2ab80', SK2 = '#a06a42', WOOD = '#c98f52', WOOD1 = '#e6b67c', JUMP = '#4a6fc9', JUMP1 = '#6f92e6';

  // three curved lines for the squeak: red and few, gone when it is quiet
  function squeak(x, y, dir, on = 1, many = 3) { if (on < 0.5) return; const s = 1 + 0.12 * Math.sin(sec * 9); for (let k = 0; k < many; k++) for (let i = -8; i <= 8; i++) { const r = (6 + k * 5) * s, a = i * 0.085; px.rect(R(x + dir * r * Math.cos(a)), R(y + r * Math.sin(a)), 2, 1, RED); } }
  // a butt hinge from its front: a leaf screwed to the frame, a leaf screwed to the door, five knuckles and a pin down the middle
  function hinge(cx, y, o = {}) {
    const w = o.w || 15, k = o.k || 8, n = 5, r = o.r || 4, h = n * k, lift = o.lift || 0, oil = o.oil || 0, tilt = o.loose || 0;
    const leaf = (x, dy) => { px.outlined(() => px.rect(x, y + 1 + dy, w, h - 2, ST)); px.rect(x, y + 1 + dy, w, 1, ST1); px.rect(x, y + 1 + dy, 1, h - 2, ST1); px.rect(x, y + h - 2 + dy, w, 1, ST2); };
    if (!o.noLeaves) { leaf(cx - r - w, 0); leaf(cx + r + 1, tilt); }
    if (!o.noLeaves) for (const [side, x] of [[0, cx - r - w + R(w * 0.45)], [1, cx + r + 1 + R(w * 0.5)]]) for (const [j, f] of [0.2, 0.5, 0.8].entries()) screw(x, y + R(h * f) + (side ? tilt : 0), o.turn && side ? o.turn : 0, o.out && side ? o.out[j] : 0);
    if (lift > 0) { px.outlined(() => px.rect(cx - 1, y - 3 - lift, 3, lift + 4, ST1)); px.rect(cx + 1, y - 3 - lift, 1, lift + 4, ST2); }
    px.outlined(() => px.rect(cx - r + 1, y - 4 - lift, 2 * r - 1, 3, ST)); px.rect(cx - r + 1, y - 4 - lift, 2 * r - 1, 1, ST1);
    for (let i = 0; i < n; i++) { const yy = y + i * k + (i % 2 ? tilt : 0); px.outlined(() => px.rect(cx - r, yy, 2 * r + 1, k - 1, ST)); px.rect(cx - r + 1, yy, 2, k - 1, ST1); px.rect(cx + r - 1, yy, 2, k - 1, ST2);
      if (i > 0) { const wet = oil * n > i - 0.5; px.rect(cx - r, yy - 1, 2 * r + 1, 1, wet ? OIL : RUST); if (!wet) { px.rect(cx - r + 1, yy, 3, 1, RUST1); px.rect(cx + 1, yy - 2, 2, 1, RUST); } else px.rect(cx - r + 1, yy, 2, 1, OIL1); } }
    px.outlined(() => px.rect(cx - 2, y + h, 5, 1, ST2));
  }
  function screw(x, y, a = 0, out = 0) { px.outlined(() => px.ellipse(x, y, 1.6, 1.6, out ? ST1 : ST1)); px.line(R(x - 1.4 * Math.cos(a)), R(y - 1.4 * Math.sin(a)), R(x + 1.4 * Math.cos(a)), R(y + 1.4 * Math.sin(a)), ST3); }
  // the frame on the left, the door on the right, seen close
  function near(split = 53) {
    px.rect(0, 0, 107, 61, FR); px.rect(0, 0, 9, 61, WALL); px.rect(9, 0, 1, 61, FR2); px.rect(10, 0, 1, 61, FR1); px.rect(split - 3, 0, 2, 61, FR2);
    px.rect(split, 0, 107 - split, 61, D); px.rect(split - 1, 0, 1, 61, K); px.rect(split, 0, 1, 61, D1);
    px.rect(split + 34, 0, 1, 61, D2); px.rect(split + 35, 0, 1, 61, D1);
  }
  // an oil can: a round can with a long thin spout, tipped by a so that the spout's end is at x, y
  function can(x, y, a) {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], P = (pts, col) => px.poly(pts.map(([u, v]) => at(u, v)), col);
    px.outlined(() => { P([[0, -0.8], [16, -2.5], [16, 2.5], [0, 0.8]], ST); });
    px.outlined(() => { P([[16, -5], [21, -9], [38, -9], [38, 9], [21, 9], [16, 5]], CAN); }); P([[21, -9], [38, -9], [38, -6], [20, -6]], CAN1); P([[21, 9], [38, 9], [38, 6], [20, 6]], CAN2);
    P([[26, -4], [33, -4], [33, 4], [26, 4]], '#ffe9c9'); P([[1, -0.6], [15, -1.6], [15, -0.6]], ST1);
  }
  function drop(x, y, big = 1) { px.outlined(() => { px.ellipse(x, y, 1.6 * big, 1.8 * big, OIL); px.poly([[x - 1.4 * big, y - 0.6], [x + 1.4 * big, y - 0.6], [x, y - 3.4 * big]], OIL); }); px.set(R(x) - 1, R(y) - 1, OIL1); }
  // a hand closed round something, coming in from the right on its arm
  function fist(x, y, sleeve = JUMP, flip = false) {
    const m = flip ? -1 : 1, X = (u, w = 0) => (m > 0 ? x + u : x - u - w + 1);
    px.outlined(() => { px.rect(X(9, 60), y - 5, 60, 11, sleeve); px.rect(X(0, 12), y - 6, 12, 13, SK); px.rect(X(-2, 4), y - 5, 4, 11, SK); });
    px.rect(X(9, 60), y - 5, 60, 2, JUMP1); px.rect(X(9, 2), y - 5, 2, 11, JUMP1); for (let k = 0; k < 4; k++) { px.rect(X(-2, 7), y - 5 + k * 3, 7, 2, SK1); px.rect(X(-2, 7), y - 3 + k * 3, 7, 1, SK2); }
  }

  // the whole door in its frame, open by o (0 shut, 1 wide), its middle hinge dry or all of them oiled
  function whole(o, dry) {
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 0, 107, 1, WALL1); px.rect(0, 55, 107, 6, '#b98a55'); px.rect(0, 55, 107, 1, '#cfa06a');
    px.outlined(() => px.rect(30, 2, 50, 53, FR)); px.rect(35, 6, 40, 49, '#3a4152'); px.rect(35, 48, 40, 7, '#55485a');
    const W = R(39 - 13 * o), dy = R(5 * o), f = (u, v) => [36 + W * u, 6 + v * 49 + dy * u * (v > 0.5 ? 1 : -0.4)];
    px.outlined(() => px.poly([f(0, 0), f(1, 0), f(1, 1), f(0, 1)], D)); for (const [a, b] of [[0.1, 0.44], [0.54, 0.9]]) { px.poly([f(0.16, a), f(0.84, a), f(0.84, b), f(0.16, b)], D1); px.line(...f(0.16, b).map(R), ...f(0.84, b).map(R), D2); }
    const kn = f(0.92, 0.52); px.outlined(() => px.ellipse(R(kn[0]), R(kn[1]), 1.6, 1.6, OIL));
    for (const y of [10, 27, 44]) { const bad = dry && y === 27; px.outlined(() => px.rect(33, y, 5, 8, bad ? RUST1 : dry ? ST : OIL1)); px.rect(33, y + 2, 5, 1, bad ? RUST : dry ? ST2 : OIL); px.rect(33, y + 5, 5, 1, bad ? RUST : dry ? ST2 : OIL); }
  }

  if (scene === 0) {
    // a dry hinge squeaks; one drop of oil runs down it; the squeak stops
    px.rect(0, 0, 107, 61, '#23504a'); px.rect(0, 17, 107, 44, FR); px.rect(0, 17, 9, 44, WALL); px.rect(9, 17, 1, 44, FR2); px.rect(48, 17, 2, 44, FR2);
    px.rect(51, 17, 56, 44, D); px.rect(50, 17, 1, 44, K); px.rect(51, 17, 1, 44, D1); px.rect(86, 17, 1, 44, D2); px.rect(87, 17, 1, 44, D1);
    const oil = E(0.36, 0.72), fall = E(0.2, 0.34); hinge(50, 33, { k: 6, w: 17, oil });
    squeak(22, 48, -1, oil < 0.5 ? 1 : 0); squeak(79, 48, 1, oil < 0.5 ? 1 : 0);
    const away = E(0.8, 0.95); can(53 + 10 * away, 27, 0); if (oil < 0.3 && fall > 0) drop(51, R(25 + 3 * fall));
    return;
  }
  if (scene === 1) {
    // a door seen whole: it opens a little, and the middle hinge is the one that complains; then the dust is wiped off it
    const wipe = t > 0.46;
    if (!wipe) {
      const o = E(0.02, 0.4); whole(o, true); if (t > 0.06) squeak(30, 31, -1, 1);
      return;
    }
    near(); hinge(53, 11, { k: 8, w: 17 });
    const go = E(0.52, 0.8), away = R(70 * E(0.8, 0.88)), top = R(8 + 40 * go);
    for (let i = 0; i < 44; i++) { const x = 33 + R(20.5 + 20.5 * Math.sin(i * 12.9)), y = 10 + (i * 19) % 41; if (y > top + 6) { px.rect(x, y, 4, 2, '#6f675c'); px.rect(x + 1, y, 2, 1, '#a59c8c'); } }
    const wob = R(3 * Math.sin(sec * 7) * (go < 1 ? 1 : 0)), hx = 53 + wob + away;
    px.outlined(() => { px.poly([[hx - 18, top - 3], [hx + 10, top - 5], [hx + 16, top + 8], [hx + 4, top + 11], [hx - 15, top + 9]], '#fdf6e3'); }); px.line(hx - 14, top + 6, hx - 4, top - 2, '#d9ccb0'); px.line(hx - 6, top + 8, hx + 2, top, '#d9ccb0');
    fist(hx + 6, top + 2);
    return;
  }
  if (scene === 2) {
    // the pin is tapped up out of the hinge from below, oiled, and slid back
    near(); const up = E(0.1, 0.36), back = E(0.72, 0.92), lift = R(13 * up * (1 - back)), wet = E(0.46, 0.62), y = 19, k = 4, cx = 53;
    hinge(cx, y, { k, w: 17, lift, oil: back });
    if (lift > 4) { const n = R((lift + 2) * wet); if (n > 0) { px.rect(cx - 1, y - 3 - lift + 2, 3, n, OIL); px.rect(cx - 1, y - 3 - lift + 2, 1, n, OIL1); } }
    if (t < 0.42) {   // a screwdriver under the pin and a hammer that taps it
      const tap = t > 0.08 && t < 0.36 ? Math.abs(Math.sin((t - 0.08) / 0.28 * Math.PI * 3)) : 0, py = y + 5 * k + 2 - R(2 * up);
      px.outlined(() => { px.rect(cx - 1, py, 3, 5, ST); }); px.rect(cx - 1, py, 1, 5, ST1); const hy = py + 6 + R(3 * tap);
      px.outlined(() => px.rect(cx - 3, py + 3, 7, 5, RED)); px.rect(cx - 3, py + 3, 2, 5, CAN1);
      px.outlined(() => { px.rect(cx - 6, hy + 3, 13, 5, ST2); px.poly([[cx - 6, hy + 3], [cx + 6, hy + 3], [cx + 4, hy + 11], [cx - 2, hy + 11]], ST2); px.rect(cx + 6, hy + 5, 50, 4, WOOD); }); px.rect(cx - 6, hy + 3, 13, 1, ST1); px.rect(cx + 7, hy + 5, 49, 1, WOOD1);
    }
    if (t > 0.4 && t < 0.72) { can(cx + 5 + 4 * E(0.66, 0.72), 9 + 3 * E(0.46, 0.62), 0.05); if (t < 0.66) drop(cx + 3, 10 + 3 * E(0.46, 0.62), 0.8); }
    return;
  }
  if (scene === 3) {
    // oil dripped where the knuckles meet, the pin still in, and the door swung to and fro to work it in
    const drip = E(0.1, 0.5), swing = t > 0.5 ? Math.sin((t - 0.5) / 0.4 * Math.PI * 3) * (t < 0.9 ? 1 : 0) : 0, W = R(50 - 14 * Math.abs(swing));
    px.rect(0, 0, 107, 61, '#3a4152'); px.rect(0, 0, 50, 61, FR); px.rect(0, 0, 9, 61, WALL); px.rect(9, 0, 1, 61, FR2); px.rect(48, 0, 2, 61, FR2);
    px.outlined(() => px.rect(54, -2, W + 6, 65, D)); px.rect(54, 0, 1, 61, D1); px.rect(54 + R(W * 0.6), 0, 1, 61, D2);
    const lw = R(17 - 5 * Math.abs(swing)); px.outlined(() => px.rect(32, 13, 17, 38, ST)); px.rect(32, 13, 17, 1, ST1); px.outlined(() => px.rect(57, 13, lw, 38, ST)); px.rect(57, 13, lw, 1, ST1);
    for (const y of [20, 32, 44]) { screw(39, y); screw(57 + R(lw * 0.55), y); }
    hinge(53, 12, { k: 8, w: 1, oil: Math.max(drip * 0.9, E(0.5, 0.9)), noLeaves: true });
    if (t < 0.52) { const j = Math.min(3, Math.floor(drip * 4)), y = 19 + j * 8; can(61, y - 4, -0.22); const f = (drip * 4) % 1; if (drip > 0 && drip < 1) drop(58 - 2 * f, y - 4 + 3 * f, 0.8); }
    else if (t < 0.9) { const a = Math.abs(swing), x = 54 + W + 1; px.outlined(() => { px.rect(64, 55, 18, 2, '#ffffff'); px.poly([[60, 55.5], [66, 51.5], [66, 59.5]], '#ffffff'); px.poly([[86, 55.5], [80, 51.5], [80, 59.5]], '#ffffff'); }); if (a > 2) px.set(x, 0, K); }
    return;
  }
  if (scene === 4) {
    // two hinges: thin spray dries away and the rust is back; proper oil stays
    px.rect(0, 0, 107, 61, '#cfe3d2'); px.rect(53, 0, 54, 61, '#f3dfae'); px.rect(52, 0, 1, 61, K);
    const dry = E(0.5, 0.78), one = (cx, thin) => {
      const y = 21, k = 7, n = 5, r = 6; px.outlined(() => px.rect(cx - r + 1, y - 4, 2 * r - 1, 3, ST)); px.rect(cx - r + 1, y - 4, 2 * r - 1, 1, ST1);
      px.outlined(() => { px.rect(cx - 19, y + 1, 12, 33, ST); px.rect(cx + 8, y + 1, 12, 33, ST); }); px.rect(cx - 19, y + 1, 12, 1, ST1); px.rect(cx + 8, y + 1, 12, 1, ST1); for (const s of [7, 17, 27]) { screw(cx - 13, y + s); screw(cx + 14, y + s); }
      for (let i = 0; i < n; i++) { const yy = y + i * k; px.outlined(() => px.rect(cx - r, yy, 2 * r + 1, k - 1, ST)); px.rect(cx - r + 1, yy, 2, k - 1, ST1); px.rect(cx + r - 1, yy, 2, k - 1, ST2); }
      for (let i = 1; i < n; i++) { const yy = y + i * k - 1; if (thin) { const w = R((2 * r + 1) * (1 - dry)); px.rect(cx - r, yy, 2 * r + 1, 1, RUST); if (dry > 0.5) { px.rect(cx - r + 1, yy + 1, 4, 1, RUST1); px.rect(cx + 1, yy - 1, 4, 1, RUST); } if (w > 0) px.rect(cx - R(w / 2), yy, w, 1, '#8fd8f5'); } else { px.rect(cx - r, yy - 1, 2 * r + 1, 2, OIL); px.rect(cx - r + 1, yy - 1, 3, 1, OIL1); } }
    };
    one(26, true); one(79, false);
    if (dry > 0 && dry < 1) for (let k = 0; k < 3; k++) { const y = 17 - ((sec * 5 + k * 4) % 12); px.rect(R(17 + k * 9 + Math.sin(y * 0.6)), R(y), 1, 3, '#8fd8f5'); }
    if (dry > 0.9) { squeak(12, 13, -1, 1, 2); squeak(37, 13, 1, 1, 2); }
    // an aerosol above the one, an oil can above the other
    if (dry < 0.02) { px.outlined(() => { px.rect(36, 4, 40, 12, '#5b8fd6'); px.rect(31, 6, 5, 8, '#ffffff'); }); px.rect(36, 4, 40, 3, '#8fbcf5'); for (const [x, y] of [[28, 10], [26, 8], [26, 12], [23, 10], [22, 6], [23, 14], [20, 12], [19, 8], [18, 15], [17, 4], [16, 11], [14, 7], [14, 14], [12, 10], [11, 3], [10, 13]]) px.rect(x, y, 2, 1, '#4fb4e0'); px.rect(53, 0, 54, 17, '#f3dfae'); px.rect(52, 0, 1, 61, K); }
    { const q = E(0.06, 0.3); can(82, 13, -0.12); if (q > 0 && q < 1) drop(80, 13 + 3 * q, 0.8); }
    return;
  }
  if (scene === 5) {
    // the door hangs crooked on loose screws; lifted, and the screws done up, it is straight
    const up = E(0.2, 0.42), turn = E(0.46, 0.84), sag = R(5 * (1 - up)); px.rect(0, 0, 107, 61, FR); px.rect(0, 0, 9, 61, WALL); px.rect(9, 0, 1, 61, FR2); px.rect(48, 0, 5, 61, '#3a4152');
    px.poly([[53, -2], [109, -2], [109, 63], [53, 63]], D); px.rect(53, 0, 1, 61, K); px.rect(54, 0, 1, 61, D1); px.rect(92, 0, 1, 61, D2);
    hinge(50, 9, { k: 8, w: 19, loose: sag, turn: turn * 9, oil: 1 }); squeak(23, 29, -1, turn < 0.9 ? 1 : 0);
    for (const [j, f] of [0.2, 0.5, 0.8].entries()) if (turn * 3 < j + 1) { const x = 50 + 4 + 1 + R(19 * 0.5), y = 9 + R(40 * f) + sag; px.outlined(() => { px.rect(x - 2, y - 2, 6, 5, ST1); }); px.rect(x + 3, y - 2, 1, 5, ST2); px.line(x, y - 2, x, y + 2, ST3); }
    if (turn > 0 && turn < 1) { const j = Math.min(2, Math.floor(turn * 3)), x = 65, y = 9 + R(40 * [0.2, 0.5, 0.8][j]); px.outlined(() => { px.rect(x + 2, y - 1, 13, 3, ST); px.rect(x + 15, y - 4, 40, 9, OIL); }); px.rect(x + 2, y - 1, 13, 1, ST1); px.rect(x + 15, y - 4, 40, 2, OIL1); for (let k = 0; k < 3; k++) px.rect(x + 17, y - 2 + k * 3 - R((sec * 6) % 3), 24, 1, '#c98a14'); }
    if (t < 0.46) { const y = R(56 - 5 * up); px.outlined(() => { px.rect(80, y - 12, 5, 12, '#ffffff'); px.poly([[75, y - 11], [90, y - 11], [82.5, y - 19]], '#ffffff'); }); }
    return;
  }
  // the drip is wiped off, and the door is quiet: no squeak as it moves
  const wipe = E(0.1, 0.4); if (t > 0.52) { whole(0.5 - 0.5 * Math.cos(Math.min(1, (t - 0.52) / 0.36) * Math.PI * 3), false); return; } near(); hinge(53, 9, { k: 8, w: 17, oil: 1 });
  const y = R(20 + 30 * wipe); if (wipe < 0.98) { for (const [x, a] of [[47, 0], [58, 5]]) { const top = Math.max(16 + a, y); if (top < 55) { px.outlined(() => px.rect(x, top, 2, 55 - top, OIL)); px.rect(x, top, 1, 55 - top, OIL1); drop(x + 0.5, 56, 0.9); } } }
  { const o = R(60 * E(0.42, 0.5)); px.outlined(() => px.poly([[41 + o, y - 4], [66 + o, y - 5], [70 + o, y + 7], [58 + o, y + 9], [43 + o, y + 7]], '#fdf6e3')); px.rect(47 + o, y + 2, 6, 3, OIL); px.line(56 + o, y + 6, 60 + o, y - 2, '#d9ccb0'); fist(62 + o, y + 1); }
}
