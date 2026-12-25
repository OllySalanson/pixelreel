// A few words that are somebody's own (a notice, an advert, a policy on one line), not a question: whoever writes the reel says
// which they are (OWN_WORDS in service/writer.mjs), and from there the reel is held to them, as a pasted letter's is (23 Dec 2026).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { Reels } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';
import { askedOnLines, carefulOf, createWriter, plainlyAsks, writeChecked } from '../service/writer.mjs';

const RETURNS = 'Explain this to customers: You can return most things within 28 days of buying them if you have your receipt and they are unused. We will refund the card you paid with within 5 working days. Earrings, underwear and opened food cannot be returned. Sale items can be exchanged but not refunded. If something is faulty, bring it back within 6 months and we will repair it, replace it or give your money back.';
const BIKES = 'Sam\'s Cycles, 14 Mill Street, Ludlow. Free safety check on any bike in January. Open Tuesday to Saturday, 9 till 5. Call 01584 550142.';
const notes = (...given) => ({ kind: 'notes', notes: given });
const reel = (extra = {}) => ({ format: 'pixelreel/1', title: 'Returns', scenes: [{ title: 'Returns', caption: 'Bring it back in 28 days.', say: 'You have 28 days to bring things back.' }], ...extra });
/** A stand-in for the Claude API client: answers with each of `replies` in turn, and keeps what it was asked. */
function fakeClient(...replies) {
  const asked = [];
  return { asked, messages: {}, beta: { messages: { stream: (request) => {
    asked.push(structuredClone(request));
    const text = JSON.stringify(replies.shift()), stream = { on: () => stream, finalMessage: async () => ({ model: 'claude-sonnet-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { input_tokens: 10, output_tokens: 10 } }) };
    return stream;
  } } } };
}
const requestOf = (client, i = 0) => client.asked[i].messages[0].content;

describe('a question typed on two lines', () => {
  it('is told from a notice, which is told as it is written', () => {
    for (const asked of ['My gas bill says "estimated".\nWhat does that mean?', 'We rent our flat.\nCan our landlord raise the rent twice?', 'Is it safe?\nWhat does it cost?']) assert.equal(askedOnLines(asked), true, asked);
    // an office's own words, with a request for its end, were answered as if they had been somebody's question (25 Dec 2026)
    for (const paper of ['Our records show the April rent has not been paid.\nCan this be paid today please?', 'We have found a black glove by the pool.\nDoes anyone know whose it is?', 'I have two tickets for Friday.\nWould anybody like them?', 'Dear all, our hall is cold.\nCan we fix it?', 'Pay by Friday.\nWho has not paid?']) assert.equal(askedOnLines(paper), false, paper);
  });
});

describe('a few words that may be somebody\'s own', () => {
  it('knows what plainly asks, and leaves the rest to whoever writes the reel', () => {
    for (const asks of ['Why is the sky blue?', 'why is the sky blue', 'How to tie a tie', 'What’s inflation', 'who invented the zip', 'my gas bill', 'black holes', 'Explain black holes', 'Can I give my dog grapes?']) assert.ok(plainlyAsks(asks), asks);
    for (const may of [RETURNS, BIKES, 'No refunds on sale items.', 'Do not use the lift during a fire', 'Must be over 18 to come in', 'Closed Monday for staff training. Back Tuesday at 9.', 'What to do in a fire: leave by the nearest exit.', 'the water cycle, for year 4 (age 8 and 9)',
      'Boiler on the blink? Fast, friendly repairs.', 'Dear Sam,\nWhy?']) assert.ok(!plainlyAsks(may), may);
  });

  it('is told to hold a policy pasted as one paragraph to its own words, and nothing new of a question', async () => {
    const client = fakeClient(reel(), reel(), reel());
    const write = createWriter({ client });
    await write(notes(RETURNS));
    await write(notes('Why is the sky blue?'));
    await write(notes(`${RETURNS}\n${BIKES}`));
    assert.match(requestOf(client), /Decide first which of two things the visitor gave\..*Of words of their own: It is material to explain: .*add no facts of your own.*give no reason, cause, choice, promise, example, part, step or sum that is not in it.*Plain and warm is no addition.*its rules are never small print.*never say what day or time it is now.*Add "own" to the reel/s);
    assert.doesNotMatch(requestOf(client, 1), /Decide first which|add no facts|"own"/, 'a question is asked for exactly as it was');
    assert.match(requestOf(client, 2), /Of the writing: It is material to explain: .*give no reason, cause, choice/s, 'what runs to more than a line is somebody\'s writing for certain');
    assert.doesNotMatch(requestOf(client, 2), /Decide first which/, 'so nobody is asked which it is');
    assert.deepEqual(client.asked[0].system, client.asked[1].system, 'said in the request, so no reel kept ready is made again for it');
  });

  it('is held to them, and never sent back to go deeper, where its writer says they are somebody\'s own', async () => {
    const thin = [], client = fakeClient(reel({ own: true, general: true, topic: 'health' }));
    const [taken, given] = await writeChecked(createWriter({ client }), notes(BIKES), { check: async (written, _by, held) => [written, held], onThin: (lacks) => thin.push(lacks) });
    assert.equal(client.asked.length, 1, 'a short notice makes a short reel');
    assert.deepEqual(thin, []);
    assert.equal(Object.hasOwn(taken, 'own'), false, 'it is no part of the reel');
    assert.equal(given.own, true);
    assert.match(given.content, /Free safety check on any bike in January/, 'its facts are held to the notice, not to what is so of bikes (facts.mjs)');
    assert.equal(carefulOf({ ...notes(BIKES), own: true }, { topic: 'health' }), true, 'and a hospital\'s letter on one line is as careful a paper as on two');
  });

  it('is a question as ever where its writer says so, or says nothing', async () => {
    for (const said of [{ own: false }, {}]) {
      const client = fakeClient(reel(said), reel(said));
      const given = await writeChecked(createWriter({ client }), notes('the water cycle, for year 4 (age 8 and 9)'), { check: async (_written, _by, held) => held });
      assert.equal(given, null, 'held to what is so');
      assert.equal(client.asked.length, 2, 'and sent back to go deeper where it is thin');
    }
  });

  it('is from somebody\'s writing, and kept for nobody else', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-own-'));
    after(() => rmSync(tmp, { recursive: true, force: true }));
    const reels = new Reels({ store: new DiskStore(tmp), record: async () => { throw new Error('no voice here'); }, video: async () => {} });
    const written = {};
    for (const [name, own] of [['notice', true], ['question', false]]) {
      const begun = await reels.begin('Your reel', { from: { what: 'question' } });
      written[name] = await reels.write(begun.id, reel({ general: true, reach: 'world' }), { given: own ? { content: 'No refunds on sale items.', own } : null });
    }
    await reels.idle();
    assert.deepEqual([written.notice.from, written.notice.general, written.notice.reach], [{ what: 'writing' }, undefined, undefined], 'so its end never says "Your answer:"');
    assert.deepEqual([written.question.from, written.question.general, written.question.reach], [{ what: 'question' }, true, 'world']);
  });
});
