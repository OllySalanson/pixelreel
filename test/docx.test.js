import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { DocxError, isZip, LIST_MAX, READ_MS, UNPACKED_MAX, wordsOfDocx, wordsOfXml } from '../service/docx.mjs';
import { doc, docx, para, RELS, TYPES, zipOf } from './word.js';

// A letter saved by Word: python-docx's template (made in Word, with its styles, theme and
// thumbnail) with a document.xml written as Word writes one: runs split mid-sentence, a
// table, a numbered list, a tracked change, a tab, a line break and a text box.
const LETTER = readFileSync(new URL('./fixtures/letter.docx', import.meta.url));

describe('a Word document', () => {
  it('is read for its words, as a letter saved by Word has them', () => {
    assert.equal(wordsOfDocx(LETTER), [
      'Harbour Lettings\n12 Quay Street, Shoreham',
      'Dear Ms Patel,',
      'Notice of a rent increase',
      'We are writing to tell you that the rent for 4 Marine Court will go up from 1 March 2027. Under your tenancy you have the right to challenge the increase at the First-tier Tribunal & we explain how below.',
      'Your new rent:',   // a tracked change, as it now reads: "old" was taken out
      'Now | £950 a month',
      'From 1 March | £1,020 a month',
      'What you can do:',
      '- Pay the new rent from 1 March.',
      '- Agree a different rent with us in writing.',
      '- Apply to the tribunal before 1 March.',
      'Reference:\tHL/4MC/2027',
      'Questions? Call 01273 000000.',   // a text box, once: not again from what older programs are shown instead
      '',
      'Yours sincerely,',
      'Sam Okafor – Lettings Manager'
    ].join('\n'));
  });

  it('is told from a spreadsheet, slides, or any other zip, and from what is not a zip', () => {
    assert.equal(isZip(LETTER), true);
    assert.equal(wordsOfDocx(Buffer.from('%PDF-1.7')), null);
    assert.equal(wordsOfDocx(Buffer.from([0x50, 0x4b, 0x03, 0x04, 20, 0, 0, 0])), null, 'the start of a zip and nothing more');
    const sheet = zipOf({ '[Content_Types].xml': TYPES('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml', '/xl/workbook.xml'), '_rels/.rels': RELS.replace('word/document.xml', 'xl/workbook.xml'), 'xl/workbook.xml': '<workbook/>' });
    assert.equal(wordsOfDocx(sheet), null);
    const slides = zipOf({ '[Content_Types].xml': TYPES('application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml', '/ppt/presentation.xml'), '_rels/.rels': RELS.replace('word/document.xml', 'ppt/presentation.xml'), 'ppt/presentation.xml': '<p/>' });
    assert.equal(wordsOfDocx(slides), null);
    assert.equal(wordsOfDocx(zipOf({ 'notes.txt': 'hello' })), null, 'a zip of anything else');
    // a Word document with macros, or a template, is still a Word document
    for (const type of ['application/vnd.ms-word.document.macroEnabled.main+xml', 'application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml']) {
      assert.equal(wordsOfDocx(zipOf({ '[Content_Types].xml': TYPES(type), '_rels/.rels': RELS, 'word/document.xml': doc(para('Hello')) })), 'Hello', type);
    }
    // its main part is found by what the package says it is, whatever it is called
    const named = zipOf({ '[Content_Types].xml': TYPES(undefined, '/word/document2.xml'), '_rels/.rels': RELS.replace('word/document.xml', '/word/document2.xml'), 'word/document2.xml': doc(para('Hello')) });
    assert.equal(wordsOfDocx(named), 'Hello');
  });

  it('is read however its zip was written: stored, or with its sizes given after each file', () => {
    assert.equal(wordsOfDocx(docx(para('Stored'), {}, { stored: true })), 'Stored');
    assert.equal(wordsOfDocx(docx(para('As it goes'), {}, { later: true })), 'As it goes');
  });

  it('turns away one that is locked, broken, or that would unpack to too much', () => {
    assert.throws(() => wordsOfDocx(docx(para('Secret'), {}, { flags: 1 })), (err) => err instanceof DocxError && err.why === 'broken');
    const whole = docx(para('Hello'));
    const cut = Buffer.from(whole);
    cut.fill(0, 40, 60);   // some of its packed words lost
    assert.throws(() => wordsOfDocx(cut), (err) => err instanceof DocxError && err.why === 'broken');
    // the package says its main part is there, and it is not
    assert.throws(() => wordsOfDocx(zipOf({ '[Content_Types].xml': TYPES(), '_rels/.rels': RELS })), (err) => err instanceof DocxError && err.why === 'broken');
    // a few kilobytes that unpack to more than UNPACKED_MAX: what it says it unpacks to, and what it does
    const bomb = docx(`${para('x'.repeat(UNPACKED_MAX))}`);
    assert.ok(bomb.length < 100_000, `a small file (${bomb.length} bytes)`);
    assert.throws(() => wordsOfDocx(bomb), (err) => err instanceof DocxError && err.why === 'big');
    const lying = Buffer.from(bomb), directory = lying.lastIndexOf(Buffer.from('word/document.xml')) - 46;
    lying.writeUInt32LE(1000, directory + 24);   // says it unpacks to a thousand bytes
    assert.throws(() => wordsOfDocx(lying), (err) => err instanceof DocxError && err.why === 'big', 'unpacking stops at the most, whatever it says');
  });

  it('has its words read in order, a line for each paragraph, without what is not the words', () => {
    const read = (body) => wordsOfXml(doc(body));
    // a paragraph's words come in runs, which may split a word
    assert.equal(read('<w:p><w:r><w:t>Coun</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>cil</w:t></w:r><w:r><w:t xml:space="preserve"> tax</w:t></w:r></w:p>'), 'Council tax');
    // escapes, and the characters Word writes as elements
    assert.equal(read('<w:p><w:r><w:t>Fish &amp; chips &lt;3 &#163;5 &#x20AC;6 &quot;hot&quot;</w:t></w:r></w:p>'), 'Fish & chips <3 £5 €6 "hot"');
    assert.equal(read('<w:p><w:r><w:t>Name:</w:t><w:tab/><w:t>Sam</w:t><w:br/><w:t>e</w:t><w:noBreakHyphen/><w:t>mail</w:t><w:softHyphen/></w:r></w:p>'), 'Name:\tSam\ne-mail');
    // a paragraph's tab stops are how it is laid out, not a tab in its words
    assert.equal(read('<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr><w:r><w:t>Laid out</w:t></w:r></w:p>'), 'Laid out');
    // tracked changes as the document now reads; a field's code is not its words
    assert.equal(read('<w:p><w:r><w:t>Pay </w:t></w:r><w:del><w:r><w:delText>£5 </w:delText></w:r></w:del><w:ins><w:r><w:t>£6 </w:t></w:r></w:ins><w:moveFrom><w:r><w:t>soon</w:t></w:r></w:moveFrom><w:r><w:t>by </w:t></w:r><w:r><w:instrText> DATE \\@ "d MMMM" </w:instrText></w:r><w:r><w:t>Friday</w:t></w:r></w:p>'), 'Pay £6 by Friday');
    // how a list item looked before a tracked change is not a list
    assert.equal(read('<w:p><w:pPr><w:pPrChange><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr></w:pPrChange></w:pPr><w:r><w:t>Plain now</w:t></w:r></w:p>'), 'Plain now');
    // a table in a table's cell
    assert.equal(read(`<w:tbl><w:tr><w:tc>${para('Due')}</w:tc><w:tc><w:tbl><w:tr><w:tc>${para('£5')}</w:tc><w:tc>${para('Friday')}</w:tc></w:tr></w:tbl></w:tc></w:tr></w:tbl>${para('After')}`), 'Due | £5 | Friday\nAfter');
    // an empty row is left out; empty paragraphs keep the gaps between parts
    assert.equal(read(`<w:tbl><w:tr><w:tc><w:p/></w:tc><w:tc><w:p></w:p></w:tc></w:tr></w:tbl>${para('A')}<w:p/>${para('B')}`), 'A\n\nB');
    // comments, and a prefix other than w:
    assert.equal(wordsOfXml('<?xml version="1.0"?><!-- a note --><x:document xmlns:x="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><x:body><x:p><x:r><x:t>Other prefix</x:t></x:r></x:p></x:body></x:document>'), 'Other prefix');
    // reading stops once there are more letters than wanted
    const stopped = wordsOfXml(doc(para('Ten words.').repeat(1000)), { most: 100 });
    assert.ok(stopped.length > 100 && stopped.length < 200, `${stopped.length} letters`);
  });

  it('is read in time that grows only with its size, so no small file holds the service', () => {
    // every other visitor waits while one is read: a file of a kilobyte or so whose parts unpack to tags that never
    // close once took the square of their size (16 s at 300 KB), whichever of the three parts held them
    const unclosed = '<w:x '.repeat(40_000);   // 200 KB
    const timed = (files) => {
      const file = zipOf({ '[Content_Types].xml': TYPES(), '_rels/.rels': RELS, 'word/document.xml': doc(para('Hello')), ...files });
      assert.ok(file.length < 5_000, `a small file (${file.length} bytes)`);
      const start = performance.now();
      try { wordsOfDocx(file); } catch (err) { if (!(err instanceof DocxError)) throw err; }
      return performance.now() - start;
    };
    for (const part of ['word/document.xml', '_rels/.rels', '[Content_Types].xml']) {
      const took = timed({ [part]: unclosed });
      assert.ok(took < 200, `${part} of tags never closed read in ${took.toFixed(0)} ms`);
    }
    // a comment, a declaration or a CDATA section never ended, and a "<" in a tag, cost no more, and the words around them are read
    for (const bit of ['<!--', '<?', '<![CDATA[', '<w:p <w:t>']) {
      const took = timed({ 'word/document.xml': doc(`${para('Before')}${bit.repeat(40_000)}`) });
      assert.ok(took < 200, `${JSON.stringify(bit)} read in ${took.toFixed(0)} ms`);
    }
    assert.equal(wordsOfXml(doc(`${para('Before')}<!-- never ended${para('After')}`)), 'Before\nAfter');
    assert.equal(wordsOfXml(doc(`${para('Before')}<w:x <w:y>${para('After')}`)), 'Before\nAfter');
    // a package's lists are a few kilobytes: more than LIST_MAX is not read at all
    assert.throws(() => wordsOfDocx(docx(para('Hello'), { '_rels/.rels': ' '.repeat(LIST_MAX + 1) })), (err) => err instanceof DocxError && err.why === 'big');
    // and a document that is all tags, as much as may be unpacked, is turned away once it has taken READ_MS
    const start = performance.now();
    assert.throws(() => wordsOfDocx(docx('<w:p>'.repeat(UNPACKED_MAX / 5 - 100))), (err) => err instanceof DocxError && err.why === 'big');
    const took = performance.now() - start;
    assert.ok(took < READ_MS * 3, `turned away in ${took.toFixed(0)} ms`);
  });

  it('has nothing to say for a document of pictures alone', () => {
    assert.equal(wordsOfDocx(docx('<w:p><w:r><w:drawing/></w:r></w:p><w:p/>')), '\n');
  });
});
