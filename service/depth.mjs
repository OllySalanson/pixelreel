// How deep a reel goes: how long one that answers a question runs, and whether one the website's
// writer has just written is too thin to be worth watching. On 18 Dec 2026 two reels in three came out at the
// least the guide allowed, five scenes of 14 words, about half a minute: a list of facts with nothing
// joining them, which told nobody why. So the guide now says what an answer holds (QUESTION in
// prompts.mjs) and how long that takes (AIM), and a thin one is sent back to its writer once, told
// exactly what it lacks (writeChecked in writer.mjs).
import { fewWords, isLink } from '../site/js/given.js';
import { takenBy } from '../src/stage.js';
import { countWords } from '../src/timing.js';
import { colourIn, TINTS } from './tint.mjs';

/** What a reel that answers a question runs to, unless whoever asked wants another length: the guide's words (mcp.mjs) are made from these. */
export const AIM = { scenes: [6, 8], words: [110, 150], seconds: [45, 60], say: [15, 22] };
/**
 * The same as the guide says it, with no total to reach: told one, Muse Ember counted its words before it wrote any, and its
 * first scene came 1.2 s later, for half as much again (18 Dec 2026, 40 reels each way). With this it is as quick as it was.
 */
export const USUAL = { scenes: 'six or seven', say: 'two plain sentences, 15 to 20 words together' };

/** The fewest words a question's reel may say before it is sent back: a little under AIM, as one nearly there is not worth the wait. */
export const THIN_WORDS = 100;

const NUMBER = '(?:\\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|half an?|couple of)';
/** Words that ask for a length: "in three scenes", "under 30 seconds", "keep it short", "a quick reel". */
const LENGTH = new RegExp(`\\b${NUMBER}[\\s-]+(?:seconds?|secs?|minutes?|mins?|scenes?|sentences?|words?|lines?|parts?)\\b|\\b(?:short|shorter|brief|briefly|quick|quickly|nutshell|tl;?dr|summary|summarise|one-liner)\\b`, 'i');

/** The words a visitor asked in, a question each. */
const askedIn = (source) => (source.kind === 'words' ? [source.about] : source.kind === 'notes' || source.kind === 'next' ? source.notes : []);

/**
 * Whether what the visitor gave (`source`, from sourceOf in try.mjs) is an ordinary question, in English, whose
 * reel should go to the usual depth: a few words, or notes of a few words each, with no page, no file and no length asked
 * for. A document's or a page's reel is as long as what matters in it, and one made shorter is meant to be short.
 */
export function wantsDepth(source) {
  // a question about a careful paper's reel (carefulOf in writer.mjs) is answered from the paper, as far as it goes: never padded to a question's length
  // and nor is a reel of somebody's own words (`own`: writeChecked in writer.mjs), which say all there is to say
  if (source.file || source.language || source.careful || source.own) return false;
  const asked = askedIn(source);
  return asked.length > 0 && asked.every((words) => fewWords(words) && !isLink(words) && !/https?:\/\/|\bwww\./i.test(words) && !LENGTH.test(words));
}

/** What a reel's writer has said in each scene: its words, or the caption that is read where it has none. */
const saysOf = (reel) => (Array.isArray(reel?.scenes) ? reel.scenes.map((scene) => String(scene?.say ?? scene?.caption ?? '')) : []);

/** How many words a reel says in all. */
export const spokenWords = (reel) => saysOf(reel).reduce((sum, say) => sum + countWords(say), 0);

/** Words that set one thing beside another. */
const LIKENED = /\b(?:like|as if|as though|imagine|picture|think of|just as|same as|the way)\b/i;
/** Words that join a cause to what it does. */
const JOINED = /\b(?:because|so|that's why|that is why|which means|that means|means|therefore|makes?|causes?|until|if)\b/gi;
/** Lines that say nothing: praise for the thing, or word that something is about to be said. */
const FILLER = /\b(?:it(?:'s| is) (?:very |quite |rather |pretty )?(?:clever|amazing|fascinating|neat|simple|complicated)|remember (?:that|this)\b(?=[.:]|$)|(?:let us|let's) (?:see|find out|take a look|explore)|here(?:'s| is) (?:how|why)|here is the plain idea|neatly|clever trick)/i;

/**
 * What a reel its writer gave (raw) lacks, where `source` wants depth and it is too thin: [] where it will do. Only its
 * length sends it back, which the service can count for certain; what else it seems to lack is said with it, so that
 * the words it gains are the cause, the comparison and the point, not padding.
 */
export function thinness(reel, source) {
  if (!wantsDepth(source) || !Array.isArray(reel?.scenes) || !reel.scenes.length) return [];
  const says = saysOf(reel), words = spokenWords(reel);
  if (words >= THIN_WORDS) return [];
  const all = says.join(' '), filler = says.map((say) => FILLER.exec(say)?.[0]).filter(Boolean);
  return [
    `It is too thin: ${words} spoken words in ${reel.scenes.length} ${reel.scenes.length === 1 ? 'scene' : 'scenes'}. It needs ${AIM.words.join(' to ')} words over ${AIM.scenes.join(' to ')} scenes, gained by explaining more, never by padding.`,
    ...((all.match(JOINED) ?? []).length < 3 ? ['It lists facts and does not join them: say what makes each step happen, and what that makes happen next ("because", "so").'] : []),
    ...(LIKENED.test(all) ? [] : ['It has no comparison: make the hardest step easy to see with one everyday thing the viewer has seen or felt, told inside that step.']),
    ...(filler.length ? [`It has filler (${filler.map((words) => `"${words}"`).join(', ')}): put something worth knowing in its place.`] : []),
    'It should end on what follows from the answer (something surprising it explains, where else they have met it, or what they can now do), not on the answer said again.'
  ];
}

/** A line that says what the reel will do, or who asked what, in place of the answer: "Here's the figure for this tax year", "You want to know what a stamp costs". */
const PROMISE = /^(?:here(?:'s| is| are)|this reel|in this reel|let(?:'s| us)|we(?:'ll| will)|you(?:'ll| will) (?:find out|learn|see|hear))\b|\b(?:you want to know|you(?:'ve| have)? asked|you(?:'re| are) asking|you might wonder|ever wondered)\b/i;

/** The sentences of a line. */
const sentences = (say) => say.replace(/[’‘]/g, "'").split(/(?<=[.!?])\s+/).map((one) => one.trim()).filter(Boolean);

/**
 * But a number to ring, which is worth saying wherever it is needed, and another time as long as the first ("another 14 days to post it"): a reel that said "tell 999" twice went back to
 * its writer for it, and came out without the second (25 Dec 2026).
 */
const OTHERS = /\b999\b|\b0\d{2,4}(?:[\s-]\d{2,6}){1,3}\b|\b116\s?\d{3}\b|\b(?:another|a further|an extra)\s+\d[\d,.]*/gi;
/** Three figures or a few are one of those too where the line is about ringing, or using, them: "NHS 111 online", "text SHOUT to 85258", and never "101 rooms". */
const RUNG = /\b(?:112|911|111|101|105|119|159|988|7726|\d{5})\b/g, RINGS = /\b(?:call|calls|called|calling|ring|ringing|phone|phoning|dial|tell|text|texts|contact|report|forward|nhs|police|helpline|hotline)\b/i;

/** The numbers in a line worth hearing once only: two figures or more, or with a point, as they are said ("384,400" is 384400). */
const numbersIn = (say) => ((RINGS.test(say) ? say.replace(OTHERS, '').replace(RUNG, '') : say.replace(OTHERS, '')).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, '')).filter((n) => n.length > 1);

/**
 * What a reel its writer gave (raw) says that wastes the viewer's time, as the guide says it must not (QUESTION in prompts.mjs),
 * for its writer to put right once (writeChecked in writer.mjs): [] where nothing does. Every reel in English opens on what
 * it has to say, never on word of what it will do ("Here's the figure, and why", three of five reels Claude wrote on
 * 18 Dec 2026). A question's opens on its answer, not on the question said back, and says that answer's number once: the
 * Moon's 384,400 kilometres came again in scenes 6 and 7, the chicken's 75 Celsius in scene 6. And one about a thing
 * that changes shows it change (stillness).
 */
export function padding(reel, source) {
  if (source.language || !Array.isArray(reel?.scenes) || !reel.scenes.length) return [];
  const says = saysOf(reel), first = sentences(says[0]), question = wantsDepth(source), found = [];
  const promise = first.find((one) => PROMISE.test(one)) ?? (question && first[0]?.endsWith('?') ? first[0] : null);
  if (promise) found.push(`Scene 1 does not say it: "${promise}" ${promise.endsWith('?') ? 'asks the question back' : 'says what the reel will do'}. Make scene 1 ${question ? 'the answer itself' : 'what matters most'}, from its first word, and never say what the reel is going to do.`);
  if (question) {
    const answer = new Set(numbersIn(first[0] ?? ''));
    says.forEach((say, i) => {
      const again = i >= 2 ? numbersIn(say).filter((n) => answer.has(n)) : [];
      if (again.length) found.push(`Scene ${i + 1} says the answer again (${[...new Set(again)].map((n) => `"${n}"`).join(', ')}), already said in scene 1: say something new there instead, such as what follows from it.`);
    });
    found.push(...stillness(reel, source));
  }
  return found;
}

/**
 * Words that ask about a thing as it becomes another, or another colour: "go brown", "change colour", "turn into", "become a frog",
 * "wrinkly", "rust". Not somebody who does ("we go red", "how do I become a nurse"), who is never painted (tint.mjs).
 */
const COLOUR = `(?:(?:bright|dark|light|pale)\\s+)?(?:${Object.keys(TINTS).join('|')}|gray|gold|silver)`, NOBODY = '(?<!\\b(?:I|we|you|they|people|faces?|cheeks?|skin|to)\\s)';
const TURNS = new RegExp([
  `${NOBODY}\\b(?:turn|go|get)(?:s|es|ing|ed)?\\s+${COLOUR}\\b`, `${NOBODY}\\bbecomes?\\s+an?\\b`, '\\b(?:chang(?:e|es|ing)|turns?)\\s+(?:its\\s+|their\\s+)?(?:colou?rs?|shape)\\b',
  '\\b(?:turn|change|transform)(?:s|ing)?\\s+into\\b', '\\b(?:wrinkl(?:e|es|y|ed)|rust(?:s|y|ing)?|ripen(?:s|ing)?|tarnish(?:es|ing)?|mou?ldy)\\b'
].join('|'), 'i');
/** Whether words ask about a thing that changes. */
export const asksOfChange = (words) => TURNS.test(words);

/**
 * What a question's reel about a thing that changes lacks where nothing in it is seen to: [] where something is. On 23 Dec 2026 the
 * fingers never wrinkled, and a chameleon turned into the chameleon it was: a change into the same thing shows nothing,
 * unless its label says the colour it goes (inColours in bank.mjs), and so does one of a thing that has shrunk away.
 */
function stillness(reel, source) {
  if (!askedIn(source).some(asksOfChange)) return [];
  const called = (name) => String(name ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const turns = (move, i, moves, things) => move?.do === 'change' && !moves.slice(0, i).some((one) => one && takenBy(one) === move.who) && (called(move.what) !== called(things.find((thing) => thing?.id === move.who)?.is) || Boolean(colourIn(move.label)));
  if (reel.scenes.some(({ picture } = {}) => Array.isArray(picture?.moves) && Array.isArray(picture.things) && picture.moves.some((move, i) => turns(move, i, picture.moves, picture.things)))) return [];
  return ['It is about a thing that changes, and nothing in the pictures is seen to change. In the scene that says it does, put the thing as it was on the stage and give it a change move into what it becomes ("finger" into "wrinkly fingers"), or, where only its colour changes, the same thing by each colour ("green banana" into "brown banana"). A thing that shrinks or leaves first is gone, and nobody sees it change. Keep the rest as it is.'];
}

/** What a writer is told before what its reel lacks (thinness()): to keep what is good, and not to pad an answer that really is short. */
export const DEEPER = 'That reel does not go deep enough. Write it again, deeper, and reply with the whole reel as JSON. Keep its title and whatever is good in it, and add only what you are sure is true. If there is truly nothing more worth saying, reply with the same reel as it was. What it lacks:';

/** A scene's words as said aloud, for telling whether two scenes say the same: case, spacing and punctuation aside. */
const aloud = (say) => say.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Each scene of a reel its writer gave (raw) that says word for word what an earlier one says, as a problem to put right:
 * [] where none does. On 18 Dec 2026 two reels in seventeen said their first line again as their second, which the
 * player reads once more from the same recording, so the reel seemed stuck in its first ten seconds.
 */
export function repeats(reel) {
  const says = saysOf(reel).map(aloud);
  return says.flatMap((say, i) => {
    const first = say ? says.indexOf(say) : i;
    return first < i ? [`scene ${i + 1}: say is word for word what scene ${first + 1} says; every scene must say something new, so write scene ${i + 1}'s words afresh`] : [];
  });
}
