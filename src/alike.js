/**
 * Which of two equal figures in a line is meant. "10 units before breakfast, 10 units before tea", with tea's put right to 14, must change "Tea: 10 units" on the picture and never "Breakfast: 10 units":
 * the wrong one of two doses is worse than an old one, so where the picture does not say which it means, neither is changed (25 Dec 2026). src/line.js asks.
 */
import { dayHalf, isCounted, isDose, isMonth, isThe, keyOf, NAMED, oneOf, roleOf, surely } from './pieces.js';

/** Words too common to be looked for by themselves: "in" for "on" would change every "on" there is, and "it's" for "it isn't" whatever else it is. They go with what stands beside them. */
export const SMALL = new Set(("'s isn't aren't wasn't don't doesn't didn't can't won't cannot never " + 'a an and are as at be but by can do for from get go has have if in into is it its just no not of off on one or our out so than that ' +
  'the their them then there they this to too up was we when with you your').split(' '));
/** Common words that do tell one from the other: "with food" and "without", "you pay" and "we pay", "up 3%". */
const WHOSE = new Set(['with', 'up', 'off', 'we', 'you', 'they', 'our', 'your', 'their']);
/** What is done with any of them, and tells none from another. */
const DONE = new Set('take have give use need get put do go want swallow inject apply add have try keep please must should us me him her each every another same only about around also again then while whereas plus followed'.split(' ').map(oneOf));
/** What parts one figure and what is said of it from the next: the end of a sentence, a comma, or a word that begins another thing. */
const ENDED = /[.,;:!?)]/, ENDS = /[.;]/, COMMA = /[,)|!?\u00b7\u2022\n]|\s[-\u2013\u2014]\s/, ANOTHER = new Set(['and', 'but', 'or', 'then', 'plus', 'while', 'whereas', 'et', 'y', 'e', 'i', 'oraz', 'und', 'en', 'og', 'och', '\u0648', '\u0627\u0648\u0631']);
/** Words written short, whose full stop ends no sentence: "10 units a.m. with breakfast", and before any name, "Mr. Khan". */
const SHORT = /^(?:a\.?m|p\.?m|approx|m[lg]|mcg|k?g|tabs?|tabl|caps?|cp|tbl|tbsp|tsp|hrs?|mins?|wks?|max|incl|e\.?g|i\.?e)$/, TITLED = /^(?:mr|mrs|ms|dr|st|prof|rev|no)$/;
/** Whether piece `n` of `text` is parted from the one before it by one of `mark`. */
function partedAt(text, pieces, n, mark) {
  if (n < 1 || n >= pieces.length) return false;
  const [before, after] = [pieces[n - 1], pieces[n]], gap = text.slice(before.end, after.at);
  return mark.test(gap) && !(/^\.\s*$/.test(gap) && (TITLED.test(before.key) || (SHORT.test(before.key) && !/^\p{Lu}/u.test(after.text))));
}
/** What leads into how often, and what else begins a new part of what is said: "at bedtime" of "of Nurofen at bedtime". */
const EACH = new Set(['a', 'an', 'each', 'every', 'per']), BEGINS = new Set(['at', 'in', 'on', 'for', 'with', 'without', 'before', 'after', 'by', 'from', 'during', 'if', 'when', 'each', 'every', 'per']);
/** "if you wake up in bed wheezing" is one part, and so is "more if you pay late". */
const WHEN = new Set(['if', 'when']), MORE = new Set(['more', 'extra', 'less', 'off']);
/** What turns the rest round: shown where the line never says it, the picture is about something else. */
const TURNS = new Set(['under', 'over', 'before', 'after', 'without', 'not', 'no', 'never', 'until', 'except', 'above', 'below', 'less', 'between', 'up', 'get', 'to']);
const NEVER = ['no', 'not', 'never'];
/** Who somebody before is, said again: "Gran takes 2 pills at 8 and she takes 2 pills at noon" are Gran's both. */
const AGAIN = /^(?:he|she|him|her)$/;
const IS = new Set(['is', 'are', 'was', 'were', "'s", 'costs', 'cost', 'goes']);
/** A word as one of its kind, a day by its first three letters, as it is written short, and what is off a price as what is saved. */
const NTH = ['first', 'second', 'third'];
const nameOf = (word) => (/^(?:off|saving|discount)$/.test(word) ? 'save' : null) ?? /^(mon|tue|wed|thu|fri|sat|sun)(?:s|rs|day|sday|nesday|rsday|urday)?s?$/.exec(word)?.[1] ?? oneOf(word);
const has = (these, words) => words.some((word) => these.includes(word));

/** More equal figures than this in a line are not told apart: nobody says as many, and a page of them held the service. */
const ALIKE_MOST = 12;

/** Whether `a` and `b` may be the same figure to whoever reads a short one: 8am and 8pm are both "at 8", and "the 5th" and "5 June" both 5. */
export const alikeAs = (a, b) => {
  const of = ({ kind, hour, minute, amount }) => (kind === 'time' ? `${hour > 12 ? hour - 12 : hour}:${minute}` : kind === 'number' ? `${amount}:0` : null);
  return keyOf(a) === keyOf(b) || ((a.kind === 'time' || b.kind === 'time' || Boolean(a.nth) !== Boolean(b.nth)) && of(a) !== null && of(a) === of(b));
};

/**
 * What is said of each of `all`, places in `pieces` (of `text`) where the same `size` pieces stand: [{ name, before, after, follows, often, maybe, either }] as keys. `name` is what it is the number of, or the other end of
 * its span; `before` and `after` what is said of it on either side; `often` how often; `maybe` what else may be; and `either` what stands near it that may be another's: nothing is known by that.
 */
function saidOf(text, pieces, all, size) {
  const parted = (n, mark) => partedAt(text, pieces, n, mark), here = new Set(all.flatMap((at) => Array.from({ length: size }, (_, n) => at + n)));
  const word = (n) => pieces[n]?.kind === 'word', number = (n) => pieces[n]?.kind === 'number', close = (n) => !parted(n, /[.,;!?()]/);
  const counted = (n) => number(n) && word(n + 1) && close(n + 1) && isCounted(pieces[n + 1].key);
  const named = (n) => number(n) && word(n - 1) && close(n) && NAMED.has(nameOf(pieces[n - 1].key)) && !counted(n);
  const dayOf = (n) => (number(n) ? [n - 1, n + 1].find((at) => isMonth(pieces[at])) : undefined);
  const keys = (n) => {
    const { kind, key, sign = '', amount, num, hour, minute } = pieces[n];
    if (kind === 'word') return (SMALL.has(key) && !WHOSE.has(key)) || DONE.has(nameOf(key)) || named(n + 1) ? [] : [nameOf(key)];
    if (kind === 'time') { const half = dayHalf(pieces[n]) || (hour > 12 ? 'p' : ''), of12 = hour > 12 ? hour - 12 : hour; return [`at ${of12}`, `at ${of12}:${minute}`, ...(half ? [`at ${of12}:${minute}${half}`] : [])]; }
    if (dayOf(n) !== undefined) return [`${amount} ${nameOf(pieces[dayOf(n)].key)}`, nameOf(pieces[dayOf(n)].key)];
    if (named(n)) return [`${nameOf(pieces[n - 1].key)} ${amount}`];
    if (pieces[n].nth && NTH[amount - 1]) return [NTH[amount - 1]];
    if (counted(n)) return [`${amount} ${nameOf(pieces[n + 1].key)}`];
    return [`${sign}${amount ?? num}`, ...(kind === 'number' && word(n - 1) && /^(?:at|by|until|till|from|to)$/.test(pieces[n - 1].key) ? [`at ${amount}`] : [])];
  };
  const said = (from, to) => { const found = []; for (let n = from; n < to; n++) if (!here.has(n)) found.push(...keys(n)); return found; };
  const next = (from, to, is) => { for (let n = from; n <= to; n++) if (is(n)) return n; return -1; }, last = (from, to, is) => { for (let n = to; n >= from; n--) if (is(n)) return n; return -1; };
  const ofAll = [];
  const found = all.map((at) => {
    const end = at + size, unit = counted(end - 1) ? end + 1 : end, rate = EACH.has(pieces[unit]?.key) && word(unit + 1) && close(unit) && close(unit + 1) && !here.has(unit + 1) ? unit + 2 : unit;
    const across = (step) => { const by = step > 0 ? end : at - 1, far = step > 0 ? end + 1 : at - 2; return pieces[by]?.key === 'to' && pieces[far] && !word(far) ? `${step > 0 ? 'to ' : ''}${pieces[far].hour ?? pieces[far].amount ?? pieces[far].num}${step > 0 ? '' : ' to'}` : null; };
    const itself = named(at) ? [`no. of ${nameOf(pieces[at - 1].key)}`] : [];
    return { at, end, rate, name: [...itself, across(1), across(-1)].filter(Boolean), unit: unit > end ? [`of ${nameOf(pieces[end].key)}`] : [], before: [], after: [], often: said(unit, rate).map((one) => `a ${one}`), lead: null, then: null, either: ofAll };
  });
  for (let n = 1; n < found.length; n++) {
    const [one, two] = [found[n - 1], found[n]], from = Math.min(one.rate, two.at), to = two.at;
    const stops = (n) => n >= from && parted(n, ENDS), stop = next(Math.max(from, one.end), to, stops);
    if (stop >= 0) { one.then = [from, stop]; two.lead = [last(from, to, stops), to]; ofAll.push(...said(stop, two.lead[0])); continue; }
    const cuts = (at) => at > one.end - 1 && (parted(at, COMMA) || (at < to && ANOTHER.has(pieces[at].key) && !parted(at, COMMA))), first = next(from, to, cuts), end = last(from, to, cuts);
    if (first < 0) { ofAll.push(...said(from, to)); one.then = [from, from]; two.lead = [to, to]; one.unsure = said(from, to).length > 0; continue; }
    if (to - 1 >= from && ANOTHER.has(pieces[to - 1].key)) { one.then = [from, to]; two.lead = [to, to]; continue; }   // "Wednesday and Friday, and 5 mg": all of it is the first's
    if (first === end && end === to) { one.then = [from, to]; two.lead = [to, to]; continue; }   // "before breakfast, 10 units"
    one.then = [from, first];
    // "electric is £80" begins as "gas is £80" did, and "tea 10 units" where the first has nothing after it; "with another 10 units" does not
    const [was, now] = [pieces[one.at - 1], pieces[to - 1]], telling = (piece, at) => piece?.kind === 'word' && said(at, at + 1).length > 0;
    const alike = end < to && (parted(to, /:/) || !said(from, first).length || (was && now && (was.key === now.key || (IS.has(was.key) && IS.has(now.key)) || (telling(was, one.at - 1) && telling(now, to - 1)))));
    two.lead = alike ? [end, to] : [to, to];
    ofAll.push(...said(first, two.lead[0]));
  }
  for (const one of found.slice(1)) one.again = pieces.slice(one.lead[0], one.at).some((piece) => piece.kind === 'word' && AGAIN.test(piece.key)) || (one.lead[0] === one.at && pieces.slice(found[found.indexOf(one) - 1].then[1], one.at).some((piece) => piece.kind === 'word' && AGAIN.test(piece.key)));
  // the first of them: what leads into it is its own as far as the others have as much before them, or where nothing comes after it; else it is of them all, "Sam needs" in "Sam needs 5 ml at tea and 5 ml at bedtime"
  const [head] = found, tail = found.at(-1), begin = last(0, head.at, (n) => n === 0 || parted(n, ENDS)), span = pieces[head.end]?.key === 'to';
  const leads = found.slice(1).map((one) => one.before = said(...one.lead)), into = said(begin, IS.has(pieces[head.at - 1]?.key) && said(begin, head.at - 1).length ? head.at - 1 : head.at), colon = last(begin, head.at - 1, (n) => parted(n, /:/));
  if (all.length === 1) head.before = into;
  else {
    const most = leads.every((one) => one.length) ? Math.min(...leads.map((one) => one.length)) : !said(...head.then).length && !head.unsure && !span ? Infinity : 0;
    head.before = most === Infinity && colon > begin ? said(colon, head.at) : most ? into.slice(-most) : [];
    const rest = into.slice(0, into.length - head.before.length);
    ofAll.push(...rest);
    if (most) head.maybe = rest;
    if (found.some((one) => one.again)) ofAll.push(...head.before);
  }
  // and the last: "at bedtime" of "5 ml of Calpol and 5 ml of Nurofen at bedtime" may be said of both
  const close2 = next(Math.max(tail.rate, tail.end), pieces.length, (n) => n === pieces.length || (n > tail.end - 1 && parted(n, ENDS)));
  const parts = (from, to) => { const starts = [from]; for (let n = from + 1; n < to; n++) if (!here.has(n) && ((BEGINS.has(pieces[n].key) && !WHEN.has(pieces[starts.at(-1)].key)) || parted(n, COMMA) || ANOTHER.has(pieces[n].key)) && said(starts.at(-1), n).some((one) => !MORE.has(one))) starts.push(n); return starts.filter((n, at) => said(n, starts[at + 1] ?? to).length); };
  for (const one of found.slice(0, -1)) one.after = said(...one.then);
  if (all.length > 1 && pieces[head.rate]?.key === 'of' && found.slice(1).every((one) => BEGINS.has(pieces[one.rate]?.key))) ofAll.push(...said(head.rate, next(head.rate, Math.max(head.rate, head.then[1]), (n) => n >= head.then[1] || BEGINS.has(pieces[n].key))));
  const starts = parts(tail.rate, close2), most = all.length === 1 ? Infinity : Math.max(tail.before.length && found.slice(0, -1).every((one) => !one.after.length) ? 0 : 1, ...found.slice(0, -1).map((one) => parts(...one.then).length)), to = starts[most] ?? close2;
  tail.after = said(tail.rate, to);
  ofAll.push(...said(to, close2));
  return found.map(({ at, name, unit, before, after, often, maybe = [] }) => ({ name, before: /\+\s?$/.test(text.slice(0, pieces[at].at)) || pieces[at].text.startsWith('+') ? [...before, 'up', 'more'] : before, after: [...unit, ...after], follows: after.length > 0, often, maybe, either: ofAll }));
}

/** What tells the `size` pieces at `i` of `line` from the others that are the same, at `all`: { own, other }, what is said of them and of none of the others, and the other way about, and `name` and `names`, the same of what they are the numbers of. */
export function toldBy(text, line, i, all, size) {
  if (all.length > ALIKE_MOST) return { of: all.length };
  const said = saidOf(text, line, all, size), turn = all.indexOf(i), often = said.every((one) => one.often.length || one.follows), [{ either }] = said;
  const apart = (of) => { const [mine, theirs] = [new Set(of[turn]), new Set(of.flatMap((one, n) => (n === turn ? [] : one)))]; return [[...mine].filter((word) => !theirs.has(word) && !either.includes(word)), [...theirs].filter((word) => !mine.has(word))]; };
  const [mine, theirs] = apart(said.map((one) => [...one.name, ...one.before, ...one.after, ...(often ? one.often : [])])), [name, names] = apart(said.map((one) => one.name)), plain = mine.filter((word) => !BEGINS.has(word));
  // "before tea" beside "at breakfast" is known by the tea, and by "before" only where that is all there is: "before food", "after food"
  return { text, line, i, all, either, own: plain.length ? plain : mine, other: turn ? [...theirs, ...said[0].maybe] : theirs, name, names, turn, of: all.length, size, says: new Set(line.flatMap((piece) => (piece.kind === 'word' ? [nameOf(piece.key), ...(NTH.includes(piece.key) ? [`no. ${NTH.indexOf(piece.key) + 1}`] : [])] : [piece.hour ?? piece.amount ?? piece.num]))) };
}

/** What an hour is of, whichever word the line has: "Shuts 5", of "open from 9 to 5". */
const OPENS = /^(?:open(?:s|ing)?|shuts?|clos(?:e|es|ed|ing)|starts?|begins?|ends?|finish(?:es)?|until|till|from)$/;
const LIMIT = new Set(['max', 'maximum', 'most', 'limit', 'minimum', 'least']);
/** Whether the line of `by` says its own figure is the most or the least there may be: "never more than 8", "at least 6 hours", "leave 4 hours". */
const bounded = ({ line, i, size }) => [...line.slice(Math.max(0, i - 4), i), ...line.slice(i + size, i + size + 4)].some(({ key }) => LIMIT.has(key) || /^(?:more|less|fewer|up|leave|within|longer|exceed|limited)$/.test(key));
/** What parts the words of a picture: one thing said, and the next. */
const partsAt = (text, shown, n) => { const gap = text.slice(shown[n - 1].end, shown[n].at); return ENDS.test(gap) || COMMA.test(gap); };
/**
 * Whether what stands with the figure at `at` of `shown` (the pieces of `text`) is something the line of `by` (toldBy) never says: "over the 2 hour limit", "Evening dose", "Under 2 years" where the line has "from 2 years",
 * "Ruby's brother", "Max 4". It is about something else, for all that is known. `alike` are the figures there that may be the same one.
 */
export function strange(by, text, shown, at, alike = [at]) {
  let [from, to] = [at, at + by.size];
  while (from > 0 && !partsAt(text, shown, from)) from--;
  while (to < shown.length && !partsAt(text, shown, to)) to++;
  if (shown[from]?.key === 'and' || shown[from]?.key === 'or') from++;
  const inside = (n, place) => n >= place && n < place + by.size, { clock: hour, nouns, name } = roleOf(by.line, by.i), limited = bounded(by);
  // "Age 8" beside "your son is 8", and "Dose: 2"
  const old = !nouns.length && !name && /^(?:is|are|of|turns|turned|was|be)$/.test(by.line[by.i - 1]?.key);
  return shown.slice(from, to).some((one, n) => {
    const here = from + n;
    if (one.dash || (one.key === 'x' && shown[here + 1] && shown[here + 1].kind !== 'word') || (hour && OPENS.test(one.key)) || (limited && LIMIT.has(one.key)) || (old && one.kind === 'word' && nameOf(one.key) === 'age') || /^(?:dose|dosage|amount)$/.test(one.key) || alike.some((place) => inside(here, place))) return false;
    if (one.kind !== 'word') return !by.says.has(one.hour ?? one.amount ?? one.num) && !((one.nth || isMonth(shown[here + 1]) || isMonth(shown[here - 1])) && by.says.has(`no. ${one.amount}`)) && !by.line.some((_, place) => isThe(by.line, place, shown, here));
    if (NEVER.includes(one.key) && NEVER.some((word) => by.says.has(word))) return false;   // "no more than six" of "never more than six"
    return !by.says.has(nameOf(one.key)) && (TURNS.has(one.key) || !((SMALL.has(one.key) && !WHOSE.has(one.key)) || DONE.has(nameOf(one.key)) || (MORE.has(one.key) && inside(here - 1, at)) || (inside(here - 1, at) && isCounted(one.key))));
  });
}

/** Whether the figure at `at` is the most or the least of something there, where the line says no such thing: "6 hours at most". It is never touched. */
export function limit(by, text, shown, at) {
  let [from, to] = [at, at + by.size];
  while (from > 0 && !partsAt(text, shown, from)) from--;
  while (to < shown.length && !partsAt(text, shown, to)) to++;
  return !bounded(by) && shown.slice(from, to).some(({ key }) => LIMIT.has(key));
}

/**
 * Which of `found`, places in `shown` (the pieces of `text`) where what `by` (toldBy) is of stands, are it and not another like it: { it, doubt }, `doubt` those of which nothing there says either. `alike` are all that have the same figure.
 */
export function meant(by, text, shown, found, alike = found) {
  if (!found.length || by.of > ALIKE_MOST || alike.length > ALIKE_MOST) return { it: [], doubt: [] };
  const inside = (n, at) => n >= at && n < at + by.size, odd = (at) => strange(by, text, shown, at, alike);
  const said = saidOf(text, shown, alike, by.size), all = said.map(({ name, before, after, often }) => [...name, ...before, ...after, ...often]);
  // "£70 or £70", and "Bus 4 at 4", have them as the line does, one after the other, where nothing there says otherwise
  const inTurn = alike.length === by.of && !has(all[by.turn], by.other) && all.every((one, n) => n === by.turn || !has(one, by.own)) && !alike.some(odd);
  // "Another 20 minutes" and "£90 each" are the line's own words, and stand in it beside one of them only
  const same = (a, b) => a && b && a.kind === b.kind && (a.kind === 'word' ? nameOf(a.key) === nameOf(b.key) : keyOf(a) === keyOf(b));
  // the whole line stands on the picture as it is said
  const whole = (at) => by.all.find((place) => by.line.every((piece, n) => inside(n, place) || same(piece, shown[at - place + n])));
  const quoted = (at) => {
    const cut = (n) => /[.,;:!?|\n]|\s[-\u2013\u2014]\s/.test(text.slice(shown[n - 1].end, shown[n].at));
    let [from, to] = [at, at + by.size];
    while (from > 0 && !cut(from)) from--;
    while (to < shown.length && !cut(to)) to++;
    // "By 8:20", of "at 8:20 in court 2, and be there by 8:20"
    if (to <= at + by.size && from === at - 1 && /^(?:by|until|till|from|after|before)$/.test(shown[from].key) && at === 1) { const led = by.all.filter((place) => by.line[place - 1]?.key === shown[from].key); return led.length === 1 ? led : []; }
    if (to <= at + by.size || shown.slice(0, at).some((one, n) => one.kind === 'word' && !(SMALL.has(one.key) || DONE.has(nameOf(one.key))) && (by.either.includes(nameOf(one.key)) || (n < from && !by.own.includes(nameOf(one.key)))))) return [];
    const onlyBefore = to <= at + by.size + (isCounted(shown[at + by.size]?.key ?? '') ? 1 : 0) && from < at;
    const places = by.all.filter((place) => { for (let n = from; n < to; n++) { const here = place + n - at; if ((!inside(n, at) && !same(shown[n], by.line[here])) || (n > from && by.line[here - 1] && ENDED.test(by.text.slice(by.line[here - 1].end, by.line[here].at)))) return false; } return true; });
    return onlyBefore && places[0] === by.all[0] ? [] : places;   // "Take 10 units" may lead into them all
  };
  // 8pm is no 8am, "at 8" no 8 tablets and no room 8, and "7 weeks" no 7 days, whatever else is said
  const clock = (pieces, n) => pieces[n].kind === 'time' || (/^(?:at|by|until|till)$/.test(pieces[n - 1]?.key) && !isCounted(pieces[n + 1]?.key ?? ''));
  const thing = (pieces, n, words) => (pieces[n].kind === 'number' && pieces[n + 1]?.kind === 'word' && !SMALL.has(pieces[n + 1].key) && !/^(?:tonight|today|tomorrow|this|every|each)$/.test(pieces[n + 1].key) && /^\s?$/.test(words.slice(pieces[n].end, pieces[n + 1].at)) ? nameOf(pieces[n + 1].key) : null);
  const differ = (place, at) => {
    const [there, here] = by.size === 1 ? [roleOf(by.line, place), roleOf(shown, at)] : [];
    if (there?.name && !['age', 'under', 'over'].includes(there.name) && !here.name && (here.counts || here.clock)) return true;   // Ward 6 is no 6 hours
    if (there?.address && !here.address && (here.counts || here.clock)) return true;   // nor 12 Church Road 12 o'clock
    // nor two blood tests two weeks
    if (there?.nouns.length && isCounted(shown[at + 1]?.key ?? '') && !there.nouns.some((noun) => here.nouns.includes(noun)) && by.line.slice(place + 1, place + 1 + there.nouns.length).some(({ key }) => /[^su]s$/.test(key))) return true;
    const [a, b] = [by.line[place], shown[at]], [one, two] = [thing(by.line, place, by.text), thing(shown, at, text)];
    return Boolean((dayHalf(a) && dayHalf(b) && dayHalf(a) !== dayHalf(b)) || (one && two && one !== two && isCounted(by.line[place + 1].key) && isCounted(shown[at + 1].key)) || (clock(shown, at) && (one || (a.kind === 'number' && (NAMED.has(nameOf(by.line[place - 1]?.key ?? '')) || isMonth(by.line[place + 1]) || isMonth(by.line[place - 1]))))) || ((clock(by.line, place) || a.nth) && two && isCounted(shown[at + 1].key)));
  };
  const it = [], doubt = [];
  for (const at of found) {
    const n = alike.indexOf(at), quote = quoted(at), only = by.size > 1 ? [] : by.all.filter((place) => !differ(place, at)), sure = by.size === 1 && (isDose(shown, at) ? surely(by.line, by.i, shown, at) : by.all.filter((place) => surely(by.line, place, shown, at)).join() === String(by.i)), stands = whole(at);
    if (stands !== undefined ? stands === by.i : quote.length === 1 ? quote[0] === by.i && !has(all[n], by.other) : only.length === 1 ? only[0] === by.i
      : (inTurn && n === by.turn) || (!has(said[n].name, by.names) && (has(said[n].name, by.name) || (has(has(all[n].filter((word) => !MORE.has(word)), by.either) ? all[n].filter((word) => !word.startsWith('of ')) : all[n], by.own) && !has(all[n], by.other) && !odd(at))))) it.push(at);
    else if (stands === undefined && quote.length !== 1 && only.length !== 1 && !inTurn && !has(said[n].name, by.names) && !has(all[n], by.other) && (sure || !odd(at))) doubt.push(at);
  }
  return { it, doubt };
}
