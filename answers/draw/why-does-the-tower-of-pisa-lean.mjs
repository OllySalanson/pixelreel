// "Why does the Tower of Pisa lean?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does the Tower of Pisa lean?', title = 'Why Pisa leans';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'It leans because soft, uneven ground sank under its heavy weight. One side went down more, so the tower tilted.',
  'Work began in 1173, with heavy marble storeys piled above a shallow foundation. It was only three metres, or ten feet, deep.',
  'As it grew, the south side began sinking into soft clay and sand. It\'s like a heavy wardrobe sinking slowly into a soggy lawn.',
  'The soil underneath wasn\'t one even layer. The weaker ground on the south gave way more, tilting the tower further every year.',
  'Building stopped for wars and started again, for nearly two hundred years. Builders tried to correct the tilt, but each new floor made the soft ground settle more.',
  'Engineers closed it in 1990 and spent years making it safer. They used cables and removed soil from the north side to ease the lean.',
  'Repairs reduced the lean slightly and should keep it stable for centuries. It still leans today, but engineers watch it closely.'
];
export const seconds = [7.6, 8.7, 8.4, 7.4, 10.9, 8.2, 7.2];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SKY = '#bfe3f4', SKY1 = '#dff2fa', MAR = '#fbf3df', MAR1 = '#dccba5', ARCH = '#a08a63', ARCH1 = '#87734f', LEDGE = '#c4b087', GRASS = '#6fb04a', GRASS1 = '#93cc68', FIRM = '#b98b56', FIRM1 = '#d1a873', FIRM2 = '#98703f', SOFT = '#8b7f97', SOFT1 = '#a79bb3', SOFT2 = '#6f6480', PUSH = '#f0642f', GO = '#ffd23e', ST = '#8b98a8', WOOD = '#a8703e', WOOD1 = '#c98d55', SK = '#c98f66', RED = '#d9483b', BLU = '#3f7fd6', OK = '#2fa866', HAIR = '#4a2f24', CAP = '#7d5a3a', WET = '#6db6ea';
  const rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  /** A point u along and v up from the foot of something at x, y that leans by a to the right. */
  const on = (x, y, a, u, v) => [x + u * Math.cos(a) + v * Math.sin(a), y - v * Math.cos(a) + u * Math.sin(a)];
  /** The tower, built upright cell by cell and then slid over as it leans, so that its arches stay whole: its foot's middle at x, y, k its size, a its lean, n storeys (a part of one while it is built). bend sets each storey back a little, as they were built. */
  function tower(x, y, k, a, n, bend = 0) {
    const q = k > 2 ? 9 : 3, pil = q / 3, w = q * R((16.4 * k) / q) + pil, h = Math.max(3, R(5 * k)), g = R(7 * k), N = Math.min(8, n), top = R(N < 1 ? g * N : g + h * (N - 1)), foot = R(3 * k), out = R(1.8 * k);
    const at = (u, v) => { const p = R(u - w / 2 + a * v - (bend * v * v) / (10 * k)); return [R(x) + p, R(y) - v + R(p * a)]; };
    px.outlined(() => { for (let v = -foot; v < top; v++) for (let u = -out; u < w + out; u++) {
      const i = v < 0 ? -1 : v < g ? 0 : 1 + Math.floor((v - g) / h), r = v - (i > 0 ? g + h * (i - 1) : 0), tall = i > 0 ? h : g, side = i < 0 ? -out : i === 7 ? q : 0; if (u < side || u >= w - side) continue;
      const cut = q > 3 ? Math.max(0, r - tall + 7) : 0, m = u % q, arch = i >= 0 && r > 0 && r < tall - (q > 3 ? 3 : 1) && m >= pil + cut && m < q - cut, dim = u > w * 0.7, p = at(u, v);
      px.set(p[0], p[1], i < 0 ? (dim ? LEDGE : MAR1) : arch ? (dim ? ARCH1 : ARCH) : r === 0 && i > 0 ? LEDGE : dim ? MAR1 : MAR);
    } }, K); return at(w / 2, top);
  }
  /** The ground cut open from row y: firm on the left, soft on the right. dip is how far the soft side is pressed down under x0 to x1. */
  function ground(y, x0 = 1, x1 = 0, dip = 0, split = 52) { const low = (x) => (x < x0 ? 0 : x <= x1 ? dip * (x - x0) / (x1 - x0) : dip * Math.max(0, 1 - (x - x1) / 16) ** 2); for (let x = 0; x < 107; x++) { const v = R(y + low(x)); px.rect(x, v, 1, 61 - v, FIRM); } for (let v = y; v < 61; v++) for (let x = R(split + 3 * Math.sin(v * 0.35)); x < 107; x++) if (px.get(x, v) === FIRM) px.set(x, v, SOFT); for (let i = 0; i < 60; i++) { const u = R(rnd(i) * 106), v = R(y + 3 + rnd(i + 70) * (57 - y)), c = px.get(u, v); if (c === FIRM) px.rect(u, v, 2, 1, i % 2 ? FIRM1 : FIRM2); if (c === SOFT) { px.rect(u, v, 3, 1, i % 2 ? SOFT1 : SOFT2); } } for (let x = 0; x < 107; x++) if (x < x0 || x > x1) { const v = R(y + low(x)) - 1; px.rect(x, v, 1, 2, GRASS); px.rect(x, v, 1, 1, GRASS1); } }
  function arrow(x, y, a, len, c, w = 1.5, head = 5) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c), K); }
  function sky() { px.rect(0, 0, 107, 61, SKY); px.rect(0, 0, 107, 14, SKY1); }
  /** Somebody small, feet at x, y; arms is where the hands are, from the shoulder. */
  function man(x, y, c, arms, hat) { px.outlined(() => { px.rect(x - 2, y - 4, 2, 4, '#3a4358'); px.rect(x + 1, y - 4, 2, 4, '#3a4358'); px.rect(x - 2, y - 10, 5, 6, c); px.rect(x - 1, y - 14, 4, 4, SK); }, K); if (arms) for (const [u, v] of arms) px.outlined(() => px.line(x + (u > 0 ? 3 : -2), y - 9, x + u, y - 9 + v, SK, 1), K); px.rect(x - 1, y - 14, 4, 1, hat ?? HAIR); if (hat) px.rect(x - 2, y - 13, 6, 1, hat); }

  if (scene === 0) {
    // the soft side gives way under the weight, and over it goes
    sky(); const f = E(0.12, 0.66), a = 0.135 * f; ground(45, 41, 65, 3.4 * f); tower(53, 44 + 1.4 * f, 0.55, a, 8); arrow(62, 51, PI / 2, 9 * E(0.16, 0.36), PUSH, 2, 5); arrow(43, 51, PI / 2, 6 * E(0.24, 0.36), PUSH, 1, 3); if (t > 0.5) { px.label('firm', 18, 55); px.label('soft', 88, 55); } px.rect(0, 0, 107, 17, '#2f6b52'); return;
  }
  if (scene === 1) {
    // great blocks piled up over a foot of stone only three metres deep
    sky(); ground(43); const n = 1 + 1.7 * E(0.08, 0.6); tower(48, 42, 1.12, 0, n); px.outlined(() => px.rect(36, 43, 25, 9, MAR1), K); for (let i = 0; i < 6; i++) px.rect(38 + (i % 3) * 8, 45 + Math.floor(i / 3) * 4, 5, 1, ARCH);
    // the crane, a block on its rope
    px.outlined(() => { px.rect(84, 6, 3, 37, WOOD); px.poly([[48, 5], [90, 3], [90, 6], [48, 8]], WOOD); px.line(86, 16, 74, 6, WOOD, 1); }, K); const y = 14 + 1.4 * Math.sin(sec * 1.4); px.rect(50, 7, 1, R(y - 7), K); px.outlined(() => px.rect(45, R(y), 11, 5, MAR), K); man(94, 42, BLU, [[-6, 1]], CAP); man(16, 42, RED, [[8, -4]], CAP);
    if (t > 0.3) { px.rect(66, 44, 1, 8, '#ffffff'); px.rect(64, 44, 5, 1, '#ffffff'); px.rect(64, 51, 5, 1, '#ffffff'); px.label('3 metres', 86, 50); } if (t > 0.1) px.label('1173', 16, 10); return;
  }
  if (scene === 2) {
    // the tower goes down on one side, and so does a wardrobe on a wet lawn
    sky(); const f = E(0.12, 0.7); ground(43, 15, 41, 5 * f, 28); tower(28, 41 + 2 * f, 1.02, 0.16 * f, 3); px.rect(54, 0, 53, 61, SKY1); const W = (x) => 40 + 6 * f * (x < 66 ? 0 : x < 95 ? (x - 66) / 29 : Math.max(0, 1 - (x - 95) / 14) ** 2); for (let x = 54; x < 107; x++) { px.rect(x, R(W(x)), 1, 61, GRASS); px.rect(x, R(W(x)), 1, 2, GRASS1); px.rect(x, R(W(x)) + 9, 1, 61, '#6b5236'); } for (let i = 0; i < 12; i++) { const v = (i * 17 + sec * 26) % 44, u = 57 + ((i * 29) % 49); if (v < W(u) - 4) px.line(u, R(v), u - 1, R(v) + 3, WET); } for (let i = 0; i < 16; i++) { const u = 56 + (i * 13) % 50, f2 = (i * 0.37 + sec * 0.25) % 1; px.rect(u, R(W(u) + 10 + f2 * 10), 1, 2, WET); }
    const P = (L) => L.map(([u, v]) => on(81, 41 + 3 * f, 0.19 * f, u * 0.92, v * 0.88)); px.outlined(() => { for (const e of [-10, 8]) px.poly(P([[e, -4], [e + 3, -4], [e + 3, 0], [e, 0]]), WOOD); px.poly(P([[-12, -2], [12, -2], [12, 30], [-12, 30]]), WOOD); px.poly(P([[-14, 29], [14, 29], [13, 33], [-13, 33]]), WOOD1); }, K); px.outlined(() => { px.poly(P([[-10, 1], [0, 1], [0, 27], [-10, 27]]), '#4a2f22'); px.poly(P([[1, 1], [10, 1], [10, 27], [1, 27]]), WOOD1); }, '#7d5230'); { const p = P([[3, 14]])[0]; px.outlined(() => px.rect(R(p[0]), R(p[1]), 1, 2, GO), K); } for (const [u, c, l] of [[-9, RED, 9], [-6, BLU, 6], [-3, GO, 11]]) px.poly(P([[u, 24], [u + 1, 25], [u + 2, 24], [u + 2.6, l], [u - 0.6, l]]), c); px.poly(P([[-10, 25.4], [0, 25.4], [0, 26.4], [-10, 26.4]]), ST); px.rect(53, 0, 1, 61, K); px.label('like a wardrobe', 80, 6); return;
  }
  if (scene === 3) {
    // close on what is under it: hardly pressed on one side, squashed right down on the other
    sky(); const f = E(0.12, 0.7), a = 0.14 * f, top = (x) => 22 + (x > 24 && x < 84 ? 9 * f * Math.max(0, (x - 40) / 44) : x >= 84 ? 9 * f * Math.max(0, 1 - (x - 84) / 20) ** 2 : 0); for (let x = 0; x < 107; x++) { const soft = x > 53, y = R(top(x)); px.rect(x, y, 1, 61 - y, soft ? SOFT : FIRM); for (let q = 1; q < 6; q++) { const v = R(y + (61 - y) * q / 6 + Math.sin(x * 0.2 + q)); px.rect(x, v, 1, 1, soft ? (q % 2 ? SOFT1 : SOFT2) : (q % 2 ? FIRM1 : FIRM2)); } if (x < 24 || x > 84) { px.rect(x, y - 1, 1, 2, GRASS); px.rect(x, y - 1, 1, 1, GRASS1); } } px.rect(53, 26, 1, 35, K);
    tower(54, 20 + 4 * f, 2.7, a, 2); arrow(74, 38 + 2 * f, PI / 2, 18 * E(0.14, 0.56), PUSH, 3, 7); arrow(34, 34, PI / 2, 8 * E(0.26, 0.4), PUSH, 1.5, 4); px.label('firm', 14, 53); px.label('soft', 95, 53); return;
  }
  if (scene === 4) {
    // storey after storey goes on, each set a little straighter, and down it goes some more
    sky(); const n = 3 + 5 * E(0.06, 0.78), f = 0.4 + 0.6 * E(0.1, 0.84); ground(45, 40, 63, 4 * f); const p = tower(50, 43.4 + 1.8 * f, 0.84, 0.17 * f, n, 0.013); if (n < 8) { const y = R(p[1] - 8 + 1.4 * Math.sin(sec * 3)); px.rect(R(p[0]), 0, 1, Math.max(0, y), K); px.outlined(() => px.rect(R(p[0]) - 5, y, 11, 4, MAR), K); } arrow(43, 50, PI / 2, 6, PUSH, 1, 3); arrow(61, 51, PI / 2, 5 + 5 * f, PUSH, 1 + 1.6 * f, 5); if (t > 0.2) px.label('more weight', 87, R(Math.max(6, p[1] + 2))); man(16, 44, RED, [[8, -4]], CAP); return;
  }
  if (scene === 5) {
    // cables hold it, soil is drawn out from under the high side, and it comes back a little
    sky(); const s = E(0.16, 0.5), b = E(0.42, 0.8), a = 0.17 - 0.05 * b; ground(47, 47, 73, 4.6 - 1.4 * b, 60); const c = on(59, 46.5, a, -6, 24), d = on(59, 46.5, a, -6.4, 18); px.outlined(() => px.rect(2, 17, 3, 30, WOOD), K); for (const [i, q] of [c, d].entries()) px.outlined(() => px.line(5, 19 + i * 6, R(q[0]), R(q[1]), ST, 1), K); tower(59, 46.5, 0.86, a, 8, 0.01);
    // the drill on its little engine goes in slantwise from the high side, and earth comes up it
    px.outlined(() => px.line(27, 42, R(27 + 22 * s), R(42 + 14 * s), ST, 2), K); if (s > 0.95) { px.ellipse(50, 56, 4 * (1 - 0.6 * b) + 1, 2, '#5a4326'); for (let i = 0; i < 4; i++) { const g = (i / 4 + sec * 0.4) % 1; px.rect(R(49 - 21 * g), R(56 - 13 * g), 2, 2, FIRM1); } } px.outlined(() => { px.line(25, 42, 21, 45, GO, 2); px.line(17, 34, 12, 45, GO, 2); px.line(10, 29, 30, 44, GO, 4); }, K); px.outlined(() => px.line(R(8 + 14 * s), R(27 + 10.5 * s), 29, 43, ST, 1), K); man(36, 46, BLU, [[-7, 0]], RED); if (b > 0) px.outlined(() => px.poly([[8, 46], [11, 46 - 4 * b], [16, 46 - 5 * b], [20, 46]], FIRM), K);
    if (b > 0) arrow(92, 16, PI, 14 * b, OK, 1.5, 5); if (t > 0.1) px.label('1990', 20, 8); return;
  }
  // still leaning, by as much as the gap from a line hung straight down; and an engineer comes to measure it
  sky(); for (const [x, y] of [[90, 9], [14, 24]]) { px.ellipse(x + R(2 * Math.sin(sec * 0.4)), y, 9, 3, '#ffffff'); px.ellipse(x + 3 + R(2 * Math.sin(sec * 0.4)), y - 2, 5, 3, '#ffffff'); }
  ground(50, 34, 62, 3.4); tower(50, 48.4, 0.92, 0.115, 8, 0.008); const l = 38 * E(0.08, 0.3), sway = 0.8 * Math.sin(sec * 1.5); px.outlined(() => px.line(37, 6, 42, 6, WOOD, 1), K); for (let y = 8; y < 8 + l; y++) px.rect(R(38 + sway * (y - 8) / 38), y, 1, 1, K); px.outlined(() => px.poly([[36 + sway, 8 + l], [40 + sway, 8 + l], [38 + sway, 12 + l]], GO), K);
  if (t > 0.3) { px.label('straight', 24, 14); px.label('leans', 73, 14); } man(80, 49, BLU, [[-6, -1]], GO); px.outlined(() => px.rect(70, 37, 5, 6, '#ffffff'), K); for (const v of [39, 41]) px.rect(71, v, 3, 1, ST); const g = E(0.5, 0.66); if (g > 0) px.outlined(() => { px.line(91, 34, R(91 + 4 * Math.min(1, g * 2)), R(34 + 4 * Math.min(1, g * 2)), OK, 2); if (g > 0.5) px.line(95, 38, R(95 + 14 * (g - 0.5)), R(38 - 20 * (g - 0.5)), OK, 2); }, K);
}
