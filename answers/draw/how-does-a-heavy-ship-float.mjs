// "How does a heavy ship float?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a heavy ship float?', title = 'HOW SHIPS FLOAT';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A ship floats because it pushes aside as much water as it weighs. The water around it pushes back, and holds it up.',
  'Steel is heavy, of course. But a ship is mostly empty space, spread wide to push lots of water aside.',
  'Think of pressing a big empty bucket down in a bath. The water pushes back harder the deeper you press.',
  'Water presses harder the further down you go. Under the ship it presses up hard enough to hold its whole weight.',
  'As the ship sinks a little, it pushes more water aside and gets more lift. It stops when the lift matches its weight.',
  'That\'s why a loaded ship sits lower in the water than an empty one. The painted line shows how deep it is allowed to sink.'
];
export const seconds = [7.7, 6.5, 6.4, 7.4, 7.2, 6.6];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const SKY = '#cfeaf5', SKY1 = '#e6f5fb', SEA = '#4a9fd4', SEA1 = '#8fcdf0', SEA2 = '#2f7cb3', SEA3 = '#225f92', BED = '#c9a368', BED1 = '#e2c48c';
  const HULL = '#2f4668', HULL1 = '#4f6e9a', RED = '#c8433c', RED1 = '#e8776c', RED2 = '#9a2d2a', ST = '#aab5c2', ST1 = '#e3e9f0', ST2 = '#76838f', AIR = '#fdf6e3', AIR1 = '#efe2c2', WH = '#ffffff', WH2 = '#d5dde6';
  const UP = '#ffd23e', DOWN = '#f0642f', BOX = ['#e0713a', '#3f9482', '#e2b04a', '#7a5fc4', '#d9483b', '#4a86c9'], SK = '#a8704a', SK2 = '#86552f', SLV = '#7a5fc4', SLV1 = '#a08be0';

  const wave = (x, amp = 1) => amp * Math.sin(x * 0.22 + sec * 1.6);
  /** The sea from row y down, darker the deeper; its top moves a little. */
  function sea(y, x0 = 0, x1 = 107, bottom = 61) { for (let x = x0; x < x1; x++) { const top = R(y + wave(x)); px.rect(x, top, 1, bottom - top, SEA); px.rect(x, top, 1, 1, WH); px.rect(x, top + 1, 1, 1, SEA1); const m = R(y + (bottom - y) * 0.42), n = R(y + (bottom - y) * 0.74); if (m < bottom) px.rect(x, m, 1, bottom - m, SEA2); if (n < bottom) px.rect(x, n, 1, bottom - n, SEA3); } }
  function arrow(x, from, to, c, w = 1, head = 4) { const d = Math.sign(to - from), len = Math.abs(to - from); if (len < head + 2) return; px.outlined(() => { for (let i = 0; i < len - head; i++) px.rect(R(x) - w, R(from + d * i), 2 * w + 1, 1, c); for (let i = 0; i <= head; i++) px.rect(R(x) - i - (w > 1 ? w - 1 : 0), R(to - d * i), 2 * i + 1 + (w > 1 ? 2 * (w - 1) : 0), 1, c); }); }

  // a cargo ship from its side, its bow to the right. x is its stern, y the row its deck is on, k its size. o.cut shows how empty it is; o.load is how many boxes are on it
  function ship(x, y, k, o = {}) {
    const P = (pts) => pts.map(([u, v]) => [x + u * k, y + v * k]), hull = [[0, 0], [70, 0], [80, -4], [75, 10], [68, 17], [6, 17], [2, 12]], n = o.load ?? 0;
    // boxes on the deck, set down one by one
    for (let i = 0; i < n; i++) { const col = i % 5, row = Math.floor(i / 5), bw = 9 * k, bh = 6.6 * k, bx = x + (21 + col * 9.6) * k, by = y - (row + 1) * bh - (o.drop && i === Math.floor(n - 0.001) ? o.drop : 0); px.outlined(() => px.rect(R(bx), R(by), R(bw), R(bh), BOX[(i * 5 + row) % 6])); for (let q = 2; q < bw - 1; q += 3) px.rect(R(bx) + q, R(by) + 1, 1, Math.max(1, R(bh) - 2), shade(BOX[(i * 5 + row) % 6])); }
    // the bridge at the back
    px.outlined(() => { px.poly(P([[4, 0], [4, -14], [17, -14], [17, 0]]), WH); px.poly(P([[2, -14], [19, -14], [19, -18], [2, -18]]), WH); px.poly(P([[6, -18], [6, -24], [11, -24], [11, -18]]), RED); }); px.poly(P([[15, 0], [15, -14], [17, -14], [17, 0]]), WH2);
    for (const v of [-11, -6]) for (const u of [6, 10]) px.rect(R(x + u * k), R(y + v * k), Math.max(2, R(2.4 * k)), Math.max(1, R(2 * k)), '#4a86c9'); px.rect(R(x + 13 * k), R(y - 17 * k), R(5 * k), Math.max(1, R(2 * k)), '#4a86c9');
    px.outlined(() => px.poly(P(hull), HULL)); px.poly(P([[2.4, 9], [75.4, 9], [68, 17], [6, 17], [2, 12]]), RED); px.poly(P([[0, 0], [70, 0], [80, -4], [79.4, -2.6], [70, 1.4], [0, 1.4]]), HULL1); px.poly(P([[6, 17], [68, 17], [69.4, 15.4], [5, 15.4]]), RED2); px.poly(P([[2.4, 9], [75.4, 9], [75, 10], [2.2, 10]]), RED1);
    if (o.cut) { px.outlined(() => px.poly(P([[20, 2.6], [66, 2.6], [66, 12.4], [63, 14.4], [20, 14.4]]), AIR)); px.poly(P([[20, 12.6], [65, 12.6], [63, 14.4], [20, 14.4]]), AIR1); for (const u of [31.5, 43, 54.5]) px.rect(R(x + u * k), R(y + 2.6 * k), 1, R(11.8 * k), ST2); }
  }
  function shade(c) { return '#' + [1, 3, 5].map((i) => Math.max(0, R(parseInt(c.substr(i, 2), 16) * 0.78)).toString(16).padStart(2, '0')).join(''); }

  if (scene === 0) {
    // lowered on to the sea, it sinks a little, the water it pushes aside goes up round it, and the push from beneath holds it
    px.rect(0, 0, 107, 61, SKY); px.rect(0, 26, 107, 6, SKY1); const d = E(0.06, 0.4), up = E(0.4, 0.64), Z = 0.66, y = R(35 + 3 * d + 0.6 * Math.sin(sec * 1.6)), X = 27; ship(X, y, Z, { load: 5 });
    const kept = []; for (let i = 0; i < 107; i++) for (let j = 0; j < 61; j++) kept.push(px.get(i, j)); sea(44 - d); for (let i = 0; i < 107; i++) for (let j = 0; j < 61; j++) { const c = kept[i * 61 + j], v = (j - y) / Z, u = (i - X) / Z; if (v >= -10 && v <= 18.6 && u > -1.6 && u < 82 && c !== SKY && c !== SKY1) px.set(i, j, c); }
    px.rect(0, 0, 107, 17, '#2c5f8a'); if (up > 0) for (let k = 0; k < 5; k++) arrow(35 + k * 9, 59, y + 14 + 0.5 * Math.sin(sec * 3 + k) + 4 * (1 - up), UP, 1, 3);
    return;
  }
  if (scene === 1) {
    // the same steel twice: in a lump it goes to the bottom, spread out hollow it floats
    px.rect(0, 0, 107, 61, SKY); px.rect(0, 0, 107, 8, SKY1); sea(26); px.rect(0, 54, 107, 7, BED); px.rect(0, 54, 107, 1, BED1); px.rect(52, 0, 1, 61, K);
    const f = E(0.1, 0.42), y = R(6 + 36 * f * f), yy = R(-24 + 43 * E(0.1, 0.46)) + R(0.6 * Math.sin(sec * 1.6));
    px.outlined(() => px.rect(16, y, 20, 13, ST)); px.rect(16, y, 20, 2, ST1); px.rect(16, y, 2, 13, ST1); px.rect(34, y + 2, 2, 11, ST2); px.rect(16, y + 11, 20, 2, ST2); for (const [a, b] of [[20, 4], [31, 4], [20, 8], [31, 8]]) px.rect(a, y + b, 1, 1, ST2);
    if (f > 0.5) for (let k = 0; k < 7; k++) { const q = (k * 0.618 + sec * 0.5) % 1, r = k % 3 ? 1 : 2, u = R(18 + (k * 5) % 16 + Math.sin(q * 7 + k)), v = R(y - 3 - (y - 30) * q); px.rect(u, v, r + 1, r + 1, WH); if (r > 1) px.rect(u + 1, v + 1, 1, 1, SEA1); }
    // the same grey steel beaten out into a ship, cut open from end to end: nothing in it but air
    const at = (L) => L.map(([u, v]) => [u, yy + v]); px.outlined(() => { px.poly(at([[58, 1], [58, -9], [68, -9], [68, 1]]), ST); px.poly(at([[61, -9], [61, -14], [65, -14], [65, -9]]), ST2); px.poly(at([[55, 0], [98, 0], [104, -4], [100, 14], [96, 20], [60, 20], [56, 15]]), ST); }); px.poly(at([[55, 0], [98, 0], [104, -4], [103, -2], [98, 2], [55, 2]]), ST1); px.poly(at([[60, 20], [96, 20], [98, 18], [58, 18]]), ST2); for (const u of [60, 64]) px.rect(u, yy - 6, 2, 2, '#4a86c9');
    px.outlined(() => px.poly(at([[60, 3], [97, 3], [96, 12], [93, 15.4], [63, 15.4], [60, 12]]), AIR)); px.poly(at([[60, 13], [96, 13], [93, 15.4], [63, 15.4]]), AIR1);
    if (f > 0.9) { px.label('same steel', 80, 49); px.label('air', 78, yy + 9); } return;
  }
  if (scene === 2) {
    // two hands press an empty bucket down into a bath, and the deeper it goes the harder the water pushes back
    px.rect(0, 0, 107, 61, '#e9f1ea'); for (let i = 0; i < 8; i++) px.rect(i * 14, 0, 1, 61, '#d6e3da'); for (let i = 0; i < 5; i++) px.rect(0, i * 13, 107, 1, '#d6e3da'); const d = E(0.12, 0.56) + 0.03 * Math.sin(sec * 3), y = 12.4 + 8.6 * d, lev = 30 - 5 * d;
    px.outlined(() => px.poly([[3, 20], [104, 20], [98, 52], [92, 57], [15, 57], [9, 52]], WH)); px.rect(3, 20, 102, 2, WH2); px.poly([[9, 22], [98, 22], [93, 50], [88, 53], [19, 53], [14, 50]], '#eef4f8');
    for (let r = R(lev); r < 53; r++) { const q = r < 50 ? (r - 22) / 28 * 5 : 5 + (r - 50) * 1.6; px.rect(R(9 + q), r, R(89 - 2 * q), 1, r > 44 ? SEA2 : SEA); } px.rect(R(9 + (lev - 22) / 28 * 5), R(lev), R(89 - 2 * (lev - 22) / 28 * 5), 1, WH); px.rect(R(9 + (lev - 22) / 28 * 5), R(lev) + 1, R(89 - 2 * (lev - 22) / 28 * 5), 1, SEA1);
    // a big bucket with nothing in it
    px.outlined(() => px.poly([[34, y], [73, y], [68, y + 19], [39, y + 19]], '#d9483b')); px.poly([[36, y + 3], [40, y + 3], [44, y + 19], [41, y + 19]], '#ff8f7f'); px.poly([[68, y + 3], [72, y + 3], [68, y + 19], [65, y + 19]], '#a8332a'); px.outlined(() => px.ellipse(53.5, y, 20, 3, '#ff8f7f')); px.ellipse(53.5, y + 0.4, 17, 1.8, '#7d241f');
    // an arm down to each side of its rim
    for (const s of [0, 1]) { const X = (u) => (s ? 107 - u : u); px.outlined(() => { px.poly([[X(20), -4], [X(33), -4], [X(37), R(y) - 5], [X(28), R(y) - 4]], SLV); }); px.outlined(() => { px.poly([[X(28), R(y) - 6], [X(37), R(y) - 7], [X(40), R(y) - 1], [X(39), R(y) + 3], [X(33), R(y) + 3], [X(29), R(y) - 1]], SK); }); px.poly([[X(28), R(y) - 6], [X(37), R(y) - 7], [X(37), R(y) - 6], [X(28), R(y) - 5]], SLV1); for (const u of [33, 35, 37]) px.rect(X(u) - (s ? 1 : 0), R(y) - 1, 1, 4, SK2); }
    for (const x of [44, 53, 62]) { const tip = y + 22 + Math.sin(sec * 3 + x); if (d > 0.06) arrow(x, Math.min(52, tip + 5 + 10 * d), tip, UP, d > 0.5 ? 1 : 0, d > 0.5 ? 3 : 2); }
    return;
  }
  // ---------- a ship cut straight across, seen from its end: a wide steel box with nothing in it ----------
  function section(cx, y, w, h, o = {}) {
    px.outlined(() => px.poly([[cx - w, y], [cx + w, y], [cx + w, y + h - 6], [cx + w - 6, y + h], [cx - w + 6, y + h], [cx - w, y + h - 6]], RED)); px.rect(cx - w, y, 2 * w + 1, o.dry ?? 8, HULL); px.rect(cx - w, y, 2, h - 6, HULL1); px.rect(cx - w, y + (o.dry ?? 8), 2, h - 6 - (o.dry ?? 8), RED1);
    px.outlined(() => px.poly([[cx - w + 4, y], [cx + w - 4, y], [cx + w - 4, y + h - 7], [cx + w - 8, y + h - 4], [cx - w + 8, y + h - 4], [cx - w + 4, y + h - 7]], SKY)); px.rect(cx - w + 4, y - 1, 2 * w - 7, 1, SKY);
  }
  if (scene === 3) {
    // the deeper the water, the harder it presses: small pushes near the top, great ones from beneath
    px.rect(0, 0, 107, 61, SKY); const a = E(0.1, 0.4), b = E(0.42, 0.7), lift = R(2.4 * b + 0.6 * Math.sin(sec * 1.6)); sea(13); section(53, 6 - lift, 30, 34, { dry: 9 });
    for (const [i, y] of [18, 27, 36].entries()) { const len = (4 + i * 3.4) * a, th = i > 1 ? 1 : 0; if (len > 3) for (const s of [-1, 1]) { const tip = s < 0 ? 20 : 86, from = tip + s * (len + 3); px.outlined(() => { px.rect(Math.min(from, tip - s * -2), y - lift - th, Math.abs(tip - from), 2 * th + 1, SEA1); for (let k = 0; k < 3 + th; k++) px.rect(tip + s * k, y - lift - k, 1, 2 * k + 1, SEA1); }); } }
    if (b > 0) for (const x of [35, 53, 71]) arrow(x, 59, 45 - lift + 8 * (1 - b) + 0.7 * Math.sin(sec * 3 + x), UP, 1, 3); const g = E(0.5, 0.74); arrow(42, 8 - lift, 8 - lift + 24 * g, DOWN, 4, 6); if (g > 0.9) px.label('weight', 65, 19);
    return;
  }
  if (scene === 4) {
    // it sinks, pushing water aside, and the push up grows until it is as big as the weight down
    px.rect(0, 0, 107, 61, SKY); const d = E(0.08, 0.62), y = R(8 + 10 * d + 0.5 * Math.sin(sec * 1.6)), lev = 34 - 4 * d; px.rect(0, 0, 107, 5, SKY1); sea(lev); section(42, y, 26, 26, { dry: 12 });
    if (d > 0.1) for (const x of [26, 42, 58]) arrow(x, Math.min(59, y + 34 + 8 * d), y + 29, UP, d > 0.6 ? 1 : 0, d > 0.6 ? 3 : 2);
    // the two of them side by side, in the one scale: the weight always the same, the lift growing to it
    px.rect(77, 0, 30, 61, '#f3dfae'); px.rect(76, 0, 1, 61, K); arrow(84, 16, 44, DOWN, 1, 4); arrow(100, 44, 44 - 28 * d, UP, 1, 4); px.label('weight', 88, 6); if (d > 0.4) px.label('lift', 96, 54);
    if (d > 0.97) { px.rect(90, 28, 5, 1, K); px.rect(90, 31, 5, 1, K); }
    return;
  }
  // an empty ship high in the water and a loaded one low, each with its painted line
  px.rect(0, 0, 107, 61, SKY); px.rect(0, 0, 107, 6, SKY1); const n = 10 * E(0.08, 0.6), deep = E(0.08, 0.62), bob = R(0.5 * Math.sin(sec * 1.6)), W = 37;
  const one = (x, load, y) => { if (load >= 1 && load < 9.99) { const i = Math.floor(load) - 1, u = R(x + (21 + (i % 5) * 9.6 + 4.5) * 0.6); px.rect(u, 0, 1, R(y - (Math.floor(i / 5) + 1) * 4 - 9 * (1 - (load % 1))), K); } ship(x, y, 0.6, { load: Math.floor(load), drop: load < 10 && load > 0 ? R(9 * (1 - load % 1)) : 0 }); };
  one(1, 0, 28 + bob); one(55, n + 0.001, 28 + R(5 * deep) + bob);
  const back = []; for (let i = 0; i < 107; i++) for (let j = 28; j < 61; j++) back.push(px.get(i, j)); sea(W); for (let i = 0; i < 107; i++) for (let j = 28; j < 61; j++) { const c = back[i * 33 + j - 28]; if ((c === RED || c === RED1 || c === RED2 || c === HULL || c === HULL1 || c === K) && j < 52) px.set(i, j, c); }
  px.rect(52, 0, 1, 61, K);
  // the line painted on each, and the mark of it in a ring
  for (const [x, y] of [[24, 26 + bob], [78, 26 + R(5 * deep) + bob]]) { px.rect(x - 7, y + 6, 15, 1, WH); for (let k = 0; k < 24; k++) { const a = (k * Math.PI) / 12; px.set(R(x + 3.4 * Math.cos(a)), R(y + 6 + 3.4 * Math.sin(a)), WH); } }
  if (t > 0.66) { px.rect(78, 42 + bob, 1, 5, WH); px.label('load line', 78, 51); }
}
