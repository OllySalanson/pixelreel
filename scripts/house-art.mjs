// Draws the rooms of How it works (site/pages/how.html): the building a reel is made in, cut open like a dolls' house. Each room is a picture
// of 180 by 100 cells, a pixel a cell, shown at a whole number of pixels to a cell, with its things to one side and its wall bare on the other,
// for the words. The things are the library's and the picture bank's own. It draws the page's own reel its rooms and things too
// (reels/site-house). Run: npm run house-art
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { SPRITES } from '../site/js/sprites.js';
import { BAYER, PALETTE } from '../src/palette.js';
import { drawingOf, PLACE_SIZE } from '../src/stage.js';
import { readPictures } from '../service/bank.mjs';

export const ROOM = { cols: 180, rows: 100 };
const IN = ROOM.cols - 160;   // and bare wall to its left, for where a room is a little wider than it is drawn
const UP = ROOM.rows - 64;   // a room is drawn 64 cells tall, its floor at the bottom, with bare wall over it for where the words need more
const bank = new Map(readPictures().map((one) => [one.name, one]));
const drawing = (name) => (name === 'reelie' ? SPRITES.reelie : drawingOf(name) ?? bank.get(name));

/** A room to draw in: everything in cells, 0 the ceiling of a room 64 cells tall. */
function room(cols = ROOM.cols, rows = ROOM.rows, up = UP, along = IN) {
  const canvas = createCanvas(cols, rows), g = canvas.getContext('2d');
  const box = (colour, x, y, w = 1, h = 1) => { g.fillStyle = PALETTE[colour] ?? colour; g.fillRect(x + along, y + up, w, h); };
  const sprite = (cells, colours, x, y, flip = false) => cells.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.' && ch !== ' ') box(colours?.[ch] ?? PALETTE[ch] ?? ch, x + (flip ? row.length - 1 - i : i), y + j);
  }));
  /** Stands `name` at `x` (its left) with its foot on `foot`. */
  const put = (name, x, foot, flip = false) => {
    const one = drawing(name);
    if (!one) throw new Error(`nothing called ${name}`);
    sprite(one.rows, one.colours, x, foot - one.rows.length, flip);
    return one.rows[0].length;
  };
  return { canvas, box, sprite, put };
}

/** A room's wall and floor. Its paper is on the side the things are, thinning out towards the words. */
function walls({ box }, wall, spot, floor, edge, pattern = (x, y) => (x + (y % 8 ? 0 : 4)) % 8 === 0 && y % 4 === 0, bare = true) {
  box(wall, -IN, -UP, ROOM.cols, 100);
  for (let y = -UP; y < 52; y++) for (let x = bare ? 58 : 0; x < 160; x++) if (pattern(x, y + 48) && (!bare || x > 74 || BAYER[(y + 48) % 4][x % 4] < x - 58)) box(spot, x, y);
  box(edge, -IN, 52, ROOM.cols, 1); box(floor, -IN, 53, ROOM.cols, 11); box(edge, -IN, 57, ROOM.cols, 1);
  for (let x = -17; x < 160; x += 23) box(edge, x, 53, 1, 4);
  for (let x = -6; x < 160; x += 23) box(edge, x, 58, 1, 6);
}
/** A lamp hanging from the ceiling, with the light it gives. */
function hanging({ box }, x, shade = 'r') { box('k', x, -UP, 1, 7 + UP); box(shade, x - 3, 7, 7, 2); box(shade, x - 4, 9, 9, 2); box('#ffe9a8', x - 2, 11, 5, 1); }
function table({ box }, x, y, w, foot = 58) { box('N', x, y, w, 1); box('n', x, y + 1, w, 2); box('N', x + 2, y + 3, 2, foot - y - 3); box('N', x + w - 4, y + 3, 2, foot - y - 3); }
/** A pile of paper, leaning a little as it goes up. */
function pile({ box }, x, foot, n, seed = 1) {
  let at = x;
  for (let i = 0; i < n; i++) { at += ((i * 7 + seed * 3) % 5) - 2 > 0 ? 1 : ((i * 5 + seed) % 4) === 0 ? -1 : 0; box('k', at - 1, foot - 2 * i - 2, 16, 2); box(i % 3 ? 'w' : 'c', at, foot - 2 * i - 2, 14, 1); }
}
const cross = ({ box }, x, y) => { for (let i = 0; i < 7; i++) { box('r', x + i, y + i, 2, 1); box('r', x + 6 - i, y + i, 2, 1); } };
const tick = ({ box }, x, y) => { for (let i = 0; i < 3; i++) box('g', x + i, y + 3 + i, 2, 1); for (let i = 0; i < 6; i++) box('g', x + 3 + i, y + 5 - i, 2, 1); };
const CHALK = { 2: ['###', '..#', '###', '#..', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'], '+': ['...', '.#.', '###', '.#.', '...'], '=': ['...', '###', '...', '###', '...'] };
/** A sum in chalk, two cells to a stroke. */
const sum = ({ box }, words, x, y) => [...words].forEach((one, n) => CHALK[one].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') box('w', x + n * 9 + i * 2, y + j * 2, 2, 2); })));

const ON_AIR = ['.###..#..#....##..###.###.', '#...#.##.#...#..#..#..#..#', '#...#.#.##...####..#..###.', '#...#.#..#...#..#..#..#.#.', '.###..#..#...#..#.###.#..#'];
const onAir = ({ box }, x, y) => { box('k', x, y, 38, 14); box('r', x + 1, y + 1, 36, 12); ON_AIR.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') box('w', x + 6 + i, y + 5 + j); })); };

const rooms = {
  // an AI reads the lot, and writes a little of it
  write(r) {
    walls(r, '#cfe3cf', '#b9d3bb', '#a9784f', '#7f5534');
    hanging(r, 121, 'G');
    pile(r, 68, 57, 23, 2); pile(r, 84, 59, 12, 1); pile(r, 144, 59, 21, 4);
    r.put('robot', 110, 45); table(r, 103, 42, 40, 58);
    r.box('k', 128, 20, 14, 18); r.box('w', 129, 21, 12, 16); for (let y = 24; y < 35; y += 3) r.box('b', 131, y, y === 33 ? 5 : 8, 1); r.box('#7f5534', 134, 38, 2, 4);
    r.put('wastepaper-bin', 127, 63); r.put('screwed-up-paper', 107, 63);
  },
  // a second one checks it
  check(r) {
    walls(r, '#6d333d', '#7f424d', '#a9784f', '#7f5534', (x, y) => (x % 10 === 0) || (x % 10 === 5 && y % 6 < 3));
    r.box('N', 64, 3, 70, 46); r.box('#2c5140', 66, 5, 66, 42);
    sum(r, '2+2=5', 73, 11); cross(r, 119, 13);
    sum(r, '2+2=4', 73, 31); tick(r, 119, 33);
    r.box('N', 138, 42, 18, 2); r.box('n', 145, 44, 4, 14); r.box('N', 141, 58, 12, 2);
    r.put('owl', 139, 42);
  },
  // the drawings, and the mouse who knows where everything is
  props(r) {
    walls(r, '#21605b', '#2b6f69', '#a9784f', '#7f5534', (x, y) => (x + y) % 12 === 0 && y % 2 === 0);
    const shelf = (y, things, x = 63) => { r.box('N', 62, y, 98, 1); r.box('n', 62, y + 1, 98, 2); for (const [one, gap = 2] of things) x += r.put(one, x, y) + gap; };
    shelf(-8, [['trombone', 5], ['anchor', 5], ['teapot']]);
    shelf(20, [['cactus', 4], ['crown', 4], ['violin', 5], ['toaster']]);
    shelf(42, [['snail', 4], ['piggy-bank', 4], ['sandwich']]);
    r.put('penguin', 64, 61); r.put('bucket', 84, 62); r.put('top-hat', 104, 63);
    for (const x of [142, 153]) r.box('#e0b071', x, -20, 2, 82); for (let y = -16; y < 60; y += 7) r.box('#e0b071', 142, y, 13, 2);
    r.put('mouse', 131, 32, true);
  },
  // the voice
  voice(r) {
    walls(r, '#26355c', '#2f4170', '#5b4a7a', '#43365e', (x, y) => x % 6 < 3 && y % 6 < 3);
    onAir(r, 112, 3);
    r.put('microphone-stand', 82, 61); table(r, 116, 45, 40, 58); r.put('gramophone', 122, 45); r.put('teapot', 139, 45, true);
    r.box('k', 65, 11, 15, 20); r.box('w', 66, 12, 13, 18); for (let y = 15; y < 28; y += 3) r.box('b', 68, y, y === 27 ? 5 : 9, 1);
  },
  // it plays: the screen is the page's own player, put over this wall
  play(r) {
    walls(r, '#4f2a4b', '#5b3357', '#3b2a3f', '#2a1d2e', (x) => x % 9 === 0);
  },
  // it is sent
  send(r) {
    r.box('#8fd0f5', -IN, -UP, ROOM.cols, 100); for (const [x, y, w] of [[70, -14, 18], [120, 2, 14]]) { r.box('w', x, y, w, 3); r.box('w', x + 3, y - 2, w - 7, 2); }
    for (const [colour, y, h] of [['#b8c4cc', 53, 5], ['#8f9ca6', 58, 6], ['#6f7c86', 53, 1], ['#6f7c86', 58, 1]]) r.box(colour, -IN, y, ROOM.cols, h);
    // a wire between two poles, and who asked
    for (const x of [68, 150]) { r.box('N', x, 9, 3, 45); r.box('N', x - 4, 13, 11, 2); r.box('w', x - 3, 11, 2, 2); r.box('w', x + 4, 11, 2, 2); }
    for (let x = 74; x < 147; x++) r.box('k', x, Math.round(13 + 7 * (1 - ((x - 110) / 37) ** 2)), 1, 1);
    r.put('pigeon', 82, 20); r.put('pigeon', 112, 20, true);
    r.put('letterbox', 80, 58); r.put('post-van', 104, 63);
  },
  // what it costs: nobody has needed the till for a while
  office(r) {
    walls(r, '#e8b84a', '#dba93a', '#a9784f', '#7f5534', (x, y) => (x + y) % 10 === 0 || (x - y + 200) % 10 === 0);
    hanging(r, 84, 'r');
    r.box('N', 64, 34, 92, 2); r.box('n', 64, 36, 92, 3); r.box('#8a5a34', 66, 39, 88, 21); for (let x = 74; x < 152; x += 16) r.box('N', x, 42, 1, 15); r.box('N', 64, 60, 92, 2);
    r.put('coin-jar', 70, 34); r.put('till', 116, 34); r.put('cat', 93, 34);
    // a web from the till to the ceiling, and whose it is
    for (let i = 0; i < 14; i++) { r.box('w', 131 + i, 20 - i, 1, 1); r.box('w', 131 + i, 30 - Math.round(i * 0.4), 1, 1); }
    for (let i = 3; i < 14; i += 4) r.box('w', 131 + i, 20 - i, 1, Math.round(10 + i * 0.6));
    r.put('spider', 138, 28); r.box('w', 147, -UP, 1, 19 + UP);
  },
  // who sees a letter
  vault(r) {
    cellar(r); table(r, 64, 44, 44, 58); r.put('letter', 72, 44); r.put('candle', 92, 45); r.put('safe', 118, 59); r.put('padlock', 142, 59);
  },
  // what is kept
  keep(r) {
    cellar(r); r.put('filing-cabinet', 68, 59); r.put('filing-cabinet', 68, 43); r.put('filing-cabinet', 68, 27); r.put('black-bin', 98, 60); r.put('screwed-up-paper', 117, 61); r.put('spider', 134, 22); r.box('e', 143, -UP, 1, 13 + UP);
  }
};
function cellar({ box }) {
  box('#574f64', -IN, -UP, ROOM.cols, 100);
  for (let y = -35; y < 53; y += 7) for (let x = (y / 7) % 2 ? 6 : 0; x < 160; x += 13) if (x > 58) { box('#494255', x, y, 13, 1); box('#494255', x, y, 1, 7); }
  box('#3d374a', -IN, 53, ROOM.cols, 1); box('#4a4358', -IN, 54, ROOM.cols, 10); for (let x = -17; x < 160; x += 27) box('#3d374a', x, 54, 1, 10);
}

const out = fileURLToPath(new URL('../site/art/', import.meta.url));
const keep = (name, one) => writeFileSync(`${out}house-${name}.png`, one.canvas.toBuffer('image/png'));
for (const [name, draw] of Object.entries(rooms)) { const one = room(); draw(one); keep(name, one); }

// the lift, with Reelie in it, and over it the arrow that says which way a press takes you: back up to the answers
const lift = room(33, 50, 10, 0);
lift.box('k', 0, -10, 33, 11); for (let i = 0; i < 5; i++) lift.box('y', 16 - i, -8 + i, 1 + 2 * i, 1); lift.box('y', 15, -3, 3, 2);
lift.box('k', 0, 0, 33, 40); lift.box('#e9dcb4', 1, 1, 31, 34); lift.box('#d8c89a', 1, 22, 31, 13); lift.box('#c98a12', 1, 21, 31, 1); lift.box('k', 1, 35, 31, 1); lift.box('#8a7a52', 1, 36, 31, 3);
lift.put('reelie', 3, 34);
keep('lift', lift);

// who brings the letter
const pigeon = room(30, 16, 0, 0); pigeon.put('pigeon', 0, 16, true); pigeon.put('letter', 16, 13); keep('pigeon', pigeon);
// what is under the ground, down either side of the cellar, each thing once: garden things first, then older and odder
const soil = (name, finds) => {
  const one = room(40, 330, 0, 0);
  one.box('#6b4a34', 0, 0, 40, 330);
  for (let i = 0; i < 300; i++) one.box(i % 3 ? '#5c3e2b' : '#7d5a40', (i * 17) % 40, (i * 71) % 330, 1 + (i % 2), 1);
  for (const [thing, x, foot, flip] of finds) one.put(thing, x, foot, flip);
  keep(name, one);
};
// the small ones are close to the house, where a laptop's narrow strip of ground still shows them whole
soil('soil-left', [['carrot', 25, 22], ['worm', 0, 40], ['radish', 26, 60], ['mole', 2, 88], ['horseshoe', 25, 104], ['shell', 6, 134], ['trilobite', 25, 152], ['fossil', 3, 188], ['ring', 26, 200], ['treasure-chest', 2, 236], ['coin', 25, 244], ['dinosaur-skeleton', 6, 296]]);
soil('soil-right', [['carrot', 1, 22], ['carrot', 18, 24, true], ['snail', 20, 56], ['onion', 0, 62], ['boot', 1, 100], ['teapot', 19, 116], ['worm', 15, 166, true], ['amphora', 1, 196], ['coin', 1, 244], ['helmet', 6, 290]]);

// the page's own reel is in the same building: four of its rooms, as many as a reel may bring, their floors where a reel's things stand, and the bank's things
const LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';
/** A room as a reel's place: PLACE_SIZE cells of it, with the building's own brick down either side. */
function place(draw) {
  const one = room(PLACE_SIZE.cols, 64, 0, -44);
  draw(one);
  for (const x of [44, 44 + PLACE_SIZE.cols - 4]) one.box('#2a2333', x, 0, 4, 64);
  const { data } = one.canvas.getContext('2d').getImageData(0, 4, PLACE_SIZE.cols, PLACE_SIZE.rows), colours = {};
  const letter = (hex) => Object.keys(colours).find((one) => colours[one] === hex) ?? (colours[LETTERS[Object.keys(colours).length]] = hex, letter(hex));
  const at = (i) => letter(`#${[...data.slice(i, i + 3)].map((n) => n.toString(16).padStart(2, '0')).join('')}`);
  const rows = Array.from({ length: PLACE_SIZE.rows }, (_, y) => Array.from({ length: PLACE_SIZE.cols }, (_, x) => at((y * PLACE_SIZE.cols + x) * 4)).join(''));
  return { rows, colours };
}
const places = {
  tickets: (r) => { walls(r, '#e8b84a', '#dba93a', '#a9784f', '#7f5534', (x, y) => (x + y) % 10 === 0 || (x - y + 200) % 10 === 0, false); hanging(r, 97, 'r'); },
  checking: (r) => { walls(r, '#6d333d', '#7f424d', '#a9784f', '#7f5534', (x, y) => (x % 10 === 0) || (x % 10 === 5 && y % 6 < 3), false); },
  recording: (r) => { walls(r, '#26355c', '#2f4170', '#5b4a7a', '#43365e', (x, y) => x % 6 < 3 && y % 6 < 3, false); onAir(r, 78, 8); },
  cellar
};
const file = new URL('../reels/site-house/reel.json', import.meta.url), reel = JSON.parse(readFileSync(file, 'utf8'));
const named = new Set(reel.scenes.flatMap(({ picture }) => [...(picture.things ?? []).map((one) => one.is), ...(picture.moves ?? []).map((one) => one.what)]));
const things = [...named].filter((name) => name && !drawingOf(name) && bank.has(name)).map((name) => [name, { rows: bank.get(name).rows, ...(bank.get(name).colours ? { colours: bank.get(name).colours } : {}) }]);
reel.drawings = { ...Object.fromEntries(Object.entries(places).map(([name, draw]) => [name, place(draw)])), ...Object.fromEntries(things) };
writeFileSync(file, `${JSON.stringify(reel, null, 1)}\n`);
console.log(Object.keys(rooms).join(' '));
