// "Why do old books smell so good?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do old books smell so good?', title = 'OLD BOOKS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Old books smell sweet because their paper is slowly breaking down. That breakdown lets off warm, vanilla-like scents.',
  'Much of the paper in old books was made from wood pulp, full of lignin. In new paper, that lignin stays locked tight inside.',
  'Over years, air, light and warmth loosen the paper fibres. The lignin falls apart into smaller, scented pieces.',
  'Among them are vanillin, like real vanilla, and sweet-smelling furfural from the sugars in paper. They drift up from the page.',
  'Ink, glue and old leather covers add their own notes too. Together they make that dusty, cosy smell people love.',
  'New books have far less time to break down, so they smell mostly of ink and fresh paper. Age does the mixing.',
  'So that lovely smell means the book is gently falling to pieces. Enjoy it, but handle old pages very gently.'
];
export const seconds = [7.6, 8.3, 7.8, 7.1, 7.4, 6.7, 6.8];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI, C = Math.cos, S = Math.sin;
  /** Points turned by a, made k times as big and put at x, y. */
  const at = (x, y, k, a, L) => L.map(([u, v]) => [x + k * (u * C(a) - v * S(a)), y + k * (u * S(a) + v * C(a))]);
  /** The points of an oval, to turn as anything else. */
  const oval = (u, v, a, b, n = 22) => Array.from({ length: n }, (_, i) => [u + a * C((i * 2 * PI) / n), v + b * S((i * 2 * PI) / n)]);
  const rnd = (i) => { const h = S(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  /** A round glass that makes what is under it big: shows() draws it, and only the round of it is kept. */
  function lens(x, y, r, shows, a = 0.85) { const old = []; px.outlined(() => px.line(R(x + (r + 2) * C(a)), R(y + (r + 2) * S(a)), R(x + (r + 13) * C(a)), R(y + (r + 13) * S(a)), WOOD, 3)); px.outlined(() => px.ellipse(x, y, r + 2, r + 2, STEEL)); for (let v = 0; v < 61; v++) for (let u = 0; u < 107; u++) if ((u - x) ** 2 + (v - y) ** 2 > r * r) old.push([u, v, px.get(u, v)]); shows(); for (const [u, v, c] of old) if (c) px.set(u, v, c); }
  /** A hand closed round something, its fingers to us: x, y its middle, a the way its arm goes, sl the sleeve. */
  function fist(x, y, k, a, sk, sk2, sl) { px.outlined(() => { px.poly(at(x, y, k, a, [[5, -3], [26, -4.4], [52, -5], [52, 5], [26, 4.4], [5, 3]]), sl); px.poly(at(x, y, k, a, [[-4, -4], [4, -4.4], [7, -3], [7, 3], [4, 4.4], [-4, 4]]), sk); }); for (const v of [-2, 0, 2]) { const [p, q] = at(x, y, k, a, [[-4, v], [0.6, v]]); px.line(R(p[0]), R(p[1]), R(q[0]), R(q[1]), sk2); } }
  /** A face from the front: o has sk, sk2, hair, hair1, top; long hair; look, how far the eyes go to the side; shut, from 0 to 1; mouth smile, open or flat; glad cheeks. */
  /** A head from the side, looking the way d goes (1 right, -1 left), tipped by a: o as for a face. */
  function side(x, y, k, d, a, o) { const P = (L) => at(x, y, k, a, L.map(([u, v]) => [d * u, v])), li = (p, q, c, w = 1) => { const [m, n] = P([p, q]); px.line(R(m[0]), R(m[1]), R(n[0]), R(n[1]), c, w); }; if (o.long) px.outlined(() => px.poly(P([[-6, -14], [-15, -6], [-18, 8], [-18, 24], [-3, 24], [0, 0]]), o.hair)); px.outlined(() => px.poly(P([[-9, 8], [5, 12], [5, 22], [16, 27], [20, 50], [-26, 50], [-22, 28], [-10, 22]]), o.top)); px.outlined(() => px.poly(P([[-5, -15], [5, -15], [11, -11], [13, -6], [12.6, -3], [14, 0], [18.4, 4], [17, 6], [13.6, 6.4], [15, 8.6], [13.4, 10], [14, 12], [11.4, 16], [5, 16.6], [4, 23], [-9, 23], [-10, 10], [-14, 0], [-12, -10]]), o.sk)); px.outlined(() => px.poly(P([[12.4, -9], [8, -17], [-3, -20], [-13, -15], [-17, -4], [-15, 8], [-9, 11], [-7, 3], [-2, -1], [0, -8], [7, -8]]), o.hair)); px.poly(P([[-9, -15], [2, -17.6], [4, -15.6], [-7, -13]]), o.hair1); px.outlined(() => px.poly(P(oval(-4, 3, 2.6, 3.6, 10)), o.sk), o.sk2); if ((o.shut ?? 0) > 0.6) { li([6, 0.4], [8.4, 1.6], K); li([8.4, 1.6], [11.2, 0.6], K); } else { px.outlined(() => px.poly(P([[6.4, 0.4], [9, -2.2], [11.4, -1.4], [11.2, 1.4], [8, 2]]), '#ffffff'), o.sk2); px.poly(P(oval(10.2, 0, 1.3, 1.9, 10)), K); } li([6, -5.4], [12, -4.8], o.hair); if (o.mouth === 'open') { px.poly(P([[16, 7], [8, 7.4], [8.8, 13], [14.8, 12.4]]), '#6e1f2c'); px.poly(P([[14.8, 7.6], [10.4, 7.8], [10.4, 9], [14.6, 8.8]]), '#ffffff'); li([15.4, 6.6], [8.6, 7], '#c4606a'); li([14.6, 13], [9.4, 13.2], '#c4606a'); } else if (o.mouth === 'smile') { li([14, 9.4], [9.6, 9.6], K); li([9.6, 9.6], [8, 8], K); } else li([14, 9.4], [9.6, 9.8], K); if (o.glad) px.poly(P(oval(6, 6.4, 2.6, 1.7, 10)), '#e8806a'); }
  /** A smell: a thin line that sways as it goes, h high from x, y, leaning by lean as it rises. */
  function scent(x, y, h, c, ph = 0, lean = 0, wide = 1) { for (let v = 0; v < h; v++) if ((v + R(sec * 9) + ph * 5) % 9 < 6) px.rect(R(x + lean * (v / h) + 1.8 * S(v * 0.32 - sec * 2.2 + ph)), R(y - v), wide, 1, c); }
  /** A smell as a ribbon: from x0, y0 to x1, y1, bowed upward by bend, f of its way along; it sways as it goes. */
  function ribbon(x0, y0, x1, y1, bend, c, f, ph = 0, wide = 2) { for (let q = 0; q < f; q += 0.01) { const w = Math.min(1, q * 2, (1 - q) * 3 + 0.2); px.rect(R(x0 + (x1 - x0) * q), R(y0 + (y1 - y0) * q - bend * S(PI * q) + 2 * w * S(q * 14 + ph - sec * 2.4)), wide, wide, c); } }
  /** A small round speck, its middle on a cell so that it stays round. */
  function speck(x, y, c) { const u = R(x), v = R(y); px.rect(u, v, 2, 2, c); }
  /** A number in cells, each figure 3 by 5, its left top corner at x, y. */
  /** Sound going out from x, y the way a goes: n curved lines, the first r away. */
  /** A thin line from a word to the thing it names. */
  function point(x0, y0, x1, y1) { px.outlined(() => px.line(x0, y0, x1, y1, '#fffdf2')); }
  /** Draws something and keeps only the part of it where keeps(u, v) is true. */
  const WALL = '#4b5a78', WALL1 = '#5b6b8c', WOOD = '#a86b3c', WOOD1 = '#cf9258', WOOD2 = '#7a4a28', NEW = '#fdfaf0', NEW1 = '#d9dbe0', NEW2 = '#c2c6cf', OLD = '#e6c78c', OLD1 = '#c99e5c', OLD2 = '#a87a3e', LEA = '#7a4f33', LEA1 = '#a4734c', INKC = '#3b4a8c', GOLD = '#ffd35c', AMB = '#f0a03c', AMB1 = '#ffd08a', RUST = '#ff8f6b', SKY = '#cfe6f2', SUN = '#ffc93e', STEEL = '#aab5c2', BLUE = '#8fb8ff', CREAM = '#fff1c4';
  const GIRL = { sk: '#b9794c', sk2: '#8f5733', hair: '#2b2230', hair1: '#4a3d52', top: '#3f9482', long: true };

  /** An open book lying before us: p its paper, p1 and p2 the shade and the edges, cv its cover, ragged how worn its edges are. */
  function book(x, y, k, p, p1, p2, cv, cv1, ink, ragged = 0) { const P = (L) => at(x, y, k, 0, L); px.outlined(() => px.poly(P([[-34, 4], [-3, 8], [3, 8], [34, 4], [31, -20], [2, -15], [-2, -15], [-31, -20]]), cv)); px.poly(P([[-33, 3], [-3, 7], [-3, 6], [-33, 2]]), cv1); px.poly(P([[33, 3], [3, 7], [3, 6], [33, 2]]), cv1);
    for (const e of [-1, 1]) { const M = (L) => P(L.map(([u, v]) => [e * u, v])); px.outlined(() => px.poly(M([[0, 5], [16, 1.4], [31, 2], [29, -19], [15, -21], [0, -16]]), p), p2); px.poly(M([[0, 5], [16, 1.4], [31, 2], [31, 0.4], [16, -0.4], [0, 3]]), p1); px.poly(M([[0, 3], [5, 1.4], [4, -17], [0, -16]]), p1); for (let i = 0; i < 6; i++) { const [a, b] = M([[7, -16.6 + i * 3], [25 - (i * 7) % 9, -17.6 + i * 3]]); px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), ink); } if (ragged > 0) for (let i = 0; i < 7; i++) { const v = -15 + i * 2.7, d = ragged * (1 + 2.4 * rnd(i + (e > 0 ? 7 : 0))), u = 31 - (v + 19) * -0.095 - 1.6; px.poly(M([[u + 0.8, v - 1], [u + 0.8, v + 1], [u - d, v]]), cv); } } }
  /** A wall of shelves at dusk, very quiet. */
  function room(y) { px.rect(0, 0, 107, 61, WALL); for (const v of [4, 23, 42]) { for (let i = 0; i < 22; i++) if ((i * 7 + v) % 5) px.rect(i * 5, v + (i * 3 + v) % 4, 4, 15, WALL1); px.rect(0, v + 15, 107, 1, WALL1); } px.rect(0, y, 107, 61 - y, WOOD); px.rect(0, y, 107, 1, WOOD1); }
  /** Crumbs of paper coming away and falling from x to x + w, y down to y + h. */
  function crumbs(x, w, y, h, n, c) { for (let i = 0; i < n; i++) { const q = (i * 0.618 + sec * 0.22) % 1; px.rect(R(x + w * rnd(i + 3) + 1.6 * S(q * 7 + i)), R(y + h * q), i % 3 ? 2 : 1, i % 2 ? 1 : 2, c); } }

  /** What a page is made of, very close, in the round at x, y: pale fibres, and the amber lignin that fills the gaps between them. f is how far the years have gone. */
  const WEAVE = [[-26, -14, 26, -20], [-26, -4, 26, -9], [-26, 8, 26, 1], [-26, 19, 26, 14], [-17, -26, -12, 26], [-4, -26, 1, 26], [11, -26, 8, 26], [22, -26, 19, 26]];
  function weave(x, y, f, paper, edge) { px.rect(x - 24, y - 24, 49, 49, f < 0.35 ? AMB : '#8a5a2e'); for (const [i, L] of WEAVE.entries()) { const e = f * 2.4 * (i % 2 ? 1 : -1); px.outlined(() => { px.line(R(x + L[0]), R(y + L[1] + e), R(x + (L[0] + L[2]) / 2), R(y + (L[1] + L[3]) / 2 + 2 * S(i * 2)), paper, 5); px.line(R(x + (L[0] + L[2]) / 2), R(y + (L[1] + L[3]) / 2 + 2 * S(i * 2)), R(x + L[2]), R(y + L[3] - e), paper, 5); }, edge); } if (f < 0.35) for (const [i, [u, v]] of [[-15, -14], [-8, -11], [4, -13], [15, -15], [-20, 2], [-8, 1], [4, -1], [15, -3], [-19, 13], [-8, 13], [5, 10], [15, 8]].entries()) px.rect(x + u, y + v + (i % 2), 2, 1, AMB1); }

  if (scene === 0) {
    // nose down to an old book: its page edges crumble, and a sweet smell goes up into the nose
    room(54); book(33, 53, 0.9, OLD, OLD1, OLD2, LEA, LEA1, '#8a6a44', 0.5 + 0.8 * E(0.1, 0.7)); side(88, 37 + E(0.05, 0.3), 0.98, -1, -0.14 * E(0.05, 0.3), { ...GIRL, shut: t > 0.3 ? 1 : 0, mouth: 'smile', glad: t > 0.4 }); crumbs(3, 7, 44, 15, 4, OLD); crumbs(57, 6, 46, 12, 3, OLD); const g = E(0.08, 0.5); ribbon(16, 34, 69, 40, 11, AMB, g, 0); ribbon(32, 36, 69, 41, 8, GOLD, g, 2); ribbon(47, 38, 69, 42, 4, RUST, g, 4); px.rect(0, 0, 107, 17, '#5e2f28'); return;
  }
  if (scene === 1) {
    // a log unrolls into a clean white sheet; in the round glass its fibres, with the amber lignin tight between them
    px.rect(0, 0, 107, 61, SKY); px.rect(0, 45, 107, 16, '#7fbf6a'); px.rect(0, 45, 107, 1, '#a3d68c'); const f = E(0.04, 0.42), n = 64 * f; if (n > 2) { px.outlined(() => px.poly([[14, 43], [14 + n, 43], [22 + n, 57], [22, 57]], NEW), NEW2); px.outlined(() => { px.poly([[11 + n, 42], [15 + n, 42], [23 + n, 56], [19 + n, 56]], '#ffffff'); px.ellipse(21 + n, 56, 2.6, 2.6, '#ffffff'); px.ellipse(13 + n, 42.4, 2.2, 2, '#ffffff'); }, NEW2); px.set(R(21 + n), 56, NEW2); }
    px.outlined(() => { px.poly([[-4, 12], [18, 12], [18, 48], [-4, 48]], WOOD2); px.ellipse(18, 30, 13, 18, WOOD2); }); for (let i = 0; i < 5; i++) px.line(-2, 16 + i * 7, 8, 15 + i * 7, '#5e3820'); px.ellipse(19, 30, 11, 16, '#edc891'); for (const r of [0.8, 0.58, 0.36, 0.14]) { px.ellipse(19, 30, 11 * r, 16 * r, '#b9813f'); px.ellipse(19, 30, 11 * r - 1, 16 * r - 1, '#edc891'); }
    const s = E(0.36, 0.5); if (s > 0) lens(76, 25, 5 + 17 * s, () => weave(76, 25, 0, '#ffffff', NEW2)); if (t > 0.5) { point(44, 23, 64, 23); px.label('lignin', 42, 17); const c = E(0.56, 0.66), y = 27 - 8 * (1 - c); if (c > 0.05) { px.outlined(() => { for (let q = PI; q <= 2 * PI; q += 0.08) px.rect(R(80 + 4 * C(q)), R(y - 5 + 5 * S(q)) - (c < 0.95 ? 2 : 0), 2, 2, STEEL); px.rect(76, R(y - 5), 2, 5, STEEL); px.rect(84, R(y - 5) - (c < 0.95 ? 2 : 0), 2, 5, STEEL); }); px.outlined(() => px.rect(73, R(y - 1), 16, 13, GOLD)); px.rect(74, R(y), 14, 1, CREAM); px.rect(80, R(y + 3), 2, 5, '#1a1a24'); px.rect(79, R(y + 3), 4, 2, '#1a1a24'); } } return;
  }
  if (scene === 2) {
    // years go by: day after day the sun goes over the book, its white pages turn brown, and in the round glass the fibres part and the amber breaks into small sweet pieces
    const f = E(0.04, 0.8), mix = (L) => L[Math.min(L.length - 1, Math.floor(f * L.length))], P0 = mix([NEW, '#f8efd6', '#f2e0b6', OLD]), P1 = mix([NEW1, '#e0d4b4', '#d0b27e', OLD1]), P2 = mix([NEW2, '#cdc2a4', '#c4a978', OLD2]); px.rect(0, 0, 107, 61, SKY); px.rect(0, 53, 107, 8, WOOD); px.rect(0, 53, 107, 1, WOOD1); const day = (sec * 0.4) % 1, sx = 9 + 40 * day, sy = 21 - 10 * S(PI * day); for (let i = 0; i < 10; i++) { const a = (i * PI) / 5 + sec * 0.1; px.line(R(sx + 8 * C(a)), R(sy + 8 * S(a)), R(sx + 11 * C(a)), R(sy + 11 * S(a)), SUN); } px.outlined(() => px.ellipse(sx, sy, 6, 6, SUN)); px.ellipse(sx - 2, sy - 2, 2, 2, '#ffe89a');
    book(29, 51, 0.8, P0, P1, P2, LEA, LEA1, mix([INKC, '#4c5488', '#6a5f6a', '#8a6a44']), 1.1 * f); lens(80, 29, 21, () => weave(80, 29, f, P0, P2)); const br = E(0.32, 0.5); if (br > 0) for (let i = 0; i < 18; i++) { const [u, v] = [[-14, -13], [4, -13], [-8, 1], [15, -4], [-19, 13], [5, 10]][i % 6], a = i * 2.1, up = E(0.44, 0.6) * 46 * ((i * 0.618 + sec * 0.12) % 1); speck(80 + u + 4.4 * br * C(a) + 1.4 * S(sec * 1.6 + i), 29 + v + 3.6 * br * S(a) - up, i % 3 ? '#e08a1c' : '#b5601c'); } return;
  }
  if (scene === 3) {
    // nose to the page: the sweet smell goes up, and what it brings to mind is a vanilla ice
    room(58); book(34, 56, 0.96, OLD, OLD1, OLD2, LEA, LEA1, '#8a6a44', 1.2); const f = E(0.04, 0.4), g = E(0.3, 0.46); side(101, 20, 1.5, -1, -0.1, { ...GIRL, shut: t > 0.24 ? 1 : 0, mouth: 'smile', glad: t > 0.3 }); ribbon(16, 38, 73, 27, 5, GOLD, f, 0); ribbon(44, 40, 73, 28, 2, AMB, f, 2);
    if (g > 0) { const x = 26, y = 11; px.outlined(() => { px.ellipse(74, 3, 1.4, 1.4, '#9fc0f0'); px.ellipse(66, 6, 2, 2, '#9fc0f0'); px.ellipse(33, 14, 27 * g, 15 * g, '#9fc0f0'); }); if (g > 0.95) { px.outlined(() => px.poly([[x - 6, y + 4], [x + 6, y + 4], [x, y + 16]], '#d9964a')); px.line(x - 3, y + 5, x + 1, y + 12, '#a8682a'); px.line(x + 3, y + 5, x - 1, y + 12, '#a8682a'); px.outlined(() => { px.ellipse(x, y - 1, 7.4, 6.6, CREAM); for (const u of [-6, -2, 2, 6]) px.ellipse(x + u, y + 4, 2.2, 1.8, CREAM); }); px.ellipse(x - 3, y - 4, 2, 1.4, '#ffffff'); for (const [u, v] of [[1, -4], [4, 0], [-2, 1], [2, 2]]) px.set(x + u, y + v, '#6b4a2c'); } } if (t > 0.5) px.label('vanilla', 45, 15); return;
  }
  if (scene === 4) {
    // ink from its lines, glue from its back and leather from its cover: three smells wind together into one, and go up a nose
    room(56); side(94, 22, 0.86, -1, -0.12, { ...GIRL, shut: t > 0.5 ? 1 : 0, mouth: 'smile', glad: t > 0.5 }); px.outlined(() => { px.poly([[1, 56], [1, 24], [26, 20], [30, 22], [30, 58], [26, 59]], LEA); px.poly([[65, 56], [65, 24], [40, 20], [36, 22], [36, 58], [40, 59]], LEA); px.poly([[25, 58], [25, 16], [41, 16], [41, 58]], LEA1); }); for (const x of [3, 63]) px.rect(x, 27, 1, 26, LEA1); px.outlined(() => { px.poly([[9, 53], [9, 23], [23, 19], [33, 23], [33, 57], [23, 55]], OLD); px.poly([[57, 53], [57, 23], [43, 19], [33, 23], [33, 57], [43, 55]], OLD); }, OLD2);
    for (let i = 0; i < 8; i++) for (const e of [-1, 1]) px.line(33 + e * 5, 27 + i * 3.4, 33 + e * (20 - (i * 5) % 7), 25 + i * 3.4, INKC); px.outlined(() => { px.rect(28, 17, 11, 3, AMB); px.rect(32, 19, 3, 5, AMB); }, '#a8682a'); px.rect(29, 17, 9, 1, AMB1);
    ribbon(48, 33, 75, 25, 8, BLUE, E(0.04, 0.26), 1); ribbon(35, 15, 75, 25, 7, GOLD, E(0.18, 0.42), 3); ribbon(62, 44, 75, 26, 2, RUST, E(0.32, 0.54), 5); if (t > 0.1) px.label('ink', 60, 16); if (t > 0.22) px.label('glue', 33, 10); if (t > 0.4) px.label('leather', 50, 55); return;
  }
  if (scene === 5) {
    // the same book twice: one stays new, with a little smell of ink; the other ages before us, and its smells come
    px.rect(0, 0, 53, 61, SKY); px.rect(54, 0, 53, 61, WALL); px.rect(0, 53, 107, 8, WOOD); px.rect(0, 53, 107, 1, WOOD1); const f = E(0.3, 0.75), mix = (L) => L[Math.min(L.length - 1, Math.floor(f * L.length))]; book(26, 50, 0.72, NEW, NEW1, NEW2, '#3f74b8', '#79a8e0', INKC, 0); book(80, 50, 0.72, mix([NEW, '#f8efd6', '#f2e0b6', OLD]), mix([NEW1, '#e0d4b4', '#d0b27e', OLD1]), mix([NEW2, '#cdc2a4', '#c4a978', OLD2]), mix(['#3f74b8', '#4872a8', '#527098', '#5c7088']), mix(['#79a8e0', '#7c9cc8', '#8296b4', '#8894a4']), mix([INKC, '#4c5488', '#6a5f6a', '#8a6a44']), 1.2 * f);
    scent(18, 34, 15, INKC, 0, 0, 2); scent(33, 34, 15, INKC, 2, 0, 2); if (f > 0) { for (let i = 0; i < 6; i++) scent(62 + i * 7, 34, 21 * f - (i % 2) * 4, [GOLD, BLUE, RUST][i % 3], i * 1.3, 0, 2); crumbs(58, 46, 46, 12, 7, OLD); } px.rect(53, 0, 1, 61, K); px.label('new', 26, 8); if (f > 0.6) px.label('old', 80, 8); return;
  }
  // an old book in our own two hands: one page is let down slowly, and little pieces still come away from it
  room(57); book(53, 49, 1.42, OLD, OLD1, OLD2, LEA, LEA1, '#8a6a44', 1.3); const q = E(0.08, 0.8), a = 1 - 1.55 * q, X = 53 + 37 * S(a), Y = 27 - 13 * C(a); px.outlined(() => px.poly([[53, 55], [53, 27], [X, Y], [X + 2 * S(a), Y + 25]], '#f0d8a0'), OLD2); for (let i = 0; i < 6; i++) { const m = 0.24, n = 0.82 - (i % 3) * 0.1, v = 6 + i * 3; px.line(R(53 + (X - 53) * m), R(27 + (Y - 27) * m + v), R(53 + (X - 53) * n), R(27 + (Y - 27) * n + v), '#8a6a44'); }
  for (const x of [18, 32, 74, 90]) scent(x, 19, 18, x % 4 ? GOLD : AMB1, x, 0, 2); crumbs(14, 80, 34, 26, 11, CREAM); fist(9, 47, 1.4, 1.9, GIRL.sk, GIRL.sk2, GIRL.top); fist(X + 4, Y + 17, 1.2, 0.8, GIRL.sk, GIRL.sk2, GIRL.top); px.outlined(() => px.poly(at(X - 1, Y + 15, 1.2, 0.35, [[-6, -1.6], [2, -2.4], [3, 2], [-5, 1.6]]), GIRL.sk), GIRL.sk2); if (t > 0.4) px.label('gently', 53, 8);
}
