import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { DocxError, isZip, LIST_MAX, PICTURE_HERE, READ_MS, UNPACKED_MAX, wordsOfDocx, wordsOfXml } from '../service/docx.mjs';
import { doc, docx, para, RELS, TYPES, zipOf } from './word.js';
import { workOf } from './work-of.js';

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
    // a letter laid out in a table, whole in a cell with who to ring in the next, was one line: "What to do now Ring us by 2 January if you cannot come Yours sincerely Ann Lee | Contact us" (24 Dec 2026)
    const cell = (...lines) => `<w:tc>${lines.map(para).join('')}</w:tc>`, letter = ['Dear Sam', 'We have booked you in to see Dr Patel on 6 January at 9:30 in Ward 4. Please bring this letter and a list of your medicines.', 'What to do now', 'Ring us by 2 January if you cannot come', 'Yours sincerely'];
    assert.equal(read(`<w:tbl><w:tr>${cell(...letter)}${cell('Contact us', '01273 000000')}</w:tr></w:tbl>`), [...letter, '', 'Contact us', '01273 000000'].join('\n'));
    assert.equal(read(`<w:tbl><w:tr>${cell('Bring', 'or post')}${cell('Your passport', 'This letter.', 'A pen')}</w:tr></w:tbl>`), 'Bring; or post | Your passport; This letter. A pen', 'and a row of a table is still a line, what is in a cell apart');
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
      const start = process.cpuUsage();   // the processor's time, not the clock's: on a busy computer 200 ms on the clock was too few (24 Dec 2026). The square of its length is 7 seconds
      try { wordsOfDocx(file); } catch (err) { if (!(err instanceof DocxError)) throw err; }
      const { user, system } = process.cpuUsage(start);
      return (user + system) / 1000;
    };
    for (const part of ['word/document.xml', '_rels/.rels', '[Content_Types].xml']) {
      const took = timed({ [part]: unclosed });
      assert.ok(took < 1000, `${part} of tags never closed read in ${took.toFixed(0)} ms`);
    }
    // a comment, a declaration or a CDATA section never ended, and a "<" in a tag, cost no more, and the words around them are read
    for (const bit of ['<!--', '<?', '<![CDATA[', '<w:p <w:t>']) {
      const took = timed({ 'word/document.xml': doc(`${para('Before')}${bit.repeat(40_000)}`) });
      assert.ok(took < 1000, `${JSON.stringify(bit)} read in ${took.toFixed(0)} ms`);
    }
    assert.equal(wordsOfXml(doc(`${para('Before')}<!-- never ended${para('After')}`)), 'Before\nAfter');
    assert.equal(wordsOfXml(doc(`${para('Before')}<w:x <w:y>${para('After')}`)), 'Before\nAfter');
    // a package's lists are a few kilobytes: more than LIST_MAX is not read at all
    assert.throws(() => wordsOfDocx(docx(para('Hello'), { '_rels/.rels': ' '.repeat(LIST_MAX + 1) })), (err) => err instanceof DocxError && err.why === 'big');
    // and a document that is all tags, as much as may be unpacked, is turned away once it has taken READ_MS
    const big = docx('<w:p>'.repeat(UNPACKED_MAX / 5 - 100));
    const took = workOf(() => assert.throws(() => wordsOfDocx(big), (err) => err instanceof DocxError && err.why === 'big'));
    assert.ok(took < READ_MS * 3, `turned away in ${took.toFixed(0)} ms`);
  });

  // ten to the sixth was read as 106, a half as 12 and the root of 16 as 16, and a price crossed out as one that stood (24 Dec 2026)
  it('is read as it is written: what is raised, a fraction, what is crossed out, a box that is ticked', () => {
    const run = (words, how = '') => `<w:r>${how ? `<w:rPr>${how}</w:rPr>` : ''}<w:t xml:space="preserve">${words}</w:t></w:r>`, up = '<w:vertAlign w:val="superscript"/>', down = '<w:vertAlign w:val="subscript"/>';
    const says = (body, words, why) => assert.equal(wordsOfXml(doc(`<w:p>${body}</w:p>`)), words, why);
    says(`${run('There are 10')}${run('6', up)}${run(' of them, 10')}${run('-', up)}${run('3', up)}${run(' m across, in 25 m')}${run('2', up)}`, 'There are 10\u2076 of them, 10\u207b\u00b3 m across, in 25 m\u00b2');
    says(`${run('Take 2')}${run('1', up)}${run('/')}${run('2', down)}${run(' tablets, then ')}${run('1', up)}${run('/')}${run('2', down)}${run(' a tablet')}`, 'Take 2 1/2 tablets, then 1/2 a tablet');
    says(`${run('Now ')}${run('1', up)}${run('/2 price, x')}${run('2', up)}${run('/2')}`, 'Now 1/2 price, x\u00b2/2');
    says(`${run('For 18')}${run('+', up)}${run(', 10')}${run('6 ', up)}${run('people at \u00a314')}${run('5', up)}${run('0', up)}${run(', H')}${run('2', down)}${run('O')}`, 'For 18+, 10\u2076 people at \u00a314.50, H2O');
    says(`${run('The 4')}${run('th', up)}${run(' of May, H')}${run('2', down)}${run('O')}`, 'The 4th of May, H2O');
    says(`${run('It is ')}${run('£70', '<w:strike/>')}${run(' £60', '<w:dstrike w:val="true"/>')}${run(' £50')}${run(' now', '<w:strike w:val="0"/>')}`, 'It is (crossed out: £70 £60) £50 now');
    assert.equal(wordsOfXml(doc(`<w:p>${run('Gone', '<w:strike/>')}</w:p><w:p><w:pPr><w:rPr><w:strike/></w:rPr></w:pPr>${run('Here')}</w:p>`)), '(crossed out: Gone)\nHere');
    says(`<w:r><w:sym w:font="Wingdings" w:char="F0FE"/></w:r>${run(' Yes ')}<w:r><w:sym w:font="Wingdings" w:char="F0A8"/></w:r>${run(' No')}<w:r><w:sym w:font="Symbol" w:char="F061"/></w:r>`, '\u2611 Yes \u2610 No\u03b1');
    // an equation, as Word's own editor writes one
    const r = (words) => `<m:r><m:t>${words}</m:t></m:r>`, over = (a, b) => `<m:f><m:num>${a}</m:num><m:den>${b}</m:den></m:f>`, power = (a, b) => `<m:sSup><m:e>${a}</m:e><m:sup>${b}</m:sup></m:sSup>`;
    const sum = (body, words) => says(`${run('It is ')}<m:oMath>${body}</m:oMath>${run('.')}`, `It is ${words}.`);
    sum(over(r('1'), r('2')), '1/2');
    sum(r('2') + over(r('1'), r('2')), '2 1/2');
    sum(over(r('x') + r('+1'), r('10')), '(x+1)/10');
    sum(power(r('10'), r('6')), '10\u2076');
    sum(power(r('x'), r('n+1')), 'x^(n+1)');
    sum(`<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${r('16')}</m:e></m:rad>`, '\u221a16');
    sum(`<m:rad><m:deg>${r('3')}</m:deg><m:e>${r('x+1')}</m:e></m:rad>`, '\u00b3\u221a(x+1)');
  });

  // a ticked and an unticked choice both read as so, and "Outcome of your appeal:" had nothing after it (25 Dec 2026)
  it('is read with what was ticked and chosen in it, where its form is of Word\'s older kind', () => {
    const field = (data, code, result = '') => `<w:r><w:fldChar w:fldCharType="begin"><w:ffData><w:name w:val="A"/><w:enabled/>${data}</w:ffData></w:fldChar></w:r><w:r><w:instrText> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${result}<w:r><w:fldChar w:fldCharType="end"/></w:r>`;
    const box = (set) => field(`<w:checkBox><w:sizeAuto/>${set}</w:checkBox>`, 'FORMCHECKBOX'), list = (set) => field(`<w:ddList>${set}<w:listEntry w:val="Refused"/><w:listEntry w:val="Allowed &amp; paid"/></w:ddList>`, 'FORMDROPDOWN');
    const run = (words) => `<w:r><w:t xml:space="preserve">${words}</w:t></w:r>`, read = (...parts) => wordsOfXml(doc(parts.map((one) => `<w:p>${one}</w:p>`).join('')));
    assert.equal(read(...[['<w:default w:val="0"/><w:checked/>', ' a'], ['<w:default w:val="1"/><w:checked w:val="0"/>', ' b'], ['<w:default w:val="1"/>', ' c'], ['<w:default w:val="0"/>', ' d'], ['', ' e']].map(([set, words]) => box(set) + run(words))), '\u2611 a\n\u2610 b\n\u2611 c\n\u2610 d\n\u2610 e');
    assert.equal(read(run('Outcome of your appeal: ') + list('<w:result w:val="1"/><w:default w:val="0"/>'), list('<w:default w:val="1"/>'), list(''), list('<w:result w:val="9"/>')), 'Outcome of your appeal: Allowed & paid\nAllowed & paid\nRefused\n');
    assert.equal(read(run('Decision: ') + field('<w:ddList><w:result w:val="0"/><w:listEntry w:val="Refused"/></w:ddList>', 'FORMDROPDOWN', run('Refused')) + run('.')), 'Decision: Refused.', 'said once where the entry stands written there too, as other programs have it');
    assert.equal(read(field('<w:textInput><w:default w:val="Type here"/></w:textInput>', 'FORMTEXT', run('Sam'))), 'Sam', 'a box to write in says what was written, and not what it began with');
  });

  // 50 µg read as 50 g, \u2265 140 as 140, and a letter's own ticks as nothing (25 Dec 2026)
  it('is read with its signs, by the font each is from', () => {
    const sym = (font, char) => `<w:r><w:sym w:font="${font}" w:char="${char}"/></w:r>`, run = (words, font = '') => `<w:r>${font && `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}"/></w:rPr>`}<w:t xml:space="preserve">${words}</w:t></w:r>`;
    const says = (words, ...parts) => assert.equal(wordsOfXml(doc(`<w:p>${parts.join('')}</w:p>`)), words);
    says('50 \u00b5g, 25 \u00b5g, 5 mg', run('50 '), sym('Symbol', 'F06D'), run('g, 25 '), run('m', 'Symbol'), run('g, 5 mg'));
    says('50 \u00b5g', run('50 '), run('\uf06d', 'Symbol'), run('g'));
    says('\u2265 140 \u2264 90 \u00b1 2 \u00d7 3 \u00f7 4, 38\u00b0, \u20ac5', sym('Symbol', 'F0B3'), run(' 140 '), sym('Symbol', 'F0A3'), run(' 90 '), sym('Symbol', '00B1'), run(' 2 '), sym('Symbol', 'F0B4'), run(' 3 '), sym('symbol', 'f0b8'), run(' 4, 38'), sym('Symbol', 'F0B0'), run(', '), sym('Symbol', 'F0A0'), run('5'));
    says('\u00a3640 \u2192 \u00a3712 \u2192 \u00a3800', run('\u00a3640 '), sym('Wingdings', 'F0E0'), run(' \u00a3712 '), sym('Symbol', 'F0AE'), run(' \u00a3800'));
    says('\u2713 a \u2717 b \u2611 c \u2612 d \u2612 e \u2610 f', ...[['P', ' a '], ['O', ' b '], ['R', ' c '], ['Q', ' d '], ['T', ' e '], ['\u00a3', ' f']].flatMap(([one, words]) => [sym('Wingdings 2', `F0${one.charCodeAt(0).toString(16)}`), run(words)]));
    says('\u2611 Yes', sym('Segoe UI Symbol', '2611'), run(' Yes'));
    // one that nobody here is sure of is said to be there where it stands between words, and never lets them run together; at either end of a line, or alone, it is an ornament
    const here = '[a sign that could not be read]';
    says(`50 ${here} g, BP ${here} 140, .`, run('50'), sym('Wingdings 3', 'F07D'), run('g, BP '), sym('Webdings', 'F099'), sym('Webdings', 'F099'), run('140, '), sym('Arial', 'F0B3'), run('.'));
    says(' 14 Elm Road, Leeds', sym('Webdings', 'F048'), run(' 14 Elm Road, Leeds'));
    says('140', sym('Webdings', 'F099'), run('140'));
    says('Turn over', run('Turn over '), sym('Wingdings 3', 'F07D'), sym('Wingdings 3', 'F07D'));
    says(` Yes ${here} No`, sym('Webdings', 'F061'), run(' Yes '), run('c', 'Webdings'), run('No'));
    says(' Bring lunch\n Bring a coat', sym('Webdings', 'F061'), run(' Bring lunch'), '<w:r><w:br/></w:r>', sym('Webdings', 'F061'), run(' Bring a coat'));
    says('(crossed out: Bring lunch)', ...[sym('Webdings', 'F061'), run(' Bring lunch')].map((one) => one.replace('<w:r>', '<w:r><w:rPr><w:strike/></w:rPr>')));
    says('See \u2460 and \u2777 \u260e 01273 000000', run('See '), sym('Wingdings', 'F081'), run(' and '), sym('Wingdings', 'F08D'), run(' '), sym('Wingdings', 'F028'), run(' 01273 000000'));
    says('', sym('Webdings', 'F03D'), run(' '), sym('Webdings', 'F03D'));
    assert.equal(wordsOfXml(doc(`<w:tbl><w:tr><w:tc>${para('Knives')}</w:tc><w:tc><w:p>${sym('Webdings', 'F061')}</w:p></w:tc></w:tr></w:tbl>`)), 'Knives |', 'in a cell of its own too, as a rating\'s stars');
    says('\u00b7 Bring a coat', run('\u00b7 Bring a coat', 'Symbol'));   // words are words, whatever their font
    // a telephone before its number is nothing, and Symbol's minus before a sum that begins a line is a list's dash
    says(' 0113 496 0000 or (01273) 000000 or +44 113 496 0000', sym('Webdings', 'F0C5'), run(' 0113 496 0000 or '), sym('Webdings', 'F0C5'), run('(01273) 000000 or '), sym('Webdings', 'F0C5'), run('+44 113 496 0000'));
    says('- £20.00 deposit', sym('Symbol', 'F02D'), run('£20.00 deposit'));
    says('It is \u22125\u00b0, down from 2', run('It is '), sym('Symbol', 'F02D'), run('5'), sym('Symbol', 'F0B0'), run(', down from 2'));
    assert.equal(table(row('Fee', `<w:tc><w:p>${run('- 45.00', 'Symbol')}</w:p></w:tc>`), row('Due', '£5.00')), 'Fee | 45.00\nDue | £5.00');
    const from = performance.now();
    wordsOfXml(doc(`<w:p>${run('m'.repeat(900), 'Symbol').repeat(1_000)}${'<w:sym/> '.repeat(50_000)}</w:p>`), { most: 120_000 });
    assert.ok(performance.now() - from < 2_000);
  });

  /** A table, its rows of cells: each cell its line, its lines (an empty one is a blank paragraph), or its whole XML. */
  const cell = (lines, more = '') => `<w:tc>${more && `<w:tcPr>${more}</w:tcPr>`}${[lines].flat().map((one) => (one ? para(one) : '<w:p/>')).join('')}</w:tc>`, wide = (n) => `<w:gridSpan w:val="${n}"/>`, row = (...cells) => `<w:tr>${cells.map((one) => (Array.isArray(one) || !one.startsWith('<') ? cell(one) : one)).join('')}</w:tr>`;
  const table = (...rows) => wordsOfXml(doc(`<w:tbl>${rows.join('')}</w:tbl>`));

  // £85 for the heating stood under what was already paid (25 Dec 2026)
  it('is read with each sum of a table under its own heading, whatever cells are merged', () => {
    assert.equal(table(row(cell('Your bill', wide(3))), row('Bill', 'Already paid', 'Still to pay'), row('Rent', '£640', ''), row(cell('Heating', wide(2)), '£85')), 'Your bill\nBill | Already paid | Still to pay\nRent | £640 |\nHeating | | £85');
    assert.equal(table(row('Charge', cell('2026', wide(2)), cell('2027', wide(2))), row('', 'Gas', 'Water', 'Gas', 'Water')), 'Charge | 2026 | | 2027\n| Gas | Water | Gas | Water');
    assert.equal(table(row('Item', cell('Now', wide(2))), row(cell('Rent', wide(2)), '£5')), 'Item | Now\nRent | £5', 'columns drawn a little apart, and as many in each row, are the same ones');
    assert.equal(table(row(cell('Name', wide(4)), 'Sam')), 'Name | Sam', 'and nothing is left empty that no row has');
    assert.equal(table(row('a', 'b', 'c'), `<w:tr><w:trPr><w:gridBefore w:val="1"/></w:trPr>${cell('d')}${cell('e')}</w:tr>`), 'a | b | c\n| d | e');
    // rows are read however the file ends, and in the time there is
    assert.equal(wordsOfXml(`<w:body><w:tbl>${row('a', 'b')}<w:tr>${cell('c')}<w:tc><w:p><w:r><w:t>d</w:t>`), 'a | b\nc | d');
    assert.throws(() => wordsOfXml(`${'<w:tbl><w:tr><w:tc>'.repeat(100_000)}${para('x').repeat(5_000)}`, { until: performance.now() + 100 }), (err) => err instanceof DocxError && err.why === 'big');
  });

  // what a blank line in a cell stands for is not for this to guess: read across, a dose stood beside a medicine that is stopped, and Ben's sum was Cara's (25 Dec 2026)
  it('is read with its cells as they are, whatever blank lines are in them', () => {
    const long = 'Ada Moss (deposit paid by card on 3 May)', rent = 'Rent for the flat, water and the service charge for the building';
    for (const [cells, said] of [
      [[['Rent', 'Water, included', 'Heating', ''], ['£640', '', '£85']], 'Rent; Water, included; Heating | £640; £85'],
      [['Bills', ['Paracetamol 500 mg', 'Ramipril', 'Statin (stopped)'], ['2 tablets', '', '5 mg']], 'Bills | Paracetamol 500 mg; Ramipril; Statin (stopped) | 2 tablets; 5 mg'],
      [[[long, 'Ben Lee', 'Cara Shah', ''], ['£20.00', '', '£35.00', '£40.00', '']], `${long}; Ben Lee; Cara Shah | £20.00; £35.00; £40.00`],
      [[[long, 'Ben Lee', 'Cara Shah'], ['£20.00', '', '£35.00']], `${long}; Ben Lee; Cara Shah | £20.00; £35.00`],
      [[[rent, 'Parking', 'Heating'], ['£640', '', '£20']], `${rent}; Parking; Heating | £640; £20`],
      [['Bills', [rent, 'Parking', 'Heating'], ['£640', '', '£20']], `Bills | ${rent}; Parking; Heating | £640; £20`],
      [[['Co-codamol, if in pain', 'Ramipril', 'Bisoprolol', ''], ['2 tablets', '', '5 mg', '2.5 mg', '']], 'Co-codamol, if in pain; Ramipril; Bisoprolol | 2 tablets; 5 mg; 2.5 mg'],
      [[['Basic pay', 'Overtime', 'Bonus'], ['£2,000.00', '£150.00', '£100.00'], ['Tax', 'NI', ''], ['£250.00', '£120.00', '']], 'Basic pay; Overtime; Bonus | £2,000.00; £150.00; £100.00 | Tax; NI | £250.00; £120.00'],
      [[['Mrs Ada Moss', '14 Elm Road', 'Leeds', 'LS6 2AB'], ['Our ref: 88123', '', 'Date: 3 May 2026', '', '']], 'Mrs Ada Moss; 14 Elm Road; Leeds; LS6 2AB | Our ref: 88123; Date: 3 May 2026'],
      [[['John Smith', 'Jane Smith', 'Tom Smith'], ['Rent £650 a month', '', 'Deposit £750']], 'John Smith; Jane Smith; Tom Smith | Rent £650 a month; Deposit £750'],
      [[['Aspirin', 'Ramipril', 'Statin'], ['75 mg', '', '40 mg at night'], ['Stop', 'Carry on', 'Carry on']], 'Aspirin; Ramipril; Statin | 75 mg; 40 mg at night | Stop; Carry on; Carry on'],
      [[['Flat 2', '14 Elm Road', 'LS6 2AB'], ['3 Oak Street', '', 'LS1 1AA']], 'Flat 2; 14 Elm Road; LS6 2AB | 3 Oak Street; LS1 1AA'],
      [[['Landlord', 'Mr P Hall', '', '3 Oak Street', 'Leeds LS1 1AA'], ['Tenant', 'Ms J Cole', 'Flat 2', '14 Elm Road', 'Leeds LS6 2AB']], 'Landlord; Mr P Hall; 3 Oak Street; Leeds LS1 1AA | Tenant; Ms J Cole; Flat 2; 14 Elm Road; Leeds LS6 2AB'],
      [[['Signed', '', 'Mrs P Lee', 'Head teacher'], ['Date', '3 May 2026', 'Leeds', 'LS6 2AB']], 'Signed; Mrs P Lee; Head teacher | Date; 3 May 2026; Leeds; LS6 2AB'],
      [[['You owe £45.20 for May 2026.', '', 'Pay by 3 June 2026.'], ['Miss Ada Moss', '14 Elm Road', 'Leeds']], 'You owe £45.20 for May 2026. Pay by 3 June 2026. | Miss Ada Moss; 14 Elm Road; Leeds'],
      [['Your costs', ['Ring us', '', '0113 496 0000']], 'Your costs | Ring us; 0113 496 0000']
    ]) assert.equal(table(row(...cells)), said);
  });

  it('is read with a credit in a table as one, as a minus is a list\'s dash only where it is one', () => {
    const listed = '<w:p><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>£5</w:t></w:r></w:p>';
    assert.equal(table(row('Refund', '- £20.00'), row('Fee', `<w:tc>${listed}</w:tc>`), row('Bring', ['- a pen', '- 2 photos'])), 'Refund | -£20.00\nFee | £5\nBring | a pen; 2 photos');
    // whatever else its column holds, as each of two years of council tax is read by itself
    assert.equal(table(row('Band C', '£1,760.00'), row('Single person discount', '- £440.00'), row('Council Tax Support', '- £300.00'), row('Paid in April', '- £100.00'), row('Payments received', '- £20.00'), row('Written off', '- £5.00')), 'Band C | £1,760.00\nSingle person discount | -£440.00\nCouncil Tax Support | -£300.00\nPaid in April | -£100.00\nPayments received | -£20.00\nWritten off | -£5.00');
    assert.equal(table(row(cell('Your account', wide(4))), row('Date', 'Details', 'Amount', 'Balance (£)'), row('1 May', 'Rent', '- £640.00', '£360.00'), row('2 May', 'Gas', '- £45.00', '£315.00')), 'Your account\nDate | Details | Amount | Balance (£)\n1 May | Rent | -£640.00 | £360.00\n2 May | Gas | -£45.00 | £315.00', 'under the names of a statement\'s columns all of them are');
    assert.equal(table(row('Charge', 'Amount'), row('Police', '£240.00'), row('Less discount', '- £440.02'), row('Paid', '-£100.00'), row('To pay', '£20.00-')), 'Charge | Amount\nPolice | £240.00\nLess discount | -£440.02\nPaid | -£100.00\nTo pay | £20.00-');
    // where nothing says so it is said as it was: a dash after a label, in a range, or before every sum, a list of sums, a time, and what is still to pay
    assert.equal(table(row('Deposit by 3 May', '- £20.00'), row('Whole cost', '£60.00'), row('Payment due', '- £5.00'), row('To be paid by June', '- £15.00'), row('If paid late', '- £70.00'), row('Income less than', '- £20,000'), row('Universal Credit', '- £393.45'), row('Unpaid', '- £9.00'), row('Not yet paid', '- £7.00'), row('No refund', '- £8.00')), 'Deposit by 3 May | £20.00\nWhole cost | £60.00\nPayment due | £5.00\nTo be paid by June | £15.00\nIf paid late | £70.00\nIncome less than | £20,000\nUniversal Credit | £393.45\nUnpaid | £9.00\nNot yet paid | £7.00\nNo refund | £8.00');
    assert.equal(table(row('Income', '', 'Help'), row('£0', '- £20,000', 'All'), row('Over', '£20,000', 'None')), 'Income | | Help\n£0 | £20,000 | All\nOver | £20,000 | None');
    assert.equal(table(row('Balance', '£45.00'), row('Pet', '- £25.00')), 'Balance | £45.00\nPet | £25.00', 'a balance beside its sum names no column');
    assert.equal(table(row('Adults', '- £12.00'), row('Children', '- £6.50'), row('Under 5s', '- free')), 'Adults | £12.00\nChildren | £6.50\nUnder 5s | free');
    assert.equal(table(row('Deposit', '- £500.00'), row('First month', '- £650.00'), row('Total', '£1,150.00')), 'Deposit | £500.00\nFirst month | £650.00\nTotal | £1,150.00');
    assert.equal(table(row('Rent', '£640'), row('Fees', ['- £45.00', '- £90.00']), row('Late', ['Fee', '- £5'])), 'Rent | £640\nFees | £45.00; £90.00\nLate | Fee; £5');
    assert.equal(table(row('9.00', '- 10.30'), row('11.00', '12.30'), row('Tax', '- 250.00'), row('Boxes', '- 3')), '9.00 | 10.30\n11.00 | 12.30\nTax | 250.00\nBoxes | 3');
    const letter = ['Dear parent,', 'Thank you for asking about the school trip to York on 4 June. The coach leaves at 8.30 from the gate by the hall, and is back by 4. You may pay in parts:', '- £15.00', '- £10.00', 'Yours, Mrs Lee'];
    assert.equal(table(row(letter, 'School office')), [...letter, '', 'School office'].join('\n'), 'a letter laid out in a table is as it stands');
    assert.equal(table(row('Rent', '£640'), row(['Or in parts', '- £15.00'])), 'Rent | £640\nOr in parts\n- £15.00');
  });

  it('is read without its hidden text, which nobody who opens it sees', () => {
    const run = (words, how) => `<w:r><w:rPr>${how}</w:rPr><w:t xml:space="preserve">${words}</w:t></w:r>`;
    assert.equal(wordsOfXml(doc(`<w:p>${run('Pay £5', '<w:webHidden/>')}${run(' or £900 at once', '<w:vanish/>')}${run(' by Friday', '<w:vanish w:val="0"/>')}</w:p>`)), 'Pay £5 by Friday');
  });

  it('is read with what stands at the top and the foot of its pages, and its notes', () => {
    const part = (words) => `<w:hdr>${words.map((one) => para(one)).join('')}</w:hdr>`;
    const letter = docx(para('Pay by Friday.'), { 'word/header1.xml': part(['Acme Ltd', 'FINAL NOTICE']), 'word/header2.xml': part(['Acme Ltd', 'FINAL NOTICE']), 'word/header3.xml': part(['']), 'word/footer1.xml': part(['Call 01273 000000']), 'word/footnotes.xml': part(['Unless you have paid.']) });
    assert.equal(wordsOfDocx(letter), '(At the top of its pages: Acme Ltd | FINAL NOTICE)\nPay by Friday.\n(At the foot of its pages: Call 01273 000000)\n(Its notes: Unless you have paid.)');
    assert.equal(wordsOfDocx(docx('<w:p/>', { 'word/header1.xml': part(['Acme Ltd']) })), '', 'no words of its own');
    // an appointment typed at the top of an otherwise empty page was told that it had no words in it (24 Dec 2026)
    const typed = ['Northway Clinic', 'Your appointment has moved to Tuesday 6 January at 9:30.'], long = Array.from({ length: 90 }, (_, i) => `This is line ${i} of a letter kept at the top.`);
    assert.equal(wordsOfDocx(docx('<w:p/>', { 'word/header1.xml': part(typed), 'word/header2.xml': part(typed), 'word/footer1.xml': part(['Call 01273 000000']) })), `${typed.join('\n')}\nCall 01273 000000`, 'it is the letter');
    assert.equal(wordsOfDocx(docx('<w:p/>', { 'word/header1.xml': part(long) })), long.join('\n'), 'all of it, however long');
    assert.equal(wordsOfDocx(docx('<w:p><w:r><w:drawing/></w:r></w:p>', { 'word/header1.xml': part(typed) })), '', 'but over a scanned page it is only the paper, and that page is what could not be read');
    assert.equal(wordsOfDocx(docx(para('Hello'), { 'word/header1.xml': ' '.repeat(LIST_MAX + 1), 'word/footer1.xml': '<w:p' })), 'Hello', 'one that cannot be read is left out, and the letter is read');
    const note = `Pay in 14 days or lose the discount. ${'It is all set out here. '.repeat(120)}`;
    assert.match(wordsOfDocx(docx(para('Hello'), { 'word/footnotes.xml': part([note]) })), /^Hello\n\(Its notes: Pay in 14 days or lose the discount\. .{1500,2000}here\. \.\.\.\)$/, 'a long one, all in one paragraph, was left out whole (25 Dec 2026)');
  });

  it('is read as ever with the 600 headers and footers of a long report, and whole where it has far more', () => {
    const part = (words) => `<w:hdr>${para(words)}</w:hdr>`, tops = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`word/header${i + 1}.xml`, part(i === n - 1 ? 'The last of them' : 'Acme Ltd')]));
    assert.equal(wordsOfDocx(docx(para('Pay by Friday.'), tops(600))), '(At the top of its pages: Acme Ltd | The last of them)\nPay by Friday.');
    assert.equal(wordsOfDocx(docx(para('Pay by Friday.'), tops(1_100))), '(At the top of its pages: Acme Ltd)\nPay by Friday.', 'the letter, and the first thousand of them');
  });

  it('says where a picture stood that is big enough to have words in it, which are not read', () => {
    const picture = (wide, high) => `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${wide * 360000}" cy="${high * 360000}"/><a:graphic><a:graphicData><pic:pic><pic:blipFill/></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    assert.equal(wordsOfDocx(docx(para('What does it say?') + picture(15, 20))), `What does it say?\n${PICTURE_HERE}`);
    assert.equal(wordsOfDocx(docx(picture(5, 3) + para('Dear Sam'))), '\nDear Sam', 'a logo is not one');
    // as older Word has one, and a table put in from Excel (25 Dec 2026)
    const older = (wide, high, id = 'a', of = 'pict') => `<w:p><w:r><w:${of}><v:shape id="${id}" type="#_x0000_t75" style="position:absolute;width:${wide}pt;height:${high}pt;z-index:1"><v:imagedata r:id="rId5" o:title=""/></v:shape></w:${of}></w:r></w:p>`;
    assert.equal(wordsOfDocx(docx(para('What does it say?') + older(450, 300) + older(450.5, 250, 'b', 'object'))), `What does it say?\n${PICTURE_HERE}\n${PICTURE_HERE}`);
    const beside = (...parts) => `<w:p>${parts.map((one) => (one.startsWith('<') ? one.slice(5, -6) : `<w:r><w:t xml:space="preserve">${one}</w:t></w:r>`)).join('')}</w:p>`;
    assert.equal(wordsOfDocx(docx(beside(older(450, 300), 'Dear Ada') + beside('Here:', older(450, 300), older(450, 300), 'It is due.'))), `${PICTURE_HERE}\nDear Ada\nHere:\n${PICTURE_HERE}\n${PICTURE_HERE}\nIt is due.`, 'on a line of its own, whatever it stands beside');
    assert.equal(wordsOfDocx(docx(older(140, 85) + para('Dear Sam'), { 'word/header1.xml': `<w:hdr>${older(450, 450, 'WordPictureWatermark1')}${older(90, 40)}</w:hdr>` })), '\nDear Sam', 'a logo is not one, nor what is printed faintly behind the words');
    // a chart, or a drawing of boxes and arrows, went without a word, and its reel said nothing of it (25 Dec 2026)
    const drawn = (inside, cy) => `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="5400000" cy="${cy}"/>${inside}</wp:inline></w:drawing></w:r></w:p>`;
    for (const inside of ['<c:chart r:id="rId5"/>', '<dgm:relIds r:dm="rId6"/>']) {
      assert.equal(wordsOfDocx(docx(para('Sales are up.') + drawn(inside, 7_200_000))), `Sales are up.\n${PICTURE_HERE}`);
      assert.equal(wordsOfDocx(docx(para('Sales are up.') + drawn(inside, 720_000))), 'Sales are up.\n', 'nor is a small chart');
    }
  });

  // "if you break clause 2" is no use where every clause is a dash: the numbers Word shows are kept in a file of their own (25 Dec 2026)
  it('has each item of a list numbered as Word shows it', () => {
    const item = (words, id = 1, level = 0) => `<w:p><w:pPr><w:numPr><w:ilvl w:val="${level}"/><w:numId w:val="${id}"/></w:numPr></w:pPr><w:r><w:t>${words}</w:t></w:r></w:p>`;
    const level = (n, way, text, start = 1) => `<w:lvl w:ilvl="${n}"><w:start w:val="${start}"/><w:numFmt w:val="${way}"/><w:lvlText w:val="${text}"/></w:lvl>`;
    const list = (id, ...levels) => `<w:abstractNum w:abstractNumId="${id}">${levels.join('')}</w:abstractNum>`, num = (id, of, over = '') => `<w:num w:numId="${id}"><w:abstractNumId w:val="${of}"/>${over}</w:num>`;
    const numbering = `<w:numbering xmlns:w="x">${list(0, level(0, 'decimal', '%1.'), level(1, 'decimal', '%1.%2'), level(2, 'lowerLetter', '(%3)'))}${list(1, level(0, 'bullet', '\u00b7'))}${list(2, level(0, 'upperRoman', 'Part %1', 3))}${num(1, 0)}${num(2, 1)}${num(3, 2)}${num(4, 0, '<w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride>')}</w:numbering>`;
    const body = para('Tenancy') + item('Pay the rent.') + item('Keep no pets.') + item('A caged bird is allowed.', 1, 1) + item('It must be small.', 1, 2) + item('Nor two.', 1, 2) + item('Do not sublet.') + item('A bullet', 2) + item('Money', 3) + item('Rules', 3) + item('Begun again', 4) + item('and on', 4) + item('Nobody knows', 9);
    const read = (files) => wordsOfDocx(docx(body, files)).split('\n');
    assert.deepEqual(read({ 'word/numbering.xml': numbering }), ['Tenancy', '1. Pay the rent.', '2. Keep no pets.', '2.1 A caged bird is allowed.', '(a) It must be small.', '(b) Nor two.', '3. Do not sublet.', '- A bullet', 'Part III Money', 'Part IV Rules', '1. Begun again', '2. and on', '- Nobody knows']);
    // a clause under a heading numbered some other way has no number that can be known: "1.3" stood where Word shows "2.1"
    assert.equal(wordsOfDocx(docx(para('Rent') + item('Pay it.', 1, 1) + para('Pets') + item('Keep none.', 1, 1), { 'word/numbering.xml': numbering })), 'Rent\n- Pay it.\nPets\n- Keep none.');
    // nor has one in a list whose headings have their number from their style, which says no more of it here: "(c)" stood where Word shows "(a)" of the next heading
    const styled = `<w:numbering xmlns:w="x">${list(0, level(0, 'decimal', '%1.').replace('<w:numFmt', '<w:pStyle w:val="Heading1"/><w:numFmt'), level(1, 'lowerLetter', '(%2)'))}${num(1, 0)}</w:numbering>`;
    assert.equal(wordsOfDocx(docx(para('Rent') + item('Pay it.', 1, 1) + para('Pets') + item('Keep none.', 1, 1), { 'word/numbering.xml': styled })), 'Rent\n- Pay it.\nPets\n- Keep none.');
    const nought = `<w:numbering xmlns:w="x">${list(0, level(0, 'decimal', 'Step %1', 0))}${num(1, 0)}</w:numbering>`;
    assert.equal(wordsOfDocx(docx(item('Wash.') + item('Dry.'), { 'word/numbering.xml': nought })), '- Wash.\nStep 1 Dry.', 'nor one with a mark that has no number here');
    // and a file of a kilobyte that says a list has thirty million levels takes no longer than any other
    const began = performance.now(), many = (n) => `<w:numbering xmlns:w="x">${list(0, level(n, 'decimal', '%1.'), level(0, 'decimal', '%1'.repeat(100_000)))}${num(1, 0, `<w:lvlOverride w:ilvl="${n}"><w:startOverride w:val="1"/></w:lvlOverride>`)}</w:numbering>`;
    for (const n of [30_000_000, 4_294_967_294, -1, 'x']) assert.match(wordsOfDocx(docx(item('Pay it.').repeat(300) + item('Pay it.', 1, n), { 'word/numbering.xml': many(n) })), /Pay it\.$/);
    assert.ok(performance.now() - began < 2000, `${Math.round(performance.now() - began)} ms`);
    for (const files of [{}, { 'word/numbering.xml': '<w:p' }, { 'word/numbering.xml': ' '.repeat(LIST_MAX + 1) }]) assert.deepEqual(read(files).slice(0, 3), ['Tenancy', '- Pay the rent.', '- Keep no pets.'], 'with no numbers to be had, dashes');
  });

  it('has nothing to say for a document of pictures alone', () => {
    assert.equal(wordsOfDocx(docx('<w:p><w:r><w:drawing/></w:r></w:p><w:p/>')), '\n');
  });
});
