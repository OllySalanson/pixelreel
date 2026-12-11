import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { DRAWN_MAX, drawingsProblems } from '../src/stage.js';
import { bankName, builtIn, createBank, keysOf, namesIt, nameFaults, pictureFaults, readNames, readPictures, trimmed } from '../service/bank.mjs';
import { bankFaults, brief, listNames, readTray, sheetPng, take } from '../scripts/bank.mjs';

const realCanvas = await import('@napi-rs/canvas').catch(() => null);

// a small bee: black outline, yellow and black stripes, pale wings in a colour of its own
const BEE = ['..WW....', '.WWWkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'];
const bee = (more = {}) => ({ name: 'bee', rows: BEE, colours: { W: '#dff3ff' }, ...more });
const jar = (more = {}) => ({ name: 'honey-jar', rows: ['.kkkkkk.', '.krrrrk.', 'kkkkkkkk', 'kyyyyyyk', 'kyywyyyk', 'kyyyyyyk', 'kkkkkkkk'], ...more });

describe('the picture bank\'s lookup', () => {
  const bank = createBank([
    { ...bee(), says: 'a bee', words: ['honeybee', 'bumblebee', 'worker bee'] },
    { ...jar(), says: 'a jar of honey', words: ['jar of honey', 'honey pot'] },
    { name: 'tea-bag', says: 'a tea bag', words: [], rows: BEE },
    { name: 'tomato', says: 'a tomato', words: [], rows: BEE },
    { name: 'leaf', says: 'a leaf', words: [], rows: BEE },
    { name: 'glasses', says: 'a pair of glasses', words: ['spectacles'], rows: BEE },
    { name: 'glass', says: 'a drinking glass', words: ['tumbler'], rows: BEE },
    { name: 'grapes', says: 'a bunch of grapes', words: [], rows: BEE }
  ]);
  const found = (wanted) => bank.find(wanted)?.name ?? null;

  it('finds a picture by its name however it is written', () => {
    for (const wanted of ['bee', 'Bee', ' BEE ', 'honey-jar', 'honey jar', 'Honey Jar', 'honeyjar', 'tea bag', 'teabag', 'tea-bag']) assert.ok(found(wanted), wanted);
    assert.equal(found('honey jar'), 'honey-jar');
    assert.equal(found('teabag'), 'tea-bag');
  });

  it('finds it by the other words for it', () => {
    assert.equal(found('honeybee'), 'bee');
    assert.equal(found('Worker bee'), 'bee');
    assert.equal(found('jar of honey'), 'honey-jar');
    assert.equal(found('spectacles'), 'glasses');
  });

  it('finds one of a thing asked for as several, and several asked for as one', () => {
    assert.equal(found('bees'), 'bee');
    assert.equal(found('tomatoes'), 'tomato');
    assert.equal(found('leaves'), 'leaf');
    assert.equal(found('honey jars'), 'honey-jar');
    assert.equal(found('tea bags'), 'tea-bag');
    assert.equal(found('grape'), 'grapes');
    assert.equal(found('glasses'), 'glasses', 'a name as written comes before the same word taken as several of another');
    assert.equal(found('glass'), 'glass');
  });

  it('finds nothing rather than a near thing', () => {
    for (const wanted of ['wasp', 'honey', 'jar', 'bee hive', 'tea', 'queen bee', '', null, 'a'.repeat(200)]) assert.equal(found(wanted), null, String(wanted));
  });

  it('hands back what a reel carries as a drawing of its own, and nothing else', () => {
    assert.deepEqual(bank.find('bee'), { name: 'bee', says: 'a bee', rows: BEE, colours: { W: '#dff3ff' } });
    assert.deepEqual(Object.keys(bank.find('tea bag')), ['name', 'says', 'rows']);
    const { rows, colours } = bank.find('bees');
    assert.deepEqual(drawingsProblems({ bee: { rows, colours } }), []);
    const reel = { format: 'pixelreel/1', title: 'Bees', drawings: { bee: { rows, colours } }, scenes: [{ title: 'A bee', caption: 'A bee.', picture: { type: 'stage', place: 'park', things: [{ id: 'b', is: 'bee', spot: 'middle' }], moves: [{ do: 'pulse', on: 'b' }] } }] };
    assert.equal(reelFromData(reel).scenes.length, 1);
  });

  it('says when two pictures claim one name or word', () => {
    assert.deepEqual(bank.clashes, []);
    const clashing = createBank([{ ...bee(), words: ['wasp'] }, { name: 'wasp', rows: BEE, words: ['bee'] }, { name: 'hornet', rows: BEE, words: ['wasp'] }]);
    assert.deepEqual(clashing.clashes, ['"wasp" is both wasp and bee', '"bee" is both bee and wasp', '"wasp" is both wasp and hornet']);
    assert.equal(clashing.find('wasp').name, 'wasp', 'and a picture keeps its own name');
  });

  it('turns what someone wrote into a name, or says it is not one', () => {
    assert.equal(bankName('Honey jar'), 'honey-jar');
    assert.equal(bankName(' Café  table '), 'cafe-table');
    assert.equal(bankName("Bee's knees"), 'bees-knees');
    for (const not of ['', 'x', '42', 'a'.repeat(41), null]) assert.equal(bankName(not), null, String(not));
    assert.ok(builtIn('lightbulb') && builtIn('house') && builtIn('woman') && builtIn('reelie') && !builtIn('bee'), 'and knows what the player draws by itself');
    assert.deepEqual(keysOf('Tea bags'), ['tea bags', 'teabags', 'tea bag', 'teabag', 'tea bagss', 'teabagss', 'tea bagses', 'teabagses']);
  });
});

describe('a picture\'s faults', () => {
  it('finds none in a sound picture', () => {
    assert.deepEqual(pictureFaults(bee()), []);
    assert.deepEqual(pictureFaults(jar()), []);
    assert.deepEqual(pictureFaults({ name: 'wall', rows: Array(DRAWN_MAX.rows).fill('k'.repeat(DRAWN_MAX.cols)) }), [], 'as big as a reel may carry');
  });

  it('names each one, for whoever drew it', () => {
    const fault = (more, like) => assert.match(pictureFaults({ ...bee(), ...more }).join('\n'), like);
    fault({ name: 'Bee' }, /"name" must be small letters, numbers and dashes/);
    fault({ name: 'house' }, /the player has a house built in already/);
    fault({ rows: BEE.slice(0, 4) }, /"rows" must be 6 to 26 rows of letters/);
    fault({ rows: [...BEE.slice(0, 5), '..k.k..'] }, /every row must be the same length: most have 8, but row 6 has 7/);
    fault({ rows: Array(8).fill('k'.repeat(DRAWN_MAX.cols + 1)) }, /a row is 6 to 30 letters/);
    fault({ colours: { W: 'white' } }, /colours: "W" must stand for a colour such as "#6b3e2e"/);
    fault({ colours: { W: '#dff3ff', y: '#ffee00' } }, /colours: "y" is a palette letter already/);
    fault({ colours: { W: '#dff3ff', Q: '#123456' } }, /colours: "Q" is not used in the rows/);
    fault({ colours: undefined }, /"W" is not a palette letter: add it to colours/);
    fault({ rows: BEE.map((row) => row.replace(/k/g, 'n')) }, /outline it in k/);
    fault({ rows: BEE.map((row) => `.${row}`) }, /there is an empty row or column at its edge/);
    fault({ rows: ['k.......', ...Array(5).fill('........')].map((row, i) => (i === 5 ? '.......k' : row)) }, /there is almost nothing drawn/);
    assert.deepEqual(pictureFaults(null), ['a picture is { "name", "rows" }']);
  });

  it('trims the empty rows and columns round a drawing', () => {
    const loose = { name: 'bee', rows: ['..........', ...BEE.map((row) => `.${row}.`), '..........'], colours: { W: '#dff3ff' } };
    assert.deepEqual(trimmed(loose).rows, ['.WW....', 'WWWkk..', 'ykykyk.', 'ykykykk', 'kkkkk..', '.k.k...'].map((row) => `.${row}`).map((row) => row.slice(0)).map((row, i) => BEE[i]));
    assert.deepEqual(trimmed(bee()).rows, BEE);
    assert.deepEqual(trimmed({ rows: ['kk', 'k'] }).rows, ['kk', 'k'], 'rows of different lengths are left for the faults to name');
  });

  it('checks a name on a list too', () => {
    assert.deepEqual(nameFaults({ name: 'bee', says: 'a bee', words: ['honeybee', 'worker bee'] }), []);
    assert.deepEqual(nameFaults({ name: 'bee', says: 'a bee' }), []);
    assert.match(nameFaults({ name: 'bee', says: '' })[0], /"says" is what it is/);
    assert.match(nameFaults({ name: 'bee', says: 'a bee', words: ['Honey Bee'] })[0], /"words" is up to 8 other plain words/);
    assert.match(nameFaults({ name: 'sun', says: 'the sun' })[0], /the player has a sun built in already/);
  });
});

describe('what somebody saw, shown a picture without its name', () => {
  const entry = { name: 'honey-jar', words: ['jar of honey', 'honey pot'] };

  it('names the thing when every word of its name, or of a word for it, is said', () => {
    for (const seen of ['Honey jar', 'a jar of honey', 'Jar of honey with a red lid', 'honey pot', 'two honey jars']) assert.ok(namesIt(entry, seen), seen);
    assert.ok(namesIt({ name: 'tea-bag', words: [] }, 'A teabag'));
    assert.ok(namesIt({ name: 'bee', words: ['bumblebee'] }, 'bumble bee'));
    assert.ok(namesIt({ name: 'tomato', words: [] }, 'three tomatoes'));
  });

  it('does not when it does not, however near', () => {
    for (const seen of ['a jar', 'honey', 'jam jar', 'yellow pot', '']) assert.ok(!namesIt(entry, seen), seen);
    assert.ok(!namesIt({ name: 'bee', words: [] }, 'hamburger bun with sausage, yellow striped'));
    assert.ok(!namesIt({ name: 'ant', words: [] }, 'an elephant'), 'a word inside another word is not that word');
    assert.ok(!namesIt({ name: 'cat', words: [] }, 'caterpillar'));
  });
});

describe('npm run bank', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-bank-'));
  after(() => rmSync(tmp, { recursive: true, force: true }));
  const fresh = (name) => {
    const dir = join(tmp, name);
    mkdirSync(join(dir, 'names'), { recursive: true });
    writeFileSync(join(dir, 'names', 'animals.jsonl'), `${JSON.stringify({ name: 'bee', says: 'a bee', words: ['honeybee'] })}\n${JSON.stringify({ name: 'ant', says: 'an ant', words: [] })}\n`);
    writeFileSync(join(dir, 'names', 'food.jsonl'), `${JSON.stringify({ name: 'honey-jar', says: 'a jar of honey', words: ['honey pot'] })}\n`);
    return dir;
  };
  const trayOf = (dir, drawings) => {
    const file = join(dir, 'tray.jsonl');
    writeFileSync(file, `${drawings.map((d) => (typeof d === 'string' ? d : JSON.stringify(d))).join('\n')}\n`);
    return readTray(file);
  };
  const by = 'a test';

  it('takes a drawing that was known without its name, with what it is and the words that find it from the list', () => {
    const dir = fresh('takes');
    const tray = trayOf(dir, [bee(), jar()]);
    const { taken, left } = take(tray, { dir, seen: { 1: 'A bee', 2: 'jar of honey' }, by, day: '2026-12-11' });
    assert.deepEqual([taken, left], [['bee', 'honey-jar'], []]);
    assert.deepEqual(readPictures(dir), [
      { group: 'animals', name: 'bee', says: 'a bee', words: ['honeybee'], rows: BEE, colours: { W: '#dff3ff' }, by, day: '2026-12-11', seen: 'A bee' },
      { group: 'food', name: 'honey-jar', says: 'a jar of honey', words: ['honey pot'], rows: jar().rows, by, day: '2026-12-11', seen: 'jar of honey' }
    ]);
    assert.deepEqual(bankFaults(dir), []);
    assert.equal(createBank(readPictures(dir)).find('honeybees').name, 'bee');
    assert.equal(readFileSync(join(dir, 'pictures', 'animals.jsonl'), 'utf8').split('\n').length, 2, 'one picture a line');
  });

  it('leaves out what was taken for something else, what nobody looked at, and what has faults, and says why', () => {
    const dir = fresh('leaves');
    const tray = trayOf(dir, [bee(), jar(), { name: 'ant', rows: [...BEE.slice(0, 5), '..k.k..'] }, { name: 'wasp', rows: BEE }, '{"name": "broken', bee()]);
    const { taken, left } = take(tray, { dir, seen: { 1: 'a striped bun', 4: 'a wasp' }, by });
    assert.deepEqual(taken, []);
    assert.deepEqual(left, [
      { name: 'bee', why: 'it was taken for "a striped bun"' },
      { name: 'honey-jar', why: 'nobody has looked at it without its name' },
      { name: 'ant', why: 'every row must be the same length: most have 8, but row 6 has 7; "W" is not a palette letter: add it to colours' },
      { name: 'wasp', why: '"W" is not a palette letter: add it to colours' },
      { name: 'line 5', why: 'this line is not JSON' },
      { name: 'bee', why: 'it is in the tray twice' }
    ]);
    assert.deepEqual(readPictures(dir), []);
  });

  it('takes one passed by eye, and never one whose name is on no list', () => {
    const dir = fresh('passes');
    const tray = trayOf(dir, [bee(), { name: 'wasp', rows: BEE, colours: { W: '#dff3ff' } }]);
    const { taken, left } = take(tray, { dir, seen: { 1: 'a striped fly' }, pass: ['bee', 'wasp'], by });
    assert.deepEqual(taken, ['bee']);
    assert.deepEqual(left, [{ name: 'wasp', why: 'its name is not on a list of names (bank/names)' }]);
    assert.equal(readPictures(dir)[0].seen, 'a striped fly', 'what it was taken for is kept beside it');
  });

  it('keeps a picture the bank has unless told to take it again, and keeps each group in the order of its names', () => {
    const dir = fresh('again');
    take(trayOf(dir, [bee()]), { dir, pass: ['bee'], by });
    const second = bee({ rows: BEE.map((row) => row.replace(/y/g, 'o')) });
    assert.deepEqual(take(trayOf(dir, [second]), { dir, pass: ['bee'], by }).left, [{ name: 'bee', why: 'the bank has it already (--again replaces it)' }]);
    assert.deepEqual(readPictures(dir)[0].rows, BEE);
    take(trayOf(dir, [second, { name: 'ant', rows: BEE, colours: { W: '#dff3ff' } }]), { dir, pass: ['bee', 'ant'], again: true, by });
    assert.deepEqual(readPictures(dir).map((p) => [p.name, p.rows[2]]), [['ant', BEE[2]], ['bee', 'kokokok.']]);
  });

  it('adds proposed names to the lists, leaving out what the player or a list has, and a word another thing is found by', () => {
    const dir = fresh('lists');
    const { added, left, dropped } = listNames({
      animals: [{ name: 'wasp', says: 'a wasp', words: ['yellowjacket', 'bee', 'Wasp!'] }, { name: 'bee', says: 'a bee again' }, { name: 'dog', says: 'a dog' }, { name: 'honeybee', says: 'a honeybee' }, { broken: 'not json' }],
      insects: [{ name: 'hornet', says: ' a hornet ', words: ['wasp', 'giant hornet', 'ladybird'] }, { name: 'ladybird', says: 'a ladybird', words: ['ladybug', 'lady bird'] }, { name: 'Moth', says: 'a moth' }]
    }, { dir });
    assert.equal(added, 3);
    assert.deepEqual(left, [
      { name: 'bee', why: 'it is listed already' }, { name: 'dog', why: 'the player has a dog built in already' }, { name: 'honeybee', why: 'bee is found by that name' },
      { name: 'not json', why: 'this line is not JSON' }, { name: 'Moth', why: '"name" must be small letters, numbers and dashes, such as honey-jar' }
    ]);
    assert.deepEqual(dropped, [
      { name: 'wasp', word: 'bee', why: 'bee is found by it' }, { name: 'wasp', word: 'Wasp!', why: 'it is not a plain word in small letters' },
      { name: 'hornet', word: 'wasp', why: 'wasp is found by it' }, { name: 'hornet', word: 'ladybird', why: 'ladybird is found by it' }
    ]);
    assert.deepEqual(readNames(dir).map((e) => [e.group, e.name, e.says, e.words]), [
      ['animals', 'bee', 'a bee', ['honeybee']], ['animals', 'ant', 'an ant', []], ['animals', 'wasp', 'a wasp', ['yellowjacket']],
      ['food', 'honey-jar', 'a jar of honey', ['honey pot']],
      ['insects', 'hornet', 'a hornet', ['giant hornet']], ['insects', 'ladybird', 'a ladybird', ['ladybug']]   // "lady bird" finds it already
    ]);
    assert.deepEqual(bankFaults(dir), []);
    assert.deepEqual(listNames({ animals: [{ name: 'wasp', says: 'a wasp' }] }, { dir }), { added: 0, left: [{ name: 'wasp', why: 'it is listed already' }], dropped: [] });
  });

  it('says everything that is wrong with a bank', () => {
    const dir = fresh('faults');
    writeFileSync(join(dir, 'names', 'food.jsonl'), `${JSON.stringify({ name: 'honey-jar', says: 'a jar of honey', words: ['bee'] })}\n${JSON.stringify({ name: 'bee', says: 'a bee' })}\n${JSON.stringify({ name: 'Bad name', says: '' })}\nnot json\n`);
    mkdirSync(join(dir, 'pictures'));
    writeFileSync(join(dir, 'pictures', 'food.jsonl'), `${JSON.stringify({ ...bee(), says: 'a bee', words: [] })}\n${JSON.stringify({ name: 'wasp', says: 'a wasp', words: [], rows: BEE, by, day: '2026-12-11', seen: 'wasp' })}\n`);
    const faults = bankFaults(dir);
    for (const like of [
      /names\/food: bee: is listed in animals too/, /names\/food: Bad name: "name" must be small letters/, /names\/food: Bad name: "says" is what it is/, /names\/food: a line is not JSON: not json/,
      /names: "bee" is both bee and honey-jar/, /pictures\/food: bee: its name is listed in animals/, /pictures\/food: bee: "by" is missing/, /pictures\/food: wasp: is not on a list of names/,
      /pictures\/food: wasp: "W" is not a palette letter/
    ]) assert.ok(faults.some((fault) => like.test(fault)), `${like}\n${faults.join('\n')}`);
  });

  it('tells whoever draws the palette, the style and the names, from the code itself', () => {
    const told = brief([{ name: 'bee', says: 'a bee' }]);
    assert.match(told, /k #1a1a1a black \(the outline\)/);
    assert.match(told, new RegExp(`up to ${DRAWN_MAX.cols} by\\s+${DRAWN_MAX.rows}`));
    assert.match(told, /\{"name":"kettle","rows":\[/);
    assert.match(told, /Never a brand, a logo, a character from a film, game, book or cartoon, or a real person/);
    assert.match(told, /## The names to draw\n\n- bee: a bee\n/);
    assert.ok(!brief().includes('The names to draw'));
  });

  it('draws a sheet to look at', { skip: !realCanvas && 'needs @napi-rs/canvas (npm install)' }, async () => {
    const png = await sheetPng([bee(), jar()]);
    assert.deepEqual([...png.subarray(1, 4)], [0x50, 0x4e, 0x47]);
    const blind = await sheetPng([bee()], { number: () => 7 });
    assert.ok(blind.length > 500);
  });
});

describe('the bank in this repository', () => {
  const names = readNames(), pictures = readPictures();

  it('is sound: every name and every picture passes every check', () => {
    assert.deepEqual(bankFaults(), []);
  });

  it('has a picture only for a name on its lists, drawn and looked at', () => {
    const listed = new Set(names.map((entry) => entry.name));
    for (const picture of pictures) {
      assert.ok(listed.has(picture.name), picture.name);
      assert.ok(picture.by && picture.day && picture.seen, picture.name);
    }
  });

  it('finds each of its pictures by its name, and each as a drawing a reel may carry', () => {
    const bank = createBank(pictures);
    for (const picture of pictures) {
      assert.equal(bank.find(picture.name)?.name, picture.name);
      assert.deepEqual(drawingsProblems({ [picture.name]: { rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) } }), [], picture.name);
    }
  });
});
