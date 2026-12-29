// The picture bank: named pixel pictures in the house style, for everything the player does
// not have built in (docs/bank.md). A question needs a bee; the library has no bee; the bank
// does, so the reel is handed a bee to carry as one of its own drawings (src/stage.js), not a
// person with "bee" written under it.
//
// bank/names/<group>.jsonl      what the bank should hold: a name, what it is, the words that find it
// bank/pictures/<group>.jsonl   what it holds: each picture by its name, one a line, as it passed its checks
//
// Nothing here draws: `npm run bank` (scripts/bank.mjs) takes pictures in, and this reads them
// and hands a reel the ones its stages name (fill). A thing nobody has a picture of is drawn
// by the service's drawer (drawer.mjs), and kept beside the reels for the next one (keptBank).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { ICONS } from '../src/icons.js';
import { PEOPLE, THINGS, WEARS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { reelFromData } from '../src/format.js';
import { ReelError } from '../src/reel.js';
import { CAST, DRAWN_MAX, drawingOf, isPlaceDrawing, isPlaceName, isThingName, lineOf, liquidOf, PLACE_SIZE, PLACES, SPOTS, STAGE_MAX, stainLost, stainOf, stainOn, weatherOf } from '../src/stage.js';
import { buildingIndoors, laidOut } from './layout.mjs';
import { CALLED, CLOTHES, somebodyAt } from './somebody.mjs';
import { STUCK } from './stuck.mjs';
import { asItWas } from './then.mjs';
import { colourIn, tinted } from './tint.mjs';
import { movesInRoom, placeInWeather } from './weather.mjs';

/** The bank kept in this repository: its lists of names, and its pictures. */
export const BANK_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'bank');

/** The fewest letters across and down a picture may have: smaller than this nobody knows what it is. */
export const PICTURE_MIN = { cols: 6, rows: 6 };

/**
 * The bank's pictures for a page that shows a few of them, each found by its own name: { find }. The files are looked through for those lines alone. createBank reads all
 * 6,800 and sorts their names, and everybody else on the site waits for it, a second or more as the service wakes (calm.mjs).
 */
export function aFewOf(dir = BANK_DIR) {
  const at = join(dir, 'pictures'), files = readdirSync(at).filter((file) => file.endsWith('.jsonl') && file !== 'places.jsonl').map((file) => readFileSync(join(at, file), 'utf8'));
  return {
    find(name) {
      const starts = `{"name":"${name.replace(/ /g, '-')}"`;
      for (const file of files) {
        const from = file.indexOf(starts);
        if (from >= 0) return JSON.parse(file.slice(from, file.indexOf('\n', from)));
      }
      return null;
    }
  };
}

/** The most other words a picture is found by. */
export const WORDS_MAX = 8;

/** The most other words a place may be found by: more, as nobody who is asked about a place is sent its words, and one place goes by many names. */
export const PLACE_WORDS_MAX = 14;

/**
 * The group of the bank that holds places, not things: each picture in it is as big as the whole
 * picture (PLACE_SIZE in src/stage.js) and is drawn behind a stage, never stood on one.
 */
export const PLACE_GROUP = 'places';

/** The most colours of its own a place may add to the palette. */
export const PLACE_COLOURS = 8;

const NAME = /^[a-z][a-z0-9-]{1,39}$/;

/** Text that is so already but for its dashes, as nearly every one of the bank's 14,000 names and words is: compared as the rest is, they were half the time it takes to be read. */
const PLAIN = /^[a-z0-9]+(?:[ -][a-z0-9]+)*$/;
/** Text as it is compared: small letters and numbers, one space between words, no accents or apostrophes. */
const plain = (text) => (typeof text === 'string' && PLAIN.test(text) ? text.replaceAll('-', ' ') : String(text ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim());

/** A name as the bank writes one: "Honey jar" is honey-jar. Null for what is not a plain, short name. */
export function bankName(text) {
  const name = plain(text).replace(/ /g, '-');
  return NAME.test(name) ? name : null;
}

/** True for a name the player draws by itself: the cast, the people, the library's things and the icons. */
export const builtIn = (name) => CAST.includes(name) || Object.hasOwn(PEOPLE, name) || Object.hasOwn(THINGS, name) || Object.hasOwn(ICONS, name);

/**
 * Other names people write for things the player draws itself (builtIn): a television is its
 * tv, a mobile phone its phone, an envelope its letter. A reel that names one is handed the
 * player's own (fill), and no list of the bank's may hold one (bankFaults in scripts/bank.mjs),
 * as nothing would be found by it there. Each is safe: it means that thing in an explainer.
 */
export const BUILT_IN_WORDS = Object.freeze({
  speech: ['comment bubble', 'text bubble', 'speech bubble', 'message bubble', 'chat bubble', 'speech balloon', 'word balloon'],
  mast: ['signal mast', 'phone mast'],
  bell: ['notification bell'],
  cog: ['settings menu', 'settings symbol', 'settings button', 'settings cog'],
  phone: ['mobile', 'mobile phone', 'smartphone'],
  bin: ['rubbish bin', 'litter bin', 'desktop trash bin', 'trash can', 'dustbin', 'garbage can'],
  search: ['search box', 'magnifying glass', 'magnifier'],
  pin: ['map marker', 'map pin', 'location pin'],
  tv: ['television', 'telly'],
  question: ['question mark'],
  warning: ['warning sign'],
  letter: ['envelope'],
  'games-controller': ['game controller', 'gamepad', 'joypad', 'video game controller'],
  chart: ['bar chart', 'bar graph'],
  bolt: ['lightning bolt'],
  lightbulb: ['bulb'],
  calendar: ['date'],
  document: ['report'],
  form: ['application'],
  card: ['bank card', 'credit card'],
  drums: ['drum kit'],
  basket: ['shopping basket'],
  shirt: ['t shirt'],
  socket: ['plug socket', 'wall socket'],
  wifi: ['wifi symbol'],
  van: ['delivery van'],
  backpack: ['school bag', 'rucksack', 'knapsack'],
  gift: ['gift box', 'present'],
  door: ['front door'],
  speaker: ['loudspeaker'],
  plane: ['aeroplane', 'airplane'],
  bike: ['bicycle'],
  'electric-meter': ['electricity meter'],
  postbox: ['pillar box'],
  banknote: ['paper money'],
  wallet: ['billfold'],
  flats: ['apartments'],
  sofa: ['couch', 'settee'],
  laptop: ['notebook computer'],
  router: ['broadband hub'],
  hospital: ['medical center'],
  'town-hall': ['city hall', 'council offices'],
  clock: ['wall clock'],
  car: ['automobile'],
  microphone: ['mic'],
  burger: ['hamburger'],
  fridge: ['refrigerator'],
  briefcase: ['attache case'],
  umbrella: ['brolly'],
  money: ['cash'],
  hourglass: ['sand timer']
});

/**
 * Other names for the player's own places (PLACES in src/stage.js), which has none of its own:
 * a stage in a "classroom" is in the school. Looked for once the bank has no place by that
 * name (placesFilled), so a word a place in the bank is found by is always the bank's.
 */
export const BUILT_IN_PLACES = Object.freeze({
  home: ['living room', 'family living room', 'sitting room', 'lounge', 'front room', 'family home', 'apartment', 'flat', 'inside a house'],
  school: ['classroom', 'school classroom', 'class', 'in class'],
  street: ['city street', 'town street', 'busy street', 'in the street', 'pavement'],
  office: ['law office', 'lawyers office', 'tax office', 'insurance office', 'job centre', 'at the office'],
  surgery: ['doctors office', 'consulting room', 'gp surgery'],
  kitchen: ['family kitchen', 'home kitchen', 'in the kitchen'],
  shop: ['newsagent', 'corner shop', 'local shop', 'in a shop'],
  station: ['railway station', 'train station', 'railway platform', 'train platform', 'station platform'],
  park: ['city park', 'public park', 'local park', 'in the park']
});

/** Each other name's keys (filedUnder), and the player's place it names. */
const builtInPlaces = new Map(Object.entries(BUILT_IN_PLACES).flatMap(([name, words]) => words.flatMap((word) => filedUnder(word).map((key) => [key, name]))));

/** Each other name's keys (filedUnder), and the player's thing it names. */
const builtInWords = new Map(Object.entries(BUILT_IN_WORDS).flatMap(([name, words]) => words.flatMap((word) => filedUnder(word).map((key) => [key, name]))));

/** The player's own thing one key of a name is (keysOf): by its own name ("kettle") or another (BUILT_IN_WORDS: "television" is tv), or null. */
const builtInAt = (key) => { const name = key.replace(/ /g, '-'); return builtIn(name) ? name : builtInWords.get(key) ?? null; };

/**
 * The thing the player draws itself that a name as someone wrote it is, by its own name or
 * another ("Kettles" is kettle, "televisions" tv), or null: the name of it. A name `bank`'s
 * pictures have as written comes first, before the player's by another form of it: "the heart"
 * is the bank's human heart, not the player's love heart, and "cards" playing cards, not a bank card.
 */
export function builtInFor(text, bank = null) {
  for (const key of keysOf(text)) {
    const built = builtInAt(key);
    if (built) return built;
    if (bank?.filedAs?.(key)) return null;
  }
  return null;
}

/**
 * Who a name as someone wrote it is, where it names somebody by what they do or who they are
 * ("Police", "judges", "customer": somebody.mjs), or null: { is, wears? }, one of the player's
 * people and the outfit they wear. The likeliest way of writing it that anything goes by
 * decides, as in builtInFor: "boxers" is the bank's underpants, and "boxer" somebody who boxes;
 * "mechanics" may be physics, and nobody, and "mechanic" is somebody who mends things.
 */
export function somebodyFor(text, bank = null) {
  for (const key of keysOf(text)) {
    if (builtInAt(key) || bank?.filedAs?.(key)) return null;
    const who = somebodyAt(key);
    if (who) return who;
    if (bank?.barredAs?.(key)) return null;
  }
  return null;
}

const called = new Set(CALLED.flatMap(filedUnder));

/** Whether a name or word on the bank's lists, as written, is a name for somebody (somebody.mjs), who is never a picture in it. */
export const isSomebody = (text) => filedUnder(text).some((key) => called.has(key));

/** The player's own thing a name or word on the bank's lists is another name for (BUILT_IN_WORDS), as written, or null. */
export const builtInWord = (text) => filedUnder(text).map((key) => builtInWords.get(key)).find(Boolean) ?? null;

/** What several of a thing are with an "es" on the end, and not only an "s": "Rates" was a rat, and "fines" the fin of a fish (25 Dec 2026). */
const SEVERAL_ES = /(?:s|x|z|ch|sh|o)es$/;
/** Words for several of a thing that say so another way, with one of it: "Why we brush our teeth" had a birthday cake for its picture, as nothing knew that teeth are a tooth (25 Dec 2026). */
const SEVERAL_ELSE = [['tooth', 'teeth'], ['foot', 'feet'], ['mouse', 'mice'], ['goose', 'geese'], ['ox', 'oxen']];
const otherOf = new Map(SEVERAL_ELSE.flatMap(([one, several]) => [[one, several], [several, one]]));
/** A word as one of a thing, and as several: "tomatoes" may be tomato, "leaves" leaf, "bee" bees. The word as given comes first. */
function forms(word) {
  const out = [word];
  if (word.length > 3) {
    if (word.endsWith('ies')) out.push(`${word.slice(0, -3)}y`);
    if (word.endsWith('ves')) out.push(`${word.slice(0, -3)}f`, `${word.slice(0, -3)}fe`);
    if (SEVERAL_ES.test(word)) out.push(word.slice(0, -2));
    if (word.endsWith('s') && !word.endsWith('ss')) out.push(word.slice(0, -1));
  }
  if (otherOf.has(word)) out.push(otherOf.get(word));
  out.push(`${word}s`, `${word}es`);
  return out;
}

/** The keys of one way of writing a name: as written, then with its last word as one of a thing or as several, each also run together. */
function keysOfWords(words) {
  if (!words.length) return [];
  const keys = [];
  for (const last of forms(words.at(-1))) {
    const all = [...words.slice(0, -1), last];
    keys.push(all.join(' '), all.join(''));
  }
  return keys;
}

/**
 * The keys a name is looked up by, likeliest first: as written, then with its last word as
 * one of a thing or as several, each also run together ("tea bag" is teabag). The bank files
 * every picture under its name and its words as written and run together (filedUnder).
 * After those, the name without a "the" in front or an "'s" ("the Brazilian flag" and
 * "Brazil's flag" are the Brazilian flag and the Brazil flag), never instead of them.
 */
export function keysOf(text) {
  const words = plain(text).split(' ').filter(Boolean);
  const owned = plain(String(text ?? '').replace(/['’]s\b/gi, '')).split(' ').filter(Boolean);
  const bare = (list) => (list[0] === 'the' && list.length > 1 ? list.slice(1) : list);
  return [...new Set([words, owned, bare(words), bare(owned)].flatMap(keysOfWords))];
}

/** The keys a picture's own name or word is filed under: as written, and run together. */
export function filedUnder(text) {
  const said = plain(text);
  if (!said) return [];
  return said.includes(' ') ? [said, said.replaceAll(' ', '')] : [said];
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

/** How unlike two lines of a drawing are, letter by letter: a difference of outline or see-through counts double, as losing one shows most. */
function unlike(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d += [a[i], b[i]].some((letter) => letter === 'k' || letter === '.') ? 2 : 1;
  return d;
}

/** A drawing (rows of letters, as lists) turned on its side, its rows its columns. */
const turned = (grid) => grid[0].map((_, i) => grid.map((row) => row[i]));

/** Drawing `grid` with `n` of its columns taken out, one at a time, each the one most like a column beside it: never an edge's, and of two as like, the one nearer the middle. */
function withoutColumns(grid, n) {
  let g = grid;
  for (let step = 0; step < n; step++) {
    const width = g[0].length, column = (i) => g.map((row) => row[i]);
    let best = -1, least = Infinity;
    for (let i = 1; i < width - 1; i++) {
      const cost = Math.min(unlike(column(i), column(i - 1)), unlike(column(i), column(i + 1))) + Math.abs(i - (width - 1) / 2) / width;
      if (cost < least) { least = cost; best = i; }
    }
    if (best < 0) break;
    g = g.map((row) => row.filter((_, i) => i !== best));
  }
  return g;
}

/**
 * Drawing `grid` drawn again `cols` by `rows`: each new pixel is what most of the patch of the
 * drawing under it is, see-through only where most of the patch is, and the outline (k) where it
 * covers a good part of a patch (a quarter at the drawing's edge, so the outline stays unbroken
 * all round, and two fifths inside it, so a line drawn inside, such as a door's, stays too).
 */
function resampled(grid, cols, rows) {
  const wide = grid[0].length, high = grid.length, sx = wide / cols, sy = high / rows;
  const shares = Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => {
    const share = new Map(), x0 = i * sx, x1 = (i + 1) * sx, y0 = j * sy, y1 = (j + 1) * sy;
    for (let y = Math.floor(y0); y < Math.min(high, Math.ceil(y1 - 1e-9)); y++) {
      for (let x = Math.floor(x0); x < Math.min(wide, Math.ceil(x1 - 1e-9)); x++) {
        const part = (Math.min(x + 1, x1) - Math.max(x, x0)) * (Math.min(y + 1, y1) - Math.max(y, y0)) / (sx * sy);
        if (part > 0) share.set(grid[y][x], (share.get(grid[y][x]) ?? 0) + part);
      }
    }
    return share;
  }));
  const filled = shares.map((line) => line.map((share) => (share.get('.') ?? 0) <= 0.5));
  const atEdge = (j, i) => [[j - 1, i], [j + 1, i], [j, i - 1], [j, i + 1]].some(([y, x]) => !filled[y]?.[x]);
  const most = (share) => [...share].filter(([letter]) => letter !== '.').reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  return shares.map((line, j) => line.map((share, i) => (!filled[j][i] ? '.' : (share.get('k') ?? 0) + 1e-9 >= (atEdge(j, i) ? 0.25 : 0.4) ? 'k' : most(share))));
}

/**
 * Picture `picture` drawn `cols` letters across instead, and as much less tall, for a spot too
 * narrow for it. It is still drawn at the one pixel size, so it is as crisp as every other
 * drawing, only with fewer pixels. A few less (a seventh of its lines at most) are taken out
 * whole, each the line most like the one beside it, so nothing is blended and what repeats
 * itself is all that goes; more than that, it is drawn again from what most of each patch of
 * it is, its outline kept (resampled). A colour of its own it no longer uses goes with it. One
 * as narrow as that already is given back as it was.
 */
export function shrunk(picture, cols) {
  const grid = picture.rows.map((row) => [...String(row)]), wide = grid[0]?.length ?? 0;
  if (!(cols < wide) || cols < 1 || grid.some((row) => row.length !== wide)) return picture;
  const rows = Math.max(1, Math.round(grid.length * cols / wide));
  const out = wide - cols <= wide / 7 ? turned(withoutColumns(turned(withoutColumns(grid, wide - cols)), grid.length - rows)) : resampled(grid, cols, rows);
  const used = new Set(out.flat()), { colours, ...rest } = picture;
  const kept = colours && Object.fromEntries(Object.entries(colours).filter(([letter]) => used.has(letter)));
  return trimmed({ ...rest, rows: out.map((row) => row.join('')), ...(kept && Object.keys(kept).length ? { colours: kept } : {}) });
}

/** What is wrong with the colours of its own a picture adds (`own`) and the letters of its `rows`, as messages. */
function colourFaults(own, rows) {
  const faults = [];
  if (own === null || typeof own !== 'object' || Array.isArray(own)) return ['"colours" must be letters and the colours they stand for, such as { "h": "#6b3e2e" }'];
  const letters = new Set(rows.join(''));
  for (const [letter, colour] of Object.entries(own)) {
    if ([...letter].length !== 1 || letter === '.' || letter === ' ') faults.push(`colours: "${letter}" must be one letter`);
    else if (Object.hasOwn(PALETTE, letter)) faults.push(`colours: "${letter}" is a palette letter already; give the colour a letter the palette does not use`);
    else if (!/^#[0-9a-f]{6}$/i.test(String(colour))) faults.push(`colours: "${letter}" must stand for a colour such as "#6b3e2e"`);
    else if (!letters.has(letter)) faults.push(`colours: "${letter}" is not used in the rows`);
  }
  const odd = [...letters].filter((ch) => ch !== '.' && !Object.hasOwn(PALETTE, ch) && !Object.hasOwn(own, ch));
  if (odd.length) faults.push(`${odd.map((ch) => `"${ch}"`).join(', ')} ${odd.length === 1 ? 'is not a palette letter' : 'are not palette letters'}: add ${odd.length === 1 ? 'it' : 'them'} to colours`);
  return faults;
}

/**
 * Everything wrong with a place (a picture in the places group), as messages for whoever drew
 * it: [] when it can go in the bank. It fills the whole picture behind a stage (PLACE_SIZE), so
 * it is exactly that big and nothing in it is see-through.
 */
function placeFaults(picture) {
  const faults = [], rows = picture.rows, { cols, rows: high } = PLACE_SIZE;
  if (!NAME.test(String(picture.name ?? ''))) faults.push('"name" must be small letters, numbers and dashes, such as football-stadium');
  else if (Object.hasOwn(PLACES, picture.name)) faults.push(`the player has a place called ${picture.name} built in already`);
  if (!Array.isArray(rows) || !rows.every((row) => typeof row === 'string')) return [...faults, `"rows" must be ${high} rows of ${cols} letters`];
  if (rows.length !== high) faults.push(`a place is exactly ${high} rows, and this has ${rows.length}`);
  const odd = rows.map((row, i) => ([...row].length === cols ? null : `row ${i + 1} has ${[...row].length}`)).filter(Boolean);
  if (odd.length) faults.push(`every row of a place is exactly ${cols} letters: ${odd.slice(0, 6).join(', ')}${odd.length > 6 ? ` and ${odd.length - 6} more` : ''}`);
  if (rows.some((row) => row.includes('.'))) faults.push('a place is behind everything, so none of it is see-through: give every "." a colour');
  const own = picture.colours === undefined ? {} : picture.colours;
  faults.push(...colourFaults(own, rows));
  if (own && typeof own === 'object' && Object.keys(own).length > PLACE_COLOURS) faults.push(`a place adds ${PLACE_COLOURS} colours of its own at most`);
  if (new Set(rows.join('')).size < 4) faults.push('there is almost nothing drawn');
  return faults;
}

/**
 * Everything wrong with a picture, as messages for whoever drew it: [] when it can go in the
 * bank. The same rules the library's own drawings keep (scripts/drawer.mjs), and the size a
 * reel's own drawings may be (DRAWN_MAX in src/stage.js), since that is how a reel carries one.
 * A place (`place`: one in the places group, or as big as one) keeps the rules of a place (placeFaults).
 */
export function pictureFaults(picture, { place = isPlaceDrawing(picture) } = {}) {
  const faults = [];
  if (picture === null || typeof picture !== 'object' || Array.isArray(picture)) return ['a picture is { "name", "rows" }'];
  if (place) return placeFaults(picture);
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
  faults.push(...colourFaults(picture.colours === undefined ? {} : picture.colours, rows));
  if (!rows.join('').includes('k')) faults.push('outline it in k, black, as every picture is');
  if (new Set(widths).size === 1 && trimmed({ rows }).rows.join('\n') !== rows.join('\n')) faults.push('there is an empty row or column at its edge: it stands on its bottom row and fills its box');
  if (rows.join('').replace(/\./g, '').length < 20) faults.push('there is almost nothing drawn');
  return faults;
}

/** Everything wrong with an entry in a list of names (`place`: in the places group): [] when it can be drawn from. */
export function nameFaults(entry, { place = false } = {}) {
  const faults = [];
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return ['an entry is { "name", "says", "words" }'];
  if (!NAME.test(String(entry.name ?? ''))) faults.push('"name" must be small letters, numbers and dashes, such as honey-jar');
  else if (place ? Object.hasOwn(PLACES, entry.name) : builtIn(entry.name)) faults.push(place ? `the player has a place called ${entry.name} built in already` : `the player has a ${entry.name} built in already`);
  if (typeof entry.says !== 'string' || !entry.says.trim() || entry.says.length > 80) faults.push('"says" is what it is, in a few plain words');
  const words = entry.words ?? [], most = place ? PLACE_WORDS_MAX : WORDS_MAX;
  if (!Array.isArray(words) || words.length > most || !words.every((word) => typeof word === 'string' && plain(word) && plain(word) === word.trim())) {
    faults.push(`"words" is up to ${most} other plain words that find it, in small letters`);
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

/**
 * What the bank holds, from bank/pictures: [{ group, name, says, words, rows, colours?, by, day, seen }].
 * What a picture is and the words that find it are its name's on the lists (bank/names), so a
 * word added to a name finds the picture it has already.
 */
export function readPictures(dir = BANK_DIR, names = readNames(dir)) {
  const listed = new Map(names.filter((entry) => typeof entry.name === 'string').map((entry) => [entry.name, entry]));
  return Object.entries(readGroups(join(dir, 'pictures'))).flatMap(([group, lines]) => lines.map((picture) => {
    const entry = listed.get(picture.name);
    return { group, ...picture, ...(entry ? { says: entry.says, words: entry.words ?? [] } : {}) };
  }));
}

/** The file of words with two meanings, in the bank's folder: see readTwoMeanings. */
export const TWO_MEANINGS = 'two-meanings.jsonl';

/**
 * The words with two meanings, from the bank in `dir`: [{ words, picture, other, was? }]. The
 * bank hands over a picture by its name alone, without looking at what it shows, so a name or
 * word that commonly means another thing hands the wrong kind of thing to a reel that means
 * that other thing: a siren for "blue light" in a lesson on why the sky is blue, a traffic
 * light for "red light" (docs/bank.md, "Words with two meanings"). Each line is such `words`,
 * the `picture` it used to find and now does not, what `other` thing it means too, and `was`
 * when the words were the picture's own name, which was changed to say what it shows. No
 * picture is found by these words (createBank), and no name or word on the lists may be them
 * (bankFaults in scripts/bank.mjs); the bank's tools follow a name that `was` to the picture's
 * name now, where they keep names written before it changed (tried.jsonl, flags.jsonl, a tray).
 */
export function readTwoMeanings(dir = BANK_DIR) {
  const file = join(dir, TWO_MEANINGS);
  return existsSync(file) ? readLines(file) : [];
}

/** The file of what a word means where other words are said with it, in the bank's folder: see readSenses. */
export const SENSES = 'senses.jsonl';

/**
 * What a word with more than one everyday meaning shows where the reel says which it means, from
 * the bank in `dir`: [{ word, is, near }] (docs/bank.md, "Said near"). A `word` is picture `is`
 * (the bank's, the player's own, or somebody) where one of `near` is said with it: a "mouse" is
 * a computer's where somebody clicks, a "plate" is a tectonic one where there is an earthquake.
 * Said with none of them, a word finds what it always does. Free and sure, so no Claude is asked.
 */
export function readSenses(dir = BANK_DIR) {
  const file = join(dir, SENSES);
  return existsSync(file) ? readLines(file) : [];
}

/** The names that were changed to say what their picture shows, from readTwoMeanings: { was: name now }. */
export const renamedFrom = (twoMeanings) => new Map(twoMeanings.filter((line) => typeof line.was === 'string' && typeof line.picture === 'string').map((line) => [line.was, line.picture]));

/** Whether a line of the bank is a place, not a thing: a picture as big as one, or a name in the places group. */
const isPlace = (line) => isPlaceDrawing(line) || line?.group === PLACE_GROUP;

/** The places the bank in this repository has pictures of, read once: see bankPlaces. */
let placesHere = null;

/**
 * The places the bank in `dir` (this repository's unless given) has pictures of, as
 * [{ name, says }] by name, for whoever writes a reel to choose from (service/mcp.mjs): only
 * places that are drawn, as a reel can only be in one it can be handed. This repository's are
 * read once, as they change only with the code.
 */
export function bankPlaces(dir = BANK_DIR) {
  if (dir === BANK_DIR && placesHere) return placesHere;
  const read = (folder) => { const file = join(dir, folder, `${PLACE_GROUP}.jsonl`); return existsSync(file) ? readLines(file) : []; };
  const says = new Map(read('names').map((entry) => [entry.name, entry.says]));
  const places = read('pictures').filter((picture) => typeof picture.name === 'string' && says.has(picture.name) && isPlaceDrawing(picture))
    .map((picture) => ({ name: picture.name, says: says.get(picture.name) })).sort((a, b) => (a.name < b.name ? -1 : 1));
  if (dir === BANK_DIR) placesHere = places;
  return places;
}

/**
 * A bank of `pictures` to look things up in, with the lists of `names` it should hold (both
 * read from bank/ unless given; pictures given alone come with no lists). Its places (the
 * places group, PLACE_GROUP) are looked up apart from its things, each by words of their own:
 * a stage stands in a place, and a thing stands on it.
 *   find(wanted)   the picture for a name as someone wrote it ("Honey jar", "tea bags", "teabag"),
 *                  as { name, says, rows, colours?, group? }, or null. Never a near thing: a bee or nothing.
 *                  It is for names the player does not draw itself (builtIn): ask the player first.
 *   filedAs(key)   whether a picture of a thing is filed under one of keysOf's keys, as written
 *   barredAs(key)  whether one of keysOf's keys is, as written, words with two meanings
 *   findPlace(wanted)  the same for a place ("Science lab" is the laboratory), or null
 *   named(wanted)  what the lists call a thing as someone wrote it, whether or not it has a
 *                  picture yet: { name, says, words }, or null. "Transmission towers" is the
 *                  pylon, so a picture drawn for one is the pylon's, and found by all its words.
 *   places         the places it has pictures of, as [{ name, says }], for whoever writes a reel to choose from
 *   things()       the things it has pictures of, as [{ name, says, words }], for finding one under another name (match.mjs)
 *   add(picture)   takes one more picture, found by its name and its name's words on the
 *                  lists: one the service drew (keptBank)
 *   twoMeanings(wanted)  the line of readTwoMeanings a name as someone wrote it is, or null:
 *                  words that find nothing, as they mean two things
 *   senses(wanted)  what a name as someone wrote it is where other words are said with it (readSenses): [{ is, near }], [] for a word that means one thing
 *   size           how many pictures it has
 *   clashes        names and words that two pictures both claim, as messages ([] in a sound bank)
 * `twoMeanings` (readTwoMeanings, read from bank/ with the pictures unless given) are words
 * no thing is found by, whatever claims them. A place may be: a "border" may be a flower bed's or
 * a country's, but a stage is only ever at a country's.
 */
export function createBank(pictures, names, { twoMeanings, senses } = {}) {
  if (pictures === undefined) { names ??= readNames(); pictures = readPictures(BANK_DIR, names); twoMeanings ??= readTwoMeanings(); senses ??= readSenses(); }
  const meant = new Map();
  for (const line of senses ?? []) if (typeof line?.word === 'string') for (const key of filedUnder(line.word)) meant.set(key, [...(meant.get(key) ?? []), { is: line.is, near: line.near }]);
  const barred = new Map();
  for (const line of twoMeanings ?? []) if (typeof line?.words === 'string') for (const key of filedUnder(line.words)) barred.set(key, line);
  /** The line of two meanings a name as someone wrote it is, by any of its keys ("Blue lights" is blue light), or null. */
  const twoMeaning = (wanted) => keysOf(wanted).map((key) => barred.get(key)).find(Boolean) ?? null;
  // a word may name a thing and a place both ("football pitch" is a pitch to stand on a stage, and a stadium to be in), so each has its own
  const keys = { thing: new Map(), place: new Map() }, lists = { thing: new Map(), place: new Map() }, clashes = [];
  const kindOf = (line) => (isPlace(line) ? 'place' : 'thing');
  const file = (key, picture, what) => {
    const kind = kindOf(picture), byKey = keys[kind], there = byKey.get(key);
    if (kind === 'thing' && barred.has(key)) return;
    if (there && there !== picture) clashes.push(`${what} is both ${there.name} and ${picture.name}`);
    else byKey.set(key, picture);
  };
  // every name first, so a picture's own name is never lost to another's word for it
  for (const picture of pictures) for (const key of filedUnder(picture.name)) file(key, picture, `"${picture.name}"`);
  for (const picture of pictures) for (const word of picture.words ?? []) for (const key of filedUnder(word)) file(key, picture, `"${word}"`);
  // the lists the same way; two names that claim one word are the lists' fault to mend (bankFaults), and the first keeps it here
  const entries = (names ?? []).filter((entry) => !nameFaults(entry, { place: entry.group === PLACE_GROUP }).length);
  const list = (key, entry) => { const kind = kindOf(entry), listed = lists[kind]; if (!listed.has(key) && !(kind === 'thing' && barred.has(key))) listed.set(key, entry); };
  for (const entry of entries) for (const key of filedUnder(entry.name)) list(key, entry);
  for (const entry of entries) for (const word of entry.words ?? []) for (const key of filedUnder(word)) list(key, entry);
  const named = (wanted) => {
    for (const key of keysOf(wanted)) {
      const entry = lists.thing.get(key);
      if (entry) return { name: entry.name, says: entry.says, words: [...(entry.words ?? [])] };
    }
    return null;
  };
  const handed = (picture) => ({ name: picture.name, says: picture.says, rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}), ...(picture.group ? { group: picture.group } : {}) });
  /** The picture of kind `kind` ('thing' or 'place') that `wanted` names, by its own name or words, or by what the lists call it. */
  const lookUp = (wanted, kind) => {
    const byKey = keys[kind];
    for (const key of keysOf(wanted)) {
      // a word with two meanings finds no thing, even where another form of it is a picture's name: "marble" is not the marbles
      if (kind === 'thing' && barred.has(key)) return null;
      const picture = byKey.get(key);
      if (picture) return handed(picture);
    }
    // by what the lists call it: a picture taken in by its name alone (add) is found by its name's words too
    const entry = keysOf(wanted).map((key) => lists[kind].get(key)).find(Boolean), picture = entry && byKey.get(filedUnder(entry.name)[0]);
    return picture?.name === entry?.name && picture ? handed(picture) : null;
  };
  let size = pictures.length;
  const things = pictures.filter((picture) => !isPlace(picture)).map(({ name, says, words }) => ({ name, says, words: words ?? [] }));
  return {
    get size() { return size; },
    /** Every picture of a thing it has, as { name, says, words }: for finding one of the same thing under another name (match.mjs). */
    things: () => things,
    clashes: [...new Set(clashes)],
    named,
    twoMeanings: twoMeaning,
    /** Which way the picture called `wanted` faces: 'left', as every animal and vehicle in the bank does, and the dinosaurs, or null for what has no front. */
    front(wanted) { return facesLeft(this.find(wanted)) ? 'left' : null; },
    senses: (wanted) => meant.get(keysOf(wanted).find((key) => meant.has(key))) ?? [],
    places: pictures.filter(isPlace).map((picture) => ({ name: picture.name, says: picture.says ?? picture.name.replace(/-/g, ' ') })).sort((a, b) => (a.name < b.name ? -1 : 1)),
    /** Takes one more picture ({ name, says, rows, colours? }), unless its name finds one already or means two things. True if it was taken. */
    add(picture) {
      if (twoMeaning(picture.name) || filedUnder(picture.name).some((key) => keys.thing.has(key))) return false;
      for (const key of filedUnder(picture.name)) keys.thing.set(key, picture);
      things.push({ name: picture.name, says: picture.says, words: [] });
      size++;
      return true;
    },
    find: (wanted) => lookUp(wanted, 'thing'),
    findPlace: (wanted) => lookUp(wanted, 'place'),
    /** Whether a picture of a thing is filed under `key` (one of keysOf's): its name or one of its words, as written (fill). */
    filedAs: (key) => keys.thing.has(key),
    /** Whether `key` (one of keysOf's) is, as written, words that find nothing as they mean two things (somebodyFor). */
    barredAs: (key) => barred.has(key)
  };
}

/**
 * createBank's, read the first time it is asked for anything: its 6,800 pictures and all their names take half a second of the one thread, on a waking
 * service nearly a whole one, which whoever woke it for a page waited (calm.mjs).
 */
export function bankOnceAsked(make = createBank) {
  let bank = null;
  return new Proxy({}, { get: (_, key) => (bank ??= make())[key] });
}

/**
 * British words that American English spells another way, each with that spelling: the bank's
 * names are British, and whoever looks at a drawing without its name may write either way (it
 * took a plane's wing for an "Airplane wing", and the drawer drew it again). Whole words only:
 * a rule like -our for -or would make "floor" flour. An American spelling that is also another
 * word (tire, to get tired) is here only where no picture's name means that other word, and a
 * pair that are two things (a cheque and a check mark, a draught and a draft, a TV programme
 * and a program) is never here.
 */
export const SPELLINGS = {
  aeroplane: 'airplane', aerofoil: 'airfoil', aluminium: 'aluminum', amoeba: 'ameba', amphitheatre: 'amphitheater',
  anaemia: 'anemia', analogue: 'analog', archaeological: 'archeological', archaeologist: 'archeologist', archaeology: 'archeology',
  armour: 'armor', armoured: 'armored', atomiser: 'atomizer', axe: 'ax', behaviour: 'behavior', calibre: 'caliber',
  cancelled: 'canceled', catalogue: 'catalog', centre: 'center', chequered: 'checkered', chilli: 'chili', colour: 'color',
  coloured: 'colored', colourful: 'colorful', colouring: 'coloring', cosy: 'cozy', counsellor: 'counselor', defence: 'defense',
  dialogue: 'dialog', dialling: 'dialing', doughnut: 'donut', encyclopaedia: 'encyclopedia', faeces: 'feces', favourite: 'favorite',
  fertiliser: 'fertilizer', fibre: 'fiber', flavour: 'flavor', foetus: 'fetus', fuelled: 'fueled', grey: 'gray',
  haemoglobin: 'hemoglobin', harbour: 'harbor', honour: 'honor', humour: 'humor', jewelled: 'jeweled', jewellery: 'jewelry',
  kerb: 'curb', labelled: 'labeled', labour: 'labor', leukaemia: 'leukemia', licence: 'license', liquidiser: 'liquidizer',
  litre: 'liter', manoeuvre: 'maneuver', marshalling: 'marshaling', metre: 'meter', mitre: 'miter', modelling: 'modeling',
  moisturiser: 'moisturizer', motorised: 'motorized', mould: 'mold', mouldy: 'moldy', moustache: 'mustache', neighbour: 'neighbor',
  odour: 'odor', oesophagus: 'esophagus', oestrogen: 'estrogen', offence: 'offense', organiser: 'organizer', paediatric: 'pediatric',
  parlour: 'parlor', pickaxe: 'pickax', plough: 'plow', ploughed: 'plowed', pyjama: 'pajama', pyjamas: 'pajamas', rumour: 'rumor',
  sabre: 'saber', sanitiser: 'sanitizer', savoury: 'savory', sceptre: 'scepter', smoulder: 'smolder', snowplough: 'snowplow',
  spectre: 'specter', stabiliser: 'stabilizer', storey: 'story', sulphur: 'sulfur', synthesiser: 'synthesizer', theatre: 'theater',
  towelling: 'toweling', traveller: 'traveler', travelling: 'traveling', tumour: 'tumor', tunnelling: 'tunneling', tyre: 'tire',
  vaporiser: 'vaporizer', vapour: 'vapor', watercolour: 'watercolor', woollen: 'woolen', yoghourt: 'yogurt', yoghurt: 'yogurt'
};

/** A word as American English spells it, where it spells it another way (SPELLINGS), else as it is. */
const spelled = (word) => (Object.hasOwn(SPELLINGS, word) ? SPELLINGS[word] : word);

/** Whether two words are the same word, one of a thing or several, spelled either way: tomato and tomatoes, tyre and tires. */
const sameWord = (a, b) => {
  const of = (word) => forms(word).map(spelled), mine = of(b);
  return of(a).some((form) => mine.includes(form));
};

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

/**
 * What stands on a stage for a thing nobody has a picture of yet: a plain card, which the
 * thing's label names. It is never a near thing: a card that says "Tea bag" is honest, and a
 * shopping bag that says it is not.
 */
export const STAND_IN = {
  rows: [
    '.kkkkkkkkkkkk.',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwwk',
    'kwwwwwwwwwwwck',
    'kwwwwwwwwwwcck',
    '.kkkkkkkkkkkk.'
  ]
};

/** A name as a label: "tea-bag" is "Tea bag". */
const asLabel = (name) => { const words = name.replace(/-/g, ' '); return words[0].toUpperCase() + words.slice(1); };

/** What a scene says: its title, its caption and the words read over it. */
const sceneTexts = (scene) => [scene?.title, scene?.caption, scene?.say].filter((text) => typeof text === 'string');

/** Each stage of a reel, as { things, moves, said } (`said` what its scene says): only what is a list, so a reel that is wrong elsewhere is left for the checks to name. */
const stagesOf = (raw) => (Array.isArray(raw?.scenes) ? raw.scenes : []).filter((scene) => scene?.picture?.type === 'stage')
  .map((scene) => ({ things: Array.isArray(scene.picture.things) ? scene.picture.things : [], moves: Array.isArray(scene.picture.moves) ? scene.picture.moves : [], said: sceneTexts(scene).join('. ') }));

/** The plain words of a text: "Cricket balls!" is cricket, balls. */
const wordsIn = (text) => plain(text).split(' ').filter(Boolean);

/** A word as one of a thing and as several of it: berry, berrys, berryes and berries. */
const several = (word) => [word, `${word}s`, `${word}es`, ...(word.endsWith('y') ? [`${word.slice(0, -1)}ies`] : [])];

/** How often `want` (plain words) comes in `words`, in a row, each word as one of a thing or several and spelled either way. */
const timesIn = (words, want) => (want.length ? words.filter((_, i) => want.every((word, j) => i + j < words.length && sameWord(words[i + j], word))).length : 0);

/** What a reel says, text by text: its title, and each scene's title, caption, words and title picture; with `first`, only its title and first scene, which say what it is about. */
const reelTexts = (raw, { first = false } = {}) => {
  const scenes = Array.isArray(raw?.scenes) ? raw.scenes : [];
  return [raw?.title, ...(first ? scenes.slice(0, 1) : scenes).flatMap((scene) => [scene?.title, scene?.caption, scene?.say, scene?.picture?.text, scene?.picture?.sub])]
    .filter((text) => typeof text === 'string');
};

/** The same, as plain words. */
const reelWords = (raw, options) => wordsIn(reelTexts(raw, options).join(' '));

/** Whether a name is somebody, who is never a picture of anything else. */
const somebody = (name) => CAST.includes(name) || Object.hasOwn(PEOPLE, name);

/** The maps that are the same shape in any year, and a year before today's borders of so many countries were drawn. */
const SAME_THEN = /^map-of-(?:africa|asia|australia|britain|england|europe|greenland|iceland|japan|new-zealand|north-america|scotland|south-america|wales)$/, BEFORE_1949 = /\b1(?:[0-8]\d\d|9[0-3]\d|94[0-8])s?\b/, BEFORE_1990 = /\b1(?:[0-8]\d\d|9[0-8]\d)s?\b/;

/**
 * Finds, for a thing a reel names by a general picture, the more exact one it means (18 Dec
 * 2026): a writer may name `planet` for the Earth, or `ball` in a reel on cricket, and the
 * picture then shows the wrong kind of thing, a ringed planet labelled "Earth" or a football
 * bowled at a batter, while the words teach the right one. `kindOf(value, label)` is the name
 * of the picture of one of the general one's own kinds the reel names, or null:
 *   by the thing's label, when that is a picture whose name or words hold the general one
 *     ("Earth" is the bank's earth, found by "planet earth"), or, for a map, when the bank has a map of what the label
 *     says: one pretend map with a pin stood for Gaza, the West Bank and Europe alike (24 Dec 2026). Borders move, so a label
 *     with more in it ("Germany, 1933"), or a country in a scene that tells of a year before 1949 (`said`), is left as it is; and a plain
 *     flag labelled with a country is that country's, unless the scene tells of a year before 1990: Palestine's was plain red, or
 *   by what the reel is about, when the thing's label names no other picture, its title or
 *     first scene names the rest of one kind's name ("cricket", with ball, is cricket-ball),
 *     that word is a thing of its own (so "hot" never makes a dog a hot dog), the reel says the
 *     two words together, in order, somewhere ("a cricket ball"), and names no other such kind
 *     as often. Without the last but one, "your card number" made a bank card a number card, the
 *     five of diamonds, and "water" in a reel on microwaves its hot food a dog's bowl (23 Dec 2026).
 * Free and sure, so no Claude is asked. A person is never made another kind of thing, nor is
 * a picture the reel brought itself, and nothing is made a kind that is always drawn in the middle of something
 * (STUCK): a plain car labelled "Electric car" is no worse for having no charging post. `own` is the reel's own drawings, as it gave them.
 */
function kinds(raw, bank, own) {
  const known = new Map((bank.things?.() ?? []).map((thing) => [thing.name, thing.words ?? []]));
  const names = [...new Set([...known.keys(), ...Object.keys(THINGS), ...Object.keys(ICONS)])].filter((name) => !somebody(name) && !Object.hasOwn(STUCK, name));
  const about = reelWords(raw, { first: true }), said = reelWords(raw);
  const sentences = reelTexts(raw).flatMap((text) => text.split(/[.!?,;:]/)).map(wordsIn);
  /** The picture a name as written is, the player's own or the bank's, or null. */
  const pictureOf = (text) => (typeof text === 'string' ? builtInFor(text, bank) ?? bank.find(text)?.name ?? null : null);
  /**
   * Whether a word is a thing of its own, by a picture or the lists: "cricket" is, "hot" is not. A picture's own name
   * that was changed for its two meanings still is ("cricket", now cricket-insect, with ball is cricket-ball).
   */
  const aThing = (text) => Boolean(pictureOf(text) ?? bank.named?.(text) ?? bank.twoMeanings?.(text)?.was);
  /** Whether picture `name` is a kind of picture `general`: its name or one of its words holds every word of the general one's. */
  const kindIs = (name, general) => [name.replace(/-/g, ' '), ...(known.get(name) ?? [])].some((called) => timesIn(wordsIn(called), wordsIn(general.replace(/-/g, ' '))) > 0);
  const byTopic = new Map();
  /** The one kind of `general` (named "<what>-<general>") the reel is about, or null. */
  const topicKind = (general) => {
    if (byTopic.has(general)) return byTopic.get(general);
    const named = names.filter((name) => name.endsWith(`-${general}`))
      .map((name) => ({ name, what: name.slice(0, -general.length - 1).replace(/-/g, ' ') }))
      .filter(({ name, what }) => timesIn(about, wordsIn(what)) > 0 && aThing(what) && sentences.some((words) => timesIn(words, wordsIn(name.replace(/-/g, ' '))) > 0))
      .map((kind) => ({ ...kind, times: timesIn(said, wordsIn(kind.what)) }))
      .sort((a, b) => b.times - a.times);
    const kind = named.length && (named.length === 1 || named[0].times > named[1].times) ? named[0].name : null;
    byTopic.set(general, kind);
    return kind;
  };
  return (value, label, said = '') => {
    // a picture the bank handed the reel before (fill once more, after the critic) is still the bank's, and may give way
    if (typeof value !== 'string' || (Object.hasOwn(own, value) && JSON.stringify(own[value]?.rows) !== JSON.stringify(bank.find(value)?.rows))) return null;
    const general = pictureOf(value);
    if (!general || somebody(general)) return null;
    const place = general === 'map' && typeof label === 'string' ? bank.find(`map of ${label}`)?.name : null;
    // a flag only by a country's whole name, and never in a scene that tells of a year long ago: flags change more than borders do
    const flag = general === 'flag' && typeof label === 'string' && !BEFORE_1990.test(said) ? bank.find(`${label} flag`)?.name : null;
    if (flag?.startsWith('flag-')) return flag;
    const labelled = place && (SAME_THEN.test(place) || !BEFORE_1949.test(said)) ? place : pictureOf(label);
    if (labelled && labelled !== general && !somebody(labelled) && kindIs(labelled, general)) return Object.hasOwn(STUCK, labelled) ? null : labelled;
    return labelled && labelled !== general ? null : topicKind(general);
  };
}

/**
 * Which picture a word is among `senses` ([{ is, near }], bank.senses) by what is said with it: the sense most of whose
 * `near` words are in `text`, `least` of them or more, or null.
 */
export function senseIn(senses, text, least = 1) {
  const words = wordsIn(text).map(spelled);
  // as written, or as several: never the other way about, as sameWord has it, or "to" would be a toe
  const says = (word) => { const want = wordsIn(word).map(spelled), last = several(want.at(-1)); return words.some((_, i) => want.every((part, j) => (j === want.length - 1 ? last.includes(words[i + j]) : words[i + j] === part))); };
  let best = null, most = least - 1;
  for (const { is, near } of senses) {
    const heard = near.filter(says).length;
    if (heard > most) { best = is; most = heard; }
  }
  return best;
}

/**
 * Finds what a thing named by a word with more than one everyday meaning is in reel `raw` (23 Dec 2026: a school's
 * "pupil" was an eyeball, a page's "button" one off a shirt): meant(value, label, said) is the picture its `label` or
 * what its scene says (`said`) gives away (senseIn), else the reel's title, else two words of all it says, or null. Only where the reel
 * says the word itself of it: a bank labelled "The council" is no bank of a river, whatever is said there, and a
 * picture the reel brought itself (`own`) is its own business.
 */
export function meanings(raw, bank, own = {}) {
  const title = typeof raw?.title === 'string' ? raw.title : '', whole = reelTexts(raw).join('. ');
  return (value, label, said) => {
    const senses = typeof value === 'string' && !Object.hasOwn(own, value) ? bank.senses?.(value) ?? [] : [];
    if (!senses.length) return null;
    const called = typeof label === 'string' ? label : '', word = wordsIn(value);
    if (called && !timesIn(wordsIn(`${called} . ${said}`), word)) return null;
    return senseIn(senses, called) ?? senseIn(senses, said) ?? senseIn(senses, title) ?? senseIn(senses, whole, 2);
  };
}

/** The place a stage falls back on when the one it names is nowhere: the plain dark blue, which is honest, as a card is. */
export const NO_PLACE = 'plain';

/**
 * Hands a reel (reel.json, parsed) the places its stages name that the player does not draw
 * itself, from `bank`: { raw, found, unplaced }, as fill() says. Places alone, so whoever only
 * changes where a stage is (the critic) can have the bank's place without anything else of
 * fill's. The reel given is not changed.
 */
export function placesFilled(given, bank) {
  if (given === null || typeof given !== 'object' || Array.isArray(given)) return { raw: given, found: [], unplaced: [] };
  const raw = structuredClone(given), own = raw.drawings !== null && typeof raw.drawings === 'object' && !Array.isArray(raw.drawings) ? raw.drawings : {};
  const drawings = { ...own }, found = [], unplaced = [];
  /** The place a stage names, as the player or the bank has it ("Science lab" is the laboratory, handed to the reel, and "Classroom" the player's school), or NO_PLACE. */
  const placed = (value) => {
    if (isPlaceName(value, drawings)) return value;
    const built = keysOf(value).map((key) => key.replace(/ /g, '-')).find((key) => Object.hasOwn(PLACES, key));
    if (built) return built;
    const picture = bank.findPlace?.(value);
    // a reel carries DRAWN_MAX.places places at most, and DRAWN_MAX.count drawings in all: past either, the stage is plain
    const room = () => Object.keys(drawings).length < DRAWN_MAX.count && Object.values(drawings).filter(isPlaceDrawing).length < DRAWN_MAX.places;
    if (picture && (Object.hasOwn(drawings, picture.name) || room())) {
      if (!Object.hasOwn(drawings, picture.name)) {
        drawings[picture.name] = { rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) };
        found.push(picture.name);
      }
      if (isPlaceDrawing(drawings[picture.name])) return picture.name;
    }
    const own = keysOf(value).map((key) => builtInPlaces.get(key)).find(Boolean);
    if (own && !picture) return own;
    const name = bankName(value) ?? value.trim().slice(0, 40);
    if (!unplaced.includes(name)) unplaced.push(name);
    return NO_PLACE;
  };
  /** Where a scene in `place` stands with the weather it is about (weather.mjs), or `place` where there is no such setting, or no room for it. */
  const inWeather = (scene, place) => {
    const open = buildingIndoors({ ...scene.picture, place }) ? 'outside' : place, fit = placeInWeather(scene, open, raw.title);
    if (fit === open) return place;
    const lacked = unplaced.length, got = placed(fit);
    unplaced.length = lacked;
    return got === NO_PLACE ? place : got;
  };
  for (const scene of Array.isArray(raw.scenes) ? raw.scenes : []) {
    if (scene?.picture?.type !== 'stage' || typeof scene.picture.place !== 'string') continue;
    scene.picture.place = inWeather(scene, placed(scene.picture.place));
    if (Array.isArray(scene.picture.moves)) scene.picture.moves = movesInRoom(scene, scene.picture.place, somebody);
  }
  if (found.length) raw.drawings = drawings;
  return { raw, found, unplaced };
}

/**
 * Reel `given` (reel.json, parsed), made before a scene stood in the weather it is about (weather.mjs, 23 Dec 2026), with
 * each scene in it as placesFilled gives one written now: for playing alone (Reels.reel), so what is kept is as it was made.
 * The reel itself, not a copy, where that changes nothing, or where it would not play so. The reel given is not changed.
 */
export function weathered(given, bank) {
  const { raw } = placesFilled(given, bank);
  return isDeepStrictEqual(raw, given) || !plays(laidOut(given).raw) || !plays(laidOut(raw).raw) ? given : raw;
}

/**
 * Hands a reel (reel.json, parsed) the pictures its stages name that the player does not draw
 * itself: { raw, found, missing, unplaced, narrowed }.
 *   raw       the reel with "drawings" for every such name, each name written as the bank
 *             writes it ("Honey jars" is honey-jar). The reel given is not changed.
 *   found     the names `bank` had a picture for, places among them
 *   missing   the names nobody has a picture of: each has STAND_IN to stand for it, and a
 *             label that says what it is, until it is drawn (withPictures)
 *   unplaced  the places a stage named that neither the player nor the bank has: each stage
 *             in one is in NO_PLACE instead, as the bank never draws a place while a reel waits
 *   narrowed  each general name that gave way to the kind the reel means, as "planet as earth" (kinds), or to what was there then, as
 *             "ship as sailing-ship" (then.mjs)
 * A name the reel brings a drawing for is the reel's own business, and a name that is not a
 * plain name is left as it is, for the checks to answer. `matched` (a Map, match.mjs) names, for
 * a name nobody has a picture of, a picture of the same thing under another name: the thing
 * is that picture instead, keeping its own label, and is not missing. `standIns` (a Map,
 * match.mjs) names, for one, a picture fair enough to stand in for it: the thing is that
 * picture, with a label that says what it is, as its card had, and is not missing either.
 * A thing named by a general picture where the reel means one of its kinds is that kind
 * (kinds): "planet" labelled "Earth" is the Earth, and "ball" in a reel on cricket a cricket ball.
 * A thing that is somebody by what they do or who they are ("police", "judge", "customer") is a
 * person in what they wear (somebodyFor): nobody in the bank is one, so it was a card for good.
 * So are clothes the reel labels as somebody: a "racing-suit" labelled "Driver" is not an empty one.
 * A word with more than one everyday meaning is what the words said with it make it (meanings), unless
 * `chosen`: whoever has looked at the reel (the swapper, the critic) named each picture for what it shows.
 */
export function fill(given, bank, { matched = null, standIns = null, chosen = false } = {}) {
  if (given === null || typeof given !== 'object' || Array.isArray(given)) return { raw: given, found: [], missing: [], unplaced: [], narrowed: [] };
  // nothing in a film of long ago is there before its time (then.mjs), and what gave way is no picture of the reel's any more
  const then = structuredClone(given), late = asItWas(then, { called: (name) => (Object.hasOwn(given.drawings ?? {}, name) && JSON.stringify(given.drawings[name]?.rows) !== JSON.stringify(bank.find(name)?.rows) ? null : builtInFor(name, bank) ?? bank.find(name)?.name ?? name), has: (name) => Boolean(builtInFor(name, bank) ?? bank.find(name)), hasPlace: (name) => Object.hasOwn(PLACES, name) || Boolean(bank.findPlace?.(name)) });
  if (late.length && then.drawings !== null && typeof then.drawings === 'object') for (const gone of late.map((said) => said.split(' as ')[0])) if (Object.hasOwn(then.drawings, gone) && !JSON.stringify(then.scenes).includes(`"${gone}"`)) delete then.drawings[gone];
  const { raw, found, unplaced } = placesFilled(late.length ? then : given, bank);
  const drawings = { ...(raw.drawings ?? {}) }, missing = [], cards = new Map();
  let stood = null;   // the name the picture last named stands in for, if it does
  const named = (value) => {
    stood = null;
    if (typeof value !== 'string' || isThingName(value, drawings)) return value;
    const keys = keysOf(value);
    // "Kettles" is the player's kettle, and "televisions" its tv
    const built = builtInFor(value, bank);
    if (built) return built;
    let picture = bank.find(value);
    // a thing with no picture goes by what the lists call it ("power pylon" is the pylon), and is one thing however it is written each time: "Tea bags", then "tea bag"
    const own = picture?.name ?? bank.named?.(value)?.name ?? cards.get(keys.find((key) => cards.has(key))) ?? bankName(value);
    // or by the picture of the same thing it was matched to ("flying bee" is the bee), however it is written each time: "Flying bees", then "flying bee";
    // or else by the one that stands in for it ("wyvern" as the dragon)
    const insteadIn = (pairs) => (!picture && own && pairs ? (pairs.get(own) ?? keys.map((key) => pairs.get(key.replace(/ /g, '-'))).find(Boolean)) : undefined);
    const same = insteadIn(matched), instead = same ?? insteadIn(standIns);
    if (instead && !same) stood = own;
    if (instead && builtIn(instead)) return instead;
    if (instead) picture = bank.find(instead);
    const name = picture?.name ?? own;
    if (!name) return value;
    if (!Object.hasOwn(drawings, name)) {
      if (Object.keys(drawings).length >= DRAWN_MAX.count) return value;   // more than a reel may carry: the checks say so
      drawings[name] = picture ? { rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) } : STAND_IN;
      (picture ? found : missing).push(name);
      if (!picture) for (const key of filedUnder(name)) cards.set(key, name);
    }
    return name;
  };
  const brought = given.drawings !== null && typeof given.drawings === 'object' && !Array.isArray(given.drawings) ? given.drawings : {};
  const kindOf = kinds(raw, bank, brought), meant = chosen ? () => null : meanings(raw, bank, brought), narrowed = [...late];
  const noted = (value, kind) => { const said = `${value} as ${kind}`; if (!narrowed.includes(said)) narrowed.push(said); return kind; };
  const worn = new Set(stagesOf(raw).flatMap(({ things }) => things).filter((thing) => CLOTHES.includes(thing?.is) && typeof thing.label === 'string' && somebodyFor(thing.label, bank)).map((thing) => thing.is));
  /** Who a thing is, if it is somebody: by its name, or as the clothes it names have somebody in them somewhere in the reel ("Driver"), so whoever wears them is somebody all through it. */
  const whoIs = (name) => (typeof name !== 'string' || isThingName(name, drawings) ? null : worn.has(name) ? { is: 'person', wears: name } : somebodyFor(name, bank));
  const coloured = inColours(raw, bank, drawings);
  for (const { things, moves, said } of stagesOf(raw)) {
    const gaveWay = new Map();   // in this stage, a general name a thing gave way to its kind: a move of it sends that kind too
    const was = new Map(things.map((thing) => [thing, thing?.is]));   // and what each thing was called, which is what a move may call it
    for (const thing of things) {
      if (thing === null || typeof thing !== 'object') continue;
      if (thing.stain !== undefined) { thing.stain = stainOf(thing.stain) ?? undefined; if (thing.stain === undefined || CAST.includes(thing.is)) delete thing.stain; }   // as the player knows it, and none for what it does not
      if (thing.rows !== undefined) continue;
      const sense = meant(thing.is, thing.label, said);
      if (sense) { gaveWay.set(thing.is, sense); means(thing, noted(thing.is, sense), bank); }
      const who = whoIs(thing.is);
      if (who) { becomes(thing, who); continue; }
      const kind = sense ? null : kindOf(thing.is, thing.label, said);
      if (kind) { gaveWay.set(thing.is, kind); thing.is = noted(thing.is, kind); }
      thing.is = named(thing.is);
      // a card says nothing by itself: its label does; nor does a picture standing in for a thing say which thing
      const says = stood ?? (missing.includes(thing.is) ? thing.is : null);
      if (says && thing.label === undefined && says.split('-').length <= STAGE_MAX.label) thing.label = asLabel(says);
    }
    for (const move of moves) {
      if (move === null || typeof move !== 'object') continue;
      // somebody who only changes their clothes is who they were
      if (move.do === 'change' && move.what === undefined && move.wears !== undefined) move.what = things.find((thing) => thing?.id === move.who && Object.hasOwn(PEOPLE, thing.is))?.is;
      // what joins two is drawn by the stage itself; and where only one of a pair of jump leads is spoken of, that one, as the red one on bare metal is a short
      if (move.do === 'join' && move.what !== undefined) {
        const one = ['red', 'black'].filter((colour) => wordsIn(said).includes(colour));
        move.what = lineOf(move.what);
        if (move.what === 'leads' && one.length === 1) move.what = `${one[0]}-lead`;
      }
      if (move.what === undefined || move.do === 'join') continue;
      const sense = move.do === 'change' || move.do === 'send' ? meant(move.what, move.label, said) : null;
      if (sense) { const what = { is: move.what, label: move.label }; means(what, noted(move.what, sense), bank); move.what = what.is; if (move.do === 'change' && what.label !== undefined) move.label = what.label; }
      const doer = { eat: move.who, put: move.on }[move.do];
      const there = doer !== undefined && typeof move.what === 'string' ? things.find((thing) => thing?.id !== doer && (move.what === thing?.id || (bankName(move.what) !== null && [thing?.is, was.get(thing)].some((is) => bankName(is) === bankName(move.what))))) : null;
      const who = move.do === 'change' ? whoIs(move.what) : null;
      // rain, snow and confetti fall as the weather does, and water, milk or tea is poured in its own colour, drawn by the stage itself: no picture is wanted for them
      if (move.do === 'fall' && weatherOf(move.what)) move.what = weatherOf(move.what);
      else if (move.do === 'pour' && liquidOf(move.what)) move.what = liquidOf(move.what);
      else if (there) move.what = there.id;   // food that stands on the stage is that very thing, not another of it, and so is what is put on something
      else if (who) turnsInto(move, who);
      else {
        const kind = gaveWay.get(move.what) ?? kindOf(move.what, move.do === 'change' ? move.label : undefined, said);
        move.what = named(kind ? noted(move.what, kind) : move.what);
        // and what a thing turns into is a thing on the stage from then on: a card there needs its label too
        const says = move.do === 'change' ? stood ?? (missing.includes(move.what) ? move.what : null) : null;
        if (says && move.label === undefined && says.split('-').length <= STAGE_MAX.label) move.label = asLabel(says);
      }
    }
    // the bank's animals and vehicles face left, so one that walks to the right is turned round: a bee flew in backwards
    for (const thing of things) if (thing?.flip === undefined && Object.hasOwn(drawings, thing?.is) && bank.front(thing.is) === 'left' && goesRight(thing, moves)) thing.flip = true;
  }
  // what carries something along in a picture of ways is a thing as any other
  for (const picture of Array.isArray(raw?.scenes) ? raw.scenes.map((scene) => scene?.picture) : []) if (picture?.type === 'ways' && Array.isArray(picture.ways)) {
    for (const way of picture.ways) if (typeof way?.on === 'string') way.on = named(way.on);
    for (const key of ['beat', 'between']) if (typeof picture[key] === 'string') picture[key] = named(picture[key]);
  }
  // and so is a small picture in a row of icons, a flow or a compare, where the bank has it: one nobody has is left as it was named, for the checks to answer, as a card says less there than the icon would
  for (const picture of Array.isArray(raw?.scenes) ? raw.scenes.map((scene) => scene?.picture) : []) {
    for (const item of ['icons', 'flow'].includes(picture?.type) && Array.isArray(picture.items) ? picture.items : picture?.type === 'compare' ? [picture.bad, picture.good] : []) {
      if (typeof item?.icon === 'string' && !Object.hasOwn(ICONS, item.icon) && (Object.hasOwn(drawings, item.icon) || builtInFor(item.icon, bank) || bank.find(item.icon))) item.icon = named(item.icon);
    }
  }
  const pale = paleUnderStains(raw, drawings);
  if (found.length || missing.length || coloured || pale) raw.drawings = drawings;
  return { raw, found, missing, unplaced, narrowed };
}

/**
 * Gives a reel (`raw`, whose `drawings` are changed) a white one of whatever is stained where the stain would hardly show, in
 * every scene it is in: wine spilt on the bank's red rug looked like part of its pattern (23 Dec 2026). True where it gave any.
 */
function paleUnderStains(raw, drawings) {
  let gave = false;
  for (const { things, moves } of stagesOf(raw)) for (const thing of things) {
    if (thing === null || typeof thing !== 'object' || typeof thing.is !== 'string' || Object.hasOwn(PEOPLE, thing.is) || CAST.includes(thing.is)) continue;
    const kind = stainOn({ things, moves }, thing), drawing = kind ? drawingOf(thing.is, drawings) : null;
    if (!drawing || !stainLost(drawing, kind) || (!Object.hasOwn(drawings, thing.is) && Object.keys(drawings).length >= DRAWN_MAX.count)) continue;
    const white = tinted(drawing, 'white');
    if (!white || stainLost(white, kind)) continue;
    drawings[thing.is] = white;
    gave = true;
  }
  return gave;
}

/**
 * Gives a reel (`raw`, which is changed, as `drawings` is) its own drawing of each thing that changes into itself in another colour,
 * by the colour in its name ("leaf" into "yellow leaf") or in the label it has from then on ("banana" into "banana", "Brown banana"):
 * the same drawing with its colours changed (tint.mjs). The thing is that colour wherever else the reel names it so, and
 * one that has a picture of its own ("rusty nail"), or that is somebody, is left as it is. True where it gave any.
 */
function inColours(raw, bank, drawings) {
  const pictureOf = (name) => {
    const built = typeof name !== 'string' ? null : isThingName(name, drawings) ? name : builtInFor(name, bank), picture = built ? { name: built, ...drawingOf(built, drawings) } : bank.find(name ?? '');
    return picture?.rows && !Object.hasOwn(PEOPLE, picture.name) ? picture : null;
  };
  /** What a thing named with a colour in it is called once it is drawn in it, and the picture it is drawn from: null where that name is a picture already. */
  const by = (name) => {
    const so = colourIn(name), picture = so && !pictureOf(name) ? pictureOf(so.rest) : null;
    return picture && { called: `${so.colour}-${picture.name}`, colour: so.colour, picture };
  };
  let gave = false;
  const drawn = (name) => {
    const so = by(name);
    if (!so) return null;
    if (isThingName(so.called, drawings)) return so.called;
    const drawing = Object.keys(drawings).length < DRAWN_MAX.count ? tinted(so.picture, so.colour) : null;
    if (!drawing) return null;
    drawings[so.called] = drawing;
    gave = true;
    return so.called;
  };
  const stages = stagesOf(raw), changing = new Set();
  for (const { things, moves } of stages) for (const move of moves) {
    const thing = move?.do === 'change' ? things.find((one) => one?.id === move.who) : null;
    if (!thing || typeof move.what !== 'string') continue;
    changing.add(thing);
    const same = pictureOf(move.what)?.name === (pictureOf(thing.is)?.name ?? by(thing.is)?.picture.name), labelled = same ? colourIn(move.label) : null;
    const into = drawn(move.what) ?? (labelled && drawn(`${labelled.word} ${move.what}`));
    thing.is = drawn(thing.is) ?? thing.is;   // and what it was: "green banana" into "yellow banana"
    // one drawn already ("leaf" into "yellow leaf") is as it is, and is still said to be what it has turned into
    const so = into ? null : colourIn(move.what), own = so && pictureOf(move.what) && pictureOf(so.rest)?.name === pictureOf(thing.is)?.name;
    if (!into && !own) continue;
    if (thing.label !== undefined && move.label === undefined && wordsIn(move.what).length <= STAGE_MAX.label) move.label = asLabel(move.what);
    if (into) move.what = into;
  }
  if (gave) for (const thing of stages.flatMap(({ things }) => things)) {
    const labelled = !changing.has(thing) && pictureOf(thing?.is) ? colourIn(thing.label) : null, so = by(thing?.is) ?? (labelled && by(`${labelled.word} ${thing.is}`));
    if (so && Object.hasOwn(drawings, so.called)) thing.is = so.called;
  }
  return gave;
}

/** The groups of the bank whose pictures have a front, drawn facing left. */
const FACES_LEFT = new Set(['animals-land', 'animals-air-water', 'vehicles']);
/** And what goes about by itself, or is pushed or ridden, in the other groups: a dinosaur is in history, and it walked to the right tail first. */
export const FACE_LEFT_TOO = new Set(['ankylosaurus', 'brachiosaurus', 'diplodocus', 'mammoth', 'plesiosaur', 'pterodactyl', 'sabre-tooth-cat', 'spinosaurus', 'stegosaurus', 'triceratops', 'tyrannosaurus', 'velociraptor',
  'battering-ram', 'chariot', 'trireme', 'trojan-horse', 'dragon', 'griffin', 'phoenix', 'sea-dragon', 'unicorn', 'space-shuttle', 'spaceship', 'robot-dog',
  'electric-wheelchair', 'mobility-scooter', 'pram', 'pushchair', 'sledge', 'wheelbarrow', 'wheelchair']);
const facesLeft = (picture) => FACES_LEFT.has(picture?.group) || FACE_LEFT_TOO.has(picture?.name);

/** Whether any walk of `thing` takes it to the right of where it then is. */
function goesRight(thing, moves) {
  let at = SPOTS[thing.spot];
  return moves.filter((move) => move?.do === 'walk' && move.who === thing.id).some((move) => {
    const from = at;
    at = SPOTS[move.to];
    return at > from;
  });
}

/**
 * Makes a thing the picture its word means here (`is`: meanings). Where that is another thing by name, its label says
 * the word it was: a school's "ruler" shown by a crown is labelled "Ruler". What only a person has (a look, clothes) goes
 * with the person.
 */
function means(thing, is, bank) {
  const word = String(thing.is).trim(), names = [is.replace(/-/g, ' '), ...(bank.named?.(is)?.words ?? [])];
  if (thing.label === undefined && wordsIn(word).length <= STAGE_MAX.label && !names.some((name) => timesIn(wordsIn(name), wordsIn(word)))) thing.label = asLabel(word);
  thing.is = is;
  if (!Object.hasOwn(PEOPLE, is)) for (const own of ['wears', 'skin', 'hair']) delete thing[own];
}

/** Makes what a change (`move`) turns its thing into somebody (`who`), as becomes does a thing. */
function turnsInto(move, who) {
  const somebody = { is: move.what, wears: move.wears, label: move.label };
  becomes(somebody, who);
  move.what = somebody.is;
  for (const key of ['wears', 'label']) if (somebody[key] === undefined) delete move[key]; else move[key] = somebody[key];
}

/**
 * Makes a thing on a stage somebody (`who`, as somebodyFor gives it), in the clothes the reel
 * gave them if it did, else their own. In no clothes that say who they are, they have a label
 * that does, as a card has. A look (skin, hair) is only for one who has a face, and a group is
 * drawn whole.
 */
function becomes(thing, who) {
  if (!who.wears && thing.label === undefined && typeof thing.is === 'string' && wordsIn(thing.is).length <= STAGE_MAX.label) thing.label = asLabel(thing.is.trim());
  thing.is = who.is;
  const person = PEOPLE[who.is];   // none for a group (people, children), which is an icon
  if (!person) delete thing.wears;
  else if (who.wears && !Object.hasOwn(WEARS, thing.wears ?? '')) thing.wears = who.wears;
  if (!person || person.outline) { delete thing.skin; delete thing.hair; }
}

/** The names in a reel (reel.json, parsed) that still have the plain card for a picture (fill): nobody drew them. */
export const plainCards = (raw) => Object.entries(raw?.drawings ?? {}).filter(([, drawing]) => JSON.stringify(drawing?.rows) === JSON.stringify(STAND_IN.rows)).map(([name]) => name);

/** Whether `text` says a picture's `name`, its words together and in order, as one of the thing or several: "The post office sorts the letters" says post-office, and letter. */
export const saysName = (text, name) => timesIn(wordsIn(text), wordsIn(name)) > 0;

/**
 * A reel with `pictures` ({ name: { rows, colours? } }) in place of what stood for them
 * (fill). A name given as 'person' is nobody's drawing: whoever stood there becomes the
 * outline of a person, who can be anyone, as Pixel Reel draws people its own way. The reel
 * given is not changed.
 */
export function withPictures(given, pictures) {
  const raw = structuredClone(given), drawings = { ...(raw.drawings ?? {}) };
  for (const [name, picture] of Object.entries(pictures)) {
    if (!Object.hasOwn(drawings, name)) continue;
    if (picture !== 'person') drawings[name] = { rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) };
    else if (!putSomebody(raw, name, { is: 'person' })) delete drawings[name];
  }
  if (Object.keys(drawings).length) raw.drawings = drawings; else delete raw.drawings;
  return raw;
}

/** Puts somebody (`who`: somebodyFor) wherever a thing called `name` stands, or is turned into, in reel `raw`, which is changed. True where a move still sends that name: a person cannot be sent, so what is sent keeps its card. */
function putSomebody(raw, name, who) {
  let sent = false;
  for (const { things, moves } of stagesOf(raw)) {
    for (const thing of things) if (thing?.is === name) becomes(thing, who);
    for (const move of moves) if (move?.do === 'change' && move.what === name) turnsInto(move, who);
    sent ||= moves.some((move) => move?.what === name);
  }
  return sent;
}

/** Whether a reel (reel.json, parsed) passes the format's own checks, so a player can play it. */
const plays = (raw) => {
  try {
    reelFromData(raw);
    return true;
  } catch (err) {
    if (err instanceof ReelError) return false;
    throw err;
  }
};

/** How many letters across a picture is. */
const across = (picture) => Math.max(0, ...picture.rows.map((row) => [...String(row)].length));

/**
 * withPictures, but only so far as the reel still plays: a drawing often comes in wider than
 * the card that stood for it, and two cards that stood side by side may then run into each
 * other. Each picture goes in by itself; one that makes the reel fail has what stands too close
 * to it step aside, keeping their order (laidOut in layout.mjs), if that mends it, and otherwise
 * is drawn narrower (shrunk), a letter at a time, until it fits as it stands or with its
 * neighbours stepped aside: the card that stood for it fit, so one as narrow as that will. Only
 * a picture that fits nowhere at all (the outline of a person wider than its card) is left
 * out, so whatever stood for it stays. Gives { raw, moved, shrunk, unfit }: `moved` the steps
 * taken (laidOut's, each with the `name` it made room for), `shrunk` the pictures drawn
 * narrower, as { name, from, to } (letters across), and `unfit` the names left out. A reel
 * that did not play before anything was put in gets every picture as it is, as there is
 * nothing to keep. The reel given is not changed.
 */
export function withPicturesThatFit(given, pictures) {
  if (!plays(given)) return { raw: withPictures(given, pictures), moved: [], shrunk: [], unfit: [] };
  let raw = given;
  const moved = [], smaller = [], unfit = [];
  /** The reel with `picture` in for `name`, as it stands or with what stands too close to it stepped aside: { raw, steps }, or null if neither plays. */
  const putIn = (name, picture) => {
    const tried = withPictures(raw, { [name]: picture });
    if (plays(tried)) return { raw: tried, steps: [] };
    const { raw: spread, steps } = laidOut(tried);
    return steps.length && plays(spread) ? { raw: spread, steps } : null;
  };
  for (const [name, picture] of Object.entries(pictures)) {
    if (!Object.hasOwn(raw.drawings ?? {}, name)) continue;
    let fit = putIn(name, picture);
    for (let cols = picture === 'person' ? 0 : across(picture) - 1; !fit && cols >= 1; cols--) {
      const narrower = shrunk(picture, cols);
      fit = putIn(name, narrower);
      if (fit) smaller.push({ name, from: across(picture), to: across(narrower) });
    }
    if (!fit) { unfit.push(name); continue; }
    raw = fit.raw;
    moved.push(...fit.steps.map((step) => ({ ...step, name })));
  }
  return { raw: raw === given ? structuredClone(given) : raw, moved, shrunk: smaller, unfit };
}

/**
 * Reel `raw` with each country's flag as the bank has it now: a reel carries its pictures as they were when it was made, and until
 * 24 Dec 2026 Ukraine's was blue and black. Only a flag of the same size gives way, so nothing in its scenes moves.
 */
export function flagsNow(raw, bank) {
  const drawings = raw?.drawings;
  if (drawings === null || typeof drawings !== 'object') return raw;
  const size = (rows) => (Array.isArray(rows) ? `${rows.length} ${rows[0]?.length}` : null), next = {};
  for (const name of Object.keys(drawings)) {
    if (!name.startsWith('flag-')) continue;
    const now = bank.find(name);
    if (now?.name === name && size(now.rows) === size(drawings[name]?.rows)) next[name] = { rows: now.rows, ...(now.colours ? { colours: now.colours } : {}) };
  }
  return Object.keys(next).length ? { ...raw, drawings: { ...drawings, ...next } } : raw;
}

/**
 * Reel `given` (reel.json, parsed) with the pictures it was made wanting, now the bank has
 * them (18 Dec 2026): `wished` are what it lacked when it was made (`missing` in its status).
 * It stood in for each as best it could then, and a reel keeps what it was made with, so
 * without this it would for good: by a plain card (fill), or, made before the service handed
 * reels the bank's pictures (11 Dec 2026), by a thing of the player's own with a label that
 * says what it is, a person labelled "Bee" or a house labelled "Hive". A card the bank now has
 * a picture for shows that picture, and one that is somebody ("police") shows them, as fill
 * would hand it today; a thing of the player's own
 * becomes the picture its label names only where the reel wished for that picture, as a label
 * alone says too little (a woman labelled "Fan" is somebody's fan, not an electric one), and
 * a label names it by itself or by its last word ("Other bee"). A
 * person's looks and clothes go with the person. Each picture goes in only where the reel still
 * plays with it, its things stepped aside where they need to be (laidOut). `bank` needs only
 * find(), and barredAs() to know a word with two meanings from somebody. Gives { raw, shown }: the
 * reel, and the pictures it now shows. The reel given is not changed.
 */
export function wishedFor(given, bank, wished = []) {
  if (given === null || typeof given !== 'object' || Array.isArray(given) || !plays(laidOut(given).raw)) return { raw: given, shown: [] };
  const own = given.drawings !== null && typeof given.drawings === 'object' && !Array.isArray(given.drawings) ? given.drawings : {};
  const pictureOf = (text) => (typeof text === 'string' ? bank.find(text) ?? null : null);
  const wants = new Set((Array.isArray(wished) ? wished : []).map((name) => pictureOf(name)?.name).filter((name) => name && !somebody(name)));
  /** Whether a label names wished picture `want`, by itself or by its last word: "Other bee" is a bee too. */
  const names = (label, want) => typeof label === 'string' && [label, label.trim().split(/\s+/).at(-1)].some((said) => pictureOf(said)?.name === want);
  let raw = given;
  const shown = [];
  const drawing = (picture) => ({ rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) });
  /**
   * Puts `picture` in by `change(reel, drawing)` on a copy of the reel, kept where the reel still plays: as it is drawn, or
   * else drawn narrower a letter at a time (shrunk), as a picture drawn for a reel is (withPicturesThatFit), for what stood
   * in for it fit. Where nothing does, what stood in stays.
   */
  const putIn = (picture, change) => {
    for (let cols = across(picture); cols >= 1; cols--) {
      const next = structuredClone(raw);
      change(next, drawing(cols === across(picture) ? picture : shrunk(picture, cols)));
      if (!plays(laidOut(next).raw)) continue;
      raw = next;
      shown.push(picture.name);
      return;
    }
  };
  for (const name of plainCards(given)) {
    const picture = pictureOf(name);
    if (picture && !isPlaceDrawing(picture)) putIn(picture, (next, drawn) => { next.drawings[name] = drawn; });
    const who = picture ? null : somebodyFor(name, bank);
    if (!who) continue;
    const next = structuredClone(raw);
    if (!putSomebody(next, name, who)) delete next.drawings[name];
    if (!Object.keys(next.drawings).length) delete next.drawings;
    if (!plays(laidOut(next).raw)) continue;
    raw = next;
    shown.push(name);
  }
  for (const want of wants) {
    const picture = pictureOf(want);
    if (!picture || isPlaceDrawing(picture) || Object.hasOwn(raw.drawings ?? {}, want)) continue;
    const standing = (th) => th !== null && typeof th === 'object' && th.rows === undefined && typeof th.is === 'string' && th.is !== want && !Object.hasOwn(own, th.is) && names(th.label, want);
    if (!stagesOf(raw).some(({ things }) => things.some(standing)) || Object.keys(raw.drawings ?? {}).length >= DRAWN_MAX.count) continue;
    putIn(picture, (next, drawn) => {
      for (const { things } of stagesOf(next)) {
        for (const th of things.filter(standing)) {
          th.is = want;
          delete th.wears; delete th.skin; delete th.hair;
        }
      }
      next.drawings = { ...(next.drawings ?? {}), [want]: drawn };
    });
  }
  return { raw, shown };
}

/** Where the service keeps the pictures it drew, beside the reels and never among them, so nothing deletes them after a month. */
const KEPT = 'bank/drawn';

/** How long the service goes without looking in the store for pictures another copy of it has drawn, in ms. */
const FRESH_MS = 60_000;

/**
 * A bank that grows: `bank` (createBank) with the pictures the service has drawn, kept in
 * `store` (store.mjs), one file a picture, named by the thing. Only a name and a drawing are
 * kept, never anything of the reel it was drawn for. It asks the store which names are kept
 * (once when it starts, and after that at most once in FRESH_MS, for what another copy of
 * the service has drawn since), and reads a picture only when a reel names it: however many
 * are kept, a service that has just woken reads a list and the few pictures its reel needs.
 *   find(wanted)    as the bank's, with the kept pictures too
 *   findPlace(wanted), places   as the bank's: the service never draws a place, so none is kept
 *   keep(picture)   keeps a picture the service drew ({ name, says, rows, colours?, seen }), for every later reel
 *   fill(raw, { matched, standIns, chosen })   as fill(), with the kept pictures too
 *   things()        as the bank's, with the kept pictures too (those not read yet by their names alone)
 *   named(wanted), barredAs(key), senses(wanted)   as the bank's
 *   ready()         resolves once it knows which pictures are kept
 *   size            how many pictures there are, kept ones included
 */
export function keptBank(store, bank = createBank(), { now = () => Date.now(), log = () => {} } = {}) {
  const keptAs = new Map(), waiting = new Set(), reading = new Map();   // the key a kept name is found by; the kept names not read yet; and those being read
  let looked = -Infinity, looking = null;
  const fileOf = (name) => `${KEPT}/${name}.json`;
  /** Asks the store which pictures are kept, at most once in FRESH_MS however many reels ask. */
  function refresh() {
    if (now() - looked < FRESH_MS) return looking ?? Promise.resolve();
    looked = now();
    looking = (async () => {
      try {
        for (const key of await store.list(KEPT)) {
          const name = /^([a-z][a-z0-9-]*)\.json$/.exec(key.slice(KEPT.length + 1))?.[1];
          // a picture kept under words with two meanings is never found by them: which meaning it was drawn for, nobody knows
          if (!name || keptAs.has(filedUnder(name)[0]) || bank.find(name)?.name === name || bank.twoMeanings?.(name)) continue;
          for (const under of filedUnder(name)) keptAs.set(under, name);
          waiting.add(name);
        }
      } catch (err) {
        log(`bank: the pictures kept in the store could not be listed: ${err.message}`);
      }
    })();
    return looking;
  }
  /** The kept picture a name as someone wrote it would be, if it is not in the bank yet (not read, or being read): by its own keys, or by what the lists call it. */
  const keptName = (wanted) => {
    const name = keptAs.get(keysOf(wanted).find((key) => keptAs.has(key))) ?? bank.named?.(wanted)?.name;
    return name && (waiting.has(name) || reading.has(name)) ? name : null;
  };
  /** Reads a kept picture into the bank, once; one that is not a sound picture is said and never asked for again, and one the store did not give is, by the next reel that names it. */
  function read(name) {
    if (!waiting.has(name)) return reading.get(name) ?? Promise.resolve();
    waiting.delete(name);
    const done = (async () => {
      let given = false;
      try {
        const kept = await store.get(fileOf(name));
        given = true;
        const picture = JSON.parse(kept);
        if (picture?.name !== name || pictureFaults(picture, { place: false }).length) throw new Error('it is not a sound picture of that name');
        bank.add(picture);
      } catch (err) {
        log(`bank: ${fileOf(name)} could not be read: ${err.message}`);
      }
      reading.delete(name);
      if (!given) waiting.add(name);   // its thing was drawn again, and that one kept no better, for want of one read (25 Dec 2026)
    })();
    reading.set(name, done);
    return done;
  }
  const ready = () => looking ?? refresh();
  return {
    get size() { return bank.size + waiting.size + reading.size; },
    ready,
    /** The bank as it is committed, whose pictures are to hand at once, for whoever cannot wait for find (card.mjs). */
    committed: bank,
    named: (wanted) => bank.named?.(wanted) ?? null,
    barredAs: (key) => bank.barredAs?.(key) ?? false,
    senses: (wanted) => bank.senses?.(wanted) ?? [],
    front: (wanted) => bank.front?.(wanted) ?? null,
    findPlace: (wanted) => bank.findPlace?.(wanted) ?? null,
    get places() { return bank.places ?? []; },
    things: () => [...(bank.things?.() ?? []), ...[...waiting].map((name) => ({ name, says: name.replace(/-/g, ' '), words: [] }))],
    async find(wanted) {
      await ready();
      if (!bank.find(wanted) && !keptName(wanted)) await refresh();
      const name = keptName(wanted);
      if (name) await read(name);
      return bank.find(wanted);
    },
    async keep(picture) {
      const kept = { name: picture.name, says: picture.says, rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}), seen: picture.seen, day: new Date(now()).toISOString().slice(0, 10) };
      await ready();
      if (pictureFaults(kept, { place: false }).length || waiting.has(kept.name) || reading.has(kept.name) || !bank.add(kept)) return false;   // the one it has is kept
      for (const under of filedUnder(kept.name)) keptAs.set(under, kept.name);
      try {
        await store.put(fileOf(kept.name), JSON.stringify(kept));
      } catch (err) {
        log(`bank: ${kept.name} could not be kept: ${err.message}`);   // it is still found until the service restarts
      }
      return true;
    },
    async fill(raw, { matched = null, standIns = null, chosen = false } = {}) {
      await ready();
      // a kept picture something was matched to, or stands in as, is read first, so it is found
      const instead = [...(matched?.values() ?? []), ...(standIns?.values() ?? [])];
      if (instead.length) await Promise.all([...new Set(instead.map(keptName).filter(Boolean))].map(read));
      const first = fill(raw, bank, { matched, standIns, chosen });
      if (!first.missing.length) return first;
      if (!first.missing.some(keptName)) await refresh();
      const names = [...new Set(first.missing.map(keptName).filter(Boolean))];
      if (!names.length) return first;
      await Promise.all(names.map(read));
      return fill(raw, bank, { matched, standIns, chosen });
    }
  };
}
