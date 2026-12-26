// "Which army went to war with 80 men and came home with 81?" A film for whoever came for fun.
// Checked at its sources: J. Ospelt's history of the contingent in the yearbook of Liechtenstein's historical society, volume 24 (1924): dark blue cloth uniforms, put on outside Bludenz because a band was waiting,
// which played for them in the square; an Austrian lieutenant, with them in the field, who was to see them home. The newspaper lie:zeit, 11 August 2026: the day of rest after that first day, the frozen rifles, the attack
// that never came. The country's own historical encyclopedia, "Militär": no fighting, and no army from 12 February 1868. How many went is told as 80 and as 81, so it is "about eighty", and one more coming home is "the story goes".
import { BLUE, GREY, K, R, bands, clamp, ease, hatOn, land, lerp, mountain, moved, number, snowfall, soldier, some } from '../../answers/film.mjs';

const SKY = [[9, '#8ec9ea'], [9, '#a5d6ee'], [9, '#bfe3f1'], [10, '#d9eff2']];
const ROCK = ['#7d8fae', '#64769a', '#ffffff', '#d5e2f2'];

/** The gate the army goes out by: stone, with a board over it that says how many. */
function gate(px, n, c = '#fff6dd', word = 'out') {
  px.label(word, 15, 24);
  px.outlined(() => {
    px.rect(0, 20, 29, 36, '#c9c0ac'); px.rect(24, 20, 5, 36, '#a89e8a'); px.rect(0, 20, 24, 1, '#e4dcc8');
  });
  for (const [x, y] of [[2, 24], [19, 27], [1, 40], [20, 44], [20, 50]]) px.rect(x, y, 3, 1, '#a89e8a');
  px.poly([[4, 55], [4, 36], [7, 30], [12, 27], [17, 30], [20, 36], [20, 55]], '#2c2735');
  px.poly([[7, 55], [7, 38], [9, 33], [12, 31], [15, 33], [17, 38], [17, 55]], '#443c4e');
  px.outlined(() => { px.rect(0, 1, 30, 19, '#2f3a4d'); px.rect(0, 1, 30, 1, '#4d5d78'); px.rect(29, 1, 1, 19, '#222b3a'); });
  number(px, n, 15, 3, c, 2, '#1a1a24');
}

/**
 * The man at the gate, big, at the right: `look` where his eyes are (-1 towards the gate, 1 at us, 0 down at his book),
 * `brow` how far up his eyebrows are, `tick` his pencil going, `down` his pencil put down, `lean` how far he leans over to see.
 */
function clerk(px, s, { look = -1, brow = 0, tick = 0, down = 0, lean = 0, blink = false } = {}) {
  const x = R(88 - lean), SK = '#f2bf98', SD = '#d8956c', W = '#f4f2ec', G = '#c9c8cf';
  px.outlined(() => {   // his coat
    px.poly([[x - 17, 61], [x - 14, 47], [x - 5, 42], [x + 8, 42], [x + 17, 47], [x + 22, 61]], '#6d4a3a');
    px.poly([[x + 8, 42], [x + 17, 47], [x + 22, 61], [x + 12, 61]], '#553829');
  });
  px.poly([[x - 6, 43], [x + 6, 43], [x + 1, 61], [x - 5, 61]], '#e8dfc8'); px.poly([[x - 6, 43], [x - 1, 47], [x - 5, 50]], '#fff8e6');
  px.rect(x - 2, 46, 3, 3, '#b23a48');
  px.outlined(() => {   // his head: round, bald, a tuft over each ear
    px.ellipse(x, 28, 13, 14, SK); px.ellipse(x + 11, 30, 3, 4, SD); px.ellipse(x + 11, 24, 4, 4, W); px.ellipse(x - 13, 31, 4, 3, SK);
  });
  px.ellipse(x - 3, 19, 6, 3, '#fbdcbd'); px.ellipse(x + 11, 24, 3, 3, G); px.ellipse(x + 10, 23, 3, 2, W);
  px.ellipse(x - 13, 31, 3, 2, '#e9a27c'); px.ellipse(x + 11, 30, 1, 2, '#b9744f');
  // his glasses, and his eyes in them
  for (const ex of [x - 7, x + 3]) {
    px.ellipse(ex, 26, 4, 4, K); px.ellipse(ex, 26, 3, 3, blink ? SK : '#ffffff');
    if (blink) px.rect(ex - 2, 26, 5, 1, SD);
    else px.rect(ex + (look < 0 ? -3 : look > 0 ? -1 : -1), 25 + (look === 0 ? 2 : 0), 2, 3 - (look === 0 ? 1 : 0), K);
    px.rect(ex - 3, 19 - R(brow), 7, 2, W);
  }
  px.rect(x - 3, 26, 2, 1, K); px.rect(x + 7, 25, 4, 1, K);
  px.ellipse(x - 14, 34, 4, 3, SK); px.ellipse(x - 14, 32, 3, 2, '#e9a27c');
  // his moustache, which is most of him
  px.outlined(() => { px.poly([[x - 5, 33], [x - 18, 36], [x - 20, 33], [x - 18, 40], [x - 8, 41], [x - 4, 38], [x + 1, 41], [x + 9, 39], [x + 11, 34], [x + 8, 36]], W); });
  px.poly([[x - 16, 39], [x - 8, 41], [x - 4, 38], [x + 1, 41], [x + 8, 39], [x - 4, 37]], G);
  // his book, and the pencil
  px.outlined(() => { px.poly([[x - 27, 50], [x - 13, 53], [x + 1, 50], [x + 1, 61], [x - 13, 64], [x - 27, 61]], '#fffaf0'); });
  px.line(x - 13, 53, x - 13, 61, '#c9b99a'); px.rect(x - 27, 60, 14, 1, '#8a4a3a');
  for (let i = 0; i < 4; i++) { px.rect(x - 24, 54 + i * 2, 8, 1, '#c4b8a4'); px.rect(x - 10, 54 + i * 2, 8, 1, '#c4b8a4'); }
  const hx = R(lerp(x - 10, x + 5, down)), hy = R(50 + Math.sin(tick * 9) * 2 * (tick > 0 ? 1 : 0) + down * 5);
  px.outlined(() => { px.ellipse(hx + 4, hy + 3, 4, 3, SK); px.rect(hx + 6, hy + 2, 8, 5, '#6d4a3a'); if (!down) px.line(hx + 1, hy + 2, hx - 6, hy + 5, '#f2b632', 2); });
  if (!down) px.set(hx - 7, hy + 6, K);
  else px.outlined(() => px.line(x - 24, 52, x - 16, 53, '#f2b632', 1));
}

function road(px, c = '#d9c08d', c2 = '#c6aa74') {
  px.rect(0, 43, px.W, 18, '#79ad5b'); px.rect(0, 43, px.W, 1, '#94c46f');
  px.rect(0, 47, px.W, 9, c); px.rect(0, 47, px.W, 1, '#ecd9ac'); px.rect(0, 55, px.W, 1, c2);
  for (let i = 0; i < 14; i++) px.rect(some(i) * 107, 49 + some(i + 20) * 5, 2, 1, c2);
}

function atTheGate(px) {
  bands(px, 0, SKY);
  mountain(px, 56, 5, 44, 34, ROCK); mountain(px, 86, 11, 44, 30, ['#8ea0bd', '#7587a8', '#ffffff', '#d5e2f2'], 0.3);
  px.rect(27, 38, 80, 6, '#6f9f62');
  for (let i = 0; i < 12; i++) px.ellipse(30 + i * 7, 39 + some(i) * 2, 4, 3, i % 2 ? '#5d8f58' : '#4f8150');
  road(px);
}

/** A town square at night: a brass band, a long table with soldiers dancing on it, and flags across. */
function party(px, s) {
  const beat = Math.abs(Math.sin(s * 7)), hop = R(beat * 3);
  px.rect(0, 0, px.W, 61, '#2b2f63'); px.rect(0, 0, px.W, 12, '#232652');
  for (let i = 0; i < 14; i++) px.set(some(i) * 107, some(i + 9) * 14, '#fff6c8');
  // the houses, their windows lit
  const houses = [[-3, 14, 20, '#c96a4a', '#8a3f38'], [17, 9, 18, '#d9a24a', '#7d4a3a'], [35, 15, 19, '#7fa06a', '#5a3f4a'], [54, 8, 18, '#c9828a', '#6d3a4a'], [72, 13, 19, '#6f93b8', '#4d3a55'], [91, 10, 20, '#d9a24a', '#8a3f38']];
  for (const [x, y, w, c, roof] of houses) {
    px.rect(x, y + 6, w, 40, c); px.poly([[x - 1, y + 6], [x + w / 2, y - 3], [x + w, y + 6]], roof); px.rect(x + w - 2, y + 6, 2, 40, roof);
    for (const [i, j] of [[3, 10], [w - 8, 10]]) { px.rect(x + i, y + j, 5, 5, '#5b3a2a'); px.rect(x + i + 1, y + j + 1, 3, 3, '#ffe48a'); }
  }
  // little flags on a string
  for (let k = 0; k < 2; k++) for (let i = 0; i <= 18; i++) { const x = i * 6, y = 4 + k * 7 + Math.sin((i / 18) * Math.PI) * 7 + Math.sin(s * 3 + i) * 0.6; px.set(x, y, '#fff6dd'); px.set(x + 3, y, '#fff6dd'); const c = ['#ffd23f', '#e2483d', '#4d9be6', '#6cc070'][(i + k) % 4]; px.rect(x, y + 1, 4, 2, c); px.rect(x + 1, y + 3, 2, 1, c); }
  px.rect(0, 46, px.W, 15, '#7a6a72'); for (let i = 0; i < 26; i++) px.rect(some(i) * 107, 47 + some(i + 30) * 13, 3, 1, '#8d7c84');
  // three of them on the table, dancing, with their mugs up
  for (let i = 0; i < 3; i++) soldier(px, 45 + i * 13, 43 - (i % 2 ? hop : 3 - hop), s * 1.6 + i * 0.4, { look: i + 1, gun: false, pack: false, arm: 'mug', way: i === 1 ? -1 : 1, shut: true });
  px.outlined(() => { px.rect(32, 44, 52, 4, '#b5793f'); px.rect(36, 48, 4, 12, '#8a5730'); px.rect(76, 48, 4, 12, '#8a5730'); });
  px.rect(32, 44, 52, 1, '#d99a58');
  for (const x of [35, 60, 79]) px.outlined(() => { px.rect(x, 41, 3, 3, '#e9b44c'); px.rect(x, 40, 3, 1, '#ffffff'); });
  // the tuba, and the man inside it
  tuba(px, 16, 60 - R(beat), beat); drummer(px, 96, 60, s);
  for (let i = 0; i < 4; i++) { const u = (s * 0.7 + i / 4) % 1; note(px, 24 + u * 22 + i * 3, 30 - u * 24 + Math.sin(s * 4 + i) * 2, ['#ffd23f', '#ff8a7a', '#9bd6ff', '#a6e88a'][i]); }
  px.label('day 1', 90, 5);
}

function note(px, x, y, c) {
  px.outlined(() => { px.ellipse(x, y, 1, 1, c); px.line(x + 1, y, x + 1, y - 5, c); px.rect(x + 1, y - 6, 3, 2, c); });
}

function tuba(px, x, y, beat) {
  px.outlined(() => {   // him: a big round man in green
    px.poly([[x - 11, y + 3], [x - 10, y - 14], [x - 5, y - 18], [x + 5, y - 18], [x + 11, y - 13], [x + 12, y + 3]], '#4f8a4a');
    px.ellipse(x - 2, y - 24, 6, 6, '#f0bd95'); px.rect(x - 8, y - 32, 12, 4, '#3a5f38'); px.rect(x - 9, y - 29, 14, 1, '#2a4528'); px.rect(x - 7, y - 34, 2, 4, '#fff6dd');
  });
  const puff = R(beat * 2);
  px.ellipse(x + 2, y - 22, 2 + puff, 2 + puff, '#ee8a70'); px.rect(x - 4, y - 25, 2, 2, K);
  px.outlined(() => {   // and the tuba
    px.poly([[x + 1, y - 26], [x + 6, y - 40 - puff], [x + 24, y - 40 - puff], [x + 16, y - 24]], '#f0b83a');
    px.ellipse(x + 8, y - 12, 9, 10, '#f0b83a'); px.rect(x + 3, y - 22, 3, 3, '#f0b83a');
  });
  px.ellipse(x + 8, y - 12, 5, 6, '#8a5a1e'); px.ellipse(x + 8, y - 12, 3, 4, '#f0b83a'); px.rect(x + 7, y - 40 - puff, 16, 2, '#8a5a1e');
  px.line(x + 3, y - 27, x + 8, y - 37, '#ffe08a', 2);
}

function drummer(px, x, y, s) {
  const up = Math.sin(s * 14) > 0;
  px.outlined(() => {
    px.poly([[x - 7, y + 2], [x - 6, y - 15], [x + 6, y - 15], [x + 8, y + 2]], '#a8483f');
    px.ellipse(x, y - 21, 5, 5, '#c98560'); px.rect(x - 6, y - 28, 11, 4, '#3a5f38'); px.rect(x - 7, y - 25, 13, 1, '#2a4528');
  });
  px.rect(x - 3, y - 22, 2, 2, K); px.rect(x - 4, y - 18, 4, 1, '#7a3a2a');
  px.outlined(() => { px.ellipse(x - 8, y - 6, 8, 8, '#e2483d'); }); px.ellipse(x - 8, y - 6, 6, 6, '#fff6dd'); px.ellipse(x - 8, y - 6, 2, 2, '#e8dcc0');
  px.outlined(() => { px.line(x + 2, y - 11, x - 8, y - (up ? 18 : 9), '#8a5730', 2); px.ellipse(x - 9, y - (up ? 19 : 9), 2, 2, '#d9c08d'); });
}

/** The next morning, in somebody's barn: three of them in the hay, more boots behind, and a cockerel. `s` from the cut. */
function morning(px, s) {
  px.rect(0, 0, px.W, 61, '#6b4a35');
  for (let i = 0; i < 9; i++) { px.rect(i * 12, 0, 1, 44, '#523726'); px.rect(i * 12 + 1, 0, 1, 44, '#7d5840'); }
  px.outlined(() => px.rect(62, 2, 38, 27, '#ffe9b8'));
  px.rect(62, 15, 38, 7, '#ffd08a'); px.outlined(() => px.ellipse(72, 19, 5, 5, '#ffb347')); px.rect(62, 22, 38, 7, '#8fbf6a'); px.rect(62, 22, 38, 1, '#a9d584');
  px.rect(60, 29, 42, 2, '#8a5f44');
  const crow = s > 1.45 && s < 2.3, under = ease(s, 1.65, 2.0) * 21, jolt = s > 1.45 && s < 1.7 ? 2 : 0;
  // boots sticking out of the hay behind
  px.rect(0, 38, px.W, 23, '#c48f2c');
  for (let i = 0; i < 4; i++) { const x = 6 + i * 15, kick = R(Math.sin(s * 5 + i * 2) * (i === 2 ? 1 : 0)); boot(px, x + kick, 32 - jolt, -1); boot(px, x + 6 + kick, 32 - jolt, 1); }
  hay(px, 38, 1, 5);
  cock(px, 84, 27, crow);
  if (crow) for (let i = 0; i < 3; i++) px.rect(58 - i * 4, 7 - i, 1, 7 + i * 2, '#fff6dd');
  // three heads, each with a wet cloth on it
  [[17, 0], [49, 1], [82, 2]].forEach(([x, n]) => sore(px, x, 44 + under - jolt, n, s, crow));
  hay(px, 57, 2, 6);
  px.label('day 2', 14, 6);
  if (s < 1.3) for (let i = 0; i < 3; i++) { const u = (s * 0.7 + i / 3) % 1; zed(px, 62 + i * 3 + u * 4 - 26, 34 - u * 16, 3 + (i % 2)); }
}

function hay(px, y, seed, high) {
  px.rect(0, y + 3, px.W, 61, seed === 2 ? '#d9a93f' : '#c48f2c');
  for (let i = 0; i < 80; i++) { const x = some(i + seed * 70) * 112 - 3; px.line(x, y + 7, x + some(i + 7) * 6 - 3, y + 3 - some(i + seed) * high, ['#e8bf5a', '#f0cd6e', '#d39c34'][i % 3]); }
}

/** A soldier the morning after: his face, the wrong colour, and a wet cloth on his head. */
function sore(px, x, y, n, s, awake) {
  x = R(x); y = R(y);
  const [skin, dark, hair] = [['#dcd09a', '#b5a66c', '#5b3a29'], ['#e6d9a6', '#bfae74', '#b5702f'], ['#cbbd86', '#a3925c', '#2f2320']][n], breathe = R(Math.sin(s * 2.5 + n) * 0.6);
  px.outlined(() => { px.ellipse(x, y + breathe, 11, 10, skin); px.ellipse(x - 11, y + 2 + breathe, 2, 3, skin); px.ellipse(x + 11, y + 2 + breathe, 2, 3, dark); });
  y += breathe;
  px.ellipse(x + 8, y + 2, 3, 6, dark); px.ellipse(x, y + 1, 9, 8, skin);
  for (const i of [-5, 4]) {
    if (awake) { px.ellipse(x + i, y, 2, 3, '#ffffff'); px.rect(x + i, y, 1, 2, K); px.rect(x + i - 1, y + 4, 3, 1, '#c9785a'); }
    else { px.rect(x + i - 2, y + 1, 5, 1, K); px.rect(x + i - 1, y + 3, 3, 1, dark); }
  }
  px.rect(x - 1, y + 2, 2, 3, dark);
  if (n === 1) px.rect(x - 5, y + 5, 11, 2, hair);
  if (awake) px.outlined(() => px.ellipse(x, y + 8, 2, 1, '#7a2f33')); else { for (let i = -3; i <= 3; i++) px.set(x + i, y + 7 + (Math.abs(i) % 2), '#8a4a3a'); }
  px.outlined(() => { px.poly([[x - 11, y - 5], [x - 8, y - 11], [x + 7, y - 11], [x + 12, y - 4], [x + 12, y + 1], [x + 8, y - 4]], '#eef4fa'); });
  px.line(x - 8, y - 8, x + 9, y - 8, '#8fb6e0'); px.rect(x + 10, y - 3, 2, 3, '#b9cbe0');
  const drip = (s * 1.3 + n * 0.3) % 1; px.rect(x + 11, y + 2 + drip * 8, 1, 2, '#8fd0f5');
}

function zed(px, x, y, n) { px.rect(x, y, n, 1, '#fff6dd'); px.line(x + n - 1, y, x, y + n, '#fff6dd'); px.rect(x, y + n, n, 1, '#fff6dd'); }

function boot(px, x, y, way) {
  px.outlined(() => { px.rect(x, y + 1, 3, 8, '#d9dbe4'); px.rect(x, y - 3, 3, 5, '#4a3327'); px.rect(x - (way < 0 ? 1 : 0), y - 5, 4, 3, '#5f4433'); });
  px.rect(x - (way < 0 ? 1 : 0), y - 5, 4, 1, '#2b1f1a');
}

function cock(px, x, y, crow) {
  const h = crow ? -3 : 0;
  px.outlined(() => {
    px.poly([[x + 4, y - 6], [x + 14, y - 16], [x + 15, y - 6], [x + 9, y - 1]], '#2f7a6a'); px.ellipse(x + 2, y - 6, 8, 5, '#c9622f');
    px.poly([[x - 7, y - 5], [x - 7, y - 16 + h], [x - 1, y - 17 + h], [x + 4, y - 7]], '#e8923a'); px.ellipse(x - 5, y - 17 + h, 4, 3, '#e8923a');
    px.rect(x - 7, y - 23 + h, 2, 3, '#e2483d'); px.rect(x - 4, y - 24 + h, 2, 4, '#e2483d'); px.rect(x - 1, y - 22 + h, 2, 3, '#e2483d'); px.rect(x - 8, y - 14 + h, 2, 4, '#e2483d');
    if (crow) { px.poly([[x - 8, y - 19 + h], [x - 14, y - 22 + h], [x - 9, y - 17 + h]], '#ffd23f'); px.poly([[x - 8, y - 16 + h], [x - 13, y - 13 + h], [x - 8, y - 15 + h]], '#ffd23f'); } else px.poly([[x - 9, y - 18], [x - 13, y - 16], [x - 9, y - 15]], '#ffd23f');
    px.line(x, y - 1, x, y + 2, '#ffd23f'); px.line(x + 4, y - 1, x + 4, y + 2, '#ffd23f');
  });
  px.ellipse(x + 3, y - 6, 4, 2, '#a84a24'); px.rect(x - 6, y - 18 + h, 2, crow ? 1 : 2, K);
}

/**
 * One of them close to, his chin on y: `cold` how blue he is and how long his icicles are (0 to 1), `eyes` 'open', 'shut' or 'side',
 * `grin` for somebody among friends, `up` how far his hat is lifted off his head.
 */
function face(px, x, y, { look = 0, dress = BLUE, cold = 0, eyes = 'open', side = 0, grin = false, up = 0, shake = 0 } = {}) {
  x = R(x + shake); y = R(y);
  const warm = [['#f0bd95', '#d8946a', '#5b3a29'], ['#f6cda8', '#dda078', '#c8702f'], ['#c98a5f', '#a86c46', '#2f2320'], ['#f3c39c', '#d99770', '#d9a441']][look], blue = ['#b5cbe6', '#8ea9cc'];
  const skin = cold > 0.5 ? blue[0] : warm[0], dark = cold > 0.5 ? blue[1] : warm[1], hair = warm[2];
  px.outlined(() => {   // his coat, its collar and buttons
    px.poly([[x - 16, y + 30], [x - 15, y + 8], [x - 8, y + 2], [x + 8, y + 2], [x + 15, y + 8], [x + 17, y + 30]], dress.coat);
  });
  px.poly([[x + 8, y + 3], [x + 15, y + 8], [x + 17, y + 30], [x + 10, y + 30]], dress.dark); px.line(x - 13, y + 9, x - 14, y + 29, dress.light);
  px.rect(x - 7, y + 1, 14, 4, dress.trim); px.rect(x, y + 1, 1, 4, dress.dark);
  for (const j of dress.feathers ? [9] : [9, 15, 21]) { px.rect(x - 4, y + j, 2, 2, '#ffd86a'); px.rect(x + 4, y + j, 2, 2, '#ffd86a'); }
  px.outlined(() => { px.ellipse(x, y - 9, 11, 11, skin); px.ellipse(x - 12, y - 8, 2, 3, skin); px.ellipse(x + 12, y - 8, 2, 3, dark); });
  px.ellipse(x + 9, y - 8, 2, 7, dark); px.rect(x - 11, y - 15, 2, 5, hair); px.rect(x + 10, y - 15, 2, 5, hair);
  px.ellipse(x - 7, y - 4, 2, 2, cold > 0.5 ? '#9cb4dd' : '#ee9a7a'); px.ellipse(x + 7, y - 4, 2, 2, cold > 0.5 ? '#9cb4dd' : '#ee9a7a');
  for (const i of [-5, 4]) {
    if (eyes === 'shut') { px.rect(x + i - 2, y - 9, 5, 1, K); px.set(x + i - 2, y - 8, K); px.set(x + i + 2, y - 8, K); }
    else { px.ellipse(x + i, y - 9, 2, 3, '#ffffff'); px.rect(x + i + side, y - 10, 2, 3, K); }
    px.rect(x + i - 2, y - 14, 5, 1, hair);
  }
  px.ellipse(x, y - 5, 1, 2, dark);
  if (grin) { px.outlined(() => px.poly([[x - 5, y - 2], [x + 5, y - 2], [x + 3, y + 1], [x - 3, y + 1]], '#ffffff')); }
  else if (cold > 0.5) for (let i = -4; i <= 4; i++) px.set(x + i, y - 1 + ((i + 20 + (Math.abs(shake) > 0.5 ? 1 : 0)) % 2), K);
  else px.rect(x - 2, y, 5, 1, '#8a4a3a');
  if (look % 2 || cold) { px.outlined(() => px.poly([[x - 8, y - 2], [x - 3, y - 5], [x + 3, y - 5], [x + 8, y - 2], [x + 3, y - 3], [x - 3, y - 3]], hair)); }
  for (const [i, n] of [[-8, 5], [-6, 3], [7, 4], [8, 6]]) if (cold > 0.4) px.rect(x + i, y - 2, 1, R(n * cold), '#eaf7ff');
  bigHat(px, x, y - 17 - up, dress, cold);
}

/** A hat big enough to see: its brim on y. */
function bigHat(px, x, y, dress, snow = 0) {
  x = R(x); y = R(y);
  px.outlined(() => {
    if (dress.feathers) {
      px.poly([[x + 6, y - 6], [x + 9, y - 15], [x + 18, y - 17], [x + 24, y - 10], [x + 22, y + 1], [x + 16, y - 4]], '#2f6b52');
      px.poly([[x - 9, y - 1], [x - 8, y - 10], [x + 8, y - 10], [x + 9, y - 1]], '#2b2e3a'); px.poly([[x - 15, y - 1], [x + 14, y - 1], [x + 11, y + 2], [x - 12, y + 2]], '#20222c');
    } else {
      px.poly([[x - 11, y], [x - 10, y - 12], [x + 10, y - 12], [x + 11, y]], dress.hat); px.poly([[x - 12, y], [x + 12, y], [x + 9, y + 3], [x - 9, y + 3]], K);
    }
  });
  if (dress.feathers) {
    px.rect(x - 8, y - 4, 17, 2, '#3f9a4e'); px.line(x + 9, y - 12, x + 20, y - 13, '#5fa887'); px.line(x + 9, y - 8, x + 21, y - 6, '#1f4a3c'); px.line(x + 11, y - 10, x + 22, y - 9, '#4a8a6c'); px.line(x + 14, y - 15, x + 19, y - 15, '#7cc0a0'); px.ellipse(x - 5, y - 3, 2, 2, '#ffd86a');
  } else { px.rect(x - 10, y - 12, 20, 2, dress.light); px.rect(x - 11, y - 3, 22, 2, dress.trim); px.outlined(() => px.ellipse(x, y - 7, 2, 2, '#ffd86a')); px.rect(x + 7, y - 10, 3, 7, dress.dark); }
  if (snow > 0.3) { const h = R(snow * 4); px.outlined(() => px.poly([[x - 11, y - 12], [x - 7, y - 12 - h], [x + 6, y - 13 - h], [x + 11, y - 12]], '#ffffff'), '#9db6d6'); }
}

/** On the mountain: one of them on guard. It is August. */
function frozen(px, s) {
  const storm = ease(s, 1.9, 2.7), shake = storm > 0.5 ? (Math.sin(s * 45) > 0 ? 1 : 0) : 0;
  bands(px, 0, storm > 0.5 ? [[15, '#8fa5c4'], [15, '#a3b7d2'], [31, '#b9cadf']] : SKY.concat([[24, '#d9eff2']]));
  mountain(px, 60, 6, 61, 46, ROCK, 0.5); mountain(px, 100, 14, 61, 34, ['#8ea0bd', '#7587a8', '#ffffff', '#d5e2f2'], 0.45);
  px.poly([[0, 61], [0, 50], [40, 46], [107, 52], [107, 61]], storm > 0.3 ? '#ffffff' : '#79ad5b'); px.poly([[40, 46], [107, 52], [107, 53], [40, 47]], storm > 0.3 ? '#d5e2f2' : '#94c46f');
  // the month, on a post, for whoever doubts it
  px.outlined(() => { px.rect(86, 30, 3, 31, '#8a5a34'); px.rect(72, 19, 32, 15, '#fffaf0'); }); px.rect(72, 19, 32, 4, '#d8423c'); px.rect(87, 34, 1, 27, '#a9713f');
  if (storm > 0.5) { px.rect(71, 16, 34, 2, '#ffffff'); px.rect(72, 15, 20, 1, '#ffffff'); }
  px.label('AUGUST', 88, 28);
  if (storm > 0) snowfall(px, s, R(storm * 40), -90, 30, '#e8f1fb');
  face(px, 26, 42, { look: 1, cold: storm, shake, eyes: s > 1.1 && s < 1.25 ? 'shut' : 'open', side: s > 3.3 ? 1 : 0 });
  // his rifle: wood and iron, until the ice has climbed it
  const ice = ease(s, 3.35, 4.15), tap = s > 4.3 ? Math.min(1, (s - 4.3) * 3) : 0, gx = 50 + shake;
  px.outlined(() => { px.rect(gx, 26, 4, 33, '#7a4e2e'); px.rect(gx + 1, 4, 2, 24, '#9aa1b3'); px.rect(gx - 1, 40, 2, 4, '#5a5f70'); });
  px.rect(gx + 1, 28, 1, 30, '#a9713f');
  if (ice > 0) {
    const top = R(60 - ice * 58);
    px.outlined(() => { for (let j = top; j < 60; j++) { const w = 3 + R(some(Math.floor(j / 4)) * 3), dx = R(some(Math.floor(j / 4) + 30) * 2); px.rect(gx - 2 - dx, j, w + 5, 1, '#bfe6fa'); } }, '#5f93bd');
    for (let j = top; j < 60; j += 1) { px.rect(gx - 1, j, 1, 1, '#ffffff'); if (j % 5 < 3) px.rect(gx + 3, j, 1, 1, '#93c9ea'); }
    for (const [i, j, n] of [[-4, 30, 7], [6, 22, 6], [-3, 48, 8], [7, 42, 9]]) if (j > top) px.rect(gx + i, j, 1, R(n * ice), '#eaf7ff');
  }
  px.outlined(() => { px.ellipse(gx + 1, 46, 5, 4, '#c9a27a'); px.poly([[gx - 3, 43], [34, 50], [34, 58], [gx - 2, 50]], BLUE.coat); });   // his mitten
  for (let k = 0; k < 3; k++) px.rect(gx - 2 + k * 3, 43, 1, 4, '#8a6a4a');
  if (tap) for (let i = 0; i < 5; i++) px.rect(gx + 3 + (i - 2) * 5 * tap, 6 + tap * tap * 50 + i, 2, 3, '#eaf7ff');
  // a butterfly, as it is August
  if (s < 3.5) {
    const cold = s > 2.3, u = clamp(s / 1.5), bx = lerp(100, gx + 2, u) + Math.sin(s * 3) * 5 * (1 - u), by = cold ? 3 + Math.max(0, s - 2.5) ** 2 * 60 : lerp(12, 3, u) + Math.sin(s * 7) * 3 * (1 - u), open = cold ? 2 : Math.sin(s * 16) > 0 ? 3 : 1;
    if (cold) px.outlined(() => px.rect(bx - 4, by - 4, 9, 8, '#bfe6fa'), '#5f93bd');
    px.outlined(() => { px.rect(bx - open, by - 3, open, 3, '#f2a63a'); px.rect(bx + 1, by - 3, open, 3, '#f2a63a'); px.rect(bx - open, by, open, 2, '#e2783a'); px.rect(bx + 1, by, open, 2, '#e2783a'); px.rect(bx, by - 3, 1, 5, K); }, cold ? '#5f93bd' : K);
  }
  if (storm > 0) snowfall(px, s + 7, R(storm * 24), -120, 36, '#ffffff');
}

/** Everybody waiting behind a wall of snow, and what came. `s` from the cut. */
function goat(px, s) {
  bands(px, 0, [[13, '#8ec9ea'], [13, '#a5d6ee'], [20, '#d9eff2']]);
  mountain(px, 20, 4, 40, 34, ROCK, 0.55); mountain(px, 82, 8, 40, 38, ROCK, 0.5);
  px.rect(0, 34, px.W, 27, '#eef5fb'); px.rect(0, 34, px.W, 1, '#ffffff');
  const x = s < 1.0 ? lerp(-14, 48, ease(s, 0.05, 1.0)) : s < 1.6 ? 48 : lerp(48, 124, ease(s, 1.6, 2.7)), walking = s < 1.0 || s > 1.6;
  px.poly([[0, 34], [0, 30], [30, 27], [70, 30], [107, 27], [107, 34]], '#d5e2f2');
  aGoat(px, x, 34 - (walking ? Math.abs(Math.sin(s * 14)) * 2 : 0), s, walking);
  // the wall, and all their heads over it, going round together
  for (let i = 0; i < 7; i++) {
    const hx = 9 + i * 15, to = clamp((x - hx) / 14, -1, 1);
    px.outlined(() => { px.ellipse(hx, 45, 5, 6, FACE[i % 4]); px.rect(hx - 6, 36, 12, 4, BLUE.hat); px.rect(hx - 6, 39, 12, 1, BLUE.trim); px.rect(hx - 6, 36, 12, 1, BLUE.light); });
    for (const e of [-2, 2]) { px.rect(hx + e - 1 + R(to * 2), 43, 2, 3, '#ffffff'); px.rect(hx + e - 1 + R(to * 2) + (to > 0 ? 1 : 0), 44, 1, 2, K); }
    px.rect(hx - 1 + R(to * 2), 48, 3, 1, '#8a4a3a');
    px.rect(hx - 5, 34, 10, 2, '#ffffff');
  }
  px.poly([[0, 61], [0, 52], [14, 50], [40, 52], [66, 50], [92, 52], [107, 50], [107, 61]], '#ffffff');
  px.poly([[0, 61], [0, 57], [30, 56], [70, 58], [107, 56], [107, 61]], '#d5e2f2');
  for (let i = 0; i < 7; i++) { const hx = 13 + i * 15; px.line(hx, 53, hx + 1, 38, '#7a4e2e'); px.line(hx + 1, 38, hx + 1, 33, '#9aa1b3'); px.outlined(() => px.ellipse(hx - 9, 52, 2, 2, '#c9a27a')); }
  if (s > 1.05 && s < 1.6) px.label('meh', 84, 7);
}
const FACE = ['#f0bd95', '#f6cda8', '#c98a5f', '#f3c39c'];

function aGoat(px, x, y, s, walking) {
  x = R(x); y = R(y);
  const leg = walking ? R(Math.sin(s * 14) * 2) : 0;
  px.outlined(() => {
    for (const [i, k] of [[-6, leg], [-3, -leg], [4, -leg], [7, leg]]) px.rect(x + i + (k > 0 ? 1 : 0), y - 6, 2, 6 - Math.abs(k), '#cfc3b0');
    px.ellipse(x, y - 9, 10, 5, '#f4eee2'); px.rect(x - 11, y - 14, 3, 4, '#f4eee2');
    px.poly([[x + 6, y - 8], [x + 9, y - 18], [x + 14, y - 18], [x + 13, y - 8]], '#f4eee2'); px.ellipse(x + 14, y - 18, 5, 4, '#f4eee2'); px.rect(x + 17, y - 17, 4, 4, '#e6dcc8');
    px.line(x + 11, y - 22, x + 7, y - 28, '#a08c6e', 2); px.line(x + 7, y - 28, x + 4, y - 28, '#a08c6e', 1); px.poly([[x + 15, y - 13], [x + 19, y - 13], [x + 16, y - 8]], '#e6dcc8');
    px.rect(x + 8, y - 19, 3, 2, '#e6dcc8');
  });
  px.ellipse(x - 1, y - 7, 8, 2, '#d8cbb4'); px.rect(x + 15, y - 19, 2, 2, K); px.rect(x + 18, y - 14, 3, 1, '#8a6a5a');
}

/** Friends: him in the middle, an arm round everybody, and the man from the gate, who has to be sure. */
function friends(px, s) {
  px.rect(0, 0, px.W, 61, '#e9c98f'); px.rect(0, 0, px.W, 20, '#f2d9a6'); for (let i = 0; i < 6; i++) px.rect(8 + i * 19, 0, 2, 61, '#dcb878');
  for (let i = 0; i < 9; i++) { const y = 3 + Math.sin((i / 8) * Math.PI) * 6; px.outlined(() => px.poly([[i * 13 - 1, y], [i * 13 + 7, y], [i * 13 + 3, y + 7]], ['#2f4f9e', '#d8423c'][i % 2]), '#8a6a3a'); }
  const sway = Math.sin(s * 3.6) * 2.4, lift = ease(s, 2.2, 2.7) - ease(s, 3.9, 4.3), k = Math.abs(sway) > 1.2;
  face(px, 17 + sway, 44 - (k ? 1 : 0), { look: 3, grin: true, eyes: 'shut' });
  face(px, 79 + sway, 45 - (k ? 1 : 0), { look: 2, grin: true, eyes: s < 2.2 ? 'shut' : 'open', side: -1 });
  face(px, 48 + sway, 41, { look: 1, dress: GREY, grin: true, up: lift * 12, eyes: s > 2.4 && s < 4.1 ? 'open' : 'shut', side: s > 2.4 ? 1 : 0 });
  // arms round shoulders, and a mug each
  px.outlined(() => { px.poly([[24 + sway, 50], [36 + sway, 46], [36 + sway, 51], [25 + sway, 55]], GREY.coat); px.ellipse(23 + sway, 52, 3, 3, '#f6cda8'); });
  px.outlined(() => { px.poly([[60 + sway, 46], [72 + sway, 50], [71 + sway, 55], [60 + sway, 51]], GREY.coat); px.ellipse(73 + sway, 52, 3, 3, '#f6cda8'); });
  // a hand and a pencil come in and lift his hat, to look under it
  if (s > 1.7) {
    const come = ease(s, 1.7, 2.2) - ease(s, 4.3, 4.9), px0 = lerp(118, 63, come) + sway, py = 23 - lift * 12;
    px.outlined(() => { px.line(px0, py, px0 + 9, py + 2, '#f2b632', 2); px.ellipse(px0 + 12, py + 3, 4, 3, '#f2bf98'); px.poly([[px0 + 15, py], [px0 + 60, py + 6], [px0 + 60, py + 14], [px0 + 15, py + 6]], '#6d4a3a'); });
    px.set(px0 - 1, py, K);
  }
  px.label('new friend', 48 + R(sway), 54);
}

/** The army's hats, hung up for good, each on its own peg, and one more on a nail. */
function pegs(px, s) {
  const from = 71, pan = 210 * ease(s, 2.3, 5.05);   // the last eleven of them
  px.rect(0, 0, px.W, 61, '#d9c6a0'); px.rect(0, 44, px.W, 17, '#8a6a4a'); px.rect(0, 44, px.W, 1, '#a98660');
  for (let x = -((pan * 1) % 24); x < px.W; x += 24) { px.rect(x, 0, 1, 44, '#cbb68c'); px.rect(x, 45, 1, 16, '#74573b'); }
  px.outlined(() => px.rect(-2, 11, lerp(200, 200, 1), 5, '#a9713f')); px.rect(0, 11, px.W, 1, '#c98d55');
  const end = 16 + (80 - from) * 22 + 12 - pan;   // where the board stops: after the eightieth
  if (end < px.W) { px.rect(end, 9, px.W, 9, '#d9c6a0'); px.rect(end, 10, 1, 7, K); for (let x = -((pan * 1) % 24); x < px.W; x += 24) if (x > end) px.rect(x, 9, 1, 9, '#cbb68c'); }
  for (let n = from; n <= 81; n++) {
    const x = 16 + (n - from) * 22 - pan + (n === 81 ? 10 : 0);
    if (x < -30 || x > px.W + 30) continue;
    const extra = n === 81, hung = n - from < 5 ? clamp((s + 0.2 - (n - from) * 0.34) * 5) : 1;
    if (hung <= 0) { px.outlined(() => px.rect(x - 1, 13, 3, 4, '#ffd86a')); continue; }
    const swing = hung < 1 || n - from > 4 ? 0 : Math.sin((s - (n - from) * 0.34) * 9) * Math.max(0, 1.6 - (s - (n - from) * 0.34) * 1.6);
    if (extra) px.outlined(() => px.line(x, 12, x + 3, 9, '#9aa1b3', 2)); else px.outlined(() => px.rect(x - 1, 13, 3, 4, '#ffd86a'));
    const y = (extra ? 27 : 29) + (1 - hung) * 26;
    if (extra) bigHat(px, x - 2, y, GREY); else smallHat(px, x + swing, y);
    if (hung >= 1) number(px, n, x, 34, extra ? '#ffd23f' : '#fff6dd', 1);
    if (extra && s > 5.1) { const u = clamp((s - 5.1) * 3); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; if (u < 1) px.rect(x + Math.cos(a) * (16 + u * 10), 24 + Math.sin(a) * (11 + u * 8), 2, 2, '#ffd23f'); } }
  }
  if (s < 2.9) px.label('1868', 92, 52);
  if (s > 5.1) px.label('ahead by one', 36, 53);
  if (s > 5.5) clerk(moved(px, 0, R((1 - land(s, 5.5, 5.9)) * 62)), s, { look: s < 6.2 ? -1 : 1, down: 1, brow: s > 6.3 ? 3 : 0, blink: s > 6.55 && s < 6.7 });
}

function smallHat(px, x, y) {
  x = R(x);
  px.outlined(() => { px.poly([[x - 8, y], [x - 7, y - 11], [x + 7, y - 11], [x + 8, y]], BLUE.hat); px.rect(x - 9, y, 18, 2, K); });
  px.rect(x - 7, y - 11, 14, 2, BLUE.light); px.rect(x - 8, y - 3, 16, 2, BLUE.trim); px.rect(x + 5, y - 9, 2, 6, BLUE.dark); px.rect(x - 1, y - 8, 3, 3, '#ffd86a');
}

/** The army going by between the gate and the man who counts it: one every `gap` seconds from `from` to `till`, each `take` seconds on his way. */
function march(px, s, { from = 0, till = 4, gap = 0.115, take = 0.98, a = 8, b = 92 } = {}) {
  for (let k = Math.floor((till - from) / gap); k >= 0; k--) {
    const u = (s - from - k * gap) / take;
    if (u > 0 && u < 1) soldier(px, lerp(a, b, u), 54, s * 2.1 + k * 0.17, { look: k, way: b > a ? 1 : -1 });
  }
}

const SCENES = [
  // 1. In 1866, tiny Liechtenstein sent about eighty men to help Austria in a war.
  (s, px) => {
    atTheGate(px);
    march(px, s, { from: -0.75, till: 2.5 });
    // the last of them, late, and the wind has his hat: it comes down on the wrong head
    const x = 8 + ease(s, 2.75, 5.0) * 94, done = s > 3.2, fly = clamp((s - 3.35) / 1.25), landed = s > 4.6;
    if (s > 2.75) soldier(px, x, 54, s * 3.6, { look: 1, gun: false, hat: s < 3.35, arm: 'wave' });
    gate(px, done ? 80 : Math.floor(Math.min(79, 4 + (s / 3) ** 1.35 * 75)), done ? '#ffd23f' : '#fff6dd');
    clerk(px, s, { look: s > 5.35 ? 1 : -1, tick: s < 4.6 ? s : 0, brow: s > 3.3 && s < 4.6 ? 2 : landed && s < 5.1 ? 3 : 0, blink: (s > 1.6 && s < 1.72) || (s > 4.6 && s < 4.95) || (s > 5.8 && s < 5.92) });
    if (s > 3.35 && fly < 0.55) px.outlined(() => hatOn(px, lerp(30, 88, fly), 33 - Math.sin(fly * 2.2) * 26, 1, BLUE));
    else if (fly >= 0.55) smallHat(px, lerp(62, 88, (fly - 0.55) / 0.45), fly < 1 ? lerp(6, 15, ((fly - 0.55) / 0.45) ** 2) : 15);
    px.label('1866', 45, 5);
  },
  // 2. On day one, they were thrown a party. Day two was cancelled.
  (s, px) => (s < 2.7 ? party(px, s) : morning(px, s - 2.7)),
  // 3. They had a mountain to guard. It was August, and their rifles froze. Nobody came.
  (s, px) => (s < 4.7 ? frozen(px, s) : goat(px, s - 4.7)),
  // 4. The story goes that back home, somebody counted. Seventy-nine. Eighty. Eighty-one.
  (s, px) => {
    atTheGate(px);
    march(px, s, { from: -0.7, till: 2.55, a: 100, b: 12 });
    if (s > 2.35) soldier(px, 100 - ease(s, 2.35, 3.45) * 88, 54, s * 2.1, { look: 2, way: -1 });
    if (s > 2.8) soldier(px, 100 - ease(s, 2.75, 3.95) * 88, 54, s * 2.1 + 0.3, { look: 3, way: -1 });
    const x = s < 5.0 ? lerp(74, 51, ease(s, 4.1, 5.0)) : s < 6.1 ? 51 : lerp(51, 10, ease(s, 6.1, 7.6)), still = s > 5.0 && s < 6.1;
    if (s > 4.1) soldier(px, x, 54, still ? 0 : s * 1.9, { look: 1, way: -1, dress: GREY, gun: false, pack: false, arm: 'wave', bow: still });
    const n = s > 4.6 ? 81 : s > 3.8 ? 80 : s > 3.35 ? 79 : Math.min(78, Math.floor(4 + (s / 3.3) ** 1.2 * 75));
    gate(px, n, n === 81 ? '#ffd23f' : n === 80 ? '#a6e88a' : '#fff6dd', 'back');
    clerk(px, s, { look: s > 3.95 && s < 4.4 ? 0 : s > 6.3 ? 1 : -1, tick: s < 3.95 ? s : 0, down: ease(s, 3.95, 4.35), brow: s > 4.7 ? 3 : 0, blink: (s > 1.7 && s < 1.85) || (s > 5.2 && s < 5.32) || (s > 5.45 && s < 5.57) });
  },
  // 5. They'd made a friend. An Austrian officer really was sent to see them home.
  (s, px) => friends(px, s),
  // 6. Within two years, the country gave up its army for good. It quit while it was ahead. By one.
  (s, px) => pegs(px, s)
];

/** Its pictures go on through the moment after each line, as the player does, and are drawn oftener than an answer's, as so much in them moves. */
export const after = 1.15, pace = 12;
export const draw = (scene, t, px) => SCENES[scene](px.seconds, px);
