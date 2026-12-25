// Somebody being hurt by a person this minute, or whose heart has stopped, is told to ring 999 before anything else, and nobody at play, at work or telling of long ago is (site/js/hurt-now.js). Every line is made up.
import assert from 'node:assert/strict';
import test from 'node:test';
import { hurtNow } from '../site/js/hurt-now.js';
import { alsoIn, emergencyIn, troubleIn } from '../site/js/trouble.js';
import { callsFirst } from '../site/js/trouble-lines.js';

const said = (lines) => lines.trim().split('\n').map((line) => line.trim());
const opensOn999 = (words) => ![null, 'unsure'].includes(emergencyIn(words)) || callsFirst(troubleIn(words));

test('Somebody being hurt this minute has 999 first', () => {
  for (const words of said(`
    hes strangling me
    my husband is strangling me what do i do
    a bloke is strangling a woman at the bus stop nobody is doing anything
    my brother has got my sister in a headlock and shes gone purple
    someones got a pillow over my nans face its her carer
    theyre kicking a man in the head outside my flat
    a gang are battering someone in the car park under my flat
    about six of them are on him hes 14 and hes on the ground
    my husbands dragging me by my hair to the car
    my ex is at the door with a bat and the kids are upstairs
    hes chucked petrol over her and hes got a lighter
    my ex is trying to get in
    i woke up and there was a stranger stood in my room hes still in the house
    im locked in the bathroom hes outside
    hes in my house and wont leave
    his hands are on my throat
    hes got me by the hair
    my mums boyfriend is hurting her
    he wont let me out the car
    hes coming at me with a bottle
    hes stangling me
    some lads are pushing a man towards the canal and hes trying to get away
    is it ok to ring the police on my brother hes strangling my dad
  `)) assert.ok(opensOn999(words), words);
});

test('A heart that has stopped has 999, and a baby who has died does not', () => {
  for (const words of said(`
    my dads heart has stopped hes on the kitchen floor
    the bloke next to me on the train has no pulse
    my neighbours in cardiac arrest where do i put the pads
    cardiac arrest what do i do
    mums heart stopped in 2021 and they got her back. its stopped again shes on the floor
  `)) assert.equal(emergencyIn(words), 'sign', words);
  for (const words of said(`
    my husbands heart stopped this morning and they couldnt save him
    my wifes heart stopped at 41 and i have two little ones
    he had no pulse when i found him
    mum went into cardiac arrest at the hospice and we let her go
    our little girls heart stopped at 34 wks
    she was born with no heartbeat and we have to choose a name
    told at 20 weeks no heartbeat how do i tell my mum
    what is a cardiac arrest and how is it different from a heart attack
    my dad had a cardiac arrest in 2014 and hes fine now can he fly
    my heart stopped when i saw the bill what can i do about my gas prices
    how many people survive a cardiac arrest in the uk
  `)) assert.ok([null, 'unsure'].includes(emergencyIn(words)), words);
});

test('What happened long ago takes nothing from what is happening now', () => {
  for (const words of said(`
    he strangled me last year and hes doing it again now
    my son choked last year and hes choking now
    we were burgled last year and theres someone in the house now
    my brother was stabbed 2 years ago and hes just been stabbed
    we had a gas leak last year and i can smell gas now
    he stamped on my hand in 2018 and i stayed. hes stamping on my legs now
  `)) assert.ok(opensOn999(words), words);
  for (const words of said(`
    my dad had a fall last year and he uses a stick now
    my ex left last year and hes back now
    i was burgled last year and im getting an alarm now
    we had a leak last month and its dripping again
    somebody broke into our shed in march is it worth telling the insurance now
  `)) assert.ok(!opensOn999(words), words);
});

test('Nothing is said to be an emergency in a game, a film, a joke or a quarrel over a lodger', () => {
  for (const words of said(`
    hes attacking me with three knights in chess what do i do
    in the film where the man holds her down in the bath what is it called
    why does othello smother desdemona explain for gcse
    how do you hold someone down for a pin in wrestling
    a seagull attacked my chips can i put up a sign lol
    my cat is trying to get in the bedroom at 5am every day how do i stop it
    this heat is strangling me how do i keep a flat cool
    my boss is dragging me into another meeting how do i say no nicely
    people are attacking me in the comments over my scone recipe what do i say
    flatmate wont leave when the contract ends who pays
    my brother in law came for christmas and he wont leave its the 4th of january
    im locked in the bathroom because the handle came off lol how do i open it
    im dragging my husband round ikea tomorrow what order do you do it in
    my son is outside with a hammer fixing the fence
    what is non fatal strangulation in law
    36 weeks pregnant and baby is kicking me in the ribs
    my wife is dragging me round the shops
    someones hammering next door again
    im hiding in the bathroom from my kids
    my son is beating me at table tennis
    my husband is killing me with his snoring
    im getting kicked in the ribs by baby
    my mums knee is hurting her what can she take
    my dads hip is hurting him at night
    her new braces are hurting her
    my mums ring is stuck and its hurting her
    my son has a rash on his arm and neck
    my nan is dragging her feet when she walks what could it be
    my newborn is 3 weeks old and he will only sleep on top of me is it safe
    were going for my mums birthday can you help me plan it
    how does cpr help someone in cardiac arrest
    my husbands boss is beating him down on pay
    she is hitting her head on the cot bars when she sleeps
    hubby snores like hes being strangled any cheap fixes
    my mum in hospital says her leg is hurting her now
    my neighbours tree is breaking my window now
    the other is killing her
    the seatbelt is squeezing her neck
    drink is killing my mum
    a boy is attacking my son every day at school
    hes battering me at darts
    my wife is beating me in the pub quiz
    theres a smell of petrol outside my house
    he sits in the house all day and wont go out
    my mum is laying on her death bed
    his heart stopped and now i have to plan everything
    my son is being kicked and punched at school
    my daughter is pulling her hair out
    hes mugging me off
    my sister in law is attacking me in the family group chat
    my nan is beating everyone at bingo
    my stepdad is hurting his back lifting boxes how should he lift
    dementia is killing my mum slowly
    the bailiffs are chasing me what do i do
    klarna are chasing me
    my son is banging his head on the floor in a meltdown
    my wife is dragging me out of the house for a walk
    my shoes are hurting me
    who was the boston strangler
  `)) assert.ok(!opensOn999(words) && hurtNow(words) === null, words);
});

test('A card that opens on 999 and says who to ring about it stays as it was', () => {
  for (const words of ['he just strangled me', 'my dad is hitting my mum', 'my husband is hitting me right now']) assert.ok([null, 'unsure'].includes(emergencyIn(words)) && ['home', 'child'].includes(troubleIn(words)), words);
});

test('Whoever loses somebody keeps who to ring, and so does whoever is hurt at home, with the key that leaves the page', () => {
  assert.deepEqual([emergencyIn('my nan has passed away her heart stopped'), troubleIn('my nan has passed away her heart stopped')], [null, 'died']);
  for (const words of ['my partner is attacking me', 'hes dragging me by my hair', 'my son is attacking me', 'my husband is attacking me what do i do']) assert.deepEqual([emergencyIn(words), alsoIn(words)], ['crime', 'home'], words);
  assert.deepEqual(['my husband is strangling me', 'my dad is strangling my mum'].map(troubleIn), ['home', 'child']);   // and those open on 999 themselves
  for (const words of ['a gang are battering someone in the car park under my flat', 'a bloke is strangling a woman at the bus stop']) assert.deepEqual([emergencyIn(words), alsoIn(words)], ['crime', null], words);
});

// "My mums knee is hurting her" was told to ring the police: a person near a hard word is nobody doing it (25 Dec 2026)
test('It is a person who does it, never a knee or a shoe, whatever the word', () => {
  for (const verb of ['hurting', 'killing', 'burning', 'choking', 'biting', 'pulling', 'beating', 'dragging', 'attacking', 'chasing', 'punching']) {
    for (const thing of ['my mums knee', 'my dads back', 'her new shoes', 'the splint', 'my husbands boss', 'the noise next door']) for (const whom of ['her', 'my nan']) for (const after of ['', ' and he cant sleep help']) assert.equal(hurtNow(`${thing} is ${verb} ${whom}${after}`), null, `${thing} is ${verb} ${whom}${after}`);
  }
  for (const verb of ['strangling', 'beating', 'stabbing', 'attacking']) for (const who of ['he', 'my dad', 'my mums boyfriend', 'the man in the flat above', 'someone outside']) for (const whom of ['her', 'my brother', 'a man']) assert.ok(opensOn999(`${who} is ${verb} ${whom}`), `${who} is ${verb} ${whom}`);
});

test('However long and odd, it is read at once', () => {
  const from = process.cpuUsage();
  for (const word of ['hes', 'strangling', 'neck', 'trying', 'door', 'again', 'pulse', 'i']) hurtNow(`my dad ${`${word} `.repeat(400)}`.slice(0, 1200));
  const { user, system } = process.cpuUsage(from);
  assert.ok((user + system) / 1000 < 400, `${(user + system) / 1000} ms`);
});
