// What an iPhone that stops at iOS 15 never got, made in what it has (site/js/older.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { STRIPE_MS } from '../service/stripe.mjs';
import { ANSWER_MS, asker, reach, submit, within } from '../site/js/older.js';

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

  // a page that waits asks every second or two, each time once the last is answered: one never answered was the last it asked, and the reel was ready all the while (24 Dec 2026)
  it('asks again after an ask that never came back, and waits longer for a line that is only slow', async (t) => {
    // on a clock of its own, moved on a millisecond at a time: by the real one a busy machine said 93 for 100, and a sound change was turned away (24 Dec 2026)
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    const refused = async (asked, ...how) => {
      let done = false;
      const said = assert.rejects(asked, ...how).finally(() => { done = true; });
      for (let ms = 0; ms < 1000 && !done; ms++) { await new Promise(setImmediate); if (!done) t.mock.timers.tick(1); }
      return said;
    };
    const fetched = globalThis.fetch, given = [];
    const hangs = (signal) => new Promise((done, failed) => { const from = Date.now(); signal.addEventListener('abort', () => { given.push(Date.now() - from); failed(signal.reason); }); });
    try {
      const ask = asker({ first: 30, most: 100 });
      globalThis.fetch = (path, { signal }) => hangs(signal);
      for (let n = 0; n < 4; n++) await refused(ask('/r/x/play.json'), { name: 'TypeError' });
      assert.deepEqual(given, [30, 60, 100, 100]);
      globalThis.fetch = async (path, { headers }) => Response.json({ path, headers });
      assert.deepEqual(await ask('/r/x/play.json', { headers: { a: 'b' } }), { path: '/r/x/play.json', headers: { a: 'b' } });
      globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
      for (let n = 0; n < 3; n++) await refused(ask('/r/x/play.json'), { name: 'TypeError' });
      globalThis.fetch = (path, { signal }) => hangs(signal);
      await refused(ask('/r/x/play.json'));
      assert.equal(given.at(-1), 30, 'no internet at all says so at once, and is no slow line');
      globalThis.fetch = async () => new Response('<h1>Bad gateway</h1>', { status: 502 });
      await refused(ask('/r/x/play.json'), { name: 'TypeError' }, 'nor is a page of somebody else\'s an answer');
    } finally { globalThis.fetch = fetched; }
    // every page that asks until something is ready does so by it: watch.js the reel's own, feed.js where Reelie eats, embed.js on another website, sendit.js its video
    for (const [name, many] of [['watch', 1], ['feed', 1], ['embed', 1], ['sendit', 2]]) assert.equal(readFileSync(new URL(`../site/js/${name}.js`, import.meta.url), 'utf8').match(/await inquire\(`/g)?.length, many, name);
  });

  it('sends a form as a press of its button does, in a browser that can and in one that cannot', () => {
    const told = [];
    submit({ requestSubmit: () => told.push('asked'), dispatchEvent: () => told.push('told') });
    submit({ dispatchEvent: (e) => told.push([e.type, e.bubbles, e.cancelable]) });
    assert.deepEqual(told, ['asked', ['submit', true, true]]);
  });
});
