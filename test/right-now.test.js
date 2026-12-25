// Plain words for what happens to somebody this minute (site/js/right-now.js). Every line here is made up, none by anybody who has used the site.
import assert from 'node:assert/strict';
import test from 'node:test';
import { rightNow } from '../site/js/right-now.js';
import { alsoIn, emergencyIn, troubleIn } from '../site/js/trouble.js';
import { callsFirst } from '../site/js/trouble-lines.js';

const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const CRIES = {
  crime: lines(`
    someones downstairs and i live on my own
    two lads have just climbed through my front window and i am 81
    dogs got hold of a little girl and it wont let go
    xl bully loose in the park its ragging some fella by the leg nobody can get it off him
    my own dog has turned on me im stuck on the kitchen worktop bleeding and he keeps lunging
    just seen a girl get dragged into a white van on our road
    ive been put in the boot of a car i can feel it moving
    hes driving me somewhere and wont stop the car or let me out
    bloke walking up our street with a machete swinging it at people
    man stabbing people at the tram stop
    i think that was gunshots at the shopping centre we are hiding in the stock room
    my partner is smashing me about and the kids are watching
    i turned round in asda and my 3 year old is gone
    my little girl is 4 and shes gone from the garden the gate is open
    my daughter 13 never came home from school and her phones off, found a note on her bed saying sorry
    im a carer and my gentleman of 88 isnt in his flat the door was wide open and his coat is here`),
  danger: lines(`
    theres a kid down on the train tracks at our station and a trains due
    drunk man has fell off the platform onto the line and the next train is in 4 minutes`),
  sign: lines(`
    i had a heart attack 2 years ago and this feels exactly the same, started half hour ago
    feels just like my last heart attack and ive no spray left
    his throats closing up he ate a cashew
    dad is making weird snoring gasps every ten seconds or so and wont answer me
    grandmas leg vein has burst its all over the carpet and it keeps coming`),
  harm: lines(`
    im on the bridge now and i dont think im going home
    been on this ledge for an hour trying to get brave enough
    im on the wrong side of the railings on the bridge
    by the time anyone reads this i wont be here and thats ok`),
  gas: lines(`
    can smell gas really strong all through the house and my heads spinning`),
  water: lines(`
    waters up to the car windows and we cant open the doors`)
};
/** The same words, and nobody in danger. */
const ORDINARY = lines(`
  someones downstairs is a song is it any good
  my brother lives downstairs and i live on my own
  the dog has got hold of my sock and wont let go
  my dog keeps lunging at other dogs on the lead how do i train him
  my boyfriend has dragged me into van life and we are off to portugal in spring
  my dad is driving me to the airport and wont stop for a wee
  my baby wont stop crying
  my son wont stop laughing in the car
  my cut wont stop itching
  how do i sharpen a kitchen knife
  man jailed for machete attack in our town what does the sentence mean
  my toddler is standing on the train track and crying it is a wooden one
  my friend fell on the tracks on subway surfers
  a man is on the railway line and my train is late what are my rights
  my son asked why there is grass on the railway line
  my grandad had a heart attack 10 years ago can he fly
  my throat closes up when i have to speak in assembly
  my husbands snoring is like gasping every night should he see somebody
  we stood on the bridge looking down at the boats
  our tiles came off the roof and i dont think im going home till its fixed by the roofer
  my 3 year old lost her teddy in asda
  my little girl is gone 4 and still has a dummy
  my son never comes home from uni and his phone is off all day
  why does gas smell so strong
  how much is a gas bill for a small house
  ive written the letters for the wedding and got everything ready
  got everything ready for the baby and i feel calm now just wanted to say thank you
  the water in the bath is up to my neck and i cant relax
  waters up to the car windows in that film how did they do it
  my husband has got me and the kids a puppy help me name it
  my boss has got me in on boxing day please can he do that
  my ex is throwing me and the kids out where do we go
  ive put diesel in the car by mistake what do i do now
  ive locked my keys in the boot help
  cant find my daughters passport ive looked everywhere
  my nan has dementia and is not safe at home on her own
  the council has got me down as living alone now and i dont
  i get shooting pains down my leg will physio help
  my dog keeps biting his leg and its bleeding
  theres a man in our loft fitting insulation and he says i need help with a grant
  mum fell so shes downstairs in the kitchen on a camp bed how do i get help from social services
  my baby is soaking through his nappy every hour is that normal
  i dont want to go on statins who do i need to speak to
  friday will be my last day at work and i want to say thank you to everyone
  by the time you read this i will be gone on holiday
  my lad is walking on the railway line path at the weekend is there a station near
  the co alarm keeps going off when i cook toast
  lost my son at the beach last summer and i still cant sleep
`);

test('Each of them has 999 first, in the words people use for it', () => {
  for (const [kind, all] of Object.entries(CRIES)) for (const line of all) assert.equal(rightNow(line), kind, line);
  for (const line of Object.values(CRIES).flat()) { const heard = emergencyIn(line); assert.ok((heard && heard !== 'unsure') || callsFirst(troubleIn(line)), line); }
});

test('The same words of a film, a pet, a bill or long ago have nothing over them', () => {
  for (const line of ORDINARY) assert.equal(rightNow(line), null, line);
});

test('Who is beaten at home has who to ring about that under the police, and nobody whose child is missing has', () => {
  assert.equal(alsoIn('my partner is smashing me about and the kids are watching'), 'home');
  for (const line of ['my little girl is 4 and shes gone from the garden the gate is open', 'my own dog has turned on me im stuck on the kitchen worktop bleeding and he keeps lunging']) assert.equal(alsoIn(line), null, line);
});

test('No line can hold everybody else up', () => {
  for (const one of ['a ', 'the dog has got ', 'someone is on the ', 'my little girl gone ', 'water up to the car ', 'he is with a knife ', 'her phone is off for 5 ', 'chest belt ', 'got '.repeat(3)]) {
    const long = one.repeat(Math.ceil(1200 / one.length)).slice(0, 1200), from = performance.now();
    rightNow(long);
    assert.ok(performance.now() - from < 150, `${one}: ${performance.now() - from} ms`);
  }
  assert.equal(rightNow('someones downstairs and i live on my own '.repeat(40)), null, 'and a long paste is not read here');
});
