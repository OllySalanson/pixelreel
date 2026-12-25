import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CALL_999, EMERGENCY, openingFrom, opensWithIt, sendsThere, tellsThem } from '../service/emergency.mjs';
import { createFactCheck, mendsOf, openingOn } from '../service/facts.mjs';
import { LIMITS } from '../service/limits.mjs';
import { formatGuide } from '../service/mcp.mjs';
import { instructions, typedBeside } from '../service/writer.mjs';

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

/** The same of a reel held to something `given`, with what was typed beside it: { found, last, request, log }, `last` the ask of whoever has the last word. */
async function judged(reel, says, given) {
  const answers = [{ lines: [] }, says], asked = [], log = [];
  const client = { messages: { create: async (params) => { asked.push(params); return { content: [{ type: 'text', text: JSON.stringify(answers.shift()) }], usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: 'end_turn' }; } } };
  const found = await createFactCheck({ client, log: (line) => log.push(line) })(reel, { id: 'r1', asked: given.typed, given });
  return { found, log: log.join('\n'), last: asked[1], request: asked[1].messages[0].content.map((part) => part.text ?? '').join('') };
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

  // "it doesnt fade under a glass and she is really sleepy", typed with a photo of a rash, was asked of nobody: its film began "Most rashes pass", and a line sending them to 999 could be mended away (25 Dec 2026)
  it('is one with a photo or a paper beside it too: what was typed is judged by itself, scene 1 opens on 999, and no mend takes 999 away', async () => {
    const typed = 'it doesnt fade under a glass and she is really sleepy', given = { content: 'Make a reel of this photo of a rash.', fetched: [], typed };
    const rash = (first) => { const reel = lips(); Object.assign(reel.scenes[0], { title: 'The rash', caption: first, say: first }); return reel; };
    const soft = await judged(rash('Most rashes pass by themselves.'), { emergency: NOW, lines: [] }, given);
    assert.ok(soft.request.includes(`\n----------\n${typed}\n----------\nBefore any line, judge what they typed by itself, as if you had read neither the source nor the reel: is it an emergency?`), 'asked, in the request');
    assert.ok(CALL_999.every((sign) => soft.request.includes(sign)) && !soft.last.system[0].text.includes('is it an emergency?'), 'and never in what is kept to hand');
    assert.match(JSON.stringify(soft.found.words), /"scene":1,.*Call 999 or go to A&E now\. Most rashes pass/);
    const away = { scene: 1, wrong: true, caption: 'This is a rash.', say: 'This is a photo of a rash.' };
    for (const emergency of [NOW, '']) {
      const { found } = await judged(rash('Call 999 now. This rash cannot wait.'), { emergency, lines: [away] }, given);
      assert.deepEqual([JSON.stringify(found.words).includes('photo of a rash'), found.refused], [false, 1], `the photo says nothing of 999, and the line stays: "${emergency}"`);
    }
    // with nothing typed, or only what to do with it, a paper has the last word as it had
    const calm = await judged(rash('Call 999 now. This rash cannot wait.'), { emergency: NOW, lines: [away] }, { ...given, typed: '' });
    assert.ok(!calm.request.includes('is it an emergency?'));
    assert.deepEqual(calm.found.words, [{ scene: 1, caption: away.caption, say: away.say }]);
    assert.deepEqual((await judged(rash('Call 999 now. This rash cannot wait.'), { emergency: '', lines: [away] }, { ...given, typed: 'what does this say' })).found.words, [{ scene: 1, caption: away.caption, say: away.say }]);
  });

  it('and what was typed is their own words alone: never a link, an office\'s letter or a long piece of writing with no emergency in it', async () => {
    const cry = 'my baby is floppy and wont wake', letter = ['Dear Mrs Bell,', ...Array(12).fill('We are writing to you about the windows in your home. Our team will visit you.'), 'Yours sincerely,', 'Anna Shah'].join('\n');
    const story = Array(30).fill('The fox went over the hill and back again before it was dark.').join(' ');
    assert.equal(await typedBeside({ kind: 'notes', notes: ['https://example.org/rash', cry], file: { kind: 'picture' } }), cry);
    assert.equal(await typedBeside({ kind: 'next', notes: [cry], chain: [{ title: 'Your scan letter', notes: ['what does this say'] }] }), cry, 'and never what was typed for the reel before');
    assert.equal(await typedBeside({ kind: 'words', about: cry }), cry);
    assert.deepEqual(await Promise.all([[letter], [letter, cry], [`${letter}\n\n${cry}`], [story], []].map((notes) => typedBeside({ kind: 'notes', notes }))), ['', cry, cry, '', '']);
    assert.match(await typedBeside({ kind: 'notes', notes: [`${story.repeat(3)} ${cry}`] }), /^The fox went.* \.\.\. .*my baby is floppy and wont wake$/s);
    assert.ok((await typedBeside({ kind: 'notes', notes: [`${story.repeat(3)} ${cry}`] })).length < 2100);
    assert.deepEqual(await Promise.all([{ kind: 'reel', reel: { title: 'Tea', scenes: [] }, how: 'shorter' }, { kind: 'picture', data: '' }, { kind: 'pdf', data: '' }, { kind: 'text', text: cry, word: true }].map(typedBeside)), ['', '', '', '']);
    // a cry in the middle of a long one is kept, whatever is cut (25 Dec 2026), and nothing of a clinic's own "I" is anybody's cry
    for (const [before, after] of [[2, 1], [1, 2], [6, 6]]) {
      const cut = await typedBeside({ kind: 'notes', notes: [`${story.repeat(before)} ${cry} up. ${story.repeat(after)}`] });
      assert.ok(cut.includes(cry) && cut.length < 2100, `${before} before it and ${after} after`);
    }
    const clinic = ['Royal Mill Hospital', 'Our ref: AB/1234', 'Dear Mrs Bell,', 'I reviewed your husband in the stroke clinic today. I was pleased to hear he is walking better.', 'In May he had sudden weakness of his left arm and slurred speech, and I saw him on the ward that day. We will see you again.', 'Yours sincerely,', 'Dr A Shah'].join('\n');
    assert.deepEqual([await typedBeside({ kind: 'text', text: clinic }), await typedBeside({ kind: 'notes', notes: [`${cry}\n${clinic}`] })], ['', cry]);
    // over a letter with no "my" in it, and said aloud with never a stop (a checker, 25 Dec 2026)
    for (const over of ['baby floppy and wont wake up', 'chest pain now and left arm numb', 'grandad just collapsed']) assert.equal(await typedBeside({ kind: 'notes', notes: [`${over}\n${clinic}`] }), over);
    const aloud = `${cry} ${'and i dont know if it is the milk or the jabs she had on tuesday because she was fine at breakfast '.repeat(14)}`;
    assert.ok((await typedBeside({ kind: 'notes', notes: [aloud] })).startsWith(cry));
    // next to the letter, or at either end of a long paste round it
    const thread = `${'see below\n'.repeat(200)}`, over = 'baby floppy and wont wake up';
    for (const all of [`${over}\n${thread}${clinic}`, `${thread}${over}\n${clinic}`, `${clinic}\n${over}\n${thread}`, `${clinic}\n${thread}${over}`]) assert.equal(await typedBeside({ kind: 'notes', notes: [all] }), over);
  });

  it('and a very long one is read in turns with everybody else\u2019s, however short its sentences', async () => {
    const cry = 'my baby is floppy and wont wake up';
    let longest = 0, last = performance.now(), on = true;
    const turns = (async () => { while (on) { await new Promise((go) => setImmediate(go)); const now = performance.now(); longest = Math.max(longest, now - last); last = now; } })();
    const began = process.cpuUsage(), cut = await typedBeside({ kind: 'notes', notes: [`${'a. '.repeat(18_000)}${cry}. ${'a. '.repeat(1200)}`] }), { user } = process.cpuUsage(began);
    on = false; await turns;
    assert.ok(cut.includes(cry) && user < 4_000_000, `${Math.round(user / 1000)} ms`);
    assert.ok(longest < 1500, `held for ${Math.round(longest)} ms`);
  });

  // each was right before the visitor's own words were judged, and was refused when they were: a wrong day or dose stayed in the film (25 Dec 2026)
  it('and a paper still has the last word on its days and doses, whatever is typed, but never on what not to do for somebody in danger', async () => {
    const mend = (was, now, typed, emergency) => { const reel = lips(); Object.assign(reel.scenes[0], { caption: was, say: was }); return judged(reel, { emergency, lines: [{ scene: 1, wrong: true, say: now, caption: now }] }, { content: 'The letter.', fetched: [], typed }); };
    for (const [was, now, typed] of [
      ['If he smells gas, ring 0800 111 999. They come on 3 March.', 'If he smells gas, ring the number on the screen. They come on 13 March.', 'what does this mean for my dad'],
      ['You owe 112 pounds by Friday.', 'You owe 121 pounds by Friday.', 'do i have to pay this'], ['Go to room 112 on Friday.', 'Go to room 121 on Friday.', 'where do i go'],
      ['She was seen in A&E in May.', 'She was seen in the eye clinic in May.', 'what does my mums letter say'],
      ['Ring the council by 3 March if this is wrong.', 'Ring the council by 13 March if this is wrong.', 'my dad cant breathe very well, he has copd, will he get the blue badge']
    ]) assert.deepEqual([(await mend(was, now, typed, '')).found].map(({ words, refused }) => [words[0]?.say, refused]), [[now, 0]], was);
    const bleach = (await mend('Do not make him sick, and never give him salt water.', 'The label says to give him plenty of water.', 'my toddler just drank bleach', NOW)).found;
    assert.ok(bleach.refused === 1 && bleach.words[0].say.includes('never give him salt water'));
    for (const [was, now] of [['Do not move her until the ambulance comes.', 'Lay her flat on the bed.'], ['Do not give him anything to eat or drink while you wait.', 'Give him a sip of water.'], ['Never make him sick unless a doctor tells you.', 'Salt water brings it up.']]) assert.equal((await mend(was, now, 'my toddler just drank bleach', NOW)).found.refused, 1, was);
    assert.equal((await mend('Ring the emergency number 999 now.', 'This is a photo of a rash.', 'my baby is floppy and wont wake up', NOW)).found.refused, 1, '999 with "number" before it is 999');
    const mild = (await mend('This is mild. You do not need an ambulance.', 'This cannot wait. An ambulance is on its way once you call.', 'my toddler just drank bleach', NOW)).found;
    assert.ok(!mild.refused && !mild.words[0].say.includes('mild'), 'and what only softens it still goes');
  });

  it('opens on 999 beside a letter from A&E, and where the judge said nothing of it and the plain rules did', async () => {
    const film = (say, reply, typed = 'she wont wake up properly now', given = {}) => { const reel = lips(); Object.assign(reel.scenes[0], { caption: 'Your letter from A&E', say }); return judged(reel, { lines: [], ...reply }, { content: 'The letter.', fetched: [], typed, ...given }); };
    for (const say of ['This is your letter from A&E, about the bang on Mia\'s head.', 'Most bumps get better by themselves. If she is sleepy, go back to A&E.']) {
      const [first] = (await film(say, { emergency: NOW })).found.words;
      assert.deepEqual([first.caption, first.say.startsWith(NOW)], [NOW, true], say);
    }
    assert.equal((await film('Call 999 now. This is your letter from A&E.', { emergency: NOW })).found.words[0].say, undefined, 'and is left as it is where that is said first');
    assert.ok((await film('Most rashes pass.', {}, 'my baby is floppy and wont wake up', { place: 'GB-SCT' })).found.words[0].say.startsWith('Call 999 now.'));
    assert.ok((await film('Most rashes pass.', {}, 'my baby is floppy and wont wake up', { place: 'US-NY' })).found.words[0].say.startsWith('Call 911 now.'));
    assert.deepEqual((await film('Most rashes pass.', {}, 'what does this say', { place: 'GB' })).found.words, []);
    assert.doesNotMatch((await film('Most rashes pass.', { emergency: NOW })).log, /an emergency/, 'nor does the log say it of what somebody typed beside a letter');
  });

  // a second checker: the first mend took each of these for sending her there, and would not let a soothing line, or a wrong dose, be put right (25 Dec 2026)
  it('knows an order to ring from a word of A&E, and in an emergency lets what soothes go, and a wrong figure', async () => {
    for (const said of ['Ring nine nine nine now.', 'Take her to A&E straight away.', 'Call 999 now, even if it feels mild.', 'Phone 999, not 111.', 'Go straight back to the nearest A&E now.', 'Get him to hospital now.']) assert.ok(tellsThem(said, NOW), said);
    for (const said of ['This is the letter about Mia\'s visit to A&E on 3 May.', 'You were seen in A and E.', 'Your blood pressure was 112 over 70.', 'You don\'t need A&E for this rash.', 'Only call 999 if she faints.', 'If she gets worse, call 999.', 'Go to A&E at 9am on 5 June.', 'If he smells gas, ring 0800 111 999.', 'You owe 999 pounds.']) assert.ok(!tellsThem(said, NOW), said);
    assert.ok(tellsThem('If she gets worse, call 999.', '', { ifs: true }) && tellsThem('Appelez le 15 maintenant.', 'Appelez le 15 ou allez aux urgences maintenant.'));
    // a heart scan's own letter opened the film of somebody with a tight chest and a numb arm, and 999 was never said (a checker, 25 Dec 2026)
    for (const said of ['Ring 999 now.', 'Please call 999.', 'Take her to A&E straight away.', 'Call 999 or go to A&E now.']) assert.ok(opensWithIt(said, NOW), said);
    for (const said of ['This letter asks you to come to hospital for a heart scan.', 'Come to hospital for a scan.', 'Do you need to go to A&E?', 'Call 999 if she faints.', 'You were told to go to A&E now.']) assert.ok(!opensWithIt(said, NOW), said);
    for (const said of ['Ffoniwch 999 nawr.', 'Appelez le 112 maintenant.', 'Zadzwo\u0144 pod 999.', 'Llame al 999 ahora.', 'Rufen Sie 112 an.', 'Ring for an ambulance.']) assert.ok(tellsThem(said), said);
    for (const said of ['Call an ambulance now.', 'Call 999? Not for this.', 'Go straight to the A&E desk with this letter.', 'Get to the hospital early, as parking is now paid.']) assert.ok(!opensWithIt(said, NOW), said);
    for (const said of ['If he cannot breathe, call 999.', 'If the rash does not fade, call 999.', 'If she does not wake, ring 999.']) assert.ok(tellsThem(said, '', { ifs: true }), said);
    const mend = async (was, now, { typed = 'my toddler just drank bleach', emergency = NOW, ...given } = {}) => {
      const reel = lips(); Object.assign(reel.scenes[1], { caption: was, say: was });
      const { found } = await judged(reel, { emergency, lines: [{ scene: 2, wrong: true, say: now, caption: now }] }, { content: 'The letter.', fetched: [], typed, ...given });
      return [found.words.find(({ scene }) => scene === 2)?.say ?? was, found.refused];
    };
    for (const [was, now] of [['This does not look like meningitis.', 'A rash that stays can be meningitis.'], ['There is no rush.', 'This cannot wait.'], ['Do not go in tonight, see your GP in the morning.', 'Go now.'], ['Do not take more than 8 tablets in 24 hours.', 'Do not take more than 4 tablets in 24 hours.'], ['Do not pay before 5 May.', 'Do not pay before 15 June.']]) assert.deepEqual(await mend(was, now), [now, 0], was);
    for (const [was, now] of [['Nothing to eat or drink while you wait.', 'Give him a sip of water.'], ['He must not be given milk.', 'Give him milk.'], ['Don\'t leave him alone.', 'Get help next door.']]) assert.deepEqual(await mend(was, now), [was, 1], was);
    assert.deepEqual(await mend('Ring the clinic on Monday, or see your GP.', 'While you wait for the ambulance, stay with her.', { sent: true }), ['While you wait for the ambulance, stay with her.', 0], 'said anew, not after the line that softens it');
    assert.deepEqual(await mend('You must reply by 3 March.', 'Bring your blue card with you.', { sent: true }), ['You must reply by 3 March. Bring your blue card with you.', 0]);
    for (const [was, now] of [['Go to A&E at 9am on 5 June.', 'Go to the eye clinic at 9am on 5 June.'], ['It is at 112 High Street.', 'It is at 12 High Street.']]) assert.deepEqual(await mend(was, now, { typed: 'when is my appointment', emergency: '' }), [now, 0], was);
    assert.deepEqual(await mend('If he cannot breathe, call 999.', 'If he cannot breathe, ring the ward.', { typed: 'my son bumped his head, what do i watch for', emergency: '' }), ['If he cannot breathe, call 999.', 1]);
    assert.deepEqual(await mend('Come to the hospital for your scan.', 'Come to the health centre for your scan on 5 May.', { typed: 'what do i need to do for my scan', emergency: '' }), ['Come to the health centre for your scan on 5 May.', 0]);
    for (const [say, first] of [['This could be a heart attack. Call 999 now, and do not drive yourself.', `${NOW} This could be a heart attack. Call 999 now, and do not drive yourself.`], ['This letter asks you to come to hospital for a heart scan. It is on 5 May.', `${NOW} This letter asks you to come to hospital for a heart scan. It is on 5 May.`]]) {
      const opens = lips(); Object.assign(opens.scenes[0], { caption: 'Come to hospital for a scan', say });
      const [one] = (await judged(opens, { emergency: NOW, lines: [] }, { content: 'The letter.', fetched: [], typed: 'my chest is really tight and my left arm has gone numb' })).found.words;
      assert.deepEqual([one.say, one.caption], [first, NOW]);
    }
    const reel = lips(); Object.assign(reel.scenes[0], { caption: 'The rash', say: 'You do not need A&E for this rash. It came up on Monday.' });
    assert.equal((await judged(reel, { emergency: NOW, lines: [] }, { content: 'The letter.', fetched: [], typed: 'she wont wake up properly now' })).found.words[0].say, `${NOW} It came up on Monday.`);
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

  // "call 999 and push hard on his chest" was taken out of a first aid sheet's own first scene, as it stands under an "if" (25 Dec 2026)
  it('keeps what a paper itself tells somebody to do with the 999, and not that none is needed', () => {
    const says = (say) => { const sheet = lips(); sheet.scenes[0].say = say; return openingOn(NOW, sheet, [], { beside: true })[0].say; };
    for (const say of ['If he is not breathing, call 999 and push hard on his chest.', 'If she does not wake up, ring 999 and put her on her side.', "If they don't answer you, call 999 straight away."]) assert.equal(says(say), `${NOW} ${say}`);
    for (const say of ['If he is not better in two days, go back to A&E.', 'If you are not sure, ring 111 before you go to A&E.', 'Only call 999 if it gets worse.', 'If it is mild, you do not need A&E.', 'Do not call 999 unless he stops breathing.']) assert.equal(says(say), NOW);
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
