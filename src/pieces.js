// A line, or a few words of a picture, read in pieces: its words, and each figure in it as what it is. "£50" and "50 pounds" are the same sum, "5:30pm" is a
// time and no 5, and "0300 123 1234" is one number to ring. So a line that is put right (src/line.js) puts right the same figure where it is shown, in the way
// it is written there, and no other: "5 days" become "6 days" made £5,000 into £6,000, and a number to ring kept its last four figures (25 Dec 2026). Pure.

/** A number as it is written, with its thousands and its parts of one. */
const NUM = "\\d+(?:[.,'\u2019]\\d+)*";
const at = (source) => new RegExp(source, 'iuy');
const URL = at('(?:https?:\\/\\/)?[\\p{L}\\p{N}][\\p{L}\\p{N}-]{0,40}(?:[.@][\\p{L}\\p{N}-]{1,40}){1,5}(?:\\/[^\\s,;]{0,80}[^\\s,;.!?)])?');
const WORD = at("\\p{L}[\\p{L}\\p{M}\\p{N}]*(?:(?:['\u2019](?!s(?![\\p{L}\\p{N}]))|&)[\\p{L}\\p{N}]+)*"), WHOSE = at("['\u2019]s(?![\\p{L}\\p{N}])");   // "Green's" is Green, and whose it is
const RAW = at('\\d+(?:\\/\\d+)+|\\d*(?!\\d)\\p{N}+'), CODED = at('\\d+(?!st\\b|nd\\b|rd\\b|th\\b)(\\p{L}+)[\\p{L}\\p{N}]*'), NUMBER = at(`(${NUM})(st|nd|rd|th)?(?![\\p{N}])`), PERCENT = at(`(${NUM})(\\s?%|\\s?per ?cent(?![\\p{L}]))`);
const SIGNED = at(`(\\p{Sc})\\s?(${NUM})`), SUM = at(`(${NUM})(\\s?[\u00a3\u20ac](?!\\d)|\\s(?:pounds?|quid)(?! (?:of|in weight)\\b)(?![\\p{L}\\p{N}])|\\s(?:euros?|dollars?|pence)(?![\\p{L}\\p{N}])|p(?![\\p{L}\\p{N}]))`);
const CLOCK = at('(\\d{1,2})([:.])([0-5]\\d)(\\s?[ap](?:m|\\.\\s?m\\.?))(?![\\p{L}\\p{N}])'), HOUR = at('(\\d{1,2})(\\s?[ap](?:m|\\.\\s?m\\.?))(?![\\p{L}\\p{N}])'), TIME = at('(\\d{1,2})(:)([0-5]\\d)(?![\\d:])');
const GROUP = at('([ -])(\\(?\\d+\\)?)(?!\\d|[.,:/]\\d|\\s?%|[\\p{L}])'), FIRST = at('\\+?\\(?\\d+\\)?(?!\\d|[.,:/]\\d|\\s?%|[\\p{L}])');
/** What money a word or a sign says it is. */
const signOf = (said) => { const word = said.trim().toLowerCase(); return /^(pound|quid|\u00a3)/.test(word) ? '\u00a3' : /^(euro|\u20ac)/.test(word) ? '\u20ac' : word.startsWith('dollar') ? '$' : /^p/.test(word) ? 'p' : word; };
/** A number for what it comes to, however it is written: 1,250 and 1250, 50 and 50.00. */
const amountOf = (num) => { const one = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(num) ? num.replace(/,/g, '') : num; return /^\d+(\.\d+)?$/.test(one) && one.length < 16 ? Number(one) : one; };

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
  if (found) return { kind: 'sum', text: found[0], num: found[2], sign: found[1], amount: amountOf(found[2]) };
  if ((found = read(RAW))) return { kind: 'raw', text: found[0], num: found[0] };
  if ((found = read(CLOCK)) || (found = read(TIME))) return { kind: 'time', text: found[0], num: `${found[1]}${found[2]}${found[3]}`, hour: Number(found[1]), mark: found[2], minute: Number(found[3]), half: found[4] ?? '' };
  if ((found = read(HOUR))) return { kind: 'time', text: found[0], num: found[1], hour: Number(found[1]), mark: '', minute: 0, half: found[2] };
  if ((found = read(PERCENT))) return { kind: 'percent', text: found[0], num: found[1], amount: amountOf(found[1]) };
  if ((found = read(SUM)) && !(weighed && /pound/i.test(found[2]))) return { kind: 'sum', text: found[0], num: found[1], sign: signOf(found[2]), amount: amountOf(found[1]) };
  if ((found = read(CODED)) && !COUNTED.has(oneOf(found[1].toLowerCase()))) return { kind: 'word', text: found[0], key: found[0].toLowerCase() };   // flat 5a, 1AA of a postcode, 4G
  if ((found = read(NUMBER))) return { kind: 'number', text: found[0], num: found[1], amount: amountOf(found[1]), nth: found[2] ?? '' };
  return null;
}

/** `text` in its pieces, in turn: { kind, text, at, end } and what each kind has. A word is as it is said, in small letters (`key`); what stands between two figures, "to" or a dash, is one. */
export function piecesOf(text) {
  const said = String(text ?? ''), pieces = [], weighed = /\bweigh|\bstone\b|\blbs?\b/i.test(said);
  for (let i = 0; i < said.length;) {
    const read = (pattern) => { pattern.lastIndex = i; return pattern.exec(said)?.[0]; };
    if (/[^\p{L}\p{N}\p{Sc}+&(\u2013'\u2019-]/u.test(said[i])) { i++; continue; }
    const figure = /[\p{N}+(\p{Sc}]/u.test(said[i]) ? figureAt(said, i, weighed) : null, word = figure ? null : /\p{L}/u.test(read(URL) ?? '') ? read(URL) : read(WORD) ?? (/\p{L}/u.test(said[i - 1] ?? '') ? read(WHOSE) : undefined) ?? (/^&(?![\p{L}\p{N}])/u.test(said.slice(i, i + 2)) ? '&' : undefined);
    if (figure) pieces.push({ ...figure, at: i, end: i + figure.text.length });
    else if (word) pieces.push({ kind: 'word', text: word, key: word === '&' ? 'and' : word.toLowerCase().replace(/\u2019/g, "'"), at: i, end: i + word.length });
    else if (/[\u2013-]/.test(said[i]) && pieces.at(-1) && pieces.at(-1).kind !== 'word' && !said.slice(pieces.at(-1).end, i).trim() && /^\s*[\d\p{Sc}]/u.test(said.slice(i + 1, i + 9))) pieces.push({ kind: 'word', text: said[i], key: 'to', dash: true, at: i, end: i + 1 });
    i = figure || word ? pieces.at(-1).end : i + 1;
  }
  // "£50 to 60" is two sums, and "50 to 60 pounds"; and "between 5 and 10" is "5 to 10"
  pieces.forEach((piece, i) => {
    const far = pieces[i + 2];
    if (pieces[i + 1]?.key === 'and' && pieces[i - 1]?.key === 'between' && far && far.kind !== 'word' && piece.kind !== 'word') pieces[i + 1].key = 'to';
    if (/^(?:until|till|til)$/.test(pieces[i + 1]?.key) && far && far.kind !== 'word' && piece.kind !== 'word') pieces[i + 1].key = 'to';
    if (piece.kind === 'time' && !piece.half) piece.day = /^in the (morning|afternoon|evening)/.exec([1, 2, 3].map((n) => pieces[i + n]?.key).join(' '))?.[1].replace('morning', 'am').replace(/^(?:after|eve).*/, 'pm') ?? '';
    if (pieces[i + 1]?.key !== 'to' || !far) return;
    if (piece.kind === 'sum' && far.kind === 'number' && !far.nth) Object.assign(far, { kind: 'sum', sign: piece.sign, alone: true });
    else if (far.kind === 'sum' && piece.kind === 'number' && !piece.nth && !/^\p{Sc}/u.test(far.text)) Object.assign(piece, { kind: 'sum', sign: far.sign, alone: true });
  });
  return pieces;
}

/** What a word is as one of a thing, so that "day" is "days", and a month by its first three letters. */
const MONTH = /^(?=(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$)(\w{3})/;
/** And as it is written short: "30 min" is of the 30 minutes that are said. */
const SHORT = new Map(Object.entries({ lb: 'pound', sec: 'second', min: 'minute', hr: 'hour', wk: 'week', mth: 'month', yr: 'year', km: 'kilometre', m: 'metre', cm: 'centimetre', mm: 'millimetre', ft: 'foot', feet: 'foot', inches: 'inch', kg: 'kilogram', kilo: 'kilogram', g: 'gram', mg: 'milligram', l: 'litre', ml: 'millilitre', people: 'person', pill: 'tablet' }));
const oneOf = (word) => { const one = word.length > 4 && word.endsWith('ies') ? `${word.slice(0, -3)}y` : word.replace(/s$/, ''); return MONTH.exec(word)?.[1] ?? SHORT.get(word) ?? SHORT.get(one) ?? one; };
/** What is counted so often that a number of one is never a number of another: 5 days are no 5 tablets. */
const COUNTED = new Set(('second minute hour day night week fortnight month year time person adult child kid tablet dose spoon teaspoon tablespoon cup glass drop puff unit gram kilogram milligram millilitre litre mile kilometre metre centimetre millimetre inch foot stone pound ' +
  'degree calorie kcal step room floor page question point child payment letter visit jan feb mar apr may jun jul aug sep oct nov dec').split(' '));
/** The word beside number `i` of `pieces` that says what it counts, or is the month it is a day of: { of, glued }. */
export function countedBy(pieces, i) {
  const one = pieces[i], after = pieces[i + 1], before = pieces[i - 1];
  const next = after?.kind === 'word' && !after.dash && after.at - one.end <= 1 && after.key !== 'to' ? oneOf(after.key) : null;
  if (before?.kind === 'word' && /^\p{Lu}/u.test(before.text) && MONTH.test(before.key) && !COUNTED.has(next)) return { of: oneOf(before.key), glued: false };
  if (next) return { of: next, glued: after.at === one.end };
  return { of: null, glued: false };
}

/** The figure that stands by piece `i`, on the side `step` says, in a span or a run: the 5 of "5 to 10", and the 123 of "123 456". */
function besideOf(pieces, i, step) {
  const one = pieces[i], near = pieces[i + step], gap = (a, b) => (a.at > b.at ? a.at - b.end : b.at - a.end);
  if (near?.key === 'to') { const far = pieces[i + 2 * step]; return far && far.kind !== 'word' ? far : null; }
  return near && near.kind !== 'word' && near.kind !== 'digits' && gap(one, near) <= 1 ? near : null;
}
const leading = (piece) => (piece.kind === 'time' ? `${piece.hour}:${piece.minute}` : piece.amount ?? piece.num);
const near = (a, b) => (a.kind === 'time' || b.kind === 'time' ? [a, b].map((one) => (one.kind === 'time' ? `${one.hour}:${one.minute}` : `${one.amount}:0`)) : [a, b].map(leading)).reduce((x, y) => x === y);
/** Whether what is shown beside it, in the same span or run, is said in the line too: "9 to 5" of "starts at 9 and ends at 5". */
const spanned = (line, i, shown, j) => [-1, 1].every((step) => {
  const there = besideOf(shown, j, step), like = (here) => here && here !== line[i] && here.kind !== 'word' && near(here, there) && (here.kind === 'sum') === (there.kind === 'sum');
  const here = there && besideOf(line, i, step);
  return !there || (here ? like(here) : line.some(like));
});
const HOURS = new Set(['at', 'by', 'from', 'until', 'till', 'before', 'after', 'to', 'between']);
const letter = (half) => (half ?? '').trim().charAt(0).toLowerCase();
const dayHalf = (time) => letter(time.half || time.day);
/** A day of the week by its first three letters; and what a word is where it stands for one, or for a month beside its day: "Sat 9 to 5", "3 Jun". */
const DAY = /^(mon|tue|wed|thu|fri|sat|sun)(?:s|rs?|nes|ur)?(?:day)?$/;
function shortFor(pieces, j) {
  const { key, text } = pieces[j], after = pieces[j + 1], figure = [pieces[j - 1], after].some((one) => one && one.kind !== 'word');
  if (!/^\p{Lu}/u.test(text) || text === 'SATs') return null;
  const day = DAY.test(key) && (figure || after?.key === 'to' || [pieces[j - 1], after].some((one) => DAY.test(one?.key)) || (!after && !/^s(?:un|at)$/.test(key)));   // "Sun" by itself is in the sky
  return (day ? DAY : figure && MONTH.test(key) ? MONTH : null)?.exec(key)[1] ?? null;
}

/** Whether piece `j` of `shown` is what piece `i` of `line` says. `strictly`, a number is one only of the same thing. */
export function isThe(line, i, shown, j, { strictly = false } = {}) {
  const a = line[i], b = shown[j];
  if (a.kind === 'word' || b.kind === 'word') return a.kind === b.kind && ((a.key === b.key && !(strictly && /^\p{Lu}/u.test(a.text) && !/^\p{Lu}/u.test(b.text))) || (/^\p{Lu}/u.test(a.text) && b.key.length < 6 && (DAY.exec(a.key) ?? MONTH.exec(a.key))?.[1] === (shortFor(shown, j) ?? '')));
  if (a.kind === 'raw' || b.kind === 'raw') return a.num === b.num && a.kind === b.kind;
  if (a.kind === 'digits' || b.kind === 'digits') return a.num === b.num && a.num.length > 5;
  if (!(a.kind === 'time' && a.mark) && !spanned(line, i, shown, j)) return false;
  if (a.kind === b.kind) {
    if (a.kind === 'sum') return a.sign === b.sign && a.amount === b.amount;
    if (a.kind === 'percent') return a.amount === b.amount;
    if (a.kind === 'time') return a.hour === b.hour && a.minute === b.minute && (!dayHalf(a) || !dayHalf(b) || dayHalf(a) === dayHalf(b));
    if (a.amount !== b.amount) return false;
    const of = countedBy(line, i), so = countedBy(shown, j);
    if (of.of === so.of) return true;
    if (MONTH.test(so.of ?? '') && of.of && !a.nth) return false;   // 12 High Street is no 12 March
    if (HOURS.has(line[i - 1]?.key) && !COUNTED.has(of.of) && COUNTED.has(so.of) && !MONTH.test(so.of)) return false;   // "at 5" is no 5 people
    if (strictly) return Boolean(besideOf(shown, j, -1) ?? besideOf(shown, j, 1)) || (line[i - 1]?.kind === 'word' && line[i - 1].key === shown[j - 1]?.key && !HOURS.has(line[i - 1].key));   // the same span, or "room 12"
    return !so.glued && !(COUNTED.has(of.of) && COUNTED.has(so.of));
  }
  if (a.kind !== 'time' && b.kind !== 'time' && a.amount === b.amount && !strictly) {
    if (b.kind === 'number' && (shown.length === 1 || /^(?:a|per|each)$/.test(shown[j + 1]?.key))) return a.kind !== 'number';   // "50" by itself, large, or "50 a month", over "50 pounds"
    if (a.kind !== 'percent' && b.kind !== 'percent') { const [sum, , pieces, at] = a.kind === 'sum' ? [a, b, shown, j] : [b, a, line, i]; return /pound/i.test(sum.text) && countedBy(pieces, at).of === 'pound'; }   // of a baby, or of flour
  }
  const [time, number, pieces, at] = a.kind === 'time' ? [a, b, shown, j] : [b, a, line, i];
  if (time.kind !== 'time' || number.kind !== 'number' || number.nth || strictly) return false;
  if (/^\d{1,2}\.[0-5]\d$/.test(number.num)) return Number(number.num.split('.')[0]) === time.hour && Number(number.num.split('.')[1]) === time.minute;
  // "9 to 5" of "9am to 5pm", and "at 5" of "5pm"
  if (time.minute || number.amount !== time.hour) return false;
  return Boolean(besideOf(pieces, at, 1) ?? besideOf(pieces, at, -1)) || (HOURS.has(pieces[at - 1]?.key) && !COUNTED.has(countedBy(pieces, at).of));
}

const nth = (number) => (number % 100 > 10 && number % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][number % 10] ?? 'th');
/** The figures `num` in the groups that `shown` has: 01632960124 as 01632-960-124. As `said` where they are not as many. */
function grouped(num, shown, said, was) {
  if (/^\+?\d+$/.test(shown)) return `${said.startsWith('+') ? '+' : ''}${num}`;
  const mark = /-/.test(shown) && !/ /.test(shown) ? '-' : ' ', groups = (one) => one.split(/[ -]/).map((group) => group.replace(/\D/g, '').length).join();
  if (num.length !== shown.replace(/\D/g, '').length || groups(was) === groups(shown) || groups(was) !== groups(said)) return said.replace(/[ -]/g, mark);
  let at = 0;
  return shown.replace(/\d/g, () => num[at++]);
}

/** The number of `now` as `shown` has `was`: £1250 for £1,250, and £50.00 for £50. */
function numAs(shown, now, was) {
  const whole = Number.isInteger(now.amount), num = whole && now.amount > 999 && shown.amount > 999 && /^[\d,]+$/.test(shown.num) ? (shown.num.includes(',') ? String(now.amount).replace(/\B(?=(\d{3})+$)/g, ',') : was.num.includes(',') ? String(now.amount) : now.num) : now.num;
  return whole && /\.00$/.test(shown.num) && !was.num.includes('.') ? `${num}.00` : num;
}
/** A sum by its sign alone: €60, 60p. */
const signed = ({ sign, num }) => (sign === 'p' ? `${num}p` : `${sign}${num}`);

/** Figure `now` of a line as `shown` writes `was`, whose place it takes: £60 as "60 pounds", 6:30 as "6:30pm". */
export function writtenAs(shown, now, was) {
  if (now.kind === 'digits' && (shown.kind === 'digits' || shown.kind === 'number')) return grouped(now.num, shown.text, now.text, was.text);
  if (shown.kind === 'number' && now.kind === was.kind && (now.kind === 'sum' || now.kind === 'percent')) return now.num;
  if (now.kind === 'sum' && shown.kind === 'sum') return now.sign === shown.sign ? shown.text.replace(shown.num, () => numAs(shown, now, was)) : /^\p{Sc}/u.test(shown.text) || now.alone ? signed(now) : now.text;
  if (now.kind === 'percent' && shown.kind === 'percent') return shown.text.replace(shown.num, () => now.num);
  const time = now.kind === 'number' && shown.kind === 'time' && now.amount < 25 ? { hour: Math.floor(now.amount), minute: Number(now.num.split('.')[1] ?? 0), mark: now.num.includes('.') ? '.' : '', half: '' } : now;
  if (time.half !== undefined && (shown.kind === 'time' || shown.kind === 'number')) {
    // the half of the day it had holds for a time near the one it was, and what was before noon and is now at one is after it; for any other nobody can tell, and it is left out
    const had = shown.half ?? '', near = time.hour < 13 && Math.abs((time.hour % 12) - (shown.hour % 12)) < 4, half = time.half ? (!had && letter(was.half) === letter(time.half) ? '' : letter(had) ? had.replace(/[ap]/i, (one) => (one < 'a' ? letter(time.half).toUpperCase() : letter(time.half))) : time.half) : near ? had : letter(had) === 'a' && (time.hour === 12 || time.hour < 6) ? had.replace(/a/i, (one) => (one < 'a' ? 'P' : 'p')) : '';
    return `${/^0\d/.test(shown.num) ? String(time.hour).padStart(2, '0') : time.hour}${time.minute || (shown.mark && time.mark) ? `${shown.mark || time.mark || ':'}${String(time.minute).padStart(2, '0')}` : ''}${half}`;
  }
  if (now.kind === 'number' && shown.kind === 'number') return `${now.num}${(shown.nth || (now.nth && !was.nth)) && Number.isInteger(now.amount) ? nth(now.amount) : ''}`;
  if (now.kind === was.kind && now.num !== undefined && shown.num !== undefined && now.kind !== 'raw' && now.kind !== 'time') return shown.text.replace(shown.num, () => now.num);
  return now.alone ? signed(now) : now.text;
}

/** A word of a line as `shown` writes one: a day or a month as short as the one it takes the place of, "Tue" for "Mon". */
export function shortAs(shown, now, was) {
  const short = (one) => (DAY.exec(one) ?? MONTH.exec(one))?.[1], [from, to] = [short(was.key), short(now.key)];
  return from && to && shown.key !== was.key && shown.key.length < was.key.length ? `${to.charAt(0).toUpperCase()}${to.slice(1)}` : now.text;
}

/** What a piece is, for two lines to be laid side by side: the same key is the same piece. */
export const keyOf = (piece) => (piece.kind === 'word' ? piece.key : piece.kind === 'time' ? `time ${piece.hour}:${piece.minute}${letter(piece.half)}` : `${piece.kind} ${piece.sign ?? ''}${piece.amount ?? piece.num}${piece.nth ?? ''}`);
