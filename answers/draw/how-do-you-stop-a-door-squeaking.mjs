// "How do you stop a door squeaking?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do you stop a door squeaking?', title = 'SQUEAKY DOOR';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A dab of oil on the hinges stops a squeaky door. The squeak is two dry metal parts rubbing together.',
  'Open it slowly to hear which hinge complains. Wipe away dust first, because oil trapped in dirt makes grinding paste.',
  'Shut the door and do one hinge at a time. Tap its pin up with a hammer and screwdriver, oil it, then slide it back in.',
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
    px.rect(cx - r + 1, y, 2 * r - 1, h, '#2b3140'); if (lift < 1) { px.rect(cx - 1, y, 3, h, ST1); px.rect(cx + 1, y, 1, h, ST2); }
    if (lift > 0) { px.outlined(() => px.rect(cx - 1, y - 3 - lift, 3, lift + 4, ST1)); px.rect(cx + 1, y - 3 - lift, 1, lift + 4, ST2); }
    px.outlined(() => px.rect(cx - r + 1, y - 4 - lift, 2 * r - 1, 3, ST)); px.rect(cx - r + 1, y - 4 - lift, 2 * r - 1, 1, ST1);
    for (let i = 0; i < n; i++) { const yy = y + i * k + (i % 2 ? tilt : 0); px.outlined(() => px.rect(cx - r, yy, 2 * r + 1, k - 1, ST)); px.rect(cx - r + 1, yy, 2, k - 1, ST1); px.rect(cx + r - 1, yy, 2, k - 1, ST2);
      if (i > 0) { const wet = o.ends ? oil * n > 2 * Math.min(i, n - i) - 1.5 : oil * n > i - 0.5; px.rect(cx - r, yy - 1, 2 * r + 1, 1, wet ? OIL : RUST); if (!wet) { px.rect(cx - r + 1, yy, 3, 1, RUST1); px.rect(cx + 1, yy - 2, 2, 1, RUST); } else px.rect(cx - r + 1, yy, 2, 1, OIL1); } }
    px.outlined(() => px.rect(cx - 2, y + h, 5, 1, ST2));
  }
  function screw(x, y, a = 0, out = 0) { px.outlined(() => px.ellipse(x, y, 1.6, 1.6, out ? ST1 : ST1)); px.line(R(x - 1.4 * Math.cos(a)), R(y - 1.4 * Math.sin(a)), R(x + 1.4 * Math.cos(a)), R(y + 1.4 * Math.sin(a)), ST3); }
  // the frame on the left, the door on the right, seen close
  function near(split = 53) {
    px.rect(0, 0, 107, 61, FR); px.rect(0, 0, 9, 61, WALL); px.rect(9, 0, 1, 61, FR2); px.rect(10, 0, 1, 61, FR1); px.rect(split - 3, 0, 2, 61, FR2);
    px.rect(split, 0, 107 - split, 61, D); px.rect(split - 1, 0, 1, 61, K); px.rect(split, 0, 1, 61, D1);
    px.rect(split + 34, 0, 1, 61, D2); px.rect(split + 35, 0, 1, 61, D1);
  }
  // an oil can: a round can with a drop on its side, a handle behind and a long thin spout, its tip at x, y; a tips it
  function can(x, y, a) {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c], P = (pts, col) => px.poly(pts.map(([u, v]) => at(u, v)), col), ring = (u0, v0, r, col, wide) => { let l = null; for (let k = 0; k <= 16; k++) { const g = -1.5 + 3 * k / 16, q = at(u0 + r * Math.cos(g), v0 + r * Math.sin(g)); if (l) px.line(R(l[0]), R(l[1]), R(q[0]), R(q[1]), col, wide); l = q; } };
    px.outlined(() => ring(33, 0, 7, CAN2, 2)); px.outlined(() => P([[0, -0.5], [17, -1.6], [17, 1.6], [0, 0.5]], ST)); P([[2, -0.4], [16, -1.4], [16, -0.4]], ST1);
    px.outlined(() => { P([[15, -3], [20, -8], [32, -8.4], [35, -5], [35, 5], [32, 8.4], [20, 8], [15, 3]], CAN); }); P([[20, -8], [32, -8.4], [34, -6], [19, -5.6]], CAN1); P([[20, 8], [32, 8.4], [34, 6], [19, 5.6]], CAN2);
    const m = at(26, 0.6); px.ellipse(m[0], m[1], 3.6, 3.6, '#ffe9c9'); px.ellipse(m[0], m[1] + 0.8, 1.6, 1.6, '#c98a14'); px.rect(R(m[0]), R(m[1]) - 2, 1, 2, '#c98a14');
  }
  function drop(x, y, big = 1) { px.outlined(() => { px.ellipse(x, y, 1.6 * big, 1.8 * big, OIL); px.poly([[x - 1.4 * big, y - 0.6], [x + 1.4 * big, y - 0.6], [x, y - 3.4 * big]], OIL); }); px.set(R(x) - 1, R(y) - 1, OIL1); }
  function trickle(x, y0, y1) { for (let y = y0; y <= y1; y++) { const fat = y > y1 - 4, xx = R(x + 0.6 * Math.sin(y * 0.3)), w = fat ? (y === y1 ? 2 : 4) : 2; px.rect(xx - (fat && y < y1 ? 1 : 0), y, w, 1, OIL); px.set(xx - (fat && y < y1 ? 2 : 1), y, '#a8700c'); px.set(xx - (fat && y < y1 ? 1 : 0) + w, y, '#a8700c'); px.set(xx, y, OIL1); } px.rect(R(x + 0.6 * Math.sin(y1 * 0.3)), y1 + 1, 2, 1, '#a8700c'); }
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
    for (const y of [10, 27, 44]) { const bad = dry && y === 27; px.outlined(() => px.rect(33, y, 5, 8, bad ? RUST1 : ST)); px.rect(33, y, 5, 1, bad ? RUST1 : ST1); px.rect(33, y + 2, 5, 1, bad ? RUST : dry ? ST2 : OIL); px.rect(33, y + 5, 5, 1, bad ? RUST : dry ? ST2 : OIL); }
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
    const go = E(0.52, 0.8), away = R(100 * E(0.8, 0.88)), top = R(8 + 40 * go);
    for (let i = 0; i < 90; i++) { const x = 33 + R(20.5 + 20.5 * Math.sin(i * 12.9)), y = 10 + (i * 19) % 41; if (y > top + 6) { px.rect(x, y, i % 3 ? 2 : 3, 1, i % 2 ? '#8f8674' : '#cfc6b4'); if (i % 4 === 0) px.set(x + 1, y - 1, '#cfc6b4'); } }
    const wob = R(3 * Math.sin(sec * 7) * (go < 1 ? 1 : 0)), hx = 53 + wob + away;
    px.outlined(() => { px.poly([[hx - 18, top - 3], [hx + 10, top - 5], [hx + 16, top + 8], [hx + 4, top + 11], [hx - 15, top + 9]], '#fdf6e3'); }); px.line(hx - 14, top + 6, hx - 4, top - 2, '#d9ccb0'); px.line(hx - 6, top + 8, hx + 2, top, '#d9ccb0');
    fist(hx + 6, top + 2);
    return;
  }
  if (scene === 2) {
    // the pin is tapped up out of the hinge from below, oiled, and slid back
    near(); const up = E(0.1, 0.36), back = E(0.72, 0.92), lift = R(10 * up * (1 - back)), wet = E(0.46, 0.62), y = 17, k = 4, cx = 53;
    hinge(cx, y, { k, w: 17, lift, oil: back });
    if (lift > 4) { const n = R((lift + 2) * wet); if (n > 0) { px.rect(cx - 1, y - 3 - lift + 2, 3, n, OIL); px.rect(cx - 1, y - 3 - lift + 2, 1, n, OIL1); } }
    if (t < 0.42) {   // a screwdriver under the pin goes up into the barrel after it, and a hammer taps its handle
      const tap = t > 0.08 && t < 0.36 ? Math.abs(Math.sin((t - 0.08) / 0.28 * Math.PI * 3)) : 0, by = y + 5 * k + 1, top = by + 10 - R(9 * up);
      px.outlined(() => px.rect(cx - 1, by, 3, Math.max(1, top - by), ST)); px.rect(cx - 1, by, 1, Math.max(1, top - by), ST1); px.outlined(() => { px.rect(cx - 2, top, 5, 1, OIL); px.rect(cx - 3, top + 1, 7, 7, OIL); }); px.rect(cx - 3, top + 1, 1, 7, OIL1); px.rect(cx - 1, top + 2, 1, 6, '#c98a14'); px.rect(cx + 1, top + 2, 1, 6, '#c98a14');
      const hy = top + 10 + R(3 * tap); px.outlined(() => { px.rect(cx - 7, hy, 14, 6, ST2); px.poly([[cx + 6, hy], [cx + 12, hy + 2], [cx + 12, hy + 4], [cx + 6, hy + 6]], ST2); }); px.outlined(() => px.rect(cx - 2, hy + 6, 4, 30, WOOD)); px.rect(cx - 7, hy, 14, 1, ST1); px.rect(cx - 2, hy + 7, 1, 29, WOOD1);
    }
    if (t > 0.4 && t < 0.72) { can(cx + 5 + 4 * E(0.66, 0.72), 8 + 3 * E(0.46, 0.62), 0.05); if (t < 0.66) drop(cx + 3, 9 + 3 * E(0.46, 0.62), 0.8); }
    return;
  }
  if (scene === 3) {
    // oil dripped where the knuckles meet, the pin still in, and the door swung to and fro to work it in
    const drip = E(0.1, 0.5), swing = t > 0.5 ? Math.sin((t - 0.5) / 0.4 * Math.PI * 3) * (t < 0.9 ? 1 : 0) : 0, W = R(50 - 14 * Math.abs(swing));
    px.rect(0, 0, 107, 61, '#3a4152'); px.rect(0, 0, 50, 61, FR); px.rect(0, 0, 9, 61, WALL); px.rect(9, 0, 1, 61, FR2); px.rect(48, 0, 2, 61, FR2);
    px.outlined(() => px.rect(54, -2, W + 6, 65, D)); px.rect(54, 0, 1, 61, D1); px.rect(54 + R(W * 0.6), 0, 1, 61, D2);
    const lw = R(17 - 5 * Math.abs(swing)); px.outlined(() => px.rect(32, 13, 17, 38, ST)); px.rect(32, 13, 17, 1, ST1); px.outlined(() => px.rect(57, 13, lw, 38, ST)); px.rect(57, 13, lw, 1, ST1);
    for (const y of [20, 32, 44]) { screw(39, y); screw(57 + R(lw * 0.55), y); }
    hinge(53, 12, { k: 8, w: 1, ends: true, oil: 0.4 * drip + 0.6 * E(0.52, 0.88), noLeaves: true });
    if (t < 0.52) { const low = t > 0.31, f = low ? E(0.33, 0.47) : E(0.1, 0.27); can(57, low ? 46 : 5, low ? 0.16 : 0.2); if (f > 0 && f < 1) drop(55, (low ? 48 : 7) + 3 * f, 0.8); }
    else if (t < 0.9) { const a = Math.abs(swing), x = 54 + W + 1; px.outlined(() => { for (let i = -10; i <= 10; i++) { const g = Math.PI / 2 + i * 0.075; px.rect(R(76 + 17 * Math.cos(g)), R(40 + 15 * Math.sin(g)), 2, 2, '#ffffff'); } px.poly([[58, 46], [66, 48], [60, 54]], '#ffffff'); px.poly([[95, 46], [87, 48], [93, 54]], '#ffffff'); }); if (a > 2) px.set(x, 0, K); }
    return;
  }
  if (scene === 4) {
    // two hinges: thin spray dries away and the rust is back; proper oil stays
    px.rect(0, 0, 107, 61, '#cfe3d2'); px.rect(53, 0, 54, 61, '#f3dfae'); px.rect(52, 0, 1, 61, K);
    const dry = E(0.5, 0.78), one = (cx, thin) => {
      const y = 25, k = 6, n = 5, r = 6; px.outlined(() => px.rect(cx - r + 1, y - 4, 2 * r - 1, 3, ST)); px.rect(cx - r + 1, y - 4, 2 * r - 1, 1, ST1);
      px.outlined(() => { px.rect(cx - 19, y + 1, 12, 28, ST); px.rect(cx + 8, y + 1, 12, 28, ST); }); px.rect(cx - 19, y + 1, 12, 1, ST1); px.rect(cx + 8, y + 1, 12, 1, ST1); for (const s of [6, 15, 24]) { screw(cx - 13, y + s); screw(cx + 14, y + s); }
      for (let i = 0; i < n; i++) { const yy = y + i * k; px.outlined(() => px.rect(cx - r, yy, 2 * r + 1, k - 1, ST)); px.rect(cx - r + 1, yy, 2, k - 1, ST1); px.rect(cx + r - 1, yy, 2, k - 1, ST2); }
      for (let i = 1; i < n; i++) { const yy = y + i * k - 1; if (thin) { const w = R((2 * r + 1) * (1 - dry)); px.rect(cx - r, yy, 2 * r + 1, 1, RUST); if (dry > 0.5) { px.rect(cx - r + 1, yy + 1, 4, 1, RUST1); px.rect(cx + 1, yy - 1, 4, 1, RUST); } if (w > 0) px.rect(cx - R(w / 2), yy, w, 1, '#8fd8f5'); } else { px.rect(cx - r, yy - 1, 2 * r + 1, 2, OIL); px.rect(cx - r + 1, yy - 1, 3, 1, OIL1); } }
    };
    one(26, true); one(79, false);
    if (dry > 0 && dry < 1) for (let k = 0; k < 3; k++) { const y = 17 - ((sec * 5 + k * 4) % 12); px.rect(R(17 + k * 9 + Math.sin(y * 0.6)), R(y), 1, 3, '#8fd8f5'); }
    if (dry > 0.9) { squeak(15, 13, -1, 1, 2); squeak(36, 13, 1, 1, 2); }
    // an aerosol above the one, an oil can above the other
    if (dry < 0.02) {
      px.outlined(() => { px.rect(37, 7, 11, 16, '#5b8fd6'); px.poly([[37, 7], [40, 4], [45, 4], [48, 7]], ST); px.rect(41, 0, 4, 4, '#ffffff'); }); px.rect(37, 7, 2, 16, '#8fbcf5'); px.rect(37, 12, 11, 5, '#ffffff'); px.rect(40, 13, 5, 3, '#4fb4e0');
      for (let k = 0; k < 26; k++) { const f = ((k * 0.381 + sec * 0.9) % 1), v = ((k * 7) % 9 - 4) / 4; px.rect(R(39 - 13 * f + v * 3 * f), R(2 + 17 * f - v * 4 * f), 2, 1, k % 2 ? '#4fb4e0' : '#ffffff'); }
    }
    { const q = E(0.06, 0.3); can(81, 13, -0.1); if (q > 0 && q < 1) drop(79, 14 + 4 * q, 0.8); }
    return;
  }
  if (scene === 5) {
    // the door hangs crooked on loose screws; lifted, and the screws done up, it is straight
    const up = E(0.2, 0.42), turn = E(0.46, 0.84), sag = R(5 * (1 - up)); px.rect(0, 0, 107, 61, FR); px.rect(0, 0, 9, 61, WALL); px.rect(9, 0, 1, 61, FR2); px.rect(48, 0, 5, 61, '#3a4152');
    px.poly([[53, -2], [109, -2], [109, 63], [53, 63]], D); px.rect(53, 0, 1, 61, K); px.rect(54, 0, 1, 61, D1); px.rect(92, 0, 1, 61, D2);
    hinge(50, 9, { k: 8, w: 19, loose: sag, turn: turn * 9, oil: 1 }); squeak(23, 29, -1, turn < 0.9 ? 1 : 0);
    // a loose screw stands out of its hole, its thread showing; the screwdriver comes straight at it from where we stand, and turns it home
    for (const [j, f] of [0.2, 0.5, 0.8].entries()) if (turn * 3 < j + 1) { const x = 65, y = 9 + R(40 * f) + sag; px.outlined(() => { px.line(x, y, x + 3, y + 2, ST2, 2); px.ellipse(x + 4.5, y + 2.5, 2.6, 2.6, ST1); }); px.set(x + 1, y, K); px.line(x + 3, y + 1, x + 6, y + 4, ST3); }
    if (turn > 0 && turn < 1) { const j = Math.min(2, Math.floor(turn * 3)), x = 67, y = 11 + R(40 * [0.2, 0.5, 0.8][j]); px.outlined(() => px.poly([[x, y - 1], [x + 1, y - 2], [x + 15, y + 5], [x + 13, y + 9]], ST)); px.poly([[x + 1, y - 2], [x + 15, y + 5], [x + 14, y + 6], [x + 1, y - 1]], ST1); px.outlined(() => px.poly([[x + 12, y + 9], [x + 16, y + 3], [x + 44, y + 12], [x + 44, y + 40], [x + 32, y + 26]], OIL)); px.poly([[x + 16, y + 3], [x + 44, y + 12], [x + 44, y + 15], [x + 15, y + 5]], OIL1);
      px.outlined(() => { for (let i = 0; i < 14; i++) { const g = -3.6 + i * 0.16; px.rect(R(x - 2 + 8 * Math.cos(g)), R(y - 1 + 8 * Math.sin(g)), 2, 2, '#ffffff'); } px.poly([[x + 2, y - 12], [x + 7, y - 7], [x, y - 5]], '#ffffff'); }); }
    if (t < 0.46) { const y = R(56 - 5 * up); px.outlined(() => { px.rect(80, y - 12, 5, 12, '#ffffff'); px.poly([[75, y - 11], [90, y - 11], [82.5, y - 19]], '#ffffff'); }); }
    return;
  }
  // the drip is wiped off, and the door is quiet: no squeak as it moves
  const wipe = E(0.1, 0.4); if (t > 0.52) { whole(0.5 - 0.5 * Math.cos(Math.min(1, (t - 0.52) / 0.36) * Math.PI * 3), false); return; } near(); hinge(53, 9, { k: 8, w: 17, oil: 1 });
  const y = R(20 + 30 * wipe); if (wipe < 0.98) { for (const [x, a, foot] of [[45, 0, 47], [53, 3, 58], [61, 7, 52]]) { const top = Math.max(16 + a, y); if (top < foot - 3) trickle(x, top, foot); } }
  { const o = R(60 * E(0.42, 0.5)); px.outlined(() => px.poly([[41 + o, y - 4], [66 + o, y - 5], [70 + o, y + 7], [58 + o, y + 9], [43 + o, y + 7]], '#fdf6e3')); px.rect(47 + o, y + 2, 6, 3, OIL); px.line(56 + o, y + 6, 60 + o, y - 2, '#d9ccb0'); fist(62 + o, y + 1); }
}
