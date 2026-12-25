// How deep a reel goes: what is too thin, what is asked of a thin one, and that it goes back to its writer once
// (service/depth.mjs, and writeChecked in service/writer.mjs).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ReelError } from '../src/reel.js';
import { AIM, asksOfChange, DEEPER, padding, repeats, spokenWords, THIN_WORDS, thinness, wantsDepth } from '../service/depth.mjs';
import { weakness } from '../service/older.mjs';
import { EXAMPLE_ANSWER, EXAMPLE_STAGE_REEL, formatGuide } from '../service/mcp.mjs';
import { OWN_CASE, QUESTION } from '../service/prompts.mjs';
import { createWriter, eitherWriter, HandOver, instructions, writeChecked } from '../service/writer.mjs';

const notes = (...said) => ({ kind: 'notes', notes: said });
const reelOf = (...says) => ({ title: 'The Moon', scenes: says.map((say, i) => ({ title: `Part ${i + 1}`, caption: 'So it is.', say, picture: { type: 'big', text: 'MOON' } })) });
/** What was written of the chameleon on 18 Dec 2026: 70 words, the first of the thin ones that began this. */
const THIN = reelOf('How does a chameleon turn green, then brown, in moments? It is clever.',
  'Underneath are pigment cells with yellow and dark colours, ready to show through.',
  'Above them, crystal cells reflect light. Spread wide, they shine blue and green.',
  'Nerves tell tiny muscles to shift those crystals. Closer packing reflects red and brown instead.',
  'So colour helps it hide, signal feelings, or warm up. Crystals, not paint, do the trick.');
const DEEP = reelOf(...EXAMPLE_ANSWER);
const question = notes('How do chameleons change colour?');

describe('a reel too thin for its question', () => {
  it('is one that says too little, and is told exactly what it lacks', () => {
    assert.equal(spokenWords(THIN), 70);
    const lacks = thinness(THIN, question);
    assert.match(lacks[0], /^It is too thin: 70 spoken words in 5 scenes\. It needs 110 to 150 words over 6 to 8 scenes/);
    assert.match(lacks.join('\n'), /does not join them/);
    assert.match(lacks.join('\n'), /no comparison/);
    assert.match(lacks.join('\n'), /filler \("It is clever"\)/);
    const compared = thinness(reelOf('It is like a key in a lock, because it fits, so it turns, and that makes the door open.'), question).join('\n');
    assert.doesNotMatch(compared, /no comparison|does not join|filler/, 'and not of what it has');
  });

  it('is never one that says enough, as the guide\'s own example does', () => {
    assert.deepEqual(thinness(DEEP, question), []);
    const words = spokenWords(DEEP);
    assert.ok(words >= AIM.words[0] && words <= AIM.words[1] && EXAMPLE_ANSWER.length >= AIM.scenes[0] && EXAMPLE_ANSWER.length <= AIM.scenes[1], `${words} words`);
    for (const say of EXAMPLE_ANSWER) assert.ok(formatGuide().includes(say));
    assert.ok(!formatGuide([], [], { pictures: 'cards' }).includes(EXAMPLE_ANSWER[0]), 'the cards are told what they always were');
  });

  it('is only an ordinary question\'s: never where a length was asked for, nor of something to read', () => {
    for (const asked of ['Why is the sky blue?', 'What actually is inflation?', 'Explain black holes']) assert.ok(wantsDepth(notes(asked)), asked);
    assert.ok(wantsDepth({ kind: 'words', about: 'black holes' }));
    assert.ok(wantsDepth({ kind: 'next', notes: ['What about in space?'] }));
    assert.ok(!wantsDepth({ kind: 'next', notes: ['What happens if I cannot pay it?'], careful: true }), 'a question about a careful paper\'s reel is answered from the paper, never padded (18 Dec 2026)');
    for (const asked of ['Why is the sky blue? Under 20 seconds', 'bees, in three scenes', 'a quick reel about bees', 'keep it short: bees', 'bees in half a minute', 'Two-sentence answer: bees']) assert.ok(!wantsDepth(notes(asked)), asked);
    assert.ok(!wantsDepth(notes('https://example.com/bees')));
    assert.ok(!wantsDepth(notes('what does www.example.com say')));
    assert.ok(!wantsDepth(notes(`Dear Sam,\n${'your bill is due. '.repeat(9)}`)), 'writing is as long as what matters in it');
    assert.ok(!wantsDepth({ ...question, language: 'french' }));
    assert.ok(!wantsDepth({ ...question, file: { kind: 'picture' } }));
    for (const source of [{ kind: 'text', text: 'bees' }, { kind: 'reel', how: 'shorter', reel: THIN }, { kind: 'pdf' }, { kind: 'next', notes: [] }]) assert.ok(!wantsDepth(source), source.kind);
  });

  it('is made better where it was saved before, and the log is told none of its words', () => {
    assert.deepEqual(weakness(THIN, question), [`70 words said, fewer than ${THIN_WORDS}`]);
    assert.deepEqual(weakness(DEEP, question), []);
    assert.deepEqual(weakness(THIN, notes('chameleons, in three scenes')), []);
  });
});

describe('a reel that wastes its viewer\'s time', () => {
  // what Claude wrote on 18 Dec 2026, its first scene saying nothing; and Muse Ember's Moon, its answer said twice more
  const PENSION = reelOf('How much is the state pension? Here\'s the figure for this tax year, and why not everyone gets it.', ...EXAMPLE_ANSWER.slice(1));
  const STAMP = reelOf('You want to know what a first class stamp costs. Here\'s the answer, and what it buys you.', ...EXAMPLE_ANSWER.slice(1));
  const LETTER = reelOf('This is a letter from your letting agent about your rent. Here\'s what it says, and what you can do.', ...EXAMPLE_ANSWER.slice(1));
  const MOON = reelOf('The Moon is about 384,400 kilometres away, or 238,855 miles. That sounds vast, but it is our nearest neighbour.',
    'It does not stay put, though. Its path is a stretched oval, so it swings nearer, then farther, each month.',
    'At its closest it is about 356,500 kilometres away. At its farthest it is about 406,700 kilometres.',
    'Astronauts left mirrors there in 1969. Lasers bounce off them, and timing that trip gives the distance.',
    'Light from the Moon takes only about one and a third seconds to reach us.',
    'It is like driving round Earth ten times to get there once. That is about 384,400 kilometres, or 238,855 miles.',
    'So when you look up tonight, remember: 384,400 kilometres separate you from it.');

  it('is one that opens on the question said back, or on word of what it will do', () => {
    assert.match(padding(PENSION, notes('How much is the state pension?'))[0], /^Scene 1 does not say it: "Here's the figure for this tax year, and why not everyone gets it\." says what the reel will do\. Make scene 1 the answer itself/);
    assert.match(padding(STAMP, notes('How much does a first class stamp cost?'))[0], /"You want to know what a first class stamp costs\." says what the reel will do/);
    assert.match(padding(reelOf('Why is the sky blue?', 'Air scatters blue light most.'), notes('Why is the sky blue?'))[0], /"Why is the sky blue\?" asks the question back/);
    assert.match(padding(LETTER, { kind: 'text', text: 'a letter', file: { kind: 'pdf' } })[0], /"Here's what it says, and what you can do\." says what the reel will do\. Make scene 1 what matters most/, 'any reel, not only a question\'s');
    assert.deepEqual(padding(reelOf('Finding it hard to pay? Ring them.'), { kind: 'text', text: 'a letter' }), [], 'a question in a paper\'s opening is no question said back');
  });

  it('is one that says its answer\'s number again after its second scene', () => {
    assert.deepEqual(padding(MOON, notes('How far away is the Moon?')).map((one) => one.split(' (')[0]), ['Scene 6 says the answer again', 'Scene 7 says the answer again']);
    assert.match(padding(MOON, notes('How far away is the Moon?'))[0], /\("384400", "238855"\), already said in scene 1/);
    assert.deepEqual(padding(reelOf('Chicken is safe at 75 Celsius.', 'Check it at 75 Celsius.', 'Heat moves in slowly.'), notes('What temperature should chicken be cooked to?')), [], 'the scene after the answer may build on it');
    const hurt = reelOf('Call 999 now, and press hard on the cut.', 'Use a clean cloth.', 'Do not take the cloth off.', 'If they stop breathing, tell 999.', 'You have 14 days.', 'And another 14 days to post it.');
    assert.deepEqual(padding(hurt, notes('What do I do if somebody is bleeding a lot?')).filter((one) => /says the answer again/.test(one)), [], 'a number to ring is worth saying where it is needed');
    for (const [first, late] of [['Call NHS 111 if you are not sure.', 'Not sure? NHS 111 is open all night.'], ['Leave the house and ring 0800 111 999.', 'Once you are outside, ring 0800 111 999.'],
      ['Text SHOUT to 85258 to talk.', 'Text SHOUT to 85258, day or night.'], ['Ring 01632 960123.', 'Ring 01632 960123 before you go.'], ['Ring 116 123, for free.', 'You can ring 116 123 at any hour.'], ['A 999 call is free.', 'Every minute counts: 999, straight away.']])
      assert.deepEqual(padding(reelOf(first, 'Stay calm.', 'Do not touch it.', late), notes('What do I do?')).filter((one) => /says the answer again/.test(one)), [], late);
    assert.equal(padding(reelOf('It has 101 rooms.', 'One is blue.', 'One is red.', 'So 101 in all.'), notes('How many rooms has it?')).filter((one) => /says the answer again/.test(one)).length, 1, 'which is no number to ring');
    assert.deepEqual(padding(MOON, { kind: 'text', text: 'a page' }), [], 'a paper\'s numbers may be said as often as it needs');
  });

  it('is one about a thing that changes, and shows nothing changing', () => {
    const changes = ['Why do fingers go wrinkly in water?', 'How do chameleons change colour?', 'Why do bananas go brown?', 'How do you stop apples turning brown?', 'How does a tadpole become a frog?', 'What makes a caterpillar turn into a butterfly?', 'Why does iron rust?', 'Why do leaves turn colour?', 'Why does bread go mouldy?'];
    const not = ['Why is the sky blue?', 'How do I become a nurse?', 'Why do we go red when we blush?', 'How do I change a tyre?', 'Why do prices go up?', 'How do I turn off my boiler?', 'What does it take to become a pilot?', 'How do magnets work?'];
    assert.deepEqual([changes.filter((words) => !asksOfChange(words)), not.filter(asksOfChange)], [[], []]);
    const shown = (is, ...moves) => ({ scenes: DEEP.scenes.map((scene, i) => ({ ...scene, picture: { type: 'stage', place: 'home', things: [{ id: 'a', is, spot: 'middle' }], moves: i === 3 ? moves : [{ do: 'pulse', on: 'a' }] } })) });
    const lacks = (reel, words = 'Why do bananas go brown?') => padding(reel, notes(words)).length, change = (more) => ({ do: 'change', who: 'a', ...more });
    assert.match(padding(shown('banana', { do: 'shake', who: 'a' }), notes('Why do bananas go brown?'))[0], /nothing in the pictures is seen to change\. .*give it a change move into what it becomes/);
    assert.equal(lacks(DEEP), 1, 'nor one with no pictures yet');
    assert.equal(lacks(shown('banana', change({ what: 'Banana' }))), 1, 'nor a banana that turns into a banana');
    assert.deepEqual([shown('banana', change({ what: 'brown banana' })), shown('banana', change({ what: 'banana', label: 'Brown banana' })), shown('finger', change({ what: 'wrinkly fingers' })), shown('man', change({ wears: 'superhero' }))].map((reel) => lacks(reel)), [0, 0, 0, 0]);
    assert.equal(lacks(shown('finger', { do: 'shrink', who: 'a' }, change({ what: 'wrinkly finger' }))), 1, 'nor a finger that has shrunk away first');
    assert.equal(lacks(shown('banana', { do: 'shake', who: 'a' }), 'Why do we eat bananas?'), 0, 'and no other question is asked for one');
    assert.match(formatGuide(), /Where the question is about a thing that changes, show it change/);
  });

  it('is never the guide\'s own examples, nor a reel in another language', () => {
    assert.deepEqual(padding(DEEP, notes('Why does metal feel colder than wood?')), []);
    assert.deepEqual(padding(EXAMPLE_STAGE_REEL, { kind: 'text', text: 'my gas bill' }), []);
    assert.deepEqual(padding(PENSION, { ...notes('How much is the state pension?'), language: 'french' }), []);
    assert.doesNotMatch(formatGuide(), /It's like|It is like\.\.\./, 'nor shows one shape of comparison to copy');
    assert.match(QUESTION, /the first scene is the answer, from its first word, never the question said back/);
  });

  it('sounds like somebody talking: the website\'s writer is told to use contractions, in English, and no comparison is a scene of its own', () => {
    const contractions = /- Write as people talk, in contractions wherever a speaker would use one: "it's", "doesn't"/;
    assert.match(instructions(), contractions);
    assert.doesNotMatch(instructions('french'), contractions, 'nor in another language');
    assert.doesNotMatch(instructions(null, null, { pictures: 'cards' }), contractions, 'the cards are told what they always were');
    assert.match(QUESTION, /told inside that step in words of its own, not as a scene of its own that starts "It is like"/);
    assert.ok(EXAMPLE_ANSWER.every((say) => !/^(It's|It is) like/.test(say)));
    assert.ok(EXAMPLE_ANSWER.filter((say) => /\b\w+'(s|t)\b/.test(say)).length >= 3, 'and its example talks so');
  });
});

describe('a reel about somebody\'s own case', () => {
  // people hunt F1, 18 Dec 2026: "is this legal??" of a landlord's letter, and "i am worry i lose my job" of an expired residence
  // card, opened on "You won't be on the street next week" and "Your job is not lost", the first scene being the answer
  it('never promises how it will turn out, even in its first scene: both writers are told so, and Claude in a chat', () => {
    assert.match(OWN_CASE, /^About somebody's own case \(their job, home, health, money or right to stay\), never promise how it will turn out, not even in the first scene/);
    assert.match(OWN_CASE, /what usually happens, what it depends on \(such as which kind of renter they are\) and who can tell them for sure/);
    assert.match(OWN_CASE, /Never tell a rule as true for everybody where it depends on their kind of case\. Say it calmly and kindly/);
    const honest = (told) => told.split('\n').find((line) => line.startsWith('- It is honest:'));
    assert.ok(honest(instructions()).endsWith(` ${OWN_CASE}`), 'the website\'s writers, whichever writes it');
    assert.ok(honest(instructions(null, null, { search: 'on' })).endsWith(OWN_CASE), 'one that looks things up too');
    assert.ok(honest(instructions('french')).endsWith(OWN_CASE), 'and in another language');
    assert.ok(honest(formatGuide()).endsWith(OWN_CASE), 'and Claude, making one in a chat (reel_format)');
    assert.doesNotMatch(instructions(null, null, { pictures: 'cards' }), /own case/, 'the cards are told what they always were');
  });
});

describe('a thin reel, sent back', () => {
  /** A writer that gives each of `replies` in turn (a reel, or an error to throw), noting what it was asked. */
  const writerOf = (model, ...replies) => {
    const asked = [];
    const write = async (source, how) => {
      asked.push(how);
      const reply = replies.shift();
      if (reply instanceof Error) throw reply;
      for (let i = 1; i <= reply.scenes.length; i++) how.onProgress({ title: reply.title, scenes: i, done: reply.scenes.slice(0, i) });
      how.onCost(0.1);
      return reply;
    };
    return Object.assign(write, { asked, made: { model }, thin: thinness });
  };
  const written = async (writer, ...wrong) => {
    const told = { thin: [], again: [], over: [], shown: [] };
    const got = await writeChecked(writer, question, {
      check: async (reel, by) => { const problems = wrong.shift(); if (problems) throw new ReelError(problems); return { reel, by }; },
      onThin: (lacks) => told.thin.push(lacks), onAgain: (problems) => told.again.push(problems), onHandOver: (from) => told.over.push(from),
      onProgress: (so) => told.shown.push(so.done.length)
    });
    return { ...got, ...told };
  };

  it('is asked for once more, deeper, while its page keeps what it showed', async () => {
    const writer = writerOf('ember', THIN, DEEP), { reel, by, thin, shown } = await written(writer);
    assert.deepEqual(reel, DEEP);
    assert.deepEqual([writer.asked.length, writer.asked[1].deeper, writer.asked[1].before, writer.asked[1].problems], [2, true, THIN, thin[0]]);
    assert.deepEqual(shown, [1, 2, 3, 4, 5, 6, 7], 'never fewer scenes than before');
    assert.equal(by.cents, 0.2, 'and both are counted');
  });

  it('goes back no more than once, and stays as it was where the second is no deeper', async () => {
    const still = writerOf('ember', THIN, reelOf('It just does.'));
    assert.deepEqual((await written(still)).reel, THIN);
    assert.equal(still.asked.length, 2);
    const little = reelOf(...THIN.scenes.map(({ say }) => `${say} Really.`));
    const more = writerOf('ember', THIN, little);
    assert.deepEqual((await written(more)).reel, little, 'a little deeper is better than not');
    assert.equal(more.asked.length, 2);
    const deep = writerOf('ember', DEEP);
    assert.deepEqual((await written(deep)).thin, []);
    assert.equal(deep.asked.length, 1);
  });

  it('is never lost, nor handed to Claude, for being thin: whatever goes wrong, it is there', async () => {
    const ember = writerOf('ember', THIN, new HandOver('no first scene in 12 s')), claude = writerOf('claude', DEEP);
    const { reel, by, over } = await written(eitherWriter({ other: ember, claude }));
    assert.deepEqual([reel, by.model, over, claude.asked.length], [THIN, 'ember', [], 0]);
  });

  it('is left as it is where it was looked up, or could not be: its writer would have to guess', async () => {
    for (const [so, times] of [[{ searches: 1, spent: false }, 1], [{ searches: 0, spent: true }, 1], [{ searches: 0, spent: false }, 2]]) {
      let asked = 0;
      const write = Object.assign(async (source, { onSearch }) => { asked += 1; onSearch(so); return asked === 1 ? THIN : DEEP; }, { made: { model: 'claude' }, thin: thinness });
      await written(write);
      assert.equal(asked, times, JSON.stringify(so));
    }
  });

  it('may still be put right once after, or handed over, as any reel may', async () => {
    const mended = writerOf('ember', THIN, DEEP, DEEP), { again, by } = await written(mended, ['scene 2: no']);
    assert.deepEqual([again, by.model, mended.asked.length, mended.asked[2].deeper], [[['scene 2: no']], 'ember', 3, undefined]);
    const claude = writerOf('claude', DEEP), { by: wrote, over } = await written(eitherWriter({ other: writerOf('ember', THIN, DEEP, DEEP), claude }), ['one'], ['two']);
    assert.deepEqual([wrote.model, over.length], ['claude', 1]);
  });

  it('is told of with the question itself, and what it lacks', async () => {
    const asked = [], replies = [THIN, DEEP];
    const client = { beta: { messages: { stream: (params) => {
      asked.push(structuredClone(params));
      const text = JSON.stringify(replies.shift()), stream = { on: () => stream, finalMessage: async () => ({ model: 'm', stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { input_tokens: 1, output_tokens: 1 } }) };
      return stream;
    } } } };
    assert.deepEqual((await written(createWriter({ client }))).reel, DEEP);
    const [first, before, back] = asked[1].messages;
    assert.match(JSON.stringify(first.content), /How do chameleons change colour\?/);
    assert.deepEqual(JSON.parse(before.content), THIN);
    assert.ok(back.content.startsWith(DEEPER) && back.content.includes('70 spoken words in 5 scenes'));
    assert.equal(createWriter({ client, pictures: 'cards' }).thin, undefined, 'the cards are as they were');
  });

  it('wastes no time: sent back once, with what is wrong, even where it was looked up, and kept only where it wastes less', async () => {
    const pension = notes('How much is the state pension?');
    const opens = reelOf('How much is the state pension? Here\'s the figure, and why.', ...EXAMPLE_ANSWER.slice(1)), answered = DEEP;
    const told = [];
    const write = Object.assign(async (source, how) => { told.push(how); how.onSearch({ searches: 1, spent: false }); return told.length === 1 ? opens : answered; }, { made: { model: 'claude' }, thin: thinness, padded: padding });
    const padded = [];
    const { reel } = await writeChecked(write, pension, { check: async (one) => ({ reel: one }), onPadded: (problems) => padded.push(problems) });
    assert.deepEqual([reel, told.length, told[1].before, told[1].deeper, padded.length], [DEEP, 2, opens, undefined, 1]);
    assert.match(told[1].problems[0], /^Scene 1 does not say it/);
    const worse = Object.assign(async () => opens, { made: { model: 'claude' }, thin: thinness, padded: padding });
    assert.deepEqual((await writeChecked(worse, pension, { check: async (one) => ({ reel: one }) })).reel, opens, 'no better mended: as it was');
    const thin = reelOf('How much is the state pension? Here\'s why.', 'It is £241.');
    const both = Object.assign(async (source, how) => { both.asked.push(how); return both.asked.length === 1 ? thin : DEEP; }, { asked: [], made: { model: 'ember' }, thin: thinness, padded: padding });
    await writeChecked(both, pension, { check: async (one) => ({ reel: one }) });
    assert.deepEqual([both.asked.length, both.asked[1].deeper], [2, true], 'one turn, where it is thin too');
    assert.ok(both.asked[1].problems.some((one) => one.startsWith('Scene 1 does not say it')));
    const claude = createWriter({ client: {} });
    assert.deepEqual(claude.padded(opens, pension), padding(opens, pension), 'and a day told wrong, in test/dates.test.js');
    assert.equal(createWriter({ client: {}, pictures: 'cards' }).padded, undefined, 'the cards are as they were');
  });

  it('keeps the name a reel has where its writer gave none: what its first scene is called', async () => {
    const nameless = { ...DEEP, title: undefined };
    const client = { beta: { messages: { stream: () => { const stream = { on: () => stream, finalMessage: async () => ({ model: 'm', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(nameless) }], usage: { input_tokens: 1, output_tokens: 1 } }) }; return stream; } } } };
    assert.equal((await createWriter({ client })(question)).title, 'Part 1');
  });
});

describe('a reel that says a line twice', () => {
  // what was written for "why do we get hiccups" on 18 Dec 2026, and kept for everyone who asked it: its second scene said its first again
  const HIC = 'Hiccups are sudden squeezes underneath your lungs. Each pulls air in, then your throat snaps shut and makes that hic.';

  it('is one in which a scene says word for word what another does, and the problem names both', () => {
    assert.deepEqual(repeats(reelOf(HIC, HIC, 'The squeeze comes from your diaphragm, a muscle like a trampoline under your lungs.')),
      ['scene 2: say is word for word what scene 1 says; every scene must say something new, so write scene 2\'s words afresh']);
    assert.deepEqual(repeats(reelOf(HIC, 'Something else.', `  ${HIC.toUpperCase().replace(/\./g, '!')}`)), [
      'scene 3: say is word for word what scene 1 says; every scene must say something new, so write scene 3\'s words afresh'
    ], 'however it is spaced, lettered or ended');
    assert.equal(repeats(reelOf('One.', 'Two.', 'One.', 'Two.')).length, 2, 'each one that says it again');
  });

  it('is not one whose scenes each say something of their own', () => {
    assert.deepEqual(repeats(DEEP), []);
    assert.deepEqual(repeats(reelOf(HIC, `${HIC} It stops on its own.`)), [], 'saying more than before moves on');
    assert.deepEqual(repeats({ title: 'Quiet', scenes: [{ caption: 'A' }, { caption: 'B' }] }), []);
    assert.deepEqual(repeats({ title: 'Not a reel' }), []);
    assert.deepEqual(repeats(null), []);
  });
});
