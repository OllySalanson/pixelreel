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
    says(`<w:r><w:sym w:font="Wingdings" w:char="F0FE"/></w:r>${run(' Yes ')}<w:r><w:sym w:font="Wingdings" w:char="F0A8"/></w:r>${run(' No')}<w:r><w:sym w:font="Symbol" w:char="F061"/></w:r>`, '\u2611 Yes \u2610 No');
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
  });

  it('says where a picture stood that is big enough to have words in it, which are not read', () => {
    const picture = (wide, high) => `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${wide * 360000}" cy="${high * 360000}"/><a:graphic><a:graphicData><pic:pic><pic:blipFill/></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    assert.equal(wordsOfDocx(docx(para('What does it say?') + picture(15, 20))), `What does it say?\n${PICTURE_HERE}`);
    assert.equal(wordsOfDocx(docx(picture(5, 3) + para('Dear Sam'))), '\nDear Sam', 'a logo is not one');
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
