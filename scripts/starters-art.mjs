// Draws the four ways to begin beside the box of somebody signed in (STARTERS in service/front.mjs): one big moving picture each, drawn as a drawn
// answer is (answers/grid.mjs) and kept as the scenes of reels/starters. Run: npm run starters-art
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { momentsOf } from '../answers/grid.mjs';
import { LETTERS, written } from '../src/drawn.js';

/** Each picture's scene: its title, how many seconds it goes on for before it rests, and what it shows. Nobody hears its line, which is there because a reel has one: a new one would have to be recorded. */
export const SCENES = [
  { title: 'A letter', shows: letter, seconds: 5, say: 'A letter lands on the mat, and I have a question about it now.' },
  { title: 'Homework', shows: homework, seconds: 5, say: 'This book is about volcanoes, and I have it now.' },
  { title: 'Work', shows: work, seconds: 5, say: 'The boss sends the plan over to everybody, and it is done now.' },
  { title: 'Wonder', shows: wonder, seconds: 5, say: 'Every night I look up and ask myself why the stars twinkle.' }
];

const K = '#1a1a24', WH = '#ffffff', R = Math.round;
const RED = ['#94282c', '#d8433e', '#f28470'], YEL = ['#c07f1e', '#f2b632', '#ffd96e'];
const DEEP = ['#4a2a1a', '#6f4229', '#8d5a3a', '#a9744f'], WOOD = ['#5b351c', '#8a5530', '#a8703f', '#c08a54'];

// letters and figures three wide and five high
const GLYPH = { A: ['111', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['111', '100', '101', '101', '111'], H: ['101', '101', '111', '101', '101'], L: ['100', '100', '100', '100', '111'], O: ['111', '101', '101', '101', '111'], P: ['111', '101', '111', '100', '100'], R: ['110', '101', '110', '101', '101'], C: ['111', '100', '100', '100', '111'], N: ['110', '101', '101', '101', '101'], S: ['111', '100', '111', '001', '111'], V: ['101', '101', '101', '101', '010'], Y: ['101', '101', '010', '010', '010'], X: ['101', '101', '010', '101', '101'], '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'], '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'], '=': ['000', '111', '000', '111', '000'] };

const ASK = ['.#####.', '##...##', '##...##', '....##.', '...##..', '...##..', '.......', '...##..', '...##..'];

function toolsOf(px) {
  const rr = (x, y, w, h, r, c) => {
    for (let i = 0; i < r; i++) { const ins = R(r - Math.sqrt(r * r - (r - i - 0.5) ** 2)); px.rect(x + ins, y + i, w - 2 * ins, 1, c); px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c); }
    px.rect(x, y + r, w, h - 2 * r, c);
  };
  const cap = (x0, y0, r0, x1, y1, r1, c) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c); px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1], [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  };
  const write = (words, x, y, c, k = 1) => { for (const l of words) { const rows = GLYPH[l]; if (rows) rows.forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') px.rect(x + i * k, y + j * k, k, k, c); })); x += (l === ' ' ? 2 : (rows?.[0].length ?? 3) + 1) * k; } };
  return { rr, cap, write };
}

// 1. A letter held up close, and what it says to anybody who has had one
function letter(t, px) {
  const { rr, write } = toolsOf(px), dip = Math.sin(t * Math.PI * 2) > 0.5 ? 1 : 0;
  px.rect(0, 0, 107, 61, '#3f7f86'); for (let x = 3; x < 107; x += 12) px.rect(x, 0, 5, 61, '#37737a');
  // the page, and the coat of arms every such page has
  px.outlined(() => px.rect(10, 2 + dip, 87, 62, '#fffaf0'), K); px.rect(94, 2 + dip, 3, 62, '#e4dccb');
  px.outlined(() => { rr(48, 4 + dip, 11, 8, 2, YEL[1]); px.poly([[48, 10 + dip], [59, 10 + dip], [53.5, 15 + dip]], YEL[1]); }, K); px.rect(49, 5 + dip, 3, 5, YEL[2]); px.rect(53, 5 + dip, 1, 8, RED[1]); px.rect(49, 8 + dip, 9, 1, RED[1]);
  px.rect(20, 6 + dip, 20, 1, '#9a93a5'); px.rect(20, 9 + dip, 15, 1, '#9a93a5'); px.rect(70, 6 + dip, 15, 1, '#9a93a5'); px.rect(74, 9 + dip, 11, 1, '#9a93a5');
  // it comes as it is read, one after another, as they do
  const said = 1 + Math.floor(Math.min(0.999, t / 0.82) * 6);
  for (let i = 0; i < said; i++) { const x = 21 + (i % 2) * 35, y = 18 + dip + Math.floor(i / 2) * 14; write('BLAH', x, y, i === said - 1 && t < 0.82 ? RED[1] : '#2b2f45', 2); }
  // two hands
  for (const side of [0, 1]) {
    const at = (x) => (side ? 106 - x : x), box = (x, y, w, h, r, c) => rr(side ? 107 - x - w : x, y, w, h, r, c);
    px.outlined(() => { box(-11, 33 + dip, 18, 30, 6, DEEP[1]); }, K); box(-11, 34 + dip, 16, 28, 6, DEEP[2]);
    px.outlined(() => { box(1, 33 + dip, 17, 8, 4, DEEP[2]); }, K); box(3, 34 + dip, 12, 3, 1, DEEP[3]); box(12, 35 + dip, 5, 4, 1, '#e8bfa0'); px.rect(at(5), 40 + dip, 1, 1, DEEP[1]);
  }
}

// 2. A page all about volcanoes, and who is lying on it
function homework(t, px) {
  const { rr, cap, write } = toolsOf(px), GR = ['#4b5061', '#737a8f', '#9aa2b5', '#c5cbd8'], breath = Math.sin(t * Math.PI * 4) > 0 ? 1 : 0;
  // the page, right up close, ruled, with its red margin
  px.rect(0, 0, 107, 61, '#fffaf0'); for (let y = 15; y < 61; y += 7) px.rect(0, y, 107, 1, '#c9dcef'); px.rect(6, 0, 1, 61, '#f0a0a8');
  write('VOLCANOES', 18, 3, '#3a57a8', 2);
  // one of them, in felt pen, going off
  const puff = (x, y, r) => { px.ellipse(x, y, r, r, '#b9c3d8'); }, up = (t * 12) % 4;
  puff(79, 19 - up * 0.5, 2.6); puff(84, 18, 3); puff(89, 20 - up * 0.4, 2.4);
  px.poly([[79, 25], [89, 25], [104, 52], [62, 52]], '#a8703f'); for (let i = 0; i < 7; i++) px.line(80 - i * 2.4, 27 + i * 3.4, 72 - i * 2, 50, '#8a5530', 1); for (let i = 0; i < 5; i++) px.line(89 + i * 2.6, 28 + i * 4.4, 94 + i * 2, 50, '#8a5530', 1);
  px.poly([[79, 25], [89, 25], [91, 31], [95, 41], [90, 38], [87, 45], [84, 34], [80, 40], [77, 32]], RED[1]); px.line(82, 26, 82, 32, YEL[1], 1); px.line(87, 26, 89, 35, YEL[1], 1);
  [[0, 77, 22], [1, 84, 24], [2, 91, 22]].forEach(([n, x, y]) => { const f = (t * 3 + n / 3) % 1; px.rect(R(x + (n - 1) * f * 9), R(y - Math.sin(f * Math.PI) * 9), 2, 2, n === 1 ? YEL[1] : RED[1]); });
  // the cat, on the rest of it; its tail is all of it that moves, and it goes where it likes
  const wag = R(Math.sin(t * Math.PI * 4) * 3), tail = (r, c, dy = 0) => { cap(70, 57 + dy, r, 86, 55 + dy, r, c); cap(86, 55 + dy, r, 97, 50 - wag + dy, r * 0.9, c); };
  px.outlined(() => tail(3.4, GR[1]), K); tail(2, GR[2], -0.6);
  px.outlined(() => { px.ellipse(51, 53 - breath * 0.6, 27, 14 + breath * 0.6, GR[1]); px.ellipse(30, 43, 17, 14, GR[1]); px.poly([[15, 37], [15, 19], [27, 30]], GR[1]); px.poly([[45, 37], [44, 19], [32, 30]], GR[1]); }, K);
  px.ellipse(50, 50 - breath * 0.6, 24, 10, GR[2]); px.ellipse(52, 44 - breath, 15, 4, GR[3]);
  [[57, 39], [64, 41], [70, 45]].forEach(([x, y], i) => { px.line(x, y - breath, x + 2 + i, y + 8, GR[0], 2); });
  px.ellipse(30, 42, 15, 12, GR[2]); px.poly([[17, 33], [17, 23], [24, 30]], '#e8a3a8'); px.poly([[43, 33], [42, 23], [36, 30]], '#e8a3a8');
  [[27, 28], [30, 27], [33, 28]].forEach(([x, y]) => px.rect(x, y, 1, 5, GR[0]));
  // a look that says no
  const shut = t > 0.42 && t < 0.52, off = t > 0.6 ? 1 : 0;
  for (const x of [23, 37]) { if (shut) px.rect(x - 4, 42, 8, 1, K); else { px.outlined(() => px.ellipse(x, 41.5, 3.6, 3, '#e6d15a'), K); px.rect(x - 1 + off, 39, 2, 6, K); px.rect(x - 5, 38, 10, 2, GR[1]); } }
  px.ellipse(30, 49, 7, 4.5, GR[3]); px.rect(28, 46, 4, 2, '#d77f88'); px.rect(29, 48, 2, 1, '#d77f88'); px.line(30, 49, 26, 51, K, 1); px.line(30, 49, 34, 51, K, 1);
  [[14, 47, 5, 46, GR[0]], [14, 50, 5, 51, GR[0]], [46, 47, 55, 46, WH], [46, 50, 55, 51, WH]].forEach(([a, b, c, d, of]) => px.line(a, b, c, d, of, 1));
  // two paws, right on the page
  [[22, 58], [42, 58]].forEach(([x, y]) => { px.outlined(() => rr(x - 7, y - 4, 14, 10, 4, GR[3]), K); px.rect(x - 2, y + 1, 1, 4, GR[1]); px.rect(x + 2, y + 1, 1, 4, GR[1]); });
}

// 3. A page of it, and how many there are
function work(t, px) {
  const { rr, write } = toolsOf(px), page = Math.min(4, Math.floor(t * 4.6)), into = t * 4.6 - page, slide = page < 4 && into > 0.72 ? (into - 0.72) / 0.28 : 0;
  px.rect(0, 0, 107, 61, '#2c3d5c'); px.rect(0, 0, 107, 30, '#33476a'); [[6, 5, 14], [24, 11, 9], [88, 4, 15]].forEach(([x, y, h]) => { px.rect(x, y, 10, h, '#3e5680'); px.rect(x + 2, y + 2, 2, 2, YEL[1]); px.rect(x + 6, y + 5, 2, 2, '#5f79a6'); });
  px.rect(0, 52, 107, 9, WOOD[2]); px.rect(0, 52, 107, 1, WOOD[3]); px.rect(0, 58, 107, 1, WOOD[1]);
  // a screen, right up close
  px.outlined(() => { rr(7, 2, 76, 48, 3, '#c3c9d2'); }, K); px.outlined(() => px.rect(10, 5, 70, 41, '#e8edf4'), K);
  px.outlined(() => px.poly([[2, 50], [88, 50], [94, 56], [-4, 56]], '#a7afbb'), K); px.rect(4, 51, 82, 1, '#d8dde4'); for (let x = 8; x < 82; x += 5) px.rect(x, 53, 3, 1, '#6d7584');
  // the document going by
  const off = R(slide * 38);
  for (const [dy, n] of [[-off, page], [38 - off, page + 1]]) {
    const y = 7 + dy, row = (at, w, c, h = 1) => { for (let j = 0; j < h; j++) if (y + at + j >= 5 && y + at + j < 46) px.rect(17, y + at + j, w, 1, c); };
    for (let j = 0; j < 36; j++) if (y + j >= 5 && y + j < 46) px.rect(13, y + j, 61, 1, WH);
    row(3, [30, 24, 36, 20, 28][n % 5], '#3a57a8', 2);
    [51, 53, 47, 52, 44, 53].forEach((w, i) => row(8 + i * 3, w - ((n * 7 + i * 5) % 9), '#a7afbb'));
  }
  px.rect(76, 5, 4, 41, '#ccd3de'); px.rect(76, 6 + page, 4, 2, '#6d7584');
  // where you are in it
  px.outlined(() => rr(14, 30, 59, 14, 2, K), WH); write(`${page + 1} OF 412`, 17, 32, YEL[2], 2);
  // and the tea that has gone cold over it
  px.outlined(() => { rr(97, 37, 9, 10, 3, RED[1]); }, K); px.rect(98, 40, 5, 4, '#33476a'); px.outlined(() => rr(86, 32, 15, 21, 2, RED[1]), K); px.rect(87, 33, 3, 18, RED[2]); px.rect(97, 33, 3, 19, RED[0]); px.outlined(() => px.ellipse(93, 32.5, 7, 2, '#7a4a2a'), K);
  if (t < 0.5) for (const [x, k] of [[91, 0], [95, 1.6]]) for (let j = 0; j < 9; j++) if ((j + R(t * 16)) % 9 < R(6 - t * 10)) px.rect(x + R(Math.sin(j * 0.9 + k + t * 9)), 28 - j, 1, 1, '#dfe7f2');
}

// 4. Seven minutes past three, and wide awake
function wonder(t, px) {
  const { rr, write } = toolsOf(px), N = ['#101428', '#1b2140', '#262e58', '#343f74'];
  px.rect(0, 0, 107, 61, N[1]); for (let x = 5; x < 107; x += 14) px.rect(x, 0, 1, 40, N[2]);
  // the window
  px.outlined(() => px.rect(4, 2, 25, 25, '#0c1230'), '#4c5a94'); px.ellipse(18, 11, 5.4, 5.4, '#f4eccb'); px.ellipse(20.4, 9.4, 4.8, 4.8, '#0c1230'); [[8, 6], [10, 17], [25, 20]].forEach(([x, y], i) => px.rect(x, y, 1, 1, Math.floor(t * 9 + i) % 3 ? '#f4eccb' : '#6a75a8')); px.rect(16, 2, 1, 25, '#4c5a94'); px.rect(4, 14, 25, 1, '#4c5a94');
  // the clock says so
  px.rect(82, 46, 25, 15, '#3a2430'); px.rect(82, 45, 25, 2, '#5a3a48');
  px.outlined(() => rr(77, 31, 29, 15, 2, '#2a2d3d'), K); px.rect(79, 33, 25, 11, '#140a12'); write('3', 80, 34, '#ff5a4a', 2); if (Math.floor(t * 10) % 2 === 0) { px.rect(87, 36, 1, 2, '#ff5a4a'); px.rect(87, 40, 1, 2, '#ff5a4a'); } write('07', 89, 34, '#ff5a4a', 2);
  // the pillow, and a head on it that is not asleep
  px.outlined(() => rr(14, 21, 64, 26, 9, '#8f9cc9'), K); rr(16, 22, 58, 20, 8, '#a9b5dc');
  px.outlined(() => { px.ellipse(46, 23, 19, 12, '#1d1420'); px.ellipse(29, 31, 5.5, 9, '#1d1420'); px.ellipse(63, 31, 5.5, 9, '#1d1420'); }, K); [[35, 17], [43, 14], [52, 14], [59, 19], [29, 27], [63, 27]].forEach(([x, y]) => px.ellipse(x, y, 2.6, 1.6, '#3a2a3e'));
  px.outlined(() => px.ellipse(46, 36, 16.5, 16, '#8c5a48'), K); px.ellipse(45, 35, 15, 14, '#a56e55'); px.ellipse(40, 27, 6, 3, '#b9826a');
  const look = t < 0.2 ? 0 : t < 0.42 ? -2 : t < 0.62 ? 2 : 0, up = t > 0.62 ? -2 : 0, shut = (t > 0.18 && t < 0.22) || (t > 0.6 && t < 0.64);
  for (const x of [38, 54]) { if (shut) { px.rect(x - 5, 35, 11, 1, K); } else { px.outlined(() => px.ellipse(x, 34, 5.6, 5.4, WH), K); px.ellipse(x + look, 34.5 + up, 2.6, 2.6, '#3b2418'); px.rect(R(x + look), R(33 + up), 1, 1, WH); } px.rect(x - 5, 25 + (up ? -1 : 0), 10, 1, '#1d1420'); px.rect(x - 4, 24 + (up ? -1 : 0), 8, 1, '#1d1420'); }
  // the covers, up to the nose, and the fingers that hold them there
  px.outlined(() => px.poly([[0, 49], [20, 44], [46, 43], [72, 44], [82, 47], [82, 61], [0, 61]], RED[1]), K); px.poly([[0, 50], [20, 45], [46, 44], [72, 45], [81, 48], [81, 50], [46, 48], [0, 54]], RED[2]);
  for (let x = 6; x < 82; x += 13) px.poly([[x, 53], [x + 5, 57], [x, 61], [x - 5, 57]], YEL[1]);
  for (const x0 of [22, 59]) for (let i = 0; i < 4; i++) px.outlined(() => rr(x0 + i * 4, 41, 4, 7, 1, '#a56e55'), '#5a3427');
  // what it is about
  if (t > 0.62) { const s = Math.min(1, (t - 0.62) / 0.12), y = R(3 + (1 - s) * 8); px.outlined(() => ASK.forEach((row, j) => [...row].forEach((on, i) => { if (on === '#') px.rect(80 + i * 2, y + j * 2, 2, 2, YEL[j < 3 ? 2 : 1]); })), K); }
}

/** The four, as reels/starters/reel.json holds them. */
export function starters() {
  const scenes = SCENES.map(({ title, shows, seconds, say }) => {
    const moments = momentsOf((_, t, px) => shows(t, px), title, seconds), colours = [...new Set(moments.flatMap(({ cells }) => cells))];
    if (colours.length > LETTERS.length) throw new Error(`${title} has ${colours.length} colours`);
    const places = moments.map(({ cells }) => cells.map((c) => colours.indexOf(c)));
    return { title, caption: `${title}.`, say, picture: { type: 'drawn', colours, moments: places.map((cells, i) => written(cells, i ? places[i - 1] : null)) } };
  });
  return `{ "format": "pixelreel/1", "title": "Starters", "scenes": [\n${scenes.map((scene) => ` ${JSON.stringify(scene)}`).join(',\n')}\n] }\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('../reels/starters/reel.json', import.meta.url), starters());
