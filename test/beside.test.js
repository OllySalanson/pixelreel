// Whose letter a photo is, looked for beside the page and not in it (site/js/beside.js, looker.js): two photos at once, and in the page itself where a browser has nothing to run beside it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lookers } from '../site/js/beside.js';

const settle = () => new Promise((on) => { setTimeout(on, 5); });
const photo = (n) => ({ data: new Uint8ClampedArray([n, 0, 0, 255]), width: 1, height: 1 });
/** What stands in for one that runs beside the page: `all` of them, each with what it was `asked`, and answer(whose). */
function beside({ starts = true } = {}) {
  const all = [];
  const made = () => {
    const heard = {}, one = { asked: [], stopped: false, addEventListener(type, fn) { heard[type] = fn; }, postMessage(data) { one.asked.push(data.data[0]); }, terminate() { one.stopped = true; }, answer: (whose) => heard.message({ data: { whose } }), fails: () => heard.error({ preventDefault() {} }) };
    all.push(one);
    setTimeout(() => { if (starts) heard.message({ data: { up: true } }); else one.fails(); }, 0);
    return one;
  };
  return { all, made };
}

describe('looking for whose letter it is, beside the page', () => {
  it('looks at two photos at once and the third after, and is gone once nobody waits for it', async () => {
    const { all, made } = beside(), look = lookers({ made, can: true, here: () => assert.fail('nothing is done in the page') });
    const said = [1, 2, 3].map((n) => look(async () => photo(n)));
    await settle();
    assert.deepEqual(all.map(({ asked }) => asked), [[1], [2]]);
    all[1].answer('two');
    assert.equal(await said[1], 'two');
    await settle();
    assert.deepEqual(all.map(({ asked, stopped }) => [asked, stopped]), [[[1], false], [[2, 3], false]]);
    all[0].answer(null); all[1].answer('three');
    assert.deepEqual(await Promise.all(said), [null, 'two', 'three']);
    assert.deepEqual(all.map(({ stopped }) => stopped), [true, true], 'a phone has its room back');
    const again = look(async () => photo(4));
    await settle();
    all[2].answer('four');
    assert.equal(await again, 'four');
  });

  it('has one there as somebody goes to choose a photo, and starts no other for it', async () => {
    const { all, made } = beside(), look = lookers({ made, can: true, here: () => assert.fail('nothing is done in the page') });
    look.ready(); look.ready();
    await settle();
    assert.equal(all.length, 1);
    const said = look(async () => photo(5));
    await settle();
    all[0].answer('five');
    assert.deepEqual([await said, all.length, all[0].stopped], ['five', 1, true]);
  });

  it('is done in the page itself, one photo after another, where a browser has nothing to run beside it or it does not start', async () => {
    for (const how of [{ can: false, made: () => assert.fail('none is made') }, { can: true, made: beside({ starts: false }).made }]) {
      const seen = [], look = lookers({ ...how, here: async ({ data }) => { seen.push(`${data[0]} in`); await settle(); seen.push(`${data[0]} out`); return data[0]; } });
      assert.deepEqual(await Promise.all([1, 2, 3].map((n) => look(async () => photo(n)))), [1, 2, 3]);
      assert.deepEqual(seen.map((one) => one.split(' ')[1]), ['in', 'out', 'in', 'out', 'in', 'out']);
    }
  });

  it('goes on to the next photo where one cannot be opened, or it stops half way through one', async () => {
    const { all, made } = beside(), look = lookers({ made, can: true, here: async ({ data }) => `${data[0]} here` });
    await assert.rejects(look(async () => { throw new Error('no photo'); }), /no photo/);
    const next = look(async () => photo(7));
    await settle();
    all.at(-1).fails();
    assert.equal(await next, '7 here', 'and that one is looked at again, in the page');
    assert.equal(await look(async () => photo(8)), '8 here');
  });
});
