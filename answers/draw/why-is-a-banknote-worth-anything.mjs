// "Why is a banknote worth anything?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why is a banknote worth anything?', title = 'BANKNOTE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A banknote works because everyone trusts that others will accept it. It is a central bank\'s job to look after that trust.',
  'Long ago, notes could be swapped for gold at a bank. That promise made them easy to trust and spend.',
  'Today, notes cannot be swapped for gold. But the government says they are money, and your taxes must be paid in that same money.',
  'Taxes mean everyone needs this money, rather like bus tokens needed for a ride. So people keep earning and spending it.',
  'A central bank keeps watch on how much money there is. Make far too much of it, and people lose faith while prices rise.',
  'Shops take notes because they can pay wages, rent and suppliers with them. Each exchange keeps that shared trust alive.',
  'The note rests on law, need and trust, not gold in a vault. Lose that trust, and its value fades.'
];
export const seconds = [9.5, 6.2, 8.5, 7.9, 8, 6.6, 7.3];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, SK = '#e0a878', SK2 = '#bd8052', BR = '#8f5a38', BR2 = '#6d4128', PA = '#f2c7a2', PA2 = '#d39a72';
  /** A thick bent line, such as an arm, its joints round. */
  function limb(points, w, c) { points.forEach((p, i) => { px.ellipse(p[0], p[1], w / 2, w / 2, c); const q = points[i + 1]; if (!q) return; const a = Math.atan2(q[1] - p[1], q[0] - p[0]), u = -Math.sin(a) * w / 2, v = Math.cos(a) * w / 2; px.poly([[p[0] + u, p[1] + v], [q[0] + u, q[1] + v], [q[0] - u, q[1] - v], [p[0] - u, p[1] - v]], c); }); }
  /** Somebody from the front, head and shoulders, x and y the middle of the face. o.look moves the eyes, o.shut closes them, o.mouth is smile, flat, sad, oh or grin. */
  function face(x, y, k, o = {}) {
    const s = o.skin ?? SK, s2 = o.shade ?? SK2, h = o.hair ?? '#4a2f24', h1 = o.hair1 ?? '#6b4838', top = o.top ?? '#3f9482', top1 = o.top1 ?? '#6fc0ae', P = (u, v) => [x + u * k, y + v * k], S = (L, c) => px.poly(L.map(([u, v]) => P(u, v)), c), el = (u, v, a, b, c) => px.ellipse(x + u * k, y + v * k, a * k, b * k, c);
    if (o.style === 'long') px.outlined(() => { el(0, -3, 18, 17, h); S([[-18, -3], [18, -3], [19, 22], [-19, 22]], h); });
    if (o.style === 'afro') px.outlined(() => { el(0, -7, 20, 17, h); });
    if (!o.bare) { px.outlined(() => { S([[-5, 13], [5, 13], [6, 21], [-6, 21]], s2); S([[-6, 18], [6, 18], [20, 23], [25, 44], [-25, 44], [-20, 23]], top); }); S([[-20, 24], [-15, 22], [-20, 44], [-25, 44]], top1); S([[-5, 17], [5, 17], [0, 22]], s2); }
    px.outlined(() => { el(-15, 1, 2.6, 4, s); el(15, 1, 2.6, 4, s); el(0, 0, 14.4, 16, s); }); el(-15, 1, 1, 2, s2); el(15, 1, 1, 2, s2);
    if (o.style === 'afro') { px.outlined(() => { el(0, -13, 15, 6, h); }); el(-6, -17, 6, 2.4, h1); }
    else if (o.style === 'long') { px.outlined(() => { S([[-15, -4], [-13, -13], [-4, -17], [6, -17], [13, -12], [15, -4], [11, -8], [2, -11], [-8, -8]], h); }); el(-5, -14, 5, 1.4, h1); }
    else if (o.style === 'bun') { px.outlined(() => { el(0, -20, 6, 5, h); }); px.outlined(() => { S([[-15, -3], [-14, -12], [-6, -17], [6, -17], [14, -12], [15, -3], [11, -9], [0, -11], [-11, -9]], h); }); el(-5, -14, 5, 1.4, h1); }
    else if (o.style !== 'bald') { px.outlined(() => { S([[-15.4, -2], [-15, -11], [-8, -18], [5, -19], [13, -14], [15.4, -9], [15.4, -2], [12.4, -8], [4, -10], [-6, -8], [-12.4, -8]], h); }); el(-3, -15, 6, 1.6, h1); }
    const shut = o.shut ?? 0, [lx, ly] = o.look ?? [0, 0];
    for (const e of [-1, 1]) {
      if (shut > 0.7) { const a = P(e * 6.4 - 3, 2.4), b = P(e * 6.4 + 3, 2.4); px.rect(R(a[0]), R(a[1]), R(b[0]) - R(a[0]) + 1, 1, K); px.set(R(a[0]) - 1, R(a[1]) - 1, K); px.set(R(b[0]) + 1, R(b[1]) - 1, K); }
      else { const v = (o.wide ? 4 : 2.9) * (1 - 0.8 * shut), pw = Math.max(2, R((o.wide ? 3 : 3.6) * k)), ph = Math.max(1, R(Math.min((o.wide ? 3.4 : 4.6) * k, v * 2 * k))), g = P(e * 6.4 + lx * 1.4, 1 + ly * 1.1), gx = R(g[0] - pw / 2), gy = R(g[1] - ph / 2); el(e * 6.4, 1, 3.3, v, '#ffffff'); px.rect(gx, gy, pw, ph, K); if (ph > 2) px.set(gx, gy, '#ffffff'); }
      const up = o.wide ? -2 : 0, a = P(e * 3, -5 + up + (o.cross ? 2 : 0)), b = P(e * 9.6, -5.4 + up); px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), o.brow ?? h, k > 1 ? 2 : 1);
      if (o.glasses) { const c = P(e * 6.4, 1); for (let q = 0; q < 28; q++) px.set(R(c[0] + 5.4 * k * Math.cos(q * 0.2244)), R(c[1] + 5 * k * Math.sin(q * 0.2244)), '#5b6780'); }
    }
    S([[-0.6, 3], [1.4, 3], [2.4, 7], [-1.6, 7]], s2); const m = P(0, 11), w = R(4 * k), mx = R(m[0]), my = R(m[1]), mouth = o.mouth ?? 'smile';
    if (mouth === 'flat') px.rect(mx - w + 1, my, 2 * w - 1, 1, K);
    if (mouth === 'smile') { px.rect(mx - w + 1, my, 2 * w - 1, 1, K); px.set(mx - w, my - 1, K); px.set(mx + w, my - 1, K); }
    if (mouth === 'sad') { px.rect(mx - w + 1, my, 2 * w - 1, 1, K); px.set(mx - w, my + 1, K); px.set(mx + w, my + 1, K); }
    if (mouth === 'oh') { px.ellipse(mx, my + 0.6, 2.4 * k, 3 * k, K); px.ellipse(mx, my + 1.6, 1.4 * k, 1.4 * k, '#c4504e'); }
    if (mouth === 'grin') { px.outlined(() => px.poly([[mx - w - 1, my - 2], [mx + w + 1, my - 2], [mx + w - 1, my + 2], [mx - w + 1, my + 2]], '#ffffff')); }
  }
  /** A hand from the side d (1 the right, -1 the left), thumb and fingers closed on what is at x, y. */
  const N = '#8fd0b4', N1 = '#c9efdc', N2 = '#3f8f72', N3 = '#2a6650', GO = '#e6b23a', GO1 = '#ffe08a', GO2 = '#a97a1f', CU = '#cf7a3c', CU1 = '#f0ad70', RED = '#d8433e', ST = '#aab5c2', ST1 = '#e8edf2', ST2 = '#76838f', WD = '#a9743f', WD1 = '#cf9a60', WD2 = '#7d5228', WALL = '#f3e3c4', BRD = '#d99a4a', BRD1 = '#f2c47c';
  const mix = (a, b, f) => '#' + [1, 3, 5].map((i) => R(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  /** A note, w wide and h high about x and y; fade is how far its worth has gone out of it. */
  function note(x, y, w, h, fade = 0) { const f = R(fade * 4) / 4, c = mix(N, '#dcdad3', f), c1 = mix(N1, '#eceae4', f), c2 = mix(N2, '#c4c1b8', f), c3 = mix(N3, '#aeaba2', f), X = R(x - w / 2), Y = R(y - h / 2); px.outlined(() => px.rect(X, Y, w, h, c)); if (w < 14) { px.rect(X + 1, Y + 1, w - 2, 1, c1); px.rect(X + R(w / 2) - 1, Y + R(h / 2) - 1, 3, 3, c2); return; }
    px.rect(X + 1, Y + 1, w - 2, h - 2, c1); px.rect(X + 2, Y + 2, w - 4, h - 4, c); const r = h * 0.32; px.ellipse(X + w * 0.68, y, r * 1.1, r * 1.2, c1); if (h > 14) { px.ellipse(X + w * 0.68, y - r * 0.2, r * 0.45, r * 0.55, c3); px.poly([[X + w * 0.68 - r * 0.8, y + r], [X + w * 0.68 - r * 0.4, y + r * 0.35], [X + w * 0.68 + r * 0.4, y + r * 0.35], [X + w * 0.68 + r * 0.8, y + r]], c3); } else px.rect(R(X + w * 0.68) - 1, y - (h > 9 ? 2 : 1), 2, h > 9 ? 4 : 3, c3);
    const s = h > 22 ? 2 : 1, ten = ['#.###', '#.#.#', '#.#.#', '#.#.#', '#.###']; ten.forEach((row, j) => [...row].forEach((q, i) => { if (q === '#') px.rect(X + w * 0.16 + i * s, y - 2.5 * s + j * s, s, s, c3); })); if (h > 14) for (let i = 0; i < w * 0.3; i += 2) { px.set(X + 4 + i, Y + 4, c2); px.set(X + 4 + i, Y + h - 5, c2); } }
  const bar = (x, y) => { px.outlined(() => px.poly([[x + 2, y], [x + 14, y], [x + 17, y + 6], [x - 1, y + 6]], GO)); px.rect(x + 3, y + 1, 10, 1, GO1); px.rect(x, y + 5, 16, 1, GO2); };
  const loaf = (x, y, k = 1) => { px.outlined(() => { px.ellipse(x, y - 4 * k, 9 * k, 5 * k, BRD); px.rect(x - 8 * k, y - 4 * k, 16 * k, 6 * k, BRD); }); px.ellipse(x - 2 * k, y - 6 * k, 6 * k, 1.6 * k, BRD1); for (const u of [-4, 0, 4]) px.line(R(x + u * k - 1), R(y - 7 * k), R(x + u * k + 1), R(y - 3 * k), '#a86c28'); };
  const digits = { 0: '####.##.##.####', 1: '.#.##..#..#.###', 2: '###..#####..###', 5: '####..###..####', '£': '.##.#.###.#.####'.slice(0, 15) }, num = (s, x, y, k, c) => [...s].forEach((ch, n) => { const g = digits[ch]; for (let i = 0; i < 15; i++) if (g[i] === '#') px.rect(x + n * 4 * k + (i % 3) * k, y + Math.floor(i / 3) * k, k, k, c); });
  /** An open hand from the side d, palm up or closed on a note's edge at x, y. */
  const grip = (x, y, d, s, s2, c) => { px.outlined(() => { px.poly([[x + d * 9, y - 5], [x + d * 40, y - 5], [x + d * 40, y + 6], [x + d * 9, y + 6]], c); }); px.outlined(() => { px.ellipse(x + d * 6, y + 1, 6, 5.4, s); px.poly([[x + d * 6, y - 4], [x - d * 2, y - 3], [x - d * 3, y - 1], [x + d * 4, y]], s); }); px.line(R(x + d * 1), R(y + 1), R(x + d * 6), R(y + 1), s2); px.line(R(x + d * 2), R(y + 3), R(x + d * 6), R(y + 3), s2); };

  if (scene === 0) {
    // one note goes from hand to hand along a counter, everybody glad of it
    px.rect(0, 17, 107, 44, WALL); const go = E(0.04, 0.24) + E(0.28, 0.48) + E(0.5, 0.58) * 0.0, at = [16, 53.5, 91], P = [[SK, SK2, '#c9702a', '#ee9c58', 'crop', '#d8534a', '#f08a7a'], [BR, BR2, '#241a1c', '#46363a', 'afro', '#3f6fb5', '#7aa3dd'], [PA, PA2, '#e2c25a', '#f8e49a', 'long', '#8a5bb5', '#b890dc']];
    P.forEach(([s, s2, h, h1, style, c, c1], i) => { const has = go > i - 0.15 && go < i + 0.4 || (i === 2 && go > 1.8); face(at[i], 33, 0.66, { style, skin: s, shade: s2, hair: h, hair1: h1, top: c, top1: c1, brow: i === 2 ? '#b0913a' : h, look: [go - i > 0.2 ? 1 : go - i < -0.2 ? -1 : 0, 1], mouth: has ? 'grin' : 'smile' }); }); px.outlined(() => px.rect(-2, 49, 111, 14, WD)); px.rect(0, 49, 107, 1, WD1); px.rect(0, 56, 107, 1, WD2);
    const x = 18 + 35 * go, y = 51 - 5 * Math.abs(Math.sin(go * Math.PI)); px.outlined(() => { px.ellipse(x - 14, y + 2, 5, 4, P[Math.floor(Math.min(2, go))][0]); if (go % 1 > 0.05) px.ellipse(x + 14, y + 2, 5, 4, P[Math.min(2, Math.floor(go) + 1)][0]); }); note(x, y, 26, 13); px.rect(0, 0, 107, 17, '#1f5a48'); return;
  }
  if (scene === 1) {
    // the old bank: a note over the counter, and gold back for it
    px.rect(0, 0, 107, 61, '#c9a26a'); px.rect(0, 0, 107, 3, '#e3c28e'); for (let x = 4; x < 107; x += 12) px.rect(x, 3, 1, 48, '#b88f56'); px.outlined(() => px.rect(58, 5, 47, 46, '#4a3324')); const give = E(0.06, 0.3), take = E(0.3, 0.4), gold = E(0.42, 0.66), glad = E(0.7, 0.78); for (let i = 0; i < 9; i++) { const r = Math.floor(i / 3); bar(60 + (i % 3) * 15 - (r % 2) * 0, 43 - r * 8); }
    face(80, 24, 0.86, { style: 'bald', skin: PA, shade: PA2, brow: '#8d7a66', top: '#2f3b52', top1: '#5a6a88', look: [-1, 0.6], mouth: 'flat' }); px.outlined(() => { px.poly([[72, 32], [79, 30], [80, 30], [88, 32], [90, 35], [80, 34], [70, 35]], '#d9d2c6'); }); px.outlined(() => { px.rect(70, 5, 21, 5, '#3f7f5a'); px.rect(67, 9, 27, 2, '#3f7f5a'); }); 
    face(20, 26, 0.95, { style: 'bun', skin: BR, shade: BR2, hair: '#2a1c1a', hair1: '#4a3230', top: '#a03f52', top1: '#cf7484', look: [1, 0.6], mouth: glad > 0.5 ? 'grin' : 'smile' }); px.outlined(() => px.rect(-2, 50, 111, 13, WD2)); px.rect(0, 50, 107, 2, WD1);
    const hand = (x, y) => { px.outlined(() => limb([[98, 47], [Math.min(104, x + 22), 52], [x + 9, y + 2]], 8, '#2f3b52')); px.outlined(() => { px.ellipse(x + 5, y + 1, 5, 4.6, PA); px.poly([[x + 5, y - 3], [x - 2, y - 2], [x - 2, y], [x + 4, y + 1]], PA); }); px.line(R(x + 2), R(y + 2), R(x + 5), R(y + 2), PA2); };
    const nx = 32 + 34 * give + 20 * take; if (take < 0.98) { const x = R(nx), y = R(45 - 5 * Math.sin(give * 3.14)); px.outlined(() => px.rect(x - 14, y - 6, 28, 13, '#f0dfb4')); px.rect(x - 12, y - 4, 24, 9, '#e6cf98'); num('£5', x - 10, y - 2, 1, '#6a4a22'); px.rect(x - 1, y + 2, 4, 1, '#8a6a3a'); px.outlined(() => px.ellipse(x + 7, y, 2.6, 2.6, '#c0463e'), '#8a2f2a'); if (give < 1) grip(x - 14, y + 2, -1, BR, BR2, '#a03f52'); } if (take > 0 && take < 1) hand(nx + 14, 46);
    if (gold > 0) { const x = 82 - 40 * gold; for (let i = 0; i < 5; i++) { const a = x + (i < 3 ? i * 9 - 9 : i * 9 - 31.5), b = i < 3 ? 47 : 39; px.outlined(() => px.ellipse(a, b, 4, 4, GO)); px.ellipse(a - 0.5, b - 0.5, 2.6, 2.6, GO1); px.rect(R(a), R(b - 1), 1, 3, GO2); } if (gold < 1) hand(x + 14, 46); if (glad > 0) for (const [a, b] of [[47, 20], [53, 34], [45, 32]]) { const q = Math.sin(sec * 3 + a) > 0 ? 2 : 1; px.rect(a - q, b, 2 * q + 1, 1, '#fffbe0'); px.rect(a, b - q, 1, 2 * q + 1, '#fffbe0'); } } return;
  }
  if (scene === 2) {
    // the gold window is shut; at the tax office a gold bar will not do, and a note will
    px.rect(0, 0, 38, 61, '#c9a26a'); px.outlined(() => px.rect(4, 8, 30, 38, '#4a3324')); for (let i = 0; i < 6; i++) if (i < 6) bar(5 + (i % 2) * 14 - (i % 2 ? 3 : 0), 39 - Math.floor(i / 2) * 8); const shut = E(0.06, 0.26), h = R(37 * shut); for (let y = 0; y < h; y++) px.rect(4, 8 + y, 30, 1, y % 5 === 4 ? ST2 : y % 5 === 0 ? ST1 : ST); if (h > 0) px.rect(4, 8 + h, 30, 1, K); px.rect(0, 46, 38, 15, WD2); px.outlined(() => px.rect(0, 47, 40, 3, WD)); px.outlined(() => px.rect(2, 2, 34, 5, GO)); if (shut > 0.9) { px.outlined(() => px.rect(15, 28, 8, 7, GO)); px.outlined(() => px.poly([[16, 28], [16, 24], [22, 24], [22, 28], [20, 28], [20, 26], [18, 26], [18, 28]], ST1)); px.rect(18, 31, 2, 2, K); }
    px.rect(38, 0, 69, 61, '#d5e2ea'); px.rect(38, 0, 69, 3, '#eef5f8'); px.rect(38, 0, 1, 61, K); const g1 = E(0.26, 0.34), g2 = E(0.46, 0.52), n1 = E(0.54, 0.66), n2 = E(0.68, 0.8), ok = n2 > 0.6, no = g1 > 0.9 && g2 < 0.5;
    face(94, 24, 0.76, { style: 'crop', skin: '#c98d5c', shade: '#a56c40', hair: '#2b2226', hair1: '#4c3f45', glasses: true, top: '#33507f', top1: '#6484b8', look: [-1, 0.8], mouth: ok ? 'smile' : no ? 'sad' : 'flat', cross: no }); px.rect(39, 47, 68, 14, WD); px.rect(39, 47, 68, 1, WD1); px.rect(39, 46, 68, 1, K);
    const arm = (x, y) => { px.outlined(() => limb([[44, 66], [46, 48], [x - 7, y + 4]], 8, '#3f9482')); px.outlined(() => { px.ellipse(x - 3, y + 2, 4.6, 4.4, SK); px.poly([[x - 4, y - 2], [x + 3, y - 1], [x + 3, y + 1], [x - 2, y + 2]], SK); }); px.line(R(x - 3), R(y + 3), R(x), R(y + 3), SK2); };
    if (g1 > 0 && g2 < 1) { const q = g1 * (1 - g2), x = 57 + (no ? R(Math.sin(sec * 12) * 0.6) : 0), y = 22 + 44 * (1 - q); bar(x, y - 3); arm(x, y); if (no) for (let i = -4; i <= 4; i++) { px.rect(64 + i, 8 + i, 2, 2, RED); px.rect(64 - i, 8 + i, 2, 2, RED); } }
    if (n1 > 0 && n2 < 1) { const x = 70, y = 16 + 50 * (1 - n1) + 26 * n2; note(x, y, 24, 12); if (n2 < 0.3) arm(x - 13, y + 1); }
    px.outlined(() => px.rect(57, 34, 27, 27, '#2f5f9e')); px.rect(58, 35, 25, 1, '#6f9bd3'); px.outlined(() => px.rect(54, 31, 33, 4, '#3f74b8')); px.rect(58, 32, 25, 2, K); px.label('TAX', 71, 54); px.outlined(() => px.poly([[64, 48], [63, 40], [67, 43], [71, 38], [75, 43], [79, 40], [78, 48]], GO)); px.rect(65, 46, 13, 1, GO2);
    if (ok) px.outlined(() => px.poly([[61, 15], [65, 19], [74, 7], [77, 10], [65, 25], [58, 18]], '#3fae5a')); return;
  }
  if (scene === 3) {
    // everybody has the tax box to feed, so everybody wants the note, and round and round it goes
    px.rect(0, 0, 107, 61, '#cfe6d4'); px.ellipse(53.5, 30, 41, 25, '#b5d8bd'); px.ellipse(53.5, 30, 33, 18, '#cfe6d4'); const P = [[15, 15, { style: 'long', skin: BR, shade: BR2, hair: '#241a1c', hair1: '#46363a', brow: '#241a1c', top: '#f2b632', top1: '#ffdc84' }], [92, 15, { style: 'crop', skin: PA, shade: PA2, hair: '#a8482c', hair1: '#d07a4e', top: '#3f74b8', top1: '#7aa3dd' }], [92, 46, { style: 'bun', skin: PA, shade: PA2, hair: '#c3c9d3', hair1: '#eef1f5', brow: ST2, top: '#8a5bb5', top1: '#b894dc' }], [15, 46, { style: 'afro', skin: '#6d4128', shade: '#4d2c1a', hair: '#1f1718', hair1: '#3f3236', top: '#d8433e', top1: '#ef7a68' }]];
    const go = (sec * 0.16 + 0.02) % 1, pos = (q) => { const a = ((q % 1) + 1) % 1 * 4, i = Math.floor(a), f = a - i, L = [[34, 10], [73, 10], [73, 51], [34, 51]], A = L[i], B = L[(i + 1) % 4]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; }; const low = []; for (let v = 28; v < 61; v++) for (let u = 0; u < 107; u++) low.push([u, v, px.get(u, v)]); P.forEach(([x, y, o], i) => { const near = [go, go + 0.5].some((q) => { const p = pos(q); return Math.hypot(p[0] - x, p[1] - y) < 22; }); face(x, y, 0.56, { ...o, look: [x < 53 ? 1 : -1, y < 30 ? 0.6 : -0.6], mouth: near ? 'grin' : 'smile' }); if (i === 1) { low.forEach(([u, v, c]) => px.set(u, v, c)); for (const q of [15, 92]) px.rect(q - 14, 28, 29, 1, K); } });
    px.outlined(() => px.rect(45, 24, 17, 18, '#2f5f9e')); px.rect(46, 25, 15, 1, '#6f9bd3'); px.outlined(() => px.rect(43, 21, 21, 4, '#3f74b8')); px.rect(46, 22, 15, 2, K); px.outlined(() => px.poly([[48, 33], [47, 27], [50, 29], [53.5, 26], [57, 29], [60, 27], [59, 33]], GO)); px.label('TAX', 53, 38); const drop = E(0.6, 0.74); if (drop > 0 && drop < 1) { px.outlined(() => px.ellipse(53, 6 + 15 * drop, 3, 3, GO)); px.ellipse(52.6, 5.6 + 15 * drop, 1.8, 1.8, GO1); }
    for (const q of [go, go + 0.5]) { const [x, y] = pos(q); note(R(x), R(y), 20, 10); } return;
  }
  if (scene === 4) {
    // the press runs on and on; the heap grows, and so does the price of the same loaf
    px.rect(0, 0, 107, 61, '#dfe6ee'); px.rect(0, 53, 107, 8, '#a5b0bd'); px.rect(0, 53, 107, 1, '#c9d2dc'); const much = E(0.2, 0.85), step = t < 0.3 ? 0 : t < 0.55 ? 1 : t < 0.76 ? 2 : 3; px.outlined(() => px.rect(2, 8, 28, 46, '#4a5a78')); px.rect(3, 8, 26, 1, '#7f92b5'); px.outlined(() => px.rect(5, 12, 22, 11, '#2b3548')); px.outlined(() => { px.ellipse(11, 17.5, 4, 4, ST); px.ellipse(21, 17.5, 4, 4, ST); }); for (const x of [11, 21]) { const a = sec * 5 * (x < 15 ? 1 : -1); px.line(R(x - 3 * Math.cos(a)), R(17.5 - 3 * Math.sin(a)), R(x + 3 * Math.cos(a)), R(17.5 + 3 * Math.sin(a)), ST2); } px.outlined(() => px.rect(24, 28, 9, 5, '#2b3548')); px.outlined(() => px.ellipse(10, 38, 4, 4, '#3fae5a')); px.set(9, 37, '#ffffff');
    for (let i = 0; i < 4; i++) { const f = (sec * (0.35 + 0.5 * much) + i / 4) % 1; note(33 + 22 * f, 30 - 12 * Math.sin(f * 2.4) + 10 * f * f, 13, 7); } const rows = 1 + R(6 * much); for (let r = 0; r < rows; r++) { const n = Math.max(1, 4 - Math.floor(r / 2)); for (let i = 0; i < n; i++) note(50 + (i - (n - 1) / 2) * 11 + (r % 2) * 3 - 1, 52 - r * 4, 14, 7); }
    px.outlined(() => px.rect(74, 33, 30, 28, WD)); px.rect(74, 33, 30, 1, WD1); loaf(89, 30, 1.25); px.outlined(() => px.rect(72, 3, 33, 15, '#ffffff')); px.outlined(() => px.line(88, 18, 88, 20, ST2, 1)); const s = ['£1', '£2', '£5', '£20'][step]; num(s, R(89 - s.length * 4 - (s.length > 2 ? 1 : 0)), 5, 2, step > 1 ? RED : K); return;
  }
  if (scene === 5) {
    // what the shop takes in goes out again: to who works there, whose building it is, and who brings the apples
    px.rect(0, 0, 107, 61, WALL); for (let i = 0; i < 9; i++) px.outlined(() => { px.rect(i * 12, 0, 12, 3, i % 2 ? '#ffffff' : RED); px.ellipse(i * 12 + 6, 3, 6, 2.6, i % 2 ? '#ffffff' : RED); });
    const X = [90, 65, 40], pay = [E(0.12, 0.28), E(0.36, 0.52), E(0.6, 0.76)], W = [['crop', BR, BR2, '#241a1c', '#46363a', '#ffffff', '#dfe6ee'], ['bun', PA, PA2, '#c3c9d3', '#eef1f5', '#8a5bb5', '#b890dc'], ['long', SK, SK2, '#7a3a24', '#a85c3c', '#3f6fb5', '#7aa3dd']];
    W.forEach(([style, s, s2, h, h1, c, c1], i) => { const got = pay[i] > 0.9; face(X[i], 28, 0.52, { style, skin: s, shade: s2, hair: h, hair1: h1, brow: i === 1 ? '#8f97a3' : h, top: c, top1: c1, look: [-1, 0.5], mouth: got ? 'grin' : 'smile' }); px.outlined(() => px.rect(X[i] - 12, 49, 24, 13, c)); px.rect(X[i] - 12, 47, 24, 4, c); });
    px.outlined(() => px.rect(83, 47, 13, 15, '#3f7f3a')); px.rect(84, 47, 11, 1, '#6fb068'); px.outlined(() => { px.line(103, 14, 103, 47, WD1, 2); px.poly([[101, 47], [106, 47], [108, 60], [98, 60]], '#e6c25a'); }); px.rect(101, 47, 5, 2, RED); for (const u of [101, 103, 105]) px.line(u, 51, u, 59, GO2); px.outlined(() => px.ellipse(103, 40, 3, 3, BR));
    px.outlined(() => { px.ellipse(57, 54, 5, 5, GO); px.rect(61, 53, 15, 3, GO); px.rect(70, 55, 2, 4, GO); px.rect(74, 55, 2, 4, GO); }); px.outlined(() => px.ellipse(57, 54, 1.8, 1.8, '#8a5bb5')); px.rect(62, 53, 13, 1, GO1);
    px.outlined(() => { for (const a of [32, 37.5, 43, 48]) px.ellipse(a, 50, 3.2, 3.2, RED); }); for (const a of [32, 37, 43, 48]) { px.set(a - 1, 48, '#ffffff'); px.rect(a, 46, 1, 2, '#3f7f3a'); } px.outlined(() => px.rect(27, 52, 26, 10, WD1)); px.rect(27, 56, 26, 1, WD2);
    face(12, 28, 0.58, { style: 'crop', skin: '#c98d5c', shade: '#a56c40', hair: '#2b2226', hair1: '#4c3f45', top: '#ffffff', top1: '#dfe6ee', look: [1, 0.5], mouth: 'smile' }); px.outlined(() => px.rect(6, 45, 12, 12, '#3f7f3a')); px.outlined(() => px.rect(-2, 52, 27, 12, WD)); px.rect(0, 52, 25, 1, WD1); const left = 3 - pay.filter((p) => p > 0).length; for (let i = 0; i < left; i++) note(13 + (i % 2), 50 - i * 3, 16, 7);
    pay.forEach((p, i) => { if (p <= 0) return; const x = 16 + (X[i] - 1 - 16) * p, y = 47 - 6 * p; note(x, y, 16, 8); if (p >= 1) for (const d of [-1, 1]) px.outlined(() => px.ellipse(x + d * 9, y + 1, 2.4, 2.4, W[i][1])); });
    if (pay[0] > 0.9) px.label('wages', 89, 12); if (pay[1] > 0.9) px.label('rent', 65, 10); if (pay[2] > 0.9) px.label('apples', 40, 12); return;
  }
  // many hands hold a note up; as they let go the colour goes out of it, and it comes back when they take hold again
  px.rect(0, 0, 107, 61, '#2f4f7f'); px.rect(0, 0, 107, 22, '#3f659c'); const drop = E(0.66, 0.84), Y = 19 + 26 * drop; if (Y > 10) { px.outlined(() => px.rect(-2, 55, 111, 8, '#6b7f9f')); }
  note(53.5, Y, 80, 32, drop); const H = [[17, SK, SK2, '#d8534a'], [35, BR, BR2, '#f2b632'], [53, PA, PA2, '#8a5bb5'], [71, '#c98d5c', '#a56c40', '#3f9482'], [89, BR2, '#4f2d1c', '#e8742e']]; H.forEach(([x, s, s2, c], i) => { const y = 36 + 30 * drop + (drop < 0.05 ? Math.sin(sec * 2 + i) * 0.6 : 0); px.outlined(() => px.rect(x - 5, y + 11, 11, 30, c)); px.outlined(() => { px.rect(x - 4, y + 2, 9, 10, s); for (let q = 0; q < 4; q++) px.rect(x - 5 + q * 3, y - 4 + (q === 0 || q === 3 ? 1 : 0), 2, 8, s); px.poly([[x + 4, y + 8], [x + 8, y + 3], [x + 9, y + 5], [x + 5, y + 11]], s); }); px.rect(R(x - 3), R(y + 6), 6, 1, s2); });
}
