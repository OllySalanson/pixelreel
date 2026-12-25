// The picture bank as the website shows it (/bank, site/pages/bank.html): every picture drawn so
// far, group by group, for anyone to look through. Read only, and only what reads well to a
// visitor: a picture's name, what it is and the words that find it, never who drew it, what a
// reader took it for, or what is still to draw (that is the bank's own page on this computer,
// scripts/bank-browse.mjs). The bank is large, so the page is sent it in three goes: the names
// (every group and every picture's name) at once, the words that find each picture besides its
// name once a visitor goes to search, and each group's pictures as the page comes to them.
import { BANK_DIR, PLACE_GROUP, readNames, readPictures } from './bank.mjs';
import { daftPictures, drawingOf } from './daft.mjs';
import { EVERYBODY } from '../site/js/seats.js';

/**
 * What each group of the bank is called on the page, in the order its shelves stand: what people come to look at first, and
 * what is only useful last. A group missing here is called by its own name and stands after the rest, and a test says so.
 */
export const GROUP_TITLES = {
  'animals-land': 'Animals',
  myth: 'Myths and magic',
  'food-made': 'Food and drink',
  space: 'Space',
  'animals-air-water': 'Birds, bugs and sea life',
  vehicles: 'Vehicles',
  places: 'Places',
  'music-stage': 'Music and the stage',
  landmarks: 'Landmarks',
  clothes: 'Clothes',
  'sport-play': 'Sport and play',
  history: 'History',
  buildings: 'Buildings',
  home: 'At home',
  'weather-earth': 'Weather and the Earth',
  plants: 'Plants',
  'food-fresh': 'Fresh food',
  kitchen: 'In the kitchen',
  body: 'The body',
  science: 'Science',
  tech: 'Technology',
  'school-art': 'School and art',
  'travel-outdoors': 'Travel and the outdoors',
  health: 'Health',
  tools: 'Tools',
  'money-work': 'Money and work',
  energy: 'Energy',
  gear: 'Gear',
  'country-flags': 'Flags of the world',
  'signs-shapes': 'Signs and shapes'
};

/** A group's name on the page: its title, or its own name as words (food-made is "Food made"). */
export const groupTitle = (group) => GROUP_TITLES[group] ?? `${group[0].toUpperCase()}${group.slice(1).replace(/-/g, ' ')}`;

/** What a group's address may be: its name, as the bank's files are named. */
export const GROUP_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * The bank in `dir` as the page shows it: { drawn, groups }, each group { group, title,
 * place (a group of places, each as big as a whole scene), things, pictures }, in the order
 * their shelves stand (GROUP_TITLES); `things` lists each picture's [name, says, words], in the order of their
 * names, and `pictures` each one's { rows, colours, says, words } (no `words` where it has
 * none), for the large picture. Only pictures that are drawn, and listed.
 */
export function readShelf(dir = BANK_DIR) {
  const listed = new Map(readNames(dir).filter((entry) => entry.broken === undefined && typeof entry.name === 'string').map((entry) => [entry.name, entry]));
  const groups = new Map();
  for (const picture of readPictures(dir)) {
    const entry = listed.get(picture.name);
    if (picture.broken !== undefined || !Array.isArray(picture.rows) || !entry) continue;
    if (!groups.has(picture.group)) groups.set(picture.group, { group: picture.group, title: groupTitle(picture.group), place: picture.group === PLACE_GROUP, things: [], pictures: {} });
    const shelf = groups.get(picture.group);
    const says = String(entry.says ?? ''), words = Array.isArray(entry.words) ? entry.words.map(String) : [];
    shelf.things.push([picture.name, says, words]);
    shelf.pictures[picture.name] = { rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}), says, ...(words.length ? { words } : {}) };
  }
  const order = Object.keys(GROUP_TITLES), stands = ({ group }) => (order.includes(group) ? order.indexOf(group) : order.length);
  const sorted = [...groups.values()].sort((a, b) => stands(a) - stands(b));
  for (const shelf of sorted) shelf.things.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return { drawn: sorted.reduce((sum, shelf) => sum + shelf.things.length, 0), groups: sorted };
}

/**
 * The names the page is sent first (/bank/names.json): how many are drawn, and each group's title
 * and the names of its pictures, all the page needs to show every group and find a picture by its
 * name. Only names, as each costs it a dozen letters or so, where a picture's words cost it five
 * times that: with them it outgrew what a phone should wait for at 5,360 pictures (20 Dec 2026).
 */
export const shelfNames = (shelf) => ({
  drawn: shelf.drawn,
  groups: shelf.groups.map(({ group, title, place, things }) => ({ group, title, ...(place ? { place } : {}), names: things.map(([name]) => name) }))
});

/**
 * The words that find each picture besides its name (/bank/words.json), sent once a visitor goes to search: { words },
 * each picture's by its name, what it is and its other words as one line, as the search looks in them (hayOf, site/js/bank.js).
 */
export const shelfWords = (shelf) => ({ words: Object.fromEntries(shelf.groups.flatMap(({ things }) => things.map(([name, says, words]) => [name, [says, ...words].join(' ').trim()]))) });

/** One group's pictures, by name, as the page asks for them when it comes to that group. Null for a group the bank has no picture in. */
export function shelfGroup(shelf, group) {
  const found = shelf.groups.find((one) => one.group === group);
  return found ? { group, pictures: found.pictures } : null;
}

/** Everybody who turns up on Your reels while there is nothing on it (site/js/seats.js): { pictures }. */
export const seatPictures = (shelf) => ({ pictures: Object.fromEntries(EVERYBODY.map((name) => [name, drawingOf(shelf, name)]).filter(([, drawing]) => drawing)) });

/** The files the page asks for that are not a group's pictures, by their names, which no group may have (/bank/<name>.json). */
export const SHELF_FILES = { names: shelfNames, words: shelfWords, cartoon: daftPictures, seats: seatPictures };

/** What /bank/<name>.json sends: the names, the words, the cartoon machine's pictures, whoever comes to the picture house, or a group's pictures. Null for a group the bank has no picture in. */
export const shelfFile = (shelf, name) => (Object.hasOwn(SHELF_FILES, name) ? SHELF_FILES[name](shelf) : shelfGroup(shelf, name));
