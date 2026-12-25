// A PDF's words, read on the service (service/pdf.mjs): laid out as they stand, or not read at all where some would be missed.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createCanvas, PDFDocument } from '@napi-rs/canvas';
import { readFileSync } from 'node:fs';
import { LOCKED, pageLines, PdfError, readPdf } from '../service/pdf.mjs';

const LETTER = ['Tea club: what is changing in the new year', 'Meetings are on the first Tuesday of the month at 4pm.', 'Please bring your own mug, and tell Pat if you take sugar.', 'Subs are three pounds, and cake is free.'];

/** A PDF with a page for each of `pages`, each drawn by a function given its canvas. */
function pdfOf(...pages) {
  const doc = new PDFDocument();
  for (const draw of pages) {
    const g = doc.beginPage(595, 842);
    g.fillStyle = '#111';
    g.font = '14px sans-serif';
    draw(g);
    doc.endPage();
  }
  return Buffer.from(doc.close());
}
const letter = (g) => LETTER.forEach((line, i) => g.fillText(line, 40, 60 + i * 24));
const picture = (wide, high) => (g) => {
  const c = createCanvas(80, 80), p = c.getContext('2d');
  for (let i = 0; i < 80; i += 8) { p.fillStyle = i % 16 ? '#d63a3a' : '#ffcc4d'; p.fillRect(i, 0, 8, 80); }
  g.drawImage(c, 40, 300, wide, high);
};
const why = (bytes, says, opts) => assert.rejects(readPdf(bytes, opts), (err) => err instanceof PdfError && says.test(err.why));

/** One piece of text as the thread gives it. */
const piece = (text, x, y, more = {}) => ({ text, x, y, wide: text.length * 6, high: 12, level: true, ...more });

describe('a PDF read on the service', () => {
  it('gives its words, a line for each line of the page', async () => {
    const text = await readPdf(pdfOf(letter));
    for (const line of LETTER) assert.ok(text.split('\n').includes(line), line);
  });

  it('says which page is which where there are more than one', async () => {
    const text = await readPdf(pdfOf(letter, letter));
    assert.match(text, /^\(Page 1 of 2\)\nTea club/);
    assert.match(text, /\n\n\(Page 2 of 2\)\nTea club/);
  });

  it('reads a letter with a small logo on it', async () => {
    assert.match(await readPdf(pdfOf((g) => { letter(g); picture(90, 60)(g); })), /Subs are three pounds/);
  });

  it('is not read where a page of it is a scan or a picture, as words would be missed', async () => {
    await why(pdfOf(letter, picture(500, 480)), /a page of it is a picture/);
    await why(pdfOf((g) => { letter(g); picture(400, 300)(g); }), /a page of it is a picture/);
  });

  it('is not read where it has hardly a word, is broken, or is not a PDF at all', async () => {
    await why(pdfOf((g) => g.fillText('Hello', 40, 60)), /too few words/);
    await why(Buffer.from('%PDF-1.7\nnothing of one'), /broken/);
    await why(pdfOf(letter).subarray(0, 900), /broken/);
  });

  it('says a PDF locked with a password is locked, so that nobody is told to try again', async () => {
    await assert.rejects(readPdf(readFileSync(new URL('./fixtures/locked.pdf', import.meta.url))), (err) => err instanceof PdfError && err.why === LOCKED);
  });

  it('stops when it has taken too long, or is told to', async () => {
    await why(pdfOf(letter), /not read in 0\.001 s/, { timeout: 1 });
    const stop = new AbortController(), reading = readPdf(pdfOf(letter), { signal: stop.signal });
    stop.abort(new Error('no longer wanted'));
    await assert.rejects(reading, /no longer wanted/);
  });

  it('says nothing of what it read when it gives one up', async () => {
    await assert.rejects(readPdf(pdfOf((g) => g.fillText('Dear Sam', 40, 60))), (err) => !/Sam/.test(err.message));
  });
});

describe('how a page is laid out', () => {
  it('keeps an amount on the line of what it is for, whatever order the PDF has them in', () => {
    const items = [piece('Gas', 40, 100), piece('Power', 40, 120), piece('£12.00', 400, 100), piece('£30.50', 400, 120.5)];
    assert.match(pageLines({ items, width: 595 }), /^Gas {5,}£12\.00\nPower {5,}£30\.50$/);
  });

  it('has what stands beside the letter beside it, on a line with nothing else too', () => {
    // a panel's own line was put at the page's edge, in the middle of the letter's sentence (24 Dec 2026)
    const at = (text, x, y) => ({ text, x, y, wide: text.length * 5, high: 10, level: true });
    const lines = pageLines({ items: [at('You do not have to pay the', 40, 100), at('Phone 01273 000000', 400, 107), at('late fee of £45.', 40, 114)], width: 595 }).split('\n');
    assert.deepEqual([lines[0], lines[1].trim(), lines[2]], ['You do not have to pay the', 'Phone 01273 000000', 'late fee of £45.']);
    assert.match(lines[1], /^ {65}Phone/);
  });

  it('keeps words written in pieces together, and a small raised "th" with its number', () => {
    const items = [piece('the 4', 40, 100), piece('th', 70, 97, { wide: 8, high: 8 }), piece('of May', 81, 100)];
    assert.equal(pageLines({ items, width: 595 }), 'the 4th of May');
  });

  // ten to the sixth came as "6" on a line of its own over "10 people", and two and a half as 21/2 (24 Dec 2026)
  it('reads a raised number, a fraction and raised pence as they stand', async () => {
    const line = (g, y, ...parts) => {
      let x = 40;
      for (const [text, how] of parts) {
        g.font = how ? '8px sans-serif' : '14px sans-serif';
        g.fillText(text, x, y + (how === 'up' ? -5 : how === 'down' ? 2 : 0));
        x += g.measureText(text).width;
      }
    };
    const text = await readPdf(pdfOf((g) => {
      letter(g);
      line(g, 400, ['There are 10'], ['6', 'up'], [' people in room 106.']);
      line(g, 420, ['Take 2'], ['1', 'up'], ['/'], ['2', 'down'], [' tablets, then '], ['1', 'up'], ['/'], ['2', 'down'], [' a tablet.']);
      line(g, 440, ['Only \u00a314'], ['50', 'up'], [' for the 4'], ['th', 'up'], [' of May, H'], ['2', 'down'], ['O']);
      line(g, 480, ['At '], ['1', 'up'], ['/2 price']);
      line(g, 460, ['A note'], ['3', 'up'], [' and 5 m'], ['2', 'up']);
    }));
    for (const says of ['There are 10\u2076 people in room 106.', 'Take 2 1/2 tablets, then 1/2 a tablet.', 'Only \u00a314.50 for the 4th of May, H2O', 'A note\u00b3 and 5 m\u00b2', 'At 1/2 price']) assert.ok(text.split('\n').includes(says), `${says}\n${text}`);
    const many = Array.from({ length: 40_000 }, (_, i) => piece('6', 40, i % 7, { high: i % 2 ? 8 : 12, wide: 0 })), from = process.cpuUsage();
    pageLines({ items: many, width: 595 });
    const { user, system } = process.cpuUsage(from);
    assert.ok(user + system < 3_000_000, `a page made to be slow is not: ${(user + system) / 1000} ms`);
  });

  it('reads a line of thousands of pieces whole, with what is raised in it and what stands across the page from it', () => {
    const items = Array.from({ length: 3000 }, (_, i) => piece(`w${i}`, i * 30, 100, { wide: 20 }));
    items.push(piece('10', 90_000, 100, { wide: 12 }), piece('6', 90_012, 96, { wide: 5, high: 7 }), piece('people', 90_060, 100));
    const said = pageLines({ items, width: 595 }), words = Array.from({ length: 3000 }, (_, i) => `w${i}`);
    assert.ok(said.length > 10_000);
    assert.deepEqual(said.split(/ +/), [...words, '10\u2076', 'people']);
  });

  it('puts words up the side of a page last, and a blank line where there is a gap', () => {
    const items = [piece('Side', 10, 300, { level: false }), piece('One', 40, 100), piece('Two', 40, 160)];
    assert.equal(pageLines({ items, width: 595 }), 'One\n\nTwo\n\nSide');
  });
});
