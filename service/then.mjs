// What was there then: a film of long ago shows no thing that came later, where the bank has the older one. A writer names the plain
// "ship", which is our steamer: it stood for the slave ships of 1787, Darwin's Beagle and the ports of the Black Death, in ten scenes of
// twelve, while the bank's sailing ship was hardly used (24 Dec 2026). By plain rules, so no Claude is asked.

/** Each thing that came late: the year it came, what stood there before it, and what in Rome's day and earlier, where that is another again. */
export const CAME_LATER = {
  things: {
    ship: { from: 1850, before: 'sailing-ship', ancient: 'galley-ship' },
    'container-ship': { from: 1900, before: 'sailing-ship', ancient: 'galley-ship' },
    'city-skyline': { from: 1890, before: 'village' }
  },
  places: {
    'harbour-quay': { from: 1900, before: 'sea' },          // a container crane stands on it
    'open-ocean': { from: 1850, before: 'sea' },            // a steamer goes by
    'seaside-promenade': { from: 1850, before: 'sea' },
    'city-beach': { from: 1930, before: 'sea' },
    'london-street': { from: 1900, before: 'market-town' }, // a red bus, a taxi and a telephone box
    'new-york-street': { from: 1910, before: 'city-square' },
    'high-rise-city': { from: 1890, before: 'market-town' },
    'home-study': { from: 1985, before: 'library-room' },   // a laptop on the desk: it was Darwin's
    office: { from: 1910, before: 'library-room' },
    'meeting-room': { from: 1960, before: 'library-room' }, // glass towers out of the window
    'conference-hall': { from: 1945, before: 'theatre-auditorium' },
    'hospital-ward': { from: 1960, before: 'bedroom' }      // a screen over each bed
  }
};

const YEAR = /\b(1\d{3}|20[0-2]\d)s?\b(?! (?:people|men|women|children|soldiers|passengers|lives|miles|years|tonnes|pounds|of )|[,.]\d)/g;
/** Rome's day and earlier; and long ago, but later than that. */
const ANCIENT = /\b\d+ ?(?:BC|BCE)\b|\b(?:ancient|romans?|roman empire|pharaohs?|cleopatra|julius caesar|stone age|bronze age|iron age)\b/i, LONG_AGO = /\b(?:medieval|middle ages|vikings?|tudors?|aztecs?|spanish armada|black death)\b/i;
/** Words that bring a film back to now; and steam, which was there before the ships here say. */
const NOW = /\b(?:today|nowadays|these days|this year|right now|modern|online|search for|look (?:it |them )?up)\b/i, STEAM = /\bsteam/i;
/** Told as what happened, so a story that goes on from the year last said is still in it. */
const PAST = /\b(?:was|were|had|did|could|would|became|went|came|took|made|gave|got|saw|said|told|sent|held|kept|left|lost|led|met|ran|sold|spent|thought|won|wrote|drew|knew|grew|fell|found|fought|brought|built|began|set|\w{2,}ed)\b/i;

/** The year each scene of reel `raw` is in, or null: the last it says, or else the last said before it, as a story told in the past goes on from there. */
export function yearsOf(raw) {
  let at = null;
  return (Array.isArray(raw?.scenes) ? raw.scenes : []).map((scene) => {
    const says = [scene?.say, scene?.caption].filter((text) => typeof text === 'string').join('. '), years = [...says.matchAll(YEAR)].map((m) => Number(m[1]));
    if (years.length) at = Math.max(...years);
    else if (ANCIENT.test(says)) at = 0;
    else if (LONG_AGO.test(says)) at = 1400;
    else if (NOW.test(says)) return null;
    return STEAM.test(says) || (!years.length && !PAST.test(says)) ? null : at;
  });
}

/**
 * Changes in reel `raw`, scene by scene, whatever came later than the year it tells of to what was there then, places too, and gives back
 * each change as "ship as sailing-ship". `called(name)` is the picture a name as written is, and `has(name)` whether there is a picture of it.
 */
export function asItWas(raw, { called = (name) => name, has = () => true, hasPlace = () => true } = {}) {
  const years = yearsOf(raw), changed = [];
  const older = (list, name, year) => {
    const late = typeof name === 'string' && year !== null ? list[name] : undefined;
    return late && year < late.from ? (year < 500 && late.ancient) || late.before : null;
  };
  years.forEach((year, i) => {
    const picture = raw.scenes[i]?.picture;
    if (year === null || picture?.type !== 'stage') return;
    const put = (holder, key, instead) => { changed.push(`${holder[key]} as ${instead}`); holder[key] = instead; };
    const place = older(CAME_LATER.places, picture.place, year);
    if (place && hasPlace(place)) put(picture, 'place', place);
    const things = Array.isArray(picture.things) ? picture.things : [], moves = Array.isArray(picture.moves) ? picture.moves : [];
    for (const [one, key] of [...things.map((thing) => [thing, 'is']), ...moves.map((move) => [move, 'what'])]) {
      if (typeof one?.[key] !== 'string' || /steam/i.test(`${one[key]} ${one.label ?? ''}`)) continue;
      const thing = older(CAME_LATER.things, called(one[key]), year);
      if (thing && has(thing)) put(one, key, thing);
    }
  });
  return [...new Set(changed)];
}
