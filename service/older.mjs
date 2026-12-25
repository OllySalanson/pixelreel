// What becomes of a saved reel (saved.mjs) when the reel maker has changed since it was made. Left alone, unless
// something here says otherwise: a change to the reel maker never throws the saved reels away (18 Dec 2026). Before
// that every typed question's went at the first start after any change, and the popular ones were paid for again.
//
// A change that should touch the reels saved before it says so in MARKS, below, and nowhere else:
//
//   nothing                they are left alone, and handed out as they are: what nearly every change wants
//   { mark: 'better' }     they play, but the maker can now do better: each is handed out as it is, at once, and the
//                          first time it is asked for a better one is made behind it (Saved.improve)
//   { mark: 'faulty' }     nobody should be given one again: each is deleted at the next start
//   { mark: 'share' }      its answer is as right further than where it was asked from (reach.mjs), as somebody who read it says: at the
//                          next start each is kept for everyone, or with `to: 'uk'` for all four nations of the UK
//
// Besides the marks, with nobody saying so: a reel too thin by `weakness` is made better the same way; one whose question
// may no longer be shared by the rules in saved.mjs is faulty; one with a slip in where things stand is mended as it is handed
// out (laidOut in layout.mjs), as a reel written now is; and one that no longer plays even then (wontPlay) is never handed out,
// and the next reel written for its question takes its place.
import { reelFromData } from '../src/format.js';
import { clipLookup, ReelError } from '../src/reel.js';
import { datesIn } from './dates.mjs';
import { repeats, spokenWords, THIN_WORDS, thinness } from './depth.mjs';

/**
 * The saved reels a change wants made better or deleted, each a mark: { mark, before, why } and, where it is not for
 * every reel made before then, which:
 *
 *   mark     'better', 'faulty' or 'share', as above
 *   before   only reels made before this time (an ISO time, such as '2026-12-20T18:00:00Z'): when the change went live. Always
 *            given, or a reel made since, with the fault put right, would be marked as well
 *   why      a few plain words, for the log
 *   keys     only these: what a saved reel's folder is called under saved/ in the store (keyOf in saved.mjs gives it
 *            for a question and a place). This names reels by hand
 *   when     only those this says true of: (reel, entry) => boolean, the reel.json and the entry.json saved with it
 *
 * A mark may go once every start since has had nothing left to do for it.
 */
export const MARKS = [
  // Each was read first, words and labels: nothing in them changes from one country to another. Every one was saved before its writer was asked.
  {
    mark: 'share', before: '2026-12-18T01:00:00Z', why: 'its answer is the same everywhere',
    keys: ['5a20eede70c51e45f8e13a93b8c694aa', '915ef72c2261175061fbf13f7c572058', 'a367b76b7f1b7010a5cf79f02b9a292b', 'aecb62bcdd779fab7f3b51fb87493dea', 'b1835f064a6105d0b469693ad7a16bb1']
  },
  // "a hundred degrees", of boiling water, is Celsius, as all of the UK says it and the US does not
  { mark: 'share', to: 'uk', before: '2026-12-18T01:00:00Z', why: 'its answer is the same in the whole UK', keys: ['4fda62a2f1174075ae59a332108ebc29'] },
  // The fact check (facts.mjs) read every reel kept on 18 Dec 2026 at 03:15, before it was there: these three each say something
  // that is not so, as the web bears out (which way round a chameleon's cells lie and what their crystals do, what an onion's
  // layers are, and why onions make you cry). The next to ask has one written and checked.
  { mark: 'faulty', before: '2026-12-18T03:15:00Z', why: 'the fact check found something in it that is not so', keys: ['518add21b661eda48d850c592c89b765', '1d606b110779440237f99131360aa9c2', 'a6f1484895745065b671ab8e8f26f5de'] },
  // Until 18 Dec 2026 nothing sent back a scene that says word for word what another says (repeats in depth.mjs), and one such reel
  // was kept for its question. None of the live store's had one when read that day, but any kept until the change is live goes, and
  // the next to ask has one written that says something new in every scene. Its time is past when the change can be live, as only
  // those that really repeat are marked, and none can be kept since.
  { mark: 'faulty', before: '2027-01-01T00:00:00Z', why: 'a scene says word for word what another says', when: (reel) => repeats(reel).length > 0 },
  // Until 18 Dec 2026 a reel that says how old something is, or how long ago, counted from the day it was made, could be kept
  // ("how old is the Eiffel Tower?": "137 years old", handed out as that a year on). None can be kept since (countsFromNow), so
  // any kept until the change is live goes, and the next to ask has one written for their own day.
  { mark: 'faulty', before: '2027-01-01T00:00:00Z', why: 'its answer hangs on the day', when: (reel) => countsFromNow(reel) }
];

/**
 * A count from the day a reel was made, in its words: an age in years or a time ago to the year, month, week or day ("137 years old",
 * "12 days ago"; not "8 weeks old", a puppy's age that is as true of every puppy), a birthday or anniversary by its number ("its 138th birthday"), or what something turns, and when ("turns 139
 * this March"). A rough one ("over 130 years old", "about 300 years ago") and a great one ("66 million years ago", "15,000 years
 * ago") stay as true. Spelled out it is rough too ("a hundred years ago").
 */
const FROM_NOW = /(?<!\b(?:about|around|over|nearly|almost|roughly|some|than|under|at least|up to|getting on for)\s+)(?<![\d,.])\b\d{1,3}\s+(?:years?\s+(?:old|ago)|(?:months?|weeks?|days?)\s+ago)\b|\b\d{1,3}(?:st|nd|rd|th)\s+(?:birthday|anniversary)\b|\bturns?\s+\d{1,3}\s+(?:this|next|on|in)\b/i;

/** All that `reel` (reel.json) says and shows in words, a line each. */
const wordsIn = (reel) => [reel?.title, ...(Array.isArray(reel?.scenes) ? reel.scenes.flatMap((scene) => [scene?.title, scene?.caption, scene?.say]) : [])].filter((words) => typeof words === 'string');

/** True if anything `reel` (reel.json) says or shows counts from the day it was made (FROM_NOW): such a reel is never kept for anybody else (Saved.later). */
export const countsFromNow = (reel) => wordsIn(reel).some((words) => FROM_NOW.test(words));

/**
 * Rules of Great Britain that end, or have (RULES_WHEN in rules.mjs), as a reel tells them the old way, with no date: kept, it would tell somebody who may claim that
 * they may not, for good. Being sacked is unfair only after two years in the job, until 1 January 2027, and then after six months; and to go to a
 * tribunal there were three months, until 1 October 2026, and there are six. Wide on purpose: a right one caught with them is written again for each who asks, and no more.
 */
const SOMEBODY = '(?:you|me|us|him|her|them|someone|somebody|anyone|anybody|people|staff|workers?)';
const OLD_RULES = [
  {
    of: new RegExp(`\\b(?:sack(?:ed|ing|s)?|dismiss(?:als?|ed|es|ing)?|fired|firing|unfair(?:ly)?|fires? ${SOMEBODY}|(?:let|lets|letting) ${SOMEBODY} go|(?:get|gets|getting) rid of ${SOMEBODY}|los(?:e|es|ing) (?:your|their|a|the) jobs?)\\b`, 'i'),
    says: /\b(?:(?:two|2)(?:\+| or more| full| whole| complete| continuous| straight)?[\s-]years?|(?:24|twenty[ -]four) months)\b/i
  },
  { of: /\btribunals?\b/i, says: /\b(?:three|3)[ -]months?\b/i, not: /\b(?:six|6)[ -]months?\b/i }
];
/** True if `reel` tells one of them: it is never kept for anybody else, and is taken away where it was (Saved.later, faultOf). */
export function ofAnOldRule(reel) {
  const said = wordsIn(reel).join('\n');
  return OLD_RULES.some(({ of, says, not }) => of.test(said) && says.test(said) && !not?.test(said));
}

/** A year from 2000 on, in figures, and no sum of money or part of a longer number. */
const YEAR = /(?<![\p{Sc}\d,.])\b20\d\d\b(?![,.]\d)/gu;
/** What is said of the time it was made in, with no year named. */
const THESE_DAYS = /\b(this|next|last) (year|month|week|spring|summer|autumn|winter|january|february|april|june|july|august|september|october|november|december)\b|\b(currently|as of)\b/i;

/** A sum of money: "£1.80", "87p", and pounds or dollars where the line is about paying, as a lion weighs 420 pounds. And a rate: "4%" beside what has one. */
const SUM = /[£€$]\s?\d|\b\d[\d,.]*\s?(?:p|pence|euros?|cents)\b/i, IN_WORDS = /\b(?:\d[\d,.]*|ten|twenty|fifty|a hundred|a thousand) (?:pounds?|dollars?)\b/i, PAID = /\b(?:costs?|pay(?:s|ing)?|paid|prices?|priced|earn(?:s|ing)?|wages?|worth|charges?|fees?|tax\w*|bills?|rent|save|buy|sell)\b/i;
const RATE = /\d\s?(?:%|per ?cent\b)/i, HAS_A_RATE = /\b(?:interest|inflation|vat|tax\w*|mortgages?|loans?|savings|bank rate|base rate)\b/i;
/** Said of a sum that is made up to show how a thing works ("say you put £100 in"), and of one long ago ("it cost £2,995"). */
const MADE_UP = /\b(?:say|suppose|imagine|pretend|picture|for example|let['’]?s)\b/i, OF_THEN = /\b(?:was|were|sold|spent|bought|paid|used to|back then|century|centuries|(?:it|that|this|which|he|she) cost)\b/i, OF_NOW = /\b(?:is|are|costs|gets?|now|today)\b/i;
/** Whether a sentence says what something costs, pays or is charged at as it is made: a price moves within the year, and mostly no year is said ("A first class stamp costs £1.80"). */
const aPrice = (words) => (SUM.test(words) || (IN_WORDS.test(words) && PAID.test(words)) || (RATE.test(words) && HAS_A_RATE.test(words))) && !MADE_UP.test(words) && !(OF_THEN.test(words) && !OF_NOW.test(words));

/**
 * True if what `reel` says is of the year it was made in (`at`, in ms), so that it may be wrong the next: it names that year or one to come ("£12.71 an hour from
 * April 2026"), says "this year" or "currently", or names a day of the week with its date and no year ("Sunday 28 March"), which is another day a year on, or says a price or a rate with no year gone by beside it (aPrice).
 * Such a reel is never kept for anybody else either (Saved.later). One that names a year gone by is history, and as true any year.
 */
export function ofItsYear(reel, at) {
  const year = new Date(at).getUTCFullYear();
  return wordsIn(reel).flatMap((words) => words.split(/(?<=[.!?])\s+/)).some((words) => {
    const years = [...words.matchAll(YEAR)].map(([one]) => Number(one));
    return years.some((one) => one >= year) || THESE_DAYS.test(words) || (!/\b\d{4}\b/.test(words) && datesIn(words).some(({ weekday }) => weekday !== null)) || (!years.length && !/\b1\d{3}\b/.test(words) && aPrice(words));
  });
}

/** The first of `marks` that is `mark` and for saved `entry`. One with a `when` needs the `reel`: without it, such a mark is not for it yet. */
export const markFor = (marks, mark, entry, reel = null) => marks.find((one) => one.mark === mark
  && Date.parse(entry.made) < Date.parse(one.before)
  && (!one.keys || one.keys.includes(entry.key))
  && (!one.when || (reel !== null && one.when(reel, entry)))) ?? null;

/** True if any of `marks` that is `mark` can only be settled for `entry` by its reel: whether to read it. */
export const needsReel = (marks, mark, entry) => marks.some((one) => one.when && markFor([{ ...one, when: null }], mark, entry));

/**
 * What `reel` (reel.json) lacks by what the reel maker asks of one now, for what was asked (`source`, as the writer is
 * given it: sourceOf in try.mjs): a list of reasons for the log, empty where it will do. It is what a new reel is sent back to
 * go deeper for (thinness in depth.mjs), so a saved one is held to the same; what the writer would be told is left
 * out, as some of it is the reel's own words, which the log never has.
 */
export const weakness = (reel, source) => (thinness(reel, source).length ? [`${spokenWords(reel)} words said, fewer than ${THIN_WORDS}`] : []);

/**
 * Why saved `reel` (reel.json), with its recordings' `manifest` and the `names` of the files saved with it, can no longer
 * be handed out, in a few words for the log, or null if it plays as it did: the player must still take it, with a
 * recording of every line, and nothing in it from another website. Its length is not looked at: a limit brought down
 * since is for new reels.
 */
export function wontPlay(reel, manifest, names) {
  if (!reel || !manifest) return 'part of it is missing';
  let scenes;
  try {
    ({ scenes } = reelFromData(reel));
  } catch (err) {
    if (!(err instanceof ReelError)) throw err;
    return `the player no longer takes it (${err.problems.length} ${err.problems.length === 1 ? 'problem' : 'problems'})`;
  }
  if (Object.keys(reel.images ?? {}).length) return 'it has pictures from another website';
  const clipFor = clipLookup(manifest), unread = scenes.filter((scene) => !names.includes(`audio/${clipFor(scene)?.url}`)).length;
  return unread ? `${unread} of its ${scenes.length} scenes ${unread === 1 ? 'has' : 'have'} no recording` : null;
}
