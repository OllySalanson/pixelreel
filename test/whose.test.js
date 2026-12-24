// Whose letter it is, found on a photo of it (site/js/whose.js): the lines its name and address stand on, and the name after "Dear", for the black pen to go over by itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { readerOf } from '../site/js/reader.js';
import { endsInCode, turnedBy, whoseLetter, whoseOf } from '../site/js/whose.js';
import { body, LETTER, photographed } from './letter-photo.js';

const numbers = readFileSync(new URL('../site/art/reader.bin', import.meta.url)), read = readerOf(numbers.buffer.slice(numbers.byteOffset, numbers.byteOffset + numbers.length));
/** Lines of a page as they are read, each `[x, y, words]` in letters 20 tall: what is blacked out of them, by its words. */
function blacked(...page) {
  const lines = page.map(([left, y, text]) => ({ left, right: left + text.length * 10, top: y - 15, bottom: y, em: 20, text, at: [...text].flatMap((one, i) => (one === ' ' ? [] : [left + i * 10])) }));
  const whose = whoseOf(lines), bars = whose ? [...whose.address, ...whose.dear] : [];
  return lines.flatMap(({ left, right, bottom, text }) => { const bar = bars.find((one) => one.bottom > bottom && one.top < bottom - 5 && one.left < right && one.right > left); return bar ? [[...text].filter((_, i) => left + i * 10 + 5 > bar.left && left + i * 10 + 5 < bar.right).join('').trim()] : []; });
}
const under = (x, y, ...lines) => lines.map((text, i) => [x, y + i * 26, text]);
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

  it('is of nobody on a page that is no letter to somebody: a recipe, or a photo with no print on it', async () => {
    assert.equal(await whoseLetter(photographed([{ at: [70, 60], lines: ['Lentil soup'], size: 34 }, { at: [70, 130], lines: ['200g red lentils', '1 onion', '2 carrots', '1 litre stock'] }, { at: [70, 260], lines: ['Method'], size: 18 }, body(300), body(400), body(500)]).photo, read), null);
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

  it('goes over the name wherever else a short line says it, and over nothing for a name with nothing in it', () => {
    assert.deepEqual(blacked(...under(70, 100, 'Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW'), [70, 300, 'Dear Mr Ogilvie,'], [70, 800, 'Name: Mr Kenneth Ogilvie'], [70, 850, 'If you pay by the month'], [70, 900, "Mr Ogilvie's meter"]), ['Mr K Ogilvie', '3 Chapel Row', 'TY4 9PW', 'Mr Ogilvie,', 'Mr Kenneth Ogilvie', "Mr Ogilvie's"]);
    assert.deepEqual(blacked(...under(70, 100, 'Dear Parent or Carer,', 'If you pay by the month', '- and -', '12 / 14')), []);
  });

  it('is told on the device: nothing here is asked for or sent', () => {
    assert.doesNotMatch(readFileSync(new URL('../site/js/whose.js', import.meta.url), 'utf8'), /import |fetch\(|XMLHttpRequest/);
  });
});
