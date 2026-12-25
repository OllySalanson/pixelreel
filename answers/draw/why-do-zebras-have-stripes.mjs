// "Why do zebras have stripes?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do zebras have stripes?', title = 'ZEBRA STRIPES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Zebras have stripes mainly to keep biting flies off. The pattern makes it hard for them to land properly.',
  'Biting flies are a real trouble in warm grasslands. They bite for blood, and can spread sickness between animals.',
  'Flies look for a big, dark, solid shape to land on. Bold stripes chop that shape up, so landing gets muddled.',
  'Scientists dressed horses in coats. Far fewer flies landed on the striped coats than on the plain dark ones.',
  'When a herd runs, all those stripes may blur together. That might make it harder for a hunter to pick out one zebra.',
  'Nobody has shown yet that blurring really saves zebras. Keeping flies off is still the job we have the best proof for.',
  'Stripes are also boldest where biting flies are worst, which fits. A zebra\'s coat isn\'t just decoration. It\'s quiet, daily protection.'
];
export const seconds = [6.8, 7, 8.2, 7.2, 7.7, 6.6, 8.6];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const SKY = '#f8dfa8', SKY1 = '#fcedc8', GR = '#c9a24a', GR1 = '#e3c26e', GR2 = '#a88435', WH = '#ffffff', BL = '#2b2b38', NOSE = '#4a4654', HORSE = '#5a3a2a', HORSE1 = '#7a5340', FLY = '#3d4a3a', WING = '#cfe6f2', BAD = '#e0443f', GO = '#ffd23e', TREE = '#6f8f3f', TREE1 = '#8fb055', TRUNK = '#7d5632', LION = '#d9983f', LION1 = '#f0bd6b', MANE = '#8f5526';
  const rnd = (i) => { const h = Math.sin(i * 127.1 + 3) * 43758.5; return h - Math.floor(h); };
  function plain(h = 44) { px.rect(0, 0, 107, 61, SKY); px.rect(0, 0, 107, 12, SKY1); px.rect(0, h, 107, 61 - h, GR); px.rect(0, h, 107, 1, GR1); for (let i = 0; i < 16; i++) { const x = R(rnd(i) * 104), y = R(h + 3 + rnd(i + 20) * (56 - h)); px.rect(x, y, 1, 2, GR2); px.rect(x + 1, y - 1, 1, 3, GR2); } }
  function tree(x, y, k) { px.outlined(() => { px.poly([[x - 1.4 * k, y], [x + 1.4 * k, y], [x + 1 * k, y - 12 * k], [x - 1 * k, y - 12 * k]], TRUNK); px.ellipse(x, y - 14 * k, 13 * k, 4.4 * k, TREE); }); px.ellipse(x - 2 * k, y - 15.4 * k, 9 * k, 2.2 * k, TREE1); }
  /** A zebra or a horse from its side, looking right. x is under its middle, y the ground, k its size, step how its legs swing. */
  function animal(x, y, k, o = {}) {
    const s = o.striped !== false, body = s ? WH : HORSE, P = (L) => L.map(([u, v]) => [x + u * k, y + v * k]), sw = o.step ?? 0, dn = o.graze ?? 0, hx = 20, hy = -30 + 18 * dn;
    px.outlined(() => { for (const [u, d] of [[-14, 1], [8, -1], [-7, -1], [15, 1]]) { const a = sw * d * 5; px.poly(P([[u - 2, -13], [u + 2.4, -13], [u + 1.8 + a, -1], [u - 1.8 + a, -1]]), body); px.poly(P([[u - 2 + a, -1.6], [u + 2 + a, -1.6], [u + 2.4 + a, 0], [u - 2 + a, 0]]), BL); }
      px.poly(P([[-16, -22], [-20, -18], [-23 + sw, -10], [-21 + sw, -9], [-15, -17]]), s ? WH : HORSE); px.poly(P([[-23.4 + sw, -11], [-20.6 + sw, -10], [-20.8 + sw, -6], [-23 + sw, -3], [-24.4 + sw, -6]]), BL);
      px.poly(P([[-16, -23], [-8, -25], [6, -23], [12, -24], [17, -19], [15, -12], [8, -10], [-6, -10], [-14, -12], [-17, -17]]), body); px.poly(P([[8, -23], [hx - 5, hy - 3], [hx + 1, hy - 2], [hx + 1, hy + 4], [17, -15]]), body); px.poly(P([[hx - 6, hy - 4], [hx, hy - 6], [hx + 10, hy + 1], [hx + 11, hy + 5], [hx + 7, hy + 6], [hx - 2, hy + 3]]), body); px.poly(P([[hx - 5, hy - 4], [hx - 5, hy - 10], [hx - 1, hy - 5]]), body); });
    // the mane, the nose and the eye
    px.poly(P([[6, -24.6], [hx - 7, hy - 5], [hx - 4, hy - 5], [9, -22.6]]), BL); if (s) for (let q = 0; q < 4; q++) px.rect(R(x + (7 + q * (hx - 13) / 4) * k), R(y + (-24 + q * (hy + 19) / 4) * k), Math.max(1, R(k)), Math.max(1, R(1.4 * k)), WH); px.poly(P([[hx + 7, hy - 0.6], [hx + 10, hy + 1.4], [hx + 11, hy + 5], [hx + 7, hy + 6], [hx + 6, hy + 3]]), NOSE); px.rect(R(x + (hx + 1) * k), R(y + (hy - 1.4) * k), Math.max(1, R(1.4 * k)), Math.max(1, R(1.6 * k)), s ? K : '#ffffff');
    if (!s) { px.poly(P([[-14, -21.6], [-8, -23.6], [5, -21.8], [11, -22.6], [11, -20], [-13, -19]]), HORSE1); return; }
    // the stripes, bent as they are round its back and its rump
    const str = (L) => px.poly(P(L), BL), w = o.wide ?? 1; for (const u of [-9, -4, 1, 6]) str([[u - 1.1 * w, -24.4], [u + 1.1 * w, -24.2], [u + 1.6 * w, -17], [u + 0.2, -10.4], [u - 1.2 * w, -17]]); for (const v of [-20, -16.4, -13]) str([[-17.4, v + 1.4], [-12, v - 1], [-11, v + 0.6], [-17, v + 2.8]]); str([[12, -23.4], [14, -22], [13, -14], [11.6, -14]]); for (const q of [0, 1, 2]) { const f = (q + 0.6) / 3.2, a = 11 + (hx - 13) * f, b = -21 + (hy + 19) * f; str([[a - 2, b - 1], [a + 4, b + 2.4], [a + 4, b + 3.8], [a - 2, b + 0.8]]); }
    str([[hx - 3, hy - 4], [hx - 1.6, hy - 4], [hx - 0.6, hy + 2.6], [hx - 2, hy + 2]]); str([[hx + 3, hy - 3], [hx + 4.4, hy - 2], [hx + 4, hy + 3.6], [hx + 2.8, hy + 3]]); for (const [u, d] of [[-14, 1], [8, -1], [-7, -1], [15, 1]]) for (const v of [-10, -6.6, -3.6]) { const a = sw * d * 5 * (13 + v) / 12; px.rect(R(x + (u - 1.8 + a) * k), R(y + v * k), Math.max(2, R(3.6 * k)), Math.max(1, R(1.2 * k)), BL); }
  }
  /** A biting fly from its side; d is which way it looks, full how much blood is in it. */
  function fly(x, y, k = 1, d = 1, full = 0) { const f = Math.sin(sec * 9 + x) * 1.2, P = (L) => L.map(([u, v]) => [x + d * u * k, y + v * k]); for (const u of [-1.4, 0.6, 2.4]) { px.line(R(x + d * u * k), R(y + 1 * k), R(x + d * (u - 0.5) * k), R(y + 3.4 * k), K); } px.outlined(() => { px.ellipse(x - d * 2.4 * k, y + 0.2 * k, 2.9 * k, 1.7 * k, full > 0.5 ? BAD : FLY); px.ellipse(x + d * 0.8 * k, y - 0.4 * k, 1.8 * k, 1.8 * k, FLY); px.ellipse(x + d * 3.4 * k, y - 0.2 * k, 1.5 * k, 1.4 * k, FLY); }); px.outlined(() => px.poly(P([[0.8, -1.4], [-3, -5.4 - f], [-6, -4.6 - f], [-3.6, -1.6]]), WING), '#5a7a8f'); px.rect(R(x + d * 3.6 * k), R(y - 1 * k), Math.max(1, R(1.3 * k)), Math.max(1, R(1.3 * k)), '#ff6a5e'); }
  /** A lion's face, its middle at x, y; look is where its eyes have gone. */
  function lion(x, y, k, look) { px.outlined(() => px.poly([[x - 23 * k, y - 4 * k], [x - 13 * k, y - 8 * k], [x - 5 * k, y], [x - 5 * k, y + 20 * k], [x - 23 * k, y + 20 * k]], LION)); px.outlined(() => px.ellipse(x, y, 14 * k, 13 * k, MANE)); px.outlined(() => { for (const e of [-1, 1]) px.ellipse(x + e * 8 * k, y - 9 * k, 3 * k, 3 * k, LION); px.ellipse(x, y + k, 10 * k, 10 * k, LION); }); px.ellipse(x, y + 6 * k, 5 * k, 4 * k, LION1); const w = Math.max(3, R(4 * k)); for (const e of [-1, 1]) { px.rect(R(x + e * 5 * k - w / 2 + 0.5), R(y - 3 * k), w, w, WH); px.rect(R(x + e * 5 * k - w / 2 + 0.5) + (k < 1 ? 1 : 1 + look), R(y - 3 * k) + 1, Math.max(1, R(2 * k)), Math.max(1, R(2 * k)), K); } px.poly([[x - 2 * k, y + 2 * k], [x + 3 * k, y + 2 * k], [x + 0.5 * k, y + 5 * k]], K); }
  function ask(x, y) { const v = y + R(Math.sin(sec * 3 + x)); px.outlined(() => { px.rect(x, v, 4, 1, GO); px.rect(x + 3, v, 1, 4, GO); px.rect(x + 1, v + 3, 3, 1, GO); px.rect(x + 1, v + 6, 1, 1, GO); }); }
  function dots(L) { for (const [i, [x, y]] of L.entries()) if (i % 2 === 0) px.rect(R(x), R(y), 1, 1, BAD); }

  if (scene === 0) {
    // flies make for a zebra, cannot come down on it, and turn away
    plain(50); tree(11, 50, 0.75); animal(42, 58, 0.98); for (let i = 0; i < 4; i++) { const at = (g) => [112 - 30 * Math.sin(PI * g), [22, 31, 41, 51][i] + 4 * (g - 0.5)], f = (sec * 0.2 + i * 0.27) % 1, L = []; for (let q = 1; q < 9; q++) L.push(at(Math.max(0, f - q * 0.022))); dots(L); const [x, y] = at(f); fly(x, y, 0.85, f < 0.5 ? -1 : 1); } px.rect(0, 0, 107, 17, '#8a5a24'); return;
  }
  if (scene === 1) {
    // flies come down on a horse's back, bite, and fill up with blood
    plain(48); animal(42, 63, 1.62, { striped: false, step: 0.12 * Math.sin(sec) }); for (const [i, [x, y]] of [[19, 21], [40, 18.4], [61, 10.5]].entries()) { const f = E(0.06 + i * 0.12, 0.24 + i * 0.12), d = 1, u = x + (i - 1) * 34 * (1 - f), v = y - 30 * (1 - f), full = f >= 1 ? E(0.4 + i * 0.12, 0.5 + i * 0.12) : 0; fly(u, v, 1.7, d, full); if (f >= 1) { px.outlined(() => px.line(R(u + d * 7), R(v + 2), R(u + d * 7), R(v + 5), BAD, 1)); } } if (t > 0.52) { px.line(16, 25, 18, 32, WH); px.label('blood', 19, 36); } return;
  }
  if (scene === 2) {
    // the same swoop at two of them: on to the plain one, and all muddled at the striped one
    for (const [i, x] of [0, 54].entries()) { px.rect(x, 0, 53, 61, i ? '#fdf1d2' : SKY); px.rect(x, 50, 53, 11, GR); px.rect(x, 50, 53, 1, GR1); animal(x + 23, 58, 0.92, { striped: i > 0 }); }
    const f = E(0.1, 0.36), g = E(0.1, 0.72), way = (q) => (q < 0.45 ? [103 - 44 * q, 2 + 32 * q] : [83 - 9 * Math.sin((q - 0.45) * 13) + 14 * (q - 0.45), 16.4 - 5 * Math.sin((q - 0.45) * 22)]);
    const l = []; for (let q = 0; q < f; q += 0.04) l.push([2 + 18 * q, 2 + 39 * q]); dots(l); if (f >= 1) { px.outlined(() => px.ellipse(21, 41, 7, 7, WH)); px.outlined(() => px.ellipse(21, 41, 4, 4, BAD)); } fly(2 + 18 * f, 2 + 39 * f, 1.3, 1); const r = []; for (let q = 0; q < g; q += 0.018) r.push(way(q)); dots(r); const e = way(g); fly(e[0], e[1], 1.3, -1);
    if (t > 0.72) for (const [x, y] of [[62, 7], [70, 4]]) ask(x, y); px.rect(53, 0, 1, 61, K); return;
  }
  if (scene === 3) {
    // two horses, one in a dark coat and one in a striped one, and the flies that come down on each
    px.rect(0, 0, 107, 61, '#e4eef2'); px.rect(0, 50, 107, 11, GR); px.rect(0, 50, 107, 1, GR1); for (const [i, x] of [24, 78].entries()) { animal(x, 57, 1.02, { striped: false }); const P = (L) => L.map(([u, v]) => [x + u, 57 + v]); px.outlined(() => px.poly(P([[-18, -21], [-9, -26], [6, -24.4], [12, -25], [15, -20], [15, -9], [-18, -9]]), i ? WH : BL)); if (i) for (let q = 0; q < 6; q++) { const u = -16 + q * 5.6; px.poly(P([[u, u < -9 ? -22 : -24.4], [u + 2.6, u < -9 ? -23.4 : -24], [u + 2.6, -9.6], [u, -9.6]]), BL); } }
    const spot = [[11, 33], [25, 30], [17, 39], [32, 38], [25, 45], [10, 44], [38, 32]]; for (const [i, [x, y]] of spot.entries()) { const f = E(0.06 + i * 0.07, 0.2 + i * 0.07); if (f > 0) fly(x + (1 - f) * (i % 2 ? 20 : -20), y - 40 * (1 - f), 0.95, i % 2 ? -1 : 1); } { const f = E(0.3, 0.46); if (f > 0) fly(72 + 20 * (1 - f), 31 - 36 * (1 - f), 0.95, 1); } px.rect(53, 0, 1, 61, K); if (t > 0.6) { px.label('lots', 14, 8); px.label('hardly any', 74, 8); } return;
  }
  if (scene === 4) {
    // a herd on the run, stripes across stripes, and a lion that cannot tell where one ends
    plain(40); const D = sec * 22; for (let i = 0; i < 7; i++) { const back = i < 3, k = back ? 0.86 : 1.08, x = ((i * 27 + (i % 2) * 7 + D * (back ? 0.9 : 1)) % 168) - 28; animal(x, back ? 46 : 57 - (i % 2) * 3, k, { step: Math.sin(sec * 7 + i * 1.3) }); } for (let i = 0; i < 10; i++) { const f = (i / 10 + sec * 0.7) % 1; px.ellipse((i * 31) % 107 - 6 * f, 59 - 3 * f, 2 + f, 1 + 0.6 * f, GR1); }
    // the lion, low in the grass
    const y = 62 - R(16 * E(0.1, 0.3)), look = R(1.6 * Math.sin(sec * 2.2)); lion(19, y, 1, look); for (let i = 0; i < 16; i++) { const u = i * 2.4, h = 5 + (i * 7) % 6; px.line(R(u), 61, R(u + 1.4 * Math.sin(sec * 1.5 + i)), 61 - h, i % 2 ? GR2 : GR1); } if (t > 0.4) { px.outlined(() => px.ellipse(19, 12, 10, 8, WH)); px.outlined(() => px.ellipse(22, 24, 2, 1.8, WH)); ask(17, 9); } return;
  }
  if (scene === 5) {
    // what the stripes do: mostly the flies, and perhaps a little for the running herd
    const a = E(0.06, 0.26), b = E(0.34, 0.54); px.rect(0, 0, 107, 61, SKY1); px.rect(0, 52, 107, 9, GR); px.rect(0, 52, 107, 1, GR1); px.rect(66, 34, 41, 27, GR); px.rect(66, 34, 41, 1, GR1); for (const [i, u] of [78, 101].entries()) animal(u + 1.5 * Math.sin(sec * 2 + i), 42, 0.5, { step: Math.sin(sec * 7 + i), wide: 0.8 }); lion(84, 53 + 12 * (1 - b), 0.62, R(Math.sin(sec * 2.2))); if (b > 0.9) { px.outlined(() => px.ellipse(97, 16, 7, 6, WH)); px.outlined(() => px.ellipse(91, 25, 1.4, 1.2, WH)); ask(95, 13); }
    px.rect(0, 0, 66, 61, SKY); px.rect(0, 52, 66, 9, GR); px.rect(0, 52, 66, 1, GR1); animal(25, 58, 0.94); if (a > 0) for (let i = 0; i < 3; i++) { const f = (sec * 0.26 + i * 0.33) % 1, x = 66 - 74 * f; if (x < 57) fly(x, 16 + 11 * Math.exp(-(((f - 0.74) / 0.13) ** 2)) + (i % 2), 0.85, -1); }
    px.rect(66, 0, 1, 61, K); if (a > 0.9) px.label('mostly this', 32, 5); if (b > 0.9) px.label('maybe this', 87, 5); return;
  }
  // a zebra out on the plain where the flies are worst, and they keep off
  plain(46); tree(10, 46, 0.8); animal(48, 58, 1.1, { graze: 0.06 + 0.06 * Math.sin(sec * 1.2) }); for (let i = 0; i < 8; i++) { const a = -PI * (0.02 + 0.96 * ((i / 8 + sec * 0.05) % 1)), w = 2.4 * Math.sin(sec * 3 + i * 2); fly(54 + (47 + w) * Math.cos(a), 34 + (28 + w) * Math.sin(a), 0.9, i % 2 ? 1 : -1); }
}
