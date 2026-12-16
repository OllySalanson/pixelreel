import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WEARS } from '../src/library.js';
import { lookAtOutfits, OUTFIT_LOOK, outfitPages } from '../scripts/library.mjs';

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
});
