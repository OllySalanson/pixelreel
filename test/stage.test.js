import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reelFromData, reelSchema } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { pictureProblems } from '../src/pictures.js';
import { AIR, DRAWN_MAX, drawingsProblems, GROUND, isPlaceDrawing, isPlaceName, isThingName, MOVES, moveTimes, nearestThing, PALE_BEHIND, PLACE_SIZE, PLACES, SPOTS, STAGE_MAX, stageProblems } from '../src/stage.js';
import { paceStage, pacePicture } from '../service/pacing.mjs';
import { fakeContext } from './fake-canvas.js';

const realCanvas = await import('@napi-rs/canvas').catch(() => null);

const stage = (more = {}) => ({
  type: 'stage',
  place: 'street',
  things: [{ id: 'home', is: 'house', spot: 'left', label: 'Your home' }, { id: 'bank', is: 'bank', spot: 'right', label: 'The bank' }, { id: 'you', is: 'woman', spot: 'middle', hair: 'ginger' }],
  moves: [{ do: 'send', what: 'letter', from: 'bank', to: 'home', cue: 'sends a letter' }, { do: 'pile', on: 'bank', count: 4, cue: 'what you owe' }],
  ...more
});
const reel = (picture) => ({ format: 'pixelreel/1', title: 'Bill', scenes: [{ title: 'Bill', caption: 'A bill.', say: 'The bank sends a letter, saying what you owe.', picture }] });

describe('the stage', () => {
  it('is a picture a reel.json can hold', () => {
    assert.deepEqual(pictureProblems(stage()), []);
    assert.equal(reelFromData(reel(stage())).scenes.length, 1);
  });

  it('says how many things and moves a stage needs, not only that they are a list, when a list is empty', () => {
    assert.deepEqual(pictureProblems(stage({ moves: [] })), [`picture.moves must be a list of 1 to ${STAGE_MAX.moves} moves, so the picture shows something happening`]);
    assert.match(pictureProblems(stage({ things: [] }))[0], /^picture\.things must be a list of 1 to \d+ things/);
    assert.deepEqual(pictureProblems(stage({ moves: 'pulse' })), ['picture.moves must be a list']);
  });

  it('names the thing a misspelt or plural name was meant to be, and nothing for a thing it does not have', () => {
    assert.deepEqual(['kettel', 'Kettles', 'piggy bank', 'Gas Meter', 'buses', 'recipt', 'laptp'].map(nearestThing), ['kettle', 'kettle', 'piggy-bank', 'gas-meter', 'bus', 'receipt', 'laptop']);
    assert.deepEqual(['unicorn', 'teacher', 'xyz', 'cow', undefined].map(nearestThing), [null, null, null, null, null]);
    const [problem] = stageProblems(stage({ things: [{ id: 'k', is: 'kettel', spot: 'middle' }], moves: [{ do: 'pulse', on: 'k' }] }));
    assert.match(problem, /^picture\.things\[0\]: "kettel" is not something the stage can draw \(did you mean "kettle"\?\); it can draw /);
  });

  it('says what is wrong with a stage, every fault at once', () => {
    const wrong = stageProblems({
      place: 'moon',
      things: [{ id: 'a', is: 'house', spot: 'left' }, { id: 'a', is: 'spaceship', spot: 'left', label: 'one two three four' }, { id: 'c', is: 'car', spot: 'nowhere' }],
      moves: [{ do: 'fly' }, { do: 'send', from: 'a', to: 'zz', what: 'letter' }, { do: 'say', who: 'a', text: 'far too many words to say here' }, { do: 'walk', who: 'a', to: 'b' }]
    });
    for (const bit of ['place must be one of', 'an id of its own', '"spaceship" is not something', 'label must be 3 words', 'stands where "a" does', 'spot must be one of',
      '.do must be one of', '.to must be the id', '.text must be 4 words', '.to must be a spot']) {
      assert.ok(wrong.some((p) => p.includes(bit)), `says ${bit}: ${wrong.join(' | ')}`);
    }
  });

  it('tells a thing with no id from one whose id another thing has already', () => {
    const [first, second] = [stage({ things: [{ is: 'house', spot: 'left' }] }), stage({ things: [{ id: 'a', is: 'house', spot: 'left' }, { id: 'a', is: 'bank', spot: 'right' }] })]
      .map((p) => stageProblems({ ...p, moves: [{ do: 'pulse', on: 'a' }] }));
    assert.ok(first.includes('picture.things[0] needs an id of its own, a short name the moves can use'), first.join(' | '));
    assert.ok(second.includes('picture.things[1]: "a" is the id of another thing too; give each thing an id of its own, for the moves to name it by'), second.join(' | '));
  });

  it('keeps a big thing clear of its neighbours, and the air apart from the ground', () => {
    const things = [{ id: 'a', is: 'house', spot: 'left' }, { id: 'b', is: 'car', spot: 'middle' }];
    assert.ok(stageProblems(stage({ things, moves: [{ do: 'pulse', on: 'a' }] })).some((p) => p.includes('too wide to stand side by side')));
    const apart = [{ id: 'a', is: 'house', spot: 'left' }, { id: 'b', is: 'woman', spot: 'middle' }, { id: 'c', is: 'car', spot: 'far-right' }];
    assert.deepEqual(stageProblems(stage({ things: apart, moves: [{ do: 'pulse', on: 'a' }] })), [], 'a house beside a person is fine');
    const air = [{ id: 'a', is: 'house', spot: 'left' }, { id: 'b', is: 'cloud', spot: 'left', up: true }];
    assert.deepEqual(stageProblems(stage({ things: air, moves: [{ do: 'pulse', on: 'a' }] })), []);
  });

  it('gives only people a skin and hair', () => {
    const things = [{ id: 'a', is: 'house', spot: 'left', skin: 'deep' }, { id: 'b', is: 'man', spot: 'right', hair: 'purple' }];
    const wrong = pictureProblems(stage({ things, moves: [{ do: 'pulse', on: 'a' }] }));
    assert.ok(wrong.some((p) => p.includes('things[0].skin: only a woman')), wrong.join(' | '));
    assert.ok(wrong.some((p) => p.includes('things[1].hair must be one of')), wrong.join(' | '));
  });

  it('sends back a walk that ends where another thing stands, unless it has left', () => {
    const things = [{ id: 'boy', is: 'boy', spot: 'left', label: 'You' }, { id: 'sea', is: 'water', spot: 'middle', label: 'The sea' }, { id: 'shade', is: 'umbrella', spot: 'far-right', label: 'Beach' }];
    // as a real reel had it (5 Dec 2026): the sea walked onto the umbrella, and their labels ran together
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'walk', who: 'sea', to: 'far-right' }] })),
      ['picture.moves[0]: "sea" walks to far-right, where "shade" stands; walk it to a free spot, or have "shade" leave first']);
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'leave', who: 'shade' }, { do: 'walk', who: 'sea', to: 'far-right' }] })), [], 'a spot is free once its thing has left');
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'walk', who: 'sea', to: 'right' }, { do: 'walk', who: 'boy', to: 'middle' }] })), [], 'or once its thing has walked on');
    assert.equal(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'walk', who: 'sea', to: 'right' }, { do: 'walk', who: 'boy', to: 'right' }] })).length, 1, 'and taken again by a walk');
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things: [...things, { id: 'gull', is: 'cloud', spot: 'left', up: true }], moves: [{ do: 'walk', who: 'gull', to: 'far-right' }] })), [], 'a thing in the air is above the ground, not on it');
  });

  it('draws every place and every move at every moment, inside the picture', () => {
    const all = Object.keys(MOVES);
    for (const place of Object.keys(PLACES)) {
      const p = stage({
        place,
        things: [{ id: 'r', is: 'reelie', spot: 'far-left' }, { id: 'a', is: 'woman', spot: 'left', label: 'Ana' }, { id: 'b', is: 'bank', spot: 'right', label: 'Bank' }, { id: 'c', is: 'cloud', spot: 'middle', up: true }],
        moves: [{ do: 'arrive', who: 'c' }, { do: 'send', what: 'money', from: 'a', to: 'b', again: true }, { do: 'block', from: 'a', to: 'b' }, { do: 'count', on: 'b', to: 81.15, before: '£' }, { do: 'say', who: 'r', text: 'Look!' }, { do: 'walk', who: 'r', to: 'middle' }]
      });
      assert.deepEqual(pictureProblems(p), [], place);
      const g = fakeContext(), px = createKit(g);
      for (const t of [0, 0.3, 1, 2.5, 4, 7, 20]) px.picture(p, t);
      assert.equal(g.depth, 0);
      // a label is never cut off at the edge (the clouds may drift off it)
      for (const tx of g.texts) {
        const w = tx.str.length * (parseFloat(tx.font) / 2), left = tx.x - (g.textAlign === 'center' ? w / 2 : 0);
        assert.ok(tx.x >= 0 && tx.x <= 320 && tx.y >= 0 && tx.y < 180 && left > -w, `${place}: "${tx.str}" is inside the picture`);
      }
    }
    // the rest of the moves, one stage each
    for (const move of all) {
      const m = { do: move, ...{ arrive: { who: 'a' }, send: { what: 'letter', from: 'a', to: 'b' }, flow: { from: 'a', to: 'b' }, wave: { from: 'a', to: 'b' }, block: { from: 'a', to: 'b' }, pile: { on: 'a', count: 10 }, meter: { on: 'a', to: 0.5 }, count: { on: 'a', to: 3, after: ' days' }, mark: { on: 'a', with: 'tick' }, pulse: { on: 'a' }, say: { who: 'a', text: 'Hello' }, walk: { who: 'a', to: 'far-right' }, leave: { who: 'a' } }[move] };
      const p = stage({ things: [{ id: 'a', is: 'phone', spot: 'left' }, { id: 'b', is: 'computer', spot: 'right' }], moves: [m] });
      assert.deepEqual(pictureProblems(p), [], move);
      const g = fakeContext(), px = createKit(g);
      for (const t of [0, 1, 2, 3, 9]) px.picture(p, t);
    }
  });

  it('keeps a long label at either end of the stage wholly inside the picture', () => {
    const p = stage({
      place: 'outside',
      things: [{ id: 'van', is: 'van', spot: 'far-left', label: 'Collection' }, { id: 'you', is: 'person', spot: 'middle', label: 'Sorting' }, { id: 'fire', is: 'fire', spot: 'far-right', label: 'Processing plant' }],
      moves: [{ do: 'pulse', on: 'you' }]
    });
    assert.deepEqual(pictureProblems(p), []);
    const g = fakeContext(), px = createKit(g);
    px.picture(p, 7);
    const labels = g.texts.filter((tx) => ['Collection', 'Processing plant'].includes(tx.str));
    assert.ok(labels.length >= 2, 'both labels are drawn');
    for (const tx of labels) {
      const w = tx.str.length * (parseFloat(tx.font) / 2);
      assert.ok(tx.x - w / 2 >= 0 && tx.x + w / 2 <= 320, `"${tx.str}" (${tx.x - w / 2} to ${tx.x + w / 2}) is inside the picture, not cut off at its edge`);
    }
  });

  it('puts a label too long for its neighbours onto more lines, so two labels never print over each other', () => {
    const p = stage({
      place: 'home',
      things: [{ id: 'a', is: 'toolbox', spot: 'far-left', label: 'Electricity Collection Service' }, { id: 'b', is: 'backpack', spot: 'left', label: 'Recycling Collection Point' }],
      moves: [{ do: 'pulse', on: 'a' }]
    });
    assert.deepEqual(pictureProblems(p), []);
    const g = fakeContext(), px = createKit(g);
    px.picture(p, 7);
    const words = ['Electricity Collection Service', 'Recycling Collection Point'].join(' ').split(' ');
    const lines = g.texts.filter((tx) => tx.c !== '#171717' && tx.str.split(' ').every((w) => words.includes(w)));
    const boxes = lines.filter((a) => !lines.some((b) => b !== a && b.str === a.str && b.x === a.x - 1 && b.y === a.y - 1))
      .map((tx) => { const w = tx.str.length * (parseFloat(tx.font) / 2); return { str: tx.str, l: tx.x - w / 2, r: tx.x + w / 2, top: tx.y, bottom: tx.y + parseFloat(tx.font) }; });
    assert.ok(boxes.length >= 4, `each label is on more than one line: ${boxes.map((b) => b.str).join(' / ')}`);
    for (const a of boxes) {
      assert.ok(a.l >= 0 && a.r <= 320 && a.bottom <= 180, `"${a.str}" is inside the picture`);
      for (const b of boxes) if (a !== b) assert.ok(!(a.l < b.r && b.l < a.r && a.top < b.bottom && b.top < a.bottom), `"${a.str}" and "${b.str}" do not overlap`);
    }
  });

  it('leaves the night sky\'s own moon out when the reel brings a moon, so there are never two', () => {
    const moons = (things) => {
      const px = createKit(fakeContext()), sky = px.moon;
      let drawn = 0;
      px.moon = (...at) => { drawn++; return sky.apply(px, at); };
      px.picture(stage({ place: 'night', things, moves: [] }), 1);
      return drawn;
    };
    assert.equal(moons([{ id: 'h', is: 'house', spot: 'middle' }]), 1, 'the sky has its moon');
    assert.equal(moons([{ id: 'm', is: 'moon', spot: 'right', up: true, label: 'Moon' }, { id: 'h', is: 'house', spot: 'middle' }]), 0, 'the sky lets the reel\'s moon be the only one');
  });

  it('stands things on the ground in their spots', () => {
    assert.deepEqual(Object.values(SPOTS), [36, 98, 160, 222, 284]);
    assert.ok(GROUND > 120 && GROUND < 160);
  });

  it('starts moves one after another when nobody has said when, and at their own time when they have', () => {
    assert.deepEqual(moveTimes([{}, {}, {}]), [0.8, 2.4, 4]);
    assert.deepEqual(moveTimes([{ at: 1 }, {}, { at: 5 }]), [1, 2.6, 5]);
  });

  it('times each move to the words the narrator says, in order, before the line ends', () => {
    const say = 'The bank sends a letter. Weeks later, you see what you owe, and you pay it.';
    const p = paceStage(stage({ moves: [{ do: 'send', what: 'letter', from: 'bank', to: 'home', cue: 'sends a letter' }, { do: 'pulse', on: 'home' }, { do: 'pile', on: 'bank', count: 4, cue: 'what you owe' }, { do: 'mark', on: 'home', with: 'tick', cue: 'pay it' }] }), say, 6);
    const at = p.moves.map((m) => m.at);
    assert.ok(at[0] < 1.6, `the letter goes as it is said: ${at}`);
    assert.ok(at[2] > 2.5 && at[2] < 4.8, `the coins as "what you owe" is said: ${at}`);
    assert.ok(at[1] > at[0] && at[1] < at[2], 'a move with no cue falls in step between');
    assert.ok(at[3] > at[2] && at[3] <= 5.1, 'the last is in before the line ends');
    assert.deepEqual(pacePicture(stage(), say, 6).moves.length, 2);
  });

  it('is in the format\'s schema', () => {
    const pictures = reelSchema().$defs.picture.oneOf.map((p) => p.title);
    assert.ok(pictures.includes('stage'));
  });
});

describe('a reel\'s own drawings', () => {
  // a small bee: black outline, yellow and black stripes, pale wings in a colour of its own
  const bee = { rows: ['..ww....', '.wwwkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'], colours: { w: '#dff3ff' } };
  const hive = (more = {}) => ({
    type: 'stage',
    place: 'park',
    things: [{ id: 'bee', is: 'bee', spot: 'left', up: true, label: 'Bee' }, { id: 'flower', is: 'flowers', spot: 'right', label: 'Flower' }],
    moves: [{ do: 'pulse', on: 'bee' }],
    ...more
  });
  const told = (picture, drawings) => ({ format: 'pixelreel/1', title: 'Bees', ...(drawings ? { drawings } : {}), scenes: [{ title: 'A bee', caption: 'A bee.', say: 'A bee visits a flower.', picture }] });
  const problemsOf = (raw) => { try { reelFromData(raw); return []; } catch (err) { return err.problems; } };

  it('lets a stage name a drawing the reel brings, which the library does not have', () => {
    assert.match(pictureProblems(hive())[0], /"bee" is not something the stage can draw/, 'the library has no bee');
    assert.deepEqual(pictureProblems(hive(), [], { bee }), []);
    assert.equal(reelFromData(told(hive(), { bee })).scenes.length, 1);
    assert.match(problemsOf(told(hive()))[0], /scene 1: picture\.things\[0\]: "bee" is not something the stage can draw/, 'a reel without the drawing is told so');
  });

  it('draws it from the reel\'s rows, in the reel\'s colours, wherever a scene names it', () => {
    const g = fakeContext(), px = createKit(g);
    reelFromData(told(hive(), { bee })).scenes[0].draw(6, px);
    assert.ok(g.rects.some((r) => r.c === '#dff3ff'), 'the wings are in the colour the drawing gives them');
    const plain = fakeContext();
    reelFromData(told(hive({ things: [{ id: 'bee', is: 'flowers', spot: 'left' }, { id: 'flower', is: 'flowers', spot: 'right' }] }))).scenes[0].draw(6, createKit(plain));
    assert.ok(!plain.rects.some((r) => r.c === '#dff3ff'), 'and nothing else is');
    const direct = fakeContext();
    createKit(direct).picture(hive(), 6, { bee });
    assert.ok(direct.rects.some((r) => r.c === '#dff3ff'), 'the kit draws it too, handed the drawings');
  });

  it('can be sent from one thing to another', () => {
    const p = hive({ moves: [{ do: 'send', what: 'bee', from: 'bee', to: 'flower', cue: 'visits' }] });
    assert.deepEqual(pictureProblems(p, [], { bee }), []);
    const g = fakeContext();
    reelFromData(told(p, { bee })).scenes[0].draw(1.4, createKit(g));
    assert.ok(g.rects.filter((r) => r.c === '#dff3ff').length > 3, 'the bee on its way is drawn as well as the bee at home');
    assert.match(pictureProblems(hive({ moves: [{ do: 'send', what: 'wasp', from: 'bee', to: 'flower' }] }), [], { bee })[0], /what must be a thing in the library or an icon, such as letter or money, or one of this reel's own drawings \(bee\)/);
  });

  it('names the reel\'s own drawings when a name is not one, and offers the nearest', () => {
    const [problem] = pictureProblems(hive({ things: [{ id: 'bee', is: 'bees', spot: 'left' }] }), [], { bee });
    assert.match(problem, /"bees" is not something the stage can draw \(did you mean "bee"\?\)/);
    assert.match(problem, /and this reel's own drawings \(bee\)$/);
    assert.equal(nearestThing('bees'), null, 'the library alone has nothing near');
  });

  it('is the reel\'s own where the library has a thing of the same name, as a reel that brings a drawing means it', () => {
    const g = fakeContext();
    createKit(g).picture(hive({ things: [{ id: 'bee', is: 'flowers', spot: 'left' }] }), 6, { flowers: bee });
    assert.ok(g.rects.some((r) => r.c === '#dff3ff'));
  });

  it('keeps a thing made from one clear of its neighbours by its own width', () => {
    const wide = { rows: Array(8).fill('k'.repeat(DRAWN_MAX.cols)) };
    const crowded = hive({ things: [{ id: 'a', is: 'wide', spot: 'left', size: 'large' }, { id: 'b', is: 'wide', spot: 'middle', size: 'large' }] , moves: [{ do: 'pulse', on: 'a' }] });
    assert.notDeepEqual(pictureProblems(crowded, [], { wide }), [], 'two wide drawings side by side are told they overlap');
  });

  it('says what is wrong with a drawing: its name, its size, its rows and its letters', () => {
    assert.deepEqual(drawingsProblems({ bee }), []);
    assert.deepEqual(drawingsProblems({ 'honey-jar': { rows: ['kk', 'kk'] }, cog2: { rows: ['k'] } }), []);
    assert.match(drawingsProblems([bee])[0], /^drawings must be drawings by name/);
    assert.match(drawingsProblems({ Bee: bee })[0], /"Bee" cannot be a drawing's name/);
    assert.match(drawingsProblems({ 'a bee': bee })[0], /cannot be a drawing's name/);
    assert.match(drawingsProblems({ woman: bee })[0], /woman is one of the cast or the people/);
    assert.match(drawingsProblems({ reelie: bee })[0], /reelie is one of the cast or the people/);
    assert.match(drawingsProblems({ bee: ['kk'] })[0], /drawings\.bee must be \{ "rows"/);
    assert.match(drawingsProblems({ bee: { ...bee, size: 'large' } })[0], /a drawing takes rows and colours, not size/);
    assert.match(drawingsProblems({ bee: { rows: [] } })[0], new RegExp(`drawings\\.bee\\.rows must be 1 to ${DRAWN_MAX.rows} rows of 1 to ${DRAWN_MAX.cols} letters`));
    assert.match(drawingsProblems({ bee: { rows: ['k'.repeat(DRAWN_MAX.cols + 1)] } })[0], /rows must be 1 to/);
    assert.deepEqual(drawingsProblems({ bee: { rows: Array(DRAWN_MAX.rows).fill('k'.repeat(DRAWN_MAX.cols)) } }), [], 'as big as the library draws');
    assert.match(drawingsProblems({ bee: { rows: ['kk', 'k'] } })[0], /rows must all be the same length/);
    assert.match(drawingsProblems({ bee: { rows: ['kQ'] } })[0], /uses "Q", which is not a palette letter/);
    assert.match(drawingsProblems({ bee: { rows: ['kw'], colours: { w: 'white' } } })[0], /colours must be letters and the colours they stand for/);
    const many = Object.fromEntries(Array.from({ length: DRAWN_MAX.count + 1 }, (_, i) => [`thing${i}`, { rows: ['k'] }]));
    assert.match(drawingsProblems(many)[0], new RegExp(`a reel carries ${DRAWN_MAX.count} drawings at most`));
  });

  it('is checked with the reel, every fault said at once and by name', () => {
    const problems = problemsOf(told(hive(), { bee: { rows: ['kk', 'k'] }, Hive: { rows: ['k'] } }));
    assert.ok(problems.some((p) => /drawings\.bee\.rows must all be the same length/.test(p)), problems.join('\n'));
    assert.ok(problems.some((p) => /"Hive" cannot be a drawing's name/.test(p)), problems.join('\n'));
  });

  // a place the reel brings: as big as the whole picture, a pale sky over dark grass, every pixel a colour
  const meadow = (sky = 'a', ground = 'g') => ({ rows: Array.from({ length: PLACE_SIZE.rows }, (_, i) => (i < 49 ? sky : i === 49 ? 'k' : ground).repeat(PLACE_SIZE.cols)), colours: { a: '#cfe6f2' } });

  it('may be a place for a stage to be in, as big as the whole picture, drawn behind its things', () => {
    assert.ok(isPlaceDrawing(meadow()) && !isPlaceDrawing(bee));
    assert.ok(isPlaceName('meadow', { meadow: meadow() }) && isPlaceName('park') && !isPlaceName('bee', { bee }));
    assert.ok(!isThingName('meadow', { meadow: meadow() }), 'a place is no thing to stand on a stage');
    assert.equal(nearestThing('meadows', { meadow: meadow(), bee }), null, 'nor offered as one');
    const raw = told(hive({ place: 'meadow' }), { bee, meadow: meadow() });
    assert.deepEqual(problemsOf(raw), []);
    const g = fakeContext();
    reelFromData(raw).scenes[0].draw(6, createKit(g));
    const first = g.rects.findIndex((r) => r.c === '#cfe6f2'), wings = g.rects.findIndex((r) => r.c === '#dff3ff');
    assert.deepEqual(g.rects[first], { x: PLACE_SIZE.x, y: PLACE_SIZE.y, w: PLACE_SIZE.cols * PLACE_SIZE.scale, h: PLACE_SIZE.scale, c: '#cfe6f2' }, 'each run of one colour along a row is one rectangle, from just off the top left corner');
    assert.ok(first < wings, 'behind the bee');
    assert.ok(!g.rects.some((r) => r.c === '#d8c49a'), 'and in place of the park, whose path is not drawn');
  });

  it('says what is wrong with a place: its size, a see-through pixel, too many, or standing it on a stage', () => {
    assert.deepEqual(drawingsProblems({ meadow: meadow() }), []);
    const hole = meadow(); hole.rows[3] = `.${hole.rows[3].slice(1)}`;
    assert.deepEqual(drawingsProblems({ meadow: hole }), ['drawings.meadow: a place is behind everything, so none of it is see-through: give every "." a colour']);
    const narrow = { rows: meadow().rows.map((row) => row.slice(1)), colours: { a: '#cfe6f2' } };
    assert.match(drawingsProblems({ meadow: narrow })[0], new RegExp(`rows must be 1 to ${DRAWN_MAX.rows} rows of 1 to ${DRAWN_MAX.cols} letters \\(or, for a place, exactly ${PLACE_SIZE.rows} rows of ${PLACE_SIZE.cols}\\)`));
    const five = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((n) => [`meadow-${n}`, meadow()]));
    assert.deepEqual(drawingsProblems(five), [`drawings: a reel carries ${DRAWN_MAX.places} places at most, and this has 5 (${Object.keys(five).join(', ')})`]);
    assert.match(problemsOf(told(hive({ place: 'bee' }), { bee, meadow: meadow() }))[0], /picture\.place must be one of: home, .*plain, or one of this reel's own places \(meadow\)/);
    assert.match(problemsOf(told(hive({ place: 'meadow' }), { bee }))[0], /picture\.place must be one of: home, .*plain$/);
    const standing = told(hive({ things: [{ id: 'bee', is: 'meadow', spot: 'left' }, { id: 'flower', is: 'flowers', spot: 'right' }] }), { meadow: meadow() });
    assert.match(problemsOf(standing)[0], /picture\.things\[0\]: "meadow" is a place, not a thing to stand on a stage: make it the stage's place/);
    assert.deepEqual(stageProblems(hive({ place: 'meadow' }), () => [], { bee, meadow: meadow() }), []);
  });

  it('is in the format\'s schema, where a thing may be one by name', () => {
    const schema = reelSchema(), stageOf = schema.$defs.picture.oneOf.find((p) => p.title === 'stage');
    assert.equal(schema.properties.drawings.type, 'object');
    assert.equal(schema.properties.drawings.maxProperties, DRAWN_MAX.count);
    const is = stageOf.properties.things.items.properties.is, what = stageOf.properties.moves.items.properties.what;
    assert.ok(is.anyOf[0].enum.includes('house') && what.anyOf[0].enum.includes('letter'), 'what the player has built in is still named');
    for (const field of [is, what]) assert.ok(new RegExp(field.anyOf[1].pattern).test('honey-jar') && !new RegExp(field.anyOf[1].pattern).test('Honey jar'));
    const place = stageOf.properties.place;
    assert.deepEqual(place.anyOf[0].enum, Object.keys(PLACES), 'and a place may be the player\'s or one the reel brings');
    assert.ok(new RegExp(place.anyOf[1].pattern).test('sports-stadium'));
    const rows = schema.properties.drawings.additionalProperties.properties.rows;
    assert.deepEqual(rows.anyOf.map((shape) => [shape.minItems, shape.maxItems, shape.items.maxLength]), [[1, DRAWN_MAX.rows, DRAWN_MAX.cols], [PLACE_SIZE.rows, PLACE_SIZE.rows, PLACE_SIZE.cols]]);
  });
});

describe('a stage label on its place', () => {
  // How light a colour is, and how far apart two are, as WCAG measures them.
  const lum = ([r, g, b]) => [r, g, b].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

  it('is in ink where the place is pale behind it, and cream where it is dark, where ink stands out at least twice as well', { skip: !realCanvas && 'needs @napi-rs/canvas (npm install)' }, () => {
    const ink = lum(hex('#1a1a1a'));
    for (const place of Object.keys(PLACES)) {
      const c = realCanvas.createCanvas(320, 180), g = c.getContext('2d');
      createKit(g).picture({ type: 'stage', place, things: [{ id: 'a', is: 'phone', spot: 'far-left' }], moves: [{ do: 'pulse', on: 'a' }] }, 5);
      for (const [where, top, light] of [['ground', GROUND + 4, '#ebeac5'], ['air', AIR + 3, '#fdf6e3']]) {
        const behind = [];   // the middle lightness of the rows a label is written on, right across
        for (let x = 0; x < 320; x += 2) for (let y = top; y < top + 10; y += 2) behind.push(lum(g.getImageData(x, y, 1, 1).data));
        behind.sort((a, b) => a - b);
        const mid = behind[behind.length >> 1], inInk = apart(mid, ink) >= 2 * apart(mid, lum(hex(light)));
        assert.equal(PALE_BEHIND[where].has(place), inInk, `a label ${where === 'air' ? 'in the air' : 'on the ground'} in the ${place} reads ${inInk ? 'better in ink' : 'as well in cream'}`);
      }
    }
  });

  it('is in ink or cream on a place the reel brings by the same measure, read from its own pixels', () => {
    // pale sky over dark grass, and the other way about
    const place = (sky, ground) => ({ rows: Array.from({ length: PLACE_SIZE.rows }, (_, i) => (i < 49 ? 'a' : i === 49 ? 'k' : 'f').repeat(PLACE_SIZE.cols)), colours: { a: sky, f: ground } });
    const things = [{ id: 'g', is: 'phone', spot: 'left', label: 'On the ground' }, { id: 'u', is: 'cloud', spot: 'right', up: true, label: 'In the air' }];
    const inks = (drawing) => {
      const g = fakeContext();
      createKit(g).picture({ type: 'stage', place: 'here', things, moves: [{ do: 'pulse', on: 'g' }] }, 5, { here: drawing });
      return things.map((th) => g.texts.filter((t) => t.str === th.label).at(-1).c);
    };
    assert.deepEqual(inks(place('#e8f1f6', '#1f3d22')), ['#ebeac5', '#1a1a1a'], 'cream on dark grass, ink on a pale sky');
    assert.deepEqual(inks(place('#14213d', '#d9c9a0')), ['#1a1a1a', '#fdf6e3'], 'ink on a sandy floor, light on a night sky');
  });
});
