// What somebody types in the box about the reel itself, not about its subject: "in French please", "read by Hugh". The box has nothing
// to choose a language with, and its reader is chosen under another key, so it is typed, and was dropped: the reel came in English,
// read by somebody else, with no word of why (24 Dec 2026). A wish that can be met is met, and one that cannot is said on the reel's
// page (`cannot`: watch.js). It is only ever what is plainly asked: "how do I say hello in French" is about French, and in English.
import { fewWords, isLink } from '../site/js/given.js';

/** The languages people ask for that nobody here reads, besides those the service may offer, so that it can say so. */
const OTHERS = ['welsh', 'irish', 'gaelic', 'polish', 'urdu', 'punjabi', 'bengali', 'gujarati', 'hindi', 'tamil', 'nepali', 'arabic', 'persian', 'farsi', 'kurdish', 'pashto', 'somali', 'swahili', 'yoruba', 'igbo', 'hausa', 'turkish', 'romanian',
  'bulgarian', 'albanian', 'hungarian', 'czech', 'slovak', 'croatian', 'serbian', 'ukrainian', 'russian', 'lithuanian', 'latvian', 'greek', 'swedish', 'norwegian', 'danish', 'finnish', 'icelandic', 'hebrew', 'chinese', 'mandarin', 'cantonese', 'japanese',
  'korean', 'vietnamese', 'thai', 'tagalog', 'filipino', 'indonesian', 'malay', 'afrikaans', 'catalan', 'latin'];
const SPOKEN = ['english', 'french', 'german', 'spanish', 'italian', 'portuguese', 'dutch'];
const LANGUAGE = `(${[...SPOKEN, ...OTHERS].join('|')})`;

/** Set apart from the question, it can only be about the reel: after a comma, a dash or a bracket, with "please", or before a colon. */
const APART = [
  new RegExp(`(?:[,;:(]|\\s[-–—])\\s*(?:and\\s+|but\\s+)?in(?:to)?\\s+${LANGUAGE}\\b(?=[\\s,.!?)]*(?:please\\b|read by\\b|$))`, 'i'),
  new RegExp(`\\bin(?:to)?\\s+${LANGUAGE},?\\s+(?:please|pls|plz)(?=\\s*(?:[,.!?)]|read by\\b|$))`, 'i'),
  new RegExp(`^(?:please\\s+)?(?:all\\s+)?in\\s+${LANGUAGE}(?:\\s+please\\b|\\s*(?:[:,.!)]|$))`, 'i'),
  new RegExp(`^${LANGUAGE},?\\s+please\\b`, 'i'),
  new RegExp(`^\\W*(?:(?:please|can|could|would|will|you|i|we|want|need|like|d|to|have|get|make|do|me|us)\\W+)*(?:an?\\s+)?(?:[\\w-]+\\s+)?(?:reel|video|cartoon)\\s+in\\s+${LANGUAGE}\\b`, 'i')
];
/**
 * What they were sent is in that language, and they may not know it: "my letter is in French, please explain it", "explain this letter in
 * German". Explained in that very language, or told that it could not be, is worse than not being asked for one, so it is left alone.
 */
const SENT = new RegExp(`\\b(?:is|are|was|were|be|written|comes?|came)\\s+(?:all\\s+)?in\\s+${LANGUAGE}\\b|\\b(?:letter|e-?mail|text|message|form|bill|contract|lease|page|website|article|document|paper|leaflet|booklet|report|notice|sign|label|menu|note|instruction|manual|book|poem|song|film|lesson|class)(?:s|es)?(?:\\s+[\\w'’-]+){0,4}\\s+in\\s+${LANGUAGE}\\b`, 'i');
/** Nothing is asked for in it, only told: "I was sent a contract, in French". */
const TELLS = /^\W*(?:i|we|my|our|he|she|his|her|they|their|it|there)\b(?!\W*(?:want|need|would|d|like|wish)\b)/i;
/** Said straight on, it is where somebody asks for a thing to be done, and not about the language: "explain mortgages in French", never "explain the subjunctive in Spanish". */
const STRAIGHT = new RegExp(`\\bin(?:to)?\\s+${LANGUAGE}(?=\\s*(?:[.!?)]*$|,?\\s*read by\\b))`, 'i');
const ASKS = /^\W*(?:(?:please|can|could|would|will|you|i|want|need|like|d|to|have|us|we)\W+)*(?:explain|tell|make|give|show|describe|create|the same|a\s+(?:[\w-]+\s+){0,2}(?:reel|video|film|cartoon|story))\b/i;
const OF_IT = /\b(?:say|says|saying|call|called|mean|means|meaning|words?|phrases?|counting|count|spell\w*|pronounc\w*|pronouns?|swear\w*|order|ask for|greet\w*|introduce|speak\w*|write|writing|written|sing|sung|songs?|names?|alphabet|letters?|verbs?|nouns?|adjectives?|adverbs?|articles?|prepositions?|tenses?|subjunctive|conditional|imperfect|perfect|conjugat\w*|plurals?|genders?|masculine|feminine|cases?|dative|accusative|genitive|nominative|grammar|vocabulary|accents?|negati\w+|sentences?|idioms?|proverbs?|slang|numbers?|days of the week|months|learn\w*|translat\w*|difference between|hello|goodbye|thank you)\b/i;
/** Even set apart, asking how a thing is said is about the language: "how do you say hello in French please", "what is butterfly in Spanish". */
const SAYING = /\b(?:say|says|saying|call|called|means?|meaning|translat\w*|spell\w*|pronounc\w*|words? for|count to|learn|speak)\b|\bwhat(?:['’]s| is| are)(?:\s+(?!in\b)[\w'’-]+){1,3}\s+in\b|\bwhat\b.*\b(?:is|are)\s+in\b/i;
const IT = /^\W*(?:(?:please|can|could|would|will|you|i|we)\W+)*(?:have|get|say|do|make|put|tell|explain|turn|repeat|redo)\s+(?:me\s+)?(?:it|this|that)(?=\s+(?:in|into|to|for|again|all|one|reel|video|please)\b|[^\w\s]|\s*$)/i;

const VOICE = "(?:read|narrated|spoken|voiced)\\s+(?:out\\s+|aloud\\s+)?(?:to me\\s+)?by";
/**
 * A kind of voice, or somebody who does not read here: the box can choose neither from words. Only where it is set apart, or ends what is
 * asked: "a poem read by a president" and "a girl with a squeaky voice" are what the reel is about.
 */
const KIND = new RegExp(`(?:^|[,;:(]|\\s[-–—]|\\band)\\s*(?:please\\s+)?${VOICE}\\s+(?:an?\\s+(?:[\\w-]+\\s+){0,2}(?:man|woman|lady|girl|boy|guy|bloke|child|kid|person|american|australian|irishman|scot|voice|narrator|robot|celebrity)\\b|(?!an?\\b|the\\b|my\\b|our\\b|your\\b)[a-z]+(?=\\s*(?:please\\b|[,.!?)]|$)))|\\b(?:in|use|using)\\s+an?\\s+(?:[\\w-]+\\s+){1,3}(?:voice|accent)(?=\\s*(?:please\\b|[,.!?)]|$))|\\bwith\\s+an?\\s+(?:[\\w-]+\\s+){1,3}(?:voice|accent),?\\s+please\\b`, 'i');
const QUESTION = /^\W*(?:why|how|what|who|when|where|which|is|are|was|were|does|do|did|should)\b/i;

/**
 * What the notes of `source` ask of the reel itself: { language, narrator, cannot }, each only where there is one. `languages` and
 * `narrators` are those read here. `cannot` is 'language' for one nobody here speaks, or 'voice' for a kind of voice, or a name that is
 * nobody's here: who reads is chosen in the box. Only what is typed in a few words is looked at, never a letter, a file or a link.
 */
export function wishIn(source, { languages = [], narrators = [] } = {}) {
  const asked = (source.notes ?? []).filter((note) => fewWords(note) && !isLink(note)).flatMap((note) => note.split(/(?<=[.?!])\s+/)).map((words) => words.trim()).filter(Boolean);
  const wish = {};
  for (const words of asked) {
    const apart = APART.map((one) => one.exec(words)).find(Boolean), straight = apart ? null : STRAIGHT.exec(words);
    const ofIt = TELLS.test(words) || SENT.test(words) || !IT.test(words) && (SAYING.test(words) || (straight && (!ASKS.test(words) || OF_IT.test(words))));
    const language = ofIt ? null : (apart ?? straight)?.[1].toLowerCase();
    if (language === 'english' || languages.includes(language)) wish.language = language;
    else if (language) wish.cannot = 'language';

    // "how is the shipping forecast read by the BBC" is a question; "why is the sky blue, read by Hugh" is one with a wish after it
    const spoken = QUESTION.test(words) ? /[,;:(].*$/.exec(words)?.[0] ?? '' : words;
    const named = [...narrators, 'peter'].find((name) => new RegExp(`\\b${VOICE}\\s+${name}\\b|\\b(?:in|with|use|using)\\s+${name}['’]?s\\s+voice\\b`, 'i').test(spoken));
    if (named) wish.narrator = named;
    else if (KIND.test(spoken)) wish.cannot ??= 'voice';
  }
  return wish;
}
