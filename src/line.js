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
/** Money in words: "50 pounds" is £50, wherever either is said and wherever either is shown. But "5 pounds of flour" is no sum. */
const MONEY = { '£': 'pounds?|quid', $: 'dollars?', '€': 'euros?' };
const summed = (line) => Object.entries(MONEY).reduce((said, [sign, words]) => said.replace(
  new RegExp(`(^|[^\\p{L}\\p{N}\\p{Sc}.,])(\\p{N}[\\p{N}.,]*) (?:${words})(?![\\p{L}\\p{N}]| (?:of|in weight)\\b)`, 'giu'), (_, before, sum) => `${before}${sign}${sum}`), line);
/** What money it is, where a word is a sum: "£" of "£5,000". */
const signOf = (word) => /^[^\p{L}\p{N}]*?(\p{Sc})\p{N}/u.exec(word)?.[1] ?? '';

/** A word that is a number and no more, "1234" or "5pm"; one that has ended what it is part of; and what stands between the two of "9 to 5". */
const A_NUMBER = /^[^\p{L}\p{N}]*\p{N}[\p{N}.,:]*(?:[ap]m)?[^\p{L}\p{N}]*$/iu, ENDS = /[^\p{L}\p{N}]$/u, TO = /^(?:to|-)$/i;

/** The most words of a swap that is looked for in what the scene shows: a longer one is a sentence written anew, not a word put right. */
const SWAP_MOST = 6;
/** Two changes with no more words than this between them are one: "under the stairs" became "in the cellar", not "under" "in" and "stairs" "cellar". */
const JOINED_BY = 2;
/** Words too common to be looked for by themselves: "in" for "on" would change every "on" there is. */
const SMALL = new Set(('a an and are as at be but by can do for from get go has have if in into is it its just no not of off on one or our out so than that ' +
  'the their them then there they this to too up was we when with you your').split(' '));
const telling = (words) => words.split(' ').some((word) => !SMALL.has(word.toLowerCase()));

/**
 * What was changed between two lines, as the words that went and the words that came in their place: [{ from, to, parts }],
 * in turn. `parts` are its single changes, where it is several close together. Words only put in or only taken out are no
 * swap, as nothing the scene shows can be told to say them; nor is any in a line more than half of which is new.
 */
export function swapsIn(was, now) {
  const a = summed(tidyLine(was)).split(' ').filter(Boolean), b = summed(tidyLine(now)).split(' ').filter(Boolean);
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
  /** How often the words from `i` to `k` stand in the line that was. */
  const often = (i, k) => a.filter((_, at) => at + k - i <= a.length && a.slice(at, at + k - i).every((word, n) => same(word, a[i + n]) && signOf(word) === signOf(a[i + n]))).length;
  /** The numbers on either side of the one from `i` to `k`, where it is part of a run of them that stays as it was: "0300 123 1234", "9 to 5". */
  const runOf = (i, k, j, l) => {
    const beside = (step, at, there) => {
      const run = [];
      for (;;) {
        const over = TO.test(a[at] ?? '') && same(a[at], b[there] ?? '') ? 1 : 0, one = a[at + step * over] ?? '';
        if (!A_NUMBER.test(one) || !same(one, b[there + step * over] ?? '') || (step < 0 && ENDS.test(one)) || (step > 0 && ENDS.test(a[at - step] ?? ''))) return run;
        run[step > 0 ? 'push' : 'unshift'](bare(one));
        at += step * (over + 1);
        there += step * (over + 1);
      }
    };
    if (k <= i || l <= j || !a.slice(i, k).every((word) => A_NUMBER.test(word))) return {};
    const left = beside(-1, i - 1, j - 1), right = beside(1, k, l);
    return left.length || right.length ? { run: [left, right] } : {};
  };
  const swap = ([i, k, j, l]) => {
    // "2 tablets, 2 times a day" put right to "3 times" said 3 tablets on the picture: a word that stands twice goes with the one beside it
    if (k > i && often(i, k) > 1) {
      if (k < a.length && l < b.length && same(a[k], b[l])) { k++; l++; } else if (i && j && same(a[i - 1], b[j - 1])) { i--; j--; }
    }
    const from = words(a, i, k), sign = /^\d/.test(from) ? signOf(a[i]) : '', part = /\d$/.test(from) && a[k] === '%' && b[l] === '%' ? ' %' : '';   // "6,125 %", as German has it
    return { from: from + part, to: words(b, j, l) + part, ...(sign ? { sign } : {}), ...runOf(i, k, j, l) };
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
 * Where `from`, words of a swap, stand whole in a text, `before` them what stands there. A number is a whole number, and the same money: "5 days" put right to "6 days" made £5,000 into £6,000,
 * 5:30pm into 6:30pm and 1/5 into 1/6, and 123 is no part of a number to ring (25 Dec 2026). A time put right is right with "pm" after it too.
 */
const plain = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function standing({ from, sign = '' }) {
  const looked = from.split(' ').map(plain).join('[\\s-]+');
  const before = /^\p{N}/u.test(from) ? `(?:^|[^\\p{L}\\p{N}\\p{Sc}])${sign.replace('$', '\\$&')}` : '(?:^|[^\\p{L}\\p{N}])';
  return new RegExp(`(${before})(${looked})(?:${/^\d+[.:]\d\d$/.test(from) ? '(?=\\s?[ap]\\.?m\\b)' : '(?!)'}|(?![\\p{L}\\p{N}]${/\p{N}$/u.test(from) ? "|[.,:/'\u2019\\s\u2013-]\\p{N}|\\s?%" : ''}))`, 'giu');
}
/** Where they stand as a sum in words, "50 pounds" of £50; and as part of a run of numbers that has the rest of it (`run`): the 1234 of 0300 123 1234, the 9 of 9-5. */
const inWords = ({ from, sign }) => new RegExp(`(^|[^\\p{L}\\p{N}\\p{Sc}])(${from.split(' ').map(plain).join('[\\s-]+')})(?=\\s(?:${MONEY[sign]})(?![\\p{L}\\p{N}]))`, 'giu');
const BETWEEN = '(?:\\s*(?:to|-|\u2013)\\s*|\\s+)\\p{Sc}?';
const inRun = ({ from, run: [left, right] }) => new RegExp(`((?:^|[^\\p{L}\\p{N}])${left.map((one) => `${plain(one)}${BETWEEN}`).join('')})(${from.split(' ').map(plain).join(BETWEEN)})(?=${right.map((one) => `${BETWEEN}${plain(one)}`).join('')}(?![\\p{L}\\p{N}]|[.,:]\\p{N}))`, 'giu');
/** Whether a number that stands at `at` in `text` goes on from one before it: the 30 of 5:30, or the 123 of 0300 123 1234. */
const goesOn = (text, at, found) => /^\p{N}/u.test(found) && /\p{N}[.,:/'\u2019\s\u2013-]$/u.test(text.slice(Math.max(0, at - 2), at));

/**
 * `text` with each of `swaps` (swapsIn) made in it, where its words stand there whole; and, where they do not, each of their parts that does. All of them are made at once: one after another,
 * Monday and Tuesday put right to Tuesday and Wednesday were both Wednesday.
 */
export function swapped(text, swaps) {
  const words = String(text ?? ''), places = [];
  const find = (swap) => {
    let any = false;
    const looks = [...(swap.run ? [inRun(swap)] : []), standing(swap), ...(MONEY[swap.sign] ? [inWords(swap)] : [])];
    for (const look of looks) for (const { index, 0: { length }, 1: before, 2: found } of words.matchAll(look)) {
      const at = index + before.length;
      if (!(swap.run && look === looks[0]) && goesOn(words, before && /\p{Sc}$/u.test(before) ? at - 1 : at, found)) continue;
      any = true;
      if (!places.some((one) => at < one.end && index + length > one.at)) places.push({ at, end: at + found.length, to: lettersOf(found, swap.to, /(?:^|[.!?:]\s+)$/u.test(words.slice(0, at))) });
    }
    if (!any) swap.parts?.forEach(find);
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
