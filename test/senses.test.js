import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { bankFaults } from '../scripts/bank.mjs';
import { createBank, fill, readSenses, readTwoMeanings, senseIn } from '../service/bank.mjs';
import { createLookUp } from '../service/hints.mjs';
import { swapsIn } from '../service/swap.mjs';

const bank = createBank();
const reel = (say, things, { title = 'A reel', moves = [] } = {}) => ({ format: 'pixelreel/1', title, scenes: [{ title: 'A scene', caption: 'A scene', say, picture: { type: 'stage', place: 'plain', things, moves } }] });
/** The picture a thing called `is` is in a reel that says `say`, and its label. */
const shown = (is, say, { label, title } = {}) => {
  const { raw } = fill(reel(say, [{ id: 'a', is, spot: 'middle', ...(label ? { label } : {}) }], { title }), bank);
  const [thing] = raw.scenes[0].picture.things;
  return { is: thing.is, label: thing.label };
};

describe('a word with two meanings', () => {
  it('shows no pore of a leaf, coral, wire or air hose for what a hospital means, and no rat for the rates', () => {
    for (const word of ['stoma', 'Your stoma', 'polyp', 'polyps', 'coil', 'breathing tube', 'rates', 'fines']) assert.equal(bank.find(word)?.name ?? null, null, word);   // a plain card with the word on it, which is honest
    assert.equal(bank.find('stomata').name, 'leaf-pore', 'and a leaf has its own');
    for (const [many, one] of [['boxes', 'box'], ['foxes', 'fox'], ['tomatoes', 'tomato'], ['tubes', 'tube'], ['cubes', 'cube']]) assert.equal(bank.find(many)?.name, bank.find(one)?.name, many);
  });

  it('is what the words said with it make it, both ways round', () => {
    for (const [word, say, is] of [
      // 23 Dec 2026: a tutor's "Year 8 pupil" was a giant eyeball in four reels out of four
      ['pupil', 'A Year 8 pupil can solve this in three steps.', 'children'],
      ['pupil', 'In the dark your pupil opens wide, and the retina gets more light.', 'eye-pupil'],
      ['button', 'Click the button to get a new link.', 'join-button'],
      ['button', 'Sew the button back on the shirt.', 'shirt-button'],
      ['exit', 'Take the second exit at the roundabout.', 'road'],
      ['exit', 'When the fire alarm rings, find the nearest exit.', 'fire-exit-sign'],
      ['bat', 'The batsman lifts the bat as the bowler runs in.', 'cricket-bat'],
      ['bat', 'A bat hunts at night by listening for echoes.', 'bat'],
      ['mouse', 'Move the mouse, and the cursor moves.', 'computer-mouse'],
      ['mouse', 'An owl can hear a mouse under the snow.', 'mouse'],
      ['crane', 'The crane is a tall bird that dances in the wetland.', 'crane-bird'],
      ['crane', 'A crane lifts the steel to the top floor.', 'crane'],
      ['bank', 'The river bank wears away in a flood.', 'riverbank'],
      ['bank', 'The bank lends you the money.', 'bank'],
      ['chips', 'Nvidia designs the chips inside the computer.', 'microchip'],
      ['chips', 'We had chips on the pier.', 'chips'],
      // 23 Dec 2026: a stained carpet stood rolled up in every scene of two reels about spilt wine
      // 23 Dec 2026: a database's "500 connection cap" was a baseball cap
      ['cap', 'Together they used up the database\'s cap, and nothing else could connect.', 'stop-sign'],
      ['cap', 'He pulled his cap down against the sun.', 'cap'],
      ['cap', 'Screw the cap back on the bottle.', 'bottle-top'],
      // 24 Dec 2026: and eight more that would have been as silly, asked of every picture with a one-word name
      // 25 Dec 2026: and what a letter from the hospital, the council, the bank or the court says
      ['tablet', 'Order your tablets in the NHS app.', 'pill'],
      ['tablet', 'Swipe across the screen of the tablet.', 'tablet-computer'],
      ['gown', 'Before the operation you put on a gown.', 'hospital-gown'],
      ['gown', 'She crosses the stage in a black gown to get her degree.', 'gown'],
      ['mask', 'You breathe the gas through a mask until you are asleep.', 'oxygen-mask'],
      ['code', 'The bank will never ask for the code it texted you.', 'verification-code'],
      ['code', 'A programmer writes code in Python.', 'computer-code'],
      ['gas', 'You used more gas than you paid for, so your bill went up.', 'gas-meter'],
      ['vat', 'They add VAT to the bill.', 'receipt'],
      ['seal', 'The court puts its seal on the order.', 'wax-seal'],
      ['seal', 'A seal dives under the ice for fish.', 'seal'],
      ['statement', 'The witness signs a statement for the police.', 'document'],
      ['statement', 'Look at your statement for a payment you do not know.', 'bank-statement'],
      ['post', 'Send it back by post, or online.', 'letter'],
      ['post', 'Her post online got a thousand likes.', 'social-media-post'],
      ['cap', 'The benefit cap limits how much you can get.', 'stop-sign'],
      ['portal', 'Upload it on the council portal.', 'browser-window'],
      ['plan', 'A payment plan lets you clear the arrears each month.', 'calendar'],
      ['plan', 'The architect draws a plan of the house.', 'blueprint'],
      ['leave', 'Tell your employer when your maternity leave starts.', 'calendar'],
      ['coach', 'Your work coach at the jobcentre will ring you.', 'person'],
      ['coach', 'The coach leaves Victoria at nine for Leeds.', 'coach'],
      ['clamp', 'They put a clamp on the wheel of the car.', 'car'],
      ['date', 'The date of your hearing is in the letter.', 'calendar'],
      ['date', 'A date is a sweet fruit from a palm.', 'dates'],
      ['test', 'The hearing test takes ten minutes.', 'ear'],
      ['pin', 'Never tell anybody your PIN.', 'password-box'],
      ['tick', 'Pull the tick out with tweezers, near the bite.', 'biting-tick'],
      ['bag', 'Bring the bag and your receipt back to the shop.', 'carrier-bag'],
      ['bag', 'Send one book to school in a named bag.', 'tote-bag'],
      ['mask', 'Wear a mask if you have a cough.', 'face-mask'],
      ['mask', 'The dancer lifts the mask to face the spirits.', 'mask'],
      ['net', 'Your net pay is what is left once tax comes off your salary.', 'payslip'],
      ['net', 'The fisherman throws the net over the side.', 'net'],
      ['pipeline', 'Every sales pipeline starts with a first call.', 'flow-chart'],
      ['pipeline', 'The pipeline carries oil across the desert.', 'pipeline'],
      ['pivot', 'A pivot table adds up the rows for you.', 'spreadsheet'],
      ['plaster', 'Let the plaster dry before you paint the wall.', 'plastering-trowel'],
      ['plaster', 'Put a plaster on the cut.', 'plaster'],
      ['sack', 'Your boss cannot just give you the sack.', 'box-of-belongings'],
      ['sack', 'Father Christmas carries a sack over his shoulder.', 'sack'],
      ['seed', 'Seed funding pays for the first year of a startup.', 'banknote'],
      ['seed', 'Push the seed into the soil and water it.', 'seed'],
      ['ticket', 'Raise a ticket with the IT team and wait for a reply.', 'form'],
      ['ticket', 'Show your ticket to the guard on the train.', 'ticket'],
      ['carpet', 'Red wine on the carpet? Blot it, do not rub.', 'rug'],
      ['carpet', 'The fitter cuts the carpet to the shape of the room.', 'carpet-roll'],
      ['seal', 'The king pressed his seal into hot wax.', 'wax-seal'],
      ['seal', 'A seal can hold its breath for half an hour.', 'seal'],
      ['mole', 'Show the doctor a mole on your skin that changes.', 'skin-mole'],
      ['mole', 'A mole digs all night.', 'mole'],
      ['jam', 'One car brakes, and the motorway has a jam.', 'traffic-jam'],
      ['jam', 'Spread jam on the scone.', 'jam-jar'],
      ['nail', 'Biting a nail is a habit, and the finger gets sore.', 'fingernail'],
      ['nail', 'A magnet pulls the nail, though they do not touch.', 'nail'],
      ['bulb', 'Plant the tulip bulb in soil in October.', 'flower-bulb'],
      ['bulb', 'The bulb glows when the wire gets hot.', 'lightbulb'],
      ['trunk', 'The trunk of an oak grows a ring a year.', 'tree-trunk'],
      ['spring', 'Squash a spring and it bounces back.', 'coiled-spring'],
      ['spring', 'Winter ends, and spring brings blossom.', 'cherry-blossom'],
      ['date', 'Put the date of the meeting in your diary.', 'calendar'],
      ['date', 'At iftar people eat a date and drink water.', 'dates'],
      ['match', 'Strike the match and hold it to the candle.', 'lit-match'],
      ['match', 'The referee stopped the match.', 'football'],
      ['ring', 'The boxer climbs into the ring.', 'boxing-ring'],
      ['ring', 'They swap a ring at the wedding.', 'ring'],
      ['letter', 'Every letter of the alphabet has a sound.', 'abc-letters'],
      ['letter', 'The council sends you a letter.', 'letter'],
      ['cell', 'The prisoner sits in a cell.', 'prison-bars'],
      ['cell', 'A cell copies its DNA before it divides.', 'body-cell'],
      ['plant', 'Workers at the factory call it the plant.', 'factory'],
      ['plant', 'A plant drinks through its roots.', 'plant'],
      ['tablet', 'Take one tablet of the medicine with food.', 'pill'],
      ['tablet', 'Swipe the screen of the tablet.', 'tablet-computer'],
      ['bolt', 'Tighten the bolt with a spanner.', 'nut-and-bolt'],
      ['bolt', 'A bolt from a storm is hotter than the Sun.', 'bolt'],
      ['ruler', 'The ruler of the empire lived in a palace.', 'crown'],
      ['plate', 'Where one plate slides under another there is an earthquake.', 'tectonic-plates'],
      ['plate', 'Put the food on a plate.', 'plate'],
      ['stool', 'With constipation the stool is hard and dry.', 'poo'],
      ['egg', 'Each month an ovary lets go of an egg.', 'egg-cell'],
      ['lift', 'Air under the wing gives the plane lift.', 'force-arrows'],
      ['lift', 'The lift goes to floor nine.', 'lift'],
      ['turkey', 'Turkey is a country, and Ankara is its capital.', 'flag-turkey'],
      ['trolley', 'Push the trolley round the supermarket.', 'shopping-trolley']
    ]) assert.equal(shown(word, say).is, is, `${word}: ${say}`);
  });

  it('is told by its label first, then the scene, the title, and last by two words of the whole reel', () => {
    assert.equal(shown('mouse', 'It is small and grey.', { label: 'Computer mouse' }).is, 'computer-mouse');
    assert.equal(shown('mouse', 'It is small and grey.', { title: 'How a computer works' }).is, 'computer-mouse');
    assert.equal(shown('mouse', 'It is small and grey.').is, 'mouse');
    const two = reel('It is small and grey.', [{ id: 'a', is: 'mouse', spot: 'middle' }]);
    const add = (say) => two.scenes.push({ title: 'More', caption: 'More', say, picture: { type: 'title', text: 'More' } });
    add('Look at the cursor.');
    assert.equal(fill(two, bank).raw.scenes[0].picture.things[0].is, 'mouse', 'one word somewhere else is not enough');
    add('Then use the keyboard.');
    assert.equal(fill(two, bank).raw.scenes[0].picture.things[0].is, 'computer-mouse');
  });

  it('is left alone where the reel uses the picture for something else, as most banks and letters are', () => {
    assert.deepEqual(shown('bank', 'The council floods the river plain on purpose.', { label: 'The council' }), { is: 'bank', label: 'The council' });
    // "touch" and "to" are no toes, and a dirty rock is in no band
    assert.equal(shown('nail', 'It does not need to touch.', { label: 'Iron nail' }).is, 'nail');
    assert.equal(shown('rock', 'Dirty rock and dust explain the darker bands.', { label: 'Dirty rock' }).is, 'rock');
    // a picture the reel brought is its own business, and one chosen for what it shows stays
    const own = { ...reel('Move the cursor.', [{ id: 'a', is: 'mouse', spot: 'middle' }]), drawings: { mouse: { rows: ['kkkk', 'kkkk', 'kkkk', 'kkkk'] } } };
    assert.equal(fill(own, bank).raw.scenes[0].picture.things[0].is, 'mouse');
    assert.equal(fill(reel('The cursor scares a mouse.', [{ id: 'a', is: 'mouse', spot: 'middle' }]), bank, { chosen: true }).raw.scenes[0].picture.things[0].is, 'mouse');
  });

  it('keeps its word under a picture that goes by another, and a person\'s look only on a person', () => {
    assert.deepEqual(shown('ruler', 'The ruler of the empire lived in a palace.'), { is: 'crown', label: 'Ruler' });
    assert.deepEqual(shown('mouse', 'Move the cursor.'), { is: 'computer-mouse', label: undefined });
    const { raw } = fill(reel('Checkmate: the king has nowhere to go.', [{ id: 'a', is: 'king', spot: 'middle', skin: 'light', hair: 'grey' }]), bank);
    assert.deepEqual(raw.scenes[0].picture.things[0], { id: 'a', is: 'chess-king', spot: 'middle' });
  });

  it('goes with what a move sends or turns a thing into', () => {
    const things = [{ id: 'a', is: 'computer', spot: 'left' }, { id: 'b', is: 'house', spot: 'right' }];
    const { raw } = fill(reel('The laptop gets a virus by email, from a hacker.', things, { moves: [{ do: 'send', what: 'virus', from: 'a', to: 'b' }, { do: 'change', who: 'b', what: 'virus' }] }), bank);
    assert.deepEqual(raw.scenes[0].picture.moves.map((move) => move.what), ['computer-virus', 'computer-virus']);
  });

  it('is a metaphor for a database, and still a bank', () => {
    assert.deepEqual(shown('bank', 'The bank keeps every record safe.', { label: 'Database' }), { is: 'bank', label: 'Database' });
  });

  it('hears a word as one or as several, and says nothing where nothing is said', () => {
    const senses = [{ is: 'toe-nail', near: ['toe', 'berry'] }, { is: 'claw', near: ['paw', 'two words'] }];
    assert.equal(senseIn(senses, 'Two toes.'), 'toe-nail');
    assert.equal(senseIn(senses, 'Berries!'), 'toe-nail');
    assert.equal(senseIn(senses, 'a toe, a paw, in two words'), 'claw', 'the most said wins');
    assert.equal(senseIn(senses, 'to touch'), null);
    assert.equal(senseIn(senses, 'a paw', 2), null);
    assert.equal(senseIn([], 'a paw'), null);
  });

  it('may be swapped for the other thing it means though the narrator says it, and for nothing else', () => {
    const raw = reel('The plant closed, and the town lost its jobs.', [{ id: 'a', is: 'plant', spot: 'middle' }]);
    const senses = (name) => bank.senses(name).map(({ is }) => is), known = new Set(['factory', 'computer']);
    const of = (use, ...more) => swapsIn({ swaps: [{ scene: 1, picture: 1, use }] }, raw, known, ...more).map(({ to }) => to);
    assert.deepEqual([of('factory', senses), of('computer', senses), of('factory')], [['factory'], [], []]);
  });

  it('may be swapped for what its label means, though the picture has that word in its own name', () => {
    // "Tablets" on a tablet computer was held to be right, as "tablet" is a word of its name (25 Dec 2026)
    const raw = reel('Take two of them a day.', [{ id: 'a', is: 'tablet-computer', spot: 'middle', label: 'Tablets' }]), senses = (name) => bank.senses(name).map(({ is }) => is);
    const of = (use) => swapsIn({ swaps: [{ scene: 1, picture: 1, use }] }, raw, new Set(['pill', 'computer']), senses).map(({ to }) => to);
    assert.deepEqual([of('pill'), of('computer')], [['pill'], []]);
  });

  it('is named to the writer as the thing the visitor means', () => {
    const lookUp = createLookUp(bank.things(), { find: bank.find, senses: bank.senses, twoMeanings: readTwoMeanings() });
    const first = (words) => lookUp(words)[0];
    assert.equal(first('Why does my mouse make the cursor jump?'), 'computer-mouse');
    assert.equal(first('Why did a mouse eat my cheese?'), 'mouse');
    assert.ok(!lookUp('How to solve 3x + 5 = 20 for a Year 8 pupil who panics about algebra').includes('eye-pupil'));
  });

  it('names only pictures there are, and its list says what is wrong with itself', () => {
    assert.ok(readSenses().length > 300);
    assert.deepEqual(bankFaults().filter((fault) => fault.startsWith('senses')), []);
    const dir = mkdtempSync(join(tmpdir(), 'senses-'));
    try {
      mkdirSync(join(dir, 'names'));
      writeFileSync(join(dir, 'names', 'animals.jsonl'), `${JSON.stringify({ name: 'honeybee', says: 'a bee', words: [] })}\n`);
      const lines = [{ word: 'bee', is: 'honeybee', near: ['honey'] }, { word: 'bee', is: 'letter', near: ['spelling'] }, { word: 'bee', is: 'wasp', near: ['sting'] }, { word: 'bee', is: 'honeybee', near: ['bee'] }, { word: 'bee', is: 'honeybee' }];
      writeFileSync(join(dir, 'senses.jsonl'), `${lines.map((line) => JSON.stringify(line)).join('\n')}\nnot json\n`);
      const faults = bankFaults(dir).filter((fault) => fault.startsWith('senses'));
      assert.deepEqual(faults, [
        'senses: bee as wasp: wasp is not on a list of names, nor the player\'s own', 'senses: bee as honeybee: a word is not said near itself', 'senses: bee as honeybee: is in senses.jsonl twice',
        'senses: bee as honeybee: a line is { "word", "is", "near" }', 'senses: a line is not JSON: not json'
      ]);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
