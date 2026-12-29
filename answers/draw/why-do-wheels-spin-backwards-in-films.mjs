// "Why do wheels spin backwards in films?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do wheels spin backwards in films?', title = 'BACKWARDS WHEELS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'They are really turning forwards. They look backwards because the camera quietly misses most of the spin.',
  'A camera doesn\'t record smoothly. It takes about twenty five whole still pictures every second.',
  'Between one picture and the next, a fast wheel turns quite a long way. The camera isn\'t there to see it.',
  'Every spoke looks much like the next one, so your brain matches it to the closest spoke nearby. It\'s like matching two snapshots of a fence.',
  'But if the wheel turns just short of the next spoke, the closest match now sits slightly behind it. So the wheel seems to turn backwards.',
  'A little faster looks forwards, and exactly in time it can look still. Helicopter rotors do the same trick on film.',
  'The real wheel turns forwards all along. In a film, the camera only showed you snapshots of it. A flickering light can fool your eyes the same way.'
];
export const seconds = [7, 5.4, 6.3, 7, 7.2, 7, 7.2];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI, STEP = PI / 3;
  const SKY = '#bfe3f5', SKY1 = '#dff1fa', GR = '#7fbf6a', GR1 = '#a3d68c', ROAD = '#cfae7c', ROAD1 = '#e3c898', WOOD = '#a8703e', WOOD1 = '#cf9a5e', TYRE = '#5a4636', HUB = '#d9b98a', GO = '#2fa866', BACK = '#f0642f', OLD = '#b9c4d2', RED = '#d9483b', CLOTH = '#f6ecd6', CLOTH1 = '#dccfae';
  const FILM = '#242a3a', FILM1 = '#4b556e', PAPER = '#fffaf0', CAM = '#3a4152', CAM1 = '#5d6b88', LENS = '#8fd0f4', SK = '#d9a072', HAIR = '#4a2f24', TOP = '#4f8fd0', LEG = '#3a4358', SCR = '#eaf4fb';

  /** A cart wheel, six spokes all alike; a is how far round it is. mark paints one spoke, so that it can be followed; c is what the spokes are painted. */
  function wheel(x, y, r, a, mark = null, c = WOOD, rim = TYRE) { px.outlined(() => px.ellipse(x, y, r, r, rim)); const q = r > 12 ? 3 : 2; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= (r - q) * (r - q)) px.set(R(x + i), R(y + j), px.under ?? SCR); for (let k = 0; k < 6; k++) { const b = a + k * STEP - PI / 2; px.line(R(x), R(y), R(x + (r - q) * Math.cos(b)), R(y + (r - q) * Math.sin(b)), mark && k === 0 ? mark : c, r > 12 ? 2 : 1); } px.outlined(() => px.ellipse(x, y, r * 0.16 + 0.8, r * 0.16 + 0.8, HUB)); }
  /** An arrow bent round a middle at x, y, from a0 to a1, noughts at the top. */
  function bend(x, y, r, a0, a1, c, w = 1, head = 4) { const s = Math.sign(a1 - a0), len = Math.abs(a1 - a0) * r; if (len < head + 1) return; const e = a1 - (s * head) / r, n = Math.ceil(len), at = (b, q = r) => [x + q * Math.sin(b), y - q * Math.cos(b)]; px.outlined(() => { for (let i = 0; i <= n; i++) { const p = at(a0 + ((e - a0) * i) / n); px.ellipse(p[0], p[1], 0.5 + w * 0.6, 0.5 + w * 0.6, c); } px.poly([at(a1), at(e, r - head * 0.75 - w * 0.4), at(e, r + head * 0.75 + w * 0.4)], c); }); }
  function arrow(x, y, a, len, c, w = 1, head = 4) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c)); }
  /** A covered wagon, its wheels' middles on y. */
  function wagon(x, y, k, a) { px.outlined(() => { px.poly([[x - 17 * k, y - 8 * k], [x - 19 * k, y - 21 * k], [x - 10 * k, y - 25 * k], [x + 10 * k, y - 25 * k], [x + 19 * k, y - 21 * k], [x + 17 * k, y - 8 * k]], CLOTH); px.rect(R(x - 18 * k), R(y - 9 * k), R(36 * k), R(6 * k), WOOD1); }); for (const u of [-9, 0, 9]) px.line(R(x + u * k), R(y - 24 * k), R(x + u * k), R(y - 10 * k), CLOTH1); px.rect(R(x - 18 * k), R(y - 5 * k), R(36 * k), 1, WOOD); for (const u of [-11, 11]) wheel(R(x + u * k), y, R(8 * k), a); }
  function road(x0, x1, y) { px.rect(x0, 0, x1 - x0, y - 7, SKY); px.rect(x0, y - 16, x1 - x0, 9, SKY1); px.rect(x0, y - 7, x1 - x0, 7, GR); px.rect(x0, y - 7, x1 - x0, 1, GR1); px.rect(x0, y, x1 - x0, 61 - y, ROAD); px.rect(x0, y, x1 - x0, 1, ROAD1); }
  /** One still picture off a film. */
  function still(x, y, w, h, fn) { px.outlined(() => px.rect(x, y, w, h, PAPER)); px.rect(x + 2, y + 2, w - 4, h - 4, SCR); fn(); }

  if (scene === 0) {
    // the same wagon, on the road and on the screen
    road(0, 53, 53); for (let i = 0; i < 6; i++) px.rect(((i * 11 - R(sec * 9)) % 62 + 62) % 62 - 6, 56 + (i % 2) * 2, 3, 1, ROAD1); wagon(30, 47, 0.96, sec * 1.1);
    px.rect(53, 0, 54, 61, '#3b3350'); px.outlined(() => px.rect(56, 19, 48, 31, PAPER)); const keep = []; for (let j = 17; j < 61; j++) for (let i = 53; i < 107; i++) if (i < 58 || i > 101 || j < 21 || j > 47) keep.push([i, j, px.get(i, j)]); road(58, 102, 45); wagon(84, 41, 0.66, -sec * 0.6); for (const [i, j, c] of keep) px.set(i, j, c); for (const [x, c, h] of [[63, TOP, HAIR], [80, RED, '#d9a441'], [97, GO, '#2a2430']]) { px.outlined(() => px.rect(x - 6, 59, 13, 4, c)); px.outlined(() => { for (const e of [-1, 1]) px.ellipse(x + e * 4, 56, 1, 1.4, SK); px.ellipse(x, 55, 4, 4, h); }); } px.rect(53, 0, 1, 61, K);
    if (t > 0.12) bend(19, 47, 13, -2.4, -2.4 + 1.5 * E(0.12, 0.3), GO, 1, 5); if (t > 0.4) bend(77, 41, 9.6, -0.8, -0.8 - 1.6 * E(0.4, 0.58), BACK, 1, 5); px.rect(0, 0, 107, 17, '#6a3f35'); return;
  }
  if (scene === 1) {
    // a camera, and the strip of still pictures that comes out of it
    road(0, 107, 33); wheel(22, 20, 12, sec * 1.6, RED); px.outlined(() => { px.line(76, 22, 69, 35, CAM1, 2); px.line(80, 22, 87, 35, CAM1, 2); }); px.outlined(() => { px.rect(66, 11, 25, 12, CAM); px.ellipse(72, 6, 4.6, 4.6, CAM1); px.ellipse(84, 6, 4.6, 4.6, CAM1); px.poly([[66, 14], [58, 11], [58, 22], [66, 19]], CAM1); }); px.rect(58, 12, 1, 9, LENS); px.rect(68, 13, 20, 1, CAM1); for (const u of [72, 84]) for (let i = 0; i < 3; i++) { const a = sec * 2 + i * 2.1; px.set(R(u + 3 * Math.cos(a)), R(6 + 3 * Math.sin(a)), K); px.set(R(u + 2 * Math.cos(a)), R(6 + 2 * Math.sin(a)), K); }
    px.rect(0, 35, 107, 26, FILM); const run = sec * 10, first = Math.floor(run / 24); for (let i = 0; i < 7; i++) { const x = R(107 - run + (first + i - 5) * 24), n = first + i; if (x > 107 || x < -24) continue; px.rect(x + 1, 40, 22, 17, SCR); wheel(x + 12, 48, 7, n * 0.9, RED); } for (let i = 0; i < 28; i++) { const x = ((i * 4 - R(run)) % 112 + 112) % 112 - 3; px.rect(x, 36, 2, 2, FILM1); px.rect(x, 59, 2, 2, FILM1); } if (t > 0.3) px.label('25 a second', 44, 5); return;
  }
  if (scene === 2) {
    // two pictures, and what goes on in the dark between them
    px.rect(0, 0, 107, 61, '#8a94ab'); px.rect(36, 0, 35, 61, '#2a3048'); const g = E(0.16, 0.6), turn = 4.86 * g, two = t > 0.62; still(4, 12, 28, 30, () => wheel(18, 27, 10, 0, RED)); if (two) still(75, 12, 28, 30, () => wheel(89, 27, 10, 4.86, RED)); else px.outlined(() => px.rect(75, 12, 28, 30, '#737d96'), '#5d6782');
    wheel(53, 27, 10, turn, RED); bend(53, 27, 13.4, 0, turn, GO); px.label('not filmed', 53, 54); px.rect(35, 0, 1, 61, K); px.rect(71, 0, 1, 61, K); for (const [u, n, on] of [[15, '010110010010111', true], [86, '111001111100111', two]]) if (on) px.outlined(() => { for (let q = 0; q < 15; q++) if (n[q] === '1') px.rect(u + (q % 3) * 2, 47 + Math.floor(q / 3) * 2, 2, 2, PAPER); }); return;
  }
  if (scene === 3) {
    // close on the rim, old spokes pale and new ones dark: the new one is taken for the old one closest to it. So is a post, in two snapshots of a fence
    px.rect(0, 0, 53, 61, SCR); px.rect(53, 0, 54, 61, SKY); const s = E(0.12, 0.3), go = E(0.32, 0.6), a = 0.36, cx = 24, cy = 62; px.outlined(() => px.ellipse(cx, cy, 57, 57, TYRE)); px.ellipse(cx, cy, 52, 52, SCR); for (let k = -1; k < 2; k++) { const spoke = (b, c) => px.poly([[cx - 2 * Math.cos(b), cy - 2 * Math.sin(b)], [cx + 2 * Math.cos(b), cy + 2 * Math.sin(b)], [cx + 53 * Math.sin(b) + 1.6 * Math.cos(b), cy - 53 * Math.cos(b) + 1.6 * Math.sin(b)], [cx + 53 * Math.sin(b) - 1.6 * Math.cos(b), cy - 53 * Math.cos(b) - 1.6 * Math.sin(b)]], c), b = k * 0.96 - 0.16; spoke(b, OLD); if (s > 0.5) spoke(b + a, k === 0 ? BACK : WOOD); if (go > 0 && k === 0) bend(cx, cy, 38, b + 0.05, b + 0.05 + (a - 0.09) * go, BACK, 1, 4); } px.outlined(() => px.ellipse(cx, cy, 9, 9, HUB)); px.rect(53, 0, 54, 61, SKY);
    for (const [y, u, on] of [[2, 0, 1], [36, 4, s]]) { px.outlined(() => px.rect(57, y, 46, 23, PAPER)); px.rect(59, y + 2, 42, 14, SKY1); px.rect(59, y + 16, 42, 5, GR); if (on < 0.5) continue; for (const v of [8, 14]) px.rect(59, y + v, 42, 2, '#e8dcc4'); for (let i = 0; i < 4; i++) { const x = 63 + i * 9 + u; px.outlined(() => px.poly([[x, y + 18], [x, y + 6], [x + 1.5, y + 4], [x + 3, y + 6], [x + 3, y + 18]], i === 1 && s > 0.5 ? BACK : '#ffffff'), '#8d7a58'); } }
    arrow(73.5, 25.4, 1.16, 11 * go, BACK, 1.2, 5); if (go >= 1) px.label('closest', 91, 31); px.rect(53, 0, 1, 61, K); return;
  }
  if (scene === 4) {
    // it really goes almost to the next spoke's place; what you see is a small step back from there
    px.rect(0, 0, 107, 61, SKY1); const g = E(0.08, 0.42), seen = E(0.54, 0.72), cx = 53, cy = 70, spoke = (b, c, w) => px.poly([[cx - w * Math.cos(b), cy - w * Math.sin(b)], [cx + w * Math.cos(b), cy + w * Math.sin(b)], [cx + 54 * Math.sin(b) + w * Math.cos(b), cy - 54 * Math.cos(b) + w * Math.sin(b)], [cx + 54 * Math.sin(b) - w * Math.cos(b), cy - 54 * Math.cos(b) - w * Math.sin(b)]], c); px.outlined(() => px.ellipse(cx, cy, 59, 59, TYRE)); px.ellipse(cx, cy, 53, 53, SCR);
    const from = -0.52, to = from + (STEP - 0.36) * g; for (const k of [0, 1]) spoke(from + k * STEP, OLD, 1.6); for (const k of [-1, 1]) spoke(to + k * STEP, WOOD, 1.6); spoke(to, RED, 2); px.outlined(() => px.ellipse(cx, cy, 15, 15, HUB)); bend(cx, cy, 30, from + 0.08, Math.max(from + 0.08, to - 0.1), GO, 1.6, 6); if (seen > 0) bend(cx, cy, 45, from + STEP - 0.05, from + STEP - 0.05 - 0.27 * seen, BACK, 1.6, 6);
    arrow(5, 15, 0, 17 * E(0.2, 0.42), GO, 1.4, 6); if (t > 0.3) px.label('really', 14, 6); if (seen > 0) { arrow(102, 15, PI, 17 * seen, BACK, 1.4, 6); px.label('looks like', 92, 6); } return;
  }
  if (scene === 5) {
    // other speeds: on it goes, or it stands; and a helicopter seen from above, flying on with its blades stood still
    px.rect(0, 0, 36, 61, SCR); px.rect(36, 0, 35, 61, '#d8e4f0'); px.rect(71, 0, 36, 61, SKY); wheel(18, 29, 12, sec * 0.5); bend(18, 29, 16, -1, -1 + 1.8 * E(0.06, 0.22), GO, 1, 5); if (t > 0.26) { wheel(53, 29, 12, 0); for (const e of [-3, 1]) px.rect(53 + e, 5, 3, 8, CAM); } if (t > 0.08) px.label('forwards', 18, 52); if (t > 0.3) px.label('still', 53, 52);
    if (t > 0.5) { const x = 89, y = 33; for (let i = 0; i < 4; i++) { const v = (i * 19 + sec * 12) % 76 - 8; px.ellipse(74 + ((i * 13) % 32), R(v), 7, 2.4, '#ffffff'); } px.outlined(() => { px.rect(x - 1, y + 6, 3, 15, RED); px.rect(x - 4, y + 19, 9, 2, CAM1); px.ellipse(x, y, 5, 8, RED); }); px.ellipse(x, y - 4, 3, 2.6, LENS); for (const b of [0.6, 0.6 + PI / 2]) px.outlined(() => px.line(R(x - 14 * Math.cos(b)), R(y - 14 * Math.sin(b)), R(x + 14 * Math.cos(b)), R(y + 14 * Math.sin(b)), CAM1, 2)); px.outlined(() => px.ellipse(x, y, 2, 2, CAM)); for (const e of [-3, 1]) px.rect(x + e, 5, 3, 8, CAM); }
    px.rect(35, 0, 1, 61, K); px.rect(71, 0, 1, 61, K); return;
  }
  // by the road itself, it rolls on forwards all the way; the snapshots are all the film ever had
  road(0, 107, 53); for (let i = 0; i < 11; i++) px.rect((i * 11) % 107, 56 + (i % 2) * 2, 4, 1, ROAD1); const x = -24 + 80 * E(0.02, 0.8); wagon(R(x), 48, 0.84, x / 7); if (t > 0.3) bend(R(x) - 9, 48, 11.6, -2.5, -2.5 + 1.3 * E(0.3, 0.45), GO, 1, 5);
  px.outlined(() => { px.rect(94, 49, 3, 9, LEG); px.rect(98, 49, 3, 9, LEG); px.rect(93, 37, 9, 13, TOP); px.ellipse(97, 31, 5, 5.4, SK); px.poly([[92, 30], [92, 26], [96, 24], [101, 25], [102, 31], [99, 27]], HAIR); }); px.rect(94, 31, 1, 2, K); px.outlined(() => { px.rect(85, 39, 3, 3, SK); px.rect(88, 39, 8, 3, TOP); }); px.rect(94, 39, 3, 3, TOP);
  if (t > 0.46) { px.outlined(() => px.rect(12, 1, 76, 23, FILM)); for (let u = 14; u < 87; u += 4) for (const v of [2, 21]) px.rect(u, v, 2, 2, FILM1); for (let i = 0; i < 3; i++) { if (E(0.46, 0.74) * 3 <= i) continue; const u = 15 + i * 24; px.rect(u, 5, 22, 15, SCR); wheel(u + 11, 12, 6, -i * 0.3, RED); } }
}
