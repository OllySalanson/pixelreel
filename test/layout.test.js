import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createBank, fill, withPicturesThatFit } from '../service/bank.mjs';
import { laidOut, layoutInShort, roomFor, stepInWords } from '../service/layout.mjs';
import { reelFromData } from '../src/format.js';
import { ReelError } from '../src/reel.js';
import { DRAWN_MAX } from '../src/stage.js';

const { slips } = JSON.parse(readFileSync(new URL('./fixtures/layout-slips.json', import.meta.url), 'utf8'));
const bank = createBank();

const reel = (...pictures) => ({ format: 'pixelreel/1', title: 'Slips', scenes: pictures.map((picture, i) => ({ title: `Scene ${i + 1}`, caption: 'Look.', say: 'Look at this.', picture })) });
const stage = (things, moves = [{ do: 'pulse', on: things[0].id }], place = 'park') => ({ type: 'stage', place, things, moves });
/** What the format's checks say of a reel: [] if it plays. */
const problemsOf = (raw) => {
  try {
    reelFromData(raw);
    return [];
  } catch (err) {
    if (err instanceof ReelError) return err.problems;
    throw err;
  }
};
const spots = (raw) => raw.scenes.map((scene) => scene.picture.things.map((th) => th.spot));

/** What a scene shows, apart from where things stand and how big: the same things, and the same moves, but where each walk ends. */
const meaning = (p) => ({
  place: p.place,
  things: p.things.map(({ spot: _spot, size: _size, ...th }) => th),
  moves: p.moves.map((m) => (m.do === 'walk' ? { ...m, to: 'a spot' } : m))
});

describe('the service mends where things stand', () => {
  it('mends the slips the writer was sent back for in the cheap-mix lab as the writer itself did, and leaves it the one it cannot', () => {
    const mends = [];
    for (const slip of slips) {
      const { raw } = fill(reel(slip.picture), bank);
      const before = problemsOf(raw);
      assert.equal(before.length, slip.logged.split(' | ').length, `${slip.reel} ${slip.scene}: as written it fails just as the log said (${before.join('; ')})`);
      const given = structuredClone(raw), { raw: mended, steps } = laidOut(raw);
      assert.deepEqual(raw, given, 'the reel given is not changed');
      if (!steps.length) { mends.push(`${slip.reel} ${slip.scene}: left for the writer`); continue; }
      assert.deepEqual(problemsOf(mended), [], `${slip.reel} ${slip.scene}: mended, it plays`);
      assert.deepEqual(meaning(mended.scenes[0].picture), meaning(raw.scenes[0].picture), 'the same things doing the same things');
      mends.push(`${slip.reel} ${slip.scene}: ${layoutInShort(steps)}`);
    }
    assert.deepEqual(mends, [
      'How a heat pump works 2: scene 1: a thing stands right, not middle',   // the outdoor unit, as the writer did
      // the train would end beside the trees, but run into them: the writer laid the scene out afresh, and still may
      'The London Underground 5: left for the writer',
      'Why we brush our teeth 3: scene 1: a walk ends left, not middle',   // the germ stops beside the tooth, as the writer did
      'Bleeding a radiator 3: scene 1: a walk ends far-right, not right',   // as the writer did
      'Apollo 11 5: scene 1: a walk ends far-right, not right',   // as the writer did
      'Apollo 11 9: scene 1: a walk ends middle, not left'   // Eagle stops beside Columbia, short of it, as the writer did
    ]);
  });

  it('gives back the very reel it was given when nothing needs mending', () => {
    const fine = reel(stage([{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'house', spot: 'right' }]));
    assert.deepEqual(laidOut(fine), { raw: fine, steps: [] });
    for (const odd of [null, 'reel', [], { scenes: 'none' }]) assert.deepEqual(laidOut(odd), { raw: odd, steps: [] });
  });

  it('stands two things given one spot apart, the one listed second stepping into the middle', () => {
    const { raw, steps } = laidOut(reel(stage([{ id: 'ann', is: 'woman', spot: 'left' }, { id: 'bob', is: 'man', spot: 'left' }, { id: 'home', is: 'house', spot: 'far-right' }])));
    assert.deepEqual(steps, [{ scene: 1, id: 'bob', from: 'left', to: 'middle' }]);
    assert.deepEqual(problemsOf(raw), []);
  });

  it('keeps things in their order left to right, stepping several a spot along where one will not do', () => {
    const given = reel(stage([{ id: 'w', is: 'woman', spot: 'far-left' }, { id: 't', is: 'train', spot: 'left' }, { id: 'h', is: 'house', spot: 'middle' }]));
    const { raw, steps } = laidOut(given);
    assert.deepEqual(spots(raw), [['far-left', 'left', 'right']], 'the house steps right, and the train keeps its place');
    assert.deepEqual(steps, [{ scene: 1, id: 'h', from: 'middle', to: 'right' }]);
    const chain = laidOut(reel(stage([{ id: 't', is: 'train', spot: 'far-left' }, { id: 'h', is: 'house', spot: 'left' }, { id: 'w', is: 'woman', spot: 'middle' }])));
    assert.deepEqual(spots(chain.raw), [['far-left', 'middle', 'right']], 'the house and the woman each step along, and never past each other');
    assert.deepEqual(problemsOf(chain.raw), []);
  });

  it('never runs a thing off the picture\'s edge to mend a scene', () => {
    // the steam train beside the passengers walks onto them: past them, at the far right, it would hang off the edge,
    // so the passengers stand a spot along, and the train pulls in where it was sent, beside them
    const tube = reel(stage([{ id: 'cal', is: 'calendar', spot: 'left' }, { id: 'train', is: 'train', spot: 'middle' }, { id: 'crowd', is: 'person', spot: 'right' }],
      [{ do: 'count', on: 'cal', to: 1863 }, { do: 'walk', who: 'train', to: 'right' }], 'station'));
    const { raw, steps } = laidOut(tube);
    assert.deepEqual(steps, [{ scene: 1, id: 'crowd', from: 'right', to: 'far-right' }]);
    assert.deepEqual(problemsOf(raw), []);
    // a town hall, a train and a house too wide to stand side by side, and the train walks onto the house: the only room
    // there is puts the hall and the house at the edges, where the train still runs into the house, so it goes to the writer
    const suburbs = reel(stage([{ id: 'town', is: 'town-hall', spot: 'left' }, { id: 'train', is: 'train', spot: 'middle' }, { id: 'home', is: 'house', spot: 'right' }],
      [{ do: 'arrive', who: 'train' }, { do: 'walk', who: 'train', to: 'right' }], 'street'));
    const { raw: filled } = fill(suburbs, bank);
    assert.deepEqual(laidOut(filled).steps, [], 'a walk that would still end running into what it walks to is not mended');
  });

  it('draws a big thing at the usual size only where no step will do', () => {
    const full = (size) => reel(stage([{ id: 'a', is: 'woman', spot: 'far-left' }, { id: 't', is: 'tree', spot: 'left' }, { id: 'h', is: 'house', spot: 'middle', size }, { id: 'b', is: 'man', spot: 'right' }, { id: 'c', is: 'girl', spot: 'far-right' }]));
    assert.deepEqual(problemsOf(full()), [], 'a house beside a tree is fine at its usual size');
    const { raw, steps } = laidOut(full('big'));
    assert.deepEqual(steps, [{ scene: 1, id: 'h', size: 'medium', was: 'big' }]);
    assert.deepEqual(problemsOf(raw), []);
    const roomy = laidOut(reel(stage([{ id: 't', is: 'tree', spot: 'left' }, { id: 'h', is: 'house', spot: 'middle', size: 'big' }])));
    assert.deepEqual(roomy.steps, [{ scene: 1, id: 'h', from: 'middle', to: 'right' }], 'with room to step, the house stays big, and steps the way that keeps it nearer the middle');
  });

  it('leaves alone a slip it cannot mend, for the writer to', () => {
    // every spot taken: the woman has nowhere to walk to but where somebody stands
    const full = reel(stage([{ id: 'a', is: 'woman', spot: 'far-left' }, { id: 'b', is: 'man', spot: 'left' }, { id: 'c', is: 'girl', spot: 'middle' }, { id: 'd', is: 'boy', spot: 'right' }, { id: 'e', is: 'baby', spot: 'far-right' }],
      [{ do: 'walk', who: 'a', to: 'middle' }]));
    assert.deepEqual(laidOut(full), { raw: full, steps: [] });

    // the train would have to step where it walks to, and so go nowhere, as the house has no room to step
    const going = reel(stage([{ id: 't', is: 'train', spot: 'left' }, { id: 'h', is: 'house', spot: 'middle' }, { id: 'b', is: 'man', spot: 'right' }, { id: 'c', is: 'girl', spot: 'far-right' }],
      [{ do: 'walk', who: 't', to: 'far-left' }]));
    assert.ok(problemsOf(going).some((problem) => problem.includes('too wide to stand side by side')));
    assert.deepEqual(laidOut(going), { raw: going, steps: [] }, 'a walk is never mended into one that goes nowhere');
  });

  it('makes room beside what a walk goes to, and never ends a walk further off', () => {
    // the boy walks to the man, and both spots beside the man are taken: the free one at the far right is no use to him
    const { raw, steps } = laidOut(reel(stage([{ id: 'a', is: 'woman', spot: 'far-left' }, { id: 'b', is: 'man', spot: 'left' }, { id: 'c', is: 'girl', spot: 'middle' }, { id: 'd', is: 'boy', spot: 'right' }],
      [{ do: 'walk', who: 'd', to: 'left' }])));
    assert.deepEqual(steps, [{ scene: 1, id: 'c', from: 'middle', to: 'right' }, { scene: 1, id: 'd', from: 'right', to: 'far-right' }, { scene: 1, walk: 0, id: 'd', from: 'left', to: 'middle' }],
      'the girl and the boy each start a spot along, and he walks up beside the man');
    assert.deepEqual(problemsOf(raw), []);
    // as in a real reel (15 Dec 2026): the cat beside the grass walks onto it, with a tree on its other side, so it starts a spot back
    const cat = laidOut(reel(stage([{ id: 'cat', is: 'cat', spot: 'left' }, { id: 'grass', is: 'plant-pot', spot: 'middle' }, { id: 'tree', is: 'tree', spot: 'right' }],
      [{ do: 'walk', who: 'cat', to: 'middle' }, { do: 'mark', on: 'grass', with: 'heart' }])));
    assert.deepEqual(cat.steps, [{ scene: 1, id: 'cat', from: 'left', to: 'far-left' }, { scene: 1, walk: 0, id: 'cat', from: 'middle', to: 'left' }]);
  });

  it('mends a walk to where something stands only once it is there, and not to a spot that something has left', () => {
    const things = [{ id: 's', is: 'woman', spot: 'left' }, { id: 'h', is: 'house', spot: 'far-right' }, { id: 'c', is: 'man', spot: 'middle' }];
    const left = reel(stage(things, [{ do: 'leave', who: 'h' }, { do: 'walk', who: 's', to: 'far-right' }]));
    assert.deepEqual(laidOut(left), { raw: left, steps: [] }, 'the house has gone by then');
    const { raw, steps } = laidOut(reel(stage(things, [{ do: 'walk', who: 's', to: 'far-right' }, { do: 'walk', who: 'c', to: 'left' }])));
    assert.deepEqual(steps, [{ scene: 1, walk: 0, id: 's', from: 'far-right', to: 'right' }], 'she stops beside the house, short of it; the man then walks to where she was, which is free');
    assert.deepEqual(raw.scenes[0].picture.moves.map((m) => m.to), ['right', 'left']);
  });

  it('of two mends as small, keeps the cast where it stood in the scene before', () => {
    const crowded = stage([{ id: 'h', is: 'house', spot: 'middle', label: 'Home' }, { id: 't', is: 'tree', size: 'big', spot: 'right', label: 'Oak' }]);
    assert.deepEqual(laidOut(reel(crowded)).steps, [{ scene: 1, id: 'h', from: 'middle', to: 'left' }], 'by itself, the house steps, as that keeps nearer the middle');
    const after = laidOut(reel(stage([{ id: 'h', is: 'house', spot: 'middle', label: 'Home' }]), crowded));
    assert.deepEqual(after.steps, [{ scene: 2, id: 't', from: 'right', to: 'far-right' }], 'after a scene with the house in the middle, the tree steps instead');
  });

  it('mends what it can of a scene, and leaves the rest of what is wrong with it for the checks', () => {
    const given = reel(stage([{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'man', spot: 'middle' }], [{ do: 'walk', who: 'a', to: 'middle' }], 'moonbase'));
    const { raw, steps } = laidOut(given);
    assert.deepEqual(steps, [{ scene: 1, walk: 0, id: 'a', from: 'middle', to: 'right' }]);
    assert.deepEqual(problemsOf(raw).map((problem) => problem.split(' must')[0]), ['scene 1: picture.place'], 'the place is still wrong, for the writer to put right');
  });

  it('says what it did in words for the log, with the ids or without', () => {
    const steps = [{ scene: 2, id: 'tub', from: 'left', to: 'far-left' }, { scene: 3, walk: 1, id: 'germ', from: 'middle', to: 'left' }, { scene: 4, id: 'rad', size: 'medium', was: 'big' }];
    assert.deepEqual(steps.map((step) => stepInWords(step)), ['moved tub from left to far-left', 'walked germ to left, not middle', 'drew rad medium, not big']);
    assert.equal(layoutInShort(steps), 'scene 2: a thing stands far-left, not left | scene 3: a walk ends left, not middle | scene 4: a big thing is drawn medium');
  });
});

describe('the room a new drawing has', () => {
  // the castle of run e7 and the dinosaurs of run e4 in the effort lab of 15 Dec 2026, as their writer wrote them, and the
  // pictures the bank had for them: the rest were plain cards, to be drawn (test/fixtures/white-cards.json). Its archer is
  // somebody the player draws now, so a beadle, whom nothing knows, stands in their place
  const { places, dinosaurs } = JSON.parse(readFileSync(new URL('./fixtures/white-cards.json', import.meta.url), 'utf8'), (_, value) => (value === 'archer' ? 'beadle' : value));
  const box = (cols) => ({ rows: Array.from({ length: 12 }, () => 'k'.repeat(cols)) });

  it('is as wide as each new thing may be drawn, all of them at once, so the lab\'s castle and dinosaurs play with none shrunk', () => {
    const rooms = [];
    for (const { run, written, bank: pictures, missing } of [places, dinosaurs]) {
      const { raw, missing: lacking } = fill(written, createBank(pictures, []));
      assert.deepEqual(lacking, missing, `${run}: what the bank lacked then`);
      const room = roomFor(raw, missing);
      rooms.push(room);
      const fits = withPicturesThatFit(raw, Object.fromEntries(missing.map((name) => [name, box(room[name] ?? DRAWN_MAX.cols)])));
      assert.deepEqual([fits.shrunk, fits.unfit], [[], []], `${run}: every one as wide as its room goes in as it is`);
    }
    // the moat and the drawbridge stand side by side by the castle; the trebuchet and the ram have scenes of their own. The
    // five dinosaurs stand in a row in the last scene, the triceratops among them as the bank has it, 26 across; the pteranodon
    // flies over them, where nothing else is
    assert.deepEqual(rooms, [
      { moat: 22, drawbridge: 22, 'arrow-slit': 22, 'castle-battlements': 22, beadle: 22 },
      { diplodocus: 19, velociraptor: 19, plesiosaur: 19 }
    ]);
  });

  it('is not limited for a thing only sent, nor where the widest drawing fits, nor in a scene that does not play', () => {
    // a thing the bank never lists (so never drawn), with room to spare; one beside a house 27 across, with every spot taken so nothing can step aside; and one in a scene that never played
    const { raw, missing } = fill(reel(
      stage([{ id: 'a', is: 'planimeter', spot: 'left' }, { id: 'b', is: 'kettle', spot: 'right' }], [{ do: 'send', what: 'pantograph', from: 'a', to: 'b' }]),
      stage([{ id: 'c', is: 'planimeter', spot: 'far-left' }, { id: 'h', is: 'house', spot: 'left' }, { id: 'k', is: 'kettle', spot: 'middle' }, { id: 't', is: 'tree', spot: 'right' }, { id: 'w', is: 'woman', spot: 'far-right' }]),
      stage([{ id: 'c', is: 'planimeter', spot: 'middle' }, { id: 'd', is: 'planimeter', spot: 'middle' }])
    ), bank);
    assert.deepEqual(missing, ['planimeter', 'pantograph']);
    assert.deepEqual(roomFor(raw, missing), { planimeter: 18 }, 'the planimeter as wide as there is beside the house; the pantograph is only sent');
    assert.deepEqual(roomFor(fill(reel(stage([{ id: 'a', is: 'planimeter', spot: 'left' }])), bank).raw, ['planimeter']), {});
    assert.deepEqual(roomFor({ title: 'Not a reel' }, ['planimeter']), {});
  });
});

describe('the service gives a price its point back', () => {
  /** What the number over the note comes to once the service has read a scene that says `say`, counting to `to`. */
  const counted = (say, to, { after, label = 'Almost 10', caption = 'Look.' } = {}) => {
    const given = reel(stage([{ id: 'note', is: 'banknote', spot: 'middle', label }], [{ do: 'count', on: 'note', to, before: '', ...(after === undefined ? {} : { after }), cue: 'look' }], 'shop'));
    Object.assign(given.scenes[0], { say, caption });
    const was = structuredClone(given), { raw, steps } = laidOut(given);
    assert.deepEqual(given, was, 'the reel given is not changed');
    assert.deepEqual(problemsOf(raw), []);
    assert.equal(steps.length, raw.scenes[0].picture.moves[0].to === to ? 0 : 1);
    return raw.scenes[0].picture.moves[0].to;
  };

  it('counts to 9.99, not 999, where the words say 9.99 (versus F2, as it was written and kept)', () => {
    const given = reel(stage(
      [{ id: 'you', is: 'woman', spot: 'left', label: 'You' }, { id: 'coins', is: 'banknote', spot: 'middle', label: 'Almost 10' }, { id: 'ten', is: 'banknote', spot: 'right', label: '10' }],
      [{ do: 'count', on: 'coins', to: 999, before: '', cue: 'almost ten' }, { do: 'mark', on: 'ten', with: 'clock', cue: 'just a penny or two short' }], 'shop'));
    Object.assign(given.scenes[0], { caption: '9.99 is almost 10, not far below it.', say: "It isn't a real saving, mind you. 9.99 is almost ten, just a penny or two short of the round number." });
    const { raw, steps } = laidOut(given);
    assert.equal(raw.scenes[0].picture.moves[0].to, 9.99);
    assert.deepEqual(steps, [{ scene: 1, count: 0, id: 'coins', from: 999, to: 9.99 }]);
    assert.equal(stepInWords(steps[0]), 'counted coins to 9.99, not 999');
    assert.equal(layoutInShort(steps), 'scene 1: a number has its point back', 'the log quotes nothing of the visitor\'s');
    assert.deepEqual(problemsOf(raw), []);
    assert.deepEqual(laidOut(raw).steps, [], 'and it is mended once');
  });
  it('reads a price in the thousands, one in the caption only, and one with a comma for its point', () => {
    assert.equal(counted('That bill was £1,299.99 in all.', 129999), 1299.99);
    assert.equal(counted('Look at the price.', 1250, { caption: 'It costs £12.50.' }), 12.5);
    assert.equal(counted('Le pain coûte 1,25 € ici.', 125, { after: ' €' }), 1.25);
  });
  it('leaves a number that is right, or may be', () => {
    assert.equal(counted('Call 999, not the 9.99 line.', 999), 999, 'said as it is');
    assert.equal(counted('It is £0.99 a day.', 99, { after: 'p' }), 99, 'the same price in pence');
    assert.equal(counted('It is 1.25 m tall.', 125, { after: ' cm' }), 125, 'the same height in centimetres');
    assert.equal(counted('It takes 1.5 hours to walk fifteen miles.', 15), 15, 'only money has two places');
    assert.equal(counted('The price of bread went up.', 4), 4, 'an example nobody says');
    assert.equal(counted('9.99 is almost ten.', 10), 10);
    assert.equal(counted('9.99 is almost ten.', 999, { label: '999 of them' }), 999, 'a label says it');
  });
});

describe('the service stands a house outdoors, not in a room', () => {
  const house = { id: 'home', is: 'house', spot: 'left', label: 'Your home' }, bill = { id: 'bill', is: 'bill', spot: 'right', label: 'Council Tax' };
  const placeOf = (raw) => raw.scenes[0].picture.place;

  it('moves a scene with a whole house in it out of the living room (a Council Tax reel on the live site, 23 Dec 2026)', () => {
    const given = reel(stage([house, bill], [{ do: 'send', what: 'bill', from: 'bill', to: 'home' }], 'home')), { raw, steps } = laidOut(given);
    assert.equal(placeOf(raw), 'outside');
    assert.deepEqual(raw.scenes[0].picture.things, given.scenes[0].picture.things, 'nothing in it moved');
    assert.equal(placeOf(given), 'home', 'the reel given is as it was');
    assert.deepEqual(problemsOf(raw), []);
    assert.equal(layoutInShort(steps), 'scene 1: what is too big for a room stands outside, not in home');
  });

  it('moves out any building or vehicle, from any room (8 of 25 reels Claude wrote for a test, 23 Dec 2026)', () => {
    const person = { id: 'you', is: 'person', spot: 'left', label: 'You' }, beside = (is) => ({ id: 'big', is, spot: 'right', label: 'Big' });
    for (const [place, is] of [['home', 'bank'], ['home', 'town-hall'], ['home', 'ambulance'], ['school', 'school'], ['school', 'bus'], ['surgery', 'hospital'], ['office', 'bank']]) {
      const { raw, steps } = laidOut(reel(stage([person, beside(is)], undefined, place)));
      assert.equal(placeOf(raw), 'outside', `${is} in ${place}`);
      assert.deepEqual(steps, [{ scene: 1, place: 'outside', was: place }]);
      assert.deepEqual(problemsOf(raw), []);
    }
    for (const [place, is] of [['shop', 'car'], ['home', 'tv'], ['station', 'train'], ['sea', 'town-hall']]) assert.equal(placeOf(laidOut(reel(stage([person, beside(is)], undefined, place))).raw), place, `${is} in ${place}`);
  });

  it('keeps it night outside a bedroom, which is a room at night: somebody awake at 3am was put on a sunny hill (23 Dec 2026)', () => {
    const you = { id: 'you', is: 'person', spot: 'left', label: 'You' }, car = { id: 'car', is: 'car', spot: 'right', label: 'Car' };
    const { raw, steps } = laidOut(reel(stage([you, car], undefined, 'bedroom')));
    assert.equal(placeOf(raw), 'night');
    assert.deepEqual(steps, [{ scene: 1, place: 'night', was: 'bedroom' }]);
    assert.deepEqual(problemsOf(raw), []);
    assert.equal(layoutInShort(steps), 'scene 1: what is too big for a room stands outside at night, not in bedroom');
  });

  it('leaves a room that is one: with its furniture in it, with no house, or with a house only thought of, up in the air', () => {
    const sofa = { id: 'sofa', is: 'sofa', spot: 'right', label: 'Sofa' }, person = { id: 'you', is: 'person', spot: 'left', label: 'You' };
    for (const things of [[house, { ...sofa, id: 'boiler', is: 'boiler', label: 'Boiler' }], [person, bill], [person, { ...house, spot: 'right', up: true }]]) {
      const { raw, steps } = laidOut(reel(stage(things, undefined, 'home')));
      assert.equal(placeOf(raw), 'home');
      assert.deepEqual(steps, []);
    }
    assert.equal(placeOf(laidOut(reel(stage([house, bill], undefined, 'park'))).raw), 'park', 'a house out of doors stays where it is');
  });
});
