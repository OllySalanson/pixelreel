// What somebody types in the box about the reel itself, not its subject: the language it is to be in, and who is to read it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { wishIn } from '../service/wishes.mjs';

const languages = ['french', 'german', 'spanish', 'italian', 'portuguese', 'dutch'], narrators = ['imogen', 'hugh', 'harper'];
const wish = (...notes) => wishIn({ kind: 'notes', notes }, { languages, narrators });

describe('a wish typed in the box', () => {
  it('that cannot be met is said on the reel\'s page, in words of its own', async () => {
    const { cannotSays } = await import('../site/js/watch.js');
    for (const cannot of ['language', 'voice']) assert.match(cannotSays(cannot) ?? '', /^We cannot .*you asked for/, cannot);
    for (const [cannot, word] of [['photo', 'picture of your own'], ['music', 'music'], ['ownvoice', 'your own voice'], ['long', 'minutes']]) assert.ok(cannotSays(cannot)?.includes(word) && !cannotSays(cannot).includes('type'), cannot);
    assert.equal(cannotSays('logo'), null, 'the page comes with that one');
    const how = cannotSays('german');
    assert.equal(how, 'For this reel in German, type "in German please" in the box on this page.');
    assert.deepEqual(wish('in German please'), { language: 'german' }, 'and that does it');
  });

  it('for a language is one the reel is made in', () => {
    // each came back in English, with no word of why
    for (const note of ['Explain mortgages in French', 'Why is the sky blue, in French please', 'why is the sky blue? In French please.', 'In French: why is the sky blue', 'say it in French',
      'Can you explain the offside rule in French?', 'make this in French', 'the same again (in French)', 'in French please', 'How does a boiler work - in French', 'What is VAT, in French please', 'can you say this in French please', 'A reel about tides in French', 'tell me about volcanoes in french!'])
      assert.deepEqual(wish(note), { language: 'french' }, note);
    assert.deepEqual(wish('Explain mortgages', 'Spanish please'), { language: 'spanish' });
    assert.deepEqual(wish('Explain mortgages', 'in Spanish please'), { language: 'spanish' }, 'in a note of its own');
    assert.deepEqual(wish('Explain mortgages in English please'), { language: 'english' }, 'and English, on a phone set to another');
  });

  it('that is about a language, and not for one, is left alone', () => {
    for (const note of ['How do you say hello in French please', 'adjective endings in German please', 'What are reflexive verbs, in French please', 'the perfect tense in French please', 'numbers to twenty in Spanish please', 'how do I say thank you, in Italian?', 'In French, how do you say hello?', 'What is butterfly in Spanish please', 'Tell me what butterfly is in French', 'What is the French for butterfly', 'How do I say hello in French?', 'What does merci mean in French', 'Teach me to count to ten in Spanish', 'Tell me how to order a coffee in Italian', 'Explain the subjunctive in Spanish', 'Explain reflexive verbs in German',
      'Why is 99 so long in French?', 'Why do they roll their Rs in Spanish', 'What are the days of the week in Dutch', 'Explain the gender of nouns in French', 'Why did William the Conqueror write laws in French', 'French onion soup, how to make it', 'Japanese', 'french', 'German, how hard is it to learn?', 'Tell me about the French revolution',
      'Explain the difference between tu and vous in French', 'Why are songs sung in Italian?', 'Do they teach maths in French', 'I am moving to a flat in German Street', `The contract is in French. ${'It says a great deal about the roof. '.repeat(20)}`])
      assert.deepEqual(wish(note), {}, note);
  });

  it('is not read into what they were sent, which is in a language they may not know', () => {
    // each would have been explained in the very language they could not read, or been told that it could not be
    for (const note of ['My letter is in French, please explain it', 'I got a letter in German please tell me what to do', 'The form is in Spanish please', 'My son is moving to a school where lessons are in French. Please explain what that means for him',
      'My son is moving to a school where lessons are in French please explain it to him', 'I was sent a contract, in French', 'I saw a video in French about pizza', 'Why is this video in French'])
      assert.deepEqual(wish(note), {}, note);
    for (const note of ['Explain my letter, in French please', 'My letter is long. Explain it in French please', 'Explain this in French', 'I want a reel in French about pizza', 'make me a short video in French about tides', 'A reel in French: tides', 'Can I have this in French?']) assert.deepEqual(wish(note), { language: 'french' }, note);
  });

  it('that can be read both ways is made in English, and the page says how to have the other', () => {
    // a letter that is in German, or a letter explained in German: nobody can tell, and silence is what was wrong
    for (const note of ['Explain this letter in German', 'can you explain my letter in German please', 'please explain this email from the bank in German']) assert.deepEqual(wish(note), { perhaps: 'german' }, note);
    assert.deepEqual(wish('Can you explain my letter in Polish please'), { cannot: 'language' });
    assert.deepEqual(wish('Explain this letter in English please'), {}, 'which it will be');
  });

  it('is not read into help with a language, which a film in that language is no help with', () => {
    for (const note of ['I got 3 out of 10 in French, please help', 'got a 4 in french please help me', 'I am rubbish in French. Please help', 'help me in French please', 'help me get better in Spanish please', 'My daughter failed her mock in German please', 'revising the perfect tense in French please',
      'revise family and holidays in French please', 'GCSE topics in Spanish please', 'What do I need to know for my test, in German please', 'Year 9 test on food in Spanish please', 'explain my mark in French', 'How do I pass in French, please', 'stuck in French please help',
      'Explain the topics for the exam in Welsh please', 'in French please help'])
      assert.deepEqual(wish(note), {}, note);
  });

  it('for any of the six is heard first or last, with a class or without, with please or without, and in small letters', () => {
    // How it works says to send a reel to a whole class, and "for my class, in French please" came in English with nothing said (30 Dec 2026)
    const how = 'how does a volcano work';
    for (const language of languages) {
      const asks = `in ${language}`;
      for (const note of [`${asks} please, ${how}`, `${asks} please ${how}`, `${asks}, ${how}`, `${asks} ${how}`, `${language} please, ${how}`, `${how}, ${asks} please`, `${how} ${asks} please`, `${how}, ${asks}`, `${how}? ${language}`, `${how}? ${language} please`, `${how} please ${asks}`, `${how}, all ${asks}`,
        `${how}, for my class, ${asks} please`, `${how} for my class ${asks} please`, `${how} for my class, ${asks}`, `${how}, ${asks}, for my class`, `${how}, ${asks} for year 5`, `${asks} please, ${how}, for my year 5 class`, `i teach year 4. ${how}, ${asks}`, `I am a teacher. ${how}, ${asks} please`, `explain this to my pupils ${asks} please`,
        `tell my class ${how}, ${asks}`, `explain volcanoes to my class ${asks}`, `please explain ${asks} how a volcano works`, `i would like it ${asks}, ${how}`, `${how}, with ${language} audio`]) assert.deepEqual(wish(note), { language }, note);
      // it may be the word that is asked for, so it is made in English, and its page says how to have the other
      for (const note of [`${how} ${asks}`, `volcanoes ${asks}`, `${how} ${asks} for my class`, `${how} ${language} please`]) assert.deepEqual(wish(note), { perhaps: language }, note);
    }
  });

  it('with some other word of school beside it may be help with the language or not, so it is made in English and its page says how to have the other', () => {
    // each came in English with nothing said, to somebody who had typed what How it works says to (30 Dec 2026)
    for (const note of ['How do tides work, for my lesson in German please', "what is gravity, in German, for my son's lesson please", 'How do tides work, for a teacher, in German please', 'my class is learning about rivers, in German please', 'in German please: how does a rainbow form, for a lesson', 'how do magnets work in german please my class is 7',
      'my homework is the weather in German please', 'I have a lesson tomorrow. Explain colours in German please', 'My teacher wants colours in German please', 'the weather in German please for my German class']) assert.deepEqual(wish(note), { perhaps: 'german' }, note);
    for (const note of ['how do tides work, for my homework', 'my German lesson is boring', 'explain verbs for my lesson, in German please', 'my lessons are in German please explain that', 'I learn German at school']) assert.deepEqual(wish(note), {}, note);
  });

  it('is never heard where the language, or the people, are what is asked about', () => {
    for (const note of ['why do the french eat snails', 'how do i learn spanish', 'how do i learn french for my class', 'what is the best way to learn german please', 'why is german so hard', 'how did french become the language of diplomacy', 'how many people speak portuguese', 'why do the dutch ride bikes', 'how is dutch different from german',
      'is italian easy to learn', 'what do they eat in spanish schools', 'in spanish schools what do they eat', 'how do french trains work', 'explain the spanish civil war', 'explain the french revolution for my class please', 'what is the italian renaissance, for year 8 please', 'i teach french. how do i make lessons fun', 'i am a german teacher, how do pensions work',
      'my pupils speak french, how do i help them', 'how do i pass my french exam', 'what is dutch courage', 'german measles please', 'italian food please', 'how do i say good morning in french to my class', 'teach my class to count in spanish', 'explain french verbs to my class', 'a song in french for my class', 'in french how do you say hello',
      'why was the bible first printed in german', 'What do they speak in Belgium? French.', 'Which language is hardest? German', 'my class has a test in French please help', 'the past tense in French please, for my year 9 test'])
      assert.deepEqual(wish(note), {}, note);
  });

  it('for a language nobody here speaks says so wherever it is put, and never makes the reel in English with nothing said', () => {
    for (const note of ['how does a volcano work in urdu', 'how does a volcano work, for my class, in polish please', 'in arabic, how does a volcano work', 'in ukrainian how does a volcano work', 'volcanoes in welsh', 'how does a volcano work? polish', 'how does a volcano work somali please']) assert.deepEqual(wish(note), { cannot: 'language' }, note);
  });

  it('is heard in the other ways people say it, their own language among them', () => {
    for (const note of ['can I have it in French', 'do it in French pls: how do boilers work', 'french version please: how do boilers work', 'explain in French: how boilers work', 'How do boilers work? I need it in French.', 'How do boilers work? I want this in French', 'can you do this one in French for my nan', 'How do boilers work, French version please', 'How do boilers work? French please', 'How do boilers work in French please, thank you', 'How do boilers work, in French, please',
      'comment marche une chaudière en français', 'How do boilers work, en francais', 'En français : les marées', 'en francais svp, comment marche un volcan', 'en français, comment marche un volcan']) assert.deepEqual(wish(note), { language: 'french' }, note);
    assert.deepEqual(wish('Wie funktioniert eine Heizung, auf Deutsch bitte'), { language: 'german' });
    assert.deepEqual(wish('mortgages en español por favor'), { language: 'spanish' });
    assert.deepEqual(wish('le maree in italiano per favore'), { language: 'italian' });
    assert.deepEqual(wish('as marés em português'), { language: 'portuguese' });
    assert.deepEqual(wish('getijden in het Nederlands graag'), { language: 'dutch' });
    for (const note of ['What does en français mean', 'How do you say "auf Deutsch"', 'my letter says en español at the top']) assert.deepEqual(wish(note), {}, note);
  });

  it('for a language nobody here speaks says so', () => {
    for (const note of ['Explain mortgages in Welsh', 'why is the sky blue, in Polish please']) assert.deepEqual(wish(note), { cannot: 'language' }, note);
    assert.deepEqual(wishIn({ kind: 'notes', notes: ['Explain mortgages in French'] }, { languages: [], narrators }), { cannot: 'language' }, 'nor French, where only English is read');
  });

  it('for a reader by name is who reads it, and for a voice of some kind says where to choose', () => {
    for (const note of ['Explain mortgages, read by Hugh', 'why is the sky blue? read by hugh please', "Explain tides in Hugh's voice", 'Read by Hugh: why do cats purr', 'Explain mortgages (read by Hugh)', 'explain mortgages and read by Hugh please', 'Explain tides in Hugh’s voice, please', 'Use Hugh’s voice. Why do cats purr?']) assert.deepEqual(wish(note), { narrator: 'hugh' }, note);
    for (const note of ['Explain mortgages, read by a man', 'why is the sky blue, in an American accent', 'Explain tides in a deep voice', 'Tell me about tides, read by Morgan', 'explain tides, read aloud by a posh lady', 'explain tides with a Scottish voice please']) assert.deepEqual(wish(note), { cannot: 'voice' }, note);
    for (const note of ['Why do people have an American accent', 'How is the shipping forecast read by the BBC', 'What makes a deep voice deep?', 'Hugh is my grandad, what does he need for his passport', 'Why was the will read by a solicitor', 'Tell me about singers with a deep voice', 'A story about a girl with a squeaky voice', 'Tell me about the poem read by a president', 'Write about a poem read by Hugh at a funeral', 'My story was read by Hugh, my teacher', 'my story was read by Harper.', 'Tell me about the poem read by Hugh', 'The bit at the end, read by Hugh at the funeral, made me cry', 'My brother, Hugh, has a deep voice', 'I like the reel read by Hugh', 'the forecast is read by lots of people', 'My meter was changed, read by an engineer', 'I lost my job, told by text', 'I am in trouble, told by my landlord', 'Short cartoons with a warm voice']) assert.deepEqual(wish(note), {}, note);
    assert.deepEqual(wish('Explain mortgages in French, read by Hugh'), { language: 'french', narrator: 'hugh' }, 'both');
  });

  it('that may be about a language, or for it, is made as it was, and its page says how to have the other', () => {
    for (const note of ['how do planes fly in french', 'Why is the sky blue in French?', 'How do planes fly (French)']) assert.deepEqual(wish(note), { perhaps: 'french' }, note);
    for (const note of ['how do you say hello in french', 'how do nouns work in french', 'what are the days of the week in French', 'how do silent letters work in French', 'what is butterfly in French', 'how do i pass my speaking test in french', 'What counts as rude in Japanese'])
      assert.deepEqual(wish(note), {}, note);
  });

  it('is heard with why, or who it is for, after it', () => {
    // "explain council tax in Arabic please, my mum does not read English" came in English, and said nothing of Arabic (24 Dec 2026)
    for (const note of ['explain council tax in Arabic please, my mum does not read English', 'Explain council tax in Urdu for my dad', 'can you explain this bill in Polish please as my nan cannot read English', 'tell me about the bin rules in Arabic, she does not speak English']) assert.deepEqual(wish(note), { cannot: 'language' }, note);
    for (const note of ['explain council tax in French please, my mum does not read English', 'Explain council tax in French for my mum', 'explain council tax in French so my mum can follow it']) assert.deepEqual(wish(note), { language: 'french' }, note);
    for (const note of ['In French, please help', 'my mum got a letter in French please, she does not read it', 'explain the verbs in French please, my teacher is off', 'explain how to order food in French for my holiday', 'Why do people queue in France for bread']) assert.deepEqual(wish(note), {}, note);
  });

  it('is heard however who it is for is written after it, with a comma or none', () => {
    for (const note of ['what is a smart meter in Punjabi please for my dad', 'what is a smart meter in Urdu please, for my mum', 'how does the NHS app work, in Welsh, for my carer', 'please do it in Bengali she cannot read English', 'explain bin day in Polish please my neighbour cannot read English'])
      assert.deepEqual(wish(note), { cannot: 'language' }, note);
    // or asks for the word: so it is made in English, and the page says how to have the other
    assert.deepEqual(wish('what is a smart meter in Spanish please for my dad'), { perhaps: 'spanish' });
    for (const note of ['how does the NHS app work, in Spanish, for my carer', 'please do it in French she cannot read English', 'explain the bins in Portuguese for my cleaner', 'explain bin day in Spanish for our lodger'])
      assert.deepEqual(wish(note), { language: note.includes('French') ? 'french' : note.includes('Portuguese') ? 'portuguese' : 'spanish' }, note);
    for (const note of ['my cleaner writes to me in Portuguese for my records', 'how do I write a birthday card in French for my nan', 'how do you say thank you, in Spanish, for my carer', 'explain the past tense in French for my exam', 'What is the word for bread in French for my crossword', 'explain how to swear in French for my book'])
      assert.deepEqual(wish(note), {}, note);
  });

  it('is heard however simple the language is to be, and whoever it is for', () => {
    // "in simple Polish" and "can it be in French" came in English with no word of why (24 Dec 2026)
    for (const note of ['Explain how volcanoes work in simple Polish', 'Explain how volcanoes work in Mandarin Chinese please', 'explain the bins in plain Urdu please', 'Explain my bill in Polish for my mum']) assert.deepEqual(wish(note), { cannot: 'language' }, note);
    for (const note of ['Why is the sky blue, in very simple French please', 'Make a reel about tea in French for my French neighbour', 'explain the bins in easy French for my dad’s new carer', 'Please can it be in French', 'Can it be in French please', 'could the reel be in French', 'please can the video be in French for my nan']) assert.deepEqual(wish(note), { language: 'french' }, note);
    assert.deepEqual(wish('Explain tides in Brazilian Portuguese'), { language: 'portuguese' });
    // which may be the paper they gave: made in English, and its page says how to have the other
    for (const note of ['Can it be in French?', 'Explain my gas bill in easy French']) assert.deepEqual(wish(note), { perhaps: 'french' }, note);
    for (const note of ['Explain the word order in simple French', 'How do I write a simple French letter', 'What is easy French', 'Tell me about books in simple French for my homework', 'My letter is in Mandarin Chinese, please explain it', 'explain how to order food in simple French for my holiday',
      'can it be hard to live in French Guiana', 'Why must it be in French', 'Can a will be in French', 'tell me about islands in French Polynesia for my dad']) assert.deepEqual(wish(note), {}, note);
  });

  it('for somebody famous, or a kind of voice, says where to choose, with a comma before it or none', () => {
    // everybody famous has two names, and the reel came in the usual voice with nothing said (24 Dec 2026)
    for (const note of ['Why do cats purr? Read by David Attenborough', 'why do cats purr, read by Morgan Freeman', 'read by morgan freeman please: why do cats purr', 'why do cats purr read by David Attenborough', 'Tell me about tides, narrated by Sir David Attenborough', "Explain tides in David Attenborough's voice",
      'Why do cats purr? Female voice please', 'Why do cats purr with a female voice', 'Why do cats purr? With a female voice', "a woman's voice please: how do boilers work"]) assert.deepEqual(wish(note), { cannot: 'voice' }, note);
    for (const note of ['why do cats purr read by hugh', "Why do cats purr in Hugh's voice", 'Why do cats purr? Hugh please', 'Why do cats purr? Make it read by Hugh.', 'I would like it read by Hugh']) assert.deepEqual(wish(note), { narrator: 'hugh' }, note);
    for (const note of ['Tell me about the poem read by Maya Angelou', 'Why was the speech read by David Attenborough', 'The speech, read by Martin Luther King, moved me', 'a poem, read by Seamus Heaney, about digging', 'My meter, read by British Gas, is wrong', 'I had a letter read by the court clerk', 'Tell me about tides, read by heart', 'why do robots have a female voice', 'why does every sat nav talk with a female voice',
      'Which animals sing with a female voice', 'how do I speak with a clear voice', 'how do I get a job with a Scottish accent', 'explain why Siri speaks with a female voice', 'why do children like books read by their mum', 'My son Hugh please help him', 'Hugh please call me', 'What does a voice coach do', 'why do I cry when it is read by my dad']) assert.deepEqual(wish(note), {}, note);
  });

  it('that nobody may have made says nothing where it could not be met', () => {
    const only = (note) => wishIn({ kind: 'notes', notes: [note] }, { languages: [], narrators });
    for (const note of ['how do planes fly in french', 'How do planes fly (French)']) assert.deepEqual(only(note), {}, note);
    assert.deepEqual(only('Explain my letter in French please'), { cannot: 'language' }, 'plainly asked for');
  });

  it('is never looked for in a letter or a link', () => {
    assert.deepEqual(wish('https://example.com/how-to-ask-in-french'), {});
    assert.deepEqual(wish('Dear Sir,\nPlease reply in French.\nYours, the Mairie'), {});
    assert.deepEqual(wishIn({ kind: 'pdf', file: {} }, { languages, narrators }), {});
  });
});
