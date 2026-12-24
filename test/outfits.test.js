import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WEARS } from '../src/library.js';
import { MOVES } from '../src/stage.js';
import { createBank } from '../service/bank.mjs';
import { judgeOutfits, lookAtMoves, lookAtOutfits, MOVE_LOOK, MOVE_LOOKS, movePages, OUTFIT_JUDGES, OUTFIT_LOOK, outfitPages } from '../scripts/library.mjs';

const canvas = await import('@napi-rs/canvas').then(() => true, () => false);

describe('npm run library -- outfits', () => {
  it('puts the outfits on numbered pages, six to a page, and keeps which number is which', { skip: !canvas && 'needs @napi-rs/canvas (npm install)' }, async () => {
    const names = ['spacesuit', 'judge', 'chef', 'referee', 'habit', 'toga', 'wizard'];
    const { pages, key } = await outfitPages(names);
    assert.equal(pages.length, 2);
    assert.deepEqual(Object.values(key), names);
    assert.deepEqual(Object.keys(key).map(Number), [1, 2, 3, 4, 5, 6, 7]);
    for (const page of pages) assert.equal(page.subarray(1, 4).toString(), 'PNG');
  });

  it('asks a reader who each is, without their names, and knows them by the words for whom each shows', async () => {
    const asked = [];
    const ask = async (stage, params) => {
      asked.push({ stage, params });
      return { result: { result: '{"n": 1, "seen": "An astronaut"}\n{"n": 2, "seen": "A lawyer in a gown"}\nnot JSON\n{"n": 3, "seen": "A chef in a kitchen"}' } };
    };
    const looks = await lookAtOutfits([Buffer.from('page')], { 1: 'spacesuit', 2: 'judge', 3: 'chef', 4: 'wizard' }, ask);
    assert.deepEqual(looks, [
      { n: 1, name: 'spacesuit', seen: 'An astronaut', known: true },
      { n: 2, name: 'judge', seen: 'A lawyer in a gown', known: false },
      { n: 3, name: 'chef', seen: 'A chef in a kitchen', known: true },
      { n: 4, name: 'wizard', seen: '', known: false }
    ]);
    assert.equal(asked.length, 1);
    const [image, words] = asked[0].params.messages[0].content;
    assert.equal(image.type, 'image');
    assert.equal(words.text, OUTFIT_LOOK);
    for (const name of Object.keys(WEARS)) assert.ok(!OUTFIT_LOOK.toLowerCase().includes(name.replace(/-/g, ' ')), `the reader is not told of ${name}`);
  });

  it('asks Sonnet and Opus, and knows an outfit only when both name it', async () => {
    const models = [];
    const ask = async (stage, params) => {
      models.push(params.model);
      const said = params.model.includes('opus') ? ['An astronaut', 'A cowgirl on a ranch'] : ['Spaceman', 'A farmer'];
      return { result: { result: said.map((seen, k) => JSON.stringify({ n: k + 1, seen })).join('\n') } };
    };
    const looks = await judgeOutfits([Buffer.from('page')], { 1: 'spacesuit', 2: 'cowboy' }, ask);
    assert.deepEqual(models.sort(), OUTFIT_JUDGES.map(([, model]) => model).sort());
    assert.deepEqual(looks, [
      { n: 1, name: 'spacesuit', sonnet: 'Spaceman', opus: 'An astronaut', known: true },
      { n: 2, name: 'cowboy', sonnet: 'A farmer', opus: 'A cowgirl on a ranch', known: false }
    ]);
  });
});

describe('npm run library -- moves', () => {
  it('has a look at every event, each a stage the player can draw, with words for what is happening', async () => {
    const { pictureProblems } = await import('../src/pictures.js');
    const bank = createBank();
    const events = ['fall', 'rise', 'grow', 'shrink', 'burst', 'launch', 'burn', 'break', 'shake', 'crash', 'glow', 'spin', 'beat', 'cheer', 'fight', 'change', 'eat', 'pour', 'orbit', 'put', 'join', 'push'];
    assert.deepEqual([...new Set(MOVE_LOOKS.map((look) => look.move))].sort(), [...events].sort());
    for (const look of MOVE_LOOKS) {
      assert.ok(MOVES[look.move], look.move);
      const drawn = Object.fromEntries(look.pictures.map((name) => [name, bank.find(name)]));
      assert.deepEqual(pictureProblems({ type: 'stage', ...look.stage }, [], drawn), [], `${look.move}: ${look.use}`);
      assert.equal(look.times.length, 4);
      assert.ok(look.words.length > 2 && look.stage.things.every((th) => th.label === undefined), 'nothing on it names what happens');
    }
  });

  it('puts the moves on numbered pages, three strips to a page, and keeps which number is which', { skip: !canvas && 'needs @napi-rs/canvas (npm install)' }, async () => {
    const { pages, key } = await movePages(createBank(), { moves: ['fall', 'grow'] });
    assert.equal(pages.length, 2);
    assert.deepEqual(Object.values(key).map((look) => look.move), ['fall', 'fall', 'fall', 'grow']);
    for (const page of pages) assert.equal(page.subarray(1, 4).toString(), 'PNG');
  });

  it('asks a reader what is happening, without saying, and knows each by the words for it', async () => {
    const asked = [];
    const ask = async (stage, params) => {
      asked.push({ stage, params });
      return { result: { result: '{"n": 1, "seen": "Rain falls on a street"}\n{"n": 2, "seen": "A rocket on a hill"}' } };
    };
    const rain = MOVE_LOOKS.find((look) => look.use === 'rain'), rocket = MOVE_LOOKS.find((look) => look.use === 'a rocket');
    const looks = await lookAtMoves([Buffer.from('page')], { 1: rain, 2: rocket, 3: rain }, ask);
    assert.deepEqual(looks, [
      { n: 1, move: 'fall', use: 'rain', seen: 'Rain falls on a street', known: true },
      { n: 2, move: 'launch', use: 'a rocket', seen: 'A rocket on a hill', known: false },
      { n: 3, move: 'fall', use: 'rain', seen: '', known: false }
    ]);
    const [image, words] = asked[0].params.messages[0].content;
    assert.equal(image.type, 'image');
    assert.equal(words.text, MOVE_LOOK);
    for (const move of new Set(MOVE_LOOKS.map((look) => look.move))) assert.ok(!MOVE_LOOK.toLowerCase().split(/\W+/).includes(move), `the reader is not told of ${move}`);
  });
});
