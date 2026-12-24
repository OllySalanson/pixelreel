#!/usr/bin/env node
// The picture bank's tool (docs/bank.md): how pictures get into bank/pictures, checked the
// same way every time, never written there by hand.
//
//   npm run bank -- list proposed/animals-land.jsonl proposed/food.jsonl
//       adds proposed names to the lists (a file's name is its group): each { "name", "says",
//       "words" }. A name the player has is left out, and so is a word that another thing is
//       found by; it says which, and why. A name the lists have already gains any new word.
//   npm run bank -- todo
//       each group: how many names it lists, how many are drawn, how many are left, how many
//       pictures are flagged to be drawn again.
//   npm run bank -- brief [--group animals-land] [--most 40] [--skip 40]
//       what whoever draws is told: the palette, the house style, the library's own drawings
//       to match, and the next names to draw (after the first --skip of them, for handing a
//       group out in several lots). Made from the code, so it is never out of step; --group places
//       gives the brief for places, which are whole pictures behind a stage. A name whose
//       drawings were twice taken for something else is left out (bank/tried.jsonl, which take
//       keeps): --again asks for those too. --flagged asks for the pictures flagged to be drawn
//       again (bank/flags.jsonl) instead.
//   npm run bank -- faults tray.jsonl
//       what is wrong with each drawing in a tray (a file of drawings, one a line).
//   npm run bank -- sheet tray.jsonl --out sheet.png [--blind | --staged]
//   npm run bank -- sheet --group animals-land --out sheet.png
//       the drawings on one page, to look at. --blind writes numbered pages without names
//       (sheet-01.png, sheet-02.png), for somebody who has not been told what they are.
//       Places (the places group) go on pages of their own; --staged draws each place as a
//       scene, with things standing in front of it.
//   npm run bank -- take tray.jsonl --seen seen.jsonl [--pass cow,pig] [--fair] [--again] [--by "who drew them"]
//       puts a tray's drawings in the bank: each must be free of faults and on a list of names,
//       and must have been known without its name (seen.jsonl: { "n": 3, "seen": "a cow" }, n
//       being its number on the blind sheet) or passed by eye (--pass). --fair says the names
//       passed were judged fair with their names under them, by both judges of a lot
//       (scripts/bank-lot.mjs), not by eye. The rest are named, to be drawn again. --again replaces a picture the bank has; a flagged one is replaced without
//       it, and its flag goes. A drawing taken for something else is noted in bank/tried.jsonl:
//       after two such drawings of a name, brief leaves it out.
//   npm run bank -- gave-up engine dish-rack
//       notes that whoever drew a tray left these names out, as they could not make them look
//       like themselves: it counts as a drawing nobody knew, so two of those and brief stops asking.
//   npm run bank -- home kept/ --out home/
//       brings home the pictures the service drew for visitors' reels (docs/bank.md, "Bringing
//       them home"): kept/ holds its bank/drawn/*.json, copied down from the store. Writes
//       home/tray.jsonl, the ones whose name is on a list and the bank lacks, to be looked at
//       blind and taken like any tray, and home/unlisted.jsonl, the names on no list, to be
//       sorted into groups and added with list first.
//   npm run bank -- wanted [wanted.json] [--json]
//       the pictures reels have asked for that nobody has drawn (docs/bank.md, "The pictures
//       wanted"): each name with how many reels asked for it, most first, and what drawing them
//       all would take in Claude Code sessions, for a maintainer to say yes or no. Read
//       from the live store (gcloud, as npm run ready does), or from a copy of its
//       bank/wanted.json. Names the bank has a picture of by now are left out. The pictures asked
//       for by hand (bank/asked.jsonl, service/wanted.mjs) come first. It draws nothing.
//   npm run bank -- check
//       everything wrong with the bank as it stands: its lists and its pictures.
//   npm run bank -- find "tea bags" honeybee
//       what the bank finds for a name as someone might write it (or the player's own thing it is,
//       such as its tv for "television": BUILT_IN_WORDS in service/bank.mjs), and, for words with two
//       meanings (bank/two-meanings.jsonl), the picture they no longer find.
//   npm run bank -- browse [--port 8077] [--no-open]
//       every picture and every name still to draw on one page, in a browser on this computer
//       only (scripts/bank-browse.mjs): searched, counted, and kept up to date as the bank
//       changes. A press on a picture flags it to be drawn again (bank/flags.jsonl).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { THINGS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { AIR, DRAWN_MAX, GROUND, isPlaceDrawing, PLACE_SIZE } from '../src/stage.js';
import { BANK_DIR, builtIn, builtInFor, builtInWord, createBank, filedUnder, isSomebody, namesIt, nameFaults, PLACE_COLOURS, PLACE_GROUP, pictureFaults, readLines, readNames, readPictures, readSenses, readTwoMeanings, renamedFrom, SENSES, somebodyFor, trimmed, TWO_MEANINGS, PLACE_WORDS_MAX, WORDS_MAX } from '../service/bank.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** What each palette letter is, in words, for whoever draws. */
const LETTERS = {
  k: 'black (the outline)', w: 'cream white', c: 'pale cream', e: 'grey-blue (metal, glass, stone)', y: 'yellow', o: 'orange', r: 'red', R: 'dark red',
  b: 'blue', B: 'dark blue', g: 'green', G: 'dark green', t: 'teal', p: 'purple', n: 'brown', N: 'dark brown', S: 'tan', d: 'mid brown', s: 'pale peach'
};

/** The library's drawings whoever draws is shown, to match. */
const EXAMPLES = ['letter', 'kettle', 'guitar', 'gas-meter', 'laptop', 'tree', 'piggy-bank'];

/** What a picture's `seen` says of one passed by the lot's two judges, who saw it with its name under it (take, `fair`). */
export const FAIR = 'judged fair with its name by two Claudes';

/** A picture as its line in the bank: its fields in one order, so a change shows as one line. */
const lineOf = ({ name, rows, colours, by, day, seen }) => JSON.stringify({ name, rows, ...(colours && Object.keys(colours).length ? { colours } : {}), by, day, seen });

/** Everything wrong with the bank in `dir`, as messages: [] when it is sound. */
export function bankFaults(dir = BANK_DIR) {
  const faults = [], names = readNames(dir), pictures = readPictures(dir), listed = new Map();
  for (const entry of names) {
    const where = `names/${entry.group}: ${entry.name ?? entry.broken ?? '?'}`;
    if (entry.broken !== undefined) { faults.push(`names/${entry.group}: a line is not JSON: ${entry.broken}`); continue; }
    for (const fault of nameFaults(entry, { place: entry.group === PLACE_GROUP })) faults.push(`${where}: ${fault}`);
    // a television is the player's tv, handed to a reel before the bank is asked: nothing on a list would be found by it
    if (entry.group !== PLACE_GROUP) for (const text of [entry.name, ...(Array.isArray(entry.words) ? entry.words : [])]) if (typeof text === 'string' && builtInWord(text)) faults.push(`${where}: "${text}" is the player's own ${builtInWord(text)} (BUILT_IN_WORDS in service/bank.mjs), so nothing is found by it here`);
      else if (typeof text === 'string' && isSomebody(text)) faults.push(`${where}: "${text}" is somebody (service/somebody.mjs), and nobody in the bank is a person`);
    if (listed.has(entry.name)) faults.push(`${where}: is listed in ${listed.get(entry.name).group} too`);
    else listed.set(entry.name, entry);
  }
  const drawn = new Set();
  for (const picture of pictures) {
    const where = `pictures/${picture.group}: ${picture.name ?? picture.broken ?? '?'}`;
    if (picture.broken !== undefined) { faults.push(`pictures/${picture.group}: a line is not JSON: ${picture.broken}`); continue; }
    const place = picture.group === PLACE_GROUP;
    for (const fault of [...pictureFaults(picture, { place }), ...(place ? [] : nameFaults(picture))]) faults.push(`${where}: ${fault}`);
    if (drawn.has(picture.name)) faults.push(`${where}: is in the bank twice`);
    drawn.add(picture.name);
    const entry = listed.get(picture.name);
    if (!entry) faults.push(`${where}: is not on a list of names`);
    else if (entry.group !== picture.group) faults.push(`${where}: its name is listed in ${entry.group}`);
    for (const key of ['by', 'day', 'seen']) if (typeof picture[key] !== 'string' || !picture[key].trim()) faults.push(`${where}: "${key}" is missing: who drew it, the day, and what it was taken for unnamed`);
  }
  for (const name of readTried(dir).keys()) {
    if (!listed.has(name)) faults.push(`tried: ${name}: is not on a list of names`);
    else if (drawn.has(name)) faults.push(`tried: ${name}: is in the bank, so what it was once taken for should be gone`);
  }
  const sound = pictures.filter(isSound);
  for (const clash of createBank(sound).clashes) faults.push(`pictures: ${clash}`);
  for (const clash of createBank(names.filter((entry) => entry.broken === undefined && typeof entry.name === 'string').map((entry) => ({ ...entry, words: Array.isArray(entry.words) ? entry.words : [] }))).clashes) faults.push(`names: ${clash}`);
  const prints = new Map(sound.map((picture) => [picture.name, printOf(picture)])), flagged = new Set();
  for (const line of existsSync(join(dir, FLAGS)) ? readLines(join(dir, FLAGS)) : []) {
    if (line.broken !== undefined) { faults.push(`flags: a line is not JSON: ${line.broken}`); continue; }
    const where = `flags: ${line.name ?? '?'}`;
    if (!['name', 'drawing', 'at'].every((key) => typeof line[key] === 'string' && line[key])) faults.push(`${where}: a flag is { "name", "drawing", "at" }`);
    else if (flagged.has(line.name)) faults.push(`${where}: is flagged twice`);
    else if (!listed.has(line.name)) faults.push(`${where}: is not on a list of names`);
    else if (!prints.has(line.name)) faults.push(`${where}: has no picture in the bank to draw again`);
    else if (prints.get(line.name) !== line.drawing) faults.push(`${where}: has been drawn again since it was flagged, so its flag should be gone`);
    flagged.add(line.name);
  }
  faults.push(...twoMeaningFaults(dir, listed), ...senseFaults(dir, listed));
  faults.push(...readCoverage(dir).faults);
  return [...new Set(faults)];
}

/**
 * What is wrong with the words with two meanings in `dir` (readTwoMeanings), given the names
 * `listed` ({ name: entry }): each is { words, picture, other, was? }, its picture is on a list,
 * a name it says the picture was is on none, and no name or word on the lists is those words,
 * which would hand the wrong kind of thing to a reel that means the other thing.
 */
function twoMeaningFaults(dir, listed) {
  const faults = [], lines = readTwoMeanings(dir), barred = new Map();
  for (const line of lines) {
    if (line.broken !== undefined) { faults.push(`two meanings: a line is not JSON: ${line.broken}`); continue; }
    const where = `two meanings: ${line.words ?? '?'}`;
    if (!['words', 'picture', 'other'].every((key) => typeof line[key] === 'string' && line[key].trim()) || (line.was !== undefined && typeof line.was !== 'string')) { faults.push(`${where}: a line is { "words", "picture", "other", "was"? }`); continue; }
    if (!listed.has(line.picture)) faults.push(`${where}: its picture ${line.picture} is not on a list of names`);
    if (line.was !== undefined && listed.has(line.was)) faults.push(`${where}: ${line.was} is on a list of names still, though it was changed to ${line.picture}`);
    for (const key of filedUnder(line.words)) barred.set(key, line);
  }
  for (const entry of listed.values()) {
    if (entry.group === PLACE_GROUP) continue;   // a place's own words are only ever asked of places (createBank)
    for (const text of [entry.name, ...(Array.isArray(entry.words) ? entry.words : [])]) {
      const line = filedUnder(text).map((key) => barred.get(key)).find(Boolean);
      if (line) faults.push(`names/${entry.group}: ${entry.name}: "${text}" also means ${line.other}, so nothing is found by it (${TWO_MEANINGS}): name what the picture shows`);
    }
  }
  return faults;
}

/**
 * What is wrong with what words mean where others are said with them in `dir` (readSenses), given the names `listed`
 * ({ name: entry }): each is { word, is, near }, `is` a name on a list, one of the player's own things or somebody,
 * and `near` words none of which is the word itself, which would give it away wherever it is said.
 */
function senseFaults(dir, listed) {
  const faults = [], seen = new Set();
  for (const line of readSenses(dir)) {
    if (line.broken !== undefined) { faults.push(`senses: a line is not JSON: ${line.broken}`); continue; }
    const { word, is, near } = line, where = `senses: ${word ?? '?'} as ${is ?? '?'}`;
    if (![word, is].every((text) => typeof text === 'string' && text.trim()) || !Array.isArray(near) || !near.length || !near.every((text) => typeof text === 'string' && text.trim())) { faults.push(`${where}: a line is { "word", "is", "near" }`); continue; }
    if (!listed.has(is) && !builtIn(is) && !somebodyFor(is)) faults.push(`${where}: ${is} is not on a list of names, nor the player's own`);
    if (near.some((text) => filedUnder(text).some((key) => filedUnder(word).includes(key)))) faults.push(`${where}: a word is not said near itself`);
    if (seen.has(`${word} ${is}`)) faults.push(`${where}: is in ${SENSES} twice`);
    seen.add(`${word} ${is}`);
  }
  return faults;
}

/** The name a picture has now, for a name written before it changed to say what it shows (readTwoMeanings). */
const nameNow = (dir) => { const renamed = renamedFrom(readTwoMeanings(dir)); return (name) => renamed.get(name) ?? name; };

/** A picture line that can be drawn: JSON, with rows. */
const isSound = (picture) => picture.broken === undefined && Array.isArray(picture.rows);

/**
 * A drawing's print: the start of a hash of its rows and colours, so the same drawing is known
 * again. What a drawing was taken for (tried.jsonl) and a flag (flags.jsonl) name a drawing by it.
 */
export const printOf = (drawing) => createHash('sha256').update(JSON.stringify([drawing.rows, drawing.colours ?? {}])).digest('hex').slice(0, 8);

/**
 * Adds proposed names to the bank's lists in `dir`: `proposed` is { group: [{ name, says, words }] }.
 * A name listed already stays where it is, as what it is, and gains any new word proposed for
 * it. Gives { added, widened, left: [{ name, why }], dropped: [{ name, word, why }] }: how
 * many names were added and how many gained a word, each name left out (it has a fault, or
 * the player or a list has it), and each word dropped (another thing is found by it).
 */
export function listNames(proposed, { dir = BANK_DIR } = {}) {
  const lists = new Map(), listed = new Map(), left = [], dropped = [];
  // a place and a thing may be found by the same word (createBank), so each kind claims words of its own
  const claimed = { thing: new Map(), place: new Map() }, kindOf = (group) => (group === PLACE_GROUP ? 'place' : 'thing');
  let added = 0, widened = 0;
  const claim = (text, name, group) => { for (const key of filedUnder(text)) claimed[kindOf(group)].set(key, name); };
  const holder = (text, group) => filedUnder(text).map((key) => claimed[kindOf(group)].get(key)).find(Boolean);
  // words with two meanings are nobody's: whoever proposes one is told to name what the picture shows
  const twoMeanings = new Map(readTwoMeanings(dir).filter((line) => typeof line.words === 'string').flatMap((line) => filedUnder(line.words).map((key) => [key, line])));
  // (a place may be found by them: a stage is never at a flower bed's "border")
  const twoMeaning = (text, group) => { if (kindOf(group) === 'place') return null; const line = filedUnder(text).map((key) => twoMeanings.get(key)).find(Boolean); return line ? `it also means ${line.other}: name what the picture shows` : null; };
  // another name for one of the player's own things (a television is its tv) is the player's, never a picture's in the bank
  // and a name of somebody (a judge, a customer) is one of the people the player draws
  const players = (text, group) => (kindOf(group) !== 'thing' ? null : builtInWord(text) ? `it is the player's own ${builtInWord(text)}` : isSomebody(text) ? 'it is somebody, and nobody in the bank is a person' : null);
  for (const entry of readNames(dir).filter((e) => e.broken === undefined)) {
    entry.words = [...(entry.words ?? [])];
    lists.set(entry.group, [...(lists.get(entry.group) ?? []), entry]);
    listed.set(entry.name, entry);
    claim(entry.name, entry.name, entry.group);
    for (const word of entry.words ?? []) claim(word, entry.name, entry.group);
  }
  // every proposed name is claimed before any word, so a thing keeps its own name over another's word for it
  const fresh = [], again = [];
  for (const [group, entries] of Object.entries(proposed)) {
    for (const entry of entries) {
      const name = entry?.name ?? entry?.broken ?? '?', faults = entry?.broken !== undefined ? ['this line is not JSON'] : nameFaults({ ...entry, words: [] }, { place: group === PLACE_GROUP });
      if (!faults.length && listed.has(entry.name) && kindOf(listed.get(entry.name).group) !== kindOf(group)) { left.push({ name, why: `the lists have a ${kindOf(listed.get(entry.name).group)} called that already` }); continue; }
      if (!faults.length && listed.has(entry.name)) { again.push(entry); continue; }   // listed already: it may still gain a word
      const why = faults.length ? faults.join('; ') : twoMeaning(entry.name, group) ?? players(entry.name, group) ?? (holder(entry.name, group) ? `${holder(entry.name, group)} is found by that name` : null);
      if (why) { left.push({ name, why }); continue; }
      claim(entry.name, entry.name, group);
      const taken = { group, name: entry.name, says: entry.says.trim(), words: [] };
      listed.set(entry.name, taken);
      fresh.push({ entry, taken });
    }
  }
  /** Gives a listed name the proposed words that are sound and nobody else's, up to the most a name may have. How many it gained. */
  const gain = (taken, words) => {
    let gained = 0;
    for (const word of Array.isArray(words) ? words : []) {
      const fault = nameFaults({ name: taken.name, says: taken.says, words: [word] }).length ? 'it is not a plain word in small letters' : twoMeaning(word, taken.group) ?? players(word, taken.group);
      const other = fault ? null : holder(word, taken.group);
      if (fault || other) { if (other !== taken.name) dropped.push({ name: taken.name, word: String(word), why: fault ?? `${other} is found by it` }); continue; }
      const most = kindOf(taken.group) === 'place' ? PLACE_WORDS_MAX : WORDS_MAX;
      if (taken.words.length >= most) { dropped.push({ name: taken.name, word, why: `a name is found by ${most} other words at most` }); continue; }
      claim(word, taken.name, taken.group);
      taken.words.push(word);
      gained++;
    }
    return gained;
  };
  for (const { entry, taken } of fresh) {
    gain(taken, entry.words);
    lists.set(taken.group, [...(lists.get(taken.group) ?? []), taken]);
    added++;
  }
  for (const entry of again) {
    if (gain(listed.get(entry.name), entry.words)) widened++;
    else left.push({ name: entry.name, why: 'it is listed already' });
  }
  if (added || widened) {
    mkdirSync(join(dir, 'names'), { recursive: true });
    for (const [group, entries] of lists) writeFileSync(join(dir, 'names', `${group}.jsonl`), `${entries.map(({ name, says, words }) => JSON.stringify({ name, says, words: words ?? [] })).join('\n')}\n`);
  }
  return { added, widened, left, dropped };
}

/** What whoever draws is told, with the `names` to draw ([{ name, says }]). */
export function brief(names = []) {
  const examples = EXAMPLES.map((name) => JSON.stringify({ name, rows: THINGS[name].rows, ...(THINGS[name].colours ? { colours: THINGS[name].colours } : {}) }));
  return `# Drawing pictures for Pixel Reel's picture bank

Pixel Reel makes short narrated pixel-art explainers ("How do bees make honey?"). Things stand
on a little stage: a bee, a hive, a jar. You are drawing those things, so that when a question
needs a bee there is a bee, not a person with "bee" written under it.

Each picture is rows of letters, one letter a pixel. It is shown three screen pixels to one of
its own, about a fifth of the screen wide, with a short label under it.

## The letters

"." is see-through. The palette: ${Object.entries(PALETTE).map(([letter, colour]) => `${letter} ${colour} ${LETTERS[letter] ?? ''}`.trim()).join(', ')}.

For a colour the palette lacks (pink, grey, a darker yellow), add it to "colours" under a
letter the palette does not use: "colours": { "P": "#f29ac0", "h": "#6f7c8a" }. Four of your
own at most, and only when the thing needs them.

## The style (every picture, no exceptions)

- Outlined in k, one pixel thick, all the way round. Flat colours inside. A little shading in
  the darker shade of the same colour (r and R, g and G, b and B, n and N), and one or two w
  pixels of shine on anything glossy.
- Known at a glance from its shape alone. Draw it from the side or the front, the way a
  child's picture book would: the one view everybody knows. A giraffe is its neck; a kettle is
  its spout and handle. If the shape is not enough, it is the wrong view.
- Big and simple. 14 to 24 letters across and 10 to 22 down for most things; up to ${DRAWN_MAX.cols} by
  ${DRAWN_MAX.rows} for something long or tall (a whale, a giraffe, a lighthouse). Never smaller than 8 by 8.
  Few, clear parts beat fine detail: at this size a detail is one pixel.
- It stands on its bottom row and fills its box: no empty row or column at any edge.
- Every row the same length. Count them. This is the fault made most often.
- No words, letters or numbers in it. No face on a thing that has none. An animal has an eye
  (one k pixel, or w with a k dot), looks friendly, and faces left.
- Never a brand, a logo, a character from a film, game, book or cartoon, or a real person.
  Draw the plain, generic thing.
- Never a red cross on white: it is the Red Cross's own sign, by law. First aid is a white
  cross on green.
- Never a human being: Pixel Reel draws people its own way, each as who they are. Where a
  name is a figure (a statue, a scarecrow, a snowman, an astronaut in a suit), draw it so
  that no skin shows and nobody could take it for a particular kind of person.
- Symmetrical things are drawn symmetrical. Curves are stepped evenly (2, 1, 1, 2), not jagged.

## The library's own drawings, to match

${examples.join('\n')}

## What to write

A tray: a file with one JSON object a line (JSON Lines), nothing else in it:

{"name":"bee","rows":["...kk...","..kyyk.."],"colours":{"w":"#dff3ff"}}

"name" is the name you were given, unchanged; "colours" only if you added letters.

## How to work

Draw about twelve, then:

1. npm run bank -- faults your-tray.jsonl          and mend every fault it names.
2. npm run bank -- sheet your-tray.jsonl --out your-sheet.png          and look at the PNG.
   Be hard on your own drawings: would a child know each one without its label? Is anything
   lopsided, a blob, too small, missing its outline? Draw again whatever falls short (replace
   its line: one line a name), and look again.

A thing you cannot make recognisable at this size, leave out, and say so.
${names.length ? `\n## The names to draw\n\n${names.map((entry) => `- ${entry.name}: ${entry.says}`).join('\n')}\n` : ''}`;
}

/**
 * What whoever draws places is told, with the `names` to draw ([{ name, says }]): a place is
 * not a thing, but the whole picture behind a stage (PLACE_SIZE in src/stage.js).
 */
export function placeBrief(names = []) {
  const { cols, rows, scale } = PLACE_SIZE, ground = Math.ceil((GROUND - PLACE_SIZE.y) / scale), air = Math.ceil((AIR - PLACE_SIZE.y) / scale);
  return `# Drawing places for Pixel Reel's picture bank

Pixel Reel makes short narrated pixel-art explainers. Each scene is a little stage: people and
things stand in a row along the ground, in five spots, with short labels under them, and a
place behind them. You are drawing places: a laboratory, a football stadium, a farm. When a
question is about an experiment, its scene is in a laboratory, not an office.

A place is one picture the size of the whole scene: exactly ${cols} letters across and ${rows}
rows down, one letter a pixel, shown three screen pixels to one of its own, as the things in
front of it are.

## The letters

There is nothing see-through: every letter is a colour. The palette: ${Object.entries(PALETTE).map(([letter, colour]) => `${letter} ${colour} ${LETTERS[letter] ?? ''}`.trim()).join(', ')}.

For a colour the palette lacks, add it to "colours" under a letter the palette does not use:
"colours": { "P": "#f29ac0", "h": "#6f7c8a" }. ${PLACE_COLOURS} of your own at most.

## Where things stand on it

- Rows ${ground} to ${rows - 1} (counting from 0) are the ground or floor: things stand on row ${ground}, and
  their labels are written over rows ${ground + 1} to ${rows - 1}. Keep the floor plain (one or two
  flat colours, a few lines at most), so a label on it can be read.
- Things in the air (a cloud, a plane, a letter on its way) have their feet at row ${air}.
- Things in front are 10 to 30 letters wide and up to 26 tall, so rows ${ground - 26} to ${ground - 1} are mostly hidden
  behind them in the middle of the picture. Put what says which place it is above that, high
  on the wall or in the sky (rows 0 to ${ground - 27}), and at the left and right edges.

## The style

- Flat colours with a little shading in the darker shade of the same colour, and black (k)
  outlines round the things in the place (a window, a bench, a goal), as Pixel Reel's own
  places and things have.
- Calmer and less bright than the things in front, so they stand out against it: muted
  walls and skies, the strongest colours kept for small details.
- Known at a glance: draw the few things that say which place it is (a laboratory's benches
  of flasks and a fume cupboard; a stadium's stands of crowd, floodlights and pitch lines),
  big and simple. One view, straight on, as a stage set would be.
- No words, letters or numbers in it, no brand, no real building, and no people: a crowd far
  off is coloured dots, never faces.
- Every row exactly ${cols} letters. Count them. This is the fault made most often.

## What to write

A tray: a file with one JSON object a line (JSON Lines), nothing else in it:

{"name":"laboratory","rows":["...${cols} letters...", ...${rows} rows],"colours":{"P":"#f29ac0"}}

"name" is the name you were given, unchanged; "colours" only if you added letters. Drawing it
with a short program of your own that writes the rows is fine, as long as what comes out is a
drawing in the house style.

## How to work

1. npm run bank -- faults your-tray.jsonl          and mend every fault it names.
2. npm run bank -- sheet your-tray.jsonl --out your-sheet.png          and look at the PNG,
   with a thing or two in front (npm run bank -- sheet your-tray.jsonl --staged --out staged.png).
   Would somebody know which place it is without being told? Do the things in front stand out?
${names.length ? `\n## The places to draw\n\n${names.map((entry) => `- ${entry.name}: ${entry.says}`).join('\n')}\n` : ''}`;
}

let canvasModule = null;
async function canvas() {
  if (!canvasModule) {
    canvasModule = await import('@napi-rs/canvas');
    canvasModule.GlobalFonts.registerFromPath(join(ROOT, 'fonts', 'orange-kid.woff2'), 'Orange Kid');
  }
  return canvasModule;
}

/** Drawings on one page as a PNG: each on a pale card, standing on one line, with its name, or with `number(i)` when it is given. Places (isPlaceDrawing) are two to a row, at four screen pixels to one of theirs. */
export async function sheetPng(drawn, { number = null, perRow, scale } = {}) {
  const { createCanvas } = await canvas();
  const places = drawn.length > 0 && drawn.every(isPlaceDrawing), most = places ? PLACE_SIZE : DRAWN_MAX;
  perRow ??= places ? 2 : 6;
  scale ??= places ? 4 : 5;
  const cw = most.cols * scale + 30, ch = most.rows * scale + 46;
  const c = createCanvas(perRow * cw + 10, Math.ceil(drawn.length / perRow) * ch + 10), g = c.getContext('2d');
  g.fillStyle = '#b9c6d2';
  g.fillRect(0, 0, c.width, c.height);
  drawn.forEach((d, n) => {
    const x = 10 + (n % perRow) * cw, y = 10 + Math.floor(n / perRow) * ch, left = x + Math.round((cw - 10 - d.rows[0].length * scale) / 2), top = y + 8 + (most.rows - d.rows.length) * scale;
    g.fillStyle = '#dfe7ee';
    g.fillRect(x, y, cw - 10, ch - 10);
    d.rows.forEach((row, j) => [...row].forEach((letter, i) => {
      if (letter === '.') return;
      g.fillStyle = d.colours?.[letter] ?? PALETTE[letter];
      g.fillRect(left + i * scale, top + j * scale, scale, scale);
    }));
    g.fillStyle = '#1a1a1a';
    g.font = '20px "Orange Kid"';
    g.textBaseline = 'top';
    g.textAlign = 'center';
    g.fillText(number ? String(number(n)) : d.name, x + (cw - 10) / 2, y + most.rows * scale + 12);
  });
  return c.toBuffer('image/png');
}

/**
 * Places on one page as a PNG, each as a scene: a stage in it with a few things standing in front
 * and their labels, drawn by the player's own kit, so whoever draws a place can see whether
 * what stands on it still stands out. With its name under it.
 */
export async function stagedPng(drawn, { perRow = 2, scale = 2 } = {}) {
  const { createCanvas } = await canvas();
  const { createKit } = await import('../src/kit.js');
  const cw = 320 * scale + 20, ch = 180 * scale + 40;
  const c = createCanvas(perRow * cw + 10, Math.ceil(drawn.length / perRow) * ch + 10), g = c.getContext('2d');
  g.fillStyle = '#b9c6d2';
  g.fillRect(0, 0, c.width, c.height);
  drawn.forEach((d, n) => {
    const x = 10 + (n % perRow) * cw, y = 10 + Math.floor(n / perRow) * ch;
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.beginPath(); g.rect(0, 0, 320, 180); g.clip();
    const things = [
      { id: 'a', is: 'woman', spot: 'far-left', label: 'Sam' }, { id: 'b', is: 'laptop', spot: 'left', label: 'A laptop' },
      { id: 'c', is: 'kettle', spot: 'right' }, { id: 'd', is: 'man', spot: 'far-right', label: 'Alex' }, { id: 'e', is: 'letter', spot: 'middle', up: true, label: 'Up high' }
    ];
    createKit(g).picture({ type: 'stage', place: d.name, things, moves: [{ do: 'pulse', on: 'b' }] }, 3, { [d.name]: { rows: d.rows, ...(d.colours ? { colours: d.colours } : {}) } });
    g.restore();
    g.fillStyle = '#1a1a1a';
    g.font = '20px "Orange Kid"';
    g.textBaseline = 'top';
    g.textAlign = 'center';
    g.fillText(d.name, x + 160 * scale, y + 180 * scale + 8);
  });
  return c.toBuffer('image/png');
}

/** How many drawings of a name may be taken for something else before brief stops asking for it. */
export const TRIES = 2;

/**
 * The names whose drawings were taken for something else, in the bank in `dir`: a Map of
 * name to [{ seen, drawing }], `drawing` being a short print of the drawing that was shown,
 * so the same one looked at twice counts once. Kept by take() in tried.jsonl, one name a line.
 */
export function readTried(dir = BANK_DIR) {
  const file = join(dir, 'tried.jsonl');
  if (!existsSync(file)) return new Map();
  const now = nameNow(dir);
  return new Map(readLines(file).filter((line) => typeof line.name === 'string' && Array.isArray(line.tries)).map((line) => [now(line.name), line.tries]));
}

/** The names that brief no longer asks for: each has had TRIES drawings taken for something else. */
export const leftOut = (dir = BANK_DIR) => new Set([...readTried(dir)].filter(([, tries]) => tries.length >= TRIES).map(([name]) => name));

/** The file of the pictures flagged to be drawn again, in the bank's folder. */
export const FLAGS = 'flags.jsonl';

/**
 * The pictures flagged to be drawn again, in the bank in `dir`: a Map of name to { drawing, at },
 * `drawing` being the print of the picture that was flagged (printOf) and `at` when. Kept by
 * flag() in flags.jsonl, one name a line; take() takes a flag away when it takes the name again.
 */
export function readFlags(dir = BANK_DIR) {
  const file = join(dir, FLAGS);
  if (!existsSync(file)) return new Map();
  const now = nameNow(dir);
  return new Map(readLines(file).filter((line) => typeof line.name === 'string' && typeof line.drawing === 'string').map(({ name, drawing, at }) => [now(name), { drawing, at }]));
}

/** Writes the flags, one name a line in the order of the names; with none left, there is no file. */
const writeFlags = (dir, flags) => {
  const file = join(dir, FLAGS);
  if (!flags.size) { if (existsSync(file)) unlinkSync(file); return; }
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, [...flags].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, { drawing, at }]) => `${JSON.stringify({ name, drawing, at })}\n`).join(''));
};

/** An error that says which kind it is in `code`, for the page that asked (bank-browse.mjs). */
const failed = (message, code) => Object.assign(new Error(message), { code });

/**
 * Flags the bank's picture of `name` in `dir` to be drawn again, or with `on: false` takes the
 * flag away. `drawing`, when given, is the print of the picture whoever flagged it saw: if the
 * bank's picture has been drawn again since, nothing changes. Gives the flag ({ name, drawing,
 * at }), or null once taken away. Throws with code 'missing' for a name with no picture, and
 * 'redrawn' for a picture drawn again since it was seen. Flagging one flagged already keeps
 * the time it was first flagged.
 */
export function flag(given, { dir = BANK_DIR, on = true, drawing, at = new Date().toISOString() } = {}) {
  const name = nameNow(dir)(given);
  const picture = readPictures(dir).find((one) => isSound(one) && one.name === name);
  if (!picture) throw failed(`the bank has no picture of ${name}`, 'missing');
  const print = printOf(picture);
  if (drawing !== undefined && drawing !== print) throw failed(`${name} has been drawn again since`, 'redrawn');
  const flags = readFlags(dir), before = JSON.stringify([...flags]);
  if (!on) flags.delete(name);
  else if (flags.get(name)?.drawing !== print) flags.set(name, { drawing: print, at });
  if (JSON.stringify([...flags]) !== before) writeFlags(dir, flags);
  return on ? { name, ...flags.get(name) } : null;
}

/**
 * How far the bank in `dir` has got: { groups: [{ group, listed, drawn, left, gaveUp, flagged }],
 * all }, the groups in the order of their files and `all` the same for the whole bank. `left`
 * is what is still to be drawn, `gaveUp` the names no brief asks for any more (leftOut), and
 * `flagged` the pictures flagged to be drawn again.
 */
export function bankCounts(dir = BANK_DIR) {
  const pictures = readPictures(dir).filter(isSound), drawn = new Set(pictures.map((picture) => picture.name)), not = leftOut(dir);
  const flags = readFlags(dir), flagged = new Set(pictures.filter((picture) => flags.get(picture.name)?.drawing === printOf(picture)).map((picture) => picture.name));
  const groups = new Map();
  for (const entry of readNames(dir)) if (entry.broken === undefined && typeof entry.name === 'string') groups.set(entry.group, [...(groups.get(entry.group) ?? []), entry.name]);
  const count = (names) => {
    const have = names.filter((name) => drawn.has(name)).length, gaveUp = names.filter((name) => !drawn.has(name) && not.has(name)).length;
    return { listed: names.length, drawn: have, left: names.length - have - gaveUp, gaveUp, flagged: names.filter((name) => flagged.has(name)).length };
  };
  return { groups: [...groups].map(([group, names]) => ({ group, ...count(names) })), all: count([...groups.values()].flat()) };
}

/** The file of figures on how much the bank covers, worked out elsewhere, in the bank's folder (docs/bank.md, "Coverage"). */
export const COVERAGE = 'coverage.json';

/** The most figures the coverage file may have. */
export const COVERAGE_FIGURES = 6;

/**
 * The figures in the bank's coverage file in `dir`, as { coverage, faults }: `coverage` is
 * { figures: [{ label, have, of }], groups?: { <group>: { have, of } }, day?, about? }, or null
 * when there is no file or it has a fault (each said in `faults`), so nothing half right is shown.
 */
export function readCoverage(dir = BANK_DIR) {
  const file = join(dir, COVERAGE);
  if (!existsSync(file)) return { coverage: null, faults: [] };
  let raw;
  try { raw = JSON.parse(readFileSync(file, 'utf8')); } catch { return { coverage: null, faults: ['coverage: the file is not JSON'] }; }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return { coverage: null, faults: ['coverage: the file is { "figures": [{ "label", "have", "of" }] }'] };
  const faults = [], part = (value) => ({ have: value.have, of: value.of });
  const share = (value, where) => {
    const sound = value !== null && typeof value === 'object' && Number.isInteger(value.have) && Number.isInteger(value.of) && value.have >= 0 && value.of >= 1 && value.have <= value.of;
    if (!sound) faults.push(`coverage: ${where}: "have" and "of" are whole numbers, "of" at least 1 and "have" no more than "of"`);
  };
  if (!Array.isArray(raw.figures) || !raw.figures.length || raw.figures.length > COVERAGE_FIGURES) faults.push(`coverage: "figures" is a list of 1 to ${COVERAGE_FIGURES} figures`);
  else raw.figures.forEach((figure, i) => {
    if (typeof figure?.label !== 'string' || !figure.label.trim() || figure.label.length > 40) faults.push(`coverage: figure ${i + 1}: "label" is a few words, 40 letters at most`);
    share(figure, `figure ${i + 1}`);
  });
  const groups = raw.groups ?? {};
  if (groups === null || typeof groups !== 'object' || Array.isArray(groups)) faults.push('coverage: "groups" is { "<group>": { "have", "of" } }');
  else for (const [group, value] of Object.entries(groups)) share(value, `groups: ${group}`);
  for (const key of ['day', 'about']) if (raw[key] !== undefined && (typeof raw[key] !== 'string' || raw[key].length > 120)) faults.push(`coverage: "${key}" is a short line of words`);
  if (faults.length) return { coverage: null, faults };
  return {
    coverage: {
      figures: raw.figures.map((figure) => ({ label: figure.label.trim(), ...part(figure) })),
      ...(Object.keys(groups).length ? { groups: Object.fromEntries(Object.entries(groups).map(([group, value]) => [group, part(value)])) } : {}),
      ...(raw.day ? { day: raw.day } : {}),
      ...(raw.about ? { about: raw.about } : {})
    },
    faults
  };
}

/**
 * A tray's drawings, each with its number (its line, from 1) and its faults, trimmed of empty
 * edges. A place (a name the lists of the bank in `dir` have in the places group) is kept as it is.
 */
export function readTray(file, { dir = BANK_DIR } = {}) {
  const places = new Set(readNames(dir).filter((entry) => entry.group === PLACE_GROUP).map((entry) => entry.name));
  return readLines(file).map((line, i) => {
    if (line.broken !== undefined) return { n: i + 1, name: `line ${i + 1}`, faults: ['this line is not JSON'] };
    const place = places.has(line.name) || isPlaceDrawing(line);
    const picture = !place && Array.isArray(line.rows) && line.rows.every((row) => typeof row === 'string') && line.rows.length ? trimmed(line) : line;
    return { ...picture, n: i + 1, faults: pictureFaults(picture, { place }) };
  });
}

/**
 * Puts a tray's drawings in the bank in `dir`. Resolves to { taken: [names], left: [{ name, why }] }.
 * `seen` is what each was taken for without its name ({ n: seen }), `pass` the names passed by eye,
 * or, `fair`, judged fair with their names under them by both judges of a lot (scripts/bank-lot.mjs).
 * A picture the bank has is replaced only `again`, or when it is flagged to be drawn again
 * (flag), and its flag then goes.
 */
export function take(tray, { dir = BANK_DIR, seen = {}, pass = [], fair = false, again = false, by, day = new Date().toISOString().slice(0, 10) }) {
  const listed = new Map(readNames(dir).filter((entry) => entry.broken === undefined).map((entry) => [entry.name, entry]));
  const groups = new Map(), taken = [], left = [], inTray = new Set();
  for (const picture of readPictures(dir)) groups.set(picture.group, [...(groups.get(picture.group) ?? []), picture]);
  const has = (name) => [...groups.values()].some((pictures) => pictures.some((picture) => picture.name === name));
  const tried = readTried(dir), before = JSON.stringify([...tried]), flags = readFlags(dir), now = nameNow(dir);
  // a tray drawn to a brief from before a name changed to say what its picture shows is taken under the name it has now
  pass = pass.map(now);
  const passed = fair ? FAIR : 'passed by eye';
  for (const given of tray) {
    const drawing = { ...given, name: now(given.name) };
    const entry = listed.get(drawing.name), said = String(seen[drawing.n] ?? '').trim().slice(0, 60);
    const why = drawing.faults.length ? drawing.faults.join('; ')
      : inTray.has(drawing.name) ? 'it is in the tray twice'
      : !entry ? 'its name is not on a list of names (bank/names)'
      : has(drawing.name) && !again && !flags.has(drawing.name) ? 'the bank has it already (--again replaces it)'
      : !said && !pass.includes(drawing.name) ? 'nobody has looked at it without its name'
      : said && !namesIt(entry, said) && !pass.includes(drawing.name) ? `it was taken for "${said}"`
      : null;
    inTray.add(drawing.name);
    if (why?.startsWith('it was taken for')) {
      // noted, so that a name nobody can draw to be known stops being asked for (TRIES); the same drawing shown again is not another try
      const print = printOf(drawing), tries = tried.get(entry.name) ?? [];
      if (!tries.some((one) => one.drawing === print)) tried.set(entry.name, [...tries, { seen: said, drawing: print }]);
    }
    if (why) { left.push({ name: drawing.name, why }); continue; }
    tried.delete(entry.name);   // known at last: what it was once taken for no longer matters
    const picture = { name: entry.name, rows: drawing.rows, colours: drawing.colours, by, day, seen: !said ? passed : namesIt(entry, said) ? said : `${said} (${passed})` };
    groups.set(entry.group, [...(groups.get(entry.group) ?? []).filter((p) => p.name !== entry.name), picture]);
    taken.push(entry.name);
  }
  if (taken.length) {
    mkdirSync(join(dir, 'pictures'), { recursive: true });
    for (const [group, pictures] of groups) {
      if (!pictures.some((picture) => taken.includes(picture.name))) continue;
      writeFileSync(join(dir, 'pictures', `${group}.jsonl`), `${pictures.sort((a, b) => (a.name < b.name ? -1 : 1)).map(lineOf).join('\n')}\n`);
    }
  }
  if (JSON.stringify([...tried]) !== before) writeTried(dir, tried);
  // drawn again: a flag was asking for this drawing, not the next
  if (taken.some((name) => flags.has(name))) writeFlags(dir, new Map([...flags].filter(([name]) => !taken.includes(name))));
  return { taken, left };
}

const writeTried = (dir, tried) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'tried.jsonl'), [...tried].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, tries]) => `${JSON.stringify({ name, tries })}\n`).join(''));
};

/**
 * Notes that whoever drew gave up on each of `names` in the bank in `dir`: a try at it that
 * nobody knew (readTried). Gives { noted: [names], left: [{ name, why }] }: a name on no list,
 * or one the bank has, is not noted.
 */
export function gaveUp(names, { dir = BANK_DIR } = {}) {
  const listed = new Set(readNames(dir).filter((entry) => entry.broken === undefined).map((entry) => entry.name)), drawn = new Set(readPictures(dir).map((picture) => picture.name));
  const tried = readTried(dir), noted = [], left = [], now = nameNow(dir);
  for (const name of names.map(now)) {
    if (!listed.has(name)) { left.push({ name, why: 'its name is not on a list of names (bank/names)' }); continue; }
    if (drawn.has(name)) { left.push({ name, why: 'the bank has it' }); continue; }
    const tries = tried.get(name) ?? [];
    tried.set(name, [...tries, { seen: 'not drawn: it could not be made to look like itself', drawing: `none-${tries.length + 1}` }]);
    noted.push(name);
  }
  if (noted.length) writeTried(dir, tried);
  return { noted, left };
}

/**
 * Sorts the pictures the service kept (`kept`: a folder of its bank/drawn/*.json) for the bank in
 * `dir`. Resolves to { tray, unlisted, had, broken }: `tray` the drawings whose name, or a word
 * it is found by, is on a list and that the bank lacks, each under the list's name; `unlisted`
 * the names on no list, as { name, says, words: [] } for a proposed list; `had` the names the
 * bank has already; `broken` the files that are not a picture.
 */
export function home(kept, { dir = BANK_DIR } = {}) {
  const listed = new Map();
  // what the service draws is a thing, never a place, so only the things' names and words find it
  for (const entry of readNames(dir).filter((entry) => entry.broken === undefined && entry.group !== PLACE_GROUP)) {
    for (const text of [entry.name, ...(entry.words ?? [])]) for (const under of filedUnder(text)) if (!listed.has(under)) listed.set(under, entry.name);
  }
  const has = new Set(readPictures(dir).filter((picture) => picture.broken === undefined).map((picture) => picture.name));
  const tray = [], unlisted = [], had = [], broken = [], inTray = new Set();
  for (const file of readdirSync(kept).filter((file) => file.endsWith('.json')).sort()) {
    let picture;
    try { picture = JSON.parse(readFileSync(join(kept, file), 'utf8')); } catch { picture = null; }
    if (!picture || typeof picture.name !== 'string' || !Array.isArray(picture.rows)) { broken.push(file); continue; }
    const name = filedUnder(picture.name).map((under) => listed.get(under)).find(Boolean);
    if (!name) unlisted.push({ name: picture.name, says: picture.says ?? picture.name, words: [] });
    else if (has.has(name) || inTray.has(name)) had.push(picture.name);
    else { inTray.add(name); tray.push({ name, rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) }); }
  }
  return { tray, unlisted, had, broken };
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { json: { type: 'boolean' }, group: { type: 'string' }, most: { type: 'string' }, skip: { type: 'string' }, out: { type: 'string' }, blind: { type: 'boolean' }, staged: { type: 'boolean' }, seen: { type: 'string' }, pass: { type: 'string' }, fair: { type: 'boolean' }, again: { type: 'boolean' }, flagged: { type: 'boolean' }, by: { type: 'string' }, dir: { type: 'string' }, port: { type: 'string' }, 'no-open': { type: 'boolean' } }
  });
  const [command, ...rest] = positionals, dir = values.dir ?? BANK_DIR;
  const names = () => readNames(dir).filter((entry) => entry.broken === undefined), pictures = () => readPictures(dir).filter((picture) => picture.broken === undefined);

  if (command === 'list') {
    const proposed = Object.fromEntries(rest.map((file) => [basename(file).replace(/\.jsonl$/, ''), readLines(file)]));
    const { added, widened, left, dropped } = listNames(proposed, { dir });
    for (const { name, why } of left) console.log(`left out: ${name}: ${why}`);
    for (const { name, word, why } of dropped) console.log(`${name}: without "${word}": ${why}`);
    console.log(`${added} names added to the lists, ${widened} given more words, ${left.length} left out, ${dropped.length} words dropped`);
    const faults = bankFaults(dir);
    for (const fault of faults) console.log(`the bank: ${fault}`);
    process.exitCode = faults.length ? 1 : 0;
  } else if (command === 'todo') {
    const { groups, all } = bankCounts(dir);
    const line = (what, { listed, drawn, left, gaveUp, flagged }) => console.log(`${what.padEnd(20)} ${String(listed).padStart(4)} listed ${String(drawn).padStart(5)} drawn ${String(left).padStart(5)} left ${String(gaveUp).padStart(4)} not known twice${flagged ? ` ${String(flagged).padStart(4)} flagged` : ''}`);
    for (const { group, ...counts } of groups) line(group, counts);
    line('the whole bank', all);
  } else if (command === 'brief') {
    const drawn = new Set(pictures().map((picture) => picture.name));
    const skip = Number(values.skip) || 0, not = values.again ? new Set() : leftOut(dir);
    const flags = readFlags(dir), inGroup = (entry) => !values.group || entry.group === values.group;
    const next = (values.flagged ? names().filter((entry) => inGroup(entry) && flags.has(entry.name))
      : values.group ? names().filter((entry) => inGroup(entry) && !drawn.has(entry.name) && !not.has(entry.name)) : []).slice(skip, skip + (Number(values.most) || 40));
    // whoever draws a name again is told what the last drawing of it was taken for, or that the bank's was flagged
    const tried = readTried(dir), last = (entry) => tried.get(entry.name)?.findLast((one) => !one.drawing.startsWith('none-'))?.seen;
    const told = (entry) => (flags.has(entry.name) ? { ...entry, says: `${entry.says} (the bank's drawing of it was flagged as not good enough: make this one plainly better)` }
      : last(entry) ? { ...entry, says: `${entry.says} (a drawing of it was taken for "${last(entry)}": make this one plainly not that)` } : entry);
    process.stdout.write((values.group === PLACE_GROUP ? placeBrief : brief)(next.map(told)));
  } else if (command === 'faults') {
    const tray = readTray(rest[0], { dir }), bad = tray.filter((drawing) => drawing.faults.length);
    for (const drawing of bad) console.log(`${drawing.name}: ${drawing.faults.join('; ')}`);
    console.log(`${tray.length} drawings, ${bad.length} with faults`);
    process.exitCode = bad.length ? 1 : 0;
  } else if (command === 'sheet') {
    if (!values.out) throw new Error('say where the sheet goes: --out sheet.png');
    const drawn = (rest[0] ? readTray(rest[0], { dir }) : pictures().filter((picture) => !values.group || picture.group === values.group).map((picture, i) => ({ ...picture, n: i + 1, faults: [] }))).filter((drawing) => !drawing.faults.length);
    // places are far bigger than things: they go on pages of their own, a few to a page
    const places = drawn.filter(isPlaceDrawing), things = drawn.filter((drawing) => !isPlaceDrawing(drawing));
    if (values.staged) {
      writeFileSync(values.out, await stagedPng(places));
      console.log(`${values.out}: ${places.length} places, each with things standing in it`);
    } else if (!values.blind) {
      writeFileSync(values.out, await sheetPng(things.length ? things : places));
      if (things.length && places.length) writeFileSync(values.out.replace(/(\.png)?$/, '-places.png'), await sheetPng(places));
      console.log(`${values.out}: ${drawn.length} drawings`);
    } else {
      const pages = [];
      for (let at = 0; at < things.length; at += 24) pages.push(things.slice(at, at + 24));
      for (let at = 0; at < places.length; at += 6) pages.push(places.slice(at, at + 6));
      for (const [i, page] of pages.entries()) {
        const file = values.out.replace(/(\.png)?$/, `-${String(i + 1).padStart(2, '0')}.png`);
        writeFileSync(file, await sheetPng(page, { number: (i) => page[i].n }));
        console.log(`${file}: numbers ${page.map((drawing) => drawing.n).join(', ')}`);
      }
    }
  } else if (command === 'take') {
    if (!values.by) throw new Error('say who drew them: --by "Claude Fable 5.2, in a Claude Code session"');
    const seen = Object.fromEntries((values.seen ? readLines(values.seen) : []).filter((line) => Number.isInteger(line.n) && typeof line.seen === 'string').map((line) => [line.n, line.seen]));
    const { taken, left } = take(readTray(rest[0], { dir }), { dir, seen, pass: (values.pass ?? '').split(',').map((name) => name.trim()).filter(Boolean), fair: values.fair, again: values.again, by: values.by });
    for (const { name, why } of left) console.log(`not taken: ${name}: ${why}`);
    console.log(`${taken.length} taken into the bank, ${left.length} not`);
    const faults = bankFaults(dir);
    for (const fault of faults) console.log(`the bank: ${fault}`);
    process.exitCode = faults.length ? 1 : 0;
  } else if (command === 'gave-up') {
    const { noted, left } = gaveUp(rest.flatMap((names) => names.split(',')).map((name) => name.trim()).filter(Boolean), { dir });
    for (const { name, why } of left) console.log(`not noted: ${name}: ${why}`);
    const out = leftOut(dir);
    console.log(`${noted.length} noted as given up on, ${noted.filter((name) => out.has(name)).length} of them now left out of the briefs`);
  } else if (command === 'home') {
    if (!rest[0] || !values.out) throw new Error('npm run bank -- home kept/ --out home/');
    const { tray, unlisted, had, broken } = home(rest[0], { dir });
    const lines = (list) => list.map((line) => `${JSON.stringify(line)}\n`).join('');
    mkdirSync(values.out, { recursive: true });
    writeFileSync(join(values.out, 'tray.jsonl'), lines(tray));
    writeFileSync(join(values.out, 'unlisted.jsonl'), lines(unlisted));
    for (const file of broken) console.log(`not a picture: ${file}`);
    console.log(`${tray.length} to look at (${join(values.out, 'tray.jsonl')}), ${unlisted.length} on no list (${join(values.out, 'unlisted.jsonl')}), ${had.length} the bank has already`);
  } else if (command === 'wanted') {
    const { readAsked, readWanted, wantedInWords, wantedReport } = await import('../service/wanted.mjs');
    let list;
    if (rest[0]) list = JSON.parse(readFileSync(rest[0], 'utf8'));
    else {
      const { liveSide } = await import('./ready.mjs');
      list = await readWanted(liveSide().live);
    }
    const bank = createBank(pictures(), names(), { twoMeanings: readTwoMeanings(dir) });
    const report = wantedReport(list, { asked: readAsked(dir), has: (name, entry) => Boolean(entry.place ? bank.findPlace(name) : builtInFor(name, bank) ?? somebodyFor(name, bank) ?? bank.find(name)) });
    console.log(values.json ? JSON.stringify(report, null, 1) : wantedInWords(report));
  } else if (command === 'check') {
    const faults = bankFaults(dir);
    for (const fault of faults) console.log(fault);
    console.log(`${names().length} names listed, ${pictures().length} pictures, ${faults.length} faults`);
    process.exitCode = faults.length ? 1 : 0;
  } else if (command === 'find') {
    const bank = createBank(pictures(), names(), { twoMeanings: readTwoMeanings(dir) });
    const said = (wanted) => {
      const two = bank.twoMeanings(wanted);
      if (two) return `nothing: it also means ${two.other}, so it no longer finds ${two.picture}${two.was ? ` (once called ${two.was})` : ''}`;
      if (builtInFor(wanted, bank)) return `the player's own ${builtInFor(wanted, bank)}`;
      const who = somebodyFor(wanted, bank);
      if (who) return `somebody, whom the player draws: ${who.is}${who.wears ? ` in ${who.wears}` : ''}`;
      return bank.find(wanted)?.name ?? (bank.findPlace(wanted) ? `the place ${bank.findPlace(wanted).name}` : 'not in the bank');
    };
    for (const wanted of rest) console.log(`${wanted}: ${said(wanted)}`);
  } else if (command === 'browse') {
    const { browse } = await import('./bank-browse.mjs');
    await browse({ dir, port: values.port, open: !values['no-open'] });
  } else {
    console.log('npm run bank -- list | todo | brief | faults | sheet | take | gave-up | home | wanted | check | find | browse (see the top of scripts/bank.mjs)');
    process.exitCode = command ? 2 : 0;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err.message); process.exitCode = 1; });
}
