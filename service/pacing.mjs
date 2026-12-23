// Times a reel's pictures to its voice. Whoever writes a reel cannot know how long the
// narrator will take over a line, so the items of a list, a row of icons, a flow, a compare,
// a table or a chat would arrive on a guess: bunched at the start of a long line, or still waiting
// when a short one ends. Once the voice is recorded the service knows how long each line
// lasts, and from the words themselves about when each one is said, so it sets every such
// picture's `start` and `every` to bring each item in as the narrator names it, and each of a
// stage's moves its `at`, to start as the narrator says its cue. Pure: no files, no clock.
import { clipLookup } from '../src/reel.js';
import { BRINGS, leftBy, takenBy } from '../src/stage.js';

/** A picture's items never arrive closer together than this, or further apart than SLOWEST, in seconds. */
const QUICKEST = 0.45, SLOWEST = 4;
/** The first item waits at least this long, so the scene's way in has finished. */
const EARLIEST = 0.3;
/** The last item is in at least this long before the narrator finishes, so it can be taken in. */
const TAIL = 0.9;
/** An item lands this long before its word is said: the eye is there when the ear arrives. */
const LEAD = 0.25;
/** The first item never waits longer than this, or this share of the line, whichever is sooner. */
const LONGEST_WAIT = 3.5, WAIT_SHARE = 0.55;
/** The silence at the start of a recording. */
const CLIP_LEAD = 0.12;
/** Two of a stage's moves never start closer together than this, so each is seen. */
const BEAT = 0.2;

/** How far apart a picture's items arrive when its author does not say, as in src/pictures.js. */
const USUAL = { list: 1.4, icons: 1.4, flow: 1.4, compare: 2, chat: 1.8, table: 1.4 };
/** A chat shows its typing dots for most of a second before each message. */
const CHAT_QUICKEST = 1;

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
 * The words of a line of narration, each with the share of the line (0 to 1) said before it.
 * A letter takes one beat, the gap between words a little, and a comma or a full stop a
 * pause, which is close to how a steady narrator spends the time.
 */
export function spokenWords(say) {
  const words = [];
  let beats = 0;
  // letters of any alphabet: a word with an accent in it is one word, and so is a number with commas in it
  for (const [, word, after] of String(say ?? '').matchAll(/(\p{N}{1,3}(?:,\p{N}{3})+(?!\p{N})|[\p{L}\p{N}'’]+)([^\p{L}\p{N}'’]*)/gu)) {
    words.push({ word: plain(word), at: beats });
    beats += word.length + 0.6;
    if (/[.!?]/.test(after)) beats += 7;
    else if (/[,;:]|\s-\s/.test(after)) beats += 3.5;
  }
  return words.map((w) => ({ word: w.word, at: beats ? w.at / beats : 0 }));
}

/** What each item of a picture says, in the order they arrive, or null for a picture with nothing to time. */
function labelsOf(picture) {
  switch (picture?.type) {
    case 'list': return picture.items;
    case 'icons':
    case 'flow': return picture.items.map((item) => item.label ?? '');
    case 'compare': return [picture.bad.label, picture.good.label];
    case 'table': return picture.rows.map((row) => row.join(' '));   // a row arrives when any of its cells is said
    case 'chat': return picture.messages.map(() => '');   // a chat is not read out: its messages keep a steady beat
    default: return null;
  }
}

/**
 * When each label is said, in seconds into a line lasting `seconds`, or null for one the
 * narrator never names: where as many of its telling words together as can be found are
 * said, and where that leaves a choice, the earliest. A picture's items are said in the order
 * they arrive, so their places run forwards through the line. A stage's moves (`inOrder`
 * false) are each where their own words are, and the order they are listed in only settles
 * a choice between places as good as each other.
 */
export function spokenAt(labels, say, seconds, { inOrder = true } = {}) {
  const words = spokenWords(say), speech = Math.max(0, seconds - CLIP_LEAD - 0.3);
  // a word that several labels share ("Red numbers", "Black numbers") tells less about where each one is said
  const wanted = labels.map(tellingWords), shared = new Map();
  for (const word of wanted.flat()) shared.set(word, (shared.get(word) ?? 0) + 1);
  // for each label, every place it could be: [index of the word, how much of the label is said there]
  const places = wanted.map((mine) => {
    const found = [];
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
  return best.picks.map((i) => (i === null ? null : CLIP_LEAD + words[i].at * speech));
}

const round = (n) => Math.round(n * 10) / 10;

/**
 * The `start` and `every` that bring `count` items in over a line lasting `seconds`. `said`
 * holds when each is named, or null; the items the narrator names set the pace, and the rest
 * fall in step. With none named they keep the pace asked for (`every`, `start`). Either way
 * the first is not kept waiting long, and the last is in before the line ends.
 */
export function fitPace(said, seconds, { every, start, quickest = QUICKEST } = {}) {
  const count = said.length, last = Math.max(EARLIEST, seconds - TAIL);
  const points = said.map((t, i) => [i, t]).filter(([, t]) => t !== null).map(([i, t]) => [i, t - LEAD]);
  let a = start, b = every;
  if (points.length >= 2) {
    // the straight line nearest the items that are named: item i arrives at a + b * i
    const n = points.length, mi = points.reduce((s, [i]) => s + i, 0) / n, mt = points.reduce((s, [, t]) => s + t, 0) / n;
    b = points.reduce((s, [i, t]) => s + (i - mi) * (t - mt), 0) / points.reduce((s, [i]) => s + (i - mi) ** 2, 0);
    b = Math.min(SLOWEST, Math.max(quickest, b));
    a = mt - b * mi;
  } else if (points.length === 1) {
    const [i, t] = points[0];
    if (i > 0) b = Math.min(b, Math.max(quickest, (t - EARLIEST) / i));   // the ones before it fit in before it
    a = t - b * i;
  }
  // an empty picture is dull, so the first item comes in good time; and nothing arrives before the scene has
  const soonest = Math.min(LONGEST_WAIT, seconds * WAIT_SHARE);
  if (a > soonest || a < EARLIEST) {
    a = Math.max(EARLIEST, Math.min(soonest, a));
    // with the first item's time settled, the pace nearest the items that are named
    const later = points.filter(([i]) => i > 0);
    if (later.length) b = Math.min(SLOWEST, Math.max(quickest, later.reduce((s, [i, t]) => s + i * (t - a), 0) / later.reduce((s, [i]) => s + i * i, 0)));
  }
  if (count > 1 && a + b * (count - 1) > last) {
    b = Math.max(quickest, (last - a) / (count - 1));
    a = Math.max(EARLIEST, Math.min(a, last - b * (count - 1)));
  }
  return { start: round(Math.min(a, last)), every: round(b) };
}

/** How long a stage with nothing on it yet may wait for the word its first thing comes on, and when that thing comes instead: in with the scene. */
const EMPTY_WAIT = 1.5, WITH_SCENE = 0.6;

/** The things a move happens to, or goes between, by their ids: a walk's `to` is a spot, not a thing, and an eat's `what` is one where its food stands on the stage. */
const movesOn = (m) => [m.who, m.on, m.from, m.do === 'walk' ? null : m.to, ['eat', 'put'].includes(m.do) ? m.what : null].filter((id) => typeof id === 'string');
const placing = (m) => m.do === 'walk' || leftBy(m) !== undefined;

/**
 * True when move `b`, listed after `a`, has to start after it whenever their cues are said:
 * where the stage (src/stage.js) works out what is seen from the order the moves are listed
 * in. Nothing happens to a thing before it arrives (or grows) or after it leaves (or shrinks
 * away, or lifts off, or is eaten); a walk is taken in turn with the other walks and the leaves,
 * which free the spots walks go to; a thing's later bubble takes the place of its earlier one,
 * and what it turns into next that of what it turned into before; and a wave back runs under
 * the one it answers.
 */
function mustFollow(a, b) {
  return (BRINGS.has(a.do) && movesOn(b).includes(a.who)) ||
    (takenBy(b) !== undefined && movesOn(a).includes(takenBy(b))) ||
    (placing(a) && placing(b) && (a.do === 'walk' || b.do === 'walk')) ||
    (a.do === b.do && ['say', 'change'].includes(a.do) && a.who === b.who) ||
    (a.do === 'wave' && b.do === 'wave' && a.from === b.to && a.to === b.from);
}

/**
 * A stage with each move set to start (`at`) as the narrator says its own cue, whatever order
 * the moves are listed in. A move whose cue is not found, or that has none, falls in step
 * between the moves listed either side of it. None starts before the scene has come in, or
 * within a beat of another, and the last is in good time before the line ends. The order the
 * moves are listed in is kept only where it changes what is seen (mustFollow). And where
 * everything on the stage has still to come, the first of it does not wait for a word said late:
 * a leaves reel showed an empty field for five of its eight seconds (23 Dec 2026).
 */
export function paceStage(picture, say, seconds) {
  const moves = picture.moves ?? [], said = spokenAt(moves.map((m) => m.cue ?? ''), say, seconds, { inOrder: false });
  const last = Math.max(EARLIEST, seconds - TAIL), times = said.map((t) => (t === null ? null : Math.max(EARLIEST, t - LEAD)));
  // fill each gap between named moves evenly; before the first, from the start; after the last, to the end
  const known = times.map((t, i) => [i, t]).filter(([, t]) => t !== null);
  const at = times.map((t, i) => {
    if (t !== null) return t;
    const before = known.filter(([j]) => j < i).at(-1), after = known.find(([j]) => j > i);
    const [i0, t0] = before ?? [-1, Math.min(0.6, last)], [i1, t1] = after ?? [moves.length, last];
    return t0 + ((t1 - t0) * (i - i0)) / (i1 - i0);
  });
  const comes = moves.map((m, i) => i).filter((i) => BRINGS.has(moves[i].do)), first = comes.reduce((a, b) => (at[b] < at[a] ? b : a), comes[0]);
  if (at[first] > EMPTY_WAIT && picture.things?.every((th) => comes.some((i) => moves[i].who === th.id))) at[first] = WITH_SCENE;
  // a move listed after one it depends on waits for it
  for (let j = 1; j < at.length; j++) for (let i = 0; i < j; i++) if (mustFollow(moves[i], moves[j])) at[j] = Math.max(at[j], at[i] + BEAT);
  // and moves that would start within a beat of each other go a beat apart, the earlier first, or at a tie the one listed first
  const byTime = at.map((_, i) => i).sort((i, j) => at[i] - at[j] || i - j);
  for (let k = 1; k < byTime.length; k++) at[byTime[k]] = Math.max(at[byTime[k]], at[byTime[k - 1]] + BEAT);
  return { ...picture, moves: moves.map((m, i) => ({ ...m, at: round(Math.min(at[i], last)) })) };
}

/** A picture with its items timed to the `seconds` the narrator takes over `say`. Pictures with nothing to time come back as they are. */
export function pacePicture(picture, say, seconds) {
  if (picture?.type === 'stage' && Array.isArray(picture.moves) && seconds > 0) return paceStage(picture, say, seconds);
  const labels = labelsOf(picture);
  if (!labels || !(seconds > 0)) return picture;
  const usual = USUAL[picture.type];
  const pace = fitPace(spokenAt(labels, say, seconds), seconds, {
    every: picture.every ?? usual,
    start: picture.start ?? 0.6,
    quickest: picture.type === 'chat' ? CHAT_QUICKEST : QUICKEST
  });
  return { ...picture, ...pace };
}

/** A picture as it was written, before a recording timed it: a list's or a row's own timings are the recording's, not the picture's. */
export const unpacedPicture = (picture) => Object.fromEntries(Object.entries(picture).filter(([key]) => key !== 'every' && key !== 'start'));

/**
 * A reel (reel.json, parsed) with every picture timed to its recording. `manifest` is the
 * recordings' manifest; a scene with no recording keeps its picture as it is.
 */
export function paceReel(raw, manifest) {
  const clipFor = clipLookup(manifest);
  return {
    ...raw,
    scenes: raw.scenes.map((scene) => {
      const say = String(scene.say ?? scene.caption ?? '').trim(), clip = clipFor({ say });
      return scene.picture && clip?.seconds > 0 ? { ...scene, picture: pacePicture(scene.picture, say, clip.seconds) } : scene;
    })
  };
}
