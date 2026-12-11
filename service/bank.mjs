// The picture bank: named pixel pictures in the house style, for everything the player does
// not have built in (docs/bank.md). A question needs a bee; the library has no bee; the bank
// does, so the reel is handed a bee to carry as one of its own drawings (src/stage.js), not a
// person with "bee" written under it.
//
// bank/names/<group>.jsonl      what the bank should hold: a name, what it is, the words that find it
// bank/pictures/<group>.jsonl   what it holds: each picture, one a line, as it passed its checks
//
// Nothing here draws: `npm run bank` (scripts/bank.mjs) takes pictures in, and this reads them.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONS } from '../src/icons.js';
import { PEOPLE, THINGS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { CAST, DRAWN_MAX } from '../src/stage.js';

/** The bank kept in this repository: its lists of names, and its pictures. */
export const BANK_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'bank');

/** The fewest letters across and down a picture may have: smaller than this nobody knows what it is. */
export const PICTURE_MIN = { cols: 6, rows: 6 };

/** The most other words a picture is found by. */
export const WORDS_MAX = 8;

const NAME = /^[a-z][a-z0-9-]{1,39}$/;

/** Text as it is compared: small letters and numbers, one space between words, no accents or apostrophes. */
const plain = (text) => String(text ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** A name as the bank writes one: "Honey jar" is honey-jar. Null for what is not a plain, short name. */
export function bankName(text) {
  const name = plain(text).replace(/ /g, '-');
  return NAME.test(name) ? name : null;
}

/** True for a name the player draws by itself: the cast, the people, the library's things and the icons. */
export const builtIn = (name) => CAST.includes(name) || Object.hasOwn(PEOPLE, name) || Object.hasOwn(THINGS, name) || Object.hasOwn(ICONS, name);

/** A word as one of a thing, and as several: "tomatoes" may be tomato, "leaves" leaf, "bee" bees. The word as given comes first. */
function forms(word) {
  const out = [word];
  if (word.length > 3) {
    if (word.endsWith('ies')) out.push(`${word.slice(0, -3)}y`);
    if (word.endsWith('ves')) out.push(`${word.slice(0, -3)}f`, `${word.slice(0, -3)}fe`);
    if (word.endsWith('es')) out.push(word.slice(0, -2));
    if (word.endsWith('s') && !word.endsWith('ss')) out.push(word.slice(0, -1));
  }
  out.push(`${word}s`, `${word}es`);
  return out;
}

/**
 * The keys a name is looked up by, likeliest first: as written, then with its last word as
 * one of a thing or as several, each also run together ("tea bag" is teabag). The bank files
 * every picture under its name and its words as written and run together (filedUnder).
 */
export function keysOf(text) {
  const words = plain(text).split(' ').filter(Boolean);
  if (!words.length) return [];
  const keys = [];
  for (const last of forms(words.at(-1))) {
    const all = [...words.slice(0, -1), last];
    keys.push(all.join(' '), all.join(''));
  }
  return [...new Set(keys)];
}

/** The keys a picture's own name or word is filed under: as written, and run together. */
export function filedUnder(text) {
  const words = plain(text).split(' ').filter(Boolean);
  return words.length ? [...new Set([words.join(' '), words.join('')])] : [];
}

/** A picture with no empty row or column round it, so it stands on its bottom row and is as wide as it is drawn. */
export function trimmed(picture) {
  let rows = picture.rows.map(String);
  const width = Math.max(...rows.map((row) => [...row].length));
  if (rows.some((row) => [...row].length !== width)) return picture;   // not a drawing yet: its faults say so
  const empty = (line) => /^\.*$/.test(line);
  while (rows.length > 1 && empty(rows[0])) rows = rows.slice(1);
  while (rows.length > 1 && empty(rows.at(-1))) rows = rows.slice(0, -1);
  const column = (i) => rows.map((row) => row[i]).join('');
  let from = 0, to = width;
  while (to - from > 1 && empty(column(from))) from++;
  while (to - from > 1 && empty(column(to - 1))) to--;
  return { ...picture, rows: rows.map((row) => row.slice(from, to)) };
}

/**
 * Everything wrong with a picture, as messages for whoever drew it: [] when it can go in the
 * bank. The same rules the library's own drawings keep (scripts/drawer.mjs), and the size a
 * reel's own drawings may be (DRAWN_MAX in src/stage.js), since that is how a reel carries one.
 */
export function pictureFaults(picture) {
  const faults = [];
  if (picture === null || typeof picture !== 'object' || Array.isArray(picture)) return ['a picture is { "name", "rows" }'];
  if (!NAME.test(String(picture.name ?? ''))) faults.push('"name" must be small letters, numbers and dashes, such as honey-jar');
  else if (builtIn(picture.name)) faults.push(`the player has a ${picture.name} built in already`);
  const rows = picture.rows;
  if (!Array.isArray(rows) || rows.length < PICTURE_MIN.rows || rows.length > DRAWN_MAX.rows || !rows.every((row) => typeof row === 'string')) {
    return [...faults, `"rows" must be ${PICTURE_MIN.rows} to ${DRAWN_MAX.rows} rows of letters`];
  }
  const widths = rows.map((row) => [...row].length), width = Math.max(...widths);
  if (new Set(widths).size > 1) {
    const usual = [...new Set(widths)].sort((a, b) => widths.filter((w) => w === b).length - widths.filter((w) => w === a).length)[0];
    faults.push(`every row must be the same length: most have ${usual}, but ${widths.map((w, i) => (w === usual ? null : `row ${i + 1} has ${w}`)).filter(Boolean).join(', ')}`);
  }
  if (width > DRAWN_MAX.cols || Math.min(...widths) < PICTURE_MIN.cols) faults.push(`a row is ${PICTURE_MIN.cols} to ${DRAWN_MAX.cols} letters`);
  const own = picture.colours === undefined ? {} : picture.colours;
  if (own === null || typeof own !== 'object' || Array.isArray(own)) faults.push('"colours" must be letters and the colours they stand for, such as { "h": "#6b3e2e" }');
  else {
    const letters = new Set(rows.join(''));
    for (const [letter, colour] of Object.entries(own)) {
      if ([...letter].length !== 1 || letter === '.' || letter === ' ') faults.push(`colours: "${letter}" must be one letter`);
      else if (Object.hasOwn(PALETTE, letter)) faults.push(`colours: "${letter}" is a palette letter already; give the colour a letter the palette does not use`);
      else if (!/^#[0-9a-f]{6}$/i.test(String(colour))) faults.push(`colours: "${letter}" must stand for a colour such as "#6b3e2e"`);
      else if (!letters.has(letter)) faults.push(`colours: "${letter}" is not used in the rows`);
    }
    const odd = [...letters].filter((ch) => ch !== '.' && !Object.hasOwn(PALETTE, ch) && !Object.hasOwn(own, ch));
    if (odd.length) faults.push(`${odd.map((ch) => `"${ch}"`).join(', ')} ${odd.length === 1 ? 'is not a palette letter' : 'are not palette letters'}: add ${odd.length === 1 ? 'it' : 'them'} to colours`);
  }
  if (!rows.join('').includes('k')) faults.push('outline it in k, black, as every picture is');
  if (new Set(widths).size === 1 && trimmed({ rows }).rows.join('\n') !== rows.join('\n')) faults.push('there is an empty row or column at its edge: it stands on its bottom row and fills its box');
  if (rows.join('').replace(/\./g, '').length < 20) faults.push('there is almost nothing drawn');
  return faults;
}

/** Everything wrong with an entry in a list of names: [] when it can be drawn from. */
export function nameFaults(entry) {
  const faults = [];
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return ['an entry is { "name", "says", "words" }'];
  if (!NAME.test(String(entry.name ?? ''))) faults.push('"name" must be small letters, numbers and dashes, such as honey-jar');
  else if (builtIn(entry.name)) faults.push(`the player has a ${entry.name} built in already`);
  if (typeof entry.says !== 'string' || !entry.says.trim() || entry.says.length > 80) faults.push('"says" is what it is, in a few plain words');
  const words = entry.words ?? [];
  if (!Array.isArray(words) || words.length > WORDS_MAX || !words.every((word) => typeof word === 'string' && plain(word) && plain(word) === word.trim())) {
    faults.push(`"words" is up to ${WORDS_MAX} other plain words that find it, in small letters`);
  }
  return faults;
}

/** The lines of a JSON Lines file, each parsed; a line that is not JSON is { broken: its start }. */
export function readLines(file) {
  return readFileSync(file, 'utf8').split('\n').filter((line) => line.trim()).map((line) => {
    try { return JSON.parse(line); } catch { return { broken: line.slice(0, 60) }; }
  });
}

/** A group's files in a folder of the bank, as { group: lines }. */
function readGroups(dir) {
  if (!existsSync(dir)) return {};
  return Object.fromEntries(readdirSync(dir).filter((file) => file.endsWith('.jsonl')).sort().map((file) => [file.slice(0, -6), readLines(join(dir, file))]));
}

/** What the bank should hold, from bank/names: [{ group, name, says, words }]. */
export const readNames = (dir = BANK_DIR) => Object.entries(readGroups(join(dir, 'names'))).flatMap(([group, lines]) => lines.map((entry) => ({ group, ...entry })));

/** What the bank holds, from bank/pictures: [{ group, name, says, words, rows, colours?, by, day, seen }]. */
export const readPictures = (dir = BANK_DIR) => Object.entries(readGroups(join(dir, 'pictures'))).flatMap(([group, lines]) => lines.map((picture) => ({ group, ...picture })));

/**
 * A bank of `pictures` to look things up in.
 *   find(wanted)   the picture for a name as someone wrote it ("Honey jar", "tea bags", "teabag"),
 *                  as { name, says, rows, colours? }, or null. Never a near thing: a bee or nothing.
 *                  It is for names the player does not draw itself (builtIn): ask the player first.
 *   size           how many pictures it has
 *   clashes        names and words that two pictures both claim, as messages ([] in a sound bank)
 */
export function createBank(pictures = readPictures()) {
  const byKey = new Map(), clashes = [];
  const file = (key, picture, what) => {
    const there = byKey.get(key);
    if (there && there !== picture) clashes.push(`${what} is both ${there.name} and ${picture.name}`);
    else byKey.set(key, picture);
  };
  // every name first, so a picture's own name is never lost to another's word for it
  for (const picture of pictures) for (const key of filedUnder(picture.name)) file(key, picture, `"${picture.name}"`);
  for (const picture of pictures) for (const word of picture.words ?? []) for (const key of filedUnder(word)) file(key, picture, `"${word}"`);
  return {
    size: pictures.length,
    clashes: [...new Set(clashes)],
    find(wanted) {
      for (const key of keysOf(wanted)) {
        const picture = byKey.get(key);
        if (picture) return { name: picture.name, says: picture.says, rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) };
      }
      return null;
    }
  };
}

/** Whether two words are the same word, one of a thing or several: tomato and tomatoes, shoe and shoes. */
const sameWord = (a, b) => forms(a).some((form) => forms(b).includes(form));

/**
 * Whether what somebody saw in a picture, shown it without its name, names the thing: every
 * word of its name, or of one of the words that find it, is among the words they said
 * ("a jar of honey" names honey-jar; "a striped bun" does not name a bee). Stricter than it
 * might be on purpose: what it turns down is looked at again by eye, never passed unseen.
 */
export function namesIt(picture, seen) {
  const said = plain(seen).split(' ').filter(Boolean), among = (word) => said.some((one) => sameWord(one, word));
  if (!said.length) return false;
  return [picture.name.replace(/-/g, ' '), ...(picture.words ?? [])].some((called) => {
    const want = plain(called).split(' ').filter(Boolean);
    // each word said, or the whole of it said as one word ("teabag"), or one word said as two ("bumble bee")
    return want.length > 0 && (want.every(among) || among(want.join('')) || (want.length === 1 && sameWord(said.join(''), want[0])));
  });
}
