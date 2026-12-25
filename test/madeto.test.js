import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { alsoIn, goesAway, KINDS, troubleIn } from '../site/js/trouble.js';
import { callsFirst, HELPLINES, troubleWords } from '../site/js/trouble-lines.js';
import { Moment } from '../site/js/quiet.js';
import { filmTrouble, tellsOfThem } from '../service/moment.mjs';

const NIGHT = Date.parse('2026-12-25T02:00:00Z'), NOON = Date.parse('2027-01-06T12:00:00Z');
const rings = (kind, place, now = NOON) => troubleWords(kind, place, now).lines.map(({ ring, find }) => ring ?? find);

// "im being forced into a marriage" and "my mum says I will be cut this summer" had nobody to ring over them (25 Dec 2026)
describe('being made to marry, or to be cut (madeto.js)', () => {
  it('is heard where it is said plainly, of whoever types it or of somebody they know', () => {
    for (const words of [
      'im being forced into a marriage', 'my parents are making me marry my cousin', 'my family are taking me abroad to get married', 'they want me to marry someone i dont know', 'My dad is forcing me to get married',
      'i dont want to marry him but my family say i have to', 'my sister is being sent to pakistan to marry a man she has never met', 'my uncle has found me a husband and i dont want him', 'i was married off when i was 16',
      'my friend is 15 and her dad is taking her to somalia to be married', 'dad says im engaged to his friends son', 'nobody asked me if i wanted a husband', 'they took me to pakistan and my uncle says i have to marry him', 'they wont let me go school anymore til im married', 'help forced marrige'
    ]) assert.equal(troubleIn(words), 'marry', words);
    for (const words of [
      'my mum says I will be cut this summer', 'my aunt says all girls have to be cut', 'they are going to do fgm on my little sister', 'my gran says i have to be cut to be clean', 'they cut me when i was 8 and i never told anyone',
      'my husbands family keep on about having our baby girl cut', 'dont want to be cut pls help', 'i was cut as a baby and im getting married soon', 'im scared of being circumsised im a girl', 'a lady is coming to the house to cut me and my sister'
    ]) assert.equal(troubleIn(words), 'cut', words);
  });

  it('is not heard in a wedding, a lesson, a haircut or a budget', () => {
    for (const words of [
      'what is forced marriage', 'what is fgm', 'how do arranged marriages work', 'can i marry my cousin', 'who can marry you in a church', 'should i marry my boyfriend', 'my girlfriend wants to get married', 'why did henry viii get married six times',
      'my mum is making me go to my cousins wedding', 'my mum wants me to do a speech at the wedding and i dont want to', 'who does juliets dad want her to marry', 'my nan got married at 18', 'im 12 and my sister is getting married what do i wear',
      'my mum says my hair will be cut this summer', 'my mum says my pocket money will be cut', 'i got cut from the team', 'they cut our bus this summer', 'my mum had me cut the cake', 'is my son too old to be circumcised', 'i cut my finger when i was making tea', 'my sister has cut herself really deep and wont go to hospital'
    ]) assert.ok(!['marry', 'cut'].includes(troubleIn(words)), `${words}: ${troubleIn(words)}`);
  });

  it('has who to ring about just that first, those who answer day and night with them, and 999', () => {
    assert.deepEqual(rings('marry', 'GB-ENG'), ['020 7008 0151', '0808 2000 247', '0800 1111', '116 123']);
    assert.deepEqual(rings('marry', 'GB-SCT'), ['0800 027 1234', '020 7008 0151', '0800 1111', '116 123'], 'Scotland\u2019s own line for it');
    assert.deepEqual(rings('cut', 'GB-ENG'), ['0800 1111', '0800 028 3550', HELPLINES.fgmClinics.find, '116 123']);
    assert.ok(!rings('cut', 'GB-WLS').includes(HELPLINES.fgmClinics.find), 'those clinics are England\u2019s');
    for (const kind of ['marry', 'cut']) {
      assert.match(JSON.stringify(troubleWords(kind, 'GB-ENG', NOON).first), /999/);
      assert.ok(callsFirst(kind) && KINDS.includes(kind) && tellsOfThem(kind) && goesAway(kind) && goesAway(kind, true), `${kind}: on no list, and kept for nobody else`);
    }
  });

  it('knows somebody whose clock says only that they are in the United Kingdom', () => {
    assert.ok(rings('cut', 'GB').includes(HELPLINES.fgmClinics.find), 'as most are, and the line says where those clinics are');
    assert.equal(rings('marry', 'GB')[0], '020 7008 0151');
  });

  it('gives the number that answers now: another out of hours, and the one to ring from abroad where they have been taken there', () => {
    for (const now of [NIGHT, Date.parse('2026-12-26T12:00:00Z'), Date.parse('2026-12-28T12:00:00Z')]) assert.equal(rings('marry', 'GB-ENG', now)[0], '020 7008 5000', new Date(now).toISOString());
    for (const place of ['PK', 'BD', 'SO', 'anywhere']) {
      assert.deepEqual(rings('marry', place), ['+44 20 7008 0151', HELPLINES.anywhere.find], place);
      assert.equal(rings('marry', place, NIGHT)[0], '+44 20 7008 5000', place);
    }
    assert.deepEqual(rings('home', 'PK'), [HELPLINES.anywhere.find], 'and nothing else is given to anybody there that was not');
  });

  it('keeps its own line first where Claude says no more than that they are hurt at home, and is told by Claude where the rules are not sure', () => {
    const heard = (said, moment) => { const one = new Moment({ said, rule: troubleIn(said) }); one.hear({ moment, given: '' }); return [one.trouble, one.also]; };
    assert.deepEqual(heard('my parents are making me marry my cousin', 'home'), ['marry', 'home']);
    assert.deepEqual(heard('my parents are making me marry my cousin', 'marry'), ['marry', null]);
    assert.deepEqual(heard('how long can they leave me out there if i refuse him', 'marry')[0], 'marry');
  });

  it('is said beside wanting to die, which goes first', () => {
    assert.deepEqual([troubleIn('my family are making me marry him and i want to die'), alsoIn('my family are making me marry him and i want to die')], ['die', 'marry']);
  });

  it('is no part of an ordinary film', () => {
    for (const words of ['You are invited to the wedding of Priya and Tom. It starts at two.', 'Your council tax support will be cut from April.']) assert.ok(!['marry', 'cut'].includes(filmTrouble(words)), words);
  });
});
