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
const re = (...parts) => new RegExp(String.raw(...parts), 'i');
/** What may stand before a language's name: "in simple Polish", "in Mandarin Chinese", "in Brazilian Portuguese". */
const HOW = String.raw`(?:(?:(?:very|really|nice)\s+)?(?:simple|simpler|easy|plain|basic|clear|everyday|mandarin|brazilian|european|canadian|mexican|castilian|modern)\s+)?`;
const NAMES = [...SPOKEN, ...OTHERS].join('|'), LANGUAGE = `(${NAMES})`, IN = String.raw`in(?:to)?\s+${HOW}${LANGUAGE}\b`, IN_ONE = String.raw`in(?:to)?\s+${HOW}(?:${NAMES})\b`;   // the first keeps which
/** What sets words apart from the question before them. */
const SEP = String.raw`(?:[,;:(]|\s[-–\u2014])\s*(?:and\s+|but\s+)?`;
/** Where a wish ends: at the end, or thanks, or a reader's name after it. "In French, please help" is not one. */
const END = String.raw`(?=[\s,.!?)]*(?:$|:|thanks?\b|thank you\b|ta\b|(?:and\s+)?read by\b))`;

/** Or who it is for, and why: "in Arabic please, my mum does not read English", "in Urdu for my dad". Not "in French for my holiday", which is about the language. */
const PERSON = String.raw`(?:mum|mom|mam|mother|dad|father|nan|nana|gran|granny|grandma|grandad|grandmother|grandfather|grandson|granddaughter|parents|wife|husband|partner|girlfriend|boyfriend|fianc[eé]e?|son|daughter|brother|sister|niece|nephew|aunt|auntie|uncle|cousin|friend|mate|flatmate|housemate|neighbou?r|family|kid|children|carer|nurse|nanny|childminder|au pair|cleaner|builder|gardener|driver|landlord|landlady|lodger|tenant|guest|resident|client|patient|customer|colleague|worker|staff)(?:s|-in-law)?`;
const WHO = String.raw`(?:(?:my|our)\s+(?:[\w-]+(?:['’]s)?\s+){0,2}${PERSON}|him|her|them|she|he|they|we|i|somebody|someone|people)\b`;
const FOR = String.raw`(?=\s*,?\s+(?:please\s+|pls\s+)?(?:for|so(?:\s+that)?|as|because|cos)\s+${WHO}|\s*,\s*${WHO})`;
/** Why, which is about whoever it is for: "she does not speak English" asks nothing about speaking. */
const WHY = re`(?:,\s*|\s(?:as|because|cos|so(?:\s+that)?|please|pls|plz)\s+)${WHO}.*$`;

/** Set apart from the question, it can only be about the reel: after a comma, a dash or a bracket, with "please", or before a colon. */
const APART = [
  re`${SEP}(?:all\s+|spoken\s+)?${IN}(?:,?\s+(?:please|pls|plz)\b)?${END}`,
  re`\b(?:please|pls|plz),?\s+${IN}${END}`,
  re`\b${IN},?\s+(?:please|pls|plz)\b(?:${END}|${FOR})`,
  re`^(?:please\s+)?(?:all\s+)?${IN}(?:\s+please\b(?!\s+help)|\s*(?:[:,.!)]|$))`,
  re`(?:^|${SEP})${LANGUAGE}(?:\s+version)?,?\s+please\b${END}`,
  // before the question, with no comma to say where it stops: "in French how does a volcano work", "French please, how does a volcano work"
  re`^(?:please\s+)?${IN}\s+(?=(?:how|why|what|when|where|who|explain|tell|show)\b)`,
  re`^${LANGUAGE},?\s+(?:please|pls|plz)\b[\s,:-]+(?=(?:how|why|what|when|where|who|explain|tell|show)\b)`,
  re`^\W*(?:i|we)(?:\W+(?:would|d))?\s+(?:like|want|need)\s+(?:it|this|(?:the|a|my)\s+(?:reel|video|film|cartoon))\s+${IN}\s*[,:]`,
  re`\bwith\s+${LANGUAGE}\s+(?:audio|narration|commentary|subtitles)\b${END}`,
  re`^\W*(?:(?:please|can|could|would|will|you|i|we|want|need|like|d|to|have|get|make|do|me|us)\W+)*(?:an?\s+)?(?:[\w-]+\s+)?(?:reel|video|cartoon)\s+${IN}`
];
/** The same in the language itself, as whoever speaks it says it. */
const PLEASE = String.raw`(?=[\s,]*(?:(?:bitte|por favor|per favore|per piacere|graag|alsjeblieft|alstublieft|s['’]il (?:vous|te) pla[iî]t|svp|stp|please)(?:[\s.!?)]*$|\s*[,:]))|[\s.!?)]*$|\s*:)`;
const OWN = Object.entries({ french: 'en\\s+fran[cç]ais', german: 'auf\\s+deutsch', spanish: 'en\\s+(?:espa[nñ]ol|castellano)', italian: 'in\\s+italiano', portuguese: 'em\\s+portugu[eê]s', dutch: 'in\\s+het\\s+nederlands' })
  .map(([language, words]) => [language, re`(?:^|[\s,(])${words}${PLEASE}|^${words}\s*,`]);

/** Said straight on, it is where somebody asks for a thing to be done, and not about the language: "explain mortgages in French", never "explain the subjunctive in Spanish". */
const STRAIGHT = re`\b${IN}(?:${END}|${FOR}|\s+(?=(?:how|why|what|about)\b))`;
const ASKS = /^\W*(?:(?:please|can|could|would|will|you|i|want|need|like|d|to|have|us|we)\W+)*(?:explain|tell|make|give|show|describe|create|the same|a\s+(?:[\w-]+\s+){0,2}(?:reel|video|film|cartoon|story))\b/i;
const OF_IT = /\b(?:words?|phrases?|order|ask for|greet\w*|introduce|write|writing|written|printed|published|sing|sung|songs?|names?|letters?|articles?|cases?|accents?|perfect|sentences?|months|difference between|thank you)\b/i;
/** Grammar, and what is learnt first, is about the language even with a comma before it: "the perfect tense in French please". */
const GRAMMAR = /\b(?:verbs?|(?:pro)?nouns?|adjectiv\w*|adverbs?|prepositions?|tenses?|subjunctive|conditional|imperfect|conjugat\w*|plurals?|genders?|masculine|feminine|dative|accusative|genitive|nominative|grammar|vocabulary|negati(?:on|ves?)|idioms?|proverbs?|slang|swear\w*|alphabet|counting|count|numbers? (?:to|from|up to|one)|days of the week|hello|goodbye)\b/i;
/** "Say it in French", "can you do this one in German for my nan", "I need it in French": it is the reel. */
const IT = re`^\W*(?:(?:please|can|could|would|will|you|i|we)\W+)*(?:have|get|need|want|say|do|make|put|tell|explain|turn|repeat|redo)\s+(?:me\s+)?(?:it|this|that)(?:\s+(?:all|one|reel|video|again))*\s+${IN}(?=\s+(?:(?:for|please|pls|plz)\b|${WHO})|${END.slice(3)}`;

/** "Please can it be in French", "could the reel be in Spanish": the reel is asked for by that name, or with "please"; else it may be the paper they gave. */
const BE = re`^\W*(please\W+)?(?:can|could|would|will|may)\s+(?:it|this|that|(the\s+(?:reel|video|film|cartoon)))\s+(please\s+)?be\s+(?:all\s+)?${IN}(,?\s+(?:please|pls|plz)\b)?(?:${END}|${FOR})`;

/** Asking how a thing is said is about the language too, even set apart: "how do you say hello in French please", "what is butterfly in Spanish". */
const SAYING = /\b(?:say|says|saying|call|called|means?|meaning|translat\w*|spell\w*|pronounc\w*|words? for|count to|speak\w*)\b|\bwhat(?:['’]s| is| are)(?:\s+(?!in\b)[\w'’-]+){1,3}\s+in\b|\bwhat\b.*\b(?:is|are)\s+in\b/i;
/**
 * Help with a language, wherever in the note it is said: a film wholly in French is no help to whoever got a poor mark in it, who would be
 * the one person who could not follow it. So where a note speaks of school or of doing badly, a language is its subject.
 */
const SCHOOL = /\b(?:marks?|grades?|gcses?|a-?levels?|nat(?:ional)?\s?5s?|highers?|revis\w*|homework|exams?|tests?|mocks?|lessons?|teachers?|tutor\w*|class|classes|pupils?|essays?|vocab\w*|coursework|oral|year\s?\d+|topics?|study\w*|studies|learn\w*|help(?:\s+[\w'’]+){0,4}\s+(?:in|with)|please\s+help|rubbish|useless|stuck|struggl\w*|fail\w*|pass|passed|passing|better|worse|good at|bad at|\d+\s+out\s+of)\b/i;
/**
 * Of those, the ones that say somebody is doing badly, or being tested. Any other word of school may be help with the language or no such thing, and
 * nobody can tell: "how do tides work, for my lesson in German please". So the reel is in English, as it was, and its page says how to have the other.
 */
const BADLY = /\b(?:marks?|grades?|gcses?|a-?levels?|nat(?:ional)?\s?5s?|highers?|revis\w*|exams?|tests?|mocks?|vocab\w*|oral|help|rubbish|useless|stuck|struggl\w*|fail\w*|pass|passed|passing|better|worse|good at|bad at|\d+\s+out\s+of)\b/i;
const NAMED_APART = re`${SEP}${IN}(?=\s*(?:[,.!?)]|$))|\b${IN},?\s+(?:please|pls|plz)\b`;
const maybeFor = (words) => {
  if (BADLY.test(words) || IS_IN.test(words) || SAYING.test(words) || GRAMMAR.test(words) || OF_IT.test(words)) return null;
  const one = NAMED_APART.exec(words), language = (one?.[1] ?? one?.[2])?.toLowerCase();
  return language ? { perhaps: language } : null;
};
/**
 * But whoever teaches wants the film in that language, whether they teach volcanoes or French: "how does a volcano work, for my class, in French
 * please" came in English, with no word of why (30 Dec 2026).
 */
const CLASS = re`,?\s*\b(?:(?:for|to|with|tell|show|teach)\s+(?:my|our|the|a)\s+(?:(?!(?:${NAMES})\b)[\w'’-]+\s+){0,2}(?:class|classes|pupils|students|year\s?\d+s?)|for\s+year\s?\d+s?)\b(?!\s+(?:tests?|exams?|mocks?|homework|assessment|project|coursework|(?:is|are|has|have|was)\b))`;
const TEACHER = /\b(?:(?:i\s+am|i['’]?m|as)\s+an?\s+(?:[\w-]+\s+){0,2}(?:teacher|tutor|teaching assistant)|i\s+teach)\b/i;
/**
 * What they were sent is in that language, and they may not know it: "my letter is in French, please explain it", "explain this letter in
 * German". Explained in that very language is worse than in none that was asked for, so the first is left alone, and the second, which may
 * mean either, is made as it would have been, and its page says how to have the other (`perhaps`).
 */
const IS_IN = re`\b(?:is|are|was|were|be|written|comes?|came)\s+(?:all\s+)?${IN}`;
const SENT = re`\b(?:letter|e-?mail|text|message|form|bill|contract|lease|page|website|article|document|paper|leaflet|booklet|report|notice|sign|label|menu|note|instruction|manual|book|poem|song|film|lesson|class)(?:s|es)?(?:\s+[\w'’-]+){0,4}\s+${IN}`;
/** Nothing is asked for in it, only told: "I was sent a contract, in French". */
const TELLS = /^\W*(?:i|we|my|our|he|she|his|her|they|their|it|there)\b(?!\W*(?:want|need|would|d|wish)\b)/i;

const VOICE = String.raw`(?:read|narrated|spoken|voiced)\s+(?:out\s+|aloud\s+)?(?:to me\s+)?by`;
/** Set apart too: "a poem read by a president", "my story was read by Emma, my teacher" and "read by George at a funeral" are what the reel is about. */
const READ_BY = String.raw`(?:^|[,;:(]|\s[-–\u2014]|\band|\b${IN_ONE}|\b(?:have|get|make|want|like|need)\s+(?:it|this|that))\s*(?:please\s+)?${VOICE}\s+`, NAMED = String.raw`(?=\s*(?:please\b|${IN_ONE}|[,.!?):]|$))`;
/** Where a sentence ends, or the question starts after it. */
const LAST = String.raw`(?=[\s,]*(?:please\b[\s.!?)]*)?(?:$|:)|[\s.!?)]*$)`;
/** Somebody known by more than one name, who does not read here: "read by David Attenborough". Never where more is told after it ("a poem, read by Seamus Heaney, about digging"). */
const KNOWN = re`${READ_BY}(?!an?\b|the\b|my\b|our\b|your\b|his\b|her\b|their\b|some\w*|every\w*|heart\b)[a-z][\w'’-]*(?:\s+[a-z][\w'’-]*){1,2}${LAST}|\b(?:in|use|using)\s+(?!an?\b|the\b|my\b|our\b|your\b|his\b|her\b|their\b|some\w*|every\w*)(?:[a-z][\w'’-]*\s+){0,2}[a-z][\w-]*['’]s?\s+voice${LAST}`;
/** A kind of voice, by itself or after the question: "Female voice please", "with a female voice". */
const A_VOICE = re`(?:^|[,;:(]|\s[-–\u2014])\s*(?:and\s+)?(?:(?:an?\s+)?(?:[\w'’-]+\s+){1,2}(?:voice|accent),?\s+please\b|(?:with|in)\s+an?\s+(?:[\w'’-]+\s+){1,3}(?:voice|accent)\b)${LAST}`;
/**
 * The same with no comma before it, after a question of what does what: "why do cats purr with a female voice", "why do cats purr read by David Attenborough". Never where the
 * question is about voices or reading.
 */
const ASKS_WHY = /^\W*(?:why|how|when|where|what)\s+(?:do|does|did|can|should)\b/i, OF_VOICES = /\b(?:speak\w*|spoke\w*|talk\w*|sing\w*|sang|sound\w*|say\w*|said|act\w*|voices?|accents?|read\w*|hear\w*|poems?|books?|stor(?:y|ies)|robots?|people|person|men|women|man|woman|actors?|i|we|have|has|get|be)\b/i;
const AFTER = re`\s(?:${VOICE}\s+(?!heart\b)(?:an?\s+)?[a-z][\w'’-]*(?:\s+[a-z][\w'’-]*){0,2}|(?:with|in)\s+(?:an?\s+(?:[\w'’-]+\s+){1,2}(?:voice|accent)|(?:[a-z][\w'’-]*\s+){0,2}[a-z][\w-]*['’]s?\s+voice))[\s,]*(?:please\b)?[\s.!?)]*$`;
/** A kind of voice, or somebody who does not read here: the box can choose neither from words. */
const KIND = re`${READ_BY}(?:an?\s+(?:[\w-]+\s+){0,2}(?:man|woman|lady|girl|boy|guy|bloke|child|kid|person|american|australian|irishman|scot|voice|narrator|robot|celebrity)\b|(?!an?\b|the\b|my\b|our\b|your\b|heart\b)[a-z]+${NAMED})|\b(?:in|use|using)\s+an?\s+(?:[\w-]+\s+){1,3}(?:voice|accent)(?=\s*(?:please\b|[,.!?)]|$))|\bwith\s+an?\s+(?:[\w-]+\s+){1,3}(?:voice|accent),?\s+please\b`;
const reads = (name) => re`${READ_BY}${name}${NAMED}|\b(?:in|with|use|using)\s+${name}['’]?s\s+voice\b|(?:^|[,;:(]|\s[-–\u2014])\s*${name},?\s+please\b${LAST}`;
const QUESTION = /^\W*(?:why|how|what|who|when|where|which|is|are|was|were|does|do|did|should)\b/i;

/** Why a thing they saw is in French is no wish for it, and nor is what a number is called there: "why is this video in French", "why is 99 so long in French". */
const THERE = re`\d|\b(?:this|that|it|these|they)\s+(?:[\w-]+\s+){0,4}${IN_ONE}`;
/** Set apart, with who it is for after it: "how does it work, in Welsh, for my carer", "in Polish please my neighbour cannot read English". */
const FOR_THEM = [re`${SEP}${IN}${FOR}`, re`\b${IN},?\s+(?:please|pls|plz)\s+${WHO}`];
/** "What is a smart meter in Punjabi please for my dad" is a wish, or asks for the word: what a thing is, asked with "please" and who for. */
const THING = re`\bwhat(?:['’]s| is| are)\s+(?:an?|the)\s+(?:(?!in\b)[\w'’-]+\s+){1,3}${IN},?\s+(?:please|pls|plz)\b${FOR}`;
/** Asked straight on of something else than the language, a question may be about it or for it: "how do planes fly in French", "tides (French)". */
const MAYBE = re`(?:\b${IN}|\(\s*(?:in\s+)?${LANGUAGE}\s*\))[\s.!?)]*$`;

/** A language's name and no more, after a question about something else: "How does a volcano work? French". After "What do they speak in Belgium?" it is an answer. */
const ALONE = re`^${LANGUAGE}[\s.!]*$`, ABOUT_TONGUES = re`\b(?:languages?|${NAMES})\b`;
const aloneAfter = (before, words) => (before?.endsWith('?') && !SAYING.test(before) && !OF_IT.test(before) && !ABOUT_TONGUES.test(before) ? ALONE.exec(words)[1].toLowerCase() : null);

/** With no comma, as it is typed on a phone: "how do boilers work French please". Not "how do I learn French please", which is about it. */
const LAST_WORD = re`(?<!\b(?:learn|learning|speak|speaks|speaking|study|studying|teach|teaching|improve|understand|know|read|write|in|is|are|was|be|being|like|love|about|from|of|to|with|and|or|the|a|an|my|your|some|better|good|than|not|into|for|people)\s+)(?<=\w\s+)${LANGUAGE}\s+(?:please|pls|plz)\b${END}`;

/** The language that `words`, a sentence of a note, ask for the reel to be in, or null; `{ perhaps }` where that may be the language of what they were sent, `unsure` too where it may be what they ask about. */
function languageIn(words) {
  const be = BE.exec(words);
  if (be) return be[1] || be[2] || be[3] || be[5] ? be[4].toLowerCase() : { perhaps: be[4].toLowerCase() };
  if (TELLS.test(words) || IS_IN.test(words)) return null;
  const sent = SENT.exec(words);
  if (sent) return ASKS.test(words) ? { perhaps: sent[1].toLowerCase() } : null;
  const it = IT.exec(words);
  if (it) return it[1].toLowerCase();
  const what = words.replace(WHY, ''), thing = THING.exec(words);
  if (thing && !GRAMMAR.test(what) && !OF_IT.test(what)) return { perhaps: thing[1].toLowerCase() };
  if (SAYING.test(what) || GRAMMAR.test(what)) return null;
  const apart = APART.map((one) => one.exec(words)).find(Boolean);
  if (apart) return apart[1].toLowerCase();
  const own = OWN.find(([, said]) => said.test(words));
  if (own) return own[0];
  if (OF_IT.test(words)) return null;
  const them = FOR_THEM.map((one) => one.exec(words)).find(Boolean);
  if (them) return them[1].toLowerCase();
  if (ASKS.test(words)) return STRAIGHT.exec(words)?.[1].toLowerCase() ?? null;
  const maybe = THERE.test(words) ? null : MAYBE.exec(words), one = (maybe?.[1] ?? maybe?.[2])?.toLowerCase();
  if (SPOKEN.includes(one)) return { perhaps: one, unsure: true };
  // "what counts as rude in Japanese" is about Japanese; "how does a volcano work in Urdu" is not about Urdu, and came in English with nothing said (30 Dec 2026)
  if (one && !/^\W*(?:what|who|which|when|where)\b/i.test(words)) return one;
  const last = LAST_WORD.exec(words)?.[1].toLowerCase();
  return last ? { perhaps: last } : null;
}

/**
 * What the notes of `source` ask of the reel itself: { language, perhaps, narrator, cannot }, each only where there is one. `languages` and
 * `narrators` are those read here. `cannot` is 'language' for one nobody here speaks, or 'voice' for a kind of voice, or a name that is
 * nobody's here: who reads is chosen in the box. `perhaps` is a language that may have been asked for, or may be that of their letter. Only what is typed in a few words is looked at, never a letter, a file or a link.
 */
export function wishIn(source, { languages = [], narrators = [] } = {}) {
  const wish = {};
  for (const note of (source.notes ?? []).filter((one) => fewWords(one) && !isLink(one))) {
    const school = SCHOOL.test(note), teaches = school && (CLASS.test(note) || TEACHER.test(note));
    const said = note.split(/(?<=[.?!])\s+/).map((one) => one.trim()).filter(Boolean);
    for (const [at, words] of said.entries()) {
      const asked = school && !teaches ? (BADLY.test(note) ? null : maybeFor(words)) : ALONE.test(words) ? aloneAfter(said[at - 1], words) : languageIn(teaches ? words.replace(CLASS, '') : words) ?? (teaches ? maybeFor(words) : null), language = asked?.perhaps ?? asked;
      if (language === 'english' || languages.includes(language)) { if (!asked.perhaps) wish.language = language; else if (language !== 'english') wish.perhaps = language; }
      else if (language && !asked.unsure) wish.cannot = 'language';   // of one that nobody may have asked for, nothing is said

      // "how is the shipping forecast read by the BBC" is a question; "why is the sky blue, read by Hugh" is one with a wish after it
      const straight = ASKS_WHY.test(words) ? AFTER.exec(words) : null, after = straight && !OF_VOICES.test(words.slice(0, straight.index)) ? `,${straight[0]}` : '';
      const spoken = TELLS.test(words) ? '' : after || (QUESTION.test(words) ? /[,;:(].*$/.exec(words)?.[0] ?? '' : words);
      const heard = spoken.toLowerCase(), named = [...narrators, 'peter'].find((name) => heard.includes(name) && reads(name).test(spoken));   // a pattern for each of forty names was 0.4 s to make for the first who asked
      if (named) wish.narrator = named;
      else if ([KIND, KNOWN, A_VOICE].some((one) => one.test(spoken))) wish.cannot ??= 'voice';
    }
  }
  return wish;
}
