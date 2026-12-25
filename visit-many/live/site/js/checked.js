// What a reel that looked something up on the web says of it: the day it was checked, and the
// pages it took its facts from (a reel's `checked`: { on: 'YYYY-MM-DD', from: [{ site, url }] },
// made by the website's writer, service/writer.mjs, from pages its search really returned).
// The service puts it in the reel's last caption (Reels.write), in the reel's own language, and
// the reel's page says it under the player, in English as the rest of the page is, with each
// site a link to its page (service/site.mjs, and watch.js for a page opened while the reel was
// written). Data and plain functions only, so the service and the page read the same words.

/** The most pages a reel names as its sources. */
export const SOURCES_MOST = 3;

/** The longest a source's name may be, in letters: three of them, with the day, still fit a caption (160 letters). */
export const SITE_MOST = 30;

/** The words for it in each language a reel can be in. Nobody who speaks the languages besides English has read them over. */
export const CHECKED_WORDS = {
  english: { locale: 'en-GB', checked: 'Checked on {day}.', from: 'From:' },
  french: { locale: 'fr-FR', checked: 'Vérifié le {day}.', from: 'Source :' },
  german: { locale: 'de-DE', checked: 'Geprüft am {day}.', from: 'Quelle:' },
  spanish: { locale: 'es-ES', checked: 'Comprobado el {day}.', from: 'Fuente:' },
  italian: { locale: 'it-IT', checked: 'Verificato il {day}.', from: 'Fonte:' },
  portuguese: { locale: 'pt-PT', checked: 'Verificado a {day}.', from: 'Fonte:' },
  dutch: { locale: 'nl-NL', checked: 'Gecontroleerd op {day}.', from: 'Bron:' }
};

const wordsFor = (language) => CHECKED_WORDS[language] ?? CHECKED_WORDS.english;

/** A checked web address: http or https, and nothing else. */
const webAddress = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

/**
 * A reel's `checked` as it should be, or null: a day, written YYYY-MM-DD, and up to
 * SOURCES_MOST sources, each a short name and a web address. Anything else is not taken.
 */
export function checkedOf(checked) {
  if (!checked || typeof checked !== 'object' || Array.isArray(checked)) return null;
  if (typeof checked.on !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(checked.on) || Number.isNaN(Date.parse(`${checked.on}T12:00:00Z`))) return null;
  const from = (Array.isArray(checked.from) ? checked.from : [])
    .filter((source) => source && typeof source.site === 'string' && source.site.trim() && source.site.length <= SITE_MOST && typeof source.url === 'string' && webAddress(source.url))
    .slice(0, SOURCES_MOST)
    .map(({ site, url }) => ({ site: site.trim(), url }));
  return { on: checked.on, from };
}

/** The day it was checked, as `language` says it: 12 December 2026. With its year, as a reel is kept for good, and a year on "12 December" is a few days ago. */
export const checkedDay = (on, language = 'english', { year = true } = {}) =>
  new Intl.DateTimeFormat(wordsFor(language).locale, { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(`${on}T12:00:00Z`));

/**
 * What is said of it, in pieces: the day it was checked ("Checked on 12 December 2026."), what comes
 * before the sources ("From:", or nothing when none could be named), and the sources, each with
 * the words that join it to the one before (", ", " and "), for a caption to join up or a page
 * to make links of.
 */
export function checkedParts(checked, language = 'english', { year = true } = {}) {
  const words = wordsFor(language);
  const names = checked.from.map((source) => source.site);
  // the joins between the names, as the language lists things: "A, B and C"
  const list = new Intl.ListFormat(words.locale, { type: 'conjunction' }).formatToParts(names);
  const sources = [];
  let join = '';
  for (const part of list) {
    if (part.type === 'literal') join += part.value;
    else {
      sources.push({ join, ...checked.from[sources.length] });
      join = '';
    }
  }
  return { day: words.checked.replace('{day}', checkedDay(checked.on, language, { year })), from: sources.length ? words.from : '', sources, end: sources.length ? '.' : '' };
}

/**
 * All of it, as one line: "Checked on 12 December 2026. From: Sky Sports and LiveScore." Two pages of one website are one name here; the page links both.
 * With no `year` it is the line as reels made before 25 December 2026 have it, to know it by.
 */
export function checkedLine(checked, language = 'english', { year = true } = {}) {
  const named = checked.from.filter((source, i, all) => all.findIndex((other) => other.site === source.site) === i);
  const { day, from, sources, end } = checkedParts({ ...checked, from: named }, language, { year });
  return sources.length ? `${day} ${from} ${sources.map((source) => `${source.join}${source.site}`).join('')}${end}` : day;
}
