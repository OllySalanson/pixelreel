// A line, or a few words of a picture, read in pieces: its words, and each figure in it as what it is. "£50" and "50 pounds" are the same sum, "5:30pm" is a
// time and no 5, and "0300 123 1234" is one number to ring. So a line that is put right (src/line.js) puts right the same figure where it is shown, in the way
// it is written there, and no other: "5 days" become "6 days" made £5,000 into £6,000, and a number to ring kept its last four figures (25 Dec 2026). Pure.

/** A number as it is written, with its thousands and its parts of one. */
const NUM = "\\d+(?:[.,'\u2019]\\d+)*";
const at = (source) => new RegExp(source, 'iuy');
const URL = at('(?:https?:\\/\\/)?[\\p{L}\\p{N}][\\p{L}\\p{N}-]{0,40}(?:[.@][\\p{L}\\p{N}-]{1,40}){1,5}(?:\\/[^\\s,;]{0,80}[^\\s,;.!?)])?');
const WORD = at("\\p{L}[\\p{L}\\p{M}\\p{N}]*(?:(?:['\u2019](?!s(?![\\p{L}\\p{N}]))|&)[\\p{L}\\p{N}]+)*"), WHOSE = at("['\u2019]s(?![\\p{L}\\p{N}])");   // "Green's" is Green, and whose it is
/** Thousands, millions: "5 million", and "\u00a35m". */
const SCALES = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, k: 1e3, m: 1e6, bn: 1e9 }, SCALE = '(?:\\s(?:thousand|million|billion|trillion)(?![\\p{L}]))?';
const RAW = at('\\d+(?:\\/\\d+)+|\\d*(?!\\d)\\p{N}+'), CODED = at('\\d+(?!st\\b|nd\\b|rd\\b|th\\b)(\\p{L}+)[\\p{L}\\p{N}]*'), NUMBER = at(`(${NUM})(?:(st|nd|rd|th)|(\\s(?:thousand|million|billion|trillion)(?![\\p{L}])))?(?![\\p{N}])`), PERCENT = at(`(${NUM})(\\s?%|\\s?(?:per ?cent|prozent|pour cent|por ciento|por cento|per cento|procent)(?![\\p{L}]))`);
const SIGNED = at(`(\\p{Sc})\\s?(${NUM})(${SCALE.slice(0, -1)}|(?:k|m|bn)(?![\\p{L}\\p{N}]))?`), SUM = at(`(${NUM})(${SCALE})(\\s?[\u00a3\u20ac](?!\\d)|[\\s-](?:pounds?|quid)(?! (?:of|in weight)\\b)(?![\\p{L}\\p{N}])|\\s(?:euros?|dollars?|pence)(?![\\p{L}\\p{N}])|p(?![\\p{L}\\p{N}]))`);
/** "2 pounds 50", with nothing after it that the 50 might be a number of. */
const AND_PENCE = at('(\\d+)\\s(pounds?|euros?|dollars?)\\s(\\d\\d)(?:\\s?(?:p|pence|cents?))?(?=$|[.,;:!?)]|\\s(?!\\d|(?:per ?cent|children|people|men|women|degrees?|g|kg|ml|mg|km|cm|m|minute|min|hour|day|week|month|year|mile)(?![\\p{L}])|(?!(?:this|plus|less|as|is|was|always|perhaps|unless|across|towards|its|has|does|us)(?![\\p{L}]))\\p{L}+s(?![\\p{L}])))');
/** "half past 9", "10 past 6", "quarter to 9". */
const PAST = at('(half|(?:a\\s)?quarter|\\d{1,2})\\s(past|to)\\s(\\d{1,2})(\\s?[ap](?:m|\\.\\s?m\\.?)(?![\\p{L}\\p{N}]))?(?![\\p{L}\\p{N}]|[.:]\\d)');
const CLOCK = at('(\\d{1,2})([:.])([0-5]\\d)(\\s?[ap](?:m|\\.\\s?m\\.?))(?![\\p{L}\\p{N}])'), HOUR = at('(\\d{1,2})(\\s?[ap](?:m|\\.\\s?m\\.?))(?![\\p{L}\\p{N}])'), TIME = at('(\\d{1,2})(:)([0-5]\\d)(?![\\d:])');
const GROUP = at('([ -])(\\(?\\d+\\)?)(?!\\d|[.,:/]\\d|\\s?%|[\\p{L}])'), FIRST = at('\\+?\\(?\\d+\\)?(?!\\d|[.,:/]\\d|\\s?%|[\\p{L}])');
/** What money a word or a sign says it is. */
const signOf = (said) => { const word = said.replace(/^[\s-]+/, '').toLowerCase(); return /^(pound|quid|\u00a3)/.test(word) ? '\u00a3' : /^(euro|\u20ac)/.test(word) ? '\u20ac' : word.startsWith('dollar') ? '$' : /^p/.test(word) ? 'p' : word; };
/** A number for what it comes to, however it is written: 1,250 and 1250, 50 and 50.00. */
const amountOf = (num) => { const one = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(num) ? num.replace(/,/g, '') : /^(?:\d+|\d{1,3}(?:\.\d{3})+),\d\d$/.test(num) ? num.replace(/\./g, '').replace(',', '.') : num; return /^\d+(\.\d+)?$/.test(one) && one.length < 16 ? Number(one) : one; };

/** A figure's { amount, base, scale }: what it comes to, what is written of it, and by how much that is to be multiplied. */
const scaled = (num, word) => { const base = amountOf(num), scale = SCALES[word?.trim().toLowerCase()] ?? 1; return { base, scale, amount: typeof base === 'number' ? Math.round(base * scale * 100) / 100 : base }; };

/** The figures of a number to ring, a sort code or a long reference that stands at `start`, however it is spaced: how far it goes, or 0. */
function digitsTo(text, start) {
  FIRST.lastIndex = start;
  const groups = [], first = FIRST.exec(text)?.[0];
  if (!first) return 0;
  let end = start + first.length, best = 0;
  for (let group = first, sep = ''; group; ) {
    groups.push({ size: group.replace(/\D/g, '').length, sep });
    const all = groups.reduce((sum, { size }) => sum + size, 0), of = groups.length, even = groups.slice(1).every((one) => one.sep === groups[1].sep), begins = first.replace(/^\(/, '');
    if (begins.startsWith('+') ? all >= 11 && all <= 13
      : begins.startsWith('0') && (all === 10 || all === 11 || (all === 8 && (of === 1 || (of === 2 && groups[0].size === 4))))
        || (begins === '116' && of === 2 && groups[1].size === 3) || (even && of === 3 && groups.every(({ size }) => size === 2)) || (even && of > 2 && groups.every(({ size }) => size > 2) && !begins.startsWith('0'))) best = end;
    if (all > 24) break;
    GROUP.lastIndex = end;
    const next = GROUP.exec(text);
    if (!next) break;
    [, sep, group] = next;
    end += next[0].length;
  }
  return best;
}

/** The figure that begins at `start` in `text`, or null: its `kind`, what it comes to, and how it is written. */
function figureAt(text, start, weighed) {
  const read = (pattern) => { pattern.lastIndex = start; return pattern.exec(text); };
  const to = digitsTo(text, start);
  if (to) { const said = text.slice(start, to); return { kind: 'digits', text: said, num: said.replace(/\D/g, '') }; }
  let found = read(SIGNED);
  if (found) return { kind: 'sum', text: found[0], num: found[2], sign: found[1], ...scaled(found[2], found[3]) };
  if ((found = read(RAW))) return { kind: 'raw', text: found[0], num: found[0] };
  if ((found = read(CLOCK)) || (found = read(TIME))) return { kind: 'time', text: found[0], num: `${found[1]}${found[2]}${found[3]}`, hour: Number(found[1]), mark: found[2], minute: Number(found[3]), half: found[4] ?? '' };
  if ((found = read(HOUR))) return { kind: 'time', text: found[0], num: found[1], hour: Number(found[1]), mark: '', minute: 0, half: found[2] };
  if ((found = read(PAST)) && !(found[2].toLowerCase() === 'to' && /\d/.test(found[1])) && Number(found[3]) < 25) {
    const minute = { half: 30, quarter: 15 }[found[1].toLowerCase().replace(/^a\s/, '')] ?? Number(found[1]), before = found[2].toLowerCase() === 'to', hour = Number(found[3]);
    if (minute < 60) return { kind: 'time', text: found[0], num: found[0], hour: before ? (hour + 11) % 12 || 12 : hour, mark: '', minute: before ? 60 - minute : minute, half: found[4] ?? '', spoken: true };
  }
  if ((found = read(PERCENT))) return { kind: 'percent', text: found[0], num: found[1], ...scaled(found[1]) };
  if (!weighed && (found = read(AND_PENCE))) return { kind: 'sum', text: found[0], num: `${found[1]}.${found[3]}`, sign: signOf(found[2]), ...scaled(`${found[1]}.${found[3]}`), apart: found[2] };
  if ((found = read(SUM)) && !(weighed && /pound/i.test(found[3]))) return { kind: 'sum', text: found[0], num: found[1], sign: signOf(found[3]), ...scaled(found[1], found[2]) };
  if ((found = read(CODED)) && !COUNTED.has(oneOf(found[1].toLowerCase())) && !/^\d*[1-9]s$/.test(found[0])) return { kind: 'word', text: found[0], key: found[0].toLowerCase() };   // flat 5a, 1AA of a postcode, 4G
  if ((found = read(NUMBER))) return { kind: 'number', text: found[0], num: found[1], ...scaled(found[1], found[3]), nth: found[2] ?? '' };
  return null;
}

const LOW = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/**
 * `text` with each number said in words as its figures, "twenty-eight days" as "28 days", as a line is written for the voice and its picture has them short: { text, spans }, `spans` where each stands,
 * in the new text and in the old. "one" is a number only of something counted: "one of them" is nobody's.
 */
function inFigures(text) {
  const words = [...text.matchAll(/\p{L}+/gu)].map((found) => ({ word: found[0].toLowerCase(), at: found.index, end: found.index + found[0].length })), spans = [];
  if (!words.some(({ word }) => LOW.includes(word) || TENS.includes(word) || word === 'hundred' || word === 'thousand' || word === 'million')) return { text, spans };
  const next = (n, any = /^[ -]$/) => (n < words.length && any.test(text.slice(words[n - 1].end, words[n].at)) ? words[n].word : null);
  // each reads from word `n`: [what it comes to, the word after it]
  const tens = (n, word = words[n]?.word) => {
    const ten = TENS.indexOf(word) + 2, one = LOW.indexOf(next(n + 1) ?? '');
    return ten > 1 ? (one > 0 && one < 10 ? [ten * 10 + one, n + 2] : [ten * 10, n + 1]) : LOW.includes(word) ? [LOW.indexOf(word), n + 1] : null;
  };
  const rest = (sum, n, read) => { const by = next(n, /^ $/) === 'and' && next(n + 1, /^ $/) ? n + 1 : next(n, /^ $/) ? n : 0, more = by && read(by); return more && more[0] ? [sum + more[0], more[1]] : [sum, n]; };
  const hundreds = (n) => { const few = words[n].word === 'a' ? 1 : LOW.indexOf(words[n].word); return few > 0 && next(n + 1, /^ $/) === 'hundred' ? rest(few * 100, n + 2, tens) : tens(n); };
  const all = (n) => { const few = words[n].word === 'a' && next(n + 1, /^ $/) === 'thousand' ? [1, n + 1] : hundreds(n); return few?.[0] && next(few[1], /^ $/) === 'thousand' ? rest(few[0] * 1000, few[1] + 1, hundreds) : few; };
  const pair = (n) => { const found = all(n), more = found && found[1] === n + 1 && next(n + 1, /^ $/) ? tens(n + 1) : null; return !more || more[0] < 10 ? found : found[0] > 16 && found[0] < 21 ? [found[0] * 100 + more[0], more[1]] : found[0] && found[0] < 13 && more[0] < 60 && /^(?:at|by|from|until|till|before|after|to|between)$/.test(words[n - 1]?.word) ? [`${found[0]}:${more[0]}`, more[1]] : found; };
  let now = '', done = 0;
  for (let n = 0; n < words.length;) {
    const { word, at } = words[n], found = /[\p{L}\p{N}@/.]/u.test(text[at - 1] ?? '') && !/^\.$/.test(text[at - 1] ?? '') ? null : word === 'a' && /^(?:million|billion)$/.test(next(n + 1, /^ $/) ?? '') ? [1, n + 1] : pair(n);
    const after = found && next(found[1]), { end } = found ? words[found[1] - 1] : {};
    if (!found || /[@/\p{N}]/u.test(text[end] ?? '') || /^[.'\u2019]\p{L}/u.test(text.slice(end, end + 2)) || (word === 'one' && found[1] === n + 1 && !(/^(?:past|to)$/.test(words[n - 1]?.word) && /^(?:half|quarter|five|ten|twenty)$/.test(words[n - 2]?.word)) && !/^ o['\u2019]?clock/i.test(text.slice(end, end + 9)) && !COUNTED.has(oneOf(after ?? '')) && !SCALES[after] && !(after === 'in' && (tens(found[1] + 1) || /^ \d/.test(text.slice(words[found[1]].end)))))) { n++; continue; }
    now += text.slice(done, at);
    spans.push({ at: now.length, end: now.length + String(found[0]).length, from: at, to: end });
    now += found[0];
    done = end;
    n = found[1];
  }
  return { text: now + text.slice(done), spans };
}

/** `text` in its pieces, in turn: { kind, text, at, end } and what each kind has. A word is as it is said, in small letters (`key`); what stands between two figures, "to" or a dash, is one. */
export function piecesOf(text) {
  const { text: said, spans } = inFigures(String(text ?? '')), pieces = [], weighed = /\bweigh|\bstone\b|\blbs?\b/i.test(said);
  for (let i = 0; i < said.length;) {
    const read = (pattern) => { pattern.lastIndex = i; return pattern.exec(said)?.[0]; };
    if (said[i] === '\u00b0' && pieces.at(-1)?.end === i && !/^\s?[cf]\b/i.test(said.slice(i + 1, i + 4))) pieces.push({ kind: 'word', text: said[i], key: 'degrees', at: i, end: i + 1 });
    if (/[^\p{L}\p{N}\p{Sc}+&(\u2013'\u2019-]/u.test(said[i])) { i++; continue; }
    const figure = /[\p{N}+(\p{Sc}]/u.test(said[i]) || (/[ahq]/i.test(said[i]) && !/[\p{L}\p{N}]/u.test(said[i - 1] ?? '')) ? figureAt(said, i, weighed) : null, word = figure ? null : /\p{L}/u.test(read(URL) ?? '') ? read(URL) : read(WORD) ?? (/\p{L}/u.test(said[i - 1] ?? '') ? read(WHOSE) : undefined) ?? (/^&(?![\p{L}\p{N}])/u.test(said.slice(i, i + 2)) ? '&' : undefined);
    if (figure) pieces.push({ ...figure, at: i, end: i + figure.text.length });
    else if (word) pieces.push({ kind: 'word', text: word, key: word === '&' ? 'and' : /^[cf]$/i.test(word) && /\u00b0\s?$/.test(said.slice(0, i)) ? 'degrees' : word.toLowerCase().replace(/\u2019/g, "'"), at: i, end: i + word.length });
    else if (/[\u2013-]/.test(said[i]) && !(pieces.at(-1)?.half && /^\s+\d+\s\p{L}/u.test(said.slice(i + 1, i + 9)) && !/^\s+\d+\s?[ap]\.?m\b/i.test(said.slice(i + 1, i + 12))) && !(/^\s/.test(said.slice(i + 1)) && pieces.at(-2)?.kind === 'word' && NAMED.has(oneOf(pieces.at(-2).key)) && /^\s+\d{1,2}\s\p{Lu}\p{L}{2}/u.test(said.slice(i + 1, i + 9))) && pieces.at(-1) && pieces.at(-1).kind !== 'word' && !said.slice(pieces.at(-1).end, i).trim() && /^\s*[\d\p{Sc}]/u.test(said.slice(i + 1, i + 9))) pieces.push({ kind: 'word', text: said[i], key: 'to', dash: true, at: i, end: i + 1 });
    i = figure || word ? pieces.at(-1).end : i + 1;
  }
  // "£50 to 60" is two sums, and "50 to 60 pounds"; and "between 5 and 10" is "5 to 10"
  pieces.forEach((piece, i) => {
    const far = pieces[i + 2];
    if (pieces[i + 1]?.key === 'and' && pieces[i - 1]?.key === 'between' && far && far.kind !== 'word' && piece.kind !== 'word') pieces[i + 1].key = 'to';
    if (/^(?:until|till|til|bis|do|hasta|\u00e0|al)$/.test(pieces[i + 1]?.key) && far && far.kind !== 'word' && piece.kind !== 'word') pieces[i + 1].key = 'to';
    if ((piece.kind === 'time' && !piece.half) || (piece.kind === 'number' && !piece.nth && piece.amount < 25)) piece.day = /^(?:in the |tomorrow |this |every |each )(morning|afternoon|evening)|^tonight/.exec([1, 2, 3].map((n) => pieces[i + n]?.key).join(' '))?.map((one) => one ?? 'evening').at(-1).replace('morning', 'am').replace(/^(?:after|eve).*/, 'pm') ?? '';
    if (pieces[i + 1]?.key !== 'to' || !far) return;
    if (far.scale > 1 && piece.scale === 1 && piece.base < far.base) Object.assign(piece, { scale: far.scale, amount: piece.amount * far.scale });   // "2 to 3 million"
    if (far.kind === 'percent' && piece.kind === 'number' && !piece.nth) Object.assign(piece, { kind: 'percent', alone: true });   // "5 to 10%"
    if (piece.kind === 'sum' && far.kind === 'number' && !far.nth) Object.assign(far, { kind: 'sum', sign: piece.sign, alone: true });
    else if (far.kind === 'sum' && piece.kind === 'number' && !piece.nth && !/^\p{Sc}/u.test(far.text)) Object.assign(piece, { kind: 'sum', sign: far.sign, alone: true });
  });
  if (spans.length) { // each where it stands in the words as they are, and what is said there of its number (`said`)
    const back = (place, end) => { let by = 0; for (const span of spans) { if (place >= span.end + (end ? 0 : 1) || (place >= span.end)) by = span.to - span.end; else break; } return place + by; };
    for (const piece of pieces) {
      const [first] = piece.kind === 'word' ? [] : spans.filter((span) => span.at >= piece.at && span.end <= piece.end), from = back(piece.at);
      Object.assign(piece, { at: from, end: back(piece.end, true) });
      piece.text = String(text).slice(piece.at, piece.end);
      if (first) piece.said = String(text).slice(first.from, first.to);
    }
  }
  return pieces;
}

/** What a word is as one of a thing, so that "day" is "days", and a month by its first three letters. */
export const MONTH = /^(?=(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$)(\w{3})/;
/** And as it is written short: "30 min" is of the 30 minutes that are said. */
const SHORT = new Map(Object.entries({ lb: 'pound', sec: 'second', min: 'minute', hr: 'hour', wk: 'week', mth: 'month', s: 'second', yr: 'year', km: 'kilometre', m: 'metre', cm: 'centimetre', mm: 'millimetre', ft: 'foot', feet: 'foot', inches: 'inch', kg: 'kilogram', kilo: 'kilogram', g: 'gram', mg: 'milligram', l: 'litre', ml: 'millilitre', people: 'person', children: 'child', pill: 'tablet', mi: 'mile', kwh: 'kilowatt', 'm\u00b2': 'square', 'm\u00b3': 'cubic', sq: 'square', aged: 'age', c: 'degree' }));
export const oneOf = (word) => { const one = word.length > 4 && word.endsWith('ies') ? `${word.slice(0, -3)}y` : word.replace(/s$/, ''); return MONTH.exec(word)?.[1] ?? SHORT.get(word) ?? SHORT.get(one) ?? one; };
/** What is counted so often that a number of one is never a number of another: 5 days are no 5 tablets. */
const COUNTED = new Set(('second minute hour day night week fortnight month year time person adult child kid tablet dose spoon teaspoon tablespoon cup glass drop puff unit gram kilogram milligram millilitre litre mile kilometre metre centimetre millimetre inch foot stone pound ' +
  'degree calorie kcal kilowatt square cubic step room floor page question point child payment letter visit jan feb mar apr may jun jul aug sep oct nov dec').split(' '));
/** Whether `piece` is a month by its name, and no "may". */
export const isMonth = (piece) => piece?.kind === 'word' && /^\p{Lu}/u.test(piece.text) && MONTH.test(piece.key);
/** Whether `word` is what a number before it counts, and never the beginning of something else. */
export const isCounted = (word) => COUNTED.has(oneOf(word)) || /^(?:capsule|sachet|spoonful|scoop|injection|patch|lozenge|spray|slice|egg|bottle|ticket|piece|portion|can|bag|pen|child(?=ren))(?:e?s|ren)?$/.test(word);
/** What a medicine is given in, and whether number `i` of `pieces` is so many of it. */
const DOSED = new Set(['tablet', 'capsule', 'millilitre', 'milligram', 'microgram', 'mcg', 'unit', 'puff', 'drop', 'spoon', 'teaspoon', 'spoonful', 'dose', 'spray', 'sachet', 'patch', 'injection']);
export const isDose = (pieces, i) => pieces[i].kind === 'number' && pieces[i + 1]?.kind === 'word' && DOSED.has(oneOf(pieces[i + 1].key));
/** The word beside number `i` of `pieces` that says what it counts, or is the month it is a day of: { of, glued }. */
export function countedBy(pieces, i) {
  const one = pieces[i], after = pieces[i + 1], before = pieces[i - 1];
  const next = after?.kind === 'word' && !after.dash && after.at - one.end <= 1 && after.key !== 'to' ? oneOf(after.key) : null;
  if (before?.kind === 'word' && /^\p{Lu}/u.test(before.text) && MONTH.test(before.key) && !COUNTED.has(next)) return { of: oneOf(before.key), glued: false };
  if (next) return { of: next, glued: after.at === one.end };
  return { of: null, glued: false };
}

const A_YEAR = /^(?:19|20)\d\d$/;
/** The figure that stands by piece `i`, on the side `step` says, in a span or a run: the 5 of "5 to 10", and the 123 of "123 456". */
function besideOf(pieces, i, step) {
  const one = pieces[i], near = pieces[i + step], gap = (a, b) => (a.at > b.at ? a.at - b.end : b.at - a.end);
  if (near?.key === 'to') { const far = pieces[i + 2 * step]; return far && far.kind !== 'word' ? far : null; }
  return near?.kind === 'number' && one.kind === 'number' && ![one, near].some(({ num }) => A_YEAR.test(num)) && gap(one, near) <= 1 ? near : null;
}
const leading = (piece) => (piece.kind === 'time' ? `${piece.hour}:${piece.minute}` : piece.amount ?? piece.num);
const near = (a, b) => (a.kind === 'time' || b.kind === 'time' ? [a, b].map((one) => (one.kind === 'time' ? `${one.hour}:${one.minute}` : `${one.amount}:0`)) : [a, b].map(leading)).reduce((x, y) => x === y);
const LITTLE = new Set('and or on in at to until till but for then with if when by a an the is are each every day'.split(' '));
/** Whether number `i` of `line` is a number of something: 5 places, and no 5 May nor 9 to 12. */
export const countsSomething = (line, i) => { const { of } = line[i].kind === 'number' ? countedBy(line, i) : {}; return Boolean(of) && !LITTLE.has(of) && !MONTH.test(of); };
/** Whether what is shown beside it, in the same span or run, is said in the line too: "9 to 5" of "starts at 9 and ends at 5". */
const spanned = (line, i, shown, j) => [-1, 1].every((step) => {
  const there = besideOf(shown, j, step), like = (here) => here && here !== line[i] && here.kind !== 'word' && near(here, there) && (here.kind === 'sum') === (there.kind === 'sum');
  const far = line[i + 2 * step], here = there && (besideOf(line, i, step) ?? (/^(?:or|and)$/.test(line[i + step]?.key) && far && far.kind !== 'word' ? far : null));
  if (!there || here) return !there || like(here);
  // but 5 places, for children up to 10, are no ages 5 to 10; and "2-1" that the line has is not the 1 of "1 May"
  const span = shown[j + step]?.key === 'to';
  return !(span && countsSomething(line, i)) && line.some((one, n) => like(one) && !(span && line[n - step]?.key === 'to' && line[n - 2 * step] && near(line[n - 2 * step], shown[j])));
});
const HOURS = new Set(['at', 'by', 'from', 'until', 'till', 'before', 'after', 'to', 'between']);
/** Whether number `i` is likely an hour by the word before it: "at 9", "it is 10". */
const anHour = (pieces, i) => HOURS.has(pieces[i - 1]?.key) || (pieces[i - 1]?.key === 'is' && pieces[i - 2]?.key === 'it') || (pieces[i - 1]?.key === "'s" && pieces[i - 2]?.key === 'it');
const letter = (half) => (half ?? '').trim().charAt(0).toLowerCase();
export const dayHalf = (time) => letter(time.half || time.day);
/** A day of the week by its first three letters; and what a word is where it stands for one, or for a month beside its day: "Sat 9 to 5", "3 Jun". */
const DAY = /^(mon|tue|wed|thu|fri|sat|sun)(?:s|rs?|nes|ur)?(?:day)?$/;
function shortFor(pieces, j) {
  const { key, text } = pieces[j], after = pieces[j + 1], figure = [pieces[j - 1], after].some((one) => one && one.kind !== 'word');
  if (!/^\p{Lu}/u.test(text) || text === 'SATs') return null;
  const day = DAY.test(key) && (figure || after?.key === 'to' || [pieces[j - 1], after].some((one) => DAY.test(one?.key)) || (/^(?:and|or|at)$/.test(after?.key) && pieces[j + 2] && (pieces[j + 2].kind !== 'word' || (after.key !== 'at' && DAY.test(pieces[j + 2].key)))) || (/^(?:and|or)$/.test(pieces[j - 1]?.key) && DAY.test(pieces[j - 2]?.key ?? '')) || (!after && !/^s(?:un|at)$/.test(key)));   // "Sun" by itself is in the sky
  return (day ? DAY : figure && MONTH.test(key) ? MONTH : null)?.exec(key)[1] ?? null;
}

/** What a number is the name of, and not how many there are: "Bus 5 goes from stop 5", "5 ml for children under 5", "Type 2 diabetes". */
export const NAMED = new Set(('room bus stop lift floor flat year class ward bay bed gate platform page step door house number no route train line zone day week level stage part table seat row box option question section ' +
  'under over aged age form band junction unit desk window lane locker block group team exercise chapter lesson round tram coach pier terminal carriage dose grade type phase size counter session tip rule tier category episode season clinic theatre court hall studio pitch pool').split(' ').map(oneOf));
/** Whose number is how old somebody is, and what may be the number of anything. */
const AGED = new Set(['age', 'aged', 'under', 'over']), ANY = new Set(['no', 'number']);
/** What a figure of the line is never a name for: 4 weeks are no 4 clinics. Tablets, puffs and people are often called something else, "2 paracetamol", "5 guests". */
const MEASURES = new Set('second minute hour day night week fortnight month year time gram kilogram milligram millilitre litre mile kilometre metre centimetre millimetre inch foot stone pound degree calorie kcal kilowatt square cubic'.split(' ')), TIMES = new Set('second minute hour day night week fortnight month year'.split(' '));
/** What stands after a figure and is nothing it counts. */
const STOPS = new Set(('and or on in at to until till but for then with if when by a an the is are was were each every per from we you they he she it i so as because before after not no than plus less only now tonight today tomorrow sharp ' +
  'has have had gets takes needs can must should will goes please daily weekly this next last most while weekday weekend noon midday midnight am pm his us its yes always perhaps unless across towards instead max maximum min minimum').split(' '));
const ROAD = /^(?:road|rd|street|st|lane|ln|avenue|ave|close|way|drive|court|place|crescent|gardens?|terrace|hill|square|row|park|mews|grove|walk)$/;
/** What leads into a day of the month: "by the 5", "Sat 3". */
const DATE_AFTER = /^(?:on|by|the|due|until|till|from|before|after|to|and|or|date|ends?|starts?|(?:mon|tue|wed|thu|fri|sat|sun)(?:s|rs?|nes|ur)?(?:day)?)$/;
const theSame = (these, those) => these.some((one) => those.includes(one));

/** What a bus or a train does, by its number alone. */
const GOES = new Set(['leaves', 'goes', 'stops', 'runs', 'gets', 'arrives', 'departs', 'comes', 'calls', 'takes', 'starts', 'left', 'went']);
/** Whether figure `i` of `pieces` is of the word before it, in a list of such: "LEEDS 4 HULL 2", "Breakfast 2, tea 1". */
const listed = (pieces, i) => pieces.length > 3 && pieces.length % 2 === 0 && pieces[i].kind !== 'word' && pieces.every((one, n) => (one.kind === 'word' && !one.dash) === (n % 2 === 0) && !(n > 1 && one.kind === 'word' && isCounted(one.key)));

/**
 * What figure `i` of `pieces` is, by what stands round it: `nouns` what it counts ("2 white tablets"), and `counts` whether they are surely something counted; `name` what it is the name of ("step 2"), `address` of a house,
 * `date` a day of a `month`, `ordinal` the second of something, `clock` an hour, `half` of "half nine", `rate` of "4 a day", `span` one of two that go together.
 */
export function roleOf(pieces, i) {
  const word = (n) => pieces[n]?.kind === 'word' && !pieces[n].dash, close = (n) => pieces[n] && pieces[n - 1] && pieces[n].at - pieces[n - 1].end <= 1;
  const end = /^(?:to|or)$/.test(pieces[i + 1]?.key) && pieces[i + 2]?.kind === 'number' ? i + 2 : i, start = /^(?:to|or|and)$/.test(pieces[i - 1]?.key) && pieces[i - 2]?.kind === 'number' ? i - 2 : i;
  const one = pieces[i], day = one.kind === 'number' && Number.isInteger(one.amount) && one.amount > 0 && one.amount < 32, nouns = [], after = pieces[end + 1]?.kind === 'number' && end === i && close(end + 1) && MEASURES.has(oneOf(pieces[end + 2]?.key ?? '')) && close(end + 3) ? end + 3 : end + 1;
  const month = !day ? null : isMonth(pieces[after]) ? pieces[after] : pieces[after]?.key === 'of' && isMonth(pieces[after + 1]) ? pieces[after + 1] : isMonth(pieces[start - 1]) && close(start) ? pieces[start - 1] : null;
  for (let n = after; !month && !listed(pieces, i) && n < after + 3 && word(n) && close(n) && !STOPS.has(pieces[n].key) && !STOPS.has(oneOf(pieces[n].key)) && !DAY.test(pieces[n].key); n++) nouns.push(oneOf(pieces[n].key));
  const route = one.kind === 'number' && pieces[start - 1]?.key === 'the' && word(after) && close(after) && GOES.has(pieces[after].key);
  if (route) nouns.length = 0;   // "the 42 leaves at 9:30" is a bus, and no 42 leaves
  // "2 x a day" is twice, and "2 x tablets" two of them
  if (nouns[0] === 'x') nouns.splice(0, 1, ...(nouns.length > 1 || (pieces[after + 1] && !word(after + 1)) ? [] : ['time']));
  const rate = word(after) && close(after) && /^(?:a|an|per|each|every|daily|weekly)$/.test(pieces[after].key), address = nouns.length > 1 && !MEASURES.has(nouns[0]) && /^\p{Lu}/u.test(pieces[after].text) && [1, 2].some((n) => nouns[n] && ROAD.test(pieces[after + n].key));
  const counts = !address && nouns.length > 0 && (nouns.some((noun) => COUNTED.has(noun)) || isCounted(pieces[after].key) || (nouns[0] !== 'of' && /[^su]s$/.test(pieces[after].key)) || nouns[0] === 'of');
  const lead = word(start - 1) && (close(start) || (pieces[start - 1].key === 'no' && pieces[start].at - pieces[start - 1].end < 3)) ? oneOf(pieces[start - 1].key) : null, measured = nouns.some((noun) => COUNTED.has(noun)), name = route ? oneOf('bus') : lead && NAMED.has(lead) && !measured && !month ? lead : null;
  const nth = Boolean(one.nth || (end > i && pieces[end].nth)), half = pieces[i - 1]?.key === 'half' && close(i) && !nouns.length, date = Boolean(month) || (day && nth && !nouns.length);
  return { nouns, counts: counts && !name && !(nth && nouns.length), name, address, date, month: month ? MONTH.exec(month.key)[1] : null, nth, ordinal: nth && nouns.length && !address ? nouns : null, clock: one.kind === 'time' || (!nouns.length && !name && !date && ((anHour(pieces, start) && (one.amount <= 24 || one.kind !== 'number')) || half)), half, rate, span: end !== start, lead };
}

/** Whether the same word that is numbered stands right before both: "Year 4 visits the museum" beside "Year 4 are off to it". */
const sameLead = (line, i, shown, j) => { const [one, two] = [line[i - 1], shown[j - 1]]; return one?.kind === 'word' && two?.kind === 'word' && line[i].at - one.end === 1 && shown[j].at - two.end === 1 && NAMED.has(oneOf(two.key)) && oneOf(one.key) === oneOf(two.key); };

/** Whether number `i` of `line` and the same number at `j` of `shown` may be of the same thing: the 2 of "2 tablets" is no "Step 2", no "2 High Street", no 2pm and no 2 June. Where nothing says otherwise they may. */
function agree(line, i, shown, j) {
  const [a, b] = [roleOf(line, i), roleOf(shown, j)];
  if (sameLead(line, i, shown, j)) return true;
  if (a.half !== b.half || (b.address && !a.address) || (a.address && (b.counts || b.date || b.ordinal))) return false;
  if (a.address || b.address) return true;
  if (a.counts && b.lead === 'at' && !b.nouns.length && !a.nouns.includes('degree')) return false;   // "Oven at 200" is no 200 grams
  if (b.name) {
    if (a.name) return a.name === b.name || ANY.has(a.name) || ANY.has(b.name) || (AGED.has(a.name) && AGED.has(b.name) && ![a.name, b.name].every((one) => /^(?:under|over)$/.test(one)));
    if (a.ordinal) return a.ordinal.includes(b.name);
    return !a.date && !a.clock && !(a.counts && !(AGED.has(b.name) && a.nouns.includes('year')));
  }
  if (a.name) return !b.date && !b.clock && (b.ordinal ? b.ordinal.includes(a.name) : !b.counts || (AGED.has(a.name) && b.nouns.includes('year')));
  if (a.date) return b.date ? !a.month || !b.month || a.month === b.month : b.nth ? !b.ordinal : !b.nouns.length && (shown.length === 1 || DATE_AFTER.test(b.lead ?? ''));
  if (b.date) return !a.counts && !a.clock && !a.rate && !a.ordinal;
  if (b.ordinal || a.ordinal) return a.ordinal && b.ordinal ? theSame(a.ordinal, b.ordinal) : Boolean(a.ordinal) && !b.nouns.length;
  if (a.clock) return !b.counts;
  if (b.clock) return !a.counts || line[i - 1]?.key === shown[j - 1]?.key;
  if (a.counts && b.nouns.length) {
    if (theSame(a.nouns, b.nouns)) return true;
    if (a.nouns.some((one) => MEASURES.has(one)) || b.nouns.some((one) => MEASURES.has(one)) || (a.nouns.some((one) => COUNTED.has(one)) && b.nouns.some((one) => COUNTED.has(one)))) return false;
    // "2 drops in both eyes" are no 2 eyes; "2 tablets of paracetamol" are 2 paracetamol
    return !line.some((piece, n) => piece.kind === 'word' && b.nouns[0] === oneOf(piece.key) && !(n > i && line.slice(i, n).some(({ key }) => key === 'of')));
  }
  if (a.counts && b.rate) return !a.nouns.some((one) => TIMES.has(one));
  return !(b.counts && (a.span || (/,/.test(shown[j].num) && !/,/.test(line[i].num))));
}
/** Whether both stand in the same span: 3-1, "8 to 12". */
const paired = (line, i, shown, j) => [-1, 1].some((step) => shown[j + step]?.key === 'to' && line[i + step]?.key === 'to' && shown[j + 2 * step] && line[i + 2 * step] && keyOf(shown[j + 2 * step]) === keyOf(line[i + 2 * step]));
/** Whether they surely are: both of tablets, both step 2, both a day of the month, both an hour. */
export function surely(line, i, shown, j) {
  const [a, b] = [roleOf(line, i), roleOf(shown, j)];
  return sameLead(line, i, shown, j) || paired(line, i, shown, j) || theSame(a.nouns, b.nouns) || Boolean(a.name && a.name === b.name) || (a.date && b.date) || (a.clock && b.clock) || (a.address && b.address) || (/^(?:1\d|20)\d\d$/.test(line[i].num) && !b.counts && !b.name);
}

/** Who is counted, and never by the hour or the spoon. */
const PEOPLE = new Set(['person', 'adult', 'child', 'kid']);
/** Whether they surely are not, though they are the same number: "Step 2", "Type 2", "2 High Street", "2 June", "2pm", "\u00a32" and "2 kg", of "2 tablets". Anything else, "2 friends", may be. */
export function another(line, i, shown, j) {
  if (surely(line, i, shown, j)) return false;
  const [a, b] = [roleOf(line, i), roleOf(shown, j)], [one, two] = [line[i].kind, shown[j].kind], plain = !a.counts && !a.name && !a.date && !a.clock && one === 'number';
  const units = ({ nouns }) => nouns.some((noun) => MEASURES.has(noun) || DOSED.has(noun)), counted = ({ nouns }) => nouns.some((noun) => COUNTED.has(noun)), people = ({ nouns }) => nouns.some((noun) => PEOPLE.has(noun));
  if (b.name) return !(plain && AGED.has(b.name)) && !a.nouns.includes(b.name) && !ANY.has(a.name) && !(b.name === 'dose' && units(a) && shown[j].amount > 3);   // "Dose 10" is of 10 units, and "Dose 2" the second
  // an hour, a price and a share say what they are
  if (two === 'time') return !a.clock && !(plain && a.span);
  if (one !== two && ['sum', 'percent'].includes(two)) return !plain || a.nouns.length > 0;
  if (['sum', 'percent'].includes(one)) return one !== two && (b.counts || b.date || b.clock);
  if (a.date) return !b.date && !b.nth && (b.nouns.length > 0 || (shown.length > 1 && !DATE_AFTER.test(b.lead ?? '')));
  if (a.address || a.name) return !b.address && Boolean(b.counts || b.date || b.clock) && !(AGED.has(a.name) && b.nouns.includes('year'));
  if (b.address || b.ordinal) return !a.ordinal;
  if (b.date) return !plain;
  if (a.clock) return b.counts && !isDose(shown, j);
  if (plain && a.lead === 'is') return units(b) && !b.nouns.includes('year');
  return (units(a) && (units(b) || people(b))) || (counted(a) && units(b));
}

/** Whether piece `j` of `shown` is what piece `i` of `line` says. `strictly`, a number is one only of the same thing. */
export function isThe(line, i, shown, j, { strictly = false } = {}) {
  const a = line[i], b = shown[j];
  if (a.kind === 'word' && b.kind === 'word' && a.key === b.key && /^\p{Ll}/u.test(a.text) && MONTH.test(b.key) && shortFor(shown, j)) return false;   // "may lose" is no 3 May
  if (a.kind === 'word' && b.kind === 'word' && a.key === b.key && /^\p{Lu}/u.test(a.text) && /^\p{Ll}/u.test(b.text) && i && a.at - line[i - 1].end === 1) return false;   // you may go is no May
  if (a.kind === 'word' && /^(?:first|second|third)$/.test(b.key) && ((!j && shown[1] && shown[1].at - b.end > 1) || shown[j - 1]?.kind === 'number') && line[i - 1]?.kind !== 'number') return false;   // "First, tell them", and a 30 second sprint
  if (a.kind === 'word' || b.kind === 'word') return a.kind === b.kind && ((a.key === b.key && !(strictly && /^\p{Lu}/u.test(a.text) && !/^\p{Lu}/u.test(b.text))) || (/^\p{Lu}/u.test(a.text) && b.key.length < 6 && (DAY.exec(a.key) ?? MONTH.exec(a.key))?.[1] === (shortFor(shown, j) ?? '')));
  if (a.kind === 'raw' || b.kind === 'raw') return a.num === b.num && a.kind === b.kind;
  if (a.kind === 'digits' || b.kind === 'digits') return a.num === b.num && a.num.length > 5;
  if (!(a.kind === 'time' && a.mark) && !spanned(line, i, shown, j)) return false;
  if (a.kind === b.kind) {
    if (a.kind === 'sum') return a.sign === b.sign && a.amount === b.amount;
    if (a.kind === 'percent') return a.amount === b.amount;
    if (a.kind === 'time') return a.hour === b.hour && a.minute === b.minute && (!dayHalf(a) || !dayHalf(b) || dayHalf(a) === dayHalf(b));
    if (a.amount !== b.amount || !agree(line, i, shown, j)) return false;
    const of = countedBy(line, i), so = countedBy(shown, j);
    if (a.nth && !b.nth && COUNTED.has(so.of) && !MONTH.test(so.of)) return false;
    if (of.of === so.of) return true;
    if (MONTH.test(so.of ?? '') && of.of && !a.nth) return false;   // 12 High Street is no 12 March
    if (HOURS.has(line[i - 1]?.key) && a.amount <= 24 && !COUNTED.has(of.of) && COUNTED.has(so.of) && !MONTH.test(so.of)) return false;   // "at 5" is no 5 people
    if (/^(?:room|ward|gate|bus|platform|flat|step|page|question|class|number|no|size|door|level|stop|box|chapter|junction|bay|table|option|press|zone|terminal|group|team|part)$/.test(line[i - 1]?.key) && !COUNTED.has(of.of) && COUNTED.has(so.of) && shown[j - 1]?.key !== line[i - 1].key) return false;
    if (strictly) return Boolean(besideOf(shown, j, -1) ?? besideOf(shown, j, 1)) || (line[i - 1]?.kind === 'word' && line[i - 1].key === shown[j - 1]?.key && !HOURS.has(line[i - 1].key));   // the same span, or "room 12"
    return !so.glued && !(COUNTED.has(of.of) && COUNTED.has(so.of));
  }
  if (a.kind !== 'time' && b.kind !== 'time' && a.amount === b.amount && !strictly) {
    if (b.kind === 'number' && !b.nth && !line.some((one, n) => n !== i && one.kind !== 'word' && one.kind !== a.kind && (one.num === b.num || one.num?.replace(':', '.') === b.num || one.amount === b.amount)) && (shown.length === 1 || /^(?:a|per|each)$/.test(shown[j + 1]?.key) || shown.every((one, n) => n === j || /^(?:max|maximum|min|minimum|most|least|at|only|just|total|limit)$/.test(one.key)))) return a.kind !== 'number';   // "50" by itself, large, or "50 a month", over "50 pounds"
    if (a.kind !== 'percent' && b.kind !== 'percent') { const [sum, , pieces, at] = a.kind === 'sum' ? [a, b, shown, j] : [b, a, line, i]; return /pound/i.test(sum.text) && countedBy(pieces, at).of === 'pound'; }   // of a baby, or of flour
  }
  const [time, number, pieces, at] = a.kind === 'time' ? [a, b, shown, j] : [b, a, line, i];
  if (time.kind !== 'time' || number.kind !== 'number' || number.nth || strictly) return false;
  if (/^\d{1,2}\.[0-5]\d$/.test(number.num)) return Number(number.num.split('.')[0]) === time.hour && Number(number.num.split('.')[1]) === time.minute;
  // "9 to 5" of "9am to 5pm", and "at 5" of "5pm"
  if (time.minute || number.amount !== time.hour || (number.day && dayHalf(time) && letter(number.day) !== dayHalf(time))) return false;
  const { counts, name, address, date, ordinal } = roleOf(pieces, at);   // and no "4 to 6 hours", "ages 9 to 11" or "1 to 2 tablets"
  return !counts && !name && !address && !date && !ordinal && (Boolean(besideOf(pieces, at, 1) ?? besideOf(pieces, at, -1)) || anHour(pieces, at));
}

const nth = (number) => (number % 100 > 10 && number % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][number % 10] ?? 'th');
/** The figures `num` in the groups that `shown` has: 01632960124 as 01632-960-124. As `said` where they are not as many. */
function grouped(num, shown, said, was) {
  if (/^\+?\d+$/.test(shown)) return `${said.startsWith('+') ? '+' : ''}${num}`;
  const mark = /-/.test(shown) && !/ /.test(shown) ? '-' : ' ', groups = (one) => one.split(/[ -]/).map((group) => group.replace(/\D/g, '').length).join();
  if (num.length !== shown.replace(/\D/g, '').length || groups(was) !== groups(said)) return said.replace(/[ -]/g, mark);
  let at = 0;
  return shown.replace(/\d/g, () => num[at++]);
}

/** The number of `now` as `shown` has `was`: £1250 for £1,250, £50.00 for £50, 50,00 for 50, £6,000,000 for 6 million, and "twenty" where it is said in words. */
function numAs(shown, now, was) {
  if (shown.said && now.said) return now.said;
  if (typeof now.amount !== 'number') return now.num;
  const other = now.scale !== shown.scale, base = other ? now.amount / shown.scale : now.base, whole = Number.isInteger(base), plain = other ? String(base) : now.num;
  const num = whole && base > 999 && shown.base > 999 && /^[\d,]+$/.test(shown.num) ? (shown.num.includes(',') ? String(base).replace(/\B(?=(\d{3})+$)/g, ',') : was.num.includes(',') || other ? String(base) : now.num) : plain;
  const [, noughts] = /([.,]00)$/.exec(shown.num) ?? [];
  if (whole && noughts && !/[.,]\d\d$/.test(was.num)) return `${num}${noughts}`;
  if (!whole && /^\d{4,}\.\d\d$/.test(shown.num)) return num.replace(/,/g, '');
  return /^\d+,\d\d$/.test(shown.num) && /^\d+\.\d\d$/.test(num) ? num.replace('.', ',') : num;
}
/** `shown` as it is written, with another number in the place of its own: "Twenty-six" for "Twenty-five", where the line has "twenty six". */
const withNum = (shown, num) => shown.text.replace(shown.said ?? shown.num, () => (/-/.test(shown.said ?? '') ? num.replace(/ty (?=\p{L}+$)/u, 'ty-') : num));
/** A sum by its sign alone: €60, 60p. */
const signed = ({ sign, num }) => (sign === 'p' ? `${num}p` : `${sign}${num}`);

/** Figure `now` of a line as `shown` writes `was`, whose place it takes: £60 as "60 pounds", 6:30 as "6:30pm". */
export function writtenAs(shown, now, was) {
  if (now.kind === 'digits' && (shown.kind === 'digits' || shown.kind === 'number')) return grouped(now.num, shown.text, now.text, was.text);
  if (shown.kind === 'number' && now.kind === was.kind && (now.kind === 'sum' || now.kind === 'percent')) return shown.said && now.said ? now.said : shown.scale > 1 ? withNum(shown, numAs(shown, now, was)) : now.num;
  if (now.kind === 'sum' && shown.kind === 'sum') {
    if (now.sign !== shown.sign) return /^\p{Sc}/u.test(shown.text) || now.alone ? signed(now) : now.text;
    if (now.apart && !/^\p{Sc}/u.test(shown.text)) return now.text;
    if (shown.apart) return Number.isInteger(now.amount) ? `${now.said ?? now.num} ${shown.apart}` : `${Math.floor(now.amount)} ${shown.apart} ${now.amount.toFixed(2).slice(-2)}`;
    return withNum(shown, numAs(shown, now, was));
  }
  if (now.kind === 'percent' && shown.kind === 'percent') return withNum(shown, numAs(shown, now, was));
  const time = now.kind === 'number' && shown.kind === 'time' && now.amount < 25 ? { hour: Math.floor(now.amount), minute: Number(now.num.split('.')[1] ?? 0), mark: now.num.includes('.') ? '.' : '', half: '' } : now;
  if (shown.kind === 'number' && now.kind === 'time' && was.kind === 'time' && /^\d{1,2}\.\d\d$/.test(shown.num) && !shown.said) return `${now.hour}.${String(now.minute).padStart(2, '0')}`;   // 9.15 as it is written there
  if (time.half !== undefined && (shown.kind === 'time' || shown.kind === 'number')) {
    if (shown.spoken && (now.spoken || !time.minute)) return now.text;
    // the half of the day it had holds for a time near the one it was, and what was before noon and is now at one is after it; for any other nobody can tell, and it is left out
    const had = shown.half ?? '', near = time.hour < 13 && Math.abs((time.hour % 12) - (shown.hour % 12)) < 4, half = time.half ? (!had && letter(was.half) === letter(time.half) ? '' : letter(had) ? had.replace(/[ap]/i, (one) => (one < 'a' ? letter(time.half).toUpperCase() : letter(time.half))) : time.half) : near || (letter(had) === 'p' && (shown.hour % 12 < 8 || (shown.hour % 12 < 10 && time.hour > 2 && time.hour < 7)) && (time.hour === 12 || time.hour < 7)) || (had && time.hour < 12 && time.hour > shown.hour % 12 && (letter(had) === 'a' || shown.hour % 12 > 5 || (shown.hour % 12 > 3 && time.hour - (shown.hour % 12) < 5))) ? had : letter(had) === 'a' && (time.hour === 12 || time.hour < 6) ? had.replace(/a/i, (one) => (one < 'a' ? 'P' : 'p')) : '';
    return `${/^0\d/.test(shown.num) || (/^\d\d/.test(shown.num) && shown.mark && !half && /^0\d/.test(now.num)) ? String(time.hour).padStart(2, '0') : time.hour}${time.minute || (shown.mark && (time.mark || !shown.minute || (time.half && !half))) ? `${shown.mark || time.mark || ':'}${String(time.minute).padStart(2, '0')}` : ''}${half}`;
  }
  if (now.kind === 'number' && shown.kind === 'number') return shown.said && (now.said || LOW[now.num]) ? withNum(shown, now.said ?? LOW[now.num]) : shown.scale > 1 || now.scale > 1 ? withNum(shown, numAs(shown, now, was)) : `${/^\d{1,3}(?:,\d{3})+$/.test(shown.num) && /^\d{4,}$/.test(now.num) ? Number(now.num).toLocaleString('en-GB') : now.num}${(shown.nth || (now.nth && !was.nth)) && Number.isInteger(now.amount) ? nth(now.amount) : ''}`;
  if (now.kind === was.kind && now.num !== undefined && shown.num !== undefined && now.kind !== 'raw' && now.kind !== 'time') return withNum(shown, now.num);
  return now.alone ? signed(now) : now.text;
}

/** The two numbers that piece `n` of `pieces` is of, where a slash may stand between them: the day and the month of "5 May", "14/3" and "14/3/27", and the 1 and the 4 of "1 in 4". { day, of: [5, 5], year, from, to } or null, the year where the day has its own. */
export function twoOf(pieces, n) {
  const month = (piece) => { const [, one] = piece?.kind === 'word' && /^\p{Lu}/u.test(piece.text) ? MONTH.exec(piece.key) ?? [] : []; return one ? 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(one) + 1 : 0; };
  const count = (piece) => (piece?.kind === 'number' && Number.isInteger(piece.amount) ? piece.amount : null);
  for (let at = Math.max(0, n - 3); at <= n; at++) {
    const [one, two, three, four] = pieces.slice(at, at + 4), by = [two?.key, three?.key];
    const found = one?.kind === 'raw' && /^\d{1,3}\/\d{1,3}(?:\/\d{2,4})?$/.test(one.num) ? { of: one.num.split('/').slice(0, 2).map(Number), long: 1, day: one.num.split('/').length > 2 || null }
      : count(one) && month(two) ? { of: [count(one), month(two)], long: 2, day: true } : count(one) && by[0] === 'of' && month(three) ? { of: [count(one), month(three)], long: 3, day: true }
        : month(one) && count(two) && count(two) < 32 ? { of: [count(two), month(one)], long: 2, day: true }
          : count(one) && ['in', 'over'].includes(by[0]) && count(three) ? { of: [count(one), count(three)], long: 3, day: false } : count(one) && by.join(' ') === 'out of' && count(four) ? { of: [count(one), count(four)], long: 4, day: false } : null;
    const year = found?.day && found.long > 1 && /^(?:19|20)\d\d$/.test(pieces[at + found.long]?.num ?? '') ? pieces[at + found.long].num : null, to = at + (found?.long ?? 0) + (year ? 1 : 0);
    if (to > n) return { ...found, year, from: at, to };
  }
  return null;
}
/** Piece `shown` ("5/5/27") with the numbers `now` in the place of `was` (twoOf), or null where it is not of those. */
export function slashedAs(shown, was, now) {
  const parts = shown.kind === 'raw' ? shown.num.split('/') : [];
  if (parts.length < 2 || parts.length > (was.day === false ? 2 : 3) || Number(parts[0]) !== was.of[0] || Number(parts[1]) !== was.of[1]) return null;
  return [...now.of.map((one, n) => (/^0/.test(parts[n]) ? String(one).padStart(parts[n].length, '0') : String(one))), ...parts.slice(2).map((one) => (was.year?.endsWith(one) && now.year ? now.year.slice(-one.length) : one))].join('/');
}
/** Where in `shown` the end of number to ring `num` stands by itself, "7946 0018" of (020) 7946 0018: [[first piece, last piece]], six figures at least. */
export function endsOf(shown, num) {
  return shown.flatMap((piece, i) => {
    let all = '', last = i;
    while (shown[last]?.kind === 'number' && /^\d+$/.test(shown[last].num) && (last === i || shown[last].at - shown[last - 1].end <= 1)) all += shown[last++].num;
    return all.length > 5 && all.length < num.length && num.endsWith(all) ? [[i, last - 1]] : [];
  });
}

/** A word of a line as `shown` writes one: a day or a month as short as the one it takes the place of, "Tue" for "Mon". */
export function shortAs(shown, now, was) {
  const short = (one) => (DAY.exec(one) ?? MONTH.exec(one))?.[1], [from, to] = [short(was.key), short(now.key)];
  return from && to && shown.key !== was.key && shown.key.length < was.key.length ? `${to.charAt(0).toUpperCase()}${to.slice(1)}` : now.text;
}

/** "One" where the line had a figure: a number too, though nothing says what it counts. */
export const asOne = (piece) => (piece.key === 'one' ? { ...piece, kind: 'number', num: '1', amount: 1, base: 1, scale: 1, nth: '', said: piece.text } : piece);

/** What a piece is, for two lines to be laid side by side: the same key is the same piece. */
export const keyOf = (piece) => (piece.kind === 'word' ? piece.key : piece.kind === 'time' ? `time ${piece.hour}:${piece.minute}${letter(piece.half)}` : `${piece.kind} ${piece.sign ?? ''}${piece.amount ?? piece.num}${piece.nth ?? ''}`);
