// "How does a plane stay up?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a plane stay up?', title = 'STAYING UP';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A plane stays up because air rushing past its wings pushes them up. The engines push it forward, and that rush does the lifting.',
  'First, the engines push the plane forwards. They don\'t lift it straight up, they just get it moving fast through the air.',
  'So the wing is shaped, curved on top and tilted a little. That shape splits the air, and the air over the top speeds up.',
  'That hurry matters, because fast air on top presses less than the slower air below. The tilt pushes air downwards too, and lifts like a kite.',
  'So the air pushes harder underneath than on top. When that upward push is strong enough, it beats gravity pulling the plane down.',
  'But that only works while the plane keeps moving fast. Slow down too much, and the lift fades, so the plane starts to sink.',
  'So planes need a long runway to gather speed, and they land still going quite fast. Keep the air rushing, and up it stays.'
];
export const seconds = [7.4, 6.6, 6.8, 9.4, 7, 7.5, 7.4];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const SKY = '#8fcdf0', SKY1 = '#b5dff5', SKY2 = '#6fb8e6', CL = '#ffffff', CL1 = '#dcebf5', BODY = '#f7f9fc', BODY1 = '#ffffff', BODY2 = '#c3cedb', RED = '#d9483b', RED1 = '#f08a7c', ST = '#9fabba', ST1 = '#dfe6ee', ST2 = '#66717f', GL = '#2f4668', AIR = '#ffffff', FAST = '#ffffff', SLOW = '#2f7cb3';
  const UP = '#ffd23e', DOWN = '#f0642f', GO = '#46b36b', GR = '#7fbf6a', GR1 = '#a3d68c', TAR = '#5d6472', TAR1 = '#747c8c', SK = '#c98a5e', SLV = '#7a5fc4';

  function sky() { px.rect(0, 0, 107, 61, SKY); px.rect(0, 0, 107, 20, SKY2); px.rect(0, 44, 107, 17, SKY1); }
  function cloud(x, y, k) { px.ellipse(x, y, 9 * k, 4 * k, CL1); px.ellipse(x - 6 * k, y - 1 * k, 5 * k, 4 * k, CL); px.ellipse(x + 1 * k, y - 3 * k, 6 * k, 5 * k, CL); px.ellipse(x + 8 * k, y - k, 5 * k, 3 * k, CL); }
  /** Clouds going by, D the distance flown. */
  function clouds(D, list) { for (const [x, y, k] of list) cloud(((x - D * k + 40) % 160 + 160) % 160 - 26, y, k); }
  /** An arrow from its tail at x, y; a its heading, len its length, w half its thickness. */
  function arrow(x, y, a, len, c, w = 2, head = 5) { const P = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; if (len < head + 1) return; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - 3), P(len, 0), P(len - head, w + 3), P(len - head, w), P(0, w)], c)); }

  // an airliner from its side with its nose to the right; x, y its middle, k its size, a how far its nose is up
  function plane(x, y, k, a = 0, o = {}) {
    const P = (u, v) => [x + (u * Math.cos(a) + v * Math.sin(a)) * k, y + (-u * Math.sin(a) + v * Math.cos(a)) * k], S = (L, c) => px.poly(L.map(([u, v]) => P(u, v)), c);
    if (o.wheels) for (const u of [-14, 22]) { const p = P(u, 4), q = P(u, 12.6); px.outlined(() => { px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), ST, 1); px.ellipse(q[0], q[1], 2.4 * k, 2.4 * k, '#3a4152'); }); }
    px.outlined(() => S([[-32, -3], [-39, -18], [-32, -18], [-19, -5]], RED)); S([[-39, -18], [-37, -18], [-29, -4], [-32, -3]], RED1);
    px.outlined(() => S([[-37, -3], [-31, -5.4], [20, -5.6], [28, -3.6], [34, 0], [35, 2], [33, 4], [26, 5.8], [-12, 5.8], [-26, 2.6]], BODY)); S([[-26, 2.6], [-12, 5.8], [26, 5.8], [33, 4], [34.6, 2.6], [26, 3.6], [-12, 3.6], [-28, 1.4]], BODY2); S([[-34, 0], [-30, 1.4], [33.6, 1.4], [34.6, 2.4], [33, 3.2], [-24, 3.2]], RED);
    for (let u = -24; u < 22; u += 5) { const p = P(u, -2.6); px.rect(R(p[0]), R(p[1]), Math.max(1, R(2 * k)), Math.max(1, R(2 * k)), GL); } S([[24, -3.8], [28, -3], [31, -1], [24, -1]], GL);
    px.outlined(() => S([[-31, -2.6], [-25, -2.6], [-34, 2], [-41, 2]], ST1));
    // the engine under the wing, then the wing over it
    px.outlined(() => S([[-7, 6], [6, 6], [6, 12], [-4, 12], [-8, 10.6]], ST1)); S([[-4, 12], [6, 12], [6, 10.6], [-6, 10.6]], ST); S([[4.4, 6], [6.4, 6], [6.4, 12], [4.4, 12]], GL);
    px.outlined(() => S([[10, 2.6], [-5, 2.6], [-23, 11], [-15, 11.6]], ST1)); S([[-5, 2.6], [-23, 11], [-20.4, 11.2], [-2, 2.6]], ST);
  }
  // a wing cut across, its round front to the right: x, y the middle of it, len its length, a its tilt
  const TOP = [[0, 0], [0.03, 0.055], [0.1, 0.105], [0.22, 0.145], [0.36, 0.155], [0.55, 0.13], [0.75, 0.078], [0.9, 0.034], [1, 0]], LOW = [[0, 0], [0.03, -0.03], [0.12, -0.045], [0.4, -0.04], [0.8, -0.012], [1, 0]];
  const look = (L, f) => { for (let i = 1; i < L.length; i++) if (f <= L[i][0]) { const [a, b] = L[i - 1], [c, d] = L[i]; return b + ((d - b) * (f - a)) / (c - a); } return 0; };
  function wing(x, y, len, a) { const P = (f, h) => { const u = (0.5 - f) * len, v = -h * len; return [x + u * Math.cos(a) + v * Math.sin(a), y - u * Math.sin(a) + v * Math.cos(a)]; }; px.outlined(() => px.poly([...TOP.map(([f, h]) => P(f, h)), ...LOW.slice().reverse().map(([f, h]) => P(f, h))], ST1)); px.poly([...TOP.slice(1, 7).map(([f, h]) => P(f, h - 0.012)), ...TOP.slice(1, 7).reverse().map(([f, h]) => P(f, h - 0.045))], BODY1); px.poly([...LOW.slice(1, 5).map(([f, h]) => P(f, h + 0.008)), ...LOW.slice(1, 5).reverse().map(([f, h]) => P(f, h + 0.026))], ST); for (const f of [0.2, 0.62]) { const p = P(f, look(TOP, f) - 0.05), q = P(f, look(LOW, f) + 0.03); px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), ST2); } }
  /** Where a line of air runs: d rows above (less than 0) or below the wing's middle, bent round it. */
  function bend(px0, x, y, len, a, d) { const f = 0.5 - (px0 - x) / len, away = Math.abs(d) - 1, fade = Math.exp(-away / (d < 0 ? 15 : 13)), base = y + d, g = Math.max(0, Math.min(1, f)), chord = -(0.5 - g) * len * Math.sin(a), sm = f < 0 ? Math.exp(f * 5) : f > 1 ? Math.exp((1 - f) * 3) : 1; return base + fade * (sm * (d < 0 ? chord - look(TOP, g) * len : chord - look(LOW, g) * len)) + (f > 0.2 ? Math.min(1, (f - 0.2) * 0.9) * a * 14 * fade : 0); }
  /** The lines of air themselves, as dashes going by. */
  function air(x, y, len, a, lines, D) { for (const [d, speed, c, dash, gap] of lines) { let was = null; for (let u = 0; u < 107; u++) { const v = R(bend(u, x, y, len, a, d)); for (let w = Math.min(was ?? v, v); w <= Math.max(was ?? v, v); w++) if (w === v || Math.abs(w - v) < Math.abs((was ?? v) - v)) px.set(u, w, d < 0 ? '#a6d8f3' : '#62abd9'); was = v; } for (let q = -((D * speed) % (dash + gap)) - dash; q < 108 + dash; q += dash + gap) { let last = null; for (let i = 0; i < dash; i++) { const u = R(q + i); if (u < 0 || u > 106) { last = null; continue; } const v = R(bend(u, x, y, len, a, d)); px.set(u, v, c); if (last !== null && Math.abs(last - v) > 1) for (let w = Math.min(last, v) + 1; w < Math.max(last, v); w++) px.set(u, w, c); last = v; } } } }
  function streaks(D, list, c = AIR) { for (const [x, y, n, s] of list) px.rect(R(((x - D * s) % 140 + 140) % 140 - 20), y, n, 1, c); }
  const STR = [[10, 24, 12, 1], [70, 29, 9, 1.2], [40, 52, 13, 1.1], [110, 56, 10, 0.9], [130, 40, 8, 1.3], [90, 21, 10, 0.8]];
  /** A dial that shows how fast. */
  function dial(x, y, f) { px.outlined(() => px.ellipse(x, y, 10, 10, BODY)); for (let i = 0; i <= 12; i++) { const g = Math.PI * (0.85 + 1.3 * i / 12), c = i < 5 ? DOWN : GO; px.rect(R(x + 7.6 * Math.cos(g)), R(y + 7.6 * Math.sin(g)), 2, 2, c); } const g = Math.PI * (0.85 + 1.3 * f); px.line(x, y, R(x + 6 * Math.cos(g)), R(y + 6 * Math.sin(g)), K, 1); px.ellipse(x, y, 1.4, 1.4, K); }
  function runway(D, y) { px.rect(0, y, 107, 61 - y, GR); px.rect(0, y, 107, 1, GR1); px.rect(0, y + 3, 107, 61 - y, TAR); px.rect(0, y + 3, 107, 1, TAR1); for (let i = 0; i < 6; i++) px.rect(R(((i * 26 - D) % 156 + 156) % 156 - 24), y + 8, 13, 2, BODY); }

  if (scene === 0) {
    // the engines push it on, the air streams by, and the air holds up the wings
    sky(); const D = sec * 46; clouds(sec * 16, [[20, 27, 0.7], [90, 50, 0.9], [130, 24, 0.6]]); const y = 37 + 0.8 * Math.sin(sec * 1.3), g = E(0.3, 0.5), h = E(0.1, 0.28); streaks(D, STR);
    if (g > 0) for (const x of [28, 40, 52]) arrow(x, 59.5, -Math.PI / 2, (10.4 + 0.6 * Math.sin(sec * 3 + x)) * g, UP, 1, 4); plane(48, y, 0.92); if (h > 0) arrow(84, y + 1, 0, 19 * h, GO, 2, 6); px.rect(0, 0, 107, 17, '#24507a'); return;
  }
  if (scene === 1) {
    // close on an engine: air in at the front, thrown out hot behind, and the plane shoved on along the ground
    const D = 90 * t * t + 40 * t, rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); }; sky(); clouds(D * 0.3, [[30, 12, 0.8], [110, 18, 0.7]]); runway(D * 3, 46); streaks(D * 2.4, [[10, 8, 14, 1], [80, 14, 11, 1.2]]);
    for (let i = 0; i < 70; i++) { const f = (rnd(i) + sec * 1.5) % 1, v = (rnd(i + 99) - 0.5) * (7 + 11 * f), len = 6 - 4 * f; px.rect(R(28 - 34 * f - len), R(41 + v), R(len) + 1, 1, i % 3 === 0 ? '#fbeed0' : i % 3 === 1 ? '#d3dce6' : BODY1); }
    for (let i = 0; i < 22; i++) { const f = (rnd(i + 40) + sec * 1.2) % 1, v = (rnd(i + 7) - 0.5) * (17 - 11 * f); px.rect(R(66 - 21 * f), R(40.4 + v), 4, 1, BODY1); } plane(36, 28, 1.42, 0, { wheels: true });
    const g = E(0.3, 0.5); if (g > 0) arrow(86 + 0.8 * Math.sin(sec * 3), 30, 0, 16 * g, GO, 3, 7); return;
  }
  if (scene === 2) {
    // the wing cut across: the air is split at its front, and over the curved top it hurries
    sky(); const a = 0.16 * E(0.14, 0.34), x = 53, y = 31, L = 66, D = sec * 24, q = E(0.36, 0.56); air(x, y, L, a, [[-23, 1 + 0.4 * q, SKY1, 9, 6], [-16, 1 + 0.8 * q, FAST, 9 + 3 * q, 6], [-9, 1 + 1.2 * q, FAST, 9 + 6 * q, 5], [-3, 1 + 1.5 * q, FAST, 9 + 9 * q, 5], [4, 1, SLOW, 6, 6], [11, 1, SLOW, 6, 6], [19, 1, SLOW, 6, 6]].map(([d, s, c, n, g]) => [d, s, c, R(n), g]), D); wing(x, y, L, a);
    if (q > 0) { const b = 1.5 * Math.sin(sec * 3); arrow(66 + b, 8, Math.PI, 30 * q, BODY1, 1.5, 6); if (q > 0.9) px.label('air', 78, 8); } if (t > 0.08) px.label('a wing, cut across', 53, 55); return;
  }
  if (scene === 3) {
    // pressed hard from below and only lightly from above; and a flat hand in the wind, tipped up a little, goes up by itself
    sky(); const x = 32, y = 30, L = 50, a = 0.16, g = E(0.08, 0.34); air(x, y, L, a, [[-19, 2, FAST, 13, 5], [-11, 2.3, FAST, 15, 5], [-4, 2.5, FAST, 17, 5], [5, 1, SLOW, 6, 6], [24, 1, SLOW, 6, 6]], sec * 24); wing(x, y, L, a);
    for (const u of [20, 33, 46]) { const w = 0.8 * Math.sin(sec * 3 + u); arrow(u, 10 + w - 2, Math.PI / 2, 8 * g, DOWN, 0.6, 3); arrow(u, 58 + w, -Math.PI / 2, 18 * g, UP, 2, 5); }
    // a kite leans into the wind and turns it down, and is pushed up
    px.rect(65, 0, 42, 61, SKY1); px.rect(65, 52, 42, 9, GR); px.rect(65, 52, 42, 1, GR1); const up = E(0.4, 0.66), kx = 86 + 0.8 * Math.sin(sec * 1.7), ky = 28 - 12 * up + 0.8 * Math.sin(sec * 2.3); for (let i = 0; i < 9; i++) { const f = (i / 9 + sec * 0.55) % 1, v = -8 + (i * 7) % 17, hit = v > -5 && v < 9, u = 106 - 40 * f, stop = kx + 3 + v * 0.5, down = Math.max(0, stop - u); if (u < 66) continue; if (hit && down > 0) px.line(R(stop - down * 0.3), R(ky + v + down * 0.7), R(stop - down * 0.3 - 1), R(ky + v + down * 0.7 + 3), BODY1); else px.rect(R(u), R(ky + v), 5, 1, BODY1); }
    px.line(R(kx + 1), R(ky + 1), 100, 46, K); px.outlined(() => { px.ellipse(101, 44, 2, 2.2, SK); px.poly([[99, 47], [104, 47], [104, 53], [99, 53]], SLV); px.rect(99, 54, 2, 4, GL); px.rect(103, 54, 2, 4, GL); }); px.rect(99, 42, 5, 1, '#4a2f24'); { let a = R(kx - 6), b = R(ky + 10); for (let i = 1; i <= 7; i++) { const u = R(kx - 6 - 1.4 * i), v = R(ky + 10 + 1.7 * i + 1.2 * Math.sin(sec * 5 - i * 0.9)); px.line(a, b, u, v, K); if (i % 3 === 0) px.outlined(() => { px.rect(u - 2, v - 1, 1, 3, UP); px.rect(u - 1, v, 3, 1, UP); px.rect(u + 2, v - 1, 1, 3, UP); }); a = u; b = v; } }
    px.outlined(() => px.poly([[kx + 6, ky - 9], [kx + 8, ky + 2], [kx - 6, ky + 10], [kx - 5, ky - 2]], RED)); px.poly([[kx + 6, ky - 9], [kx + 1, ky], [kx - 5, ky - 2]], RED1); px.line(R(kx + 6), R(ky - 9), R(kx - 6), R(ky + 10), K); px.line(R(kx - 5), R(ky - 2), R(kx + 8), R(ky + 2), K); px.rect(64, 0, 1, 61, K); if (up > 0) arrow(73, ky + 6, -Math.PI / 2, 13 * up, UP, 1.5, 5); return;
  }
  if (scene === 4) {
    // the lift grows until it is more than the weight, and up it goes
    sky(); const g = E(0.1, 0.46), up = E(0.46, 0.86), y = 34 - 6 * up; clouds(sec * 14, [[20, 14 + 14 * up, 0.8], [100, 8 + 14 * up, 0.7], [70, 50 + 14 * up, 1]]); streaks(sec * 50, STR);
    const b = 0.7 * Math.sin(sec * 3); plane(44, y, 0.95, 0.1 * up); arrow(40, y + 11, Math.PI / 2, 12, DOWN, 2.5, 6); if (g > 0.5) px.label('lift', 64, 13); px.label('gravity', 63, 54); arrow(48, y - 6, -Math.PI / 2, 7 + 13 * g + b * g, UP, 2.5 + g, 6); return;
  }
  if (scene === 5) {
    // slower and slower: the wind drops, the lift shrinks, and the plane sinks
    sky(); const s = E(0.14, 0.6), D = 330 * (t - 0.4 * t * t * t), y = 23 + 11 * E(0.36, 0.95); clouds(D * 0.35, [[20, 50, 0.9], [90, 12, 0.7], [130, 44, 0.8]]); streaks(D, STR, s > 0.7 ? SKY1 : AIR);
    plane(40, y, 0.9, 0.05 * s); arrow(36, y + 11, Math.PI / 2, 12, DOWN, 2.5, 6); arrow(44, y - 6, -Math.PI / 2, 16 - 8 * s, UP, 3 - s, 6); dial(92, 14, 0.86 - 0.66 * s); px.label('speed', 92, 29); return;
  }
  // along the runway faster and faster, until the air is quick enough to lift it off
  sky(); const v = E(0.04, 0.6), D = 620 * (t < 0.6 ? t * t * 0.83 : 0.3 + (t - 0.6)), up = E(0.56, 0.92), y = 36 - 13 * up; clouds(D * 0.12, [[30, 14, 0.8], [110, 20, 0.7]]); runway(D, 46 + R(9 * up)); if (v > 0.2) streaks(D * 1.1, STR.slice(0, 5).filter((q) => q[1] < 40));
  plane(42, y, 0.95, 0.17 * E(0.54, 0.7), { wheels: up < 0.8 }); if (up < 0.12) arrow(80, y + 2, 0, 12 + 8 * v, GO, 2, 6); if (up > 0.02) for (const x of [28, 42]) arrow(x, y + 24 + 0.8 * Math.sin(sec * 3 + x), -Math.PI / 2, 12 * Math.min(1, up * 2), UP, 1.5, 5); dial(92, 13, 0.12 + 0.74 * v); px.label('speed', 92, 28);
}
