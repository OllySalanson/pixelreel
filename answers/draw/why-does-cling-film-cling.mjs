// "Why does cling film cling?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does cling film cling?', title = 'CLING FILM';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Cling film clings because tiny electric attractions pull its smooth plastic tight against itself. Many kinds have a little something sticky mixed in to help.',
  'The film is made very thin, smooth and bendy. So two layers of it can sit close enough to hold each other.',
  'All plastic has tiny parts that attract nearby things. When film touches itself, countless tiny pulls add up together.',
  'Pulling the film off the roll can also leave it electrically charged. That charge can help it stick to a clean glass bowl, or to itself.',
  'Water, grease or crumbs block those tiny pulls. So on wet or rough surfaces, it soon slips off.',
  'Because it stretches tight, it follows every curve of the bowl. Pressed down well, it seals air out quite nicely.',
  'So keep rims clean and dry, and press edges firmly down. Smooth dry contact gives tiny pulls their best chance.'
];
export const seconds = [6.6, 7.8, 7.8, 6.6, 6.8, 7.4, 7.2];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const WALL = '#f6e3c5', WALL2 = '#ead1a8', TOP = '#8d5a3a', TOP2 = '#ab7450';
  const BO = '#8a5fc4', BO1 = '#bfa3e8', BO2 = '#5d3d94', FILM = '#dff4fb', FILM1 = '#ffffff', FILM2 = '#9ccbe0', FILM3 = '#6da7c2', PULL = '#e8661c';
  const SK = ['#d79a6c', '#b87a4e', '#f0c39c'], SK2 = ['#7d4a2e', '#5f3620', '#a56a46'];
  const N = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  function kitchen(y) { px.rect(0, 0, 107, 61, WALL); px.rect(0, y - 14, 107, 1, WALL2); px.rect(0, y, 107, 61 - y, TOP); px.rect(0, y, 107, 1, TOP2); }
  function arrow(x0, y0, x1, y1, c) {   // straight, thin, its tip at the second point; up, down, left or right
    px.line(x0, y0, x1, y1, c); const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0); for (let i = 1; i <= 2; i++) { px.rect(x1 - dx * i - (dy ? i : 0), y1 - dy * i - (dx ? i : 0), dy ? 2 * i + 1 : 1, dx ? 2 * i + 1 : 1, c); }
  }

  function push(x0, x1, y) { const d = Math.sign(x1 - x0); for (let i = 0; i <= 3; i++) px.rect(x1 - d * i, y - i, 1, 2 * i + 1, PULL); px.rect(Math.min(x0, x1 - d * 4), y - 1, Math.abs(x1 - x0) - 3, 3, PULL); }

  // ---------- one blue bowl in every scene ----------
  const half = (dy, w, h) => R(w * Math.sqrt(Math.max(0, 1 - (dy / h) ** 2)));
  function bowl(cx, rim, w, h) {   // from the side: its rim, its round belly and its foot
    px.outlined(() => { for (let y = 0; y <= h; y++) { const a = Math.max(half(y, w, h * 1.12), 0); px.rect(cx - a, rim + y, 2 * a + 1, 1, BO); } px.rect(cx - R(w * 0.36), rim + h, R(w * 0.72), 3, BO); });
    for (let y = 1; y <= h; y++) { const a = half(y, w, h * 1.12); px.rect(cx - a, rim + y, R(w * 0.12), 1, BO1); px.rect(cx + a - R(w * 0.22), rim + y, R(w * 0.22) + 1, 1, BO2); }
    px.rect(cx - w - 1, rim - 1, 2 * w + 3, 3, BO1); px.rect(cx - w - 1, rim + 1, 2 * w + 3, 1, BO); px.outlined(() => px.rect(cx - w - 1, rim - 1, 2 * w + 3, 3, BO1)); px.rect(cx - w, rim + 1, 2 * w + 2, 1, BO);
  }
  function salad(cx, rim, w) {   // a heap of it, over the rim
    const L = ['#5fae3f', '#86cc58', '#3f8a34'];
    px.outlined(() => { for (let i = 0; i < 9; i++) px.ellipse(cx - w + 6 + i * (2 * w - 12) / 8, rim - 1 - R(4 * Math.sin((i + 0.6) / 9 * Math.PI)), 5, 4, L[i % 3]); });
    for (const [a, c, d] of [[-0.5, '#e0443f', '#ff9a8a'], [0.12, '#e0443f', '#ff9a8a'], [0.6, '#e0443f', '#ff9a8a']]) { const x = cx + R(a * w), y = rim - 3 - (Math.abs(a) < 0.3 ? 3 : 0); px.outlined(() => px.ellipse(x, y, 3, 3, c)); px.set(x - 1, y - 1, d); }
  }
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), tints = {};
  const lit = (c) => tints[c] || (tints[c] = `#${hex(c).map((v, i) => R(v + ([238, 250, 255][i] - v) * 0.42).toString(16).padStart(2, '0')).join('')}`);
  function sheet(pts, edge) {   // a see-through piece of film with these corners: what is behind it, lighter, and a shine across it
    const inside = (x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
    const cells = []; for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++) if (inside(x + 0.5, y + 0.5)) cells.push([x, y, lit(px.get(x, y))]);
    for (const [x, y, c] of cells) px.set(x, y, (x + y) % 23 < 2 || (x + y) % 23 === 5 ? FILM1 : c);
    pts.forEach(([a, b], i) => { const [c, d] = pts[(i + 1) % pts.length]; if (!edge || edge[i]) { px.line(R(a), R(b), R(c), R(d), FILM3); } });
  }
  function hand(x, y, d, s, up) {   // a hand from below or beside (or, with up, from above), thumb over fingers, holding an edge at x, y; d is 1 from the right, -1 from the left
    const [a, b, c] = s;
    px.outlined(() => { px.poly([[x + d * 4, y + 1], [x + d * 13, y - 4], ...(up ? [[x + d * 50, y - 44], [x + d * 74, y - 44]] : [[x + d * 26, y - 2], [x + d * 110, y + 12], [x + d * 110, y + 34]]), [x + d * 22, y + 13], [x + d * 9, y + 10]], a); px.rect(Math.min(x - d * 2, x + d * 9), y + 2, 12, 4, a); px.rect(Math.min(x - d * 1, x + d * 9), y + 7, 11, 4, a); });
    px.outlined(() => px.poly([[x - d * 1, y - 3], [x + d * 10, y - 6], [x + d * 15, y - 2], [x + d * 10, y + 1], [x, y + 1]], c)); px.rect(Math.min(x - d, x + d), y - 2, 3, 2, '#fbe3cf');
    px.rect(Math.min(x, x + d * 9), y + 6, 10, 1, b);
  }

  if (scene === 0) {
    // the film snaps close to the bowl's sides, pulled in all along, with no glue anywhere
    const h = E(0.3, 0.6);
    px.rect(0, 0, 107, 61, WALL); px.rect(0, 0, 107, 17, '#1f6a78'); px.rect(0, 53, 107, 8, TOP); px.rect(0, 53, 107, 1, TOP2);
    salad(53, 27, 34); px.rect(17, 25, 73, 1, FILM2); bowl(53, 27, 34, 22);
    // over the salad and down each side
    dome(53, 27, 34, 22, h, 15);
    if (t > 0.14) for (let i = 0; i < 2; i++) { const y = 32 + i * 6, e = half(y - 27, 34, 24.6) - 1; push(53 - e, 53 - e + 11, y); push(53 + e, 53 + e - 11, y); }
    return;
  }
  function dome(cx, rim, w, h, hug, down) {   // the film as you see it: a shiny skin over the heap, its edge on the bowl
    const yTop = (x) => { const q = (x - cx) / (w + 2); return rim - 3 - R(6 * Math.pow(Math.max(0, 1 - q * q), 0.6)); };
    for (let x = cx - w - 2; x <= cx + w + 2; x++) { px.set(x, yTop(x) - 1, FILM3); px.set(x, yTop(x), FILM1); if ((x + 40) % 13 < 3) px.rect(x, yTop(x) + 2, 1, 2, FILM1); }
    const at = (y) => { const tight = half(Math.max(0, y), w, h * 1.12) + 1, loose = w + 3 + Math.max(0, y) * 0.45; return R(loose + (tight - loose) * hug); }, fold = (x) => Math.abs(((x - cx + 260) % 13) - 6), hem = (x) => rim + down - 3 + R(fold(x) * 0.6);   // its edge hangs in points, a crease above each
    const front = []; for (let y = rim - 1; y <= rim + down; y++) for (let x = cx - at(y - rim); x <= cx + at(y - rim); x++) if (y <= hem(x)) front.push([x, y, y === hem(x) ? FILM1 : (x + y) % 31 < 2 && y > rim + 1 ? FILM1 : fold(x) === 6 && y > rim + 4 ? lit(lit(px.get(x, y) || BO)) : lit(px.get(x, y) || BO)]);
    for (const [x, y, c] of front) px.set(x, y, c);
    for (const s of [-1, 1]) for (let y = -2; y <= down; y++) {
      const tight = half(Math.max(0, y), w, h * 1.12) + 2, loose = w + 3 + Math.max(0, y) * 0.45 + Math.sin(y * 0.6 + sec * 2) * 0.8, x = cx + s * R(loose + (tight - loose) * hug);
      px.set(x, rim + y, FILM1); px.set(x + s, rim + y, FILM3); if (hug > 0.8 && y > 1 && y % 5 < 3) px.set(x - s * 4, rim + y, FILM);
    }
  }
  if (scene === 1) {
    // pulled off its roll: seen from the edge, in the ring, it is as thin on the roll as off it, and two thin sides meet
    kitchen(53); const p = E(0.08, 0.45), lay = E(0.55, 0.78), far = 72 + R(22 * p), x1 = far - R(20 * lay), wob = R(1.4 * Math.sin(sec));
    sheet([[14, 7], [far, 7], [far, 50], [14, 50]]); if (lay > 0.05) sheet([[x1, 9 + wob], [far, 7], [far, 50], [x1, 48 + wob]]);
    px.outlined(() => px.rect(5, 3, 14, 52, FILM)); px.rect(6, 3, 3, 52, FILM1); px.rect(15, 3, 4, 52, FILM2); px.outlined(() => px.ellipse(12, 3, 7, 3, FILM)); px.ellipse(12, 3, 3, 1, '#b98a5a');
    px.outlined(() => px.rect(-3, 8, 13, 44, '#e4b53c')); px.rect(8, 8, 2, 44, '#c4942a'); px.rect(1, 16, 4, 28, '#d9484f');
    hand(x1 - 1, 24, 1, SK);
    const r = 19, cx = 44, cy = 30, th = 5, fall = R(20 * (1 - lay));
    px.ellipse(cx, cy, r + 2, r + 2, K); px.ellipse(cx, cy, r + 1, r + 1, '#ffd45a'); px.ellipse(cx, cy, r, r, '#fdf6e6');
    const bar = (y, h) => { for (let yy = y - 1; yy <= y + h; yy++) for (let x = -r; x <= r; x++) if (x * x + (yy - cy) ** 2 <= r * r) px.set(cx + x, yy, yy === y - 1 || yy === y + h ? K : yy === y ? FILM1 : yy === y + h - 1 && h > 3 ? FILM2 : FILM); };
    if (lay < 0.05) px.label('very thin', cx, 55); else if (lay > 0.95) px.label('two thin layers', cx, 55);
    bar(cy + (th < 9 ? 1 : 0) - (th < 9 ? 0 : th >> 1), th); if (lay > 0.02) { bar(cy - 6 - fall, 5); if (lay > 0.95) for (const dx of [-10, 0, 10]) { arrow(cx + dx, cy - 14, cx + dx, cy - 8, PULL); arrow(cx + dx, cy + 15, cx + dx, cy + 8, PULL); } }
    return;
  }
  if (scene === 2) {
    // very close: the two sides are made of long chains, and every part of one pulls on the other
    const c = E(0.12, 0.45), gap = 28 - R(12 * c), more = E(0.4, 0.8);
    px.rect(0, 0, 107, 61, '#fdf6e6'); const top = 30 - gap / 2, low = 30 + gap / 2;
    const side = (y0, y1, up) => { px.outlined(() => px.rect(-2, y0, 112, y1 - y0, FILM)); px.rect(0, up ? y1 - 2 : y0, 107, 2, FILM2);
      for (let r = 0; r < 3; r++) { const y = up ? y1 - 6 - r * 7 : y0 + 5 + r * 7; for (let x = -6 - r * 2; x < 110; x += 6) { const z = (x / 6 | 0) % 2 ? 1 : -1; px.line(x, y + z, x + 6, y - z, FILM3); } for (let x = -6 - r * 2; x < 110; x += 6) { const z = (x / 6 | 0) % 2 ? 1 : -1; px.rect(x - 1, y + z - 1, 3, 3, '#4c89a8'); px.set(x - 1, y + z - 1, '#9fd0e6'); } } };
    side(-4, R(top), true); side(R(low), 66, false);
    const n = 9; for (let i = 0; i < n; i++) if (N(i, 1) < more * 1.05 || i % 4 === 2) { const x = 5 + i * 12; arrow(x, R(top) + 1, x, 29, PULL); arrow(x, R(low) - 1, x, 31, PULL); }
    px.label('film', 53, 6); px.label('film', 53, 55);
    return;
  }
  if (scene === 3) {
    // pulled off its roll the film is left charged (+), and swings over to the bowl (-) and stays
    kitchen(53); const down = E(0.04, 0.32), leap = E(0.52, 0.76), charged = E(0.3, 0.42);
    bowl(76, 28, 26, 20);
    const y0 = 14, L = 6 + 29 * down, lean = 19 * leap, side3 = (y) => (y < 28 ? 40 + 9 * (y - y0) / 14 : 76 - half(y - 28, 26, 22.4) + 1);
    const right = [], left = []; for (let i = 1; i <= 12; i++) { const u = i / 12, y = y0 + L * u, sway = Math.sin(sec * 1.4 + u * 2) * (1 - leap) * 1.2; right.push([40 + (side3(y) - 40) * leap + sway, y]); left.push([8 + lean * 0.9 * u * u + sway, y]); }
    sheet([[8, y0], [40, y0], ...right, ...left.reverse()]);
    px.rect(0, 0, 107, 3, TOP); px.rect(0, 3, 107, 1, K); px.rect(0, 0, 107, 1, TOP2); px.outlined(() => px.rect(2, 5, 44, 9, '#e4b53c')); px.rect(3, 6, 42, 2, '#f4d070'); px.rect(12, 9, 24, 3, '#d9484f'); px.rect(6, 3, 3, 2, K); px.rect(39, 3, 3, 2, K);
    if (t < 0.5) { const go = R(26 * E(0.36, 0.48)); hand(11 - go, R(y0 + L) - 5, -1, SK2); }
    if (charged > 0.3) [[14, 0.3], [32, 0.34], [18, 0.66], [35, 0.68]].forEach(([a, u], i) => {   // charge, as a crackle: small bolts that come and go
      const on = (sec * 0.7 + i * 0.27) % 1; if (on > 0.86) return; const x = R(a + lean * u), y = R(y0 + L * u) - 2; if (L * u < 7) return;
      px.outlined(() => ['  ###', ' ### ', ' ##  ', '#####', '  ## ', ' ##  ', ' #   '].forEach((row, q) => { for (let w = 0; w < 5; w++) if (row[w] === '#') px.set(x - 2 + w, y - 3 + q, '#ffd23a'); }), '#6b4a00'); });
    if (charged > 0.8 && leap < 0.5) push(42, 50, 33);
    return;
  }
  if (scene === 4) {
    // drops, grease and crumbs on the rim: the film sits up on them, takes hold of nothing, and slides off
    kitchen(56); const wet = E(0.04, 0.26), slip = E(0.55, 0.88);
    bowl(50, 29, 38, 23);
    salad(50, 29, 38); bowl(50, 29, 38, 23);
    if (wet > 0.3) { px.rect(12, 28, 77, 1, '#bfe6fa'); [[16, 9], [30, 5], [45, 12], [62, 6], [79, 10]].forEach(([x, n]) => { const L = R(n * wet); px.rect(x, 29, 2, L, '#8fd0f2'); px.rect(x - 1, 29 + L, 4, 3, '#8fd0f2'); px.set(x, 29 + L, '#ffffff'); px.rect(x - 2, 28, 6, 2, '#8fd0f2'); });
      [23, 25, 37, 39, 53, 55, 57, 70, 72, 86].forEach((x, i) => { px.rect(x, 26 + (i % 2), 2, 2, i % 3 ? '#a8713a' : '#7d4e24'); }); }
    const dx = R(34 * slip), dy = R(20 * slip * slip) - 5 - R((1 - E(0.02, 0.26)) * 6);
    dome(50 + dx, 29 + dy, 38, 23, 0, 13);
    if (slip > 0.1) push(66, 84, 11);
    return;
  }
  if (scene === 5) {
    // stretched over and pressed down it follows the curve, and the air outside cannot get in
    kitchen(56); const pull = E(0.08, 0.4), air = E(0.5, 0.66);
    salad(53, 24, 30); bowl(53, 24, 30, 26); dome(53, 24, 30, 26, pull, 19);
    if (pull < 0.98) { hand(53 - 34 + R(4 * pull), 25 + R(12 * pull), -1, SK2); hand(53 + 34 - R(4 * pull), 25 + R(12 * pull), 1, SK2); }
    if (air > 0) { for (let i = 0; i < 18; i++) { if (i / 18 > air) continue;   // air: it comes up to the film and has to go away again
      const q = Math.PI * (1.08 - i / 17 * 1.16), u = Math.abs(((sec * 0.5 + N(i, 1)) % 1) * 2 - 1), d = 4 + 13 * u, x = 53 + (33 + d) * Math.cos(q), y = 27 - (15 + d * 0.7) * Math.sin(q) * (Math.sin(q) > 0 ? 1 : 1.4); px.outlined(() => px.ellipse(R(x), R(y), 1, 1, '#4fa3e3')); } px.label('air', 98, 5); }
    return;
  }
  // scene 6: dry the rim, lay the film, press its edge
  kitchen(56);
  const wipe = E(0.02, 0.4), on = E(0.42, 0.6), press = E(0.64, 0.8);
  salad(48, 26, 36); 
  bowl(48, 26, 36, 25);
  for (let i = 0; i < 4; i++) { const x = 38 + i * 13; if (x > 32 + 56 * wipe) { px.rect(x - 2, 25, 6, 2, '#8fd0f2'); px.rect(x, 26, 2, 5 + i, '#8fd0f2'); px.rect(x - 1, 31 + i, 4, 3, '#8fd0f2'); px.set(x, 31 + i, '#ffffff'); } }
  if (on > 0) { const keep = R((1 - on) * 26); dome(48, 26 - keep, 36, 25, press, 16); }
  if (t < 0.46) { const x = 30 + R(56 * wipe) + R(E(0.4, 0.46) * 40), w = R(Math.sin(sec * 7) * (wipe < 1 ? 1 : 0)), y = 22 + w; px.outlined(() => px.poly([[x - 12, y - 2], [x + 6, y - 4], [x + 11, y + 4], [x + 8, y + 15], [x + 3, y + 11], [x - 2, y + 17], [x - 7, y + 11], [x - 13, y + 14]], '#f4f6f8')); for (const q of [4, 7]) px.line(x - 11, y + q, x + 9, y + q - 1, '#d9484f'); hand(x + 1, y - 6, 1, SK, true); }
  else if (on > 0.4) hand(48 + 46 - R(9 * press) + R(20 * (1 - on)), 23 + R(3 * E(0.7, 0.85)), 1, SK);
}
