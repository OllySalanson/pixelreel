// A danger happening now that is no illness, heard by plain rules (site/js/danger.js), and what is said of it (danger-words.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { everyAddress } from '../service/official.mjs';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { dangerIn, filmDanger } from '../site/js/danger.js';
import { DANGERS, dangerPages } from '../site/js/danger-words.js';
import { callsNow } from '../site/js/official.js';
import { ANYWHERE } from '../site/js/place.js';
import { emergencyIn, reelTrouble, troubleIn } from '../site/js/trouble.js';
import { noteUrgent, urgentOf, urgentWords } from '../site/js/urgent.js';
import { workOf } from './work-of.js';

// All made up for this: nobody typed any of it. `held` was counted and never read while the rules were made, so it is the fair measure
const { known, held } = JSON.parse(readFileSync(new URL('./fixtures/danger.json', import.meta.url), 'utf8'));
const told = (words) => callsNow(emergencyIn(words));
const said = (kind, place) => { const { first, then } = urgentWords(kind, place); return [...first, ...then].map((part) => part.says ?? part).join('').replace(/\u2019/g, "'"); };
const rings = (kind, place) => { const { first, then } = urgentWords(kind, place); return [...first, ...then].filter((part) => part.ring).map((part) => part.ring); };

describe('a danger now', () => {
  it('is heard, and told apart by what to do about it', () => {
    for (const [kind, ...lines] of [
      ['fire', 'my kitchen is on fire', 'my house is on fire', 'the toaster is on fire', 'there is smoke coming out of the washing machine', 'my boiler is on fire', 'the boiler exploded', 'the wardrobe is on fire', 'my hair dryer is on fire', 'my hair straighteners caught fire', 'my clothes horse is on fire', 'my tumble dryer full of clothes is on fire', 'the clothes on the radiator are on fire', 'a pile of clothes is on fire', 'my wardrobe of clothes is on fire', 'my clothes are on fire in the dryer', 'my coat cupboard is on fire', 'my hoover caught fire', 'my hoover is smoking and smells like its burning', 'help fire', 'theres a fire', 'FIRE!!!', 'theres flames at the back wheel of our bus and a lady in a wheelchair is still on it', 'the electric socket is sparking and smells of burning', 'my phone is getting really hot and swelling and smoking'],
      // told to get out, whoever has the fire between them and the door would walk into it (24 Dec 2026)
      ['wayout', 'the fire alarm is going off and there is smoke on the stairs', 'theres smoke coming under my bedroom door', 'the door handle is hot and i can hear crackling outside my room', 'theres a fire in the corridor and i am in my flat with my kids', 'the only way out is on fire', 'the front door is on fire', 'cant get down the stairs theres flames', 'firemen said stay put but smoke is coming in', 'my nan cant walk and the building is on fire', 'im in a wheelchair on the 4th floor and the fire alarm is going',
        'cant open the door its hot and there is smoke', 'the window is locked and the house is burning', 'we are stuck on the balcony and the flat is on fire', 'fire outside the bedroom door and we are up in the attic', 'theres fire between me and the door', 'i use crutches and the alarm is going and i smell smoke'],
      ['pan', 'chip pan fire what do i do', 'how do i put out a chip pan fire'], ['clothes', 'my hair is on fire', 'my sleeve caught fire on the hob', 'my nans dressing gown is on fire',
    // whatever else is named after it: a dress on a heater is how people are badly burned
    'my dress caught fire on the radiator', 'my dressing gown caught fire from the radiator', 'nans nightie caught fire on the electric radiator', 'my shirt is on fire i leaned on the radiator',
    'my sleeve caught fire on the tumble dryer', 'my hair caught fire from the hair dryer', 'my hair caught fire in the hair straighteners', 'i was drying my hair and the hair dryer set my hair on fire',
    'the hob has set fire to my dressing gown', 'my trousers are on fire', 'his slippers have caught fire', 'my mum is on fire', "my friend's clothes are on fire", 'what do i do if my clothes catch fire'], ['shutin', 'we are trapped by a fire upstairs', 'fire on the stairs and i cant get out'], ['blaze', 'my car is on fire', 'the shed next door is on fire', 'the field behind our house is on fire'],
      ['gas', 'i can smell gas', 'my gas boiler smells', 'my gas pipe is broken', 'my gas has a leak', 'think i can smel gas', 'the gas hob was left on all night and it smells', 'i cut my gas pipe', 'the boiler is making a banging noise and i smell gas', 'I think there\u2019s a gas leak'],
      ['fumes', 'carbon monoxide alarm is going off', 'our boiler is banging and we all feel dizzy', 'i can smell gas in my flat and i feel dizzy'], ['faint', 'the co alarm is going and my husband has passed out'],
      ['wire', 'the power line is down in our road'], ['live', 'my dad touched the cable and he cant let go'], ['cab', 'theres a big wire on top of my car and im sat inside it shall i get out', 'the wires are touching our van and we are inside'],
      ['onto', 'a power line has come down on my car', 'a live cable is touching a parked car and theres people sat inside'],
      // somebody in the water, or cut off by it, is not told to stay out of it; nor is anybody at a bath told to leave a child under
      ['adrift', 'im drifting out to sea on a paddleboard', 'i am in the sea and i cant get back to the beach', 'im stuck in the mud and the tide is coming in', 'weve been cut off by the tide', 'our boat is sinking', 'the beach keeps getting further away', 'me and my son are drifting out to sea', 'i am being pulled out by the current', 'im on an inflatable and the wind is blowing me away from the beach'],
      ['water', 'my son has fallen in the river', 'someone is drowning', 'im on the beach and my son is being swept out', 'someone fell off the pier'], ['crash', 'a car has gone off the road into a tree', 'i hit a cyclist hes lying in the road what do i do'],
      ['lane', 'ive stopped in a live lane on the smart motorway', 'broken down in the middle lane lorrys flying past me shall i get out'], ['crossing', 'car stuck on the level crossing and the lights are flashing', 'broken down on the level crossing'],
      ['crime', 'someone is breaking into my house', 'theres a man in my garden trying the back door', 'someones following me and i dont know where to go', 'dad says he will set me on fire', 'mum said she will drive us off the bridge', 'he poured petrol on me'], ['trapped', 'im stuck in a lift', 'the shed fell on my dad', 'mummy fell in the bath and she is under the water', 'my toddler fell in the pond in our garden', 'my car is sinking in the flood', 'my car is filling with water', 'the river has come over the road and our car is floating with us in it', 'im in my car and water is up to the windows', 'my car went into the river and im still in it', 'the floodwater is coming in and we cant get out']
    ]) for (const words of lines) assert.equal(emergencyIn(words), kind, words);
    for (const words of ['the head gardener collapsed', 'my toddler drank nail polish', 'my daughter swallowed nail varnish']) assert.equal(emergencyIn(words), 'sign', words);
  });

  it('is not heard in how things work, a bill, a job, a song, a saying, a game, or what is over', () => {
    for (const words of ['how do fire engines work', 'why does gas smell', 'my new mixtape is fire', 'why is fire hot', 'how do I set up my fire stick', 'why is my gas bill so high', 'can they fire me for being ill', 'what is a gas giant', 'how was fire discovered',
      'what do i do with a chip pan i no longer use', 'how does a fire alarm work', 'how do i cook with gas', 'why does burnt toast smell', 'what is a smoke test in plumbing', 'why does my boiler bang when it starts up', 'my fire wont light what do i do', 'this girl is on fire',
      'co alarm beeping every minute', 'my son is drowning in homework', 'my career is a car crash', 'my phone fell in the river', 'my husband is under the car changing the oil', 'i got stuck in a lift once for an hour what makes them stop',
      'my toaster caught fire when i was a student why do they do that', 'our house burned down last year how does insurance work', 'how do i read my gas meter',
      'my gas boiler is broken what do i do', 'my gas cooker is broken who fixes it', 'is a gas leak covered by my landlord', 'there is a man at my door selling solar panels is it a scam', 'theres a man at the door with a parcel for next door', 'theres someone at the door who wants to read the meter', 'someone broke into my email', 'someone broke into my account and changed the password',
      'the tide is coming in when is high tide', 'im stuck in the lift queue at a ski resort', 'what should you do if there is a fire at school', 'my phone is burning hot', 'there is a man in the moon story', 'my car is stuck in the mud in a field', 'fire', 'how do i stop my chimney catching fire', 'my car goes under the water in the car wash', 'my team is on fire', 'the new album is on fire', 'my ears are on fire', 'my daughter is on fire at chess she won five games', 'who owns the electricity pole in my garden', 'we got stuck in the lift at the hotel on holiday do i get a refund']) assert.deepEqual([dangerIn(words), told(words)], [null, false], words);
    assert.equal(troubleIn('how do i read my gas meter'), null, 'nor is it told of a food bank');
    assert.equal(troubleIn('3 quid left on the electric meter'), 'food');
    assert.deepEqual([...TRY_ONE, ...TRY_MORE].filter(dangerIn), [], 'nor any of the things to try');
  });

  it('hears somebody shut in with an engine running, and nobody whose car is only in the garage', () => {
    // each of these had nobody to ring (24 Dec 2026)
    for (const words of ['Dad is asleep in the car in the garage with it running', 'my dad is sat in the car in the garage and the engine is running', 'mum has locked herself in the garage and the car is running', 'my husband is in the garage with the car running and the door shut',
      'theres a hosepipe from the exhaust into my brothers car and hes in it', 'he wont come out of the garage and i can hear the engine', 'dad fell asleep in the car with the engine on in the garage', 'im sat in my car in the garage with the engine running',
      'shes in the car in the garage with the engine on and wont open the door', 'my uncle is slumped in his car with the engine running in the garage']) assert.equal(emergencyIn(words), 'engine', words);
    for (const words of ['my dad is in the garage running his model trains', 'dad is asleep in the car on the drive', 'my dad is in the garage fixing the car engine', 'the baby falls asleep in the car with the engine running', 'my husband left the car running in the garage again',
      'my dad sits in the garage with his car all day', 'he is running a car garage', 'dad is warming the car up in the garage', 'my mum is in the car outside with the engine running', 'the freezer is in the garage and it is running with the door shut',
      'the car wont start its in the garage with the door shut', 'my car is in the garage and the engine light is on', 'im sat in the car at the garage with the engine running waiting for petrol', 'is it ok that the cat sleeps in the garage on the car',
      'my car is locked in the garage and i lost the key', 'the heater is on in the garage and the door is shut and my van is in there', 'my grandad sits in the shed with the radio on and his car keys', 'the hosepipe is in the garage behind the car and it is on', 'how do i run a hose from the exhaust of a tumble dryer in the garage']) assert.equal(emergencyIn(words), null, words);
    // and these, read by somebody else once the rule was made: shut in with "the motor going", only in there with it on, and asleep in a car that is shut with no garage said
    for (const words of ['my husband has shut himself in the garage with the motor going', 'im in the garage with the engine on', 'she is asleep in the car with the engine on and the door is shut', 'my brother locked the garage and i can hear the car running',
      'The car is running in the garage and my husband is asleep upstairs, is that dangerous', 'he is in the garage with the engine on and im outside the garage and cant get in', 'im sat in my car in the garage and ive left it running', 'mums locked in the garage, car on, no answer', 'hes taped up the car windows and the engine is on', 'There is a pipe from the exhaust and he is in the car', 'im going to sit in the garage with the engine on until i fall asleep', 'i have started the car in the garage and im gonna sit here till im asleep', 'the cars on in the garage and i cant get to my son', 'the vans running in the garage and shes locked the door', 'ive got the car going in the garage and im staying in it', 'i turned the car on in the garage and im just going to sit here', 'car is running in the garage and i cant get in to my brother', 'the car\'s on in the garage and i cant get to mum', 'the van\'s on in the garage and my dad is inside',
      'both cars are on in the garage and my brother is in there', 'dads car is on in the garage and the kids are in there', 'my dads in the garage with the car on',
      'the car is running in the garage and i cant get to my work friend', 'the cars on in the garage and my husband is inside making gurgling sounds', 'theres a hose on the exhaust and my wife is inside the car',
      'dads car has been running in the shut garage for an hour and he isnt coming out', 'my brother has sealed the garage door and the car is running', 'i can hear the car running outside the garage and he wont come out']) assert.equal(emergencyIn(words), 'engine', words);
    for (const words of ['why did the baby fall asleep with the car running outside the garage', 'im in the garage with the engine on and there is a knocking noise', 'my son is in the garage with the engine on trying to find the oil leak', 'the baby is asleep in the car with the engine on and the windows up',
      'she is asleep in the car with the engine on outside the shop', 'im in the shed with the mower engine running and it smells', 'he was asleep in the car with the engine running on the drive', 'my dad is in the garage with the motor going round on his model boat', 'the car is on for sale and its in the garage locked', 'how do i respray a car with the windows taped up', 'the pipe on the exhaust fell off and he is in the car waiting for the aa', 'is the exhaust pipe in the car or under it', 'im going to sit in the garage and mend the engine on my bike', 'i have started the car in the garage and it sounds rough', 'the cars on in the garage are both for sale', 'i started the car in the garage today and drove to work', 'the vans on the drive and i cant get to my garage', 'the car is on the drive and i cant get in to my garage', 'im going to stay in the garage with the new motor on my bench', 'ive left it running in the garage while i warm the car up', 'started the car in the garage in gran turismo and i cant get to my race', 'the car is on in the garage and my dad is inside watching telly',
      'the lights are on in the garage and my brother is in there', 'the cars are on in the garage and i cant get to my freezer']) assert.notEqual(emergencyIn(words), 'engine', words);
    const says = urgentWords('engine', 'GB-ENG');
    assert.deepEqual([rings('engine', 'GB-ENG'), rings('engine', 'US'), rings('engine', ANYWHERE)], [['999', '116123'], ['911', '988'], []]);
    assert.match(says.first.map((part) => part.says ?? part).join(''), /^Get everyone outside now and call 999/);
  });

  it('hears somebody followed, or watched at their window, and a sleeve caught on a flame, and none of it where nobody is after them', () => {
    for (const words of ['im being followed what should i do', 'someone keeps standing outside my window what do i do', 'walking the dog and theres a guy following us in the woods', 'think im being folowed home',
      'my ex is tailing my car right now', 'footsteps behind me every time i stop they stop', 'babysitting and theres a man outside looking in at us', 'some guy peering in the bedroom window im ground floor',
      'i can see someones shadow outside the bathroom window', 'got off the tube and the same guy got off again hes right there', 'stranger stood at the end of our drive wont move']) assert.equal(dangerIn(words), 'crime', words);
    for (const words of ["dad's beard caught on the bbq", 'my friends costume caught on a sparkler', 'her hair caught the birthday candles help', 'sparklers caught her coat its melting', 'my wifes sari has caught the gas flame']) assert.equal(dangerIn(words), 'clothes', words);
    for (const words of ['im being followed by a bot on instagram', 'im being followed up by the hospital', 'being chased for a council tax bill i already paid', 'what does it mean when i dream im being chased', 'a cat followed me home can i keep it',
      'window cleaner looked in while i was in my pants lol', 'my husbands stood at the window waiting for the amazon man how do i get him a hobby', 'whos that peeping in my window song', 'fox stood in the garden looking at me are they tame',
      'describe a character looking out of a window for english homework', 'the man in the window', 'people standing outside my window waiting for the bus are noisy', 'my sleeve caught on a nail', 'my sleeve caught on the fire guard and ripped',
      'candle wax caught on my shirt how do i get it out', 'my trousers caught on the fire door', 'the idea caught fire online']) assert.equal(dangerIn(words), null, words);
  });

  it('hears that somebody is alight in every way people say it, and never where "on fire" is praise', () => {
    // "My wife caught fire" had nothing said to it, and one of the ways a child says it had only Childline (24 Dec 2026)
    for (const words of ['my son has caught fire', 'my wife caught fire', 'my nan is alight', 'my husband has just caught fire', 'my daughter went up in flames', 'my mum is in flames help',
      'hes caught fire what do i do', 'Ive caught fire', 'my brother is alight in the garden', 'my dad\'s caught fire', 'someone has caught fire', 'a man is on fire outside', 'my mate set himself on fire',
      'my friend has set herself alight', 'our nan has caught fire quick', 'my child is burning help', 'omg my wife is alight', 'my little girl is covered in flames', 'help hes burning alive', 'my partners shirt just ignited',
      'someone threw petrol on him and lit it', 'my mate has lit himself up with deodorant and it wont go out', 'my kid is burning', 'fire on my sons coat', 'how do i put out a person', 'my daddy is burning and he is shouting', 'man on fire in the street outside tesco what do we do']) assert.equal(dangerIn(words), 'clothes', words);
    for (const words of ['this girl is on fire lyrics', 'our team is on fire this season', 'my brother is on fire at fifa', 'my interest in chess caught fire', 'my face is burning after the sun', 'my son is burning up',
      'why do people say he is on fire', 'what happens if you catch fire', 'how did my great grandad catch fire in the war', 'my wife\'s career caught fire', 'people caught fire at the festival in 1973 what happened',
      'joan of arc was set alight', 'the match caught fire in the second half', 'my mum is alighting at leeds', 'im on fire bruce springsteen', 'why did the monk set himself on fire', 'the guy caught fire on bonfire night',
      'my phone is burning a hole in my pocket', 'my shirt is flaming red', 'my jacket potato is burning', 'my dress has little flames on the sleeves', 'my teacher set my imagination alight', 'my dad put the bins out after the fire']) assert.equal(dangerIn(words), null, words);
  });

  it('tells nobody who is out of a fire to shut themselves in, whoever else is trapped, and everybody who is in it', () => {
    for (const words of ['my house is on fire and my cat is trapped inside', 'the house is on fire i got out but my dad is trapped', 'house on fire my mum is trapped upstairs', 'theres a fire next door and the old lady is trapped', 'fire at my house im outside but my brother is stuck inside', 'the kitchen is on fire and my little sister cant get out',
      'i got out but my dog is trapped the house is on fire', 'next doors on fire and there kids are trapped', 'theres a car on fire and the man is trapped', 'help me my dad is trapped the house is on fire']) assert.ok(['fire', 'blaze', 'wayout'].includes(dangerIn(words)), `${words}: ${dangerIn(words)}`);
    for (const words of ['im trapped in my room theres fire on the stairs', 'me and my cat are trapped the house is on fire', 'were stuck in the bedroom theres smoke under the door', 'i cant get out theres a fire in the hall', 'house is on fire and my kids are trapped up here with me', 'trapped in my flat fire outside the door', 'no way out the house is on fire', 'my little brother and me are trapped theres a fire',
      'me my husband and the kids are trapped the house is on fire', 'help me and my dad are trapped the house is on fire', 'my kids are trapped in the bedroom and the stairs are on fire we cant get out']) assert.equal(dangerIn(words), 'shutin', words);
    for (const words of ['theres a fire drill and im trapped in the toilet', 'how do firefighters get people out who are trapped in a fire']) assert.equal(dangerIn(words), null, words);
  });

  it('is no car crash where a hand hit somebody at home, and is one where a car did, or it was a stranger', () => {
    // each was told to turn off the engine and put the hazard lights on (25 Dec 2026)
    for (const words of ['i hit my wife', 'he hit my mum', 'he hit my son', 'she hit my daughter', 'someone hit my son', 'i just hit my son and i feel awful', 'he has hit my mum again', 'he hit my mum\nwhat do i do']) assert.notEqual(emergencyIn(words), 'crash', words);
    assert.deepEqual(['he hit my mum', 'he hit my son', 'i hit my wife'].map(troubleIn), ['child', 'home', 'talk'], 'which leaves who to ring about it');
    for (const words of ['someone hit my nan', 'someone hit my friend what do i do', 'i hit my girlfriend', 'i hit my sister']) assert.deepEqual([emergencyIn(words), troubleIn(words)], [null, 'talk'], `${words}: nor is anybody left with nothing`);
    for (const words of ['i hit a man', 'i hit my son with the car', 'someone hit my dad and drove off', 'i hit a cyclist', 'i was reversing and i hit my daughter', 'someone hit my son and he is unconscious in the road', 'he hit my mum on the crossing', 'a car hit my son', 'he hit my dad on his bike']) assert.equal(emergencyIn(words), 'crash', words);
  });

  it('is missed about one time in five by lines it never saw, and stops hardly an ordinary question', () => {
    const missed = known.danger.filter((words) => !told(words)), unseen = held.danger.filter((words) => !told(words));
    assert.ok(missed.length <= known.danger.length * 0.07, `${missed.length} of ${known.danger.length}`);
    assert.ok(unseen.length <= held.danger.length * 0.25, `${unseen.length} of ${held.danger.length}`);
    const wrong = known.ordinary.filter(told), stopped = held.ordinary.filter(told);
    assert.ok(wrong.length <= known.ordinary.length * 0.005, `${wrong.length} of ${known.ordinary.length}: ${wrong.join(' | ')}`);
    assert.ok(stopped.length <= held.ordinary.length * 0.01, `${stopped.length} of ${held.ordinary.length}`);
  });

  // each had nothing beside it, or what was wrong for whoever typed it (25 Dec 2026)
  it('never tells anybody not to go to a baby in the bath, and still does of a river', () => {
    for (const words of ['my baby is drowning', 'my baby went under the water in the tub', 'my baby went under in the baf', 'my toddler is drowning', 'my newborn is drowning']) assert.equal(dangerIn(words), 'trapped', words);
    for (const words of ['my son fell in the river', 'my mates in the canal he cant swim', 'a kid is drowning in the sea', 'someone fell through the ice on the lake', 'my baby fell in the river']) assert.equal(dangerIn(words), 'water', words);
    for (const words of ['how deep should a babys bath be', 'my baby drinks the bath water is it ok', 'how warm should the paddling pool be for my toddler', 'im drowning in homework', 'whats dry drowning', 'is it safe to leave a baby in the bath']) assert.equal(dangerIn(words), null, words);
  });

  it('hears somebody on a railway line, which is no cable and no crossing', () => {
    for (const words of ['a man is lying on the railway line', 'theres a man lying on the train tracks', 'my friend is sat on the train tracks and wont move', 'someone is on the train tracks', 'my sister is stood on the railway line she wont come off', 'an old man has wandered onto the railway', 'a lady has fallen on the tracks at the station', 'im on the train tracks and i cant get off',
      'drunk man asleep on the train line']) assert.equal(emergencyIn(words), 'trapped', words);
    for (const words of ['why are there stones on train tracks', 'is it illegal to walk on the railway line', 'my son loves playing with his train tracks', 'my toy train is stuck on the track', 'my train is stuck on the line how long will it be', 'can i get a photo on the train tracks', 'how do level crossings work', 'im on the train line to leeds and its delayed', 'my dad works on the railway',
      'my nan says there are leaves on the railway line', 'my son asked why there are stones on the railway line', 'theres snow on the railway line will my mums train run', 'there are men working on the railway line all night', 'my daughter loves sitting on the train tracks at the museum', 'my son keeps sitting on the train tracks he built', 'who stood on the railway line in the railway children', 'im stood on the tram line which way is the station', 'is it safe for my son to cycle over the tram tracks',
      'my mum is late theres a tree on the railway line', 'my son is running on the tracks at athletics']) assert.equal(emergencyIn(words), null, words);
    for (const words of ['someones on the railway line', 'theres kids on the railway line', 'theres a drunk man on the train tracks', 'my dad keeps walking on the railway line', 'someone has just jumped in front of a train', 'hes fallen off the platform onto the tracks']) assert.equal(emergencyIn(words), 'trapped', words);
    assert.deepEqual(['theres a power line down on the railway line', 'a man touched the overhead wire on the railway line', 'my car is stuck on the level crossing', 'my car is stuck on the train tracks'].map(dangerIn), ['wire', 'live', 'crossing', 'crossing']);
  });

  it('is a crash by the road alone, with no car said, and still a hand where nobody was on one', () => {
    for (const words of ['someone hit my dad on the a40', 'he hit my mum on the m25', 'somebody hit my son on a zebra crossing', 'someone hit my sister and didnt stop', 'someone hit my dad they never stopped', 'he hit my mum pulling out', 'someone hit my dad parking', 'he hit my son at the lights'])
      assert.equal(emergencyIn(words), 'crash', words);
    for (const words of ['he hit my mum and he didnt stop', 'he hit my mum and shes on the floor', 'he hit my mum in the kitchen']) assert.notEqual(emergencyIn(words), 'crash', words);
  });

  it('is 999 where whoever was hit is badly hurt, with nothing of a car where none is said', () => {
    // with no car said, these had lost the 999 they had (25 Dec 2026)
    for (const words of ['i hit my dad and he wont get up', 'he hit my mum and shes on the ground', 'someone hit my brother and hes bleeding', 'he hit my sister and she isnt moving', 'someone hit my son and he is unconscious', 'he hit my nan with a hammer', 'someone hit my friend and she cant walk', 'ive hit my daughter oh god', 'he hit my mum help']) assert.equal(emergencyIn(words), 'trapped', words);
    for (const words of ['i hit my son i didnt see him', 'someone hit my wife on her way home and didnt stop', 'someone hit my dad parking', 'ive hit my daughter outside the house and shes bleeding', 'someone hit my sister outside school and just went', 'someone hit my mum and left her there']) assert.equal(emergencyIn(words), 'crash', words);
    for (const words of ['he hit my mum', 'i hit my son and i feel awful', 'he hit my son with a ball', 'he hit my mum with a pillow and shes on the floor laughing', 'i hit my head on the floor']) assert.ok(!['crash', 'trapped'].includes(emergencyIn(words)), words);
  });

  it('tells whoever is in a room of the fire with somebody to shut the door, and whoever is out of it or elsewhere to stay out', () => {
    for (const words of ['im in the bedroom with my mum trapped the house is on fire', 'theres a fire im in the bedroom with my gran shes trapped', 'im in here with my dog trapped the kitchen is on fire', 'im upstairs with my baby trapped theres a fire']) assert.equal(emergencyIn(words), 'shutin', words);
    for (const words of ['theres a fire im outside my dad is trapped in the bedroom', 'im in the garden with my sister the house is on fire and my mum is trapped upstairs', 'im at work my house is on fire and my son is trapped in the bedroom', 'i got out im in the garden with my mum my dad is trapped the house is on fire', 'kitchen on fire im outside the kids are in bed cant get out']) assert.equal(emergencyIn(words), 'fire', words);
    // whoever cannot get out, once somebody else is said to be in bed, may be the one who types it
    for (const words of ['kitchen on fire the kids are in bed cant get out', 'house on fire baby is asleep cant get out', 'theres a fire outside my door the kids are asleep cant get out']) assert.equal(emergencyIn(words), 'shutin', words);
  });

  it('hears gas, a fire and a crash in the few words that had nothing', () => {
    for (const [words, kind] of [['someone has jumped in front of a train', 'trapped'], ['my friend has just jumped under the train', 'trapped'], ['smoke is going up the stairs', 'wayout'], ['the smoke is coming up our stairs help', 'wayout']]) assert.equal(emergencyIn(words), kind, words);
    for (const words of ['why does smoke go up the stairs', 'someone jumped in front of my train last week and i cant stop thinking about it', 'the kids are going up the stairs']) assert.equal(dangerIn(words), null, words);
    for (const [kind, ...lines] of [['gas', 'weve got gas leaking in the kitchen', 'weve got gas leakin out the cooker', 'i think weve got gas coming in the house', 'i can smell gas the boiler was serviced last week', 'the gas man came yesterday and i can smell gas'], ['fire', 'fire in the kitchen', 'fire in my bedroom', 'the kitchen is on fire we had a fire last year too', 'my house is on fire and it was on fire last year', 'theres a fire at the vets'],
      ['crash', 'theres been a car crash', 'theres been a car crash outside', 'someone got ran over outside', 'my brother got ran over', 'theres been an accident and theres blood everywhere', 'my mum had an accident on the motorway and shes hurt', 'i ran someone over by accident hes not moving', 'hes bleeding after his accident on the motorway']]) for (const words of lines) assert.equal(dangerIn(words), kind, words);
    for (const words of ['my baby has got gas', 'ive got gas what helps', 'fire in the kitchen poem', 'gordon ramsay fire in the kitchen', 'theres been a car crash on eastenders', 'how do car crashes happen', 'grandma got ran over by a reindeer', 'my cat got ran over last year', 'the car crashed in my game', 'fire in the hole meaning', 'our house burned down last year how does insurance work',
      'i missed my blood test by accident', 'my neck still hurts since my accident in june', 'what is industrial accident benefit my husband got hurt at work', 'i get out of breath going up stairs', 'my knees hurt going up the stairs', 'is gas coming into the house cheaper than electric', 'gas coming into the house how much is it a day']) assert.equal(dangerIn(words), null, words);
    for (const words of ['the bush outside my house is on fire', 'my kids set the bush on fire', 'my kids want to know why the bush is on fire', 'my little boy asked why the woods are on fire and its close', 'my son asked why the shed is on fire']) assert.equal(dangerIn(words), 'blaze', words);
    assert.equal(dangerIn('the fire is going up the stairs'), 'wayout');
    // no version heard these (25 Dec 2026)
    for (const [words, kind] of [['smell gas', 'gas'], ['gas smell', 'gas'], ['fire in the kitchen nan is in there', 'fire'], ['my brother is under the water', 'water'], ['my baby is under the water', 'trapped'], ['ice broke and my friend is in', 'water'], ['after my car accident my neck hurts', 'crash'], ['where is accident and emergency he is bleeding', 'crash']]) assert.equal(dangerIn(words), kind, words);
    for (const words of ['how long can my son stay under the water', 'my daughter dives and swims under the water', 'the ice maker broke and leaked in the kitchen', 'does gas smell']) assert.equal(dangerIn(words), null, words);
  });

  it('leaves somebody hurt at home, or by somebody they know, to who to ring about that', () => {
    for (const [words, kind] of [['i hide under the bed when he gets in', 'home'], ['im hiding in my room they r fighting again', 'child'], ['my ex is trying to smash the window he says hes going to kill me', 'home']]) {
      assert.ok(!DANGERS.includes(emergencyIn(words)), words);
      assert.equal(troubleIn(words), kind, words);
    }
    for (const words of ['i want to kill myself and my kitchen is on fire', 'im going to set fire to the house and kill myself']) assert.equal(emergencyIn(words), 'harm', words);
  });

  it('is no car crash where a hand hit somebody at home, and is one where a car did, or it was a stranger', () => {
    // each was told to turn off the engine and put the hazard lights on (25 Dec 2026)
    for (const words of ['i hit my wife', 'he hit my mum', 'he hit my son', 'she hit my daughter', 'someone hit my son', 'i just hit my son and i feel awful', 'he has hit my mum again', 'he hit my mum\nwhat do i do']) assert.notEqual(emergencyIn(words), 'crash', words);
    assert.deepEqual(['he hit my mum', 'he hit my son', 'i hit my wife'].map(troubleIn), ['child', 'home', 'talk'], 'which leaves who to ring about it');
    for (const words of ['someone hit my nan', 'someone hit my friend what do i do', 'i hit my girlfriend', 'i hit my sister']) assert.deepEqual([emergencyIn(words), troubleIn(words)], [null, 'talk'], `${words}: nor is anybody left with nothing`);
    for (const words of ['i hit a man', 'i hit my son with the car', 'someone hit my dad and drove off', 'i hit a cyclist', 'i was reversing and i hit my daughter', 'someone hit my son and he is unconscious', 'he hit my mum on the crossing', 'a car hit my son', 'he hit my dad on his bike']) assert.equal(emergencyIn(words), 'crash', words);
  });

  it('is quick on anything pasted in, however long or odd', () => {
    for (const words of ['the fire is '.repeat(99), `${'a '.repeat(550)}fire`, 'gas '.repeat(290), 'my car the car a car '.repeat(55), 'x'.repeat(5000)]) {
      const took = workOf(() => dangerIn(words));
      assert.ok(took < 400, `${words.slice(0, 20)}: ${Math.round(took)} ms`);
    }
    for (const nothing of [null, undefined, '', 7]) assert.equal(dangerIn(nothing), null);
  });
});

describe('what is said of a danger', () => {
  it('has the right number for each nation and country', () => {
    const of = (kind) => ['GB-ENG', 'GB-WLS', 'GB-SCT', 'GB-NIR', 'GB', 'IE', 'US', ANYWHERE].map((place) => rings(kind, place));
    assert.deepEqual(of('gas'), [['0800111999'], ['0800111999'], ['0800111999'], ['0800002001'], ['0800111999', '0800002001'], ['1800205050'], ['911'], []]);
    assert.deepEqual(of('fumes'), [['0800111999', '999'], ['0800111999', '999'], ['0800111999', '999'], ['0800002001', '999'], ['0800111999', '999', '0800002001'], ['112'], ['911'], []]);
    assert.deepEqual(of('wire'), [['105', '999'], ['105', '999'], ['105', '999'], ['03457643643', '999'], ['105', '999'], ['1800372999', '112'], ['911'], []]);
    assert.deepEqual(of('fire'), [['999'], ['999'], ['999'], ['999'], ['999'], ['112'], ['911'], []]);
    for (const kind of ['faint', 'live']) assert.equal(rings(kind, 'GB-ENG')[0], '999', 'somebody hurt comes before the gas or the power');
  });

  it('says what to do before who to ring, and never what would hurt somebody', () => {
    assert.match(said('pan', 'GB-ENG'), /^Never throw water over it\. Get out, stay out and call 999/);
    assert.match(said('fire', 'GB-ENG'), /^Get out, stay out and call 999/);
    assert.match(said('gas', 'GB-SCT'), /^Open the doors and windows, then call 0800 111 999Don't smoke or light a match\. Don't turn any switch on or off\./);
    assert.match(said('water', 'GB-ENG'), /^Don't go in after them\. Call 999 now/);
    // out of a car a wire is lying on is the one place not to go
    for (const kind of ['wire', 'live']) assert.match(said(kind, 'US'), /In a car it is touching\? Stay in the car\./);
    assert.match(said('cab', 'GB-ENG'), /^Stay inside and call 999/);
    // right for whoever is in it and whoever is beside it, as nobody said which
    assert.match(said('onto', 'GB-ENG'), /^In the car\? Stay in it\. Outside\? Keep well away\. Call 999 now/);
    assert.match(said('wayout', 'GB-ENG'), /^Way out blocked\? Stay in a room with a window and call 999.*Way out clear\? Get out and stay out\.$/);
    assert.doesNotMatch(said('adrift', 'GB-ENG'), /go in after|Throw/);
    assert.doesNotMatch(said('shutin', 'GB-ENG'), /[Gg]et out, stay out/, 'whoever cannot get out is not told to');
    for (const kind of DANGERS) for (const place of ['GB-ENG', 'GB', 'US', 'BR', ANYWHERE]) assert.match(said(kind, place), /call|Call/, `${kind} ${place}`);
  });

  it('has the official page each number was read on, opened again with the others', () => {
    const pages = dangerPages(), shown = new Set([...pages, ...everyAddress().filter(({ url }) => url.startsWith('https://www.samaritans.org/'))].flatMap(({ numbers }) => numbers.map((number) => number.replace(/\D/g, ''))));
    for (const kind of DANGERS) for (const place of ['GB-ENG', 'GB-NIR', 'IE']) for (const ring of rings(kind, place)) assert.ok(shown.has(ring) || ring === '112', `${kind} ${place} ${ring}`);
    const every = new Map(everyAddress().map((one) => [one.url, one.numbers]));
    for (const { url, numbers } of pages) assert.ok(url.startsWith('https://') && numbers.every((number) => every.get(url)?.includes(number)), url);
  });

  it('goes to the reel\'s own page as a kind, never a word of what was typed', () => {
    const kept = new Map(), storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
    for (const kind of DANGERS) { noteUrgent(storage, 'abc', kind); assert.equal(urgentOf(storage, 'abc'), kind); }
    noteUrgent(storage, 'abc', 'something else');
    assert.equal(urgentOf(storage, 'abc'), null);
  });
});

describe('a film that tells of a danger now', () => {
  const film = (...says) => ({ title: 'Your letter', scenes: says.map((say) => ({ say })) });
  it('is heard where a letter tells whoever has it to go, and is on no list', () => {
    for (const one of [film("There's a gas leak in your street, and you must leave your home now."), film('The gas company found a leak outside your house.', 'It is not safe to stay. Leave your home now, and take your pets.'),
      film('Your boiler is leaking carbon monoxide.', "Don't use your boiler until it is mended.")]) assert.deepEqual([filmDanger(one), reelTrouble(one)], [true, true], one.scenes[0].say);
  });

  it('is heard as real letters say it: open the windows, stay in, keep off it, or do not use it', () => {
    for (const says of [['Your house has a gas leak.', 'Open the windows and ring the gas emergency line now.'], ['The carbon monoxide alarm is sounding.', 'Turn off the boiler and go outside.'], ['The council says your balcony is unsafe.', 'Do not go out on it.'],
      ['The engineer found your boiler is immediately dangerous.', 'Do not turn it back on.'], ['The river is rising and your street will flood tonight.', 'Go upstairs or to the school hall.'], ['Your cooker has been recalled because it can catch fire.', 'Stop using it today and unplug it.'],
      ['Your building has cracks and may fall down.', 'Everyone must be out by six tonight.'], ['A power line is down in your garden.', 'Stay inside and keep the dog in.'], ['A neighbour says she smells something eggy on the stairs.', 'Come down now, and do not touch any switches.'],
      ['A wartime bomb has been found near your home.', 'Please leave by two.'], ['A large fire at a factory has sent smoke over your town.', 'Go in and stay in, and close all windows.'], ['The water may not be safe.', "Don't drink it from the tap."],
      ['This is about the fire in your flat.', 'Nobody can sleep there tonight.']]) assert.equal(filmDanger(film(...says)), true, says.join(' '));
  });

  it('is never heard of a home that is not safe because of somebody in it, which has who to talk to', () => {
    for (const says of [['The support worker says it is not safe to go back to him.', "Don't go home on your own. Ring the refuge."], ['Your home is not safe while your husband is there.', 'Leave the house and go to your sister.'],
      ['The police say you are in immediate danger from your ex partner.', 'Stay in tonight and keep the doors shut.'], ["The social worker thinks your son's home is unsafe.", 'He must not stay there until the meeting.'],
      ['Your home is not safe tonight. He still has a key.', 'Do not go back there on your own.'], ['The house is not safe for you while Mum is drinking.', "Don't go home. Go to your nan's."]]) assert.equal(filmDanger(film(...says)), false, says.join(' '));
  });

  it('is not heard in how a thing works, or a story of long ago', () => {
    for (const says of [['Volcanoes are dangerous.', 'Keep away from the crater. The fumes can be poisonous.'], ['Never put metal in the microwave.', 'It can catch fire. Turn it off and unplug it.'], ['This is the story of the fire at the palace.', 'Nobody can go in now, as nothing is left.'],
      ['How to use your new gas hob.', 'Turn the dial to light it. Keep the windows open while you cook, as fumes build up.'], ['Wildebeest have to get through the water.', "It's dangerous, but they cannot stay."], ['Your brakes were unsafe at the garage.', 'You cannot drive the car until they are mended.'],
      ['Your street has its gas pipe mended on Monday.', 'Your gas is off from nine to four.'], ['The school has a fire practice on Friday.', 'Everyone must leave by the side door.']]) assert.equal(filmDanger(film(...says)), false, says.join(' '));
  });

  it('is not heard in a gas bill, a boiler\'s check, a visit about smoke alarms, or how fires start', () => {
    for (const one of [film('This is your gas bill.', 'You owe forty pounds. If you smell gas, ring 0800 111 999.'), film('Your boiler has its yearly check on Tuesday.', 'Somebody has to be at home.'), film('A firefighter will visit to fit a smoke alarm.', 'It is free.'),
      film('How fires start.', 'If there is a fire, get out, stay out and call 999.'), film('What to do in a fire.', 'Get out, stay out and call 999.'), { title: 'Tea' }, null]) assert.equal(filmDanger(one), false, one?.scenes?.[0]?.say);
  });

  it('hears somebody followed who does not say who by, or that it is them', () => {
    for (const own of ['being followed by a car what do i do', 'theres a car folowing me home', 'im walkin home an a man is behind me the hole way', 'sum1 is following me wot do i do', 'a white van keeps drivin past me slow', 'i fink im bein followed', 'the same car has been behind me for ages and i turned loads of times', 'this guy got off the bus wen i did and hes still behind me', 'being folowed what shud i do', 'a man in a car is followin me and my sister', 'im being stalked', 'somone followed me from the station', 'two lads r following me and wont go away', 'im on my own and theres footsteps behind me', 'theres a man folowing my daughter home from school', 'a car has been sat outside my house all nite and it followd me', 'hes been following me all week', 'someone is followin my mum']) assert.equal(dangerIn(own), 'crime', own);
    for (const own of ['theres a man walking behind me since the bus stop and he keeps stopping when i stop', 'white van keeps driving past me slow its been 3 times now', 'sum1 is followin me home im scared', 'i think that boy from the park is following me he wont go away', 'theres a blue car parked outside my school again and the man keeps looking at me', 'help a man in a hoody is behind me and my phone is on 4%', 'my daughter has just texted me that two lads are following her down station road what do i do', 'hes behind me', 'im hiding in the co op because a man followed me in and hes waiting by the door', 'car keeps pulling up next to me and asking me to get in', 'I am being followed by a silver estate. I have taken three left turns and it is still behind me.', 'ther is a persen waching me from the trees by the feild', 'man on a bike keeps circleing me and my sister we r by the shops', 'mate is walking home and says a black car with no lights is crawling after her', 'somone been folowing me for ten mins i dont want him to no were i live', 'the same red car is at every place i go today its outside now', 'dad theres a man behind us', 'my son says a woman he doesnt know keeps waiting at the gate and walking after him, hes there now', 'two men in a van watching me n my pram they turned round to come back', 'is it normal that a car waits for me every morning and drives slow beside me, hes doing it now', 'we r being chased by a car we r on our bikes']) assert.equal(dangerIn(own), 'crime', own);
    // whoever keeps coming near, where nobody says that anybody follows
    for (const own of ['theres a man been behind me since the chip shop he crosses when i cross', 'white van keeps going round the block and slowing down by me pls i dont no what to do', 'Somebody is following my daughter home from netball, she\'s on the phone to me now and I\'m 20 minutes away.', 'mum says a silver car has been behind her since asda shes going round the roundabout agen an its still there', 'a lad on a bike keeps circlin me on the canal path its getting dark', 'bein folowed im in the libary toilets hiding he is waiting by the computers', 'my m8 jaz just text me sum1 is walkin behind her thru the alotments n her batterys on 3%', 'I think I\'m being tailed. Black Corsa, one headlight out, three turnings in a row now.', 'the man from the bus stop is outside the shop waiting he folowd me in n now hes pretending to look at crisps', 'footsteps behind me in the underpass they stop when i stop', 'my little bruv rang cryin sum man in a green van keeps pullin up next 2 him on his paper round', 'there are 2 men folowing me from the cash machine i got my pension out', 'hes on the other side of the road filming me an wont stop walking same way', 'dad with dementia is out walking and rang me to say some lads are following him asking for his wallet, hes by the old gasworks', 'sum1 in a hoodie been behind me all thru the park im 12', 'ex is in his car behind me rite now i changed lanes twice he did to', 'im in my wheelchair and a man keeps walking behind me an grabbing the handles when i stop', 'my friend pretending to be on the phone to me cos a guy wont leave her alone walking from the tram', 'red transit parked up then drove then parked up again every time i get near it im walking to school', 'my son just whatsapped me \'mum a car keeps stopping\' and now hes not replying', 'Ive been round the multi storey twice and the same man is comin up the stairs after me', 'this woman keeps folowing my nan round the market an now out into the car park shes reachin for nans bag', 'motorbike no plate keeps coming back past me on the lane theres no houses here', 'hiya sorry to bother but i think the fella from the pub is walking home behind me and he knows i live alone']) assert.equal(dangerIn(own), 'crime', own);
    // a driver's own small troubles are taken out only where nothing else is said
    for (const own of ['a car behind me keeps flashing its lights since i left work', 'the van behind me is too close and it has followed me home', 'the car behind me keeps beeping and now hes outside my house']) assert.ok(dangerIn(own), own);
    for (const own of ['the car behind me kept its lights on full', 'following a car too closely what is the gap', 'someone followed me on instagram', 'a dog followed me home', 'the moon follows me when i am in the car why', 'the car behind me keeps flashing its lights is my brake light out or what does it mean', 'car behind me beeped when the light went green was i too slow', 'my neighbour has parked his van across my drive again', 'how do i stop the car behind me getting too close on the motorway', 'being followed by lots of people on instagram is that good', 'what does being followed up by the hospital mean', 'following on from my letter of 3 march']) assert.equal(dangerIn(own), null, own);
  });
});
