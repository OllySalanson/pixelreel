// One line of a reel changed by whoever made it. What a scene shows says what its narrator says, in fewer words: change
// "Monday" to "Tuesday" in what is said, and the caption, the scene's title and the words on its picture that said Monday
// say Tuesday too. The reel's page does it as the words are typed (site/js/line.js), so the picture is right before
// anything is asked, and the service does it again, the same way, when they are sent (service/line.mjs). Pure: no page,
// no files, no model.
import { alikeAs, limit, meant, SMALL, strange, toldBy } from './alike.js';
import { another, asOne, countsSomething, endsOf, isThe, keyOf, oneOf, piecesOf, roleOf, shortAs, slashedAs, surely, twoOf, writtenAs } from './pieces.js';
import { countSays } from './stage.js';

/** The fields of a picture whose words are seen on it (src/pictures.js, src/stage.js): the rest name things, spots and moves. */
const SEEN = ['label', 'text', 'sub', 'heading', 'title', 'items', 'lines', 'columns', 'labels'];

/**
 * The number written as `words` (12,570 or 12.570, 14.50, 6.875), where it stood for `was`, shown as `shown`, with `after` behind it. One mark with three
 * figures after it marks thousands, but where the number it stands for had a part of one after the same mark, a point has a % behind it, or
 * nothing but 0 stands before it: 6.125% put right to 6.875% was drawn as 6,875% (24 Dec 2026).
 */
function numberIn(words, { was, shown, after = '' }) {
  const point = Number.isInteger(was) ? null : /[.,](?=\d+\D*$)/.exec(shown)?.[0], [, one, mark, three] = /^(\d{1,3})([.,])(\d{3})$/.exec(words) ?? [];
  if (mark && (mark === point || Number(one) === 0 || (mark === '.' && /^\s*%/.test(after)))) return Number(`${one}.${three}`);
  const [, whole, part = '0'] = /^(\d{1,3}(?:[.,'\u2019\u00a0\u202f ]\d{3})+(?!\d)|\d+)(?:[.,](\d+))?/.exec(words);
  return Number(`${whole.replace(/\D/g, '')}.${part}`);
}

/**
 * A move that counts up to a number (`to`), with what it shows ("£70") as `change` gives it back: the number is no words of the picture's, so
 * a line put right to £90 was heard over a picture that went on counting to £70 (24 Dec 2026). Null where no number is left to count to.
 */
function recounted(move, change) {
  const shows = countSays(move), now = change(shows);
  if (now === shows) return move;
  const [, before, number, after] = /^(\D*)(\d(?:[\d.,'\u2019\u00a0\u202f ]*\d)?)(\D.*)?$/su.exec(now ?? '') ?? [];
  if (number === undefined) return null;
  const counts = { ...move, before, to: numberIn(number, { was: move.to, shown: shows, after }), after: after ?? '' };
  for (const key of ['before', 'after']) if (!counts[key]) delete counts[key];
  return counts;
}

/** Picture `at` with each of its words that are seen as `change(words)` gives them back; one given back as null goes, where it may (a thing's label), and else is as `change(words, true)` has it: a table has no holes. */
export function reworded(at, change, seen = false) {
  if (typeof at === 'string') return seen ? change(at) ?? change(at, true) ?? at : at;
  if (Array.isArray(at)) return at.map((each) => reworded(each, change, seen)).filter((each, i) => each !== null || at[i] === null);
  if (!at || typeof at !== 'object') return at;
  if (at.do === 'count' && typeof at.to === 'number') return recounted(at, change);
  const out = {};
  for (const [key, value] of Object.entries(at)) {
    const cells = key === 'rows' && at.type === 'table';
    if (key === 'label' && typeof value === 'string' && at.id && change(value) === null) continue;
    // whoever sends a chat's message is named over it; a move's `from` is a thing's own name, for the player alone
    const sender = key === 'from' && typeof at.text === 'string' && !at.do;
    out[key] = reworded(value, change, SEEN.includes(key) || cells || sender);
    if (key === 'moves' && value.length && !out[key].length) out[key] = value;   // a picture where nothing happens will not play
  }
  return out;
}

/** The words seen on `picture`, each once. */
export function shownOn(picture) {
  const words = new Set();
  reworded(picture, (each) => { words.add(each); return each; });
  return [...words];
}

/**
 * Picture `at` with the words that each of its moves waits for as line `now` has them, where line `was` had others: a move that waits for a word no
 * longer said came at a moment of its own, out of step with the voice.
 */
export function recued(at, was, now) {
  const swaps = Array.isArray(at?.moves) ? swapsIn(was, now) : [];
  return swaps.length ? { ...at, moves: at.moves.map((move) => (typeof move.cue === 'string' ? { ...move, cue: swapped(move.cue, swaps) } : move)) } : at;
}

/** A line as it is kept: one space between words, and a plain dash for a long one. */
export const tidyLine = (words) => String(words ?? '').replace(/\s*[\u2013\u2014]\s*/g, ' - ').replace(/\s+/g, ' ').trim();

/** A word without what stands round it: `"Monday,` is `Monday`. */
const bare = (word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu, '');

/** Two lines with more pieces than this, the one's times the other's, are gone through no further: 70 words put right have 5,000. */
const PIECES_MOST = 250_000;
/** The most places a line is changed in for what its scene shows to be looked through: more is a line written anew. */
const CHANGES_MOST = 20;
/** What a half or a quarter is of, and no day of the month: "1/2 tablet", "1/4 off". */
const MEASURED = /^(?:cups?|tsps?|tbsps?|teaspoons?|tablespoons?|spoons?|tablets?|pills?|pints?|an?|of|full|off|price|lbs?|kg|miles?|hours?|hrs?)$/;
/** The most words of a swap that is looked for in what the scene shows: a longer one is a sentence written anew, not a word put right. */
const SWAP_MOST = 6;
/** As many pieces beside one that stands twice in the line are looked at to tell which it is: "9 to 5" of "9 to 5, or 9 to 1". */
const BESIDE_MOST = 3;
/** Two changes with no more words than this between them are one: "under the stairs" became "in the cellar", not "under" "in" and "stairs" "cellar". */
const JOINED_BY = 2;
const telling = (pieces) => pieces.some((piece) => piece.kind !== 'word' || !SMALL.has(piece.key));

/** The words of `pieces`, as `text` has them, with one space or nothing between two. */
const inWords = (text, pieces) => pieces.map((piece, i) => `${i && /\s/.test(text.slice(pieces[i - 1].end, piece.at)) ? ' ' : i ? text.slice(pieces[i - 1].end, piece.at) : ''}${piece.text}`).join('');

/** Whether piece `n` of `pieces` is one word with the one before it: "part-time", "it's". Half of one means something else by itself: "part-time" put right to "full-time" made "Part of the team" full of it. */
const joined = (text, pieces, n, by = /^-?$/) => n > 0 && n < pieces.length && [pieces[n - 1], pieces[n]].every(({ kind }) => kind === 'word') && by.test(text.slice(pieces[n - 1].end, pieces[n].at));
/** What "'s" is short for "is" after: "What's in the bag" is nothing of What's. */
const IS_SHORT = new Set('it he she that there here what who where how when let everyone everything'.split(' '));

/**
 * What was changed between two lines, as the words that went and the words that came in their place: [{ from, to, parts }],
 * in turn, each with its pieces (`went`, `came`: piecesOf in pieces.js). `parts` are its single changes, where it is several close together. Words only put in or only taken out are no
 * swap, as nothing the scene shows can be told to say them; nor is any in a line more than half of which is new.
 */
export function swapsIn(was, now) {
  const before = tidyLine(was), after = tidyLine(now), a = piecesOf(before), b = piecesOf(after), keys = a.map(keyOf), news = b.map(keyOf);
  if (a.length * b.length > PIECES_MOST) return [];
  // the longest run of pieces the two share, in order: what lies between them is what changed
  const most = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) most[i][j] = keys[i] === news[j] ? most[i + 1][j + 1] + 1 : Math.max(most[i + 1][j], most[i][j + 1]);
  const figures = (pieces, others) => pieces.filter((piece) => piece.kind !== 'word' && !others.includes(keyOf(piece))).map(({ kind }) => kind), given = figures(b, keys);
  const put = figures(a, news).filter((kind) => given.includes(kind) && given.splice(given.indexOf(kind), 1)).length;   // a figure for another is no new word: "Sam pays 50 pounds", "Ann pays 60 pounds"
  if (most[0][0] * 2 < a.length - put) return [];
  const changes = [];   // [from a, to a, from b, to b], as places in the two
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && keys[i] === news[j]) { i++; j++; continue; }
    const at = changes.at(-1), here = at && at[1] === i && at[3] === j ? at : [i, i, j, j];
    if (here !== at) changes.push(here);
    if (j >= b.length || (i < a.length && most[i + 1][j] >= most[i][j + 1])) i++;
    else j++;
    here[1] = i;
    here[3] = j;
  }
  if (changes.length > CHANGES_MOST) return [];
  // each is of whole words, but for whose a thing is: "Anna's" for "Ben's" is Anna for Ben
  const whose = ([i, k, j, l]) => k > i && l > j && keys[k] === "'s" && news[l] === "'s" && !IS_SHORT.has(keys[k - 1]);
  for (const one of changes) {
    const by = one[0] === one[1] || one[2] === one[3] ? /^[-/]?$/ : undefined;   // "Monday" put right to "Monday/Tuesday"
    while (one[0] && one[2] && (joined(before, a, one[0], by) || joined(after, b, one[2], by))) { one[0]--; one[2]--; }
    while (one[1] < a.length && one[3] < b.length && !whose(one) && (joined(before, a, one[1], by) || joined(after, b, one[3], by))) { one[1]++; one[3]++; }
  }
  for (let n = changes.length - 1; n > 0; n--) {
    const [last, one] = [changes[n - 1], changes[n]];
    if (one[0] < last[1]) { last[1] = Math.max(last[1], one[1]); last[3] = Math.max(last[3], one[3]); changes.splice(n, 1); }
  }
  /** Where the pieces from `i` to `k` stand in the line that was. */
  const standing = (i, k) => keys.map((_, at) => at).filter((at) => at + k - i <= a.length && (k - i === 1 ? alikeAs(a[at], a[i]) : keys.slice(at, at + k - i).every((key, n) => key === keys[i + n])));
  const same = (j, l, g, h) => news.slice(j, l).join(' ') === news.slice(g, h).join(' ');
  const swap = ([i, k, j, l]) => {
    // "2 tablets, 2 times a day" put right to "3 times" said 3 tablets on the picture: what stands twice goes with what stands beside it, "2 times"
    // but not where each is put right alike, "Tom" and "Tom's mum" to Ben; and "in" for "on" goes with what is in it
    const alike = standing(i, k).every((at) => changes.some(([f, t, g, h]) => f === at && t === at + k - i && same(j, l, g, h)));
    const known = (lo, hi) => (alike || standing(lo, hi).length < 2) && telling(a.slice(lo, hi)), grown = (onward) => {
      let lo = i, hi = k;
      while (k > i && !known(lo, hi) && hi - lo - (k - i) < BESIDE_MOST) {
        if ((onward || !lo) && hi < a.length && keys[hi] === news[l + hi - k]) hi++;
        else if (lo && keys[lo - 1] === news[j - (i - lo) - 1]) lo--;
        else break;
      }
      return [lo, hi];
    };
    // what stands twice is known by what is said of it, and of none of the others (alike.js)
    const [lo, hi] = grown(true), twice = !known(i, k) && telling(a.slice(i, k));
    const went = a.slice(i, k), figure = went.some(({ kind }) => kind !== 'word');
    return { from: inWords(before, went), to: inWords(after, b.slice(j, l)), went, came: b.slice(j, l).map((piece, n) => (went.length === l - j && went[n].kind === 'number' ? asOne(piece) : piece)), line: a, now: b, lo, hi, i, k, j, before, after,
      windows: twice || !known(lo, hi) ? [] : [[lo, hi]], ...(twice ? { by: toldBy(before, a, i, standing(i, k), k - i) } : figure ? { alone: toldBy(before, a, i, [i], k - i) } : {}) };
  };
  const groups = [];
  for (const change of changes) {
    const last = groups.at(-1)?.at(-1);
    if (last && change[0] - last[1] <= JOINED_BY) groups.at(-1).push(change);
    else groups.push([change]);
  }
  const good = ({ went, came, line, lo, hi }) => went.length && came.length && telling(line.slice(lo, hi)) && went.length <= SWAP_MOST && came.length <= SWAP_MOST;
  const numbered = (group) => group.some(([i, k]) => a.slice(i, k).some(({ kind }) => kind === 'number'));   // "tablets" become "tablet" goes with its number, or not at all
  return groups.flatMap((group) => {
    const numbers = group.flatMap(([i, k, j, l]) => (k - i === 2 && l - j === 2 && a[i].kind === 'number' && a[i + 1].kind === 'word' && b[j + 1].kind === 'word' && oneOf(a[i + 1].key) === oneOf(b[j + 1].key) ? [[i, i + 1, j, j + 1]] : []));
    const whole = swap([group[0][0], group.at(-1)[1], group[0][2], group.at(-1)[3]]), parts = [...(group.length > 1 ? group : []), ...numbers].map(swap).filter((one) => good(one) && !(numbered(group) && one.went.length === 1 && one.came.length === 1 && one.went[0].kind === 'word' && one.came[0].kind === 'word' && oneOf(one.went[0].key) === oneOf(one.came[0].key)));
    return good(whole) ? [{ ...whole, ...(parts.length ? { parts } : {}) }] : parts;
  });
}

/** `to` in the letters `found` was written in: MONDAY gives TUESDAY; and with a capital where `found` `opens` a sentence, never for being a name itself (Dave, become "anyone in green"). */
function lettersOf(found, to, opens, loud) {
  if (((loud && /\p{L}/u.test(found)) || /\p{L}{2}|\d\p{Lu}$/u.test(found)) && found === found.toUpperCase() && to !== to.toUpperCase()) return to.toUpperCase();
  return opens && /^\p{Lu}/u.test(found) ? to.charAt(0).toUpperCase() + to.slice(1) : to;
}

/** What comes in the place of `found`, the pieces of `text` that a swap's words are: its new words, each figure of them written as the one it takes the place of is ("£60" as "60 pounds"). */
function inPlace(text, found, { went, came, before, after }) {
  const gap = (said, pieces, n) => said.slice(pieces[n - 1].end, pieces[n].at);
  const figures = (pieces) => pieces.filter((piece) => piece.kind !== 'word'), [olds, news, theirs] = [figures(went), figures(came), figures(found)];
  const written = new Map(olds.length === news.length ? news.map((piece, n) => [piece, writtenAs(theirs[n], piece, olds[n])]) : []);
  if (went.length === came.length && came.every((piece, n) => (piece.kind === 'word') === (went[n].kind === 'word')))
    return came.map((piece, n) => `${!n ? '' : gap(before, went, n) === gap(after, came, n) ? gap(text, found, n) : gap(after, came, n)}${written.get(piece) ?? (piece.key === went[n].key ? found[n].text : shortAs(found[n], piece, went[n]))}`).join('');
  return inWords(after, came.map((piece) => ({ ...piece, text: written.get(piece) ?? piece.text })));
}

/**
 * `text` with each of `swaps` (swapsIn) made in it, where its words stand there whole, and each figure as what it is (isThe in pieces.js; `strictly`, a number only of the same thing; where the words must stay, `stays`, beside what the line never says too); and, where they do
 * not, each of their parts that does. All of them are made at once: one after another, Monday and Tuesday put right to Tuesday and Wednesday were both Wednesday.
 */
export function swapped(text, swaps, { strictly = false, stays = false } = {}) { return follow(text, swaps, strictly, stays).words; }

/** Whether `text` has a figure that one of `swaps` put right in one place of the line and not in another, and does not say which it is: "10 units", of "10 units before breakfast and 10 units before tea". */
export const inDoubt = (text, swaps) => follow(text, swaps).doubt;

/** How much a figure is, whatever it is of: 94 and 94%, 9 and 9am. */
const much = (piece) => (piece.kind === 'word' || (piece.kind === 'time' && piece.minute) ? undefined : piece.kind === 'time' ? piece.hour : piece.amount);
/** Whether a figure is shown that the line had, in one place or not any longer, and nothing says that it is of something else: "2 tablets at bedtime", of "take 2 before bed" where it is 1 now. */
const undone = (swaps, shown, places) => swaps.some(({ went, line, i, now }) => went.some((piece, n) => much(piece) !== undefined
  && shown.some((there, at) => much(there) === much(piece) && (!now.some((one) => much(one) === much(piece)) || (there.kind === 'percent' && piece.kind === 'number' && line.filter((one) => much(one) === much(piece)).length === 1)) && !another(line, i + n, shown, at) && !places.some((one) => there.at < one.end && there.end > one.at))));
/** How often piece `n` of `pieces` says: 2, for "twice" and for "2 times". */
const often = (pieces, n) => ({ once: 1, twice: 2 })[pieces[n].key] ?? (pieces[n].kind === 'number' && /^(?:times?|x)$/.test(pieces[n + 1]?.key) ? pieces[n].amount : undefined);
/** Whether how often it was is shown, in the other way of saying it: "2 times a day", of "twice a day" where it is three times now. */
const oftenAsWas = (swaps, shown, places) => swaps.some(({ went, line, i, now }) => went.some((_, n) => often(line, i + n) !== undefined && !now.some((__, at) => often(now, at) === often(line, i + n))
  && shown.some((there, at) => often(shown, at) === often(line, i + n) && !places.some((one) => there.at < one.end && there.end > one.at))));
/** Whether figures of `words` were put right at `places` and another there still says what the line no longer does: "Breakfast 8, tea 10, total 20", the total being 18 now. */
const stale = (swaps, words, shown, places) => swaps.some(({ went, line, i, now }) => went.some((piece, n) => piece.kind === 'number' && !now.some((one) => one.kind === piece.kind && one.amount === piece.amount)
  && shown.some((there, at) => there.kind === 'number' && !places.some((one) => there.at < one.end && there.end > one.at) && isThe(line, i + n, shown, at))));

/** What a figure on a picture counts where the line has another word for it, one of it and more. */
const MORE_OF = new Map([['person', 'people'], ['child', 'children'], ['patch', 'patches'], ['glass', 'glasses'], ...['tablet', 'capsule', 'pill', 'puff', 'drop', 'unit', 'dose', 'sachet', 'spray', 'injection', 'teaspoon', 'spoonful', 'scoop', 'cup', 'slice', 'minute', 'hour', 'day', 'week', 'month', 'year', 'time', 'ticket', 'bottle'].map((one) => [one, `${one}s`])]);
const ONE_OF = new Map([...MORE_OF].map(([one, more]) => [more, one]));

function follow(text, swaps, strictly = false, stays = false) {
  const words = String(text ?? ''), places = [], shown = swaps.length ? piecesOf(words) : [];
  let doubt = false;
  const loud = /\p{L}{2}/u.test(words) && words === words.toUpperCase();
  const put = (from, last, to, figure = shown[from].kind !== 'word') => {
    const begins = shown[from].at, { end } = shown[last - 1];
    if (places.some((one) => begins < one.end && end > one.at)) return;
    const written = lettersOf(words.slice(begins, end), figure && /^\p{Ll}/u.test(words[begins]) ? to.charAt(0).toLowerCase() + to.slice(1) : to, /(?:^|[.!?:]\s+)$/u.test(words.slice(0, begins)), loud), whose = /s$/i.test(words.slice(begins, end)) && !/s$/i.test(written) && /^['\u2019] \p{L}/u.test(words.slice(end, end + 3)) && !/['\u2018]/.test(words[begins - 1] ?? '');
    const counted = figure && last - from === 1 && shown[last]?.kind === 'word' && shown[last].at - end === 1 && (/^(?:1|one)$/i.test(written) ? ONE_OF : /^(?:1|one)$/i.test(words.slice(begins, end)) ? MORE_OF : null)?.get(shown[last].text);
    if (counted) { places.push({ at: begins, end: shown[last].end, to: `${written}${words[end]}${counted}` }); return; }   // "2 tablets" of "take 2 paracetamol" is 1 tablet
    places.push({ at: begins, end: whose ? end + 1 : end, to: whose ? `${written}${words[end]}s` : written });   // "James' book" is "Peter's book"
  };
  const find = (swap) => {
    const { line, now, i, k, j, went, came, before, by, alone } = swap;
    let any = false;
    const next = (at, n, lo) => { const gap = words.slice(shown[at + n - 1].end, shown[at + n].at); return /^[\s-]*$/.test(gap) || gap === before.slice(line[lo + n - 1].end, line[lo + n].at); };
    // a figure is put right only where the line points at it: it is of the same thing there, "2 tablets", or nothing stands with it that the line never says. One said in words is never a bare figure: "two tablets" put right to three made "Step 2" Step 3
    const points = (at) => went.every((piece, n) => {
      const there = shown[at + n];
      if (piece.kind === 'word' || !there) return true;
      if (piece.kind === 'number' && limit(alone ?? by, words, shown, at)) { doubt ||= surely(line, i + n, shown, at + n); return false; }
      if ((piece.kind === there.kind && piece.kind !== 'number') || surely(line, i + n, shown, at + n)) return true;
      // nor is one that stands once in the line and is said by nobody by chance: 3.45, 2,900
      const role = roleOf(shown, at + n), known = alone && (piece.amount >= 100 || !Number.isInteger(piece.amount)) && !role.name && !role.counts;
      if (!alone || known || stays || !strange(alone, words, shown, at)) return Boolean(piece.said) === Boolean(there.said);
      doubt ||= !another(line, i + n, shown, at + n);
      return false;
    });
    for (const [lo, hi] of swap.windows) {
      for (let at = 0; at + hi - lo <= shown.length; at++) {
        let n = 0;
        while (n < hi - lo && isThe(line, lo + n, shown, at + n, { strictly }) && (!n || next(at, n, lo))) n++;
        if (n < hi - lo || (went.length === 1 && went[0].kind === 'number' && came[0].kind === 'time' && countsSomething(shown, at + i - lo)) || !points(at + i - lo)) continue;   // "it is 10" become half past nine is no 10 people
        any = true;
        const [from, last] = [at + i - lo, at + k - lo];
        put(from, last, inPlace(words, shown.slice(from, last), swap), came[0].kind !== 'word');
      }
    }
    /** Of `found`, places that say what went, those that are it: all, or, of two alike, the one that is meant. */
    const those = (found, alike) => { if (!by) return found; const { it, doubt: open } = meant(by, words, shown, found, alike); doubt ||= open.length > 0 && went.some(({ kind }) => kind !== 'word'); return it; };
    // two numbers with a slash between them: 24/12 for "24 December", 1/4 for "1 in 4"
    const [was, is] = [twoOf(line, i), twoOf(now, j)];
    // 1/2 tablet, a score of 7/10 and 24/7 are no days of the month, though the line has 1 February, 7 October and 24 July
    const other = was && (line.some((_, n) => { const one = twoOf(line, n); return one && one.day !== was.day && one.of.join() === was.of.join(); }) || (was.day && /\b(?:half|quarter|third)/i.test(before)));
    const dated = (at) => !was.day || (shown[at].num !== '24/7' && !(shown[at + 1]?.kind === 'word' && shown[at + 1].at - shown[at].end <= 1 && MEASURED.test(shown[at + 1].key)));
    if (was && is && was.day === is.day && !other) for (const at of those(shown.map((_, n) => n).filter((n) => shown[n].num !== went[0].num && slashedAs(shown[n], was, is) && dated(n)))) { any = true; put(at, at + 1, slashedAs(shown[at], was, is)); }
    // the end of a number to ring by itself: 960124 of 01632 960124
    if (went.length === 1 && came.length === 1 && [went[0], came[0]].every(({ kind }) => kind === 'digits') && went[0].num.length === came[0].num.length) {
      const ends = endsOf(shown, went[0].num);
      for (const at of those(ends.map(([from]) => from))) {
        const [from, last] = ends.find(([one]) => one === at), found = words.slice(shown[from].at, shown[last].end), all = came[0].num.slice(-found.replace(/\D/g, '').length);
        let n = 0;
        any = true;
        if (found.replace(/\D/g, '') !== all) put(from, last + 1, found.replace(/\d/g, () => all[n++]));
      }
    }
    if (by) {
      const places = shown.map((_, at) => at), figure = Math.max(0, went.findIndex(({ kind }) => kind !== 'word'));
      const found = places.filter((at) => went.every((_, n) => shown[at + n] && isThe(line, i + n, shown, at + n, { strictly }) && (!n || next(at, n, i)))
        && !(went.length === 1 && went[0].kind === 'number' && came[0].kind === 'time' && countsSomething(shown, at)));
      const alike = went.length > 1 ? found : places.filter((at) => found.includes(at) || alikeAs(shown[at], went[figure]));
      for (const at of those(found, alike).filter(points)) { any = true; put(at, at + went.length, inPlace(words, shown.slice(at, at + went.length), swap), came[0].kind !== 'word'); }
    }
    // and where all of it stands once, each of its figures wherever else it does
    swap.parts?.forEach((part) => { if (!any || part.went.some(({ kind }) => kind !== 'word')) find(part); });
  };
  // a blood pressure is written with a slash: 150/90, for "the top number was 150 and the bottom number was 90"
  const became = new Map(swaps.flatMap((swap) => [swap, ...(swap.parts ?? [])]).flatMap(({ went, came, i }) => (went.length === came.length ? went.map((_, n) => [i + n, came[n]]) : [])));
  const said = (num, from = 0) => swaps[0]?.line.findIndex((one, n) => n >= from && one.kind === 'number' && one.num === num) ?? -1;
  shown.forEach((piece, at) => {
    const [, top, low] = piece.kind === 'raw' ? /^(\d{2,3})\/(\d{2,3})$/.exec(piece.num) ?? [] : [];
    if (!top || Number(low) < 30 || Number(top) <= Number(low)) return;
    const places = [said(top), said(low, said(top) + 1)], is = places.map((n, turn) => became.get(n)?.num ?? [top, low][turn]);
    if (places.includes(-1)) doubt ||= places.some((n) => became.has(n)); else if (is.join('/') !== piece.num) put(at, at + 1, is.join('/'));
  });
  swaps.forEach(find);
  let done = 0, now = '';
  for (const { at, end, to } of places.sort((a, b) => a.at - b.at)) { now += words.slice(done, at) + to; done = end; }
  doubt ||= (places.length > 0 && stale(swaps, words, shown, places)) || undone(swaps, shown, places) || oftenAsWas(swaps, shown, places);
  return { words: now + words.slice(done), doubt };
}

/**
 * Whether `text`, shown while a line is heard, says what the line said before (`was`) and not what it says `now`: half or more of the words it
 * had from it are gone. A line written anew has no words to swap, and its voice said "Come in at the side door" over "Here is your first morning";
 * and there any one of them gone is enough, as nothing put the others right: "Use the back door, at seven" was heard over "Use the side door, at seven."
 */
export function leftBehind(text, was, now) {
  const wordsOf = (line) => new Set(tidyLine(line).split(' ').map((word) => bare(word).toLowerCase()).filter((word) => word && !SMALL.has(word)));
  const before = wordsOf(was), after = wordsOf(now), had = [...wordsOf(text)].filter((word) => before.has(word));
  const gone = had.filter((word) => !after.has(word)).length;
  return gone > 0 && (gone * 2 >= had.length || !swapsIn(was, now).length);
}

/** The most letters of a scene's title and of its caption (service/limits.mjs). */
const TITLE_MOST = 80, CAPTION_MOST = 160;
/** The sentences of `say`, a question with the one that answers it: "8 p.m." and "Dr. Shah" end none. */
function sentencesOf(say) {
  const said = [];
  let from = 0;
  for (const { 0: end, index } of say.matchAll(/[.!?]+['"\u2019\u201d)]*\s+/g)) {
    const next = say.slice(index + end.length), short = end.trim() === '.' && /(?:^|[\s(.])(?:dr|mr|mrs|ms|st|no|approx|vs|tel|e\.g|i\.e)$/i.test(say.slice(from, index)), half = /\d\s?[ap]\.\s?m$/i.test(say.slice(from, index));
    if (end.startsWith('?') || short || /^\p{Ll}/u.test(next) || (half && !/^(?:the|then|take|give|if|do|you|it|this|that|and|but|he|she|they|we|please|ring|call)\b/i.test(next))) continue;
    said.push(say.slice(from, index + end.length).trim());
    from = index + end.length;
  }
  return [...said, say.slice(from).trim()].filter(Boolean);
}
/** As much of `say` as `most` letters hold, in whole parts of its sentences, from the first that `has` what was put right: "Ten at breakfast, eight at lunch…". What is cut ends in dots, and says nothing that the line does not. */
function cutShort(say, most, has) {
  const parts = [];
  let from = 0;
  for (const { 0: end, index } of say.matchAll(/(?:[.!?]+['"\u2019\u201d)]*|[,;:]|\s-)\s+/g)) { parts.push(say.slice(from, index + end.length)); from = index + end.length; }
  parts.push(say.slice(from));
  const first = Math.max(0, parts.findIndex(has)), room = most - 1;
  let [begins, to] = [first, first + 1];
  const words = () => parts.slice(begins, to).join('').trim(), ends = () => /[.!?]+['"\u2019\u201d)]*\s*$/.test(parts[to - 1]) || to === parts.length;
  while (to < parts.length && words().length + parts[to].trimEnd().length + 1 <= room) to++;
  while (begins > 0 && !/[.!?]+['"\u2019\u201d)]*\s*$/.test(parts[begins - 1]) && words().length + parts[begins - 1].length <= room) begins--;
  const said = words(), cut = said.length <= room ? said : said.slice(0, said.lastIndexOf(' ', room));
  const shown = `${cut.charAt(0).toUpperCase()}${cut.slice(1)}`;
  return said.length <= room && ends() ? shown : `${shown.replace(/[\s,;:-]+$/, '')}\u2026`;
}
/** Line `say` in its own words, as they are shown where a figure of the picture is in doubt: all of it, or its sentences with what was put right, whole; null where there is no room for them. */
function ownWords(say, most, swaps) {
  if (say.length <= most) return say;
  const tells = (one) => swaps.some(({ came }) => came.map(asOne).some((piece) => piece.kind !== 'word' && piecesOf(one).some((there) => keyOf(asOne(there)) === keyOf(piece))));
  const said = sentencesOf(say), told = said.map((one, n) => (tells(one) ? n : -1)).filter((n) => n >= 0);
  if (!told.length) return null;
  // from the first of them to the last, with as many of those before and after as there is room for: "Then pay £25 a week" says nothing without who it is for
  let [from, to] = [told[0], told.at(-1) + 1];
  const fits = (a, b) => a >= 0 && b <= said.length && said.slice(a, b).join(' ').length <= most;
  if (!fits(from, to)) { const some = told.map((n) => said[n]).join(' '); return some.length <= most ? some : cutShort(say, most, tells); }
  while (fits(from - 1, to)) from--;
  while (fits(from, to + 1)) to++;
  return said.slice(from, to).join(' ');
}

/**
 * Scene `scene` (as reel.json has it) with `say` said in it, and what it shows following: { scene, moved }, `moved` the
 * parts that did ('title', 'caption', 'picture'). A scene whose words are read from its caption is said what its caption says.
 */
export function withLine(scene, say) {
  const swaps = swapsIn(scene.say ?? scene.caption ?? '', say), moved = [], unsure = (words) => inDoubt(words, swaps);
  const now = { ...scene, say: tidyLine(say) };
  let gone = false;
  if (scene.picture) {
    // of two doses that are the same, a label that does not say which it is of is not guessed at: it goes, where it may, and the caption says what the line does
    const picture = reworded(scene.picture, (words, stays) => { const open = unsure(words); gone ||= open; return open && !stays ? null : swapped(words, swaps, { stays }); });
    if (JSON.stringify(picture) !== JSON.stringify(scene.picture)) moved.push('picture');
    now.picture = recued(picture, scene.say ?? scene.caption ?? '', say);
  }
  for (const part of ['title', 'caption']) {
    if (typeof scene[part] !== 'string') continue;
    now[part] = (unsure(scene[part]) || (gone && part === 'caption') ? ownWords(now.say, part === 'title' ? TITLE_MOST : CAPTION_MOST, swaps) : null) ?? swapped(scene[part], swaps);
    if (now[part] !== scene[part]) moved.push(part);
  }
  return { scene: now, moved: ['title', 'caption', 'picture'].filter((part) => moved.includes(part)) };
}
