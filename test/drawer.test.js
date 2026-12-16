import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pictureFaults } from '../service/bank.mjs';
import { createDrawer, DRAWS, drawerSystem, EFFORTS } from '../service/drawer.mjs';
import { PALETTE } from '../src/palette.js';
import { DRAWN_MAX } from '../src/stage.js';

const realCanvas = await import('@napi-rs/canvas').catch(() => null);
const needsCanvas = { skip: !realCanvas && 'needs @napi-rs/canvas (npm install)' };

// a tea bag, more or less: a square on a string, big enough to pass the bank's checks
const TEA_BAG = ['...kk...', '...kk...', '..kkkk..', '.kwwwwk.', 'kwwnnwwk', 'kwnnnnwk', 'kwwnnwwk', 'kkkkkkkk'];
const drawing = (more = {}) => JSON.stringify({ rows: TEA_BAG, says: 'a tea bag', ...more });

/**
 * Stands in for the Claude API. `draws` are what the drawer replies, in turn, and `looks`
 * what the one shown each drawing says it is; either may be an Error, to be thrown. It
 * keeps every request it was sent.
 */
function fakeClaude({ draws = [], looks = [] } = {}) {
  const sent = { draws: [], looks: [] };
  const reply = (text, more = {}) => ({ model: 'stand-in', stop_reason: 'end_turn', usage: { input_tokens: 100, output_tokens: 50 }, content: [{ type: 'text', text }], ...more });
  const next = (list, what) => {
    if (!list.length) throw new Error(`no more ${what} were expected`);
    const one = list.shift();
    if (one instanceof Error) throw one;
    return typeof one === 'string' ? reply(one) : reply('', one);
  };
  return {
    sent,
    beta: { messages: { create: async (request) => { sent.draws.push(request); return next(draws, 'drawings'); } } },
    messages: { create: async (request) => { sent.looks.push(request); return next(looks, 'looks'); } }
  };
}

describe('what the drawer is told', () => {
  it('is the palette, the style, the sizes and the library\'s own drawings, from the code itself', () => {
    const told = drawerSystem();
    for (const [letter, colour] of Object.entries(PALETTE)) assert.ok(told.includes(`${letter} ${colour}`), letter);
    assert.match(told, new RegExp(`up to ${DRAWN_MAX.cols} by ${DRAWN_MAX.rows}`));
    assert.match(told, /Outlined in k \(black\)/);
    assert.match(told, /kettle: \{"rows":\[/);
    assert.match(told, /a brand, a logo/);
    assert.match(told, /People are never drawn here/);
    assert.equal(told, drawerSystem(), 'the same every time, so the API can keep it to hand');
  });

  it('has three efforts, and draws nothing at the lowest', () => {
    assert.deepEqual(EFFORTS, ['low', 'medium', 'high']);
    assert.deepEqual(Object.keys(DRAWS), ['medium', 'high']);
    assert.ok(DRAWS.high.most > DRAWS.medium.most && DRAWS.high.again > DRAWS.medium.again && DRAWS.high.wait > DRAWS.medium.wait);
    assert.deepEqual([DRAWS.medium.effort, DRAWS.medium.again], ['high', 2], 'medium draws as Olly liked best in the effort lab\'s blind test');
  });
});

describe('the drawer', needsCanvas, () => {
  it('draws a thing, has it looked at without its name, and says whether it was known', async () => {
    const client = fakeClaude({ draws: [drawing()], looks: ['A tea bag.'] }), said = [];
    const draw = createDrawer({ client, log: (line) => said.push(line) });
    const made = await draw('tea-bag');
    assert.deepEqual(made, { picture: { name: 'tea-bag', rows: TEA_BAG, says: 'a tea bag' }, known: true, seen: 'A tea bag' });
    assert.deepEqual(pictureFaults(made.picture), []);
    const [asked] = client.sent.draws;
    assert.deepEqual([asked.model, asked.output_config, asked.fallbacks], ['claude-sonnet-5-5', { effort: 'high' }, 'default']);
    assert.equal(asked.system[0].text, drawerSystem());
    assert.deepEqual(asked.messages, [{ role: 'user', content: 'Draw a tea bag.' }]);
    const [look] = client.sent.looks;
    assert.equal(look.model, 'claude-sonnet-5-5');
    assert.deepEqual(look.messages[0].content.map((part) => part.type), ['image', 'text']);
    assert.ok(!JSON.stringify(look.messages[0].content[1]).includes('tea'), 'whoever looks is not told its name');
    assert.equal(look.messages[0].content[0].source.media_type, 'image/png');
    assert.deepEqual(said.map((line) => line.split(',')[0]), ['drawer: tea-bag', 'drawer: a look at tea-bag']);
  });

  it('trims a drawing, keeps its own colours, and takes a name for what it says it is', async () => {
    const padded = ['..........', ...TEA_BAG.map((row) => `.${row.replace(/n/g, 'T')}.`), '..........'];
    const draw = createDrawer({ client: fakeClaude({ draws: [JSON.stringify({ rows: padded, colours: { T: '#8a5a2b' }, says: '  ' })], looks: ['a teabag'] }) });
    const made = await draw('tea-bag');
    assert.deepEqual(made.picture, { name: 'tea-bag', rows: TEA_BAG.map((row) => row.replace(/n/g, 'T')), colours: { T: '#8a5a2b' }, says: 'a tea bag' });
    assert.equal(made.known, true, 'one word for it is as good as two');
  });

  it('has a drawing with faults mended, and gives up on one that stays faulty', async () => {
    const ragged = JSON.stringify({ rows: [...TEA_BAG.slice(0, -1), 'kkkk'], says: 'a tea bag' });
    const client = fakeClaude({ draws: [ragged, drawing()], looks: ['a tea bag'] });
    const made = await createDrawer({ client })('tea-bag');
    assert.equal(made.known, true);
    const again = client.sent.draws[1].messages;
    assert.deepEqual(again.map((m) => m.role), ['user', 'assistant', 'user']);
    assert.match(again[2].content, /^That drawing has faults\. Mend every one and reply with the whole JSON again:\n- /);
    assert.match(again[2].content, /same length/);

    const stuck = fakeClaude({ draws: [ragged, 'no JSON here', ragged, ragged] });
    assert.equal(await createDrawer({ client: stuck })('tea-bag'), null, 'a thing that cannot be drawn soundly is not drawn');
    assert.equal(stuck.sent.draws.length, 4);
    assert.equal(stuck.sent.looks.length, 0, 'and nothing with a fault is looked at');
  });

  it('draws again a drawing that was taken for something else, told what it was taken for', async () => {
    const client = fakeClaude({ draws: [drawing(), drawing({ says: 'a tea bag on its string' })], looks: ['a small house', 'tea bag'] });
    const made = await createDrawer({ client })('tea-bag');
    assert.deepEqual([made.known, made.seen, made.picture.says], [true, 'tea bag', 'a tea bag on its string']);
    assert.match(client.sent.draws[1].messages[2].content, /said it was "a small house"\. Draw it again so that anyone would know it is a tea bag at a glance/);

    const never = fakeClaude({ draws: [drawing(), drawing(), drawing()], looks: ['a small house', 'a kite', 'a sail'] }), said = [];
    assert.deepEqual(await createDrawer({ client: never, log: (line) => said.push(line) })('tea-bag'), { picture: { name: 'tea-bag', rows: TEA_BAG, says: 'a tea bag' }, known: false, seen: 'a sail' },
      'at medium it is drawn again twice: the last drawing is handed over, and said not to be known');
    assert.deepEqual(said.filter((line) => line.includes('taken for')), ['drawer: tea-bag was taken for "a small house", so it is drawn again', 'drawer: tea-bag was taken for "a kite", so it is drawn again', 'drawer: tea-bag was taken for "a sail"']);
  });

  it('hands over each sound drawing as soon as it is made, before it is looked at, for whoever cannot wait', async () => {
    const ragged = JSON.stringify({ rows: [...TEA_BAG.slice(0, -1), 'kkkk'], says: 'a tea bag' });
    const client = fakeClaude({ draws: [ragged, ragged, drawing(), drawing({ says: 'a tea bag on its string' })], looks: ['a small house', 'tea bag'] });
    const drafts = [];
    const made = await createDrawer({ client })('tea-bag', { onDraft: (picture) => drafts.push([picture.says, client.sent.looks.length]) });
    assert.deepEqual(drafts, [['a tea bag', 0]], 'the mended drawing, before its look; and at medium two more goes were all there were, which the faults took');
    assert.equal(made.known, false);

    const twice = fakeClaude({ draws: [drawing(), drawing({ says: 'a tea bag on its string' })], looks: ['a small house', 'tea bag'] });
    const each = [];
    await createDrawer({ client: twice })('tea-bag', { onDraft: (picture) => each.push([picture.says, twice.sent.looks.length]) });
    assert.deepEqual(each, [['a tea bag', 0], ['a tea bag on its string', 1]], 'the one drawn again too, when it comes');

    const careless = fakeClaude({ draws: [drawing()], looks: ['a tea bag'] });
    assert.equal((await createDrawer({ client: careless })('tea-bag', { onDraft: () => { throw new Error('nobody home'); } })).known, true, 'and a drawing is not lost to whoever dropped it');
  });

  it('draws a thing on the bank\'s lists as what they say it is, and knows it by the words they find it by', async () => {
    const listed = (name) => (name === 'pylon' ? { says: 'an electricity pylon carrying power lines', words: ['power pylon', 'transmission tower'] } : name === 'kitten' ? { says: 'a kitten', words: ['young cat'] } : null);
    const client = fakeClaude({ draws: [drawing({ says: 'a tall tower' })], looks: ['Electricity transmission tower'] });
    const made = await createDrawer({ client, listed })('pylon');
    assert.equal(client.sent.draws[0].messages[0].content, 'Draw a pylon: an electricity pylon carrying power lines.');
    assert.deepEqual([made.known, made.seen, made.picture.says], [true, 'Electricity transmission tower', 'an electricity pylon carrying power lines'], 'it is what the lists say it is, whatever the drawer called it');
    // what the drawer says of its own drawing does not make a listed thing known
    const kind = fakeClaude({ draws: [drawing({ says: 'a small fox' }), drawing({ says: 'a small fox' }), drawing({ says: 'a small fox' })], looks: ['a small fox', 'a small fox', 'a small fox'] });
    assert.equal((await createDrawer({ client: kind, listed })('kitten')).known, false);
    assert.equal(kind.sent.draws[0].messages[0].content, 'Draw a kitten.', 'and nothing is said twice');
    const unlisted = fakeClaude({ draws: [drawing()], looks: ['a tea bag'] });
    await createDrawer({ client: unlisted, listed })('tea-bag');
    assert.equal(unlisted.sent.draws[0].messages[0].content, 'Draw a tea bag.');
  });

  it('tries once more at high effort, and is told what the scene is about', async () => {
    const client = fakeClaude({ draws: [drawing(), drawing(), drawing(), drawing()], looks: ['a house', 'a kite', 'a sail', 'a tea bag'] });
    const made = await createDrawer({ client })('tea-bag', { effort: 'high', about: 'a tea bag steeping in a mug' });
    assert.equal(made.known, true);
    assert.deepEqual(client.sent.draws.map((asked) => asked.output_config.effort), ['high', 'high', 'high', 'high']);
    assert.equal(client.sent.draws[0].messages[0].content, 'Draw a tea bag. It is for a cartoon scene about this: a tea bag steeping in a mug');
  });

  it('is told how wide it may draw a thing with less room where it stands than the widest drawing takes', async () => {
    const client = fakeClaude({ draws: [drawing(), drawing(), drawing()], looks: ['a tea bag', 'a tea bag', 'a tea bag'] });
    const draw = createDrawer({ client });
    await draw('tea-bag', { room: 19 });
    await draw('tea-bag', { effort: 'high', about: 'a tea bag steeping in a mug', room: 15 });
    await draw('tea-bag', { room: DRAWN_MAX.cols });
    assert.deepEqual(client.sent.draws.map((asked) => asked.messages[0].content), [
      'Draw a tea bag. Draw it at most 19 letters across, to fit beside the other things in its scene.',
      'Draw a tea bag. It is for a cartoon scene about this: a tea bag steeping in a mug. Draw it at most 15 letters across, to fit beside the other things in its scene.',
      'Draw a tea bag.'
    ]);
    assert.equal(draw.made.room, 'Draw it at most {room} letters across, to fit beside the other things in its scene.', 'what it is told is part of what makes a reel, so a reel kept ready is made again when it changes');
  });

  it('draws nothing at low effort, or for an effort it does not know', async () => {
    const client = fakeClaude();
    const draw = createDrawer({ client });
    assert.equal(await draw('tea-bag', { effort: 'low' }), null);
    assert.equal(await draw('tea-bag', { effort: 'enormous' }), null);
    assert.equal(client.sent.draws.length, 0);
  });

  it('never draws a brand, a character or a person, and says when it was a person', async () => {
    const said = [];
    const draw = createDrawer({ client: fakeClaude({ draws: ['{"no": "a brand of cola"}', '{"no": "person"}', '{"no": "A person: a farmer"}', { stop_reason: 'refusal', content: [] }, '{"no": ""}'] }), log: (line) => said.push(line) });
    assert.equal(await draw('famous-cola'), null);
    assert.deepEqual(await draw('farmer'), { person: true });
    assert.deepEqual(await draw('old-farmer'), { person: true });
    assert.equal(await draw('something-cruel'), null);
    assert.equal(await draw('nothing'), null);
    assert.deepEqual(said.filter((line) => line.includes('not drawn')), [
      'drawer: famous-cola not drawn: a brand of cola', 'drawer: farmer not drawn: person', 'drawer: old-farmer not drawn: A person: a farmer',
      'drawer: something-cruel not drawn: Claude would not draw it', 'drawer: nothing not drawn: no reason given'
    ]);
  });

  it('draws no more than so many pictures a day, and starts again the next day', async () => {
    let clock = Date.parse('2026-12-11T23:00:00Z');
    const client = fakeClaude({ draws: [drawing(), drawing(), drawing()], looks: ['a tea bag', 'a tea bag', 'a tea bag'] }), said = [];
    const draw = createDrawer({ client, perDay: 2, now: () => clock, log: (line) => said.push(line) });
    assert.ok(await draw('tea-bag'));
    assert.ok(await draw('tea-bag'));
    assert.equal(await draw('tea-bag'), null);
    assert.equal(said.at(-1), 'drawer: tea-bag not drawn: 2 pictures today already');
    assert.equal(client.sent.draws.length, 2, 'past the day\'s pictures, Claude is not asked');
    clock += 2 * 3600_000;
    assert.ok(await draw('tea-bag'));
  });

  it('never throws: when Claude cannot be reached there is no picture, and the log says why', async () => {
    const said = [];
    const draw = createDrawer({ client: fakeClaude({ draws: [new Error('connection lost'), drawing()], looks: [new Error('too busy')] }), log: (line) => said.push(line) });
    assert.equal(await draw('tea-bag'), null);
    assert.equal(await draw('tea-bag'), null, 'nor is a drawing nobody could look at handed over as known');
    assert.deepEqual(said.filter((line) => line.includes('could not')), ['drawer: tea-bag could not be drawn: connection lost', 'drawer: tea-bag could not be drawn: too busy']);
  });
});
