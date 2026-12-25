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

  // two readers, 25 Dec 2026: a line that only says how somebody pays, "You pay by Direct Debit", or that they will be paid, left their own sort code and account bare
  it('goes over their own sort code and account where the line over them says it is theirs, or their name is on it, and nothing asks for money', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), own = ['Sort code 20-44-81', 'Account number 63019427'], theirs = ['20-44-81', '63019427'], says = [70, 300, 'We will pay you by bank transfer.'];
    for (const over of [['Your bank details'], ['Your bank account:'], ['The account you gave us is:'], ['Bank details we hold for you'], ['We will pay £312.40 into your account'], ['Money was paid into your account'], ['Your Direct Debit'], ['We will take £96.14 from your bank'], ['The account we take it from'], ['We pay you by BACS'],
      ['We pay your pension into'], ['Your bank details', 'Marlow Vale Bank'], ['We have paid £20.00 into your bank account', 'on 14 January 2027'], ['Money goes to', 'Account name: Mrs S Jones'], ['Money goes to', 'Account holder: Sarah Jones'], ['Money goes to', 'Account name: Mr T & Mrs S Jones']]) assert.deepEqual(bars(...to, says, ...under(70, 400, ...over, ...own)), theirs, over.join(', '));
    assert.deepEqual(bars(...to, [70, 300, 'You pay by Direct Debit'], ...under(70, 400, 'Your Direct Debit', ...own)), theirs, 'how they pay asks for nothing');
    assert.deepEqual(bars(...to, says, ...under(70, 400, 'Money goes to', ...own, 'Account holder'), [300, 478, 'Mrs S Jones']), theirs, 'their name beside it, under them');
    assert.deepEqual(bars(...to, says, ...under(70, 400, 'Your bank account', 'Sort code 20-44-81, account 63019427')), ['20-44-81,', '63019427'], 'and both on one line');
    assert.deepEqual(bars(...to, says, ...under(70, 400, 'Your bank details', ...own), ...under(70, 600, 'Ours', 'Sort code 20-55-55', 'Account number 40112233')), theirs, 'and never the firm\u2019s, on the same page');
    assert.deepEqual(bars(...to, says, ...under(70, 400, 'Your bank details', ...own), ...under(400, 400, 'Ours', 'Barclays 20-55-55', 'Account number 40112233')), theirs, 'nor in a column beside it');
  });

  it('leaves a sort code and account that are less surely theirs, or stand on a page that asks for money, as they are', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code 20-44-81', 'Account number 63019427'], says = [70, 300, 'You pay by Direct Debit.'];
    for (const ask of ['How to pay', 'Other ways to pay are over the page', 'Please pay £48.20', 'Amount due £48.20', 'You owe £48.20', 'Your rent arrears', 'You can pay us by cheque', 'Invoice 40021', 'Your water bill', 'Your rent from 1 March', 'Send it by standing order', 'If you do not pay by Direct Debit']) assert.deepEqual(bars(...to, [70, 300, ask], [70, 330, says[2]], ...under(70, 400, 'Your bank details', ...its)).filter((one) => one !== '40021'), [], ask);
    for (const over of [['Bank details'], ['Payment details'], ['BACS'], ['Ogden Plumbing', 'HSBC'], ['Send £48.20 to:'], ['Your Direct Debit was stopped'], ['Your Direct Debit', 'Send the rest to'], ['It has not been paid into your account'], ['When we pay you'], ['Put money into your account'], ['Money can be sent from your bank account:'], ['We will take it from your wages'],
      ['We pay your rent to'], ['We will transfer your debt'], ['We paid you £41.20 by mistake'], ['Check your bank account details'], ['Your bank details', 'Account name: Ogden Plumbing'], ['Account name: Jones Vets'], ['Account name: Mr D Jones'], ['Account name: S Jones'], ['Account name: Mrs Jones'], ['Account name: Sarah Beddoes'], ['Account name: Sarah Jones Dance Ltd'],
      ['Your bank details', 'one', 'two', 'three', 'four']]) assert.deepEqual(bars(...to, says, ...under(70, 400, ...over, ...its)), [], over.join(', '));
    assert.deepEqual(bars(...to, says, [70, 400, 'Your Direct Debit'], ...under(400, 400, 'By transfer', ...its)), [], 'in a column beside it');
    assert.deepEqual(bars(...to, says, [70, 400, 'Your bank details'], [70, 426, 'Bank'], ...under(200, 426, ...its)), [], 'in a row with a name of its own');
  });

  // six letters in twenty-one that gave a firm's bank had the bar over it, and whoever was to pay could not see where (25 Dec 2026)
  it('leaves a firm\u2019s bank where the line over it asks to be paid in other words, and still goes over theirs', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), its = ['Sort code 20-44-81', 'Account number 63019427'];
    for (const over of [['Our bank details are:'], ['Our bank details are:', 'Tideway Homes'], ['Please send it to our client account:'], ['My bank details are still the same'], ['Make payment to:', 'Ogden Plumbing'], ['Pay £48.20 to:'], ['Or pay:'], ['Deposit of £600.00 to book the work'], ['To pay by BACS']]) assert.deepEqual(bars(...to, ...under(70, 400, ...over, ...its)), [], over.join(', '));
    for (const over of [['We will send your refund to:'], ['Payments will be made to:'], ['You have asked to be paid into:'], ['Your deposit of £600.00 will be returned to:'], ['You owe us £48.20', 'We will collect it from:'], ['Standing order to Hollow Vale Council from:'], ['You owe us £48.20', 'Account name: Mrs S Jones'], ['Our records show:'],
      // money that comes to them, and what a bank says of its own accounts (a checker, 25 Dec 2026)
      ['HMRC will pay £312.40 to:'], ['The Council will pay £92.40 a week to:'], ['We will make your payment to:'], ['We are making a payment of £1,240.00 to:'], ['We make payments every 4 weeks to:'], ['Your deposit of £600.00 will be repaid to:'], ['Deposit due to you: £600.00'], ['Paid by Faster Payment'], ['A refund of £82.50 by Faster Payment'],
      ['Our payment to you goes by Bank Giro Credit to:'], ['Pay method:'], ['Please pay my pension into this account:'], ['You will pay £48.20 a month'], ['Thank you for opening our Everyday Current Account'], ['Online Banking: www.example.com'], ['Bank Giro Credit'], ['You owe us £48.20'], ['Welcome to our Current Account'], ['You have moved to our Reward account'], ['£1,240.00 has been sent from our account to:'], ['Invoice 4412 £240.00']]) assert.deepEqual(bars(...to, ...under(70, 400, ...over, ...its)), ['20-44-81', '63019427'], over.join(', '));
  });

  it('goes over a number called by both words, and an account of theirs with a colon after it', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW');
    for (const [said, its] of [['Customer Reference Number: ', '44120981773'], ['Tenancy reference number ', '40092217'], ['Rent account: ', '1100284'], ['Mortgage account: ', '7044-118820-3'], ['Council Tax account: ', '441209-77'], ['Savings account: ', '30114482']]) assert.deepEqual(bars(...to, [70, 400, `${said}${its}`]), [its], said);
    for (const said of ['Current 1204412', 'Current account interest 2.10', 'Council Tax account: 0345 734 5345 (8am-6pm)', 'Rent account: 01632 441209/441210', 'Rent account summary 2027', 'Savings 1200', 'Current year 2027', 'Payment 12 of 48']) assert.deepEqual(bars(...to, [70, 400, said]), [], said);
  });

  // a second checker, 25 Dec 2026: a landlord's own "Current account", a solicitor's client account and a council's list of who to ring went black, and a number that ends "/2", or a baby's birthday, did not
  it('leaves a firm\u2019s current or client account and a number to ring, and covers a number with an ending and a birthday under a name', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW');
    for (const page of [['How to pay', 'Sort code: 20-55-55', 'Current account: 40112233'], ['Please send \u00a31,412.60 by bank transfer to:', 'Marsh & Vane LLP', 'Client Account: 40112233', 'Sort Code: 20-55-55'],
      ['Rent account: 020 7946 0018, 8am-6pm', 'Repairs account: 0300 1234 567', 'Council Tax account: (01632) 441209', 'Council Tax account: 0345 734 5345, 8am-6pm', 'Rent account: 0345 734 5347 8am to 6pm', 'Savings account: 0345 734 5347, 24 hours']]) assert.deepEqual(bars(...to, ...under(70, 400, ...page)), [], page[0]);
    assert.deepEqual(bars(...to, [70, 400, 'Rent account'], [330, 400, '0345 734 5347, 8am-6pm'], [70, 426, 'Repairs'], [330, 426, '0345 734 5348']), []);
    for (const [said, its] of [['Account number: ', '0441209811/2'], ['Council Tax account number: ', '0120441209/01'], ['Policy number: ', '0412098114/03'], ['Water account: ', '0441209811/01'], ['Client account no: ', '4412098114']]) assert.deepEqual(bars(...to, ...under(70, 400, `${said}${its}`, 'Sort code: 20-55-55')).slice(0, 1), [its], said);
    assert.deepEqual(bars(...to, ...under(70, 400, 'Please pay \u00a3284.10 by 14 January', 'Sort code: 20-55-55', 'Account number: 40112233', 'Account reference: 7100442918')), ['7100442918']);
    const block = (day) => blacked(...under(70, 100, 'Miss Ava Whitlock', day, '14 Larkspur Close', 'HD3 9LP')).length, year = new Date().getFullYear();
    for (const [day, many] of [['3 May 2024', 4], ['14/02/36', 4], [`Tuesday 3 May ${year}`, 3], [`3 May ${year}`, 3], [`3 May ${year + 1}`, 3]]) assert.equal(block(day), day === '3 May 2024' && year < 2026 ? 3 : many, day);
  });

  it('covers nothing less on a letter that asks for money, wherever their own number with the firm stands beside its bank', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), firm = ['Sort code: 20-44-81', 'Account number: 63019427'];
    for (const [its, ...page] of [['RNT4412098', 'How to pay', 'Acc no: RNT4412098', 'Sort code: 20-44-81'], ['0044120981', 'Please pay by bank transfer', 'Acct No 0044120981'], ['441209-77', 'Pay us by bank transfer', 'Acc No: 441209-77'], ['44120981', 'How to pay', 'Account number 44120981', 'Ogden Water', ...firm.slice(0, 1)],
      ['4412098114', 'Pay by bank transfer', 'Acct no 4412098114'], ['77120044', 'Mortgage arrears', 'Account no: 77120044', 'Pay by transfer to', ...firm], ['44120981', 'Customer A/C No: 44120981', 'How to pay', ...firm], ['10044821', 'A/C No: 10044821', 'Please pay by bank transfer'], ['81234409', 'You chose to pay by Direct Debit', 'Account number: 81234409', 'Sort code: 40-22-19']]) assert.deepEqual(bars(...to, ...under(70, 400, ...page)), [its], page.join(', '));
    // and the firm\u2019s own stays bare: a council\u2019s, an energy firm\u2019s, a plumber\u2019s
    for (const page of [['Unless you pay by Direct Debit', ...firm], ['You now pay by Direct Debit', 'You still owe £48.20', ...firm], ['We will transfer your debt to an agency', ...firm], ['Repay the £41.20 we paid you', 'How to pay', ...firm], ['Pay by BACS', 'S/C 20-44-81', 'A/C 63019427'], ['BACS: Barclays 20-45-45 A/C 40112233'], ['Bank details for a transfer', 'Sort 20-45-45', 'A/C: 40112233']]) assert.deepEqual(bars(...to, ...under(70, 400, ...page)), [], page.join(', '));
    assert.deepEqual(bars(...to, ...under(560, 100, 'Bank details', ...firm), [70, 300, 'Dear Mrs Jones,'], [70, 500, 'Pay by bank transfer']), ['Mrs Jones,'], 'nor over "Dear", as on a debt collector\u2019s letter');
  });

  it('goes over a number and a date of birth on one line, each by itself, and a number straight after it', () => {
    const to = under(70, 100, 'Mrs Delyth Prosser', '3 Chapel Row', 'TY4 9PW');
    for (const [text, ...its] of [['NHS No: 943 476 5919 DOB: 03/03/1950', '943 476 5919', '03/03/1950'], ['NHS No 943 476 5919 DOB 03/03/1950', '943 476 5919', '03/03/1950'], ['NHS No: 702 334 9918 DOB: 21/09/1979 Hosp No: R448120', '702 334 9918', '21/09/1979', 'R448120'], ['Re: Mrs Delyth Prosser DOB: 03/03/1950', '03/03/1950'],
      ['Re: Mrs Delyth Prosser (D.O.B. 3 March 1950)', '3 March 1950'], ['DOB 03/03/1950 441 209 8877', '03/03/1950 441 209 8877'], ['Date of birth 3 March 1950 441 209 8878', '3 March 1950 441 209 8878'], ['Born 03.03.1950 4412098879', '03.03.1950 4412098879'], ['Mrs Delyth Prosser DOB 03/03/1950 4412098877', '03/03/1950', '4412098877'],
      ['DOB: 03/03/1950 - 4412098877', '03/03/1950', '4412098877'], ['DOB 03/03/1950 (4412098877)', '03/03/1950', '4412098877'], ['Prosser DOB 03/03/50 0303501234', '03/03/50', '0303501234']]) assert.deepEqual(bars(...to, [70, 300, text]), its, text);
    for (const after of ['0300 200 3300', '01204523456', '14/01/2027', '- 14 January 2027', '0900 1700', '10.40am']) assert.deepEqual(bars(...to, [70, 300, `Delyth DOB: 03/03/1950 ${after}`]), ['03/03/1950'], after);
    for (const text of ['Child DOB 01/09/2022 to 31/08/2023', 'Child DOB 01/09/2022 - 31/08/2023', 'Children (born 01/09/2022 to 31/08/2023)', '(order no 44123)']) assert.deepEqual(bars(...to, [70, 300, text]), [], text);
  });

  it('knows a Scottish and a Northern Irish patient\u2019s number, and does not take CHI for Hi', () => {
    const to = under(70, 100, 'Mrs Sarah Jones', '3 Chapel Row', 'TY4 9PW'), rest = [[70, 340, 'Phone Number: 0300 200 3300'], [70, 380, 'Reference Number: AB/2214/09']];
    for (const label of ['CHI Number:', 'CHI No:', 'CHI number']) assert.deepEqual(blacked(...to, [70, 300, `${label} 0303501234`], ...rest).slice(3), ['0303501234', 'AB/2214/09'], label);
    assert.deepEqual(blacked([70, 100, 'NHS Strathbrae'], [70, 300, 'CHI Number: 0303501234'], ...rest), ['0303501234', 'AB/2214/09'], 'and a page with no more than that on it is a letter to somebody still');
    assert.deepEqual(blacked([70, 40, 'NHS Strathbrae'], ...under(70, 150, 'Patient No: 441209', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'), [70, 300, 'CHI No: 0303501234'], [70, 340, 'Phone No: 0300 200 3300']), ['Patient No: 441209', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP', '0303501234'], 'and an address whose name could not be read is found by it still');
    assert.deepEqual(blacked([70, 100, 'Hi Tomasz,'], [70, 200, "'Dear Tomasz,"]), ['Tomasz,', 'Tomasz,'], 'and Hi is a greeting still');
    assert.deepEqual(blacked(...under(70, 100, 'Chi Wong', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'), [70, 300, 'CHI: 1503620456']).at(-1), '1503620456', 'on a letter to Chi Wong');
    for (const [text, its] of [['CHI: 0303501234', '0303501234'], ['CHI 030350 1234', '030350 1234'], ['CHI: 2112501234', '2112501234'], ['H&C Number: 341 220 9987', '341 220 9987'], ['Your H and C No. 3412209987', '3412209987']]) assert.deepEqual(bars(...to, [70, 300, text]), [its], text);
    for (const [label, its] of [['CHI', '0303501234'], ['CHI Number', '0303501234'], ['H&C Number', '341 220 9987']]) for (const at of [[420, 300], [70, 326]]) assert.deepEqual(bars(...to, [70, 300, label], [...at, its]), [its], `${label}, beside it or under it`);
    for (const text of ['CHI: 0303 123 1113', 'CHI: 14/01/2027', 'H&C taps £84.50', 'H & C pipes 0300 200 3300']) assert.deepEqual(bars(...to, [70, 300, text]), [], text);
  });

  it('leaves a day and a time that stand under a name, set as an address is, and covers all else that stands there', () => {
    const who = 'Mrs Dilys Pemberton', dear = [70, 500, 'Dear Mrs Pemberton,'];
    for (const [when, ...rest] of [[['Monday 14 June 2027', '10.40am']], [['14 June 2027', '10:40']], [['Mon 14 June', 'at 10.40'], 'Eye Clinic'], [['14/06/2027', '2pm to 4pm']], [['Tuesdays', '9.30 am']], [['Tuesday 9 March 2027', '14.20'], 'Ward 7']]) assert.deepEqual(blacked(...under(70, 100, who, ...when, ...rest), dear), [who, ...rest, 'Mrs Pemberton,'], when.join(', '));
    for (const lines of [['3 Mayfield Road', 'Harrowdene'], ['14 March Road', 'Harrowdene'], ['4.12 Skyline Tower', 'Quay Street'], ['5 April', 'Marina Way'], ['14 Larkspur Close 14 January 2027', 'Harrowdene'], ['03/03/1950', 'Harrowdene'], ['3 March 1950', 'Harrowdene'], ['2026 to 2027', 'Harrowdene'], ['-40.00', 'Harrowdene'], ['June 2027', 'Harrowdene']]) {
      assert.deepEqual(blacked(...under(70, 100, who, ...lines, 'HD3 9LP'), dear), [who, ...lines, 'HD3 9LP', 'Mrs Pemberton,'], lines.join(', '));
    }
  });

  it('goes over what is said to be your mobile or your IBAN, and their own email address where it is their whole name', () => {
    const to = under(70, 100, 'Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP');
    for (const [text, its] of [['Your mobile number: 07700 900 441', '07700 900 441'], ['Your mobile: 07700 900441', '07700 900441'], ['Your IBAN: GB12 MVBK 4022 1981 2344 09', 'GB12 MVBK 4022 1981 2344 09'], ['dilys.pemberton@gmail.com', 'dilys.pemberton@gmail.com'], ['Email: dilyspemberton52@hotmail.co.uk', 'dilyspemberton52@hotmail.co.uk'], ['Your email: pemberton.dilys@btinternet.com', 'pemberton.dilys@btinternet.com']]) assert.deepEqual(bars(...to, [70, 300, text]), [its], text);
    for (const text of ['Mobile number: 07700 900 118', 'From your mobile: 07700 900 118', 'Your mobile engineer 07700 900 118', 'Our IBAN: GB44 MVBK 2045 4540 1122 33', 'IBAN GB44 MVBK 2045 4540 1122 33', 'Email: d.pemberton@gmail.com', 'Email: dilys@gmail.com', 'Email: pemberton@gmail.com', 'Email: dilys.pemberton@nhs.net', 'Email: dilys.pemberton@ogdenwater.example', 'Write to dilys.pemberton@gmail.com']) assert.deepEqual(bars(...to, [70, 300, text]), [], text);
    assert.deepEqual(bars([70, 40, 'Pemberton and Daughter, builders'], ...to, [70, 300, 'Email: dilys.pemberton@gmail.com']), [], 'nor where a firm has their name');
    assert.deepEqual(blacked([70, 300, 'dilys.pemberton@gmail.com'], [70, 340, 'Your mobile: 07700 900 441']), [], 'on a page that is to nobody, nothing');
  });

  it('knows a home in School Lane or Bank Street by a title or the name after Dear, and leaves everybody else who is in one', () => {
    const head = [70, 40, 'Harrowdene Council'], foot = [70, 1000, 'Thank you'], hidden = [[70, 300, 'Dear Resident,'], foot];
    assert.deepEqual(blacked(head, ...under(70, 160, 'Mrs Sarah Jones', '14 Bank Street, Harrowdene HD3 9LP'), ...hidden), ['Mrs Sarah Jones', '14 Bank Street, Harrowdene HD3 9LP']);
    assert.deepEqual(blacked(head, [70, 160, 'Sarah Jones, 14 School Lane, Harrowdene HD3 9LP'], [70, 300, 'Dear Sarah,'], foot), ['Sarah Jones, 14 School Lane, Harrowdene HD3 9LP', 'Sarah,']);
    for (const [place, dear] of [[['Oakley Scout Hut', '14 School Lane', 'Oakley', 'CO12 4SS'], 'Dear Parent,'], [['Jobcentre Plus', '2 Hospital Road', 'Dunmoor', 'DM1 1AA'], 'Dear Customer,'], [['Riverside Rooms', '2 Hospital Road, Northmoor NM1 1AA'], 'Dear Patient,'], [['Dr J Hill', '2 Hospital Road, Northmoor NM1 1AA'], 'Dear Patient,'], [['Sarah Jones', '14 School Lane', 'Harrowdene', 'HD3 9LP'], 'Dear Customer,']]) assert.deepEqual(blacked(head, ...under(70, 160, ...place), [70, 300, dear], foot), [], place.join(', '));
    assert.deepEqual(blacked(head, ...under(70, 160, 'Mrs Sarah Jones', '14 Larkspur Close', 'HD3 9LP'), ...under(560, 160, 'Mrs Dale', '2 School Lane, Harrowdene HD1 4QT'), ...hidden), ['Mrs Sarah Jones', '14 Larkspur Close', 'HD3 9LP'], 'nor the place they are to go to, beside their own');
    assert.deepEqual(blacked(...under(70, 60, 'Mr K Dobson', '12 Bank Street, Harrowdene HD1 4QT'), ...hidden), [], 'nor whoever wrote it, at the very top');
  });

  it('never goes over what the letter is about: a number to ring, a day, a sum or an hour, however it is written and whatever stands before it', () => {
    const about = ['0300 200 3300', '03002003300', '(01632) 960118', '020 7946 0018', '0800 1111', '08001111', '+44 (0)1632 960118', '0044 1632 960118', '0300 200 3300 0300 200 3310', '18001 0345 300 3949', '07700 900123', '105', '1-800-555-0123',
      '14 January 2027', '14th Jan 27', '14/01/2027', '14.1.27', '14 01 2027', '2027-01-14', '14JAN2027', '1st April', '28 days', '2026/27', '2026 to 2027', '£1,051.86', '1051.86', 'E96.14', '96.14DR', '12,570', '3 x £35.00', '24.9%',
      '8.30am to 5pm', '09:00 - 17:00', '0900-1700', '0900 1700', '10.40am', 'Mon-Fri 0900-1700', '24 hours'];
    const before = ['Tel', 'Telephone number', 'Our phone number is', 'Customer service number', 'Customer services', 'Account enquiries', 'Booking number', 'Out of hours number', 'Claims number', 'Payment number', 'Pay by', 'Payment due', 'Bill date', 'Invoice',
      'Penalty charge', 'Council tax number', 'Contract ends', 'Number to call', 'Text number', 'Case worker number', 'Officer’s number', 'School number', 'Ref', 'Amount due', 'Lines open', 'Appeal by', 'Vehicle', 'Card', 'A/C', 'CHI:', 'H&C Number', 'Mobile', 'Your IBAN', ''];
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
