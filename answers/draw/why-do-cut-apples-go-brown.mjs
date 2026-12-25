// "Why do cut apples go brown?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do cut apples go brown?', title = 'BROWN APPLE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A cut apple turns brown because air reaches the pale flesh inside. The browning is harmless, though the apple may lose some of its crunch.',
  'Inside a whole apple, every tiny cell is shut, and the skin keeps most of the air out. So the flesh stays pale and crisp.',
  'Your knife breaks open thousands of tiny cells inside the apple. Things that were kept apart are suddenly mixed together.',
  'Now oxygen from the air meets natural chemicals and enzymes in the flesh. The enzymes help them join oxygen and make brown pigment.',
  'It is a bit like an iron nail left out in the rain turning rusty brown. In both, oxygen in the air helps make the new colour.',
  'Lemon juice slows the enzymes down, and covering the apple keeps air away. Eating it soon works best of all.',
  'So brown flesh is not mould or rot, just the effect of air after cutting. Keep the air off, and the apple stays pale longer.'
];
export const seconds = [7.4, 8.1, 6.6, 7.8, 7.8, 6.6, 7.3];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const SKIN = '#d9483b', PALE = '#fbf1cd', PALE1 = '#fffbe8', TAN = '#e0bd84', BR = '#b07c42', PIP = '#5a3a28', CORE = '#e6d8a4', LEAF = '#5fae5c', LEAF1 = '#8fd07f', BACK = '#cfe6e0', BACK1 = '#b9d6cf', TAB = '#c98d52', TAB1 = '#e3ad70';
  const OX = '#4a9fd4', OX1 = '#cdeeff', ENZ = '#f2962e', ENZ1 = '#ffc978', CHE = '#8cc25a', CHE1 = '#c4e69a', ST = '#aab5c2', ST1 = '#e3e9f0', ST2 = '#76838f', RUST = '#c4622d', RUST1 = '#e8924f', HAND = '#3a4152', YEL = '#ffd23e', YEL2 = '#d9a51e';

  const mix = (a, b, f) => '#' + [1, 3, 5].map((i) => R(parseInt(a.substr(i, 2), 16) + (parseInt(b.substr(i, 2), 16) - parseInt(a.substr(i, 2), 16)) * Math.round(f * 7) / 7).toString(16).padStart(2, '0')).join(''), rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  /** A bit of the air that matters: two blue balls together, the same wherever it is. */
  function oxygen(x, y, k = 1) { x = R(x); y = R(y); const r = k > 1.1 ? 2.4 : 2, d = k > 1.1 ? 3 : 2.5; for (const e of [-1, 1]) { px.outlined(() => px.ellipse(x + e * d, y, r, r, e < 0 ? OX : '#7fc4f0')); px.set(x + e * d - 1, y - 1, OX1); } }
  const EDGE = [[0, -11], [4, -13.4], [9, -13], [13.4, -8.6], [14.6, -2], [13, 5.6], [8.4, 11.6], [4, 13], [0, 11.8], [-4, 13], [-8.4, 11.6], [-13, 5.6], [-14.6, -2], [-13.4, -8.6], [-9, -13], [-4, -13.4]];
  /** Half an apple with its cut side to us: x, y its middle, k its size, b how brown it has gone (0 to 1), rind how thick its skin is drawn. */
  function half(x, y, k, b, rind = 1) {
    px.outlined(() => px.line(R(x), R(y - 11 * k), R(x + 2 * k), R(y - 17 * k), PIP, k > 1 ? 2 : 1)); px.outlined(() => px.poly(EDGE.map(([u, v]) => [x + u * k, y + v * k]), SKIN)); const s = 1 - rind * 1.5 / 14;
    for (let j = -14 * k; j <= 14 * k; j++) for (let i = -15 * k; i <= 15 * k; i++) { const u = i / k / s, v = j / k / s; if (!within(u, v)) continue; const far = Math.hypot(u, v) / 14, n = 0.5 + 0.25 * Math.sin(u * 0.9 + 1.3 * Math.sin(v * 0.5)) + 0.25 * Math.sin(v * 0.8 + u * 0.3), q = b * 1.9 - 0.5 * n - 0.25 * (1 - far); px.set(R(x + i), R(y + j), q > 0.95 ? BR : q > 0.35 ? TAN : u + v < -9 ? PALE1 : PALE); }
    const c = b > 0.7 ? '#8f6232' : CORE; for (let a = 0; a < 40; a++) { const g = a * Math.PI / 20; px.set(R(x + 4.6 * k * Math.sin(g) * (1 - 0.16 * Math.cos(g))), R(y - 5.8 * k * Math.cos(g)), c); } for (const e of [-1, 1]) px.outlined(() => px.poly([[x + e * 1.9 * k, y - 3 * k], [x + e * 3.2 * k, y + 0.6 * k], [x + e * 1.9 * k, y + 2.4 * k], [x + e * 0.8 * k, y + 0.6 * k]], PIP), b > 0.7 ? '#6b4722' : '#b59a5e');
  }
  function within(u, v) { let odd = false; for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) { const [a, b] = EDGE[i], [c, d] = EDGE[j]; if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) odd = !odd; } return odd; }
  function leaf(x, y, k) { px.outlined(() => px.poly([[x, y], [x + 4 * k, y - 4 * k], [x + 10 * k, y - 4 * k], [x + 7 * k, y]], LEAF)); px.poly([[x + 1 * k, y - 0.6 * k], [x + 4 * k, y - 3.4 * k], [x + 9 * k, y - 3.6 * k]], LEAF1); }
  /** Clear wrap pulled tight round half an apple and twisted at the top. */
  function wrap(x, y, k) { const g = 1.13; for (let i = 0; i < EDGE.length; i++) { const [a, b] = EDGE[i], [c, d] = EDGE[(i + 1) % EDGE.length]; px.line(R(x + a * k * g), R(y + b * k * g), R(x + c * k * g), R(y + d * k * g), '#5f9ccc', 1); } px.outlined(() => px.poly([[x - 2, y - 12 * k], [x - 6 * k, y - 19 * k], [x, y - 17 * k], [x + 6 * k, y - 19 * k], [x + 2, y - 12 * k]], '#eaf6fd'), '#5f9ccc'); for (const [u, v, n] of [[-9, -2, 7], [-7, 2, 5], [5, 7, 5], [7, -5, 4]]) for (let i = 0; i < n * k; i++) px.set(R(x + u * k + i), R(y + v * k - i), '#ffffff'); for (const [u, v] of [[-3, -10], [3, -9]]) px.line(R(x + u * k), R(y + v * k), R(x + u * 0.4 * k), R(y - 13 * k), '#a9cfe8'); }
  /** One tiny room of the flesh: a green thing and orange helpers kept apart while its wall is whole; torn is how far they have run together. */
  function room(x, y, w, h, torn) { px.outlined(() => px.poly([[x + 2, y + 1], [x + w - 3, y + 1], [x + w - 1, y + 3], [x + w - 1, y + h - 3], [x + w - 3, y + h - 1], [x + 2, y + h - 1], [x, y + h - 3], [x, y + 3]], '#fffbe8'), torn > 0.2 ? '#ead9ac' : '#b8965a'); if (torn < 0.6) px.outlined(() => px.ellipse(x + w * 0.36, y + h / 2, 2.6, 2, CHE), '#5d8f3c'); else for (const [u, v] of [[0.3, 0.3], [0.62, 0.66], [0.44, 0.5]]) px.rect(R(x + w * u), R(y + h * v), 2, 1, CHE); for (const [u, v] of torn < 0.6 ? [[0.74, 0.28], [0.78, 0.62]] : [[0.42, 0.24], [0.56, 0.5]]) px.rect(R(x + w * u), R(y + h * v), 2, 2, ENZ); }
  function table(y) { px.rect(0, 0, 107, 61, BACK); for (let v = 5; v < y; v += 11) px.rect(0, v, 107, 1, BACK1); for (let u = 9; u < 107; u += 16) px.rect(u, 0, 1, y, BACK1); px.rect(0, y, 107, 61 - y, TAB); px.rect(0, y, 107, 1, TAB1); }

  if (scene === 0) {
    // air comes to the cut side, and it goes brown while we look
    table(54); const b = E(0.24, 0.92); half(54, 43, 1.14, b, 0.8); leaf(56, 25, 0.8); for (let i = 0; i < 6; i++) { const f = ((i >> 1) / 3 + (i % 2) * 0.17 + sec * 0.16) % 1, side = i % 2 ? 1 : -1, y0 = [31, 49, 40][i >> 1]; oxygen(54 + side * (50 - 26 * f), y0 + 1.5 * Math.sin(f * 8 + i), 1); } px.rect(0, 0, 107, 17, '#3f6b4a'); if (t > 0.1) px.label('oxygen', 15, 23); return;
  }
  if (scene === 1) {
    // a whole apple, and close up on its skin: the air knocks on it and goes away again, and every room behind it is shut
    table(56); px.outlined(() => px.line(31, 15, 34, 6, PIP, 2)); px.outlined(() => px.poly(EDGE.map(([u, v]) => [31 + u * 1.7, 34 + v * 1.7]), SKIN)); px.poly([[48, 20], [54, 30], [52, 44], [44, 53], [38, 55], [46, 44], [50, 32]], '#b8362d'); px.ellipse(20, 25, 5, 7, '#ee7a6a'); px.ellipse(19, 23, 2, 3, '#ffd0c4'); leaf(35, 9, 1.1);
    const X = 80, Y = 27, Z = 23; px.outlined(() => px.line(X + 15, Y + 18, X + 24, Y + 29, TAB, 3)); px.outlined(() => px.ellipse(X, Y, Z + 2, Z + 2, ST)); const old = []; for (let v = -Z - 19; v <= Z + 19; v++) for (let u = -Z - 19; u <= Z + 19; u++) if (u * u + v * v > Z * Z) old.push([X + u, Y + v, px.get(X + u, Y + v)]);
    px.rect(X - Z, Y - Z, 2 * Z, 2 * Z + 1, BACK); px.rect(X - Z, Y - Z, Z + 2, 2 * Z + 1, PALE); for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) room(X - Z + 1 + c * 11 - (r % 2) * 3, Y - Z - 1 + r * 9, 11, 9, 0); px.rect(X - 1, Y - Z, 6, 2 * Z + 1, SKIN); px.rect(X - 1, Y - Z, 1, 2 * Z + 1, '#b8362d'); px.rect(X + 5, Y - Z, 1, 2 * Z + 1, K); for (let i = 0; i < 3; i++) { const f = (sec * 0.5 + i * 0.37) % 1, d = Math.abs(f - 0.5) * 2; oxygen(X + 11 + 5 * d, Y - 12 + i * 11, 1); } for (const [x, y, c] of old) if (c && x < 107 && y >= 0) px.set(x, y, c);
    for (let i = 0; i < 2; i++) oxygen([5, 52][i], [12, 8][i] + 3 * Math.sin(sec + i * 2), 1); if (t > 0.2) px.label('skin', X + 2, 55); if (t > 0.45) px.label('cells shut', 57, 55); return;
  }
  if (scene === 2) {
    // a knife through an apple; and in the round glass, how it looks to the tiny rooms: a great wedge that tears them open
    table(53); const cutting = E(0.1, 0.55), X = 73, Y = 27, Z = 24; px.outlined(() => px.poly(EDGE.map(([u, v]) => [19 + u * 1.16, 38 + v * 1.16]), SKIN)); px.ellipse(11, 32, 2.6, 4, '#ee7a6a'); px.outlined(() => px.line(19, 25, 21, 19, PIP, 1)); const ky = R(6 + 26 * cutting); px.outlined(() => px.poly([[5, ky], [40, ky], [40, ky + 3], [34, ky + 7], [5, ky + 7]], ST1)); px.rect(5, ky + 5, 30, 2, ST); px.outlined(() => px.rect(-4, ky - 1, 9, 5, HAND));
    const old = []; px.outlined(() => px.line(X + 17, Y + 20, X + 27, Y + 31, TAB, 3)); px.outlined(() => px.ellipse(X, Y, Z + 2, Z + 2, ST)); for (let v = -Z - 19; v <= Z + 19; v++) for (let u = -Z - 19; u <= Z + 19; u++) if (u * u + v * v > Z * Z) old.push([X + u, Y + v, px.get(X + u, Y + v)]);
    px.rect(X - Z, Y - Z, 2 * Z + 1, 2 * Z + 1, PALE); const tip = Y - Z - 6 + 50 * cutting, wide = (y) => Math.max(0, (tip - y) * 0.3); for (let r = 0; r < 7; r++) for (let c = -1; c < 6; c++) { const x = X - Z + c * 11 - (r % 2) * 5, y = Y - Z - 2 + r * 9, near = Math.abs(x + 5 - X) - wide(y + 4); room(x, y, 11, 9, tip > y + 2 && near < 8 ? Math.min(1, (tip - y - 2) / 8) : 0); }
    px.outlined(() => px.poly([[X, tip], [X - wide(Y - Z - 4), Y - Z - 4], [X + wide(Y - Z - 4), Y - Z - 4]], ST1)); px.poly([[X, tip - 1], [X + 1, Y - Z - 4], [X + wide(Y - Z - 4), Y - Z - 4]], ST); if (cutting > 0.2) for (let i = 0; i < 12; i++) { const y = Y - Z + i * 4, e = i % 2 ? 1 : -1; if (y < tip - 3) px.rect(R(X + e * (wide(y) + 2 + 2 * rnd(i))), y, 2, 2, i % 3 ? CHE : ENZ); } for (const [x, y, c] of old) if (c && x < 107 && y >= 0 && y < 61) px.set(x, y, c); px.label('tiny cells', 30, 57 - 2); return;
  }
  if (scene === 3) {
    // on the cut side: air comes down, a helper holds it to a green one, and what they make is brown
    px.rect(0, 0, 107, 61, '#dff1fa'); const g = E(0.36, 0.9); for (let x = 0; x < 107; x++) { const y = R(33 + 1.6 * Math.sin(x * 0.3) + Math.sin(x * 0.11)); px.rect(x, y, 1, 61 - y, PALE); const near = Math.abs(((x - 10) % 22 + 22) % 22 - 0) < 11 ? Math.min(Math.abs(((x - 10) % 22 + 22) % 22), 22 - Math.abs(((x - 10) % 22 + 22) % 22)) : 11, d = R(g * (17 - near * 0.7) + 1.5 * Math.sin(x * 0.7) * g); if (d > 0) { px.rect(x, y, 1, d + 4, TAN); px.rect(x, y, 1, d, BR); } px.set(x, y, '#7a5630'); }
    for (let i = 0; i < 4; i++) { const x = 14 + i * 26, on = Math.min(1, Math.max(0, (t - 0.06 - i * 0.1) / 0.26)), y = 15 + 27 * on, done = on >= 1 && t > 0.38 + i * 0.1;
      px.outlined(() => { px.rect(x - 10, 46, 21, 4, ENZ); px.rect(x - 10, 38, 3, 9, ENZ); px.rect(x + 8, 38, 3, 9, ENZ); }); px.rect(x - 9, 47, 19, 1, ENZ1); if (!done) { px.outlined(() => px.rect(x - 6, 41, 4, 4, CHE)); px.rect(x - 6, 41, 4, 1, CHE1); oxygen(x + 3 + 2 * Math.sin(on * 6) * (1 - on), y, 1); } else { px.outlined(() => px.rect(x - 5, 40, 11, 5, BR)); px.rect(x - 5, 40, 11, 1, '#d9a968'); px.rect(x, 41, 1, 4, '#7a5630'); } }
    for (let i = 0; i < 3; i++) oxygen(((i * 39 + sec * 7) % 116) - 5, [22, 25, 20][i], 1); px.label('oxygen', 53, 6); if (t > 0.3) px.label('enzyme', 53, 55); return;
  }
  if (scene === 4) {
    // the apple and an iron nail out in the rain, both going the same way
    const b = E(0.14, 0.86); px.rect(0, 0, 53, 61, BACK); px.rect(0, 54, 53, 7, TAB); px.rect(0, 54, 53, 1, TAB1); half(26, 35, 1.24, b, 0.8); for (let i = 0; i < 2; i++) { const f = (i / 2 + sec * 0.2) % 1; oxygen([7, 45][i], [5, 5][i] + [11, 8][i] * f, 0.9); }
    px.rect(53, 0, 54, 61, '#b8cbd8'); px.rect(53, 50, 54, 11, '#8aa06a'); px.rect(53, 50, 54, 1, '#a9bf86'); for (let i = 0; i < 26; i++) { const x = 55 + (i * 17) % 50, y = (i * 23 + sec * 60) % 52; px.rect(R(x), R(y), 1, 3, OX); }
    const c = mix(ST, RUST, b), c1 = mix(ST1, RUST1, b); px.outlined(() => { px.poly([[62, 40], [62, 45], [95, 51], [103, 50], [95, 46]], c); px.poly([[58, 35], [62, 35], [62, 51], [58, 51]], c); }); px.poly([[63, 40], [95, 46], [95, 47], [63, 42]], c1); px.rect(58, 36, 1, 14, c1); if (b > 0.2) for (let i = 0; i < 16 * b; i++) { const f = rnd(i); px.rect(R(63 + 31 * f), R(42 + 5.4 * f + 2 * rnd(i + 60)), 2, 1, i % 2 ? '#8f3f1c' : RUST1); }
    for (let i = 0; i < 3; i++) { const f = (i / 3 + sec * 0.2) % 1; oxygen([98, 72, 88][i], [4, 16, 24][i] + 9 * f, 0.9); } px.rect(53, 0, 1, 61, K); return;
  }
  if (scene === 5) {
    // lemon on one half of it and not the other, a wrap round it, or eaten there and then
    px.rect(0, 0, 107, 61, BACK); px.rect(0, 53, 107, 8, TAB); px.rect(0, 53, 107, 1, TAB1); const sq = 0.5 + 0.5 * Math.sin(sec * 3), show = [0, 0.24, 0.5].map((a) => E(a, a + 0.12));
    const dry = E(0.14, 0.7), kept = []; half(17, 41, 0.86, 0, 0.8); for (let y = 26; y < 55; y++) for (let x = 3; x < 18; x++) kept.push([x, y, px.get(x, y)]); half(17, 41, 0.86, dry, 0.8); for (const [x, y, c] of kept) px.set(x, y, c); if (show[0] > 0) { const y = 12; px.outlined(() => px.ellipse(12, y, 9.4, 8.6 + sq * 0.5, YEL)); px.ellipse(12, y, 7.8, 7, '#fffbe0'); for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4 + 0.39; px.poly([[12 + 1.6 * Math.cos(a), y + 1.4 * Math.sin(a)], [12 + 7 * Math.cos(a - 0.3), y + 6.2 * Math.sin(a - 0.3)], [12 + 7 * Math.cos(a + 0.3), y + 6.2 * Math.sin(a + 0.3)]], '#ffdf5e'); } px.outlined(() => { px.rect(4, -4, 17, 6, '#d9a072'); for (let q = 0; q < 4; q++) px.rect(3 + q * 5, 0, 3, R(5 + sq + (q % 3 ? 1 : 0)), '#d9a072'); }); const wet = show[0]; for (let q = 0; q < 3; q++) { const u = 8 + q * 3, top = 31 + Math.abs(q - 3), n = R((14 + (q * 5) % 6) * wet); for (let v = 0; v < n; v++) if (px.get(u, top + v) === PALE || px.get(u, top + v) === PALE1) px.set(u, top + v, '#ffe063'); } for (let i = 0; i < 4; i++) { const f = (i / 4 + sec * 0.9) % 1; px.outlined(() => px.rect(R(5 + i * 3), R(22 + 9 * f), 1, 2, YEL), YEL2); } }
    half(53, 41, 0.86, 0, 0.8); if (show[1] > 0) { wrap(53, 41, 0.86); if (show[1] > 0.9) for (let i = 0; i < 3; i++) { const f = (i / 3 + sec * 0.3) % 1, d = Math.abs(f - 0.5) * 2; oxygen([41, 53, 65][i], [21, 14, 20][i] - 4 * d, 0.8); } }
    // somebody eats it at once: up to the mouth, a bite, and a munch
    const up = E(0.5, 0.62), bit = E(0.64, 0.68) > 0.5, chew = bit ? Math.sin(sec * 9) > 0 : 0, SKN = '#d9a072', HAIR = '#4a2f24'; px.outlined(() => { px.rect(84, 38, 9, 8, '#b57b4e'); px.poly([[73, 66], [75, 48], [83, 44], [94, 44], [102, 48], [105, 66]], '#3f8fc4'); }); px.outlined(() => px.ellipse(88.5, 23, 14, 16, SKN)); px.outlined(() => px.poly([[74, 24], [73, 12], [79, 4], [90, 2], [100, 6], [104, 14], [103, 24], [100, 13], [90, 10], [79, 13]], HAIR));
    for (const u of [83, 94]) { if (bit) { px.rect(u - 2, 21, 5, 1, K); px.set(u - 3, 22, K); px.set(u + 3, 22, K); } else { px.ellipse(u, 21, 2.6, 2.4, '#ffffff'); px.ellipse(u, 21, 1.2, 1.4, K); } } px.rect(87, 25, 3, 2, '#b57b4e'); if (!bit) px.outlined(() => px.ellipse(88.5, 32, 4.4, 1 + 2.4 * up, '#7c2f3a')); else { px.ellipse(95, 30, 3.4, chew ? 3.2 : 2.6, '#e8b48a'); px.rect(85, 32, 6, 1, '#7c2f3a'); px.set(84, 31, '#7c2f3a'); px.set(91, 31, '#7c2f3a'); }
    { const y = R(50 - 11 * up + (bit ? 8 : 0)), was = []; for (let v = y - 14; v < y + 2; v++) for (let u = 78; u < 100; u++) was.push([u, v, px.get(u, v)]); half(88.5, y, 0.6, 0, 0.8); if (bit) for (const [u, v, c] of was) { const d = Math.min(Math.hypot(u - 85.4, v - y + 7) - 3.6, Math.hypot(u - 91, v - y + 7) - 3.6, v < y - 7 && Math.abs(u - 88) < 6 ? -1 : 9); if (d < 0) px.set(u, v, c); else if (d < 1 && px.get(u, v) !== c) px.set(u, v, K); } for (const e of [-1, 1]) for (let q = 0; q < 3; q++) px.outlined(() => px.rect(e < 0 ? 78 : 94, y - 3 + q * 3, 4, 2, SKN)); }
    px.rect(35, 0, 1, 61, K); px.rect(71, 0, 1, 61, K); return;
  }
  // the same hour for two halves: one left out, one wrapped tight
  table(53); const h = E(0.08, 0.84); half(24, 36, 1.12, h, 0.8); half(83, 37, 1.12, h * 0.16, 0.8); wrap(83, 37, 1.12);
  for (let i = 0; i < 4; i++) { const f = (i / 4 + sec * 0.22) % 1, a = -2.75 + i * 0.5; oxygen(24 + (31 - 13 * f) * Math.cos(a), 36 + (31 - 13 * f) * Math.sin(a), 0.9); }
  px.outlined(() => px.ellipse(49, 11, 8, 8, '#ffffff')); for (let k = 0; k < 12; k++) px.set(R(49 + 6.4 * Math.cos(k * Math.PI / 6)), R(11 + 6.4 * Math.sin(k * Math.PI / 6)), ST2); const a = -Math.PI / 2 + h * 0.5, m = -Math.PI / 2 + h * 6; px.line(49, 11, R(49 + 3.4 * Math.cos(a)), R(11 + 3.4 * Math.sin(a)), K); px.line(49, 11, R(49 + 5.4 * Math.cos(m)), R(11 + 5.4 * Math.sin(m)), HAND);
}
