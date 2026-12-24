// "How does autocorrect guess your word?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does autocorrect guess your word?', title = 'AUTOCORRECT';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Autocorrect guesses your word from the letters you just typed, and checks which word you most likely meant.',
  'It compares your typing with known words, looking for one that\'s only a letter or two away.',
  'It also notices near misses on the keyboard, because your finger often lands on the key next door instead.',
  'The words before it matter too, so it prefers a word that fits the sentence already written.',
  'It adds those clues together, a bit like hearing a friend across a noisy cafe and filling the gaps.',
  'The closest, commonest word wins, and swaps in when you finish the word, especially if you tapped the wrong key.',
  'That\'s why rare names get changed strangely, and why it pays to check and undo the swap.'
];
export const seconds = [5.4, 4.7, 5.5, 4.7, 5.4, 6.3, 5.2];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0, PI = Math.PI;
  const CASE = '#2b3350', CASE1 = '#46527a', SCR = '#eef3fb', BUB = '#3f7fd6', BUB1 = '#6ea4ee', KEY = '#ffffff', KEY1 = '#c3cede', BAD = '#e0443f', OK = '#2fa866', GO = '#ffd23e', SK = '#c98f66', SK1 = '#e3b48e', SK2 = '#9c6a45', SLV = '#3f9482', WALL = '#f3e6cf', WALL1 = '#e6d3b0', NOISE = '#7c6f9c', TAB = '#b57a45', TAB1 = '#d79c63';
  const ABC = { A: 'ehhvhhh', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e', L: 'ggggggv', M: 'hrllhhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', W: 'hhhllrh', Y: 'hha4444', Z: 'v1248gv' };
  /** One letter, five dots by seven, each dot k wide. */
  function letter(ch, x, y, c, k = 1) { const g = ABC[ch]; if (g) for (let j = 0; j < 7; j++) { const row = parseInt(g[j], 32); for (let i = 0; i < 5; i++) if (row & (16 >> i)) px.rect(R(x) + i * k, R(y) + j * k, k, k, c); } }
  /** A word; c is its colour, or a colour for each letter. */
  function word(w, x, y, c, k = 1) { for (const [i, ch] of [...w].entries()) letter(ch, x + i * 6 * k, y, Array.isArray(c) ? c[i] : c, k); }
  function tile(x, y, w, h, c = KEY, c1 = KEY1) { px.outlined(() => px.rect(R(x), R(y), w, h, c)); px.rect(R(x), R(y) + h - 2, w, 2, c1); }
  function ring(x, y, w, h, c) { px.rect(x, y, w, 2, c); px.rect(x, y + h - 2, w, 2, c); px.rect(x, y, 2, h, c); px.rect(x + w - 2, y, 2, h, c); }
  function wavy(x, y, w) { for (let i = 0; i < w; i++) px.rect(x + i, y + (Math.floor(i / 2) % 2), 1, 1, BAD); }
  function tick(x, y, c = OK) { px.outlined(() => { px.line(x, y, x + 3, y + 3, c, 2); px.line(x + 3, y + 3, x + 9, y - 4, c, 2); }); }

  if (scene === 0) {
    // the message on a phone: one letter is wrong, and the phone turns it into the one that was meant
    px.rect(0, 0, 107, 61, '#cfe0f2'); px.outlined(() => px.rect(5, 19, 97, 60, CASE)); px.rect(5, 19, 97, 1, CASE1); px.rect(9, 23, 89, 40, SCR); const g = E(0.36, 0.56), c = g > 0.5 ? OK : BAD;
    px.outlined(() => { px.rect(16, 26, 75, 21, BUB); px.poly([[84, 42], [96, 48], [80, 46]], BUB); }); px.rect(16, 26, 75, 1, BUB1);
    word('H LLO', 24, 29, '#ffffff', 2); const h = Math.abs(1 - 2 * g); if (h > 0.2) { px.rect(35, R(36 - 9 * h), 12, R(18 * h), '#ffffff'); if (h > 0.9) letter(g > 0.5 ? 'E' : 'W', 36, 29, c, 2); } if (g < 0.5) wavy(35, 45, 12);
    for (const [i, ch] of [...'QWERTYUIOP'].entries()) { tile(10 + i * 8.8, 52, 7, 12); letter(ch, 11 + i * 8.8, 53, K); } if (g > 0.5) { const r = 9 + 5 * E(0.5, 0.7), n = 1 - E(0.6, 0.8); if (n > 0) for (let q = 0; q < 8; q++) px.rect(R(41 + r * 1.2 * Math.cos(q * PI / 4)), R(36 + r * Math.sin(q * PI / 4)), 2, 2, GO); }
    px.rect(0, 0, 107, 17, '#3a3f7a'); return;
  }
  if (scene === 1) {
    // the word typed, and three it knows: the letters that match are green, the ones that do not are red, and the one with fewest red wins
    px.rect(0, 0, 107, 61, SCR); px.rect(0, 0, 107, 19, BUB); px.rect(0, 19, 107, 1, K); word('HWLLO', 24, 2, '#ffffff', 2); wavy(24, 17, 58); const W = [['YELLOW', 'xxoo.x'], ['HELLO', 'oxooo'], ['HOTEL', 'oxxxx']];
    for (const [i, [w, m]] of W.entries()) { const y = 28 + i * 11, s = E(0.08 + i * 0.14, 0.18 + i * 0.14), win = i === 1 ? E(0.6, 0.72) : 0; if (s <= 0) continue; const x = R(8 + 60 * (1 - s)); tile(x, y, 91, 8, win > 0.5 ? '#fff3b8' : KEY, win > 0.5 ? GO : KEY1); const fit = m === 'xxoo.x' ? 'xxooox' : m; word(w, x + 4, y, [...fit].map((q) => (q === 'x' ? BAD : OK))); const n = [...fit].filter((q) => q === 'x').length; for (let k = 0; k < n; k++) if (t > 0.2 + i * 0.14 + k * 0.02) px.outlined(() => px.rect(x + 52 + k * 7, y + 2, 4, 4, BAD)); if (win > 0.5) tick(x + 80, y + 3); }
    if (t > 0.24) px.label('to change', 71, 24); return;
  }
  if (scene === 2) {
    // close on the keys: a finger on its way to E comes down on W, the key beside it
    px.rect(0, 0, 107, 61, CASE); const d = E(0.1, 0.42), down = t > 0.4; for (const [i, ch] of ['Q', 'W', 'E', 'R'].entries()) { const x = 2 + i * 27, p = ch === 'W' && down ? 2 : 0; tile(x, 5 + p, 22, 21 - p, ch === 'W' && down ? '#ffb9b0' : KEY, ch === 'W' && down ? BAD : KEY1); letter(ch, x + 6, 8 + p, ch === 'W' && down ? BAD : K, 2); } for (const [i, ch] of ['A', 'S', 'D', 'F'].entries()) { const x = 11 + i * 27; tile(x, 32, 22, 21); letter(ch, x + 6, 35, K, 2); }
    ring(54, 3, 26, 25, OK); px.label('meant', 74, 29);
    // the back of a hand reaching in from the corner, sleeve and all, its first finger on the key
    const x = 39 + 25 * (1 - E(0.2, 0.42)), y = 22.6 + 20 * (1 - d) - Math.sin(PI * E(0.38, 0.48)), P = (L) => L.map(([a, b]) => [x + a * 0.76 - b * 0.65, y + a * 0.65 + b * 0.76]), part = (L, c) => px.outlined(() => px.poly(P(L), c)); part([[46, -12], [90, -12], [90, 15], [46, 15]], '#3f9482'); part([[42, -10], [48, -13], [48, 16], [42, 13]], '#2f7466');
    part([[28, -6], [22, -11], [17, -11], [16, -7], [24, 1], [32, 2]], SK); part([[24, 15], [15, 14], [13, 11], [15, 8], [26, 8]], SK); part([[23, 11], [12, 10], [10, 7], [12, 3], [24, 3]], SK); px.outlined(() => { px.poly(P([[0, -2], [2, -4], [24, -5], [34, -9], [43, -8], [43, 11], [32, 14], [22, 13], [21, 4], [2, 4], [0, 2]]), SK); }); px.poly(P([[1.6, -2], [7, -2.4], [7, 2.4], [1.6, 2]]), '#f6d3c0'); for (const b of [4, 9]) px.line(...P([[23, b]])[0].map(R), ...P([[27, b]])[0].map(R), SK2); px.poly(P([[14, -3], [22, -3.4], [22, -2], [14, -1.6]]), SK1); if (down) px.label('hit', 34, 29);
    return;
  }
  if (scene === 3) {
    // a sentence with a hole in it: one word drops in and fits, the other does not belong
    px.rect(0, 0, 107, 61, '#dbe8f7'); const a = E(0.1, 0.3), back = E(0.3, 0.44), g = E(0.48, 0.7);
    for (const [w, x] of [['SHE', 3], ['SAID', 31]]) { const n = w.length * 6 + 5; tile(x, 17, n, 15, BUB, BUB1); word(w, x + 3, 20, '#ffffff'); } px.outlined(() => px.rect(65, 17, 38, 15, '#8fa3bf')); px.rect(65, 17, 38, 2, '#6d819e');
    const y1 = 44 - 14 * a + 14 * back, wob = back > 0 && back < 1 ? 2 * Math.sin(back * PI * 4) : 0; if (g < 1 || t < 2) { tile(6 + 54 * a - 54 * back + wob, y1, 41, 13, KEY, BAD); word('YELLOW', 9 + 54 * a - 54 * back + wob, y1 + 2, BAD); }
    const y2 = 64 - 47 * g, x2 = 65; tile(x2, y2, 38, 15, g > 0.9 ? '#d8f7e2' : KEY, OK); word('HELLO', x2 + 4, y2 + 3, OK); if (g > 0.95) tick(80, 8); return;
  }
  if (scene === 4) {
    // across a noisy cafe: the friend's word comes over with bits missing, and is understood all the same
    px.rect(0, 0, 107, 61, WALL); for (let x = 5; x < 107; x += 16) px.rect(x, 0, 1, 50, WALL1); px.rect(0, 53, 107, 8, TAB); px.rect(0, 53, 107, 1, TAB1); const face = (x, f, hair, top) => { px.outlined(() => px.poly([[x - 13, 53], [x - 10, 46], [x + 10, 46], [x + 13, 53]], top)); px.outlined(() => px.ellipse(x, 38, 8.4, 9, f)); px.outlined(() => px.poly([[x - 9, 37], [x - 8, 29], [x, 26], [x + 8, 29], [x + 9, 37], [x + 6, 32], [x - 6, 32]], hair)); };
    face(17, SK, '#4a2f24', SLV); px.rect(14, 37, 2, 2, K); px.rect(20, 37, 2, 2, K); px.outlined(() => px.ellipse(18, 42.4, 2.4, 0.8 + 1 * Math.abs(Math.sin(sec * 4)), '#8a2f35')); face(91, '#8a5a3c', '#241a18', '#7a5fc4'); px.rect(86, 37, 2, 2, K); px.rect(92, 37, 2, 2, K); px.line(86, 43, 89, 44, K); px.line(89, 44, 93, 43, K);
    const s = E(0.06, 0.2), n = E(0.24, 0.4), u = E(0.52, 0.72); if (s > 0.5) { px.outlined(() => { px.rect(3, 4, 45, 15, '#ffffff'); px.poly([[14, 18], [22, 18], [18, 25]], '#ffffff'); }); word('COFFEE', 7, 8, K); }
    // the noise over it
    if (n > 0) for (const [i, x] of [13, 31].entries()) { const w = 0.6 * Math.sin(sec * 3 + i * 2); px.poly([[x - 0.4, 6 - w], [x + 2, 8], [x + 3, 5 + w], [x + 5.4, 7], [x + 4.6, 11], [x + 5.6, 15 + w], [x + 3, 14], [x + 1, 17 - w], [x + 0.4, 13], [x - 0.6, 11]].map(([p, q]) => [x + 2.5 + (p - x - 2.5) * n, 11 + (q - 11) * n]), NOISE); }
    // where the noise is: the machine behind the counter, grinding away
    px.outlined(() => { px.rect(43, 33, 22, 20, '#b9c4d2'); px.rect(41, 30, 26, 4, '#8d99a6'); }); px.rect(46, 41, 16, 9, '#4b556e'); px.rect(52, 41, 4, 2, '#8d99a6'); px.outlined(() => px.rect(51, 46, 6, 4, '#ffffff')); px.rect(46, 36, 3, 2, BAD); px.rect(51, 36, 3, 2, GO); if (n > 0) for (const e of [-1, 1]) for (let q = 0; q < 2; q++) { const u = 54 + e * (15 + q * 4 + Math.sin(sec * 8)), v = 32 + q; for (let k = 0; k < 9; k++) px.rect(R(u + (Math.floor(k / 2) % 2)), v + k, 1, 1, NOISE); } if (n > 0.5) px.label('noise', 54, 25);
    if (u > 0) { px.outlined(() => { px.ellipse(82, 10, 19 * u, 9 * u, '#ffffff'); px.ellipse(88, 21, 1.8, 1.2, '#ffffff'); }); if (u > 0.9) { px.outlined(() => { px.ellipse(88, 11, 3.4, 2.8, '#ffffff'); px.poly([[74, 8], [88, 8], [86, 16], [76, 16]], '#ffffff'); px.ellipse(81, 8, 7, 1.8, '#ffffff'); }); px.ellipse(81, 8, 5.6, 1, '#6b4328'); px.rect(88, 10, 2, 2, K); for (const x of [78, 83]) for (let q = 0; q < 3; q++) px.set(R(x + Math.sin(q + sec * 3)), 5 - q, '#8d99a6'); } }
    return;
  }
  if (scene === 5) {
    // the word is finished with the space bar: out goes the wrong letter, in drops the right one
    px.rect(0, 0, 107, 61, '#dbe8f7'); const pr = E(0.1, 0.18) * (1 - E(0.6, 0.68)), out = E(0.24, 0.46), into = E(0.4, 0.62), done = t > 0.62; for (const [i, ch] of [...'HELLO'].entries()) { if (i === 1) { px.outlined(() => px.rect(25, 18, 17, 21, '#8fa3bf')); continue; } const x = 4 + i * 21; tile(x, 18, 17, 21, KEY, done ? OK : KEY1); letter(ch, x + 4, 20, done ? OK : K, 2); }
    if (into > 0) { const y = R(-24 + 42 * into); tile(25, y, 17, 21, '#d8f7e2', OK); letter('E', 29, y + 2, OK, 2); } if (out < 1) { const y = R(18 + 48 * out * out - 14 * Math.sin(PI * out) * 0.6); tile(25 - 14 * out, y, 17, 21, '#ffb9b0', BAD); letter('W', 29 - 14 * out, y + 2, BAD, 2); }
    px.rect(0, 46, 107, 15, CASE); px.rect(0, 46, 107, 1, K); tile(22, 49 + 2 * pr, 64, 9 - 2 * pr, pr > 0.5 ? GO : '#6d7ba6', pr > 0.5 ? '#d9a520' : '#55628c'); px.label('space', 54, 53 + (pr > 0.5 ? 1 : 0)); return;
  }
  // a rare name is turned into a sofa, and one press puts it back where it was
  px.rect(0, 0, 107, 61, SCR); const g = E(0.16, 0.3), u = E(0.46, 0.58), b = E(0.6, 0.72), right = b > 0.5; px.outlined(() => px.rect(3, 6, 69, 21, right ? OK : BUB)); px.rect(3, 6, 69, 1, right ? '#7fd3a2' : BUB1); word('HI', 8, 13, '#ffffff'); { const sofa = g >= 0.5 && !right; if (sofa) px.outlined(() => px.rect(24, 11, 27, 11, '#fff3b8'), GO); word(sofa ? 'SOFA' : 'ZOFIA', 26, 13, sofa ? K : '#ffffff'); }
  if (g > 0.3 && b < 1) { const y = R(9 + 6 * (1 - g)), o = R(34 * b); px.outlined(() => { px.rect(80 + o, y, 22, 9, '#7a5fc4'); px.rect(77 + o, y + 4, 5, 10, '#7a5fc4'); px.rect(100 + o, y + 4, 5, 10, '#7a5fc4'); px.rect(81 + o, y + 8, 20, 6, '#a08be0'); px.rect(79 + o, y + 14, 2, 2, TAB); px.rect(101 + o, y + 14, 2, 2, TAB); }); px.rect(91 + o, y + 8, 1, 6, '#5f47a3'); } if (b >= 1) { px.outlined(() => px.ellipse(90, 16, 9, 9, '#ffffff')); tick(85, 16); }
  // the undo arrow
  if (t > 0.34) { const p = u > 0 && u < 1 ? 2 : 0; tile(36, 32 + p, 32, 17 - p, GO, '#d9a520'); px.poly([[40, 40 + p], [48, 34 + p], [48, 46 + p]], K); px.rect(48, 38 + p, 12, 3, K); px.rect(60, 39 + p, 3, 5, K); px.rect(53, 43 + p, 9, 2, K); px.label('undo', 52, 55); }
}
