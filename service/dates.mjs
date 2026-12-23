// Dates named with no year: "World Book Day is Thursday 4th March", in a note given on 23 December. It means the March that
// comes next. Told to say plainly which days in a paper have gone, the website's writer ended a school's note, whose dates
// were all ten weeks off, with "But remember, those March and February dates have already passed" (23 Dec 2026). So it is told what such a date means
// (NO_YEAR), and a reel that says so of days still to come goes back to it once (goneTooSoon, writeChecked in writer.mjs).

/** What a writer is told of a date with no year, where what it was given has one: after what day it is today, in the request. */
export const NO_YEAR = 'A day or a month given with no year is the next one to come: in December, "4 March" is the March that follows. It has gone only if it was in the last few weeks, or if what was given shows that it has: it says so itself ("was due", "we called on"), or it has a full date of its own, which its other dates go by. Say it as it is given, with no year.';

const NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const FIRST_TO_19TH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth'];
/** The days of the month as they are said aloud: "first" is 1, "twenty-fourth" 24. */
const SAID = new Map([...FIRST_TO_19TH, 'twentieth', ...FIRST_TO_19TH.slice(0, 9).map((nth) => `twenty-${nth}`), 'thirtieth', 'thirty-first'].map((nth, i) => [nth, i + 1]));
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b\\.?';
const DAY = `(\\d{1,2})(?:st|nd|rd|th)?|(${[...SAID.keys()].sort((a, b) => b.length - a.length).join('|').replaceAll('-', '[- ]')})`;
const WEEKDAY = '(?:\\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\\.?,?\\s+(?:the\\s+)?)?';
const DAY_FIRST = new RegExp(`${WEEKDAY}\\b(?:${DAY})\\s+(?:of\\s+)?${MONTH}`, 'gi');
const MONTH_FIRST = new RegExp(`${WEEKDAY}\\b${MONTH}\\s+(?:the\\s+)?(?:${DAY})\\b(?!\\s*(?:am|pm|:|\\.\\d))`, 'gi');

/** A year, in figures or said aloud, or a date all in figures: what names its year is not read here. */
const YEAR = /\b(?:19|20)\d\d\b|\btwenty[- ]twenty\b|\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/i;

const monthOf = (name) => NAMES.findIndex((month) => month.startsWith(name.toLowerCase().slice(0, 3)));

/** The dates `text` names by their day and month: [{ day, month, weekday }], `month` from 0 and `weekday` 0 for Sunday, or null where none is said. */
export function datesIn(text) {
  const found = [], add = (weekday, figures, said, name) => {
    const day = figures ? Number(figures) : SAID.get(said.toLowerCase().replace(' ', '-'));
    if (day >= 1 && day <= 31) found.push({ day, month: monthOf(name), weekday: weekday ? WEEKDAYS.indexOf(weekday.toLowerCase()) : null });
  };
  for (const [, weekday, figures, said, name] of text.matchAll(DAY_FIRST)) add(weekday, figures, said, name);
  for (const [, weekday, name, figures, said] of text.matchAll(MONTH_FIRST)) if (!/^(?:may|march)$/.test(name)) add(weekday, figures, said, name);   // "you may 2 at a time", "march 4 miles"
  return found;
}

/**
 * The day, in ms, that a date with no year means at the time `at`, where it is still to come: null where it has gone, or where it could as
 * well be the one gone as the next, as last July is no further off than the next at Christmas. A weekday settles it: 4 March is
 * a Thursday in 2027, and in no year near it.
 */
export function stillToCome({ day, month, weekday = null }, at, zone = null) {
  const [year, thisMonth, today] = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: zone ?? 'Europe/London' }).format(at).split('-').map(Number);
  const now = Date.UTC(year, thisMonth - 1, today);
  const days = [year - 1, year, year + 1].map((one) => new Date(Date.UTC(one, month, day))).filter((one) => one.getUTCMonth() === month);
  const fit = weekday === null ? [] : days.filter((one) => one.getUTCDay() === weekday);
  const could = (fit.length ? fit : days).map(Number), next = Math.min(...could.filter((one) => one >= now)), last = Math.max(...could.filter((one) => one < now));
  return next - now < now - last ? next : null;
}

/** A line that says a day has gone: "those dates have already passed", "that one's already over", "it's too late". Never one that only says what if. */
const ENDS = '(?=\\s*(?:[.,;:!?)]|$)|\\s+(?:now|already|by|so|and|but|since)\\b)';
const GONE = new RegExp(`\\b(?:dates?|days?|times?|deadlines?|months?|weeks?|that|those|these|they|both|all|it|one|ones|\\d+(?:st|nd|rd|th)?|${NAMES.join('|')})(?:'(?:s|ve))?(?:\\s+[\\w']+){0,2}?\\s+(?:(?:now|already|all|both|just|long)\\s+)*(?:passed|gone|over|been and gone|in the past)${ENDS}|\\b(?:it's|it is|you're|you are)\\s+(?:now\\s+|already\\s+)?too late\\b`, 'i');
const ONLY_IF = /\b(?:[Ii]f|[Oo]nce|[Ww]hen|[Aa]fter|[Bb]efore|[Uu]ntil|[Uu]nless|may|might|could|would|will|never|not)\b|n't\b|\?$/;

const sentences = (line) => String(line ?? '').replace(/[\u2018\u2019]/g, "'").split(/(?<=[.!?])\s+/).filter(Boolean);
const dayOf = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/**
 * What a reel its writer gave (raw) says has gone that is still to come, for its writer to put right once (writeChecked in writer.mjs): [] where
 * nothing does. `given` is the words it was made from, as far as they are to be had (a photo's are not), `at` when. Only where no
 * year is named in either: a paper dated last January has its own Februarys. In English only.
 */
export function goneTooSoon(reel, { given = '', at = Date.now(), zone = null } = {}) {
  const lines = (Array.isArray(reel?.scenes) ? reel.scenes : []).flatMap((scene, i) => [scene?.say, scene?.caption].flatMap(sentences).map((says) => ({ scene: i + 1, says })));
  const words = `${given}\n${lines.map(({ says }) => says).join('\n')}`;
  if (YEAR.test(words)) return [];
  const all = datesIn(words), found = new Map();
  for (const { scene, says } of lines) {
    if (!GONE.test(says) || ONLY_IF.test(says)) continue;
    // the days it speaks of: its own, or those of the months it names, or else all of them
    const own = datesIn(says), months = own.length ? [] : NAMES.flatMap((name, month) => (new RegExp(`\\b${name[0].toUpperCase()}${name.slice(1)}\\b`).test(says) ? [month] : []));
    const days = (own.length ? own : months.length ? all.filter(({ month }) => months.includes(month)) : all).map((date) => stillToCome(date, at, zone));
    if (days.length && days.every((day) => day !== null) && !found.has(scene)) found.set(scene, `Scene ${scene} says that a day has gone which is still to come: "${says}" Today is ${dayOf(at)}, and a date with no year is the next one: ${[...new Set(days)].sort((a, b) => a - b).slice(0, 4).map(dayOf).join(', ')}. Take out that it has gone, and add nothing in its place, unless what you were given shows that it has.`);
  }
  return [...found.values()];
}
