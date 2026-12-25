// Where a visitor is, so that a reel answers for their own country: who issues a birth certificate, what a law says, what
// day it is. It is guessed at no cost, from the browser's own time zone and then the languages it asks for, and shown on a
// small button in the bar, which opens a list to choose another from (Anywhere too, for a reel that answers for everyone),
// and the United Kingdom's four nations, whose answers often differ (16 Dec 2026). What is chosen is kept on this
// device only, and goes with every reel asked for (placeHeaders): the service tells the writer (whenAndWhere in
// service/writer.mjs), and reads the same code on its side to check it (isPlace) and to guess for a request that says
// nothing (guessPlace). Nothing here touches the page until it is asked, so Node can load it.
import { ASK_FIRST, countedOff, mayCount } from './count.js';
import { hears } from './onepress.js';
import { deviceStorage } from './stored.js';
import { ZONES } from './zones.js';

/** The United Kingdom's nations, by their ISO 3166-2 codes, each a place of its own to choose. */
export const NATIONS = { 'GB-ENG': 'England', 'GB-SCT': 'Scotland', 'GB-WLS': 'Wales', 'GB-NIR': 'Northern Ireland' };

/** What is sent for a visitor who chose Anywhere: a reel that answers generally, guessed nowhere. */
export const ANYWHERE = 'anywhere';

/** Where a choice is kept on this device. */
export const PLACE = 'pixelreel-place';

/** Other names a visitor may look for a country by, besides its name and its code. */
const ALSO = { GB: ['uk', 'britain', 'great britain'], US: ['usa', 'america', 'united states'], NL: ['holland'], AE: ['uae', 'emirates'], CZ: ['czech republic'], CI: ['ivory coast'], MM: ['burma'], SZ: ['swaziland'], TR: ['turkey', 'turkiye'], KR: ['korea'], KP: ['korea'], CD: ['congo'], CG: ['congo'], VA: ['vatican'] };

let byZone = null;
/** The country of each time zone, by every name a browser may give it (zones.js). */
const zoneCountries = () => (byZone ??= new Map(Object.entries(ZONES).flatMap(([country, zones]) => zones.split(' ').map((zone) => [zone, country]))));

/** True if `place` is a country (by its two-letter code) or one of the UK's nations. */
export const isPlace = (place) => typeof place === 'string' && (Object.hasOwn(ZONES, place) || Object.hasOwn(NATIONS, place));

/** The country a place is in: GB for Scotland. */
export const countryOf = (place) => place.slice(0, 2);

/**
 * Where a browser is, by its time zone (`zone`, as Intl gives it) and, where that says nothing, the first of its
 * `languages` that names a country (en-US, fr-CA): a country's code, or null. Never a nation: nothing a browser
 * says tells Scotland from England.
 */
export function guessPlace({ zone = null, languages = [] } = {}) {
  const fromZone = typeof zone === 'string' ? zoneCountries().get(zone) : null;
  if (fromZone) return fromZone;
  for (const tag of languages) {
    let region = null;
    try { region = new Intl.Locale(tag).region ?? null; } catch { /* not a language tag */ }
    if (region && Object.hasOwn(ZONES, region)) return region;
  }
  return null;
}

let names = null;
/** A place's name, in English: United Kingdom, Scotland, France. */
export function placeName(place) {
  if (NATIONS[place]) return NATIONS[place];
  try { names ??= new Intl.DisplayNames(['en-GB'], { type: 'region' }); } catch { return place; }
  return names.of(place) ?? place;
}

let shortNames = null;
/** A place's name for the small button in the bar: the short one where there is one (UK, US), else as long as is shown whole. */
export function shortName(place) {
  if (place === 'GB-NIR') return 'N. Ireland';
  if (NATIONS[place]) return NATIONS[place];
  let short = place;
  try { short = (shortNames ??= new Intl.DisplayNames(['en-GB'], { type: 'region', style: 'short' })).of(place) ?? place; } catch { /* the code, then */ }
  return short.length > 12 ? place : short;
}

/** The browser's own time zone, or null. */
export function ownZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; }
}

/** What was chosen on this device (a place, or ANYWHERE), or null if nothing was. */
export function chosenPlace(storage = deviceStorage()) {
  let kept = null;
  try { kept = storage?.getItem(PLACE) ?? null; } catch { /* nowhere to keep it */ }
  return kept === ANYWHERE || isPlace(kept) ? kept : null;
}

/** Where reels are made for: what was chosen here, else the guess, else ANYWHERE. */
export function currentPlace(storage = deviceStorage()) {
  return chosenPlace(storage) ?? guessPlace({ zone: ownZone(), languages: globalThis.navigator?.languages ?? [] }) ?? ANYWHERE;
}

/** The clocks of a browser that will not say where it is: that of nowhere in particular. */
const NOWHERE = /^(?:UTC|UCT|GMT|Zulu|Universal|Greenwich|Etc\/.+)$/;

/**
 * Whether the law wants whoever has this device asked before they are counted: by where they are, or by where they say they are. A browser that hides where
 * it is may be anywhere, so it is taken to, unless they have said themselves (25 Dec 2026).
 */
export function askFirst(storage = deviceStorage()) {
  const chosen = chosenPlace(storage), zone = ownZone(), guess = guessPlace({ zone, languages: globalThis.navigator?.languages ?? [] });
  return [chosen, guess].some((place) => ASK_FIRST.includes(place)) || (!isPlace(chosen) && (guess === null || NOWHERE.test(zone ?? '')));
}

/** Whether whoever has this device is not to be counted (came.js): they said so, their browser asks every site not to, or the law where they are wants them asked first. */
export function uncounted(storage = deviceStorage()) {
  const { globalPrivacyControl: gpc, doNotTrack: dnt } = globalThis.navigator ?? {};
  return countedOff() || !mayCount({ gpc, dnt }) || askFirst(storage);
}

/**
 * The headers that say where a reel is for, to go with every request for one (POST /try): the place, and the browser's time zone for the day;
 * and that whoever asks is not to be counted (came.js), so that the account they are signed in to keeps nothing for that (Accounts.reeled).
 */
export function placeHeaders(storage = deviceStorage()) {
  const zone = ownZone();
  return { 'x-reel-place': currentPlace(storage), ...(zone ? { 'x-reel-zone': zone } : {}), ...(uncounted(storage) ? { 'x-reel-count': 'off' } : {}) };
}

/** Every place to choose from, in the order of their names, each nation of the UK under it: [{ place, name, nation }]. */
export function placeList() {
  const countries = Object.keys(ZONES).map((place) => ({ place, name: placeName(place) })).sort((a, b) => a.name.localeCompare(b.name, 'en-GB'));
  return countries.flatMap((one) => (one.place === 'GB' ? [one, ...Object.keys(NATIONS).map((place) => ({ place, name: NATIONS[place], nation: true }))] : [one]));
}

/** Letters as they are compared when looking for a place: no capitals, no accents. */
const plain = (words) => words.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Words as they are compared, a name's and what was typed alike: plain letters of any alphabet, "&" as "and", and one space for each run of anything else. */
const tidyWords = (words) => plain(words).replaceAll('&', ' and ').replace(/[^\p{L}]+/gu, ' ').trim();

/** Every name a place is looked for by: its own, the one the list shows now (`shown`: a browser that translates the page changes it), and those in the visitor's languages (`own`, namesIn). */
const namesOf = ({ name, shown = name, own = [] }) => [...new Set([name, shown, ...own])];

/**
 * What a place is called in each of `languages`, as a browser gives them, but for English, which the list is in: somebody
 * who looks for Deutschland finds Germany (24 Dec 2026).
 */
export function namesIn(place, languages) {
  if (!ZONES[place]) return [];
  return [...new Set(languages.filter((language) => !/^en\b/i.test(language)).flatMap((language) => {
    try { return [ownNames(language).of(place)]; } catch { return []; }
  }))];
}
const inLanguage = new Map();
const ownNames = (language) => {
  if (!inLanguage.has(language)) inLanguage.set(language, new Intl.DisplayNames([language], { type: 'region' }));
  return inLanguage.get(language);
};

/**
 * The ways a place may be typed: its name, code and other words, with an apostrophe as a gap ("d ivoire") or as nothing
 * ("divoire"), and "St" as "Saint" too. What was typed is tidied as they are, so "Trinidad & Tobago", "Guinea-Bissau" and
 * "Côte d’Ivoire", as the list shows them, find their place: typed, their marks were looked for among names that had lost
 * theirs, and found nothing (odd-data hunt F5, 18 Dec 2026).
 */
function waysOf(one) {
  const { place } = one, ways = namesOf(one).flatMap((name) => {
    const words = `${name} ${place.replace('-', ' ')} ${(ALSO[place] ?? []).join(' ')}`;
    return [words.replace(/[’‘'`]/g, ' '), words.replace(/[’‘'`]/g, '')].map(tidyWords);
  });
  for (const way of [...ways]) if (/(^| )st( |$)/.test(way)) ways.push(way.replace(/(^| )st(?= |$)/g, '$1saint'));
  return ways;
}

/** True if a place's name, code or other words have a word starting with what was typed (`typed`), or are it. */
export function placeMatches(one, typed) {
  if (!plain(typed).trim()) return true;
  const looked = tidyWords(typed);
  if (!looked) return false;   // marks alone, which no name is
  return waysOf(one).some((way) => way.split(' ').some((word, i, all) => all.slice(i).join(' ').startsWith(looked)));
}

/**
 * How well a place answers what was typed (`typed`), to put the best first: 3 where it is the place's code, its whole name or
 * another name for it ("UK", "USA", "UAE", "Niger"), 2 where its name starts with it, 1 where it only has a word starting with
 * it (placeMatches), and 0 where it does not match at all. Found in the order of their names alone, typing "UK" put Ukraine above
 * the United Kingdom it is short for, where a quick press on the top line chose Ukraine (people hunt F2, 18 Dec 2026).
 */
export function placeRank(one, typed) {
  if (!placeMatches(one, typed)) return 0;
  const looked = tidyWords(typed);
  if (!looked) return 1;
  if ([one.place.replace('-', ' '), ...namesOf(one), ...(ALSO[one.place] ?? [])].some((way) => tidyWords(way) === looked)) return 3;
  return waysOf(one).some((way) => way.startsWith(looked)) ? 2 : 1;
}

/** The places of `list` (placeList) that match what was typed, the best first (placeRank), and those as good in the list's own order. */
export function placesFound(list, typed) {
  return list.map((one, at) => ({ one, at, rank: placeRank(one, typed) })).filter(({ rank }) => rank > 0)
    .sort((a, b) => b.rank - a.rank || a.at - b.at).map(({ one }) => one);
}

/**
 * The name of a button that opens the list, for `place`: it starts with the words it shows, so someone who presses by saying
 * what they see ("Click Your country") reaches it (WCAG 2.5.3), and says the whole name too. In the bar it showed the short name
 * alone, and named "Your country: United Kingdom" it was never found by voice (access hunt F7, 18 Dec 2026).
 */
export function placeLabel(place) {
  const name = place === ANYWHERE ? 'Anywhere' : placeName(place), short = place === ANYWHERE ? 'Anywhere' : shortName(place);
  return `Your country: ${short}${name === short ? '' : `, ${name}`}. Change it`;
}

/**
 * What more reels cost, in the money of whoever is in `place`, wherever the page says it: each `[data-costs]` holds its prices by country
 * (costSays, service/site.mjs) and is drawn at the first of them. Somewhere no plan is sold, only what is free is said.
 */
export function showCosts(place, said = document.querySelectorAll('[data-costs]')) {
  for (const more of said) {
    const price = JSON.parse(more.dataset.costs)[countryOf(place)];
    more.hidden = !price;
    if (price) more.querySelector('[data-cost]').textContent = price;
  }
}

/** Shows where reels are made for on every button that opens the list (data-open="place"), on the page (data-place), and in what it says more reels cost. */
function show(place) {
  showCosts(place);
  const short = place === ANYWHERE ? 'Anywhere' : shortName(place);
  document.documentElement.dataset.place = place;
  for (const opener of document.querySelectorAll('[data-open="place"]')) {
    opener.setAttribute('aria-label', placeLabel(place));
    const words = opener.querySelector('[data-place-name]');
    if (words) words.textContent = `: ${short}`;
  }
}

/** Wakes the buttons that say where reels are made for, at the foot and with the voices, and the list they open. */
export function startPlace() {
  const dialog = document.getElementById('place');
  if (!dialog) return;
  const list = dialog.querySelector('.place-list'), find = dialog.querySelector('input[type="search"]'), none = dialog.querySelector('.place-none');
  let shown = currentPlace();
  show(shown);
  // chosen in another tab, or before coming back to this one: shown here too, as it is what this tab's reels are now made for
  // (placeHeaders reads it at the press) and who reads them has changed with it (voice.js). Shown only where it was chosen,
  // a tab said UK while its reels were made for the United States (tabs hunt F6, 18 Dec 2026)
  const look = () => {
    const now = currentPlace();
    if (now === shown) return;
    shown = now;
    show(shown);
    mark();
    dispatchEvent(new Event('place'));
  };
  addEventListener('storage', (e) => { if (e.key === PLACE || e.key === null) look(); });
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });
  const row = (place, name, nation = false) => {
    const li = document.createElement('li');
    if (nation) li.className = 'place-nation';
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: name });
    button.dataset.pick = place;
    li.append(button);
    return li;
  };
  // every place is in the list from the start, so the panel is the same however it is opened (scripts/site-fit.js opens it bare)
  const rows = [{ place: ANYWHERE, name: 'Anywhere', li: row(ANYWHERE, 'Anywhere') }, ...placeList().map((one) => ({ ...one, li: row(one.place, one.name, one.nation) }))];
  list.append(...rows.map((one) => one.li));
  const mark = () => {
    for (const button of list.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.pick === shown));
  };
  // what matches is shown, the best first (placesFound), and the rest hidden where they stand; with nothing typed, every place in
  // the order of their names, Anywhere at the top
  const filter = () => {
    for (const one of rows) {
      one.shown = one.li.textContent;
      if (find.value) one.own ??= namesIn(one.place, globalThis.navigator?.languages ?? []);
    }
    const found = placesFound(rows, find.value), hits = new Set(found);
    for (const one of rows) one.li.hidden = !hits.has(one);
    const order = [...found, ...rows.filter((one) => !hits.has(one))].map((one) => one.li);
    if (order.some((li, at) => list.children[at] !== li)) list.append(...order);
    none.hidden = found.length > 0;
  };
  const pick = (place) => {
    shown = place;
    try { localStorage.setItem(PLACE, place); } catch { /* it lasts until the page is closed */ }
    show(place);
    mark();
    dispatchEvent(new Event('place'));   // who reads may be somebody nearer there (voice.js), and what is sold there is another thing (till.js)
    dialog.close();
  };
  list.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-pick]');
    if (button) pick(button.dataset.pick);
  });
  find.addEventListener('input', filter);
  // Enter in the search box picks the one place it has found, and does nothing while it has found more or none
  find.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const found = rows.filter((one) => !one.li.hidden);
    if (found.length === 1) pick(found[0].place);
  });
  // a press on the dimmed page beside the panel closes it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  for (const opener of document.querySelectorAll('[data-open="place"]')) {
    hears(opener, () => {
      find.value = '';
      filter();
      mark();
      dialog.showModal();
      // the place chosen now is in sight in the middle of the list, which scrolls by itself under the box to find one by
      const chosen = list.querySelector('[aria-pressed="true"]')?.parentElement;
      list.scrollTop = chosen ? chosen.offsetTop - (list.clientHeight - chosen.offsetHeight) / 2 : 0;
      dialog.scrollTop = 0;
    });
  }
}
