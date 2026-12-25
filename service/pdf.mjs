// A PDF's words, read on the service, for a writer that cannot be given a PDF: the only host another writer may
// use (HOSTS in openrouter.mjs) takes pictures and words but no PDF, and OpenRouter would read one with services
// of its own, which may keep it (tried 18 Dec 2026). So the words are read here, as a Word document's are (docx.mjs),
// and laid out as they stand on the page, so that an amount stays on the line of what it is for.
//
// Only a PDF whose words are all here to read is read so. One with a page that is a scan or a picture, a form
// somebody has filled in, or words that come out as nonsense throws a PdfError, and Claude, which is shown
// the pages themselves, writes the reel (eitherWriter in writer.mjs). Better that than a reel missing half a letter.
//
// A PDF is a stranger's file: it is read in a thread of its own (pdf-worker.mjs), with a limit on its time and its
// memory, and nothing it names is fetched or run. Nothing of it is kept, and the log says only why one was not read.
import { Worker } from 'node:worker_threads';
import { fractions, LOOKED_AT, loweredAfter, raisedAfter } from '../site/js/pagewords.js';
import { opened } from './opened.mjs';

/** The longest reading one may take, in ms: the visitor is waiting for a first scene (FIRST_SCENE_MS in writer.mjs). */
export const PDF_MS = 5_000;

/** The most memory its thread may use for what it keeps, in MB. */
const MEMORY_MB = 256;

/** How much of a page its pictures may cover: a letter's logo is a fiftieth of one, and words in anything bigger would be missed. */
export const PICTURED_MOST = 0.1;

/** The fewest words a PDF that is read here has, and the fewest on a page with a picture or drawing on it, whose words may be shapes. */
const WORDS_LEAST = 20;
const PAGE_WORDS_LEAST = 5;

/** The widest a line is laid out, in letters. */
const ACROSS = 160;

/** Why a PDF locked with a password was not read (pdf-worker.mjs): nobody can read it, Claude included (writer.mjs). */
export const LOCKED = 'it is locked with a password';

/** A PDF that was not read here: `why` is a few words for the log, and never says anything the PDF does. */
export class PdfError extends Error {
  constructor(why) {
    super(`the PDF could not be read here: ${why}`);
    this.name = 'PdfError';
    this.why = why;
  }
}

/** How far across a page a line begins that is not its letter's own, but of what stands beside it. */
const BESIDE = 0.4;
/** The most pieces beginning or ending at one place across a page that are looked at for a small one's neighbour. */
const BESIDE_MOST = 300;
/**
 * The bigger piece each small one among `items` stands against, just after it or just before, where there is one: a raised 6 against its 10, and
 * the two figures of a fraction against its stroke. A Map of the small piece to the other.
 */
function besides(items) {
  const ends = new Map(), starts = new Map(), file = (places, x, item) => { const at = Math.round(x / 4), there = places.get(at); if (there) there.push(item); else places.set(at, [item]); };
  for (const item of items) { file(ends, item.x + item.wide, item); file(starts, item.x, item); }
  const near = (places, x, small, edge) => {
    for (const at of [0, -1, 1]) {
      const found = places.get(Math.round(x / 4) + at)?.slice(0, BESIDE_MOST).find((big) => big.high > small.high * 1.2 && Math.abs(edge(big) - x) < big.high * 0.25 && small.y > big.y - big.high * 0.8 && small.y < big.y + big.high * 0.4);
      if (found) return found;
    }
    return null;
  };
  const beside = new Map();
  for (const small of items) {
    const big = near(ends, small.x, small, (one) => one.x + one.wide) ?? near(starts, small.x + small.wide, small, (one) => one.x);
    if (big) beside.set(small, big);
  }
  return beside;
}

/**
 * A page's words as they stand on it: each line across the page is a line, its pieces from left to right, and a wide
 * space between two is a wide space still, so a table keeps its rows and its columns. Words that are not level (up the
 * side of the page, or across it) come last, a line each.
 */
export function pageLines({ items, width }) {
  const upright = items.filter((item) => item.level), beside = besides(upright), footOf = (item) => (beside.get(item) ?? item).y;
  const level = upright.sort((a, b) => footOf(a) - footOf(b)), rows = [];
  for (const item of level) {
    const row = rows.at(-1), y = footOf(item), high = (beside.get(item) ?? item).high;
    // the same line: their feet within a third of a letter of each other, so a small "th" or "p" stays with its number
    if (row && Math.abs(y - row.y) <= Math.min(high, row.high) * 0.4) row.items.push(item);
    else rows.push({ y, high, items: [item] });
  }
  const lines = [];
  let last = null;
  for (const row of rows) {
    row.items.sort((a, b) => a.x - b.x);
    const across = (item) => Math.min(ACROSS, Math.round((item.x / width) * ACROSS * 0.6));
    // what stands beside the letter is not at its edge: a panel's own line stood in the middle of a sentence (24 Dec 2026)
    // its last letters by themselves (`line`), and what stands before them (`done`): a line is looked at by its end, however long it is
    let done = '', line = row.items[0].x > width * BESIDE ? ' '.repeat(across(row.items[0])) : '', end = null;
    for (const item of row.items) {
      const gap = end === null ? 0 : item.x - end;
      if (end !== null) {
        if (gap > row.high * 1.5) line = `${line}   `.padEnd(across(item) - done.length);
        else if (gap > row.high * 0.15 && !line.endsWith(' ')) line += ' ';
      }
      const big = beside.get(item), before = line.slice(-LOOKED_AT);
      if (!big) line += item.text;
      else if (item.y < big.y - big.high * 0.15) line += raisedAfter(before, item.text);
      else line = line.slice(0, -LOOKED_AT) + loweredAfter(before, item.text);
      end = item.x + item.wide;
      if (line.length > 4096) { done += line.slice(0, -LOOKED_AT); line = line.slice(-LOOKED_AT); }
    }
    line = done + line;
    if (last && row.y - last.y > Math.max(row.high, last.high) * 1.9) lines.push('');   // a gap down the page is a new paragraph
    lines.push(fractions(line.trimEnd()));
    last = row;
  }
  const turned = items.filter((item) => !item.level).map((item) => item.text.trim());
  return [...lines, ...(turned.length ? ['', ...turned] : [])].join('\n').trim();
}

const wordsIn = (text) => (text.match(/[\p{L}\p{N}]+/gu) ?? []).length;

/** True for words that did not come out as words: a font that does not say which letter is which gives signs nobody wrote. */
function nonsense(text) {
  const strange = (text.match(/[\uFFFD\p{Co}\p{Cn}]|[^\P{Cc}\n\t]/gu) ?? []).length, signs = (text.match(/\S/g) ?? []).length;
  return strange > Math.max(2, signs * 0.005) || (text.match(/[\p{L}\p{N}]/gu) ?? []).length < signs * 0.5;
}

/** The thread's answer for `bytes`, or a PdfError: it is stopped at `timeout` ms, or when `signal` says. */
function readInThread(bytes, { timeout, signal }) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./pdf-worker.mjs', import.meta.url), { workerData: Uint8Array.from(bytes), resourceLimits: { maxOldGenerationSizeMb: MEMORY_MB }, env: {}, stdout: true, stderr: true });
    const done = (settle, value) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', stopped);
      settle(value);
      void worker.terminate();
    };
    const stopped = () => done(reject, signal.reason ?? new PdfError('stopped'));
    const timer = setTimeout(() => done(reject, new PdfError(`not read in ${timeout / 1000} s`)), timeout);
    signal?.addEventListener('abort', stopped, { once: true });
    worker.once('message', (read) => (read.why ? done(reject, new PdfError(read.why)) : done(resolve, read)));
    worker.once('error', () => done(reject, new PdfError('it took too much memory, or broke what reads it')));
    worker.once('exit', () => done(reject, new PdfError('it broke what reads it')));
  });
}

/**
 * The words of a PDF (`bytes`), laid out as on its pages, each page after a line saying which it is where there is more than
 * one; or a PdfError where they cannot all be read here (above).
 */
export async function readPdf(bytes, { timeout = PDF_MS, signal = null } = {}) {
  const { pages, filled } = await opened(() => readInThread(bytes, { timeout, signal }), signal);   // its time runs from when it is opened, not while it waits
  if (filled) throw new PdfError('it is a form that has been filled in, or written on');
  const texts = pages.map((page) => pageLines(page));
  for (const [i, page] of pages.entries()) {
    if (page.pictured > PICTURED_MOST) throw new PdfError('a page of it is a picture');
    if ((page.pictured || page.shapes > 20) && wordsIn(texts[i]) < PAGE_WORDS_LEAST) throw new PdfError('a page of it has drawings and no words');
  }
  const all = texts.join('\n');
  if (wordsIn(all) < WORDS_LEAST) throw new PdfError('too few words');
  if (nonsense(all)) throw new PdfError('its words do not come out as words');
  const shown = texts.map((text, i) => [i + 1, text]).filter(([, text]) => text);
  return pages.length === 1 ? texts[0] : shown.map(([n, text]) => `(Page ${n} of ${pages.length})\n${text}`).join('\n\n');
}
