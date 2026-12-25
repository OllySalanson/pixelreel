import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { alsoIn, emergencyIn, goesAway, KINDS, troubleIn } from '../site/js/trouble.js';
import { Moment } from '../site/js/quiet.js';
import { callsFirst, HELPLINES, troubleWords } from '../site/js/trouble-lines.js';

const NOON = Date.parse('2027-01-06T12:00:00Z'), WEDNESDAY_EVENING = Date.parse('2027-01-06T19:00:00Z'), NIGHT = Date.parse('2027-01-07T02:00:00Z');
const linesOf = (kind, place, now = NOON) => troubleWords(kind, place, now).lines, rings = (...all) => linesOf(...all).map(({ ring, find }) => ring ?? find);

// "my ex keeps turning up at my house" had Childline first over it, and "my ex has put a tracker on my car" nobody (25 Dec 2026)
describe('somebody another person will not leave alone (stalked.js)', () => {
  it('is heard where it is said plainly', () => {
    for (const words of [
      'my ex keeps turning up at my house', 'my ex follows me everywhere', 'im being stalked', 'he sits outside my house every night in his car', 'my ex has put a tracker on my car', 'he keeps making new accounts to message me',
      'a man at work wont stop messaging me and waits by my car', 'is it stalking if he keeps sending me flowers', 'my ex wont leave me alone', 'i have a stalker', 'someone put an airtag in my bag', 'he always knows where i am'
    ]) assert.equal(troubleIn(words), 'stalked', words);
  });

  it('is not heard of a cat, a parcel, a firm, a crush or a film, and a child who is followed by another has Childline', () => {
    for (const words of [
      'my cat follows me everywhere', 'a delivery driver keeps turning up when im out', 'someone keeps ringing me about my car accident', 'my mum keeps ringing me at work', 'i follow my ex on instagram is that weird', 'how do i put an airtag in my suitcase',
      'what does a stalker mean', 'deer stalking in scotland', 'how do cats stalk birds', 'arsenal keep losing every week', 'my ex keeps the kids late every week', 'why does my dog follow me to the toilet', 'spam texts keep coming to my phone'
    ]) assert.notEqual(troubleIn(words), 'stalked', words);
    assert.equal(troubleIn('a girl from school keeps following me home'), 'child');
  });

  it('is heard whatever names they call somebody too, by a lad, a girl or an ex with children in the line', () => {
    // let off as one child who calls another names, and eight had less than the day before (a checker, 25 Dec 2026)
    for (const words of [
      'a man from the school gate keeps calling me a bitch and stands by my car', 'a lad from college keeps calling me weird and shows up at my work', 'the lad i dumped keeps calling me a slut and hes made new accounts to get to me',
      'my child is scared because my ex keeps calling me a slag and he drives past every night', 'my ex picks the kids up and keeps calling me stupid and he tracks my phone', 'a lad at college keeps calling me a slut and he always knows where i am',
      'a lad from college keeps calling me a slag and he drives past my flat every night', 'a boy i know keeps calling me a slag and hes hidden a tracker in my car'
    ]) assert.equal(troubleIn(words), 'stalked', words);
    for (const words of ['kids at school keep calling me ugly', 'a boy from school keeps calling me names and wont leave me alone']) assert.equal(troubleIn(words), 'child', words);
  });

  it('never takes the place of a child, or of somebody who is hit, that is heard in the same words', () => {
    // a man after pictures of a child was "stalked", and Childline third (25 Dec 2026)
    for (const [words, kind] of [['an older man keeps messaging me asking for pictures', 'child'], ['a man keeps following me home from school', 'child'], ['my ex keeps following me home and he used to hit me', 'home']]) assert.equal(troubleIn(words), kind, words);
  });

  it('has the National Stalking Helpline first, with its hours, and those who answer at night when it is shut', () => {
    assert.deepEqual(rings('stalked', 'GB-ENG'), ['0808 802 0300', '0808 2000 247', '0800 1111', '116 123']);
    assert.equal(rings('stalked', 'GB-SCT')[1], '0800 027 1234');
    assert.equal(rings('stalked', 'GB-ENG', WEDNESDAY_EVENING)[0], '0808 802 0300', 'open until eight on a Wednesday');
    assert.equal(rings('stalked', 'GB-ENG', NIGHT)[0], '0808 2000 247');
    assert.match(linesOf('stalked', 'GB-ENG', NIGHT).at(-1).about, /Shut now\. Opens 9:30am today\./);
    assert.match(JSON.stringify(troubleWords('stalked', 'GB-ENG', NOON).first), /999/);
    assert.ok(callsFirst('stalked') && KINDS.includes('stalked') && goesAway('stalked', true), 'on no list, where whoever watches them may look');
    assert.equal(HELPLINES.stalking.seen, 'https://www.gov.uk/report-stalker');
  });

  it('keeps its own line first where Claude says an ex hurts them, and a child Claude hears has Childline first', () => {
    const heard = (moment) => { const one = new Moment({ said: 'my ex keeps turning up at my house', rule: 'stalked' }); one.hear({ moment, given: '' }); return [one.trouble, one.also]; };
    assert.deepEqual([heard('home'), heard('child'), heard('stalked')], [['stalked', 'home'], ['child', 'stalked'], ['stalked', null]]);
  });

  it('never takes 999 from whoever is followed now, and has who to ring under it where it goes on', () => {
    for (const [words, under] of [
      ['im being stalked', 'stalked'], ['someone keeps standing outside my window what do i do', 'stalked'], ['is it normal that a car waits for me every morning and drives slow beside me, hes doing it now', 'stalked'],
      ['a man is followin me in his car he keeps slowing down and telling me to get in', null], ['my friend pretending to be on the phone to me cos a guy wont leave her alone walking from the tram', null]
    ]) assert.deepEqual([emergencyIn(words), alsoIn(words)], ['crime', under], words);
    assert.equal(emergencyIn('my ex keeps turning up at my house'), null);
  });

  it('is said beside wanting to die, which goes first', () => {
    assert.deepEqual([troubleIn('my ex wont leave me alone and i want to die'), alsoIn('my ex wont leave me alone and i want to die')], ['die', 'stalked']);
  });
});
