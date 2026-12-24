import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { apart, benchProblems, cents, kindsOf, readRun, sourceOf, tokensFrom, topicNames, usageCents } from '../scripts/bench.mjs';
import { drawScenes, pacedForPeter, sceneSeconds } from '../service/frames.mjs';
import { EXAMPLE_REEL } from '../service/mcp.mjs';
import { told } from './told.js';

/** The ten documents the bench began with: the runs made before the questions have only these. */
const documents = () => topicNames().filter((topic) => !topic.startsWith('q-'));

test('the bench has ten fixed documents, and six questions', () => {
  assert.equal(documents().length, 10);
  assert.equal(topicNames().length, 16);
  for (const topic of topicNames().filter((name) => name.startsWith('q-'))) assert.match(readFileSync(new URL(`../bench/topics/${topic}.txt`, import.meta.url), 'utf8'), /^[A-Z][^\n]{10,60}\?\n$/, topic);
});

test('the bench reads the tokens from the writer\'s log and prices them', () => {
  const tokens = tokensFrom(['try: text, 4610 tokens in, 1197 out (claude-sonnet-5-5)', 'try: text, 100 tokens in, 3 out (x)', 'something else']);
  assert.deepEqual(tokens, { in: 4710, out: 1200 });
  assert.equal(cents('claude-sonnet-5-5', { in: 1e6, out: 0 }), 200);
  assert.equal(cents('claude-opus-5-5', { in: 0, out: 1e6 }), 2000);
  assert.equal(usageCents(['drawer: bee, 3000 tokens in, 700 out (claude-fable-5-2)', 'drawer: a look at bee, 500 tokens in, 10 out (claude-sonnet-5-5)', 'drawer: bee not drawn: a brand']), 5.3,
    'each line at the price of the model it names');
  assert.equal(usageCents(['try: text, 10000 tokens in, 1000 out']), 3, 'and one that names none at the price of the model it was asked of');
  assert.equal(usageCents(['try: notes, 6915 tokens in, 2179 out, billed 0.0786 cents (meta/muse-ember-1.1 at Google)', 'try: notes, 10000 tokens in, 1000 out (claude-sonnet-5-5)']), 3.1, 'and one through OpenRouter at what it was billed');
  assert.equal(usageCents(['drawer: bee, 3000 tokens in, 700 out (claude-fable-5-2), 2000 of them read back and 0 newly kept to hand']), 3.6, 'what the API kept to hand is read back for a fortieth on Fable');
  assert.equal(usageCents(['drawer: bee, 3000 tokens in, 700 out (claude-fable-5-2), 0 of them read back and 2000 newly kept to hand']), 5.6, 'and keeping it costs a quarter more, once');
  // the writer's line has what was kept before the model; the critic's keeps its words for an hour, which costs twice
  assert.equal(usageCents(['try: notes, 10000 tokens in, 1000 out, 8000 of them read back and 0 newly kept to hand (claude-sonnet-5-5)']), 1.5, 'a twentieth on Sonnet');
  assert.equal(usageCents(['try: notes, 10000 tokens in, 1000 out, 8000 of them read back and 0 newly kept to hand (claude-sonnet-5-6)']), 1.5, 'and on 5.6, which costs the same');
  assert.equal(usageCents(['critic: abc 10000 tokens in, 1000 out (claude-sonnet-5-5), 0 of them read back and 5000 newly kept to hand for an hour; 0 faults']), 4, 'kept for an hour at twice the price');
});

test('the bench says what the service would say of a reel, and which pictures it chose', () => {
  assert.deepEqual(benchProblems(EXAMPLE_REEL), []);
  assert.ok(benchProblems({ format: 'pixelreel/1', title: 'x', scenes: [] }).length);
  assert.deepEqual(kindsOf(EXAMPLE_REEL), ['title', 'icons', 'big', 'list', 'compare', 'sprite']);
  // what the writer says beside a reel is taken from it first, as the service takes it: left in, every reel had a problem
  const beside = apart({ ...EXAMPLE_REEL, topic: 'nature', wishes: ['bee'] });
  assert.deepEqual([beside.filed, beside.wishes, benchProblems(beside.reel)], ['nature', ['bee'], []]);
  assert.deepEqual(apart(EXAMPLE_REEL), { reel: EXAMPLE_REEL, wishes: [], filed: null });
  // and so is what the website's writer now says of every reel: whether it is general, what it checked, what it taught
  const said = apart({ ...EXAMPLE_REEL, topic: 'nature', general: true, checked: { day: '16 December 2026', pages: [] }, taught: 'Bees make honey.', undone: 'music' });
  assert.deepEqual(said, { reel: EXAMPLE_REEL, wishes: [], filed: 'nature' });
  assert.deepEqual(benchProblems(said.reel), []);
});

test('a document is handed to the writer as writing, and a question as a note on the make page', () => {
  assert.deepEqual(sourceOf('gas-bill', 'Your bill\n'), { kind: 'text', text: 'Your bill\n' });
  assert.deepEqual(sourceOf('q-bees-honey', 'How do bees make honey?\n'), { kind: 'notes', notes: ['How do bees make honey?'] });
});

test('every reel of the cards run is one the service would take', () => {
  const run = readRun('cards');
  // the two technical explainers came after it (17 Dec 2026, bench/README.md)
  assert.deepEqual(Object.keys(run).sort(), documents().filter((topic) => !['feedback-email', 'talking-helper'].includes(topic)));
  for (const [topic, kept] of Object.entries(run)) assert.deepEqual(benchProblems(kept.reel), [], topic);
});

test('the reels that puzzled people (usability test, 12 Dec 2026; a thing to try, 20 Dec 2026) are kept as cases, as the live service made them', () => {
  const run = readRun('puzzled');
  assert.deepEqual(Object.keys(run).sort(), ['landlord-safety', 'leap-years', 'wrinkly-fingers']);
  for (const [topic, kept] of Object.entries(run)) {
    assert.match(kept.from, /^https:\/\/pixelreel\.pro\/r\/\w+$/, topic);
    assert.deepEqual(benchProblems(kept.reel), [], topic);
  }
});

test('a reel\'s scenes are drawn as frames, timed to how long Peter will take', async () => {
  const scenes = await drawScenes(EXAMPLE_REEL, { parts: [0.5, 0.9], scale: 2 });
  assert.equal(scenes.length, EXAMPLE_REEL.scenes.length);
  for (const scene of scenes) {
    assert.equal(scene.frames.length, 2);
    assert.equal(scene.frames[0].width, 640);
    assert.equal(scene.broken, undefined);
  }
  const list = pacedForPeter(EXAMPLE_REEL).scenes[3];
  assert.ok(list.picture.start > 0 && list.picture.every > 0, 'the list is timed to the line');
  assert.ok(sceneSeconds(list) >= 4);
});

test('with the cards, Claude is told exactly what it was told before the stage (test/fixtures/cards-told.json)', () => {
  assert.deepEqual(told({ pictures: 'cards' }), JSON.parse(readFileSync(new URL('./fixtures/cards-told.json', import.meta.url), 'utf8')));
});
