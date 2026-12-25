// One line of a reel changed by whoever made it. What a scene shows says what its narrator says, in fewer words: change
// "Monday" to "Tuesday" in what is said, and the caption, the scene's title and the words on its picture that said Monday
// say Tuesday too. The reel's page does it as the words are typed (site/js/line.js), so the picture is right before
// anything is asked, and the service does it again, the same way, when they are sent (service/line.mjs). Pure: no page,
// no files, no model.
import { countsSomething, endsOf, isCounted, isThe, keyOf, oneOf, piecesOf, shortAs, slashedAs, twoOf, writtenAs } from './pieces.js';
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

/** Picture `at` with each of its words that are seen as `change(words)` gives them back; one given back as null goes, where it may (a thing's label). */
export function reworded(at, change, seen = false) {
  if (typeof at === 'string') return seen ? change(at) ?? at : at;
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

/** The most words of a swap that is looked for in what the scene shows: a longer one is a sentence written anew, not a word put right. */
const SWAP_MOST = 6;
/** As many pieces beside one that stands twice in the line are looked at to tell which it is: "9 to 5" of "9 to 5, or 9 to 1". */
const BESIDE_MOST = 3;
/** Two changes with no more words than this between them are one: "under the stairs" became "in the cellar", not "under" "in" and "stairs" "cellar". */
const JOINED_BY = 2;
/** Words too common to be looked for by themselves: "in" for "on" would change every "on" there is, and "it's" for "it isn't" whatever else it is. They go with what stands beside them. */
const SMALL = new Set(("'s isn't aren't wasn't don't doesn't didn't can't won't cannot never " + 'a an and are as at be but by can do for from get go has have if in into is it its just no not of off on one or our out so than that ' +
  'the their them then there they this to too up was we when with you your').split(' '));
const telling = (pieces) => pieces.some((piece) => piece.kind !== 'word' || !SMALL.has(piece.key));

/** The words of `pieces`, as `text` has them, with one space or nothing between two. */
const inWords = (text, pieces) => pieces.map((piece, i) => `${i && /\s/.test(text.slice(pieces[i - 1].end, piece.at)) ? ' ' : i ? text.slice(pieces[i - 1].end, piece.at) : ''}${piece.text}`).join('');

/** Whether piece `n` of `pieces` is one word with the one before it: "part-time", "it's". Half of one means something else by itself: "part-time" put right to "full-time" made "Part of the team" full of it. */
const joined = (text, pieces, n, by = /^-?$/) => n > 0 && n < pieces.length && [pieces[n - 1], pieces[n]].every(({ kind }) => kind === 'word') && by.test(text.slice(pieces[n - 1].end, pieces[n].at));
/** What "'s" is short for "is" after: "What's in the bag" is nothing of What's. */
const IS_SHORT = new Set('it he she that there here what who where how when let everyone everything'.split(' '));

/** What parts one figure and what is said of it from the next: a mark, or where there is none a word that begins another thing. */
const MARKED = /[.,;!?]/, ANOTHER = new Set(['and', 'but', 'or', 'then', 'plus']);
/** Common words that do tell one from the other: "with food" and "without", "you pay" and "we pay". */
const WHOSE = new Set(['with', 'we', 'you', 'they', 'our', 'your', 'their']);
/** What a number is the name of, and not how many there are: "Bus 5 goes from stop 5". */
const NAMED = new Set(('room bus stop floor flat year class ward bay bed gate platform page step door house number route train line zone day week level stage part table seat row box option question section ' +
  'form band junction unit desk window lane locker block group team exercise chapter lesson round tram coach pier terminal carriage').split(' ').map(oneOf));
/** What leads into how often: "a month" is said of a sum by itself only where the other has its own, "a week". */
const EACH = new Set(['a', 'an', 'each', 'every', 'per']);
/**
 * What is said of each of `all`, places in `pieces` (of `text`) where the same figure stands: [{ name, before, after, often }], what it is the number of (NAMED), and the telling words and the other figures on either side of it, as keys. What
 * stands between two of them goes with the first up to a mark, or up to an "and", and with the second from there; and where nothing parts them it is said of neither, but for what the first counts.
 */
function saidOf(text, pieces, all) {
  const parted = (n, mark) => n > 0 && n < pieces.length && mark.test(text.slice(pieces[n - 1].end, pieces[n].at)), here = new Set(all);
  const named = (at) => pieces[at].kind === 'number' && pieces[at - 1]?.kind === 'word' && !parted(at, MARKED) && NAMED.has(oneOf(pieces[at - 1].key));
  const zones = all.map((at, n) => {   // its own sentence, as far as the next of them on either side
    let [from, to] = [at, at + 1];
    while (from > (n ? all[n - 1] + 1 : 0) && !parted(from, /[.!?]/)) from--;
    while (to < (all[n + 1] ?? pieces.length) && !parted(to, /[.!?]/)) to++;
    return [from, to];
  });
  for (let n = 1; n < all.length; n++) {
    const [one, two] = [all[n - 1], all[n]], marks = [], others = [];
    for (let at = one + 1; at <= two; at++) { if (parted(at, MARKED)) marks.push(at); if (at < two && ANOTHER.has(pieces[at].key)) others.push(at); }
    let counted = one + 1;   // "4 tablets", and "4 times a day"
    if (pieces[one].kind === 'number' && !named(one) && pieces[counted].kind === 'word' && isCounted(pieces[counted].key)) counted += EACH.has(pieces[counted + 1].key) && counted + 2 < two ? 3 : 1;
    const [end, begin] = marks.length ? [marks[0], marks.at(-1)] : others.length === 1 ? [others[0], others[0]] : [counted, two];
    zones[n - 1][1] = Math.min(zones[n - 1][1], end);
    zones[n][0] = Math.max(zones[n][0], begin);
  }
  const said = (from, to) => { const found = []; for (let n = from; n < to; n++) if (!here.has(n) && (pieces[n].kind !== 'word' || WHOSE.has(pieces[n].key) || !SMALL.has(pieces[n].key))) found.push(n); return found; };
  const key = (n) => { const { kind, key: word, sign = '', amount, num, hour } = pieces[n]; return kind === 'word' ? oneOf(word) : `${sign}${kind === 'time' ? hour : amount ?? num}`; };
  const span = (at, step) => (pieces[at + step]?.key === 'to' && pieces[at + 2 * step] && pieces[at + 2 * step].kind !== 'word' ? [step > 0 ? `to ${key(at + 2)}` : `${key(at - 2)} to`] : []);   // the first or the last of "8 to 8"
  return all.map((at, n) => {
    const after = said(at + 1, zones[n][1]), often = after.filter((one) => EACH.has(pieces[one].key) || EACH.has(pieces[one - 1]?.key));
    return { name: [...(named(at) ? [oneOf(pieces[at - 1].key)] : []), ...span(at, 1), ...span(at, -1)], before: said(zones[n][0], at).map(key), after: after.filter((one) => !often.includes(one)).map(key), often: often.map((one) => `a ${key(one)}`) };
  });
}
/**
 * What tells figure `i` of `line` from the others that are the same, at `all`: { own, other }, what is said of it and of none of them, and the other way about. What leads into the first of them is of
 * them all, "Sam needs" in "Sam needs 5 ml at tea and 5 ml at bedtime", unless each has something before it: "Gas is £80 and electric is £80".
 */
function toldBy(text, line, i, all) {
  const said = saidOf(text, line, all), led = said.every(({ before }) => before.length), often = said.every((one) => one.often.length), at = all.indexOf(i);
  const words = said.map((one, n) => [...one.name, ...(n || led ? one.before : []), ...one.after, ...(often ? one.often : [])]);
  const mine = new Set(words[at]), theirs = new Set(words.flatMap((one, n) => (n === at ? [] : one))), ofAll = led || !at ? [] : said[0].before;
  return { own: [...mine].filter((word) => !theirs.has(word) && !ofAll.includes(word)), other: [...theirs].filter((word) => !mine.has(word)) };
}

/**
 * What was changed between two lines, as the words that went and the words that came in their place: [{ from, to, parts }],
 * in turn, each with its pieces (`went`, `came`: piecesOf in pieces.js). `parts` are its single changes, where it is several close together. Words only put in or only taken out are no
 * swap, as nothing the scene shows can be told to say them; nor is any in a line more than half of which is new.
 */
export function swapsIn(was, now) {
  const before = tidyLine(was), after = tidyLine(now), a = piecesOf(before), b = piecesOf(after), keys = a.map(keyOf), news = b.map(keyOf);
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
  const standing = (i, k) => keys.map((_, at) => at).filter((at) => at + k - i <= a.length && keys.slice(at, at + k - i).every((key, n) => key === keys[i + n]));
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
    // a figure that stands twice is known by what is said of it, and of none of the others (toldBy)
    const figures = a.slice(i, k).filter(({ kind }) => kind !== 'word'), twice = figures.length === 1 && !known(i, k), at = a.indexOf(figures[0]), [lo, hi] = grown(true);
    return { from: inWords(before, a.slice(i, k)), to: inWords(after, b.slice(j, l)), went: a.slice(i, k), came: b.slice(j, l), line: a, now: b, lo, hi, i, k, j, before, after,
      windows: twice ? [] : [[lo, hi]], ...(twice ? { by: toldBy(before, a, at, standing(i, k).map((one) => one + at - i)) } : {}) };
  };
  const groups = [];
  for (const change of changes) {
    const last = groups.at(-1)?.at(-1);
    if (last && change[0] - last[1] <= JOINED_BY) groups.at(-1).push(change);
    else groups.push([change]);
  }
  const good = ({ went, came, line, lo, hi }) => went.length && came.length && telling(line.slice(lo, hi)) && went.length <= SWAP_MOST && came.length <= SWAP_MOST;
  return groups.flatMap((group) => {
    const whole = swap([group[0][0], group.at(-1)[1], group[0][2], group.at(-1)[3]]), parts = group.length > 1 ? group.map(swap).filter(good) : [];
    return good(whole) ? [{ ...whole, ...(parts.length ? { parts } : {}) }] : parts;
  });
}

/** `to` in the letters `found` was written in: MONDAY gives TUESDAY; and with a capital where `found` `opens` a sentence, never for being a name itself (Dave, become "anyone in green"). */
function lettersOf(found, to, opens) {
  if (/\p{L}{2}/u.test(found) && found === found.toUpperCase() && to !== to.toUpperCase()) return to.toUpperCase();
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
 * `text` with each of `swaps` (swapsIn) made in it, where its words stand there whole, and each figure as what it is (isThe in pieces.js; `strictly`, a number only of the same thing); and, where they do
 * not, each of their parts that does. All of them are made at once: one after another, Monday and Tuesday put right to Tuesday and Wednesday were both Wednesday.
 */
export function swapped(text, swaps, { strictly = false } = {}) {
  const words = String(text ?? ''), places = [], shown = swaps.length ? piecesOf(words) : [];
  const put = (from, last, to) => {
    const begins = shown[from].at, { end } = shown[last - 1];
    if (places.some((one) => begins < one.end && end > one.at)) return;
    const written = lettersOf(words.slice(begins, end), to, /(?:^|[.!?:]\s+)$/u.test(words.slice(0, begins))), whose = /s$/i.test(words.slice(begins, end)) && !/s$/i.test(written) && /^['\u2019] \p{L}/u.test(words.slice(end, end + 3)) && !/['\u2018]/.test(words[begins - 1] ?? '');
    places.push({ at: begins, end: whose ? end + 1 : end, to: whose ? `${written}${words[end]}s` : written });   // "James' book" is "Peter's book"
  };
  const find = (swap) => {
    const { line, now, i, k, j, went, came, before, by } = swap;
    let any = false;
    for (const [lo, hi] of swap.windows) {
      const beside = (at, n) => { const gap = words.slice(shown[at + n - 1].end, shown[at + n].at); return /^[\s-]*$/.test(gap) || gap === before.slice(line[lo + n - 1].end, line[lo + n].at); };
      for (let at = 0; at + hi - lo <= shown.length; at++) {
        let n = 0;
        while (n < hi - lo && isThe(line, lo + n, shown, at + n, { strictly }) && (!n || beside(at, n))) n++;
        if (n < hi - lo || (went.length === 1 && went[0].kind === 'number' && came[0].kind === 'time' && countsSomething(shown, at + i - lo))) continue;   // "it is 10" become half past nine is no 10 people
        any = true;
        const [from, last] = [at + i - lo, at + k - lo];
        put(from, last, inPlace(words, shown.slice(from, last), swap));
      }
    }
    // two numbers with a slash between them: 24/12 for "24 December", 1/4 for "1 in 4"
    const [was, is] = [twoOf(line, i), twoOf(now, j)];
    if (was && is && was.day === is.day) shown.forEach((piece, at) => { const to = piece.num !== went[0].num && slashedAs(piece, was, is); if (to) { any = true; put(at, at + 1, to); } });
    // the end of a number to ring by itself: 960124 of 01632 960124
    if (went.length === 1 && came.length === 1 && [went[0], came[0]].every(({ kind }) => kind === 'digits') && went[0].num.length === came[0].num.length) for (const [from, last] of endsOf(shown, went[0].num)) {
      const found = words.slice(shown[from].at, shown[last].end), all = came[0].num.slice(-found.replace(/\D/g, '').length);
      let n = 0;
      any = true;
      if (found.replace(/\D/g, '') !== all) put(from, last + 1, found.replace(/\d/g, () => all[n++]));
    }
    // of two alike, only the one that something is shown of that the line says of it and of no other; where that is not plain, nothing is changed: "Iron: 5 mg" of "5 mg of iron and 5 mg of zinc", and never
    // "Zinc: 5 mg", nor "5 mg" by itself. The wrong one of two doses is worse than an old one (25 Dec 2026)
    if (by) {
      const whole = (at) => went.every((_, n) => shown[at + n] && isThe(line, i + n, shown, at + n, { strictly }) && (!n || /^[\s-]*$/.test(words.slice(shown[at + n - 1].end, shown[at + n].at))));
      const figure = went.findIndex(({ kind }) => kind !== 'word'), found = shown.map((_, at) => at).filter(whole), its = new Set(found.map((at) => at + figure));
      const alike = shown.map((_, at) => at).filter((at) => its.has(at) || keyOf(shown[at]) === keyOf(went[figure])), said = saidOf(words, shown, alike);
      found.forEach((at) => {
        const { name, before: led, after: then, often } = said[alike.indexOf(at + figure)], all = [...name, ...led, ...then, ...often];
        if (!by.own.some((word) => all.includes(word)) || by.other.some((word) => all.includes(word)) || (went.length === 1 && went[0].kind === 'number' && came[0].kind === 'time' && countsSomething(shown, at))) return;
        any = true;
        put(at, at + went.length, inPlace(words, shown.slice(at, at + went.length), swap));
      });
    }
    // and where all of it stands once, each of its figures wherever else it does
    swap.parts?.forEach((part) => { if (!any || part.went.some(({ kind }) => kind !== 'word')) find(part); });
  };
  swaps.forEach(find);
  let done = 0, now = '';
  for (const { at, end, to } of places.sort((a, b) => a.at - b.at)) { now += words.slice(done, at) + to; done = end; }
  return now + words.slice(done);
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

/**
 * Scene `scene` (as reel.json has it) with `say` said in it, and what it shows following: { scene, moved }, `moved` the
 * parts that did ('title', 'caption', 'picture'). A scene whose words are read from its caption is said what its caption says.
 */
export function withLine(scene, say) {
  const swaps = swapsIn(scene.say ?? scene.caption ?? '', say), moved = [];
  const now = { ...scene, say: tidyLine(say) };
  for (const part of ['title', 'caption']) {
    if (typeof scene[part] !== 'string') continue;
    now[part] = swapped(scene[part], swaps);
    if (now[part] !== scene[part]) moved.push(part);
  }
  if (scene.picture) {
    const picture = reworded(scene.picture, (words) => swapped(words, swaps));
    if (JSON.stringify(picture) !== JSON.stringify(scene.picture)) moved.push('picture');
    now.picture = recued(picture, scene.say ?? scene.caption ?? '', say);
  }
  return { scene: now, moved };
}
