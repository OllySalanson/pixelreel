// A thing that changes into itself in another colour (service/tint.mjs, and inColours in service/bank.mjs).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { DRAWN_MAX, drawingOf } from '../src/stage.js';
import { createBank, fill } from '../service/bank.mjs';
import { colourIn, tinted, TINTS } from '../service/tint.mjs';

const bank = createBank();
const reel = (...stages) => ({ format: 'pixelreel/1', title: 'A change', scenes: stages.map(([things, moves], i) => ({ title: `Part ${i + 1}`, caption: 'It changes.', say: 'Then it changes, and stays so.', picture: { type: 'stage', place: 'outside', things: things.map((th, n) => ({ id: `t${n}`, spot: ['left', 'right'][n], ...th })), moves } })) });
const change = (more) => ({ do: 'change', who: 't0', cue: 'it changes', ...more }), pulse = { do: 'pulse', on: 't0' };
/** The reel filled in, after checking that it plays and asks for no picture. */
const filled = (...stages) => { const { raw, missing } = fill(reel(...stages), bank); assert.doesNotThrow(() => reelFromData(raw)); return { raw, missing, first: raw.scenes[0].picture }; };

describe('a thing gone another colour', () => {
  it('has its own colours changed, light and dark, and nothing else about it', () => {
    const apple = drawingOf('apple'), brown = tinted(apple, 'brown'), went = Object.keys(brown.colours).sort();
    assert.deepEqual([brown.rows, went], [apple.rows, ['R', 'r']], 'its red and its darker red, not its leaf, its stalk, its shine or its outline');
    const light = (hex) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0);
    assert.ok(light(brown.colours.r) > light(brown.colours.R), 'still shaded');
    const chameleon = tinted(bank.find('chameleon'), 'red');
    assert.deepEqual(Object.keys(chameleon.colours).sort(), ['G', 'g'], 'and not the branch it is on');
    assert.ok(Object.keys(tinted(bank.find('apple core'), 'brown').colours).includes('w'), 'the flesh of a core, which there is most of, not its skin');
    assert.equal(tinted({ rows: ['kk', 'kk'] }, 'red'), null, 'nor one that is all outline');
    for (const colour of Object.keys(TINTS)) assert.match(tinted(apple, colour).colours.r, /^#[\da-f]{6}$/);
  });

  it('is told by the colour in a name, however it is written', () => {
    assert.deepEqual(colourIn('Yellow leaf'), { colour: 'yellow', word: 'yellow', rest: 'leaf' });
    assert.deepEqual(['dull dark-brown banana', 'reddish leaves', 'rusty spanner', 'gray hair'].map((name) => Object.values(colourIn(name))), [['brown', 'brown', 'banana'], ['red', 'reddish', 'leaves'], ['brown', 'rusty', 'spanner'], ['grey', 'gray', 'hair']]);
    assert.deepEqual(['leaf', 'orange', 'Butter side down', undefined, 7].map(colourIn), [null, null, null, null, null]);
  });
});

describe('a change into the same thing in another colour', () => {
  it('is drawn in it, from the picture there is, with none asked for', () => {
    for (const [is, what, into] of [['leaf', 'yellow leaf', 'yellow-leaf'], ['maple leaf', 'Orange maple leaves', 'orange-maple-leaf'], ['apple', 'brown apple', 'brown-apple'], ['spanner', 'rusty spanner', 'brown-spanner'], ['apple', 'brown apple core', 'brown-apple-core']]) {
      const { raw, missing, first } = filled([[{ is, label: 'It' }], [change({ what })]]);
      assert.deepEqual([first.moves[0].what, missing], [into, []], what);
      assert.ok(raw.drawings[into].colours);
      assert.equal(first.moves[0].label, what[0].toUpperCase() + what.slice(1), 'and says what it is from then on, in the words it was given');
    }
    const { first } = filled([[{ is: 'green banana' }], [change({ what: 'yellow banana' })]]);
    assert.deepEqual([first.things[0].is, first.moves[0].what, first.moves[0].label], ['green-banana', 'yellow-banana', undefined], 'and what it was, with no label where it had none');
  });

  it('is told by its label where it is named as it was: a chameleon turned into a chameleon, and nobody saw it', () => {
    const { first } = filled([[{ is: 'chameleon', label: 'Chameleon' }], [change({ what: 'chameleon', label: 'Red chameleon' })]]);
    assert.deepEqual([first.moves[0].what, first.moves[0].label], ['red-chameleon', 'Red chameleon']);
    assert.equal(filled([[{ is: 'toast' }], [change({ what: 'toast', label: 'Butter down' })]]).first.moves[0].what, 'toast', 'no colour, no other drawing');
    assert.equal(filled([[{ is: 'caterpillar' }], [change({ what: 'butterfly', label: 'Bright red' })]]).first.moves[0].what, 'butterfly', 'nor for another thing, whatever it is called');
  });

  it('stays so wherever the reel names it so, and is as it was where it does not', () => {
    const { raw } = filled([[{ is: 'banana' }], [pulse]], [[{ is: 'banana' }], [change({ what: 'brown banana' })]], [[{ is: 'Brown banana' }, { is: 'banana', label: 'Brown banana' }], [pulse]], [[{ is: 'banana', label: 'Green banana' }], [pulse]]);
    assert.deepEqual(raw.scenes.map((scene) => scene.picture.things.map((th) => th.is)), [['banana'], ['banana'], ['brown-banana', 'brown-banana'], ['banana']]);
  });

  it('leaves alone a name with a picture of its own, somebody, and a reel with room for no more', () => {
    assert.equal(filled([[{ is: 'nail' }], [change({ what: 'rusty nail' })]]).first.moves[0].what, 'rusty-nail', 'drawn already, and better');
    assert.equal(fill(reel([[{ is: 'panda' }], [change({ what: 'red panda' })]]), bank).raw.scenes[0].picture.moves[0].what, 'red-panda');
    for (const [is, what, says] of [['nail', 'rusty nail', 'Rusty nail'], ['leaf', 'yellow leaf', 'Yellow leaf'], ['apple', 'rusty nail', undefined]]) assert.equal(filled([[{ is, label: 'It' }], [change({ what })]]).first.moves[0].label, says, `and it is said to be what it has turned into, where it is the same thing: ${what}`);
    for (const [is, what] of [['boy', 'red boy'], ['person', 'green person'], ['man', 'white doctor']]) assert.ok(!Object.values(fill(reel([[{ is }], [change({ what })]]), bank).raw.drawings ?? {}).some(({ colours }) => colours), `nobody is painted: ${what}`);
    const full = Object.fromEntries(Array.from({ length: DRAWN_MAX.count }, (_, i) => [`thing-${i}`, { rows: ['kk', 'kw'] }]));
    assert.equal(fill({ ...reel([[{ is: 'apple' }], [change({ what: 'brown apple' })]]), drawings: full }, bank).raw.scenes[0].picture.moves[0].what, 'brown apple');
    assert.equal(filled([[{ is: 'apple', label: 'Brown apple' }], [pulse]]).raw.drawings, undefined, 'and a reel with no change is given nothing');
  });
});
