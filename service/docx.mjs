// A Word document's words, read on the service, so that one can be given as a PDF can: a .docx
// is a zip of XML files, and its words are in one of them. Node's own zlib unpacks it, and no
// more of it than UNPACKED_MAX, so a small file that would unpack to gigabytes is turned away
// before it is unpacked. Its words are then read paragraph by paragraph, as plain writing:
// pictures, styles and the rest are left out, so what Claude is given is what pasted writing
// would be (service/try.mjs).
import { inflateRawSync } from 'node:zlib';

/** The most a Word document's own part (word/document.xml) may unpack to, in bytes: far more than a reel's worth of words in any styling. */
export const UNPACKED_MAX = 20 * 1024 * 1024;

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

/** One file of the zip, unpacked: no more than UNPACKED_MAX of it, and only if it is stored or deflated, and not locked. */
function unpacked(bytes, entry) {
  if (entry.flags & 1) throw broken();   // locked with a password
  if (entry.size > UNPACKED_MAX) throw new DocxError('big');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), at = entry.header;
  if (at + 30 > bytes.length || view.getUint32(at, true) !== 0x04034b50) throw broken();
  const from = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
  if (from + entry.packed > bytes.length) throw broken();
  const packed = bytes.subarray(from, from + entry.packed);
  if (entry.method === 0) return packed;
  if (entry.method !== 8) throw broken();
  try {
    return inflateRawSync(packed, { maxOutputLength: UNPACKED_MAX });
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

/**
 * What is inside these is not the document's words as it now reads: what a newer program shows
 * instead of a text box (mc:Fallback, which holds the same words again), text taken out with
 * changes tracked (del, moveFrom), and how the document looked before a tracked change.
 */
const PASSED_OVER = new Set(['Fallback', 'del', 'moveFrom', 'pPrChange', 'rPrChange', 'sectPrChange', 'tblPrChange', 'trPrChange', 'tcPrChange', 'numberingChange']);

/**
 * A Word document's words from its main part's XML: a line for each paragraph, a list's items
 * each begun with a dash, and a table's rows a line each, with its cells between bars. A text
 * box's words are a line of their own. `most` stops reading once that many letters are read,
 * which is already too many for a reel.
 */
export function wordsOfXml(xml, { most = Infinity } = {}) {
  const lines = [], paragraphs = [], tables = [];
  let passed = 0, inWords = 0, inRun = 0, letters = 0;
  const said = (words) => {
    if (paragraphs.length) paragraphs.at(-1).words += words;
  };
  const tag = /<(\/?)(?:[\w.-]+:)?([\w.-]+)[^>]*?(\/?)>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|([^<]+)/g;
  for (const [, closing, name, alone, cdata, text] of xml.matchAll(tag)) {
    if (letters > most) break;
    const words = text ?? cdata;
    if (words !== undefined) {
      if (inWords && !passed) {
        const plain = text === undefined ? words : unescaped(words);
        said(plain);
        letters += plain.length;
      }
      continue;
    }
    if (!name) continue;   // a comment, or the XML declaration
    if (PASSED_OVER.has(name)) {
      if (!alone) passed += closing ? -1 : 1;
      continue;
    }
    if (passed) continue;
    if (closing) {
      if (name === 't') inWords = Math.max(0, inWords - 1);
      else if (name === 'r') inRun = Math.max(0, inRun - 1);
      else if (name === 'p') {
        const paragraph = paragraphs.pop();
        if (!paragraph) continue;
        const line = `${paragraph.listed && paragraph.words.trim() ? '- ' : ''}${paragraph.words.trimEnd()}`;
        if (tables.length) tables.at(-1).cell.push(line.trim());
        else lines.push(line);
      } else if (name === 'tc' && tables.length) {
        const table = tables.at(-1);
        table.cells.push(table.cell.filter(Boolean).join(' '));
        table.cell = [];
      } else if (name === 'tr' && tables.length) {
        const table = tables.at(-1), row = table.cells.join(' | ').trim();
        table.cells = [];
        if (!row.replace(/[\s|]/g, '')) continue;
        if (tables.length > 1) tables.at(-2).cell.push(row);   // a table in a table's cell
        else lines.push(row);
      } else if (name === 'tbl') tables.pop();
      continue;
    }
    if (name === 'p' && alone && !tables.length && !paragraphs.length) lines.push('');   // an empty paragraph, which keeps a gap
    else if (name === 'p' && !alone) paragraphs.push({ words: '', listed: false });
    else if (name === 'numPr' && paragraphs.length) paragraphs.at(-1).listed = true;
    else if (name === 'tbl' && !alone) tables.push({ cells: [], cell: [] });
    else if (name === 'r' && !alone) inRun++;
    else if (name === 't' && !alone) inWords++;
    else if (inRun && (name === 'tab' || name === 'ptab')) said('\t');
    else if (inRun && (name === 'br' || name === 'cr')) said('\n');
    else if (inRun && name === 'noBreakHyphen') said('-');
  }
  return lines.join('\n');
}

/** The relationship that names a package's main part, in its _rels/.rels: Transitional and Strict name it alike at the end. */
const MAIN = /<(?:[\w.-]+:)?Relationship\b[^>]*>/g;

/** True for the content type of a Word document's main part: a document, a template, with macros or without. */
const WORDY = /wordprocessingml\.(document|template)\.main\+xml|ms-word\.(document|template)\.macroEnabled\.main\+xml/i;

/**
 * The words of a Word document (.docx), from its own bytes: null if the bytes are not a Word
 * document at all (not a zip, or the zip of a spreadsheet or of slides), or else its words,
 * which may be none (a document of pictures alone). Throws a DocxError for a Word document
 * that cannot be read: locked, broken, or unpacking to too much. `most` is passed on to
 * wordsOfXml.
 */
export function wordsOfDocx(bytes, { most = Infinity } = {}) {
  if (!isZip(bytes)) return null;
  let entries;
  try {
    entries = entriesOf(bytes);
  } catch (err) {
    if (err instanceof DocxError) return null;   // not a zip that reads: whatever it is, it is not a Word document
    throw err;
  }
  const rels = entries.get('_rels/.rels'), types = entries.get('[Content_Types].xml');
  if (!rels || !types) return null;
  const main = [...textOf(unpacked(bytes, rels)).matchAll(MAIN)].map(([relation]) => relation)
    .find((relation) => /\bType\s*=\s*["'][^"']*\/officeDocument["']/.test(relation));
  const target = /\bTarget\s*=\s*["']([^"']+)["']/.exec(main ?? '')?.[1];
  if (!target) return null;
  const part = target.replace(/^\/+/, '');
  const override = [...textOf(unpacked(bytes, types)).matchAll(/<(?:[\w.-]+:)?Override\b[^>]*>/g)].map(([one]) => one)
    .find((one) => new RegExp(`\\bPartName\\s*=\\s*["']/?${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i').test(one));
  if (!override || !WORDY.test(override)) return null;   // a spreadsheet, slides, or something else in a zip
  const entry = entries.get(part);
  if (!entry) throw broken();
  return wordsOfXml(textOf(unpacked(bytes, entry)), { most });
}
