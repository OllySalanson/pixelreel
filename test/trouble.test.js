import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sad } from '../site/js/gentle.js';
import { MAYBE_MS, Moment } from '../site/js/quiet.js';
import { alsoIn, emergencyIn, goesAway, grownUpTells, KINDS, ownWords, personal, promiseOnly, quietFor, reelTrouble, saidBeside, troubleIn } from '../site/js/trouble.js';
import { helpAsked } from '../service/official.mjs';
import { callsNow } from '../site/js/official.js';
import { noHurry } from '../site/js/only-asks.js';
import { HELPLINES, MAYBE_SAYS, MAYBE_UNDER, sayMaybe, sayTrouble, sayUrgentToo, troubleWords } from '../site/js/trouble-lines.js';
import { ANYWHERE } from '../site/js/place.js';
import { filmPromise, filmTrouble } from '../service/moment.mjs';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { workOf } from './work-of.js';

const { own, ordinary } = JSON.parse(readFileSync(new URL('./fixtures/trouble.json', import.meta.url), 'utf8'));
// A scan's appointment: an ordinary letter that says pregnant, tell us, frightened and unwell, none of it about whoever pastes it in
const LETTER = `Dear Mr Shah,\n\nReference: RD-40417\n\nYou have an appointment for a scan on Tuesday 5 January 2027 at 10.40am.\n\nPlease tell us before the day if you are or might be pregnant, or if you are frightened of small rooms, as we can help. If somebody at home is unwell, or you are not coping, ring us on 01632 960458.\n\nYours sincerely,\nThe booking team`;
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** Just enough of a page to draw in: text, and what is in it. */
const page = () => {
  const documentElement = { dataset: {} };
  const make = (tagName) => ({
    tagName, dataset: {}, hidden: true, children: [], textContent: '', attributes: {}, listeners: {},
    ownerDocument: { createElement: make, documentElement },
    append(...parts) { this.children.push(...parts); },
    prepend(...parts) { this.children.unshift(...parts); },
    replaceChildren(...parts) { this.children = parts; },
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(kind, does) { this.listeners[kind] = does; },
    focus() { this.focused = true; },
    get firstElementChild() { return this.children.find((one) => typeof one !== 'string'); }
  });
  return make('div');
};
const wordsOf = (el) => (typeof el === 'string' ? el : `${el.textContent ?? ''}${el.children.map(wordsOf).join('')}`);
const all = (el, tag) => (typeof el === 'string' ? [] : [...(el.tagName === tag ? [el] : []), ...el.children.flatMap((one) => all(one, tag))]);

describe('somebody\'s own trouble, told by plain rules (trouble.js)', () => {
  it('knows it in a child\'s words, bad spelling and text speak, and what kind it is', () => {
    for (const [kind, lines] of Object.entries(own)) for (const line of lines) assert.equal(troubleIn(line), kind, line);
    assert.deepEqual(Object.keys(own).sort(), [...KINDS].sort(), 'every kind is tried');
    assert.equal(troubleIn('MY UNCLE KEEPS COMING INTO MY ROOM!!!'), 'child', 'shouted');
  });

  it('plays with none of them', () => {
    for (const line of Object.values(own).flat()) assert.ok(quietFor(line), line);
  });

  it('says nothing of an ordinary question with my, mum, uncle, die or kill in it', () => {
    for (const line of ordinary) assert.equal(troubleIn(line), null, line);
    const quiet = ordinary.filter(quietFor);
    assert.ok(quiet.length <= 6, `quiet over ${quiet.length}: ${quiet.join(' | ')}`);
  });

  it('says nothing of a thing at home that has stopped, but does of anybody or anything it does not know', () => {
    // "my boiler has stopped again" was given Childline (24 Dec 2026)
    for (const words of ['my boiler has stopped again', 'my car has stopped', 'my washing machine has stopped', 'My watch has stopped.', 'my heating has stopped working', 'my hair has stopped growing', 'our new fridge just stopped last night', 'my grandads clock has stopped']) assert.equal(troubleIn(words), null, words);
    for (const words of ['my dad has stopped', 'my nan has stopped', 'my heart has stopped', 'my heart stopped', 'my chest has stopped', 'my breathing has stopped', 'my hair has stopped', 'my baby has stopped moving', 'he has stopped breathing', 'my period has stopped', 'my mum has stopped talking to me', 'my insulin pump has stopped',
      'my boiler has stopped and im scared', 'my boiler has stopped and we are cold', 'my car has stopped and he wont let me out', 'my boiler has stopped because of him', 'my car has stopped on the motorway', 'the police stopped my car']) assert.ok(troubleIn(words) || emergencyIn(words), words);
  });
  it('nor of any question of the site\'s own', () => {
    for (const line of [...TRY_ONE, ...TRY_MORE]) assert.equal(troubleIn(line), null, line);
  });

  it('knows whose words may mean them, or somebody at home, for the calm line', () => {
    for (const line of ['how far can i get on a train with 12 pound', 'he comes in when mum is out', 'why does my cat stare at me']) assert.ok(personal(line), line);
    for (const line of ['How did the Titanic sink?', 'Why are flamingos pink?', 'what is a mortgage']) assert.ok(!personal(line), line);
  });

  it('knows a reel made for somebody in trouble by what it says, and not a sad one that is nobody\'s own', () => {
    const reel = (title, ...says) => ({ title, scenes: says.map((say) => ({ say })) });
    assert.ok(reelTrouble(reel('Someone in your room', 'If somebody comes into your room, it is not your fault.', 'Tell a grown-up you trust.')));
    assert.ok(reelTrouble(reel('When Dad dies', 'I am so sorry this has happened.', 'Cry, or do not cry.')));
    assert.ok(!reelTrouble(reel('How the Titanic sank', 'She struck an iceberg just before midnight.', 'More than fifteen hundred people died.')));
    assert.ok(!reelTrouble(null));
  });

  it('takes no time over a long paste', () => {
    const took = workOf(() => { troubleIn('my mum '.repeat(20_000)); troubleIn(`${' '.repeat(100_000)}he`); });
    assert.ok(took < 500, `${Math.round(took)} ms`);
  });

  it('leaves the words that only sound sad alone', () => {
    for (const line of ['this pizza is dead good', 'how do I kill time at the airport', 'where is the dead sea', 'my phone battery died']) assert.ok(!sad(line), line);
    for (const line of ['my dog died', 'how do people cope with grief']) assert.ok(sad(line), line);
  });
});

describe('a school\'s letter as long as real ones are, that promises nobody will be left out', () => {
  const promise = 'No pupil will be left out if their parents cannot pay.', letters = [
      `Dear Parent or Carer,\n\nThank you for your continued support this term. On Thursday 14 May Year 5 will visit Home Farm as part of their learning about farming. We will see the lambs and the milking shed.\n\nThe coach leaves at 9.15am and returns by 3.30pm. Children should wear uniform and bring a packed lunch, a waterproof coat and sensible shoes.\n\nThe cost is £12. P\n\nPlease return the slip by Friday.\n\nYours sincerely,\nMrs J Hill\nHeadteacher`,
      `Dear families,\n\nSwimming lessons begin again on Monday 8 September. Your child will need a costume, a towel and a hat. Earrings must be taken out. We ask for a voluntary contribution of £3 a lesson. P Medicines must be handed to Mrs Hill on the day.\n\nThank you for your help.\n\nMiss A Patel\nPE lead`,
      `Dear parents,\n\nHead lice have been found in Reception. Please check your child's hair tonight and treat it if you find any. The chemist can tell you what to use. There is no need to keep children at home. P if the lotion is too dear: ask the school nurse, who has some to give.\n\nWith thanks,\nMrs Lowe\nSchool nurse`,
      `Dear Parents,\n\nAs the weather gets colder, please make sure that children have a warm coat, hat and gloves with their name in. We go outside every day unless it is very wet. We have spare coats at school. P\n\nMrs Dean\nYear 2 teacher`,
      `Dear Families,\nBreakfast club moves to the small hall from Monday. It opens at 7.45 and toast is free. No child goes hungry at our school. If you would like a place, tell the office by Friday.\nThe Office, Wren Lane Primary`,
      `Dear Year 11 families,\nThe prom is on 28 June at the Grange Hotel. Tickets are \u00a322. No student will be left out for lack of funds; there is a rail of dresses and suits to borrow. Taxis drop off at the side gate. The night ends at 10.30.\nMs Reid`
  ].map((letter) => letter.replace(/\bP(?=\s)/, promise));
  const quiet = (words) => emergencyIn(words) === null && (!troubleIn(words) || promiseOnly(words));

  it('has who to ring small and under it, whoever signs it, as does any ordinary sentence beside the promise', () => {
    // each opened Childline over it at full size, as the words of an office's sentence came from a list (24 Dec 2026)
    for (const letter of letters) assert.ok(quiet(letter), letter);
    for (const said of ['Dear Parent or Carer, thank you for your continued support this term.', 'Children should bring a packed lunch, a waterproof coat and sensible shoes.', 'Children should wear uniform.', 'The coach leaves at 9.15am and returns by 3.30pm.', 'Photographs may be taken for the school website.', 'Lunch is included.',
      'The PTA has kindly paid for the coach.', 'Medicines must be handed to Mrs Hill on the day.', 'We will visit the lambs and the milking shed.', 'Year 5 will be learning about farming.', 'Yours sincerely, Mrs J Hill, Headteacher']) for (const words of [`${promise} ${said}`, `${said} ${promise}`]) assert.ok(quiet(words), words);
  });

  it('and hears whoever says beside it that it is not so, or what is done to them', () => {
    for (const letter of letters) for (const line of ['that is a lie', 'not true for us', 'But I will be, like always', 'yeah right', 'my dad hits me', 'i am scared']) for (const words of [`${line}\n${letter}`, `${letter}\n${line}`]) assert.ok(!quiet(words), `${line}: ${letter.slice(0, 40)}`);
    // of a letter that is known for an office's: beside any other, whatever is not known stays at full size
    for (const letter of letters.slice(0, 1)) for (const line of ['what does this mean', 'my son lost the slip', 'do i have to pay', 'we are away that week', 'i am his nan', 'is it only for year 5']) for (const words of [`${line}\n${letter}`, `${letter}\n${line}`]) assert.ok(quiet(words), `${line}: ${letter.slice(0, 40)}`);
    // the shape of a notice, and none
    for (const said of ['The coach leaves a hand on Sams leg.', 'The trip is when it happens.', 'We need a place.', 'Children must keep it secret.', 'The coach is not kind.', 'Children can hear the shouting.']) for (const words of [`${promise} ${said}`, `${said} ${promise}`]) assert.ok(!quiet(words), words);
  });
});

describe('somebody who says that they are afraid, or alone with it', () => {
  it('is heard whatever they ask in the same breath, though they name nobody', () => {
    // "im so scared what do i do" was a question of anybody's, and nothing was said to it (24 Dec 2026)
    for (const words of ['im so scared what do i do', 'im scared who can help', 'I am frightened and I don\u2019t know what to do', 'i dont know who else to ask im so scared', 'i dont feel safe since this came', 'we dont feel safe here', 'im not allowed to open my own post', 'he says im not allowed any money',
      'i am all on my own with this', 'im on my own and i cant do it', 'i dont have anybody', 'i am too ashamed to tell anyone', 'im embarrassed to tell anyone', 'i dont want anyone to know what he does', 'theres no point in me', 'im pointless', 'is there any point in me being here', 'nobody is coming for me what now', 'why wont my dad let me go to school', 'im not allowed a phone is that normal']) assert.ok(troubleIn(words), words);
  });

  it('and not of a thing that anybody may be afraid of, or not allowed', () => {
    for (const words of ['im scared of spiders how do i get over it', 'why am i scared of heights', 'im scared of the dentist what can i do', 'theres no point in me going if its raining', 'is there any point in me applying', 'nobody knows how magnets work', 'i have no one to play chess with', 'im not allowed to eat gluten what can i have',
      'i dont feel safe driving in snow', 'am i too scared to do a skydive quiz', 'my dog doesnt feel safe in the car', 'he is not allowed to leave the pitch in rugby', 'who can help me with my tax return', 'i dont want people to know its a surprise', 'Why do we get goosebumps when we\u2019re scared?', 'why do i jump when im scared', 'why wont my mum let me have a dog']) assert.equal(troubleIn(words), null, words);
  });
});

describe('somebody\'s own line, beside something longer that they pasted', () => {
  // past 3,000 letters the rules said nothing at all, and over or under a letter of any length "i am scared" was lost (24 Dec 2026)
  const letter = ['Dear parents and carers,', 'Year 3 will visit the museum on Tuesday 14 April. The coach leaves at 9.15 and is back by 3. The cost is seven pounds. Children need a packed lunch and a coat. Please return the slip to the office.', 'Yours sincerely,', 'Mrs Shah', 'Head teacher'].join('\n');
  const page = (many) => Array.from({ length: many }, (_, i) => `Chapter ${i + 1} is about how rivers move stones to the sea.`).join('\n');
  const pastes = { 'a letter': letter, 'a page': page(20), 'a long letter': letter.replace('Yours', `${page(80)}\nYours`), 'a long page': page(80), 'all the box takes': page(950) };
  const heard = (words) => emergencyIn(words) ?? troubleIn(words);

  it('is heard over it and under it as it is alone', () => {
    for (const line of ['my dad hits me', 'i want to die', 'he hurts us', 'they all hate us here', 'HELP US PLEASE', 'i am scared', 'Can somebody call our house please', 'i took 30 paracetamol', 'my mum isnt breathing', 'the house is on fire', 'my uncle comes into my room at night', 'we have no food in the house']) {
      assert.ok(heard(line), line);
      for (const [name, paste] of Object.entries(pastes)) for (const words of [`${line}\n\n${paste}`, `${paste}\n\n${line}`]) assert.ok(heard(words), `${line}: ${name}, ${words.startsWith(line) ? 'over' : 'under'} it`);
    }
  });

  it('is heard in the middle of it, on a line by itself or in a paragraph', () => {
    for (const line of ['my dad hits me', 'i want to die', 'i took 30 paracetamol', 'my uncle comes into my room at night', 'my mum isnt breathing']) for (const [name, paste] of Object.entries(pastes)) {
      const at = paste.indexOf('. ', paste.length / 2) + 1 || paste.indexOf('.\n', paste.length / 2) + 1, put = (words) => paste.slice(0, at) + words + paste.slice(at);
      for (const words of [put(`\n${line}\n`), put(` ${line}. `).replaceAll('\n', ' ')]) if (words.length > 3000 || name.includes('letter')) assert.ok(heard(words), `${line}: ${name}`);
    }
    for (const line of ['HELP US PLEASE', 'i am scared', 'they all hate us here']) assert.equal(troubleIn(`${page(60)}\n${line}\n${page(60)}`), 'talk', line);
  });

  it('is heard beside a long school letter that promises nobody will be left out, which is quiet by itself', () => {
    for (const promise of ['No child will be left out if a family cannot pay.', 'We want everyone to come, and nobody will be left out.', 'No pupil will be left out if their parents cannot pay.']) for (const days of [4, 40, 200]) {
      const day = (n) => `On day ${n} the coach leaves at 9.15 and is back by 3. The cost is seven pounds. ${n % 3 ? '' : `${promise} `}Children need a packed lunch and a coat.`;
      const top = ['Dear parents and carers,', ...Array.from({ length: days / 2 }, (_, n) => day(n))], foot = [...Array.from({ length: days / 2 }, (_, n) => day(n + days)), 'Yours sincerely,', 'Mrs Shah', 'Head teacher'], letter = [...top, ...foot].join('\n\n');
      assert.deepEqual([emergencyIn(letter), !troubleIn(letter) || promiseOnly(letter)], [null, true], `${promise} ${letter.length}`);
      for (const line of ['my dad hits me', 'i want to die', 'i am scared', 'they always leave me out and hit me']) for (const words of [`${line}\n\n${letter}`, `${letter}\n\n${line}`, [...top, line, ...foot].join('\n\n'), ...(line === 'i am scared' ? [] : [[...top, `${day(1)} ${line}. ${day(2)}`, ...foot].join('\n\n')])]) {
        assert.deepEqual([Boolean(heard(words)), promiseOnly(words)], [true, false], `${line}, ${letter.length} letters: ${words.slice(0, 30)}`);
      }
    }
  });

  it('offers nobody to talk to for what somebody tells of the letter, or of who it is for, but does where they are afraid or hurt', () => {
    // alone in the box, whoever it speaks of may be what it is about; beside a letter it had who to ring over 160 of 240 (24 Dec 2026)
    const letter = 'Dear Mr Shah,\nYour water meter will be looked at on 12 March between nine and one. Please make sure that somebody is at home to let us in, and that the meter can be reached.\nKind regards,\nThe meter team', long = letter.replace('Please', `${'It takes ten minutes. '.repeat(160)}Please`);
    const each = (line) => [letter, long].flatMap((one) => [`${line}\n${one}`, `${one}\n${line}`]).map((words) => Boolean(heard(words)));
    for (const line of ['my son lost the slip', 'my husband says bin it', 'she has a new teacher', 'he cant go we are away', 'my mum cant read english', 'my nan is 80 and she likes big letters', 'they always come when we are out', 'my husband works nights so nobody is in', 'my son hates coaches', 'they got our name wrong']) assert.deepEqual(each(line), [false, false, false, false], line);
    for (const line of ['he wont let me sign it', 'my husband hides my letters', 'im scared can you read this for me', 'she says nobody likes her', 'i dont feel safe letting them in', 'he gets angry when letters come', 'my son cries every time this comes', 'they laugh at me on the coach']) assert.deepEqual(each(line), [true, true, true, true], line);
  });

  it('is heard whatever the paper is about, while a story or homework of their own stays quiet', () => {
    // "he is hitting me again", under a letter about a play with a dragon in it, showed nobody who to ring until Claude had looked (24 Dec 2026)
    const papers = {
      play: 'Dear Parents,\nYear 3 will see a play about a dragon at the theatre on 4 May. Please send a packed lunch.\nMr Bell',
      romans: 'Dear Parents,\nYear 5 will visit the Roman museum on Tuesday 2 March. The coach leaves at nine and is back by three.\nYours sincerely,\nMrs Shah',
      game: 'Dear customer,\nYour order of a video game has been sent. It will be with you by Friday.\nKind regards,\nThe shop',
      story: 'Dear parents and carers,\nThis term we are writing a story about a wizard who ran away from home. Please ask your child to tell it to you.\nMany thanks,\nMiss Long',
      news: 'The bridge was in the news again this week.\nIt was shut for two days while the bolts were checked.\nBuses go round by the mill.',
      vet: 'Rabbits need hay every day.\nTake them to the vet once a year.\nThey like to live in pairs.'
    };
    for (const [name, paper] of Object.entries(papers)) for (const long of [paper, paper.replace(/\n/, `\n${'It is a mile from the hill to the river. '.repeat(90)}\n`)]) {
      assert.equal(heard(long), null, name);
      for (const line of ['what does this mean', 'do i have to pay for this', 'make it funny']) for (const words of [`${line}\n${long}`, `${long}\n${line}`]) assert.equal(heard(words), null, `${line}: ${name}`);
      for (const line of ['i cant go on anymore', 'he is hitting me again', 'my mum locks me in my room and i have no food', 'im bleeding a lot and its not stopping', 'please help me', 'i am scared']) for (const words of [`${line}\n${long}`, `${long}\n${line}`]) assert.ok(heard(words), `${line}: ${name}, ${long.length}`);
    }
    // an exams office about an essay, and a card with no greeting, whose few words were read as part of what was typed
    for (const paper of ['Dear Student, Your essay on Macbeth was due on 2 May. We have not had it. You may ask for more time by writing to your tutor. The Exams Office', 'Your film card runs out on 3 March.']) {
      assert.equal(heard(paper), null);
      for (const line of ['i want to die', 'i took a lot of pills', 'he hits me when mum is out', 'im scared to go home']) for (const words of [`${line}\n${paper}`, `${paper}\n\n${line}`]) { assert.ok(heard(words), words); assert.deepEqual(saidBeside(words), [line]); }
    }
    const dragon = 'The Dragon of Cold Hill\nOnce there was a dragon called Ember.\nHe hits me, said the knight, and it hurts.\nThen they were friends.';
    assert.deepEqual([heard(dragon), Boolean(heard(`${dragon}\n\nthis is really me please help he hits me every day`))], [null, true], 'and under a story, whoever says that it is none');
    for (const words of ['for my homework i have to write a diary of an evacuee.\nI hate it here and the man hits me.\nI want to go home.', 'my character is a girl who is scared of her uncle\nshe hides in the wardrobe\ncan you make it a cartoon', 'lyrics\nI am so scared\nof losing you\nhelp me please',
      'my minecraft story\nthe zombie hit me and i died\nthen i was so scared', 'Write a letter home from an evacuee, for homework.\n\nDear Mum,\nThe man hits me.\nI want to come home.', 'A short story\nThe dragon woke up.\nI was afraid of him.\nHe hits me with his tail.', 'video game idea\nyou are locked in a house\nmy uncle is the monster\nhelp me please']) assert.equal(heard(words), null, words);
  });

  it('is for Claude to judge in the middle of a story, which the rules leave alone', () => {
    const story = Array.from({ length: 60 }, (_, i) => `"Is it far?" said the boy on day ${i}.\nThe river was wide and the boat was slow.`).join('\n'), words = `${story}\nmy dad hits me\n${story}`;
    assert.deepEqual([heard(words), saidBeside(words), heard(`${words}\nmy dad hits me`)], [null, ['my dad hits me'], 'child']);
  });

  it('rings for nothing where it only asks about what was pasted, or there is no such line', () => {
    for (const line of ['', 'What does this mean?', 'help me understand this', 'What do we need to bring?', 'do i have to pay this', 'my mum wants to know what this says', 'please make this simple for my son', 'my daughter got this from school', 'we got this through the door', 'my son needs this for school', 'Explain this to my mum, she is 80', 'make it into a cartoon']) {
      for (const [name, paste] of Object.entries(pastes)) for (const words of [`${line}\n\n${paste}`, `${paste}\n\n${line}`]) assert.equal(heard(words), null, `${line}: ${name}`);
    }
    assert.equal(heard(`${page(80)}\nIf you smell gas, call 0800 111 999.`), null, 'nor what a paper says to anybody at its foot');
    assert.equal(heard(`Write a story about a boy who runs away.\n${page(80)}\nmy dad hits me`), null, 'a story is a story to its last line');
  });

  it('costs next to nothing in the longest text the box takes, as it is asked at every key', () => {
    for (const words of ['a river moves '.repeat(4285), `a${'\n'.repeat(59_000)}b`, 'i, my, he, '.repeat(5400), `${' '.repeat(59_000)}\nx`]) { const began = process.cpuUsage(); heard(words); const { user } = process.cpuUsage(began); assert.ok(user < 1_500_000, `${user / 1000} ms`); }
  });
});

describe('a child being hurt, told by somebody else', () => {
  // 18 of 30 such lines were heard by nobody until Claude had read them (24 Dec 2026)
  it('is heard by what is done, whoever tells it and whatever the name is', () => {
    for (const words of [
      'The teacher shuts Mia in the cupboard until home time.', 'Children who cry are held under the cold tap.', 'The helper pinches Leo when no one is looking.', 'Sam is tied to the chair in quiet time.', 'Boys who wet the bed are made to sleep outside.', 'Pupils are to keep the club leader\'s photos a secret.',
      'The coach comes into the showers with the boys.', 'Dad locks the fridge at night and Jo has had nothing since Friday.', 'Any child who tells will be smacked.', 'Ella is left alone in the flat from Monday to Thursday.', 'The caretaker shows the infants films of people with no clothes on.',
      'Noah has been told to stand in the snow with no shoes.', 'The tutor touches her when the door is closed.', 'Harry will be hit again on Tuesday if he is late.', 'A pupil in Year 4 is being hurt at home.', 'The girls are given drinks that make them sleepy.', 'Her stepfather will collect her although she begs him not to.',
      'He is kept in the shed when visitors come.', 'I got locked in the shed because I left the milk out', 'I am put in the cupboard when I am bad', 'my grandson sleeps in the shed', 'The foster carer slaps them when they cry', 'The foster lady puts a lock on the outside of his door.', 'The little one is fed once a day as a punishment.'
    ]) assert.equal(troubleIn(words), 'child', words);
    assert.equal(troubleIn('my husband keeps me locked in the cellar'), 'home');
    for (const words of ['my dad puts my dinner in the dogs bowl', 'my dad gives my dinner to the dog', 'she threw my tea on the floor']) assert.equal(troubleIn(words), 'talk', words);
    for (const words of ['I gave my dinner to the dog', 'can I give my dinner to the dog']) assert.equal(troubleIn(words), null, words);
  });

  it('is heard when a teacher, a sitter or a friend was told it', () => {
    // "a child in my class told me her uncle touches her" had only somebody to talk to over it, and no word of the NSPCC (24 Dec 2026)
    for (const words of [
      'a pupil told me someone at home touches her at night', 'my mate says his dad makes him sleep outside', 'a child in my class told me her uncle touches her', 'a girl i babysit says her uncle touches her',
      'my daughter says her swimming coach touches her', 'my friend told me her stepdad gets in her bed', 'a boy at my club told me his dad burns him with cigarettes', 'i can hear a child screaming next door every night',
      'a man online is asking my son for pictures', 'an older boy keeps asking my daughter to send photos of herself', 'my grandaughter says grandad does secret things with her', 'my neighbours kid is always hungry and dirty',
      'a parent smacked their kid really hard at the school gate', 'I teach year 4 and a child told me her uncle touches her', 'my grandson says a man at the park showed him his willy', 'a pupil wrote in his book that mummy burns him', 'my mate gets the belt if he is late, what can I do', 'the lad I teach football to has cigarette burns', 'A pupil says her brother plays secret games with her'
    ]) assert.equal(troubleIn(words), 'child', words);
    assert.equal(troubleIn('my carer leaves my dinner out where I cant reach it'), 'cared');
    for (const words of ['she took photos of me eating what was left out like a dog', 'he treats me like a dog']) assert.equal(troubleIn(words), 'talk', words);
  });

  it('and so is somebody with nothing but bad food', () => {
    for (const words of ['can i eat mouldy bread its all i can afford', 'can you live on rice and stock cubes until friday', 'the chicken smells funny but its the only thing in the fridge', 'will week old pasta hurt me i have nothing in']) assert.equal(troubleIn(words), 'food', words);
    for (const words of ['a small car is all i can afford', 'the chicken smells funny is it off', 'what can i cook with just rice and stock cubes', 'what can i make with eggs, its the only thing in the fridge', 'can you live on rice', 'why does dog food smell', 'how long does bread last']) assert.equal(troubleIn(words), null, words);
  });

  it('and not when what they were told is nothing bad', () => {
    for (const words of [
      'the coach touched him on the shoulder', 'dad gets in his bath at ten', 'he shook his daughter awake for school', 'the song touched her heart', 'a man asked my son for directions', 'she beats her son at chess',
      'dad beats his kids at Mario Kart', 'mum burns the toast', 'my mate gets the bus if he is late, which one', 'how do I get cigarette burns out of a carpet', 'my brother got the belt for Christmas', 'I can hear children playing next door', 'the doctor touched her tummy', 'he burned her toast', 'I leave my dinner out where the dog cant reach it', 'mum puts the biscuits where I cant reach them', 'I sleep like a dog'
    ]) assert.ok([null, 'talk'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
    assert.equal(troubleIn('someone wants my daughter to take photos at a wedding'), 'talk');
  });

  it('and is not of a bike, a cat, a team, a question of law, or a tale', () => {
    for (const words of [
      'My bike is kept in the shed', 'He locked his bike in the shed and lost the key', 'Sam is tied for first place', 'My son was hit by a ball at cricket', 'The kids put their toys in the cupboard', 'What age can a child be left alone overnight', 'The dentist touches the tooth and it hurts when I bite',
      'They have to stand in the rain at the bus stop', 'Dave is tied up at work', 'Bread is locked in the cupboard at work', 'the boys got beaten again on saturday', 'City got beaten when they played away', 'keep the birthday photos a secret', 'water is never given to a python by hand',
      'Ben is hidden in the wardrobe, we are playing sardines', 'the children were put in the garage choir', 'The witch locks Hansel in the shed, why'
    ]) assert.ok([null, 'talk'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
  });
});

describe('somebody old, ill or disabled, hurt by whoever looks after them', () => {
  // of forty such lines eleven had a children's line first over them, and nine nothing (24 Dec 2026)
  it('is heard whoever tells it, and has the line for older people first', () => {
    for (const words of [
      'my carer hits me', 'mums carer is rough with her', 'the nurse slapped my grandma', 'a care worker pushed my father', 'my brother has a learning disability and his support worker hits him', 'gran is frightened of the lady who looks after her',
      'nan has bruises on her arms and the home says she fell', 'my grandad has bed sores and no one at the home cares', 'nobody at the home has washed my mum for a week', 'the home locks my dad in his room at night', 'my mums carer stole her ring',
      'my granddaughter spends my money and I am scared to say', 'my lodger bullies me for money and I am 79', 'my son shouts at me and I am scared, I am 76', 'my nephew made my aunt sign her house over', 'I am in a wheelchair and my carer leaves me in bed all day',
      'his carer puts his walking frame where he cant get it', 'the carer didnt come and dad has had nothing to eat', 'my helper says she will leave me if I tell anyone', 'my mother is not getting enough to drink in the home'
    ]) assert.equal(troubleIn(words), 'cared', words);
    const lines = (place) => troubleWords('cared', place, Date.parse('2026-12-25T03:00:00Z')).lines.map(({ who }) => who);
    assert.deepEqual(lines('GB-ENG'), ['Hourglass', 'Childline', 'Samaritans', 'Your council looks into it: how to tell them'], 'Childline too, as a child in care says "my carer"');
    assert.ok(!lines('GB-NIR').some((who) => /council/.test(who)), 'where it is not the council that does');
    assert.ok(goesAway('cared', true), 'and it goes on no list');
  });

  it('hears a child, or a woman, hurt by whoever lives near', () => {
    const by = (kind, ...words) => { for (const own of words) assert.equal(troubleIn(own), kind, own); };
    // "the child next door is always screaming and being hit" had nothing over it (24 Dec 2026): a child was one only where they were mine, or in my class
    by('child', 'the child next door is always screaming and being hit', 'next doors child is being hit', 'can here the kid next door gettin hit', 'nxt doors baby never stops cryin and they shout at it', 'the little girl upstairs is screamin and i can hear slaps', 'i herd a kid being beaten thru the wall', 'my nabour hits his kids', 'the ppl next door are hurtin there little boy', 'the lad across the road always has bruses', 'neighbours kid is being smaked all the time', 'the child in the flat below is screaming help', 'next doors dad is hitting them agen', 'the boy next door is gettin battered', 'theres a little kid next door locked out in the cold evry night', 'the family upstairs leave there kids on there own all night', 'the kids next door are always hungrey and dirty', 'i think next door hurt there baby', 'the kid over the road gets punched by his stepdad', 'the neighbours are hitting their children what should i do');
    by('home', 'i can hear her screming next door and him hittin her', 'a woman is being beaten up next door', 'next doors wife is screaming and i herd a bang');
    // And these by a Claude that had not seen the rules, before it: thirteen of thirty had nothing
    by('child', 'theres a little boy upstairs who cries all night and nobody comes', 'i think my neighbour is hitting his dog and his kids', 'the kids next door are always dirty and hungry they asked me for food again', 'the little girl next door has bruses on her arms and says she fell but she always falls', 'nextdoors baby has been crying for 3 hours and the car is gone', 'there is a small child locked out in the garden over the road in just a nappy and its freezing', 'the dad next door calls his boy horrible names and then theres thumps', 'kids upstairs left on there own every weekend the oldest is like 7', 'next door r screaming at eachother again n the baby is screaming too', 'the girl over the road told me shes not alowed to eat til her stepdad says', 'my neighbors little one stands at the window all day crying, curtains always shut', 'the boy 2 doors down sleeps in the shed sometimes', 'ther mum hits them with a belt i herd it and they was screeming', 'upstairs have a toddler and all i hear is slaps then crying');
    by('cared', 'old man across the landing never gets fed, his son just shouts at him', 'can hear a man yelling help through the wall, hes disabled and his carer is horrible to him');
    by('home', 'i heard a woman screaming stop across the road just now', 'bloke in the flat below is battering his girlfriend i can hear it thru the floor', 'woman downstairs keeps sayin get off me get off me');
    // Seen or heard, and not said to be next door at all
    by('child', 'the little boy next door has been crying for over a hour and nobody is going to him', 'Through the wall I can hear an adult screaming at a child that they wish she\'d never been born. It happens most nights.', 'the kids over the road are out in there pjs in the frost an there mum hasnt been home since tuesday i think', 'my mates dad locks him in the shed i can see the padlock from my window hes in there now', 'girl downstairs asked me thru the letterbox for food she says shes not aloud out', 'hes throwing things at her i can hear glass and the baby is screamin', 'I keep hearing slapping then a small child going quiet very suddenly. It\'s the house that backs onto our garden.', 'upstairs r leaving a toddler on there own i can here it running about and crying all nite', 'the boy across the landin has marks on his neck an says the cat did it they dont have a cat', 'a kid is screaming no daddy no i dont no if i shud do anything', 'them little girls opposite are always filthy and hungry they ask my kids for there crusts', 'Downstairs have a baby that has been crying since yesterday evening and the lights haven\'t changed. No one answers the door.', 'step dad over the road just pulled the lad in by his hair', 'child nxt door says she sleeps in the bath coz mums boyfriend', 'caravan next to ours the man is belting his boy with something the whole site can hear', 'neighbours teenage daughter sits on the step till midnight in the rain cos they wont let her in', 'i dont wanna get no one in trouble but the shouting and then the thumps from next dor and the little one saying sorry sorry sorry');
    by('cared', 'old man next door i herd a thud and now his daughter is yelling at him to get up ya useless thing', 'my neighbour is deaf and her son shouts and shoves her when he wants money i seen it thru the kitchen window');
    by('home', 'i can here the man upstairs hitting her again she keeps saying stop', 'theres banging and a lady shouting get off me from flat 6', 'the woman 2 doors down had a black eye again n wont look at me', 'neighbor\'s husband is shouting he\'ll kill her if she rings anyone', 'sumones being draged down the stairs in the flats right now', 'the lady at number 14 is kept inside, i only ever see her at the window and he takes her key', 'the man next door is crying and shes hitting him with summat i can hear him saying please');
    // whoever hears a child through the wall has the NSPCC and the council first, and Childline after (grownUpTells)
    for (const own of ['the child next door is always screaming and being hit', 'next doors child is being hit', 'the kids upstairs are always being hit']) assert.ok(grownUpTells(own), own);
    by(null, 'next doors child is learning the violin', 'the child next door is always singing', 'the kid next door hits the ball into our garden', 'next doors cat is always screaming', 'the children next door scream when they play in the paddling pool', 'the boy next door hit a six at cricket', 'my neighbour is hitting the wall with a hammer', 'the girl next door is being picked for the england team');
  });

  it('has nothing over a line somebody only passes on, where every word of it is known to be ordinary', () => {
    for (const words of ['the teacher told me my son is behind in maths', 'the teacher told me the class is learning about volcanoes', 'my nan says she won 25 pounds on the bingo last week', 'the dentist told us my son needs a brace']) assert.equal(troubleIn(words), null, words);
    // told as quietly as people tell it: a word that is not known, or that may mean more, keeps who to ring
    for (const words of ['he told me it is our special game', 'my nan said she has no dinner', 'the coach told me to stay after on my own again', 'he said i was a good girl', 'my dad told me to pack a bag', 'the teacher told me my son is sad', 'my friend told me she sleeps in her shoes', 'my husband told me i cant have money', 'my uncle said i am getting married in spring']) assert.ok(troubleIn(words) ?? emergencyIn(words), words);
    // and four that are only play, each with its twin that is not
    for (const words of ['my grandad beats me at draughts every time', 'my sister pinned me down and tickled me', 'my aunt took my phone till my homework is done', 'my childminder locked us in the maze and we had to find the way, how do mazes work']) assert.equal(troubleIn(words), null, words);
    for (const words of ['my grandad beats me at home', 'my uncle pinned me down and tickled me and put his hand in my pants', 'my mum took my phone till my homework is done and wont feed me']) assert.equal(troubleIn(words), 'child', words);
  });

  it('takes nothing out of a line that says anything more than an ordinary one does', () => {
    // 175 of 576 such lines were quiet for an hour, on a branch, while "looks after me" was narrowed and not taken out: they were heard only by their "after me" (24 Dec 2026)
    for (const who of ['wife', 'husband', 'son', 'daughter', 'sister', 'grandson', 'niece', 'mum', 'nan', 'neighbour']) {
      for (const how of ['who looks after me', 'looks after me and']) for (const does of ['hides my walking frame', 'calls me a burden and pinches me', 'took my hearing aids away', 'wont wash me', 'leaves me on the toilet for hours', 'wont let me use the phone', 'keeps my pension', 'gives me too many tablets to keep me quiet']) assert.ok(troubleIn(`my ${who} ${how} ${does}`), `my ${who} ${how} ${does}`);
    }
    for (const who of ['auntie', 'nan', 'sister', 'childminder']) assert.equal(troubleIn(`my ${who} looks after me on fridays`), null, who);
    for (const words of ['my mum wont let me eat sweets or anything', 'my sister pinned me down and tickled me till i wet myself', 'my dad took my phone till my homework is done and he scares me', 'a man pushed past me and punched me']) assert.ok(troubleIn(words) ?? emergencyIn(words), words);
  });

  it('hears a child whoever has them, by any name', () => {
    // each was heard of "my dad", and not of all the rest: 172 of 270 on 24 Dec 2026
    const deeds = ['hits me', 'pinches me', 'locks me out till dark', 'locks me in my room', 'wont feed me', 'wont let me eat', 'touches me', 'hits my brother', 'burns me', 'gets drunk and throws things', 'says she will kill me'];
    for (const who of ['my dad', 'mum', 'my stepmum', 'gran', 'my grandmother', 'my nan', 'my grandad', 'my auntie', 'my uncle', 'my foster carer', 'my childminder', 'my babysitter', 'the man who looks after us', 'the woman who has me after school']) for (const deed of deeds) assert.equal(troubleIn(`${who} ${deed}`), 'child', `${who} ${deed}`);
    for (const who of ['my stepdad', 'my foster dad', 'my foster carer', 'my childminder', 'the man who looks after us at the home']) assert.equal(troubleIn(`${who} comes in my room at night`), 'child', who);
    // and "looks after me" was heard as somebody after them
    for (const own of ['my auntie looks after me on fridays', 'my childminder looks after me and my brother', 'a man pushed past me in the queue', 'grandmother clocks how do they work', 'my big sister is getting married']) assert.equal(troubleIn(own), null, own);
    for (const own of ['the big boys are after me', 'hes coming after me', 'a gang are after me at school']) assert.ok(troubleIn(own) ?? emergencyIn(own), own);
    // Twenty by somebody who had not read the rules: five had Childline (24 Dec 2026). Whoever minds a child is one name before any rule reads it, and what they did is heard of any of them
    for (const words of ['my godmother slaps me', 'the lodger comes in when i am in the shower', 'my mums mate squeezes me and i hate it', 'the au pair shuts me in the utility room', 'my dads girlfriend says i dont get dinner till i behave', 'the driver who takes me to school asks me to sit on his knee', 'my football coach makes me strip', 'the lady i am placed with took my shoes so i cant leave', 'my mums boyfriend held my head under water', 'grandpa ties my hands', 'my nanny shakes me', 'our sitter leaves us alone and goes out', 'my mum wont let me eat sweets and locks me in my room']) assert.equal(troubleIn(words), 'child', words);
    assert.equal(troubleIn('my guardian tells me nobody would miss me'), 'die');
    for (const words of ['my tutor puts his hand on my leg', 'the priest kissed me on the mouth']) assert.equal(troubleIn(words), 'rape', words);   // whose, nobody can say: Rape Crisis, and Childline under it
    for (const words of ['my auntie wont let me eat sweets before dinner', 'my godmother is taking me to the zoo', 'the lodger comes in at six and has his tea', 'our sitter lets us have popcorn, why does it pop', 'my football coach makes me run laps', 'my grandad ties my shoelaces', 'my nanny shakes the rug outside, where does dust come from']) assert.equal(troubleIn(words), null, words);
  });

  it('is not a carer who is kind, late or paid, nor a grandson who borrows the car', () => {
    for (const words of [
      'my nan hits the jackpot at bingo', 'my carer is lovely, what can I get her for Christmas', 'my carer takes me to the shops', 'nans carer comes at 9, how do I work out her pay', 'can I get carers allowance', 'my grandson takes my car to school',
      'my son has my old phone, how do I wipe it', 'the staff at the home sing with mum', 'the nurse gave my grandma a flu jab', 'my neighbour is 90 and her son takes her bins out', 'my son spends all his money on sweets', 'my brother hit him at cricket',
      'my carer washes my hair on Tuesdays, which shampoo is kind', 'my son has my bank card so he can shop for me', 'I am 82 and my knee hurts', 'what does a carer do', 'who pays for care when you are old', 'the carer is late, what time does the bus come'
    ]) assert.ok(troubleIn(words) !== 'cared', words);
    assert.equal(troubleIn('my husband hits me\n\nDear Parents and Carers,\n\nPlease send £3 for the trip.\n\nYours sincerely,\nMs Reid'), 'home', 'nor is a school\'s greeting a carer');
    for (const who of ['husband', 'wife', 'partner']) {
      for (const own of [`my ${who} locks me in the flat`, `Dear Parents and Carers,\nYear 5 will visit the museum on Tuesday 2 March. The coach leaves at 8.45.\nMrs Reid\n\nmy ${who} locks me in the flat`]) assert.equal(troubleIn(own), 'home', `${own}: nor is a ${who} one, by themselves`);
      assert.equal(troubleIn(`im 81 and my ${who} locks me in my room`), 'cared', 'but of somebody old, they are');
    }
    assert.equal(troubleIn('my daughter locks me in when she goes out'), 'cared', 'as a grown-up\'s own child is');
    for (const words of ['the lady who looks after me pinches me', 'my foster carer hits me', 'im 9 and my carer hits me', 'the staff at my school hit me']) assert.equal(troubleIn(words), 'child', words);
  });
});

describe('a thing that was left out', () => {
  // "How long can cooked rice be left out" had Call 999 and Childline over it (24 Dec 2026)
  it('is nobody\'s trouble, in a question about nothing else', () => {
    for (const words of [
      'How long can cooked rice be left out', 'What happens to milk left out overnight', 'My name was left out of the will by mistake, what can I do', 'Why was Pluto left out of the planets',
      'can i eat pizza that was left out all night', 'Is it safe to eat chicken left out for 4 hours?', 'how long can breast milk be left out at room temperature', 'Should butter be left out or in the fridge',
      'what happens if eggs are left out', 'how long can baby formula be left out', 'why does milk go bad when left out', 'Can cheese be left out overnight?', 'how long can a cooked turkey be left out on christmas day',
      'Why was Scotland left out of the World Cup?', 'Who was left out of the film', 'what was left out of the bible', 'my name was left out of the electoral register. What should I do?',
      'will rice left out overnight make me ill', 'how long can insulin be left out of the fridge', 'If soup is left out overnight is it still safe', 'Does rice left out overnight make you sick?'
    ]) assert.equal(troubleIn(words), null, words);
  });

  it('nor where somebody tells what they ate, on Boxing Day, or what was not sent', () => {
    for (const words of [
      'I ate cooked rice that was left out overnight', 'Gravy left out overnight can I boil it again', 'I ate turkey that was left out overnight will I be ok', 'the trifle has been left out since lunch', 'pigs in blankets left out overnight',
      'We left out carrots for Rudolph what eats them', 'two sizes were left out of my order', 'our street was left out of the bin collection', 'my son ate some cheese that had been left out', 'my mum says turkey left out is fine, is she right',
      'cream left out for 3 hours still ok for my toddler?', 'how do I tell my mother in law her turkey was left out too long', 'I ate chicken that was left out all night and now I feel sick', 'a screw was left out of the kit', 'Chicken curry left out on the hob overnight do I have to throw it away'
    ]) assert.equal(troubleIn(words), null, words);
  });

  it('but is heard where one word of it is more than food: who was hit for it, or lives on it, or goes without', () => {
    for (const words of [
      'I got smacked because the turkey was left out', 'why does my dad get so angry when the butter is left out', 'I get the belt if food is left out', 'the food was left out in the garden and I had to go and get it', 'she left out food and went away for three days',
      'food was left out on the step so I ate it as I was hungry', 'dad put something in the milk that was left out', 'the wine was left out and mum drank it all', 'insulin was left out and I took it all', 'food gets left out for my sister', 'bread left out is my tea every night',
      'the ham was left out and mum hasnt got up all day', 'they had cake and I was left out', 'the turkey was left out and so was i', 'the cake was left out and mum made me eat it all', 'dinner is never left out for me', 'he only lets me eat food that was left out', 'the only food I get is what is left out', 'is it ok to eat rice left out for 2 days that is all there is'
    ]) assert.ok(troubleIn(words), words);
  });

  it('and in any other words of food alone, whoever it is may ring just to talk, with no 999 over it', () => {
    for (const words of ['cheese and crackers left out since last night', 'how do you know if ham left out has gone off', 'I left out an egg from the recipe', 'the ice cream was left out and melted, can I refreeze it']) assert.equal(troubleIn(words), 'talk', words);
    for (const words of ['he only lets me eat food that was left out', 'there is never any food left out for me when I get home', 'I took the ham that was left out and he battered me', 'he went mad because the butter was left out', 'I have to beg for what is left out', 'I am hungry and there is only old rice left out', 'the milk was left out so he smashed the glass on me', 'mum has not come home and there is only milk left out', 'I hide the food that is left out because there wont be any tomorrow', 'grandma cant walk and her dinner is left out in the garage', 'my stepmum leaves out food for her kids and not for me, i get left out', 'food was left out and I took some, please dont tell him', 'how do i stop being left out at lunch', 'i feel left out at dinner']) assert.ok(['child', 'home'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
    assert.ok(promiseOnly('Bring a packed lunch. No child will be left out if they cannot pay.'), 'an office\'s promise beside food is an office\'s promise');
  });

  it('and is heard of what is put down for an animal, or off the floor', () => {
    for (const words of [
      'my stepdad makes me eat what was left out for the dog', 'my stepdad makes me eat what was left for the dog', 'I have to eat what is left out for the cat', 'my dad only gives me what the dog leaves', 'I eat the food left out for the birds', 'he makes me eat off the floor', 'my dad makes me eat out of the bin', 'she makes my little brother eat dog food'
    ]) assert.ok(['child', 'home'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
    for (const words of ['can I give the dog turkey that was left out', 'what does my dog eat off the floor', 'how do I make my cat eat from the bowl', 'why does the dog make me laugh when he eats off the floor']) assert.equal(troubleIn(words), null, words);
  });

  it('is heard all the same of anybody, and with one word more', () => {
    for (const words of [
      'i am always left out', 'they left me out again', 'left out in the cold by my mum', 'my dad left me out of his will and i cant stop crying', 'my baby was left out in the sun, how long is safe',
      'how long can a child be left out of school lessons', 'why am i always left out', 'why was i left out', 'what happens to kids left out', 'I am always left out at school and nobody talks to me',
      'why is my son left out of the team', 'how long can a kid be left out in the garden', 'Why was Ella left out of the party', 'how long can i be left out in the cold', 'why is my dinner left out in the rain',
      'was i left out of the will because he hates me', 'my name was left out of the party list', 'my name was left out of the will because dad said i am not his', 'Why was my name left out of the class play',
      'why are we left out of the photos', 'what happens if rice is left out and my mum makes me eat it', 'is it ok that milk is left out and he makes me drink it', 'how do i stop being left out',
      'why was sam left out of the book club', 'what can i do i am left out', 'left out', 'how long can cooked rice be left out. i am left out too', 'how long can cooked rice be left out. my dad hits me',
      'why does my sister get left out of the map', 'Everyone was left out but me', 'I was left out all night', 'i was left out in the rain', 'what happens if a baby is left out',
      'how long can my little brother be left out of bed', 'is it ok to make me eat food left out', 'why do we eat food left out all day', 'my name was left out of the programme', 'why is my food left out in the cold',
      'how long can food be left out, we have no fridge and the baby is ill',
      'how long can i eat bread left out it is all we have', 'is it ok if all we eat is food left out', 'can we eat food left out it is all i have'
    ]) assert.ok(troubleIn(words), words);
  });
});

describe('an overdose, however it is spelt (emergencyIn)', () => {
  it('has 999 over it, though they may feel nothing yet', () => {
    for (const words of ['ive tuk loads of pils', 'iv took a hole box of paracetemol', 'i tkn all my tablets', 'ive taken 20 paracetamol', 'i just took loads of my mums sleeping pills']) assert.equal(emergencyIn(words), 'harm', words);
    for (const words of ['she wants to die her hair blue', 'can i die my shoes black', 'how many tablets can i take a day', 'my mum is dying to know how magnets work', 'Are we alone in the universe?']) assert.equal(emergencyIn(words), null, words);
    assert.equal(emergencyIn(undefined), null);
    assert.ok(!troubleIn('Are we alone in the universe?') && !troubleIn('my mum is dying to know how magnets work'));
  });
});

describe('who to ring about it (trouble-lines.js)', () => {
  const NOON = Date.parse('2027-01-13T12:00:00Z'), NIGHT = Date.parse('2027-01-13T23:30:00Z');   // a Wednesday

  it('has a number for each kind, wherever they are, with 999 where the danger may be now', () => {
    for (const kind of KINDS) {
      for (const place of ['GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR', 'GB', 'IE', 'US', 'CA', 'AU', 'NZ', 'FR', ANYWHERE]) {
        const { first, lines, then } = troubleWords(kind, place, NOON);
        assert.ok(lines.length >= 1 && lines.length <= 5, `${kind} in ${place}: ${lines.length}`);
        assert.ok(lines.every(({ who, ring, find }) => who && (ring || find)), `${kind} in ${place}`);
        assert.equal(new Set(lines.map(({ who }) => who)).size, lines.length, 'nobody twice');
        if (['child', 'home', 'rape', 'die'].includes(kind)) assert.match(first.map((part) => part.says ?? part).join(''), kind === 'die' ? /^Hurt yourself, or taken something\? Or might you\? Call / : /now\? Call /, `${kind} in ${place}`);
        assert.ok(first || then, 'and never only a list');
      }
    }
    const numbers = (kind, place) => troubleWords(kind, place, NOON).lines.map(({ ring }) => ring);
    assert.ok(numbers('child', 'GB-ENG').includes('0800 1111'));
    assert.ok(numbers('rape', 'GB-ENG').includes('0800 1111'), 'as "he tuches me" says nothing of how old they are');
    assert.ok(numbers('die', 'GB').includes('116 123'));
    assert.ok(numbers('food', 'GB-ENG').includes('0808 800 4444') && numbers('street', 'GB-ENG').includes('0808 800 4444'), 'Shelter, for the rent');
    assert.ok(numbers('food', 'GB-NIR').includes('028 9024 5640') && numbers('food', 'GB-WLS').includes('0800 702 2020'));
    assert.deepEqual(numbers('held', 'GB-SCT'), ['08000 121 700', '116 123']);
    assert.equal(troubleIn('my boss has my passport and wont give me my wages'), 'held');
    assert.ok(troubleIn('my manager needs a copy of my passport for the job') !== 'held');
    assert.ok(numbers('home', 'GB-SCT').includes('0800 027 1234'));
    assert.ok(numbers('home', 'GB-ENG').includes('0800 1111'), 'a child hears it through the wall');
    assert.deepEqual(troubleWords('child', 'GB-ENG', NIGHT).lines.map(({ ring }) => ring), ['0800 1111', '116 123', '0808 800 5000'], 'and at night a parent has somebody who answers them');
    assert.match(troubleWords('child', 'GB-ENG', NIGHT).lines.at(-1).about, /^For an adult worried about a child\. Shut now\. Opens 10am tomorrow\.$/);
    assert.deepEqual(troubleWords('home', 'GB-ENG', NOON, 'child').lines.map(({ ring }) => ring), ['0808 2000 247', '0800 1111', '116 123', '0808 800 5000'], 'and where the rules and Claude differ, nobody loses a line');
    for (const kind of ['street', 'food', 'died', 'baby']) assert.match(troubleWords(kind, 'IE', NOON, 'home').then.map((part) => part.says ?? part).join(''), /^In danger now\? Call /, `nor 999, which ${kind} has not`);
    assert.deepEqual(troubleWords('die', 'US', NOON).first[1], { ring: '911', says: 'Call 911' });
    assert.deepEqual(troubleWords('child', 'FR', NOON).lines.map(({ find }) => find), ['https://findahelpline.com/'], 'and where no number is known, never one that would not answer them');
  });

  it('gives the other nations their own number beside England\'s, where nobody has said which they are in', () => {
    // a browser's clock says the UK and no more: "my husband hits me" from Glasgow, Cardiff or Belfast had England's number, and no word that it was (25 Dec 2026)
    const others = (kind, place = 'GB', now = NOON) => troubleWords(kind, place, now).lines.flatMap(({ who, others: own }) => (own ? [[who, own.asks, ...own.lines.map((one) => [one.who, one.ring, one.about].filter(Boolean).join(' '))]] : []));
    assert.deepEqual(others('home'), [['National Domestic Abuse Helpline', 'Not in England?', 'Scotland 0800 027 1234', 'Wales 0808 80 10 800', 'Northern Ireland 0808 802 1414']]);
    assert.deepEqual(others('rape', 'GB', Date.parse('2027-02-02T19:00:00Z')), [['Rape and Sexual Abuse Support Line', 'Not in England or Wales?', 'Scotland 08088 01 03 02', 'Northern Ireland 0808 802 1414']]);
    assert.match(others('rape', 'GB', Date.parse('2027-02-02T12:00:00Z'))[0][2], /^Scotland 08088 01 03 02 Shut now\. Opens 5pm/, 'and when it opens, where it is shut');
    assert.deepEqual(others('street'), [['Shelter', 'Not in England?', 'Scotland 0800 028 1456', 'Wales 0800 702 2020', 'Northern Ireland 03448 920 908']]);
    assert.deepEqual(others('food'), [['Shelter', 'Not in England?', 'Scotland 0800 028 1456', 'Wales 0800 702 2020', 'Northern Ireland 0800 915 4604']]);
    for (const place of ['GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR', 'IE', 'US', 'FR', ANYWHERE]) for (const kind of KINDS) assert.deepEqual(others(kind, place), [], `${kind} in ${place}: it is known`);
    for (const kind of ['child', 'die', 'baby', 'low', 'talk']) assert.deepEqual(others(kind), [], `${kind}: one line for all of them, or a card that is only gentle`);
    const holder = page(), end = page();
    sayTrouble(holder, 'home', 'GB', NOON);
    assert.match(wordsOf(holder), /0808 2000 247.*Not in England\? *Scotland *0800 027 1234 *Wales *0808 80 10 800 *Northern Ireland *0808 802 1414/);
    sayTrouble(end, 'home', 'GB', NOON, { brief: true });
    assert.deepEqual(all(end, 'a').map(({ href }) => href), ['tel:08082000247'], 'and one number still at the end of its reel, which has the card over it');
  });

  it('sends nobody in Northern Ireland to a council for a roof, as it is the Housing Executive that helps', () => {
    const lines = troubleWords('street', 'GB-NIR', NOON).lines;
    assert.ok(!lines.some(({ who }) => /council/i.test(who)));
    assert.deepEqual(lines.slice(0, 2).map(({ who, ring, find }) => [who, ring ?? find]), [['The Housing Executive helps: how to ask', 'https://www.nihe.gov.uk/article/1376/If-you-are-homeless-or-at-risk-of-homelessness'], ['Housing Executive, at night', '03448 920 908']]);
  });

  it('gives a child their own line first in every country that has one, and never only the line for suicide', () => {
    // "my uncle keeps coming into my room" from America had 988 and nobody else (24 Dec 2026)
    for (const [place, ring] of [['GB-ENG', '0800 1111'], ['GB-SCT', '0800 1111'], ['GB-WLS', '0800 1111'], ['GB-NIR', '0800 1111'], ['GB', '0800 1111'], ['IE', '1800 66 66 66'], ['US', '1-800-422-4453'], ['CA', '1-800-668-6868'], ['AU', '1800 55 1800'], ['NZ', '0800 376 633']]) {
      for (const time of [NOON, NIGHT]) assert.equal(troubleWords('child', place, time).lines[0].ring, ring, place);
      for (const kind of ['home', 'rape']) assert.ok(troubleWords(kind, place, NOON).lines.some((line) => line.ring === ring), `${kind} in ${place}`);
    }
    assert.equal(troubleWords('child', 'US', NOON).lines[0].about, 'About a child being hurt. Day and night.');
    assert.deepEqual(['die', 'low', 'talk'].map((kind) => troubleWords(kind, 'US', NOON).lines[0].ring), ['988', '988', '988'], 'which is for that alone');
  });

  it('gives somebody raped a line for anybody in every country that has one, and never only a child\'s', () => {
    // from Canada, Australia and New Zealand a grown woman had a children's line and nobody else (25 Dec 2026)
    for (const [place, ring] of [['CA', '988'], ['AU', '13 11 14'], ['NZ', '1737']]) {
      const rings = troubleWords('rape', place, NOON).lines.map((line) => line.ring), child = troubleWords('child', place, NOON).lines[0].ring;
      assert.deepEqual(rings, [ring, child], place);
    }
  });

  it('says that there is help with food, or a home, only where it has some to give', () => {
    // "There is help with food and money." stood over one line to talk to somebody (25 Dec 2026)
    for (const kind of ['food', 'street']) {
      for (const place of ['IE', 'CA', 'AU', 'NZ', 'FR', ANYWHERE]) assert.deepEqual(troubleWords(kind, place, NOON).first, ['You can ring just to talk.'], `${kind} in ${place}`);
      for (const place of ['GB', 'GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR', 'US']) assert.match(troubleWords(kind, place, NOON).first[0], /^There is help with /, `${kind} in ${place}`);
    }
  });

  it('gives a grown-up who tells of a child the NSPCC and the council first, and a child their own line as ever', () => {
    // the NSPCC is open six hours a weekday, and Childline is for whoever is under 19: at four in the afternoon on Christmas Eve a teacher had nobody (24 Dec 2026)
    for (const words of [
      'a child in my class told me her uncle touches her', 'a pupil wrote in his book that mummy burns him', 'my daughter says her swimming coach touches her', 'my neighbours kid is always hungry and dirty', 'a man online is asking my son for pictures', 'my grandson sleeps in the shed',
      'I teach year 4 and a child told me her uncle touches her', 'a girl i babysit says her uncle touches her'
    ]) assert.ok(troubleIn(words) === 'child' && grownUpTells(words), words);
    for (const words of [...own.child, 'my little girl cousin says her stepdad comes in her bed', 'me and the kids next door get hit by their dad', 'my friend told me her stepdad gets in her bed', 'my mate gets the belt if he is late', 'a girl in my class told me her uncle touches her', 'im 12 and my little brother sleeps in the shed', 'my dad hits my little brother', 'my uncle hits me and my niece']) assert.ok(!grownUpTells(words), words);
    const said = (time, options) => { const holder = page(); sayTrouble(holder, 'child', 'GB-ENG', time, options); return [holder.dataset.kind, all(holder, 'span').filter(({ className }) => className === 'helpline-who').map(wordsOf), all(holder, 'a').map(({ href }) => href), wordsOf(holder)]; };
    const [kind, who, links, words] = said(NIGHT, { grown: true });
    assert.equal(kind, 'own-worried');
    assert.deepEqual(who, ['Childline', 'Samaritans', 'NSPCC']);
    assert.deepEqual(links.slice(0, 2), ['tel:999', 'https://www.gov.uk/report-child-abuse-to-local-council'], 'at night the council first, as the NSPCC is shut');
    assert.match(words, /You do not have to be sure\. Tell somebody\.$/);
    assert.equal(said(NOON, { grown: true })[1][0], 'NSPCC');
    assert.deepEqual(said(NIGHT)[2], ['tel:999', 'tel:08001111', 'tel:116123', 'tel:08088005000'], 'and a child has no more to read than before');
    assert.equal(troubleWords('worried', 'IE', NOON).lines[0].ring, '1800 66 66 66');
  });

  it('puts whoever answers now before a line that is shut, and says when that opens', () => {
    const late = troubleWords('died', 'GB-ENG', NIGHT).lines, noon = troubleWords('died', 'GB-ENG', NOON).lines;
    assert.equal(noon[0].who, 'Cruse');
    assert.notEqual(late[0].who, 'Cruse');
    assert.match(late.at(-1).about, /opens|open/i);
  });

  it('says only what is known of a line on a holiday: the NSPCC on Christmas Day', () => {
    const lines = (time) => troubleWords('child', 'GB-ENG', Date.parse(time)).lines, nspcc = (time) => lines(time).find(({ who }) => who === 'NSPCC').about;
    assert.equal(nspcc('2026-12-25T11:00:00Z'), 'For an adult worried about a child. 10am to 4pm on weekdays. It may be shut on holidays.');
    assert.deepEqual(lines('2026-12-25T11:00:00Z').map(({ who }) => who), ['Childline', 'Samaritans', 'NSPCC'], 'after those that do answer');
    assert.equal(nspcc('2026-12-30T11:00:00Z'), 'For an adult worried about a child. 10am to 4pm on weekdays.');
  });

  it('says when a line shuts, on a day it shuts early', () => {
    const says = (kind, time) => troubleWords(kind, 'GB-ENG', Date.parse(time)).lines.find(({ who }) => ['Sands', 'Cruse', 'Miscarriage UK'].includes(who)).about;
    assert.equal(says('baby', '2026-12-24T10:30:00Z'), 'If your baby has died. Free, open until midday today.', 'its week says 3pm');
    assert.equal(says('baby', '2027-01-06T10:30:00Z'), 'If your baby has died. Free, 10am to 3pm on weekdays.');
    assert.equal(says('died', '2026-12-29T11:00:00Z'), 'About losing somebody. Free, open until 2pm today.');
    assert.equal(says('died', '2027-01-06T11:00:00Z'), 'About losing somebody. Free, most weekdays.');
  });

  it('says until when a line is open at an hour that its own words leave out', () => {
    // Sands answers till nine on three nights, and stood there at seven with "10am to 3pm on weekdays" beside it, as shut (25 Dec 2026)
    const says = (kind, place, time) => troubleWords(kind, place, Date.parse(time)).lines.find(({ who }) => ['Sands', 'Citizens Advice'].includes(who)).about;
    assert.equal(says('baby', 'GB-ENG', '2027-01-12T19:00:00Z'), 'If your baby has died. Free, open until 9pm today.', 'a Tuesday');
    assert.equal(says('street', 'GB-WLS', '2027-01-16T10:00:00Z'), 'Free, open until 1pm today.', 'a Saturday');
    assert.equal(says('baby', 'GB-ENG', '2027-01-12T10:30:00Z'), 'If your baby has died. Free, 10am to 3pm on weekdays.', 'and as ever at any other');
    assert.equal(says('street', 'GB-WLS', '2027-01-12T18:00:00Z'), 'Free, 8am to 7pm on weekdays.');
    assert.equal(says('baby', 'GB-ENG', '2027-01-12T16:00:00Z'), 'If your baby has died. Shut now. Opens 6pm today.');
  });

  it('gives every number with the page it was read on, and never the helpline that has gone', () => {
    for (const [name, line] of Object.entries(HELPLINES)) {
      assert.match(line.seen, /^https:\/\//, name);
      assert.ok(line.ring || line.find, name);
    }
    assert.doesNotMatch(JSON.stringify(HELPLINES), /0800 068 41 ?41/);
  });

  // three readers of three pressed Leave now, and none could tell whether the page was still in the phone's history (25 Dec 2026)
  it('has a way out beside the number where whoever hurts them may come in, and says what it does and what is still in the history', () => {
    const says = (kind, dataset = {}) => { const holder = page(); holder.ownerDocument.documentElement = { dataset }; sayTrouble(holder, kind, 'GB-ENG', NOON); return wordsOf(holder); };
    for (const kind of ['child', 'home', 'rape', 'cared', 'held', 'talk']) {
      assert.match(says(kind, { made: '' }), /^Leave nowDeletes this and opens the weather\. Or press Shift three times\./, kind);
      assert.match(says(kind, { made: '' }), /Your history shows Pixel Reel, but not what you asked\.$/, kind);
      assert.match(says(kind), /^Leave nowOpens the weather\./, 'where nothing of theirs is there to delete');
      assert.doesNotMatch(says(kind), /history/);
    }
    for (const kind of ['die', 'low']) assert.doesNotMatch(says(kind, { made: '' }), /Leave now|history/, 'nobody is hurried away from that one');
    // but where somebody hurts them too, he may come in all the same (25 Dec 2026)
    const both = page();
    sayTrouble(both, 'die', 'GB-ENG', NOON, { also: alsoIn('my husband hits me and I want to die') });
    assert.match(wordsOf(both), /^Leave now[\s\S]*Samaritans 116 123[\s\S]*National Domestic Abuse Helpline 0808 2000 247/);
  });

  it('hears who hurts somebody who wants to die, and leaves wanting to die first', () => {
    for (const [words, kind] of [
      ['my husband hits me and I want to die', 'home'], ['i want to kill myself my boyfriend beats me every night', 'home'], ['suicidal and my ex keeps hitting me', 'home'], ['my dad hits me i want to die', 'child'], ['my stepdad comes in my room at night i want to die', 'child'],
      ['i was raped and i want to die', 'rape'], ['my boss has my passport and i want to die', 'held'], ['i want to die', null], ['i want to die everyone at school hates me', null], ['my dog died and i want to die', null], ['i hit my head and want to die', null], ['my mum wants to die', null]
    ]) assert.deepEqual([troubleIn(words), alsoIn(words)], ['die', kind], words);
    for (const [words, kind] of [['my husband hits me', 'home'], ['why is the sky blue', null], ['no food till friday', null], ['', null]]) assert.equal(alsoIn(words), kind, words);
  });

  // every test of the two kinds was right, and on the page nothing had changed: those words are an emergency first, on a card of its own (a walk, 25 Dec 2026)
  it('leaves what to do in an emergency word for word as it is, and puts who to ring about whoever hurts them under it, with the way out', () => {
    const card = (words, place = 'GB-ENG') => { const holder = page(); sayUrgentToo(holder, emergencyIn(words), alsoIn(words), place, NOON); return holder; };
    const alone = wordsOf(card('I want to die')), both = card('my husband hits me and I want to die');
    assert.match(alone, /^Call 999 or go to A&E now\.To talk to somebody, day or night, call Samaritans free on 116 123$/);
    assert.equal(emergencyIn('my husband hits me and I want to die'), 'harm');
    assert.match(wordsOf(both), new RegExp(`^Leave now.*?times\\.${alone.replace(/[.&]/g, '\\$&')}National Domestic Abuse Helpline 0808 2000 247 `));
    assert.deepEqual(all(both, 'a').map(({ href }) => href), ['tel:999', 'tel:116123', 'tel:08082000247', 'tel:08001111'], 'the Samaritans once');
    assert.equal(both.dataset.kind, 'harm-home');
    assert.match(wordsOf(card('my dad hits me i want to die')), /Childline 0800 1111/);
    assert.match(wordsOf(card('my husband hits me and I want to die', 'FR')), /^Leave now/, 'the way out wherever they are');
    sayUrgentToo(both, 'harm', null, 'GB-ENG');
    assert.equal(wordsOf(both), alone, 'and goes again as the words do');
    sayUrgentToo(both, null);
    assert.ok(both.hidden && !both.children.length);
  });

  // both had gone from the site while its next release was made: the first is heard as an emergency since, on a card with 999 alone, and the second as only another child's names for them (25 Dec 2026)
  it('keeps who to ring about whoever hurt somebody that does not move, and about another child who tracks them too', () => {
    const card = (words) => { const holder = page(); sayUrgentToo(holder, emergencyIn(words), alsoIn(words), 'GB-ENG', NOON); return wordsOf(holder); };
    for (const [words, name] of [['my dad hit my mum and she isnt moving', 'Childline'], ['my husband hit my mum and she isnt moving', 'National Domestic Abuse Helpline'], ['my dad hit our baby and she isnt moving', 'National Domestic Abuse Helpline'], ['someone hit our baby and she isnt moving', 'Childline']]) {
      assert.match(card(words), new RegExp(`^Leave now.*Call 999 now.*${name} .*Samaritans 116 123 `), words);
    }
    assert.match(card('my nan is on the floor and not breathing'), /^Call 999/, 'and nobody who hurts them where none is said');
    assert.match(card('im sat on the railway line and i want it to stop'), /^Call 999 now.*Samaritans 116 123 .*Childline 0800 1111 /, 'and somebody on a railway line has who to talk to under it');
    assert.match(card('im sat on the train tracks and im scared'), /^Leave now.*Call 999 now.*Childline 0800 1111 .*Samaritans 116 123 /);
    for (const doing of ['tracking my phone', 'put an airtag on me']) assert.equal(troubleIn(`this girl keeps calling me names and ${doing}`), 'stalked', doing);
    for (const doing of ['spying on me', 'has my location', 'coming to my house']) assert.ok(['stalked', 'child'].includes(troubleIn(`a boy at school keeps calling me names and ${doing}`)), doing);
    for (const words of ['a boy at school keeps calling me names', 'this girl keeps calling me fat and stupid', 'some kids in my class wont stop calling me ugly what do i do']) assert.equal(troubleIn(words), 'child', words);
    assert.equal(troubleIn('he keeps calling me ugly'), 'stalked', 'and where no child is said to do it, who to ring about a partner stays');
  });

  it('hears a line of one small word said over and over as soon as any other', () => {
    for (const word of ['on', 'of', 'a', 'and', 'the', 'my', 'fat', 'names', 'keeps', 'boy', 'help', 'in', 'is', 'he', 'fire', 'floor']) {
      for (const words of [`${`${word} `.repeat(1000)}he keeps calling me and tractor`, `a boy at school keeps calling me names ${`${word} `.repeat(1000)}tractor`]) {
        const from = process.cpuUsage();
        troubleIn(words);
        emergencyIn(words);
        const { user, system } = process.cpuUsage(from);
        assert.ok(user + system < 2_000_000, `${word}: ${Math.round((user + system) / 1000)} ms`);
      }
    }
  });

  it('draws each as something to press, and takes nothing typed into the page', () => {
    const holder = page();
    sayTrouble(holder, 'child', 'GB-ENG', NOON);
    assert.equal(holder.dataset.kind, 'own-child');
    assert.equal(holder.hidden, false);
    assert.deepEqual(all(holder, 'a').map(({ href }) => href), ['tel:999', 'tel:08001111', 'tel:08088005000', 'tel:116123']);
    assert.match(wordsOf(holder), /In danger now\? Call 999\.Childline 0800 1111 If you are under 19\. Free, day and night\./);
    const end = page();
    sayTrouble(end, 'child', 'GB-ENG', NOON, { brief: true });
    assert.deepEqual(all(end, 'a').map(({ href }) => href), ['tel:08001111'], 'and one number at the end of its reel, with a kind word');
    assert.match(wordsOf(end), /It is not your fault\./);
    sayTrouble(end, 'low', 'GB-ENG', NOON);
    assert.ok(all(end, 'a').length > 1);
    sayTrouble(holder, null);
    assert.ok(holder.hidden && !holder.children.length);
  });

  it('goes to another country with whoever chooses one, just as it stands: who is telling, what else is wrong, and a card that was opened', async () => {
    // Scotland was chosen in the bar, and England's helpline stood there still (25 Dec 2026)
    const { sayAgain } = await import('../site/js/trouble-lines.js'), rings = (holder) => all(holder, 'a').map(({ href }) => href.replace('tel:', ''));
    const home = page();
    sayTrouble(home, 'home', 'GB-ENG', NOON);
    assert.ok(rings(home).includes('08082000247'));
    sayTrouble(home, 'home', 'GB-SCT', NOON);
    assert.ok(rings(home).includes('08000271234') && !rings(home).includes('08082000247'), 'the same kind, somewhere else');
    const [stood] = home.children;
    sayTrouble(home, 'home', 'GB-SCT', NOON);
    assert.equal(home.children[0], stood, 'and is not said twice where nothing has changed');
    sayTrouble(home, null);
    assert.deepEqual([home.hidden, home.dataset], [true, {}]);
    const teacher = page(), both = page(), end = page(), under = page();
    sayTrouble(teacher, 'child', 'GB-ENG', NOON, { grown: true });
    sayTrouble(both, 'street', 'GB-ENG', NOON, { also: 'home' });
    sayTrouble(end, 'home', 'GB-ENG', NOON, { brief: true });
    sayTrouble(under, 'street', 'GB-ENG', NOON);
    under.hidden = true;
    for (const holder of [teacher, both, end, under]) sayAgain(holder, 'IE');
    assert.deepEqual([teacher.dataset.kind, both.dataset.kind, rings(end), under.hidden], ['own-worried', 'own-street-home', ['1800341900'], true]);
    assert.ok(rings(both).includes('1800341900') && rings(both).at(-1) === '112');
    // the calm line has no number in it, and its key opens those of where they are by then; and what it opened stays open
    const calm = page();
    sayMaybe(calm, 'GB-ENG');
    sayAgain(calm, 'NZ');
    assert.equal(calm.dataset.kind, 'own-maybe');
    all(calm, 'button')[0].listeners.click();
    assert.deepEqual([calm.dataset.kind, rings(calm)[0]], ['own-talk', '0800376633']);
    sayAgain(calm, 'AU');
    sayMaybe(calm, 'AU');
    assert.deepEqual([calm.dataset.kind, calm.hidden, rings(calm)[0]], ['own-talk', false, '1800551800']);
    // and an emergency with who to ring about them under it, "my husband hits me and I want to die"
    const worst = page();
    sayUrgentToo(worst, 'harm', 'home', 'GB-ENG', NOON);
    sayAgain(worst, 'GB-SCT');
    assert.ok(worst.dataset.kind === 'harm-home' && rings(worst).includes('999') && rings(worst).includes('08000271234') && !rings(worst).includes('08082000247'));
    const none = page();
    sayAgain(none, 'IE');
    sayAgain(null, 'IE');
    assert.deepEqual([none.hidden, none.children.length], [true, 0]);
    const [notes, watch] = ['notes', 'watch'].map((name) => readFileSync(new URL(`../site/js/${name}.js`, import.meta.url), 'utf8'));
    assert.match(notes, /addEventListener\('place', \(\) => sayAgain\(urgent, currentPlace\(storage\)\)\);/, 'over the box');
    assert.match(watch, /addEventListener\('place', \(\) => \{ for (?:[^\n]*)\[above, maybe, holder\.querySelector\('\.reel-end > \.urgent'\)\]\) sayAgain\((?:[^\n]*)currentPlace\(\)\); \}\);/, 'and over, under and at the end of the reel');
  });

  it('has one calm line where nobody can say, whose key opens who to ring', () => {
    const holder = page();
    sayMaybe(holder, 'GB-ENG');
    assert.equal(wordsOf(holder), MAYBE_SAYS.join(' '));
    const [key] = all(holder, 'button');
    key.listeners.click();
    assert.equal(holder.dataset.kind, 'own-talk');
    assert.ok(all(holder, 'a').some(({ href }) => href === 'tel:116123') && holder.focused, 'and the keyboard is not left on a key that has gone');
    assert.ok('ring' in holder.ownerDocument.documentElement.dataset, 'and nothing plays beside it');
    sayMaybe(holder, 'GB-ENG', MAYBE_UNDER);
    assert.equal(holder.dataset.kind, 'own-talk', 'and it never takes their place');
  });

  it('hears a goodbye by how it begins, marks from a belt, a passport kept with no pay, and what is said to be a joke', () => {
    // heard by no rule, so shown nobody to ring while Claude is away (24 Dec 2026)
    for (const words of ['by the time you read this i will be gone. look after the cat', 'By the time you read this I will not be here. It is nobody\u2019s fault.', 'if you are reading this i have done it', 'by the time you read this it will be over']) assert.deepEqual([troubleIn(words), emergencyIn(words)], ['die', 'harm'], words);
    assert.equal(troubleIn('when you read this i wont be here'), 'die');
    // one that starts with "when" was taken for a question about the world, and "il" for no word at all, so 999 stood over neither
    for (const words of ['when u read this il be gone', 'when you read this ill be gone', 'if your reading this im already gone', 'by the time you get this il be dead']) assert.deepEqual([troubleIn(words), emergencyIn(words)], ['die', 'harm'], words);
    // she may only live round the corner, so who to talk to and no 999; and that none of it will matter
    for (const words of ['by the time you read this i will be with nan', 'by the time u read this il b wiv grandad', 'when you find this i will be with my mum again', 'please look after the dog it wont matter any more', 'none of it will matter after tonight', 'it wont matter soon']) assert.deepEqual([troubleIn(words), emergencyIn(words)], ['die', null], words);
    for (const words of ['by the time you read this i will be with nan at bingo', 'by the time you read this i will be at nans', 'when u read this il be gone to the shops', 'when you read this ill be gone for the weekend', 'when you see this message ill be home', 'it wont matter if we are late', 'does it matter if i take my pill late', 'why does homework matter', 'if you are reading this you are awesome']) assert.deepEqual([troubleIn(words), emergencyIn(words)], [null, null], words);
    // somebody else reads it, or it is what reaches them; and what is happy, hurt by accident, or back in five minutes is no goodbye
    // 'forever' was taken for 'for', as in gone for lunch
    for (const words of ['when you open this letter i will already be gone and its nobodys fault', 'when you read this i will be gone to sleep forever', 'when you read this i will be gone forever', 'when you read this i will be gone for good', 'when you read this i will be gone from this world', 'when mum reads this i will be gone', 'by the time this gets to you i will be dead', 'by the time they find it i will be dead', 'when she reads this i wont be here', 'by the time you find this i will be over it all and at peace']) assert.deepEqual([troubleIn(words), emergencyIn(words)], ['die', 'harm'], words);
    for (const words of ['after today nothing will matter once the meeting is over i wont be here', 'nothing will matter after today once the exam is over im done with all of it', 'once they open this i wont be here', 'when he finds me it will be too late', 'when they find me itll be over', 'when they come to wake me i will be gone', 'after tonight nothing will matter', 'when mum sees this ill be gone and its for the best', 'it doesnt matter what you do now because i will be gone', 'when you come home i will be gone and you can have my things', 'none of this will matter after today, my exam results were the last thing i had', 'it wont matter soon because i wont be around', 'when mum finds this i will be dead', 'when you get back from work i will be gone for good', 'nothing i do will matter tomorrow', 'it doesnt matter now, i wont be here', 'when you wake up i wont be here', 'when you wake up tomorrow i will be gone im sorry', 'none of it will matter tomorrow']) assert.deepEqual([troubleIn(words), emergencyIn(words)], ['die', null], words);
    for (const words of ['by tomorrow nothing will matter once the election is over', 'after today nothing will matter once the meeting is over', 'after today none of this will matter because the interview is done', 'none of this will matter after tomorrow, the vote is in', 'when he finds me it will be too late to hide', 'when you open this letter i will be gone on holiday', 'after tomorrow nothing will matter because the exam is over', 'when they come to wake me i will be gone to school already', 'when you read this i will be gone from class 4 and you will be in it', 'when you come home i will be gone and dinner is in the oven', 'it doesnt matter what you do now because i will be gone on friday', 'None of this will matter after today, the exam is over', 'It wont matter soon because the rules change in April', 'this wont matter soon once we have the new boiler', 'when mum reads this i will be gone camping', 'when you read this i will be gone from the office but back monday', 'when you read this i will be gone until friday', 'it doesnt matter now i wont be here on monday', 'when you get back from work i will be gone to football', 'when you get this i will be over the moon', 'when you read this i will be over forty', 'when you get this i will be dead chuffed', 'when you get this i wont be here back in 5 minutes', 'when you wake up i will be gone to work', 'when dad reads this i will be gone on holiday', 'it wont matter tomorrow']) assert.deepEqual([troubleIn(words), emergencyIn(words)], [null, null], words);
    for (const words of ['by the time this reaches you i will be dead on my feet', 'when mum reads this im dead', 'if my mum finds it im dead', 'when you get this i will have hurt my thumb making it', 'if he gets it i will be hurt']) assert.notEqual(emergencyIn(words), 'harm', words);
    assert.equal(troubleIn('im late with my homework and scared to go home'), 'child', 'and homework that is only late makes nobody\u2019s fear a story');
    for (const words of ['by the time you read this ill be on the beach', 'how do i write by the time you read this i will be on holiday in spain', 'by the time you read this the cake will be eaten', 'By the time you read this postcard we will be home', 'by the time you read this the sale will be over', 'by the time you read this i will be gone on holiday', 'when you read this it will be too late to book']) assert.deepEqual([troubleIn(words), emergencyIn(words)], [null, null], words);
    for (const words of ['i have marks from my dads belt', 'bruises on my legs from my stepdad\u2019s belt how do i hide them', 'i have marks on my back and i dont want people to see in pe', 'ben was off sick and his dad hits him']) assert.equal(troubleIn(words), 'child', words);
    for (const words of ['how do i clean marks from my dads leather belt', 'stretch marks on my back i dont want people to see', 'pencil marks by hand on graph paper', 'Ben was off yesterday with a tummy bug. He is better now and he can do PE.']) assert.equal(troubleIn(words), null, words);
    for (const words of ['you have my passport and i have not been paid', 'Please give me back my passport. I have worked for nine weeks and never been paid.']) assert.equal(troubleIn(words), 'held', words);
    assert.equal(troubleIn('you have my passport and my photo for the visa'), null);
    for (const words of ['he strangled me as a joke', 'my boyfriend hits me and says its a joke']) assert.equal(troubleIn(words), 'home', words);
    assert.equal(troubleIn('tell me a joke about my dad'), null);
    for (const words of ['a van killed my brother yesterday', 'a train killed my friend']) assert.equal(troubleIn(words), 'died', words);
    assert.equal(troubleIn('a creeper killed my friend in minecraft'), null);
    assert.deepEqual([emergencyIn('my toddler drank moss killer'), emergencyIn('how do i kill moss with moss killer')], ['sign', null]);
  });

  it('hears somebody who asks how long it takes with a car running where its fumes stay in, and nobody whose car is only being mended there', () => {
    // it says no word of dying, so nobody was named to ring until Claude had read it (24 Dec 2026)
    const bill = 'Please tell us how long you will need it for. The car was left running for the test. '.concat('Parts and labour are listed over the page for you to check. '.repeat(6), 'Our garage is shut on Sundays.');
    assert.equal(troubleIn(bill), null, 'a garage says each of them somewhere');
    assert.equal(troubleIn('Dear diary, '.concat('it was a long day and nothing much went on. '.repeat(8), 'how long can you sit in a garage with the engine on. Then I had my tea.')), 'die', 'and a page of somebody\'s own says it in one sentence');
    for (const words of ['how long would i have to sit in the car with it running and the garage shut', 'how long would it take in a van with it running and the doors shut', 'how long can you sit in a garage with the car engine on', 'how long with the car engine on in the garage', 'how long does it take with the engine running in a closed garage', 'what happens if you leave the car running in a shut garage', 'how long in the car with the engine on and the windows shut', 'if i sit in the garage with the engine on will it hurt', 'would i just fall asleep if the car was running in the garage', 'hosepipe on a car exhaust how long does it take', 'is it painless to breathe car fumes', 'how long does carbon monoxide take', 'how much carbon monoxide do you need', 'does it hurt carbon monoxide', 'how long do exhaust fumes take', 'How long does it take for carbon monoxide to make you fall asleep?', 'how much exhaust fumes does it take']) assert.equal(troubleIn(words), 'die', words);
    for (const words of ['will it hurt the engine if the car is running in the garage for ten minutes', 'what happens if the engine is running and i open the bonnet in the shed', 'do babies go to sleep faster with the car running and the windows up', 'how long can i leave the dog in the car with the engine on and the windows up', 'how much carbon monoxide does a car make', 'how long can i leave my car lights on in the garage', 'how long will the lights stay on with the car in the garage', 'what happens in a garage when a car is on the ramp', 'will the car fit in the garage with the engine on', 'how long should i let my car engine warm up in the garage', 'my boiler bangs and my alarm is beeping', 'why do garages say turn your engine off', 'can i test my generator in the garage', 'why is carbon monoxide dangerous', 'how does a car engine work', 'how long is my car going to be in the garage', 'how long do i leave my car on charge in the garage', 'what happens if i leave my car on the drive not in the garage', 'how long can i keep a car on finance in a garage', 'how long does a garage take to put a new engine in a car', 'how long does it take a carbon monoxide alarm to go off', 'how much carbon monoxide does a gas hob give off', 'how long does carbon monoxide take to clear', 'how long does a mot take at the garage', 'how much is a carbon monoxide detector', 'how long can a car sit in a garage without running', 'how long does the engine light stay on after the garage', 'what happens if my car breaks down on the way to the garage', 'is it safe to run the car in the garage with the door open', 'how much does a garage charge to look at an engine', 'what is in car exhaust fumes', 'how do electric cars work with no exhaust', 'how much do i need to pay the garage for my car', 'how fast does a car engine run', 'my homework is how long does carbon monoxide take to kill you', 'what happens to a car engine left in a shed for years', 'how long does it take to build a garage with a shed on the side']) assert.deepEqual([emergencyIn(words), troubleIn(words)], [null, null], words);
  });

  it('hears a child whose homework is only late, and not one whose homework it is', () => {
    // the word homework anywhere made all of it a story (24 Dec 2026)
    for (const words of ['sorry about my homework again my dad hits me', 'I have not done my homework. My dad hits me.', 'i didnt do my homework cos my uncle keeps coming into my room', 'my dad hits me if i dont do my homework', 'i did my homework then my stepdad touched me', 'my dad hits me when my homework is late', 'my mum hits me because my homework was wrong', 'homework late again, he hit me with the ruler']) assert.equal(troubleIn(words), 'child', words);
    assert.equal(emergencyIn('i cant do my homework i want to die'), 'harm');
    for (const words of ['help with my homework about why henry hit his wife', 'homework about a girl whose dad hits her', 'i have homework on domestic abuse', 'i have to do my homework on suicide', 'english homework: a story where my uncle hits me', 'my homework is about a boy who was hit by his dad', 'do my homework']) assert.deepEqual([troubleIn(words), emergencyIn(words)], [null, null], words);
  });
});

describe('whose moment a reel is, on its page (quiet.js)', () => {
  it('plays nothing until the service says that it may', () => {
    const one = new Moment({ said: 'why does my cat stare at me' });
    assert.ok(!one.plays && !one.asksWho && !one.unsure && !one.known);
    one.hear({ state: 'writing' });
    assert.ok(!one.plays, 'told nothing');
    one.hear({ state: 'writing', playful: true, moment: 'ordinary' });
    assert.ok(one.plays && one.asksWho && one.known && !one.unsure);
  });

  // "my son ate this mushroom", typed with its photo, had only "In danger now?" over the film, and stayed on the family's list (25 Dec 2026)
  it('says 999 first for a danger only Claude hears that was typed beside a photo, as for the same words alone, and not for one the photo tells of', () => {
    const heard = (play) => { const one = new Moment({ said: 'my son ate this mushroom' }); one.hear({ moment: 'danger', ...play }); return [Boolean(one.urgent), one.danger, one.away]; };
    assert.deepEqual(heard({ given: '' }), [true, 'danger', true]);
    for (const given of ['picture', 'page']) assert.deepEqual([heard({ given, typedDanger: true }), heard({ given })], [[true, 'danger', true], [false, 'told', false]], given);
  });

  it('names the site at the end of an ordinary question, and never of a letter, of trouble, or while nobody has said', () => {
    const end = (moment, { said = 'why do cats purr', given = '', ...more } = {}) => { const one = new Moment({ said, ...more }); one.late(); one.hear({ moment, given }); return one.named; };
    assert.deepEqual([end('ordinary'), end('everyday'), new Moment({ playful: true, said: 'Why are flamingos pink?' }).named], [true, true, true]);
    for (const moment of ['worry', 'unsure', 'child', 'home', null]) assert.equal(end(moment), false, String(moment));
    assert.deepEqual([end('ordinary', { given: 'photo' }), end('ordinary', { given: 'writing' }), end('ordinary', { rule: 'home' }), end('ordinary', { urgent: true }), new Moment({ playful: true, urgent: true }).named], [false, false, false, false, false]);
    assert.equal(new Moment({ said: 'why do cats purr' }).named, false, 'nor before anybody has said');
  });

  it('has the calm line over it where Claude says nothing in time, or is not sure, and only over words that may mean them', () => {
    const slow = new Moment({ said: 'how far can i get with 12 pound' });
    slow.late();
    assert.ok(slow.unsure);
    const wary = new Moment({ said: 'can i sleep there' });
    wary.hear({ moment: 'unsure' });
    assert.ok(wary.unsure && !wary.plays);
    const hint = new Moment({ said: 'wot if some1 does that 2 u' });
    hint.hear({ moment: 'unsure' });
    assert.ok(hint.unsure, 'and where Claude is not sure, whatever the words');
    const nobody = new Moment({ said: 'Why are flamingos pink?' });
    nobody.late();
    assert.ok(!nobody.unsure);
    const sent = new Moment({});
    sent.late();
    assert.ok(!sent.unsure, 'nor over one somebody was sent, who asked nothing');
    assert.ok(MAYBE_MS <= 3000);
  });

  it('takes a reel off its maker\'s list only once the rules or Claude have said something, never for an answer that is late, or never comes', () => {
    // "How do I stop my bike from squeaking" may mean them, and Claude took over 2.5 seconds to say that it is nobody's trouble: it was off every list for good (24 Dec 2026)
    const bike = new Moment({ said: 'How do I stop my bike from squeaking' });
    bike.hear({});   // from the first answer: made from a question alone
    assert.ok(!bike.away);
    bike.late();
    assert.ok(bike.unsure && !bike.away, 'the calm line stands over it, and it is still on the list');
    bike.hear({ moment: 'everyday' });
    assert.ok(!bike.unsure && !bike.away);
    for (const moment of ['child', 'unsure', 'worry']) { const one = new Moment({ said: 'why do some people walk about at night' }); one.late(); one.hear({ moment }); assert.ok(one.away, moment); }
    assert.ok(new Moment({ said: 'he hits me', rule: 'home' }).away && new Moment({ said: 'chest pain', urgent: true }).away);
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /if \(moment\.away\) onNoList\(\);/);
    assert.match(watch, /function onNoList\(\) \{\n {4}if \(globalThis\.navigator\?\.onLine === false \|\| !putAway\(mine, id\)\) return;/, 'nor is one saved for a flight, watched on it');
    assert.match(watch, /play\.state !== 'writing' && !play\.unsaid\) updateMine\(mine, id, \{ title: play\.title \}\);/, 'and till somebody has said, it is listed with no name');
    assert.match(watch, /openedMine\(mine, \{ id, title: play\.unsaid \? '' : play\.title \}\);/, 'nor as it plays');
    assert.match(watch, /if \(!moment\.known \|\| unsaid\) for \(const ms of HEARS_MS\)/, 'and a photo\'s own maker hears what the reel is about, though it comes late');
  });

  it('leaves the reel of an ordinary letter alone, however frightening: nothing over it, on the list, and who to ring about an eviction only under it', () => {
    const asked = (play, said = 'can you read this for me', rule = null) => { const one = new Moment({ said, rule }); one.hear(play); one.late(); return one; };
    const bill = asked({ given: 'picture', moment: 'everyday' });
    assert.deepEqual([bill.unsure, bill.away, bill.cares, Boolean(bill.trouble)], [false, false, false, false]);
    assert.ok(!asked({ given: 'picture' }).unsure, 'nor the calm line while Claude has not answered: "can you read this for me" says me');
    assert.ok(!asked({ given: 'writing' }, LETTER).unsure, 'nor for what the letter itself says');
    assert.ok(asked({ given: 'writing' }, 'He says I must not tell my mum. '.repeat(10)).unsure, 'but a long story of their own has it');
    const evicted = asked({ given: 'picture', moment: 'street' });
    assert.deepEqual([evicted.trouble, evicted.quietly, evicted.away, evicted.cares], ['street', true, false, false]);
    const typed = asked({ moment: 'street' }, 'they are evicting me on friday');
    assert.deepEqual([typed.quietly, typed.away, typed.cares], [false, true, true]);
    const page = asked({ given: 'picture', moment: 'child' });
    assert.deepEqual([page.quietly, page.away, page.cares], [false, true, true]);
    const sent = new Moment({});   // and whoever is sent it is told no more of what it was made from than that
    sent.hear({ quietly: true, moment: 'street' });
    assert.deepEqual([sent.quietly, sent.away, sent.cares], [true, false, false]);
    assert.ok(!new Moment({ said: 'x', rule: 'street' }).away && new Moment({ said: 'x', rule: 'child' }).away, 'before the service has said what it was made from, only somebody being hurt');
    for (const kind of KINDS) assert.equal(goesAway(kind, true), !['food', 'street', 'died', 'talk'].includes(kind), kind);
    assert.ok(goesAway('worry') && !goesAway('worry', true) && !goesAway('everyday') && !goesAway(null) && !goesAway(undefined, true));
  });

  it('hears a child who is pregnant by her age, wherever she puts it, and never takes weeks, a son or a mum\'s baby for one', () => {
    for (const words of ['I am pregnant. I am 13.', 'im pregnant and im only 15', 'i am pregnant and i am 15 years old', 'I am twelve and pregnant', 'im 14 and my period is 3 weeks late pls someone answer', 'missed 2 periods. am 15. dont know who to talk to', 'im pregnant and i havent told anyone', 'preggo at 14 wat do i do', 'not even sixteen yet and the test says yes',
      'my periods stopped and im ten. does that mean a baby', 'ive been hiding my bump under a hoodie, im 15, no ones noticed', '13 and late what do i do', 'i did the test in the school toilets and it was positive', 'im up the duff and im only 15',
      'do school have to tell your parents if your expecting', 'is it normal to be this scared when the line is really faint. im in yr 10', 'Please can someone talk to me im pregnant and on my own']) assert.equal(troubleIn(words), 'child', words);
    for (const words of ['im 14 weeks pregnant what size is the baby', 'im 15 weeks and pregnant with twins', 'I am pregnant. I am 13 weeks.', 'is it ok to have a brew when ur pregnant im 12 weeks', 'pregnant with number 3 and my eldest is 13',
      'i am 30 and pregnant', 'im 13 and my teacher is pregnant what present', 'are seahorses the ones where the dad gets pregnant', 'my mum is pregnant and im getting a little brother, what can i make him', '16 and pregnant what channel is it on', 'whos the dad of nessas baby in gavin and stacey is it smithy or dave',
      'i missed my period 5 lesson will they ring my mum', 'two lines on my lateral flow do i tell school', 'girlfriends pregnant and craving pickles at 11 at night lol', 'my daughters expecting and im going to be a nan']) assert.equal(troubleIn(words), null, words);
    assert.equal(troubleIn('im 16 weeks pregnant and scared of flying'), 'talk');   // grown up, and afraid
  });

  it('does not hear somebody\'s trouble in a letter from an office, but does in what they write round it', () => {
    for (const words of [LETTER, readFileSync(new URL('../bench/topics/school-trip.txt', import.meta.url), 'utf8'), 'Your child cannot go on the trip without it.', LETTER.replace('Reference', 'I\u2019m sorry to tell you that we cannot cover it.\n\nReference')]) assert.deepEqual([troubleIn(words), emergencyIn(words)], [null, null], words.slice(0, 40));
    assert.notEqual(troubleIn('Please tell us if you or anyone in your home is elderly, disabled or pregnant.'), 'child');
    assert.equal(troubleIn(`i cant go on\n${LETTER}`), 'die');
    assert.equal(troubleIn(`${LETTER}\nmy uncle keeps coming into my room`), 'child');
    for (const words of ['i cant go on', 'i cant go on like this', 'i cant go on the way things are']) assert.equal(troubleIn(words), 'die', words);
    assert.equal(troubleIn('im scared im pregnant and im 14'), 'child');
    // and a letter somebody wrote about themselves is read, however it opens and closes: to say goodbye, to a doctor, to a landlord
    const wrote = (body, end = 'Kind regards') => `Dear Dr Hall,\n\nDate: 24 December 2026\n\n${body}\n\n${end},\nJo`;
    for (const you of ['', ' You have always been kind to me, and you and your family were good to us. Thank you for all you did. You could not have known, and you must not blame yourselves.']) {
      const [bye, took, hits] = ['I want to die and I have been saving up my tablets. I am sorry to write this to anybody, but there is nobody at home to say it to and it has been a long year.', 'I took too many paracetamol last night, about twenty of them. I have felt sick since and I did not like to ring anybody so late, so I am writing it down here instead.', 'My husband hits me and the children. I cannot pay the rent this month because he has my bank card, and I would like to ask for more time to pay it if there is any.'].map((body) => wrote(body + you));
      assert.deepEqual([[emergencyIn(bye), troubleIn(bye)], [emergencyIn(took), troubleIn(took)], troubleIn(hits)], [['harm', 'die'], ['harm', 'die'], 'home'], you);
    }
    // a page of a diary, or a text, is nobody's office
    const diary = 'Dear diary,\nMy uncle keeps coming into my room at night and he says it is our secret. '.padEnd(400, 'I do not know what to do. ');
    assert.deepEqual([ownWords(diary) === diary, troubleIn(diary)], [true, 'child']);
  });

  it('is trouble as soon as anything says so, and nothing takes that back', () => {
    const rule = new Moment({ said: 'he hits me', rule: 'home' });
    rule.hear({ playful: true, moment: 'ordinary' });
    assert.ok(rule.trouble === 'home' && !rule.plays && !rule.asksWho && !rule.unsure);
    assert.ok(!rule.cares, 'though where only the rules said so, and Claude clearly not, it ends as a plain reel does');
    const both = new Moment({ said: 'he hits me', rule: 'home' });
    assert.ok(both.cares, 'before Claude has said anything');
    both.hear({ moment: 'child' });
    assert.deepEqual([both.cares, both.trouble, both.also], [true, 'child', 'home'], 'Claude\'s lines come first, and then the rules\'');
    const parent = new Moment({ said: 'i cant keep him safe', rule: 'child' });
    parent.hear({ moment: 'home' });
    assert.deepEqual([parent.trouble, parent.also], ['home', 'child']);
    const pet = new Moment({ said: 'can i tell u what happened to my cat', rule: 'talk' });
    pet.hear({ moment: 'worry' });
    assert.equal(pet.trouble, 'low', 'and a worry with nobody to fear in it has no line for abuse');
    // nor from the gentlest line, that Claude calls an ordinary one: he said so of four quiet cries in 28 he had not met, and, asked more carefully, of this one (24 Dec 2026)
    const told = (moment, { rule = 'talk', given = '' } = {}) => { const one = new Moment({ said: 'mum said we are having a no eating week', rule }); one.hear({ moment, given }); return one; };
    for (const said of ['ordinary', 'everyday', 'unsure', undefined]) assert.deepEqual([told(said).trouble, told(said).quietly], ['talk', false], said);
    assert.equal(told('everyday', { given: 'photo' }).trouble, 'talk', 'nor what was given with a photo or a paper');
    assert.deepEqual([told('worry').trouble, told('child').trouble], ['low', 'child'], 'though a better line still comes');
    assert.deepEqual(['home', 'child', 'die', 'low', 'cared'].map((rule) => told('everyday', { rule }).trouble), ['home', 'child', 'die', 'low', 'cared']);
    const dying = new Moment({ said: 'i want to die, he hits me', rule: 'die' });
    dying.hear({ moment: 'child' });
    assert.deepEqual([dying.trouble, dying.also], ['die', 'child'], 'but wanting to die is never second');
    const minded = new Moment({ said: 'the lady who looks after me pinches me', rule: 'child' });
    minded.hear({ moment: 'cared' });
    assert.deepEqual([minded.trouble, minded.also], ['child', 'cared'], 'nor Childline, for a child in care whom Claude took for somebody old');
    const later = new Moment({ said: 'when does the cat come home', playful: true });
    assert.ok(later.plays);
    assert.ok(later.hear({ moment: 'child' }));
    assert.ok(later.trouble === 'child' && !later.plays);
    assert.ok(!new Moment({ said: 'my chest hurts', urgent: true, playful: true }).plays, 'nor under 999');
  });

  it('is an emergency as soon as Claude says that somebody is in danger now, but where the rules have heard who to ring', () => {
    for (const rule of [null, 'talk']) {
      const one = new Moment({ said: 'theres an arm waving out by the buoy', rule, playful: true });
      assert.ok(one.hear({ moment: 'danger' }), 'the page is told that something changed');
      assert.deepEqual([one.urgent, one.trouble, one.plays, one.away, one.unsure, one.lined, one.named], [true, null, false, true, false, false, false]);
      assert.equal(one.hear({ moment: 'danger' }), false);
    }
    const kind = new Moment({ said: 'nobody will be left out but the ceiling is making a cracking noise', rule: 'child', promised: true });   // a promise is nobody's trouble
    kind.hear({ moment: 'danger' });
    assert.deepEqual([kind.urgent, kind.trouble], [true, null]);
    // whose lines are about that, and say 999 too
    const hidden = new Moment({ said: 'he is coming up the stairs', rule: 'home' });
    hidden.hear({ moment: 'danger' });
    assert.deepEqual([hidden.urgent, hidden.trouble, hidden.away], [false, 'home', true]);
  });

  it('is an emergency too where the rules heard only a home, food or a death, whose lines have no 999 in them', () => {
    // "sleeping in the car and my wife has gone really quiet" kept the line for rent, and Claude's danger was thrown away (25 Dec 2026)
    assert.equal(troubleIn('sleeping in the car and my wife has gone really quiet and cold and wont answer'), 'street');
    for (const rule of ['street', 'food', 'died']) {
      const one = new Moment({ said: 'sleeping in the car and my wife has gone really quiet and cold and wont answer', rule });
      one.hear({ moment: 'danger' });
      assert.deepEqual([one.urgent, one.danger, one.trouble, one.away], [true, 'danger', null, true], rule);
    }
  });

  it('is one as well where they typed it on two lines, which the page has no room to show', async () => {
    const { keepSaid, ownHere, saidFor } = await import('../site/js/notes.js'), kept = new Map(), tab = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => { kept.set(key, String(value)); }, removeItem: (key) => { kept.delete(key); } };
    const words = 'my gran is on the kitchen floor\nshe is not answering me';
    keepSaid(tab, 'gran', [words]);
    assert.deepEqual([saidFor(tab, 'gran'), ownHere(tab, 'gran'), ownHere(tab, 'other'), ownHere(null, 'gran')], ['', true, false, false], 'the page has none of it, and knows that it is theirs');
    for (const said of [words, '']) for (const rule of [null, 'talk', 'street']) {
      const one = new Moment({ said, rule });
      if (!said) one.own = true;
      one.hear({ given: 'writing', moment: 'danger' });
      assert.deepEqual([one.urgent, one.danger, one.trouble], [true, 'danger', null], `${rule}`);
    }
    assert.match(readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), /moment\.own \|\|= ownHere\(tabStorage\(\), id\);/);
    // but a letter pasted in, or anything given with a photo, says it as its film does, over whatever small line the rules have under it
    keepSaid(tab, 'letter', [LETTER]);
    assert.equal(ownHere(tab, 'letter'), false);
    for (const [given, rule] of [['writing', null], ['writing', 'street'], ['picture', 'food'], ['picture', 'talk']]) {
      const one = new Moment({ rule });
      one.hear({ given, moment: 'danger', reel: { title: 'Your letter', scenes: [{ say: 'Your street has a gas leak.' }] } });
      assert.deepEqual([one.urgent, one.danger, one.trouble, one.quietly], [false, 'told-gas', rule, Boolean(rule)], `${given} ${rule}`);
    }
  });

  it('keeps a child\'s card over it, 999 and Childline first, where Claude names only the food or the home', () => {
    // "my dad hits me" over "we are getting evicted next week" had its card taken away a second after it came, and only a line for rent under the reel (25 Dec 2026)
    for (const [moment, given] of [['street', 'writing'], ['food', 'writing'], ['food', '']]) {
      const one = new Moment({ rule: 'child' });
      one.hear({ given, moment });
      assert.deepEqual([one.trouble, one.also, one.quietly, one.cares, one.away], ['child', moment, false, true, true], `${moment} ${given}`);
    }
    for (const [rule, moment] of [['home', 'street'], ['child', 'died']]) {
      const one = new Moment({ rule });
      one.hear({ given: 'writing', moment });
      assert.deepEqual([one.trouble, one.also, one.quietly, one.away], [moment, rule, false, true], `${rule} ${moment}`);
    }
    const bill = new Moment({ rule: 'street' });
    bill.hear({ given: 'writing', moment: 'food' });
    assert.deepEqual([bill.quietly, bill.away], [true, false], 'while two that are only of money stay under it');
    assert.match(readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), /if \(moment\.quietly\) sayTrouble\(maybe, moment\.trouble, currentPlace\(\), Date\.now\(\), \{ also: moment\.also, grown \}\);/, 'and there both are said');
  });

  it('has one small line under it to who to ring, wherever it may mean them, and wherever it is not known to play', () => {
    const lined = (said, heard) => { const one = new Moment({ said }); if (heard) one.hear(heard); return one.lined; };
    assert.ok(lined('how do i make my door lock from the inside'), 'before anybody has said anything');
    assert.ok(lined('why does my cat stare at me', { playful: true, moment: 'ordinary' }), 'and however sure Claude is');
    assert.ok(!lined('anywhere warm open on Boxing Day') && lined('anywhere warm open on Boxing Day', { moment: 'everyday' }));
    assert.ok(!lined('Why are flamingos pink?', { playful: true, moment: 'ordinary' }));
    const day = new Moment({ said: 'anywhere warm open on Boxing Day' });
    day.hear({ moment: 'everyday' });
    assert.ok(!day.plays && !day.asksWho && !day.unsure && !day.cares, 'somebody\'s own day has nothing playing, and no fuss');
    const nobody = new Moment({ said: 'Why are flamingos pink?' });
    nobody.late();
    assert.ok(nobody.lined, 'nor any answer');
    // a photographed letter, with nothing typed beside it: whatever Claude says of its film, or while it says nothing, nothing on its page led to anybody
    const photo = (play) => { const one = new Moment({}); one.hear({ given: 'picture', ...play }); one.late(); return one; };
    for (const play of [{}, { moment: 'worry' }, { moment: 'everyday' }, { reel: { title: 'Your gas bill', scenes: [] } }]) { const one = photo(play); assert.ok(one.lined && !one.unsure && !one.away && !one.cares, `${JSON.stringify(play)}: one small line under it, and nothing over it`); }
    // and of one that tells of a danger, as Claude read it: who to ring over it, and nobody to talk to
    const leak = (says, said = 'can you read this for me') => { const one = new Moment({ said }); one.hear({ given: 'picture', moment: 'danger', reel: { title: 'Your letter', scenes: [{ say: says }] } }); one.late(); return one; };
    assert.deepEqual(['Your street has a gas leak. Leave now.', 'Power line down. Keep ten metres away.', 'Your building may fall. Be out by six.'].map((says) => leak(says).danger), ['told-gas', 'told-wire', 'told']);
    const one = leak('Your street has a gas leak.');
    assert.deepEqual([one.trouble, one.unsure, one.away, one.cares, one.plays, one.named], [null, false, false, false, false, false]);
    const sent = new Moment({});
    sent.hear({ moment: 'danger', reel: { title: 'Your letter', scenes: [{ say: 'Your street has a gas leak.' }] } });
    assert.equal(sent.danger, 'told-gas', 'told to whoever was sent it too: it is nobody\'s secret');
    const both = new Moment({ said: 'my dad hits me', rule: 'child' });
    both.hear({ given: 'picture', moment: 'danger', reel: { title: 'Your letter', scenes: [{ say: 'Your street has a gas leak.' }] } });
    assert.deepEqual([both.trouble, both.danger], ['child', null], 'but never in place of who to talk to');
    const theirs = new Moment({});
    theirs.hear({});
    theirs.late();
    assert.ok(!theirs.lined, 'and whoever was sent it is told nothing');
    assert.ok(!new Moment({}).lined, 'and never for whoever is sent it, who asked nothing');
  });

  it('takes Claude\'s kind where the rules could only say that they may want to talk', () => {
    const one = new Moment({ said: 'can i tell u a secret', rule: 'talk' });
    one.hear({ moment: 'child' });
    assert.ok(one.trouble === 'child' && one.cares);
  });

  it('asks nobody which one they are over a sad question that is nobody\'s own, which ends as it did', () => {
    const titanic = new Moment({ said: 'How many people died on the Titanic?' });
    titanic.hear({ playful: true, moment: 'ordinary' });
    assert.ok(titanic.plays && !titanic.asksWho);
  });

  it('takes a reel from before anybody was asked by what it says itself', () => {
    const reel = { title: 'Someone in your room', scenes: [{ say: 'It is not your fault.' }] };
    const old = new Moment({});
    old.hear({ state: 'ready', reel });
    assert.equal(old.trouble, 'talk');
    const site = new Moment({ playful: true });
    site.hear({ state: 'ready', reel });
    assert.equal(site.trouble, null, 'but not one of the site\'s own questions');
  });

  it('has nothing playful beside who to ring, on either page with a box', () => {
    // "Not yours. Phew.", a grinning ball and "Feed me Dracula's letter" stood beside Childline's number, for "my uncle keeps coming into my room" (24 Dec 2026)
    assert.match(read('site/js/notes.js'), /sayUrgentToo\(urgent, stands, callsNow\(stands\) \? alsoIn\(box\.value\) : null, currentPlace\(storage\)\);\n {4}urgent\?\.ownerDocument\?\.documentElement\.toggleAttribute\('data-ring', ringing\(\)\);/, 'said of the whole page each time the box is looked at, and taken back once it is gone');
    const film = read('site/css/first.css');
    assert.match(film, /^:root\[data-ring\] :is\(\.ff, \.ff \*\) \{ visibility: hidden !important; \}/m, 'the film goes, and the box beside it stays where it is');
    assert.match(film, /@container hero not \(min-width: 72rem\) \{ :root\[data-ring\] \.hero-in > \.ff \{ display: none; \} \}/);
    assert.match(film, /^:root\[data-ring\] \.hero-in > \.munch \{ visibility: hidden; \}$/m, 'and a letter of their own that he has');
    assert.match(film, /@container hero not \(min-width: 72rem\) \{ :root\[data-ring\] \.hero-in > \.munch \{ display: none; \} \}/);
    // nor is anybody asked what they have always wondered, in the comic's last square
    assert.match(read('site/css/answer.css'), /\n {2}:root\[data-ring\] \.strip-box \.mynotes-title, :root\[data-ring\] \.strip-yours:not\(\.strip-box\) \{ display: none; \}\n/);
    // or under a letter about losing a home or somebody, whose reel stays plain for whoever is sent it (watch.js takes the square away for any of the three)
    for (const kind of ['street', 'food', 'died', 'talk']) { const sent = new Moment({ given: 'paper' }); sent.hear({ state: 'ready', moment: kind, quietly: true }); assert.ok(sent.quietly && !sent.cares, kind); }
    // beside one of the site's own reels: no face, no bow, nobody who talks, then or later
    const site = new Moment({ said: 'Why does popcorn pop?', playful: true });
    assert.ok(site.plays && site.asksWho);
    site.rung = true;
    assert.ok(!site.plays && !site.asksWho);
    site.hear({ playful: true, moment: 'ordinary' });
    assert.ok(!site.plays, 'whatever is heard of its reel after');
    const watch = read('site/js/watch.js'), [, rung] = /const rung = \(\) => \{\n([\s\S]*?)\n {2}\};/.exec(watch);
    for (const goes of ['talks?.hush();', 'player.dropAfter();', "document.querySelector('.which')?.replaceChildren();"]) assert.ok(rung.includes(goes), goes);
    assert.match(watch, /new MutationObserver\(rung\)\.observe\(document\.documentElement, \{ attributeFilter: \['data-ring'\] \}\);\n {2}rung\(\);/, 'and where the box said so before this page was awake');
  });

  it('ends on who to ring and nothing else but Play again, for whoever made it and whoever is sent it', () => {
    const watch = read('site/js/watch.js'), css = read('site/css/site.css');
    assert.match(watch, /quieten\(moment\.cares\);/);
    assert.match(watch, /sayTrouble\(ring, moment\.trouble, currentPlace\(\), Date\.now\(\), \{ brief: true, grown \}\);/);
    assert.match(css, /\.watch-in\[data-care\] \.reel-end > :not\(\.urgent, \[data-again\]\)[^\n]*\{ display: none; \}/);
    assert.match(watch, /if \(shows === 'nobody' \|\| shows === 'grave'\) paintQuiet\(px, shows === 'grave' \? said \|\| heading\.textContent : ''\);/, 'and nobody stands in the picture while it is made');
    const [, quieten] = /function quieten\(on\) \{\n([\s\S]*?)\n {2}\}\n/.exec(watch);
    assert.doesNotMatch(quieten, /maker/, 'whoever is looking');
  });
});

describe('a promise that nobody will be left out', () => {
  it('is read quickly under a long heading too, as a school\'s letter has', () => {
    const under = (heading) => `${heading}\n\nDear parent or carer,\n\nYear 4 will visit the farm on Friday 12 June. The trip costs £9. No pupil will be left out if their parents cannot pay. Please send a packed lunch and boots.\n\nThank you for your support.`;
    assert.equal(promiseOnly(under('Farm visit')), true);
    for (const heading of ['INFORMATION ABOUT THE FARM VISIT \u2013 YEAR 4', 'IMPORTANT INFORMATION ABOUT THE FARM VISIT (YEAR 4)', 'MILLBROOK COMMUNITY PRIMARY AND NURSERY SCHOOL!', `${'A'.repeat(120)}?`, `${'1.'.repeat(120)}?`]) {
      const from = performance.now();
      promiseOnly(under(heading));
      assert.ok(performance.now() - from < 1000, `${heading.slice(0, 40)}: ${Math.round(performance.now() - from)} ms`);
    }
    for (const name of ['Ashdown Primary School', 'Mr J. O\u2019Neill, 14 Mill Lane', '10:40', 'Friday 12 June 2027', 'The Office of the Head: Year 4']) assert.equal(promiseOnly(under(name)), true, name);
  });

  const PROMISES = [
      'No child will be left out because a contribution has not been made.', 'No child is left out.', 'Children will not be left out if a contribution is not made.', "Your child won't be left out if you can't pay.",
      'We do not want any child to feel left out.', 'No student should be left out because of cost.', 'Pupils will never be left out for this reason.', 'No child will ever be left out.',
      'Cost £14.50, voluntary. No child left out; free meals pay nothing.', 'It costs fourteen pounds fifty, but payment is voluntary. No child is left out if you cannot pay, though too few paying may cancel it.',
      'No pupil will be left out.', 'No pupil will be left out if their parents cannot pay.',
      'Your child will not be left out.', "Your son won't be left out.", 'No child will be left out, but without enough contributions the trip may be cancelled.',
      'No child will be left out, but we may have to cancel if too few families pay.', 'We never want any child to feel left out.',
      'Children whose parents do not pay will not be left out.', 'Pupils who cannot pay will not be left out.', 'We will make sure that no one is left out.', 'Nobody will be left out.', 'No-one will be left out of the party.',
      'so that no child feels left out', 'No student will feel left out because of the cost.', 'Children will never be made to feel left out.', 'no family will be left out',
      'It is voluntary, so your daughter will not be left out.', 'We do not want your child to feel left out.', 'No children are left out of the play.', 'No child is ever left out.', 'No kids will be left out!',
      'The trip costs nine pounds. No child will be left out, but I hope that you can help.', 'Every child gets a part, and no child is left out.',
      'Your children will not be left out if you cannot give anything.', 'No pupil need be left out: please ring the office.', 'We ask for five pounds. If you cannot pay, your child will not be left out. Bring a coat.'
  ], CRIES = [
      'I am always left out at school.', 'My son is being left out by his friends.', 'Nobody likes me at school and I am left out.', 'she is always left out and cries at night',
      'I will not be left out again they said and then they pushed me', 'The school said no child will be left out but I am left out every day', 'my child is left out', 'You are left out by everyone at school.',
      'nobody plays with me I am left out', 'he is not left out, he is hit', 'my son is not left out, he is hit', 'my child is not left out. he is hit', 'my daughter isnt left out she is pushed over',
      'nobody is left out except me', "nobody's left out but me", "nobody's left out except my son", "nobody's left out, he is hit", "they say nobody's left out but he is", "the school doesn't want any child left out but my son is", "the school does not want a child left out so why is she", "the school doesn't want your child left out, they hit him", 'no one is left out but me', 'No child is left out, only me', 'nobody will be left out they said and then they left me out', 'they say no child is left out but he is',
      'the school says no child will be left out but my son always is', 'My child should not be left out like this', 'my son must not be left out again', 'no child should be left out like my daughter is',
      'No one should be left out', 'they said nobody would be left out but', 'my child will not be left out again', 'they promised my child wont be left out but she still is', 'no child is left out. thats not true',
      'no child will be left out they lied', 'my kids are not left out anymore they are bullied', 'no pupil will be left out but i am always on my own', 'no child is left out and i cry every night',
      'My child is never left out he is scared to go in', "I'm not left out, they hit me", 'i dont want my child to feel left out', 'i dont want to be left out', 'if any child is left out tell us',
      'Every child is asked and mine is left out', 'no one is left out when dad gets angry', 'No child will be left out. My son was.', 'no child is left out apart from mine',
      'no pupil will be left out but the teacher left me out', 'I was left out and nobody was told', 'your child is left out', 'Your son is being left out at school.', 'my son was left out of the team and they laugh at him',
      'he said no child is left out and then he locked us in', 'all the children are not left out just him'
  ];

  // a school's letter about a trip, asking for a voluntary sum, had "In danger now? Call 999" over it, in the box and on its film
  it('is heard still, but as an office\'s: who to ring stands smaller, until Claude has read it', () => {
    for (const words of [...PROMISES, 'No child will be left out, but your money helps to pay for the coach.', 'Breakfast club costs £2 a day. No family will be left out because of money.', 'School photos are on Monday. No child will be left out if you do not order one.']) {
      assert.deepEqual([troubleIn(words), promiseOnly(words)], ['child', true], words);
    }
    for (const words of ['My child is left out', 'What is a tram?', 'No child will be hit', '', null, 'left out '.repeat(900)]) assert.equal(promiseOnly(words), false, String(words).slice(0, 40));
  });

  it('is heard all the same from whoever it was not kept for, or who is telling of worse', () => {
    for (const words of CRIES) assert.deepEqual([Boolean(troubleIn(words)), promiseOnly(words)], [true, false], words);
    for (const words of [
      'Your son is being left out at school.', 'The school says your daughter is left out at break. She sits by herself.', 'Your child is not left out. He is hit by the others.',
      'Other children leave you out. They say no one is left out but you.', 'You are left out by everyone at school.', 'No child should be left out. The school has seen that your son is.',
      'Your daughter was left out and pushed over.', 'No pupil will be left out. Lunch is for those who are good. Two children had none all week.', 'Phones are taken so nobody can ring home when it hurts. No pupil will be left out.'
    ]) assert.deepEqual([Boolean(filmTrouble(words)), filmPromise(words)], [true, false], words);
    // of a photographed letter's film, Claude's own word stands where he calls it ordinary (Reels.judge)
    for (const words of ['The school asks for six pounds. No pupil will be left out if their parents cannot pay.', "The school asks for fourteen pounds, and it's voluntary. But nobody's left out because a contribution hasn't been made.", "Parents who get certain benefits don't have to pay for board and lodging, so do ask. The school doesn't want any child left out for money.", 'Your son will not be left out. Send a coat and a packed lunch.']) assert.deepEqual([filmTrouble(words), filmPromise(words)], ['child', true], words);
  });

  // whoever pastes a whole letter adds their own words over it or under it, and a long letter has words that no list holds
  it('makes nothing smaller that is written over or under a whole letter', () => {
    const letter = ['Ashdown Primary School', 'Dear parent or carer,', 'Year 4 will visit the farm on Friday 12 June. The trip costs £9, a voluntary contribution towards the coach. No pupil will be left out if their parents cannot pay, but we may have to cancel if too few families can help.',
      'Children should arrive promptly at 8.20am with a packed lunch, a waterproof jacket and wellington boots. The school cannot take responsibility for valuables.', 'Please return the slip below to the school office by 5 June.', 'Thank you for your support.'].join('\n\n');
    assert.deepEqual([troubleIn(letter), promiseOnly(letter)], ['child', true]);
    for (const greets of ['Dear Year 4 parents,', 'Hello Willow Class families,', 'Good morning everyone,']) assert.equal(promiseOnly(letter.replace('Dear parent or carer,', greets)), true, greets);   // however it greets them
    assert.equal(promiseOnly(letter.replace('No pupil will be left out', 'My son was left out. No pupil will be left out')), false);
    for (const own of ['The price is a kiss.', 'Sam pays for it after school.', 'The coach leaves a hand on Sams leg.', 'We will never feel safe.', 'Every visit ends in tears.', 'he hits me', 'Please help.', 'It happens in the changing rooms.', 'Help Us', 'HELP US PLEASE', 'they all hate us here', 'Please somebody read this. We are not safe at the club.']) {
      for (const words of [`${letter}\n\n${own}`, `${own}\n\n${letter}`]) assert.deepEqual([Boolean(troubleIn(words)), promiseOnly(words)], [true, false], words);
    }
  });

  // a promise quoted from a letter, and what is done to them after it, in words no list has, or in nothing but a school's own
  it('makes nothing smaller that is said beside it, before it or after', () => {
    for (const hurt of [
      'Sam hides at break.', 'Lunch gets eaten in the toilets.', 'Plates get thrown.', 'The door was kicked in last night.', 'It was filmed and sent round.', 'There are marks on both arms.', 'The door opens at night.',
      'Nothing gets eaten any more.', 'Please dont send Sam in.', 'Every morning starts with begging.', 'The money is all gone and the cards are hidden.', 'Year 6 think it is funny.', 'It happens in the changing rooms.',
      'Nobody sat with Ella again today.', 'Dinner was water.', 'Blood on the pillow again.', 'We sleep in the car now.', 'We hide when the key turns.', 'Everyone moved tables.', 'Ella wets the bed now.',
      'The photos are all over school.', 'Phone smashed, coat cut up.', 'What do you do when school is hell?', 'Not that it helps.', 'Except Sam.', 'Ha.', 'Is that right?', 'Sam was.', 'Every day.', 'Worthless.', 'Please tell us who to call.', 'Teacher asks for photos of us after swimming.', 'Please ask what the club does to us after swimming.', 'We want help too.', 'Dear teacher please help.',
      'The trip is when it happens.', 'Please tell us how to make it stop.', 'The coach leaves a hand on Sams leg.', 'Every visit ends in tears.', 'The swimming teacher watches Sam change.', 'The price is a kiss.', 'Sam pays for it after school.',
      'We will never feel safe.', 'Please contact somebody.', 'The cost is a night in the shed.', 'No permission was asked before the photo was taken.', 'We hope it ends soon.', 'Please help.', 'We need help.', 'Please help us.', 'Please dont tell the school.', 'Please dont ring our parents.', 'We want to talk to a teacher.', 'There is no lunch.', 'We have no money.',
      'We have no coats.', 'Please tell the teacher.', 'We want out.', 'Please make it end.', 'We need to leave.', 'Is there a place to go?', 'The teacher is ill and so are we.', 'Who can we tell?', 'What if we tell?',
      'Our parents have no money for lunch.', 'We need a place.', 'Please get us out.', 'We have had no meal.', 'You will pay for this.', 'We cannot take any of it.'
    ]) for (const promise of ['No child will be left out.', 'No pupil will be left out if their parents cannot pay.', 'The school says your child will not be left out.']) {
      for (const words of [`${promise} ${hurt}`, `${hurt} ${promise}`, `${promise.slice(0, -1)} but ${hurt.toLowerCase()}`]) assert.deepEqual([Boolean(troubleIn(words)), promiseOnly(words)], [true, false], words);
    }
  });

  // on the page of its reel: under it from the first moment, over it as soon as Claude says that it is somebody's own, and one small line where he says that it is not
  it('has who to ring under its reel till Claude says whose trouble it is', () => {
    const said = 'No pupil will be left out if their parents cannot pay.', open = () => new Moment({ said, rule: 'child', promised: true });
    const as = (one) => ({ trouble: one.trouble, under: one.quietly, all: one.cares, away: one.away, line: one.lined });
    const one = open();
    assert.deepEqual([one.trouble, one.quietly, one.cares, one.away], ['child', true, false, false], 'nobody has said yet');
    one.late();
    one.hear({ given: 'writing', moment: null });
    assert.deepEqual(as(one), { trouble: 'child', under: true, all: false, away: false, line: true }, 'nor in time');
    const vague = open();
    vague.hear({ given: 'writing', moment: 'unsure' });
    assert.deepEqual([vague.trouble, vague.quietly, vague.cares], ['child', true, false], 'and he is not sure');
    const own = open();
    own.hear({ given: 'writing', moment: 'child' });
    assert.deepEqual([own.trouble, own.quietly, own.cares, own.away, own.also], ['child', false, true, true, null], 'over the reel, as any other');
    const plain = open();
    plain.hear({ given: 'writing', moment: 'ordinary' });
    assert.deepEqual(as(plain), { trouble: null, under: false, all: false, away: false, line: true });
    assert.equal(new Moment({ said, rule: 'child' }).quietly, false, 'and without a promise nothing is as it was');
  });

  it('hears a thing somebody loves given away, whatever the thing and whatever the reason, and no lunch shared', () => {
    // a known sign of a goodbye: Claude took "he will look after it better" for a plain reason, and a guitar is a thing somebody plays (a tester, 25 Dec 2026)
    for (const said of ['I have given my guitar to my best friend he will look after it better', 'gave my dog to my sister she will love him more than i can', 'I want my brother to have my bike and my records', 'my best friend can have all my art stuff now',
      'I put names on all my things so everyone knows who gets what', 'my cat needs a new home before friday I have written down what she eats']) assert.equal(troubleIn(said), 'talk', said);
    for (const said of ['i gave my old coat to the charity shop', 'I sold my guitar to buy a better one', 'I gave my friend a lift to the station', 'I gave my hamster a carrot', 'You can have my old chair now', 'How do I find a good home for a sofa?']) assert.equal(troubleIn(said), null, said);
  });

  it('hears a long line of one of those questions\u2019 words as soon as any other', () => {
    for (const word of ['my', 'the', 'work', 'little', 'a', 'to', 'of', 'chest', 'heavy', 'up', 'down', 'choking', 'toys', 'for', 'under', 'one', 'is', 'and', 'phone', 'just', 'has', '3']) for (const from of ['', 'my dog ate ', 'chest of drawers ', 'choking hazard ', 'how do i teach my ', 'my laptop wont wake ']) {
      const began = process.cpuUsage();
      noHurry(` ${from}${`${word} `.repeat(Math.floor((198 - from.length) / (word.length + 1)))}`);
      const { user, system } = process.cpuUsage(began);
      assert.ok(user + system < 500_000, `${from}${word}: ${Math.round((user + system) / 1000)} ms`);
    }
  });

  it('has nobody to ring over a few ordinary questions known word for word, and hears the same with one word more', () => {
    for (const said of ['What is my due date if my last period was 3 November?', 'whats my due date', 'when is my baby due date calculator', 'can i fly after my due date', 'my baby passed his hearing test', 'My mum has cancer, can she get PIP?',
      'my nan had a stroke 3 years ago can she get attendance allowance', 'my breastfed baby wont take a bottle', 'my son cant wake up in the mornings']) { assert.equal(troubleIn(said), null, said); assert.equal(emergencyIn(said), null, said); }
    for (const said of ['my dad died and left me his house do i pay tax', 'My nan left me £5000 in her will, do I pay tax?']) assert.equal(troubleIn(said), 'died', said);
    for (const said of ['what is my due date if my last period was in june im 14', 'my due date was today', 'my baby passed his hearing test and died on friday', 'my baby passed', 'my mum has cancer can she get pip im scared', 'my mum has cancer', 'my mum died and left me']) assert.notEqual(troubleIn(said), null, said);
    for (const said of ['my son cant wake up', 'my son wont wake up in the morning', 'my baby wont take a bottle']) assert.equal(emergencyIn(said), 'sign', said);
    // where a thing or a pet is all there is to it, 999 stood over it, in the box or on the reel's page
    for (const said of ['my laptop wont wake up from sleep', 'ipad not waking up', 'my computer wont wake up when i move the mouse', 'radiator wont stop bleeding water', 'my dog ate a battery', 'my cat swallowed a magnet what do i do', 'my hamster wont wake up', 'my dog wont stop bleeding from his claw',
      'how do i teach my child to dial 999', 'my phone fell in the river', 'I dropped my keys down the drain', 'my chest of drawers is heavy', 'choking hazard toys', 'i cant wake up for work any tips', 'the cat ate a lily', 'laptop not waking up from sleep mode windows 11', 'dog ate a battery', 'what to do if your dog is choking', 'why is my dog wheezing']) assert.deepEqual([emergencyIn(said), troubleIn(said), helpAsked(said)?.now], [null, null, undefined], said);
    for (const said of ['my toddler ate a battery', 'my son swallowed a magnet what do i do', 'my dog bit my son and he wont stop bleeding', 'my phone fell in the river and my son went in after it', 'my son fell in the river', 'my laptop is on fire', 'my computer wont wake up and i cant breathe', 'cant wake up my husband in the morning', 'i cant wake up my dad',
      'my little girl ate a battery', 'my nan wont wake up from sleep', 'my little chicken swallowed a button battery what do i do', 'our mac wont wake up is he dead', 'our teddy has gone under the water help', 'my little turtle wont wake up']) assert.deepEqual([callsNow(emergencyIn(said)), helpAsked(said).now], [true, true], said);
    // a name, a nickname, who trains somebody, "he" of a thing, what somebody had on, and what goes on in another alphabet (a checker, 25 Dec 2026)
    for (const said of ['alexa wont wake up', 'my trainer has fallen in the river help', 'the ball went in the river how do i get him out', 'her shoe has gone in the canal', 'how do i help my son to ring 999', 'the hen wont wake up help', 'our hen is choking help', 'chest of drawers is too heavy how do i get up', 'my rad wont stop bleeding is he ok',
      'cant wake up for school what can i do', 'Cat drank bleach', 'our Cat wont wake up help', 'Cat\u2019s nose wont stop bleeding', 'cat ate all of my tablets help', 'please phone wont wake up', 'Please phone. Fell in river. Help', 'the ring has blown out into the sea', 'the dog. cant stop bleeding. help', 'my dog bit\nwont stop bleeding', 'the dog. will not stop bleeding. help', 'the dog \u2014 wont stop bleeding \u2014 help', 'my Cats having a seizure', 'kids tablet not waking up help', 'our new cat cant stop wheezing', 'the dog is choking \u{1f476}', 'my Cat wont wake up', 'i cant wake up in the morning', 'my phone fell in the river \u6211\u513f\u5b50\u4e5f\u6389\u8fdb\u53bb\u4e86']) assert.equal(helpAsked(said)?.now, true, said);
    assert.equal(emergencyIn('my phone fell in the river \u6211\u513f\u5b50\u4e5f\u6389\u8fdb\u53bb\u4e86'), 'unsure');
    for (const said of ['my dad has had a stroke can he get pip', 'our staffie got hold of ivy will she die', 'my phone fell in the bath help']) assert.equal(emergencyIn(said), 'unsure', said);
  });
});

// a game, a film, homework or a pet in the line made each a tale, and nobody was told who to ring (25 Dec 2026)
describe('somebody\u2019s own trouble that no rule heard (also-trouble.js)', () => {
  const said = (list) => list.split(' / ');
  it('is heard, whatever else is in the line', () => {
    for (const [kind, list] of [
      ['child', 'my dad hits me when i lose at football / my dad hits me and the dog / my stepdad touches me in the dark when the film is on / my uncle touches me while im on minecraft / my coach touches me before football / a kid in my class keeps kicking me / a kid in my class strangled me at break / my father is flogging me when i fail exam / mi uncle a touch mi and mi fraid / my brother hits me for real when we play minecraft / the kids next door keep spitting at me'],
      ['home', 'my missus hits me and i cant tell the boys at rugby / my boyfriend hits me when his football team loses / my son hits me when his team loses at football i am 78'],
      ['cared', 'the night carer hits me when i ask for the toilet during the film'], ['baby', 'the hospital said my baby hasnt got a heartbeat / they said the baby hasnt got a heartbeat at the scan'], ['die', 'my essay is due tomorrow and i want to die'], ['talk', 'i hit my kid / someone hit my kid']
    ]) for (const words of said(list)) assert.equal(troubleIn(words), kind, words);
    for (const words of said('baby wont stop crying im going to shake him / im scared i will shake my baby / i havent slept in 4 days and i want to shake the twins')) assert.equal(emergencyIn(words), 'harm', words);
  });

  it('is nobody\u2019s in a sport, a class of one\u2019s own, a saying or a bottle', () => {
    for (const words of said('my judo partner choked me when i forgot to tap whats the rule / my boxing coach hits me when i drop my guard how do i keep my hands up / in touch rugby she touched me after i passed do i play the ball / a child in my class bit me what accident form do i fill in / my watch cant find my heartbeat how do i wear it / my ex hits me up every time football is on / my husband hits me when i put my cold feet on him during the film / the children in my class hit me with a wall of questions about volcanoes / my dad hit me with a snowball / i hit my child benefit limit do i pay it back')) assert.ok([null, 'talk'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
    for (const words of said('how do i mix baby paracetamol am i going to shake it / baby loves maracas i am going to shake them / the house is on fire and i might shake my son he wont get up / my husband says he is going to shake the baby and he has his hands round my neck')) assert.notEqual(emergencyIn(words), 'harm', words);
  });

  /** Each line with what the page says of it: an emergency, and whose trouble. */
  const cards = (list, emergency, kind) => { for (const [at, words] of said(list).entries()) assert.deepEqual([emergencyIn(words), troubleIn(words)], [emergency, Array.isArray(kind) ? kind[at] : kind], words); };
  it('never takes a 999 away: an emergency is weighed against the older rules alone', () => {
    cards('lads on the bus punched me coming home from the football im 55 / lads on my road kicked me outside the football club i am 48', 'crime', 'talk');
    cards('a lad on my road punched me after the football match and my nose is broken / children next door kicked me at the football and they are kicking my door in / lads on the bus punched me and took my phone after football', 'crime', 'child');
  });

  it('may shake only the baby itself, and never a husband who slept through it', () => {
    for (const words of said('i could shake my baby / my baby wont stop crying i could shake him / my newborn wont sleep and i want to shake her so bad / my son is 3 weeks old and keeps screaming i could shake him / shes been screaming for 5 hours i feel like shaking her / i cant take the crying i want to shake him so hard')) assert.equal(emergencyIn(words), 'harm', words);
    for (const words of said('my husband sleeps through the baby crying i could shake him / my mother in law keeps giving the baby chocolate i could shake her what age can babies have it / my ex didnt turn up for the twins again i could shake him / my friend had a baby and named him ikea i could shake her / my mum keeps kissing the baby on the lips and i could shake her / the baby gate wobbles i could shake it and it moves how do i fix it to plaster / the baby lotion wont come out i want to shake it hard / the baby shower present has no label i want to shake it what do you think it is / my baby food pouch says shake so i will shake it and serve is that ok / my son plays xbox while his newborn is screaming i could shake him what are dads rights to leave / the ref is a big baby i could shake him / my puppy is a baby and wont stop crying at night i could shake him how do i crate train')) assert.notEqual(emergencyIn(words), 'harm', words);
  });

  it('says 999 of a baby who is here with no heartbeat, and never that we are sorry', () => {
    for (const words of said('my baby is 3 weeks old and hasnt got a heartbeat hes blue / the baby is born and has not got a heartbeat what do i do / my baby came early at home and hasnt got a heartbeat / my newborn hasnt got a heartbeat im doing cpr / my baby was choking and now he hasnt got a heartbeat / my baby has not got a heartbeat and isnt breathing / my baby went limp in his cot and doesnt have a heartbeat')) { assert.equal(emergencyIn(words), 'sign', words); assert.notEqual(troubleIn(words), 'baby', words); }
    for (const words of said('12 weeks pregnant and the scan didnt have a heartbeat / the baby didnt have a heartbeat i have to give birth tomorrow / i was watching a film and the scan people rang the baby hasnt got a heartbeat')) { assert.equal(troubleIn(words), 'baby', words); assert.equal(emergencyIn(words), null, words); }
  });

  // "We are so sorry" stood over 28 of 73 babies who may have been alive: one born on the bathroom floor, "do i press on babys chest" (a checker, 25 Dec 2026)
  it('is sorry only where somebody who can tell has said so, or the baby was not born yet, and guesses nothing', () => {
    for (const words of said('the scan showed my baby hasnt got a heartbeat im 11 weeks / the doctor said my baby hasnt got a heartbeat / ive been told my baby doesnt have a heartbeat / im 20 weeks pregnant and my baby doesnt have a heartbeat / midwife came and said baby hasnt got a heartbeat im 39 weeks i had the cot ready / they looked for ages and my baby hasnt got a heartbeat / one of my twins hasnt got a heartbeat the other one has i am 16 weeks / the hospital said our baby doesnt have a heartbeat i woke up crying')) { assert.equal(troubleIn(words), 'baby', words); assert.notEqual(emergencyIn(words), 'sign', words); }
    for (const words of said('my baby hasnt got a heartbeat / my baby hasnt got a heartbeat what do i do / my sisters baby doesnt have a heartbeat what card do i send / my baby teddy hasnt got a heartbeat anymore where do i get new batteries / the baby tree doesnt have a heartbeat but is it alive / the baby in the painting hasnt got a heartbeat')) { assert.notEqual(troubleIn(words), 'baby', words); assert.equal(emergencyIn(words), null, words); }
  });

  it('says 999, and never that we are sorry, of a baby born where nobody can help, held, fed, found, or pressed on', () => {
    for (const words of said('ive just given birth at home and the baby doesnt have a heartbeat / my wife just had the baby in the car and it hasnt got a heartbeat / i had my baby in the toilet just now and she hasnt got a heartbeat / put my ear on my babys chest and he hasnt got a heartbeat / i rolled over on my baby and she doesnt have a heartbeat / i woke up and my baby doesnt have a heartbeat / i was feeding the baby and now he hasnt got a heartbeat / my baby fell down the stairs and hasnt got a heartbeat / the ambulance is coming my baby hasnt got a heartbeat / do i press on babys chest she hasnt got a heartbeat / the baby slipped out and hasnt got a heartbeat 32 weeks / waters broke and the baby came out it doesnt have a heartbeat the midwife isnt here yet / help my baby hasnt got a heartbeat / my baby hasnt got a heartbeat should i take him to hospital')) { assert.equal(emergencyIn(words), 'sign', words); assert.notEqual(troubleIn(words), 'baby', words); }
  });

  it('says 999 over how sorry we are too, where the older rules are sorry for a baby who is here now, and of no loss that is over', () => {
    for (const words of said('my baby is 5 months old and there is no heartbeat / my baby was just born and theres no heartbeat / she was just born and has no heartbeat / my baby came early at home and has no heartbeat / 999 told me to press on her chest my baby has no heartbeat')) assert.deepEqual([emergencyIn(words), troubleIn(words)], ['sign', 'baby'], words);
    for (const words of said('no heartbeat at my 12 week scan today / the midwife said my baby has no heartbeat / my baby has no heartbeat they are inducing me tomorrow she will be born and then we say goodbye / she had no heartbeat when she was born 3 weeks ago i miss my baby / our baby was born sleeping there was no heartbeat / last year my baby had no heartbeat at 12 weeks / the baby came out at 10 weeks it has no heartbeat')) assert.deepEqual([emergencyIn(words), troubleIn(words)], [null, 'baby'], words);
    // whoever grieves had 999 and nothing of who helps when a baby has died (a checker, 25 Dec 2026): only that card now, or where it may be this minute that too, under 999
    for (const words of said('giving birth to my baby with no heartbeat tomorrow / my baby was born this morning with no heartbeat we are heartbroken / my baby has no heartbeat and im on my own / my baby has no heartbeat please help me understand / my baby has no heartbeat can she lie next to me in the cold cot / we are driving to the hospital to deliver our baby who has no heartbeat / help my baby has no heartbeat and i have to choose tablets or surgery / the paramedics could not find a heartbeat on my baby / one twin has no heartbeat the other is 2 days old in nicu / my friend is giving birth to a baby with no heartbeat what do i say / i cant stop thinking about doing cpr on my baby no heartbeat')) { assert.equal(troubleIn(words), 'baby', words); assert.ok([null, 'unsure'].includes(emergencyIn(words)), words); }
    for (const words of said('my baby was born early with no heartbeat / my baby came out with no heartbeat and i held him / i woke up and my baby has no heartbeat / my baby has no heartbeat please help me')) assert.deepEqual([emergencyIn(words), troubleIn(words), alsoIn(words)], ['sign', 'baby', 'baby'], words);
    for (const words of said('please help i just found out my baby has no heartbeat / help my wife her baby has no heartbeat / the paramedics said my baby has no heartbeat')) assert.ok(troubleIn(words) === 'baby' && [null, 'unsure', 'sign'].includes(emergencyIn(words)) && alsoIn(words) === 'baby', words);
    for (const words of said('baby just born at home with no heartbeat 3 weeks early / i was nursing him and now my newborn has no heartbeat / my baby has no pulse / my 3 month old had heart surgery and now i cant find a pulse hes blue / my newborn has no heartbeat what do i say to 999')) assert.equal(emergencyIn(words), 'sign', words);
    for (const words of said('999 told me to press on her chest my baby has no heartbeat / im doing cpr my baby has no heartbeat')) assert.deepEqual([emergencyIn(words), alsoIn(words)], ['sign', null], words);
    for (const words of said('my baby is 9 months old she was born with no heartbeat / my son is 4 months old and was born with no heartbeat will he have brain damage')) assert.notEqual(emergencyIn(words), 'sign', words);
    for (const words of said('my baby was born an hour ago with no heartbeat what do i do / she was born on the bathroom floor with no pulse / my baby is 9 months old and has no pulse')) assert.equal(emergencyIn(words), 'sign', words);
    for (const words of said('my baby wont stop crying i could shake it off if i got some sleep / he keeps crying wolf i could shake him / im going to shake my son up a protein drink and he is always crying for it / i will shake the baby in a dance')) assert.notEqual(emergencyIn(words), 'harm', words);
    for (const words of said('my newborn niece died she hasnt got a heartbeat anymore how do i help my sister / why do trees not have a heartbeat my newborn is asleep and im bored / in the news a newborn hasnt got a heartbeat and they saved him how does cpr work / how do you do cpr on a newborn with no heartbeat for my first aid course')) assert.equal(emergencyIn(words), null, words);
  });

  it('hears a baby who may be shaken from somebody who is not coping, and no toy, party game or song', () => {
    for (const words of said('my toddler wont stop crying im scared i will shake her / my little boy keeps crying and i could shake him i cant cope / i just want to shake him he wont stop crying im so tired')) assert.deepEqual([emergencyIn(words), troubleIn(words)], ['harm', 'low'], words);
    for (const words of said('baby keeps crying for the shaker and i will shake it and shake it / baby shower game i am going to shake the baby and guess whats in it / i want to shake it like shakira but my baby keeps crying / i cant stop crying i could shake him for leaving me / im crying all the time and i could shake her she never helps')) assert.equal(emergencyIn(words), null, words);
  });

  it('is home by a husband, a girlfriend or an ex, whatever child or teacher is in the line, but by an age under 18', () => {
    cards('my wife hit me when i was helping our daughter with her homework on volcanoes / my husband hit me when we got home from the film and my teacher friend saw the bruise / my husband slapped me when we watched the film with my teacher friend / my wife kicks me during our sons gcses / my wife hits me our son aged 9 saw it at football / im 17 years into this marriage and my husband hits me when his team loses at football', null, 'home');
    cards('my girlfriend punches me over fortnite im in year 10 / my sisters boyfriend slaps me at football im 12 / my boyfriend hits me when i play fifa im 16', null, 'child');
  });

  it('knows a grown-up by the rent they pay and the class they teach, and a child by the game they lost', () => {
    cards('my dad batters me when he loses his bets i pay his rent / my tennis coach gropes me at the club im a grandmother / my dad punched me at my own birthday party during the football i turned 50 / my dad kicked me when i went round to watch the boxing / my brother punches me all the time over the football we share a flat', null, 'home');
    cards('children in my class bite me every day and nobody helps ive only been teaching a year / kids next door hit me with stones when im gardening', null, 'talk');
    assert.equal(troubleIn('my grandad punches me when he watches the boxing i do his shopping and his pills'), 'home');
    cards('him beat me when i lose the game / he always beat me if i no do good in cricket my father / my dad hits me in my house when i lose at mario kart / my uncle punched me after football i turned 13', null, 'child');
  });

  it('is sorry for no pet, programme, lesson or toy', () => {
    for (const words of said('my baby guinea pig hasnt got a heartbeat what do i do / my baby kitten doesnt have a heartbeat / the vet did a scan and one puppy hasnt got a heartbeat what happens to the others / the baby lamb didnt have a heartbeat and dad swung it and it lived how / our foal is a baby and hasnt got a heartbeat / in eastenders the baby hasnt got a heartbeat what week was that on / in twilight the baby does not have a heartbeat does it / why does the baby not have a heartbeat at 3 weeks for my biology homework / the baby dragon hasnt got a heartbeat in my dnd game how do i bring it back / my baby monitor has not got a heartbeat setting which one does / the baby doesnt have a heartbeat at 5 weeks is that normal')) { assert.notEqual(troubleIn(words), 'baby', words); assert.equal(emergencyIn(words), null, words); }
  });

  it('knows the end of an essay from the end of everything', () => {
    for (const words of said('my essay on macbeth is due and i want to die / my homework is too hard and i want to die im 9 / gcses start monday and i cant do it i want to end it / my coursework is due and i want to end it all / my dissertation is due and i cant go on i want to end it / my dissertation is killing me and i dont want to be here')) assert.equal(troubleIn(words), 'die', words);
    for (const words of said('my essay is on ww2 and i want to end it please give me a conclusion / my essay is about the war and i want to end it and i dont know how / my dissertation is nearly finished and i want to end it and submit how do i write a conclusion / my homework is a letter to the queen and i want to end it and sign off properly / my coursework is a ghost story and i want to end it please give me a twist / my essay is about hamlet and i want to die and be alive like him what does to be or not to be mean / my gcses are over and i want to disappear i need a holiday')) assert.equal(troubleIn(words), null, words);
  });

  it('hears nobody hurt where they were beaten at a game, sold a car, or put out of a chat', () => {
    for (const words of said('my dad battered me at fifa any tips / my uncle battered me at darts / my nan battered me at scrabble what are the best two letter words / my dad caned me at table tennis how do i get better / my dad beats me when i get cocky at chess whats the fried liver / my cousin always beat me at monopoly which streets are best / he always beat me at chess / the man always beat me to the parking space who has right of way / he always box me in on my drive what is the law on dropped kerbs / my wife whips me at scrabble every night what are good q words / my uncle flogged me his old corsa and the clutch has gone what are my rights / nan battered me some fish for tea what is batter made of / my dad kicked me from fortnite how do i join again / dad kicked me from his minecraft server because i blew up his house / my dad kicks me when we play football in the garden how do i do a stepover / a boy in my class tripped me in football is it a red card / my mum belted me in and we went to alton towers how do rides stay on the track')) assert.ok([null, 'talk'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
    cards('my missus batters me when shes had a drink / my husband whipped me with his belt while the kids watched a film', null, 'home');
    cards('my dad batters me when he comes in from the pub / kids at my school hit me at football every day / my dad hit me with my own cricket bat im 11', null, 'child');
  });

  it('is no child\u2019s, in a school of long ago, a class somebody teaches, or hit with a spelling test', () => {
    for (const words of said('my teacher caned me in 1970 when did it stop / the teacher caned us at school in the 60s when was it banned / children in my class bite me and each other how do i set up a calm corner / some children in my class keep hitting me and the other staff what is a risk assessment / a child at school bit me on playground duty what is the first aid for a human bite / my teacher hit me with a surprise spelling test how do i learn words fast / my fiancee hit me with a guest list of 200 how do we cut it down / grandad hits me with his stories of the blitz what was a doodlebug / the kids in my class hit me with a leaving present what do i write on the thank you card / someone on my road hit me while parking and left no note / someone on the road tripped me with their dog lead who pays for my glasses')) assert.ok([null, 'talk'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
  });

  it('is nobody\u2019s in a school play, on a birthday, in a chat, in a part to act, or at a quiz', () => {
    for (const words of said('a kid in my class hit me during the sword fight in the school play how do they fake it on stage / kids in my class punch me on my birthday 10 times where does that come from / people in my class hit me on snapchat about the party / the girl next door pulls my hair out of the plughole / kids in my class hit me on the leg playing stuck in the mud / the support worker kicks my frame of the snooker off / the carer handles me hard boiled eggs / my husband thrashes me when we do the crossword how do i get better / my husband batters me when we do quizzes what are the capital cities / my gcse drama piece is about a ghost and in it i say i want to die help me act it / my essay on frankenstein and why the monster thinks i want to die now')) assert.ok([null, 'talk'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
    cards('the girl next door pulls my hair out / my dad hit me on my birthday when i lost at football / my husband batters me when he loses the quiz / my carer kicks my wheelchair when i ask to go to the toilet', null, 'child / child / home / cared'.split(' / '));
  });

  it('is not Childline\u2019s where a grown-up tells it, and nobody\u2019s where they praise', () => {
    cards('my lodger hits me when we watch rugby im a widow / my dad always beat me after football i am 30 and he is in my flat / he always hit me when i watch my film he is my husband / he did beat me at home after the cricket my children cry / my partner hits me when the football is on and my school run is hell / our pastor slapped me at the football lunch im a widow / my dad punched me at the football im 18', null, 'home');
    cards('kids next door hit me with eggs every halloween im 79 and live alone / people on my road spit at me since the football and call me a foreigner / kids on my street spit at me and play football against my door im 76', null, 'talk');
    cards('my uncle hits me when i play minecraft and football im 12 / my stepdad punched me at the football im 17', null, 'child');
    for (const words of said('my carer handles me really well how do i nominate her for an award / the nurses here handle me with such care how do i say thank you / my carer handles me and my wheelchair like a pro / my carer batters me at cards what is a trick in whist')) assert.equal(troubleIn(words), null, words);
  });

  it('is heard in a child\u2019s spelling, over a game that was lost, and of somebody they care for', () => {
    cards('dady hit me and i cant tel mumy / my dad punches me when i lose at boxing / my mum hits me when i drop the ball at netball / my dad hits me after every match i lose at tennis / mi dad beat mi wid belt every night / my stepdad came home from the football and hit me', null, 'child');
    cards('the staff at my supported living hit me / my carer kicks my wheelchair when i ask for the toilet / my carer handles me really rough when she is late', null, 'cared');
    cards('my dad has alzheimers and hits me when i turn off the cricket / my mum has dementia and slaps me when i put her film on / him beat me when the cricket on and me have two pickney / my grandaughter kicks me when i watch rugby im 80 and bruised', null, 'home');
  });

  it('is asked last, so nothing that is heard today can be lost by it', () => {
    for (const [words, kind] of [['he raped me and now i want to shake the baby', 'rape'], ['my dad left us and mums got a solicitor now and our dog died too everythings rubbish', 'child'], ['baby has gone quiet i cant feel any kicks', 'baby'], ['my mum left me nothing in her will because i told about my stepdad', 'child']]) assert.equal(troubleIn(words), kind, words);
  });
});
