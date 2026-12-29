// Where in a line of narration each word is said, worked out from the words themselves: the service times a reel's
// pictures by it (service/pacing.mjs), and the player knows by it when the voice names a thing on a stage. Pure: no clock.
import { figuresSaid } from './figures.js';
import { isSomeone } from './stage.js';
import { GAP_MS, MIN_SCENE_MS } from './timing.js';

/** The silence at the start of a recording, and at its end. */
const CLIP_LEAD = 0.12, CLIP_TAIL = 0.3;
/** An item lands this long before its word is said: the eye is there when the ear arrives. */
export const LEAD = 0.25;

/** Words too common to tell where in a line a label is spoken. */
const SMALL_WORDS = new Set(('a an and are as at be but by can do for from get go has have how if in into is it its just no not of ' +
  'off on one or our out so than that the their them then there they this to too up was we what when who will with you your').split(' '));

const NUMBER_WORDS = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten',
  11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen',
  20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety' };

/**
 * A number as it is compared: the word it starts with when it is said (30 is "thirty", 75
 * "seventy", 142 "one"), or its digits for one too big to guess, which find the same digits in a line.
 */
function numberWord(digits) {
  const n = Number(digits);
  if (n >= 1000) return digits;   // "two thousand", or "twenty twenty-six": it depends what it is
  return NUMBER_WORDS[n >= 100 ? Math.floor(n / 100) : n > 20 ? n - (n % 10) : n];
}

/**
 * A word as it is compared: lower case, and without the endings that differ between a label
 * and speech; and a number, "1,863" or "30th", as numberWord has it, so "30" finds "thirty".
 */
function plain(word) {
  const number = /^\d[\d,]*/.exec(word);
  if (number) return numberWord(number[0].replace(/,/g, ''));
  const w = word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w;
}

/** The words of a label that tell where in a line it is said: its numbers as they are spoken, and its words that are not small ones. */
function tellingWords(label) {
  const words = String(label).split(/\s+/).map((word) => {
    const number = /^\D*(\d[\d,]*)/.exec(word);
    if (number) return numberWord(number[1].replace(/,/g, ''));
    const w = plain(word);
    return w.length > 2 && !SMALL_WORDS.has(w) ? w : null;
  });
  return [...new Set(words.filter(Boolean))];
}

/**
 * The words of a line of narration as they are written, each with the share of the line (0 to 1) said before it.
 * A letter takes one beat, the gap between words a little, and a comma or a full stop a
 * pause, which is close to how a steady narrator spends the time. A figure takes the beats of the words it is said in, and
 * the point in "8.45" is no full stop: counted as five letters, "3,215" had every picture after it in early (24 Dec 2026).
 * `beats` is what the word itself takes, and `pause` what is rested after it.
 */
export function wordsOf(say) {
  const words = [];
  let beats = 0;
  // letters of any alphabet: a word with an accent in it is one word, and so is a number with commas in it
  for (const { index, 1: sign, 2: word, 3: after } of String(say ?? '').matchAll(/([£$€]?)((?:\p{N}{1,3}(?:,\p{N}{3})+(?!\p{N})|\d+)(?:[.:]\d+)*[\p{L}\p{N}]*|[\p{L}\p{N}'’]+)([^\p{L}\p{N}'’£$€]*)/gu)) {
    const own = word.replace(/^\d[\d,.:]*/, figuresSaid).length + (sign ? ' pounds'.length : 0) + (after.startsWith('%') ? ' per cent'.length : 0) + 0.6;
    const pause = /[.!?]/.test(after) ? 7 : /[,;:]|\s-\s/.test(after) ? 3.5 : 0;
    words.push({ word, at: beats, from: index, beats: own, pause });
    beats += own + pause;
  }
  return words.map((w) => ({ ...w, at: beats ? w.at / beats : 0 }));
}

/**
 * When each word of `say` (wordsOf) is said in its recording, in seconds, from `marks`, the times its narrator gave with it: a list
 * of { start, end, start_time, end_time }, in letters and thousandths. A mark that holds several words, "0800 111 999", is
 * shared out by its letters. Null where they do not cover the line, so that nothing is timed by half of them.
 */
export function wordTimes(say, marks) {
  const sound = (Array.isArray(marks) ? marks : []).filter((m) => [m?.start, m?.end, m?.start_time, m?.end_time].every(Number.isFinite) && m.end > m.start && m.end_time >= m.start_time);
  const times = wordsOf(say).map(({ from }) => {
    const mark = sound.find((m) => m.start <= from && from < m.end);
    return mark ? Math.round(mark.start_time + ((from - mark.start) / (mark.end - mark.start)) * (mark.end_time - mark.start_time)) / 1000 : null;
  });
  return times.length && times.every((t, i) => t !== null && t >= (times[i - 1] ?? 0)) ? times.map((t) => Math.round(t * 100) / 100) : null;
}

/** The words of a line of narration as they are compared (plain), each with the share of the line said before it. */
export const spokenWords = (say) => wordsOf(say).map(({ word, at }) => ({ word: plain(word), at }));

/**
 * Which word of a line each label is said at (its place in wordsOf), or null for one the
 * narrator never names: where as many of its telling words together as can be found are
 * said, and where that leaves a choice, the earliest. A picture's items are said in the order
 * they arrive, so their places run forwards through the line. A stage's moves (`inOrder`
 * false) are each where their own words are, and the order they are listed in only settles
 * a choice between places as good as each other. A cue that stands in the line word for word is said there and nowhere else.
 */
function placesSaid(labels, say, inOrder) {
  const words = spokenWords(say);
  // a word that several labels share ("Red numbers", "Black numbers") tells less about where each one is said
  const wanted = labels.map(tellingWords), shared = new Map();
  for (const word of wanted.flat()) shared.set(word, (shared.get(word) ?? 0) + 1);
  // for each label, every place it could be: [index of the word, how much of the label is said there]
  const places = wanted.map((mine, n) => {
    const found = [], whole = inOrder ? [] : spokenWords(labels[n]).map(({ word }) => word);
    // a move's cue is words of the line itself, so it is where they stand together, small ones and all: "in one go" was found nowhere
    // for being small words, and "get into your property" a second and a half late, on "property" (24 Dec 2026)
    if (whole.length) words.forEach((_, i) => { if (whole.every((word, k) => words[i + k]?.word === word)) found.push([i, 1]); });
    if (found.length) return found;
    words.forEach(({ word }, i) => {
      if (!mine.includes(word)) return;
      const near = new Set(words.slice(i, i + mine.length + 2).map((w) => w.word));
      found.push([i, mine.filter((w) => near.has(w)).reduce((sum, w) => sum + 1 / shared.get(w), 0)]);
    });
    return found;
  });
  // the best way through: each state is the last word used, with its score, how many labels are
  // placed at or before the one before them, how early it is, and the places chosen
  const better = (a, b) => (a.score !== b.score ? a.score > b.score : a.back !== b.back ? a.back < b.back : a.early < b.early);
  let ways = [{ last: -1, score: 0, back: 0, early: 0, picks: [] }];
  for (const found of places) {
    const next = new Map();
    const keep = (way) => {
      const held = next.get(way.last);
      if (!held || better(way, held)) next.set(way.last, way);
    };
    for (const way of ways) {
      keep({ ...way, picks: [...way.picks, null] });
      for (const [i, weight] of found) {
        if (inOrder && i <= way.last) continue;
        keep({ last: i, score: way.score + weight, back: way.back + (i > way.last ? 0 : 1), early: way.early + i, picks: [...way.picks, i] });
      }
    }
    ways = [...next.values()];
  }
  const best = ways.reduce((a, b) => (better(b, a) ? b : a));
  return best.picks;
}

/** Where in a line each label is said (placesSaid), as the share of it (0 to 1) said before. */
const sharesSaid = (labels, say, inOrder) => { const words = wordsOf(say); return placesSaid(labels, say, inOrder).map((i) => (i === null ? null : words[i].at)); };

/**
 * When each label is said (placesSaid), in seconds into a line lasting `seconds`, or null for one the narrator never names: to the
 * hundredth where the recording came with when each word is said (`said`, wordTimes), and worked out from the words where not.
 */
export function spokenAt(labels, say, seconds, { inOrder = true, said = null } = {}) {
  const words = wordsOf(say), speech = Math.max(0, seconds - CLIP_LEAD - CLIP_TAIL), known = said?.length === words.length;
  return placesSaid(labels, say, inOrder).map((i) => (i === null ? null : known ? said[i] : CLIP_LEAD + words[i].at * speech));
}

/** Whether `one` is the same word as `other`, or that and one more of them: a house and houses, a firefly and fireflies. */
const manyOf = (one, other) => [`${one}s`, `${one}es`, one.replace(/y$/, 'ies')].includes(other);
const sameWord = (a, b) => plain(a) === plain(b) || manyOf(a, b) || manyOf(b, a);
/** The words that name a thing called `name`, as they are written: not the small ones, nor what is too short to tell. */
const namesIn = (name) => (String(name ?? '').toLowerCase().match(/[\p{L}\p{N}'’]+/gu) ?? []).filter((w) => w.length > 2 && !SMALL_WORDS.has(w));

/** How long a steady narrator takes over a letter, in seconds, for a line none of whose moves tells how fast it is read. */
const LETTER = 0.062;
/** The share of a line a move's cue must come after to tell how fast the line is read. */
const TELLS = 0.15;

/** How many seconds the words of `say` take, read over picture `p`: how fast they are read is taken from a stage's moves, each of which starts as its cue is said. */
function speechOf(p, say) {
  const moves = p?.type === 'stage' ? p.moves : [], cues = sharesSaid(moves.map((m) => m.cue ?? ''), say, false);
  const speeches = moves.map((m, i) => (cues[i] >= TELLS && m.at > 0 ? (m.at + LEAD - CLIP_LEAD) / cues[i] : null)).filter((s) => s !== null).sort((a, b) => a - b);
  return speeches[speeches.length >> 1] ?? say.length * LETTER;
}

/** About how many seconds a scene is seen for, until the next one: its line `say` read over picture `p`, and the pause after it. */
export const seenFor = (p, say) => Math.max(MIN_SCENE_MS / 1000, CLIP_LEAD + speechOf(p, say) + CLIP_TAIL) + GAP_MS / 1000;

/**
 * Stage `p` with when the voice names each thing on it while it says `say`: [{ id, at }], in seconds, a moment before the word
 * as a move is. By its label or what it is; somebody by their label alone; and by what a move turns it into. A word that two
 * things on the stage share names neither ("outer pane", "inner pane").
 */
export function withNames(p, say) {
  if (p?.type !== 'stage' || !say) return p;
  const names = p.things.map((th) => [th.label, isSomeone(th) ? null : th.is, ...p.moves.filter((m) => m.do === 'change' && m.who === th.id).map((m) => m.what)].flatMap(namesIn));
  const speech = speechOf(p, say);
  const named = wordsOf(say).flatMap(({ word, at }) => {
    const whose = p.things.filter((_, i) => names[i].some((name) => sameWord(name, word.toLowerCase())));
    return whose.length === 1 ? [{ id: whose[0].id, at: Math.max(0, CLIP_LEAD + at * speech - LEAD) }] : [];
  });
  return named.length ? { ...p, named } : p;
}
