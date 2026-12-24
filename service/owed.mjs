// Owed, or only asked for (24 Dec 2026). A school's letter asked for a voluntary £14, and its reel ended "return the form and pay by 1 June". Whoever writes a reel is told to
// keep the two apart (SENT_THEM in writer.mjs), and so is whoever checks it (ONLY_ASKED in facts.mjs). These are the plain rules under both, which cost nothing and never tire. An
// amount is one that is only asked for by the sentence it stands in, so a bill in the same letter is left alone; and what they find is only a question to whoever has the last
// word, who reads the letter too. Where that still leaves the order in, and the letter says in so many words that it is voluntary, the reel is made to say so (chosenIn).

const UNITS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const NUMBER = [...UNITS, ...TENS, 'hundred', 'thousand'].join('|');
const SPELT = new RegExp(`\\b((?:(?:a|${NUMBER}|and)[ -])*(?:${NUMBER})) pounds?(?: (?:and )?((?:${[...UNITS, ...TENS].join('|')})(?:[ -](?:${UNITS.slice(1, 10).join('|')}))?)(?: pence)?(?! pounds?))?`, 'g');
const spelt = (words) => {
  let sum = 0, part = 0;
  for (const word of (words ?? '').split(/[ -]/)) {
    if (UNITS.includes(word)) part += UNITS.indexOf(word);
    else if (TENS.includes(word)) part += (TENS.indexOf(word) + 2) * 10;
    else if (word === 'hundred') part = (part || 1) * 100;
    else if (word === 'thousand') { sum += (part || 1) * 1000; part = 0; }
  }
  return sum + part;
};
/** The amounts of money in `words`, in pence: "£14.00", "14 pounds" and "fourteen pounds" are one. */
export function amountsIn(words) {
  const text = String(words ?? '').toLowerCase(), digits = (pounds, pence) => Number(pounds.replaceAll(',', '')) * 100 + Number(pence ?? 0);
  return new Set([...[...text.matchAll(/£ ?(\d[\d,]*)(?:\.(\d\d))?/g), ...text.matchAll(/\b(\d[\d,]*)(?:\.(\d\d))? pounds?\b/g)].map((found) => digits(found[1], found[2])), ...[...text.matchAll(SPELT)].map((found) => spelt(found[1]) * 100 + spelt(found[2]))]);
}

const sentences = (text) => String(text ?? '').split(/(?<=[.!?])\s+|\n\s*\n/).map((one) => one.replace(/\s+/g, ' ').trim()).filter(Boolean);
// How a paper says that money is only asked for: in so many words, and more softly
const SO_SAID = /\b(?:voluntary|optional|donations?|donate|(?:suggested|recommended) (?:amount|sum|contribution|gift)|(?:no|under no|without) obligation|not obliged|entirely up to you|(?:do not|don['’]t) have to (?:pay|give|contribute|buy|take))\b/i;
const SOFTLY = new RegExp(`${SO_SAID.source}|\\b(?:gifts?|appeal|(?:if|should) you (?:wish|would like|['’]d like|feel able|are able|choose)|(?:would be|are|be most) grateful|invited to|invit(?:es?|ing) (?:you|each|every|all)|offer(?:s|ed|ing)?|at your discretion)\\b`, 'i');
const OWED = /\b(?:not (?:a |an )?(?:voluntary|optional)|compulsory|must (?:be paid|pay)|you owe|owed|overdue|outstanding|arrears|amount due|(?:is|are|now|was|were) due|falls due|balance|penalty|fine of|discount(?:ed)?|reduced|liable|debt|invoice|instal?lments?)\b/i;
// And how a reel says that it is a choice
const CHOICE = /\b(?:voluntar(?:y|ily)|optional|donat(?:e|ion|ions)|gifts?|suggest(?:s|ed)?|choose|choice|up to you|not owed|no obligation|(?:not|isn['’]t) a bill|only if|(?:do not|don['’]t|does not|doesn['’]t|need not|needn['’]t|not) have to|(?:do not|don['’]t|no) need|need not|needn['’]t|nobody has to|no one has to|you (?:can|could|may|might)|(?:if|should) you(?:['’]d)? (?:want|like|can|wish|would|choose|decide|are able|feel able|fancy|do want|do not want|don['’]t want))\b/i;
const PAY = /\bpay\b(?! (?:attention|a visit|back what))|\bsend (?:the|your|in the) (?:money|payment|cash)\b/i;

/** The amounts that `text` only asks for: { asked, said }, `said` those of which it says so in so many words, in one sentence with them. */
export function onlyAsked(text) {
  const all = sentences(text), owed = new Set(), asked = new Set(), said = new Set();
  for (const [i, one] of all.entries()) {
    const amounts = amountsIn(one), firm = OWED.test(one), near = [all[i - 1], all[i + 1]].some((other) => other && SO_SAID.test(other) && !OWED.test(other) && !amountsIn(other).size);
    for (const amount of amounts) {
      if (firm) owed.add(amount);
      else if (SOFTLY.test(one) || near) { asked.add(amount); if (SO_SAID.test(one)) said.add(amount); }
      else owed.add(amount);
    }
  }
  // what is asked for once is only asked for wherever its amount stands again without a word of being owed
  const firmly = new Set(all.filter((one) => OWED.test(one)).flatMap((one) => [...amountsIn(one)]));
  const free = (some) => new Set([...some].filter((amount) => !firmly.has(amount)));
  return { asked: free(asked), said: free(said), owed: new Set([...owed].filter((amount) => !free(asked).has(amount))) };
}

/**
 * The lines and captions of reel `raw` that read as an order to pay what `text`, the paper it was made from, only asks for: [{ scene, part, claim, sure }]. Each is judged as it is met: a caption by
 * itself, a line with the rest of its scene. `text` is '' for a photo, whose reel's own words are then all there is to go by. `sure` where the paper says that amount is voluntary.
 */
export function ordersToPay(raw, text = '') {
  const lines = raw.scenes.flatMap((one, i) => [['say', one.say ?? one.caption], ['caption', one.caption]].filter(([, words]) => words).map(([part, words]) => ({ scene: i + 1, part, words })));
  const paper = onlyAsked(text), reel = onlyAsked(raw.scenes.map((one) => one.say ?? one.caption).join('\n\n')), knows = (amount) => paper.owed.has(amount) || paper.asked.has(amount);
  // the paper has the say of its own amounts: "they'll offer the £35 again", of a parking fine, is not an offer
  const [asked, said, owed] = ['asked', 'said', 'owed'].map((kind) => new Set([...paper[kind], ...[...reel[kind]].filter((amount) => !knows(amount))]));
  if (!asked.size) return [];
  return lines.filter(({ words }) => !CHOICE.test(words)).flatMap(({ scene, part, words }) => {
    const amounts = [...amountsIn(words)], one = amounts.filter((amount) => asked.has(amount));
    if (!(one.length || (!amounts.length && !owed.size && PAY.test(words)))) return [];
    return [{ scene, part, claim: words, sure: one.length > 0 && one.every((amount) => said.has(amount)) && amounts.length === one.length }];
  });
}

/** The same lines, as questions to whoever has the last word on the reel's facts (facts.mjs). */
export const askedOf = (orders) => orders.map(({ scene, part, claim }) => ({ scene, kind: 'false', claim, truth: `${part === 'caption' ? 'read alone, this caption' : 'this line'} reads as something they have to pay, and the source only seems to ask for it: if so, it must say here that it is up to them` }));

/** What is put in, where `raw` still orders somebody to pay what `text` says is voluntary: the scenes that change, as mendsOf gives them (facts.mjs). */
export function chosenIn(raw, text) {
  const words = new Map();
  for (const { scene, part, claim, sure } of ordersToPay(raw, text)) {
    if (!sure) continue;
    const one = words.get(scene) ?? words.set(scene, { scene }).get(scene);
    one[part] = `${claim}${/[.!?]$/.test(claim) ? '' : '.'} You don't have to pay it${part === 'caption' ? '' : ': it is up to you'}.`;
  }
  return [...words.values()];
}
