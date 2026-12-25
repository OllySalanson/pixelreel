// "How does a video call cross the ocean?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a video call cross the ocean?', title = 'ACROSS THE OCEAN';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Your call isn\'t sent as sound. It is turned into data and sent as light, through cables on the sea floor.',
  'Your camera and mic catch your face and voice, and your phone cuts them into packets. Each carries a tiny piece of sound or picture.',
  'From your home the packets run by wire to a hub, then into a cable on the ocean floor, only as wide as a garden hose. Inside are hair-thin glass fibres.',
  'Packets become flashes of light racing through glass, like runners in separate lanes. Light is fast, so crossing takes only moments.',
  'Radio waves fade fast in seawater, so they can\'t carry a signal along the seabed. Cable ships lay these heavy cables along the seabed.',
  'Far-side computers catch the packets, sort them into order, and rebuild them. Your face and voice appear there, almost as you send them.',
  'So you can chat live across the world, with only a tiny delay. It hardly ever flies through the sky; it flashes under the sea.'
];
export const seconds = [5.4, 8.8, 10.1, 8.9, 8.8, 7.7, 6.9];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, SK = '#e0a878', SK2 = '#bd8052', BR = '#8f5a38', BR2 = '#6d4128', PA = '#f2c7a2', PA2 = '#d39a72';
  /** A thick bent line, such as an arm, its joints round. */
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
  const SKY = '#bfe6f5', SKY1 = '#e2f5fb', SEA = '#3f9ccb', SEA1 = '#8fd0ea', SEA2 = '#2b78a8', SEA3 = '#1f5d88', SAND = '#e6c583', SAND2 = '#c79a55', EARTH = '#9a744a', GRASS = '#63b05c', LI = '#ffe14d', LI1 = '#fffce0', SO = '#ff8a3d', BLK = '#2b303b', GL = '#cfeefa', ST = '#aab5c2', ST1 = '#e8edf2', ST2 = '#76838f', CU = '#cf7a3c';
  /** You, and the person you ring: the same two all through. */
  const you = (x, y, k, o = {}) => face(x, y, k, { style: 'long', skin: BR, shade: BR2, hair: '#2f1d1a', hair1: '#54362e', top: '#f2b632', top1: '#ffdc84', ...o }), gran = (x, y, k, o = {}) => face(x, y, k, { style: 'bun', skin: PA, shade: PA2, hair: '#c3c9d3', hair1: '#eef1f5', brow: '#8f97a3', top: '#8a5bb5', top1: '#b890dc', glasses: true, ...o });
  const clouds = (L) => { for (const [x, y, w] of L) { px.ellipse(x, y, w, 2, '#ffffff'); px.ellipse(x - w * 0.3, y - 2, w * 0.45, 2, '#ffffff'); } };
  /** A place part way, f from 0 to 1, along the bends L. */
  const along = (L, f) => { const d = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])), all = d.reduce((a, b) => a + b, 0); let q = Math.max(0, Math.min(0.9999, f)) * all, i = 0; while (q > d[i]) q -= d[i++]; const r = q / d[i]; return [L[i][0] + (L[i + 1][0] - L[i][0]) * r, L[i][1] + (L[i + 1][1] - L[i][1]) * r]; };
  const wire = (L, c, w) => px.outlined(() => { for (let i = 1; i < L.length; i++) px.line(L[i - 1][0], L[i - 1][1], L[i][0], L[i][1], c, w); });
  /** A flash of light on its way, the bright end first. */
  const flash = (L, f, n = 8, len = 1) => { for (let i = n; i >= 0; i--) { const q = f - i * 0.012 * len; if (q < 0 || q > 1) continue; const p = along(L, q); px.ellipse(p[0], p[1], i < 3 ? 1.4 : 0.8, i < 3 ? 1.4 : 0.8, i < 2 ? LI1 : LI); } };
  const phone = (x, y, w, h, lit) => { px.outlined(() => px.rect(x, y, w, h, BLK)); px.rect(x + 1, y + 1, w - 2, h - 2, lit); };
  const ripples = (x, y, d, n, c = SO) => { for (let i = 0; i < n; i++) { const r = 3 + i * 3 + (sec * 4) % 3; for (let a = -0.8; a <= 0.8; a += 0.5 / r) px.set(R(x + d * r * Math.cos(a)), R(y + r * Math.sin(a)), c); } };
  const fish = (x, y, d, c) => { px.outlined(() => { px.ellipse(x, y, 4, 2.2, c); px.poly([[x - d * 3, y], [x - d * 7, y - 3], [x - d * 7, y + 3]], c); }); px.set(R(x + d * 2), R(y) - 1, K); };
  const grab = (x, y, w, h) => { const all = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) all.push(px.get(x + i, y + j)); return all; };
  /** Tile n of the picture all, nine cells by nine, at x and y: a piece of the picture, and under it a piece of the sound. */
  const tile = (all, n, x, y, box) => { const u = (n % 4) * 9, v = Math.floor(n / 4) * 9; if (box) { px.rect(x - 1, y - 1, 11, 11, '#ffffff'); } for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) px.set(x + i, y + j, all[(v + j) * 36 + u + i]); if (box) { px.rect(x, y + 6, 9, 3, '#fff6ea'); for (let i = 0; i < 9; i++) px.set(x + i, y + 6 + [1, 0, 1, 2, 1, 0, 0, 1, 2, 2, 1][(i + n * 3) % 11], '#e2621b'); } };
  /** The box in each home that the phone talks to, and the cable from the one, over the floor of the sea, to the other. */
  const HOMES = [[23, 47], [23, 52], [33, 56], [74, 56], [84, 52], [84, 47]];
  const shores = (g, g1) => { px.outlined(() => px.poly([[-2, 48], [27, 48], [33, 61], [-2, 61]], EARTH)); px.rect(0, 48, 28, 2, g); px.outlined(() => px.poly([[109, 48], [80, 48], [74, 61], [109, 61]], EARTH)); px.rect(80, 48, 27, 2, g1); wire(HOMES, BLK, 1); for (const x of [19, 80]) { px.outlined(() => { px.rect(x, 44, 8, 4, '#f6f8fb'); px.rect(x + 1, 41, 1, 3, BLK); px.rect(x + 6, 41, 1, 3, BLK); }); px.set(x + 2, 45, '#3fae5a'); px.set(x + 4, 45, '#3fae5a'); } };

  if (scene === 0) {
    // she talks into her phone; it goes as flashes of light through a cable on the floor of the sea, and comes up at the other side
    px.rect(0, 17, 107, 44, SKY); clouds([[44, 23, 6], [66, 27, 5]]); const sea = R(33 + 0.5 * Math.sin(sec * 1.6)); px.rect(22, sea, 63, 30, SEA); px.rect(22, sea + 9, 63, 30, SEA2); px.rect(22, sea + 17, 63, 30, SEA3); for (let x = 22; x < 85; x++) if ((x + R(sec * 3)) % 9 < 5) px.set(x, sea, SEA1);
    px.rect(20, 57, 67, 6, SAND); px.rect(26, 57, 55, 1, SAND2); const talk = E(0, 0.08) * (1 - E(0.3, 0.36)); you(12, 31, 0.66, { look: [1, 0.4], mouth: talk > 0.5 && Math.floor(sec * 4) % 2 ? 'oh' : 'smile' }); const got = E(0.62, 0.7); gran(95, 32, 0.66, { look: [-1, 0.4], mouth: got > 0.5 ? 'grin' : 'flat' });
    shores(GRASS, GRASS); phone(26, 28, 6, 10, SKY1); phone(75, 28, 6, 10, got > 0.5 ? '#f2b632' : '#54657a'); px.outlined(() => { px.ellipse(27, 38, 3.2, 2.6, BR); px.ellipse(80, 38, 3.2, 2.6, PA); });
    if (talk > 0) ripples(19, 35, 1, 2); for (let i = 0; i < 5; i++) { const f = ((sec * 0.34 + i / 5) % 1), from = E(0.26, 0.6) * 1.05; if (f < from) flash(HOMES, f, 7, 1); } if (got > 0.5) ripples(78, 33, 1, 2, SO); px.rect(0, 0, 107, 17, '#12345a'); return;
  }
  if (scene === 1) {
    // her face on the phone, and the same face going out of it in little squares, each with its strip of sound
    px.rect(0, 0, 107, 61, '#4a6fa5'); px.rect(8, 7, 36, 45, SKY); px.rect(8, 38, 36, 14, '#a5d9ee'); you(26, 28, 1.02, { mouth: Math.floor(sec * 3) % 2 ? 'oh' : 'smile' }); const all = grab(8, 7, 36, 45); px.rect(0, 0, 107, 61, '#dfe8f4'); px.rect(0, 0, 107, 61, '#8fb2d9'); px.rect(56, 0, 51, 61, '#a9c6e6');
    px.outlined(() => { px.rect(6, 1, 40, 59, BLK); px.rect(5, 2, 42, 57, BLK); }); px.ellipse(26, 4, 1.2, 1.2, '#7f8ea3'); for (let n = 0; n < 20; n++) tile(all, n, 8 + (n % 4) * 9, 7 + Math.floor(n / 4) * 9, false); const cut = E(0.1, 0.24); for (let j = 1; j < 5; j++) if (cut > j / 6) px.rect(8, 6 + j * 9 + 1, 36, 1, '#ffffff'); for (let i = 1; i < 4; i++) if (cut > i / 5) px.rect(7 + i * 9 + 1, 7, 1, 45, '#ffffff');
    for (const x of [22, 25, 28]) px.rect(x, 55, 2, 1, '#7f8ea3'); for (let n = 19; n >= 0; n--) { const from = 0.22 + 0.024 * n, k = E(from, from + 0.16); if (k <= 0) continue; const x0 = 8 + (n % 4) * 9, y0 = 7 + Math.floor(n / 4) * 9, x1 = 62 + (n % 4) * 11, y1 = 4 + Math.floor(n / 4) * 11; tile(all, n, R(x0 + (x1 - x0) * k), R(y0 + (y1 - y0) * k - 4 * Math.sin(k * 3.14)), true); } return;
  }
  if (scene === 2) {
    // from the hub on the shore down to the floor of the sea; and the cable in a hand, peeled back to its glass hairs
    px.rect(0, 0, 46, 61, SKY); clouds([[34, 6, 5]]); px.rect(18, 19, 28, 20, SEA); px.rect(18, 28, 28, 14, SEA2); px.rect(18, 40, 28, 21, SEA3); for (let x = 20; x < 46; x++) if ((x + R(sec * 3)) % 9 < 5) px.set(x, 19, SEA1); px.rect(20, 55, 26, 6, SAND); px.outlined(() => px.poly([[-2, 22], [21, 22], [24, 34], [28, 56], [28, 64], [-2, 64]], EARTH)); px.rect(0, 22, 22, 2, GRASS);
    px.outlined(() => { px.rect(2, 5, 17, 17, '#59637a'); px.rect(0, 3, 21, 3, ST); }); for (let i = 0; i < 6; i++) px.rect(4 + (i % 6) * 2.4, 18, 1, 2, (i + Math.floor(sec * 3)) % 3 ? '#4f9ad8' : LI); fish(36, 34, 1, '#ff9a4a');
    const L = [[14, 23], [14, 28], [24, 34], [29, 54], [47, 54]], IN = [[-2, 34], [5, 34], [5, 23]], IN2 = [[-2, 28], [5, 28], [5, 23]]; wire(L, BLK, 1); wire(IN, BLK, 1); wire(IN2, BLK, 1); const go = E(0.04, 0.4); for (const [Q, o] of [[IN, 0], [IN2, 0.5]]) flash(Q, (sec * 0.6 + o) % 1, 3, 2); for (let i = 0; i < 4; i++) { const f = (sec * 0.3 + i / 4) % 1; if (f < go) flash(L, f, 5, 1.6); } px.rect(46, 0, 1, 61, K);
    const left = grab(0, 0, 47, 61); px.rect(47, 0, 60, 61, '#1f4a72'); px.rect(47, 40, 60, 21, '#193e61'); const s = E(0.34, 0.5), q = E(0.62, 0.8), bx = R(30 * (1 - s)), P = (u, v) => [43 + u - bx, 34 - u * 0.12 + v]; const part = (a, b, w, c) => px.poly([P(a, -w), P(b, -w), P(b, w), P(a, w)], c); if (s > 0) { px.outlined(() => part(-9, 30, 4, BLK)); part(-9, 30, 0.4, '#4a5262'); px.rect(R(P(0, 0)[0]), R(P(0, 0)[1]) - 3, 30, 1, '#59637a'); px.outlined(() => part(30, 35, 3, ST)); for (const u of [31, 33]) { const p = P(u, -3); px.rect(R(p[0]), R(p[1]), 1, 6, ST2); } px.outlined(() => part(35, 39, 2, CU));
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.36, p = P(40, 0), len = 21 * Math.max(0.2, q); for (let u = 0; u < len; u++) px.set(R(p[0] + u), R(p[1] + (i - 2.5) * 0.5 + a * u), GL); if (q > 0.5) { const f = (sec * 0.7 + i * 0.37) % 1, u = len * f; for (let w = 0; w < 4; w++) if (u + w < len) px.set(R(p[0] + u + w), R(p[1] + (i - 2.5) * 0.5 + a * (u + w)), LI); } }
      px.outlined(() => { px.poly([P(6, 26), P(26, 26), P(27, 60), P(5, 60)], '#3f9482'); px.poly([P(4, 6), P(27, 6), P(26, 24), P(7, 24)], SK); }); for (let i = 0; i < 4; i++) { const a = 4 + i * 6; px.outlined(() => { px.poly([P(a, -6), P(a + 1, -7), P(a + 4, -7), P(a + 5, -6), P(a + 5, 8), P(a, 8)], SK); }); } px.poly([P(5, 9), P(27, 9), P(26, 14), P(7, 14)], SK); const a = P(5, 27); px.rect(R(a[0]), R(a[1]), 21, 2, '#6fc0ae'); px.line(...P(10, 13).map(R), ...P(22, 13).map(R), SK2); }
    left.forEach((c, n) => px.set(n % 47, Math.floor(n / 47), c)); if (q > 0.8) px.label('glass hairs', 80, 8); px.label('hub', 11, 12); return;
  }
  if (scene === 3) {
    // hairs of glass side by side like the lanes of a track, and lights with legs running along them, a packet each
    px.rect(0, 0, 107, 61, '#0f2238'); const C = ['#ff8a5c', '#7fe0a0', '#ff9ad2']; for (let i = 0; i < 3; i++) { const y = 1 + i * 20; px.outlined(() => px.rect(-2, y, 111, 18, '#24507a')); px.rect(0, y + 1, 107, 2, '#a9dcf6'); px.rect(0, y + 16, 107, 2, '#3f78a8');
      for (let n = 0; n < 2; n++) { const x = R(-14 + 140 * ((sec * (0.4 + 0.05 * i) + [0.62, 0.3, 0.8][i] + n * 0.5) % 1)), a = sec * 11 + i * 2 + n, f = y + 16, hop = Math.abs(Math.sin(a)) * 1.2, h = f - 9 - hop; for (const [w, c] of [[34, '#4a6f78'], [24, '#8f9a5a'], [13, '#e0c24a']]) px.rect(x - w, R(h) - 2, w, 5, c); for (let q = 0; q < 8; q++) { const g = q * 0.785 + sec; px.set(R(x + 1 + 7.4 * Math.cos(g)), R(h + 6.6 * Math.sin(g)), LI); }
        px.outlined(() => { for (const q of [a, a + 3.14]) { px.line(x, R(h + 4), R(x + 2.4 * Math.sin(q)), f - 3, '#aab5c2', 1); px.rect(R(x + 3 * Math.sin(q)), R(f - 2 - Math.max(0, 1.4 * Math.cos(q))), 3, 1, '#e8edf2'); } }); px.outlined(() => px.rect(x - 11, R(h - 1), 7, 7, C[i])); px.rect(x - 8, R(h - 1), 1, 7, '#ffffff'); px.outlined(() => { px.ellipse(x + 1, h - 0.5, 5, 4.6, LI); px.rect(x - 1, R(h + 3), 5, 2, '#aab5c2'); }); px.ellipse(x, h - 1.4, 2.6, 2.2, LI1); for (const e of [1, 4]) px.rect(x + e, R(h - 2), 1, 2, K); px.rect(x + 2, R(h + 1), 2, 1, K); } } return;
  }
  if (scene === 4) {
    // radio under water has gone in no distance at all; so a ship goes over, letting the cable down behind it
    px.rect(0, 0, 107, 61, SKY); clouds([[18, 6, 7], [40, 12, 5]]); const lie = E(0.4, 0.9), sx = -58 + 106 * lie, bob = Math.sin(sec * 1.5) * 0.6; px.rect(0, 22, 107, 12, SEA); px.rect(0, 32, 107, 12, SEA2); px.rect(0, 42, 107, 19, SEA3); px.rect(0, 53, 107, 8, SAND); px.rect(0, 53, 107, 1, SAND2);
    if (lie > 0) { const x = sx + 2, L = [[-4, 52], [Math.max(-4, x - 26), 52]]; for (let i = 0; i <= 8; i++) { const f = i / 8; L.push([Math.max(-4, x - 26 + 26 * f), 52 - 35 * f ** 2.2 + bob * f]); } wire(L, BLK, 2); px.outlined(() => { px.poly([[sx, 16 + bob], [sx + 56, 14 + bob], [sx + 50, 28 + bob], [sx + 5, 28 + bob]], '#27507f'); }); px.poly([[sx + 3, 23 + bob], [sx + 52, 23 + bob], [sx + 50, 28 + bob], [sx + 5, 28 + bob]], '#d8534a'); px.rect(R(sx + 1), R(17 + bob), 52, 1, '#6f9ccc');
      px.outlined(() => { px.rect(sx + 34, 6 + bob, 14, 10, '#f6f8fb'); px.rect(sx + 38, 1 + bob, 9, 6, '#f6f8fb'); }); px.rect(R(sx + 39), R(3 + bob), 7, 2, '#3f6fa5'); for (const u of [36, 40, 44]) px.rect(R(sx + u), R(10 + bob), 2, 2, '#3f6fa5'); px.outlined(() => px.ellipse(sx + 21, 11 + bob, 9, 6, ST)); for (const u of [-6, -3, 0, 3, 6]) px.rect(R(sx + 21 + u), R(7 + bob), 1, 9, BLK); px.outlined(() => px.ellipse(sx + 2, 15 + bob, 4, 4, LI)); px.ellipse(sx + 2, 15 + bob, 1.4, 1.4, K); }
    px.rect(0, 28, 107, 6, SEA); for (let x = 0; x < 107; x++) if ((x + R(sec * 3)) % 11 < 6) px.set(x, 28, SEA1); if (lie > 0) { const x = sx + 2; const L = []; for (let i = 0; i <= 8; i++) { const f = i / 8; L.push([Math.max(-4, x - 26 + 26 * f), 52 - 35 * f ** 2.2 + bob * f]); } wire(L, BLK, 2); } { const n = Math.max(0, 4 - Math.floor(E(0.04, 0.34) * 5)), y = 18 + 21 * E(0.02, 0.36); px.outlined(() => { px.rect(81, y - 9, 17, 27, '#2b303b'); }); px.rect(82, R(y - 7), 15, 22, n ? '#e8f4fb' : '#ffe1da'); px.rect(87, R(y + 16), 5, 1, '#59637a'); for (let i = 0; i < 4; i++) px.rect(83 + i * 3 + (i > 1 ? 1 : 0), R(y + 4 - i * 3), 3, 4 + i * 3, i < n ? '#3fae5a' : '#c9d3dc'); if (!n) for (let i = -4; i <= 4; i++) { px.rect(89 + i, R(y + 3) + i, 2, 2, '#d8433e'); px.rect(89 + i, R(y + 3) - i, 2, 2, '#d8433e'); } for (let i = 0; i < 3; i++) { const f = (sec * 0.5 + i / 3) % 1; if (y - 12 - 16 * f > 24) px.outlined(() => px.ellipse(101 + Math.sin(f * 9 + i), y - 6 - 16 * f, 0.6, 0.6, '#d3f0fb'), '#8ccbe8'); } fish(64 + 3 * Math.sin(sec * 0.8), 37, 1, '#ff9a4a'); } if (t > 0.34) px.label('no signal', 62, 47); return;
  }
  if (scene === 5) {
    // the squares come in by the wire all muddled, and change places on the far screen until she is there
    px.rect(8, 7, 36, 45, SKY); px.rect(8, 38, 36, 14, '#a5d9ee'); you(26, 28, 1.02, { mouth: t > 0.85 && Math.floor(sec * 3) % 2 ? 'oh' : 'smile' }); const all = grab(8, 7, 36, 45); px.rect(0, 0, 107, 61, '#cfe6d6'); px.rect(0, 0, 107, 3, '#e6f4ea'); gran(25, 29, 1.1, { look: [1, 0.1], mouth: t > 0.8 ? 'grin' : 'smile' }); px.rect(52, 55, 55, 6, '#b98a5a'); px.rect(52, 55, 55, 1, '#dcb184');
    px.outlined(() => px.rect(58, 0, 42, 52, BLK)); px.rect(61, 3, 36, 46, '#3a4657'); px.outlined(() => px.poly([[56, 52], [102, 52], [105, 57], [53, 57]], ST)); px.rect(56, 52, 46, 1, ST1); const W = [[109, 47], [104, 47], [104, 55], [101, 55]]; wire(W, BLK, 1); if (t < 0.4) for (const o of [0, 0.33, 0.66]) flash(W, (sec * 1.2 + o) % 1, 2, 3);
    for (const landed of [true, false]) for (let n = 0; n < 20; n++) { const m = (n * 7 + 3) % 20, come = E(0.02 + 0.012 * m, 0.08 + 0.012 * m), from = 0.36 + 0.02 * ((n * 11) % 20), k = E(from, from + 0.12), x0 = 61 + (m % 4) * 9, y0 = 3 + Math.floor(m / 4) * 9, x1 = 61 + (n % 4) * 9, y1 = 3 + Math.floor(n / 4) * 9; if (come < 0.9 || (k > 0.99) !== landed) continue; tile(all, n, R(x0 + (x1 - x0) * k), R(y0 + (y1 - y0) * k), k <= 0.99); }
    if (t > 0.86) ripples(57, 30, -1, 2); return;
  }
  // one shore in the day and the other at night, and the light going to and fro under the sea between them
  px.rect(0, 0, 54, 61, SKY); px.rect(54, 0, 53, 61, '#26356b'); for (const [x, y] of [[62, 5], [68, 14], [58, 20], [74, 7]]) px.set(x, y, '#ffffff'); clouds([[33, 8, 5]]); px.outlined(() => px.ellipse(45, 13, 4, 4, '#ffd23e')); px.outlined(() => px.ellipse(66, 12, 3.6, 3.6, '#f4efd2')); px.ellipse(67.6, 11, 3, 3, '#26356b');
  px.rect(0, 32, 107, 9, SEA); px.rect(54, 32, 53, 9, '#2f6f9f'); px.rect(0, 41, 107, 9, SEA2); px.rect(0, 49, 107, 12, SEA3); for (let x = 0; x < 107; x++) if ((x + R(sec * 3)) % 9 < 5) px.set(x, 32, SEA1); px.rect(20, 57, 67, 4, SAND); { const x = 53 + 9 * Math.sin(sec * 0.5), y = 29 + 0.6 * Math.sin(sec * 1.6); px.outlined(() => { px.poly([[x - 8, y + 1], [x + 8, y + 1], [x + 6, y + 5], [x - 6, y + 5]], '#d8534a'); px.poly([[x, y - 8], [x + 7, y - 1], [x, y - 1]], '#ffffff'); }); px.rect(R(x), R(y - 8), 1, 9, K); } fish(50 - 7 * Math.sin(sec * 0.5), 45, Math.cos(sec * 0.5) > 0 ? -1 : 1, '#ff9a4a');
  const turn = Math.floor(sec / 1.3) % 2, f = (sec / 1.3) % 1; you(12, 25, 0.76, { look: [1, 0.5], mouth: turn ? 'grin' : Math.floor(sec * 5) % 2 ? 'oh' : 'smile' }); gran(95, 26, 0.76, { look: [-1, 0.5], mouth: turn ? (Math.floor(sec * 5) % 2 ? 'oh' : 'smile') : 'grin' }); px.rect(20, 41, 14, 7, SEA2); px.rect(72, 41, 14, 7, SEA2); shores(GRASS, '#3f7f5a');
  phone(27, 24, 7, 13, '#b890dc'); phone(73, 24, 7, 13, '#f2b632'); for (const [x, s, h] of [[30.5, PA, '#c3c9d3'], [76.5, BR, '#2f1d1a']]) { px.ellipse(x, 30, 2, 2.6, s); px.rect(R(x - 2), 27, 5, 2, h); px.set(R(x - 1), 30, K); px.set(R(x + 1), 30, K); } px.outlined(() => { px.ellipse(28, 38, 3.4, 2.8, BR); px.ellipse(79, 38, 3.4, 2.8, PA); }); flash(HOMES, turn ? 1.1 * (1 - f) : 1.1 * f, 9, turn ? -1.4 : 1.4);
}
