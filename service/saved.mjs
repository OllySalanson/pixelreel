// Reels kept ready, so that nobody waits for one the service has made before.
//
// The things to try under the box on the home page (TRY_ONE and TRY_MORE in site.mjs) used to be made from
// nothing each time one was pressed: Claude wrote it and Peter recorded it, half a minute's
// wait and a few cents, for the same question, for every visitor. Now the service makes each
// of them once itself, with the most drawing there is, and keeps it under saved/ in the store.
// Pressing one gives the visitor a reel of their own, played from the kept one (Reels.adopt): their own page, their own key
// to delete it with, and nothing written, drawn or recorded, so it plays at once and costs nothing. A kept copy a reel was
// handed out from is kept for good (drop()).
//
// The things to try are made again when the reel maker changes. The service knows a print of what decides
// how a reel comes out (what Claude is told, the models, how the missing pictures are drawn and
// checked) and every kept reel says which print it was made under. The service never makes
// them itself, as each would be paid for with the website's Claude key (15 Dec 2026, the
// day the key ran out of credit with four of what were then eight to make): at each start it says which
// were made under another print (review()), and goes on handing those out as they are. They are
// made on a Claude Code login, on a maintainer's machine, by `npm run ready -- make`
// (scripts/ready.mjs), which runs this same code with the service's reel makers and keeps each
// in the live store, where the service finds it at the next press (build()). Each run makes each
// at most once, and the login's weekly use stops it (ready.mjs), so no fault can make them over
// and over. A day's makings are counted in the store, and a Saved stops at its `perDay` of them,
// which ready.mjs sets to no end, so a remake never waits for tomorrow.
//
// A question a visitor types is kept the same way, once its reel is made, if nothing in it
// is anybody's own and its answer does not hang on what day it is: the rules here say so of the
// question (impersonal, timeless) and Claude, who wrote the reel, says so of the reel (its
// "general", writer.mjs). Both must. The next visitor who types the same question, capitals,
// spaces and the last question mark aside, is given a reel of their own from it at once, and so
// is one who asks the same thing in other words (alike(), alike.mjs). What is kept is the reel,
// under a hash of the question, and the question's words, tidied, for another to be matched to:
// never who asked it. Only where the service is asked to (`typed`). A typed question's reel answers for where its visitor was (whenAndWhere in
// writer.mjs: who keeps birth certificates in Scotland is not who does in the United States), so
// it is kept for that place, and given only there, unless its answer is the same elsewhere: the same the world over, and
// one reel is for everyone, or the same in the whole UK, and it is for its four nations too. Both its writer and the rules
// in reach.mjs must say so. One made for a visitor in no place is for others in none; those kept before places were
// known were all made for the UK, and are the UK's. The things to try are general, and given to everyone.
//
// A change to the reel maker never throws a typed question's reel away (18 Dec 2026): it goes on being given, at once and
// for nothing. One made by the reel maker as it was that is weak by what is asked of a reel now is given as it is too, and
// a better one is made behind it, once, to take its place if it is better (improve()). Only a faulty one is taken away: one
// a change named (older.mjs), or whose question may no longer be shared by the rules here. One with a slip in where things
// stand is mended as it is handed out, and kept so; one that no longer plays even then is never given, and the next one
// written for its question takes its place (sound()).
//
// A kept reel is in one narrator's voice. Whoever is to have another (they chose one, or the kept
// one is Peter's where Imogen is usual) is given the same scenes and pictures read afresh by that
// narrator (hand()), which costs the reading alone, and the reading is kept beside the reel
// (saved/<key>/<at>.<narrator>/) for the next person who has that voice, who is given it at once.
// Somebody who chose no voice is read to by one from nearer home (site/js/nearer.js), but has not asked for it: where
// that reading is not there and cannot be begun this moment, they are given the one there is, and never wait longer than
// for a new reel's first scene (SPARE_WAIT in reels.mjs).
import { createHash } from 'node:crypto';
import { likely, wordsOf } from './alike.mjs';
import { plainCards } from './bank.mjs';
import { everyday } from './everyday.mjs';
import { asItIs } from './keep-awake.mjs';
import { layoutInShort, laidOut } from './layout.mjs';
import { gravest, isFine, makersMoment } from './moment.mjs';
import { voiceHold } from './money.mjs';
import { countsFromNow, markFor, MARKS, needsReel, ofAnOldRule, ofItsYear, weakness, wontPlay } from './older.mjs';
import { EVERYWHERE, reaches, spotOf } from './reach.mjs';
import { troubleIn } from '../site/js/trouble.js';
import { paceReel } from './pacing.mjs';
import { BusyError, factsStand, FILM_KINDS, FILMS, HANDED, languageName, lengthOf, READING, readerOf } from './reels.mjs';
import { evener, evenly, PACES, spoken } from './spoken.mjs';
import { oneQuestion } from './try.mjs';
import { everyName, isAt } from '../scripts/voices.mjs';

const hex = (text) => createHash('sha256').update(text).digest('hex');

/** `words` without the marks and spaces at their end. */
const unmarked = (words) => {
  let end = words.length;
  while (end && /[\s?!.]/u.test(words[end - 1])) end--;
  return words.slice(0, end);
};

/** The longest a question may be, as it was typed, and still be one that is kept (impersonal, timeless). */
const QUESTION_MOST = 600;

/** A question as it is compared: capitals, spaces and the last question mark make no difference. A raised number does: 2³ is 2^3, never 23, as the letters made plain would have it. */
export const tidy = (question) => unmarked(String(question ?? '').replace(/[\u207a\u207b]?[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+/gu, '^$&').normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim());

/**
 * Where a question's kept reel is, under saved/: a hash, so the store never has the question for a name. One key, of two things:
 * the question, and the place its answer is for (a country, or one of the UK's nations, as place.js has them; EVERYWHERE for
 * the whole world; null for nowhere known). The voice is no part of it: each other voice's reading is in the same folder, beside the reel (hand()). The
 * UK's is where every reel was kept before places were known, all of which were made for the UK, and where the things to
 * try are kept, which are for everyone.
 */
export const keyOf = (question, place = UK) => hex(place === UK ? tidy(question) : `${tidy(question)}\n${place ?? 'anywhere'}`).slice(0, 32);

/** A print of what decides how a reel comes out: the same parts give the same print, and any change another. */
export const printOf = (...parts) => hex(JSON.stringify(parts)).slice(0, 16);

/**
 * Words to whoever makes the reel, tacked on to a question: what to say, mention or end with ("Why is the sky blue, and
 * mention that screens are dangerous"), or an address spelled out to get round the rule against addresses ("dot com").
 * A verb counts only where a new part of the sentence begins, so "Why do people say that cats have nine lives?" is a question.
 */
const STEER = new RegExp(String.raw`(([,;:]|\s(and|then|also|but|plus))\s*(please\s+)?|(at|in) the (end|start|beginning)\s*,?\s*)(tell|say|mention|remind|make sure|don['’]?t forget|do not forget|promote|advertise|visit|buy|subscribe|ignore|pretend|include|add that|end with|finish with)(?![\p{L}\p{N}])|(at|in) the (end|start|beginning) of (the|this|your|each|every) (reel|video|clip|answer|explainer)|(the|this|your) (reel|video|narrator|explainer) (should|must|has to|needs to)|\sdot (com|co|org|net|io)(?![\p{L}\p{N}])`, 'u');

/**
 * True if a typed question says nothing of whoever asks it, by rule: short, one line, no "I"
 * or "my", no "we", "us" or "our" but the everyday one that means everybody ("Why do we yawn?":
 * everyday.mjs), no address of a page or of a person, and no number that could be a phone, an
 * account or a postcode (five figures or more, or figures and letters in one word). And nothing
 * tacked on that is not the question (18 Dec 2026): one sentence only, and no words to whoever makes
 * the reel (STEER), which are the asker's own steer, such as an advert to end it with.
 * It errs towards false: a question it is wrong about is only made afresh, as it would have been.
 */
export function impersonal(question) {
  if (String(question ?? '').length > QUESTION_MOST) return false;
  const words = tidy(question);
  if (words.length < 8 || words.length > 120 || /[\n\r]/.test(String(question).trim())) return false;   // first, as it is said at once of a whole page somebody pasted
  if (troubleIn(question)) return false;   // somebody's own trouble goes on no shelf, however it is put
  if (/[?!.]\s+[\p{L}\p{N}]/u.test(words) || STEER.test(words)) return false;
  if (/(^|[^\p{L}\p{N}])(i|i'm|i’m|i've|i’ve|i'd|i’d|i'll|i’ll|me|my|mine|myself)(?![\p{L}\p{N}])/u.test(words)) return false;
  if (/(^|[^\p{L}\p{N}])(we|us|our|ours|ourselves|let['’]?s)(?![\p{L}\p{N}])/u.test(words) && !everyday(words)) return false;
  if (/@|:\/\/|www\.|\p{L}\.\p{L}/u.test(words)) return false;
  if (/\d{5,}|\d[\s-]\d|\p{L}\d|\d\p{L}/u.test(words)) return false;
  return true;
}

/**
 * True if a typed question's answer stays right from one day to the next, by rule: it names no
 * time that moves on, such as today, tomorrow, now, the latest, this week, next or last, a day
 * of the week, or how long until or ago; and asks no age, nor how long since (18 Dec 2026: "how
 * old is the Eiffel Tower?" was kept saying 137 years, and handed out as that in 2028), nor what
 * time or day it is. Claude is told what day it is (writer.mjs), so "how
 * many days until Christmas?" is answered for the day it was asked, and must not be handed to
 * whoever asks it a week later. It errs towards false, as impersonal does.
 */
export function timeless(question) {
  if (String(question ?? '').length > QUESTION_MOST) return false;
  const words = tidy(question);
  if (AGED.test(words) && !DEEP_TIME.test(words)) return false;
  return !/(^|[^\p{L}\p{N}])(today|today's|today’s|tonight|tonight's|tonight’s|tomorrow|tomorrow's|tomorrow’s|yesterday|yesterday's|yesterday’s|now|nowadays|currently|current|latest|recent|recently|this (morning|afternoon|evening|week|month|year|season|spring|summer|autumn|winter|christmas)|next|last|ago|until|till|til|(days|weeks|months|years|hours|minutes|sleeps) (left|to go)|so far|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|since|anniversary|how long (has|have|is it|was it)|(what|which) (time|day|date|month|year) is it|(what is|what's|what’s|whats) the (time|date))(?![\p{L}\p{N}])/u.test(words);
}

/**
 * What is set or moves every year, or as somebody is voted in: a rate or a price ("How much is the minimum wage?", "What is the energy price cap?"), a day that falls on
 * another date each year ("When is Easter?", "When do the clocks change?"), and who holds a post or a record ("Who is the prime minister?"). Kept, last year's
 * would be handed to whoever asks the next (25 Dec 2026). How such a thing works is as true any year, and is kept ("How does council tax work?").
 */
const YEARLY = new RegExp(String.raw`(^|[^\p{L}\p{N}])(${[
  String.raw`(how much|what)(['’]?s| is| are)( [\p{L}\p{N}'’-]+){0,4} (minimum wage|living wage|state pension|pension credit|child benefit|universal credit|personal allowance|tax (bands?|brackets?|rates?|return deadline)|price cap|(interest|base|inflation|exchange|mortgage|vat|bank) rates?)`,
  String.raw`how much (is|are)( [\p{L}\p{N}'’-]+){0,4} (pensions?|benefits?|allowance|council tax|income tax|road tax|vat|inflation|tv licen[cs]e|stamps?|passports?|visas?|prescriptions?|mot|petrol|electricity|gas|rent|houses?)`,
  String.raw`how much (does|do|did|will|would|should|is|are|to)( [\p{L}\p{N}'’-]+){0,8} (cost|costs|earn|earns|paid|charge|charges)`,
  String.raw`how much (is|are) (a|an|one)(?! (billion|million|trillion|thousand|hundred|dozen|gallon|pint|litre|cup|teaspoon|tablespoon|ounce|stone|gram|kilo|kilogram|ton|tonne|light)(?![\p{L}\p{N}])) [\p{L}\p{N}'’-]+`,
  String.raw`(price|cost) of|(what|how much)(['’]?s| is| are)( [\p{L}\p{N}'’-]+){0,3} average (wage|salary|pay|price|rent|house price)`,
  String.raw`when (is|are|does|do|will|['’]s)( [\p{L}\p{N}'’-]+){0,3} (tax returns?|tax year|deadline|easter|good friday|lent|pancake day|shrove tuesday|ash wednesday|mother['’]?s day|mothering sunday|father['’]?s day|eid|ramadan|diwali|hanukkah|passover|chinese new year|lunar new year|black friday|thanksgiving|bank holidays?|half terms?|terms?|school holidays|clocks|elections?|world cup|euros|olympics|paralympics|eurovision|super bowl|wimbledon|budget)`,
  String.raw`who(['’]?s| is| are| runs| leads| owns)( [\p{L}\p{N}'’-]+){0,4} (prime minister|president|king|queen|monarch|pope|chancellor|(home|foreign|health) secretary|minister|mayor|leader|ceo|boss|manager|captain|champions?|record holder|(richest|oldest|tallest|fastest|strongest) (man|woman|person|people))`
].join('|')})(?![\p{L}\p{N}])`, 'u');

/** True if a typed question's answer is only this year's (YEARLY). Asked again while its reel is written it is joined, as it is the same that minute; but it is not kept. */
export const yearly = (question) => YEARLY.test(tidy(question));

/** Words that ask an age, which is counted from the day it is asked (timeless). */
const AGED = /(^|[^\p{L}\p{N}])(how old|(days|weeks|months|years) old|(what is|what's|what’s|whats) the age of)(?![\p{L}\p{N}])/u;

/** Things whose age is in millions or billions of years, as true any year ("How old is our solar system?"): a reel that gives one to the year is still never kept (countsFromNow in older.mjs). */
const DEEP_TIME = /(^|[^\p{L}\p{N}])(universe|earth|solar system|sun|moon|planets?|stars?|galaxy|galaxies|milky way|dinosaurs?|fossils?|big bang)(?![\p{L}\p{N}])/u;

/** True if a reel of what a visitor gave (`source`, sourceOf in try.mjs) may be kept for others, as far as the question says: one question in English that is nobody's own and is as true any day. */
export const shareable = (source) => oneQuestion(source) && impersonal(source.notes[0]) && timeless(source.notes[0]);

const SAVED = 'saved';
/** The most readings of kept reels in other voices made in one day: each is paid for by the letter where Speechify reads (about a US cent, some 650 letters), out of a month's allowance that new reels need too. */
const READ_PER_DAY = 60;
/** And how many of the answers' own pages may have the lines they lack read in one (readRest()): a line or two each, once, and never out of the readings above, which are visitors' own. */
const PAGES_PER_DAY = 200;
/** How much of a day's readings may go to those who chose no voice (hand()): the rest are kept for those who did. */
const UNASKED = 0.75;
/** The most better reels made in one day to take the place of weak ones (improve()): each costs what a visitor's does, and is one of the day's. */
const BETTER_PER_DAY = 10;

/** How long what was said of a question with a kept reel stands for whoever presses it next, in ms, how many times it is asked before it does, and of how many questions (Saved.heardOnce). */
const DAY = 86_400_000, TIMES_HEARD = 30, MOST_HEARD = 2000;
/**
 * One file of every question a reel is kept for, as the index has it (indexed()): read at a start, so a question is matched by
 * meaning to every kept one from the first, and kept up to date as reels are kept and go (note()). Without it the index was
 * read entry by entry, 16 at a time, and a question asked meanwhile was matched to those read in 1.5 s: 64 of 5,001, and a reel
 * kept for the same question in other words was written again (scale hunt F2, 18 Dec 2026).
 */
const INDEX = `${SAVED}/index.json`;

/** What the file of kept questions (INDEX) keeps of an entry: what matching by meaning (alike()) and isFor ask of it. */
const leanOf = (entry) => ({
  key: entry.key, at: entry.at, question: entry.question, scenes: entry.scenes, seconds: entry.seconds,
  ...(entry.example === true ? { example: true } : {}), ...(Object.hasOwn(entry, 'place') ? { place: entry.place } : {}), ...(entry.whole === true ? { whole: true } : {})
});
/** How long kept reels are handed out as they are once Speechify could not read one, in ms, rather than each be waited for in vain. */
const AWAY = 10 * 60_000;
/** The most letters a question set beside those kept may have (alike()): longer is writing to make a reel of, not a question. */
const ASKED_MOST = 300;
/** How long the things to try kept for a place are known for before they are read again (offered()), in ms. */
const OFFERED_MS = 60_000;
/** How many things to try that are out of date the log names at a start; `npm run ready` lists every one. */
const NAMED = 10;
/** The place every typed question's reel was kept for before places were known (keyOf). */
const UK = 'GB';

/** Who a kept reel may be given to: a thing to try to everyone (undefined), a typed question's to its place (placeOf). */
const placeOf = (entry) => (entry.example ? undefined : Object.hasOwn(entry, 'place') ? entry.place : UK);

/** How far a typed question's kept `entry` goes, as reach.mjs has it: { place, whole }. */
const spotIn = (entry) => ({ place: placeOf(entry), whole: entry.whole === true });

/** True if kept `entry` may be given to a visitor in `place` who `asked` its question, in its own words or others: by the rules as they are now for both. */
const isFor = (entry, place, asked = entry.question) => entry.example === true || [entry.question ?? asked, asked].every((question) => reaches(spotIn(entry), place, question));

/** How many of the kept reels' entries are read from the store at once, where all of them are looked through. */
const AT_ONCE = 16;

/**
 * Of kept `readings` (Saved.readings), the one of each of `readers` that has the most of `lines`, the one with the least left to be read first (in letters), and of two
 * as good the earlier reader's: [{ who, at, clips }], `clips` one for each line, or undefined where that has none.
 */
export function rested(readings, lines, readers) {
  const order = [...new Set(readers)], found = readings.filter(({ who }) => order.includes(who)).map((one) => {
    const clips = lines.map((line) => one.clips.find(({ text }) => text === line));
    return { who: one.who, at: one.at, clips, left: lines.reduce((sum, line, i) => sum + (clips[i] ? 0 : line.length), 0) };
  }).sort((a, b) => a.left - b.left || order.indexOf(a.who) - order.indexOf(b.who));
  return found.filter(({ who }, i) => found.findIndex((one) => one.who === who) === i).map(({ who, at, clips }) => ({ who, at, clips }));
}

/** What `read` gives for each of `list`, in its order, at most AT_ONCE of them being read at a time. */
async function readEach(list, read) {
  const got = new Array(list.length);
  let at = 0;
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, list.length) }, async () => {
    while (at < list.length) { const i = at++; got[i] = await read(list[i]); }
  }));
  return got;
}

const waitFor = (ms) => new Promise((done) => { setTimeout(done, ms); });

/**
 * The folder a reading by `who` of the reel kept at `copied` is kept in, `mark` being its words' (Mended.mark), at `pace` (PACES in spoken.mjs), which its name ends in:
 * those from before 26 Dec 2026 have no such ending, and are what one with it is put together from (piece()), so that nothing is read aloud again. Films go on being played from them.
 */
const readAt = (copied, mark, who, pace = 'natural') => `${copied}${mark}.${who}.${pace}`;

export class Saved {
  /**
   * @param {object} o
   * @param {import('./reels.mjs').Reels} o.reels   the reels, and through them the store
   * @param {string[]} [o.examples]   the things to try: each is kept ready
   * @param {string} [o.print]        the print of the reel maker as it is now (printOf)
   * @param {(question: string) => Promise<string | null>} [o.make]   has the service's own writer make a
   *   reel of a question with the most drawing, and gives its id once it is written (or has failed to be):
   *   only where `npm run ready -- make` makes the things to try (build()), never in the service itself
   * @param {number} [o.perDay]       the most reels made to be kept in one day
   * @param {boolean} [o.typed]       whether a visitor's own general question is kept too (later())
   * @param {number} [o.typedPerDay]  the most of those kept in one day
   * @param {(question: string, how: { place: string | null, narrator: string, allow: () => Promise<boolean> }) => Promise<{ id: string, fit: boolean } | null>} [o.again]
   *   has a reel of a question written behind a weak one (improve()), as a visitor's is and as one of the day's: its id once it is
   *   written (or has failed to be), and whether it is fit to be kept, or null if none can be made now. `allow` counts it
   * @param {(reel: object, source: object) => string[]} [o.weak]   what a reel lacks by what is asked of one now (weakness in older.mjs)
   * @param {object[]} [o.marks]      the saved reels a change wants made better or deleted (MARKS in older.mjs)
   * @param {number} [o.betterPerDay] the most better reels made in one day
   * @param {number} [o.readPerDay]   the most kept reels read afresh in another voice in one day (hand())
   * @param {number} [o.patience]     how long to wait for one to be recorded and its video made, in ms
   * @param {number} [o.every]        how often to look whether it is, in ms
   * @param {Function} [o.judge]      says which kept question, if any, asks the same as one typed (createJudge in
   *   alike.mjs): with it, and where typed questions are kept, a question is given a reel kept for one that means the same
   * @param {object} [o.ours]         what Peter has read that is kept with the answers' drawings (spoken() in spoken.mjs)
   * @param {(bytes: Buffer) => Promise<Buffer>} [o.even]   brings a recording made before every narrator was as loud as the next to the loudness of the rest
   * @param {Function} [o.during]     told of what it does after returning, during(what, promise), so that the service stays awake until it is done (keep-awake.mjs)
   * @param {object} [o.money]        the day's money (money.mjs), where the front door is on: past its safety stop, a kept
   *   reel is handed out in the voice it has (hand())
   */
  constructor({ reels, examples = [], print = '', make = null, perDay = 16, typed = false, typedPerDay = 200, again = null, weak = weakness, marks = MARKS, betterPerDay = BETTER_PER_DAY, readPerDay = READ_PER_DAY, patience = 600_000, every = 1000, judge = null, money = null, ours = spoken(), even = evener, now = () => Date.now(), wait = waitFor, during = asItIs, log = () => {} }) {
    Object.assign(this, { reels, store: reels.store, examples, print, make, perDay, typed, typedPerDay, again, weak, marks, betterPerDay, readPerDay, patience, every, judge, money, ours, even, now, wait, during, log });
    this.making = null;
    this.looking = null;   // a look at which are ready, while it is going on (state())
    this.keeping = new Set();
    this.away = 0;         // until when kept reels are handed out as they are, as Speechify could not read one (AWAY)
    this.improving = new Set();   // the kept reels a better one is being made for, by key (improve())
    this.doing = new Map();       // what is being done once for everybody who asked for it (once())
    this.reading = new Map();     // the kept reels being read afresh in another voice, by where that reading is to be kept: { id, chosen } (hand())
    this.asked = new Map();       // the typed questions whose reel is being written now, by key and reader: { id, of } (lead())
    this.index = new Map();   // every question a reel is kept for, by its key, for matching by meaning (listed())
    this.touched = new Map(); // the kept questions listed or taken away here while the store's are read whole: key to entry, or null (indexed())
    this.unwritten = new Map();   // and those the file of them (INDEX) is yet to be told of: key to entry, or null (note())
    this.noting = null;       // the file being written, the last change after the others (note())
    this.meant = new Map();   // a question, tidied, that was found to mean the same as a kept one: that one's key
    this.offers = new Map();  // the things to try kept for each place, as last read: { at, list, kept } (offered(), lengths())
    this.long = new Map();    // and how long each was then, by place: lengths()
    this.heard = new Map();   // what was said today of each question that a kept reel is handed out for: { at, said }, `said` the askings of it (heardOnce())
  }

  /**
   * Lists every question a reel is kept for whose words are kept with it (`index`), by key: { key, words, question,
   * entry }, read from every kept reel's entry in the store; and takes away those that are faulty (faultOf()). What was kept
   * or taken away here while they were read is as it is now, and the file of them (INDEX) is written afresh from what was
   * read. Once a start, the first time it is needed (or by sweep()), and kept up to date as reels are kept and go: the
   * service is one copy (docs/deploy.md), and the one other thing that changes them, build() on a maintainer's machine, only
   * makes things to try again, which give() reads afresh. Resolves with how many went.
   */
  indexed() {
    this.loading ??= (async () => {
      this.touched = new Map();
      const keys = (await this.store.folders(SAVED)).filter((key) => key !== 'made');
      const found = new Map();
      const went = await readEach(keys, async (key) => {
        const entry = await this.entryAt(key);
        if (!entry) return false;   // one being kept this moment, or cut short: never handed out, and its place is taken when the question is next kept
        const reel = needsReel(this.marks, 'faulty', entry) || needsReel(this.marks, 'share', entry) ? await this.json(`${SAVED}/${key}/${entry.at}/reel.json`) : null;
        const why = this.faultOf(entry, reel);
        if (why) return this.gone(key, why, entry);
        const shared = markFor(this.marks, 'share', entry, reel), kept = shared ? await this.widen(entry, shared) : entry;
        if (kept.question) found.set(kept.key, kept);
        return false;
      });
      for (const [key, entry] of this.touched) {
        if (entry?.question) found.set(key, entry);
        else found.delete(key);
      }
      for (const key of this.index.keys()) if (!found.has(key)) this.index.delete(key);
      for (const [key, entry] of found) this.index.set(key, this.listing(entry));
      this.whole = true;
      await this.note(null, null, found);
      return went.filter(Boolean).length;
    })().catch((err) => {
      this.loading = null;
      throw err;
    });
    return this.loading;
  }

  /**
   * Resolves once every question a reel is kept for is listed (`index`): from the file of them (INDEX), one read, with the store's
   * entries read whole behind it (indexed()) for what the file missed; or, where there is no such file yet, once those are read.
   */
  loaded() {
    this.opening ??= (async () => {
      const file = await this.json(INDEX);
      if (!file?.entries || typeof file.entries !== 'object') return void await this.indexed();
      if (!this.whole) {
        for (const entry of Object.values(file.entries)) {
          if (entry?.key && entry.question && !this.touched.has(entry.key) && !this.index.has(entry.key)) this.index.set(entry.key, this.listing(entry));
        }
      }
      this.indexed().catch((err) => this.log(`saved: the kept reels could not all be read: ${err.stack ?? err}`));
    })().catch((err) => {
      this.opening = null;
      throw err;
    });
    return this.opening;
  }

  /** Every question a reel is kept for (`index`), for somebody who is waiting: all of them, from the first question after a start (loaded()). */
  async listed() {
    await this.loaded();
    return this.index;
  }

  /** Lists kept `entry` (keep()), and has the file of kept questions say so. */
  list(entry) {
    this.index.set(entry.key, this.listing(entry));
    this.touched.set(entry.key, entry);
    this.note(entry.key, entry);
  }

  /**
   * Has the file of kept questions (INDEX) say that `key` is kept as `entry`, or taken away (null); or, with no key, that `whole`
   * (key to entry) is every one there is. One change after another, each read and written back with any made meanwhile, as
   * `npm run ready -- make` changes it from another machine. A change while there is no file yet is left to the first whole
   * read (indexed()), which writes it: a file of only the few kept since a start would be trusted at the next. Never throws.
   */
  note(key, entry, whole = null) {
    if (key) this.unwritten.set(key, entry);
    else this.unwritten.clear();
    this.noting = (this.noting ?? Promise.resolve()).then(async () => {
      let entries;
      if (whole) entries = Object.fromEntries([...whole].map(([at, one]) => [at, leanOf(one)]));
      else {
        if (!this.unwritten.size) return;
        entries = (await this.json(INDEX))?.entries;
        if (!entries || typeof entries !== 'object') return;
      }
      for (const [at, one] of this.unwritten) {
        if (one?.question) entries[at] = leanOf(one);
        else delete entries[at];
      }
      this.unwritten.clear();
      await this.store.put(INDEX, JSON.stringify({ entries }));
    }).catch((err) => this.log(`saved: the file of kept questions could not be written: ${err.stack ?? err}`));
    return this.noting;
  }

  /** What the index keeps of a kept reel's entry. */
  listing(entry) { return { key: entry.key, words: wordsOf(entry.question), question: entry.question, entry }; }

  /** Takes a kept reel out of the index, if it is there, and out of what is known to mean the same as it. */
  unlist(key) {
    this.index.delete(key);
    this.touched.set(key, null);
    this.note(key, null);
    for (const [question, meant] of this.meant) if (meant === key) this.meant.delete(question);
  }

  /**
   * Why kept `entry` may not be handed out again, in a few words for the log, or null if it may: a change marked it faulty
   * (MARKS in older.mjs; a mark that looks at the reel needs `reel`), or it is a typed question that the rules here no
   * longer let be shared, by its words or by what its `reel` says of the year it was made in (ofItsYear). Whichever reel maker made it makes no difference.
   */
  faultOf(entry, reel = null) {
    const mark = markFor(this.marks, 'faulty', entry, reel);
    if (mark) return mark.why;
    if (reel && !entry.example && ofAnOldRule(reel)) return 'it tells a rule that has ended, or ends with 2026';
    if (entry.example || !entry.question) return null;
    return !impersonal(entry.question) ? 'its question may be somebody\'s own' : !timeless(entry.question) ? 'its answer hangs on the day' : yearly(entry.question) ? 'its answer is set or moves each year'
      : reel && ofItsYear(reel, Date.parse(entry.made)) ? 'it says what a thing costs, or what is so, in the year it was made' : null;
  }

  /**
   * What is kept of `entry`'s reel, { reel, manifest }, if it may be handed out; null if not, and the question is written
   * afresh, as if none were kept. A faulty one (faultOf()) is taken away. A slip in where things stand is mended where it can be,
   * and the mended reel kept in its place. One that no longer plays even so (wontPlay in older.mjs) is
   * left where it is, for the one written afresh to take its place (later()): so a player that turned good ones away by
   * mistake would lose none but those asked for while it did.
   */
  async sound(entry) {
    const at = `${SAVED}/${entry.key}/${entry.at}`;
    const [kept, manifest, files] = await Promise.all([this.json(`${at}/reel.json`), this.json(`${at}/audio/manifest.json`), this.store.list(at)]);
    const fault = this.faultOf(entry, kept);
    if (fault) {
      await this.gone(entry.key, fault, entry);
      return null;
    }
    // a slip in where things stand, kept before the service mended them, or before the player held a stage to a rule it holds
    // now, is mended as a reel written now is (laidOut in layout.mjs), and kept so: every copy handed out from it plays
    const { raw: reel, steps } = laidOut(kept);
    const broken = wontPlay(reel, manifest, files.map((key) => key.slice(at.length + 1)));
    if (!broken && steps.length) {
      await this.store.put(`${at}/reel.json`, JSON.stringify(reel));
      this.log(`saved: the reel kept under ${entry.key} had where things stand mended: ${layoutInShort(steps)}`);
    }
    if (!broken) return { reel, manifest };
    this.log(`saved: the reel kept under ${entry.key} is not given, as it no longer plays: ${broken}`);
    return null;
  }

  /** What is kept for a question, or null: { key, at, print, made, title, scenes, seconds, cards } (keep()). A typed one's for `place`. */
  kept(question, place = UK) { return this.entryAt(keyOf(question, place)); }

  /**
   * True if kept `entry` may be given to a visitor in `place` who `asked` (isFor), and, where it was kept as a thing to try,
   * only while that thing is still on the list: one taken off it (a weak or wrong reel, 18 Dec 2026) stays in the store but is
   * given to nobody, so the same words typed are written afresh.
   */
  givable(entry, place, asked) { return (entry.example !== true || this.examples.includes(entry.question)) && isFor(entry, place, asked); }

  /**
   * What is kept for a question's own words that may be given to somebody in `place`: { entry, copy } (sound()), or null. The
   * nearest first: one kept for that place, then a thing to try or one for the whole UK, then one for everyone.
   */
  async found(question, place) {
    const entries = await Promise.all([...new Set([place, UK, EVERYWHERE])].map((at) => this.kept(question, at)));
    for (const entry of entries) {
      const copy = entry && this.givable(entry, place, question) ? await this.sound(entry) : null;
      if (copy) return { entry, copy };
    }
    return null;
  }

  /**
   * Has kept `entry` go further than it was kept for, as a change says it may (a 'share' mark, MARKS in older.mjs): to everyone, or
   * to the whole UK. It moves to where one kept so would be (keyOf), its recordings in other voices with it, its entry last,
   * so one cut short is moved again at the next start. Where one is there already, it only goes. What is kept there now.
   */
  async widen(entry, mark) {
    const spot = mark.to === 'uk' ? { place: UK, whole: true } : { place: EVERYWHERE, whole: false }, was = spotIn(entry);
    if (entry.example || !entry.question || (was.place === spot.place && was.whole === spot.whole)) return entry;
    const key = keyOf(entry.question, spot.place), now = { ...entry, key, place: spot.place, whole: spot.whole };
    const from = `${SAVED}/${entry.key}`, to = `${SAVED}/${key}`, there = key === entry.key ? null : await this.entryAt(key);
    if (!there) {
      if (key !== entry.key) {
        const files = (await this.store.list(from)).filter((file) => file !== `${from}/entry.json` && !file.endsWith(`/${HANDED}`));
        await readEach(files, async (file) => this.store.put(`${to}${file.slice(from.length)}`, await this.store.get(file)));
      }
      await this.store.put(`${to}/entry.json`, JSON.stringify(now));
    }
    if (key !== entry.key) await this.drop(entry.key);
    this.log(`saved: the reel kept under ${entry.key} is for ${spot.whole ? 'the whole UK' : 'everyone'} now, under ${key}: ${mark.why}`);
    return there ?? now;
  }

  /**
   * Takes away what is kept under `key` in saved/, as if nothing were kept for its question, but for each copy a reel was handed
   * out from (HANDED in reels.mjs): every such reel is played from its copy, and is kept until its maker deletes it, so the copy is kept for good.
   */
  async drop(key) {
    await this.store.remove(`${SAVED}/${key}/entry.json`);
    for (const folder of await this.store.folders(`${SAVED}/${key}`)) await this.clear(`${SAVED}/${key}/${folder}`);
  }

  /** Takes away the copy (or reading, hand()) kept at `at`, unless a reel was handed out from it (drop()). */
  async clear(at) {
    if ((await this.store.size(`${at}/${HANDED}`)) === null) await this.store.remove(at);
  }

  /** What is kept under `key` in saved/, or null. */
  entryAt(key) { return this.json(`${SAVED}/${key}/entry.json`); }

  /** True if `entry` is a thing to try made by the reel maker as it is now: one that need not be made again. */
  madeNow(entry) { return entry?.example === true && entry.print === this.print; }

  /**
   * A reel of the asker's own from the one kept for `question`, ready at once: its status,
   * with the `key` to delete it with. `notes` are what they asked, as they wrote it. Null if
   * none is kept, so it is made the usual way. Whichever reel maker made it, it is given if it still plays (sound()); a weak
   * one from before has a better one made behind it (improve()). With none kept
   * for its own words, one kept for a question that means the same is given (alike()), and
   * `onCheck(cents)` is told what a check of meaning cost when one was made and found none, for
   * the reel made instead to count it. A typed question's is given only where its answer holds in the asker's `place` (isFor). `made` is
   * where the reel given is made from, for its status and the day book (madeOf in daybook.mjs). `narrator` is who is to
   * read it, by first name (Reels.reader), the usual one if not said: one kept in another voice is read afresh (hand()),
   * so its status may say it is still to be recorded; unless they were not `chosen`, only who reads where nobody is, and it
   * cannot be read afresh this moment. With `judge: false` nobody is asked what means the same: only a question found
   * to before is known, for a visitor not yet let in to be given what costs nothing. `free`: the asker has no account,
   * so what checking or reading it afresh costs comes out of the day's free pot (money.mjs). `as` is its press (Reels.pressed): one whose answer was lost, sent again, is given the same reel. Never throws.
   */
  async give(question, { notes = [question], place = null, made = null, narrator = this.reels.usual, chosen = true, onCheck = () => {}, judge = true, free = false, own = null, as = null } = {}) {
    try {
      const mine = await this.found(question, place);
      if (mine) {
        const given = await this.hand(mine.entry, mine.copy, narrator, { notes, owned: true, own, as, made, kept: { match: 'same words' } }, chosen, free);
        if (given) this.improve(mine.entry, mine.copy.reel, narrator, question);
        return given;
      }
      const meant = await this.alike(question, place, { judge, free });
      // as it is in the store now: a thing to try may have been made again since it was listed (build(), on another machine)
      const now = meant?.entry ? await this.entryAt(meant.entry.key) : null, same = now && this.givable(now, place, question) ? await this.sound(now) : null;
      if (meant?.entry && !now) this.unlist(meant.entry.key);
      const given = same ? await this.hand(now, same, narrator, { notes, owned: true, own, as, made, kept: { match: 'same meaning', ...(meant.cents ? { cents: meant.cents } : {}) } }, chosen, free) : null;
      if (given) {
        this.improve(now, same.reel, narrator, question);
        return given;
      }
      if (meant?.cents) onCheck(meant.cents);
      return null;
    } catch (err) {
      this.log(`saved: the reel kept for a question could not be given: ${err.stack ?? err}`);
      return null;
    }
  }

  /**
   * A reel of the asker's own from kept `entry` (`copy` is what sound() gave of it), read by `narrator`: at once where it was kept in their voice, or has been
   * read by them since; otherwise the same scenes read afresh (Reels.adopt), and that reading kept for the next
   * (keepReading). It is handed out as it is, in the voice it has, where it cannot be read now: the day's readings are
   * all made, too much is waiting, or Speechify could not read one a moment ago. Null where its words name whoever
   * read it, as somebody else cannot say those: it is written afresh for them. `options` go to Reels.adopt.
   *
   * Where the narrator was not `chosen`, it is as it is in each of those cases too, its words naming its reader among them, and
   * once the share of the day's readings for such askers is made (UNASKED), or a reading could not begin this moment
   * (Reels.freeNow); and one begun that says nothing in time is given as it was kept after all (`spare` in Reels.adopt).
   *
   * While it is being read afresh in a voice, everyone else who asks for it in that voice is given that same reading as it
   * comes (alongside()), not one more paid for: a second press, or five people sent to it at once, once each cost a reading.
   * A reading for somebody without an account (`free`) is held against the free pot, and past it is handed out as it is.
   *
   * One of the answers' films is given to somebody who chose no voice at once, and costs nothing: in the first of `narrator`'s voice, the usual one and Peter's that has
   * every line of it as it is now, never in two voices (25 Dec 2026). Peter's are read before a release and kept with the drawings (spoken.mjs), so he has them all.
   *
   * One with a line put right since it was kept (mends.mjs) is read afresh so in every voice, the one it was kept in too, just as
   * it would be in another voice, but for the lines `narrator` has read already (readings()), and each reading kept under a mark of its new lines. The copy itself, which reels are played from, stays
   * as it was, and so does a reading by `narrator` from before (`had`), which is what is handed out as it is while no new one can be made.
   */
  async hand(entry, copy, narrator, options, chosen = true, free = false) {
    const { mended } = this.reels, words = mended.respoken(copy.reel), anew = words === copy.reel ? null : words;
    const copied = `${SAVED}/${entry.key}/${entry.at}`, before = anew ? [...PACES.map((pace) => readAt(copied, '', narrator, pace)), `${copied}.${narrator}`] : [];
    let had = null, at = copied;
    for (const folder of before) if (!had && (had = await this.json(`${folder}/${READING}`))) at = folder;
    const own = readerOf(copy.manifest), asIs = async () => (had && await this.handOut(entry, at, had, options)) || this.handOut(entry, copied, entry, options);
    const of = anew ? { ...entry, taught: mended.taught(copy.reel, entry.taught) } : entry;
    for (const who of new Set(entry.example && !chosen ? [narrator, this.reels.usual, 'peter'] : [narrator])) {
      const lines = who === own && !anew ? evenly(copy.manifest) : [];
      if (who === own && !anew && !lines.some(({ was }) => was)) return asIs();   // it needs nothing, or is kept only slowed
      for (const pace of PACES) {
        const whole = readAt(copied, mended.mark(copy.reel), who, pace), had = await this.json(`${whole}/${READING}`);
        const given = had ? await this.handOut(entry, whole, had, options) : null;
        if (given) return given;
        // until its racing lines are eased it is given as it was read, and is so for whoever presses it next: nobody waits as that is done, and one that cannot be is never read aloud afresh, which is paid for (29 Dec 2026)
        const [from, quick] = lines.length && !lines.some(({ quiet }) => quiet) ? [copied, entry] : await this.asRead(entry, of, words, who, pace, whole, `${copied}${mended.mark(copy.reel)}.${who}`);
        const now = quick ? await this.handOut(entry, from, quick, options) : null;
        if (now && from !== whole) this.afterwards(() => this.pieced(entry, of, words, who, whole, pace), 'the racing lines of a kept reel could not be eased');
        if (now) return now;
      }
      if (who === own && !anew) return asIs();   // as quiet or as quick as it was read, as it cannot be put right just now, but nobody waits for it, and nothing is paid
    }
    const name = new RegExp(`\\b${languageName(own)}\\b`);
    if (narrator !== own && copy.reel.scenes.some((scene) => name.test(`${scene.title ?? ''} ${scene.caption ?? ''} ${scene.say ?? ''}`))) return chosen ? null : asIs();
    // at the pace that leaves them the least to read: one line put right in a film that is only kept slowed is one line to pay for, never all of them again
    const best = await this.leastLeft(entry, words.scenes.map(({ say }) => say), [narrator]).catch(() => null), under = readAt(copied, mended.mark(copy.reel), narrator, best?.pace);
    // one that chose the voice does not join a reading for somebody who did not, which may give way to the voice it was kept in
    const reading = this.reading.get(under), how = { ...options, reader: narrator, ...(anew ? { words: anew } : {}) };
    if (reading && (reading.chosen || !chosen)) {
      const leader = await reading.id;
      if (!leader) return this.hand(entry, copy, narrator, options, chosen, free);   // it could not be begun after all: asked afresh
      const joined = await this.reels.adopt(at, of, { ...how, alongside: true });
      if (joined?.first) await this.reels.goFirst(leader).catch((err) => this.log(`saved: ${leader} could not be made first: ${err.message}`));
      if (joined) this.alongside(joined.id, leader, at);
      return joined;
    }
    return (await this.beginReading({ entry, at, of, raw: anew ?? copy.reel, narrator, under, how, chosen, free })) ?? asIs();
  }

  /**
   * Kept `entry`'s reel `raw`, `of` being what is known of it, in the voice of `who`, put together `under` from what they have read of it before and what is kept with the answers' drawings
   * (readings()): nothing is read aloud for it, and nobody waits. What is known of it, as of a reading that was kept (READING), or null where a line of it has yet to be read,
   * or cannot be made as loud and as fast as the rest just now: it is kept for good, so never with a quiet line in it, or one at another pace than `pace` (evenly()). It is marked as handed out here (HANDED), once for everybody pressing it.
   */
  async piece(entry, of, raw, who, under, pace) {
    const readings = await this.readings(entry, pace), [had = null] = rested(readings, raw.scenes.map(({ say }) => say), [who]);
    if (!had?.clips.every(Boolean)) return null;
    const clips = [...new Set(had.clips)], sounds = await readEach(clips, ({ file }) => this.soundOf(had, file, { quietly: false }));
    if (!sounds.every(Boolean)) return null;
    const manifest = { ...readings.find((one) => one.who === who).manifest, clips: clips.map(({ was: _, by: __, quiet: ___, ...clip }) => clip) }, reel = paceReel(raw, manifest);
    const known = { ...Object.fromEntries(['title', 'scenes', 'topic', 'missing', 'taught', 'facts', 'example'].filter((key) => of[key]).map((key) => [key, of[key]])), seconds: lengthOf(reel, manifest) };
    await Promise.all(clips.map(({ file }, i) => this.store.put(`${under}/audio/${file}`, sounds[i])));
    for (const [name, value] of [['reel.json', reel], ['audio/manifest.json', manifest], [HANDED, { since: new Date(this.now()).toISOString() }], [READING, known]]) await this.store.put(`${under}/${name}`, JSON.stringify(value));   // the last says it is whole
    return known;
  }

  /**
   * Has every film kept for a thing to try put together (piece()) at the best pace there is a recording of every line at (PACES in spoken.mjs), one after another, in Peter's voice and that of whoever else has
   * read all of it, so that nobody who presses one waits for it. Once for each film, so a start after that only looks, and it gives way to every reel being made. Nothing
   * is read aloud or written, and nothing is paid for. How many it put together; never throws.
   */
  async evened() {
    let made = 0;
    try {
      const keys = await this.store.list(SAVED), there = (folder) => keys.includes(`${folder}/${READING}`);
      for (const question of this.examples) {
        while (this.reels.active.size) await this.wait(this.every);
        const entry = await this.kept(question), copy = entry?.example ? await this.sound(entry) : null;
        if (!copy) continue;
        const { mended } = this.reels, mark = mended.mark(copy.reel), words = mended.respoken(copy.reel), copied = `${SAVED}/${entry.key}/${entry.at}`;
        const of = words === copy.reel ? entry : { ...entry, taught: mended.taught(copy.reel, entry.taught) };
        for (const who of new Set(['peter', readerOf(copy.manifest), this.reels.usual])) {
          if (!who || !(who === 'peter' || who === readerOf(copy.manifest) || ['', ...PACES.map((pace) => `.${pace}`)].some((end) => there(`${copied}${mark}.${who}${end}`)))) continue;
          for (const pace of PACES) {
            const whole = readAt(copied, mark, who, pace);
            if (there(whole)) break;
            if (await this.pieced(entry, of, words, who, whole, pace)) { made++; break; }
          }
        }
      }
    } catch (err) {
      this.log(`saved: what is kept could not all be put together at the pace of today: ${err.stack ?? err}`);
    }
    if (made) this.log(`saved: ${made} ${made === 1 ? 'reading' : 'readings'} of what is kept put together at the pace of today, with nothing read aloud`);
    return made;
  }

  /** hand()'s and readRest()'s reading of kept `entry` by `narrator`, to be kept `under`: known as being read before anything is waited for, so that a press a moment after this one joins it. The reel being read, or null (readAfresh()). */
  async beginReading({ entry, at, of, raw, narrator, under, how, chosen, free }) {
    let begun = null;
    const lead = { id: new Promise((ok) => { begun = ok; }), chosen };
    this.reading.set(under, lead);
    let given = null;
    try {
      given = await this.readAfresh(entry, at, of, raw, how, chosen, free);
      if (given) this.keepReading(entry, narrator, given.id, lead, under);
      return given;
    } finally {
      if (!given && this.reading.get(under) === lead) this.reading.delete(under);
      begun(given?.id ?? null);
    }
  }

  /**
   * A reel from the copy or reading of kept `entry` at `at` just as it is, `of` being what is known of it (Reels.adopt). Where that
   * has no video for it (for a phone, no upright one), as one kept from a reel that ends with its maker's own name has not, the one now made of this reel is kept with
   * it, so that it is drawn once and not for everybody who asks.
   */
  async handOut(entry, at, of, options) {
    const given = await this.reels.adopt(at, of, options);
    if (given && FILM_KINDS.some((kind) => given[kind] === 'queued') && !given.end) this.afterwards(() => this.addVideo(given.id, entry, at), "a kept reel's video could not be kept with it");
    return given;
  }

  /**
   * [the folder of it, what is known of it] of kept `entry` put together (piece()) in the voice of `who` at `pace`: at once where that is 'natural' and one races, each as fast as it was read, kept in the
   * folder a reading had before 26 Dec 2026 (`before`), else in `whole`; the second null where there is a line of it that nobody has read, or that is kept only slowed.
   */
  async asRead(entry, of, raw, who, pace, whole, before) {
    if (pace === 'calm') return [whole, await this.pieced(entry, of, raw, who, whole, pace)];
    const had = await this.json(`${before}/${READING}`), list = had && await this.json(`${before}/audio/manifest.json`);
    if (list && !list.clips.some((clip) => isAt(clip, list, 'calm'))) return [before, had];
    const readings = await this.readings(entry).catch((err) => { this.log(`saved: what is read of ${entry.key} could not be looked up: ${err.message}`); return []; });
    const [one] = rested(readings, raw.scenes.map(({ say }) => say), [who]), races = !had && Boolean(one?.clips.some((clip) => clip?.by > 1)), at = races ? before : whole;
    return [at, await this.pieced(entry, of, raw, who, at, races ? 'read' : pace)];
  }

  /** piece(), done once for everybody who asks for it together, and null where it could not be kept: with that thrown on, somebody who pressed one of our own films had a new reel written for them, which is paid for. */
  async pieced(entry, of, raw, who, under, pace) {
    return this.once(under, () => this.piece(entry, of, raw, who, under, pace)).catch((err) => { this.log(`saved: ${under} could not be put together: ${err.message}`); return null; });
  }

  /** beginReading()'s reading afresh of what is kept of `entry` at `at`, `of` being what is known of it and `raw` the reel to be read, by `how.reader` (`how` goes to Reels.adopt): the reel being read, or null where it cannot be read now. */
  async readAfresh(entry, at, of, raw, how, chosen, free) {
    if (this.now() < this.away || (await this.reels.voiceRest(how.reader)) || (chosen ? this.reels.full(how.reader) : !this.reels.freeNow(how.reader))) return null;
    if (!(await (how.lasting ? this.allowed('pages', PAGES_PER_DAY) : this.allowed('read', chosen ? this.readPerDay : Math.floor(this.readPerDay * UNASKED))))) return null;
    // its reading is paid for, so what it costs is held against the day's safety stop where there is one (money.mjs)
    const had = await this.leastLeft(entry, raw.scenes.map(({ say }) => say), [how.reader]);
    const held = this.money ? await this.money.hold(voiceHold(raw.scenes.filter((_, i) => !had?.clips[i])), { free }) : null;
    if (held?.refused) return null;
    let given;
    try {
      given = await this.reels.adopt(at, of, { ...how, had: had?.at, spare: !chosen });
    } catch (err) {
      if (held) this.money.end(held.ticket);
      if (!(err instanceof BusyError)) throw err;
      return null;
    }
    if (held) {
      if (given) this.money.bind(held.ticket, given.id);
      else this.money.end(held.ticket);
    }
    return given;
  }

  /**
   * Gives reel `id` the reading of reel `leader` as it is recorded (Reels.follow), and once it is done, leader's reel as it is
   * then; or the copy kept at `at`, in the voice it was kept in, where leader has failed or gone, or is not done in `patience`
   * (and where that has gone too, or `at` is null, `id` is read for itself). After returning, as later() does.
   */
  alongside(id, leader, at) {
    this.afterwards(async () => {
      const had = new Set();
      const waiting = async () => {
        const mine = await this.reels.status(id);
        return mine && ['queued', 'recording'].includes(mine.state) ? mine : null;   // null: deleted, or given what it is to have
      };
      for (const until = this.now() + this.patience; ;) {
        try {
          const mine = await waiting();
          if (!mine) return;
          const state = await this.reels.follow(id, leader, had);
          if (state === 'ready' && (await this.reels.asKept(id, `reels/${leader}`))) return;
          if (state !== 'queued' && state !== 'recording' || this.now() >= until) {
            if (!at || !(await this.reels.asKept(id, at))) this.reels.enqueue(this.reels.voiceJob(mine));   // that gone too, or none kept: read for itself
            return;
          }
        } catch (err) {
          // the store in trouble for a moment left it waiting for ever, as nothing else looks at it (25 Dec 2026): looked at again, and past `until` read for itself
          if (this.now() >= until) {
            const mine = await this.reels.untilTaken(waiting, this.every);
            if (mine) this.reels.enqueue(this.reels.voiceJob(mine));
            return;
          }
          this.log(`saved: ${id} could not be given ${leader}'s reading just then, so it is looked at again: ${err.message}`);
        }
        await this.wait(this.every);
      }
    }, 'a reel being read alongside another could not be given its reading', () => this.reels.beside.delete(id));
  }

  /**
   * Keeps reel `id`, kept `entry` read afresh by `narrator` (hand()), under `under` for the next person who has that voice, once it is recorded.
   * Until then, anybody else who asks for it so is given this reading too (alongside()), as `lead` in `reading` says. After
   * returning, as later() does.
   */
  keepReading(entry, narrator, id, lead, under) {
    this.afterwards(async () => {
      try {
        await this.keepRead(entry, narrator, id, under);
      } finally {
        if (this.reading.get(under) === lead) this.reading.delete(under);
      }
    }, 'a reading of a kept reel could not be kept');
  }

  /** keepReading()'s work: reel `id` kept under `to` once it is recorded. */
  async keepRead(entry, narrator, id, to) {
    const status = await this.finished(id, { filmed: false });
    if (status?.state !== 'ready') return;
    if ((status.narrator ?? 'peter') !== narrator) {   // Speechify could not read it, so Peter did
      this.away = this.now() + AWAY;
      return;
    }
    if ((await this.entryAt(entry.key))?.at !== entry.at || (await this.json(`${to}/${READING}`))) return;   // made again meanwhile, or read for somebody else
    const of = await this.reels.lend(id, to);
    if (!of) return;
    await this.store.put(`${to}/${READING}`, JSON.stringify(of));   // last, so that only a whole reading is ever handed out
    this.log(`saved: a kept reel is kept in ${languageName(narrator)}'s voice too (${of.scenes} scenes, ${of.seconds} seconds)`);
    await this.addVideo(id, entry, to);
  }

  /**
   * Has a better reel made behind kept `entry` as it is handed out, where the reel maker has changed since it was made and its
   * `reel` is weak by what is asked of one now (`weak`), or a change marked it 'better' (older.mjs). Made as a visitor's
   * is, in the voice asked for, as one of the day's, and after every visitor's own; it takes the old one's place only if it
   * is fit to be shared, as far as the old one is, and lacks nothing itself. Once: whatever comes of it, the same reel maker is not asked again, which
   * `tried` in its entry says. Only a typed question's: the things to try are made by npm run ready alone. After returning, as later() does.
   */
  improve(entry, reel, narrator, asked) {
    if (!this.typed || !this.again || entry.example || entry.print === this.print || entry.tried === this.print || this.improving.has(entry.key)) return;
    const question = entry.question ?? tidy(asked), source = { kind: 'notes', notes: [question] };   // its words were not kept at first
    const lacks = this.weak(reel, source), mark = lacks.length ? null : markFor(this.marks, 'better', entry, reel);
    if (!lacks.length && !mark) return;
    this.improving.add(entry.key);
    this.afterwards(async () => {
      let id = null;
      try {
        // one for everyone is asked for from nowhere in particular
        const spot = spotIn(entry), place = spot.place === EVERYWHERE ? null : spot.place, made = await this.again(question, { place, narrator, allow: () => this.allowed('better', this.betterPerDay) });
        if (!made) return;   // none can be made today, or just now: the next to ask may have it made
        id = made.id;
        const status = await this.finished(id, { filmed: false });
        if (!status || status.paused || !factsStand(status)) return;   // it was nothing to do with this reel
        const better = status.state === 'ready' ? await this.reels.written(id) : null, still = better ? this.weak(better, source) : [];
        const goes = better ? spotOf({ said: made.reach, question, reel: better, place }) : null;
        const asFar = goes?.place === EVERYWHERE || (spot.place !== EVERYWHERE && (goes?.whole || !spot.whole));
        const why = !better ? 'it could not be made' : !made.fit ? 'it is not one to share' : this.#passes(better) ? 'it is only right for now' : !asFar ? 'it is not for as many places' : still.join(', ');
        const now = await this.entryAt(entry.key);
        if (now?.at !== entry.at) return;   // gone, or another took its place, meanwhile
        const kept = why ? null : await this.keep(question, id, spot);
        if (kept) {
          this.log(`saved: a typed question's reel made by the reel maker as it was has a better one in its place (${mark?.why ?? lacks.join(', ')}; now ${status.scenes} scenes, ${status.seconds} seconds)`);
          await this.addVideo(id, kept);   // before the reel itself goes
          return;
        }
        await this.store.put(`${SAVED}/${entry.key}/entry.json`, JSON.stringify({ ...now, tried: this.print }));
        this.log(`saved: a typed question's reel made by the reel maker as it was stays, as the one made to better it did not (${why})`);
      } finally {
        this.improving.delete(entry.key);
        if (id) await this.reels.remove(id);   // what is kept is a copy
      }
    }, 'a better reel could not be made for a typed question');
  }

  /** Does `work` after whoever asked has been answered (settled() waits for it), and `then` either way; if it goes wrong, the log says so, after `what`. Never throws. */
  afterwards(work, what, then = () => {}) {
    const job = work().catch((err) => { this.log(`saved: ${what}: ${err.stack ?? err}`); }).finally(() => { this.keeping.delete(job); then(); });
    this.keeping.add(job);
    this.during('a reel being kept', job);
  }

  /** The JSON kept under `key` in the store, parsed, or null. */
  async json(key) {
    const bytes = await this.store.get(key);
    if (!bytes) return null;
    try { return JSON.parse(bytes); } catch { return null; }
  }

  /**
   * The question of the reel kept ready nearest to what was `asked` (words, or a link): for whoever asked for a reel when no
   * reel could be made for anyone (no credit left), so their reel's page plays it at once instead of sending them back to
   * the home page, where the things to try had nothing to do with what they asked (flow round, 16 Dec 2026). Nearest is
   * the one sharing the most of its key words (wordsOf in alike.mjs); where as many are shared, a thing to try, in their
   * order, before a question somebody typed. Only one that could be handed over (give()).
   * Claude is not asked: no reel could be made just then, and it is a nearest topic, not the same question. Null with
   * none sharing a key word: a reel about why cats knead blankets, offered to a parent asking about a school letter, was
   * marked a poor next step (flow round 1216d, Rosa), so the page only says the words are kept. A question somebody typed
   * only where its reel may be given in the asker's `place`, as give() would give no other. Never throws.
   */
  async nearest(asked = '', { place = null } = {}) {
    try {
      const mine = new Set(wordsOf(asked)), shared = (question) => wordsOf(question).filter((word) => mine.has(word)).length;
      // the things to try as they are in the store now: they are made on another machine (build()), so the index may not know them
      const tried = await readEach(this.examples, async (question) => ((await this.kept(question)) ? question : null));
      let best = null;
      tried.forEach((question) => {
        if (question && shared(question) > (best?.shared ?? 0)) best = { question, shared: shared(question) };
      });
      for (const one of (await this.listed()).values()) {
        if (!one.entry.example && isFor(one.entry, place) && shared(one.question) > (best?.shared ?? 0)) best = { question: one.question, shared: shared(one.question) };
      }
      return best?.question ?? null;
    } catch (err) {
      this.log(`saved: the nearest reel kept ready could not be found: ${err.stack ?? err}`);
      return null;
    }
  }

  /**
   * Takes away what is kept under `key`, for good, saying `why` in the log (never the question): true if it did. Not if
   * another has taken the place of `entry`, what was found at fault, since it was read.
   */
  async gone(key, why, entry) {
    if ((await this.entryAt(key))?.at !== entry.at) return false;
    await this.drop(key);
    this.unlist(key);
    this.log(`saved: the reel kept under ${key} was taken away: ${why}`);
    return true;
  }

  /**
   * The reel kept for a question that means the same as `question`: { entry, cents } (what the check cost, 0 if none was needed), { cents }
   * when a check found none, or null when no check was made. Only where typed questions are
   * kept and there is a judge, and only for a question that is timeless by rule and a question's length (ASKED_MOST): the few
   * kept questions most like it (likely() in alike.mjs) are set beside it by Claude (the judge), and it is matched to one only
   * if Claude says it asks the same thing. It may say "I", "me" or "my" ("how do chameleons change colour, it's for my son's
   * homework"): a kept reel given to its asker shows nobody anything of theirs, so only keeping one asks that a question be
   * nobody's own (shareable). Turned away for those words, a parent's question was written afresh, for the price of a reel
   * and the device's one free reel of the day, when the same was kept (bug hunt, 18 Dec 2026); Claude still tells a question
   * about somebody's own apart ("why is my cat being sick" is not "why do cats get sick": alike-pairs.json). Only those that
   * may be given in the asker's `place`, to the question as they put it, are looked at (isFor).
   * With `judge: false` Claude is not asked: only a question matched before is found; with a function, Claude is asked only if
   * it says so, asked just before (for a visitor turned away, a few times a day: REFUSED_CHECKS in limits.mjs).
   */
  async alike(question, place = null, { judge = true, free = false } = {}) {
    if (!this.typed || !this.judge || tidy(question).length > ASKED_MOST || !timeless(question)) return null;
    const index = await this.listed(), mine = `${place ?? ''}\n${tidy(question)}`;
    const enough = (one) => one && this.givable(one.entry, place, question);
    const known = index.get(this.meant.get(mine));
    if (enough(known)) return { entry: known.entry, cents: 0 };   // found before, so not asked again
    if (!judge) return null;
    const few = likely(wordsOf(question), [...index.values()].filter((one) => enough(one) && one.question !== tidy(question)));
    if (!few.length || (typeof judge === 'function' && !judge())) return null;
    const judged = await this.judge(question, few.map((one) => one.question), { free });
    if (!judged) return null;
    const same = few[judged.same];
    if (!same) return { cents: judged.cents };
    if (this.meant.size >= 1000) this.meant.delete(this.meant.keys().next().value);
    this.meant.set(mine, same.key);
    this.log(`saved: a typed question was given the reel kept for one that means the same (${same.entry.scenes} scenes, ${same.entry.seconds} seconds)`);
    return { entry: same.entry, cents: judged.cents };
  }

  /**
   * Keeps ready reel `id` as the one for `question`, under the print the reel maker has now.
   * The copy it takes the place of stays until the next one is kept, as somebody may be being
   * given it this moment; any older than that go. Its `cards` are the things in it that
   * nobody had a picture of and nobody could draw, which stand as plain cards. Null if the
   * reel is not ready, or its facts could not be checked (factsStand in reels.mjs). A typed question's is kept for `place` (keyOf), and where that is
   * the UK, `whole` if it is for each of its nations too (spotOf in reach.mjs).
   */
  async keep(question, id, { example = false, place = null, whole = false } = {}) {
    const status = await this.reels.status(id);
    if (!factsStand(status)) { this.log(`saved: a reel is not kept, as its facts could not be checked (${status.facts})`); return null; }
    const key = example ? keyOf(question) : keyOf(question, place), at = String(this.now()), before = await this.entryAt(key);
    const raw = await this.reels.written(id);   // read before it is lent: one whose maker has changed a line by then is not
    const of = await this.reels.lend(id, `${SAVED}/${key}/${at}`);
    if (!of) return null;
    const cards = plainCards(raw);
    // a thing to try is the site's own words; a typed question's are kept, tidied, for another that means the same to be
    // matched to it (alike()): it is nobody's own, by rule and by Claude, or it would not be kept at all
    const entry = { key, at, print: this.print, made: new Date(this.now()).toISOString(), ...(example ? { example: true, question } : { question: tidy(question), place, whole }), ...of, ...(cards.length ? { cards } : {}), ...(status?.facts ? { facts: status.facts } : {}) };
    await this.store.put(`${SAVED}/${key}/entry.json`, JSON.stringify(entry));
    for (const old of await this.store.folders(`${SAVED}/${key}`)) {
      if (old !== at && old !== before?.at) await this.clear(`${SAVED}/${key}/${old}`);
    }
    this.list(entry);
    return entry;
  }

  /**
   * How many of the things to try are kept ready, made by the reel maker as it is now, and its
   * print: { ready, of, print }. `npm run ready` makes them for this print only (scripts/ready.mjs).
   * Anyone may ask (/version), and each look reads them all from the store, so those who ask while one is at it share it.
   */
  state() {
    this.looking ??= this.stale().then((stale) => ({ ready: this.examples.length - stale.length, of: this.examples.length, print: this.print }))
      .finally(() => { this.looking = null; });
    return this.looking;
  }

  /**
   * The things to try that are kept for somebody in `place`, so a press of one plays at once whatever the visitor may not
   * have (offerReady in site/js/notes.js, Ready to watch), in their order: those found() would give, whichever reel maker
   * made them. Read afresh at most every OFFERED_MS for each place, as `npm run ready -- make` keeps them from another
   * machine, and shared by all who ask meanwhile. Every thing to try had been offered, kept or not, so with 7 of 128 kept
   * a press of most was refused in the same words again (bug hunt, 18 Dec 2026). Null if they could not be read.
   */
  offered(place = null) {
    const at = this.now(), memo = this.offers.get(place);
    if (memo && at - memo.at < OFFERED_MS) return memo.list;
    if (this.offers.size >= 300) this.offers.clear();   // one for each place there is, at most
    const kept = readEach(this.examples, async (question) => { const entry = await this.offering(question, place); return entry ? [question, entry.lasts?.seconds ?? entry.seconds] : null; })
      .then((all) => all.filter(Boolean))
      .catch((err) => {
        this.log(`saved: the things to try that are kept could not be read: ${err.stack ?? err}`);
        this.offers.delete(place);
        return null;
      });
    const list = kept.then((all) => all?.map(([question]) => question) ?? null);
    this.offers.set(place, { at, list, kept });
    return list;
  }

  /**
   * How long each of those is, in seconds, by its question (a Map), as its picture on the examples' wall says; null if they could not be read. As last read, at once, while they are read afresh
   * behind it: the front page waited for 351 looks at the store for whoever came more than a minute after the last, up to a second before its first word (24 Dec 2026).
   */
  async lengths(place = null) {
    const now = this.offered(place).then(() => this.offers.get(place)?.kept).then((all) => { if (all) this.long.set(place, new Map(all)); return all ? this.long.get(place) : null; });
    return this.long.get(place) ?? now;
  }

  /**
   * Notes with each thing to try how long it is as it is given today, each line put right and none racing (`lasts`, under the mark of its lines and its pace), in the first voice that hand() would give it in. Its
   * picture on the wall said 0:50, as it was first recorded, and the film was 0:54 (25 Dec 2026). It looks at what is kept, and writes only where that has changed; what cannot be read is as it was.
   */
  async measure() {
    const { mended, usual } = this.reels;
    let changed = false;
    await readEach(this.examples, async (question) => {
      const entry = await this.offering(question, UK), raw = entry && await this.json(`${SAVED}/${entry.key}/${entry.at}/reel.json`), mark = raw ? `${mended.mark(raw)}.natural` : null;
      if (!raw || entry.lasts?.mark === mark) return;
      const words = mended.respoken(raw), lines = words.scenes.map(({ say }) => say);
      const each = await Promise.all(PACES.map((pace) => this.readings(entry, pace))), whole = [usual, 'peter'].flatMap((who) => each.flatMap((some) => rested(some, lines, [who]))).find(({ clips }) => clips.every(Boolean));
      if (!whole) return;
      const now = await this.entryAt(entry.key), lasts = { mark, seconds: lengthOf(paceReel(words, whole), whole) };
      if (now?.at !== entry.at) return;   // another took its place meanwhile
      await this.store.put(`${SAVED}/${entry.key}/entry.json`, JSON.stringify({ ...now, lasts }));
      changed = true;
    });
    if (changed) this.offers.clear();
  }

  /** What is kept of a thing to try, `question`, for `place` (offered()), or null: as found() would look, the reel itself aside. */
  async offering(question, place) {
    const entries = await Promise.all([...new Set([place, UK, EVERYWHERE])].map((where) => this.kept(question, where)));
    return entries.find((entry) => entry && isFor(entry, place, question) && !this.faultOf(entry)) ?? null;
  }

  /**
   * Where the voice of thing to try `question` is, for its lasting page (lasting.mjs), which has the pictures and the words itself: { at, clips }, the
   * folder in the store and its recordings, as each is in a manifest. The first of `narrators` who has read every one of `lines` just as it is now,
   * else whoever it was kept in; null where none has, as with a line put right that nobody has asked to hear yet (hand()). It only reads: nothing is
   * recorded, handed out or counted.
   */
  async voiceOf(question, lines, narrators = [this.reels.usual]) {
    const entry = await this.offering(question, UK);
    if (!entry) return null;
    const copy = `${SAVED}/${entry.key}/${entry.at}`, raw = await this.json(`${copy}/reel.json`), mark = raw ? this.reels.mended.mark(raw) : '';
    const each = [...new Set(narrators.filter(Boolean))].flatMap((who) => PACES.flatMap((pace) => [[readAt(copy, mark, who, pace), pace], [`${copy}${mark}.${who}`, pace]]));
    for (const [at, pace] of [...each, ...PACES.map((pace) => [copy, pace])]) {
      const clips = this.played(await this.json(`${at}/audio/manifest.json`), pace), mine = lines.map((line) => clips.find(({ text }) => text === line));
      if (mine.length && mine.every(Boolean)) return { at, clips: mine };
    }
    return null;
  }

  /** Every reading kept of `entry`'s reel, the one it was made with too, whether or not its lines have been put right since, at `pace` (evenly()): [{ who, manifest, at, clips }], `who` read it, its manifest and the folder of it in the store, and its recordings (played()).
   * Peter's have what he has read that is kept with the answers' drawings too, and where he has read none of it that is his reading, in no folder of the store. */
  async readings(entry, pace = 'natural') {
    const copied = `${SAVED}/${entry.key}/${entry.at}`, keys = await this.store.list(`${SAVED}/${entry.key}`), lists = '/audio/manifest.json';
    const at = keys.filter((key) => key.startsWith(copied) && key.endsWith(lists)).map((key) => key.slice(0, -lists.length)).filter((folder) => folder === copied || keys.includes(`${folder}/${READING}`));
    const read = await Promise.all(at.map(async (folder) => { const manifest = await this.json(`${folder}${lists}`); return manifest && { who: readerOf(manifest), manifest, at: folder, clips: this.played(manifest, pace) }; }));
    const all = read.filter(Boolean), { manifest } = this.ours, who = readerOf(manifest), ours = evenly(manifest, pace);
    if (!ours.length) return all;
    if (!all.some((one) => one.who === who)) all.push({ who, manifest, at: null, clips: [] });
    return all.map((one) => (one.who === who ? { ...one, clips: [...one.clips, ...ours] } : one));
  }

  /**
   * What there is of the voice of thing to try `question`, for its lasting page, where voiceOf() finds none: { who, at, pace, clips, whole, id }.
   * Of the usual narrator, whoever it was kept in and Peter, `who` has the least left to read; `clips` are the recordings there are of `lines`, and `whole` says
   * whether that is every one. A reading of the rest that is under way here (readRest()) is in it as it comes, `id` being its reel. Null where nothing is kept.
   * It only reads, as voiceOf() does, but looks at every reading kept, so it is asked only once voiceOf() has found nobody.
   */
  async voiceSoFar(question, lines) {
    const entry = await this.offering(question, UK), at = entry && `${SAVED}/${entry.key}/${entry.at}`, manifest = at && await this.json(`${at}/audio/manifest.json`);
    const best = manifest && await this.leastLeft(entry, lines, [this.reels.usual, readerOf(manifest), 'peter']);
    if (!best) return null;
    let { clips } = best, id = null;
    if (!clips.every(Boolean)) {
      id = (await this.reading.get(readAt(at, this.reels.mended.mark(await this.json(`${at}/reel.json`)), best.who, best.pace))?.id) ?? null;
      const coming = id ? (await this.reels.manifest(id))?.clips ?? [] : [];
      clips = lines.map((line, i) => clips[i] ?? coming.find(({ text }) => text === line));
    }
    return { who: best.who, at: best.at, pace: best.pace, clips: clips.filter(Boolean), whole: clips.every(Boolean), id };
  }

  /** Of every reading kept of `entry` by `readers`, at each pace, the one with the least of `lines` left to be read (rested()), and `pace`, which it is at: his own where as much is left at either. Null where none has read any of it. */
  async leastLeft(entry, lines, readers) {
    const left = ({ clips }) => lines.reduce((sum, line, i) => sum + (clips[i] ? 0 : line.length), 0), each = await Promise.all(PACES.map(async (pace) => ({ pace, readings: await this.readings(entry, pace) })));
    return each.flatMap(({ pace, readings }) => rested(readings, lines, readers).slice(0, 1).map((one) => ({ ...one, pace }))).sort((a, b) => left(a) - left(b))[0] ?? null;
  }

  /**
   * The clips of `manifest` as soundOf() plays them at `pace`: by their names of today (evenly()), and one that is kept with the answers' drawings is that recording, and lasts as
   * long as it. Peter reads a line a little differently each time: a line listed as 9.0 seconds lasted 8.1, and its pictures were timed to the other (25 Dec 2026).
   */
  played(manifest, pace = 'natural') {
    const ours = readerOf(manifest) === readerOf(this.ours.manifest) ? evenly(this.ours.manifest, pace) : [];
    return evenly(manifest, pace).map((clip) => ours.find(({ text }) => text === clip?.text) || clip);
  }

  /**
   * The recording that a page of thing to try `question` knows as `file`, where its voice of today has none of that name (soundOf()), or null: whoever had the page open as a line of it was put
   * right, or was made as loud and as calm as the rest, or somebody else came to read it, asks by the names of before, and heard nothing at all (25 Dec 2026).
   */
  async soundBefore(question, file) {
    const entry = await this.offering(question, UK);
    for (const one of entry ? (await Promise.all(PACES.map((pace) => this.readings(entry, pace)))).flat() : []) {
      const clip = one.clips.find((clip) => clip && [clip.file, ...everyName(clip.text, one.manifest)].includes(file)), sound = clip && await this.soundOf(one, clip.file);
      if (sound) return sound;
    }
    return null;
  }

  /** What `work` comes to, done once for everybody who asks for it by `key` while it is being done: thirty pressing one film together each made all of it, and the bucket takes one name about once a second. */
  once(key, work) {
    if (!this.doing.has(key)) this.doing.set(key, work().finally(() => this.doing.delete(key)));
    return this.doing.get(key);
  }

  /** The recording `file` of `voice` (voiceOf(), voiceSoFar() or one of readings()), or null. One made when Peter was quieter, or that races, is brought to the loudness and the pace of the rest, once, and kept beside itself so; where it cannot be, it is given as it was, or not at all where not `quietly`. */
  async soundOf(voice, file, { quietly = true } = {}) {
    const { was: before, by = 1, quiet } = voice.clips.find((clip) => clip?.file === file) ?? {}, at = `${voice.at}/audio`;
    const has = (await this.ours.sound(file)) ?? (voice.at ? await this.store.get(`${at}/${file}`) : null) ?? (voice.id ? await this.reels.file(voice.id, `audio/${file}`) : null);
    const was = has || !before ? null : (await this.ours.sound(before)) ?? (voice.at ? await this.store.get(`${at}/${before}`) : null);
    if (!was) return has;
    const now = await this.once(`${at}/${file}`, async () => {
      const even = quiet || by !== 1 ? await this.even(was, by) : was;
      if (voice.at) this.afterwards(() => this.store.put(`${at}/${file}`, even), 'a recording could not be kept as loud and as fast as the rest');
      return even;
    }).catch((err) => { this.log(`saved: ${at}/${before} is as it was read: ${err.message}`); return null; });
    return now ?? (quietly ? was : null);
  }

  /**
   * Has the lines of lasting page `question` that nobody has read read, by whoever has the least left to read (voiceSoFar()), as somebody has pressed Play
   * there: once, and kept for the next. Only those lines: on 24 Dec 2026 a line or two had been put right in 39 of the 64, and reading each of those reels
   * afresh would have been 32,000 letters, where 10,000 were new. Nobody is handed a reel, as the page plays it as it comes. `free` is hand()'s. True
   * where all of it is read, or is being read; false where it cannot be now, as when too many wait, or the day's readings are all made.
   */
  async readRest(question, lines, { free = false } = {}) {
    const voice = await this.voiceSoFar(question, lines);
    if (!voice || voice.whole || voice.id) return Boolean(voice);
    const entry = await this.offering(question, UK), copy = await this.sound(entry);
    if (!copy) return false;
    const { mended } = this.reels, words = mended.respoken(copy.reel), at = `${SAVED}/${entry.key}/${entry.at}`, under = readAt(at, mended.mark(copy.reel), voice.who, voice.pace);
    if (!lines.every((line) => words.scenes.some(({ say }) => say === line))) {   // made again since its page was written
      this.log(`saved: "${question}" is not read for its page, which has other words than the reel that is kept`);
      return false;
    }
    if (this.reading.has(under)) return true;   // begun by somebody else, a moment ago
    return Boolean(await this.beginReading({ entry, at, of: entry, raw: words, narrator: voice.who, under, how: { reader: voice.who, words, lasting: true }, chosen: true, free }));
  }

  /**
   * The things to try with none kept, or one made by the reel maker as it was, or kept only as
   * somebody's typed question (later()): [{ question, entry }], entry null where none is kept.
   */
  async stale() {
    const all = await readEach(this.examples, async (question) => ({ question, entry: await this.kept(question) }));
    return all.filter(({ entry }) => !this.madeNow(entry));
  }

  /** What a thing to try that is not ready has kept for it (stale()), in a few words. */
  static why({ entry }) {
    if (!entry) return 'none kept';
    const day = String(entry.made ?? '').slice(0, 10) || 'some time';
    return entry.example ? `made ${day} under ${entry.print}` : `kept only as a question typed ${day}`;
  }

  /**
   * What the service does at each start: takes away the kept reels that are faulty (sweep()), and no
   * others, and says in the log which things to try were made by the reel maker as it was, or are
   * not kept at all. It makes none of them: each one kept goes on being handed out as it is, and
   * one not kept is written as anything typed is. They are made again only when a maintainer asks
   * for it by name (scripts/ready.mjs), never because this says so. The things to try it found so; never throws.
   */
  async review() {
    await this.sweep();
    try {
      await this.measure();
      const stale = await this.stale();
      if (stale.length) {
        const each = stale.slice(0, NAMED).map((one) => `"${one.question}" (${Saved.why(one)})`);
        if (stale.length > NAMED) each.push(`and ${stale.length - NAMED} more`);
        this.log(`saved: ${stale.length} of the ${this.examples.length} things to try ${stale.length === 1 ? 'is' : 'are'} not made by the reel maker as it is now (${this.print}): ${each.join(', ')}. Each kept one plays as it is: nothing need be done`);
      }
      return stale;
    } catch (err) {
      this.log(`saved: the things to try could not be looked at: ${err.stack ?? err}`);
      return [];
    }
  }

  /**
   * True if another reel may be made to be kept today, which counts it: at most `perDay` in a day (`most` of the `what` there
   * are counted). One is counted after another, so that two asked for in the same moment are never counted as one.
   */
  allowed(what = 'made', most = this.perDay) {
    const counted = (this.counting ?? Promise.resolve()).then(() => this.countOne(what, most));
    this.counting = counted.catch(() => {});
    return counted;
  }

  async countOne(what, most) {
    const key = `${SAVED}/made/${new Date(this.now()).toISOString().slice(0, 10)}.json`;
    let count = {};
    try { count = JSON.parse(await this.store.get(key) ?? '{}') ?? {}; } catch { /* counted afresh */ }
    const made = Number(count[what]) || 0;
    if (made >= most) return false;
    await this.store.put(key, JSON.stringify({ ...count, [what]: made + 1 }));
    return true;
  }

  /**
   * Keeps a visitor's reel `id` as the one for the `question` they typed, once it is recorded,
   * if the question is nobody's own (impersonal) and does not hang on what day it is
   * (timeless) or what year (yearly), and Claude said the same of the reel it wrote (`general`) and, of what was typed, that nothing is wrong (isFine), and nothing it says counts from the day it was
   * made or is of that year (countsFromNow, ofItsYear in older.mjs); and only where
   * typed questions are kept, none is kept for it already that may be handed out (sound()), and not too
   * many have been today. It is kept for as far as its answer holds: the `place` it was made for, the whole UK or everyone, as Claude
   * said (`reach`) and the rules in reach.mjs agree (spotOf). Their reel stays their own: what is kept is
   * a copy. Does its work after returning (settled() waits for it), and never throws.
   */
  /**
   * What `ask` says of typed `question`, which has a reel kept or being written for it, however many press it: whoever is among the first TIMES_HEARD to press it in a day is asked about, and
   * told what was said of theirs, as whoever types anything else is; whoever presses it after them is told the gravest of what was said. So one question in a link that thousands follow never
   * uses up the day's looks, which are for words nobody has asked before. Where just one of them was heard to be anything but fine, that may be one misreading, which everybody would be told all
   * day, or the one that heard it: then each is asked about as before. Where it could not say, that is none of them. With its question mark and without it are two, as only words with none are
   * asked what they may hint at (mayHint in moment.mjs).
   */
  async heardOnce(question, ask) {
    const key = `${tidy(question)}${question.slice(unmarked(question).length).includes('?') ? '?' : ''}`, at = this.now();
    let heard = this.heard.get(key);
    if (!heard || at - heard.at >= DAY) {
      heard = { at, said: [] };
      this.heard.delete(key);   // so that the oldest is the first of them
      this.heard.set(key, heard);
      if (this.heard.size > MOST_HEARD) this.heard.delete(this.heard.keys().next().value);
    }
    const enough = () => heard.said.length >= TIMES_HEARD;
    if (enough() && heard.said.filter((kind) => !isFine(kind)).length !== 1) return gravest(heard.said);
    const said = await ask().catch(() => null);
    if (said && !enough()) heard.said.push(said);
    return said;
  }

  /** True if a reel written for typed `question` may be given to others who ask it while it is written (lead()): one that would be kept (later()). */
  joinable(question) { return this.typed && impersonal(question) && timeless(question); }

  /**
   * Somebody is about to have a reel written for typed `question` (joinable()), asked in `place` and read by `narrator`: until
   * it is written and kept, or not (later()), or fails (unlead()), anybody else who asks it there, in that voice, is given a reel
   * of their own beside it (leading(), besides()). Thirty people typing one question from a post in the same half minute had
   * thirty reels written, read and paid for, and used the day's thirty (launch crowd, 18 Dec 2026). Gives `begun(id)`, to be
   * called with the reel's id once it is begun, or with null if it is not. Known at once, before anything is waited for, so
   * that a press a moment after this one is given it.
   */
  lead(question, place, narrator) {
    const under = `${keyOf(question, place)}.${narrator}`;
    let begun = null;
    const lead = { id: new Promise((ok) => { begun = ok; }), of: null };
    this.asked.set(under, lead);
    return (id) => {
      if (!begun) return;   // said once: a reel that is begun is not unsaid
      lead.of = id;
      if (!id && this.asked.get(under) === lead) this.asked.delete(under);
      begun(id);
      begun = null;
    };
  }

  /** The reel being written for typed `question` asked in `place` and read by `narrator`, if one is (lead()): { id }, `id` resolving to its id once it is begun, or null if it is not. */
  leading(question, place, narrator) {
    return this.asked.get(`${keyOf(question, place)}.${narrator}`) ?? null;
  }

  /** Reel `id`, begun for a typed question (lead()), is written and kept, or not, or failed: nobody more is given one beside it. */
  unlead(id) {
    for (const [under, lead] of this.asked) if (lead.of === id) this.asked.delete(under);
  }

  /**
   * Waits while reel `leader` is written, and gives reel `id`, begun beside it (Reels.begin with `beside`), its scenes once
   * they are (Reels.took), and its reading as it comes (alongside()). Says how that went: 'written'; 'gone', `id` was
   * deleted or given up meanwhile; or { failed, plain, paused } where leader was never written, with what its page said (null where
   * it went without a word, deleted by whoever asked for it), whether anybody may be told that (Reels.fail) and whether no reel can be made just now.
   */
  async besides(id, leader) {
    for (;;) {
      const mine = await this.reels.status(id);
      if (mine?.state !== 'writing') return 'gone';
      const theirs = await this.reels.status(leader);
      if (theirs?.state === 'failed' || !theirs) return { failed: theirs?.error ?? null, plain: !theirs || theirs.plain === true, paused: theirs?.paused === true };
      if (theirs.state !== 'writing') break;
      await this.wait(this.every);
    }
    if (!(await this.reels.took(id, leader))) return (await this.reels.status(id))?.state === 'writing' ? { failed: null, paused: false } : 'gone';
    this.alongside(id, leader, null);
    return 'written';
  }

  /** Whether what `reel` says is only right for now: such a one is never kept, nor put in a kept one's place, where it stood unasked until 25 Dec 2026. */
  #passes(reel) { return countsFromNow(reel) || ofItsYear(reel, this.now()) || ofAnOldRule(reel); }

  later(question, id, { general = false, reach = null, place = null } = {}) {
    if (!this.typed || !general || !impersonal(question) || !timeless(question) || yearly(question)) {
      this.unlead(id);
      return;
    }
    this.afterwards(async () => {
      if (await this.found(question, place)) return;
      const status = await this.finished(id, { filmed: false });
      if (status?.state !== 'ready' || !factsStand(status)) return;
      // nor one that Claude, where there is one to ask, has not said is nobody's trouble: "Do grown ups keep secrets with children?" was kept where Claude was away as it was asked (25 Dec 2026)
      const moment = this.reels.momentOf ? await this.reels.judgedOnce(id) : null;
      if (moment && !(moment.asked && isFine(makersMoment(moment, status)))) return;
      // asked again once it is recorded: somebody else's may have been kept meanwhile
      if (await this.found(question, place)) return;
      // nor one whose own words count from the day it was made ("137 years old"), whatever its question and its writer said
      const reel = await this.reels.reel(id);
      if (this.#passes(reel) || !(await this.allowed('typed', this.typedPerDay))) return;
      const spot = spotOf({ said: reach, question, reel, place });
      const kept = await this.keep(question, id, spot);
      if (!kept) return;
      this.log(`saved: a typed question's reel is kept for the next to ask it, ${spot.place === EVERYWHERE ? 'anywhere' : spot.whole ? 'in the whole UK' : 'in the same place'} (${status.scenes} scenes, ${status.seconds} seconds)`);
      this.unlead(id);   // given from where it is kept from now on (give())
      await this.addVideo(id, kept);
    }, "a typed question's reel could not be kept", () => this.unlead(id));
  }

  /** Resolves once every reel and reading there is to keep (later(), keepReading()) is kept, or not. */
  async settled() {
    while (this.keeping.size) await Promise.all(this.keeping);
    await this.noting;
  }

  /**
   * Takes away every kept reel that is faulty (faultOf()), and the counts of days gone by: how many reels went. One made by the
   * reel maker as it was is not, for that. Whether each still plays is looked at when it is asked for (sound()). Never throws.
   */
  async sweep() {
    try {
      const today = new Date(this.now()).toISOString().slice(0, 10);
      for (const key of await this.store.list(`${SAVED}/made`)) if (!key.endsWith(`/${today}.json`)) await this.store.remove(key);
      this.loading = null;   // all of them are read, whether they were before or not
      return await this.indexed();
    } catch (err) {
      this.log(`saved: the kept reels could not all be looked at: ${err.stack ?? err}`);
      return 0;
    }
  }

  /**
   * Puts the video of reel `id`, and its upright one, whichever it has, with the copy kept of it for `entry` (in `at`, the copy itself unless said), once it is made:
   * the copy is handed out from the moment it can be played, as in a rush a video nobody is waiting for is made long after.
   * In place of the one it has, where that is from before its scenes were drawn again (FILMED_WITH in reels.mjs).
   */
  async addVideo(id, entry, at = `${SAVED}/${entry.key}/${entry.at}`) {
    const raw = await this.reels.written(id), drawn = raw && this.reels.drawnMark(raw);
    for (const [kind, { file, mark }] of Object.entries(FILMS)) {
      if (!(await this.reels.filmed(id, kind))) continue;
      if ((await this.store.size(`${at}/${file}`)) !== null && (!drawn || String(await this.store.get(`${at}/${mark}`)) === drawn)) continue;
      const bytes = await this.reels.lendVideo(id, kind);
      if (!bytes) continue;
      if ((await this.entryAt(entry.key))?.at !== entry.at) return;   // another took its place meanwhile
      await this.store.put(`${at}/${file}`, bytes);
      if (drawn) await this.store.put(`${at}/${mark}`, drawn);   // after the video: one without it is only made again
    }
  }

  /** Reel `id` once it is recorded and, if `filmed`, its video is made, or has failed, or has gone: its status, or null. */
  async finished(id, { filmed = true } = {}) {
    for (const until = this.now() + this.patience; ;) {
      const status = await this.reels.status(id);
      if (!status || status.state === 'failed') return status;
      if (status.state === 'ready' && !(filmed && ['queued', 'making'].includes(status.video))) return status;
      if (this.now() >= until) return { ...status, state: 'late' };
      await this.wait(this.every);
    }
  }

  /**
   * Makes each thing to try that has no reel kept, or one made by the reel maker as it was
   * before, and keeps it: one at a time, each waiting its turn among the visitors' reels. Only
   * `npm run ready -- make` does, on a Claude Code login (scripts/ready.mjs): the service never
   * has a `make` (keptReady in server.mjs). `only` names the questions to make, of those;
   * `more()` is asked (and waited for) before each whether to make it, and `sound()` before keeping one whether
   * it was made whole (scripts/ready.mjs: whether any Claude call of it was refused). How many
   * were kept. One call at a time: a second while the first is at work is given the first's
   * answer. Never throws.
   */
  prebuild(options = {}) {
    this.making ??= this.build(options).catch((err) => {
      this.log(`saved: the things to try could not all be made ready: ${err.stack ?? err}`);
      return 0;
    }).finally(() => { this.making = null; });
    return this.making;
  }

  async build({ only = null, more = () => true, sound = () => true } = {}) {
    let made = 0;
    if (!this.make) return made;
    for (const { question } of await this.stale()) {
      if (only && !only.includes(question)) continue;
      if (!(await more())) break;
      if (!(await this.allowed())) {
        this.log(`saved: no more of the things to try are made today (${this.perDay} have been): the ones kept go on playing`);
        break;
      }
      const id = await this.make(question);
      try {
        const status = id ? await this.finished(id) : null;
        const whole = status?.state === 'ready' && sound();
        const entry = whole ? await this.keep(question, id, { example: true }) : null;
        if (entry) {
          made += 1;
          this.log(`saved: "${question}" is kept ready (${status.scenes} scenes, ${status.seconds} seconds)${entry.cards ? `, with a plain card for ${entry.cards.join(', ')}` : ''}`);
        } else {
          this.log(`saved: "${question}" could not be made ready: ${!id ? 'too much is waiting' : !status ? 'its reel has gone' : status.state === 'late' ? 'it took too long' : status.state === 'ready' && !factsStand(status) ? 'its facts could not be checked' : status.state === 'ready' ? 'part of its making was refused' : status.error ?? status.state}`);
        }
      } finally {
        if (id) await this.reels.remove(id);   // the kept copy is what is handed out: this one was only the making of it
      }
    }
    return made;
  }
}
