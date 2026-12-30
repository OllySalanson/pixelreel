// Times a reel's pictures to its voice. Whoever writes a reel cannot know how long the
// narrator will take over a line, so the items of a list, a row of icons, a flow, a compare,
// a table or a chat would arrive on a guess: bunched at the start of a long line, or still waiting
// when a short one ends. Once the voice is recorded the service knows how long each line
// lasts, and from the words themselves about when each one is said, so it sets every such
// picture's `start` and `every`, or its `times`, to bring each item in as the narrator names it, and each of a
// stage's moves its `at`, to start as the narrator says its cue. Pure: no files, no clock.
import { clipLookup } from '../src/reel.js';
import { LEAD, spokenAt, spokenWords } from '../src/said.js';
import { BRINGS, isBack, leftBy, takenBy } from '../src/stage.js';
import { stepsOf } from '../src/demos.js';

export { spokenAt, spokenWords };

/** A picture's items never arrive closer together than this, or further apart than SLOWEST, in seconds. */
const QUICKEST = 0.45, SLOWEST = 4;
/** The first item waits at least this long, so the scene's way in has finished. */
const EARLIEST = 0.3;
/** The last item is in at least this long before the narrator finishes, so it can be taken in. */
const TAIL = 0.9;
/** The first item never waits longer than this, or this share of the line, whichever is sooner. */
const LONGEST_WAIT = 3.5, WAIT_SHARE = 0.55;
/** Two of a stage's moves never start closer together than this, so each is seen. */
const BEAT = 0.2;

/** How far apart a picture's items arrive when its author does not say, as in src/pictures.js. */
const USUAL = { list: 1.4, icons: 1.4, flow: 1.4, compare: 2, chat: 1.8, table: 1.4 };
/** A chat shows its typing dots for most of a second before each message. */
const CHAT_QUICKEST = 1;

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

/** The nearest numbers to `wanted`, by the squares of how far each is moved, that never go down: `weights` says how much each one minds. */
function neverDown(wanted, weights) {
  const runs = [];
  wanted.forEach((want, i) => {
    runs.push({ mean: want, weight: weights[i], count: 1 });
    while (runs.length > 1 && runs.at(-2).mean > runs.at(-1).mean) {
      const b = runs.pop(), a = runs.pop(), weight = a.weight + b.weight;
      runs.push({ mean: (a.mean * a.weight + b.mean * b.weight) / weight, weight, count: a.count + b.count });
    }
  });
  return runs.flatMap(({ mean, count }) => Array(count).fill(mean));
}

/**
 * The moment each item comes in over a line lasting `seconds`: a little before the narrator names it (`said` holds when, or
 * null). One that is never named comes evenly between those either side of it. The first is not kept waiting long, no two
 * come closer than can be followed, and the last is in before the line ends. Gives { start, every }, the one even beat
 * nearest to it, and `times` where that beat would miss a word: a row of a table on an even beat came in seconds after the
 * narrator had read it out (24 Dec 2026). With none named, they keep the beat asked for.
 */
export function fitTimes(said, seconds, { every, start }) {
  const pace = fitPace(said, seconds, { every, start }), count = said.length;
  const named = said.map((t, i) => [i, t - LEAD]).filter(([i]) => said[i] !== null);
  if (!named.length || count < 2) return pace;
  const last = Math.max(EARLIEST, seconds - TAIL), soonest = Math.min(LONGEST_WAIT, seconds * WAIT_SHARE);
  const [i0, t0] = named[0], [i1, t1] = named.at(-1);
  const known = [
    ...(i0 > 0 ? [[0, Math.min(soonest, Math.max(EARLIEST, t0 - i0 * pace.every))]] : []),
    ...named,
    ...(i1 < count - 1 ? [[count - 1, Math.min(last, t1 + (count - 1 - i1) * pace.every)]] : [])
  ];
  const wanted = said.map((_, i) => {
    const [a, ta] = known.findLast(([j]) => j <= i), [b, tb] = known.find(([j]) => j >= i);
    return a === b ? ta : ta + ((tb - ta) * (i - a)) / (b - a);
  });
  wanted[0] = Math.min(wanted[0], soonest);
  // no two closer than `gap`: with the gaps taken out, the moments only have never to go down
  const gap = Math.min(QUICKEST, (last - EARLIEST) / (count - 1));
  const times = neverDown(wanted.map((t, i) => t - i * gap), said.map((t) => (t === null ? 0.05 : 1)))
    .map((t, i) => round(Math.min(last - (count - 1) * gap, Math.max(EARLIEST, t)) + i * gap));
  const even = times.every((t, i) => Math.abs(t - (pace.start + i * pace.every)) <= 0.1 + 1e-9);
  return even ? pace : { ...pace, times };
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
export function paceStage(picture, say, seconds, words = null) {
  const moves = picture.moves ?? [], said = spokenAt(moves.map((m) => m.cue ?? ''), say, seconds, { inOrder: false, said: words });
  const last = Math.max(EARLIEST, seconds - TAIL), times = said.map((t) => (t === null ? null : Math.max(EARLIEST, t - LEAD)));
  // fill each gap between named moves evenly; before the first, from the start; after the last, to the end
  const known = times.map((t, i) => [i, t]).filter(([, t]) => t !== null);
  const at = times.map((t, i) => {
    if (t !== null) return t;
    const before = known.filter(([j]) => j < i).at(-1), after = known.find(([j]) => j > i);
    const [i0, t0] = before ?? [-1, Math.min(0.6, last)], [i1, t1] = after ?? [moves.length, last];
    return t0 + ((t1 - t0) * (i - i0)) / (i1 - i0);
  });
  // who comes back was there to begin with: the nurse alone was brought in before she had gone, and never came back (25 Dec 2026)
  const comes = moves.map((m, i) => i).filter((i) => BRINGS.has(moves[i].do) && !isBack(moves, at, i)), first = comes.reduce((a, b) => (at[b] < at[a] ? b : a), comes[0]);
  if (at[first] > EMPTY_WAIT && picture.things?.every((th) => comes.some((i) => moves[i].who === th.id))) at[first] = WITH_SCENE;
  // a move listed after one it depends on waits for it
  for (let j = 1; j < at.length; j++) for (let i = 0; i < j; i++) if (mustFollow(moves[i], moves[j])) at[j] = Math.max(at[j], at[i] + BEAT);
  // and moves that would start within a beat of each other go a beat apart, the earlier first, or at a tie the one listed first
  const byTime = at.map((_, i) => i).sort((i, j) => at[i] - at[j] || i - j);
  for (let k = 1; k < byTime.length; k++) at[byTime[k]] = Math.max(at[byTime[k]], at[byTime[k - 1]] + BEAT);
  return { ...picture, moves: moves.map((m, i) => ({ ...m, at: round(Math.min(at[i], last)) })) };
}

/** A picture with its items timed to the `seconds` the narrator takes over `say`, and to when each word is said where that is known (`words`, wordTimes). Pictures with nothing to time come back as they are. */
export function pacePicture(picture, say, seconds, words = null) {
  if (picture?.type === 'stage' && Array.isArray(picture.moves) && seconds > 0) return paceStage(picture, say, seconds, words);
  if (picture?.type === 'drawn' && seconds > 0) return { ...picture, seconds };   // its moments go by over the whole of the line
  if (['ways', 'waves', 'squeeze', 'tosses'].includes(picture?.type) && seconds > 0) {
    // neither has names to come in on: it begins once the line has, and goes on for as long as it does, but not too slowly to follow, or too fast to see
    const steps = stepsOf(picture), start = picture.start ?? (picture.type === 'waves' ? 0.4 : round(Math.min(2, Math.max(0.6, seconds * 0.2))));
    const [quick, slow] = steps > 5 ? [0.25, 1] : [0.8, steps > 1 ? 2.6 : 4];
    return { ...picture, start, every: Math.min(slow, Math.max(quick, Math.round(((seconds - TAIL - start) / steps) * 100) / 100)) };
  }
  const labels = labelsOf(picture);
  if (!labels || !(seconds > 0)) return picture;
  const usual = USUAL[picture.type];
  const asked = { every: picture.every ?? usual, start: picture.start ?? 0.6 };
  if (picture.type === 'chat') return { ...picture, ...fitPace(labels.map(() => null), seconds, { ...asked, quickest: CHAT_QUICKEST }) };
  // but not a recording's own times, which this one's even beat would not write over: its rows came in as the old one said them (25 Dec 2026)
  const rest = { ...picture };
  delete rest.times;
  return { ...rest, ...fitTimes(spokenAt(labels, say, seconds, { said: words }), seconds, asked) };
}

/** A picture as it was written, before a recording timed it: a list's or a row's own timings are the recording's, not the picture's. */
export const unpacedPicture = (picture) => Object.fromEntries(Object.entries(picture).filter(([key]) => !['every', 'start', 'times', 'seconds'].includes(key)));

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
      return scene.picture && clip?.seconds > 0 ? { ...scene, picture: pacePicture(scene.picture, say, clip.seconds, clip.said) } : scene;
    })
  };
}

/** What a picture's own timing is written in, but for a stage's, whose moves each have their `at`. */
const OWN_TIMES = ['every', 'start', 'times', 'seconds'];

/**
 * A reel as whoever wrote it left it, timed to its recording as the service times one (paceReel), but for every time set by
 * hand, which stays as it is, and a stage none of whose moves has a cue, whose moves come one after another. For a reel made
 * into one page or a video on somebody's own computer: neither was timed at all, and the moves of a report's reel came a
 * middle six seconds from the words they were cued to, and the worst eleven (30 Dec 2026).
 */
export function timedReel(raw, manifest) {
  const paced = paceReel(raw, manifest);
  return { ...raw, scenes: raw.scenes.map((scene, i) => {
    const { picture: was } = scene, { picture: now } = paced.scenes[i];
    if (!was || now === was) return scene;
    if (was.type !== 'stage') return OWN_TIMES.some((key) => key in was) ? scene : { ...scene, picture: now };
    if (!was.moves.some((m) => m.cue)) return scene;
    return { ...scene, picture: { ...now, moves: now.moves.map((m, j) => (Number.isFinite(was.moves[j].at) ? was.moves[j] : m)) } };
  }) };
}
