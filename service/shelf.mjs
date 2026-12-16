// The picture bank as the website shows it (/bank, site/pages/bank.html): every picture drawn so
// far, group by group, for anyone to look through. Read only, and only what reads well to a
// visitor: a picture's name, what it is and the words that find it, never who drew it, what a
// reader took it for, or what is still to draw (that is the bank's own page on this computer,
// scripts/bank-browse.mjs). The bank is large, so the page is sent it in two goes: the index
// (every name, for the search) at once, and each group's pictures as the page comes to them.
import { BANK_DIR, PLACE_GROUP, readNames, readPictures } from './bank.mjs';

/** What each group of the bank is called on the page. A group missing here is called by its own name, and a test says so. */
export const GROUP_TITLES = {
  'animals-air-water': 'Birds, bugs and sea life',
  'animals-land': 'Animals',
  body: 'The body',
  buildings: 'Buildings',
  clothes: 'Clothes',
  'country-flags': 'Flags of the world',
  energy: 'Energy',
  'food-fresh': 'Fresh food',
  'food-made': 'Food and drink',
  gear: 'Gear',
  health: 'Health',
  history: 'History',
  home: 'At home',
  kitchen: 'In the kitchen',
  landmarks: 'Landmarks',
  'money-work': 'Money and work',
  'music-stage': 'Music and the stage',
  myth: 'Myths and magic',
  places: 'Places',
  plants: 'Plants',
  'school-art': 'School and art',
  science: 'Science',
  'signs-shapes': 'Signs and shapes',
  space: 'Space',
  'sport-play': 'Sport and play',
  tech: 'Technology',
  tools: 'Tools',
  'travel-outdoors': 'Travel and the outdoors',
  vehicles: 'Vehicles',
  'weather-earth': 'Weather and the Earth'
};

/** A group's name on the page: its title, or its own name as words (food-made is "Food made"). */
export const groupTitle = (group) => GROUP_TITLES[group] ?? `${group[0].toUpperCase()}${group.slice(1).replace(/-/g, ' ')}`;

/** What a group's address may be: its name, as the bank's files are named. */
export const GROUP_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * The bank in `dir` as the page shows it: { drawn, groups }, each group { group, title,
 * place (a group of places, each as big as a whole scene), things, pictures }, in the order
 * of their titles; `things` lists each picture's [name, says, words], in the order of their
 * names, and `pictures` each one's { rows, colours }. Only pictures that are drawn, and listed.
 */
export function readShelf(dir = BANK_DIR) {
  const listed = new Map(readNames(dir).filter((entry) => entry.broken === undefined && typeof entry.name === 'string').map((entry) => [entry.name, entry]));
  const groups = new Map();
  for (const picture of readPictures(dir)) {
    const entry = listed.get(picture.name);
    if (picture.broken !== undefined || !Array.isArray(picture.rows) || !entry) continue;
    if (!groups.has(picture.group)) groups.set(picture.group, { group: picture.group, title: groupTitle(picture.group), place: picture.group === PLACE_GROUP, things: [], pictures: {} });
    const shelf = groups.get(picture.group);
    shelf.things.push([picture.name, String(entry.says ?? ''), Array.isArray(entry.words) ? entry.words.map(String) : []]);
    shelf.pictures[picture.name] = { rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) };
  }
  const sorted = [...groups.values()].sort((a, b) => a.title.localeCompare(b.title, 'en-GB'));
  for (const shelf of sorted) shelf.things.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return { drawn: sorted.reduce((sum, shelf) => sum + shelf.things.length, 0), groups: sorted };
}

/** The index the page is sent first: how many are drawn, and each group's title and things, without their pictures. */
export const shelfIndex = (shelf) => ({ drawn: shelf.drawn, groups: shelf.groups.map(({ group, title, place, things }) => ({ group, title, ...(place ? { place } : {}), things })) });

/** One group's pictures, by name, as the page asks for them when it comes to that group. Null for a group the bank has no picture in. */
export function shelfGroup(shelf, group) {
  const found = shelf.groups.find((one) => one.group === group);
  return found ? { group, pictures: found.pictures } : null;
}
