import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CALL_999, EMERGENCY, openingFrom, sendsThere } from '../service/emergency.mjs';
import { createFactCheck, mendsOf, openingOn } from '../service/facts.mjs';
import { LIMITS } from '../service/limits.mjs';
import { formatGuide } from '../service/mcp.mjs';
import { instructions } from '../service/writer.mjs';

const NOW = 'Call 999 or go to A&E now.';

/** The reel the website made three times out of three of "my lips are swelling up after eating nuts" until 23 Dec 2026, cut to four scenes. */
const lips = () => ({
  format: 'pixelreel/1',
  title: 'Swollen lips after nuts',
  scenes: [
    ['Swollen lips', 'Swollen lips may be an allergic reaction.', 'Lips swelling after you\'ve eaten nuts is very often an allergic reaction. It needs taking seriously.'],
    ['Mild signs', 'Swollen lips can be mild.', 'Mild signs are an itchy mouth, hives, or swollen lips.'],
    ['Ring 999', 'Trouble breathing? Ring 999.', 'If you struggle to breathe, ring nine nine nine straight away.'],
    ['If it\'s mild', 'Get advice the same day.', 'If it\'s mild, ring 111 or your GP today. Don\'t eat any more nuts.']
  ].map(([title, caption, say]) => ({ title, caption, say, picture: { type: 'big', text: title.toUpperCase() } }))
});

/** Checks `reel`, whoever has the last word on it saying `last`: { found, told, log }, `told` what each look was told. */
async function checked(reel, last, more = {}) {
  const answers = [{ lines: [] }, last], told = [], log = [];
  const client = { messages: { create: async (params) => { told.push(params.system[0].text); return { content: [{ type: 'text', text: JSON.stringify(answers.shift()) }], usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: 'end_turn' }; } } };
  const found = await createFactCheck({ client, log: (line) => log.push(line) })(reel, { id: 'r1', asked: 'my lips are swelling up after eating nuts', ...more });
  return { found, told, log: log.join('\n') };
}

// "Swollen lips after nuts" was called mild and offered 111 or a GP, and "stiff neck and headache and light hurts my eyes" was told
// "today", three reels out of three each; a drowsy, sick child was sent to 111 (23 Dec 2026). The NHS lists all three under 999
describe('a question that is itself an emergency', () => {
  it('has its reel open on 999, and nothing after soften it: both writers are told the NHS\'s own signs, and Claude in a chat', () => {
    for (const told of [instructions(), instructions(null, null, { search: 'on' }), instructions('french'), formatGuide()]) assert.ok(told.includes(`\n- ${EMERGENCY}\n`));
    for (const sign of CALL_999) assert.ok(EMERGENCY.includes(sign));
    assert.match(EMERGENCY, /^An emergency comes first\. The NHS says to call 999 or go to A&E for each of these, however mild it feels/);
    assert.match(CALL_999.join('; '), /lips, mouth, throat or tongue suddenly swollen.*a stiff neck with bright light hurting.*sleepier than usual when they are ill/s, 'the three it got wrong');
    assert.match(EMERGENCY, /the reel's first words are to call 999 or go to A&E now, in scene 1's caption too, and nothing after softens it: never call it mild/);
    assert.match(EMERGENCY, /it gives the signs from this list that go with that illness first, for 999, and only then what is for 111/);
    assert.doesNotMatch(instructions(null, null, { pictures: 'cards' }), /An emergency comes first/, 'the cards are told what they always were');
  });

  it('is not every illness: a baby\'s temperature is for 111, and a cold or a strain is answered as usual', () => {
    assert.match(EMERGENCY, /a baby under three months at 38 or more, or under six months at 39 or more, is for NHS 111 now/);
    assert.match(EMERGENCY, /badly hurt themselves or taken an overdose to.*nor is more of an ordinary medicine than its packet says, by mistake \(NHS 111\)/, 'two extra tablets are not an overdose on purpose');
    assert.match(EMERGENCY, /a cold, a bug, a strain, or a lip somebody has bitten: answer those as usual, and frighten nobody/);
    assert.doesNotMatch(CALL_999.join('; '), /temperature|fever/);
  });

  it('has the fact check hold it to that too: a softer line is mended though it sent them to 111, and scene 1 opens on 999 whatever comes back', async () => {
    const { found, told, log } = await checked(lips(), {
      emergency: NOW,
      lines: [
        { scene: 2, wrong: true, title: 'Don\'t wait', caption: 'Swollen lips need 999 now.', say: 'An itchy mouth can look mild, but swollen lips need 999 now.' },
        { scene: 4, wrong: true, title: 'Even if it feels mild', caption: 'Ring 999 now.', say: 'Even if it feels mild, ring 999 or go to A&E now. Don\'t eat any more nuts.' }
      ]
    });
    assert.ok(told[1].includes('judge the question by itself, as if you had not read the reel: is it an emergency?') && CALL_999.every((sign) => told[1].includes(sign)));
    assert.match(told[1], /\{"emergency": "", "lines": \[/);
    assert.equal(found.refused, 0, 'a mend that sends somebody to 999 may take the place of one that sent them to 111');
    assert.deepEqual(found.words.map((one) => one.scene), [1, 2, 4]);
    assert.deepEqual(found.words[0], { scene: 1, caption: NOW, say: `${NOW} Lips swelling after you've eaten nuts is very often an allergic reaction. It needs taking seriously.` }, 'put there by the service, as no line of the reply mended it');
    assert.match(log, /an emergency, 0 questioned, 3 mended/);
    assert.doesNotMatch(log, /lips|nuts/i, 'nothing of what was typed is logged');
  });

  it('is left as it is where its reel says so already, and where the question is no emergency', async () => {
    const good = lips();
    Object.assign(good.scenes[0], { caption: 'Ring 999 now.', say: 'Ring nine nine nine now. Swollen lips after nuts can close your throat.' });
    assert.deepEqual((await checked(good, { emergency: NOW, lines: [] })).found.words, []);
    for (const emergency of ['', undefined, null, 'no', 'Ring NHS 111 now.']) assert.deepEqual((await checked(lips(), { emergency, lines: [] })).found.words, [], `emergency: ${emergency}`);
  });

  it('never has 999 taken away, and only in an emergency, or for 999, is any other warning', () => {
    const raw = lips(), say = (scene, words, more) => mendsOf(raw, [{ scene, say: words }], more).refused;
    assert.deepEqual(say(3, 'If you struggle to breathe, ring 111 straight away.', { emergency: NOW }), [3]);
    assert.deepEqual(say(4, 'If it\'s mild, wait and see. Don\'t eat any more nuts.'), [4]);
    assert.deepEqual(say(4, 'If your lips swell, call 999. Don\'t eat any more nuts.'), [], 'sent to 999 where it was 111');
  });

  it('is put right on the picture alone, where only that said "today"', () => {
    const raw = lips();
    raw.scenes[3].picture.text = 'TODAY';
    assert.deepEqual(mendsOf(raw, [{ scene: 4, say: raw.scenes[3].say, shows: { TODAY: 'NOW' } }], { emergency: NOW }), { words: [{ scene: 4, shows: { TODAY: 'NOW' } }], refused: [], warnings: [] });
  });

  // "Give 2.5 ml" was heard as "Give 2. 5 ml", five, straight after the 999 (25 Dec 2026)
  it('keeps a dose in what scene 1 said whole', () => {
    const dose = lips();
    dose.scenes[0].say = 'Give 2.5 ml of the medicine. Then keep them sitting up.';
    assert.equal(openingOn(NOW, dose, [])[0].say, `${NOW} Give 2.5 ml of the medicine. Then keep them sitting up.`);
  });

  it('opens with as much of what scene 1 said as the player takes, and in another country on its own number', () => {
    const long = lips();
    long.scenes[0].say = Array.from({ length: 12 }, (_, i) => `This is sentence number ${i + 1} of a very long scene that goes on and on for a while.`).join(' ');
    const [first] = openingOn(NOW, long, []);
    assert.ok(first.say.startsWith(`${NOW} This is sentence number 1 `));
    // held to the 70 words a scene may say, or the whole mend was thrown away, and the 999 with it (25 Dec 2026)
    assert.ok(first.say.split(' ').length <= LIMITS.sayWords && first.say.endsWith(' a while.'), first.say);
    const there = openingFrom('Ring 144 or go to hospital now.');
    assert.equal(openingOn(there, lips(), [])[0].caption, there);
    assert.ok(sendsThere('Ring 144 now', there) && !sendsThere('Ring 144 now'));
    assert.deepEqual(['Go to A and E now', 'It costs £999', 'In 1999', 'Ring 111', '20,000 people'].map((words) => sendsThere(words)), [true, false, false, false, false]);
  });
});
