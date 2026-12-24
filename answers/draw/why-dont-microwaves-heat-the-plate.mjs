// "Why don't microwaves heat the plate?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why don\'t microwaves heat the plate?', title = 'COOL PLATE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Your plate stays cool because microwaves pass straight through it. They heat the water in your food instead of the dish itself.',
  'Microwaves are invisible waves that water soaks up well. Your oven sends them flying through the food, and that is where they do their work.',
  'Each water molecule has two ends, positive and negative. The waves flip them back and forth, so billions twist and knock into each other until hot.',
  'A glass or ceramic plate holds hardly any water, so the waves have almost nothing to grab. Because they cannot set it spinning, they pass through.',
  'So if the plate feels warm afterwards, that heat has travelled across from the food. It did not come from the microwaves themselves.',
  'But not every plate stays cool. Metal rims can spark, and damp clay or some glazes absorb waves, so those plates can heat up themselves.',
  'And that tells you something useful. A hot mug may just have borrowed heat from its drink. The drink heats first, and the mug follows.'
];
export const seconds = [6.7, 7.4, 9.8, 7.8, 7, 8.6, 8.9];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const BODY = '#dfe5ec', BODY1 = '#f7fafc', BODY2 = '#aab5c2', INS = '#e8eef4', INS1 = '#cfd9e3', PANEL = '#3a4358', WAVE = '#8a4fe0', PL = '#ffffff', PL1 = '#cfe0ee', WARM = '#ffb35c', HOT = '#f0642f', HOT1 = '#ffd2a0';
  const POT = '#a8703e', POT1 = '#c98d55', POT2 = '#7d4f29', IN = '#fff0b8', BUT = '#ffd23e', WA = '#4a9fd4', WA1 = '#bfe6fb', TAB = '#c98a4a', TAB1 = '#e3ad70', CLAY = '#c8744a', CLAY1 = '#e0936a', GOLD = '#f2b92e', WALL = '#f3e6cf', WALL1 = '#e8d6b6';
  const mix = (a, b, f) => { f = Math.round(Math.max(0, Math.min(1, f)) * 6) / 6; return '#' + [1, 3, 5].map((i) => R(parseInt(a.substr(i, 2), 16) * (1 - f) + parseInt(b.substr(i, 2), 16) * f).toString(16).padStart(2, '0')).join(''); };
  /** A microwave: a wiggle from row a down to row b, always on its way down. */
  function wave(x, a, b, w = 2) { for (let y = R(a); y < b; y++) px.rect(R(x + 1.7 * Math.sin(y * 0.62 - sec * 5)), y, w, 1, WAVE); }
  function heat(x, y) { x = R(x); y = R(y); for (const [u, v] of [[0, 0], [1, -1], [1, -2], [0, -3], [0, -4], [1, -5]]) px.set(x + u, y + v, HOT); }
  function steam(x, y, n = 8) { for (let i = 0; i < n; i++) px.rect(R(x + 1.4 * Math.sin(i * 0.8 + sec * 3)), R(y - i), 1, 1, i < n - 2 ? '#ffffff' : BODY); }
  function arrow(x, y, a, len, c, w = 1.5, head = 5) { if (len < head + 1) return; const C = Math.cos(a), S = Math.sin(a), P = (u, v) => [x + u * C - v * S, y + u * S + v * C]; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - head * 0.6), P(len, 0), P(len - head, w + head * 0.6), P(len - head, w), P(0, w)], c)); }
  /** A plate from its side, w half as wide as it is; warm is how far heat has got into it from the middle. */
  function plate(x, y, w, warm = 0) { px.outlined(() => { px.poly([[x - w, y], [x + w, y], [x + w * 0.62, y + 5], [x - w * 0.62, y + 5]], PL); px.rect(R(x - w * 0.45), y + 5, R(w * 0.9), 2, PL1); }); px.poly([[x - w + 3, y + 1.6], [x + w - 3, y + 1.6], [x + w * 0.6, y + 5], [x - w * 0.6, y + 5]], PL1); if (warm > 0) for (let i = -R(w * warm); i <= R(w * warm); i++) for (let j = 0; j < 7; j++) { const c = px.get(R(x + i), y + j); if (c === PL || c === PL1) px.set(R(x + i), y + j, mix(HOT, c, Math.abs(i) / (w * warm) * 0.8 + 0.1)); } }
  /** A baked potato split along its top; h is how hot it is. */
  function potato(x, y, k, h) { px.outlined(() => px.ellipse(x, y, 15 * k, 7.6 * k, mix(POT, HOT, h * 0.2))); px.ellipse(x - 2 * k, y - 2 * k, 10 * k, 4 * k, mix(POT1, '#ff9a4d', h * 0.3)); for (const [u, v] of [[-10, 2], [-5, 4], [4, 4.6], [10, 2], [7, 0]]) px.rect(R(x + u * k), R(y + v * k), 1, 1, POT2); px.outlined(() => px.poly([[x - 9 * k, y - 5 * k], [x - 4 * k, y - 8 * k], [x + 5 * k, y - 8 * k], [x + 9 * k, y - 5 * k], [x + 4 * k, y - 2.4 * k], [x - 4 * k, y - 2.4 * k]], IN), POT2); px.rect(R(x - 2 * k), R(y - 7.4 * k), R(5 * k), R(3 * k), BUT); }
  function drop(x, y, r, c = WA) { px.outlined(() => { px.ellipse(x, y, r, r, c); px.poly([[x - r * 0.8, y - r * 0.4], [x + r * 0.8, y - r * 0.4], [x, y - r * 2]], c); }); px.rect(R(x - r * 0.5), R(y - r * 0.2), 1, Math.max(1, R(r * 0.6)), c === WA ? WA1 : HOT1); }
  /** A bit of the food's water, the same red and two white balls wherever it is: a is how it is turned, h how hot it has made what is round it. */
  function water(x, y, r, a, h) { if (h > 0.2) { px.ellipse(x, y, r + 2.4 + 2.4 * h, r + 2.4 + 2.4 * h, '#ffcf8a'); if (h > 0.6) px.ellipse(x, y, r + 3, r + 3, '#ff9d55'); } px.outlined(() => { for (const b of [-0.92, 0.92]) px.ellipse(x + r * 1.3 * Math.cos(a + b), y + r * 1.3 * Math.sin(a + b), r * 0.62, r * 0.62, '#ffffff'); px.ellipse(x, y, r, r, '#d9483b'); }); }
  /** The oven with its front cut away. */
  function oven(top, on) { px.rect(0, 0, 107, 61, WALL); px.outlined(() => px.rect(2, top, 103, 60 - top, BODY)); px.rect(2, top, 103, 2, BODY1); px.outlined(() => px.rect(7, top + 5, 74, 51 - top, on ? INS : INS1)); px.rect(7, 53, 74, 3, BODY2); px.outlined(() => px.rect(85, top + 5, 16, 51 - top, PANEL)); px.rect(87, top + 8, 12, 5, '#1c2436'); px.rect(89, top + 10, 2, 1, '#7dffb0'); px.rect(93, top + 10, 4, 1, '#7dffb0'); for (let i = 0; i < 6; i++) px.rect(88 + (i % 3) * 4, top + 17 + Math.floor(i / 3) * 4, 2, 2, BODY2); px.outlined(() => px.ellipse(93, 48, 4, 4, on ? '#5fd08a' : BODY2)); }

  if (scene === 0) {
    // waves rain down: they stop in the potato, which gets hot, and go straight on through the plate, which does not
    oven(18, true); const w = E(0.08, 0.34), h = E(0.3, 0.7); plate(44, 43, 29); potato(44, 37, 0.95, h);
    for (const x of [19, 68]) wave(x, 24, 24 + 29 * w); for (const x of [34, 53]) wave(x, 24, 24 + 11 * w);
    if (h > 0.3) for (const x of [40, 48]) steam(x, 28, 5); if (h > 0.8) px.label('hot', 44, 38); if (t > 0.5) px.label('cool plate', 44, 55); px.rect(0, 0, 107, 17, '#4b3a78');
    return;
  }
  if (scene === 1) {
    // cut into the potato: it is full of water, and each drop swallows the waves that reach it and gets hot
    px.rect(0, 0, 107, 61, INS); px.outlined(() => px.ellipse(53, 58, 62, 40, POT)); px.ellipse(53, 60, 59, 39, IN); const D = [[20, 41], [36, 32], [53, 28], [70, 32], [86, 41], [38, 47], [53, 42], [69, 47]], g = E(0.06, 0.3);
    for (const [i, x] of [20, 36, 53, 70, 86].entries()) wave(x - 1, 0, (D[i][1] - 6) * g);
    for (const [i, [x, y]] of D.entries()) { const h = E(0.28 + (i % 5) * 0.05 + (i > 4 ? 0.2 : 0), 0.46 + (i % 5) * 0.05 + (i > 4 ? 0.2 : 0)); water(x, y, 2.8, h > 0 ? sec * 2.4 + i : i * 1.3, h); }
    px.label('water', 53, 53); px.label('potato', 15, 55); return;
  }
  if (scene === 2) {
    // three bits of water, each with a plus end and a minus end, rocked one way and back by the wave until all is hot
    const h = E(0.2, 0.9); px.rect(0, 0, 107, 61, mix('#dff1fb', '#ffc48a', h)); for (let x = 0; x < 107; x++) { const y = R(30 + 22 * Math.sin(x * 0.085 - sec * 1.8)); px.rect(x, y - 1, 1, 3, WAVE); }
    for (const [i, x] of [21, 53, 85].entries()) { const y = i === 1 ? 32 : 28, a = PI / 2 + 1.25 * Math.sin(x * 0.085 - sec * 1.8) * (0.4 + 0.6 * h), at = (b, r) => [x + r * Math.cos(a + b), y + r * Math.sin(a + b)];
      px.outlined(() => { for (const b of [-0.92, 0.92]) px.ellipse(...at(b, 10), 5, 5, '#ffffff'); }); px.outlined(() => px.ellipse(x, y, 8.6, 8.6, '#d9483b')); px.ellipse(x - 4.4, y - 4.4, 1.6, 1.4, '#f08a7c'); const m = at(PI, 1.6); px.rect(R(m[0]) - 3, R(m[1]), 7, 2, K); for (const b of [-0.92, 0.92]) { const p = at(b, 10.4).map(R); px.rect(p[0] - 1, p[1], 3, 1, K); px.rect(p[0], p[1] - 1, 1, 3, K); } }
    if (h > 0.35) { for (let i = 0; i < R(12 * h); i++) { const f = (i * 0.618 + sec * 0.3) % 1, x = 6 + (i * 23) % 96, y = 60 - 58 * f; if (y > 48 || y < 14) heat(x, y); } } return;
  }
  if (scene === 3) {
    // the same wave through a bit of plate, with nothing in it to catch hold of, and a bit of potato, where it is caught
    px.rect(0, 0, 107, 61, INS); const g = E(0.08, 0.5); px.outlined(() => { px.poly([[2, 25], [51, 25], [41, 33], [12, 33]], PL); px.rect(16, 33, 21, 3, PL); }); px.line(13, 32, 40, 32, PL1); px.rect(17, 35, 19, 1, PL1);
    px.outlined(() => px.rect(59, 16, 44, 26, IN)); px.rect(59, 16, 44, 3, POT); const h = E(0.34, 0.66); for (const [i, [x, y]] of [[67, 25], [81, 25], [95, 25], [74, 35], [88, 35]].entries()) water(x, y, 2.3, h > 0 ? sec * 2.4 + i : i * 1.3, i < 3 ? h : h * 0.7);
    for (const x of [20, 33]) wave(x - 1, 0, 61 * g); for (const x of [67, 81, 95]) wave(x - 1, 0, 20 * Math.min(1, g * 2)); px.rect(53, 0, 1, 61, K); px.label('plate', 27, 52); px.label('food', 81, 52); return;
  }
  if (scene === 4) {
    // out on the table with no waves at all: heat creeps from the potato into the plate
    px.rect(0, 0, 107, 61, WALL); for (let x = 9; x < 107; x += 18) px.rect(x, 0, 1, 50, WALL1); px.rect(0, 50, 107, 11, TAB); px.rect(0, 50, 107, 1, TAB1); const g = E(0.12, 0.72); plate(53, 41, 46, g); potato(53, 31, 1.5, 1); for (const x of [44, 53, 62]) steam(x + 0.5, 15, 11);
    if (g > 0.5) for (let i = 0; i < 6; i++) { const f = (i * 0.37 + sec * 0.2) % 1; heat([11, 18, 25, 81, 88, 95][i], 38 - 14 * f); } if (g > 0.8) px.label('borrowed heat', 53, 56);
    return;
  }
  if (scene === 5) {
    // a metal rim spits sparks; damp clay has water of its own in it, so it catches the waves and gets hot
    px.rect(0, 0, 107, 61, INS); const g = E(0.06, 0.26), s = E(0.26, 0.4), h = E(0.5, 0.82); plate(26, 38, 21); px.outlined(() => px.rect(5, 36, 43, 2, GOLD)); px.rect(5, 36, 43, 1, '#ffe08a'); for (const x of [8, 45]) wave(x - 1, 0, 30 * g);
    if (s > 0) for (const x of [8, 45]) { const n = (5.6 + 0.5 * Math.sin(sec * 3 + x)) * s, st = (m) => Array.from({ length: 16 }, (_, q) => { const a = (q * PI) / 8, r = q % 2 ? m * 0.42 : q % 4 ? m * 0.72 : m; return [x + r * Math.cos(a), 34 + r * Math.sin(a)]; }); px.outlined(() => px.poly(st(n), BUT)); px.poly(st(n * 0.5), '#ffffff'); }
    px.rect(53, 0, 1, 61, K); const c = mix(CLAY, HOT, h * 0.8); px.outlined(() => { px.poly([[57, 34], [105, 34], [95, 44], [67, 44]], c); px.rect(71, 44, 20, 2, c); }); px.rect(58, 34, 47, 2, mix(CLAY1, WARM, h * 0.6)); for (const [i, x] of [70, 81, 92].entries()) { const a = h > 0 ? sec * 2.4 + i : i * 1.3; for (const b of [-0.92, 0.92]) px.ellipse(x + 2.4 * Math.cos(a + b), 40 + 2.4 * Math.sin(a + b), 1, 1, '#ffffff'); px.ellipse(x, 40, 1.6, 1.6, '#a8201a'); } for (const x of [70, 81, 92]) wave(x - 1, 0, 32 * E(0.4, 0.54)); if (h > 0.4) for (let i = 0; i < 4; i++) { const f = (i * 0.27 + sec * 0.25) % 1; heat([62, 75, 86, 98][i], 29 - 14 * f); }
    if (t > 0.34) px.label('metal rim', 26, 53); if (t > 0.6) px.label('damp clay', 81, 55); return;
  }
  // the drink is hot, and hands its heat to the mug round it: so the mug tells you nothing about the waves
  px.rect(0, 0, 107, 61, WALL); for (let x = 9; x < 107; x += 18) px.rect(x, 0, 1, 54, WALL1); px.rect(0, 54, 107, 7, TAB); px.rect(0, 54, 107, 1, TAB1); const g = E(0.14, 0.6), c = mix(PL, WARM, g);
  px.outlined(() => px.poly([[64, 20], [74, 20], [79, 25], [79, 37], [74, 42], [64, 42], [64, 37], [71, 37], [74, 34], [74, 28], [71, 25], [64, 25]], c)); px.outlined(() => px.rect(25, 12, 41, 42, c)); px.outlined(() => px.rect(31, 15, 29, 33, HOT)); px.rect(31, 15, 29, 2, HOT1); for (let i = 0; i < 5; i++) px.rect(33 + (i * 11) % 22, 21 + (i * 7) % 24, 4, 1, WARM); for (const x of [38, 46, 54]) steam(x, 9, 9);
  if (g > 0.3) for (let i = 0; i < 6; i++) { const f = (i / 6 + sec * 0.16) % 1; heat([12, 17, 8, 88, 93, 98][i], 50 - 34 * f); }
  const b = 0.7 * Math.sin(sec * 3); arrow(41 - b, 28, PI, 13 * E(0.08, 0.3), HOT1, 1.6, 5); arrow(50 + b, 28, 0, 13 * E(0.08, 0.3), HOT1, 1.6, 5); if (t > 0.3) px.label('drink', 46, 42); if (t > 0.5) px.label('warm mug', 88, 13);
}
