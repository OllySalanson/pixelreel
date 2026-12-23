// The board in a reel about a sum shows that sum, and no other (23 Dec 2026). The bank's picture
// of an equation had "0+0=0" drawn on it, so a tutor's reel on 3x + 5 = 20 stood that beside a
// child, ticked, while the voice said the right one. A sum is written on the board in chalk by
// the code here from the reel's own words, never drawn by anybody, so it cannot be another. A
// board with no sum written for it has the signs for plus, take away and equals, and no numbers.
import { DRAWN_MAX } from '../src/stage.js';

/** The bank's picture of an equation, which is the board a sum is written on. */
export const BOARD = 'maths-equation';
/** The name of a board with a sum on it starts so ("sum-3x-is-15"), as it says itself to whoever looks a reel over. */
const SUM = 'sum-';
const GREEN = '#2f4a3a';

/** The chalk's letters, a row of dots at a time from the top: small, five rows of up to three, and big, seven of up to five. */
const SMALL = {
  0: '111 101 101 101 111', 1: '01 11 01 01 01', 2: '111 001 111 100 111', 3: '111 001 111 001 111', 4: '101 101 111 001 001', 5: '111 100 111 001 111', 6: '111 100 111 101 111', 7: '111 001 010 010 010', 8: '111 101 111 101 111', 9: '111 101 111 001 111',
  a: '000 011 101 101 011', b: '100 110 101 101 110', c: '000 011 100 100 011', d: '001 011 101 101 011', e: '010 101 111 100 011', f: '011 100 110 100 100', g: '011 101 011 001 110', h: '100 110 101 101 101', i: '1 0 1 1 1', j: '01 00 01 01 10', k: '100 101 110 110 101', l: '10 10 10 10 11', m: '000 111 111 101 101',
  n: '000 110 101 101 101', o: '000 010 101 101 010', p: '000 110 101 110 100', q: '000 011 101 011 001', r: '000 101 110 100 100', s: '011 100 010 001 110', t: '010 111 010 010 011', u: '000 101 101 101 011', v: '000 101 101 101 010', w: '000 101 101 111 111', x: '000 101 010 010 101', y: '101 101 011 001 110', z: '000 111 001 010 111',
  '+': '000 010 111 010 000', '-': '000 000 111 000 000', '×': '000 101 010 101 000', '÷': '010 000 111 000 010', '/': '001 001 010 100 100', '=': '000 111 000 111 000', '(': '01 10 10 10 01', ')': '10 01 01 01 10', '.': '0 0 0 0 1', ',': '00 00 00 01 10', '?': '111 001 011 000 010', '%': '101 001 010 100 101', '£': '011 100 110 100 111', '²': '110 010 100 110 000', '³': '110 010 110 010 110'
};
const BIG = {
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '010 110 010 010 010 010 111', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  a: '00000 00000 01110 00001 01111 10001 01111', b: '10000 10000 11110 10001 10001 10001 11110', c: '00000 00000 01111 10000 10000 10000 01111', d: '00001 00001 01111 10001 10001 10001 01111', e: '00000 00000 01110 10001 11111 10000 01110', f: '0011 0100 1110 0100 0100 0100 0100', g: '00000 01111 10001 10001 01111 00001 01110', h: '10000 10000 11110 10001 10001 10001 10001', i: '1 0 1 1 1 1 1', j: '001 000 001 001 001 101 010', k: '1000 1000 1001 1010 1100 1010 1001', l: '10 10 10 10 10 10 11', m: '00000 00000 11010 10101 10101 10101 10101',
  n: '00000 00000 11110 10001 10001 10001 10001', o: '00000 00000 01110 10001 10001 10001 01110', p: '00000 11110 10001 10001 11110 10000 10000', q: '00000 01111 10001 10001 01111 00001 00001', r: '0000 0000 1011 1100 1000 1000 1000', s: '00000 00000 01111 10000 01110 00001 11110', t: '0100 0100 1110 0100 0100 0100 0011', u: '00000 00000 10001 10001 10001 10001 01111', v: '00000 00000 10001 10001 10001 01010 00100', w: '00000 00000 10001 10101 10101 10101 01010', x: '00000 00000 10001 01010 00100 01010 10001', y: '00000 10001 10001 10001 01111 00001 01110', z: '00000 00000 11111 00010 00100 01000 11111',
  '+': '00000 00100 00100 11111 00100 00100 00000', '-': '0000 0000 0000 1111 0000 0000 0000', '×': '00000 10001 01010 00100 01010 10001 00000', '÷': '00000 00100 00000 11111 00000 00100 00000', '/': '00001 00001 00010 00100 01000 10000 10000', '=': '0000 0000 1111 0000 1111 0000 0000', '(': '01 10 10 10 10 10 01', ')': '10 01 01 01 01 01 10', '.': '0 0 0 0 0 0 1', ',': '00 00 00 00 00 01 10', '?': '01110 10001 00001 00110 00100 00000 00100', '%': '11001 11001 00010 00100 01000 10011 10011', '£': '00110 01001 01000 11100 01000 01000 11111', '²': '110 001 010 111 000 000 000', '³': '110 001 010 001 110 000 000'
};
const SIGNS = ['+', '-', '=', '×', '÷'];
/** How a sign is said in a board's name. */
const SAID = { '+': ' plus ', '-': ' minus ', '×': ' times ', '÷': ' over ', '/': ' over ', '=': ' is ', '.': ' point ', '%': ' percent ', '£': ' pounds ', '²': ' squared ', '³': ' cubed ', '?': ' what ' };

/** One line of chalk in `letters`, as rows of w and D. */
const chalked = (line, letters) => {
  const each = [...line].map((letter) => letters[letter].split(' '));
  return each[0].map((_, y) => each.map((rows) => rows[y]).join('0').replace(/1/g, 'w').replace(/0/g, 'D'));
};

/** The board with `lines` on it in `letters`, or null where they are more than a reel's drawing may be. */
function board(lines, letters) {
  const chalk = lines.map((line) => chalked(line, letters)), across = Math.max(...chalk.map(([row]) => row.length), 16);
  const middle = (row) => { const left = (across - row.length) >> 1; return `${'D'.repeat(left)}${row}${'D'.repeat(across - row.length - left)}`; };
  const inside = ['D'.repeat(across), ...chalk.flatMap((rows) => [...rows.map(middle), 'D'.repeat(across)])];
  const rows = ['k'.repeat(across + 6), `k${'n'.repeat(across + 4)}k`, ...inside.map((row) => `knD${row}Dnk`), `k${'N'.repeat(across + 4)}k`, 'k'.repeat(across + 6)];
  return rows[0].length <= DRAWN_MAX.cols && rows.length <= DRAWN_MAX.rows ? { rows, colours: { D: GREEN } } : null;
}

/** The board for maths of any kind: signs, and no numbers. */
export const SIGNS_BOARD = board(['+-=', '×÷'], SMALL);

/** The ways `sum` can be broken over as few lines as it may be, whole first, each new line starting with a sign. */
function broken(sum) {
  const parts = sum.split(/(?<=.)(?=[=+×÷-])/);
  const ways = [[sum]];
  for (let i = 1; i < parts.length; i += 1) ways.push([parts.slice(0, i).join(''), parts.slice(i).join('')]);
  // at the equals sign, where it is broken in two at all
  ways.sort((a, b) => a.length - b.length || Number(b[1]?.startsWith('=')) - Number(a[1]?.startsWith('=')));
  for (let i = 1; i < parts.length; i += 1) for (let j = i + 1; j < parts.length; j += 1) ways.push([parts.slice(0, i).join(''), parts.slice(i, j).join(''), parts.slice(j).join('')]);
  return ways;
}

/** The board with `sum` (as sumIn gives it) written on it, as big as it will go, or null where it is too long for one. */
export function sumBoard(sum) {
  for (const letters of [BIG, SMALL]) for (const lines of broken(sum)) { const drawn = board(lines, letters); if (drawn) return drawn; }
  return null;
}

/** Every sign, number and lone letter in a row, with a letter beside its number (3x), as a sum is written. */
const RUN = /(?:\d+(?:[.,]\d+)*|(?<![\p{L}\d'’])[a-z](?![\p{L}'’])|(?<=\d)[a-z](?![\p{L}'’])|[-+*×÷−–/=()²³%£?]|\s)+/gu;

/** `text` as a sum with no spaces in it, or null: a number in it, a sign between two things, and never two things with only a space between ("step 2 x = 5"). */
function asSum(text) {
  const sum = text.trim().replace(/[−–]/g, '-').replace(/\*/g, '×').replace(/(\d)\s*x\s*(?=\d)/g, '$1×').replace(/(\S)\s+x\s+(?=\d)/g, '$1×');
  if (/[\p{L}\d)²³%?]\s+[\p{L}\d(£?]/u.test(sum)) return null;
  const tight = sum.replace(/\s+/g, '');
  if (!/[\d²³]/.test(tight) || !/[^=+×÷/-][=+×÷/-]+[^=+×÷/-]/.test(tight) || /^[=+×÷/]|[=+×÷/-]$/.test(tight) || (tight.match(/=/g) ?? []).length > 1) return null;
  if (![...tight].every((letter) => Object.hasOwn(SMALL, letter))) return null;
  return tight;
}

/**
 * The sum written in `text`, with no spaces ("Now 3x + 5 = 20." is 3x+5=20), or null. A label (`whole`) may be a sum with no
 * equals sign, as "7 x 8" is; in a line that is said one needs it, where "5-9" may be ages. More than one is none, as which is not said.
 */
export function sumIn(text, { whole = false } = {}) {
  if (typeof text !== 'string') return null;
  if (whole) { const all = asSum(text); if (all && [...text.matchAll(RUN)].map(([run]) => run).join('') === text) return all; }
  const sums = [...new Set([...text.matchAll(RUN)].map(([run]) => (run.includes('=') ? asSum(run) : null)).filter(Boolean))];
  return sums.length === 1 ? sums[0] : null;
}

/** What a board with `sum` on it is called. */
const nameOf = (sum) => `${SUM}${[...sum].map((letter) => SAID[letter] ?? letter).join('').replace(/[()]/g, ' ').replace(/,/g, '').trim().replace(/\s+/g, '-')}`.slice(0, 40).replace(/-$/, '');

const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const same = (a, b) => JSON.stringify(a?.rows) === JSON.stringify(b?.rows);
/** The board as the bank had it until 23 Dec 2026, which reels made before then carry: 0+0=0. */
const WRONG = { rows: ['kkkkkkkkkkkkkkkkkkkkkkkk', 'knnnnnnnnnnnnnnnnnnnnnnk', 'knDDDDDDDDDDDDDDDDDDDDnk', 'knDwwwDDDDDwwwDDDDwwwDnk', 'knDwDwDDwDDwDwDwwDwDwDnk', 'knDwDwDwwwDwDwDDDDwDwDnk', 'knDwDwDDwDDwDwDwwDwDwDnk', 'knDwwwDDDDDwwwDDDDwwwDnk', 'knDDDDDDDDDDDDDDDDDDDDnk', 'kNNNNNNNNNNNNNNNNNNNNNNk', 'kkkkkkkkkkkkkkkkkkkkkkkk'] };

/**
 * Reel `given` (reel.json, parsed) with each board for a sum showing the sum the reel writes for it: in its label, or
 * else in its scene's caption, title or line, where it is that scene's only one. The reel's first may be the sum in the
 * reel's own title. Any other has the signs alone, as all have with `plain`. It is worked out from the words afresh each
 * time (laidOut in layout.mjs), so a label the fact check puts right puts its board right, and a reel made while the
 * board said 0+0=0 is right too. The reel given is not changed, and comes back itself where there is nothing to change.
 */
export function sumsShown(given, { plain = false } = {}) {
  const drawings = given?.drawings;
  if (!isPlain(drawings) || !Array.isArray(given.scenes)) return given;
  const ours = (name) => typeof name === 'string' && Object.hasOwn(drawings, name) && (name === BOARD ? same(drawings[name], WRONG) || same(drawings[name], SIGNS_BOARD) : name.startsWith(SUM) && drawings[name]?.colours?.D === GREEN);
  if (!Object.keys(drawings).some(ours)) return given;
  const raw = structuredClone(given), drawn = {};
  /** Has `key` of `one` (a thing's is, a move's what) be the board for `sum`. */
  const put = (one, key, sum) => {
    const written = sum && !plain ? sumBoard(sum) : null, name = written ? nameOf(sum) : BOARD;
    one[key] = name;
    drawn[name] = written ?? SIGNS_BOARD;
  };
  let first = true;
  for (const scene of raw.scenes) {
    const p = scene?.picture;
    if (p?.type !== 'stage') continue;
    const boards = [
      ...(Array.isArray(p.things) ? p.things : []).filter((thing) => isPlain(thing) && ours(thing.is)).map((thing) => [thing, 'is']),
      ...(Array.isArray(p.moves) ? p.moves : []).filter((move) => isPlain(move) && ours(move.what)).map((move) => [move, 'what'])
    ].map(([one, key]) => ({ one, key, sum: sumIn(one.label, { whole: true }) }));
    const blank = boards.filter(({ sum }) => !sum);
    if (blank.length === 1) {
      const said = [scene.caption, scene.title, scene.say].map((text) => sumIn(text)).find(Boolean);
      // not one that another board of the scene has on it already
      if (said && !boards.some(({ sum }) => sum === said)) blank[0].sum = said;
      else if (first && !said && boards.length === 1) blank[0].sum = sumIn(raw.title);
    }
    for (const { one, key, sum } of boards) put(one, key, sum);
    if (boards.length) first = false;
  }
  raw.drawings = { ...Object.fromEntries(Object.entries(raw.drawings).filter(([name]) => !ours(name))), ...drawn };
  return JSON.stringify(raw) === JSON.stringify(given) ? given : raw;
}

