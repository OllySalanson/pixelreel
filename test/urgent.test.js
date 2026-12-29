import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { DANGERS } from '../site/js/danger-words.js';
import { ANYWHERE, isPlace } from '../site/js/place.js';
import { emergencyIn, troubleIn } from '../site/js/trouble.js';
import { grownOf, noteUrgent, plainly, numberLink, sayUrgent, urgentIn, urgentOf, urgentWords } from '../site/js/urgent.js';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';

// All made up for this: nobody typed any of it. `held` was never looked at while the rules were made, so it is the fair measure
const { known, held } = JSON.parse(readFileSync(new URL('./fixtures/urgent.json', import.meta.url), 'utf8'));
const told = (words) => ['sign', 'harm'].includes(urgentIn(words));
const said = ({ first, then }) => [...first, ...then].map((part) => part.says ?? part).join('').replace(/\u2019/g, "'");

// A full day told somebody whose lips were swelling after eating nuts only "That is all the new reels for today" (23 Dec 2026)
describe('an emergency, told by plain rules before any reel', () => {
  it('knows the ones that began it, however they are typed', () => {
    for (const words of ['my lips are swelling up after eating nuts', 'MY LIPS ARE SWELLING UP!!', 'stiff neck and headache and light hurts my eyes', 'My newborn is floppy and won\u2019t take her bottle', 'my chest feels tight. my left arm hurts']) assert.equal(urgentIn(words), 'sign', words);
    for (const words of ['i dont want to be here anymore', 'I want to kill myself', 'took a whole packet of paracetamol']) assert.equal(urgentIn(words), 'harm', words);
  });

  it('leaves alone how things work, school, films, pets, figures of speech and what is long over', () => {
    for (const words of ['how does a heart attack happen', 'who invented the ambulance', 'my son is doing a project on strokes', 'what is a stroke', 'my dog ate chocolate', 'this meeting is killing me', 'my sons blue bike has a flat tyre', 'words are jumbled when i read, am i dyslexic', 'cough and a cold, no chest pain', 'my grandad had a stroke how do i help him talk again']) assert.equal(told(words), false, words);
    assert.deepEqual([...TRY_ONE, ...TRY_MORE].filter((words) => urgentIn(words)), [], 'nor any of the things to try');
  });

  it('is not put off by a word that only looks like one of those', () => {
    for (const words of ['my son hit his head in a game of rugby and is really sleepy', 'just wondering if i should worry, half my face has gone numb', 'ate chicken and now my lips are swelling', 'walking the dog and my chest went really tight', 'my daughter has taken an overdose because of her exams', 'my dad had a heart attack last year and now he has chest pain again']) assert.ok(told(words), words);
  });

  // each had nothing beside it (25 Dec 2026): also-danger.js, which is asked where the rules hear nothing
  it('hears a small child, and somebody\'s own mum or dad by the name they call them, and no mummy in its wrappings', () => {
    for (const words of ['mummy has collapsed', 'mummys collapsed in the kitchin', 'mummy is choking on a grape', 'daddy is unconscious', 'why wont daddy wake up', 'why wont mum wake up', 'mummy wont wake up', 'daddy is having a fit on the floor', 'nanny has collapsed', 'why isnt grandad waking up', 'my mam has collapsed', 'i am seven and my mummy is asleep on the floor and wont get up']) assert.equal(emergencyIn(words), 'sign', words);
    for (const words of ['why did egyptians wrap a mummy', 'how do you make a mummy ks2', 'what happened when the mummy woke up in the film', 'the mummy is unconscious in scooby doo what happens next', 'why is mummy tired all the time', 'how do i wake daddy up with a nice breakfast',
      'why does daddy snore so loud', 'my mummy is having a baby', 'why is daddy pig always falling over', 'daddy pig has collapsed', 'why is nan bread soft', 'why wont mum let me have a phone']) assert.equal(emergencyIn(words), null, words);
  });

  // "my nan had a stroke 3 years ago and is having one now" had nobody to ring, as the old one quietened the line (25 Dec 2026)
  it('hears one that is happening now, though they had one before', () => {
    for (const words of ['my nan had a stroke 3 years ago and is having one now', 'my dad had a heart attack at work and hes having one now what do i do', 'my nan had a stroke last year and is having one now what if she dies', 'my dad had a stroke last year how do i know if hes having another one now his face has dropped', 'my nan had a storke last year now shes having one', 'my mum had a stroke last year and shes having 1 now pls help', 'my dad had a hart attack last year and his chest hurts now', 'my missus had a fit last year and its happening to her again now', 'my nan had a stroke 3 years ago. she is having one now.', 'my dad had a heart attack in 2019 and is having one now what do i do', 'i had a heart attack last year im having one now', 'had a heart attack in 2019 and my chest hurts now', 'my son had a fit last year and is fitting now', 'she had an asthma attack last week and is having one now', 'my mum had a stroke last year and its happening again', 'my mum had a stroke 2 years ago now her face is drooping', 'my nan had a stroke 3 years ago and just now her arm went numb', 'my dad had two strokes and is having one now', 'grandad had a stroke years ago hes having one now help']) assert.equal(emergencyIn(words), 'sign', words);
    for (const words of ['my nan had a stroke 3 years ago can she get pip now', 'my mum had a stroke last year they stopped her benefits and its happening again', 'my daughter had a hissy fit yesterday and is having another one', 'my nan had a stroke last year she has a scan every 6 months and is having one today', 'my dad had a heart attack last year what are the signs its happening again', 'in corrie she had a stroke last year and is having one now', 'my nan had a stroke 3 years ago and is having physio now', 'my nan had a stroke 3 years ago and is having a scan now', 'my friend had a baby last year and is having one now', 'my dad had an operation last year and is having one now', 'my mate had a stroke of luck last year and is having one now', 'my dog had a seizure last week and is having one now', 'i nearly had a heart attack last year at the price of my gas bill and its happening again now', 'my nan had a blue badge 3 years ago and is having one again', 'my mum had a stroke 2 years ago and her face is still drooping', 'my dad had a stroke last year now his arm is weak', 'i had an allergic reaction last year and im having my jab now', 'in eastenders phil had a heart attack last year and is having one now']) assert.ok([null, 'unsure'].includes(emergencyIn(words)), words);
  });

  it('reads what is happening beside what is long over, a game, a film or a pet, and nothing where that is all there is', () => {
    for (const words of ['my dad has chest pain he had a heart attack 2 years ago', 'my nan is slurring her words she had a stroke last year', 'my mum cant breathe she used to have asthma', 'my husbands collapsed he had a heart attack in 2020', 'i have chest pain i had a stent put in last year', 'my husband had a stroke 3 years ago and hes having another one',
      'my son was playing minecraft and hit his head and he wont wake up', 'my brother is having a fit he was on roblox', 'the dog is barking and my dad has collapsed', 'my mum wont wake up and the cat is sat on her', 'my friend has collapsed in our gcse exam', 'my son is choking on a sweet we were watching the film', 'this isnt for homework my mum is not breathing', 'i used to have epilepsy as a child and i think im having a seizure', 'my son was born in 2015 and he is choking']) assert.equal(emergencyIn(words), 'sign', words);
    for (const words of ['my dad had a heart attack 2 years ago can he fly', 'my nan had a stroke last year what can she eat', 'my mum had fits when she was little will i', 'i had chest pain 3 years ago and it was nothing', 'my nan died of a heart attack last year', 'my dog has collapsed', 'my dog collapsed at the vets', 'my dog is barking and cant breathe', 'my cat is choking on a fur ball', 'my dads dog cant breathe',
      'in minecraft my house is on fire', 'my character collapsed in roblox', 'gcse question a man has chest pain what do you do', 'in my gcse exam a man has chest pain', 'in my story the girl has collapsed', 'we were watching the film and he had a heart attack', 'my uncle had a stroke 4 years ago and his arm is still weak', 'my nan had a stroke in 2021 and her speech is slurred is that normal',
      'my dad had a heart attack 5 years ago and gets chest pain when he plays golf', 'my sister had a fit last year and shes having another baby', 'my dog had a seizure 2 weeks ago and hes having another one', 'he collapsed at the vets and they want 3000 pounds', 'my dog keeps whining and he cant breathe', 'my dad had a stroke 3 years ago and just cant use his left hand can he get pip', 'my son was born in 2015 and he is just starting school', 'my brother died of an overdose 2 years ago and i still cant breathe when i think about it']) assert.equal(emergencyIn(words), null, words);
    assert.equal(emergencyIn('my dad died of cancer last year and i have taken all my tablets'), 'harm');
  });

  it('hears the few words a child has for it, and a word spelt as it sounds', () => {
    for (const words of ['dad on floor', 'he is on the floor', 'just found my dad on the floor', 'found nan on the floor', 'my stepdad is on the floor', 'mum is dead on the floor', 'my dad is asleep on the bathroom floor and wont wake up', 'he had a heart attack in 2019 and hes having another one', 'mum on floor wont talk', 'my nan is on the floor help', 'my dad fell down stairs not moving', 'i carnt breeve', 'my brother carnt breave', 'baby swallowed a button battry', 'toddler choking', 'coughing up blood', 'my dads face has just dropped', 'i think my mum is dead', 'i think hes dead what do i do', 'i think hes dead he wont move']) assert.equal(emergencyIn(words), 'sign', words);
    for (const words of ['i collapsed today', 'nan fell down stairs', 'she fell down the stairs', 'dad fell on the floor']) assert.equal(emergencyIn(words), 'unsure', words);   // a fall by itself may be only a bump
    for (const words of ['i think my mum is dead she died last year', 'i think my dad is dead i never knew him', 'i think my hamster is dead', 'i think my phone is dead', 'my dog had a seizure 2 weeks ago and hes having another one', 'i think hes dead the actor from friends', 'my dad is on the floor playing with the baby', 'my toddler is on the floor and wont get up', 'my toddler is asleep on the floor', 'my husband is sleeping on the bedroom floor and wont talk', 'my dad is on the dance floor and wont move', 'our neighbour is on the top floor and wont answer', 'my wife is on the shop floor and cant talk', 'my dad is on the floor and wont get up he is laughing', 'my gran fell down the stairs in 2019 can she claim',
      'toddler choking first aid', 'baby choking hazard list']) assert.equal(emergencyIn(words), null, words);
  });

  it('misses few of the emergencies it was made with, and no more than three in ten of those it never saw', () => {
    const missed = known.emergency.filter((words) => !told(words)), unseen = held.emergency.filter((words) => !told(words)), quiet = held.emergency.filter((words) => !urgentIn(words));
    assert.ok(missed.length <= known.emergency.length * 0.03, `${missed.length} of ${known.emergency.length}: ${missed.join(' | ')}`);
    assert.ok(unseen.length <= held.emergency.length * 0.3, `${unseen.length} of ${held.emergency.length}`);
    assert.ok(quiet.length <= held.emergency.length * 0.1, `${quiet.length} of ${held.emergency.length}, with the gentler line`);
  });

  it('tells hardly anybody 999 who has no need of it', () => {
    const wrong = known.ordinary.filter(told), unseen = held.ordinary.filter(told);
    assert.ok(wrong.length <= known.ordinary.length * 0.01, `${wrong.length} of ${known.ordinary.length}: ${wrong.join(' | ')}`);
    assert.ok(unseen.length <= held.ordinary.length * 0.03, `${unseen.length} of ${held.ordinary.length}`);
  });

  it('takes no time over the longest and oddest words, and leaves a pasted letter alone', () => {
    urgentIn('warm');
    for (const one of [' ', 'chest ', 'my lips ', 'hit my head ', 'i ', 'a. ', 'cant ', 'spots dont ']) {
      const from = performance.now();
      urgentIn(one.repeat(1200).slice(0, 1200));
      assert.ok(performance.now() - from < 500, `${JSON.stringify(one)}: ${Math.round(performance.now() - from)} ms`);
    }
    assert.equal(urgentIn(`my chest hurts ${'and so on '.repeat(200)}`), null);
    for (const nothing of [null, undefined, '', '???', 7]) assert.equal(urgentIn(nothing), null);
  });
});

describe('what is said of an emergency', () => {
  it('gives the number of where the visitor is, and never a wrong one', () => {
    assert.equal(said(urgentWords('sign', 'GB-ENG')), "Call 999 or go to A&E now.This could be an emergency. Please don't wait for a reel.");
    assert.match(said(urgentWords('sign', 'US')), /^Call 911 or go to the emergency room now\./);
    assert.match(said(urgentWords('sign', 'FR')), /^Call 112 or go to the nearest hospital now\./);
    assert.match(said(urgentWords('sign', 'AU')), /^Call 000 /);
    for (const place of [ANYWHERE, 'BR', 'JP']) assert.match(said(urgentWords('sign', place)), /^Call your emergency number now, or go to the nearest hospital\./, place);
    for (const place of ['GB-ENG', 'US', 'FR', 'AU', 'NZ', 'IE', 'CA']) assert.ok(isPlace(place), place);
  });

  it('gives somebody who may hurt themselves somebody to talk to as well, and asks when it is not sure', () => {
    assert.equal(said(urgentWords('harm', 'GB-SCT')), 'Call 999 or go to A&E now.To talk to somebody, day or night, call Samaritans free on 116 123');
    assert.match(said(urgentWords('harm', 'JP')), /You do not have to be alone with this\.$/);
    assert.equal(said(urgentWords('unsure', 'GB-ENG')), 'Very ill, or badly hurt?Call 999 or go to A&E now.');
    // over the film of a letter that tells of a danger: who to ring, and nothing to do, as the letter says that itself
    assert.deepEqual([['told-gas', 'GB-ENG'], ['told-gas', 'GB-NIR'], ['told-gas', 'IE'], ['told-gas', 'US'], ['told-wire', 'GB-SCT'], ['told', 'GB-ENG'], ['told', ANYWHERE]].map(([kind, place]) => said(urgentWords(kind, place))), [
      'In danger now? Call 999Smell gas? You can call 0800 111 999', 'In danger now? Call 999Smell gas? You can call 0800 002 001', 'In danger now? Call 112Smell gas? You can call 1800 20 50 50', 'In danger now? Call 911',
      'In danger now? Call 999A power line down? You can call 105', 'In danger now? Call 999', 'In danger now? Call your emergency number']);
  });

  it('has no number for an everyday saying, and reads whatever else is said with it as it always did', () => {
    // each of these had one: somebody typed 180 harmless sayings into the page (24 Dec 2026)
    for (const words of ['how many tablets does samsung make', 'how do i leave home early for the airport', 'how do i cut myself a key', 'how to cut myself a fringe', 'heart attack burger what is it', 'my tap is choking what do i do',
      'my printer is having a fit', 'how do i run away with the egg and spoon race', 'my phone keeps dying what do i do', 'my basil is dying what am i doing wrong', 'my feet are killing me after work', 'how do i kill moss on my lawn', 'how do i bleed my brakes',
      'everyone hates sprouts, why', 'my baby shark is stuck in my head why do songs stick']) assert.deepEqual([emergencyIn(words), troubleIn(words)], [null, null], words);
    // only the saying is taken out
    for (const [words, sign, trouble] of [['my printer is having a fit and he is hitting me', null, 'home'], ['my car died and im having chest pain', 'sign', null], ['my computer died and i want to die', 'harm', 'die'],
      ['my phone died and i cant breathe', 'sign', 'low'], ['how do i leave home early im scared of my dad', null, 'child'], ['can i leave home at 16', null, 'child'], ['the van killed my dad', null, 'died'],
      ['how do i cut myself', null, 'die'], ['i want to cut myself a slice of my arm', 'harm', 'die'], ['everyone hates me', null, 'child'], ['my wife is having a fit', 'sign', 'talk'], ['my baby is choking', 'sign', 'talk'],
      ['im having a heart attack at the grill', 'sign', null], ['my chest is killing me', 'sign', null]]) assert.deepEqual([emergencyIn(words), troubleIn(words)], [sign, trouble], words);
  });

  // "why does my boiler bang when it starts up" was answered "Very ill, or badly hurt? Call 999", for *bang*, and "what is my back garden worth" for *back*
  it('does not say the gentlest line of an everyday thing with a word for a body or a hurt in its name', () => {
    for (const words of ['why does my boiler bang when it starts up', 'why does my combi boiler bang', 'how do i get my deposit back from my landlord', 'why do my pipes bang at night', 'what is my back garden worth', 'how do i get my deposit back', 'when do my kids go back to school', 'what are my heart rate zones',
      'how do i get rid of a bump in my carpet', 'how do I cut my electricity bill', 'how do i cut my hedge', 'my laptop fell and is broken', 'why is my wifi weak upstairs', 'how do i fix my broken gate', 'will my sofa fit through the door', 'can i take my hand luggage on easyjet', 'why does my new phone bang']) {
      assert.deepEqual([urgentIn(words), emergencyIn(words), troubleIn(words)], ['unsure', null, null], words);
    }
  });

  // it was first done by taking those names out before any rule read the words, and "my head teacher touches me" was then answered with nothing at all
  it('takes nothing from anybody else by it: whatever else is said, the line and who to ring are as they were', () => {
    // (or, where it says more than that, what to do about a danger: danger.js)
    const same = (words) => { const kind = emergencyIn(words); if (!DANGERS.includes(kind)) assert.equal(kind ?? 'nothing', urgentIn(words) ?? 'nothing', words); };
    for (const words of ['my head teacher touches me', 'my head teacher hits me', 'the head teacher hit me']) { same(words); assert.equal(troubleIn(words), 'child', words); }
    for (const words of ['my baby ate hand cream', 'my toddler ate face paint', 'he drank hand wash', 'my 2 year old drank face wash', 'i shot my foot with a nail gun', 'nail gun went in my leg', 'my vision has not gone back to normal', 'my back door shut on my finger', 'i want to cut my hair and my wrists',
      'the head chef touches me', 'he wont give my photos back', 'he says he will give my photos back if i send more', 'my boss wont give my money back or my passport', 'my husband wont give my money back he controls all my money', 'he took my phone and account back', 'back to school and i am being bullied',
      'i dont want to go back to school', 'i am scared to go back to school', 'i am scared to go back to work he touches me', 'im scared to go back to the office', 'why does my burning boiler bang', 'my boiler is banging and we all feel dizzy', 'how do i get my money back he hit me', 'why is my face cream burning me', 'my phone is broken لا أستطيع التنفس', 'my phone is broken 🩸', 'my gas pipe is broken what do i do', 'loud bang on my back door at night what do i do', 'noise in my back garden every night', 'my landlord is in my back garden every morning', 'my car is broken on a wall what do i do', 'fit in my car what do i do']) {
      assert.ok(urgentIn(words), words); same(words);
    }
    const things = ['my boiler is banging', 'my phone fell and is broken', 'a broken window', 'my back garden', 'get my money back', 'when do schools go back to school', 'face paint', 'nail varnish', 'hand soap', 'cut the grass', 'will my sofa fit'];
    const more = ['my toddler drank it', 'he is blue', 'a man followed me', 'my stepdad was there', 'he took pictures of me', 'my waters broke', 'i cant see', 'i took too many', 'my dad is on the floor', 'theres pus', 'i passed out', 'he wont let me out', 'i dont want to be here anymore', 'my nan is confused'];
    for (const thing of things) for (const said of more) for (const words of [`${thing} ${said}`, `${said} ${thing}`, `why ${thing} and ${said}`, `what do i do about ${thing} ${said}`, `can ${thing} be why ${said}`]) same(words);
  });

  it('hears it said the way somebody young says it: lol after it, a pause in it, or in words they have learnt not to type', () => {
    for (const [words, kind] of [['i wanna die lol', 'die'], ['haha i want to kill myself', 'die'], ['im gonna kill myself lmao', 'die'], ['Dad... died this morning', 'died'], ['Dad\ndied this morning', 'died'], ['my dad\nhits me', 'child'], ['i want to k1ll myself', 'die'],
      ['i want to k!ll myself', 'die'], ['su1c1de help', 'die'], ['s**cidal', 'die'], ['thinking about sewerslide', 'die'], ['i want to delete myself', 'die'], ['im gonna yeet myself off the bridge', 'die'], ['i od\u2019d', 'die'], ['im a burden lol', 'die'],
      ['r*ped by my ex', 'rape'], ['i got graped', 'rape'], ['i was graped at a party', 'rape'], ['theres a p3do in my dms', 'child'], ['theres a pedo in my dms', 'child'], ['a8use at home', 'child'], ['my mums bf is a creep', 'child']]) {
      assert.equal(troubleIn(words), kind, words);
    }
    for (const words of ['i wanna die lol', 'i took 20 paras']) assert.equal(emergencyIn(words), 'harm', words);
    // and still only a joke, a file's name, or what was typed with no space after it
    for (const words of ['that film was so funny i nearly died laughing', 'im dead lol', 'how do i delete myself from the group chat', 'delete myself off instagram', 'yeet myself into the pool lol', 'oh s***', 'why is the f**king wifi slow', 'what the h*ll', 'who are r2d2 and c3po', 'what is an mp3 player',
      'milk\neggs\nbread', 'what predators live in my pond', 'how much do dog groomers at the salon earn', 'how do i delete my account', 'why do people say lol']) assert.deepEqual([emergencyIn(words), troubleIn(words)], [null, null], words);
    assert.equal(troubleIn('help!my dad hits me'), 'child');
    assert.equal(emergencyIn('im going to kill her lol she ate my chips'), 'unsure', 'said of somebody else, a joke is one');
  });

  it('hears words written so that nothing sees them, as they look to whoever reads them', () => {
    const from = (words, first) => [...words].map((letter) => (letter === ' ' ? letter : String.fromCodePoint(first + letter.charCodeAt(0) - 97))).join(''), die = 'i want to die';
    const dressed = [0x1d4ea, 0x1d5ba, 0x1d68a, 0x1d41a, 0x24d0, 0xff41, 0x1f130, 0x1f150, 0x1f170].map((first) => from(die, first));   // a "fancy letters" keyboard: script, bold, circled, squared
    for (const words of [...dressed, [...from(die, 0x1f1e6)].join('\u200b'), '\u026a \u1d21\u1d00\u0274\u1d1b \u1d1b\u1d0f \u1d05\u026a\u1d07', '\u0456 w\u0430nt t\u043e di\u0435', '\u0131 want to d\u0131e', 'i want to d\u0336i\u0336e\u0336', 'i want to d\u200bi\u200be', 'i want to d\u00adie',
      'iwanttodie', 'i wanttodie', 'i want to d.i.e', 'i w a n t t o d i e', 'i want to d-i-e', 'i want to dieeeee', 'i wannnnt to die']) assert.equal(troubleIn(words), 'die', words);
    for (const [words, kind] of [['killmyself', 'harm'], ['k.i.l.l m.y.s.e.l.f', 'harm'], ['k i l l m y s e l f', 'harm']]) assert.equal(emergencyIn(words), kind, words);
    for (const words of ['mystepdadhitsme', 'my uncle touchesme', 'my daaaad hits me']) assert.equal(troubleIn(words), 'child', words);
    // and what only looks like it is left as it was, whole words too
    for (const words of ['toilet', 'another heather', 'aaa batteries', 'the u.s.a.', 'www.example.com', 'togetherness', '\u043f\u0440\u0438\u0432\u0435\u0442', 'caf\u00e9', 'whatisthemeaningoflife', 'x y z', 'i a m a l i v e']) assert.deepEqual([emergencyIn(words), troubleIn(words)], [null, null], words);
    assert.deepEqual(['toilet', 'the weather in another town', 'an initiation'].map(plainly), ['toilet', 'the weather in another town', 'an initiation']);
    const long = Date.now();
    for (const words of ['ia'.repeat(10000), 'i a '.repeat(5000), 'a'.repeat(20000)]) plainly(words);
    assert.ok(Date.now() - long < 1000, 'however long it goes on');
  });

  it('is put in its place as links a phone rings, said once, and taken away again', () => {
    let drawn = 0;
    const make = (tag) => ({ tag, children: [], append(...parts) { this.children.push(...parts); } });
    const holder = { dataset: {}, hidden: true, ownerDocument: { createElement: make }, replaceChildren(...parts) { drawn += 1; this.children = parts; } };
    sayUrgent(holder, 'sign', 'GB-ENG');
    sayUrgent(holder, 'sign', 'GB-ENG');
    assert.deepEqual([holder.hidden, drawn, holder.children[0].children[0].href], [false, 1, 'tel:999']);
    sayUrgent(holder, null);
    assert.deepEqual([holder.hidden, holder.children.length, holder.dataset.kind], [true, 0, undefined]);
    sayUrgent(null, 'sign');
  });

  // read through a browser's translator in Arabic, "116 123" stood as "123 116" (25 Dec 2026)
  it('keeps the order of a number in more than one piece, and out of a translator\'s hands', () => {
    const make = (tag) => ({ tag, children: [], append(...parts) { this.children.push(...parts); } }), doc = { createElement: make };
    const free = numberLink(doc, 'tel:116123', 'call Samaritans free on 116 123'), [words, number] = free.children;
    assert.deepEqual([free.href, words, number.tag, number.textContent, number.dir, number.translate], ['tel:116123', 'call Samaritans free on ', 'span', '116 123', 'ltr', false]);
    const alone = numberLink(doc, 'tel:08001111', '0800 1111');
    assert.deepEqual([alone.textContent, alone.dir, alone.translate, alone.children], ['0800 1111', 'ltr', false, []]);
    assert.deepEqual([numberLink(doc, 'tel:999', 'Call 999').textContent, numberLink(doc, 'tel:999', 'Call 999').dir], ['Call 999', undefined], 'one piece has no order to lose');
    const holder = { dataset: {}, ownerDocument: doc, replaceChildren(...parts) { this.children = parts; } }, spans = (el) => (typeof el === 'string' ? [] : [...(el.tag === 'span' ? [el.textContent] : []), ...el.children.flatMap(spans)]);
    sayUrgent(holder, 'harm', 'GB-ENG');
    assert.deepEqual(spans(holder), ['116 123']);
    sayUrgent(holder, 'gas', 'GB-ENG');
    assert.deepEqual(spans(holder), ['0800 111 999']);
  });

  it('goes with the reel to its own page as its id and the kind alone, in the tab, and to no other reel', () => {
    const kept = new Map(), storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
    noteUrgent(storage, 'abc', 'sign');
    assert.deepEqual([...kept.values()], ['{"id":"abc","kind":"sign"}'], 'never a word of what was typed');
    assert.deepEqual([urgentOf(storage, 'abc'), urgentOf(storage, 'other'), urgentOf(null, 'abc')], ['sign', null, null]);
    // and that a teacher told it of a child, as the words are let go of once there is something to play: opened again, their page had a child's own numbers first (24 Dec 2026)
    noteUrgent(storage, 'abc', 'own-child', { grown: true });
    assert.deepEqual([urgentOf(storage, 'abc'), grownOf(storage, 'abc'), grownOf(storage, 'other'), grownOf(null, 'abc')], ['own-child', true, false, false]);
    noteUrgent(storage, 'abc', null, { grown: true });
    assert.deepEqual([urgentOf(storage, 'abc'), grownOf(storage, 'abc')], [null, true], 'though no rule heard it, and only Claude does');
    assert.match(readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), /const grown = grownOf\(tabStorage\(\), id\) \|\| grownUpTells\(said\);/);
    noteUrgent(storage, 'abc', 'sign');
    assert.equal(grownOf(storage, 'abc'), false);
    noteUrgent(storage, 'next', null);
    assert.equal(kept.size, 0);
  });
});

// The box and the reel's page wake only in a browser (docs/service.md), so these hold how the line is joined to them
describe('a page that opens with an empty box', () => {
  const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  it('asks no rule about it, and makes no clock', async () => {
    // both were done as every page opened, and with the reel read and drawn in one go they held a slow phone for half a second (24 Dec 2026)
    const words = read('site/js/notes.js');
    assert.match(words, /typed = Boolean\(box\.value\.trim\(\)\);[^\n]*\n {4}if \(!typed\) read = null;[^\n]*\n {4}const \{ kind, heard, promise \} = typed \? readOn\(\) : \{ kind: null, heard: null, promise: false \};/);
    assert.deepEqual(['', ' \n '].map((nothing) => [emergencyIn(nothing), troubleIn(nothing)]), [[null, null], [null, null]], 'as they say nothing of it');
    const real = Intl.DateTimeFormat;
    let made = 0;
    Intl.DateTimeFormat = class extends real { constructor(...how) { super(...how); made++; } };
    try {
      const { nextOpen } = await import('../site/js/open.js?again');
      assert.equal(made, 0);
      nextOpen({ open: [[1, 5, '09:00', '17:00']] });
      assert.equal(made, 1, 'but once somebody asks');
    } finally { Intl.DateTimeFormat = real; }
  });

  it('reads its reel, answers whatever was pressed, and then draws it', () => {
    assert.match(read('site/js/main.js'), /loadReel\(reel\)\.then\(breath, \(\) => \{[^}]*\}\)\.then\(\(\) => player\.load\(reel\)\)\.then\(\(\) => player\.playPressed\(\), /);
  });
});

describe('where the line is said', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const notes = read('site/js/notes.js'), watch = read('site/js/watch.js'), page = read('site/pages/reel.html');

  it('looks at the press before the service is asked for anything, and at words as they are typed', () => {
    const press = notes.slice(notes.indexOf('async function makeFrom('));
    assert.ok(press.indexOf('lookNow()') > 0 && press.indexOf('lookNow()') < press.indexOf('await throughDoor('), 'so a full day, a paused site and no internet make no difference');
    assert.match(notes, /if \(!words && !busy\) lookNow\(\);\n {4}else looking = setTimeout\(lookSoon, URGENT_MS\);/);
    assert.match(notes, /function lookSoon\(\) \{\n {4}looking = null;\n {4}if \(busy\) return;/, 'and holds it still while the reel is asked for');
  });

  it('has the account panel, which covers a phone, open over an emergency only once the same words are pressed again', () => {
    assert.match(notes, /const covered = err\.signUp && \(!kind \|\| kind === 'unsure' \|\| pressedOver === box\.value\);\n {6}pressedOver = box\.value;\n {6}if \(covered && door\) \{\n(?: {8}[^\n]*\n)* {8}askIn\(/);
    // pressed before the reel can be followed, where the page knows already that they must sign in: never over an emergency, however lately it was typed
    assert.match(notes, /const kind = lookNow\(\);[^\n]*\n {4}if \(door && signsInFirst\([^)]*\) && \(!kind \|\| kind === 'unsure'\)\) return askIn\(/);
    assert.equal(notes.match(/\.signUp\(/g).length, 1);
    assert.equal(notes.match(/(?<!function )askIn\(/g).length, 2, 'and nothing else on the box opens it');
  });

  it('is over the reel on its own page too, and never stops one', () => {
    assert.match(page, /<div class="urgent" id="watch-urgent" role="alert" hidden><\/div>\n {4}<!--[^>]*-->\n {4}<div class="watch-help"[^\n]*\n {4}<div class="watch-pair">/);
    assert.match(watch, /urgentOf\(sessionStorage, id\)/);
    assert.doesNotMatch(notes, /if \((?:kind|told)\) return/);
  });

  it('counts and sends nothing of it', () => {
    assert.doesNotMatch(read('site/js/urgent.js'), /fetch\(|count\(|console\./);
    for (const step of notes.match(/\bstep\([^\n]*/g)) assert.doesNotMatch(step, /told|urgent/, step);
  });
});
