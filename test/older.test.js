// What an iPhone that stops at iOS 15 never got, made in what it has (site/js/older.js).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STRIPE_MS } from '../service/stripe.mjs';
import { ANSWER_MS, reach, submit, within } from '../site/js/older.js';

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

  // a line that dies half way, 24 Dec 2026: Chrome waits five minutes for an answer, and nothing on the page can be pressed meanwhile
  it('gives up a question to the service nobody answers, or answers half of, as one that never reached it', async () => {
    const fetched = globalThis.fetch;
    const hangs = (signal) => new Promise((done, failed) => { signal.addEventListener('abort', () => failed(signal.reason)); });
    try {
      globalThis.fetch = (path, { signal }) => hangs(signal);
      await assert.rejects(reach('/x', {}, 10), { name: 'TypeError' }, 'as fetch throws with no internet, so that it is said as that is');
      globalThis.fetch = async (path, { signal }) => ({ ok: true, status: 200, json: () => hangs(signal) });
      await assert.rejects(reach('/x', {}, 10), { name: 'TypeError' }, 'begun, and never ended');
      globalThis.fetch = async () => new Response('<h1>Your school</h1>', { status: 200 });
      assert.deepEqual(await reach('/x'), { ok: true, status: 200, answer: null }, 'what cannot be read is no answer, and no lost line either');
      globalThis.fetch = async (path, { method }) => Response.json({ path, method }, { status: 409 });
      assert.deepEqual(await reach('/x', { method: 'POST' }), { ok: false, status: 409, answer: { path: '/x', method: 'POST' } });
    } finally { globalThis.fetch = fetched; }
    assert.ok(ANSWER_MS.money > 2 * STRIPE_MS + 600, 'longer than the service waits for Stripe, asked twice');
  });

  it('sends a form as a press of its button does, in a browser that can and in one that cannot', () => {
    const told = [];
    submit({ requestSubmit: () => told.push('asked'), dispatchEvent: () => told.push('told') });
    submit({ dispatchEvent: (e) => told.push([e.type, e.bubbles, e.cancelable]) });
    assert.deepEqual(told, ['asked', ['submit', true, true]]);
  });
});
