import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { PEOPLE, WEARS } from '../src/library.js';
import { DRAWN_MAX, drawingsProblems, isPlaceDrawing, PLACES, PLACE_SIZE } from '../src/stage.js';
import { bankName, bankPlaces, builtIn, BUILT_IN_PLACES, BUILT_IN_WORDS, builtInFor, createBank, FACE_LEFT_TOO, fill, flagsNow, keptBank, keysOf, namesIt, nameFaults, NO_PLACE, pictureFaults, PLACE_COLOURS, PLACE_GROUP, placesFilled, readNames, readPictures, readTwoMeanings, renamedFrom, shrunk, somebodyFor, SPELLINGS, STAND_IN, trimmed, wishedFor, withPictures, withPicturesThatFit } from '../service/bank.mjs';
import { CALLED, CLOTHES, NOT_A_NAME, WORN_BY } from '../service/somebody.mjs';
import { DiskStore } from '../service/store.mjs';
import { bankCounts, bankFaults, brief, FAIR, flag, gaveUp, home, listNames, placeBrief, printOf, readCoverage, readFlags, readTray, sheetPng, stagedPng, take, leftOut, readTried, TRIES } from '../scripts/bank.mjs';

const realCanvas = await import('@napi-rs/canvas').catch(() => null);

// a small bee: black outline, yellow and black stripes, pale wings in a colour of its own
const BEE = ['..WW....', '.WWWkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'];
const bee = (more = {}) => ({ name: 'bee', rows: BEE, colours: { W: '#dff3ff' }, ...more });
const jar = (more = {}) => ({ name: 'honey-jar', rows: ['.kkkkkk.', '.krrrrk.', 'kkkkkkkk', 'kyyyyyyk', 'kyywyyyk', 'kyyyyyyk', 'kkkkkkkk'], ...more });
// a place fills the whole picture: sky, a red barn wall, the line of the ground, grass
const FARM = Array.from({ length: PLACE_SIZE.rows }, (_, i) => (i < 20 ? 'b' : i < 48 ? 'r' : i === 48 ? 'k' : 'g').repeat(PLACE_SIZE.cols));
const farmyard = (more = {}) => ({ name: 'farmyard', rows: FARM, ...more });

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

  it('finds nothing by words with two meanings, whatever claims them, and takes no picture named by them', () => {
    // a siren for "blue light" in a reel on why the sky is blue: the bank hands a picture by its name alone
    const SIREN = { name: 'emergency-blue-light', says: 'a flashing blue emergency light', words: ['police light', 'blue light'], rows: BEE };
    const sting = { name: 'stingray', says: 'a stingray', words: ['ray'], rows: BEE };
    const twoMeanings = [{ words: 'blue light', picture: 'emergency-blue-light', other: 'blue light itself', was: 'blue-light' }, { words: 'ray', picture: 'stingray', other: 'a ray of light' }];
    const barred = createBank([SIREN, sting], [], { twoMeanings });
    for (const wanted of ['blue light', 'Blue lights', 'blue-light', 'bluelight', 'ray', 'Rays']) assert.equal(barred.find(wanted), null, wanted);
    assert.equal(barred.find('emergency blue light').name, 'emergency-blue-light');
    assert.equal(barred.find('police light').name, 'emergency-blue-light');
    assert.equal(barred.twoMeanings('Blue lights').picture, 'emergency-blue-light');
    assert.equal(barred.twoMeanings('police light'), null);
    assert.equal(barred.add({ name: 'blue-light', says: 'blue light', rows: BEE }), false, 'which meaning a picture of it shows, nobody knows');
    assert.equal(barred.find('blue light'), null);
    assert.deepEqual(renamedFrom(twoMeanings), new Map([['blue-light', 'emergency-blue-light']]));
    // without them, a name is found as before
    assert.equal(createBank([SIREN]).find('blue light').name, 'emergency-blue-light');
  });

  it('finds no siren or traffic light in this repository\'s bank for the light of the Sun (bank/two-meanings.jsonl)', () => {
    const bank = createBank();
    for (const wanted of ['blue light', 'red light', 'green light', 'orange light', 'yellow light', 'ray', 'beam', 'waves', 'x ray', 'microwaves', 'radiation', 'spring']) assert.equal(bank.find(wanted), null, wanted);
    assert.equal(bank.find('emergency blue light').name, 'emergency-blue-light');
    assert.equal(bank.find('red traffic light').name, 'red-traffic-light');
    assert.equal(bank.find('light ray').name, 'light-beam');
    const listed = new Set(readNames().map((entry) => entry.name));
    for (const line of readTwoMeanings()) assert.ok(listed.has(line.picture) && !listed.has(line.was), `${line.words}: ${line.picture} is on a list, and ${line.was} on none`);
    // a reel that names blue light has a plain card that says so, not a siren, until a picture of it is drawn
    const reel = { format: 'pixelreel/1', title: 'Sky', scenes: [{ title: 'Blue', caption: 'Blue light scatters.', picture: { type: 'stage', place: 'plain', things: [{ id: 'b', is: 'blue light', spot: 'middle' }], moves: [] } }] };
    const { raw, found, missing } = fill(reel, bank);
    assert.deepEqual([found, missing], [[], ['blue-light']]);
    assert.equal(raw.scenes[0].picture.things[0].label, 'Blue light');
  });

  it('finds nothing in this repository\'s bank for the words found with two meanings on 21 Dec 2026, so the look finds the one a reel means', () => {
    // real reels framed a drywall's timbers in a picture frame, laid a nativity's baby in a cot, put a document scanner at a
    // supermarket till and a Greek temple in Jerusalem
    const bank = createBank();
    for (const wanted of ['wooden frame', 'crib', 'scanner', 'temple', 'hole', 'marble', 'the marble', 'mum', 'kit', 'stove', 'cabinet', 'cricket', 'china', 'scales', 'red ribbon']) assert.equal(bank.find(wanted), null, wanted);
    // each picture is still found by what it is, the marbles by their own name though "marble" is the stone too
    for (const [wanted, name] of [['marbles', 'marbles'], ['picture frame', 'picture-frame'], ['cot', 'cot'], ['document scanner', 'document-scanner'], ['greek temple', 'greek-temple'], ['dug hole', 'dug-hole'], ['cricket insect', 'cricket-insect'], ['china cups', 'china-cups'], ['balance scales', 'balance-scales'], ['aids ribbon', 'aids-ribbon']]) assert.equal(bank.find(wanted)?.name, name, wanted);
    const wall = { format: 'pixelreel/1', title: 'Why drywall?', scenes: [{ title: 'Frame', caption: 'Boards go on a timber frame.', picture: { type: 'stage', place: 'plain', things: [{ id: 'f', is: 'wooden frame', spot: 'middle', label: 'Timber frame' }, { id: 'v', is: 'bottle', spot: 'left', label: 'Flask' }], moves: [] } }] };
    const { raw, missing } = fill(wall, bank);
    assert.deepEqual(raw.scenes[0].picture.things.map((thing) => thing.is), ['wooden-frame', 'bottle'], 'a timber frame is no picture frame, and a vacuum flask no conical flask');
    assert.deepEqual(missing, ['wooden-frame']);
  });

  it('turns what someone wrote into a name, or says it is not one', () => {
    assert.equal(bankName('Honey jar'), 'honey-jar');
    assert.equal(bankName(' Café  table '), 'cafe-table');
    assert.equal(bankName("Bee's knees"), 'bees-knees');
    for (const not of ['', 'x', '42', 'a'.repeat(41), null]) assert.equal(bankName(not), null, String(not));
    assert.ok(builtIn('lightbulb') && builtIn('house') && builtIn('woman') && builtIn('reelie') && !builtIn('bee'), 'and knows what the player draws by itself');
    assert.deepEqual(keysOf('Tea bags'), ['tea bags', 'teabags', 'tea bag', 'teabag', 'tea bagss', 'teabagss', 'tea bagses', 'teabagses']);
    assert.deepEqual(keysOf("the bee's knees").slice(0, 2), ['the bees knees', 'thebeesknees'], 'as written first');
    assert.ok(keysOf("the bee's knees").includes('bee knees') && keysOf('The tea bags').includes('tea bag'), 'then without "the" or "\'s"');
    assert.deepEqual(keysOf('the'), ['the', 'thes', 'thees'], 'and "the" alone is a word');
    for (const [several, one] of [['teeth', 'tooth'], ['Two feet', 'two foot'], ['mice', 'mouse'], ['geese', 'goose']]) assert.ok(keysOf(several).includes(one) && keysOf(one).includes(several.toLowerCase()), several);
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

describe('a place\'s faults', () => {
  it('finds none in a sound place, and holds it to the size of the whole picture with nothing see-through', () => {
    assert.ok(isPlaceDrawing(farmyard()));
    assert.deepEqual(pictureFaults(farmyard()), []);
    assert.deepEqual(pictureFaults(farmyard({ colours: { a: '#8a1c2d' }, rows: FARM.map((row, i) => (i === 30 ? `a${row.slice(1)}` : row)) })), []);
    const at = (rows, more = {}) => pictureFaults(farmyard({ rows, ...more }), { place: true });
    assert.deepEqual(at(FARM.slice(1)), [`a place is exactly ${PLACE_SIZE.rows} rows, and this has ${PLACE_SIZE.rows - 1}`]);
    assert.deepEqual(at(FARM.map((row, i) => (i === 2 ? row.slice(1) : row))), [`every row of a place is exactly ${PLACE_SIZE.cols} letters: row 3 has ${PLACE_SIZE.cols - 1}`]);
    assert.deepEqual(at(FARM.map((row, i) => (i === 2 ? `.${row.slice(1)}` : row))), ['a place is behind everything, so none of it is see-through: give every "." a colour']);
    const many = Object.fromEntries([...'afhijlmqu'].map((letter, i) => [letter, `#10203${i}`]));
    assert.deepEqual(at(FARM.map((row, i) => (i < 9 ? `${'afhijlmqu'[i]}${row.slice(1)}` : row)), { colours: many }), [`a place adds ${PLACE_COLOURS} colours of its own at most`]);
    assert.deepEqual(at(FARM.map(() => 'g'.repeat(PLACE_SIZE.cols))), ['there is almost nothing drawn']);
    assert.deepEqual(pictureFaults(farmyard({ name: 'kitchen' })), ['the player has a place called kitchen built in already']);
    assert.deepEqual(pictureFaults(bee(), { place: true }).slice(0, 1), [`a place is exactly ${PLACE_SIZE.rows} rows, and this has ${BEE.length}`], 'a small drawing in the places group is no place');
  });

  it('checks a place\'s name against the player\'s places, not its things', () => {
    assert.deepEqual(nameFaults({ name: 'kitchen', says: 'a kitchen' }, { place: true }), ['the player has a place called kitchen built in already']);
    assert.deepEqual(nameFaults({ name: 'kitchen', says: 'a kitchen' }), []);
    assert.deepEqual(nameFaults({ name: 'kettle', says: 'by the kettle' }, { place: true }), []);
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

  it('names it spelled the American way too, and the other way round', () => {
    assert.ok(namesIt({ name: 'aeroplane-wing', words: [] }, 'Airplane wing with engine'), 'the drawer drew a right wing again for this');
    for (const [name, seen] of [['tyre', 'a stack of tires'], ['grey-cloud', 'a gray cloud'], ['multi-storey', 'a multi-story car park'], ['snowplough', 'snowplow'], ['jewellery', 'jewelry box'], ['plough', 'a horse and plow'], ['metre-stick', 'a meter stick'], ['doughnut', 'pink donuts']]) assert.ok(namesIt({ name, words: [] }, seen), `${name}: ${seen}`);
    assert.ok(namesIt({ name: 'colour-wheel', words: [] }, 'a color wheel'));
    assert.ok(namesIt({ name: 'airplane', words: [] }, 'an aeroplane'), 'either way round');
    assert.ok(namesIt({ name: 'sanitiser', words: ['hand gel'] }, 'Hand sanitizer bottle'));
  });

  it('never takes one word for another that only looks like its other spelling', () => {
    assert.ok(!namesIt({ name: 'flour', words: [] }, 'a wooden floor'), 'no rule like -our for -or');
    assert.ok(!namesIt({ name: 'cheque', words: [] }, 'a check mark'), 'a cheque is not a check mark');
    assert.ok(!namesIt({ name: 'draught', words: [] }, 'a draft letter'));
    assert.ok(!namesIt({ name: 'aeroplane-wing', words: [] }, 'an airplane'), 'every word is still wanted');
  });

  it('keeps its spellings to whole British words, each with one American spelling that is not itself British', () => {
    for (const [british, american] of Object.entries(SPELLINGS)) {
      assert.match(british, /^[a-z]+$/, british);
      assert.match(american, /^[a-z]+$/, american);
      assert.notEqual(british, american, british);
      assert.ok(!Object.hasOwn(SPELLINGS, american), `${american} is not British too`);
    }
    for (const two of ['cheque', 'draught', 'programme', 'tonne']) assert.ok(!Object.hasOwn(SPELLINGS, two), `${two} is another thing than its American spelling`);
  });
});

describe('a reel and the bank', () => {
  const bank = () => createBank([
    { ...bee(), says: 'a bee', words: ['honeybee'] },
    { ...jar(), says: 'a jar of honey', words: ['honey pot'] },
    { name: 'beehive', says: 'a beehive', words: ['hive'], rows: jar().rows }
  ]);
  const stage = (things, moves = [{ do: 'pulse', on: things[0].id, cue: 'bee' }]) => ({ type: 'stage', place: 'park', things, moves });
  const reel = (...pictures) => ({ format: 'pixelreel/1', title: 'Bees', scenes: pictures.map((picture, i) => ({ title: `Scene ${i + 1}`, caption: 'A bee.', say: 'The bee makes honey.', picture })) });

  it('hands a reel the pictures its stages name, however it wrote the names', () => {
    const given = reel(
      stage([{ id: 'b', is: 'Bees', spot: 'left', label: 'Worker bee' }, { id: 'h', is: 'hive', spot: 'right' }, { id: 'k', is: 'kettle', spot: 'middle' }, { id: 'you', is: 'woman', spot: 'far-left' }],
        [{ do: 'send', what: 'honey pot', from: 'b', to: 'h', cue: 'honey' }]),
      stage([{ id: 'b', is: 'honeybee', spot: 'left' }]),
      { type: 'big', text: 'HONEY' });
    const before = structuredClone(given), { raw, found, missing } = fill(given, bank());
    assert.deepEqual(given, before, 'the reel given is not changed');
    assert.deepEqual([found, missing], [['bee', 'beehive', 'honey-jar'], []]);
    assert.deepEqual(raw.scenes[0].picture.things.map((th) => th.is), ['bee', 'beehive', 'kettle', 'woman'], 'the library\'s own and the people are left alone');
    assert.equal(raw.scenes[0].picture.moves[0].what, 'honey-jar');
    assert.equal(raw.scenes[1].picture.things[0].is, 'bee', 'one picture for one thing, whatever it was called each time');
    assert.deepEqual(raw.drawings, { bee: { rows: BEE, colours: { W: '#dff3ff' } }, beehive: { rows: jar().rows }, 'honey-jar': { rows: jar().rows } }, 'and nothing but the drawings');
    assert.equal(raw.scenes[0].picture.things[0].label, 'Worker bee');
    assert.ok(reelFromData(raw), 'the reel plays, with no bank to hand');
  });

  it('turns an animal or a vehicle that walks to the right to face the way it goes, as the bank draws them facing left', () => {
    const farm = createBank([{ ...bee(), group: 'animals-air-water' }, { ...jar(), group: 'food-made' }]);
    const turned = (is, spot, walks, more = {}) => fill(reel(stage([{ id: 'a', is, spot, ...more }], walks.map((to) => ({ do: 'walk', who: 'a', to })))), farm).raw.scenes[0].picture.things[0].flip;
    assert.equal(turned('bee', 'left', ['right']), true);
    assert.equal(turned('bee', 'right', ['left']), undefined, 'it faces left already');
    assert.equal(turned('bee', 'right', ['far-left', 'middle']), true, 'there and back');
    assert.equal(turned('bee', 'left', []), undefined);
    assert.equal(turned('bee', 'left', ['right'], { flip: false }), false, 'a reel that says for itself is left alone');
    assert.equal(turned('honey jar', 'left', ['right']), undefined, 'a jar has no front');
    const past = readPictures(), all = createBank(past), sames = (rows) => rows.every((row) => row.replace(/ /g, '.') === [...row.replace(/ /g, '.')].reverse().join(''));
    const walks = (is) => fill(reel(stage([{ id: 'a', is, spot: 'left' }], [{ do: 'walk', who: 'a', to: 'right' }])), all).raw.scenes[0].picture.things[0].flip;
    assert.deepEqual(['velociraptor', 'dragon', 'wheelchair', 'castle', 'minotaur'].map(walks), [true, true, true, undefined, undefined], 'a dinosaur walked tail first');
    for (const name of FACE_LEFT_TOO) assert.ok(past.some((one) => one.name === name && !sames(one.rows)), `${name} is in the bank, and has a front`);
    assert.equal(turned('car', 'left', ['right']), undefined, 'and the player\'s own car faces right');
  });

  it('gives a thing nobody has a picture of a plain card that says what it is', () => {
    const { raw, found, missing } = fill(reel(stage(
      [{ id: 't', is: 'Tea bags', spot: 'left' }, { id: 'r', is: 'radiator bleed key', spot: 'right', label: 'The key' }, { id: 'w', is: 'north atlantic right whale', spot: 'middle' }],
      [{ do: 'send', what: 'tea bag', from: 't', to: 'r', cue: 'honey' }])), bank());
    assert.deepEqual([found, missing], [[], ['tea-bags', 'radiator-bleed-key', 'north-atlantic-right-whale']]);
    assert.deepEqual(raw.scenes[0].picture.things.map((th) => [th.is, th.label]), [['tea-bags', 'Tea bags'], ['radiator-bleed-key', 'The key'], ['north-atlantic-right-whale', undefined]],
      'a label is given only where there was none, and only one short enough to stand under a thing');
    assert.equal(raw.scenes[0].picture.moves[0].what, 'tea-bags', 'one thing, however it is written each time');
    assert.deepEqual(Object.values(raw.drawings), [STAND_IN, STAND_IN, STAND_IN]);
    assert.deepEqual(drawingsProblems({ card: STAND_IN }), []);
    assert.ok(reelFromData(raw));
  });

  it('leaves alone a reel with nothing to hand it, a drawing the reel brings, and what is not a plain name', () => {
    const plain = reel(stage([{ id: 'k', is: 'kettle', spot: 'left' }]), { type: 'big', text: 'TEA' });
    assert.deepEqual(fill(plain, bank()), { raw: plain, found: [], missing: [], unplaced: [], narrowed: [] });
    const own = { ...reel(stage([{ id: 'b', is: 'bee', spot: 'left' }, { id: 'x', is: 'What is this?!', spot: 'right' }, { id: 'o', rows: BEE, spot: 'middle' }, { id: 'n', is: 7, spot: 'far-left' }])), drawings: { bee: { rows: ['kk', 'kk'] } } };
    const { raw, found, missing } = fill(own, bank());
    assert.deepEqual([found, missing], [[], ['what-is-this']], 'a name is made plain where it can be');
    assert.deepEqual(raw.drawings.bee, { rows: ['kk', 'kk'] }, 'the reel\'s own bee, not the bank\'s');
    assert.deepEqual(raw.scenes[0].picture.things.map((th) => th.is), ['bee', 'what-is-this', undefined, 7]);
    for (const odd of [null, 'a reel', [], { scenes: 'none' }, { scenes: [null, { picture: { type: 'stage', things: 'none' } }] }]) assert.deepEqual(fill(odd, bank()), { raw: odd, found: [], missing: [], unplaced: [], narrowed: [] });
    assert.equal(fill(reel(stage([{ id: 'k', is: 'Kettles', spot: 'left' }])), bank()).raw.scenes[0].picture.things[0].is, 'kettle', 'the player\'s own kettle, however it was written');
  });

  it('hands a thing the player draws itself under another name the player\'s own: a television is its tv', () => {
    const { raw, found, missing } = fill(reel(stage([{ id: 't', is: 'Televisions', spot: 'left' }, { id: 'p', is: 'mobile phone', spot: 'right' }, { id: 'e', is: 'Envelope', spot: 'middle' }],
      [{ do: 'send', what: 'T-shirts', from: 't', to: 'p', cue: 'bee' }])), bank());
    assert.deepEqual(raw.scenes[0].picture.things.map((th) => th.is), ['tv', 'phone', 'letter']);
    assert.equal(raw.scenes[0].picture.moves[0].what, 'shirt');
    assert.deepEqual([found, missing, raw.drawings], [[], [], undefined], 'no picture to carry and no card to draw');
    assert.equal(builtInFor('Rucksacks'), 'backpack');
    assert.deepEqual(['Aeroplanes', 'airplane', 'bicycles'].map((word) => builtInFor(word)), ['plane', 'plane', 'bike'], 'the plane says it is an aeroplane, whichever the spelling');
    assert.equal(builtInFor('mobile home'), null, 'a whole name only: a mobile home is not a phone');
    for (const [name, words] of Object.entries(BUILT_IN_WORDS)) {
      assert.ok(builtIn(name), `${name} is the player's own`);
      for (const word of words) assert.equal(builtInFor(word), name, word);
    }
  });

  it('puts somebody named by what they do, or who they are, on the stage as that person, not a card', () => {
    // as real reels named them (21 Dec 2026): "police" by a car, "judge" for a court, "doctor-coat" for whoever wears it
    const given = reel(stage([
      { id: 'p', is: 'police', spot: 'left' }, { id: 'j', is: 'Judges', spot: 'middle', label: 'Court' },
      { id: 'd', is: 'doctor-coat', spot: 'right', skin: 'deep' }, { id: 'c', is: 'customers', spot: 'far-right', wears: 'suit' }
    ], [{ do: 'send', what: 'police', from: 'p', to: 'j', cue: 'bee' }]), stage([
      { id: 'k', is: 'king', spot: 'left', wears: 'armour', skin: 'deep' }, { id: 'w', is: 'policewoman', spot: 'middle' },
      { id: 'g', is: 'Grandma', spot: 'right' }, { id: 't', is: 'teacher', spot: 'far-right' }
    ]));
    const { raw, missing } = fill(given, bank());
    assert.deepEqual(raw.scenes[0].picture.things, [
      { id: 'p', is: 'person', spot: 'left', wears: 'police' },
      { id: 'j', is: 'person', spot: 'middle', label: 'Court', wears: 'judge' },
      { id: 'd', is: 'person', spot: 'right', wears: 'doctor-coat' },   // the outline of anyone has no skin to show
      { id: 'c', is: 'people', spot: 'far-right', label: 'Customers' }   // a group is drawn whole, and nothing they wear says who they are
    ]);
    assert.deepEqual(raw.scenes[1].picture.things, [
      { id: 'k', is: 'man', spot: 'left', wears: 'armour', skin: 'deep' },   // in what the reel dressed them in
      { id: 'w', is: 'woman', spot: 'middle', wears: 'police' },
      { id: 'g', is: 'older-woman', spot: 'right', label: 'Grandma' },
      { id: 't', is: 'person', spot: 'far-right', label: 'Teacher' }
    ]);
    assert.deepEqual([missing, raw.drawings, raw.scenes[0].picture.moves[0].what], [['police'], { police: STAND_IN }, 'police'], 'a person cannot be sent, so what is sent is a card');
    assert.ok(reelFromData(raw));
  });

  it('puts somebody in clothes the reel labels as somebody, all through it, and leaves clothes that are only clothes', () => {
    // a real reel on Formula 1 (21 Dec 2026) stood two empty racing suits on the grid, "Driver" and "Rival"
    const real = createBank(), suits = (...labels) => reel(...labels.map((label) => stage([{ id: 'r', is: 'racing-suit', spot: 'left', label }, { id: 'c', is: 'car', spot: 'right' }])));
    const shown = (given) => fill(given, real).raw.scenes.map((scene) => [scene.picture.things[0].is, scene.picture.things[0].wears, scene.picture.things[0].label]);
    assert.deepEqual(shown(suits('Rival', 'Driver')), [['person', 'racing-suit', 'Rival'], ['person', 'racing-suit', 'Driver']]);
    assert.deepEqual(shown(suits('Race suit', 'Fireproof')), [['racing-suit', undefined, 'Race suit'], ['racing-suit', undefined, 'Fireproof']]);
    for (const name of CLOTHES) assert.ok(WEARS[name], `${name} is an outfit`);
  });

  it('leaves a name the reel drew, the bank has or that means something else as it was', () => {
    const drew = { ...reel(stage([{ id: 'p', is: 'police', spot: 'left' }])), drawings: { police: { rows: BEE } } };
    assert.deepEqual(fill(drew, bank()).raw, drew, 'the reel\'s own drawing');
    const real = createBank(), who = (text) => somebodyFor(text, real);
    assert.deepEqual(who('boxer'), { is: 'person', wears: 'boxer' });
    assert.deepEqual(who('pupil'), { is: 'children' }, 'at school; an eye\'s is its bank picture where the reel says so (test/senses.test.js)');
    assert.equal(who('boxers'), null, 'the bank\'s underpants, by their own word');
    assert.deepEqual([who('mechanic'), who('mechanics')], [{ is: 'person', wears: 'overalls' }, null], 'mechanics may be physics');
    for (const name of ['conductor', 'pilgrim', 'habit', 'camouflage', 'queen', 'monarch', 'coach', 'trainer', 'scarecrow', 'prophet', 'god', 'Japanese', 'police car', 'woman']) assert.equal(who(name), null, name);
  });

  it('knows every name of somebody, each once, as a person the player draws, in clothes there are', () => {
    const real = createBank();
    assert.equal(new Set(CALLED).size, CALLED.length, 'no name is two people');
    for (const name of CALLED) {
      const who = somebodyFor(name, real);
      assert.ok(who && builtIn(who.is), `${name} is one of the player's people`);
      assert.ok(who.wears === undefined || (WEARS[who.wears] && PEOPLE[who.is]), `${name} wears ${who.wears}`);
    }
    // whoever writes a reel is told the outfits by name, so each is somebody by its own name too, unless the bank has a picture of it or it means something else
    for (const name of Object.keys(WEARS).filter((outfit) => !NOT_A_NAME.includes(outfit))) assert.ok(builtInFor(name, real) || real.find(name) || somebodyFor(name, real)?.wears === name, `${name} as a thing on a stage`);
    // the ones real reels have named, which no picture in the bank may claim a word of
    for (const name of ['police', 'judge', 'nurse', 'postie', 'doctor-coat', 'wizard', 'superhero', 'referee', 'builder', 'chef', 'farmer', 'firefighter', 'paramedic']) assert.equal(somebodyFor(name, real)?.wears, name);
    for (const name of [...NOT_A_NAME, ...Object.keys(WORN_BY)]) assert.ok(Object.hasOwn(WEARS, name), `${name} is an outfit`);
  });

  it('hands a name the bank has as written its picture, before the player\'s own by another form of it', () => {
    // "the heart" in a lesson on the body is the heart that pumps blood, not the player's love heart; "heart" is still the player's
    const withHeart = createBank([{ name: 'human-heart', says: 'a heart that pumps blood', words: ['the heart'], rows: BEE }, { name: 'playing-cards', says: 'a fan of playing cards', words: ['cards'], rows: BEE }]);
    const { raw } = fill(reel(stage([{ id: 'h', is: 'the heart', spot: 'left' }, { id: 'l', is: 'Heart', spot: 'right' }, { id: 'c', is: 'cards', spot: 'middle' }, { id: 'b', is: 'card', spot: 'far-left' }])), withHeart);
    assert.deepEqual(raw.scenes[0].picture.things.map((th) => th.is), ['human-heart', 'heart', 'playing-cards', 'card']);
    assert.equal(builtInFor('the heart'), 'heart', 'with no bank, the player\'s');
    assert.equal(builtInFor('the heart', withHeart), null);
  });

  describe('a general picture where the reel means one of its kinds', () => {
    const real = createBank();
    const asked = (title, say, ...pictures) => ({ format: 'pixelreel/1', title, scenes: [
      { title: 'The answer', caption: say, say, picture: { type: 'title', text: title.toUpperCase() } },
      ...pictures.map((picture, i) => ({ title: `Scene ${i + 2}`, caption: 'More.', say: 'And then it goes on.', picture }))] });
    const shown = (raw) => raw.scenes.filter((scene) => scene.picture.type === 'stage').map((scene) => [...scene.picture.things.map((th) => th.is), ...(scene.picture.moves ?? []).filter((move) => move.what).map((move) => `${move.do}:${move.what}`)]);

    it('shows the place itself for a map labelled with one the bank has a map of', () => {
      // 24 Dec 2026: one pretend map with a pin stood for Gaza, the West Bank and Jerusalem alike, in 11 of 22 scenes on Israel and Palestine
      const map = (label, say = 'And then it goes on.') => { const reel = asked('Why?', 'Because of the land.', stage([{ id: 'm', is: 'map', spot: 'middle', ...(label ? { label } : {}) }])); reel.scenes[1].say = say; const { raw, narrowed } = fill(reel, real); assert.ok(reelFromData(raw), label); return [raw.scenes[1].picture.things[0].is, narrowed.length]; };
      for (const [label, name] of [['Gaza', 'map-of-gaza'], ['The West Bank', 'map-of-the-west-bank'], ['West Bank', 'map-of-the-west-bank'], ['Israel', 'map-of-israel-and-palestine'], ['Palestine', 'map-of-israel-and-palestine'],
        ['Europe', 'map-of-europe'], ['Great Britain', 'map-of-britain'], ['Wales', 'map-of-wales'], ['Scotland', 'map-of-scotland'], ['England', 'map-of-england'], ['Northern Ireland', 'map-of-northern-ireland']]) assert.deepEqual(map(label), [name, 1], label);
      for (const label of ['Germany, 1933', 'Palestine, 1947', 'Occupied Europe', 'Your map', 'Jerusalem', undefined]) assert.deepEqual(map(label), ['map', 0], `${label}: borders move, or nobody has drawn it`);
      assert.deepEqual([map('Palestine', 'In 1917, Britain backed a Jewish home there.'), map('Germany', 'By the 1930s it was in ruins.')], [['map', 0], ['map', 0]], 'today\'s lines were not there then');
      assert.deepEqual([map('Africa', 'In 1781 a ship left with 442 people.'), map('Gaza', 'It has been so since 1967.')], [['map-of-africa', 1], ['map-of-gaza', 1]]);
    });

    it('shows a country\'s own flag for a plain flag with its name', () => {
      // 24 Dec 2026: in "Is Palestine a country?" its flag was plain red beside America's own
      const flag = (label, say = 'It is a country to most others.') => { const reel = asked('Is it a country?', 'To most of the world, yes.', stage([{ id: 'f', is: 'flag', spot: 'middle', ...(label ? { label } : {}) }])); reel.scenes[1].say = say; const { raw } = fill(reel, real); assert.ok(reelFromData(raw), label); return raw.scenes[1].picture.things[0].is; };
      for (const [label, name] of [['Palestine', 'flag-palestine'], ['Israel', 'flag-israel'], ['France', 'flag-france'], ['The United States', 'flag-united-states'], ['Germany', 'flag-germany']]) assert.equal(flag(label), name, label);
      for (const label of ['Start', 'Your beach', 'Freedom', 'War leader', 'Arab state', 'Jewish', 'Austria-Hungary', 'Germany, 1914', undefined]) assert.equal(flag(label), 'flag', `${label}: no country of now`);
      assert.deepEqual([flag('Germany', 'In 1914 Germany declared war on Russia.'), flag('Russia', 'By the 1980s it was tired.')], ['flag', 'flag'], 'today\'s flags did not fly then');
    });

    it('shows the Earth, not a ringed planet, for a planet labelled "Earth"', () => {
      // 18 Dec 2026: a reel on how far the Moon is drew "Earth" as a purple planet with a ring, in five scenes
      const given = asked('How far is the Moon?', 'The Moon is about 384,000 kilometres from Earth.',
        stage([{ id: 'e', is: 'planet', spot: 'left', label: 'Earth' }, { id: 'm', is: 'moon', spot: 'right', label: 'Moon' }]),
        stage([{ id: 'e', is: 'Planet', spot: 'left', label: 'Planet Earth' }, { id: 'p', is: 'planet', spot: 'middle', label: 'Mars' }, { id: 'x', is: 'planet', spot: 'right', label: 'Planet Nine' }]));
      const { raw, found, narrowed } = fill(given, real);
      assert.deepEqual(narrowed, ['planet as earth', 'Planet as earth', 'planet as mars']);
      assert.deepEqual(shown(raw), [['earth', 'moon'], ['earth', 'mars', 'planet']], 'a planet labelled with no kind of planet the bank has stays a planet');
      assert.deepEqual(found, ['earth', 'mars', 'planet']);
      assert.equal(raw.scenes[1].picture.things[0].label, 'Earth', 'its label is its own');
      assert.ok(reelFromData(raw));
      // the critic's look fills a reel again, with the bank's planet among its drawings by then: it is still the bank's, and gives way
      assert.deepEqual(shown(fill({ ...given, drawings: { planet: { rows: real.find('planet').rows } } }, real).raw)[0], ['earth', 'moon']);
      assert.deepEqual(shown(fill({ ...given, drawings: { planet: { rows: ['kk', 'kk'] } } }, real).raw)[0], ['planet', 'moon'], 'a planet the reel drew itself is its own business');
    });

    it('shows a cricket ball, sent as one too, in a reel about cricket that names a ball', () => {
      // 18 Dec 2026: a reel on how cricket is scored bowled a black and white football at the batter
      const given = asked('How cricket is scored', 'Cricket is scored in runs, and hitting the cricket ball is how to get them.',
        stage([{ id: 'b', is: 'man', spot: 'left', label: 'Bowler' }, { id: 'ball', is: 'ball', spot: 'middle', label: 'Ball' }, { id: 'w', is: 'cricket-stumps', spot: 'right', label: 'Wicket' }],
          [{ do: 'send', what: 'ball', from: 'b', to: 'w', cue: 'goes on' }]),
        stage([{ id: 'b', is: 'woman', spot: 'left', label: 'Batter' }, { id: 'f', is: 'fence', spot: 'right', label: 'Boundary' }],
          [{ do: 'send', what: 'Ball', from: 'b', to: 'f', cue: 'goes on' }]),
        stage([{ id: 'h', is: 'hat', spot: 'left' }, { id: 'u', is: 'woman', spot: 'right', label: 'Umpire' }]));
      const { raw, narrowed } = fill(given, real);
      assert.deepEqual(narrowed, ['ball as cricket-ball', 'Ball as cricket-ball']);
      assert.deepEqual(shown(raw), [['man', 'cricket-ball', 'cricket-stumps', 'send:cricket-ball'], ['woman', 'fence', 'send:cricket-ball'], ['hat', 'woman']],
        'a bowler is still a man, and a hat no bowler hat: a person is never made a thing, and a hat is no kind the reel is about');
      assert.deepEqual(raw.scenes[1].picture.things.map((th) => th.label), ['Bowler', 'Ball', 'Wicket']);
      assert.ok(reelFromData(raw));
    });

    it('leaves it alone where the reel says both words but never together, in order: a card number is no number card', () => {
      // 23 Dec 2026: "your card number stays hidden" made a bank card the five of diamonds, and "water" in a reel on microwaves, on the live site, made hot food a dog's bowl
      for (const [say, is, label] of [
        ['You tap your bank card on the machine and it pays.', 'card', 'Your card'],
        ['You tap your bank card and your card number stays hidden.', 'card', 'Your card'],
        ['How do I get a new PIN number for my card?', 'card', 'Your bank card'],
        ['A microwave heats the food.', 'clock', 'Two minutes'],
        ['A microwave heats the water in food.', 'clock', 'Two minutes'],
        ['A kettle boils water.', 'clock', 'Three minutes'],
        ['Your birthday is a good day to plant a tree.', 'card', 'From Gran'],
        ['Microwaves shake the water in food.', 'bowl', 'Hot food'],
        ['A camera takes 24 pictures a second.', 'car', 'Car'],
        ['It boils the water. Clocks count the minutes.', 'clock', 'Two minutes']   // nor across the end of a sentence
      ]) assert.deepEqual(fill(asked('A question', say, stage([{ id: 'a', is, spot: 'left', label }])), real).narrowed, [], say);
      assert.deepEqual(fill(asked('A question', 'The Egyptians told the time by water, with a water clock.', stage([{ id: 'a', is: 'clock', spot: 'left', label: 'Time' }])), real).narrowed, ['clock as water-clock']);
    });

    it('leaves a plain car labelled "Electric car" plain, as the bank\'s own electric car is always plugged in, and gives any other its kind', () => {
      // 24 Dec 2026: Claude drew a plain car for a trip on the motorway, and it drove off with a charging post, put there by its label
      const cars = [['car', 'Electric car'], ['car', 'Police car']].map(([is, label], i) => ({ id: `c${i}`, is, spot: i ? 'right' : 'left', label }));
      const driving = asked('Why an electric car goes less far on the motorway', 'An electric car pushes more air out of its way at speed.', stage(cars), stage([{ id: 'c', is: 'electric-car', spot: 'left', label: 'Plugged in' }]));
      assert.deepEqual(shown(fill(driving, real).raw), [['car', 'police-car'], ['electric-car']], 'and one the writer asked for by its name is plugged in still');
    });

    it('leaves a general picture alone where the reel names no one kind of it, or a word that is no thing of its own', () => {
      const ball = [{ id: 'b', is: 'ball', spot: 'middle', label: 'Ball' }];
      for (const [title, say] of [
        ['How football is scored', 'A goal is scored when the whole ball crosses the line.'],
        ['Cricket and tennis', 'Cricket and tennis are both played with a ball.'],   // two kinds, each named as often
        ['Why a ball bounces', 'A ball squashes, then springs back.']
      ]) assert.deepEqual(shown(fill(asked(title, say, stage(ball)), real).raw), [['ball']], title);
      const later = asked('Why a ball bounces', 'A ball squashes, then springs back.', stage(ball));
      later.scenes[1].say = 'A cricket ball bounces less than this one.';
      assert.deepEqual(shown(fill(later, real).raw), [['ball']], 'a kind named only once, after the start, is not what the reel is about');
      assert.deepEqual(shown(fill(asked('Why do dogs pant in hot weather?', 'Dogs pant to cool down when it is hot.', stage([{ id: 'd', is: 'dog', spot: 'left', label: 'Dog' }])), real).raw), [['dog']],
        'a dog in hot weather is no hot dog: "hot" is no thing of its own');
      assert.deepEqual(shown(fill(asked('Cricket and tennis', 'Cricket is scored in runs. A cricket ball is harder than a tennis ball, and cricket is older.', stage(ball)), real).raw), [['cricket-ball']], 'the kind named most, where one is');
      assert.deepEqual(shown(fill(asked('How cricket is scored', 'Cricket is scored in runs.', stage([{ id: 'g', is: 'goal', spot: 'right', label: 'Wickets' }, { id: 'b', is: 'ball', spot: 'left', label: 'Football' }])), real).raw), [['goal', 'ball']],
        'a label that names another picture, which is no kind of it, leaves it as the writer named it');
    });
  });

  it('hands a thing matched to a picture of the same thing that picture, keeping its own label, and it is not missing', () => {
    const given = reel(stage([{ id: 'f', is: 'Flying bee', spot: 'left' }, { id: 'w', is: 'whistling kettle', spot: 'right', label: 'Kettle' }, { id: 'p', is: 'plane wing', spot: 'middle' }],
      [{ do: 'send', what: 'flying bees', from: 'f', to: 'w', cue: 'bee' }]));
    const matched = new Map([['flying-bee', 'bee'], ['whistling-kettle', 'kettle']]);
    const { raw, found, missing } = fill(given, bank(), { matched });
    assert.deepEqual([found, missing], [['bee'], ['plane-wing']]);
    assert.deepEqual(raw.scenes[0].picture.things.map((th) => [th.is, th.label]), [['bee', undefined], ['kettle', 'Kettle'], ['plane-wing', 'Plane wing']],
      'the writer\'s own label stays, and a matched thing is given no card\'s label; the player draws its own kettle');
    assert.equal(raw.scenes[0].picture.moves[0].what, 'bee', 'one thing, however it is written each time');
    assert.deepEqual(Object.keys(raw.drawings), ['bee', 'plane-wing']);
    assert.deepEqual(fill(given, bank(), { matched: new Map([['flying-bee', 'no-such-picture']]) }).missing, ['flying-bee', 'whistling-kettle', 'plane-wing'], 'a match to a picture there is not is no match');
  });

  it('wants no picture for rain, snow or confetti that falls, which the stage draws as the weather, but hands over a falling leaf', () => {
    const { raw, found, missing } = fill(reel(stage([{ id: 'k', is: 'kettle', spot: 'left' }, { id: 'h', is: 'hive', spot: 'right' }],
      [{ do: 'fall', what: 'Rain drops', cue: 'bee' }, { do: 'fall', what: 'snowflakes', cue: 'bee' }, { do: 'fall', what: 'confetti', cue: 'bee' }, { do: 'fall', what: 'honey pot', on: 'h', cue: 'bee' }, { do: 'burst', on: 'h', what: 'bees', cue: 'bee' }])), bank());
    assert.deepEqual(raw.scenes[0].picture.moves.map((m) => m.what), ['rain', 'snow', 'confetti', 'honey-jar', 'bee']);
    assert.deepEqual([found, missing], [['beehive', 'honey-jar', 'bee'], []], 'and no card for the weather to be drawn');
    assert.ok(reelFromData(raw));
  });

  it('hands over no more pictures than a reel may carry', () => {
    const many = Array.from({ length: DRAWN_MAX.count + 3 }, (_, i) => `gadget ${100 + i}`);
    const scenes = [];
    for (let i = 0; i < many.length; i += 4) scenes.push(stage(many.slice(i, i + 4).map((is, n) => ({ id: `t${n}`, is, spot: ['far-left', 'left', 'right', 'far-right'][n] })), [{ do: 'pulse', on: 't0', cue: 'bee' }]));
    const { raw, missing } = fill(reel(...scenes), bank());
    assert.equal(missing.length, DRAWN_MAX.count);
    assert.equal(Object.keys(raw.drawings).length, DRAWN_MAX.count);
    assert.equal(raw.scenes.at(-1).picture.things.at(-1).is, many.at(-1), 'the rest are left as written, for the checks to answer');
  });

  it('puts a drawn picture in place of its card, and the outline of a person in place of a person', () => {
    const { raw } = fill(reel(stage(
      [{ id: 't', is: 'tea bag', spot: 'left' }, { id: 'f', is: 'zookeeper', spot: 'right' }, { id: 'p', is: 'beadle', spot: 'middle' }, { id: 'c', is: 'cloth', spot: 'far-left' }],
      [{ do: 'send', what: 'beadle', from: 't', to: 'f', cue: 'honey' }])), bank());
    const before = structuredClone(raw), drawn = withPictures(raw, { 'tea-bag': { name: 'tea-bag', says: 'a tea bag', rows: BEE, colours: { W: '#ffffff' } }, zookeeper: 'person', beadle: 'person', 'no-such': { rows: BEE } });
    assert.deepEqual(raw, before, 'the reel given is not changed');
    assert.deepEqual(drawn.drawings, { 'tea-bag': { rows: BEE, colours: { W: '#ffffff' } }, beadle: STAND_IN, cloth: STAND_IN }, 'what is sent keeps its card: a person cannot be sent');
    assert.deepEqual(drawn.scenes[0].picture.things.map((th) => [th.is, th.label]), [['tea-bag', 'Tea bag'], ['person', 'Zookeeper'], ['person', 'Beadle'], ['cloth', 'Cloth']]);
    assert.ok(reelFromData(drawn));
    const alone = withPictures(fill(reel(stage([{ id: 'f', is: 'zookeeper', spot: 'left' }])), bank()).raw, { zookeeper: 'person' });
    assert.equal(alone.drawings, undefined, 'a reel with no drawings left carries none');
    assert.deepEqual(withPictures(alone, {}), alone);
  });

  it('puts in only the drawings that leave the reel playable, stepping things aside where that mends it, and drawing narrower one where nothing can', () => {
    const wide = (cols) => ({ rows: Array.from({ length: 12 }, () => 'k'.repeat(cols)) });
    // a capsule and a lander as cards side by side in the first scene; in the second the capsule is at the edge, so the buggy
    // beside it and the bee beside that each step a spot along; in the third every spot is taken, and the rover is drawn a letter narrower
    const { raw } = fill(reel(
      stage([{ id: 'c', is: 'capsule', spot: 'left' }, { id: 'l', is: 'lander', spot: 'middle' }]),
      stage([{ id: 'c', is: 'capsule', spot: 'far-left' }, { id: 'r', is: 'buggy', spot: 'left' }, { id: 'b', is: 'bee', spot: 'middle' }]),
      stage([{ id: 'c', is: 'capsule', spot: 'far-left' }, { id: 'v', is: 'rover', spot: 'left' }, { id: 'b', is: 'bee', spot: 'middle' }, { id: 'k', is: 'kettle', spot: 'right' }, { id: 'h', is: 'house', spot: 'far-right' }])
    ), bank());
    const before = structuredClone(raw);
    const fits = withPicturesThatFit(raw, { capsule: wide(26), lander: wide(20), buggy: wide(20), rover: wide(20), 'no-such': wide(4) });
    assert.deepEqual(raw, before, 'the reel given is not changed');
    assert.ok(reelFromData(fits.raw), 'and the one given back plays');
    assert.deepEqual(fits.moved, [
      { scene: 1, id: 'l', from: 'middle', to: 'right', name: 'lander' },
      { scene: 2, id: 'r', from: 'left', to: 'middle', name: 'buggy' },
      { scene: 2, id: 'b', from: 'middle', to: 'right', name: 'buggy' }
    ], 'the lander stepped aside, away from the edge, and the buggy and the bee each a spot along, in the order they stood');
    assert.deepEqual([fits.shrunk, fits.unfit], [[{ name: 'rover', from: 20, to: 19 }], []], 'the rover had nowhere to go, so it is as wide as there is room for');
    assert.deepEqual([fits.raw.drawings.capsule, fits.raw.drawings.lander, fits.raw.drawings.buggy, fits.raw.drawings.rover], [wide(26), wide(20), wide(20), { rows: wide(19).rows.slice(1) }]);
    assert.deepEqual(fits.raw.scenes.map((scene) => scene.picture.things.map((th) => th.spot)), [['left', 'right'], ['far-left', 'middle', 'right'], ['far-left', 'left', 'middle', 'right', 'far-right']]);
    // what everything is put in as it is, as withPictures does
    assert.deepEqual(withPicturesThatFit(raw, { capsule: wide(8), lander: 'person' }).raw, withPictures(raw, { capsule: wide(8), lander: 'person' }));
    const broken = { ...raw, title: '' };
    assert.deepEqual(withPicturesThatFit(broken, { capsule: wide(26) }), { raw: withPictures(broken, { capsule: wide(26) }), moved: [], shrunk: [], unfit: [] }, 'one that never played gets them all: there is nothing to keep');
  });

  it("shows an older reel a country's flag as the bank has it now: Ukraine's was blue and black", () => {
    const real = { name: 'flag-ukraine', rows: ['kkk', 'aaa', 'fff'], colours: { a: '#0057b8', f: '#ffd700' } }, now = createBank([real]);
    const stand = stage([{ id: 'u', is: 'flag-ukraine', spot: 'left', label: 'Ukraine' }]), was = { rows: ['kkk', 'aaa', 'kkk'], colours: { a: '#0057b8' } }, bee = { rows: ['y'] };
    const made = { ...reel(stand), drawings: { 'flag-ukraine': was, bee } }, before = structuredClone(made);
    assert.deepEqual(flagsNow(made, now), { ...made, drawings: { 'flag-ukraine': { rows: real.rows, colours: real.colours }, bee } });
    assert.deepEqual(made, before, 'the reel given is not changed');
    const own = { ...made, drawings: { 'flag-ukraine': { rows: ['aaaa', 'ffff'] } } };
    assert.equal(flagsNow(own, now), own, 'one of another size stays, as its scene was laid out round it');
    assert.equal(flagsNow(made, createBank([])), made);
    assert.equal(flagsNow(reel(stand), now).drawings, undefined);
  });

  it('shows a reel the pictures it was made wanting once the bank has them, where its label names one, and nothing else', () => {
    // as a reel was made before the service handed reels the bank's pictures (11 Dec 2026): a person labelled "Bee" for the bee it wished for
    const given = reel(
      stage([{ id: 'b', is: 'woman', spot: 'left', label: 'Bee', skin: 'deep', hair: 'black' }, { id: 'o', is: 'person', spot: 'middle', label: 'Other bee' }, { id: 'h', is: 'house', spot: 'far-right', label: 'Hive' }]),
      stage([{ id: 'f', is: 'woman', spot: 'left', label: 'Fan' }, { id: 'p', is: 'plant-pot', spot: 'right', label: 'Honey pot' }]));
    const before = structuredClone(given), { raw, shown } = wishedFor(given, bank(), ['bee', 'honey jar']);
    assert.deepEqual(given, before, 'the reel given is not changed');
    assert.deepEqual(shown, ['bee', 'honey-jar']);
    assert.deepEqual(raw.scenes[0].picture.things.map((th) => th.is), ['bee', 'bee', 'house'], 'a hive it never asked for stays a house, though the bank has one');
    assert.deepEqual(raw.scenes[0].picture.things[0], { id: 'b', is: 'bee', spot: 'left', label: 'Bee' }, 'its label kept, and a person\'s looks gone with the person');
    assert.deepEqual(raw.scenes[1].picture.things.map((th) => th.is), ['woman', 'honey-jar'], 'a label alone says too little: a fan is a person');
    assert.deepEqual(Object.keys(raw.drawings), ['bee', 'honey-jar']);
    assert.ok(reelFromData(raw));
    assert.deepEqual(wishedFor(given, bank(), []), { raw: given, shown: [] }, 'nothing wished for, nothing changed');
    // a plain card the bank has a picture for now shows it, as fill would hand it today
    const carded = fill(reel(stage([{ id: 'h', is: 'honey pot', spot: 'left' }])), createBank([])).raw;
    assert.deepEqual(wishedFor(carded, bank(), []).raw.drawings['honey-pot'], { rows: jar().rows });
    // a card for somebody is them too, but for one a move sends, which a person cannot be
    const police = { ...reel(stage([{ id: 'p', is: 'police', spot: 'left', label: 'Police' }, { id: 'b', is: 'bin', spot: 'right' }])), drawings: { police: STAND_IN } };
    const { raw: known, shown: who } = wishedFor(police, bank(), ['police']);
    assert.deepEqual([known.scenes[0].picture.things[0], known.drawings, who], [{ id: 'p', is: 'person', spot: 'left', label: 'Police', wears: 'police' }, undefined, ['police']]);
    assert.ok(reelFromData(known));
  });

  it('draws a wished-for picture narrower where it is too wide to stand where its stand-in stood, and leaves a reel that never played', () => {
    const wideBee = { name: 'bee', says: 'a bee', words: [], rows: Array.from({ length: 12 }, () => 'k'.repeat(24)) };
    // the bee beside the hive, with no room for either to step aside
    const given = reel(stage([{ id: 'f', is: 'kettle', spot: 'far-left' }, { id: 'b', is: 'person', spot: 'left', label: 'Bee' }, { id: 'h', is: 'house', spot: 'middle', label: 'Hive' }, { id: 'k', is: 'kettle', spot: 'right' }, { id: 'p', is: 'plant-pot', spot: 'far-right' }]));
    const { raw, shown } = wishedFor(given, createBank([wideBee]), ['bee']);
    assert.deepEqual(shown, ['bee']);
    assert.ok(Math.max(...raw.drawings.bee.rows.map((row) => row.length)) < 24, 'drawn narrower, so it walks up to the house');
    assert.ok(reelFromData(raw));
    const broken = { ...given, title: '' };
    assert.deepEqual(wishedFor(broken, createBank([wideBee]), ['bee']), { raw: broken, shown: [] });
  });
});

describe('a reel and the bank\'s places', () => {
  const barn = { name: 'barn', says: 'a barn', words: ['farm'], rows: jar().rows };
  const bank = () => createBank([
    { ...bee(), says: 'a bee' }, barn,
    { ...farmyard(), group: PLACE_GROUP, says: 'a farm', words: ['farm', 'on a farm'] },
    { ...farmyard({ name: 'laboratory' }), group: PLACE_GROUP, says: 'a laboratory', words: ['science lab'] }
  ]);
  const stage = (place, things = [{ id: 'b', is: 'bee', spot: 'left' }]) => ({ type: 'stage', place, things, moves: [{ do: 'pulse', on: things[0].id }] });
  const reel = (...pictures) => ({ format: 'pixelreel/1', title: 'Farms', scenes: pictures.map((picture, i) => ({ title: `Scene ${i + 1}`, caption: 'A farm.', say: 'Bees live on farms.', picture })) });

  it('looks places up apart from things, each by its own words', () => {
    const b = bank();
    assert.deepEqual(b.clashes, [], '"farm" finds the barn among things and the farmyard among places, and that is no clash');
    assert.equal(b.find('farm')?.name, 'barn');
    assert.equal(b.findPlace('Farm')?.name, 'farmyard');
    assert.equal(b.findPlace('Science labs')?.name, 'laboratory');
    assert.equal(b.findPlace('bee'), null, 'a thing is no place');
    assert.equal(b.find('farmyard'), null, 'and a place no thing');
    assert.deepEqual(b.places, [{ name: 'farmyard', says: 'a farm' }, { name: 'laboratory', says: 'a laboratory' }]);
  });

  it('stands a stage in the place it names from the bank, and one it names that nobody has drawn in the plain', () => {
    const given = reel(stage('On a farm'), stage('farmyard'), stage('kitchen'), stage('moon base'), stage('Science lab'));
    const before = structuredClone(given), { raw, found, missing, unplaced } = fill(given, bank());
    assert.deepEqual(given, before, 'the reel given is not changed');
    assert.deepEqual(raw.scenes.map((scene) => scene.picture.place), ['farmyard', 'farmyard', 'kitchen', NO_PLACE, 'laboratory']);
    assert.deepEqual([found, missing, unplaced], [['farmyard', 'laboratory', 'bee'], [], ['moon-base']]);
    assert.deepEqual(Object.keys(raw.drawings), ['farmyard', 'laboratory', 'bee']);
    assert.deepEqual(raw.drawings.farmyard, { rows: FARM });
    assert.ok(reelFromData(raw), 'the reel plays, with no bank to hand');
  });

  it('knows the player\'s own places by the names people use, unless the bank has a place by that name', () => {
    const stood = (b, ...places) => placesFilled(reel(...places.map((place) => stage(place))), b);
    const { raw, found, unplaced } = stood(bank(), 'Classroom', 'living room', 'City Street', 'Doctor\'s office', 'train station', 'moon base');
    assert.deepEqual(raw.scenes.map((scene) => scene.picture.place), ['school', 'home', 'street', 'surgery', 'station', NO_PLACE]);
    assert.deepEqual([found, unplaced], [[], ['moon-base']]);
    const lounge = createBank([{ ...farmyard({ name: 'airport-lounge' }), group: PLACE_GROUP, says: 'a lounge', words: ['lounge'] }]);
    assert.equal(stood(lounge, 'lounge').raw.scenes[0].picture.place, 'airport-lounge', 'the bank\'s own comes first');
    for (const [name, words] of Object.entries(BUILT_IN_PLACES)) {
      assert.ok(Object.hasOwn(PLACES, name), name);
      for (const word of words) assert.equal(createBank().findPlace(word), null, `${word} is ${name}: the bank finds nothing by it`);
    }
  });

  it('finds a place by a word that means two things among things', () => {
    const border = { ...farmyard({ name: 'border-crossing' }), group: PLACE_GROUP, says: 'a border crossing', words: ['border'] };
    const b = createBank([border, { ...BEE, words: ['border'] }], [], { twoMeanings: [{ words: 'border', picture: 'flower-bed', other: 'a border between countries' }] });
    assert.deepEqual([b.find('border'), b.findPlace('Borders')?.name], [null, 'border-crossing']);
    const ours = createBank();
    assert.deepEqual(['border', 'market', 'stage', 'pitch', 'bar'].map((word) => ours.findPlace(word)?.name), ['border-crossing', 'market-town', 'concert-stage', 'sports-field', 'pub-bar']);
    for (const word of ['border', 'market', 'stage', 'pitch', 'bar']) assert.equal(ours.find(word), null, `${word} still finds no thing`);
  });

  it('hands the critic the places alone, and leaves alone a place the reel brings or the player has', () => {
    const own = reel(stage('farmyard'), stage('park'));
    own.drawings = { farmyard: { rows: FARM.map((row) => row.replace(/b/g, 't')) } };
    const { raw, found, unplaced } = placesFilled(own, bank());
    assert.deepEqual([raw, found, unplaced], [own, [], []]);
    const moved = placesFilled(reel(stage('farm')), bank());
    assert.deepEqual([moved.raw.scenes[0].picture.place, moved.found, moved.raw.scenes[0].picture.things[0].is], ['farmyard', ['farmyard'], 'bee'], 'its things are fill\'s business');
    for (const odd of [null, [], 'reel', { scenes: 'no' }]) assert.deepEqual(placesFilled(odd, bank()).found, []);
  });

  it('hands over no more places than a reel may carry', () => {
    const names = ['barnyard', 'paddock', 'orchard', 'meadow', 'vineyard'];
    const many = createBank(names.map((name) => ({ ...farmyard({ name }), group: PLACE_GROUP, says: name })));
    const { raw, found, unplaced } = fill(reel(...names.map((name) => stage(name))), many);
    assert.equal(found.length, DRAWN_MAX.places);
    assert.deepEqual(unplaced, ['vineyard']);
    assert.equal(raw.scenes[4].picture.place, NO_PLACE);
    assert.ok(reelFromData(raw));
  });
});

describe('a drawing too wide for where it stands', () => {
  // the effort lab of 15 Dec 2026: 7 times in 27 reels a thing was drawn and still shown as a plain card, its drawing
  // too wide to stand where its card had stood (test/fixtures/white-cards.json has each reel as kept, and each drawing)
  const { tooWide } = JSON.parse(readFileSync(new URL('./fixtures/white-cards.json', import.meta.url), 'utf8'));
  const across = (picture) => [...picture.rows[0]].length;

  it('goes in, shrunk if nothing else makes room, wherever the lab left a plain card for it', () => {
    const said = [];
    for (const { run, reel, drawn } of tooWide) {
      const fits = withPicturesThatFit(reel, drawn);
      assert.deepEqual(fits.unfit, [], `${run}: no drawing is left out`);
      assert.deepEqual(Object.keys(drawn).filter((name) => JSON.stringify(fits.raw.drawings[name]) === JSON.stringify(STAND_IN)), [], `${run}: no plain card is left`);
      assert.ok(reelFromData(fits.raw), `${run}: and it plays`);
      for (const { name, from, to } of fits.shrunk) {
        assert.deepEqual([from, across(fits.raw.drawings[name])], [across(drawn[name]), to]);
        said.push(`${run} ${name} ${from} to ${to}`);
      }
      for (const name of Object.keys(drawn)) if (!fits.shrunk.some((s) => s.name === name)) assert.deepEqual(fits.raw.drawings[name], drawn[name], `${run}: ${name} goes in as drawn where it fits`);
    }
    // the trebuchet, a drawbridge and the diplodocus have their neighbours step aside (layout.mjs, since the lab); the rest are drawn
    // smaller, the velociraptor and the plesiosaur by half, as the diplodocus beside each went in first, 30 across: told how wide
    // each may be before it is drawn (roomFor in layout.mjs), they share the room
    assert.deepEqual(said, [
      'e3-s-med-2--castle drawbridge 24 to 19',
      'e7-hk-med--castle drawbridge 22 to 19',
      'e4-s-high-1--dinosaurs velociraptor 30 to 15',
      'e6-o-med-2--dinosaurs plesiosaur 26 to 15'
    ]);
  });

  it('is shrunk as pixel art: one pixel size, its shape kept, nothing blended', () => {
    // a box 20 across: outlined, a red band, a door; then the same with every inside column said twice
    const box = { name: 'box', rows: ['kkkkkkkkkkkkkkkkkkkk', ...Array(4).fill('krrrrrrrrrrrrrrrrrrk'), ...Array(6).fill('kwwwwwwwkkkkwwwwwwwk'), ...Array(3).fill('kwwwwwwwknnkwwwwwwwk'), 'kkkkkkkkkkkkkkkkkkkk'] };
    for (const cols of [18, 14, 10, 8]) {
      const small = shrunk(box, cols);
      assert.equal(across(small), cols, `${cols} across`);
      assert.equal(small.rows.length, Math.round(15 * cols / 20), 'as tall as it was, for its width');
      assert.ok(small.rows.every((row) => [...row].length === cols && /^[krwn.]+$/.test(row)), 'every row as long, in the letters it had');
      assert.ok([small.rows[0], small.rows.at(-1)].every((row) => /^k+$/.test(row)) && small.rows.every((row) => row[0] === 'k' && row.at(-1) === 'k'), `${cols}: the outline is unbroken all round`);
      assert.ok(small.rows.some((row) => row.includes('r')) && small.rows.some((row) => row.includes('w')), 'and its colours are still there');
      assert.deepEqual(drawingsProblems({ box: { rows: small.rows } }), [], 'a drawing a reel may carry still');
    }
    // a line or two less: what goes is a line that repeats the one beside it, and nothing else changes
    const stripes = { name: 'stripes', rows: Array.from({ length: 10 }, (_, j) => Array.from({ length: 20 }, (_, i) => 'krwy'[(i + j) % 4]).join('')) };
    const twice = { ...stripes, rows: stripes.rows.map((row) => `${row.slice(0, 7)}${row[6]}${row.slice(7)}`) };
    assert.deepEqual(shrunk(twice, 20), stripes, 'the column said twice goes, and only that');
    // each band of rows, each run of a letter in a row said once: the outline, the red band, the door and its inside
    const shape = (rows) => rows.map((row) => row.replace(/(.)\1+/g, '$1')).filter((row, i, all) => row !== all[i - 1]);
    for (const cols of [18, 14]) assert.deepEqual(shape(shrunk(box, cols).rows), ['k', 'krk', 'kwkwk', 'kwknkwk', 'k'], `${cols}: the same box, only narrower`);
    const kept = shrunk({ ...box, colours: { Q: '#123456' }, rows: box.rows.map((row, i) => (i === 7 ? 'kwwwwwwwkQkkwwwwwwwk' : row)) }, 8);
    assert.ok(!kept.colours || Object.keys(kept.colours).every((letter) => kept.rows.join('').includes(letter)), 'it carries no colour it no longer uses');
    assert.equal(shrunk(box, 20), box, 'one as narrow as asked is as it was');
    assert.equal(shrunk(box, 30), box);
  });
});

describe('the bank that grows', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-kept-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const teaBag = { name: 'tea-bag', says: 'a tea bag', rows: BEE, colours: { W: '#ffffff' }, seen: 'a tea bag' };
  const now = () => Date.parse('2026-12-11T09:00:00Z');

  it('keeps a picture the service drew, for the next reel and the next copy of the service', async () => {
    const store = new DiskStore(join(dir, 'a')), kept = keptBank(store, createBank([{ ...bee(), says: 'a bee' }]), { now });
    assert.equal(await kept.find('tea bags'), null);
    assert.equal(await kept.keep(teaBag), true);
    assert.equal(kept.size, 2);
    assert.deepEqual(await kept.find('Tea bags'), { name: 'tea-bag', says: 'a tea bag', rows: BEE, colours: { W: '#ffffff' } });
    assert.deepEqual(JSON.parse(await store.get('bank/drawn/tea-bag.json')), { ...teaBag, day: '2026-12-11' }, 'a name and a drawing, and nothing of the reel it was drawn for');
    assert.equal(await kept.keep({ ...teaBag, rows: ['kk', 'kk'] }), false, 'the one it has is kept');
    assert.equal(await kept.keep({ ...bee(), says: 'another bee' }), false);
    assert.equal(await kept.keep({ name: 'kettle', says: 'a kettle', rows: BEE, colours: { W: '#ffffff' } }), false, 'nor one the player draws itself');
    assert.equal(await kept.keep({ name: 'smudge', says: 'a smudge', rows: ['k'] }), false, 'nor one with a fault');

    let clock = now();
    const another = keptBank(store, createBank([]), { now: () => clock });
    assert.equal(another.size, 0);
    const started = keptBank(store, createBank([]), { now });
    await started.ready();
    assert.equal(started.size, 1, 'a service that starts can say how many it has kept');
    const { raw, found, missing } = await another.fill({ format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Tea', caption: 'Tea.', picture: { type: 'stage', place: 'kitchen', things: [{ id: 't', is: 'teabag', spot: 'left' }, { id: 'c', is: 'cloth', spot: 'right' }], moves: [{ do: 'pulse', on: 't' }] } }] });
    assert.deepEqual([found, missing], [['tea-bag'], ['cloth']], 'it looks in the store for what it lacks');
    assert.deepEqual(raw.drawings['tea-bag'], { rows: BEE, colours: { W: '#ffffff' } });
    assert.equal(another.size, 1);

    // the first copy draws one more: the other finds it once it looks again, which is not at every reel
    assert.equal(await kept.keep({ name: 'cloth', says: 'a cloth', rows: jar().rows, seen: 'a cloth' }), true);
    assert.equal(await another.find('cloth'), null, 'it looked a moment ago');
    clock += 61_000;
    assert.equal((await another.find('cloths')).name, 'cloth');
  });

  it('never brings back a picture kept under words with two meanings', async () => {
    const store = new DiskStore(join(dir, 'two'));
    await store.put('bank/drawn/blue-light.json', JSON.stringify({ name: 'blue-light', says: 'a blue light', rows: BEE, colours: { W: '#ffffff' }, seen: 'a blue light', day: '2026-12-11' }));
    const kept = keptBank(store, createBank([], [], { twoMeanings: [{ words: 'blue light', picture: 'emergency-blue-light', other: 'blue light itself' }] }), { now });
    assert.equal(await kept.find('blue light'), null);
    assert.equal(kept.size, 0);
    assert.equal(await kept.keep({ name: 'blue-light', says: 'a blue light', rows: BEE, colours: { W: '#ffffff' }, seen: 'a blue light' }), false);
  });

  it('reads a list of what is kept when it wakes, and a picture only when a reel names it, however many are kept', async () => {
    const disk = new DiskStore(join(dir, 'many')), asked = { list: 0, get: [] };
    for (let i = 0; i < 30; i++) await disk.put(`bank/drawn/gadget-${i}.json`, JSON.stringify({ name: `gadget-${i}`, says: `gadget ${i}`, rows: jar().rows, seen: `gadget ${i}`, day: '2026-12-11' }));
    await disk.put('bank/drawn/bee.json', JSON.stringify({ ...teaBag, name: 'bee' }));
    const store = { list: (prefix) => { asked.list++; return disk.list(prefix); }, get: (key) => { asked.get.push(key); return disk.get(key); }, put: (key, body) => disk.put(key, body) };
    const kept = keptBank(store, createBank([{ ...bee(), says: 'a bee' }]), { now });
    await kept.ready();
    assert.deepEqual([asked.list, asked.get, kept.size], [1, [], 31], 'it knows what is kept, and has read none of it; the bee it has already is its own');
    const stage = (things) => ({ format: 'pixelreel/1', title: 'Gadgets', scenes: [{ title: 'Gadgets', caption: 'Gadgets.', picture: { type: 'stage', place: 'home', things, moves: [{ do: 'pulse', on: 'a' }] } }] });
    const both = await Promise.all([kept.fill(stage([{ id: 'a', is: 'Gadget 7', spot: 'left' }, { id: 'b', is: 'bees', spot: 'right' }])), kept.fill(stage([{ id: 'a', is: 'gadget-7', spot: 'left' }]))]);
    assert.deepEqual(both.map((one) => [one.found, one.missing]), [[['gadget-7', 'bee'], []], [['gadget-7'], []]]);
    assert.deepEqual(asked.get, ['bank/drawn/gadget-7.json'], 'one picture read, once, for two reels that asked at the same moment');
    assert.equal((await kept.find('gadget 12')).name, 'gadget-12');
    assert.equal(await kept.find('gadget 99'), null);
    assert.deepEqual([asked.list, asked.get.length, kept.size], [1, 2, 31]);
    assert.equal(await kept.keep({ name: 'gadget-3', says: 'another gadget 3', rows: jar().rows, seen: 'a gadget' }), false, 'one that is kept already is not drawn over, read or not');
    assert.equal(JSON.parse(await disk.get('bank/drawn/gadget-3.json')).says, 'gadget 3');
  });

  it('calls a thing with no picture yet by what the lists call it, so one drawn for a reel is found by all its words', async () => {
    const names = [
      { group: 'energy', name: 'pylon', says: 'an electricity pylon', words: ['power pylon', 'transmission tower'] },
      { group: 'energy', name: 'fuse', says: 'a fuse', words: ['pylon'] },   // a word another name has as its name: the name keeps it
      { group: 'energy', name: 'Not A Name', says: 'nothing' }
    ];
    const bank = createBank([{ ...bee(), says: 'a bee' }], names);
    assert.deepEqual(bank.named('Transmission towers'), { name: 'pylon', says: 'an electricity pylon', words: ['power pylon', 'transmission tower'] });
    assert.equal(bank.named('pylons').name, 'pylon');
    assert.equal(bank.named('lamp post'), null);
    assert.equal(createBank([bee()]).named('pylon'), null, 'pictures given alone come with no lists');
    assert.equal(bank.find('transmission tower'), null, 'a name is not a picture');

    const stage = (things) => ({ format: 'pixelreel/1', title: 'Power', scenes: [{ title: 'Power', caption: 'Power.', picture: { type: 'stage', place: 'outside', things, moves: [{ do: 'pulse', on: 'a' }] } }] });
    const { raw, missing } = fill(stage([{ id: 'a', is: 'Power pylons', spot: 'left' }, { id: 'b', is: 'transmission tower', spot: 'right' }, { id: 'c', is: 'lamp post', spot: 'middle' }]), bank);
    assert.deepEqual(missing, ['pylon', 'lamp-post'], 'one thing, by the name the lists give it; and a thing on no list by its own');
    assert.deepEqual(raw.scenes[0].picture.things.map((thing) => [thing.is, thing.label]), [['pylon', 'Pylon'], ['pylon', 'Pylon'], ['lamp-post', 'Lamp post']]);

    const kept = keptBank(new DiskStore(join(dir, 'named')), bank, { now });
    assert.deepEqual(kept.named('power pylon').name, 'pylon');
    assert.equal(await kept.keep({ name: 'pylon', says: 'an electricity pylon', rows: jar().rows, seen: 'a transmission tower' }), true);
    assert.equal((await kept.find('Transmission towers')).name, 'pylon', 'drawn once, it is found by every word the lists have for it');
    assert.deepEqual((await kept.fill(stage([{ id: 'a', is: 'power pylon', spot: 'left' }]))).found, ['pylon']);
    assert.equal(createBank().named('honeybees').name, 'bee', 'the bank in this repository reads its own lists');
  });

  it('carries on when the store cannot be read or written, and never takes a kept file that is not a picture', async () => {
    const fails = async () => { throw new Error('no bucket'); }, said = [], broken = { get: fails, put: fails, list: fails };
    const kept = keptBank(broken, createBank([]), { log: (line) => said.push(line) });
    assert.equal(await kept.find('tea bag'), null);
    assert.equal(await kept.keep(teaBag), true, 'it is still found until the service restarts');
    assert.ok(await kept.find('tea bag'));
    assert.deepEqual(said, ['bank: the pictures kept in the store could not be listed: no bucket', 'bank: tea-bag could not be kept: no bucket']);
    const store = new DiskStore(join(dir, 'b'));
    await store.put('bank/drawn/cloth.json', JSON.stringify({ name: 'cloth', says: 'a cloth', rows: ['k'] }));
    await store.put('bank/drawn/soap.json', 'not json');
    await store.put('bank/drawn/notes.txt', 'not a picture');
    const odd = keptBank(store, createBank([]), { log: (line) => said.push(line) });
    assert.equal(await odd.find('cloth'), null);
    assert.equal(await odd.find('soap'), null);
    assert.match(said.at(-1), /^bank: bank\/drawn\/soap.json could not be read: /);
    assert.equal(odd.size, 0);
  });

  it('asks again for a kept picture the store did not give, as the next reel names it', async () => {
    const store = new DiskStore(join(dir, 'hiccup')), said = [];
    assert.equal(await keptBank(store, createBank([])).keep(teaBag), true);
    let fails = 1;
    const kept = keptBank({ list: (under) => store.list(under), put: (...file) => store.put(...file), get: async (key) => { if (fails) { fails -= 1; throw new Error('503'); } return store.get(key); } }, createBank([]), { log: (line) => said.push(line) });
    assert.equal(await kept.find('tea bag'), null);
    assert.deepEqual([said, kept.size], [['bank: bank/drawn/tea-bag.json could not be read: 503'], 1]);
    assert.equal((await kept.find('tea bag'))?.name, 'tea-bag');
    assert.deepEqual([said.length, kept.size], [1, 1]);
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

  it('brings home what the service drew: a tray of the listed ones the bank lacks, and the names on no list', () => {
    const dir = fresh('home'), kept = join(dir, 'kept');
    mkdirSync(kept);
    take(trayOf(dir, [jar()]), { dir, seen: { 1: 'a jar of honey' }, by });
    writeFileSync(join(kept, 'honeybee.json'), JSON.stringify({ ...bee(), name: 'honeybee', says: 'a honeybee', seen: 'a bee', day: '2026-12-11' }));
    writeFileSync(join(kept, 'honey-jar.json'), JSON.stringify({ ...jar(), says: 'a jar of honey', seen: 'a jar' }));
    writeFileSync(join(kept, 'air-tank.json'), JSON.stringify({ ...jar(), name: 'air-tank', says: 'a diver\'s air tank', seen: 'an air tank' }));
    writeFileSync(join(kept, 'torn.json'), '{"name":');
    const { tray, unlisted, had, broken } = home(kept, { dir });
    assert.deepEqual(tray, [{ name: 'bee', rows: BEE, colours: { W: '#dff3ff' } }], 'under the list\'s own name, with nothing of the reel it was drawn for');
    assert.deepEqual(unlisted, [{ name: 'air-tank', says: 'a diver\'s air tank', words: [] }]);
    assert.deepEqual([had, broken], [['honey-jar'], ['torn.json']]);
    assert.deepEqual(take(trayOf(dir, tray), { dir, seen: { 1: 'a bee' }, by }).taken, ['bee'], 'and goes in like any tray, looked at again');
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

  it('notes what a drawing was taken for, and after two drawings nobody knew stops asking for the name', () => {
    const dir = fresh('tried');
    const other = (letter) => bee({ rows: BEE.map((row) => row.replace(/y/g, letter)) });
    take(trayOf(dir, [bee(), jar()]), { dir, seen: { 1: 'a striped bun', 2: 'jar of honey' }, by });
    assert.deepEqual([...readTried(dir)].map(([name, tries]) => [name, tries.map((one) => one.seen)]), [['bee', ['a striped bun']]]);
    assert.deepEqual([...leftOut(dir)], [], 'once is not enough');
    take(trayOf(dir, [bee()]), { dir, seen: { 1: 'a bun again' }, by });
    assert.equal(readTried(dir).get('bee').length, 1, 'the same drawing shown again is not another try');
    take(trayOf(dir, [other('o')]), { dir, seen: { 1: 'a tiger' }, by });
    assert.deepEqual(readTried(dir).get('bee').map((one) => one.seen), ['a striped bun', 'a tiger']);
    assert.deepEqual([...leftOut(dir)], ['bee']);
    assert.equal(TRIES, 2);
    assert.deepEqual(bankFaults(dir), []);
    assert.match(readFileSync(join(dir, 'tried.jsonl'), 'utf8'), /^\{"name":"bee","tries":\[.*\]\}\n$/, 'one name a line');
    // one known at last is taken, and is no longer on the list of the tried
    assert.deepEqual(take(trayOf(dir, [other('r')]), { dir, seen: { 1: 'a bee' }, by }).taken, ['bee']);
    assert.deepEqual([...readTried(dir)], []);
    assert.deepEqual(bankFaults(dir), []);
  });

  it('counts a name whoever drew gave up on as a drawing nobody knew', () => {
    const dir = fresh('gave-up');
    assert.deepEqual(gaveUp(['bee', 'wasp'], { dir }), { noted: ['bee'], left: [{ name: 'wasp', why: 'its name is not on a list of names (bank/names)' }] });
    assert.deepEqual([...leftOut(dir)], []);
    take(trayOf(dir, [bee(), jar()]), { dir, seen: { 1: 'a striped bun', 2: 'jar of honey' }, by });
    assert.deepEqual([...leftOut(dir)], ['bee'], 'given up on once and not known once');
    assert.deepEqual(gaveUp(['honey-jar'], { dir }), { noted: [], left: [{ name: 'honey-jar', why: 'the bank has it' }] });
    assert.deepEqual(bankFaults(dir), []);
  });

  it('takes one passed by eye, and never one whose name is on no list', () => {
    const dir = fresh('passes');
    const tray = trayOf(dir, [bee(), { name: 'wasp', rows: BEE, colours: { W: '#dff3ff' } }]);
    const { taken, left } = take(tray, { dir, seen: { 1: 'a striped fly' }, pass: ['bee', 'wasp'], by });
    assert.deepEqual(taken, ['bee']);
    assert.deepEqual(left, [{ name: 'wasp', why: 'its name is not on a list of names (bank/names)' }]);
    assert.equal(readPictures(dir)[0].seen, 'a striped fly (passed by eye)', 'what it was taken for is kept beside it, and that somebody passed it all the same');
    const unseen = fresh('unseen');
    take(trayOf(unseen, [bee()]), { dir: unseen, pass: ['bee'], by });
    assert.equal(readPictures(unseen)[0].seen, 'passed by eye');
  });

  it('says a picture passed by the two judges of a lot was judged fair with its name, not passed by eye', () => {
    const dir = fresh('fair');
    take(trayOf(dir, [bee(), jar()]), { dir, seen: { 1: 'a striped fly', 2: 'a jar of honey' }, pass: ['bee', 'honey-jar'], fair: true, by });
    assert.deepEqual(readPictures(dir).map((p) => [p.name, p.seen]), [['bee', `a striped fly (${FAIR})`], ['honey-jar', 'a jar of honey']]);
    assert.deepEqual([...readTried(dir)], [], 'and nothing is noted as not known');
  });

  it('never lists another name for one of the player\'s own things, which nothing would find in the bank', () => {
    const dir = fresh('player-words');
    const { added, left, dropped } = listNames({ tech: [{ name: 'television', says: 'a television' }, { name: 'radio', says: 'a radio', words: ['wireless', 'smartphone'] }] }, { dir });
    assert.equal(added, 1);
    assert.deepEqual(left, [{ name: 'television', why: 'it is the player\'s own tv' }]);
    assert.deepEqual(dropped, [{ name: 'radio', word: 'smartphone', why: 'it is the player\'s own phone' }]);
    writeFileSync(join(dir, 'names', 'tech.jsonl'), `${JSON.stringify({ name: 'radio', says: 'a radio', words: ['mobile phone'] })}\n`);
    assert.deepEqual(bankFaults(dir), ['names/tech: radio: "mobile phone" is the player\'s own phone (BUILT_IN_WORDS in service/bank.mjs), so nothing is found by it here']);
    writeFileSync(join(dir, 'names', 'tech.jsonl'), `${JSON.stringify({ name: 'whistle', says: 'a whistle', words: ['umpire'] })}\n`);
    assert.deepEqual(bankFaults(dir), ['names/tech: whistle: "umpire" is somebody (service/somebody.mjs), and nobody in the bank is a person']);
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
      { name: 'dog', why: 'the player has a dog built in already' }, { name: 'honeybee', why: 'bee is found by that name' },
      { name: 'not json', why: 'this line is not JSON' }, { name: 'Moth', why: '"name" must be small letters, numbers and dashes, such as honey-jar' },
      { name: 'bee', why: 'it is listed already' }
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
    assert.deepEqual(listNames({ animals: [{ name: 'wasp', says: 'a wasp' }] }, { dir }), { added: 0, widened: 0, left: [{ name: 'wasp', why: 'it is listed already' }], dropped: [] });
  });

  it('gives a name the lists have already any new word for it, wherever it is proposed, and its picture is found by that word at once', () => {
    const dir = fresh('widened');
    take(trayOf(dir, [bee()]), { dir, seen: { 1: 'a bee' }, by });
    assert.equal(createBank(readPictures(dir)).find('worker bee'), null);
    const again = listNames({ insects: [{ name: 'bee', says: 'a busy bee', words: ['honeybee', 'worker bee', 'honey pot', 'bumble bee'] }, { name: 'ant', says: 'an ant', words: ['pismire'] }] }, { dir });
    assert.deepEqual(again, { added: 0, widened: 2, left: [], dropped: [{ name: 'bee', word: 'honey pot', why: 'honey-jar is found by it' }] });
    assert.deepEqual(readNames(dir).filter((e) => e.name === 'bee').map((e) => [e.group, e.says, e.words]), [['animals', 'a bee', ['honeybee', 'worker bee', 'bumble bee']]], 'it stays where it was, as what it was');
    assert.equal(createBank(readPictures(dir)).find('Worker bees').name, 'bee');
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(dir, 'pictures', 'animals.jsonl'), 'utf8').trim())), ['name', 'rows', 'colours', 'by', 'day', 'seen'], 'a picture\'s line holds its drawing: what finds it is its name\'s on the lists');
    const many = listNames({ animals: [{ name: 'ant', says: 'an ant', words: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((l) => `emmet ${l}`) }] }, { dir });
    assert.deepEqual([many.widened, many.dropped], [1, [{ name: 'ant', word: 'emmet h', why: 'a name is found by 8 other words at most' }, { name: 'ant', word: 'emmet i', why: 'a name is found by 8 other words at most' }]]);
    assert.deepEqual(bankFaults(dir), []);
  });

  it('follows a name changed to say what its picture shows wherever the tools keep names, and never lists words with two meanings again', () => {
    const dir = fresh('two-meanings');
    writeFileSync(join(dir, 'names', 'animals.jsonl'), `${JSON.stringify({ name: 'honeybee', says: 'a bee', words: ['worker bee'] })}\n${JSON.stringify({ name: 'ant', says: 'an ant', words: [] })}\n`);
    writeFileSync(join(dir, 'two-meanings.jsonl'), `${JSON.stringify({ words: 'bee', picture: 'honeybee', other: 'a spelling bee', was: 'bee' })}\n${JSON.stringify({ words: 'worker', picture: 'honeybee', other: 'a person at work' })}\n`);
    // tried and flagged under the old name, before it changed
    writeFileSync(join(dir, 'tried.jsonl'), `${JSON.stringify({ name: 'bee', tries: [{ seen: 'a bun', drawing: 'aaaaaaaa' }] })}\n`);
    assert.deepEqual([...readTried(dir).keys()], ['honeybee']);
    assert.deepEqual(gaveUp(['bee'], { dir }).noted, ['honeybee']);
    assert.deepEqual([...leftOut(dir)], ['honeybee']);
    // a tray drawn to a brief from before is taken under the name now, and passed by either
    assert.deepEqual(take(trayOf(dir, [bee()]), { dir, pass: ['bee'], by }).taken, ['honeybee']);
    assert.deepEqual(readPictures(dir).map((p) => p.name), ['honeybee']);
    assert.equal(flag('bee', { dir }).name, 'honeybee');
    assert.deepEqual([...readFlags(dir).keys()], ['honeybee']);
    assert.deepEqual(bankFaults(dir), []);
    // the words are nobody's, as a name or a word for one
    const { left, dropped } = listNames({ animals: [{ name: 'bee', says: 'a bee' }, { name: 'wasp', says: 'a wasp', words: ['worker', 'yellowjacket'] }] }, { dir });
    assert.deepEqual(left, [{ name: 'bee', why: 'it also means a spelling bee: name what the picture shows' }]);
    assert.deepEqual(dropped, [{ name: 'wasp', word: 'worker', why: 'it also means a person at work: name what the picture shows' }]);
    // and the faults: a name or word back on a list, the old name listed still, a picture on no list, a broken line
    writeFileSync(join(dir, 'names', 'food.jsonl'), `${JSON.stringify({ name: 'honey-jar', says: 'a jar of honey', words: ['bee pot', 'worker'] })}\n${JSON.stringify({ name: 'bee', says: 'a bee' })}\n`);
    writeFileSync(join(dir, 'two-meanings.jsonl'), `${readFileSync(join(dir, 'two-meanings.jsonl'), 'utf8')}${JSON.stringify({ words: 'jar', picture: 'jam-jar', other: 'a jar of anything' })}\n{"words": 3}\n`);
    const faults = bankFaults(dir);
    for (const like of [
      /names\/food: honey-jar: "worker" also means a person at work, so nothing is found by it/, /names\/food: bee: "bee" also means a spelling bee/,
      /two meanings: bee: bee is on a list of names still, though it was changed to honeybee/, /two meanings: jar: its picture jam-jar is not on a list of names/,
      /two meanings: 3: a line is \{ "words", "picture", "other", "was"\? \}/
    ]) assert.ok(faults.some((fault) => like.test(fault)), `${like}\n${faults.join('\n')}`);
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

  it('flags a picture to be drawn again, one name a line, and takes the flag away', () => {
    const dir = fresh('flags');
    take(trayOf(dir, [bee(), jar()]), { dir, seen: { 1: 'a bee', 2: 'a jar of honey' }, by });
    const print = (name) => printOf(readPictures(dir).find((picture) => picture.name === name));
    assert.match(print('bee'), /^[0-9a-f]{8}$/);
    assert.throws(() => flag('ant', { dir }), { code: 'missing' }, 'nothing to draw again: the ant has no picture');
    assert.deepEqual(flag('honey-jar', { dir, at: '2026-12-15T10:00:00.000Z' }), { name: 'honey-jar', drawing: print('honey-jar'), at: '2026-12-15T10:00:00.000Z' });
    assert.deepEqual(flag('bee', { dir, drawing: print('bee'), at: '2026-12-15T10:01:00.000Z' }).at, '2026-12-15T10:01:00.000Z');
    assert.deepEqual(flag('bee', { dir, at: '2026-12-15T11:00:00.000Z' }).at, '2026-12-15T10:01:00.000Z', 'flagged again, it keeps when it was first flagged');
    assert.equal(readFileSync(join(dir, 'flags.jsonl'), 'utf8'), [
      { name: 'bee', drawing: print('bee'), at: '2026-12-15T10:01:00.000Z' }, { name: 'honey-jar', drawing: print('honey-jar'), at: '2026-12-15T10:00:00.000Z' }
    ].map((line) => `${JSON.stringify(line)}\n`).join(''), 'one name a line, in the order of the names');
    assert.throws(() => flag('honey-jar', { dir, on: false, drawing: '00000000' }), { code: 'redrawn' }, 'a picture drawn again since it was seen is left as it is');
    assert.deepEqual(bankFaults(dir), []);
    assert.equal(flag('honey-jar', { dir, on: false }), null);
    assert.deepEqual([...readFlags(dir).keys()], ['bee']);
    flag('bee', { dir, on: false });
    assert.equal(existsSync(join(dir, 'flags.jsonl')), false, 'with no flag left there is no file, so a flag taken back leaves the bank as it was');
  });

  it('takes a flagged picture drawn again without being told to, and its flag goes', () => {
    const dir = fresh('flag-again');
    take(trayOf(dir, [bee()]), { dir, pass: ['bee'], by });
    flag('bee', { dir });
    const second = bee({ rows: BEE.map((row) => row.replace(/y/g, 'o')) });
    assert.deepEqual(take(trayOf(dir, [second]), { dir, pass: ['bee'], by }), { taken: ['bee'], left: [] });
    assert.equal(readPictures(dir)[0].rows[2], 'kokokok.');
    assert.deepEqual([...readFlags(dir)], []);
    assert.equal(existsSync(join(dir, 'flags.jsonl')), false);
    assert.deepEqual(take(trayOf(dir, [bee()]), { dir, pass: ['bee'], by }).left, [{ name: 'bee', why: 'the bank has it already (--again replaces it)' }], 'and one not flagged is kept');
  });

  it('says what is wrong with the flags', () => {
    const dir = fresh('flag-faults');
    take(trayOf(dir, [bee()]), { dir, pass: ['bee'], by });
    const drawn = printOf(readPictures(dir)[0]);
    writeFileSync(join(dir, 'flags.jsonl'), `${[
      { name: 'bee', drawing: 'deadbeef', at: 'T' }, { name: 'ant', drawing: drawn, at: 'T' }, { name: 'wasp', drawing: drawn, at: 'T' }, { name: 'honey-jar' }
    ].map((line) => JSON.stringify(line)).join('\n')}\n{"name": "bee\n`);
    const faults = bankFaults(dir);
    for (const like of [
      /^flags: bee: has been drawn again since it was flagged/, /^flags: ant: has no picture in the bank to draw again/, /^flags: wasp: is not on a list of names/,
      /^flags: honey-jar: a flag is \{ "name", "drawing", "at" \}/, /^flags: a line is not JSON/
    ]) assert.ok(faults.some((fault) => like.test(fault)), `${like}\n${faults.join('\n')}`);
    assert.equal(bankCounts(dir).all.flagged, 0, 'a flag on a drawing the bank no longer has counts for nothing');
  });

  it('counts each group and the whole bank: listed, drawn, left to draw, gave up and flagged', () => {
    const dir = fresh('counts');
    take(trayOf(dir, [bee()]), { dir, seen: { 1: 'a bee' }, by });
    gaveUp(['ant', 'ant'], { dir });
    flag('bee', { dir });
    assert.deepEqual(bankCounts(dir), {
      groups: [
        { group: 'animals', listed: 2, drawn: 1, left: 0, gaveUp: 1, flagged: 1 },
        { group: 'food', listed: 1, drawn: 0, left: 1, gaveUp: 0, flagged: 0 }
      ],
      all: { listed: 3, drawn: 1, left: 1, gaveUp: 1, flagged: 1 }
    });
    const { groups, all } = bankCounts();
    assert.deepEqual([all.listed, all.drawn], [readNames().length, readPictures().length], 'the bank in this repository, every name and picture counted once');
    assert.equal(groups.reduce((sum, group) => sum + group.left + group.gaveUp + group.drawn, 0), all.listed);
  });

  it('reads the coverage figures when there are any, and shows none that are half right', () => {
    const dir = fresh('coverage'), file = join(dir, 'coverage.json');
    assert.deepEqual(readCoverage(dir), { coverage: null, faults: [] });
    writeFileSync(file, JSON.stringify({
      day: '2026-12-15', about: 'Of what reels asked for', figures: [{ label: ' Things reels asked for ', have: 812, of: 1040, note: 'kept out' }, { label: 'Everyday nouns', have: 0, of: 5000 }],
      groups: { animals: { have: 1, of: 2 }, insects: { have: 0, of: 9 } }, kept: 'out'
    }));
    assert.deepEqual(readCoverage(dir), {
      coverage: {
        figures: [{ label: 'Things reels asked for', have: 812, of: 1040 }, { label: 'Everyday nouns', have: 0, of: 5000 }],
        groups: { animals: { have: 1, of: 2 }, insects: { have: 0, of: 9 } }, day: '2026-12-15', about: 'Of what reels asked for'
      },
      faults: []
    });
    assert.deepEqual(bankFaults(dir), []);
    writeFileSync(file, JSON.stringify({ figures: [{ label: 'Nouns', have: 5, of: 4 }, { have: 1, of: 2 }], groups: { animals: { have: -1, of: 2 } }, day: 15 }));
    assert.deepEqual(readCoverage(dir), {
      coverage: null,
      faults: [
        'coverage: figure 1: "have" and "of" are whole numbers, "of" at least 1 and "have" no more than "of"', 'coverage: figure 2: "label" is a few words, 40 letters at most',
        'coverage: groups: animals: "have" and "of" are whole numbers, "of" at least 1 and "have" no more than "of"', 'coverage: "day" is a short line of words'
      ]
    });
    assert.ok(bankFaults(dir).includes('coverage: "day" is a short line of words'), 'the bank\'s checks say so too');
    for (const [text, fault] of [['{', 'the file is not JSON'], ['[]', 'the file is { "figures": [{ "label", "have", "of" }] }'], ['{"figures":[]}', '"figures" is a list of 1 to 6 figures']]) {
      writeFileSync(file, text);
      assert.deepEqual(readCoverage(dir), { coverage: null, faults: [`coverage: ${fault}`] }, text);
    }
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
    const { Image } = realCanvas, size = (buffer) => { const image = new Image(); image.src = buffer; return [image.width, image.height]; };
    assert.deepEqual(size(await sheetPng([farmyard(), farmyard()])), [2 * (PLACE_SIZE.cols * 4 + 30) + 10, PLACE_SIZE.rows * 4 + 46 + 10], 'places two a row, each whole');
    assert.deepEqual(size(await stagedPng([farmyard()], { perRow: 1 })), [320 * 2 + 20 + 10, 180 * 2 + 40 + 10], 'and each as a scene, with things standing in it');
  });

  it('tells whoever draws a place its size, where things stand on it, and the names', () => {
    const told = placeBrief([{ name: 'farmyard', says: 'a farm' }]);
    assert.match(told, new RegExp(`exactly ${PLACE_SIZE.cols} letters across and ${PLACE_SIZE.rows}\\s+rows down`));
    assert.match(told, /Rows 49 to 60 \(counting from 0\) are the ground or floor: things stand on row 49/);
    assert.match(told, /have their feet at row 21/);
    assert.match(told, /## The places to draw\n\n- farmyard: a farm\n/);
    assert.ok(!placeBrief().includes('The places to draw'));
  });

  it('lists places apart from things: a place may be found by a word a thing has, and never takes a thing\'s name', () => {
    const dir = fresh('places');
    const { added, left, dropped } = listNames({
      places: [{ name: 'farmyard', says: 'a farm', words: ['farm', 'honey pot'] }, { name: 'kitchen', says: 'a kitchen' }, { name: 'bee', says: 'a bee place' }, { name: 'barnyard', says: 'a barnyard', words: ['farm'] }],
      animals: [{ name: 'farmyard', says: 'a farm animal' }, { name: 'barn-owl', says: 'a barn owl', words: ['farm'] }]
    }, { dir });
    assert.equal(added, 3);
    assert.deepEqual(left, [
      { name: 'kitchen', why: 'the player has a place called kitchen built in already' },
      { name: 'bee', why: 'the lists have a thing called that already' },
      { name: 'farmyard', why: 'the lists have a place called that already' }
    ]);
    assert.deepEqual(dropped, [{ name: 'barnyard', word: 'farm', why: 'farmyard is found by it' }], 'two places never share a word, though a place and a thing may');
    assert.deepEqual(readNames(dir).filter((e) => e.group === PLACE_GROUP).map((e) => [e.name, e.words]), [['farmyard', ['farm', 'honey pot']], ['barnyard', []]]);
    assert.deepEqual(readNames(dir).find((e) => e.name === 'barn-owl').words, ['farm']);
    assert.deepEqual(bankFaults(dir), []);
    const tray = trayOf(dir, [farmyard()]);
    assert.deepEqual(take(tray, { dir, seen: { 1: 'a farm' }, by }).taken, ['farmyard']);
    assert.deepEqual(bankFaults(dir), []);
    assert.equal(createBank(readPictures(dir)).findPlace('farm').name, 'farmyard');
    assert.deepEqual(bankPlaces(dir), [{ name: 'farmyard', says: 'a farm' }]);
  });
});

describe('the bank in this repository', () => {
  it('has Crimea on the map of Ukraine, as the United Nations counts it', () => {
    const { rows } = readPictures().find((picture) => picture.name === 'map-of-ukraine');
    assert.deepEqual(rows.slice(13, 17).map((row) => /[gG]/.test(row.slice(14, 22))), [true, true, true, true]);
    assert.ok([12, 13, 14].every((y) => /[gG]/.test(rows[y][16])), 'joined to the rest by its neck of land');
  });

  const names = readNames(), pictures = readPictures();

  it('has Israel, the West Bank and Gaza on one map, whichever of the two peoples it is asked for by, in the same colours on all three', () => {
    const bank = createBank(), rows = (name) => pictures.find((picture) => picture.name === name).rows.join(''), dots = (name, colour) => rows(name).split(colour).length - 1;
    for (const asked of ['map of israel', 'map of palestine', 'palestine map']) assert.equal(bank.find(asked)?.name, 'map-of-israel-and-palestine', asked);
    const both = 'map-of-israel-and-palestine', share = dots(both, 'o') / (dots(both, 'o') + dots(both, 't'));
    assert.ok(Math.abs(share - 0.225) < 0.02, `the West Bank and Gaza are 22.5% of the land, and ${(share * 100).toFixed(1)}% of the map`);
    for (const name of ['map-of-gaza', 'map-of-the-west-bank']) assert.ok(dots(name, 'o') > 50 && dots(name, 't') > 20 && dots(name, 'g') === 0, name);
  });

  it('has the whole alphabet as one set: every letter as tall as the next, in the same colours', () => {
    const letters = [...'abcdefghijklmnopqrstuvwxyz'].map((letter) => pictures.find(({ name }) => name === `letter-${letter}`));
    assert.deepEqual(letters.map((picture) => picture?.rows.length), Array(26).fill(17));
    for (const { name, rows, colours } of letters) assert.deepEqual([[...new Set(rows.join(''))].sort().join(''), colours], ['.Bbhk', { h: '#4a82d0' }], name);
  });

  it('has 0 to 9 as one set with the letters, and makes every longer number out of those same digits', () => {
    const of = (name) => pictures.find((picture) => picture.name === `number-${name}`);
    const digits = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'].map(of);
    for (const { name, rows, colours } of digits) assert.deepEqual([rows.length, rows[0].length, [...new Set(rows.join(''))].sort().join(''), colours], [17, 14, '.Bbhk', { h: '#4a82d0' }], name);
    for (const [name, [tens, ones]] of Object.entries({ ten: '10', eleven: '11', twelve: '12', thirteen: '13', 24: '24', 28: '28' })) {
      assert.deepEqual(of(name).rows, digits[tens].rows.map((row, i) => `${row}.${digits[ones].rows[i]}`), name);
    }
  });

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
      const place = picture.group === PLACE_GROUP;
      assert.equal((place ? bank.findPlace : bank.find)(picture.name)?.name, picture.name);
      assert.equal(isPlaceDrawing(picture), place, `${picture.name} is a place only if it is in the places group`);
      assert.deepEqual(drawingsProblems({ [picture.name]: { rows: picture.rows, ...(picture.colours ? { colours: picture.colours } : {}) } }), [], picture.name);
    }
  });

  it('has a picture for a common word a reel names, so it is never drawn afresh', () => {
    // "message" was drawn three times over on the website for want of one, twice on 16 Dec 2026
    const bank = createBank(pictures);
    for (const wanted of ['message', 'messages', 'Message']) assert.equal(bank.find(wanted)?.name, 'text-message', wanted);
  });

  it('credits every set its pictures were made from by code, with its licence, on the website and in its notices', () => {
    // drawn by Claude or the player itself, or made from somebody's free work: each such set is named, as its licence asks
    const SETS = [['flag-icons', 'MIT licence'], ['Fluent Emoji', 'MIT licence'], ['Natural Earth', 'public domain']];
    const credits = readFileSync(new URL('../site/pages/credits.md', import.meta.url), 'utf8'), notices = readFileSync(new URL('../bank/notices.md', import.meta.url), 'utf8');
    const items = credits.split('\n- ').map((item) => item.replace(/\s+/g, ' '));
    for (const by of new Set(pictures.map((picture) => picture.by))) {
      if (/^Claude|the player's own drawing/.test(by)) continue;
      const set = SETS.find(([name]) => by.includes(name));
      assert.ok(set, `"${by}" is a set the credits and notices name`);
      assert.ok(items.some((item) => item.includes(set[0]) && item.includes(set[1])), `the credits name ${set[0]} with its licence, ${set[1]}`);
      assert.ok(notices.includes(set[0]), `bank/notices.md names ${set[0]}`);
    }
    assert.match(notices, /Copyright \(c\) Microsoft Corporation\.[\s\S]*Permission is hereby granted/, 'with the icons\' licence in full');
    assert.match(notices, /Copyright \(c\) 2013 Panayiotis Lipiridis[\s\S]*Permission is hereby granted/, 'and the flags\'');
  });

  it('offers whoever writes a reel each place it has drawn, with what it is', () => {
    const drawn = pictures.filter((picture) => picture.group === PLACE_GROUP);
    assert.ok(drawn.length >= 20);
    assert.deepEqual(bankPlaces().map((place) => place.name), drawn.map((picture) => picture.name).sort());
    assert.ok(bankPlaces().every((place) => place.says === names.find((entry) => entry.name === place.name).says));
  });
});
