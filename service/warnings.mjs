// What a warning is, so that no mend of a reel's words takes one away or turns it round (facts.mjs). On 23 Dec 2026 the fact
// check turned "many children can have both, but not always at once", of paracetamol and ibuprofen for a three-year-old, into
// "both, at the same time", three times out of three, where the NHS says never to: what reads as a line put right may be the one
// line that keeps somebody safe. It is judged by the words alone, never by a model, and in doubt a line warns: of the 31 mends
// of questions' reels the check had made by then, this would have stopped three, one of them the only one that made its reel worse.

/** The numbers to ring that a line may spell out for the voice ("nine nine nine"), in figures. */
const SPELT = [[/\bnine nine nine\b/g, '999'], [/\bone one one\b/g, '111'], [/\bone one two\b/g, '112'], [/\bnine one one\b/g, '911'], [/\bone (?:oh|zero) one\b/g, '101'], [/\bone (?:oh|zero) five\b/g, '105'], [/\bone five nine\b/g, '159']];

/** `text` as it is compared: small letters, no curled marks, a number to ring in figures, and "don't", "can't" and "cannot" as "do not" and "can not". */
export const plain = (text) => SPELT.reduce((words, [spelt, number]) => words.replace(spelt, number), String(text ?? '').toLowerCase()).replace(/[\u2018\u2019]/g, '\'').replace(/\bcan(?:no|')t\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not');

/** The clauses of `text`, from one stop, comma or dash to the next, each as its words. */
const clauses = (text) => plain(text).split(/[.,;:!?()]+(?!\d)|\s-\s/).map((clause) => clause.match(/[\p{L}\p{N}&]+(?:[.,'][\p{L}\p{N}]+)*/gu) ?? []).filter((words) => words.length);

/** Words that say what is not to be done, or hold a thing to a condition. */
const STOPS = new Set(['not', 'never', 'no', 'nobody', 'nothing', 'none', 'neither', 'nor', 'without', 'avoid', 'skip', 'stop', 'only', 'unless', 'until', 'except']);

/** The same said with none of those words: "leave those out too", "keep away from it", "steer clear". */
const KEEPS_OFF = /\bleave (?:\S+ ){0,4}out\b|\b(?:keep|stay) (?:\S+ ){0,3}(?:away|off|out)\b|\bsteer clear\b|\bout of reach\b/;

/** Words that say a thing does harm, or cannot wait. */
const DANGER = /^(?:danger\p{L}*|poison\p{L}*|toxic|deadly|fatal\p{L}*|kills?|unsafe|harm\p{L}*|emergency|urgent\p{L}*|immediately|risk\p{L}*)$/u;

/** Who somebody is sent to, after a word that sends them. */
const HELP = /^(?:999|112|911|111|101|105|159|7726|pharmacists?|pharmacy|chemist|doctors?|gp|gps|nurse|midwife|dentist|vet|hospital|a&e|ambulance|police|electricians?|engineers?|mechanic|bank|advisers?|solicitor|council)$/;
const SENDS = new Set(['call', 'ring', 'phone', 'dial', 'ask', 'see', 'tell', 'contact', 'speak', 'talk', 'check', 'get', 'go', 'text', 'report']);

/** Whether a clause sends somebody for help: to ring 999, to ask a pharmacist. */
const sends = (words) => { const at = words.findIndex((word) => SENDS.has(word)); return at >= 0 && words.slice(at + 1).some((word) => HELP.test(word)); };

const warns = (words) => words.some((word) => STOPS.has(word) || DANGER.test(word)) || KEEPS_OFF.test(words.join(' ')) || sends(words);

/** Words a clause opens with that lets somebody off the one before it: "leave it out, unless the pack says it is ready to eat". */
const LETS_OFF = new Set(['unless', 'except', 'but', 'though', 'although', 'if']);

/**
 * The warnings in `text`: each clause that says what not to do, what a thing is held to or that it does harm, or that sends somebody
 * for help, whole, with the clause after it where that lets somebody off it. A "not" that stays by another verb, "under 16" become
 * "under 6", or "ring 999" become "ring 999 or 111" is another warning.
 */
export const warningsIn = (text) => clauses(text).flatMap((words, i, all) => (warns(words) ? [[...words, ...(LETS_OFF.has(all[i + 1]?.[0]) ? all[i + 1] : [])].join(' ')] : []));

/** The words a line drops that say nothing by themselves, so that putting one back leaves its warning the same. */
const SMALL = new Set(['a', 'an', 'the', 'of', 'to', 'is', 'are', 'it']);

/**
 * Whether `said` is `warning` with a word or two put back that it had dropped, and every word it had still there, in turn: "does harm than
 * the review" is "does more harm than the review" (BROKEN in facts.mjs). Only the SMALL ones, and "more" just before its "than": "always" would
 * turn "do not take it" round, and "more" alone would soften it.
 */
function wholeAgain(warning, said) {
  const before = warning.split(' '), after = said.split(' '), put = [];
  let at = 0;
  after.forEach((word, i) => { if (word === before[at]) at++; else put.push(SMALL.has(word) || (word === 'more' && after.slice(i + 1, i + 3).includes('than'))); });
  return at === before.length && put.length <= 2 && put.every(Boolean);
}

/** The warnings of `was` that `now` no longer gives, word for word but for a small word put back where one was missing. */
export function warningsLost(was, now) {
  const kept = new Set(warningsIn(now));
  return warningsIn(was).filter((warning) => !kept.has(warning) && ![...kept].some((said) => wholeAgain(warning, said)));
}
