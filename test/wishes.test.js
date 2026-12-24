// What somebody types in the box about the reel itself, not its subject: the language it is to be in, and who is to read it.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { wishIn } from '../service/wishes.mjs';

const languages = ['french', 'german', 'spanish', 'italian', 'portuguese', 'dutch'], narrators = ['imogen', 'hugh', 'harper'];
const wish = (...notes) => wishIn({ kind: 'notes', notes }, { languages, narrators });

describe('a wish typed in the box', () => {
  it('that cannot be met is said on the reel\'s page, in words of its own', async () => {
    const { CANNOT_SAYS } = await import('../site/js/watch.js');
    for (const cannot of ['language', 'voice']) assert.match(CANNOT_SAYS[cannot] ?? '', /^We cannot .*you asked for/, cannot);
    assert.equal(CANNOT_SAYS.logo, undefined, 'the page comes with that one');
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
    for (const note of ['How do you say hello in French please', 'how do I say thank you, in Italian?', 'In French, how do you say hello?', 'What is butterfly in Spanish please', 'Tell me what butterfly is in French', 'What is the French for butterfly', 'How do I say hello in French?', 'What does merci mean in French', 'Teach me to count to ten in Spanish', 'Tell me how to order a coffee in Italian', 'Explain the subjunctive in Spanish', 'Explain reflexive verbs in German',
      'Why is 99 so long in French?', 'Why do they roll their Rs in Spanish', 'What are the days of the week in Dutch', 'Explain the gender of nouns in French', 'Why did William the Conqueror write laws in French', 'French onion soup, how to make it', 'Japanese', 'french', 'German, how hard is it to learn?', 'Tell me about the French revolution',
      'Explain the difference between tu and vous in French', 'Why are songs sung in Italian?', 'Do they teach maths in French', 'I am moving to a flat in German Street', `The contract is in French. ${'It says a great deal about the roof. '.repeat(20)}`])
      assert.deepEqual(wish(note), {}, note);
  });

  it('is not read into what they were sent, which is in a language they may not know', () => {
    // each would have been explained in the very language they could not read, or been told that it could not be
    for (const note of ['My letter is in French, please explain it', 'I got a letter in German please tell me what to do', 'The form is in Spanish please', 'My son is moving to a school where lessons are in French. Please explain what that means for him',
      'My son is moving to a school where lessons are in French please explain it to him', 'Can you explain my letter in Polish please', 'Explain this letter in German', 'please explain this email from the bank in Italian', 'Explain the instructions on this form in Dutch please', 'I was sent a contract, in French', 'I saw a video in French about pizza', 'Why is this video in French'])
      assert.deepEqual(wish(note), {}, note);
    for (const note of ['Explain my letter, in French please', 'My letter is long. Explain it in French please', 'Explain this in French', 'I want a reel in French about pizza', 'make me a short video in French about tides', 'A reel in French: tides', 'Can I have this in French?']) assert.deepEqual(wish(note), { language: 'french' }, note);
  });

  it('for a language nobody here speaks says so', () => {
    for (const note of ['Explain mortgages in Welsh', 'why is the sky blue, in Polish please']) assert.deepEqual(wish(note), { cannot: 'language' }, note);
    assert.deepEqual(wishIn({ kind: 'notes', notes: ['Explain mortgages in French'] }, { languages: [], narrators }), { cannot: 'language' }, 'nor French, where only English is read');
  });

  it('for a reader by name is who reads it, and for a voice of some kind says where to choose', () => {
    for (const note of ['Explain mortgages, read by Hugh', 'why is the sky blue? read by hugh please', "Explain tides in Hugh's voice", 'Explain tides in Hugh’s voice, please', 'Use Hugh’s voice. Why do cats purr?']) assert.deepEqual(wish(note), { narrator: 'hugh' }, note);
    for (const note of ['Explain mortgages, read by a man', 'why is the sky blue, in an American accent', 'Explain tides in a deep voice', 'Tell me about tides, read by Morgan', 'explain tides, read aloud by a posh lady', 'explain tides with a Scottish voice please']) assert.deepEqual(wish(note), { cannot: 'voice' }, note);
    for (const note of ['Why do people have an American accent', 'How is the shipping forecast read by the BBC', 'What makes a deep voice deep?', 'Hugh is my grandad, what does he need for his passport', 'Why was the will read by a solicitor', 'Tell me about singers with a deep voice', 'A story about a girl with a squeaky voice', 'Tell me about the poem read by a president', 'the forecast is read by lots of people', 'My meter was changed, read by an engineer', 'I lost my job, told by text', 'I am in trouble, told by my landlord', 'Short cartoons with a warm voice']) assert.deepEqual(wish(note), {}, note);
    assert.deepEqual(wish('Explain mortgages in French, read by Hugh'), { language: 'french', narrator: 'hugh' }, 'both');
  });

  it('is never looked for in a letter or a link', () => {
    assert.deepEqual(wish('https://example.com/how-to-ask-in-french'), {});
    assert.deepEqual(wish('Dear Sir,\nPlease reply in French.\nYours, the Mairie'), {});
    assert.deepEqual(wishIn({ kind: 'pdf', file: {} }, { languages, narrators }), {});
  });
});
