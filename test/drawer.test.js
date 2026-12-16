import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pictureFaults } from '../service/bank.mjs';
import { createDrawer, DRAW, drawerSystem } from '../service/drawer.mjs';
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
    assert.match(told, /"named": true or false \}\. "named" says whether somebody shown a good drawing of the thing, and not told what it is, would say its name: true for a kettle, a fox or a volcano; false for a thing a drawing can only stand for, such as an ion/);
    assert.equal(told, drawerSystem(), 'the same every time, so the API can keep it to hand');
  });

  it('draws every reel the one way, as Olly liked best in the effort lab\'s blind test', () => {
    assert.deepEqual(DRAW, { effort: 'high', again: 2, most: 6, wait: 20 });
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
      'it is drawn again twice: the last drawing is handed over, and said not to be known');
    assert.deepEqual(said.filter((line) => line.includes('taken for')), ['drawer: tea-bag was taken for "a small house", so it is drawn again', 'drawer: tea-bag was taken for "a kite", so it is drawn again', 'drawer: tea-bag was taken for "a sail"']);
  });

  it('asks whether a thing nobody names from a picture alone is a fair picture of it, told what it is', async () => {
    // asked "what is this?", a looker took a fair ion for a coin, and the ion drawn again, told so, was marked worse than the
    // first (flow round 1216d; Olly's pick)
    const client = fakeClaude({ draws: [drawing({ says: 'an atom with an electric charge', named: false })], looks: ['Yes.'] }), said = [];
    const made = await createDrawer({ client, log: (line) => said.push(line) })('ion');
    assert.deepEqual(made, { picture: { name: 'ion', rows: TEA_BAG, says: 'an atom with an electric charge' }, known: true, seen: 'Yes', fair: true });
    const [look] = client.sent.looks;
    assert.equal(look.messages[0].content[1].text, 'Is this pixel-art drawing a fair picture of an ion (an atom with an electric charge)? Answer yes, or no and what is wrong with it, in ten words at most, and nothing else.');
    assert.ok(said.includes('drawer: ion is a thing nobody names from a picture alone, so it is looked at told what it is'));
    // a thing anybody names keeps the look without its name
    const kettle = fakeClaude({ draws: [drawing({ named: true })], looks: ['a tea bag'] });
    assert.deepEqual(Object.keys(await createDrawer({ client: kettle })('tea-bag')), ['picture', 'known', 'seen']);
    assert.ok(!kettle.sent.looks[0].messages[0].content[1].text.includes('tea'));
  });

  it('draws a picture that was called unfair again, told what was wrong, and never lets a drawing choose its own look', async () => {
    const client = fakeClaude({ draws: [drawing({ named: false }), drawing({ named: true })], looks: ['No: a coin with a plus sign, no atom', 'yes, a charged atom'] }), said = [];
    const made = await createDrawer({ client, log: (line) => said.push(line) })('ion');
    assert.deepEqual([made.known, made.fair, made.seen], [true, true, 'yes, a charged atom']);
    assert.equal(client.sent.draws[1].messages[2].content, 'Somebody told that drawing is an ion said it is not a fair picture of one: "No: a coin with a plus sign, no atom". Draw it again so that it is: the parts anybody who knows what an ion is would expect, clear and simple. Reply with the whole JSON again.');
    assert.match(client.sent.looks[1].messages[0].content[1].text, /^Is this pixel-art drawing a fair picture of an ion/, 'the second drawing said it could be named, and was looked at as the first was');
    assert.ok(said.includes('drawer: ion was not called a fair picture: "No: a coin with a plus sign, no atom", so it is drawn again'));
    // never called fair: the last is handed over, not known
    const never = fakeClaude({ draws: [drawing({ named: false }), drawing(), drawing()], looks: ['no, a coin', 'no, a coin', 'no, a coin'] });
    assert.deepEqual(await createDrawer({ client: never })('ion'), { picture: { name: 'ion', rows: TEA_BAG, says: 'a tea bag' }, known: false, seen: 'no, a coin', fair: true });
  });

  it('knows a thing named in the other spelling, and does not draw it again', async () => {
    const client = fakeClaude({ draws: [drawing({ says: 'an aeroplane wing' }), drawing({ says: 'an aeroplane wing' })], looks: ['Airplane wing with engine', 'a wing'] }), said = [];
    const made = await createDrawer({ client, log: (line) => said.push(line) })('aeroplane-wing');
    assert.deepEqual([made.known, made.seen], [true, 'Airplane wing with engine']);
    assert.equal(client.sent.draws.length, 1, 'a right drawing is drawn once (it was drawn three times, and kept its card, on 16 Dec 2026)');
    assert.ok(!said.some((line) => line.includes('taken for')));
  });

  it('knows a thing by another fair name it goes by, given with its first sound drawing, and nothing vaguer', async () => {
    // a message drawn as a speech bubble, then as an envelope, was drawn three times and went without (16 Dec 2026)
    const also = ['speech bubble', 'chat bubble', 'An envelope', 'blue icon', 'symbol'];
    for (const seen of ['Blue speech bubble icon', 'A sealed envelope (mail icon)', 'Speech bubble with text']) {
      const client = fakeClaude({ draws: [drawing({ says: 'a message to someone', also })], looks: [seen] }), said = [];
      const made = await createDrawer({ client, log: (line) => said.push(line) })('message');
      assert.deepEqual([made.known, made.seen], [true, seen], seen);
      assert.equal(client.sent.draws.length, 1, `${seen}: a fair picture is drawn once`);
      assert.ok(said.includes('drawer: message is known by what it is drawn as, or as "speech bubble", "chat bubble", "envelope"'), 'a word for any drawing is no name for it');
    }
    // a wrong drawing is still drawn again, and a look that names only what any drawing is names nothing
    const wrong = fakeClaude({ draws: [drawing({ says: 'a message', also }), drawing(), drawing()], looks: ['a coffee mug', 'Blue icon', 'a sail'] });
    assert.deepEqual(Object.values(await createDrawer({ client: wrong })('message')).slice(1), [false, 'a sail']);
    assert.equal(wrong.sent.draws.length, 3);
    // the names it goes by are fixed with the first sound drawing: one drawn again, told what it was taken for, cannot add that
    const sly = fakeClaude({ draws: [drawing({ says: 'a message', also: [] }), drawing({ says: 'a coffee mug', also: ['coffee mug'] }), drawing({ also: ['coffee mug'] })], looks: ['a coffee mug', 'a coffee mug', 'a coffee mug'] });
    assert.equal((await createDrawer({ client: sly })('message')).known, false);
    // without the other names, as before, a speech bubble was not a message
    const before = fakeClaude({ draws: [drawing({ says: 'a chat message' }), drawing({ says: 'a chat message' }), drawing({ says: 'a chat message' })], looks: ['Blue speech bubble icon', 'A sealed envelope (mail icon)', 'Speech bubble with text'] });
    assert.equal((await createDrawer({ client: before })('message')).known, false);
    // a thing on the bank's lists goes by other fair names too: a phone with chat bubbles is a text message (16 Dec 2026, on Olly's login)
    const listed = (name) => (name === 'text-message' ? { says: 'a text message: chat bubbles on a phone', words: ['sms', 'chat message'] } : null);
    const phone = fakeClaude({ draws: [drawing({ also: ['phone with chat bubbles', 'chat bubble'] })], looks: ['Phone with chat bubbles'] });
    assert.equal((await createDrawer({ client: phone, listed })('text-message')).known, true);
  });

  it('draws nothing again for a reel that has stopped waiting, and hands over the best so far', async () => {
    // a message was drawn twice more after its reel had given up on it (16 Dec 2026)
    let given = false;
    const client = fakeClaude({ draws: [drawing()], looks: ['a small house'] }), said = [];
    const looked = client.messages.create;
    client.messages.create = async (request) => { given = true; return looked(request); };
    const made = await createDrawer({ client, log: (line) => said.push(line) })('tea-bag', { given: () => given });
    assert.deepEqual([made.known, made.seen, client.sent.draws.length], [false, 'a small house', 1]);
    assert.deepEqual(said.filter((line) => /taken for|not drawn again/.test(line)), ['drawer: tea-bag was taken for "a small house"', 'drawer: tea-bag is not drawn again: its reel has stopped waiting for it']);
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

  it('is told how wide it may draw a thing with less room where it stands than the widest drawing takes', async () => {
    const client = fakeClaude({ draws: [drawing(), drawing(), drawing()], looks: ['a tea bag', 'a tea bag', 'a tea bag'] });
    const draw = createDrawer({ client });
    await draw('tea-bag', { room: 19 });
    await draw('tea-bag', { effort: 'high', about: 'a tea bag steeping in a mug', room: 15 });   // from before there was one way: neither is read
    await draw('tea-bag', { room: DRAWN_MAX.cols });
    assert.deepEqual(client.sent.draws.map((asked) => asked.messages[0].content), [
      'Draw a tea bag. Draw it at most 19 letters across, to fit beside the other things in its scene.',
      'Draw a tea bag. Draw it at most 15 letters across, to fit beside the other things in its scene.',
      'Draw a tea bag.'
    ]);
    assert.equal(draw.made.room, 'Draw it at most {room} letters across, to fit beside the other things in its scene.', 'what it is told is part of what makes a reel, so a reel kept ready is made again when it changes');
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
