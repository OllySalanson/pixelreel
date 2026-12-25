/**
 * A reel's pictures as they were for the words that went: the looks at them (the swapper, the critic) and the fact check go on side by side while a reel is
 * recorded, so a picture is often put right for a word that the fact check is taking away. asPictured gives such a scene back the picture its writer gave it.
 */
import { reelFromData } from '../src/format.js';
import { shownOn } from '../src/line.js';
import { BUILT_IN_WORDS } from './bank.mjs';
import { withWords } from './facts.mjs';
import { tidied } from './swap.mjs';

/** Words that name nothing seen: "Ring the council" put right to "Ring your council" is about the same council. */
const NAMES_NOTHING = new Set(('a an the and or but of to in into on onto at by for from with is are was were be been it its this that these those i me my you your we us our he him his she her they them their ' +
  'as if not no will can must may have has had do does did so up out off all any than then there here what who when how why just only very').split(' '));

/** One of a thing for several of it, and the figure for a number's word, so that "teeth" says tooth, and "nine" 9. */
const ONE_OF = { teeth: 'tooth', feet: 'foot', geese: 'goose', mice: 'mouse', men: 'man', women: 'woman', children: 'child', people: 'person', leaves: 'leaf', knives: 'knife', loaves: 'loaf', halves: 'half', wolves: 'wolf', shelves: 'shelf', thieves: 'thief', calves: 'calf', buses: 'bus', gases: 'gas', lenses: 'len', cookies: 'cookie', pies: 'pie', ties: 'tie', movies: 'movie', calories: 'calorie', bacteria: 'bacterium',
  ...Object.fromEntries('zero one two three four five six seven eight nine ten eleven twelve'.split(' ').map((word, n) => [word, String(n)])) };
const oneOf = (word) => (Object.hasOwn(ONE_OF, word) ? ONE_OF[word] : word.length < 4 ? word : word.replace(/([^aeiou])ies$/, '$1y').replace(/(ss|x|ch|sh)es$/, '$1').replace(/([^aious])s$/, '$1').replace(/^(.{3,}(?:o|us|is))e$/, '$1'));

/** The words of `text`, each as one of its kind, and a figure whole ("1,000"). */
const wordsOf = (text) => (String(text).toLowerCase().normalize('NFC').match(/\d+(?:[.,:]\d+)*|\p{L}+/gu) ?? []).map(oneOf);
const said = (text) => ` ${wordsOf(text).join(' ')} `;

/** What a figure counts in a row, not how many there are: "Day 1" goes with no "1 tablet". */
const IN_A_ROW = /^(?:day|step|week|month|year|part|stage|line|platform|room|number|grade|class|level|phase|question|rule)$/;

/** The words of a label or a name that say what it is, each to be looked for by itself, but a figure in a row with what it counts. */
const saysWhat = (text) => wordsOf(text).map((word, i, all) => (/^\d/.test(word) && IN_A_ROW.test(all[i - 1] ?? '') ? `${all[i - 1]} ${word}` : word)).filter((word) => (word.length > 1 || /\d/.test(word)) && !NAMES_NOTHING.has(word));

/** The moves that say what a thing is like, which come to it from the words they wait for: steam rises from "boiling water", and not from cold. */
const HOW = new Set(['rise', 'burn', 'fall', 'break']);
/** Every name and word that `picture` shows: what stands, goes and hangs in it, and what is written there. */
const shownIn = (picture) => [...shownOn(picture), picture?.place, ...(picture?.things ?? []).map((thing) => thing?.is), ...(picture?.moves ?? []).map((move) => move?.what), ...[...(picture?.items ?? []), picture?.bad, picture?.good].map((item) => item?.icon), ...(picture?.things ?? []).map((thing) => thing?.wears), picture?.icon].filter((one) => typeof one === 'string');

/**
 * Whether `picture` shows, or brings on, something `was` did not, for words in `old` that are not in `now`: by its name or its label, by another word that finds it, or because it comes on at the last of
 * them ("a tiny needle" put right to "a thin needle" is a needle still). What `now` says by any name of its own stays.
 */
function goesWith(picture, was, old, now, called) {
  const went = (words) => { const each = said(words); return each.trim() !== '' && old.includes(each) && !now.includes(each); };
  const there = new Set(shownIn(was)), stood = new Set((was?.things ?? []).map((thing) => thing?.id));
  return shownIn(picture).some((one) => !there.has(one) && (saysWhat(one).some(went) || called(one).some(went)) && ![one, ...called(one)].some((name) => now.includes(said(name))))
    || (picture?.moves ?? []).some((move) => move?.do === 'arrive' && !stood.has(move.who) && typeof move.cue === 'string' && went(wordsOf(move.cue).at(-1) ?? ''))
    || (picture?.moves ?? []).some((move) => HOW.has(move?.do) && typeof move.cue === 'string' && !(was?.moves ?? []).some((had) => had.do === move.do && had.cue === move.cue) && saysWhat(move.cue).some((word) => !/^\d/.test(word) && went(word)));
}

/**
 * Reel `raw`, whose pictures were looked at and changed since it was `before`, with a scene as it was pictured before where what was
 * changed was for words that go as the fact check puts it right (`words`, mendsOf in facts.mjs): a pat of butter stood beside a burnt hand as the voice said to hold it
 * under cool water (25 Dec 2026). Every other change stays: a trophy that is a belt now is one still where "nine years" becomes "eight". `bank` knows a thing's other names.
 */
export function asPictured(raw, before, words, bank = null) {
  if (!before || raw === before || before.scenes?.length !== raw?.scenes?.length) return raw;
  const called = (name) => [...(bank?.named?.(name)?.words ?? []), ...(Object.hasOwn(BUILT_IN_WORDS, name) ? BUILT_IN_WORDS[name] : [])];
  const mended = withWords(before, words), saidIn = (scene, shows) => ` ${[scene.title, scene.caption, scene.say, ...shows].filter(Boolean).map(said).join(' . ')} `;
  const goes = raw.scenes.map((scene, i) => {
    const line = words.find((one) => one.scene === i + 1), was = before.scenes[i];
    return Boolean(line) && JSON.stringify(scene.picture) !== JSON.stringify(was.picture)
      && goesWith(scene.picture, was.picture, saidIn(was, Object.keys(line.shows ?? {})), saidIn(mended.scenes[i], Object.values(line.shows ?? {})), called);
  });
  if (!goes.includes(true)) return raw;
  const back = tidied({ ...raw, drawings: { ...raw.drawings, ...before.drawings }, scenes: raw.scenes.map((scene, i) => (goes[i] ? { ...scene, picture: before.scenes[i].picture } : scene)) });
  try {
    reelFromData(back);
    return back;
  } catch {
    return { ...raw, drawings: before.drawings, scenes: raw.scenes.map((scene, i) => ({ ...scene, picture: before.scenes[i].picture })) };   // more drawings than a reel carries
  }
}
