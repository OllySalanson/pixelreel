// "How does the Moon move the sea?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does the Moon move the sea?', title = 'MOON TIDES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'The Moon\'s gravity pulls the sea towards it, so the water bulges up underneath the Moon.',
  'Gravity fades with distance. So the Moon pulls the nearest sea hardest, and the farthest sea a little less.',
  'Think of tugging the near edge of a loose blanket while the far edge drags. Earth is stretched similarly, with near sea ahead and far sea behind.',
  'That stretching piles water up on both sides of Earth. One bulge faces the Moon, and another bulge points away from it.',
  'Earth turns once a day underneath those two bulges. So most coasts spin into a bulge, out of it, then into the other one.',
  'The Sun helps a little too, making bigger tides when it lines up with the Moon. But the two bulges are why most coasts get two high tides a day.'
];
export const seconds = [4.6, 7.2, 8.9, 7, 6.6, 7.6];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const SP = '#1b2140', SP1 = '#252d55', STAR = '#aab4de', LAND = '#5fae5c', LAND1 = '#8fd07f', LAND2 = '#3f8548', SEA = '#4a9fd4', SEA1 = '#a9defa', SEA2 = '#2f7cb3', MOON = '#e9e4d2', MOON1 = '#ffffff', MOON2 = '#bdb69f', SUN = '#ffc93e', SUN1 = '#ffe89a', SUN2 = '#f2962e';
  const PULL = '#ffd23e', ROCK = '#a08870', ROCK1 = '#c4ad90', ROCK2 = '#74604f', SAND = '#e6cf98', SKY = '#bfe3f5', SKY1 = '#dff1fa', RED = '#d9483b', RED1 = '#f08a7c', WH = '#ffffff', CLO = '#d9729a', CLO1 = '#f0a0bd', CLO2 = '#a94c74', SK = '#c98a5e', SK1 = '#e2ab82', SLV = '#3f9482', SLV1 = '#6fc0ae';

  function space() { px.rect(0, 0, 107, 61, SP); for (let i = 0; i < 46; i++) { const h = Math.sin(i * 127.1) * 43758.5, g = Math.sin(i * 311.7) * 24634.6; px.set(R((h - Math.floor(h)) * 106), R((g - Math.floor(g)) * 60), i % 3 ? SP1 : STAR); } }
  function moon(x, y, r, lit = -1) { px.outlined(() => px.ellipse(x, y, r, r, MOON)); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j < (r - 0.6) * (r - 0.6) && (i - lit * r * 0.35) ** 2 + (j + r * 0.35) ** 2 > (r * 1.02) ** 2) px.set(R(x + i), R(y + j), MOON2); for (const [a, b, c] of [[-0.3, -0.35, 0.2], [0.25, 0.15, 0.26], [-0.4, 0.4, 0.15], [0.35, -0.45, 0.12]]) { px.ellipse(x + a * r, y + b * r, Math.max(1, c * r), Math.max(1, c * r), MOON2); if (c * r > 1.8) px.ellipse(x + a * r + 0.6, y + b * r + 0.6, c * r - 1, c * r - 1, '#d3ccb6'); } }
  function sun(x, y, r) { px.outlined(() => px.ellipse(x, y, r, r, SUN)); px.ellipse(x - r * 0.25, y - r * 0.25, r * 0.55, r * 0.55, SUN1); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + sec * 0.15; px.line(R(x + (r + 2.5) * Math.cos(a)), R(y + (r + 2.5) * Math.sin(a)), R(x + (r + 5) * Math.cos(a)), R(y + (r + 5) * Math.sin(a)), SUN2); } }
  function arrow(x, y, a, len, c, w = 1.5, head = 4) { const P = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; if (len < head + 1) return; px.outlined(() => px.poly([P(0, -w), P(len - head, -w), P(len - head, -w - 2.6), P(len, 0), P(len - head, w + 2.6), P(len - head, w), P(0, w)], c)); }

  /** How far out the sea reaches in one direction: an oval, longer towards the moon and away from it. */
  function brim(g, r, depth, near, far) { const c = Math.cos(g), z = Math.sin(g), A = r + depth + (c > 0 ? near : far), B = r + Math.max(1.8, depth - 0.12 * (near + far)); return 1 / Math.sqrt((c / A) ** 2 + (z / B) ** 2); }
  // the world looked down on from over its top, the sea a coat of water all round it. near and far are how much the water stands up towards the moon and away from it; a turns the land; dir is which way the moon is
  function world(x, y, r, near, far, a = 0, dir = 0, o = {}) {
    const depth = o.depth ?? 3, M = r + depth + Math.max(near, far) + 2, land = r - 0.4;
    const edge = (g) => brim(g - dir, r, depth, near, far);
    const wet = (i, j) => { const d = Math.hypot(i, j); return d <= edge(Math.atan2(j, i)) + 0.3 * Math.sin(sec * 2 + 5 * Math.atan2(j, i)); };
    for (let j = -Math.ceil(M); j <= M; j++) for (let i = -Math.ceil(M); i <= M; i++) { const X = R(x) + i, Y = R(y) + j; if (X < 0 || Y < 0 || X > 106 || Y > 60) continue; const d = Math.hypot(i, j), g = Math.atan2(j, i);
      if (!wet(i, j)) { if (wet(i - 1, j) || wet(i + 1, j) || wet(i, j - 1) || wet(i, j + 1)) px.set(X, Y, K); continue; }
      if (d > land) { px.set(X, Y, !wet(i - 1.6 * Math.cos(g), j - 1.6 * Math.sin(g)) || d > edge(g) - 1.4 ? SEA1 : d < land + 1.1 ? K : SEA); continue; }
      // the land masses, turned with the world
      const u = (i * Math.cos(-a) - j * Math.sin(-a)) / r, v = (i * Math.sin(-a) + j * Math.cos(-a)) / r, blob = (p, q, s, e) => ((u - p) / s) ** 2 + ((v - q) / e) ** 2 < 1 + 0.16 * Math.sin(7 * Math.atan2(v - q, u - p) + p * 9);
      const on = blob(-0.42, -0.3, 0.36, 0.42) || blob(-0.12, -0.5, 0.3, 0.2) || blob(0.45, 0.32, 0.34, 0.3) || blob(0.2, 0.62, 0.22, 0.2) || blob(0.5, -0.45, 0.16, 0.2) || blob(-0.5, 0.42, 0.18, 0.16); px.set(X, Y, on ? (i + j < -r * 0.5 ? LAND1 : LAND) : i + j > r * 0.75 ? '#276a9c' : SEA2); }
  }
  function boat(x, y, k = 1, lean = 0) { const P = (u, v) => [x + (u * Math.cos(lean) - v * Math.sin(lean)) * k, y + (u * Math.sin(lean) + v * Math.cos(lean)) * k], S = (L, c) => px.poly(L.map(([u, v]) => P(u, v)), c); px.outlined(() => S([[-1, -2], [-1, -17], [1, -17], [1, -2]], '#8a5a34')); px.outlined(() => S([[2, -16], [2, -4], [11, -4]], WH)); px.outlined(() => S([[-2, -14], [-2, -4], [-8, -4]], '#ffe89a')); px.outlined(() => S([[-10, -2], [12, -2], [8, 4], [-7, 4]], RED)); S([[-10, -2], [12, -2], [11.4, -1], [-9.6, -1]], RED1); }

  if (scene === 0) {
    // the moon is up, the sea is level; then the water under the moon stands up towards it
    space(); const g = E(0.2, 0.55), b = 0.8 * Math.sin(sec * 3); world(36, 40, 13, 10 * g, 4 * E(0.4, 0.62), sec * 0.12, 0); moon(92, 39, 9); const p = E(0.08, 0.26); if (p > 0) arrow(63 + 3 * g + b, 39, 0, 13 * p, PULL, 1.5, 5); px.rect(0, 0, 107, 17, '#3a3170'); return;
  }
  if (scene === 1) {
    // three pulls: long on the sea near the moon, shorter on the world, shortest on the sea at the far side
    space(); world(32, 30, 17, 3, 3, 0.4, 0, { depth: 4 }); moon(93, 30, 11); const b = (i) => 0.7 * Math.sin(sec * 3 + i), a = E(0.1, 0.3), c = E(0.32, 0.46), d = E(0.48, 0.62); arrow(55, 30, 0, (24 + b(0)) * a, PULL, 3, 7); arrow(26, 30, 0, (17 + b(1)) * c, PULL, 2, 6); arrow(6, 30, 0, (10 + b(2)) * d, PULL, 1, 4); return;
  }
  if (scene === 2) {
    // a hand draws a blanket by its near edge and the far edge lags; under it the world and its sea are drawn out the same way
    px.rect(0, 0, 107, 31, '#d9b27c'); for (let y = 5; y < 31; y += 6) px.rect(0, y, 107, 1, '#c49a62'); const g = E(0.12, 0.6), left = 8 + 9 * g, right = 46 + 25 * g, loose = 1 - g;
    // the blanket lies loose on the floor, in folds; its near corner is drawn out to a point and the folds pull straight
    const top = [], low = []; for (let i = 0; i <= 24; i++) { const f = i / 24, fold = loose * 1.8 * Math.sin(f * 22); top.push([left + 3 + (right - left) * f, 5 + fold + 6 * f ** 6]); low.push([left + (right - left) * f, 26 + fold - 7 * f ** 6]); } px.outlined(() => px.poly([...top, ...low.slice().reverse()], CLO)); for (const f of [0.14, 0.38, 0.62, 0.84]) { const n = f * 24, a = top[R(n)], b = low[R(n)]; px.line(R(a[0]), R(a[1]) + 1, R(b[0]), R(b[1]) - 1, CLO1, 2); px.line(R(a[0]) + 3, R(a[1]) + 1, R(b[0]) + 3, R(b[1]) - 1, CLO2); } for (const q of [0.33, 0.68]) for (let i = 1; i < 24; i++) px.rect(R(top[i][0] + (low[i][0] - top[i][0]) * q), R(top[i][1] + (low[i][1] - top[i][1]) * q), 2, 1, CLO1); for (let k = 0; k < 6; k++) { const y = 8 + k * 3.4, x = left + 3 - (3 * (y - 5)) / 21; px.line(R(x) - 4, R(y + loose * Math.sin(k * 2)), R(x) - 1, R(y), CLO2); }
    const hx = R(right + 1), hy = 11; px.outlined(() => px.rect(hx + 12, hy - 2, 60, 11, SLV)); px.rect(hx + 12, hy - 2, 60, 2, SLV1); px.outlined(() => px.rect(hx + 5, hy - 3, 8, 13, SK)); for (const q of [0, 1, 2, 3]) { px.outlined(() => px.rect(hx, hy - 3 + q * 3, 7, 3, SK)); px.rect(hx + 1, hy - 3 + q * 3, 5, 1, SK1); } px.outlined(() => px.poly([[hx + 12, hy - 3], [hx + 9, hy - 6], [hx + 1, hy - 7], [hx + 1, hy - 4], [hx + 7, hy - 3]], SK)); px.rect(hx + 2, hy - 6, 5, 1, SK1);
    { const b = Math.sin(sec * 3); arrow(hx + 14 + b, 25, 0, 14 * E(0.06, 0.2), PULL, 1, 4); }
    px.rect(0, 31, 107, 30, SP); px.rect(0, 30, 107, 1, K); for (let i = 0; i < 16; i++) px.set((i * 41 + 7) % 106, 33 + (i * 17) % 27, i % 2 ? SP1 : STAR); const h = E(0.4, 0.84); worldLow(48 + 4 * h, 46, 8, 9 * h, 7 * h); moon(97, 46, 7); if (h > 0.1) arrow(76, 46, 0, 12 * h, PULL, 1, 4); return;
  }
  if (scene === 3) {
    // the two bulges, one each side
    space(); const g = E(0.1, 0.36), f = E(0.36, 0.62), b = 0.8 * Math.sin(sec * 3); world(45, 31, 15, 13 * g, 12 * f, 0.4, 0); moon(98, 31, 7);
    if (g > 0.6) { arrow(77 + 0.6 * b, 31, 0, 10, PULL, 1.5, 5); px.label('bulge', 72, 9); } if (f > 0.6) px.label('bulge', 20, 9); return;
  }
  if (scene === 4) {
    // the world turns under its two bulges; a flag on one coast goes through high water, low water, high water. Beside it, the harbour with that flag
    space(); const a = 0.2 - Math.PI * 2 * (0.06 + 0.94 * Math.min(1, t / 0.96)), x = 31, y = 31, near = 9, far = 8.4; world(x, y, 13, near, far, a, 0); moon(67, 31, 5); const dep = brim(a, 13, 3, near, far) - 13;
    const C = Math.cos(a), Z = Math.sin(a), on = (r, side = 0) => [x + r * C - side * Z, y + r * Z + side * C], p = on(11), q = on(24); px.outlined(() => px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), WH)); px.outlined(() => px.poly([on(24.6, 1), on(24.6, 7), on(18.6, 1)], RED));
    { const r = 26, m = a - 0.75, e = [x + r * Math.cos(m), y + r * Math.sin(m)], u = [Math.sin(m), -Math.cos(m)], n = [Math.cos(m), Math.sin(m)]; px.outlined(() => { for (let k = 0; k < 9; k++) { const w = a - 0.24 - k * 0.055; px.rect(R(x + r * Math.cos(w)), R(y + r * Math.sin(w)), 2, 2, PULL); } px.poly([[e[0] + 5 * u[0], e[1] + 5 * u[1]], [e[0] + 3.6 * n[0], e[1] + 3.6 * n[1]], [e[0] - 3.6 * n[0], e[1] - 3.6 * n[1]]], PULL); }); }
    px.rect(75, 0, 32, 61, SKY); px.rect(75, 30, 32, 14, SKY1); harbour(75, dep); px.rect(74, 0, 1, 61, K); return;
  }
  // sun and moon in a line draw the water up higher; and the one harbour four times in that day: low at sunrise, high under them at noon, low, high
  space(); const s = E(0.08, 0.32), g = E(0.22, 0.44), b = 0.7 * Math.sin(sec * 3); sun(97, 15, 6); world(29, 15, 8, 4 + 5 * g, 4 + 4.4 * g, 0.4, Math.atan2(10 * s - 10, 31 + 9 * s), { depth: 2 }); moon(60 + 9 * s, 5 + 10 * s, 5, 1); if (g > 0.3) arrow(50 + b, 15, 0, 11 * g, PULL, 1, 4);
  px.rect(0, 32, 107, 29, SP1); px.rect(0, 31, 107, 1, K);
  for (let i = 0; i < 4; i++) { if (t < 0.36 + i * 0.12) continue; const x = i * 27, high = i % 2 === 1, v = high ? 45 : 54; px.rect(x, 32, 26, 29, ['#fbdcb4', SKY, '#f4b78f', '#33406e'][i]); if (i === 3) for (const [a, c] of [[3, 35], [9, 38], [15, 34]]) px.set(x + a, c, WH); else px.ellipse(x + [3, 21, 15][i], [51, 35, 51][i], 2.4, 2.4, i === 1 ? SUN : SUN2);
    boat(x + 8.5, v - 1 + 0.5 * Math.sin(sec * 2 + i), 0.5); for (let u = 0; u < 26; u++) { const w = v + R(0.5 * Math.sin(u * 0.7 + sec * 2 + i)); px.rect(x + u, w, 1, 61 - w, SEA); px.rect(x + u, w, 1, 1, WH); if (w + 6 < 61) px.rect(x + u, w + 6, 1, 55 - w, SEA2); }
    px.outlined(() => px.rect(x + 18, 41, 9, 30, ROCK)); for (let q = 41; q < 61; q += 5) { px.rect(x + 18, q + 4, 9, 1, ROCK2); px.rect(x + 19 + (q % 4), q + 1, 3, 1, ROCK1); } px.rect(x + 26, 32, 1, 29, K); if (high) arrow(x + 4, 58 + b * 0.6, -Math.PI / 2, 9, PULL, 0.6, 3); }

  function worldLow(x, y, r, near, far) { world(x, y, r, near, far, 0.4, 0, { depth: 2 }); }
  /** A harbour wall with its ladder and a boat, the water dep deep on the scale of the world beside it. */
  function harbour(x, dep) { const y = R(50 - dep * 2.2); boat(x + 12, y - 1 + 0.6 * Math.sin(sec * 2), 0.78); for (let i = 0; i < 32; i++) { const v = y + R(0.6 * Math.sin(i * 0.6 + sec * 2)); px.rect(x + i, v, 1, 61 - v, SEA); px.rect(x + i, v, 1, 1, WH); if (v + 9 < 61) px.rect(x + i, v + 9, 1, 52 - v, SEA2); } px.outlined(() => px.rect(x + 24, 18, 12, 50, ROCK)); for (let v = 18; v < 61; v += 6) { px.rect(x + 24, v + 5, 8, 1, ROCK2); px.rect(x + 25 + (v % 4), v + 1, 3, 1, ROCK1); } px.outlined(() => px.line(x + 26, 4, x + 26, 18, WH)); px.outlined(() => px.poly([[x + 25, 4], [x + 18, 7], [x + 25, 11]], RED)); }
}
