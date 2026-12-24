// What an iPhone that stops at iOS 15 never got, made in what it has (site/js/older.js).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { submit, within } from '../site/js/older.js';

describe('what an older iPhone never got', () => {
  it('gives what was asked for, in time', async () => {
    let given = null;
    assert.equal(await within(1000, async (signal) => { given = signal; return 'here'; }), 'here');
    assert.ok(given instanceof AbortSignal);
    await new Promise((done) => { setTimeout(done, 10); });
    assert.equal(given.aborted, false, 'and is given up no more once it is here');
  });

  it('gives up what takes too long, as fetch does, and throws where it could not be asked at all', async () => {
    const never = (signal) => new Promise((done, failed) => { signal.addEventListener('abort', () => failed(signal.reason)); });
    await assert.rejects(within(10, never), { name: 'AbortError' });
    await assert.rejects(within(10, () => { throw new TypeError('Failed to fetch'); }), /Failed to fetch/, 'never thrown past whoever would catch it');
  });

  it('sends a form as a press of its button does, in a browser that can and in one that cannot', () => {
    const told = [];
    submit({ requestSubmit: () => told.push('asked'), dispatchEvent: () => told.push('told') });
    submit({ dispatchEvent: (e) => told.push([e.type, e.bubbles, e.cancelable]) });
    assert.deepEqual(told, ['asked', ['submit', true, true]]);
  });
});
