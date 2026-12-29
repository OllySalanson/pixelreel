// The letter's own words beside each scene: which sentence of a paper somebody was sent says the sum, the day, the time or the number a scene says. By plain rules, so it costs
// nothing, holds no reel up, and can never make a sentence up: what is shown is cut out of the paper as it stands, and only where a figure of the scene's is in it.
import { marksIn } from '../site/js/slip.js';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MONTH = `(${MONTHS.join('|')}|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)`;
const monthOf = (word) => MONTHS.findIndex((one) => one.startsWith(word.toLowerCase().slice(0, 3))) + 1;
const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const count = (word) => {
  if (/^\d/.test(word)) return Number(word);
  const [first, one] = word.toLowerCase().split(/[ -]/), tens = TENS.indexOf(first);
  return tens < 0 ? SMALL.indexOf(first) : (tens + 2) * 10 + (one ? SMALL.indexOf(one) : 0);
};
/** "28", or "twenty-eight", the whole of it: its last word was read as 8 days (25 Dec 2026), and "a hundred and twenty" as twenty. */
const NUMBER = `((?<!\\b(?:hundred|thousand)(?: and)? )(?:\\d{1,3}|(?:${TENS.join('|')})(?:[ -](?:${SMALL.slice(1, 10).join('|')}))?|(?<!\\b(?:${TENS.join('|')})[ -])(?:${SMALL.slice(1).join('|')})))`;

/** A sum in any of the ways it is written ("1,234.50", "1.234,50", "45", and before its sign "1 234,50 €"), the whole of it, never the "4" of "45 million". Its length has an end, or a page of numbers and commas is read from every one of them. */
const sum = (gaps) => String.raw`(\d{1,3}(?:[${gaps}]\d{3}){1,4}|\d{1,9})(?:[.,](\d{1,2}))?(?![.,]?\d)`;
const sumOf = (sign, whole, part) => `${sign}${Number(whole.replace(/\D/g, '')) * 100 + Number((part ?? '').padEnd(2, '0'))}`;
/** Whether "one month" (`m`, a match), or "a month", is how long there is for something, by the words on either side of it. */
function isALength(m) {
  const before = m.input.slice(Math.max(0, m.index - 24), m.index).toLowerCase(), after = m.input.slice(m.index + m[0].length, m.index + m[0].length + 18).toLowerCase(), long = m[2].toLowerCase() !== 'day';
  if (/\bwithin (?:just |only )?$/.test(before) || /^ notice\b/.test(after)) return true;
  if (m[1].toLowerCase() !== 'one') return long && /\b(?:have|gives? you) $/.test(before) && /^ (?:to|from)\b/.test(after);
  return !/s$/i.test(m[0]) && (long && (/^ (?:(?:from|of|after) (?:the|this|that|today|your|you|when|receiving|getting)|to (?!the |ano|or ))\b/.test(after) || /\b(?:have|only|gives? you|got|least|than|for|in|after|is|of|a further) $/.test(before)));
}
/** Each kind of figure: how it is written, and what it comes to, so that "£1,200.00" and "1200 pounds", or "31st March" and "31/3/2027", are the same. */
const KINDS = [
  [new RegExp(`([£€$]) ?${sum(',.')}(?! ?(?:thousand|million|billion|[km]\\b|bn\\b))`, 'g'), (m) => sumOf(m[1], m[2], m[3])],
  [new RegExp(`\\b${sum(',. ')} ?(pound|euro|dollar|€)(?:s\\b|\\b|(?!\\p{L}))`, 'giu'), (m) => sumOf({ p: '£', d: '$' }[m[3][0].toLowerCase()] ?? '€', m[1], m[2])],
  [/(?<![\d.,])(\d{1,2}(?:\.\d{1,2})?)p\b/g, (m) => `£${Number(m[1])}`],
  [new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b(?:,? \\d{4})?`, 'gi'), (m) => `day ${monthOf(m[2])}-${Number(m[1])}`],
  [new RegExp(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?!:)(?:,? \\d{4})?`, 'gi'), (m) => `day ${monthOf(m[1])}-${Number(m[2])}`],
  [/\b(\d{1,2})[/.](\d{1,2})[/.](?:\d{4}|\d{2})\b/g, (m) => (Number(m[2]) <= 12 ? `day ${Number(m[2])}-${Number(m[1])}` : null)],
  [/\b(\d{1,2})(?:[.:](\d\d))? ?([ap])\.?m\b\.?/gi, (m) => `time ${(Number(m[1]) % 12) + (/p/i.test(m[3]) ? 12 : 0)}:${m[2] ?? '00'}`],
  [/\b([01]?\d|2[0-3]):([0-5]\d)\b(?! ?[ap]\.?m)/gi, (m) => `time ${Number(m[1])}:${m[2]}`],
  [/\b(noon|midday|midnight)\b/gi, (m) => `time ${/midnight/i.test(m[1]) ? 0 : 12}:00`],
  [new RegExp(`\\b${NUMBER}(?: \\(\\d{1,3}\\))?[ -](?:(working|calendar|clear)[ -])?(day|week|month|year)s?\\b`, 'gi'), (m) => (count(m[1]) > 1 || /^\d/.test(m[1]) ? `for ${m[3].toLowerCase() === 'week' ? `${count(m[1]) * 7} day` : `${count(m[1])} ${m[3].toLowerCase()}`}${/working/i.test(m[2] ?? '') ? ' working' : ''}` : null)],
  // "within one month of the date of this letter", which is how long there is to ask a benefits office again; never "one day you may", nor "£40 a month"
  [/\b(one|a)(?: (?:calendar|full))? (day|week|month|year)(?:['’]?s\b)?\b/gi, (m) => (isALength(m) ? `for ${{ day: '1 day', week: '7 day', month: '1 month', year: '1 year' }[m[2].toLowerCase()]}` : null)],
  [/\b(\d{1,2}(?:\.\d)?|\d{1,2}½) (?:basic |contracted )?hours?\b(?! (?:and )?\d{1,2} ?min)/gi, (m) => `for ${m[1].replace('½', '.5')} hour`],
  [/\b(\d+(?:\.\d+)?) ?(?:%|per ?cent\b)/gi, (m) => `% ${Number(m[1])}`],
  [/(?<![\d£])0\d(?:[ -]?\d){8,9}\b/g, (m) => `ring ${m[0].replace(/\D/g, '')}`],
  [/\b(?:1[01][0159]|999|111|116 ?123)\b/g, (m) => `ring ${m[0].replace(/\D/g, '')}`]
];

/** The figures in `words`: [{ is, at, said }], `is` what it comes to, `at` where it stands and `said` as it is written. */
export function figuresIn(words) {
  // which letters are a figure's already: each looked at against every other, a bank's list of payments held the whole service for ten seconds (24 Dec 2026)
  const text = String(words ?? ''), found = [], taken = new Uint8Array(text.length);
  for (const [how, is] of KINDS) for (const m of text.matchAll(how)) {
    const what = is(m), to = m.index + m[0].length;
    if (!what || taken.subarray(m.index, to).includes(1)) continue;
    const said = m[0].trim();
    found.push({ is: what, at: m.index, said });
    taken.fill(1, m.index, m.index + said.length);
  }
  return found.sort((a, b) => a.at - b.at);
}

/** A word that turns what a sentence says round, or makes it hang on something, in English, and the few there are of it in Welsh and the languages a reel may be in: none is ever cut from what is shown, nor left behind on the line before. */
const TURNS = new RegExp(`^[^\\p{L}]*(?:${[
  'not|no|never|nor|neither|none|nothing|nobody|cannot|without|unless|except|if|until|only', "(?:do|does|did|wo|ca|is|are|was|were|has|have|had|would|could|should|must|need)n['’]?t",
  'dim|ddim|nid|heb|peidiwch|oni|os', "ne|n['’]\\p{L}+|pas|jamais|aucune?|rien|sans|sauf|si", 'nicht|nichts|nie|kein(?:e[mnrs]?)?|ohne|wenn|falls|sofern', 'nunca|ning[uú]n[ao]?|nada|sin|salvo',
  'non|mai|nessun[ao]?|niente|senza|se', 'não|nenhuma?|sem', 'niet|niets|nooit|geen|zonder|tenzij|als'
].join('|')})[^\\p{L}]*$`, 'iu');
const turns = (words) => words.split(' ').some((word) => TURNS.test(word));
/** What says of a sum whether it is paid or owed: over a list it goes with each of its lines, and a line with one of its own ("Total to pay £80") is under no other. */
const STANDS = /\b(?:(?:un|re)?paid|to pay|payable|refund(?:s|ed)?|credit(?:s|ed)?|waived|cancell?ed|written off|ow(?:ed?|ing)|(?:over)?due|outstanding|arrears|balance|total)\b/i;
/** What a line of a list begins with: a dot of some kind (Word's own among them, as a PDF gives it), a tick, a cross or a warning, as an insurer's sheet has them, a number or a letter. */
const BULLET = /^(?:[•▪·*\-–●○■□◦‣►➢\uf0b7\uf0a7✓✔☑✗✘☒×!]|\(?(?:\d{1,2}|[a-z]|[ivx]{1,4})[.)]) /i;
/** Which kind of mark `line` begins with, if any: a list keeps to one, and "5. Access" after its dashes is what comes next in the letter. */
const markOf = (line) => (BULLET.test(line) ? (/^\(?\d/.test(line) ? '1' : /^\(?[a-z]/i.test(line) ? 'a' : /^[✓✔☑]/.test(line) ? 'yes' : /^[✗✘☒×]/.test(line) ? 'no' : line[0] === '!' ? '!' : '-') : '');
/**
 * What tells a line of a list in `paper` from one that a page broke before somebody's initial: a capital and a dot are a list's only where the paper has the letter before it, or the one after, as another's
 * mark. "with Miss. / R. Amin" was shown without the last (25 Dec 2026).
 */
function marksOf(paper) {
  const has = new Set([...paper.matchAll(/^[ \t]*([A-Z]|I{2,3}|IV|VI{1,3}|IX|XI)\. /gm)].map((m) => m[1])), roman = [...has].some((one) => one.length > 1);
  return (line) => BULLET.test(line) && !(/^[A-Z]\. \p{Lu}/u.test(line) && !(roman && /^[IVX]/.test(line)) && ![-1, 1].some((by) => has.has(String.fromCharCode(line.charCodeAt(0) + by))));
}
/** That mark by itself. */
const MARK = /^\(?(?:\d{1,2}|[a-z]|[ivx]{1,4})[.)]$/i;
/** The most letters of a line that a page has broken: longer, nothing broke it. */
const PAGE_MOST = 100;
/** What stands between the columns of a row: room in a PDF, a bar, which is not the letter's, in a Word file, or dots. */
const COLUMNS = / {3}| \| |\t|\.{4}|\u2026{2}|_{4}/;
/** A head in capitals that leads into the lines under it: "TELL US STRAIGHT AWAY IF". */
const LEADS = / (?:IF|WHEN|TO|UNTIL|UNLESS|FOR)$/, isHead = (line) => { const at = LEADS.exec(line)?.index ?? 0; return /\p{Lu}{2}/u.test(line.slice(0, at)) && !/\p{Ll}/u.test(line); };
/**
 * Whether `block`, lines with no gap between them, is a paragraph and no list: one of its lines but the last ends with a full stop, or begins a sentence that the next goes on
 * with; or a page has broken it, each line as full as it could be
 * (the first word of the next had no room beside it, or it would stand there).
 */
function isProse(block) {
  const lines = block.split('\n').map((line) => line.trim()).filter(Boolean), most = Math.max(0, ...lines.map((line) => line.length)), rest = lines.slice(1);
  if (rest.some((line, i) => /[.!?]["'’”)]?$/.test(lines[i]) || (/^\p{Ll}/u.test(line) && /[.!?]["'’”)]? +\p{Lu}/u.test(lines[i])))) return true;
  return most >= 30 && /[.!?]/.test(block) && (rest.length < 2 || rest.some((line, i) => /^\p{Ll}/u.test(line) || RUNS_ON.test(lines[i]))) && rest.every((line, i) => lines[i].length + 1 + line.split(' ', 1)[0].length > most);
}
/** A day cut in two by the end of a line: "by 21" and "June 2027 you will lose", "3 June" and "2027, or £35.00". */
const DAY_CUT = [new RegExp(`(?:^|[^\\d£€$.,/:])\\d{1,2}(?:st|nd|rd|th)?(?: of)?\n${MONTH}\\b`, 'i'), new RegExp(`\\d(?:st|nd|rd|th)?(?: of)? ${MONTH}\n(?:19|20)\\d\\d\\b`, 'i')];
const dayCut = (before, after) => DAY_CUT.some((day) => day.test(`${before.slice(-ENDS)}\n${after.slice(0, ENDS)}`));
/**
 * Which of `lines`, with no gap between them, the page broke off from the one before: true where each is as full as it could be, or nearly, as a PDF's letters are not all as wide, one after another, and a sentence
 * ends within one of them; 'day' where a day is cut in two there, as no table has it; and 'short' where only a shortened word stands at the end of the line ("Barton Homes Ltd.").
 */
function brokenIn(lines, isMark) {
  const wide = Math.max(0, ...lines.map((line) => line.length)), broken = lines.map(() => false);
  if (wide < SENTENCE || wide > PAGE_MOST) return broken;
  const cut = (i) => dayCut(lines[i - 1], lines[i]) && 'day';
  const goesOn = (i) => i < lines.length && !lines[i - 1].endsWith(':') && ![lines[i - 1], lines[i]].some((line) => COLUMNS.test(line)) && !isMark(lines[i]) && (/[.!?]["'’”)]?$/.test(lines[i - 1]) || !BEGINS.test(lines[i])) && lines[i - 1].length + 1 + lines[i].split(' ', 1)[0].length > wide * (cut(i) ? 0.7 : 0.85);
  for (let from = 0, to = 0; from < lines.length; from = ++to) {
    while (goesOn(to + 1)) to++;
    if (to === from) continue;
    const cuts = lines.slice(from + 1, to + 1).map((line, i) => cut(from + 1 + i)), whole = cuts.includes('day') || lines.slice(from, to + 1).some((line) => split(line).length > 1);
    cuts.forEach((is, i) => { broken[from + 1 + i] = is || whole || (cutsShort(lines[from + i].slice(-ENDS), lines[from + 1 + i]) && 'short'); });
  }
  return broken;
}
/**
 * Whether line `last` of a paper is over, though it ends with no mark, and `line` is another thing: the first word of `line` had room beside it, on a `page` so wide. "dental treatment, but only
 * after an accident, up to £600" was run into "kennels if you are in hospital" (25 Dec 2026). In a paragraph that must be plain: much room, and a capital.
 */
function stopsAt(last, line, page, { listed, prose }) {
  const both = last.last + 1 + line.split(' ', 1)[0].length, capital = /^\p{Lu}/u.test(line);
  if (prose && last.long <= 55 && !/^\p{Ll}/u.test(line)) return both <= page * 0.92;   // the first line of a paragraph on a narrow page
  return listed || !prose ? both <= page * 0.92 || (capital && !prose) : capital && both <= page * 0.7;
}
/**
 * What of `row`, a row of a table, only the heads of its columns explain: `headless` where it has a bare number ("28 December 15 mg 3" is three tablets, not three times), and `columns`, its sums or its
 * days, where two of its columns have one ("Service charge £9.85 £8.20 - £1.65").
 */
function columnsIn(row) {
  const cells = row.split(/ {2,}| \| |\t/).map((cell) => cell.trim()).filter(Boolean), figures = cells.filter((cell) => cell.length <= 24).flatMap((cell) => figuresIn(cell).slice(0, 1).map(({ is }) => is));
  const columns = [/^[£€$]/, /^day/].map((kind) => figures.filter((is) => kind.test(is))).filter((of) => of.length > 1).flat();
  return { headless: cells.length > 2 && cells.some((cell) => /^\d{1,3}(?: to \d{1,3})?$/.test(cell)), ...(columns.length ? { columns } : {}) };
}
/** What a row of a table begins or ends with, if it does: "£" or "day", the kind of its first figure or of its last, with no more after it than a word or two that say how it stands ("Cancelled", "not paid"). */
function shapeOf(line) {
  const figures = figuresIn(line), sort = ({ is }) => (/^[£€$]/.test(is) ? '£' : /^(?:day|time)/.test(is) ? 'day' : '');
  if (!figures.length || (/[.,;:!?]$/.test(line) && !MAY_END.test(line.slice(-ENDS))) || RUNS_ON.test(line) || /[\p{Ll}\d][.!?] +\p{Lu}/u.test(line)) return {};   // a line that ends a sentence, or has the end of one in it, is a paragraph's
  const first = figures[0], last = figures.at(-1);
  return {
    first: /^\W*(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day )?$/i.test(line.slice(0, first.at)) && line.length > first.at + first.said.length ? sort(first) : '',
    last: /^\W*(?:\p{L}{1,12}(?: |$)){0,3}$/u.test(line.slice(last.at + last.said.length)) ? sort(last) : ''
  };
}
/** The kind of figure `line` begins with, if it does, whatever it ends in: "9 November £65.00 Cancelled for" goes on with "Mill Lane", and the next row begins as it did. */
const startsWith = (line) => { const [one] = figuresIn(line); return one && /^\W*(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day )?$/i.test(line.slice(0, one.at)) && line.length > one.at + one.said.length ? (/^[£€$]/.test(one.is) ? '£' : /^(?:day|time)/.test(one.is) ? 'day' : '') : ''; };
/** A line whose "and" is on the next: "betw. 9 a.m. / and 12.30 p.m." */
const BETWEEN = /\b(?:between|betw\.) [^£€$]*$/i;
/** What the rest of a sentence begins with, and no row does, and what a line whose sentence goes on ends with. */
const GOES = /^(?:of|or|but|which|that|if|you|we|is|are|was|will|by|from|with|within|until|than|as|in|on|at)\b/, LEAVES = /\b(?:if|you|we|they|it|within|each|which|that|but)$/;
/**
 * Which of `lines`, a paper's with no gap between them, are rows of one table: two or more, one under another, that each begin, or each end, with a figure of the same kind. "Cancelled" at the end of one row
 * was shown at the start of the next, and with a narrow page three fines were one sentence (25 Dec 2026). `row` where that is plain, and `doubt` where the lines are as full as the paragraph they stand in is wide,
 * so that they may be a sentence with two sums in it: nothing is shown of those. Two lines of a paragraph that the page broke (`broken`, brokenIn, whose rows are taken out of it here) may both end in a day, and
 * are none: "If you do not pay £256.80 by 21 / June 2027 you will lose ..." was shown from "June 2027" on (25 Dec 2026).
 */
const SENTENCE = 24;   // the fewest letters of a line that a paragraph is broken into: shorter ones are heads
function rowsOf(lines, broken) {
  const shapes = lines.map(shapeOf), kinds = lines.map(() => '');
  for (const end of ['first', 'last']) for (let from = 0; from < lines.length; from++) {
    let to = from;
    while (shapes[from][end] && to + 1 < lines.length && shapes[to + 1][end] === shapes[from][end]) to++;
    const on = broken.slice(from + 1, to + 1), two = to - from === 1, wrapped = on.every((is) => is && is !== 'short');   // a third line that ends so is a table's
    if (to > from && !(wrapped && (on.includes('day') || broken[to + 1] === 'day' || (two && (GOES.test(lines[to]) || (/^and\b/.test(lines[to]) && BETWEEN.test(lines[from])) || [lines[from], lines[to]].some((line) => LEAVES.test(line))))))) {
      const unsure = wrapped && two && !/^\p{Lu}/u.test(lines[to]);   // a new thing begins with a capital
      if (!unsure) broken.fill(false, from, to + 2);
      const others = lines.filter((line, i) => (i < from || i > to) && line.length >= SENTENCE), wide = others.length > 1 ? Math.max(...others.map((line) => line.length)) : 0, run = lines.slice(from, to + 1);
      const full = unsure || (from > 0 && lines[from - 1].length >= SENTENCE && RUNS_ON.test(lines[from - 1])) || (wide && run.every((line, i) => line.length <= wide && (from + i + 1 >= lines.length || line.length + 1 + lines[from + i + 1].split(' ', 1)[0].length > wide)));
      for (let i = from; i <= to; i++) if (kinds[i] !== 'row') kinds[i] = full ? 'doubt' : 'row';
      // what comes straight after the last, short and with a small letter, may be the rest of it
      const after = lines[to + 1];
      if (two && after && (GOES.test(after) || /^and\b/.test(after))) kinds.fill('doubt', from, to + 1);
      if (after && /^\p{Ll}/u.test(after) && after.length < 0.6 * Math.max(wide, ...run.map((line) => line.length))) kinds[to] = 'doubt';
    }
    from = to;
  }
  // a row on two lines or more, "Penalty charge for Mill Lane / 9 November £65.00 Cancelled", has nothing alike in the line next to it: the figures come round again further down, and each time something new begins
  for (const [end, anew] of [['last', (i) => /^[\p{Lu}\d]/u.test(lines[i + 1] ?? 'A')], ['first', (i) => i === 0 || !(RUNS_ON.test(lines[i - 1]) || /day$/i.test(lines[i - 1]))]]) for (const kind of ['£', 'day']) {
    const those = lines.flatMap((line, i) => ((end === 'first' ? startsWith(line) : shapes[i].last) === kind && !kinds[i] && anew(i) ? [i] : []));
    if (those.length > 1) for (const i of those) kinds[i] ||= end === 'last' ? 'ends' : 'begins';   // nothing is shown of what would run on past it (linesOf)
  }
  return kinds;
}
/** How much of the end of a line is looked at for how it ends: a line put together from ten thousand is not read again for each. */
const ENDS = 12;
/** What a sentence never ends with, though a dot stands after it: "Mrs. Patel", "approx. £50". */
const SHORT = /(?:^|[\s(])(?:mr|mrs|ms|miss|messrs|dr|prof|rev|st|approx|e\.g|i\.e|ref|tel|ext|vs|incl|min|max|jan|feb|mar|apr|aug|sept?|oct|nov|dec)\.$/i;
/** What a sentence may end with, dot and all, or go on after: "Barton Homes Ltd. £245.00 for the work", "9.15 a.m. Monday". */
const MAY_END = /(?:^|[\s(\d])(?:ltd|co|bros|inc|plc|corp|assoc|dept|etc|excl|est|rd|ave|mon|tues?|weds?|thu(?:rs?)?|fri|sat|sun|hrs?|mins?|wks?|mths?|yrs?|[ap]\.m|p\.?c\.?m|p\.?w|p\.?a|p\.?p)\.$/i;
/** What begins the next sentence and is no name, day or street: after one of those, only this says that the last is over. */
const BEGINS = /^["'‘“(]?(?:You|Your|We|Our|If|Please|This|It|Do|Don['’]t|They|There|When|But|Dear|Yours|Kind regards|Thank you)\b/;
/** Whether a dot at the end of `before` may be a shortened word's, with `after` the rest of its sentence: "You do not have to pay Barton Homes Ltd. £245.00 for ..." was shown without its "not" (25 Dec 2026). */
const cutsShort = (before, after) => SHORT.test(before) || (MAY_END.test(before) && !BEGINS.test(after)) || (/(?:^|[\s(.&])\p{Lu}\.$/u.test(before) && !BEGINS.test(after)) || (/\p{L} nos?\.$/iu.test(before) && /^(?:\S*\d|\p{Lu}{2})/u.test(after));
/** What a line that runs on to the next may end with, however short it is. */
const RUNS_ON = /\b(?:the|a|an|of|to|and|or|by|for|your|our|with|from|on|in|at|is|are|be|not|than|until|if|have|has|will|must)$/i;

/** Whether `line` is a figure and nothing else: "9 November 2026", whose "Your next review" stands over it. */
const isBare = (line) => { const [one, more] = figuresIn(line); return Boolean(one) && !more && line.replace(/[.,]$/, '').length === one.said.length; };

/** The most letters of a list's lead that go with each of its lines: under a longer one that turns them round, none of them is shown. */
const LEAD_MOST = 200;
/** And of what a list is called ("Already paid:"), which goes with each of its lines that has a figure and is no sentence: "January £75" was shown by itself (25 Dec 2026). */
const CALLED_MOST = 40;
/**
 * Whether a line is only a day and a sum ("January £75", "£50 on 1 July"): with no mark in front of it, no other goes with what the list over it is called. "This month" stood between them,
 * and March's £80, still owed, was shown as "Already paid: ... March £80" (25 Dec 2026).
 */
const dayAndSum = (line) => (String(line).toLowerCase().replace(/\d(?:st|nd|rd|th)\b/g, ' ').match(/\p{L}+/gu) ?? []).every((word) => DAYS.has(word) || /^(?:on|of|the|and)$/.test(word));
/** A line that says only how the sums under it stand: a list of its own, whatever stands over it. "Not paid: January £80, Paid: February £75" was shown as "Not paid: ... Paid: February £75" (25 Dec 2026). */
const ONLY_STANDS = /^(?:already |now |still )?(?:paid|agreed|approved|accepted|allowed|granted|awarded|received|covered|included|to pay|due|overdue|owed|owing|outstanding|refunded|credited|waived|cancelled|written off)(?: (?:already|now|so far|to date|this (?:month|year)))?:?$/i;
/** What says no over a list without a word that does (TURNS): "Your policy excludes:" stood over "Loss of cash over £50", which was shown by itself, as if it were covered (25 Dec 2026). */
const DENIES = /\b(?:exclu(?:des?|ded|ding|sions?)|exceptions?|other than|apart from|refus(?:ed?|als?)|declined?|reject(?:ed|s)?|void|invalid|waived|cancell?ed|written off|missed|failed|avoid|ignore)\b/i;
/** What a sentence begins with that takes back the one before it, and what may: "it would go to £830 in the new year. Forget that, it stays where it is." was cut short of the second (25 Dec 2026). */
const TAKES_BACK = /^(?:Forget|Ignore|Disregard|(?:That|This|It) (?:has (?:now )?(?:changed|been)|is no|is now|was (?:wrong|a mistake|not)|will not|won['’]t|is not|isn['’]t|no longer|does not|did not)|You can still|Not any ?more|Unfortunately,? (?:that|this|it|we)|Please (?:ignore|disregard|forget|throw|destroy))\b/;
const MAY = /^(?:But|However|Instead|Now)\b/;
/** What a list has in it, where nothing else says it is one: "Flood £500". */
const isItem = (line) => /^\p{Lu}.*\p{L}{3}.*[£€$][\d,.]+$/u.test(line) || (/\p{L}{3}/u.test(line) && dayAndSum(line));
/** What goes on with the list before it, though it leads to more: "Or you take:". */
const GOES_ON = /^(?:or|and|also|if|when|unless|where)\b/i;
/** What begins a line about what comes next, and not about the list over it: "This month", "Next payment £75". */
const ANEW = /^(?:(?:your|the|our) )?(?:next|new|this|coming|now|from|please)\b/i;
/** What only leads into its lines and is no name of them: "To pay, you can:". */
const LEADS_IN = /\b(?:can|could|may|might|must|should|will|would|to|is|are|have|has|by|if|or|and):?$/i;

/** A sum that something is said of, which begins a sentence, though the dot before it is a firm's: "not to Kemp & Co. £11.20 p.w. is right until 30 Sept." was shown as one with it (25 Dec 2026). */
const FIRM = /(?:^|[\s(])(?:ltd|co|bros|inc|plc|corp|etc)\.$/i, SUM_IS = /^[£€$][\d.,]+(?: (?:[a-z]\.){2,3}| (?:incl|excl|inc|plus)\.? VAT| (?:a|per|each) \w+| of (?:it|this|that))? (?:is|are|was|were|will|has|have|had|can|must|would)\b/;
/** What the sum may still be the rest of: "If you paid Barton Homes Ltd. £245.00 will be sent back to you". */
const HANGS = /\b(?:if|unless|when|until|till|once|because|since|although|though|while|where|whether|that|which|who|what|as|after|before|without|except)\b/i;

/** The sentences of a line of the paper. */
function split(line) {
  const all = [];
  let end = '', long = 0, hangs = false;   // of the piece before, and of the sentence so far
  for (const one of line.split(/(?<=[a-z\d)%"'’][.!?]["'’”)]?) (?=["'‘“(]?[A-Z£€$\d•-])/)) {
    // the mark of a list is no sentence: "We cannot accept: / 1. Payments of £20 in coins." lost its "cannot" to the "1." (25 Dec 2026)
    // and a word nobody knows, with a sum, a number or a code after its dot, may be a shortened one too: longer is right, and shorter may have lost its "not"
    const anew = long >= 5 && !hangs && FIRM.test(end) && SUM_IS.test(one);
    if (!anew && (cutsShort(end, one) || (/\p{L}\.["'’”)]?$/u.test(end) && /^\S*\d/.test(one) && !MARK.test(one.slice(0, ENDS))) || (all.length === 1 && all[0].length === 1 && MARK.test(all[0][0].slice(0, ENDS))))) all.at(-1).push(one); else { all.push([one]); long = 0; hangs = false; }
    end = one.slice(-ENDS);
    long += one.split(' ').length;
    hangs ||= HANGS.test(one);
  }
  return all.map((pieces) => pieces.join(' '));
}

/** What ends a sentence, or leads into a list. */
const ENDED = /[.!?:]["'’”)]?$/;
/** The foot of a page, and what readPdf (pdf.mjs) puts at the head of the next: no part of what the paper says. A number by itself may be a table's, so it is one only between gaps, or where a sentence goes on over it. */
const FOOT = /^(?:\(?page \d{1,3}(?: ?(?:of|\/) ?\d{1,3})?\)?|\(?\d{1,3} of \d{1,3}\)?|[-\u2013] ?\d{1,3} ?[-\u2013]|\(?(?:p\.?t\.?o\.?|please turn over|continued(?: (?:over(?:leaf)?|on (?:the )?(?:next|other) (?:page|side)))?)\)?\.{0,3})$/i;
/**
 * `paper` with no feet of its pages: "you do not have to / Page 1 of 2 / pay the £45.00 fee" was shown from "pay" on (25 Dec 2026). A sentence that goes on over one, gaps and all, is joined as the lines of
 * one paragraph are; else what comes next begins with a form feed, which says that only a page's end stands between them.
 */
function overFeet(paper, page, isMark) {
  const lines = paper.split('\n'), kept = [];
  let before = '';
  for (let i = 0; i < lines.length; i++) {
    let to = i, foot = false, number = false, gap = false;
    for (; to < lines.length; to++) {
      const line = lines[to].trim();
      if (!line) gap = true; else if (FOOT.test(line)) foot = true; else if (/^\d{1,3}$/.test(line)) number = true; else break;
    }
    const after = (lines[to] ?? '').trim(), over = (foot || number) && before && after, end = before.slice(-ENDS);
    foot ||= number && ((before.length >= SENTENCE && /[.!?]$/.test(end)) || (isMark(before) && isMark(after)));
    const on = over && !isMark(after) && (foot || gap || before.length >= SENTENCE) && ((/^\p{Ll}/u.test(after) && (!gap || RUNS_ON.test(end) || before.length + 1 + after.split(' ', 1)[0].length > page * 0.8)) || cutsShort(end, after)
      || (!ENDED.test(end) && (RUNS_ON.test(end) || dayCut(before, after) || (before.length >= SENTENCE && !COLUMNS.test(before) && before.length + 1 + after.split(' ', 1)[0].length > page * 0.92))));
    if (!on && over && gap) kept.push('', `\f${lines[to]}`);
    else {
      if (!on && !foot) for (let n = i; n < to; n++) kept.push(lines[n]);
      if (to < lines.length) kept.push(lines[to]);
    }
    if (after) before = after;
    i = to;
  }
  return kept.join('\n');
}
/** How far in a line of a PDF begins that is only its right-hand column's (pageLines in pdf.mjs). */
const RIGHT = 20;
/**
 * A piece of the paper as it is read: down each of its two columns, where a panel ("Contact us", its hours) stands beside the letter, or as it stands. Read across, "Your new 9:00 to 17:00
 * monthly payment is £132.50" was shown as what the letter says. A table is read across: what stands at its left does not run from line to line, or has figures beside it.
 */
function columnsOf(block) {
  const left = [], right = [];
  let beside = 0, runs = 0, words = 0;
  for (const line of block.split('\n')) {
    const text = line.trim(), at = text.search(/\S {3,}\S/);
    if (!text) continue;
    if (/^ */.exec(line)[0].length >= RIGHT) { right.push(text); beside++; if (/\p{L}{3}/u.test(text)) words++; continue; }
    if (at < 0) left.push(text);
    else {
      left.push(text.slice(0, at + 1));
      right.push(text.slice(at + 1).trim());
      beside++;
      if (/\p{L}{3}/u.test(right.at(-1))) words++;
    }
    if (left.length > 1 && /^\p{Ll}/u.test(left.at(-1))) runs++;
  }
  return beside > 1 && words >= beside / 2 && runs > 1 && runs >= left.length * 0.3 ? [left.join('\n'), right.join('\n')] : [block];
}

/**
 * A paper cut into what it says, a line of a table or a sentence at a time, each as it stands but for its spaces. A line broken by the width of the page is joined to the next. A line of a
 * list whose lead turns it round goes with that lead: "You do not need to:" stood over "pay the £45 fee", which was shown by itself as what the letter says (24 Dec 2026).
 */
export const sentencesOf = (paper) => linesOf(paper).filter(({ unsure }) => !unsure).map(({ said }) => said);

/**
 * Marks which of `lines` (linesOf) are the two halves of one sentence that something stands between, or that a narrow page broke, where a word on the other side turns what one says: `half` is shown from its
 * second sentence on, and `open` to its last but one. "pay the £45.00 fee when you apply" stood under the address at a page's foot, and "you do not have to" over it (25 Dec 2026).
 */
const BACK_MOST = 6;   // how many lines may stand between them
function halvesIn(lines, page) {
  for (const [i, line] of lines.entries()) {
    const last = lines[i - 1], begins = line.pieces[0], small = (line.apart ? /^[\p{Ll}\d£€$]/u : /^\p{Ll}/u).test(begins), full = (one) => one.last + 1 + begins.split(' ', 1)[0].length > page * 0.92;
    if (!last || line.item || line.row || line.table || last.row || last.table || (line.listed && !(small && line.apart))) continue;
    if ((ENDED.test(last.end) && !(small && last.end.endsWith('.')) && !cutsShort(last.end, begins)) || !(small || (full(last) && (line.apart ? last.prose && last.pieces.length > 1 && !last.item && !last.listed : line.prose || !figuresIn(last.pieces.at(-1)).length)))) continue;
    const goes = turns(split(line.pieces.join(' '))[0]);
    for (let at = i - 1; at >= Math.max(0, i - BACK_MOST) && (at === i - 1 || !/[.!?]["'’”)]?$/.test(lines[at].end)); at--) {
      const one = lines[at], pieces = split(one.pieces.join(' ')), whole = pieces.length < 2, capital = /^\p{Lu}/u.test(one.pieces[0]);
      if (small && !line.apart && whole && !capital && !full(one)) { if (one.apart) break; continue; }   // of a list with no marks, each line a thing by itself, but for its head: "DO NOT BRING"
      if (one.turned && turns(pieces.at(-1).replace(/\bNo\. ?(?=\d)/g, ''))) line.half = true;   // "Dear Tenant of Garage No. 17,"
      if ((line.apart && one.prose && full(one)) || (goes && (small || line.prose) && (at === i - 1 || full(one)))) one.open = true;
      // what begins with a capital goes on from the line before it, or from none; and a line of its own paragraph that does is where its sentence begins
      if (!whole || !small || one.item || (capital && !line.apart && !(one.apart && !one.prose))) break;
    }
  }
}

/** Those, each { said, unsure, next }, `next` the sentence after it in its paragraph: `unsure` where it may be of the list over it or of another, so that a scene it fits best has nothing beside it, and never the next best ("3 May £19.99" for the 3 June). */
function linesOf(paper) {
  const as = String(paper ?? '').replace(/\r\n?/g, '\n'), page = Math.max(0, ...as.split('\n').map((one) => one.trim().length).filter((long) => long <= PAGE_MOST));   // how wide its lines are
  const isMark = marksOf(as), all = overFeet(as, page, isMark);
  const lines = [];   // { pieces, long, wide, last, end, turned, item, row, apart }: how `wide` its widest and its `last` line are, as a short one ends a thing of a list, `apart` where a gap stands before it, `turned` where it has a word that turns it round
  for (const block of all.split(/\n\s*\n/).flatMap(columnsOf)) {
    const each = block.split('\n').map((words) => words.trim()).filter(Boolean), broken = brokenIn(each, isMark), kinds = rowsOf(each, broken), caps = /\p{Lu}{3}/u.test(block) && !/\p{Ll}/u.test(block), small = (words) => (caps ? words.toLowerCase() : words), prose = isProse(small(block));   // a letter all in capitals: a capital begins nothing in it
    const nth = (line, n) => line.startsWith(`${n} `) && /^\d+ \p{L}/u.test(line) && figuresIn(line)[0]?.at !== 0, numbered = each.some((line) => nth(line, 2));   // "2 June 2027 £54.00 paid" is no second thing: it was lost, or run into the line before it (25 Dec 2026)
    let number = 0;   // of a list that is only numbered: "1 send us your payslips", "2 tell us within 21 days if your wages change"
    let listed = false;   // under a lead, lines with no marks of their own are each a thing by themselves
    for (const [i, one] of each.entries()) {
      const line = one.replace(/ \| |\s+/g, ' '), row = COLUMNS.test(one);   // a row of a table: "... then stop Paracetamol 500 mg" was the end of one row and the start of the next (25 Dec 2026)
      const last = i ? lines.at(-1) : null, counts = numbered && nth(line, number + 1), item = (isMark(line) && markOf(line)) || (counts ? '1' : ''), end = line.slice(-ENDS);
      if (counts) number++;
      // a list, a table or an address: short lines that do not run on; else a paragraph whose lines do
      const goesOn = last && kinds[i] !== 'row' && kinds[i - 1] !== 'row' && !item && !row && !last.row && (/[.!?:]$/.test(last.end) ? (broken[i] && cutsShort(last.end, line)) || (last.end.endsWith('.') && /^\p{Ll}/u.test(line) && (last.item || !listed)) : broken[i] || ((last.long > 55 || last.last >= 30 || (prose && !listed && last.last >= page * 0.7)) && !stopsAt(last, small(line), page, { listed, prose })) || (RUNS_ON.test(last.end) && !last.heads) || (/^[a-z]/.test(line) && (last.item || last.bare || (!listed && last.turned && !last.heads && !stopsAt(last, small(line), page, { listed, prose })))));
      if (goesOn) { last.pieces.push(line); Object.assign(last, { long: last.long + line.length + 1, wide: Math.max(last.wide, line.length), last: line.length, end, turned: last.turned || turns(line), bare: isBare(line), doubt: last.doubt || kinds[i] === 'doubt' || kinds[i] === 'begins' || kinds[i - 1] === 'ends' }); }
      else lines.push({ ...(row ? columnsIn(one) : {}), pieces: [line], long: line.length, wide: line.length, last: line.length, end, turned: turns(line), doubt: kinds[i] === 'doubt', table: kinds[i] === 'row', item, row, listed, prose, apart: i ? '' : block.startsWith('\f') ? 'page' : 'gap', heads: !i && isHead(line) });
      if (end.endsWith(':') || lines.at(-1).heads) listed = true;
    }
  }
  halvesIn(lines, page);
  const found = [];
  let lead = null, under = 0, called = false;   // what a list stands under, how many of its lines have been, and whether that is only what it is called
  let bare = false;   // and whether that has no colon: "Not covered"
  let first = null, unsure = false;   // of a list under what turns it round, its first line, and whether the last may be another list's: "Not paid: ... February £75" stood beside a February that was paid
  for (const [i, { pieces, end, item, row, apart, headless, columns, doubt, table, half, open }] of lines.entries()) {
    const said = split(pieces.join(' ').replace(/^[•▪·*\-–●○■□◦‣►➢\uf0b7\uf0a7] /, '')).map((one) => one.trim()).filter(Boolean), [begins] = said;
    if (!said.length) continue;
    // the same paragraph as the line before, whose last sentence is over: over the end of a page only what plainly speaks of it
    const goes = i && !item && !row && !table && apart !== 'gap' && !lines[i - 1].row && !lines[i - 1].table && /[.!?]["'’”)]?$/.test(lines[i - 1].end) && (!apart || TAKES_BACK.test(begins) || OF_BEFORE.test(begins));
    const put = (said, unsure = false) => { for (const [n, one] of said.entries()) found.push({ said: one, unsure: unsure || doubt || (half && one === begins) || (open && n === said.length - 1) || isBare(one) || /,$/.test(one) || (!/[.!?]$/.test(one) && RUNS_ON.test(one)), columns, goes: n > 0 || (goes && one === begins) }); };
    const short = SHORT.test(end) || MAY_END.test(end), ends = /[.!?]$/.test(end) && !(short && table);   // "£396.00 Barton Homes Ltd.", a row under "Not paid:", is no sentence: it, and all after it, lost the "not" (25 Dec 2026)
    if (lead && !called && under && !apart && !item && short && !table && !/^\p{Ll}/u.test(said[0])) { unsure = true; put(said, true); continue; }   // of that list, or a sentence after it
    if (lead && !(item || !under || (!apart && (!ends || (!called && !first.item && /^\p{Ll}/u.test(said[0])))))) lead = null;   // "the late fee of £45, / the interest of £12." is one list, full stop and all
    const own = said.at(-1), next = lines[i + 1], states = said.length === 1 && STANDS.test(own);
    if (called && lead && !item && (states || ends || end.endsWith(':') || !dayAndSum(own))) lead = null;
    if (lead && !called && under) {
      // a list that says no itself is another: "Do not:" after "Do not pay if:"
      if (!item && said.length === 1 && (ONLY_STANDS.test(own) || (end.endsWith(':') && turns(own) && /^\p{Lu}/u.test(own) && !GOES_ON.test(own)))) lead = null;
      else unsure ||= item !== first.item || (!item && (states || ANEW.test(own) || (/[£€$]/.test(first.own) && !/[£€$]/.test(own) && /[£€$]/.test(next?.pieces[0])) || (dayAndSum(first.own) && !dayAndSum(own))));
    }
    if (lead && !under) { first = { own, item }; unsure = false; }
    if (lead && !called && under && apart === 'page' && !item && !ends) unsure = true;   // the rest of that list, or the first of the next page's
    if (headless) { put(said, true); continue; }   // a row with a bare number, or two sums, which the heads of their columns alone explain: "28 December 15 mg 3" is three tablets, not three times
    if (lead && !called && unsure) { put(said, true); continue; }   // neither with "not" over it nor without: none is shown
    if (lead && !(called && (states || ends || (!lead.endsWith(':') && !/[£€$]/.test(own))))) said[0] = `${lead} ${under++ || bare ? '... ' : ''}${said[0]}`;
    put(said, lead !== null && lead.length > LEAD_MOST);
    if (item) continue;
    const name = own.length <= CALLED_MOST && !/\d/.test(own) && !LEADS_IN.test(own);
    const over = next && !next.apart && !row && /[£€$]/.test(next.pieces[0]);   // straight over a sum
    // "Already paid", or "We do not agree to give back", with no colon; or with a full stop: "We have not received these payments."
    const heads = (over || (isHead(own) && next && !next.apart)) && (isHead(own) || (name && !ends && (states || ((turns(own) || (DENIES.test(own) && own.split(' ').length < 4)) && isItem(next.pieces[0]))))
      || (ends && said.length === 1 && own.length <= 60 && !/\d/.test(own) && turns(own) && dayAndSum(next.pieces[0])));
    if (end.endsWith(':') || (!ends && !row && next?.item) || heads) {
      called = !turns(said.at(-1)) && !DENIES.test(own);
      bare = heads && !end.endsWith(':');
      lead = !called ? said.at(-1).slice(0, LEAD_MOST + 1) : name && (heads || end.endsWith(':')) ? own : null;
      under = 0;
    }
  }
  // what each has before and after it in its paragraph, wherever the page broke its lines: "your rent would go up to £735 in April." was shown without "That is not happening now" (25 Dec 2026)
  const next = (n) => (found[n + 1]?.goes ? found[n + 1] : null);
  for (const [n, one] of found.entries()) Object.assign(one, { before: one.goes ? found[n - 1] : null, next: next(n), after: [next(n), next(n) && next(n + 1), next(n) && next(n + 1) && next(n + 2)].filter(Boolean) });
  return found;
}

/** True for a letter, by how it begins or ends: a message, a notice or a contract is not "your letter". */
export const isLetter = (paper) => String(paper ?? '').split('\n').map((line) => line.trim())   // a line at a time: a pattern that may cross a gap of any length was tried from each place in it
  .some((line) => /^(?:dear|to whom it may concern)\b|\byours (?:sincerely|faithfully|truly)\b|\bour ref(?:erence)?\b/i.test(line) || /\b(?:yours|sincerely|faithfully|kind regards|best wishes) ?,?$/i.test(line.slice(-16)));

/** The most words of a sentence with nothing in it but a number to ring: a longer one is cut after them. Any other is shown whole, up to WHOLE_MOST: longer than that it is no sentence, but a page read as one. */
export const WORDS_MOST = 20, WHOLE_MOST = 160;
/** A sum or a day written in a way that figuresIn does not know, once the numbers to ring are out: "03/06", "10.30", "the 14th", "by Friday", "before the end of June". */
const OTHERWISE = /\d|\b(?:January|February|March|April|May|June|July|August|September|October|November|December|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)\b/;
/**
 * `said`, a sentence, as it is shown where `figures` of its `all` are a scene's: whole, on as many lines as it needs, or null. Nothing is ever taken out of the middle, and no end is put back on: cut to the
 * words round its figures, "you still owe £845.00 in rent for the flat ..., although the service charge ... has been paid" was shown as "you still owe £845.00 in rent ... has been paid" (25 Dec 2026). Only one
 * that has no sum, day, time or length of time in it, and no word that turns it round, is cut, and ends in its dots.
 */
function cut(said, figures, all) {
  const words = said.split(' '), whole = words.length <= WHOLE_MOST ? said : null;
  if (!whole || words.length <= WORDS_MOST || turns(said) || all.some(({ is }) => !is.startsWith('ring')) || OTHERWISE.test(all.reduceRight((left, { at, said: { length } }) => left.slice(0, at) + left.slice(at + length), said))) return whole;
  const to = Math.max(WORDS_MOST, said.slice(0, figures[0].at + figures[0].said.length).split(' ').length + 2);
  return to < words.length - 3 ? `${words.slice(0, to).join(' ')} ...` : whole;   // three words are no gap
}

const PLAIN = new Set('the a an and or of to in on at by for from with is are was were be been it its this that you your they their we our us i as if not no will can must may have has had do does so up out all any than then there here before after until within only still now more less than most least last first next again also but just'.split(' '));
const DAYS = new Set([...MONTHS, ...'jan feb mar apr jun jul aug sep sept oct nov dec mon tue tues wed thu thur thurs fri sat sun'.split(' '), 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
/** What `words` are about: each that means something, cut to its first five letters, so that "signed" is "signing"; but for those of a figure, as every "30 days" has "days" in it. */
function meant(words) {
  const text = String(words), rest = [];
  let from = 0;
  for (const { at, said } of figuresIn(text)) { rest.push(text.slice(from, at)); from = at + said.length; }
  return new Set([...rest, text.slice(from)].join(' ').toLowerCase().match(/[a-z]{3,}/g)?.filter((word) => !PLAIN.has(word) && !DAYS.has(word)).map((word) => word.slice(0, 5)) ?? []);
}
/** The months and the days of the week in `words`: of "January £75" and "February £75" they tell which. */
const daysIn = (words) => new Set(String(words).toLowerCase().match(/[a-z]{3,}/g)?.filter((word) => DAYS.has(word)).map((word) => word.slice(0, 3)) ?? []);   // "Mar" is March
/** A scene that says something is not so. */
const SAYS_NO = /\b(?:not|no|never|nor|neither|none|nothing|nobody|cannot|without)\b|n['’]t\b/i;
/** What somebody asked for, or was told before: not yet what the paper says of it. */
const ASKED = /^(?:(?!(?:that|which|as|if|when|not|must|who)\b)[^\s,.]+ ){0,9}(?:(?:you|we|i|they)(?: have| had| also| first){0,3} (?:asked|told|said|wrote|applied|wanted|sent|offered|thought)|(?:letter|notice|bill|email|message|leaflet)s?(?: [^\s,.]+){0,5} (?:told|said|gave|asked))\b/i;
/** A sentence that speaks of the one before it: "We will not do this for you until 4 January.", "That date has passed, but we will still take £35" */
const OF_BEFORE = /^(?:(?:[^\s,.]+ ){1,6}(?:do|does|did|done|doing) (?:this|that)|(?:this|that) (?:date|day|time|sum|amount|offer)|it (?:will|does|is|was|has))\b/i;
/** A line that only leads into the ones under it, and says less alone than nothing: "It will go up to £145 on 4 January unless:" */
const LEADS_ONLY = /\b(?:if|unless|until|when|not|to|except)\b[^:.]*:$/i;
/** A scene that says something is paid, and a line that says something is not. */
const PAID = /\b(?:paid|received)\b/i;
const HAS_PAID = /\b(?:have|has|was|were|been|already|you|we) paid\b/i;
const NOT_PAID = /\b(?:not (?:yet )?(?:been )?(?:paid|received|reached|arrived)|never (?:been )?(?:paid|received|made)|missed|unpaid|overdue)\b/i;
/** What says that a sum need not be paid (any more), and what says that it still must be: looked for in this order, as "not paid" has "paid" in it. */
const LET_OFF = /\bno (?:more )?need (?:for (?:you|anybody|anyone) )?to pay\b|\b(?:not|never|no longer|(?:do|does|did|wo|need)n['’]t) (?:have to|need to|be asked to|having to)(?::(?: \.\.\.)?(?: (?:[^\w\s]|\(?\w{1,4}[.)]))?)? (?:pay|owe)\b|\byou (?:do not|don['’]t|will not|won['’]t|need not|needn['’]t|no longer|never) (?:pay|owe)\b|\bnothing (?:more |left )?to pay\b|\blet(?:ting)? you off\b|(?<!\b(?:not|never|nobody has|\w+n['’]t) )\bbeen let off\b/gi;
const STILL_OWED = /\b(?:(?:still|left|yet) to (?:be )?pa(?:y|id)|you owe|(?:still|now|is|are) owed?|owing|outstanding|overdue|unpaid|not (?:yet )?(?:be(?:en)? )?(?:paid|upheld|received|cancell?ed|written off|waived|refund(?:ed)?|dropped|let off)|missed (?:payments?|instal?lments?|rent)|(?:have|has|need) to pay|must pay|will (?:cost|owe|be charged)|to be paid|(?:is|are|now|falls?) due|due (?:on|by|\d))\b/gi;
/** What says that it is over; the first few say so of a sum and of nothing else, so that a line that says none of it is no help beside them. */
const OVER = /\b(?:cancell?ed|written off|waived|(?:is|are|was|were|been|already|have|has|you|now) paid)\b/i, SETTLED = /\b(?:cancell?ed|written off|waived|refunded|drop(?:ped)?|taken off|credited|received|(?<!\bget |\bgets |\bbe )paid)\b/i;
/** What says that nobody is asked for a sum, of which it need not be said that it is not paid. */
const UNCHARGED = /\b(?:do not|does not|did not|will not|have not|has not|had not|never|don['’]t|didn['’]t|won['’]t|haven['’]t|hasn['’]t) (?:be |been )?charged?\b(?! (?:\w+ ){0,3}(?:more|extra|less|until|unless|if)\b)/i;
/** And what says that a day or a time is off, with no word in it that says no. */
const OFF = /\b(?:is|are|was|were|has|have|had|be|been)(?: (?:now|also|already|since|therefore|all|both)){0,2} (?:withdrawn|postponed|called off|put off|stopped|closed|shut)\b/i, INSTEAD_OF = /\b(?:instead of|(?:moved|changed|switched|brought forward|put back|rescheduled|rearranged)(?: (?!to\b)[^\s,.]+){0,4} from) (?:(?:at|on|by|the|about|from) ){0,2}(?:[a-z]{3,6}day,? )?$/i;
/** A sum that need not be paid yet, which is no sum let off; and what is closed as it has been dealt with, which shuts no day. */
const FOR_NOW = /\bpay\b[^.!?]*\b(?:until|till|before) (?:the )?\d/i;
const DONE_WITH = /\b(?:complaint|claim|case|application|enquiry|request)s? (?:is|are|was|were|has been|have been|will be) (?:now )?closed\b/i;
/** A scene whose "no" is not of its day or time, but of what is before it or after it ("No food after 10pm"), or of being late for it: and what a sentence of the paper says that sets such an end. */
const ROUND = /\b(?:after|past|beyond|before|until|till|later than) (?:the )?(?:[a-z]{3,6}day,? )?$/i, LATE = /\b(?:do not|don['’]t|never) (?:miss|be late|pay (?:it )?late|leave it|forget|delay)\b/i;
/** A "no" of what is after a day has no sentence of what begins then: "No Income Support after 7 July" beside "From 7 July you will get Pension Credit". Nor has "You don't have to leave after 30 May" the one its term ends in. */
const AFTER = /\b(?:after|past|beyond|later than) (?:the )?(?:[a-z]{3,6}day,? )?$/i, NOT_BOUND = /\b(?:(?:don['’]t|not|never) have|need) to\b/i;
const BEGINS_AT = /\b(?:from|after|since|start(?:s|ing)?|begin(?:s|ning)?|opens?)(?: (?:again|on|at|from|the|[a-z]{3,6}day,?))* $/i, IS_OFF = /\b(?:off|closed|shut|out of (?:use|order))\b/i;
const AN_END = /\b(?:until|till|by|before|after|from|last|final|due|ends?|ending|stops?|finish(?:es)?|expires?|runs? out|leave|arrive|opens?|closes?|starts?|begins?)\b/i;
/** How many of what `words` say to take, or how often, by what is counted: "No more than 4 doses in 24 hours" is not of the medicine with "more than 3 doses in 24 hours". */
const COUNTED = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve) (?:more |extra )?(dose|tablet|capsule|pill|puff|drop|sachet|spoonful|time)s?\b/gi, AS_NUMBER = Object.fromEntries('one two three four five six seven eight nine ten eleven twelve'.split(' ').map((word, i) => [word, String(i + 1)]));
const countsIn = (words) => { const by = {}; for (const [, n, what] of String(words).matchAll(COUNTED)) (by[what.toLowerCase()] ??= new Set()).add(AS_NUMBER[n.toLowerCase()] ?? n); return by; };
/** Every other number in `words`, of no unit: "up to a maximum of 8 in 24 hours". */
const bareIn = (words) => new Set([...figuresIn(words).reduceRight((left, { at, said }) => left.slice(0, at).replace(/\S+ (?:to|or|-) $/, '') + ' | ' + left.slice(at + said.length), words).matchAll(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b(?! ?(?:ml|mg|mcg|g)\b)/gi)].map(([n]) => AS_NUMBER[n.toLowerCase()] ?? n));
/** Whether `words` say of a sum that it is `clear` (paid, cancelled, written off) or `owed`: '' where they say neither, `both` where both are in them, and `plain` where it is said in so many words. */
function standing(words) {
  let clear = false, owed = false, off = false;
  const left = words.replace(LET_OFF, () => { clear = off = true; return ' '; }).replace(STILL_OWED, () => { owed = true; return ' '; });
  clear ||= SETTLED.test(left);
  return { is: clear && owed ? 'both' : clear ? 'clear' : owed ? 'owed' : '', plain: off || OVER.test(left) };
}

/** How much a figure says for itself: a sum, a number to ring or a day is seldom said of two things, "14 days" often is. */
const WEIGHT = { '£': 3, '€': 3, $: 3, r: 3, d: 3, t: 2, '%': 2, f: 1 };

/** `quoted`, a sentence, with the one `before` it where it speaks of that, and the one after it (`next`) where that takes it back, or `asked`, as that is the answer; nothing where either may be only the half of one. */
function withOthers(quoted, one, asked) {
  const before = !asked && one.before && OF_BEFORE.test(one.said) ? one.before : null, next = one.next && (asked || TAKES_BACK.test(one.next.said) || MAY.test(one.next.said)) ? one.next : null;
  return !quoted || before?.unsure || next?.unsure ? '' : [before?.said, quoted, next?.said].filter(Boolean).join(' ');
}

/**
 * Where each of `marks` stands in `quoted`, or null where that is what the page finds by itself (marksIn, slip.js): of a figure that is there more than once ("We took £50.00 on 3 May and £50.00 on
 * 13 May"), the one whose part of the sentence has most of the scene's other words and figures in it, else the first.
 */
function placesOf(quoted, marks, { words, days, shared }) {
  const found = figuresIn(quoted), parts = [...quoted.matchAll(/(?:(?!,? (?:and|but|or|then|while|though|although|so) |[,;:.!?] ).)+/g)].map((part) => ({ from: part.index, to: part.index + part[0].length })), alone = marksIn(quoted, marks);
  const at = marks.map((mark, i) => {
    let best = null;
    for (const one of found) {
      if (one.said.replace(/[.,;:]+$/, '') !== mark) continue;
      const { from, to } = parts.findLast((part) => part.from <= one.at) ?? { from: 0, to: quoted.length }, part = quoted.slice(from, to), most = [...meant(part)].filter((word) => words.has(word)).length + [...daysIn(part)].filter((day) => days.has(day)).length + new Set(found.filter((other) => other.is !== one.is && other.at >= from && other.at < to && shared.includes(other.is)).map(({ is }) => is)).size;
      if (!best || most > best.most) best = { at: one.at, most };
    }
    return best?.at ?? alone[i];
  });
  return at.some((from, i) => from !== alone[i]) ? at : null;
}

/**
 * The most lines of a paper that is read for what it says: next to no letter has so many, and everybody else waits while ten thousand are gone through. Of a longer one no part is read
 * either: a figure that is there twice is on no slip, and the part left out may have it again.
 */
const LINES_MOST = 3000;
/**
 * `paper` as quotesFor goes through it: { all, said }, its sentences with what each has in it, and in how many of them each figure is. It hangs on the paper alone, so whoever asks again as
 * each scene is written keeps it: a bank's 300 rows were read anew for each of eight scenes, a sixth of a second at a time (25 Dec 2026).
 */
export function readPaper(paper) {
  const said = new Map();
  if ((String(paper ?? '').match(/\n/g)?.length ?? 0) >= LINES_MOST) return { all: [], said };
  const all = linesOf(paper).map(({ said, unsure, columns, before, next, after }) => ({ said, unsure, columns, before, next, after, figures: figuresIn(said), words: meant(said), days: daysIn(said) }));
  for (const { figures } of all) for (const is of new Set(figures.map((one) => one.is))) said.set(is, (said.get(is) ?? 0) + 1);
  return { all, said };
}

/** "Ask again within one month": how long there is to do it, which "one month's notice" is not. */
const WITHIN = /\bwithin (?:just |only )?(?:one|an?|1) /i;

/** What a film says of a letter that is a trick: "This is a scam", "It looks like a fake". Nothing of such a letter is shown: "To stop your arrest you must pay £2,998.45 before 4pm today." stood under "Do not pay" (25 Dec 2026). */
const A_SCAM = /(^|[^\p{L}])(?:this|it|that|(?:this|the|your) (?:letter|message|text|email|call|bill|notice))(?:['’]s| is| looks| may| could| might| sounds| seems| must| has)(?: [\p{L}]+){0,4}? (scam|fraud|fake|con|trick)(?![\p{L}])/giu;
export const callsItAScam = (words, paper) => [...String(words).matchAll(A_SCAM)].some((m) => !/\b(?:not|never|no|about|after|because|against|from)\b|n['’]t\b/i.test(m[0]) && !/\b(?:if|when|whether|think|unless)\b[^.!?]*$|\b(?:if you (?:ever )?(?:get|see) an?|(?:any|some)(?:body|one) (?:who|asks|rings|calls|does))\b/i.test(words.slice(0, m.index + m[1].length)) && !new RegExp(`\\b${m[2]}(?:s|mers?|sters?|ulent)?\\b`, 'i').test(paper));

/**
 * For each of `scenes`, what `paper` itself says of its figures: { said, marks }, `said` cut out of the paper and `marks` the figures of it that the scene says too (with `at`, placesOf), or null where the scene says
 * none that the paper has. The caption's figures count for three times the line's, as they are what is on the screen. The paper is read here, unless it has been (readPaper).
 */
export function quotesFor(scenes, paper, { all, said } = readPaper(paper)) {
  if (scenes.some(({ title = '', caption = '', say = '' }) => [title, caption, say].some((words) => callsItAScam(words, paper)))) return scenes.map(() => null);
  return scenes.map(({ title = '', caption = '', say = '' }) => {
    const shown = new Set(figuresIn(`${title}. ${caption}`).map((one) => one.is)), heard = new Set(figuresIn(say || '').map((one) => one.is)), words = meant(`${title} ${caption} ${say}`), days = daysIn(`${title} ${caption} ${say}`);
    const flat = caption.replace(/[^.!?]*\?|yes or no/gi, ''), kept = flat.replace(LATE, ' '), denied = SAYS_NO.test(flat) || DENIES.test(flat), dayOff = SAYS_NO.test(kept) || DENIES.test(kept.replace(/\bmissed\b/gi, '')), sums = [...shown].filter((is) => '£€$'.includes(is[0]) && said.has(is)), stands = sums.length && !(FOR_NOW.test(caption) && standing(caption).is === 'clear') ? standing(caption) : { is: '' }, on = [...shown].filter((is) => is.startsWith('day') && said.has(is));
    const past = new Set(), round = new Set(NOT_BOUND.test(flat) ? [] : figuresIn(flat).filter(({ is, at }) => { const to = flat.slice(Math.max(0, at - 40), at); if (AFTER.test(to)) past.add(is); return ROUND.test(to); }).map(({ is }) => is)), counts = countsIn(caption);
    let best = null;
    for (const one of all) {
      // a line with the scene's day and none of its sums, where the paper says one of them, is about something else: "Pay in full by 3 December" beside "Pay £449.53 by 3 December to settle for less"
      if (sums.length && !one.figures.some(({ is }) => sums.includes(is)) && !/\bpay (?:this|it|that)\b/i.test(one.said)) continue;
      const shared = one.figures.filter(({ is }) => shown.has(is) || heard.has(is)), different = new Set(shared.map(({ is }) => is));
      if (!different.size) continue;
      // the scene's sum on another day ("£18 for September, on the 18th" beside the £18 of 4 July); and one that the scene says is paid or cancelled beside a line that has it owed, or the other
      // way: nothing is shown but what the paper goes on to say of it, or the line that agrees
      let amiss = sums.length > 0 && on.length > 0 && !on.some((day) => one.figures.some(({ is }) => is === day)) && (one.figures.some(({ is }) => is.startsWith('day')) || shared.some(({ is }) => sums.includes(is) && said.get(is) > 2)), whole = '';
      const counted = countsIn(one.said);
      amiss ||= Object.keys(counts).some((what) => counted[what] && ![...counts[what]].some((n) => counted[what].has(n) || bareIn(one.said).has(n)));
      if (['clear', 'owed'].includes(stands.is)) {
        const { is } = standing(one.said);
        if (is ? is !== 'both' && is !== stands.is : stands.is === 'clear' && stands.plain && !UNCHARGED.test(one.said)) {
          const to = /[.!?]$/.test(one.said) ? one.after.findIndex(({ said: after, unsure }) => !unsure && standing(after).is === stands.is && figuresIn(after).every(({ is }) => !'£€$'.includes(is[0]) || sums.includes(is))) : -1;
          if (to < 0) amiss = true; else whole = [one, ...one.after.slice(0, to + 1)].map((each) => each.said).join(' ');
        }
      }
      const alike = [...one.words].filter((word) => words.has(word)).length;
      // a day, a time or a length is often said of two things in one letter: it must be of the same thing, or a line of a list, or be said only once. So must any figure that is only heard
      const sure = shared.some(({ is }) => shown.has(is) && '£€$r%'.includes(is[0])) || (shared.some(({ is }) => shown.has(is)) ? alike > 0 || different.size > 1 || (one.said.split(' ').length < 8 && !/[.!?]$/.test(one.said)) || shared.some(({ is, said: as }) => shown.has(is) && said.get(is) === 1 && (!/^(?:one|a) /i.test(as) || (WITHIN.test(caption) && WITHIN.test(one.said) && String(paper).match(new RegExp(`(?<!\\b(?:each|every|per) |\\d a )\\b${/day|week|month|year/i.exec(as)[0]}\\b`, 'gi'))?.length === 1))) : alike > 1 || (alike > 0 && different.size > 1));
      if (!sure) continue;
      const worth = [...different].reduce((sum, is) => sum + WEIGHT[is[0]] * (shown.has(is) ? 3 : 1), 0) + Math.min(4, alike) + (one.said.split(' ').length < 5 ? -1 : 0) + ([...one.days].some((day) => days.has(day)) ? 1.5 : 0) - (amiss ? 0.5 : 0);
      if (best && (worth < best.worth || (worth === best.worth && !one.unsure))) continue;
      // what somebody asked or was told goes with what the paper says of it next: "You asked for £640. We cannot pay this."
      const more = ASKED.test(one.said) && one.next, says = turns(one.said) || DENIES.test(one.said), when = shared.every(({ is }) => /^(?:day|time)/.test(is));
      // a scene that says "not" or "no", beside a row of a table or a day that does not: "Do not go on 19 January" had "The last one to take is on 19 January", which was of tablets
      const alone = !says && !more && (when ? dayOff && !(OFF.test(one.said) && !DONE_WITH.test(one.said)) && !shared.some(({ at }) => INSTEAD_OF.test(one.said.slice(Math.max(0, at - 60), at))) && !(AN_END.test(one.said) && shared.some(({ is, at }) => round.has(is) && !(past.has(is) && BEGINS_AT.test(one.said.slice(Math.max(0, at - 40), at)) && !IS_OFF.test(one.said)))) : denied && !/[.!?]$/.test(one.said));
      // "You have paid £80" beside "The payments, £80 altogether, have not been received"
      const against = (!denied && PAID.test(caption) && NOT_PAID.test(one.said) && !HAS_PAID.test(one.said)) || (/\bnot upheld\b/i.test(one.said) && !/\bupheld\b/i.test(caption));   // "The £60 fine stands" beside "Cooper Street £60 Not upheld": it was the complaint that was not
      if (one.columns?.every((is) => is.startsWith('day'))) continue;   // the heads of a table: "Medicine   Until 17 January   From 18 January"
      const quoted = one.unsure || amiss || alone || against || LEADS_ONLY.test(one.said) || one.columns?.some((is, i, of) => !shown.has(is) || of.indexOf(is) !== i) ? '' : whole ? whole : withOthers(more ? one.said : cut(one.said, shared, one.figures), one, more);
      best = { quoted, shared, worth };   // where the best cannot be shown nothing is, and never the next best
    }
    if (!best?.quoted) return null;
    const marks = [...new Set(best.shared.map((one) => one.said.replace(/[.,;:]+$/, '')))].filter((mark) => best.quoted.includes(mark)), at = placesOf(best.quoted, marks, { words, days, shared: best.shared.map(({ is }) => is) });
    return { said: best.quoted, marks, ...(at ? { at } : {}) };
  });
}
