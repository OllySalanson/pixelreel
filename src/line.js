// One line of a reel changed by whoever made it. What a scene shows says what its narrator says, in fewer words: change
// "Monday" to "Tuesday" in what is said, and the caption, the scene's title and the words on its picture that said Monday
// say Tuesday too. The reel's page does it as the words are typed (site/js/line.js), so the picture is right before
// anything is asked, and the service does it again, the same way, when they are sent (service/line.mjs). Pure: no page,
// no files, no model.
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
/** What money it is, where a word is a sum: "£" of "£5,000". */
const signOf = (word) => /^[^\p{L}\p{N}]*?(\p{Sc})\p{N}/u.exec(word)?.[1] ?? '';
const same = (a, b) => bare(a).toLowerCase() === bare(b).toLowerCase() && (!signOf(a) || !signOf(b) || signOf(a) === signOf(b));

/** The most words of a swap that is looked for in what the scene shows: a longer one is a sentence written anew, not a word put right. */
const SWAP_MOST = 6;
/** Two changes with no more words than this between them are one: "under the stairs" became "in the cellar", not "under" "in" and "stairs" "cellar". */
const JOINED_BY = 2;
/** Words too common to be looked for by themselves: "in" for "on" would change every "on" there is. */
const SMALL = new Set(('a an and are as at be but by can do for from get go has have if in into is it its just no not of off on one or our out so than that ' +
  'the their them then there they this to too up was we when with you your').split(' '));
const telling = (words) => words.split(' ').some((word) => !SMALL.has(word.toLowerCase()));
/** What says of a number before it what money it is, how many noughts it has, or that it is of a hundred. */
const MONEY = [['£', /^(?:pounds?|quid|pfund|livres?|libras?)$/i], ['€', /^euros?$/i], ['$', /^(?:dollars?|d[oó]lares)$/i], ['¥', /^yen$/i], ['₹', /^rupees?$/i]];
const moneyOf = (word) => MONEY.find(([, any]) => any.test(word))?.[0] ?? '';
const NOUGHTS = { thousand: 1, million: 2, billion: 3 };
const PER_CENT = /^(?:%|per ?cent|pour cent|por ciento|por cento|per cento|prozent|procent|procento)(?!\p{L})/iu;
const TENS = /^(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)$/i, ONES = /^[\s-](?:one|two|three|four|five|six|seven|eight|nine|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)(?!\p{L})/iu;
/** What stands between two numbers that go together: "between 5 and 10 pounds" is £5 to £10. */
const LINK = /^(?:-|to|or|and|bis|oder|und|à|au|al|ou|et|a|o|u|y|e|en|of|tot|till|until)$/i;
const AT_A_TIME = /^(?:at|from|until|till|by|before|after|about|around|opens?|starts?|um|ab|gegen|vor|nach|las|om|vanaf|dès)$/i;
const MONTHS = ['jan', 'f[eé]v|feb', 'mar|m[aä]r', 'a[vpb]r', 'ma[iy]|mei|mag|mai', 'jun|juin|giu', 'jul|juil|lug', 'aug|ao[uû]|ago', 'sep|set', 'o[ck]t|ott|out', 'nov', 'd[eé][czi]'].map((one) => new RegExp(`^(?:${one})\\p{L}*$`, 'iu'));

/**
 * What the words round the number at `at` of a line say it is: { sign, percent, noughts, then, month, time }. `sign` is its money, by a word after it ("45 pounds" is shown as £45), `noughts` its thousands,
 * `then` what is shown after its point ("half past 9" is 9:30, "5 pounds 50" is £5.50) and `month` the month's number. Of two numbers that go together, what is said after the second is so of both.
 */
function aboutIt(line, at, across = true) {
  const word = (i) => bare(line[i] ?? '').toLowerCase(), ends = /[.,;:!?]$/.test(line[at]) && !/^\d+\.$/.test(line[at]), out = {};
  const past = word(at - 1) === 'past' && ({ half: '30', quarter: '15' }[word(at - 2)] ?? /^\d\d$/.exec(word(at - 2))?.[0]);
  if (past) [out.then, out.time] = [past, true];
  let i = at + 1;
  if (!ends) {
    if (NOUGHTS[word(i)]) out.noughts = NOUGHTS[word(i++)];
    if (/^(?:us|australian|canadian)$/.test(word(i))) i++;
    out.sign = (word(i + 1) !== 'of' && moneyOf(word(i))) || /^(\p{Sc})[.,;:]?$/u.exec(line[i] ?? '')?.[1];
    if (PER_CENT.test(`${line[i] ?? ''} ${line[i + 1] ?? ''}`)) out.percent = true;
    if ((out.sign || /^(?:hours?|h|uhr|foot|feet)$/.test(word(i))) && !/[.,;:!?]$/.test(line[i]) && /^\d\d?$/.test(word(i + 1))) [out.then, out.lasts] = [word(i + 1), !out.sign];
    if (word(i) === 'and' && word(i + 1) === 'a') out.then = { half: '5', quarter: '25' }[word(i + 2)];
    if (word(i) === 'point' && /^\d+$/.test(word(i + 1))) out.then = word(i + 1);
    const month = MONTHS.findIndex((one) => one.test(word(i) === 'of' ? word(i + 1) : word(i)));
    if (month >= 0) out.month = month + 1;
    // "5 places", which is a number of them
    if (/\p{L}/u.test(word(i)) && !out.sign && !out.percent && !out.month && !SMALL.has(word(i)) && !LINK.test(word(i)) && !/^(?:am|pm|uhr|over)$/.test(word(i))) out.counted = true;
    if (word(i) === 'past') out.past = word(i + 1);
    // "at 9", "from 9", and no "for 12 people"
    if (/^(?:am|pm|a\.m|p\.m|o.?clock|noon|midnight|uhr)$/.test(word(i)) || ((AT_A_TIME.test(word(at - 1)) || /^(?:it.?s|it is)$/.test(word(at - 1) === 'is' ? `${word(at - 2)} is` : word(at - 1))) && !out.month && !out.sign && !out.percent && (!word(i) || SMALL.has(word(i)) || LINK.test(word(i))))) out.time = true;
  }
  if (!across) return out;
  const beside = LINK.test(word(at + 1) || line[at + 1]) && !ends ? at + 2 : /\d,$/.test(line[at] ?? '') ? at + 1 : 0;
  if (beside && /^\D?\d/.test(line[beside] ?? '')) {
    const its = aboutIt(line, beside, false);
    out.sign ||= its.sign;
    out.percent ||= its.percent;
    out.noughts ||= its.noughts;
    out.time ||= its.time;
  }
  if (LINK.test(word(at - 1) || line[at - 1]) && aboutIt(line, at - 2, false).time) out.time = true;
  if (!out.sign && LINK.test(word(at - 1) || line[at - 1])) out.sign = signOf(line[at - 2] ?? '');
  return out;
}

/** The numbers that go with the one at `at` of a line, each with the way it stands: 5 after the 9 of "9 to 5", 10 after the 7 of "7 out of 10". */
const besideIt = (line, at) => [1, -1].flatMap((way) => {
  const [near, next] = [1, 2].map((n) => (bare(line[at + n * way] ?? '') || (line[at + n * way] ?? '')).toLowerCase());
  const far = `${near} ${next}` === (way > 0 ? 'out of' : 'of out') ? 3 : LINK.test(near) || near === 'in' ? 2 : way > 0 && LINK.test(next) && /^(?:%|uhr|h|am|pm|euros?|pounds?|\p{Sc})$/u.test(near || line[at + 1]) ? 3 : 0;
  const other = far && /\d(?:[\d.,:]*\d)?/.exec(line[at + far * way] ?? '')?.[0];
  return other ? [{ other, way }] : [];
});

/**
 * What was changed between two lines, as the words that went and the words that came in their place: [{ from, to, parts }],
 * in turn. `parts` are its single changes, where it is several close together. Words only put in or only taken out are no
 * swap, as nothing the scene shows can be told to say them; nor is any in a line more than half of which is new.
 */
export function swapsIn(was, now) {
  const a = tidyLine(was).split(' ').filter(Boolean), b = tidyLine(now).split(' ').filter(Boolean);
  // the longest run of words the two share, in order: what lies between them is what changed
  const most = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) most[i][j] = same(a[i], b[j]) ? most[i + 1][j + 1] + 1 : Math.max(most[i + 1][j], most[i][j + 1]);
  if (most[0][0] * 2 < a.length) return [];
  const changes = [];   // [from a, to a, from b, to b], as places in the two
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && same(a[i], b[j])) { i++; j++; continue; }
    const at = changes.at(-1), here = at && at[1] === i && at[3] === j ? at : [i, i, j, j];
    if (here !== at) changes.push(here);
    if (j >= b.length || (i < a.length && most[i + 1][j] >= most[i][j + 1])) i++;
    else j++;
    here[1] = i;
    here[3] = j;
  }
  const words = (list, from, to) => list.slice(from, to).map((word) => signOf(word) + bare(word)).filter(Boolean).join(' ');
  /** How often the words from `i` to `k` stand in the line that was; and whether each time they became what they do here. */
  const often = (i, k) => a.filter((_, at) => at + k - i <= a.length && a.slice(at, at + k - i).every((word, n) => same(word, a[i + n]) && signOf(word) === signOf(a[i + n]))).length;
  const everywhere = ([i, k, j, l]) => changes.filter((one) => words(a, one[0], one[1]) === words(a, i, k) && words(b, one[2], one[3]) === words(b, j, l)).length === often(i, k);
  const still = (i, j) => i >= 0 && j >= 0 && i < a.length && j < b.length && same(a[i], b[j]);
  /** The groups of figures the one at `i` stands among, with nothing but a space between them: [first, last + 1]. One that begins with 0 has eleven figures at the most. */
  const figures = (i) => {
    const open = (at) => /^\(?\d+\)?$/.test(a[at] ?? ''), last = (at) => /^\(?\d+\)?[.,;:!?]?$/.test(a[at] ?? '');
    let from = i, to = i + 1;
    while (open(from - 1)) from--;
    for (let at = from, long = 0; at < a.length && last(at); at++) {
      long += bare(a[at]).length;
      if (at > i && long > (a[from].startsWith('0') ? 11 : 15)) break;
      if (long > 11 && at <= i && a[from].startsWith('0')) [from, long] = [at, bare(a[at]).length];
      to = at + 1;
      if (!open(at)) break;
    }
    return [from, Math.max(to, i + 1)];
  };
  /** The words by which the number at `at` of the line is known from the others that are written as it is: `own` beside it, `other` beside them. */
  const knownBy = (at) => {
    const beside = (from, way) => {
      const out = [];
      let last = null;
      for (let n = from; a[n + way] !== undefined && !/[.,;:!?]$/.test(a[way > 0 ? n : n - 1]); n += way) {
        const word = bare(a[n + way]).toLowerCase();
        if (/\d/.test(word)) {
          if (last !== null && way > 0 && last === n) out.pop();   // "from stop 5": the stop is the next number's
          if (out.length || way > 0) break;
        } else if (word && !SMALL.has(word) && !LINK.test(word)) { out.push(word); last = n + way; }
      }
      return out;
    };
    const both = (n) => { const next = beside(n, 1), [near = ''] = /^\p{L}[\p{L}'\u2019-]*$/u.exec(a[n - 1] ?? '') ?? []; return next.length ? (near && !SMALL.has(near.toLowerCase()) && !LINK.test(near) ? [...next, near.toLowerCase()] : next) : beside(n, -1); }, short = (list) => list.flatMap((word) => (MONTHS.some((one) => one.test(word)) ? [word, word.slice(0, 3)] : [word]));
    const own = short(both(at)), other = short(a.flatMap((word, n) => (n !== at && same(word, a[at]) ? both(n) : [])));
    return { own: own.filter((word) => !other.includes(word)), other: other.filter((word) => !own.includes(word)) };
  };
  const swap = ([i, k, j, l]) => {
    const more = [];
    if (k - i === 1 && l - j === 1 && TENS.test(bare(a[i - 1] ?? '')) && still(i - 1, j - 1)) return { from: words(a, i - 1, k), to: words(b, j - 1, l) };   // the six of twenty six
    if (k - i === 1 && l - j === 1 && /\d/.test(a[i])) {
      const was = aboutIt(a, i), is = aboutIt(b, j), half = still(i - 1, j - 1) && still(i - 2, j - 2) && /^\D{0,2}\d+$/.test(a[i - 2]) && aboutIt(a, i - 2).then === bare(a[i]), whole = /^\d+$/.test(bare(a[i])) && /^\d+$/.test(bare(b[j])), sign = signOf(a[i]) || was.sign, one = { from: bare(a[i]), to: bare(b[j]), at: i };
      if (sign && sign === (signOf(b[j]) || is.sign)) Object.assign(one, { sign }, signOf(a[i]) ? {} : { worded: true });
      for (const key of ['percent', 'noughts', 'then', 'month', 'time', 'lasts', 'counted']) if (was[key] && was[key] === is[key] && (whole || key === 'percent')) one[key] = was[key];
      one.others = a.flatMap((word, at) => (at === i ? [] : /\d(?:[\d.,:]*\d)?/.exec(word) ?? []));
      one.beside = besideIt(a, i);
      one.written = `${a.slice(0, i).join(' ')} | ${a.slice(k).join(' ')}`.replace(/ - /g, '-').match(/\d[\d.,:/-]*\d/g) ?? [];
      const twice = often(i, k) > 1 && !everywhere([i, k, j, l]), [from, to] = figures(i);
      if (to - from > 1) one.grouped = true;
      if (/%$/.test(one.from) && /%$/.test(one.to)) more.push({ ...one, from: one.from.slice(0, -1), to: one.to.slice(0, -1), percent: true, only: true });
      if (half || was.past) more.push({ from: words(a, half ? i - 2 : i, half ? k : k + 1), to: words(b, half ? j - 2 : j, half ? l : l + 1), at: i });   // the 40 of "2 pounds 40", the 10 of "10 past 6"
      else if (twice) more.push({ ...one, only: true, knownBy: knownBy(i), alone: a.every((word, at) => at === i || !same(word, a[i]) || !['sign', 'percent'].some((key) => one[key] && one[key] === (key === 'sign' && signOf(word) || aboutIt(a, at)[key]))) });
      else if (signOf(a[i]) !== signOf(b[j])) more.push({ from: words(a, i, k), to: words(b, j, l) }, ...(one.sign ? [one] : []));   // "95p" become £1.05, and 5 pounds £6
      else if (to - from === 1 || (i === to - 1 && one.from.length !== 3)) more.push(one);   // no group of a longer number by itself, but its last
      // half of a number put right is all of it: "2 hours 15" is 2:15, "9 point 8" is 9.8, "10 past 6" is 6:10
      const [head, sum] = half ? [bare(a[i - 2]), aboutIt(a, i - 2)] : [was.past, {}];
      if (whole && head) for (const mark of half ? ['.', ':', "'", ' lb ', 'lb ', ' ft ', 'ft ', ' h ', 'h '] : ['.', ':']) more.push({ from: `${head}${mark}${bare(a[i])}`, to: `${head}${mark}${bare(b[j])}`, at: i, ...(sum.sign && mark === '.' ? { sign: sum.sign, worded: true } : {}) });
      // a number to ring is written in groups: one of them put right is all of it put right
      if (!twice && !half) for (let at = Math.min(i, to - 2); at >= from; at--) more.unshift({ at: i, from: words(a, at, to), to: words(b, j - i + at, l - k + to), ...(i === to - 1 && one.sign ? { sign: one.sign, worded: true } : {}) });
    }
    // "2 tablets, 2 times a day" put right to "3 times" said 3 tablets on the picture: a word that stands twice goes with those beside it, but where both were put right alike
    if (k > i && often(i, k) > 1 && !everywhere([i, k, j, l])) {
      const grown = [[0, 1], [1, 0]].flatMap(([before, after]) => {
        let [from, to] = [i, k];
        while (often(from, to) > 1 && to - from < SWAP_MOST && still(after ? to : from - 1, after ? to - k + l : from - 1 - i + j)) { to += after; from -= before; }
        return often(from, to) > 1 || words(a, from, to) === words(a, i, k) ? [] : [[from, to]];
      });
      // a word beside it, before another number or a small word: "Room 5, on 5 June"
      const last = grown.find(([from]) => from < i), next = grown.find(([, to]) => to > k), small = next && last && (!/\p{L}/u.test(a[k]) || /^(?:on|at|in|by|for|and|or|to|from|is)$/i.test(a[k]));
      for (const [from, to] of (small ? [last, next] : [next, last]).filter(Boolean).reverse()) more.unshift({ from: words(a, from, to), to: words(b, j - i + from, l - k + to), at: i });
      if (more.length) return { ...more[0], parts: more.slice(1) };
    }
    if (more.length) return more.length > 1 ? { ...more[0], parts: more.slice(1) } : more[0];
    const from = words(a, i, k), part = /\d$/.test(from) && a[k] === '%' && b[l] === '%' ? ' %' : '', to = words(b, j, l);   // "6,125 %", as German has it
    const sign = /^\p{Sc}/u.exec(from)?.[0], alike = sign && to.startsWith(sign);
    return { from: (alike ? from.slice(1) : from) + part, to: (alike ? to.slice(1) : to) + part, ...(alike ? { sign } : {}) };
  };
  const groups = [];
  for (const change of changes) {
    const last = groups.at(-1)?.at(-1);
    if (last && change[0] - last[1] <= JOINED_BY) groups.at(-1).push(change);
    else groups.push([change]);
  }
  const good = ({ from, to }) => from && to && telling(from) && from.split(' ').length <= SWAP_MOST && to.split(' ').length <= SWAP_MOST;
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

/** A number under a hundred said in English, in figures: "fifteen" is 15. Null for any other word. */
function inFigures(said) {
  const [tens, ones, more] = said.toLowerCase().split(/[\s-]+/), low = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const ten = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'].indexOf(tens) + 2, one = low.indexOf(ones ?? '');
  if (more !== undefined) return null;
  return ten < 2 ? (ones === undefined && low.includes(tens) ? String(low.indexOf(tens)) : null) : ones === undefined ? String(ten * 10) : one > 0 && one < 10 ? String(ten * 10 + one) : null;
}

/** What may stand between two numbers of a text that go together, and between a number and its money: "£5 to £10", "5-10%", "2-3 million pounds". */
const AND_ANOTHER = '\\s?(?:[-\\u2013/]|to|or|and|bis|oder|\\u00e0|ou|a|o)\\s?', SCALE = '(?:\\s?(?:hundred|thousand|million|billion|m|bn|k))?(?:\\s(?:US|Australian|Canadian))?';
const SIGN_BEFORE = /(\p{Sc})[-\u2212]?$/u, SIGN_THERE = new RegExp(`(\\p{Sc})\\d[\\d.,]*${SCALE}\\s?(?:[-\\u2013/]|to|or|bis|\\u00e0)\\s?$`, 'iu'), SIGN_AFTER = /^\s?(\p{Sc})(?!\p{N})/u, MONEY_AFTER = new RegExp(`^${SCALE}\\s?(\\p{L}+)`, 'iu');
const ANOTHER_BEFORE = new RegExp(`(\\d(?:[\\d.,:]*\\d)?)(?:\\s?(?:%|\\p{Sc}|am|pm))?${AND_ANOTHER}\\p{Sc}?$`, 'iu'), ANOTHER_AFTER = new RegExp(`^(?:[.:]\\d\\d)?(?:\\s?(?:%|\\p{Sc}|am|pm))?${AND_ANOTHER}\\p{Sc}?(\\d(?:[\\d.,:]*\\d)?)`, 'iu');
const OF_A_HUNDRED = new RegExp(`^(?:${AND_ANOTHER}[+-]?\\d[\\d.,]*)?\\s?%`, 'iu'), A_YEAR = /^(?:19|20)\d\d$/;

/**
 * Whether the number of a swap (swapsIn) is the one that stands in a text with `before` in front of it and `after` behind; `whole` is all of the text. It is so where it is a whole number, and the same
 * money: "5 days" put right to "6 days" made £5,000 into £6,000, 5:30pm into 6:30pm and 1/5 into 1/6, and 123 is no part of a number to ring (25 Dec 2026). `loosely`, where the text has none of those,
 * it may be one of two numbers of the line's shown as a pair, 9-5 for "9 to 5", or a sum with its sign over its column.
 */
function isIt({ from, sign, worded, percent, noughts, then, month, lasts, counted, others = [], beside = [], written = [], only, knownBy, alone: byUnit, grouped }, before, after, loosely, whole) {
  // no part of a word: twenty and five of twenty-five, Don of "Don't", the C of 25°C
  if (!/^\d/.test(from) && !/\d$/.test(from)) return !((TENS.test(from) && ONES.test(after)) || (TENS.test(/(\p{L}+)-$/u.exec(before)?.[1]) && !from.includes('-')) || /^['\u2019](?:t|re|ll|ve|m)(?!\p{L})/iu.test(after) || /\u00b0$/.test(before));
  const marked = /\d[.,:]\d/.test(from), alone = /^\d+$/.test(from);
  // "2-1" of the line itself, which was not put right, is not the 1 of "1 May"
  const seen = `${/[\d.,:/\u2013-]*$/.exec(before)[0]}${from}${/^[\d.,:/\u2013-]*/.exec(after)[0]}`.replace(/\u2013/g, '-').replace(/^[.,:/-]+|[.,:/-]+$/g, '');
  if (seen !== from && written.includes(seen)) return false;
  const [, last] = ANOTHER_BEFORE.exec(before) ?? [], [, next] = ANOTHER_AFTER.exec(after) ?? [], goes = (other, way) => beside.some((one) => one.other === other && one.way === way);
  const twin = beside.some(({ other }) => other === last || other === next), listed = (at) => !grouped && others.includes(at);
  // "at 9 and shut at 5" is 9-5, and 5 places for children up to 10 are no ages 5-10; and 1/5 is a day
  const pair = (other, mark) => loosely && (marked || beside.some((one) => one.other === other) || (!counted && others.includes(other) && (mark !== '/' || Math.max(...[other, from].map(parseFloat)) > 31)));
  const shown = SIGN_BEFORE.exec(before)?.[1] ?? SIGN_AFTER.exec(after)?.[1], there = SIGN_THERE.exec(before)?.[1], hundred = OF_A_HUNDRED.test(after);
  if (/^\d/.test(from)) {
    if (shown ? shown !== sign : sign && !worded && there !== sign && moneyOf(MONEY_AFTER.exec(after)?.[1] ?? '') !== sign && !(loosely && marked && !/\p{L}/u.test(whole) && !/^(?:[01]?\d|2[0-4])[.:][0-5]\d$/.test(from))) return false;
    // "3 cups" are no 3 pounds, nor "5 stars" the 5 June
    const [, noun = ''] = /^\s(\p{L}+)/u.exec(after) ?? [];
    if (((worded && !(shown ?? there)) || month) && noun && !SMALL.has(noun.toLowerCase()) && !LINK.test(noun) && !moneyOf(noun) && !NOUGHTS[noun.toLowerCase()] && !MONTHS.some((one) => one.test(noun)) && !/^(?:us|p|each)$/i.test(noun)) return false;
    if (!SIGN_BEFORE.test(before)) {
      const [, other, mark] = /(\d(?:[\d.,:]*\d)?)(?:%|\s?\p{Sc})?([/\u2013-])$/u.exec(before) ?? [], dated = A_YEAR.test(from) && /(?:^|\D)\d\d?([./-])\d\d?\1$/.test(before);
      if (!dated && (/\p{N}[.,:'\u2019]$/u.test(before) || (mark && !pair(other, mark)))) return false;
      if (alone && /\d\s$/.test(before) && !listed(/(\d+)\s$/.exec(before)[1]) && !/(?:^|\D\s|[^\d\s])(?:19|20)\d\d\s$/.test(before)) return false;   // of a number to ring; but not after a year, "18 July 2027 14 people"
    }
  }
  if (only) {
    const text = ` ${whole.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `, says = (list) => list.some((word) => text.includes(` ${word} `));
    // of a range, only the one whose other number is its own in the line, on the same side
    if (knownBy && (last ?? next) !== undefined && (last === undefined || next === undefined)) { if (!goes(last ?? next, last === undefined ? 1 : -1)) return false; }
    else if (knownBy ? !(byUnit && ((percent && hundred) || (sign && (shown ?? there) === sign))) && (!says(knownBy.own) || says(knownBy.other)) : !hundred) return false;
  }
  if (/\d$/.test(from)) {
    // the rest of it, as figures have it: 9:30 for "half past 9", 5,000,000 for "5 million", 24/12 for "24 December"
    if (alone && ((then && !(lasts && AT_A_TIME.test(/(\p{L}+)\s$/u.exec(before)?.[1] ?? '')) && new RegExp(`^[.,:'\u2019\u2032]${then}(?!\\d)`).test(after)) || (month && new RegExp(`^(?:/0?${month}(?!\\d)|\\.0?${month}\\.)`).test(after)) || (noughts && new RegExp(`^(?:[.,'\u2019\\s]000){${noughts}}(?![.,]?\\d)`).test(after)))) return true;
    const [, mark, other] = /^(?:%|\s?\p{Sc})?([/\u2013-])\p{Sc}?(\d(?:[\d.,:]*\d)?)/u.exec(after) ?? [];
    if (/^[.,:'\u2019]\p{N}/u.test(after) || (/^\s?%/.test(after) && !percent && !twin) || (mark && !pair(other, mark) && !(/^\d+\/\d+$/.test(from) && /^(?:19|20)?\d\d$/.test(other)))) return false;   // 03/06 is in 03/06/2027
    if (alone && !(shown ?? there) && !listed(/^\s(\d+)/.exec(after)?.[1]) && /^\s\d+(?!\d|[.:]\d)(?![\p{L}\d.,:]*\p{L})/u.test(after) && !/^\s(?:19|20)\d\d(?!\d|\s\d)/.test(after)) return false;
  }
  return true;
}

/**
 * `text` with each of `swaps` (swapsIn) made in it, where its words stand there whole; and, where they do not, each of their parts that does. All of them are made at once: one after another,
 * Monday and Tuesday put right to Tuesday and Wednesday were both Wednesday. A number with only noughts after it says the same: £900 is in £900.00, and ten in 10:00am.
 */
export function swapped(text, swaps) {
  const words = String(text ?? ''), places = [];
  const put = (at, end, to, of) => { if (!places.some((one) => at < one.end && end > one.at)) places.push({ at, end, to, of }); };
  const find = (swap, loosely = false) => {
    const looked = swap.from.split(' ').map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .reduce((all, word) => `${all}${word === '%' ? '\\s?' : /\d$/.test(all) && /^\d/.test(word) ? '\\)?[\\s-]+' : '[\\s-]+'}${word}`);
    let any = false;
    for (const { index, 1: before, 2: found } of words.matchAll(new RegExp(`(^|[^\\p{L}\\p{N}])(${looked})(?!${swap.time ? '(?!(?:am|pm)(?!\\p{L}))' : ''}[\\p{L}\\p{N}])`, 'giu'))) {
      const at = index + before.length, rest = words.slice(at + found.length), opens = /(?:^|[.!?:]\s+)$/u.test(words.slice(0, at));
      if (/^(?:may|march)$/i.test(swap.from) && (!opens || /^\s\d/.test(rest)) && /^\p{Lu}/u.test(found) !== /^\p{Lu}/u.test(swap.from)) continue;   // "you may lose it" is no month
      const [noughts = ''] = (/\d$/.test(swap.from) && /\d$/.test(swap.to) && /^[.,:]00(?![.,:]?\p{N})/u.exec(rest)) || [];
      if (!isIt(swap, words.slice(0, at), rest.slice(swap.written?.includes(swap.from + noughts) || (noughts && /^\d+$/.test(swap.from) && !swap.time && !(swap.sign && (SIGN_BEFORE.test(words.slice(0, at)) || moneyOf(/^[.,:]00\s?(\p{L}+|\p{Sc})/u.exec(rest)?.[1] ?? '') || SIGN_AFTER.test(rest.slice(noughts.length))))) ? 0 : noughts.length), loosely, words)) continue;
      any = true;
      const end = at + found.length + (/[.,:]\d\d?$/.test(swap.to) || swap.to.includes(noughts[0]) ? noughts.length : 0);   // £14.00 become 14.50 is £14.50
      // a number to ring keeps what stands between its groups: (020) 7946 0018, 943-476-5919
      const groups = /^\d+(?: \d+)+$/.test(swap.from) && /^\d+(?: \d+)+$/.test(swap.to) ? swap.to.split(' ') : [], between = found.split(/\d+/).slice(1, -1);
      let to = groups.length && groups.length === between.length + 1 ? groups.map((group, n) => group + (between[n] ?? '')).join('') : lettersOf(found, swap.to, opens);
      if (TENS.test(swap.from.split(' ')[0]) && /-/.test(found)) to = to.replace(' ', '-');
      // "six pounds" is £6 where £5 stood
      if (/^\d+$/.test(swap.from) && !/\d/.test(to) && (noughts || SIGN_BEFORE.test(words.slice(0, at)) || /^\s?(?:%|[-\u2013/]\s?\p{Sc}?\d)/u.test(rest) || /\d\s?[-\u2013/]\s?$/.test(words.slice(0, at)))) to = inFigures(to) ?? found;
      put(at, end, to, swap.at);
    }
    if (any) return;
    if (swap.parts) for (const part of swap.parts) find(part);
    else if (!loosely) find(swap, true);
  };
  for (const swap of [...swaps].sort((a, b) => b.from.length - a.from.length)) find(swap);   // "14 days" before the 14 of a bus
  // of two numbers that go together, both are put right or neither: £15-20 for "£15 to £20" is never £25-20
  const each = (list) => list.flatMap((one) => [one, ...each(one.parts ?? [])]), numbers = each(swaps).filter((one) => one.beside?.length && /^\d/.test(one.to));
  for (const { index, 1: first, 2: link, 3: second } of numbers.length && places.length ? words.matchAll(new RegExp(`(\\d(?:[\\d.,:]*\\d)?)((?:%|\\s?\\p{Sc})?${AND_ANOTHER}\\p{Sc}?)(?=(\\d(?:[\\d.,:]*\\d)?))`, 'giu')) : []) {
    const at = [index, index + first.length + link.length], has = at.map((one) => places.find((place) => one >= place.at && one < place.end));
    if (!has[0] === !has[1]) continue;
    const left = has[0] ? 1 : 0, number = [first, second][left], done = has[left ? 0 : 1], others = numbers.filter((one) => one.at !== done.of && (!one.knownBy || one.beside.some(({ way }) => way === (left ? -1 : 1))));
    const one = others.find(({ from, then = '00' }) => number === from || (/^\d+$/.test(from) && new RegExp(`^${from}[.:](?:00|${then})$`).test(number)));
    if (one) put(at[left], at[left] + one.from.length, one.to, one.at);
    else if (others.some(({ from }) => /^[.,:]/.test(number.slice(from.length)) && number.startsWith(from))) places.splice(places.indexOf(done), 1);
  }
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
