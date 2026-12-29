// A line as the voice is given it: the figures it would stumble over are put in words. Asked to read "Call 999 now", Peter
// said "nine hundred and" something, "0800 111 999" came out as a jumble, "2½ tablets" as "two half tablets", and -5°C lost
// its minus; and at "Pay £212.40 by 10 January, or the bailiffs may come" Peter stopped dead after a word (24 Dec 2026). What is on the screen stays as it was written. Only for English, and for the free voices. Pure: no clock.
import { figuresSaid, inWords } from '../src/figures.js';

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const NTH = { 1: 'first', 2: 'second', 3: 'third', 5: 'fifth', 8: 'eighth', 9: 'ninth', 12: 'twelfth', 20: 'twentieth', 30: 'thirtieth' };
const nth = (n) => NTH[n] ?? (n > 20 ? `${inWords(n - (n % 10))}-${nth(n % 10)}` : `${inWords(n)}th`);

/** One group of a phone number: "0800" is "oh eight hundred", "111" "one one one". */
const group = (digits) => (/^0[1-9]00$/.test(digits) ? `oh ${inWords(Number(digits[1]))} hundred` : [...digits].map((d) => (d === '0' ? 'oh' : inWords(Number(d)))).join(' '));
/** A phone number, with a breath between its groups: as they are written, or five and then threes where it is all run together. */
const rung = (number) => {
  const groups = number.split(/[ -]+/);
  return (groups.length > 1 || number.length < 7 ? groups : number.match(/^.{5}|.{1,3}/g)).map(group).join(', ');
};

const HALVES = { '½': 'a half', '¼': 'a quarter', '¾': 'three quarters', '⅓': 'a third', '⅔': 'two thirds', '⅛': 'an eighth' };
const SLASHED = { '1/2': '½', '1/4': '¼', '3/4': '¾', '1/3': '⅓', '2/3': '⅔', '1/8': '⅛' };
const UNITS = { mph: 'miles an hour', 'km/h': 'kilometres an hour', km: 'kilometres', cm: 'centimetres', mm: 'millimetres', kg: 'kilograms', ml: 'millilitres', kWh: 'kilowatt hours', 'm²': 'square metres' };
const POWERS = { '²': 'squared', '³': 'cubed' };
const LOW = '₀₁₂₃₄₅₆₇₈₉', RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const COINS = { '£': ['pound', 'pence'], $: ['dollar', 'cents'], '€': ['euro', 'cents'] };
/** Whose dollars, where it is written: "C$180" was read "Cone hundred and eighty dollars" (25 Dec 2026). */
const WHOSE = { US: 'US', C: 'Canadian', CA: 'Canadian', A: 'Australian', AU: 'Australian', NZ: 'New Zealand', HK: 'Hong Kong', S: 'Singapore', SG: 'Singapore' };
const THEIRS = `(?<![\\p{L}\\d$])(?:${Object.keys(WHOSE).join('|')})(?=\\$)`;
const SIZES = { k: 'thousand', m: 'million', bn: 'billion', tn: 'trillion' };
/** What is so many pounds: a £60 penalty is "a sixty pound penalty". */
const COSTS = 'bill|cap|charge|coin|deposit|discount|fee|fine|gift|grant|limit|loan|note|payment|penalty|prize|refund|reward|ticket|voucher';
/** A tax code, in a line that speaks of one (1500L is a tank anywhere else): two listeners in two heard "1227L" where Peter was given 1257L (29 Dec 2026). "Twelve fifty-seven L", as people say theirs. */
const TAX_CODE = /(?<![\p{L}\d£$€.,])([SC]?)([1-9]\d)(\d\d)([LMNT])(?![\p{L}\d])/gu;
const taxCode = (_, whose, first, last, letter) => `${whose && `${whose} `}${inWords(Number(first))} ${last === '00' ? 'hundred' : `${last < 10 ? 'oh ' : ''}${inWords(Number(last))}`} ${letter}`;
/** A sum of money as it is said: "two hundred and twelve pounds forty", "two point three million pounds". */
function money(whose, sign, whole, part, size, of) {
  const [coin, small] = COINS[sign], one = whose ? `${WHOSE[whose]} ${coin}` : coin, n = Number(whole.replace(/,/g, ''));
  if (size || (part && part.length !== 2)) return `${figuresSaid(whole)}${part ? ` point ${[...part].map((d) => inWords(Number(d))).join(' ')}` : ''}${size ? ` ${SIZES[size.toLowerCase()] ?? size}` : ''} ${one}s`;
  if (n === 0 && part) return `${inWords(Number(part))} ${small}`;
  const pence = part && part !== '00' ? ` ${part.startsWith('0') ? `and ${inWords(Number(part))} ${small}` : inWords(Number(part))}` : '';
  return `${inWords(n)} ${one}${n === 1 || (of && !pence) ? '' : 's'}${pence}`;
}

/** What may come after a number that is rung, or a time: the end of the words about it, or a small word, never a thing there are that many of. */
const ENDS = '(?=\\s*(?:$|[.,;:!?)"”]|[-–] ))|(?=\\s+(?:or|and|if|from|to|for|now|at|on|in|with|when|free|before|after|as|so|but|instead|straight|until|then|because|unless|while|any|every|each|today|tonight|tomorrow|sharp|emergency|is|this|that)\\b)';
const RUNG = new RegExp(`\\b((?:ring|rang|ringing|call|calling|called|dial|dialling|phone|phoning|contact|NHS|police (?:are )?on|text(?: \\S+){0,2} to|(?:ring|call|phone|contact|get)\\b[^.!?\\d]{0,40} on)\\s+)(\\d{3,6}|116 \\d{3})(?![\\d%]|[.,]\\d)(?:${ENDS})`, 'gi');
/**
 * What may not come after the second figure of "£12 to 15", or it is a number of something and no money: "£500 to 14 families" was read as five hundred pounds to fourteen
 * pounds families, and "£60 - 14 days to pay it" as sixty pounds to 14 days (25 Dec 2026). Only what is known to be counted, with a word or two before it that say which: a rule that took
 * every word ending in s spoilt "£70 to 130 fines", "a £90 to 120 gas bill" and "£12 to 15 covers the coach", all read right without it. Nor may it be a thing that
 * has a price itself (tickets, lessons, homes), or whoever a price list names (£8 to 12 adults, £4 to 6 children).
 */
const COUNTED = 'people|families|households|men|women|parents|carers|residents|tenants|patients|'
  + 'workers|employees|volunteers|teachers|nurses|builders|friends|neighbours|customers|winners|applicants|claimants|teams|schools|clubs|charities|groups|'
  + 'villages|towns|councils|countries|minutes|hours|days|weeks|months|years|times|olds|reels';
const WHICH = 'million|thousand|very|more|other|different|local|lucky|primary|secondary|poor|poorer|young|older|disabled|hungry|needy|struggling|small|single|low-income|working|calendar|new|year';
const NOT_COUNTED = `(?! ?(?:%|per ?cent\\b)|-(?:year|month|week|day|hour|mile)| of (?:us|you|them|(?:the|our|your|their|his|her|its|my) (?:${COUNTED}))\\b| ?(?:am|pm)\\b`
  + `|(?: (?:${WHICH})){0,2} (?:${COUNTED})\\b(?!['\u2019]| (?:discount|ticket|pass|fee|fare|rate|voucher|price|menu|out|off|away)s?\\b)| (?:${MONTHS})\\b(?! (?:bank|half|sale)))`;
const TIME_WORD = '(?:by|until|till|before|after|about|around)';

/** What a sum is paid by, as a letter writes it: "£73.90pw" was read as seventy-three pounds and then point ninety p w (25 Dec 2026). "pm" only where it stands on the sum, as "£5 pm" may be a time. */
const EVERY = { pw: 'a week', 'p/w': 'a week', pcm: 'a month', pm: 'a month', 'p/m': 'a month', ph: 'an hour', 'p/h': 'an hour', pa: 'a year', 'p.a.': 'a year', 'p/a': 'a year' };
/** What is measured, or counted in days: straight after a number it says that it is no year. "Your loan is 1250 pounds" was "twelve fifty pounds", which is heard as £12.50 (25 Dec 2026), and "1250 units of insulin" as twelve and a half (26 Dec 2026). */
const MEASURES = 'degrees|metres?|miles?|kilometres?|centimetres?|millimetres?|litres?|millilitres?|grams?|kilograms?|feet|foot|yards?|pounds?|dollars?|euros?|milligrams?|micrograms?|(?:international )?units?|IU|kcal|kilocalories|kilojoules|calories|watts|volts|steps|words|minutes|hours|days|weeks|months|years|times';
const MEASURED = new RegExp(`^ ?(?:°|(?:${MEASURES}|Celsius|Fahrenheit|Kelvin|centigrade)\\b)`, 'i');
/**
 * A year is said as one only where something says that it is one, and every other number whole. It was the other way round, with a list of what is owed or taken, and no such list ends: "The bill is 1250",
 * "They want 1350" and "Take 1250 in the morning" were still "twelve fifty", which is heard as £12.50 or as twelve and a half (26 Dec 2026). A year said whole is only slow.
 */
const YEAR_AFTER = new RegExp(`(?:\\d ?/ ?|\\b(?:in|since|circa|then came|years?(?: (?:was|is|of))?|(?<!\\bis )ending|AD|born|died|spring|summer|autumn|winter|christmas|easter|early|late|mid|during|copyright|act|act of|regulations|(?:${MONTHS}|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\\.?),? )$`, 'i');
const YEAR_BEFORE = /^ (?:AD|BCE?|CE|prices|wages|levels)\b/;
/** What may stand before a year and before a sum: a year, unless money or a dose is spoken of. */
const MAY_BE = /(?:^|[.!?:(,] ?|[-\u2013] ?|["'\u2018\u201c]|\b(?:by|before|after|until|till|from|to|and|or|between|of|around|about|than|the|on|for|(?:an?|the|this|that|his|her|its|their|our|my)(?: [a-z]+)?) )$/i;
const TIME_FROM = /\b(?:by|before|after|until|till|from|between|than) $/i;
const OF_MONEY = new RegExp(`\\b(?:ow(?:e|es|ed|ing)|(?:re)?pay(?:s|ing|ments?)?|(?:re)?paid|costs?|charg(?:e|es|ed|ing)|fined|fines? (?:is|was|of)|earn(?:s|ed)?|balance|total|amount|sum|loan|rent|mortgage|deposit|refund|debt|arrears|bills?|price|worth|bonus|salary|wages?|savings|benefits?`
  + '|transfer(?:red)?|send|sent|want(?:s|ed)?|ask(?:s|ed|ing)? for|get(?:s|ting)?|got|give[ns]?|receiv(?:e|ed)|add(?:s|ed)?|dose|dosage|take[ns]?|taking|took|swallow|inject(?:ed)?|tablets?|insulin|reading|meter|used?|go(?:es)? (?:up|down)|went (?:up|down)|r[io]se[ns]?|fell|cut|reduced|raised|increased?)\\b[^.!?]*$', 'i');
const A_SUM = /^ (?:(?:is|was|are) (?:due|owed|what|how|the (?:amount|total|sum|most|least))|due|owed|owing|extra|more|less|left|in total|altogether|(?:that |which )?(?:you|we|they|i|he|she)\b)/i;
/** "The 1250 you owe" is a sum, but "From 1933 they wore" and "By 1969 they had" are years. */
const WHOEVER = /^ (?:you|we|they|i|he|she)\b/i;
const EVERY_SO_OFTEN = /^ (?:(?:once |twice |(?:three|four) times )?(?:an?|per|each|every) (?:day|night|week|fortnight|month|year|hour)|(?:a|per) (?:person|head))\b/i;
/** A year near this one is a year ("There is no 2026 increase", "Council tax bill 2026 to 2027"), unless a sum stands straight before it. */
const NEAR_NOW = /^20[2-4]\d$/, AND_ON = /^ ?(?:to|and|or|[-\u2013]) ?20\d\d\b/;
const SUM_BEFORE = /\b(?:(?:owe[sd]?|(?:re)?pay|(?:re)?paid|costs?|charged?|want(?:s|ed)?|transfer|send|sent|takes?|have|has|get|got|give|dose|inject|holds?|counted)(?: (?:you|us|them|me|him|her|it|about|around|only|just|another|over|nearly|still|back))*|(?:comes?|came|up|down|adds?|amounts?) to|(?:total|balance|amount|sum|bill|price|rent|dose|reading|loan|debt|fine|cost)(?: (?:is|was|of)|:)) $/i;
/** By when, but not by how much. */
const BY_WHEN = /\b(?:by|before|after|until|till) $/i, CHANGED = /\b(?:r[io]s(?:e[ns]?|ing)|fell|falls?|cut|reduced|raised|increas(?:e[sd]?|ing)|(?:go(?:es)?|went|gone) (?:up|down)|beat|won|lost) by $/i;
function isAYear(n, before, after) {
  if (YEAR_AFTER.test(before) || YEAR_BEFORE.test(after)) return true;
  if (NEAR_NOW.test(n)) return AND_ON.test(after) || TIME_FROM.test(before) || !SUM_BEFORE.test(before);
  if (BY_WHEN.test(before)) return !CHANGED.test(before);
  if (/\bout of $/i.test(before) || (A_SUM.test(after) && !(/\bfrom $/i.test(before) && WHOEVER.test(after)))) return false;
  if (EVERY_SO_OFTEN.test(after) && !TIME_FROM.test(before)) return false;
  return MAY_BE.test(before) && !OF_MONEY.test(before) && !new RegExp(`^ (?:${COSTS})\\b`).test(after);
}
/** The numbers of a service, which are rung: they are said figure by figure above, where the words show it. */
const SERVICE = '999|988|911|1(?:01|05|11|12|16|59)';
/** What there are so many of, straight after its number: known words only, as any word that ends in s took "Error 404 means" and "Room 204 has" for sums. */
const MANY = `${COUNTED}|children|passengers|letters|characters|pages|stairs|seats|dogs|birds`;
const SO_MANY = ` (?:${MANY}|${MEASURES}|hundred|thousand|million|billion|to \\d+)\\b`;
/** There are that many of them: but what may be a year is said as one, "From 1 April 2026 customers will pay more" (and 1500 people are "fifteen hundred people" either way). */
const PEOPLED = new RegExp(`^ (?:${MANY})\\b`, 'i');
/** What a year stands after: "In 1945 people danced", "In 1990 dollars". A month too, but not before money ("In June 1480 pounds is due"), and before people By and the like where it opens a sentence ("By 1350 people were dying", but "used by 1250 people"). */
const IN = /\b(?:in|since) $/i, IN_A_MONTH = new RegExp(`\\b(?:${MONTHS}) $`), BY = /\b(?:By|Before|After|Until|From) $/, MONEY = /^ ?(?:pounds?|dollars?|euros?)\b/i;
/**
 * A number that is a name, said figure by figure: a code, the end of an account's number, a room, a bus, a PO box. Given figures, Peter had "account ending 4821" as 42021 at every reading and "Room 204" as
 * two out of four (25 Dec 2026). Not what there are so many of (a room 200 metres long), nor a year (a contract that ends in 2027, the year ending 2027); and "number 180" is one hundred and eighty, though not number 4821.
 */
const NAMED = new RegExp('(?<=\\b(?:(?:card|account|number)\\b[^,.!?\\d]{0,20} ending(?: in| with)?|(?<!year )ending(?! (?:19|20)\\d\\d\\b)|ends in(?! (?:19|20)\\d\\d\\b)|(?<!\\ba )flat|form(?= \\d{4}\\b)'
  + '|account|box|bus|channel|code|error|extension|flight|model|platform|quote|quoting|reference|ref|room|route|text|type|PIN|(?:code|PIN|reference|extension) is'
  + `|number is(?= (?:988|000)\\b)|(?:number|number is|numbered|No\\.)(?= (?:(?:${SERVICE})\\b|(?!\\d000\\b)\\d{4}|\\d{3} \\d{3}))) )\\d{3,}(?: \\d{3,})*`
  + '(?![\\d%£$€\\p{L}/-]|[.,:]\\d| \\d| (?:mg|mcg|g|m|l|lb|lbs|oz|ft|W|kW|V|Hz|MB|GB|TB)\\b|' + SO_MANY + ')', 'giu');
/**
 * A plain number from a hundred up, a year among them. Given figures, Peter had 14 of 40 lines wrong, most of them the same way at every reading: "Only 180 are left" was "Only ATR left",
 * "190 degrees" 90, "206 bones" 26, "1,665." one, "born in 1809." cut short at eighteen; given words he had all 40 right, twice, to two listeners. Below a hundred, with a point or a per cent, he had every one right as it is written (25 Dec 2026).
 * Never a service's (SERVICE), unless there are that many people, one beside another (1800 555 0190), or one with a short word for a measure on it.
 */
const PLAIN = new RegExp(`(?<![\\d.,:/£$€\\p{L}-]|\\d )(?!(?:${SERVICE})\\b(?!${SO_MANY}))`
  + '([1-9]\\d{0,2}(?:,\\d{3})+|[1-9]\\d{2,3})(?![\\d%£$€\\p{L}/-]|[.,:]\\d|\\) \\d{3}[ -]\\d| \\d| (?:mg|mcg|g|m|l|lb|lbs|oz|ft|W|kW|V|Hz|MB|GB|TB)\\b)', 'giu');
const MONTH_NAMES = MONTHS.split('|');
/** A day written 31/12, or 31/12/2026: only one past the twelfth, as 3/4 is the third of April to one reader, the fourth of March to an American, and three quarters of a cup (25 Dec 2026). */
const SLASHED_DAY = new RegExp(`(?<![\\d/.])(?:(1[3-9]|2\\d|3[01])\\/(0?[1-9]|1[0-2])\\/((?:19|20)?\\d\\d)|(?<=\\b(?:due|on|by|until|till|before|since|from) )(?!24\\/7)(1[3-9]|2\\d|3[01])\\/(0?[1-9]|1[0-2]))(?![\\d/%])`, 'giu');

/** Plain number `n` in words, by what stands `before` and `after` it: so many of something, a time after nine at night ("arrive by 2130"), or else as a year is said. */
function counted(n, before, after) {
  const whole = () => inWords(Number(n.replace(/,/g, ''))), late = /^(?:1[5-9]|20)\d\d$/.test(n), old = /^1[0-4]\d\d$/.test(n);
  const dated = IN.test(before) || (IN_A_MONTH.test(before) && !MONEY.test(after));
  if (MEASURED.test(after) && !(late && dated)) return whole();
  if (PEOPLED.test(after) && !late && !(old && (dated || BY.test(before)))) return whole();
  if (/^2[1-3][0-5][1-9]$|^2[1-3][1-5]0$/.test(n) && /\b(?:at|by|from|until|till|before|after) $/i.test(before)) return time(n.slice(0, 2), n.slice(2));
  if (/^2[1-3]00$/.test(n) && /\b(?:at|by|from|until|till|before|after) $/i.test(before)) return `${inWords(Number(n.slice(0, 2)))} hundred`;   // the hour, or the year
  if (/^(?:1\d|20)(?!00)\d\d$/.test(n) && !isAYear(n, before, after)) return whole();
  return /^10[1-9]\d$/.test(n) ? `ten ${inWords(Number(n.slice(2)))}` : figuresSaid(n);
}

/**
 * A website's address, or the end of an e-mail's. Given one as it is written, Peter left out every dot, seven addresses of seven: "Check it on gov.uk before you pay" was heard as "on Gov, you keep before
 * you pay", and "www.gov.uk" as "WWWK". Given "dot" in words he had all seven right (29 Dec 2026). Only the endings here, so that a file (README.md) or a name (Node.js) is none.
 */
const ENDINGS = 'com|org|net|info|io|co|gov|edu|uk|eu|ie|scot|wales|pro|app|dev|shop|online|top|xyz|ly';
const SITE = new RegExp(`(?<![\\p{L}\\d./-])(?:https?:\\/\\/)?(?:www\\.)?([a-z\\d][a-z\\d-]*(?:\\.[a-z\\d-]+)*\\.(?:${ENDINGS}))(?![\\p{L}\\d@-]|\\.[\\p{L}\\d])((?:\\/@?[a-z\\d-]+)*)(?:\\/(?![?#_~]))?`, 'giu');
/** An ending by itself, as advice about scams has it: "The real ones end in .gov.uk". */
const ENDING = new RegExp(`(?<=^|[\\s("'\u2018\u201c])\\.((?:(?:co|org|gov|nhs|ac|police)\\.)?(?:${ENDINGS}))(?![\\p{L}\\d@/-]|\\.[\\p{L}\\d])`, 'gu');
/** What stands before the @ of an e-mail's address, and the @, which Peter ran together with what stood round it ("jane.smith@citizensadvice" was heard as "jane.smisessesandsadvice", 29 Dec 2026). */
const BOX = /(?<![\p{L}\d._-])([a-z\d_-]+(?:\.[a-z\d_-]+)*)@(?=[a-z\d-]+\.[a-z\d])/giu;
/** A full stop with no space after it, where the next sentence opens on a word that is an ending too ("on the bill.Info on your rights"): no address, but for GOV.UK. */
const NO_SPACE = /[\p{Ll}\d]\.\p{Lu}[^.]*$/u;
/** The names in an address that are said letter by letter, and the figures one opens with, which are rung: 111.nhs.uk. */
const LETTERS = /\b(?:uk|eu|ie|io|nhs|bbc|rspca|rspb|nspcc)\b/gi, FIGURES = /^\d{3}(?= dot )/;
const dotted = (name) => name.replace(/\bGOV\b/g, 'gov').replaceAll('.', ' dot ').replace(LETTERS, (part) => part.toUpperCase()).replace(FIGURES, rung);
const site = (all, name, path) => (NO_SPACE.test(name) && !/^gov\.uk$/i.test(name) ? all : `${dotted(name)}${path.replaceAll('/', ' slash ').replaceAll('@', 'at ')}`);
const withDots = (say) => say.replace(BOX, (_, box) => `${dotted(box)} at `).replace(SITE, site).replace(ENDING, (_, name) => `dot ${dotted(name)}`);

/** `say` with what the voice stumbles over in words: every plain number too, unless not `plain`, as for Kokoro, which nobody has heard stumble over one, and a website's address (`sites`) for Peter alone too. A line with none of them in it comes back as it is. */
export function asRead(say, { plain = true, sites = plain } = {}) {
  if (sites) say = withDots(say);
  if (!/[\p{N}]/u.test(say)) return say;
  return (plain && /\bcodes?\b/i.test(say) ? say.replace(TAX_CODE, taxCode) : say)
    .replace(/([£$€]\d[\d,]*(?:\.\d+)?)(?: ?(pw|p\/w|pcm|ph|p\/h|pa|p\/a|p\.a\.)|(pm|p\/m))(?![\p{L}\d])/gu, (_, sum, how, glued) => `${sum} ${EVERY[how ?? glued]}`)
    // a day of the month with a slash in it
    .replace(SLASHED_DAY, (_, day, month, year, short, its) => `${day ?? short} ${MONTH_NAMES[(month ?? its) - 1]}${year ? ` ${year.length === 2 ? '20' : ''}${year}` : ''}`)
    // phone numbers, and the short ones: 999 and 111 wherever they are not so many of something
    // what comes after one is no part of it, and has a breath before it: Childline's "0800 1111 24 hours a day" was read with "two four" on its end (25 Dec 2026)
    .replace(/(?<![\d.,£$€])(0800 ?1111(?!\d)|(?:\+44 ?(?:\(0\) ?)?|0)\d(?:[ -]?\d){6,9}(?![\d%]|[.:]\d| ?[ap]\.?m\b))( (?=\d))?/g, (_, number, more) => `${number.startsWith('+44') ? `plus four four, ${rung(number.replace(/^\+44 ?(?:\(0\) ?)?/, ''))}` : rung(number)}${more ? ', ' : ''}`)
    .replace(RUNG, (_, before, number) => `${before}${rung(number)}`)
    .replace(new RegExp(`(?<![\\d.,£$€-])\\b(999|111|911|112)\\b(?![\\d%]|[.,-]\\d)(?:${ENDS})`, 'g'), rung)
    // money, the pence of an old bill or a scam's after a dash: "£1,204-36" was one thousand two hundred and four pounds to thirty-six pounds (25 Dec 2026)
    .replace(new RegExp(`(?<=£(?:\\d{1,3}(?:,\\d{3})+|\\d{3,9}))-(?=\\d\\d(?![\\d\\p{L}-]|[.,]\\d)${NOT_COUNTED})`, 'gu'), '.')
    .replace(new RegExp(`([£$€]\\d[\\d,.]*(?:k|m|bn)?) ?[-–] ?(?=(?:${THEIRS})?[£$€]\\d)`, 'gu'), '$1 to ')
    .replace(new RegExp(`([£$€])(\\d[\\d,.]*(?:k|m|bn)?)(?: ?[-–] ?| to )(?=\\d[\\d,.]*(?:k|m|bn)?\\b(?![.,]?\\d)${NOT_COUNTED})`, 'g'), '$1$2 to $1')
    .replace(new RegExp(`(${THEIRS})?([£$€])(\\d{1,3}(?:,\\d{3})+|\\d{1,12})(?:\\.(\\d+))?(?: ?(k|m|bn|tn|thousand|million|billion|trillion)\\b)?(?![\\d\\p{L}])(?=( (?:(?!(?:an?|and|as|by|each|every|for|if|in|no|of|on|or|per|the|to|with|your)\\b)[a-z]+ )?(?:${COSTS})\\b)?)`, 'gu'), (_, whose, sign, whole, part, size, of) => money(whose, sign, whole, part, size, of))
    // times: 10:05 always is one, and 8.45 where the words round it say so
    // and from one to another, "9am-5:30pm" and "10:00 - 16:00", but never a dash that is a breath or a minus: "It leaves at 10:05 - 10:20 is the next"
    .replace(/(?<![\d.,:£$€])((?:[01]?\d|2[0-3])(?:[:.][0-5]\d(?: ?[ap]\.?m\b\.?)?| ?[ap]\.?m\b\.?))(?:[-–]| [-–] )(?=(?:[01]?\d|2[0-3])(?:[:.][0-5]\d)? ?[ap]\.?m\b)/gi, '$1 to ')
    .replace(/(?<![\d.,:£$€/-])(1?\d)[-–](?=1?\d[:.][0-5]\d ?[ap]\.?m\b)/gi, '$1 to ')
    .replace(/(?<![\d.,:£$€])((?:[01]?\d|2[0-3]):[0-5]\d(?: ?[ap]\.?m\b\.?)?)(?:[-–]| [-–] )(?=(?:[01]?\d|2[0-3]):[0-5]\d(?![\d:]| ?(?:=|[-–] ?\d)| (?:is|at|if|for|be|kick-off|show|start|doors|last)\b))/gi, '$1 to ')
    .replace(/(?<![\d.,:£$€])([01]?\d|2[0-3]):([0-5]\d) ?(?=[ap]\.?m\b)/gi, (_, hour, minutes) => `${time(hour, minutes, true)} `)
    .replace(/(?<![\d.,:£$€])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/g, (_, hour, minutes) => time(hour, minutes))
    .replace(/(?<![\d.,£$€])(1?\d)\.([0-5]\d)(?=(?: ?(?:to|and|until|till|or|[-–]) ?1?\d(?:\.[0-5]\d)?)? ?[ap]\.?m\b)( ?)/gi, (_, hour, minutes) => `${time(hour, minutes, true)} `)
    .replace(new RegExp(`\\b(at )(1\\d|2[0-3]|\\d)\\.([0-5]\\d)(?![\\d%])(?:${ENDS})`, 'gi'), (_, before, hour, minutes) => before + time(hour, minutes))
    .replace(new RegExp(`\\b(at |${TIME_WORD} (?=\\d+\\.\\d[05]))(1\\d|2[0-3]|\\d)\\.([0-5]\\d)(?![\\d%])(?:${ENDS})`, 'gi'), (_, before, hour, minutes) => before + time(hour, minutes))
    .replace(/(?<![\d.,£$€])(1\d|2[0-3]|\d)\.([0-5]\d)(?= (?:appointment|bell|boat|bus|class|coach|ferry|flight|kick-off|lesson|performance|service|showing|slot|start|train)\b)/g, (_, hour, minutes) => time(hour, minutes))
    // halves and quarters
    .replace(/(?<![\d/.,])(?:(\d+) )?(1\/2|1\/4|3\/4|1\/3|2\/3|1\/8)(?![\d/])/g, (_, whole, part) => `${whole ?? ''}${SLASHED[part]}`)
    .replace(/(\d+)\s?([½¼¾⅓⅔⅛])/g, (_, whole, part) => `${figuresSaid(whole)} and ${HALVES[part]}`)
    .replace(/½ (?=an?\b)/g, 'half ').replace(/[½¼¾⅓⅔⅛]/g, (part) => HALVES[part])
    // from one to another, and below nothing
    .replace(/(\d ?(?:[ap]m)?) ?[-–] ?(\d+)(?=(?: ?[ap]m\b| (?:[a-z]+ )?(?:days?|weeks?|months?|years?|hours?|minutes?|seconds?|people|times|miles|per cent|degrees)\b|%|°))/gi, '$1 to $2')
    .replace(/\b((?:ages?|aged|pages|years|weeks|levels|chapters) \d+)[-–](\d+)\b/gi, '$1 to $2').replace(/\b9[-–]5\b/g, 'nine to five')
    .replace(/(^|[\s(])[-−](?=\d+(?:\.\d+)? ?(?:°|degrees\b))/g, '$1minus ')
    // what is short for a measure, and what is raised or lowered
    .replace(/(\b(?:[Aa]n?|[Tt]he|[Tt]his|[Tt]hat|[Yy]our) )?(\d[\d,.]*) ?(mph|km\/h|kWh|m²|km|cm|mm|kg|ml)(?![\p{L}\p{N}²³/])(?=( \p{L})?)/gu, (_, one = '', n, unit, more) => `${one}${n} ${n === '1' || (one && more) ? UNITS[unit].replace(/s\b/, '') : UNITS[unit]}`)
    .replace(/[₀-₉]/g, (d) => ` ${inWords(LOW.indexOf(d))} `).replace(/([\p{L}\d])([²³])/gu, (_, base, power) => `${base} ${POWERS[power]}`)
    .replace(/(\d)(⁻?)([⁰¹²³⁴-⁹]+)/g, (_, base, minus, power) => `${base} to the ${minus && 'minus '}${figuresSaid([...power].map((d) => RAISED.indexOf(d)).join(''))}`)
    // and the day of a month
    .replace(new RegExp(`(?<!\\d (?:and|to|or) |[-–/.\\d])(\\b[Tt]he )?\\b(\\d{1,2})(?:st|nd|rd|th)? (${MONTHS})\\b`, 'g'), (all, the, day, month) => (day > 0 && day < 32 ? `${the ?? 'the '}${nth(Number(day))} of ${month}` : all))
    // a number that is a name, and every plain one that is left, from a hundred up
    .replace(NAMED, (n) => (plain ? rung(n) : n))
    .replace(PLAIN, (n, _, at, all) => (plain ? counted(n, all.slice(Math.max(0, at - 60), at), all.slice(at + n.length, at + n.length + 24)) : n))
    .replace(/(?<=\p{L}) ?°([CF]\b)?/gu, (_, by) => ` degrees${by ? { C: ' Celsius', F: ' Fahrenheit' }[by] : ''}`)   // with the sign for how hot it is, which stood on its figures
    .replace(/ {2,}/g, ' ').replace(/ (?=[.,!?])/g, '');
}

/** A time as it is said: "ten oh five", "seven o'clock", and with `half` told which half of the day comes after, "seven". */
function time(hour, minutes, half = false) {
  const h = Number(hour);
  if (minutes !== '00') return figuresSaid(`${h}:${minutes}`);
  return h === 0 ? 'midnight' : h > 12 ? `${inWords(h)} hundred` : half ? inWords(h) : `${inWords(h)} o'clock`;
}
