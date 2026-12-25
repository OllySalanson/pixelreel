// Whose letter it is, found on a photo of it (site/js/whose.js): the lines its name and address stand on, and the name after "Dear", for the black pen to go over by itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { readerOf } from '../site/js/reader.js';
import { endsInCode, OWN, ownNumber, turnedBy, whoseLetter, whoseOf, whoseSeen } from '../site/js/whose.js';
import { body, LETTER, photographed } from './letter-photo.js';

const numbers = readFileSync(new URL('../site/art/reader.bin', import.meta.url)), read = readerOf(numbers.buffer.slice(numbers.byteOffset, numbers.byteOffset + numbers.length));
/** Lines of a page as they are read, each `[x, y, words]` in letters 20 tall: what is blacked out of them, by its words. */
function blacked(...page) {
  const lines = page.map(([left, y, text]) => ({ left, right: left + text.length * 10, top: y - 15, bottom: y, em: 20, text, at: [...text].flatMap((one, i) => (one === ' ' ? [] : [left + i * 10])) }));
  const whose = whoseOf(lines), bars = whose ? [...whose.address, ...whose.dear, ...whose.numbers] : [];
  return lines.flatMap(({ left, right, bottom, text }) => { const bar = bars.find((one) => one.bottom > bottom && one.top < bottom - 5 && one.left < right && one.right > left); return bar ? [[...text].filter((_, i) => left + i * 10 + 5 > bar.left && left + i * 10 + 5 < bar.right).join('').trim()] : []; });
}
const under = (x, y, ...lines) => lines.map((text, i) => [x, y + i * 26, text]);
/** The same, but every number and email that is covered, and the names after "Dear", each by itself, where a line has two of them; the name and the address over it left out. */
function bars(...page) {
  const lines = page.map(([left, y, text]) => ({ left, right: left + text.length * 10, top: y - 15, bottom: y, em: 20, text, at: [...text].flatMap((one, i) => (one === ' ' ? [] : [left + i * 10])) })), { dear = [], numbers = [] } = whoseOf(lines) ?? {};
  return lines.flatMap(({ left, right, bottom, text }) => [...dear, ...numbers].filter((one) => one.bottom > bottom && one.top < bottom - 5 && one.left < right && one.right > left).sort((a, b) => a.left - b.left).map((bar) => [...text].filter((_, i) => left + i * 10 + 5 > bar.left && left + i * 10 + 5 < bar.right).join('').trim()));
}
const inside = ([x, y], bar) => bar.every(([ax, ay], i) => { const [bx, by] = bar[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; });
describe('whose letter it is', () => {
  it('finds the name and address, and the name after Dear, on a photo a little turned and in poor light, and covers nothing else', async () => {
    for (const [turned, dim] of [[0, 1], [0.04, 1], [-0.05, 0.7]]) {
      const { photo, where } = photographed(LETTER, turned, dim), found = await whoseLetter(photo, read), bars = [...found.address, ...found.dear], covered = (x, y) => bars.some((bar) => inside(where(x, y), bar));
      assert.equal(found.address.length, 4, `turned ${turned}`);
      assert.equal(found.dear.length, 1);
      for (const [x, y] of [[74, 197], [190, 197], [74, 216], [160, 216], [100, 235], [74, 254], [115, 254], [130, 337], [200, 337]]) assert.ok(covered(x, y), `${x}, ${y} is the name or the address (turned ${turned})`);
      for (const [x, y] of [[640, 65], [700, 125], [500, 207], [560, 226], [85, 337], [100, 375], [100, 417], [400, 520]]) assert.ok(!covered(x, y), `${x}, ${y} is neither (turned ${turned})`);
    }
  });

  it('finds them on a letter photographed on its side, or upside down', async () => {
    for (const quarter of [1, 2, 3]) {
      const { photo, where } = photographed(LETTER, quarter * Math.PI / 2 + 0.02), found = await whoseLetter(photo, read);
      assert.ok(found, `${quarter} quarter turns`);
      const bars = [...found.address, ...found.dear], covered = (x, y) => bars.some((bar) => inside(where(x, y), bar));
      for (const [x, y] of [[74, 197], [190, 197], [160, 216], [115, 254], [130, 337], [200, 337]]) assert.ok(covered(x, y), `${x}, ${y} is the name or the address (${quarter} quarter turns)`);
      for (const [x, y] of [[640, 65], [500, 207], [85, 337], [100, 375], [100, 417], [400, 520]]) assert.ok(!covered(x, y), `${x}, ${y} is neither (${quarter} quarter turns)`);
    }
  });

  it('finds them in the shadow of a hand, across a crease, and on a page seen from one side', async () => {
    // sixteen letters photographed badly, 24 Dec 2026: a shadow was taken for the table, a crease for a line that ran through the print, and letters that leaned over were read as others
    for (const way of [{ shadow: [150, 260] }, { crease: 236 }, { slant: 0.3 }, { slant: -0.25 }]) {
      const { photo, where } = photographed(LETTER, 0.03, 1, way), found = await whoseLetter(photo, read), said = JSON.stringify(way);
      assert.ok(found, said);
      const bars = [...found.address, ...found.dear], covered = (x, y) => bars.some((bar) => inside(where(x, y), bar));
      for (const [x, y] of [[74, 197], [190, 197], [74, 216], [160, 216], [100, 235], [74, 254], [115, 254], [130, 337], [200, 337]]) assert.ok(covered(x, y), `${x}, ${y} is the name or the address (${said})`);
      for (const [x, y] of [[640, 65], [500, 207], [100, 375], [100, 417], [400, 520]]) assert.ok(!covered(x, y), `${x}, ${y} is neither (${said})`);
    }
  });

  it('reads no more than a hundred lines of a crowded page, from its top and its foot, where a slip to send back has the name again', async () => {
    const rows = Array.from({ length: 44 }, (_, i) => i), column = (x, what) => ({ at: [x, 300], lines: rows.map(what), size: 10 }), who = ['Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'];
    const page = [LETTER[0], LETTER[1], column(70, (i) => `${1 + (i % 28)} November`), column(230, (i) => ['Bakery', 'Bus fare', 'Chemist', 'Hardware'][i % 4]), column(420, (i) => `Card ${1200 + i}`), column(620, (i) => `£${3 + i}.40`), { at: [70, 1010], lines: who }];
    const { photo, where } = photographed(page, 0.02);
    let many = 0;
    const found = await whoseLetter(photo, (strip) => { many++; return read(strip); }), covered = (x, y) => found.address.some((bar) => inside(where(x, y), bar));
    assert.ok(many > 60 && many <= 100, `${many} lines read`);
    assert.ok(covered(110, 197) && covered(110, 1017), 'the name at the top, and on the slip');
    assert.ok(![[110, 305], [250, 520], [640, 700]].some(([x, y]) => covered(x, y)), 'and nothing in between');
  });

  it('is of nobody on a page that is no letter to somebody: a recipe, or a photo with no print on it', async () => {
    const { seen, ...none } = await whoseLetter(photographed([{ at: [70, 60], lines: ['Lentil soup'], size: 34 }, { at: [70, 130], lines: ['200g red lentils', '1 onion', '2 carrots', '1 litre stock'] }, { at: [70, 260], lines: ['Method'], size: 18 }, body(300), body(400), body(500)]).photo, read);
    assert.deepEqual(none, { address: [], dear: [], numbers: [] });
    assert.deepEqual(whoseSeen(seen, { called: ['pemberton'], known: [], homes: [] }), none, 'nor after a letter to somebody');
    assert.equal(await whoseLetter(photographed([]).photo, read), null);
    const cat = createCanvas(600, 400), g = cat.getContext('2d');
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgb(${(i * 37) % 255}, ${(i * 91) % 255}, ${(i * 13) % 255})`; g.fillRect((i * 53) % 600, (i * 29) % 400, 40, 30); }
    assert.equal(await whoseLetter(g.getImageData(0, 0, 600, 400), read), null);
  });

  it('knows a postcode, read a little wrong too, and nothing else that ends in a few capitals', () => {
    for (const text of ['HD3 9LP', 'Harrowdene HD3 9LP', 'SW1A 1AA', 'W1A1HQ', 'M1 1AE,', 'CF14 8HR', 'HD3 9IP', 'SE1 OAA', 'C814 8HR']) assert.ok(endsInCode(text), text);
    for (const text of ['NEWCASTLE UPON TYNE', '2 DAY', 'Mrs D Pemberton', 'Post at 12 NOW', 'call us 3 days', '14 Oct', 'MOT 2 YOU', '£214.60', '']) assert.ok(!endsInCode(text), text);
  });

  it('tells whoever it was sent to from whoever sent it, by the words, wherever the two stand', () => {
    const theirs = ['Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'], office = ['Harrowdene Council', 'Civic Offices', 'Market Street', 'HD1 4QT'];
    assert.deepEqual(blacked(...under(70, 100, ...office), ...under(70, 300, ...theirs), [70, 500, 'Dear Mrs Pemberton,']), [...theirs, 'Mrs Pemberton,']);
    assert.deepEqual(blacked(...under(500, 100, ...theirs), ...under(70, 100, ...office), ...under(70, 500, 'Hello Dilys,')), [...theirs, 'Dilys,'], 'to the right of the page too');
    assert.deepEqual(blacked(...under(70, 100, 'LMB44C 0006812 001', 'Private and confidential', ...theirs)), theirs, 'and no code over it');
    assert.deepEqual(blacked(...under(70, 100, 'The Occupier', '3 Mill Lane', 'HD3 9LP'), [70, 300, 'Dear Sir or Madam,']), ['The Occupier', '3 Mill Lane', 'HD3 9LP'], 'nobody is named, and the address is theirs still');
    assert.deepEqual(blacked(...under(70, 100, 'The Owner/Occupier', '31 Pinfold Crescent', 'EL7 4WN'), [70, 300, 'Dear Sir or Madam']), ['The Owner/Occupier', '31 Pinfold Crescent', 'EL7 4WN']);
    assert.deepEqual(blacked(...under(70, 100, 'Mr T Ng', '3 Mill Lane', 'Harrowdene'), [70, 300, 'Dear Mr Ng,']), ['Mr T Ng', '3 Mill Lane', 'Harrowdene', 'Mr Ng,'], 'with no postcode');
    assert.deepEqual(blacked(...under(70, 100, ...office), [70, 300, 'Your bill'], [70, 330, 'What you owe us']), []);
  });

  it('knows an address on one line, in the middle of the page, in America, and with its last line torn', () => {
    assert.deepEqual(blacked(...under(70, 100, 'Dear Ms Raman,'), [70, 700, 'Ms P Raman, 8 Tannery Row, Nettlebridge NB2 9HD']), ['Ms Raman,', 'Ms P Raman, 8 Tannery Row, Nettlebridge NB2 9HD']);
    assert.deepEqual(blacked([70, 100, 'Nettlebridge Eye Clinic, 8 Tannery Row, Nettlebridge NB2 9HD'], [70, 300, 'Dear Ms Raman,']), ['Ms Raman,'], 'and not the clinic\'s own');
    assert.deepEqual(blacked([285, 100, 'Ms Bea Castellano'], [280, 126, '5 Copperfield Mews'], [270, 152, 'Nettlebridge NB3 6PP']), ['Ms Bea Castellano', '5 Copperfield Mews', 'Nettlebridge NB3 6PP']);
    assert.deepEqual(blacked(...under(70, 100, 'Ted Kowalczyk', '1187 Maple Street Apt 6', 'Cedar Falls, OH 44017'), [70, 300, 'Dear Mr. Kowalczykc']), ['Ted Kowalczyk', '1187 Maple Street Apt 6', 'Cedar Falls, OH 44017', 'Mr. Kowalczykc'], 'a colon read as one letter more');
    const whose = whoseOf([['Ms Bea Castellano', 100, 170, 9], ['5 Copperfield Mews', 126, 180, 9], ['Mcttl', 152, 60, 2]].map(([text, y, wide, sure]) => ({ left: 70, right: 70 + wide, top: y - 15, bottom: y, em: 20, text, sure })));
    assert.deepEqual(whose.address.map(({ right, bottom }) => [right, bottom]), [[245, 106], [255, 132], [255, 158]], 'as wide as the line over it, where only a part of it could be read');
  });

  it('goes over the name in a letter that goes straight on after it, and over the whole of a name with a small word in it', () => {
    const long = (y, text) => ({ left: 70, right: 70 + text.length * 10, top: y - 15, bottom: y, em: 20, text, long: true, at: [...text].flatMap((one, i) => (one === ' ' ? [] : [70 + i * 10])) });
    for (const [text, who] of [['Dear Sam, your price is', 'Sam,'], ['Dear Mrs. Okafor, thank', 'Mrs. Okafor,'], ['Hi Tomasz your free trial', 'Tomasz'], ['Dear Mr ap Dafydd we are', 'Mr ap Dafydd']]) {
      const { dear: [bar] } = whoseOf([long(300, text)]), from = 70 + text.indexOf(who) * 10;
      assert.ok(Math.abs(bar.left - from) < 8 && Math.abs(bar.right - from - who.length * 10) < 12, `${text}: ${bar.left} to ${bar.right}`);
    }
    assert.equal(whoseOf([long(300, 'Dear Customer, your price'), long(400, 'Hello and welcome to our')]), null);
    assert.deepEqual(blacked(...under(70, 100, 'Mr Rhodri ap Dafydd', '2 Heol y Bryn', 'GB7 2TT'), [70, 300, 'Annwyl Mr ap Dafydd'], [70, 900, 'I: Mr ap Dafydd']), ['Mr Rhodri ap Dafydd', '2 Heol y Bryn', 'GB7 2TT', 'Mr ap Dafydd', 'Mr ap Dafydd']);
  });

  it('leaves a sender who is a person alone, and a place people are asked to, and a dean', () => {
    // forty pages nobody here had read, 24 Dec 2026: a piano teacher's own address, a landlord's, and a church's were covered
    const teacher = ['Leonard Ashcroft-Vane', 'Piano, theory', '2 Priory Cottages', 'Fen Lane, Penmarsh', 'CB25 7DN'], theirs = ['Dr Nadia Farrukh', '11 Osier Walk', 'CB25 7GY'];
    assert.deepEqual(blacked(...under(70, 100, ...teacher), ...under(500, 100, ...theirs)), theirs);
    const tenants = ['Tom Beddoes and Keeley Marsh', '14a Quarry Lane', 'Orrington'];
    assert.deepEqual(blacked(...under(500, 60, 'The Gables', '3 Mill Bank', 'Little Orrington', 'Lancashire', 'PR39 6JT'), ...under(70, 300, ...tenants), [70, 500, 'Dear Tom and Keeley,']), [...tenants, 'Tom and Keeley,'], 'with no postcode, and no Mr');
    assert.deepEqual(blacked(...under(300, 200, "St Teilo's Church", 'Heol y Bont, Llandeilo', 'SA19 6BN'), ...under(300, 600, 'Carys Pugh and Tobenna Nwosu', 'Flat 3, 26 Cathedral Rise', 'CF11 9LL'), [300, 900, 'Dress: warm']), [], 'an invitation is no letter to anybody');
    assert.deepEqual(blacked(...under(70, 100, 'Mr T Merriweather', '131 Halberd Rise', 'HD7 9QL'), [70, 300, 'Dear Tobias,'], [70, 900, 'Admissions Office'], [70, 930, 'Dean of Admissions']), ['Mr T Merriweather', '131 Halberd Rise', 'HD7 9QL', 'Tobias,']);
  });

  it('turns a photo of a letter lying on its side, or upside down, the way it was printed, and knows where each point of it was', () => {
    const grey = Uint8Array.from([1, 2, 3, 4, 5, 6]), marks = [{ x0: 2, y0: 0, x1: 2, y1: 0, n: 1 }];   // 3 across, 2 down: the mark is on the 3
    for (const [quarter, size, cells] of [[0, [3, 2], [1, 2, 3, 4, 5, 6]], [1, [2, 3], [4, 1, 5, 2, 6, 3]], [2, [3, 2], [6, 5, 4, 3, 2, 1]], [3, [2, 3], [3, 6, 2, 5, 1, 4]]]) {
      const it = turnedBy(quarter, { grey, width: 3, height: 2, marks }), [{ x0, y0, x1, y1 }] = it.marks;
      assert.deepEqual([[it.width, it.height], [...it.grey]], [size, cells], `${quarter} quarter turns`);
      assert.deepEqual([it.grey[y0 * it.width + x0], x1, y1], [3, x0, y0]);
      assert.deepEqual(it.back(x0 + 0.5, y0 + 0.5), [2.5, 0.5]);
    }
  });

  it('knows somebody\u2019s own number by what says so before it, and leaves an amount, a date, a year and a phone number', () => {
    const its = (text) => { const said = OWN.exec(text)?.[0] ?? '', n = ownNumber(text.slice(said.length), said); return text.slice(said.length, said.length + n); };
    for (const [text, number] of [['Account number 7004418236', '7004418236'], ['Customer No: 0123 4567 89', '0123 4567 89'], ['Our reference QZ 48 21 07 C', 'QZ 48 21 07 C'], ['Cyf / Ref: GYB/3310/RhD', 'GYB/3310/RhD'], ['Your ref: AB/2214', 'AB/2214'],
      ['Vehicle KX21 ZRB', 'KX21 ZRB'], ['Registration P123 ABC', 'P123 ABC'], ['Number NB40228816', 'NB40228816'], ['Policy 88120934', '88120934'], ['Your account 20-44-81 63019427 did not have enough', '20-44-81 63019427'], ['Sort code 20-12-16', '20-12-16'],
      ['Date of birth: 2 May 1952', '2 May 1952'], ['Date of birth: 22 / 06 / 1951', '22 / 06 / 1951'], ['Supporter no. 20418', '20418'], ['Council\u2019s reference DK7730418B', 'DK7730418B'], ['Gas meter G4K00982651', 'G4K00982651'], ['Your number: 07700 900461', '07700 900461'], ['Please quote 7730164 whenever', '7730164'], ['DOB 02.05.52', '02.05.52'], ['NHS No. 943 476 5919', '943 476 5919'], ['QQ 12 34 56 A', 'QQ 12 34 56 A'], ['8263 5540 1192 7', '8263 5540 1192 7']]) assert.equal(its(text), number, text);
    for (const text of ['Council tax bill 2026 to 2027', 'Council tax 2026/27', 'Bill date 2 December 2026', 'Payment 1', 'Payment 128.40', 'Payment 10 January 2027', 'Account balance £350.62', 'Order 2 chairs', 'Case 14 of 20', 'NHS 111', 'Customer services 0345 835 1111',
      'Booking 0300 123 1234', '0345 835 1111', '01632 960 118', '+44 1632 960118', '(555) 014-2200', '555-014-2200', '10 11 12 13 14 15 16', '2023 2024 2025 2026', '128.40 128.00 128.00', '12/11/2026 12/12/2026', 'Number 10 Downing Street', 'Registered charity number 1234567', 'Company number 09876543', 'VAT number 123 4567 89', 'Number: 0300 200 3300', 'Contact number 01632 960 118', 'Form number 40417', 'There is no 2026 increase',
      'Meter reading 45213', 'Plan 5 GB', 'Rent £850', 'Pension 241.30', 'Notice of 28 days', '']) assert.equal(its(text), '', text);
  });

  it('goes over their numbers on a letter to them, on the line that says so, beside it and under it, and over their address said again', () => {
    const to = under(70, 100, 'Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP');
    assert.deepEqual(blacked(...to, [70, 260, 'Account number'], [420, 260, '7004 4182 36'], [70, 290, 'Property'], [420, 290, '14 Larkspur Close'], [70, 320, 'To pay'], [420, 320, '£1,051.86']), [...under(0, 0, 'Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP').map(([, , text]) => text), '7004 4182 36', '14 Larkspur Close']);
    assert.deepEqual(blacked(...to, ...under(480, 100, 'National Insurance number', 'QQ 12 34 56 A', 'Phone', '0300 200 3300')).slice(4), ['QQ 12 34 56 A'], 'under it');
    assert.deepEqual(blacked(...to, [70, 260, 'Notice number'], [300, 260, 'Date of travel'], [70, 286, 'SR 5081 7743'], [300, 286, '28 November 2026'], [70, 500, 'Please write SR50817743 on it'], [70, 900, 'SR50817743/R1/0026614']).slice(4), ['SR 5081 7743', 'SR50817743', 'SR50817743/R1/0026614'], 'under it in a table, and wherever it is said again');
    assert.deepEqual(blacked(...to, [70, 260, 'Pay to account'], [300, 260, 'Phone'], [420, 260, '0300 200 3300'], [70, 300, 'About Dilys, date of birth: 14/02/1948, NHS number: 999 310 5528']).slice(4), ['14/02/1948,'], 'more than one on a line, though only one is told here');
    assert.deepEqual(blacked([70, 100, 'Account number 7004418236'], [70, 140, 'Winter fuel'], [70, 180, 'Read this first'], [70, 220, 'It is on page 2']), [], 'on a page that is to nobody, nothing');
  });

  it('leaves the sort code and the account a firm is to be paid at, and goes over their own', () => {
    const to = under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW');
    for (const pay of [['How to pay', 'Bank: sort code 20-44-81', 'Account 63019427', 'Quote 7004418236'], ['Please pay by bank transfer to Ogden Water,', 'sort code 20-44-81, account number 63019427.', 'Give 7004418236 as the reference'], ['By cheque or bank transfer.', 'Sort code 20-44-81, account 63019427.', 'Quote 7004418236.']]) {
      assert.deepEqual(blacked(...to, [70, 300, 'Customer number 7004418236'], ...under(70, 400, ...pay)).slice(3).map((one) => one.replace(/\D/g, '')), ['7004418236', '7004418236'], pay[1]);
    }
    assert.deepEqual(blacked(...to, [70, 300, 'Your statement'], [70, 340, 'Sort code 20-44-81'], [70, 366, 'Account number 63019427']).slice(3), ['20-44-81', '63019427']);
  });

  // two readers, 25 Dec 2026: any line on the page about paying, "To pay by cheque instead, see over", left somebody's own sort code and account bare
  it('goes over their own sort code and account where only a line elsewhere, or one about them being paid, speaks of paying', () => {
    const to = under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW'), own = ['Sort code 20-44-81', 'Account number 63019427'], theirs = ['20-44-81', '63019427'];
    for (const over of [['Your statement'], ['You pay by Direct Debit'], ['You pay by Direct Debit from'], ['How you pay', 'You pay us by monthly Direct Debit'], ['Thank you for paying by Direct Debit'], ['We will pay £312.40 into your account'], ['We’ll pay into your account:'], ['How to pay', 'We will take £96.14 from your bank'], ['Your refund has been transferred to your account']]) {
      assert.deepEqual(bars(...to, ...under(70, 400, ...over, ...own), [70, 900, 'To pay by cheque instead, see over']), theirs, over.join(', '));
    }
    assert.deepEqual(bars(...to, [70, 260, 'Ways to pay are over the page'], ...under(70, 600, 'Your bank details', ...own)), theirs, 'far over it');
    assert.deepEqual(bars(...to, [600, 374, 'How to pay'], ...under(70, 400, 'Your bank details', ...own)), theirs, 'in the part of the page to its right');
    assert.deepEqual(bars(...to, [70, 400, 'You pay by Direct Debit'], [70, 426, 'Sort code 20-44-81, account 63019427']), ['20-44-81,', '63019427'], 'and both on one line');
  });

  it('leaves the sort code and account under how to pay a firm, whatever other ways to pay stand between', () => {
    const to = under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code 20-44-81', 'Account number 63019427'];
    for (const over of [['How to pay'], ['How to pay', 'By Direct Debit: ring us', 'At a post office', 'From your bank:'], ['How to pay', 'If you pay by Direct Debit, do nothing', 'Or from your bank'], ['Pay by bank transfer to Ogden Water'], ['You can pay by Direct Debit or transfer']]) assert.deepEqual(bars(...to, ...under(70, 400, ...over, ...its)), [], over.join(', '));
    assert.deepEqual(bars(...to, ...under(420, 400, 'Bank details', 'Ogden Plumbing', ...its), [70, 430, 'We will pay by transfer']), [], 'and what stands in the column beside it says nothing of it');
    assert.deepEqual(bars(...to, [70, 400, 'Ways to pay'], [70, 440, 'Ring us'], ...under(420, 440, 'From your bank', ...its)), [], 'in a column of its own, under a heading to its left');
    assert.deepEqual(bars(...to, ...under(70, 400, 'By bank transfer', 'Sort code 20-44-81, account 63019427')), []);
    assert.deepEqual(bars(...to, ...under(70, 400, 'How to pay', 'Account number: 63019427', 'Sort code: 20-44-81')), [], 'the account first');
  });

  it('leaves a firm\u2019s sort code and account under any heading for them, wherever on the page it asks to be paid', () => {
    const to = under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code 20-44-81', 'Account number 63019427'];
    for (const over of [['Our bank details'], ['Pay into:']]) assert.deepEqual(bars(...to, ...under(70, 400, ...over, ...its)), [], over.join(', '));
    for (const over of [['Payment details'], ['Bank details'], ['BACS'], ['Account name: Ogden Plumbing'], ['Account name: Ogden Water Ltd'], ['Payee: L Ashcroft'], ['Payment details', 'Account name: Ogden Plumbing'], ['Standing order to:', 'Ogden Lettings'], ['Our client account is:'], ['From 1 March send your rent to:'], ['Ogden Plumbing', 'HSBC']]) {
      for (const ask of ['Payment by bank transfer in 14 days', 'Rent is payable in advance', 'Do not pay by cheque', 'Other ways to pay are over the page']) for (const y of [200, 900]) assert.deepEqual(bars(...to, [70, y, ask], ...under(70, 500, ...over, ...its)), [], `${over.join(', ')}, and far off, ${ask}`);
    }
    for (const below of [['Please use your invoice number as the reference when you pay'], ['Please use your invoice'], ['Thank you', 'Cheques payable to Ogden Plumbing'], ['Please pay by bank transfer']]) assert.deepEqual(bars(...to, ...under(70, 400, 'Thirty days', ...its, ...below)), [], `under them, ${below.join(', ')}`);
    assert.deepEqual(bars(...to, ...under(70, 400, 'Payable to', 'Account name', ...its), [300, 426, 'Ogden Plumbing']), [], 'the name beside it, in a table');
  });

  // 25 Dec 2026: payslips, refunds and Direct Debits have those headings too, and their own number under them was left bare
  it('goes over the sort code and account on a page that asks nobody to pay, whatever stands over them or under them', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code: 20-44-81', 'Account no: 63019427'];
    for (const over of ['Payment method: BACS', 'Your refund will be sent by BACS to:', 'Your payment details', 'Payment details', 'Bank details we hold for you', 'You will be paid by BACS into this account', 'Account name: Club Lloyds', 'Account name: Select', 'Payee: T Beddoes']) assert.deepEqual(bars(...to, ...under(70, 400, over, ...its)), ['20-44-81', '63019427'], over);
    for (const below of [['We will tell you before we change how', 'much or when you pay.'], ['Your NI number will show as the reference.']]) assert.deepEqual(bars(...to, ...under(70, 400, 'Direct Debit details', ...its, ...below)), ['20-44-81', '63019427'], below.join(' '));
    assert.deepEqual(bars(...to, ...under(560, 160, ...its), [70, 300, 'Dear Mrs Jones,'], [70, 900, 'To pay by cheque instead, see over']), ['20-44-81', '63019427', 'Mrs Jones,'], 'nor over the letter itself, as on a statement');
  });

  it('leaves where to pay on a letter about a Direct Debit that failed or ended', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code: 20-44-81', 'Account number: 63019427'];
    for (const [ask, ...over] of [['You can also pay by cheque', 'Your Direct Debit failed. Please pay by transfer:'], ['Cheques payable to Ogden Water', 'Your Direct Debit was sent back by your bank.', 'Please send £48.20 by 14 January 2027 to:'], ['Other ways to pay are over the page', 'You have stopped paying by Direct Debit.', 'You now need to send us £48.20 each month:'],
      ['Ways to pay', 'We will take 3 days to see it.'], ['How to pay', 'It is paid to your account in 3 days.'], ['Thank you', 'You pay by Direct Debit.', 'Your bank sent the last one back.', 'Please send us £48.20 to:'], ['Thank you', 'If you pay by Direct Debit, do nothing.', 'Send the rest to:']]) assert.deepEqual(bars(...to, ...under(70, 400, ...over, ...its), [70, 800, ask]), [], over.join(' '));
    assert.deepEqual(bars(...to, [70, 400, 'Ways to pay'], [70, 440, 'Direct Debit'], [300, 440, 'You pay by Direct Debit each month'], [70, 480, 'Bank'], ...under(300, 480, ...its)), [], 'a row of its own, under one that says they pay by Direct Debit');
    // a long line is read only as far as it begins
    const lines = [...to, [70, 400, 'Your Direct Debit'], ...under(70, 426, ...its), [70, 800, 'You can also pay by cheque']].map(([left, y, text], i) => ({ left, right: left + text.length * 10, top: y - 15, bottom: y, em: 20, text, ...(i === 3 ? { long: true, right: 950 } : {}) }));
    assert.deepEqual(whoseOf(lines).numbers, [], '"Your Direct Debit for January could not be taken, so please send us £48.20 to:"');
  });

  it('leaves the account of whoever has one of their names, and goes over one in their own', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code: 20-44-81', 'Account number: 63019427'];
    for (const who of ['Account name: Jones Vets', 'Account name: Sarah Beddoes', 'Payee: Mr D Jones', 'Account name: Jones Building Supplies', 'Account name: Sarah Jones Dance Ltd']) assert.deepEqual(bars(...to, ...under(70, 400, 'How to pay', who, ...its)), [], who);
    for (const who of ['Account name: Mrs S Jones', 'Account holder: Sarah Jones', 'Payee: Mr T & Mrs S Jones']) assert.deepEqual(bars(...to, ...under(70, 400, 'Payment details', who, ...its), [70, 800, 'How to pay us back is over the page']), ['20-44-81', '63019427'], who);
  });

  it('leaves a firm\u2019s A/C, however it writes its sort code, and goes over their own account with it that stands over that', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW');
    for (const pay of [['S/C 20-44-81 A/C 63019427'], ['Sort: 20-44-81', 'A/C: 63019427'], ['Lloyds 20-44-81 A/C 63019427'], ['A/C 63019427 at Lloyds 20-44-81'], ['Lloyds Bank 20-44-81', 'A/C 63019427']]) assert.deepEqual(bars(...to, ...under(70, 400, 'Please pay by BACS', ...pay)), [], pay.join(', '));
    assert.deepEqual(bars(...to, [70, 300, 'Quote a/c 4412345 when you ring'], [70, 400, 'Please pay by BACS']), ['4412345']);
    for (const own of ['Account reference: 71234567', 'Account number 71234567', 'Your account number: 71234567']) for (const last of ['Account number: 63019427', 'Bank account 63019427']) assert.deepEqual(bars(...to, ...under(70, 400, 'How to pay by bank transfer', own, 'Sort code: 20-44-81', last)), ['71234567'], `${own}, ${last}`);
    assert.deepEqual(bars(...to, ...under(70, 400, 'Bank giro credit', 'Account number 71234567', 'Sort code 20-44-81', 'Please pay by cheque or cash')), ['71234567'], 'on a slip that only asks under them');
  });

  it('goes over their own sort code and account under words that say so, or by their name, whatever stands under them', () => {
    const to = under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code 20-44-81', 'Account number 63019427'], theirs = ['20-44-81', '63019427'], pay = 'Please pay by bank transfer';
    for (const over of [['Your bank details'], ['The account we will pay into'], ['We pay your pension into'], ['Payment details', 'We will pay you by BACS into'], ['Your Direct Debit'], ['Bank details', 'Account name: Mr K Ogilvie'], ['Money was paid into your account']]) for (const below of [[], [pay], ['When you pay us, say who you are']]) assert.deepEqual(bars(...to, ...under(70, 400, ...over, ...its, ...below)), theirs, [...over, ...below].join(', '));
    assert.deepEqual(bars(...to, ...under(70, 400, 'Bank details', ...its, 'Account name: Mr K Ogilvie')), theirs, 'his name under them');
    assert.deepEqual(bars(...to, ...under(70, 400, 'Bank details', 'Account name', ...its), [300, 426, 'Mr K Ogilvie']), theirs, 'and beside it');
    for (const below of [['To pay by cheque instead, see over'], ['To pay by 14 January 2027'], ['You pay by Direct Debit'], ['Thank you', 'for being with us', 'for so long', 'and to the end', pay]]) assert.deepEqual(bars(...to, ...under(70, 400, 'Your statement', ...its, ...below)), theirs, below.join(', '));
    assert.deepEqual(bars(...to, ...under(70, 400, 'Account name: Everyday Saver', ...its)), theirs, 'what kind of account it is is no firm');
  });

  it('goes over a number and a date of birth on one line, each by itself', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW');
    assert.deepEqual(bars(...to, [70, 300, 'NHS No: 943 476 5919 DOB: 03/03/1950']), ['943 476 5919', '03/03/1950']);
    assert.deepEqual(bars(...to, [70, 300, 'NHS No 943 476 5919 DOB 03/03/1950']), ['943 476 5919', '03/03/1950']);
    assert.deepEqual(bars(...to, [70, 300, 'Re: Mrs Sarah Jones DOB: 03/03/1950']), ['03/03/1950']);
    assert.deepEqual(bars(...to, [70, 300, 'Re: Mrs Sarah Jones (D.O.B. 3 March 1950)']), ['3 March 1950)']);
    for (const text of ['Children (born 01/09/2022 to 31/08/2023)', 'For men born 6 April 1951 or later', '(order no 44123)', '(your ref 44123)']) assert.deepEqual(bars(...to, [70, 300, text]), [], text);
    for (const after of ['14/01/2027 10.40am', '0300 200 3300', '14 January 2027']) for (const born of ['03/03/1950', '3 March 1950', '03 / 03 / 1950']) assert.deepEqual(bars(...to, [70, 300, `DOB: ${born} ${after}`]), [born], `only the day they were born, and not ${after}`);
    assert.deepEqual(bars(...to, [70, 300, 'ACCOUNT NO: 7004418236 TEL: 0300 200 3300']), ['7004418236'], 'and never the number to ring after it');
    assert.deepEqual(bars(...to, [70, 300, 'ACCOUNT NO 7004418236 TEL 0300 200 3300'], [70, 340, 'INVOICE NO: 40021 DUE: 14/01/2027']), ['7004418236', '40021']);
  });

  it('goes over every number on a line of them, whatever the short label before each', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW');
    for (const [text, ...its] of [['Hospital No: K123456 NHS: 943 476 5919', 'K123456', '943 476 5919'], ['Ref: 4412345 NI: QQ123456C', '4412345', 'QQ123456C'], ['Patient ID: 4412345 CHI: 0303501234', '4412345', '0303501234'], ['Case no: 44123 PCN: HD12345678', '44123', 'HD12345678'], ['Case ref: 44123 VRM: AB12 CDE', '44123', 'AB12 CDE'],
      ['Policy no: 4412345 REG: AB12 CDE', '4412345', 'AB12 CDE'], ['Tenancy ref: 44123 UPRN: 100023456789', '44123', '100023456789'], ['Ref: AB/12 NHS: 943 476 5919', '943 476 5919'], ['NHS No: 943 476 5919 DOB: 03/03/1950 MRN: K123456', '943 476 5919', '03/03/1950', 'K123456']]) assert.deepEqual(bars(...to, [70, 300, text]), its, text);
    for (const text of ['Ref 44123 FAO: 0300 123 4567', 'Ref: 44123 GP: 01632 960118', 'Ref: 44123 DUE: 14/01/2027', 'Ref: 44123 AMT: 1051.86']) assert.deepEqual(bars(...to, [70, 300, text]), ['44123'], text);
  });

  it('covers an address with a date or a time read into it', () => {
    for (const lines of [['14 Larkspur Close 14 January 2027', 'Harrowdene'], ['14 Larkspur Close Date: 14/01/2027', 'Harrowdene'], ['14 Larkspur Close', 'Harrowdene 14 January 2027'], ['4.12 Skyline Tower', 'Quay Street'], ['Flat 3, 12 March', 'Harbour Road'], ['5 April', 'Marina Way'], ['10 a.m. Court', 'Harrowdene'], ['Sunday, 4 The Green', 'Harrowdene']]) {
      for (const [who, dear] of [['Mrs Sarah Jones', 'Dear Customer,'], ['Sarah Jones', 'Dear Customer,']]) assert.deepEqual(blacked(...under(70, 100, who, ...lines, 'HD3 9LP'), [70, 300, dear], [70, 900, 'Thank you']), [who, ...lines, 'HD3 9LP'], [who, ...lines].join(', '));
    }
    assert.deepEqual(blacked(...under(70, 100, 'Mrs Sarah Jones', '14 Larkspur Close 14 January 2027', 'Harrowdene'), [70, 300, 'Dear Customer,']), ['Mrs Sarah Jones', '14 Larkspur Close 14 January 2027', 'Harrowdene'], 'and with no postcode');
  });

  it('leaves a day and a time that stand under a name, set as an address is, and covers the address that does', () => {
    const who = 'Mrs Dilys Pemberton', dear = [70, 500, 'Dear Mrs Pemberton,'], when = [['Monday 14 June 2027', '10.40am'], ['14 June 2027', '10:40'], ['Mon 14 June', 'at 10.40', 'Eye Clinic'], ['14/06/2027', '2pm to 4pm'], ['Tuesdays', '9.30 am'], ['June 2027', 'Friday, 2nd July']];
    for (const lines of when) {
      assert.deepEqual(blacked(...under(70, 100, who, ...lines), dear), [who, 'Mrs Pemberton,'], lines.join(', '));
      assert.deepEqual(blacked(...under(70, 100, who, ...lines, 'Marsh Clinic, Harrowdene HD3 9LP'), dear), [who, 'Mrs Pemberton,'], `${lines.join(', ')}, and where the clinic is`);
      assert.deepEqual(blacked(...under(70, 100, who, '14 Larkspur Close', 'Harrowdene', ...lines), dear), [who, '14 Larkspur Close', 'Harrowdene', 'Mrs Pemberton,'], `after the address, ${lines.join(', ')}`);
    }
    for (const road of ['3 Mayfield Road', '10 Junction Road', '14 March Road', 'Friday Street', 'Sunday House', '21 Augusta Mews']) assert.deepEqual(blacked(...under(70, 100, who, road, 'Harrowdene'), dear), [who, road, 'Harrowdene', 'Mrs Pemberton,'], road);
  });

  it('does not take the CHI of a Scottish patient\u2019s number for Hi, and black out every label that says Number', () => {
    const page = [...under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), [70, 300, 'CHI Number: 0303501234'], [70, 340, 'Phone Number: 0300 200 3300'], [70, 380, 'Reference Number: AB/2214/09']];
    assert.deepEqual(blacked(...page).slice(3), ['0303501234', 'AB/2214/09']);
    assert.deepEqual(blacked([70, 100, 'Hi Tomasz,'], [70, 200, "'Dear Tomasz,"]), ['Tomasz,', 'Tomasz,'], 'and Hi is a greeting still');
    assert.equal(whoseOf([[70, 100, 'CHI Number: 0303501234']].map(([left, y, text]) => ({ left, right: left + 220, top: y - 15, bottom: y, em: 20, text }))), null, 'nor is it a letter to anybody by that');
  });

  it('knows a Scottish patient\u2019s number that begins as a phone number does, and an A/C', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW');
    for (const [text, its] of [['CHI: 0303501234', '0303501234'], ['CHI 030350 1234', '030350 1234'], ['CHI: 2112501234', '2112501234'], ['A/C 73829104', '73829104'], ['A/C No: 73829104', '73829104'], ['Please quote A/C 73829104', '73829104']]) assert.deepEqual(bars(...to, [70, 300, text]), [its], text);
    assert.deepEqual(bars(...to, [70, 300, 'CHI'], [420, 300, '0303501234']), ['0303501234'], 'beside it');
    for (const text of ['CHI 0131 536 1000', 'CHI: 0303 123 1113', 'A/C 0300 200 3300', 'A/C £1,051.86', 'A/C 1051.86', 'A/C 14/01/2027', 'A/C 12,570']) assert.deepEqual(bars(...to, [70, 300, text]), [], text);
    assert.deepEqual(bars(...to, [70, 300, 'You pay by Direct Debit'], [70, 326, 'Sort code 20-44-81 A/C 63019427']), ['20-44-81', '63019427']);
    for (const pay of [['Sort code 20-44-81', 'A/C 63019427'], ['Sort code 20-44-81 A/C 63019427'], ['Sort code: 20-44-81', 'Acc no: 63019427']]) assert.deepEqual(bars(...to, ...under(70, 300, 'How to pay', 'By bank transfer to Ogden Water', ...pay)), [], `a firm's own: ${pay}`);
  });

  it('goes over their own email address where it holds their name, and never a firm\u2019s', () => {
    const to = under(70, 100, 'Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP');
    for (const it of ['dilys.pemberton@gmail.com', 'd.pemberton52@btinternet.com', 'dilyspemberton@hotmail.co.uk', 'pembertond@example.com', 'dpemberton@example.net']) {
      assert.deepEqual(bars(...to, [70, 300, it]), [it], it);
      assert.deepEqual(bars(...to, [70, 300, `Email: ${it}`], [70, 340, 'Ogden Water, ogdenwater@gmail.com']), [it], `Email: ${it}`);
    }
    for (const it of ['help@ogdenwater.example', 'dilys@ogdenwater.example', 'dilys@ogdenw.example', 'pemberton@example.com', 'pemberton@harrowdene.gov.uk', 'dilys.pemberton@nhs.net', 'dilys.ogden@gmail.com', 'pembertons@example.com', 'info@pemberton.example']) assert.deepEqual(bars([70, 40, 'Ogden Water'], ...to, [70, 300, `Email: ${it}`], [70, 340, it]), [], it);
    assert.deepEqual(bars(...to, [70, 300, 'Write to dilys.pemberton@gmail.com']), [], 'in the middle of a sentence it may be anybody\u2019s');
    assert.deepEqual(bars(...under(70, 100, 'Mr Bill Grant', '3 Chapel Row', 'TY4 9PW'), ...under(70, 300, 'billing@example.com', 'grants@example.com', 'bill.team@example.com')), [], 'nor one with a word that begins as their name does');
    assert.deepEqual(blacked([70, 300, 'dilys.pemberton@gmail.com']), [], 'on a page that is to nobody, nothing');
  });

  it('knows a home in School Lane, Bank Street or Water Lane, with no Mrs and Dear Customer, and leaves a firm in one', () => {
    const roads = ['14 School Lane', '9 Bank Street,', '3 Water Lane', '27 College Road', 'Flat 2, 8 Hospital Road'], letter = [[70, 40, 'Harrowdene Water'], ...under(500, 60, 'PO Box 41', 'Harrowdene', 'HD1 4QT')], rest = [[70, 500, 'Dear Customer,'], [70, 900, 'Thank you']];
    for (const road of roads) {
      const theirs = ['Sarah Jones', road, 'Harrowdene', 'HD3 9LP'];
      assert.deepEqual(blacked(...letter, ...under(70, 250, ...theirs), ...rest), theirs, road);
      for (const firm of [under(70, 60, 'Ogden Plumbing', road, 'Harrowdene', 'HD3 9LP'), [[70, 40, 'OGDEN PLUMBING LTD'], ...under(70, 120, 'Ogden Plumbing', road, 'Harrowdene', 'HD3 9LP')], [[70, 40, 'Kingfisher Services'], ...under(500, 100, 'Sam Ogden', road, 'Harrowdene', 'HD3 9LP', 'Tel 01632 960118')]]) {
        assert.deepEqual(blacked(...firm, ...rest), [], `a firm in ${road}`);
        assert.deepEqual(blacked(...firm, ...under(70, 300, 'Tom Beddoes', '11 Osier Walk', 'CB25 7GY'), ...rest), ['Tom Beddoes', '11 Osier Walk', 'CB25 7GY'], `a firm in ${road}, and whoever it wrote to`);
      }
    }
  });

  it('leaves the place they are to go to, or write to, in Hospital Road or School Lane, beside their own address', () => {
    const theirs = ['Sarah Jones', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'], head = [70, 40, 'Harrowdene NHS Trust'], foot = [70, 1000, 'Thank you'];
    for (const place of [['Jubilee Health Hub', '2 Hospital Road'], ['Scout Hut', '14 School Lane'], ['Meter Readings', '9 Bank Street'], ['Tom Ogden', '1 Water Lane']]) for (const [x, y] of [[70, 440], [560, 200]]) for (const dear of [[], [[70, 330, 'Dear Patient,']]]) {
      assert.deepEqual(blacked(head, ...under(70, 180, ...theirs), ...dear, ...under(x, y, ...place, 'Harrowdene', 'HD1 4QT'), foot), theirs, `${place.join(', ')} at ${x}, ${y}`);
      assert.deepEqual(blacked(head, [70, 330, 'Dear Patient,'], ...under(70, 440, ...place, 'Harrowdene', 'HD1 4QT'), foot), [], 'nor where theirs could not be read');
    }
  });

  it('never goes over what the letter is about: a number to ring, a day, a sum or an hour, however it is written and whatever stands before it', () => {
    const about = ['0300 200 3300', '03002003300', '(01632) 960118', '020 7946 0018', '0800 1111', '08001111', '+44 (0)1632 960118', '0044 1632 960118', '0300 200 3300 0300 200 3310', '18001 0345 300 3949', '07700 900123', '105', '1-800-555-0123',
      '14 January 2027', '14th Jan 27', '14/01/2027', '14.1.27', '14 01 2027', '2027-01-14', '14JAN2027', '1st April', '28 days', '2026/27', '2026 to 2027', '£1,051.86', '1051.86', 'E96.14', '96.14DR', '12,570', '3 x £35.00', '24.9%',
      '8.30am to 5pm', '09:00 - 17:00', '0900-1700', '0900 1700', '10.40am', 'Mon-Fri 0900-1700', '24 hours'];
    const before = ['Tel', 'Telephone number', 'Our phone number is', 'Customer service number', 'Customer services', 'Account enquiries', 'Booking number', 'Out of hours number', 'Claims number', 'Payment number', 'Pay by', 'Payment due', 'Bill date', 'Invoice',
      'Penalty charge', 'Council tax number', 'Contract ends', 'Number to call', 'Text number', 'Case worker number', 'Officer’s number', 'School number', 'Ref', 'Amount due', 'Lines open', 'Appeal by', 'Vehicle', 'Card', 'A/C', 'CHI', ''];
    // Under or beside a box for a number of theirs that is empty, too.
    const theirs = ['Account number', 'Customer number', 'National Insurance number', 'Your reference', 'Policy number', 'Penalty charge number'];
    const to = under(70, 100, 'Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'), wrong = [];
    for (const it of about) for (const word of [...before, ...theirs]) for (const [how, ...more] of [['on its line', [70, 400, `${word} ${it}`.trim()]], ['beside it', [70, 400, word || 'Us'], [420, 400, it]], ['under it', [70, 400, word || 'Us'], [70, 426, it]]]) {
      if (how === 'on its line' && theirs.includes(word)) continue;
      const got = blacked(...to, ...more); if (got.length !== 4) wrong.push(`${word} ${it}, ${how}: ${got.slice(4)}`);
    }
    assert.deepEqual(wrong, []);
  });

  it('goes over the name wherever else a short line says it, and over nothing for a name with nothing in it', () => {
    assert.deepEqual(blacked(...under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW'), [70, 300, 'Dear Mr Ogilvie,'], [70, 800, 'Name: Mr Kenneth Ogilvie'], [70, 850, 'If you pay by the month'], [70, 900, "Mr Ogilvie's meter"]), ['Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW', 'Mr Ogilvie,', 'Mr Kenneth Ogilvie', "Mr Ogilvie's"]);
    assert.deepEqual(blacked(...under(70, 100, 'Dear Parent or Carer,', 'If you pay by the month', '- and -', '12 / 14')), []);
  });

  // found by the testers on 24 Dec 2026: the back of a bill, with only their name in its corner, was left as it was
  it('goes over their name and numbers on a page that says nothing of whose it is, once another page of the letter has', () => {
    const lined = (...page) => page.map(([left, y, text]) => ({ left, right: left + text.length * 10, top: y - 15, bottom: y, em: 20, text, at: [...text].flatMap((one, i) => (one === ' ' ? [] : [left + i * 10])) }));
    const front = whoseOf(lined(...under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW'), [70, 300, 'Account number 7004418236'], [70, 340, 'To pay £96.14 by 14 January 2027']));
    const back = [[70, 60, 'Kenneth Ogilvie'], [600, 60, 'Page 2 of 2'], [70, 140, 'How to pay'], [70, 180, 'Ring 0345 835 1111 and quote 7004418236'], [70, 220, 'Meter number G4K00982651'], [70, 900, 'Ogden Water, 9 Marsh Lane'], [70, 926, 'Harrowdene'], [70, 952, 'HD3 9LP']];
    assert.equal(whoseOf(lined(...back)), null);
    const { address, dear, numbers } = whoseOf(lined(...back), front.to), at = (bars) => bars.map(({ left, bottom }) => [Math.round((left + 5) / 10) * 10, Math.round(bottom) - 6]);
    assert.deepEqual([at(address), dear, at(numbers)], [[[70, 60]], [], [[360, 180], [200, 220]]], 'his name, his account and his meter: never the number to ring, or where the firm is');
  });

  // found on 25 Dec 2026: what is owed, and when to be at the hospital, stood under the name on page two and went black as if it were the address
  it('goes over the name alone on another page, and over what stands under it only from a house or a postcode on', () => {
    const lined = (...page) => page.map(([left, y, text]) => ({ left, right: left + text.length * 10, top: y - 15, bottom: y, em: 20, text, at: [...text].flatMap((one, i) => (one === ' ' ? [] : [left + i * 10])) }));
    const front = whoseOf(lined(...under(70, 100, 'Mrs A Holloway', '5 Elm Row', 'Harrowdene', 'HD3 9LP'), [70, 300, 'Account number 7004418236']));
    const black = (...page) => {
      const lines = lined(...under(70, 60, ...page), [70, 500, 'How to pay']), { address, dear, numbers } = whoseOf(lines, front.to), bars = [...address, ...dear, ...numbers];
      return lines.filter(({ left, right, bottom }) => bars.some((bar) => bar.bottom > bottom && bar.top < bottom - 5 && bar.left < right && bar.right > left)).map(({ text }) => text);
    };
    const NAME = 'Mrs A Holloway';
    assert.deepEqual(black(NAME, 'Account 7004418236', 'Amount due £142.60', 'Pay by 19 January 2027'), [NAME, 'Account 7004418236']);
    for (const under of [
      ['Tuesday 12 January 2027', '8.30am', 'Ward 12', 'Ring 0113 496 0000'], ['Room 4', 'Ward 12', '9 am'], ['Appointment', 'Eye clinic', 'Tuesday'], ['8 nights', 'Seaview Hotel', 'Paid'],
      ['2 Tablets a day', 'With food'], ['Amount due £142.60', 'Pay by 19 January 2027', 'Elm House', 'HD3 9LP']
    ]) assert.deepEqual(black(NAME, ...under), [NAME], under.join(', '));
    assert.deepEqual(black(NAME, '14 Mill Lane', 'Thornbury', 'Amount due £142.60', 'Pay by 19 January'), [NAME, '14 Mill Lane', 'Thornbury']);
    for (const home of [['Flat 2', '14 Mill Lane', 'Newcastle upon Tyne'], ['The Old Rectory', '3 Church Lane', 'Ashby'], ['14 Mill Lane', 'Thornbury', 'BS35 2AB']]) assert.deepEqual(black(NAME, ...home), [NAME, ...home]);
  });

  it('is told on the device: nothing here is asked for or sent', () => {
    assert.doesNotMatch(readFileSync(new URL('../site/js/whose.js', import.meta.url), 'utf8'), /import |fetch\(|XMLHttpRequest/);
  });
});
