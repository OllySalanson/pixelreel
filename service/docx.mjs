// A Word document's words, read on the service, so that one can be given as a PDF can: a .docx
// is a zip of XML files, and its words are in one of them. Node's own zlib unpacks it, and no
// more of it than UNPACKED_MAX, so a small file that would unpack to gigabytes is turned away
// before it is unpacked. Its words are then read paragraph by paragraph, as plain writing, so what Claude
// is given is what pasted writing would be (service/try.mjs). Styles are left out, but for what changes what is
// said: a number that is raised, a fraction, what is crossed out. A picture is not read, and a big one is said to be there.
//
// It is read on the service's one thread, while every other visitor waits, so a stranger's file
// must cost no more than its size: the XML is read once from start to end (piecesOf), never by
// a pattern that can look ahead to the end of the text from each "<" and so take the square of
// its length (a file of 1 KB that unpacked to 300 KB of tags never closed held the service for
// 16 s, 18 Dec 2026), and a document that takes longer than READ_MS to read is turned away as
// too much. test/docx.test.js holds it to both.
import { inflateRawSync } from 'node:zlib';
import { firstPart } from './first-part.mjs';
import { crossedOut, dashed, fractions, grouped, LOOKED_AT, loweredAfter, power, raised, raisedAfter, rowOf, spanOf, tableLines, undashed } from '../site/js/pagewords.js';

/** The most a Word document's own part (word/document.xml) may unpack to, in bytes: far more than a reel's worth of words in any styling. */
export const UNPACKED_MAX = 20 * 1024 * 1024;

/** The most a package's lists of its parts (_rels/.rels, [Content_Types].xml) may unpack to, in bytes: Word's are a few kilobytes. */
export const LIST_MAX = 1024 * 1024;

/**
 * The longest a Word document's reading may take, in ms, from unpacking it to its last word: every other visitor
 * waits while it is read. A long letter, styled as Word styles one, takes a few ms; only a document of tens of
 * megabytes of tags and nothing else would take longer.
 */
export const READ_MS = 250;
/** And its lists' numbers, beside that. */
const LISTS_MS = 50;

/** The most headers, footers and notes looked at in one document: a long report with new ones for each of its hundred parts has 600. */
const BESIDE_PARTS = 1000;

/** The most letters of what stands at the top of a document's pages, at their foot, or in its notes that are read. */
const BESIDE_MOST = 2_000;
/** The fewest words at the top or foot of a page with nothing else on it that are a letter, and not only the name on its paper. */
const LETTER_LEAST = 8;

/** A Word document that cannot be read: `why` is 'big' (it unpacks to too much) or 'broken'. */
export class DocxError extends Error {
  constructor(why) {
    super(`a Word document that is ${why}`);
    this.why = why;
  }
}

const broken = () => new DocxError('broken');

/** True for bytes that begin as a zip does: a .docx, but also a spreadsheet, slides, or any zip. */
export const isZip = (bytes) => bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

/** The files in a zip, by name, from its central directory (which is right even where a local header leaves its sizes out). */
function entriesOf(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 22 - 0xffff); at--) {
    if (view.getUint32(at, true) === 0x06054b50) { end = at; break; }
  }
  if (end < 0) throw broken();
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) throw broken();
    const named = view.getUint16(at + 28, true), extra = view.getUint16(at + 30, true), comment = view.getUint16(at + 32, true);
    if (at + 46 + named > bytes.length) throw broken();
    entries.set(new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + named)), {
      flags: view.getUint16(at + 8, true), method: view.getUint16(at + 10, true),
      packed: view.getUint32(at + 20, true), size: view.getUint32(at + 24, true), header: view.getUint32(at + 42, true)
    });
    at += 46 + named + extra + comment;
  }
  return entries;
}

/** One file of the zip, unpacked: no more than `most` bytes of it, and only if it is stored or deflated, and not locked. */
function unpacked(bytes, entry, most = UNPACKED_MAX) {
  if (entry.flags & 1) throw broken();   // locked with a password
  if (entry.size > most) throw new DocxError('big');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), at = entry.header;
  if (at + 30 > bytes.length || view.getUint32(at, true) !== 0x04034b50) throw broken();
  const from = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
  if (from + entry.packed > bytes.length) throw broken();
  const packed = bytes.subarray(from, from + entry.packed);
  if (entry.method === 0) {
    if (packed.length > most) throw new DocxError('big');
    return packed;
  }
  if (entry.method !== 8) throw broken();
  try {
    return inflateRawSync(packed, { maxOutputLength: most });
  } catch (err) {
    throw err instanceof RangeError ? new DocxError('big') : broken();   // RangeError: it unpacks to more than it may
  }
}

/** The words of a file in the zip, as text: XML is UTF-8 unless it begins by saying it is UTF-16. */
function textOf(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  return new TextDecoder().decode(bytes);
}

const NAMED = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

/** XML's escapes put back: &amp; is &, &#163; is a pound sign. One that is not an escape is left as it is. */
const unescaped = (text) => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
  if (name[0] !== '#') return NAMED[name] ?? whole;
  const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
});

/** True for a letter that may be in an XML name as Word writes one ([\w.-]): a prefix, or the name after it. */
const named = (code) => (code >= 0x61 && code <= 0x7a) || (code >= 0x41 && code <= 0x5a) || (code >= 0x30 && code <= 0x39) || code === 0x5f || code === 0x2e || code === 0x2d;

/**
 * The pieces of some XML, in order, read once from start to end, so that reading it costs no
 * more than its length whatever it holds: a tag ({ closing, name, alone, start, end }, `name`
 * without its prefix, and its whole text xml.slice(start, end)), words between tags ({ text }, still escaped) or the
 * words of a CDATA section ({ cdata }). Comments and the XML declaration are passed over. A
 * tag holds no "<" before its ">", as XML has none there; a "<" that begins nothing that ends
 * is passed over, and what follows it read as words. Past `until` (a time, as performance.now
 * gives it) it throws a DocxError: 'big'.
 */
export function* piecesOf(xml, { until = Infinity } = {}) {
  const length = xml.length;
  let pieces = 0;
  // where the next "<" and ">" are, and whether the ends of a comment, a declaration and a
  // CDATA section are still to come: each found only once it is passed, so nothing is looked
  // through more than once, however many "<" there are before it (`length` where there is none)
  const find = (what, from) => {
    const found = xml.indexOf(what, from);
    return found === -1 ? length : found;
  };
  let nextOpen = 0, nextClose = 0;
  const openAfter = (from) => {
    if (nextOpen < from) nextOpen = find('<', from);
    return nextOpen;
  };
  const ends = new Map([['-->', 0], ['?>', 0], [']]>', 0]]);
  const endOf = (end, from) => {
    if (ends.get(end) === -1) return -1;
    const at = xml.indexOf(end, Math.max(from, ends.get(end)));
    ends.set(end, at);
    return at;
  };
  let at = 0;
  while (at < length) {
    if (++pieces % 1024 === 0 && performance.now() > until) throw new DocxError('big');   // taking too long: too much to read
    if (xml.charCodeAt(at) !== 0x3c) {
      const to = openAfter(at + 1);
      yield { text: xml.slice(at, to) };
      at = to;
      continue;
    }
    if (xml.startsWith('<!--', at)) {
      const end = endOf('-->', at + 4);
      if (end !== -1) { at = end + 3; continue; }
    } else if (xml.startsWith('<?', at)) {
      const end = endOf('?>', at + 2);
      if (end !== -1) { at = end + 2; continue; }
    } else if (xml.startsWith('<![CDATA[', at)) {
      const end = endOf(']]>', at + 9);
      if (end !== -1) { yield { cdata: xml.slice(at + 9, end) }; at = end + 3; continue; }
    } else {
      if (nextClose < at) nextClose = find('>', at);
      if (nextClose < openAfter(at + 1)) {
        // a tag, if a name begins it: </w:p>, <w:t xml:space="preserve">, <w:br/>
        const closing = xml.charCodeAt(at + 1) === 0x2f;
        let from = at + (closing ? 2 : 1), to = from;
        while (to < nextClose && named(xml.charCodeAt(to))) to++;
        if (to > from && xml.charCodeAt(to) === 0x3a && named(xml.charCodeAt(to + 1))) {   // a prefix, and the name after it
          from = to + 1;
          for (to = from; to < nextClose && named(xml.charCodeAt(to)); ) to++;
        }
        if (to > from) {
          yield { closing, name: xml.slice(from, to), alone: xml.charCodeAt(nextClose - 1) === 0x2f && nextClose - 1 >= to, start: at, end: nextClose + 1 };
          at = nextClose + 1;
          continue;
        }
      }
    }
    at++;   // a "<" that begins nothing: passed over, and what follows it is words
  }
}

/**
 * What is inside these is not the document's words as it now reads: what a newer program shows
 * instead of a text box (mc:Fallback, which holds the same words again), text taken out with
 * changes tracked (del, moveFrom), and how the document looked before a tracked change.
 */
const PASSED_OVER = new Set(['Fallback', 'del', 'moveFrom', 'pPrChange', 'rPrChange', 'sectPrChange', 'tblPrChange', 'trPrChange', 'tcPrChange', 'numberingChange']);

/** What stands in a document's words for a picture big enough to have words of its own (PICTURED_LEAST), which are not read. */
export const PICTURE_HERE = '[A picture stands here, which could not be read.]';
/** The least of an A4 page such a picture covers, as in a PDF (PICTURED_MOST in pdf.mjs), in the units Word measures one in, squared: a letter's logo is a fiftieth of one. */
const PICTURED_LEAST = 0.1 * 7_560_000 * 10_692_000;
/** Signs that stand one after another in a font, from the number of the first. */
const inTurn = (from, signs) => [...signs].map((sign, i) => [from + i, sign]);
/**
 * What the letters of Word's fonts of signs are, by their number in it: only those that are sure, so none of the last two fonts'. "50 µg" was read as "50 g", and as
 * "50 mg" where the font was put on an m, "≥ 140" as "140", and a letter's ticks and crosses as nothing (25 Dec 2026).
 */
const SIGNS = new Map([
  ['symbol', new Map([...inTurn(0x21, '!∀#∃%&∋()*+,\ufdd2./0123456789:;<=>?≅ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ[∴]⊥_'), ...inTurn(0x61, 'αβχδεφγηιϕκλ\u00b5νοπθρστυϖωξψζ{|}∼'), ...inTurn(0xa0, '€ϒ′≤⁄∞ƒ♣♦♥♠↔←↑→↓°±″≥×∝∂•÷≠≡≈…'), ...inTurn(0xd2, '®©™∏√⋅¬∧∨⇔⇐⇑⇒⇓')])],
  ['wingdings', new Map([[0x22, '✂'], ...inTurn(0x28, '☎☎✉'), [0x46, '☞'], [0x4a, '☺'], [0x4c, '☹'], [0x6c, '●'], [0x6e, '■'], ...inTurn(0x6f, '☐☐☐☐'), [0x75, '◆'], [0x76, '❖'], [0x78, '☒'], ...inTurn(0x80, '⓪①②③④⑤⑥⑦⑧⑨⑩⓿❶❷❸❹❺❻❼❽❾❿'), [0x9f, '•'], [0xa7, '▪'], [0xa8, '☐'], [0xd8, '➢'], ...inTurn(0xdf, '←→↑↓'), ...inTurn(0xe7, '←→↑↓'), ...inTurn(0xef, '←→↑↓↔'), ...inTurn(0xfb, '✗✓☒☑')])],
  ['wingdings 2', new Map([...inTurn(0x4f, '✗✓☒☑☒☒'), [0xa3, '☐']])],
  ['wingdings 3', new Map()], ['webdings', new Map()]
]);
/** What stands in some words for a sign nobody here is sure of, and for Symbol's minus, until what is beside them is known (withSigns); and what is said of the first. */
const UNKNOWN = '\ufdd0', MINUS = '\ufdd2', SIGN_HERE = '[a sign that could not be read]';
/** The sign with this number in this font: the font's own number, by itself or among the letters kept for that (F0B3 is Symbol's B3), or else the number of a letter every font has. */
function signOf(font, number) {
  const signs = SIGNS.get(font), own = number >= 0xf000 && number <= 0xf0ff;
  if (own || (signs && number < 0x100)) return (number & 0xff) === 0x20 ? ' ' : signs?.get(number & 0xff) ?? UNKNOWN;
  return number >= 0x20 && !(number >= 0xd800 && number <= 0xf8ff) ? String.fromCharCode(number) : UNKNOWN;
}
/** The most letters in one of those fonts that are read as its signs: more in one piece is no sign. */
const SIGNS_MOST = 1_000;
/** A word: four letters together that are not all one, as a row of boxes is. */
const WORD = /([a-z])(?!\1{3})[a-z]{3}/i;
/** What an unknown sign may stand before that says what it is, a telephone or an envelope: a number to ring, or an address on the web. */
const REACHED = /\(?(?:0|\+\d)[\d ()-]{6,16}\d|[\w.+-]{1,60}@|www\.|https?:/.source;
/** An unknown sign with a space each side of it, which may begin what is crossed out; and a line as what stands before its first letter or figure, up to its last, and after it. */
const SIGNS_THERE = new RegExp(`(crossed out: )?( ?)${UNKNOWN}+( ?)(?=(${REACHED})?)`, 'g'), ENDS = /^([^\p{L}\p{N}]*)(.*[\p{L}\p{N}])?([^]*)$/su;
/**
 * Some words with an unknown sign said to be there where it stands between others: "50 g" and "50 [a sign that could not be read] g" are not the same dose. At
 * either end of a line, or alone in it, it is a bullet or an ornament, and nothing is said. Symbol's minus before a sum that begins a line is a list's dash.
 */
const withSigns = (words) => (!words.includes(UNKNOWN) && !words.includes(MINUS) ? words : words.split('\n').map((line) => {
  const [, before, between = '', after] = ENDS.exec(line.replace(/^(\s*)\ufdd2 ?(?=[£$€] ?\d|\d[\d,]*\.\d\d\b)/, '$1- ').replaceAll(MINUS, '\u2212'));
  return before.replaceAll(UNKNOWN, '') + between.replace(SIGNS_THERE, (_, out, left, right, reached) => out ?? (reached ? left + right : ` ${SIGN_HERE} `)) + after.replaceAll(UNKNOWN, '');
}).join('\n'));
const valueOf = (tag, name) => new RegExp(`(?:^|[\\s:])${name}\\s*=\\s*["']([^"']*)["']`).exec(tag)?.[1] ?? null;
/** True for a style that is switched on: <w:strike/>, and not <w:strike w:val="0"/>. */
const isOn = (tag) => !/^(?:0|false|off|none)$/i.test(valueOf(tag, 'val') ?? '');
/** How long a side of an older shape is, from its style ("width:450pt"), in the units a picture is measured in, or 0. */
const sideOf = (tag, side) => { const [, long = 0, unit] = new RegExp(`[;\\s"']${side}\\s*:\\s*([\\d.]+)(pt|in)`).exec(tag) ?? []; return Number(long) * (unit === 'in' ? 914_400 : 12_700); };
/** The parts of an equation that are read by what they are to each other: a fraction's top and foot, a power, a root's degree and what is under it. */
const SUMS = { num: grouped, den: (words) => `/${grouped(words)}`, sup: power, deg: (words) => `${raised(words)}\u221a`, root: grouped };

/**
 * A Word document's words from its main part's XML: a line for each paragraph, a list's items
 * each begun with a dash, and a table's rows a line each, with its cells between bars. A text
 * box's words are a line of their own. `most` stops reading once that many letters are read,
 * which is already too many for a reel; `until` is passed on to piecesOf.
 */
export function wordsOfXml(xml, { most = Infinity, until = Infinity, numberOf = () => null } = {}) {
  const lines = [], paragraphs = [], tables = [], sums = [];   // sums: the parts of an equation being read (SUMS), each with its words so far
  let passed = 0, inWords = 0, inRun = 0, letters = 0, up = false, down = false, struck = false, hidden = false, font = null, form = null, choice = '', size = 0, rooted = false;
  const put = (words) => {
    if (sums.length) sums.at(-1).words += words;
    else if (paragraphs.length) paragraphs.at(-1).words += words;
  };
  // what is crossed out is held until something that is not follows it, as Word may cross out a price in several pieces
  // so is what is raised, as Word may write a raised 50 as a 5 and a 0
  const settle = () => {
    const paragraph = paragraphs.at(-1);
    if (!paragraph?.raised) return;
    const { raised: words, into } = paragraph;
    paragraph.raised = '';
    paragraph[into] += raisedAfter(paragraph[into].slice(-LOOKED_AT), words);
  };
  const letGo = () => {
    settle();
    const paragraph = paragraphs.at(-1);
    if (!paragraph?.struck) return;
    const words = /[^\s\ufdd0]/.test(paragraph.struck) ? crossedOut(paragraph.struck) : paragraph.struck;
    paragraph.struck = '';
    paragraph.words += words;
  };
  const said = (words) => {
    if (hidden) return;
    const paragraph = paragraphs.at(-1), into = struck ? 'struck' : 'words';
    if (sums.length || !paragraph) { letGo(); put(up ? raised(words) : words); return; }
    if (!up || paragraph.into !== into) settle();
    if (!struck && (!up || !paragraph.raised)) letGo();
    if (up) { paragraph.raised += words; paragraph.into = into; }
    else paragraph[into] = down ? paragraph[into].slice(0, -LOOKED_AT) + loweredAfter(paragraph[into].slice(-LOOKED_AT), words) : paragraph[into] + words;
  };
  const newRun = () => { up = down = struck = hidden = false; font = null; };
  // what was chosen in a form: of a list, once its field ends with no words of its own, as another program may write the entry there too
  const choose = () => { said(choice); letters += choice.length; choice = ''; };
  const endParagraph = () => {
    if (choice) choose();
    letGo();
    const paragraph = paragraphs.pop(), table = tables.at(-1);
    sums.length = 0;
    if (!paragraph) return;
    const mark = paragraph.listed ? numberOf(paragraph.num, paragraph.level) ?? '- ' : '';   // counted, though it says nothing
    const words = withSigns(fractions(paragraph.words)).trimEnd(), line = `${words.trim() ? mark : ''}${words}`;
    if (table) table.cell.push(paragraph.listed ? line : dashed(line.trim()));
    else lines.push(line);
  };
  const endCell = () => {
    const table = tables.at(-1);
    table.cells.push(table.cell.flatMap((line) => line.split('\n')).map((line) => line.trim()).filter(Boolean));
    table.at.push(table.from);
    table.cell = [];
  };
  const endRow = () => {
    const table = tables.at(-1), { cells, at } = table, words = cells.filter((cell) => cell.length), read = rowOf(cells, at);
    Object.assign(table, { cells: [], at: [], next: 0 });
    // a letter may be laid out in a table, whole in a cell of it with who to ring in the next: a line to each of its lines, and not one for all of it (24 Dec 2026)
    if (!words.length) return;
    table.read.push(read ? { cells: read, at } : { cells: [], at: [], lines: words.flatMap((cell, i) => (i ? ['', ...cell] : cell)).map(undashed) });
  };
  const endTable = () => {
    const { read } = tables.pop(), into = tables.at(-1)?.cell ?? lines;   // a table may be in a table's cell
    for (const [i, row] of tableLines(read).entries()) for (const line of read[i].lines ?? [row]) into.push(line);
  };
  for (const { closing, name, alone, cdata, text, start, end } of piecesOf(xml, { until })) {
    if (letters > most) break;
    const words = text ?? cdata;
    if (words !== undefined) {
      if (inWords && !passed) {
        const plain = text === undefined ? words : unescaped(words);
        if (choice && plain.trim()) choice = '';
        said(font && plain.length <= SIGNS_MOST && !WORD.test(plain) ? plain.replace(/[\x20-\x7e\uf020-\uf0ff]/g, (one) => signOf(font, one.charCodeAt(0))) : plain);
        letters += plain.length;
      }
      continue;
    }
    if (PASSED_OVER.has(name)) {
      if (!alone) passed += closing ? -1 : 1;
      continue;
    }
    if (passed) continue;
    if (closing) {
      if (name === 't') inWords = Math.max(0, inWords - 1);
      else if (name === 'r') { inRun = Math.max(0, inRun - 1); newRun(); }
      else if (form && name === form.name) {
        // a box or a list of an older form (FORMCHECKBOX, FORMDROPDOWN), whose choice is nowhere in its words: ticked and not ticked were both read as so (25 Dec 2026)
        const set = form.checked ?? form.default;
        choice = name === 'ddList' ? unescaped(form.entries[Number(valueOf(form.result ?? form.default ?? '', 'val') ?? 0)] ?? '') : set && isOn(set) ? '\u2611' : '\u2610';
        if (name === 'checkBox') choose();
        form = null;
      }
      else if (sums.length && (name === sums.at(-1).name || (name === 'e' && sums.at(-1).name === 'root'))) {
        const { name: what, words: part } = sums.pop();
        put(SUMS[what](part));
        rooted = what === 'deg';
      } else if (name === 'p') endParagraph();
      else if (name === 'tc' && tables.length) endCell();
      else if (name === 'tr' && tables.length) endRow();
      else if (name === 'tbl' && tables.length) endTable();
      continue;
    }
    if (name === 'p' && alone) { if (tables.length || !paragraphs.length) (tables.at(-1)?.cell ?? lines).push(''); }   // an empty paragraph, which keeps a gap
    else if (name === 'p' && !alone) paragraphs.push({ words: '', struck: '', raised: '', into: 'words', listed: false, num: null, level: 0 });
    else if (name === 'numPr' && paragraphs.length) paragraphs.at(-1).listed = true;
    else if (name === 'ilvl' && paragraphs.length) paragraphs.at(-1).level = Number(valueOf(xml.slice(start, end), 'val')) || 0;
    else if (name === 'numId' && paragraphs.length) paragraphs.at(-1).num = valueOf(xml.slice(start, end), 'val');
    else if (name === 'tbl' && !alone) tables.push({ read: [], cells: [], at: [], cell: [], from: 0, next: 0 });   // read: its rows so far; at: the column each cell of this one begins in
    else if (name === 'tc' && !alone && tables.length) tables.at(-1).from = tables.at(-1).next++;
    else if ((name === 'gridSpan' || name === 'gridBefore') && tables.length) tables.at(-1).next += spanOf(valueOf(xml.slice(start, end), 'val')) - (name === 'gridSpan' ? 1 : 0);
    else if (name === 'r' && !alone) { inRun++; newRun(); }
    else if (name === 't' && !alone) inWords++;
    else if (inRun && (name === 'tab' || name === 'ptab')) said('\t');
    else if (inRun && (name === 'br' || name === 'cr')) said('\n');
    else if (inRun && name === 'noBreakHyphen') said('-');
    else if (inRun && name === 'vertAlign') { const set = valueOf(xml.slice(start, end), 'val'); up = set === 'superscript'; down = set === 'subscript'; }
    else if (inRun && (name === 'strike' || name === 'dstrike')) struck ||= isOn(xml.slice(start, end));
    else if (inRun && name === 'vanish') hidden ||= isOn(xml.slice(start, end));   // hidden text, which nobody who opens it or prints it sees
    else if (inRun && name === 'rFonts') { font = (valueOf(xml.slice(start, end), 'ascii') ?? '').toLowerCase(); if (!SIGNS.has(font)) font = null; }
    else if (inRun && name === 'sym') { const tag = xml.slice(start, end); said(signOf((valueOf(tag, 'font') ?? '').toLowerCase(), parseInt(valueOf(tag, 'char'), 16))); letters++; }
    else if (inRun && (name === 'checkBox' || name === 'ddList') && !alone) form = { name, entries: [] };
    else if (choice && name === 'fldChar' && valueOf(xml.slice(start, end), 'fldCharType') === 'end') choose();
    else if (form && name === 'listEntry') form.entries.push(valueOf(xml.slice(start, end), 'val') ?? '');
    else if (form && (name === 'checked' || name === 'result' || name === 'default')) form[name] = xml.slice(start, end);   // default is said of a box to write in too, whose words are read
    else if (inRun && name === 'extent') { const tag = xml.slice(start, end); size = Number(valueOf(tag, 'cx')) * Number(valueOf(tag, 'cy')); }
    else if (inRun && (name === 'shape' || name === 'rect')) { const tag = xml.slice(start, end); size = /watermark/i.test(tag) ? 0 : sideOf(tag, 'width') * sideOf(tag, 'height'); }   // an older picture, or a table put in from Excel
    else if (inRun && (name === 'pic' || name === 'chart' || name === 'relIds') && size >= PICTURED_LEAST) { size = 0; if (tables.length || paragraphs.length) { letGo(); put(PICTURE_HERE); } }
    else if (inRun && name === 'imagedata' && size >= PICTURED_LEAST && paragraphs.length) {   // an older one has a line of its own: it stood against "Dear Ada"
      size = 0;
      letGo();
      const { words: before } = paragraphs.at(-1);
      put(`${!before || before.endsWith('\n') ? '' : '\n'}${PICTURE_HERE}\n`);
    }
    else if (name === 'oMath' && !alone) letGo();
    else if (name === 'f' && paragraphs.length && /\d$/.test(sums.length ? sums.at(-1).words : paragraphs.at(-1).words)) put(' ');   // two and a half is 2 1/2, and no 21/2
    else if (name === 'deg' && alone) { put('\u221a'); rooted = true; }
    else if (name === 'e' && rooted && !alone) { sums.push({ name: 'root', words: '' }); rooted = false; }
    else if (!alone && paragraphs.length && Object.hasOwn(SUMS, name) && name !== 'root') sums.push({ name, words: '' });
  }
  // what was being read as there was enough of it, or as the file ended
  while (paragraphs.length) endParagraph();
  while (tables.length) {
    if (performance.now() > until) throw new DocxError('big');
    if (tables.at(-1).cell.length) endCell();
    endRow();
    endTable();
  }
  return lines.join('\n');
}

const LETTER = (n) => String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.ceil(n / 26));
const ROMAN = (n) => [[100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].reduce((so, [worth, sign]) => { while (n >= worth) { so += sign; n -= worth; } return so; }, '');
const WAYS = { decimal: String, lowerLetter: LETTER, upperLetter: (n) => LETTER(n).toUpperCase(), lowerRoman: ROMAN, upperRoman: (n) => ROMAN(n).toUpperCase() };
/** The levels a list may have, as Word has nine, and the most letters of a mark: a small file that said it had thirty million held the service for half a minute (25 Dec 2026). */
const LEVELS = 9, MARK_MOST = 40;
const levelOf = (said) => (/^[0-8]$/.test(said ?? '') ? Number(said) : null);
/**
 * What a list's items are numbered by, from word/numbering.xml: numberOf(num, level) counts one more and gives its mark ("2. ", "(b) "), or null for a bullet, and for
 * any whose number is not known for certain: a clause under a heading numbered some other way read "1.3" where Word shows "2.1", which is worse than a dash.
 */
function numbersIn(xml, until) {
  const lists = new Map(), nums = new Map(), counts = new Map();
  let list = null, level = null, num = null;
  for (const { closing, name, start, end } of piecesOf(xml, { until })) {
    if (start === undefined) continue;
    const tag = xml.slice(start, end), val = valueOf(tag, 'val');
    if (closing) { if (name === 'abstractNum') list = null; else if (name === 'num') num = null; else if (name === 'lvl') level = null; continue; }
    if (name === 'abstractNum') lists.set(valueOf(tag, 'abstractNumId'), list = []);
    else if (name === 'num') nums.set(valueOf(tag, 'numId'), num = { list: null, starts: [], at: null, odd: false });
    else if (num && name === 'abstractNumId') num.list = val;
    else if (num && name === 'lvlOverride') num.at = levelOf(valueOf(tag, 'ilvl'));
    else if (num && name === 'startOverride') { if (num.at !== null) num.starts[num.at] = Number(val) || 0; }
    else if (num && name === 'lvl') num.odd = true;   // its own way of numbering a level
    else if (list && name === 'lvl') { const n = levelOf(valueOf(tag, 'ilvl')); level = { start: 1, way: null, text: '', stays: false, plain: false }; if (n !== null) list[n] = level; }
    else if (list && level && name === 'start') level.start = Number(val) || 0;
    else if (list && level && name === 'numFmt') level.way = Object.hasOwn(WAYS, val) ? WAYS[val] : null;
    else if (list && level && name === 'lvlText') level.text = unescaped((val ?? '').slice(0, MARK_MOST));
    else if (list && level && name === 'lvlRestart') level.stays = val === '0';
    else if (list && level && name === 'pStyle') level.styled = true;   // paragraphs of that style have its number with no mark of their own, so those with one cannot be counted
    else if (list && level && name === 'isLgl') level.plain = val !== '0';
  }
  return (id, at) => {
    const one = nums.get(id), levels = lists.get(one?.list);
    if (!levels?.[at] || one.odd) return null;
    if (!counts.has(one.list)) counts.set(one.list, []);
    const so = counts.get(one.list);
    one.starts.splice(0).forEach((from, i) => { so[i] = from - 1; });   // a list begun afresh, once
    so[at] = (so[at] ?? levels[at].start - 1) + 1;
    for (let i = at + 1; i < LEVELS; i++) if (!levels[i]?.stays) so[i] = undefined;
    if (!levels[at].way || levels.slice(0, at + 1).some((one) => one?.styled) || [...levels[at].text.matchAll(/%([1-9])/g)].some(([, n]) => !(so[n - 1] > 0 && so[n - 1] < 1000))) return null;
    const mark = levels[at].text.replace(/%([1-9])/g, (_, n) => (levels[at].plain ? String : levels[n - 1]?.way ?? String)(so[n - 1])).trim();
    return /[\p{L}\p{N}]/u.test(mark) ? `${mark} ` : null;
  };
}

/** The whole text of each tag called `name` (whatever its prefix) in some XML: a Relationship in _rels/.rels, an Override in [Content_Types].xml. */
const tagsCalled = (xml, name, until) => [...piecesOf(xml, { until })].filter((piece) => piece.name === name && !piece.closing).map((piece) => xml.slice(piece.start, piece.end));

/** True for the content type of a Word document's main part: a document, a template, with macros or without. */
const WORDY = /wordprocessingml\.(document|template)\.main\+xml|ms-word\.(document|template)\.macroEnabled\.main\+xml/i;

/**
 * The words of a Word document (.docx), from its own bytes: null if the bytes are not a Word
 * document at all (not a zip, or the zip of a spreadsheet or of slides), or else its words,
 * which may be none (a document of pictures alone), with what stands at the top and foot of its pages and its notes round them, or is all there is. Throws a DocxError for a Word document
 * that cannot be read: locked, broken, or unpacking to too much, or to more than can be read
 * in READ_MS. `most` is passed on to wordsOfXml.
 */
export function wordsOfDocx(bytes, { most = Infinity } = {}) {
  if (!isZip(bytes)) return null;
  let until = performance.now() + READ_MS, entries;
  try {
    entries = entriesOf(bytes);
  } catch (err) {
    if (err instanceof DocxError) return null;   // not a zip that reads: whatever it is, it is not a Word document
    throw err;
  }
  const rels = entries.get('_rels/.rels'), types = entries.get('[Content_Types].xml');
  if (!rels || !types) return null;
  // the relationship that names the main part: Transitional and Strict name it alike at the end
  const main = tagsCalled(textOf(unpacked(bytes, rels, LIST_MAX)), 'Relationship', until)
    .find((relation) => /\bType\s*=\s*["'][^"']*\/officeDocument["']/.test(relation));
  const target = /\bTarget\s*=\s*["']([^"']+)["']/.exec(main ?? '')?.[1];
  if (!target) return null;
  const part = target.replace(/^\/+/, '');
  const override = tagsCalled(textOf(unpacked(bytes, types, LIST_MAX)), 'Override', until)
    .find((one) => new RegExp(`\\bPartName\\s*=\\s*["']/?${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i').test(one));
  if (!override || !WORDY.test(override)) return null;   // a spreadsheet, slides, or something else in a zip
  const entry = entries.get(part);
  if (!entry) throw broken();
  let numberOf;
  const lists = entries.get(`${part.slice(0, part.lastIndexOf('/') + 1)}numbering.xml`);
  const began = performance.now();
  try {
    if (lists) numberOf = numbersIn(textOf(unpacked(bytes, lists, LIST_MAX)), began + LISTS_MS);
  } catch (err) {
    if (!(err instanceof DocxError)) throw err;   // one that cannot be read, or is too long about it, leaves dashes
  }
  until += Math.min(performance.now() - began, LISTS_MS);   // which take nothing from the letter's own time
  const xml = textOf(unpacked(bytes, entry)), words = wordsOfXml(xml, { most, until, numberOf });
  // a letter's own heading may say who it is from, and that it is the last notice; one that cannot be read is no reason to turn the letter away
  const folder = part.slice(0, part.lastIndexOf('/') + 1);
  let parts = 0, looked = 0;   // how many are looked at beside the letter so far, and their letters
  const linesIn = (kind, letters, between) => {
    const said = new Set();
    for (const [name, one] of entries) {
      if (!name.startsWith(folder) || !kind.test(name.slice(folder.length))) continue;
      if (++parts > BESIDE_PARTS || looked > UNPACKED_MAX) break;
      try {
        looked += LIST_MAX;   // as much as it may be, until it is read
        const inside = textOf(unpacked(bytes, one, LIST_MAX));
        looked += inside.length - LIST_MAX;
        const lines = wordsOfXml(inside, { most: letters, until }).split('\n').map((line) => line.trim()).filter((line) => /[\p{L}\p{N}]/u.test(line));
        if (lines.length) said.add(lines.join(between));
      } catch (err) {
        if (!(err instanceof DocxError)) throw err;
      }
    }
    return [...said];
  };
  if (!/[\p{L}\p{N}]/u.test(words)) {
    // an appointment typed at the top of an empty page is the letter itself, and was told that it had no words (24 Dec 2026). Where the page has a
    // picture, that is the letter, and what stands over it only its paper
    if (tagsCalled(xml, 'drawing', until).length || tagsCalled(xml, 'pict', until).length || tagsCalled(xml, 'object', until).length) return words;
    const all = [...linesIn(/^header\d*\.xml$/, most, '\n'), ...linesIn(/^footer\d*\.xml$/, most, '\n')].join('\n');
    return (all.match(/[\p{L}\p{N}]+/gu) ?? []).length >= LETTER_LEAST ? all : words;
  }
  const beside = (kind, called) => {
    const all = linesIn(kind, BESIDE_MOST, ' | ').join(' | ');
    return all ? [`(${called}: ${firstPart(all, BESIDE_MOST)}${all.length > BESIDE_MOST ? ' ...' : ''})`] : [];
  };
  return [...beside(/^header\d*\.xml$/, 'At the top of its pages'), words, ...beside(/^footer\d*\.xml$/, 'At the foot of its pages'), ...beside(/^(?:footnotes|endnotes)\.xml$/, 'Its notes')].join('\n');
}
