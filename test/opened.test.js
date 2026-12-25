// The files people give, opened a few at a time (service/opened.mjs)
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { OPEN_AT_ONCE, turns } from '../service/opened.mjs';
import { readFileSync } from 'node:fs';

describe('the files people give', () => {
  it('are opened two at a time, in the order they came, and each gives its own', async () => {
    const inTurn = turns(OPEN_AT_ONCE), order = [];
    let open = 0, most = 0;
    const said = await Promise.all(Array.from({ length: 9 }, (_, i) => inTurn(async () => { order.push(i); open += 1; most = Math.max(most, open); await wait(3); open -= 1; return `file ${i}`; })));
    assert.deepEqual(said, Array.from({ length: 9 }, (_, i) => `file ${i}`));
    assert.deepEqual([most, order], [2, [0, 1, 2, 3, 4, 5, 6, 7, 8]]);
  });

  it('go on after one that cannot be opened', async () => {
    const inTurn = turns(1);
    const said = await Promise.allSettled([inTurn(async () => { throw new Error('locked'); }), inTurn(() => { throw new Error('torn'); }), inTurn(async () => 'read')]);
    assert.deepEqual(said.map(({ reason, value }) => reason?.message ?? value), ['locked', 'torn', 'read']);
  });

  it('are left alone where whoever gave one has gone while it waits, and nobody loses their turn by it', async () => {
    const inTurn = turns(1), gone = new AbortController(), done = [];
    const first = inTurn(() => wait(10)), second = inTurn(() => { done.push('second'); }, gone.signal), third = inTurn(() => { done.push('third'); });
    gone.abort(new Error('gone'));
    await assert.rejects(second, { message: 'gone' });
    await Promise.all([first, third]);
    assert.deepEqual(done, ['third']);
    await assert.rejects(inTurn(() => { done.push('late'); }, gone.signal), { message: 'gone' });
    assert.equal(await inTurn(() => 'next'), 'next');
  });

  it('are so for a PDF and for a picture that must be cut, the same two between them', () => {
    for (const [file, work] of [['pdf', 'readInThread'], ['picture', 'cutInThread']]) {
      assert.match(readFileSync(new URL(`../service/${file}.mjs`, import.meta.url), 'utf8'), new RegExp(`await opened\\(\\(\\) => ${work}\\(`));
    }
  });
});
