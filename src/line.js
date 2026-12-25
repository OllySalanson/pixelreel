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
const same = (a, b) => bare(a).toLowerCase() === bare(b).toLowerCase();
/** What money it is, where a word is a sum: "£" of "£5,000". */
const signOf = (word) => /^[^\p{L}\p{N}]*?(\p{Sc})\p{N}/u.exec(word)?.[1] ?? '';

/** The most words of a swap that is looked for in what the scene shows: a longer one is a sentence written anew, not a word put right. */
const SWAP_MOST = 6;
/** Two changes with no more words than this between them are one: "under the stairs" became "in the cellar", not "under" "in" and "stairs" "cellar". */
const JOINED_BY = 2;
/** Words too common to be looked for by themselves: "in" for "on" would change every "on" there is. */
const SMALL = new Set(('a an and are as at be but by can do for from get go has have if in into is it its just no not of off on one or our out so than that ' +
  'the their them then there they this to too up was we when with you your').split(' '));
const telling = (words) => words.split(' ').some((word) => !SMALL.has(word.toLowerCase()));
/** What says of a number before it that it is money. */
const IN_MONEY = /^(?:pounds?|quid|euros?|dollars?)$/i;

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
  const words = (list, from, to) => list.slice(from, to).map(bare).filter(Boolean).join(' ');
  /** How often the words from `i` to `k` stand in the line that was; and whether each time they became what they do here. */
  const often = (i, k) => a.filter((_, at) => at + k - i <= a.length && a.slice(at, at + k - i).every((word, n) => same(word, a[i + n]) && signOf(word) === signOf(a[i + n]))).length;
  const everywhere = ([i, k, j, l]) => changes.filter((one) => words(a, one[0], one[1]) === words(a, i, k) && words(b, one[2], one[3]) === words(b, j, l)).length === often(i, k);
  const digits = (word) => /^\d{2,}$/.test(bare(word ?? ''));
  const swap = ([i, k, j, l]) => {
    // "2 tablets, 2 times a day" put right to "3 times" said 3 tablets on the picture: a word that stands twice goes with the one beside it, but where both were put right alike
    if (k > i && often(i, k) > 1 && !everywhere([i, k, j, l])) {
      const next = k < a.length && l < b.length && same(a[k], b[l]), last = i > 0 && j > 0 && same(a[i - 1], b[j - 1]);
      if (next && !(last && (!/\p{L}/u.test(a[k]) || /^(?:on|at|in|by|for|and|or|to|from|is)$/i.test(a[k])))) { k++; l++; } else if (last) { i--; j--; }   // "Room 5, 5 June": a word beside it, before another number or a small word
    }
    // a number to ring is written in groups: one of them put right is all of it put right
    if (k - i === 1 && l - j === 1 && digits(a[i])) {
      let [from, to] = [i, k];
      while (from && digits(a[from - 1])) from--;
      while (digits(a[to])) to++;
      if (words(a, from, to).replace(/\D/g, '').length >= 9) [i, k, j, l] = [from, to, j - i + from, l - k + to];
    }
    const from = words(a, i, k), next = a[k] ?? '', part = /\d$/.test(from) && next === '%' && b[l] === '%' ? ' %' : '';   // "6,125 %", as German has it
    const said = {};
    if (/^\d/.test(from)) {
      const others = a.flatMap((word, at) => (at >= i && at < k ? [] : /\d(?:[\d.,:]*\d)?/.exec(word) ?? []));
      if (signOf(a[i])) said.sign = signOf(a[i]);
      else if (IN_MONEY.test(bare(next)) || /\p{Sc}[^\p{N}]*$/u.test(a[k - 1]) || /^\p{Sc}/u.test(next)) said.money = true;   // "45 pounds", which is shown as £45
      if (/^per ?cent$/i.test(`${bare(next)}${/^per$/i.test(next) ? ` ${bare(a[k + 1] ?? '')}` : ''}`)) said.percent = true;
      if (others.length) said.others = others;
    }
    return { from: from + part, to: words(b, j, l) + part, ...said };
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

/**
 * Whether the number of a swap ({ from, to, sign, money, percent, others }: swapsIn) is the one that stands in a text with `before` in front of it and `after` behind. It is so where it is a whole number,
 * and the same money: "5 days" put right to "6 days" made £5,000 into £6,000, 5:30pm into 6:30pm and 1/5 into 1/6, and 123 is no part of a number to ring (25 Dec 2026). `loosely`, where the text has
 * none of those, it may be one of two numbers of the line's shown as a pair, 9-5 for "9 to 5", or a sum with its sign over its column.
 */
function isIt({ from, sign, money, percent, others = [] }, before, after, loosely) {
  const marked = /\d[.,:]\d/.test(from), pair = (other, mark) => loosely && (marked || (others.includes(other) && (mark !== '/' || Math.max(...[other, from].map(parseFloat)) > 31)));   // and 1/5 is a day
  const alone = /^\d+$/.test(from);
  if (/^\d/.test(from)) {
    const shown = /\p{Sc}$/u.exec(before)?.[0];
    if (shown ? shown !== sign && !money : sign && !(IN_MONEY.test(/^\s?(\p{L}+)/u.exec(after)?.[1] ?? '') || (loosely && marked))) return false;
    if (!shown) {
      const [, other, mark] = /(\d(?:[\d.,:]*\d)?)([/\u2013-])$/.exec(before) ?? [];
      if (/\p{N}[.,:'\u2019]$/u.test(before) || (mark && !pair(other, mark))) return false;
      if (alone && /\d\s$/.test(before) && !/(?:^|\D\s|[^\d\s])(?:19|20)\d\d\s$/.test(before)) return false;   // of a number to ring; but not after a year, "18 July 2027 14 people"
    }
  }
  if (/\d$/.test(from)) {
    const [, mark, other] = /^([/\u2013-])(\d(?:[\d.,:]*\d)?)/.exec(after) ?? [];
    if (/^[.,:'\u2019]\p{N}/u.test(after) || (/^\s?%/.test(after) && !percent) || (mark && !pair(other, mark) && !(/^\d+\/\d+$/.test(from) && /^(?:19|20)?\d\d$/.test(other)))) return false;   // 03/06 is in 03/06/2027
    if (alone && !sign && /^\s\d+(?![\p{L}\d.,:]*[\p{L}])/u.test(after) && !/^\s(?:19|20)\d\d(?!\d|\s\d)/.test(after)) return false;
  }
  return true;
}

/**
 * `text` with each of `swaps` (swapsIn) made in it, where its words stand there whole; and, where they do not, each of their parts that does. All of them are made at once: one after another,
 * Monday and Tuesday put right to Tuesday and Wednesday were both Wednesday. A number with only noughts after it says the same: £900 is in £900.00, and ten in 10:00am.
 */
export function swapped(text, swaps) {
  const words = String(text ?? ''), places = [];
  const find = (swap, loosely = false) => {
    const looked = swap.from.split(' ').map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .reduce((all, word) => `${all}${word === '%' ? '\\s?' : '[\\s-]+'}${word}`);
    let any = false;
    for (const { index, 1: before, 2: found } of words.matchAll(new RegExp(`(^|[^\\p{L}\\p{N}])(${looked})(?![\\p{L}\\p{N}])`, 'giu'))) {
      const at = index + before.length, rest = words.slice(at + found.length), [noughts = ''] = (/\d$/.test(swap.from) && /\d$/.test(swap.to) && /^[.,:]00(?![.,:]?\p{N})/u.exec(rest)) || [];
      if (!isIt(swap, words.slice(0, at), rest.slice(noughts.length), loosely)) continue;
      any = true;
      const end = at + found.length + (/[.,:]\d\d?$/.test(swap.to) || swap.to.includes(noughts[0]) ? noughts.length : 0);   // £14.00 become 14.50 is £14.50
      if (!places.some((one) => at < one.end && end > one.at)) places.push({ at, end, to: lettersOf(found, swap.to, /(?:^|[.!?:]\s+)$/u.test(words.slice(0, at))) });
    }
    if (any) return;
    if (swap.parts) for (const part of swap.parts) find(part);
    else if (!loosely) find(swap, true);
  };
  for (const swap of [...swaps].sort((a, b) => b.from.length - a.from.length)) find(swap);   // "14 days" before the 14 of a bus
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
