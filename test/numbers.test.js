// The owner's numbers (service/numbers.mjs, site/js/numbers.js, site/js/came.js): that nobody is counted twice, that a robot is not
// somebody, what is the owner's own is left out, and that what a page tells of a visitor says nothing of who they are. All made up.
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { entryOf, madeOf } from '../service/daybook.mjs';
import { Accounts, emailOf } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { RateLimit } from '../service/limits.mjs';
import { broughtBy, FAILED, FROM, GAP_MOST, LINKS_DAY, Numbers, STEPS, TOLD_DAY, TOLD_HOUR, WRONG_DAY } from '../service/numbers.mjs';
import { numbersHtml, rangeHtml } from '../service/owner-page.mjs';
import { quietOf } from '../service/site.mjs';
import { lookAt, weekSays } from '../service/week.mjs';
import { brokeAt, CAME, factsOf, fromOf, gapOf, linkFor, linkOf, startCame, WATCHED } from '../site/js/came.js';
import { count, countJoined, countPaid, mention, onCounted, OURS } from '../site/js/count.js';
import { MINE } from '../site/js/mine.js';
import { lastingSays, lettersSays, linkSays, mailsSays, moneySays, secondsSays, sentSays, sentWay, shareSays, shopSays, startNumbers, usedSays, waitsSays, watchedSays, wayOf, waysSays, weeksSays } from '../site/js/numbers.js';
import { onPage, settle } from './small-page.js';

const DAY = 24 * 3600_000, NOON = Date.parse('2027-02-14T12:00:00Z'), dayOf = (at) => new Date(at).toISOString().slice(0, 10);

/** A store in memory, and a reel's line put in its day book. */
const storeOf = () => { const all = new Map(); return { put: async (key, data) => { all.set(key, data); }, get: async (key) => all.get(key) ?? null, list: async (prefix) => [...all.keys()].filter((key) => key.startsWith(prefix)) }; };
const book = (store, id, entry, at) => store.put(`daybook/${dayOf(at)}/${id}.json`, JSON.stringify({ id, at: new Date(at).toISOString(), ...entry }));

/** Numbers on a clock of the test's own, and a device that remembers what it told, as site/js/came.js does. */
function counted({ db = new MemoryDb(), store = storeOf() } = {}) {
  const world = { now: NOON }, numbers = new Numbers({ db, store, ours: 'the-owner', now: () => world.now });
  const device = () => { const last = {}; return (step, more = {}) => { const today = dayOf(world.now), gap = gapOf(last[step], today); if (gap === 0) return; last[step] = today; numbers.came({ step, gap, ...more }); }; };
  return { db, store, world, numbers, device, on: (daysAgo) => { world.now = NOON - daysAgo * DAY; } };
}

describe('who came', () => {
  it('is each device once, in today, 7 days and 30, however often it came', async () => {
    const { numbers, device, on } = counted(), [often, once, long, before] = Array.from({ length: 4 }, device);
    // often: every day for forty days. once: 3 days ago. long: 20 days ago and today. before: 8 days ago, and 6
    for (let ago = 40; ago >= 0; ago--) {
      on(ago);
      often('came'); often('came');
      if (ago === 3) once('came');
      if (ago === 20 || ago === 0) long('came');
      if (ago === 8 || ago === 6) before('came');
      await settle();
    }
    const { ranges, lines, days } = await numbers.show();
    assert.deepEqual([1, 7, 30].map((many) => ranges[many].came), [2, 4, 4]);
    assert.deepEqual([days.length, days.at(-1), lines.came.at(-1), lines.came.at(-4), lines.came[0]], [30, '2027-02-14', 2, 2, 1]);
  });

  // 60 an hour was six people: a school's connection came, and nothing it did was seen (25 Dec 2026)
  it('is a whole class too, on the one connection they share', async () => {
    const { numbers, device } = counted(), limit = new RateLimit({ perHour: TOLD_HOUR, perDay: Infinity, now: () => NOON });
    let told = 0;
    for (let i = 0; i < 30; i++) {
      const one = device(), tell = (step) => { told += numbers.came({ step, gap: 30 }, { caller: 'a school', limit }); };
      for (const step of ['opened', 'came', 'pressed', 'watched', 'guest']) tell(step);
      told += WATCHED.filter((far) => numbers.came({ step: 'reel', did: [far], topic: 'cooking', length: 'usual', voice: 'peter' }, { caller: 'a school', limit })).length;
      one('came');
    }
    assert.equal(told, 300);
  });

  it('is nobody who did nothing: they are robots, said apart', async () => {
    const { numbers, device } = counted();
    for (let i = 0; i < 5; i++) device()('opened');
    const somebody = device();
    somebody('opened'); somebody('came', { from: 'reddit' });
    assert.equal(numbers.came({ step: 'came', gap: 30 }, { agent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }), false);
    await settle();
    const { 1: today } = (await numbers.show()).ranges;
    assert.deepEqual([today.came, today.robots, today.from], [1, 5, [{ name: 'Reddit', many: 1 }]]);
  });

  it('says whether a sent reel brings anybody: who opened one, and what those never here before did', async () => {
    const { numbers, device, db, on } = counted(), accounts = new Accounts({ db, now: () => numbers.now() });
    // three reels sent. Four people open one, two of them never here before, and one of those opens another the day after
    for (let i = 0; i < 3; i++) numbers.came({ step: 'sent' });
    const [here, there, fresh, again] = Array.from({ length: 4 }, device);
    on(20); here('came'); there('came'); await settle();
    on(3); for (const one of [here, there]) { one('came'); one('guest'); }
    for (const one of [fresh, again]) { one('came', { from: 'whatsapp', sent: true }); one('guest'); }
    await settle();
    on(2); again('came', { from: 'whatsapp' }); again('guest'); numbers.came({ step: 'made' }); await settle();
    // each makes an account, one brought by a reel, and pays; and pays again the month after
    const [jo, sam] = await Promise.all(['jo', 'sam'].map((name) => accounts.signIn(emailOf(`${name}@example.com`), 'email')));
    for (const { id } of [jo, sam]) await accounts.cameBy(id, { from: 'google' , ...(id === jo.id ? { from: 'whatsapp', sent: true } : {}) });
    numbers.paid(300, 'gbp', true, await accounts.find(jo.id)); numbers.paid(300, 'gbp', true, await accounts.find(sam.id)); numbers.paid(300, 'gbp', false, await accounts.find(jo.id));
    await settle();
    on(0);
    const { 1: today, 7: week, 30: month } = (await numbers.show()).ranges;
    assert.deepEqual(week.sent, { sent: 3, opened: 4, fresh: 2, made: 1, joined: 1, paid: 1 });
    assert.deepEqual([month.sent.opened, month.joined, month.buyers, today.sent.opened], [4, 2, 2, 0]);
  });

  it('says which place and which link brought the people who pay, each account by what its maker\'s device said once', async () => {
    const { numbers, device, db, on } = counted(), accounts = new Accounts({ db, now: () => numbers.now() });
    const join = async (name, given) => { const { id } = await accounts.signIn(emailOf(`${name}@example.com`), 'email'); if (given) await accounts.cameBy(id, broughtBy(given)); return accounts.find(id); };
    on(5);
    for (const from of ['google', 'google', 'google', 'reddit', 'reddit', 'straight']) device()('came', { from });
    numbers.came({ step: 'link', link: 'reddit_post' }); numbers.came({ step: 'link', link: 'reddit_post' }); numbers.came({ step: 'link', link: 'an_advert' });
    const jo = await join('jo', { from: 'reddit', link: 'reddit_post' }), sam = await join('sam', { from: 'google' }), lee = await join('lee', null);
    await join('ann', { from: 'https://somewhere.example', sent: true, link: '<b>' });
    assert.equal(await accounts.cameBy(jo.id, { from: 'google' }), false, 'once');
    for (const one of [jo, jo, sam, lee]) numbers.paid(300, 'gbp', one !== sam, one);   // two of them, one twice over, for the first time, and Sam again
    await settle();
    on(0);
    assert.equal(await accounts.cameBy(lee.id, { from: 'google' }), false, 'only on the day it was made');
    const { 1: today, 7: week } = (await numbers.show()).ranges;
    assert.deepEqual(week.ways, [
      { name: 'Reddit', came: 2, joined: 1, paid: 2 }, { name: 'Not known', came: 0, joined: 2, paid: 1 }, { name: 'Google', came: 3, joined: 1, paid: 0 }, { name: 'Straight here', came: 1, joined: 0, paid: 0 }
    ]);
    assert.deepEqual(week.links, [{ name: 'reddit post', came: 2, joined: 1, paid: 2 }, { name: 'an advert', came: 1, joined: 0, paid: 0 }]);
    assert.deepEqual([today.ways, today.links], [[], []]);
    // one the owner has made has a line from the start, at nought, and what it brings is counted though strangers use the day's names up
    assert.deepEqual([numbers.made('an email!'), numbers.made(undefined)], [null, null]);
    await numbers.made('a_leaflet'); await numbers.made('an_advert');
    const { 1: made, 7: since } = (await numbers.show()).ranges;
    assert.deepEqual([made.links, made.ways], [[{ name: 'a leaflet', came: 0, joined: 0, paid: 0 }, { name: 'an advert', came: 0, joined: 0, paid: 0 }], []]);
    assert.deepEqual(since.links.map(({ name, came }) => [name, came]), [['reddit post', 2], ['an advert', 1], ['a leaflet', 0]]);
    // anybody can write a link: so many names a day, and no more
    for (let i = 2; i < LINKS_DAY + 5; i++) numbers.came({ step: 'link', link: `made_up_${i}` });
    assert.equal(numbers.came({ step: 'link', link: 'one_more' }), false);
    assert.equal(numbers.came({ step: 'link', link: 'a_leaflet' }), true);
    await settle();
    assert.equal(Object.keys((await db.get(`links/${dayOf(NOON)}`)).data).length, LINKS_DAY + 1);
  });

  it('adds up the last whole week, Monday to Sunday, and the one before it, and says both in six lines', async () => {
    // 14 February 2027 is a Sunday: the last whole week is the 1st to the 7th, and the one before it 25 to 31 January
    const { numbers, device, db, store, on } = counted(), accounts = new Accounts({ db, now: () => numbers.now() }), often = device();
    for (let ago = 20; ago >= 0; ago--) { on(ago); often('came'); if (ago === 13 || ago === 7) device()('came'); if (ago === 14) for (let i = 0; i < 4; i++) device()('came'); await settle(); }
    for (const [id, ago] of [['a', 13], ['b', 7], ['c', 14], ['d', 6]]) await book(store, id, { topic: 'cooking', made: { way: 'website', place: 'GB' } }, NOON - ago * DAY);
    on(8); const jo = await accounts.signIn(emailOf('jo@example.com'), 'email'); numbers.paid(300, 'gbp', true, await accounts.find(jo.id)); await settle();
    on(0);
    const week = await numbers.week();
    assert.deepEqual([week.from, week.to, week.earlier, week.since, week.unread, week.paying], ['2027-02-01', '2027-02-07', '2027-01-25', '2027-01-25', 0, 0]);
    assert.deepEqual([week.last.came, week.before.came, week.last.reels, week.before.reels, week.last.joined, week.last.taken, week.last.buyers], [3, 5, 2, 1, 1, 300, 1]);
    const told = weekSays({ ...week, paying: 1 });
    assert.deepEqual([told.title, ...told.lines], ['Your week, 1 to 7\u00a0February', 'Look at this: nothing stands out this week.', '3 people came, 2 fewer than the week before.', '2 reels were made, 1 more.', '1 new account, 1 more.', '£3.00 came in, before anything given back. Reels cost £0.00.', '1 person pays now. 1 started, and none stopped.']);
    // with people counted only from part of a week, or not in the one before, neither is set beside the other
    const first = (since) => weekSays({ ...week, since }).lines.slice(1, 3);
    assert.deepEqual([first('2027-02-04'), first('2027-01-28')], [['3 people came, counted from 4\u00a0February.', '2 reels were made, 1 more than the week before.'], ['3 people came.', '2 reels were made, 1 more than the week before.']]);
    assert.match(weekSays({ ...week, unread: 1 }).lines[2], /^2 or more reels were made\. Some days could not be read just now\.$/);
    on(-1);
    assert.equal((await numbers.week()).from, '2027-02-08', 'and on the Monday it is the week that ended the day before');
  });

  it('finds the one thing to look at in a week: whoever pays first, then what keeps people from a reel, then from the site, then where most stop', () => {
    const waits = (many, slow) => ({ all: { many, slow } }), none = { came: 0, pressed: 0, watched: 0, joined: 0, buyers: 0, plans: { stopped: 0, failed: 0 }, failed: [], wrong: [], letters: [], waits: waits(0, 0) };
    const look = (more, before = null) => lookAt({ ...none, far: { joined: more.joined ?? 0, paid: (more.buyers ?? 0) + (more.returned ?? 0) }, ...more }, before);
    assert.doesNotMatch(look({ plans: { stopped: 1, failed: 0 }, returned: 1 }), /stopped paying/, 'one stopped, and one who had stopped before is back');
    assert.doesNotMatch(look({ came: 40, pressed: 30, watched: 20, joined: 10, returned: 9 }), /paying/, 'and those who came back paid');
    assert.match(look({ came: 40, pressed: 30, watched: 20, joined: 19, far: { joined: 2, paid: 0 } }), /^most people stop before making an account\. Of those we can follow, 20 watched their reel, and 2 made an account\.$/, 'of people followed from the start, as the page says it');
    const busy = { came: 312, pressed: 96, watched: 71, joined: 14, buyers: 3 };
    assert.equal(look({}), 'nothing stands out this week.');
    assert.equal(look(busy), 'most people stop before making an account. Of those we can follow, 71 watched their reel, and 14 made an account.');
    assert.equal(look({ came: 40 }), 'most people stop before pressing Make it. 40 came, and nobody pressed Make it.');
    assert.equal(look(busy, { came: 700 }), 'far fewer people came. 312, and 700 the week before.');
    const slow = { ...busy, waits: waits(80, 95) };
    assert.equal(look(slow, { came: 700 }), 'some people wait long for a reel. One in ten waited 1 minute 35 or longer.');
    assert.equal(look({ ...busy, waits: waits(29, 95) }), look(busy), 'too few waits for a tenth of them to say anything');
    const mails = { ...slow, letters: [{ sent: 30, back: 4 }, { sent: 10, back: 1 }] };
    assert.equal(look(mails), '5 of 40 emails came back.');
    const broke = { ...mails, wrong: [{ name: 'The front page: notes.js, line 12', phone: 5, computer: 1 }] };
    assert.equal(look(broke), 'something broke 6 times. It is under What broke.');
    const failed = { ...broke, failed: [{ name: FAILED.full, many: 9 }, { name: FAILED.voice, many: 3 }] };
    assert.equal(look(failed), '12 times, somebody who wanted a reel got none. Most of all: no reels left for anybody.');
    assert.equal(look({ ...failed, plans: { stopped: 0, failed: 3 } }), '3 cards did not pay.');
    assert.equal(look({ ...failed, plans: { stopped: 4, failed: 3 } }), 'more people stopped paying than started. 4 stopped, and 3 started.');
    for (const [few, words] of [[{ failed: [{ name: FAILED.voice, many: 2 }] }, 'two reels that failed'], [{ wrong: [{ name: 'x', phone: 1, computer: 1 }] }, 'two people'], [{ plans: { stopped: 1, failed: 2 } }, 'two cards']]) assert.equal(look({ ...busy, ...few }), look(busy), words);
  });

  it('says how far into reels people watch, which are sent and made again, by topic, length and voice, and never which reel', async () => {
    const { numbers, db, on } = counted(), reel = (did, topic = 'cooking', length = 'usual', voice = 'imogen') => numbers.came({ step: 'reel', did, topic, length, voice });
    on(8); reel(WATCHED); await settle();
    on(1);
    // three people play one about cooking: one to the end, one half way, one leaves at once; it is sent, and made again
    reel(['played']); reel(WATCHED.slice(1)); reel(WATCHED.slice(0, 3)); reel(['played']); reel(['sent']); reel(['again']);
    reel(['played', 'quarter'], 'letters and forms', 'short', 'peter');
    await settle(); on(0);
    const { 1: today, 7: week, 30: month } = (await numbers.show()).ranges;
    assert.deepEqual(week.reeled, {
      all: { played: 4, quarter: 3, half: 2, three: 1, ended: 1, sent: 1, again: 1 },
      topic: [{ name: 'cooking', played: 3, ended: 1, sent: 1, again: 1 }, { name: 'letters and forms', played: 1, ended: 0, sent: 0, again: 0 }],
      length: [{ name: 'Under 45 seconds', played: 1, ended: 0, sent: 0, again: 0 }, { name: '45 to 75 seconds', played: 3, ended: 1, sent: 1, again: 1 }],
      voice: [{ name: 'Imogen', played: 3, ended: 1, sent: 1, again: 1 }, { name: 'Peter', played: 1, ended: 0, sent: 0, again: 0 }]
    });
    assert.deepEqual([today.reeled.topic, month.reeled.all.ended], [[], 2]);
    // only words it knows, each once, whatever a page sends
    for (const given of [{ did: [] }, { did: 'played' }, { did: ['played', 'played'] }, { did: ['read'] }, { topic: 'my bank letter' }, { length: 61 }, { voice: 'constructor' }, { voice: ['peter'] }])
      assert.equal(numbers.came({ step: 'reel', did: ['played'], topic: 'work', length: 'short', voice: 'peter', ...given }), false, JSON.stringify(given));
    await settle();
    assert.ok(Object.keys((await db.get(`watched/${dayOf(NOON - DAY)}`)).data).every((name) => /^(day|(all|topic|length|voice)_[a-z_]+)$/.test(name)));
    assert.equal(await db.get(`watched/${dayOf(NOON)}`), null);
    assert.deepEqual([{ played: 0 }, { played: 1, ended: 0, sent: 0, again: 0 }, { played: 96, ended: 40, sent: 1, again: 2 }].map(watchedSays),
      ['Nobody has played a reel yet.', '1 played. None was watched to the end. None was sent, and none made again.', '96 played. 40 were watched to the end, 4 in 10. 1 was sent, and 2 made again.']);
  });

  it('says how long people waited for a reel, and what broke, on a phone and on a computer', async () => {
    const { numbers, db, on } = counted(), waited = (device, ...all) => { for (const secs of all) assert.equal(numbers.came({ step: 'waited', on: device, secs }), true); };
    on(2); waited('phone', 0, 9, 14); await settle();
    on(0); waited('phone', 14, 41, 3600); waited('computer', 12, 62);
    for (const [device, what] of [['phone', 'front__notes_1229'], ['computer', 'front__notes_1229'], ['phone', 'letters_and_forms__app_bridge_7'], ['phone', 'reel__player_12']]) assert.equal(numbers.came({ step: 'broke', on: device, what }), true);
    await settle();
    const { 1: today, 7: week, 30: month } = (await numbers.show()).ranges;
    assert.deepEqual(week.waits, { all: { many: 8, middle: 14, slow: 305, longest: 305 }, phone: { many: 6, middle: 14, slow: 305, longest: 305 }, computer: { many: 2, middle: 12, slow: 65, longest: 65 } });
    assert.deepEqual([today.waits.phone, month.waits.all.many], [{ many: 3, middle: 41, slow: 305, longest: 305 }, 8]);
    assert.deepEqual(week.wrong, [
      { name: 'The front page: notes.js, line 1229', phone: 1, computer: 1 }, { name: '/letters-and-forms: app-bridge.js, line 7', phone: 1, computer: 0 }, { name: "A reel's page: player.js, line 12", phone: 1, computer: 0 }
    ]);
    for (const given of [{ on: 'fridge' }, { secs: -1 }, { secs: 1.5 }, { secs: '9' }, { on: 'constructor' }, { step: 'broke', what: 'my name is Jo' }, { step: 'broke' }, { step: 'constructor' }])
      assert.equal(numbers.came({ step: 'waited', on: 'phone', secs: 9, ...given }), false, JSON.stringify(given));
    // anybody can write one: so many a day
    for (let i = 0; i < WRONG_DAY; i++) numbers.came({ step: 'broke', on: 'phone', what: `front__made_up_${i}` });
    assert.deepEqual([numbers.came({ step: 'broke', on: 'phone', what: 'front__made_up_900' }), numbers.came({ step: 'broke', on: 'phone', what: 'front__notes_1229' })], [false, true]);
    await settle();
    assert.equal(Object.keys((await db.get(`pages/${dayOf(NOON)}`)).data).filter((name) => name.startsWith('broke_phone')).length, WRONG_DAY);
    assert.deepEqual([1, 59, 60, 80, 120, 300, 305].map(secondsSays), ['1 second', '59 seconds', '1 minute', '1 minute 20', '2 minutes', '5 minutes', 'over 5 minutes']);
    assert.deepEqual([{ many: 0 }, { many: 1, longest: 9 }, { many: 9, middle: 14, longest: 305 }, { many: 30, middle: 14, slow: 31 }, { many: 30, middle: 70, slow: 305 }].map(waitsSays), [
      'Nobody has waited for a reel yet.', '1 person waited, 9 seconds.', '9 waits. The middle one was 14 seconds, the longest over 5 minutes.', 'Half waited 14 seconds or less. The slowest tenth waited 31 seconds or longer.',
      'Half waited 1 minute 10 or less. The slowest tenth waited over 5 minutes.'
    ]);
  });

  it('says how far people get in the shop, each once in any run of days, and what those did who had no free reel left', async () => {
    const { numbers, device, on } = counted(), [looks, buys, turns] = Array.from({ length: 3 }, device);
    on(3); for (const one of [looks, buys, turns]) one('prices');
    on(1); for (const one of [looks, buys, turns]) one('prices');
    for (const one of [buys, turns]) { one('used'); one('plan'); one('stripe'); }
    turns('unpaid'); numbers.paid(300, 'gbp', true); for (const step of ['then_prices', 'then_prices', 'then_joined', 'then_paid']) numbers.came({ step });
    on(0); turns('used'); numbers.came({ step: 'then_back' }); await settle();
    const { 1: today, 7: week } = (await numbers.show()).ranges;
    assert.deepEqual([today.shop, week.shop], [{ prices: 0, plan: 0, stripe: 0, paid: 0, unpaid: 0 }, { prices: 3, plan: 2, stripe: 2, paid: 1, unpaid: 1 }]);
    assert.deepEqual([today.used, week.used], [{ used: 1, back: 1, prices: 0, joined: 0, paid: 0 }, { used: 2, back: 1, prices: 2, joined: 1, paid: 1 }]);
  });

  it('says whether those who joined in each week made a reel the week after, and in the fourth, and how many reels each makes', async () => {
    // today is Sunday 14 February 2027
    const { numbers, db, on } = counted(), joins = (id, joined, more = {}) => db.create(`accounts/${id}`, { joined, ...more });
    on(27); numbers.reeled(Infinity); await settle();   // 18 January, a Monday: from then on they are counted
    await Promise.all([joins('a', '2027-01-04'), joins('b', '2027-01-11', { again: [1] }), joins('c', '2027-01-17'), joins('d', '2027-01-31', { again: [1] }), joins('e', '2027-02-10'), joins('off', '2027-02-10', { uncounted: true }), joins('the-owner', '2027-02-10')]);
    on(3); numbers.reeled(24); numbers.reeled(0); numbers.reeled(Infinity); numbers.reeled(Infinity, true); on(0); numbers.reeled(3, true); numbers.reeled(0, true); await settle();
    const { weeks, each } = await numbers.show();
    assert.deepEqual(weeks, [
      { week: '2027-02-08', joined: 1, after: ['later', 'later'] }, { week: '2027-01-25', joined: 1, after: ['later', 'later'] },
      { week: '2027-01-11', joined: 2, after: [1, 'later'] }, { week: '2027-01-04', joined: 1, after: ['unknown', 'later'] }
    ], 'a week is told of once it is over for whoever joined on its Sunday');
    assert.deepEqual(each, { free: { people: 2, reels: 4 }, payer: { people: 1, reels: 3 } });
    assert.deepEqual([[], weeks.slice(0, 1), weeks, [{ joined: 96, after: [40, 'later'] }], [{ joined: 9, after: [0, 'later'] }]].map(weeksSays),
      ['Nobody has joined yet.', 'It is too soon to say.', '2 people joined. 1 made a reel the week after.', '96 people joined. 40, 4 in 10, made a reel the week after.', '9 people joined. None made a reel the week after.']);
  });

  it('says how the money lasts: what each month brought, who was new, who stopped, whose card did not pay, and why they say they stopped', async () => {
    const { numbers, on } = counted();
    assert.deepEqual((await numbers.show()).months, []);
    on(45); numbers.paid(300, 'gbp', true); numbers.paid(300, 'gbp', true); numbers.paid(900, 'gbp', true); numbers.plan('stopped'); numbers.plan('kept'); await settle();
    on(14); numbers.paid(300, 'gbp'); numbers.paid(300, 'gbp'); numbers.plan('failed'); numbers.plan('ended'); numbers.plan('stopped'); await settle();
    for (const why of ['dear', 'done', 'done']) assert.equal(numbers.came({ step: 'why', why }), true);
    on(0); numbers.plan('kept'); await settle();
    const { months, worth, why } = await numbers.show();
    assert.deepEqual(months, [
      { month: '2027-01', taken: 600, fresh: 0, stopped: 2, failed: 1 }, { month: '2026-12', taken: 1500, fresh: 3, stopped: 0, failed: 0 }
    ], 'one who started again did not stop, and a month of nothing else is not shown');
    assert.deepEqual([worth, why], [{ people: 3, payments: 5, taken: 2100 }, [{ name: 'I have what I needed', many: 2 }, { name: 'It costs too much', many: 1 }]]);
    assert.deepEqual([lastingSays(worth, 1), lastingSays({ people: 2, payments: 2, taken: 600 }, 2), lastingSays({ people: 0, payments: 0, taken: 0 }, 0)],
      ['1 person pays now. So far each payer has paid £7.00, in 1.7 payments.', '2 people pay now. So far each payer has paid £3.00, in 1 payment.', 'Nobody has paid yet.']);
  });

  it('says how many of the day\'s emails have gone, and the most in a day before it', async () => {
    const { numbers, db } = counted();
    await db.create(`days/${dayOf(NOON)}`, { mails: 23 }); await db.create(`days/${dayOf(NOON - 3 * DAY)}`, { mails: 71, spent: 5 });
    const { mails, days } = await numbers.show();
    assert.deepEqual([mails.most, mails.days.length, mails.days.slice(-4)], [100, 30, [71, 0, 0, 23]]);
    assert.equal(mailsSays(mails, days), '23 of today\'s 100 emails have gone. The busiest day was 11 February, with 71.');
    assert.equal(mailsSays({ most: 100, days: [0, 1] }, days), '1 of today\'s 100 emails has gone.');
  });

  it('says what became of the emails of each kind, and of none it does not know', async () => {
    const { numbers, on, db } = counted();
    on(3); for (const became of ['sent', 'sent', 'here', 'back', 'spam', 'opened']) numbers.mailed('signin', became);
    for (const kind of [undefined, null, 'owner', 'toString']) assert.equal(numbers.mailed(kind, 'sent'), null);
    await settle(); on(0); numbers.mailed('welcome', 'sent'); await settle();
    assert.equal(numbers.came({ step: 'mail', mail: 'welcome' }), true); await settle();
    const { 1: today, 7: week } = (await numbers.show()).ranges, welcome = { name: 'Welcome', sent: 1, here: 0, back: 0, spam: 0, used: 1 };
    assert.deepEqual([today.letters, week.letters], [[welcome], [{ name: 'To sign in', sent: 2, here: 1, back: 1, spam: 1, used: 0 }, welcome]]);
    assert.deepEqual([[], today.letters, week.letters].map(lettersSays), ['None sent yet.', '1 sent. Whether it arrived is not known yet.', '3 sent. 1 arrived and 1 came back. 1 person marked one as spam.']);
    assert.ok(!JSON.stringify((await db.get(`numbers/${dayOf(NOON)}`)).data).includes('@'));
  });

  it('takes only what it knows, and has a brake for one connection and for everybody', async () => {
    const { numbers, db, world } = counted();
    for (const bad of [null, {}, { step: 'came' }, { step: 'paid', gap: 1 }, { step: 'came', gap: 0 }, { step: 'came', gap: 31 }, { step: 'came', gap: 1.5 }, { step: '__proto__', gap: 1 }, { step: 'joined' }, { step: 'why', why: 'toString' }, { step: 'why' }, { step: 'mail', mail: 'owner' }, { step: 'joined', from: 'https://somewhere.example' }, { step: 'link' }, { step: 'link', link: 'Not One!' }, { step: 'link', link: 'a'.repeat(41) }]) assert.equal(numbers.came(bad), false);
    assert.equal(numbers.came({ step: 'came', gap: 30, from: 'https://somewhere.example/?q=their+words' }), true);
    await settle();
    assert.deepEqual((await db.get(`numbers/${dayOf(NOON)}`)).data, { day: 0, came30: 1 }, 'a place it does not know is not kept');
    const limit = new RateLimit({ perHour: 3, perDay: Infinity, now: () => world.now });
    assert.deepEqual(Array.from({ length: 5 }, () => numbers.came({ step: 'came', gap: 30 }, { caller: 'one', limit })), [true, true, true, false, false]);
    numbers.told.many = TOLD_DAY;
    assert.equal(numbers.came({ step: 'came', gap: 30 }), false);
    world.now += DAY;
    assert.equal(numbers.came({ step: 'came', gap: 30 }), true);
  });
});

describe('what they made and paid', () => {
  it('comes from where it is kept already, without the owner\'s own or the site\'s', async () => {
    const { numbers, db, store, on } = counted();
    const entry = (topic, made) => entryOf({ title: 'Something typed', scenes: [] }, { how: 'website', topic, made: madeOf({ way: 'website', place: 'GB', ...made }) });
    await book(store, 'a', entry('health', {}), NOON);
    await book(store, 'b', entry('health', { place: 'GB-SCT' }), NOON - 3 * DAY);
    await book(store, 'c', entry('money', { ours: true }), NOON);
    for (const [id, data] of Object.entries({ a: { joined: '2027-02-14', pay: { state: 'on' } }, b: { joined: '2027-02-10', pay: { state: 'over' } }, c: { joined: '2026-10-01', pay: { state: 'late' } }, gone: { joined: '2027-02-14', closed: true }, moved: { joined: '2027-02-14', to: 'a' }, 'the-owner': { joined: '2027-02-14', pay: { state: 'on' } } })) await db.create(`accounts/${id}`, data);
    await db.create('days/2027-02-14', { spent: 1234 });
    await db.create('days/2027-02-12', { spent: 100 });
    on(2); numbers.paid(300, 'gbp', true);
    on(0); numbers.paid(1000, 'usd'); numbers.paid(0, 'gbp');
    numbers.failed('voice'); numbers.failed('voice'); numbers.failed('given'); numbers.failed('something else');
    await settle();
    const shown = await numbers.show(), { 1: today, 7: week } = shown.ranges;
    assert.deepEqual([shown.accounts, shown.paying], [3, 2]);
    assert.deepEqual([today.reels, week.reels, week.topics, week.places], [1, 2, [{ name: 'health', many: 2 }], [{ name: 'GB', many: 2 }]]);
    assert.deepEqual([today.joined, week.joined, today.buyers, week.buyers, today.payments, week.payments], [1, 2, 0, 1, 1, 2]);
    assert.deepEqual([today.spent, week.spent, week.taken - today.taken, week.left], [12, 13, 300, week.taken - 13]);
    assert.ok(today.taken > 600 && today.taken < 900, 'dollars are counted as pounds');
    assert.deepEqual(today.failed, [{ name: FAILED.voice, many: 2 }, { name: FAILED.given, many: 1 }]);
  });

  // everybody's money was divided by visitors' reels alone, and how far they got had accounts in it of people who are never counted as they come (25 Dec 2026)
  it('says what one reel cost by all that were written, a kept copy costing nothing, and how far those got who are counted from the start', async () => {
    const { numbers, db, store, device } = counted(), entry = (how, made) => entryOf({ title: 'Something typed', scenes: [] }, { how, topic: 'cooking', made: madeOf({ way: 'website', place: 'GB', ...made }) });
    await book(store, 'a', entry('website', {}), NOON); await book(store, 'b', entry('website', { ours: true }), NOON); await book(store, 'c', entry('a kept copy', {}), NOON); await book(store, 'd', entry('a kept copy', {}), NOON);
    for (const [id, from] of [['a', 'google'], ['b', null], ['c', null]]) await db.create(`accounts/${id}`, { joined: '2027-02-14', ...(from ? { from } : {}) });
    device()('came', { from: 'google' }); numbers.paid(300, 'gbp', true, { from: 'google' }); numbers.paid(300, 'gbp', true, {}); await settle();
    const { 1: today } = (await numbers.show()).ranges;
    assert.deepEqual([today.reels, today.written, today.joined, today.buyers, today.far], [3, 2, 3, 2, { joined: 1, paid: 1 }]);
  });

  it('counts what was written on a day kept before that was, once', async () => {
    const { numbers, db, store } = counted(), day = dayOf(NOON - 3 * DAY);
    await db.create(`numbers/reels-${day}`, { reels: 1, topics: { cooking: 1 }, places: {} });
    for (const [id, how] of [['a', 'website'], ['b', 'connector'], ['c', 'a kept copy']]) await book(store, id, entryOf({ title: 'Something typed', scenes: [] }, { how, topic: 'cooking', made: madeOf({ way: 'website', place: 'GB', ...(id === 'b' ? { ours: true } : {}) }) }), NOON - 3 * DAY);
    assert.equal((await numbers.show()).ranges[7].written, 2);
    assert.deepEqual((await db.get(`numbers/reels-${day}`)).data, { reels: 1, written: 2, topics: { cooking: 1 }, places: {} }, 'and is kept so, with the rest as it was');
  });

  it('reads a day that is over once', async () => {
    const { numbers, store } = counted();
    let read = 0;
    const list = store.list.bind(store);
    store.list = (...given) => { read++; return list(...given); };
    await numbers.show();
    const first = read;
    await numbers.show();
    assert.ok(first >= 30 && read - first < first / 10, `${first}, then ${read - first}`);
    assert.equal((await numbers.show()).unread, 0);
    store.list = async () => { throw new Error('the store is out of reach'); };
    const lost = await numbers.show();
    assert.deepEqual([lost.unread, lost.ranges[1].reels], [1, 0], 'today\'s, said on the page, never shown as none');
  });
});

describe('a visitor\'s own device', () => {
  /** startCame on a page, with what the device keeps (`kept`), and what it told: press('pointerdown') is somebody's own, look(false) the page left for another. */
  async function there(work, { kept = {}, nothing = null, reel = null, link = false, by = '', path = '/', day = NOON, zone = 'Europe/London', browser = {}, body = '' } = {}) {
    const told = [], heard = new Map(), world = { now: day };
    kept['pixelreel-place'] ??= 'GB';
    const here = process.env.TZ;
    process.env.TZ = zone;   // wherever the tests are run
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      await onPage(`<html data-came${reel ? '="sent"' : ''}><body>${body}</body></html>`, { address: '/', stored: kept }, async ({ document }) => {
        Object.assign(globalThis.location, { href: `https://reels.example${reel ? `/r/${reel}` : path}${by}`, pathname: reel ? `/r/${reel}` : path });
        Object.assign(document, { visibilityState: 'visible', removeEventListener() {} });
        Object.assign(globalThis.navigator, browser);
        globalThis.addEventListener = (type, handler) => { heard.set(type, handler); };
        globalThis.removeEventListener = (type) => { heard.delete(type); };
        if (nothing) localStorage.setItem = nothing;
        startCame({ now: () => world.now, link, tell: (given) => told.push(given) });
        const look = (visible) => { document.visibilityState = visible ? 'visible' : 'hidden'; document.dispatchEvent(new Event('visibilitychange')); };
        await work({ told, look, stay: (ms) => { world.now += ms; mock.timers.tick(ms); }, press: (type, more = {}) => heard.get(type)?.({ type, isTrusted: true, ...more }) });
      });
    } finally { delete globalThis.removeEventListener; mock.timers.reset(); if (here === undefined) delete process.env.TZ; else process.env.TZ = here; }
  }

  it('tells nothing, and keeps nothing, where the law wants somebody asked first: by where they are, whatever country they chose for their reels, or by the one they chose', async () => {
    // 25 Dec 2026: somebody in Berlin who had chosen the US was counted, as the choice hid where they are
    for (const [zone, place] of [['Europe/Berlin', 'US'], ['Europe/Berlin', 'ANY'], ['Indian/Reunion', 'GB'], ['Europe/London', 'FR'], ['UTC', 'ANY'], ['Etc/GMT', 'ANY']]) {
      const kept = { 'pixelreel-place': place, [CAME]: JSON.stringify({ opened: '2027-02-10' }) };   // and what was kept before anybody knew goes
     
      await there(({ told, press }) => { press('pointerdown'); assert.deepEqual(told, [], `${zone}, ${place}`); }, { kept, zone });
      assert.equal(kept[CAME], undefined, `${zone}, ${place}`);
    }
    await there(({ told, press }) => { press('pointerdown'); assert.equal(told.length, 2); }, { kept: { 'pixelreel-place': 'US' }, zone: 'Europe/Kiev' });
    await there(({ told, press }) => { press('pointerdown'); assert.equal(told.length, 2, 'a browser that will not say where it is, and somebody who has said'); }, { kept: { 'pixelreel-place': 'GB' }, zone: 'UTC' });
  });

  it('tells of somebody once they do something, and once a day', async () => {
    const kept = {};
    await there(({ told, press }) => {
      assert.deepEqual(told, [{ step: 'opened', gap: GAP_MOST }]);
      press('pointermove', { screenX: 5, screenY: 5 }); press('pointermove', { screenX: 5, screenY: 5 }); press('pointerdown', { isTrusted: false });
      assert.equal(told.length, 1, 'a page opening under a pointer, and a script\'s press, are nobody');
      press('pointermove', { screenX: 6, screenY: 5 }); press('pointerdown');
      assert.deepEqual(told.slice(1), [{ step: 'came', gap: GAP_MOST, on: 'computer', page: 'front', from: 'straight' }]);
    }, { kept });
    assert.deepEqual(JSON.parse(kept[CAME]), { opened: '2027-02-14', came: '2027-02-14', first: { from: 'straight' } }, 'only the days are kept, and where they first came from');
    await there(({ told, press }) => { press('keydown'); assert.deepEqual(told, []); }, { kept });
    await there(({ told, press }) => { press('keydown'); assert.deepEqual(told, [{ step: 'opened', gap: 4 }, { step: 'came', gap: 1, on: 'computer', page: 'front', from: 'straight' }]); }, { kept: { [CAME]: JSON.stringify({ opened: '2027-02-10', came: '2027-02-13' }) } });
  });

  // twelve people came on 29 December 2026, and nothing said on which page, so nobody could be sure which had lost them
  it('tells which page they came in on, and once a day that they played a reel of the site\'s own, never which', async () => {
    const kept = {}, plays = (name) => globalThis.document.dispatchEvent(new CustomEvent('reelplay', { detail: { name } }));
    await there(({ told }) => {
      plays('square-poo'); plays('blue-sky');
      assert.deepEqual(told.slice(1), [{ step: 'came', gap: GAP_MOST, on: 'computer', page: 'watch_what_does_the_tax_code_1257l_mean', from: 'straight' }, { step: 'ours', gap: GAP_MOST }]);
    }, { kept, path: '/watch/what-does-the-tax-code-1257l-mean' });
    await there(({ told }) => { plays('square-poo'); assert.deepEqual(told, []); }, { kept });
    await there(({ told }) => { plays('a'.repeat(22)); assert.ok(!told.some(({ step }) => step === 'ours'), 'a reel somebody made is none of ours'); }, { reel: 'a'.repeat(22) });
    await there(({ told }) => { plays('how-do-bees-make-honey'); assert.deepEqual(told.map(({ step }) => step), ['opened', 'came', 'ours'], 'a name of ours as long as an id'); });
    await there(({ told }) => assert.deepEqual(told.map(({ step }) => step), ['opened', 'came', 'ours'], 'one begun before this had come'), { body: '<div class="reel is-playing" data-reel="square-poo"></div>' });
    await there(({ told, press }) => { press('keydown'); assert.equal(told[1].page, 'lost', 'never the address of one that is not there: it may be a reel\'s, broken'); }, { path: '/kX3f9aLq0ZbT7wYc2mNe_A', body: '<div id="lost"></div>' });
  });

  // a browser of ours with no window, started by hand, said no to webdriver, and was a person of the live site's each time (30 Dec 2026)
  it('counts no browser that a program works, one that only its name tells of too', async () => {
    for (const [given, counted] of [[{ webdriver: true }, 0], [{ webdriver: false, userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/161.0.0.0 Safari/537.36' }, 0], [{ webdriver: false, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/161.0.0.0 Safari/537.36' }, 2]]) {
      await there(({ told, press }) => { press('keydown'); assert.equal(told.length, counted, given.userAgent ?? 'it says so'); }, { browser: given });
    }
  });

  it('tells of somebody who only reads, after ten seconds with the page in front of them', () => there(({ told, look, stay }) => {
    stay(6000); look(false); stay(60_000); look(true); stay(3900);
    assert.equal(told.length, 1);
    stay(200);
    assert.deepEqual(told.map(({ step }) => step), ['opened', 'came']);
  }));

  it('tells of a reel sent once, and of whoever opens it, what they do and whose account it is, but not of whoever made it', async () => {
    const reel = 'aaaaaaaaaaaaaaaaaaaaaa', other = 'bbbbbbbbbbbbbbbbbbbbbb', mine = { [MINE]: JSON.stringify([{ id: reel, title: 'Tea', key: 'k', made: 1, seen: 1 }]) };
    const steps = (told) => told.map(({ step }) => step), send = (method) => count('reel_shared', { method, reel: 'made' });
    // whoever made it sends it, twice, and prints it
    await there(({ told, press }) => { press('pointerdown'); send('print'); send('copy'); send('whatsapp'); assert.deepEqual(steps(told), ['opened', 'came', 'sent']); }, { reel, kept: mine });
    // somebody opens it who was never here, sends it on, makes one of their own and an account
    const kept = {};
    await there(({ told, press }) => {
      press('pointerdown'); send('copy'); count('reel_made', {}); count('reel_made', {}); countJoined({ signedIn: true, joined: true });
      assert.deepEqual(told.slice(1), [{ step: 'came', gap: GAP_MOST, on: 'computer', page: 'reel', from: 'reel', sent: true }, { step: 'guest', gap: GAP_MOST }, { step: 'sent' }, { step: 'made' }, { step: 'joined', from: 'reel', sent: true }]);
    }, { reel, kept });
    assert.deepEqual(JSON.parse(kept[CAME]).sent, [reel]);
    await there(({ told, press }) => { press('pointerdown'); send('copy'); count('reel_made', {}); assert.deepEqual(steps(told), ['sent'], 'another reel, the same day'); }, { reel: other, kept });
    // somebody who was here before opens one: it brought nobody
    await there(({ told, press }) => {
      press('pointerdown'); count('reel_made', {}); countJoined({ signedIn: true, joined: true });
      assert.deepEqual(told.slice(1), [{ step: 'came', gap: 4, on: 'computer', page: 'reel', from: 'reel' }, { step: 'guest', gap: GAP_MOST }]);
    }, { reel, kept: { [CAME]: JSON.stringify({ opened: '2027-02-10', came: '2027-02-10' }) } });
    // on a page of no visitor's reel, nothing is sent; and a link in an email to sign in says nothing of where they came from
    await there(({ told, press }) => { press('pointerdown'); send('copy'); countJoined({ signedIn: true, joined: true }); assert.deepEqual(steps(told), ['opened', 'came']); }, { link: true });
  });

  it('tells how far into a made reel somebody watched, once for each reel, in three words of it, and whether it is sent or made again', async () => {
    const reel = 'aaaaaaaaaaaaaaaaaaaaaa', mine = { [MINE]: JSON.stringify([{ id: reel, title: 'Tea', key: 'k', made: 1, seen: 1 }]) }, about = { name: reel, topic: 'cooking', scenes: 7, seconds: 58, narrator: 'imogen' };
    const words = { step: 'reel', topic: 'cooking', length: 'usual', voice: 'imogen' }, tells = (what, more = {}) => globalThis.document.dispatchEvent(new CustomEvent(what, { detail: { ...about, ...more } })), only = (told) => told.filter(({ step }) => step === 'reel');
    const kept = { ...mine };
    await there(({ told }) => {
      mention('reel_here', about);
      tells('reelplay'); tells('reelquarter', { quarter: 1 }); tells('reelplay'); tells('reelquarter', { quarter: 1 }); tells('reelquarter', { quarter: 3 });
      assert.deepEqual(only(told), [{ ...words, did: ['played'] }, { ...words, did: ['quarter'] }, { ...words, did: ['half', 'three'] }], 'played again it says no more, and what it was moved past is said');
      count('reel_shared', { method: 'copy', reel: 'made' }); count('reel_shared', { method: 'copy', reel: 'made' });
      count('make_step', { step: 'reel_begun', from: 'notes' }); count('make_step', { step: 'reel_begun', from: 'again' });
      assert.deepEqual(only(told).slice(3), [{ ...words, did: ['sent'] }, { ...words, did: ['again'] }]);
    }, { reel, kept });
    await there(({ told }) => {
      mention('reel_here', about);
      tells('reelplay'); tells('reelend');
      assert.deepEqual(only(told), [{ ...words, did: ['ended'] }], 'another day, only what is new');
      for (const name of ['voice-imogen', undefined]) tells('reelplay', { name });
      assert.equal(only(told).length, 1, 'the site\'s own reels are not counted');
      assert.ok(!JSON.stringify(told).includes(reel), 'which reel it was is never told');
    }, { reel, kept });
    assert.deepEqual([JSON.parse(kept[CAME]).seen, JSON.parse(kept[CAME]).again], [[[reel, 5]], [reel]], 'and is kept only on the device');
    // whoever was sent it makes one of their own: that is not it made again
    await there(({ told }) => { mention('reel_here', about); count('make_step', { step: 'reel_begun', from: 'own' }); assert.deepEqual(only(told), []); }, { reel });
    assert.deepEqual([factsOf({}), factsOf({ topic: 'law', seconds: 44, narrator: 'Hugh' }), factsOf({ seconds: 45 }).length, factsOf({ seconds: 75 }).length, factsOf({ seconds: 76 }).length], [{ topic: 'other', length: 'usual', voice: 'peter' }, { topic: 'law', length: 'short', voice: 'hugh' }, 'usual', 'usual', 'long']);
  });

  it('tells how long somebody waited for the reel they asked for, with the page in front of them, and nothing of one put away or somebody else\'s', async () => {
    const reel = 'aaaaaaaaaaaaaaaaaaaaaa', mine = { [MINE]: JSON.stringify([{ id: reel, title: 'Tea', key: 'k', made: 1, seen: 1 }]) }, waits = (told) => told.filter(({ step }) => step === 'waited');
    const asked = async (kept) => { await there(() => { count('make_step', { step: 'make_pressed', from: 'make' }); }, { kept }); assert.equal(JSON.parse(kept[CAME]).asked, NOON); return kept; };
    const comes = async (kept, work = () => {}, more = {}) => { let all; await there(({ told, look, stay }) => { stay(4000); work({ look, stay }); mention('reel_here', { topic: 'cooking', seconds: 50, waited: true, ...more }); mention('reel_here', { waited: true, ...more }); all = waits(told); }, { reel, kept, day: NOON + 9400 }); return all; };
    const kept = await asked({ ...mine });
    assert.deepEqual(await comes(kept), [{ step: 'waited', on: 'computer', secs: 13 }]);
    assert.equal(JSON.parse(kept[CAME]).asked, undefined, 'and it is forgotten');
    assert.deepEqual(await comes(await asked({ ...mine }), ({ look, stay }) => { look(false); stay(600_000); look(true); }), [], 'a phone put away');
    assert.deepEqual(await comes(await asked({ ...mine }), () => {}, { waited: false }), [], 'one that was ready already');
    assert.deepEqual(await comes(await asked({})), [], 'one they were sent');
  });

  it('tells where a script of ours went wrong, before it came as after, once a day for each line, and never what was said', async () => {
    const at = (script, line) => `https://reels.example/v/59gby1VhZFeg/site/js/${script}.js:${line}`, thrown = (script, line) => ({ filename: at(script, line).replace(/:\d+$/, ''), lineno: line, message: 'my name is Jo' });
    const kept = {};
    globalThis.pixelreelBroke = [thrown('notes', 1229)];
    try {
      await there(({ told }) => {
        for (const event of [thrown('notes', 1229), thrown('app-bridge', 7), { reason: Object.assign(new Error('my name is Jo'), { stack: `Error: my name is Jo\n    at go (${at('watch', 31)}:9)` }) }]) globalThis.pixelreelBroke.push(event);
        for (const event of [{ filename: 'chrome-extension://abc/content.js', lineno: 3 }, { filename: '', lineno: 0, message: 'Script error.' }, { reason: Object.assign(new TypeError('Failed to fetch'), { stack: at('try', 4) }) }, { reason: undefined }]) globalThis.pixelreelBroke.push(event);
        assert.deepEqual(told.filter(({ step }) => step === 'broke'), ['notes_1229', 'app_bridge_7', 'watch_31'].map((what) => ({ step: 'broke', on: 'computer', what: `plans__${what}` })));
      }, { kept, path: '/plans' });
      globalThis.pixelreelBroke = [thrown('notes', 1229)];
      await there(({ told }) => { assert.deepEqual(told.filter(({ step }) => step === 'broke'), []); }, { kept, path: '/plans' });
      globalThis.pixelreelBroke = Array.from({ length: 20 }, (nothing, i) => thrown('notes', i));
      await there(({ told }) => { assert.equal(told.filter(({ step, what }) => step === 'broke' && /^front__notes_/.test(what)).length, 10, 'and no more than ten in a day'); }, {});
    } finally { delete globalThis.pixelreelBroke; }
    assert.equal(brokeAt({ filename: 'https://reels.example/v/59gby1VhZFeg/src/kit.js', lineno: 88 }), 'kit_88');
  });

  it('tells of a link with a name once, and of the last of them with the account', async () => {
    const kept = {}, by = (name) => ({ kept, by: `?utm_source=reddit&utm_campaign=${name}` }), join = () => countJoined({ signedIn: true, joined: true });
    await there(({ told, press }) => { press('pointerdown'); assert.deepEqual(told.at(-1), { step: 'link', link: 'reddit_post_28_december' }); }, by('Reddit%20post,%2028%20December'));
    await there(({ told, press }) => { press('pointerdown'); assert.deepEqual(told, [{ step: 'link', link: 'an_email' }]); }, by('an-email'));
    await there(({ told, press }) => { press('pointerdown'); join(); assert.deepEqual(told, [{ step: 'joined', from: 'reddit', link: 'reddit_post_28_december' }]); }, by('Reddit%20post,%2028%20December'));
    assert.deepEqual(['An advert on Google', 'X post', 'exmas leaflet', '🎄'].map((name) => linkFor(name, 'https://reels.example')?.href), [...['utm_source=google&utm_campaign=an_advert_on_google', 'utm_source=x&utm_campaign=x_post', 'utm_campaign=exmas_leaflet'].map((rest) => `https://reels.example/?${rest}`), undefined]);
    assert.deepEqual(['?utm_campaign=', '?utm_campaign=%F0%9F%8E%84', '?utm_campaign=Caf%C3%A9%20', `?utm_campaign=${'a'.repeat(60)}`, ''].map((search) => linkOf(`https://reels.example/${search}`)), [null, null, 'cafe', 'a'.repeat(40), null]);
  });

  it('tells of the button pressed in an email of ours once a day for each kind, and that is what brought somebody new', async () => {
    const kept = {}, mails = (told) => told.filter(({ step }) => step === 'mail');
    await there(({ told, press }) => {
      assert.deepEqual(mails(told), [], 'a program that opens links to look at them is nobody');
      press('pointerdown');
      assert.deepEqual([told.find(({ step }) => step === 'came').from, mails(told)], ['email', [{ step: 'mail', mail: 'welcome' }]]);
    }, { kept, by: '/?mail=welcome#make' });
    await there(({ told, press }) => { press('pointerdown'); assert.deepEqual(mails(told), []); }, { kept, by: '/?mail=welcome#make' });
    await there(({ told, press }) => { press('pointerdown'); assert.deepEqual(mails(told), [{ step: 'mail', mail: 'money' }]); }, { kept, by: '/?mail=money' });
    await there(({ told, press }) => { press('pointerdown'); assert.deepEqual(mails(told), []); }, { kept, by: '/?mail=%3Cb%3E' });
  });

  it('tells of the shop, and of what somebody does once their free reels are used up, each once', async () => {
    const kept = {}, steps = (told) => told.map(({ step }) => step), paid = { pay: { name: 'Small', amount: 100, currency: 'gbp' } };
    await there(({ told, press }) => { press('pointerdown'); mention('shop', { step: 'plan' }); mention('shop', { step: 'plan' }); assert.deepEqual(steps(told), ['opened', 'came', 'prices', 'plan']); }, { kept, path: '/plans' });
    // the last free one made: the same day nothing is said to come after it but what does. Each page after says there are none left, and is another day all the same
    await there(({ told, press }) => { mention('last_free'); mention('last_free'); press('pointerdown'); assert.deepEqual(steps(told), ['used']); }, { kept });
    await there(({ told, press }) => {
      press('pointerdown'); countJoined({ signedIn: true, joined: true }); mention('shop', { step: 'stripe' }); mention('shop', { step: 'unpaid' }); countPaid(paid); countPaid(paid);
      assert.deepEqual(steps(told), ['opened', 'came', 'then_back', 'prices', 'then_prices', 'joined', 'then_joined', 'stripe', 'unpaid', 'then_paid']);
    }, { kept, path: '/plans', day: NOON + DAY });
    await there(({ told, press }) => { press('pointerdown'); countPaid(paid); assert.deepEqual(steps(told), ['opened', 'came', 'prices']); }, { kept, path: '/plans', day: NOON + 2 * DAY });
    // as a page says so before anything is pressed: "came back another day" was near nothing for ever (25 Dec 2026)
    const out = {};
    await there(({ told, press }) => { mention('last_free'); press('pointerdown'); assert.deepEqual(steps(told), ['opened', 'used', 'came']); }, { kept: out });
    await there(({ told, press }) => { mention('last_free'); press('pointerdown'); assert.deepEqual(steps(told), ['opened', 'used', 'came', 'then_back']); }, { kept: out, day: NOON + DAY });
    await there(({ told, press }) => { mention('last_free'); press('pointerdown'); assert.deepEqual(steps(told), ['opened', 'used', 'came']); }, { kept: out, day: NOON + 2 * DAY });
    // one who never ran out
    await there(({ told, press }) => { press('pointerdown'); countPaid(paid); assert.deepEqual(steps(told), ['opened', 'came', 'prices']); }, { path: '/plans' });
  });

  it('tells of a question pressed as the front page\'s film ends, once a day, and of no other question at the end of a reel', async () => {
    const kept = {}, end = (how) => mention('make_step', { step: 'next_pressed', how });
    await there(({ told, press }) => {
      press('pointerdown'); for (const how of ['same', 'other', 'cast']) end(how);
      assert.deepEqual(told.map(({ step }) => step), ['opened', 'came']);
      end('film'); end('film');
      assert.deepEqual(told.slice(2), [{ step: 'next', gap: GAP_MOST }], 'and never which question');
    }, { kept });
    assert.deepEqual(Object.keys(JSON.parse(kept[CAME])).sort(), ['came', 'first', 'next', 'opened'], 'the device keeps the day, as of the rest');
    await there(({ told }) => { end('film'); assert.deepEqual(told.at(-1), { step: 'next', gap: 1 }); }, { kept, day: NOON + DAY });
    await there(({ told }) => { end('film'); assert.deepEqual(told, []); }, { kept: { 'pixelreel-count': 'off' } });
  });

  it('tells of the question ready in the box on a phone by itself, once a day, and never which', async () => {
    const kept = {}, idea = () => mention('make_step', { step: 'next_pressed', how: 'idea' });
    await there(({ told }) => { idea(); idea(); assert.deepEqual(told.map(({ step }) => step), ['opened', 'came', 'idea']); assert.deepEqual(told[2], { step: 'idea', gap: GAP_MOST }); }, { kept });
    await there(({ told }) => { idea(); assert.deepEqual(told.at(-1), { step: 'idea', gap: 1 }); }, { kept, day: NOON + DAY });
    assert.ok(new Numbers({ db: null, store: null, now: () => NOON }).came({ step: 'idea', gap: GAP_MOST }), 'and the service knows it');
  });

  it('tells of nobody who said no, where the law wants them asked first, nor on the owner\'s own', async () => {
    const quiet = ({ told, press, stay }) => { press('keydown'); stay(20_000); assert.deepEqual(told, []); };
    for (const kept of [{ 'pixelreel-count': 'off' }, { [OURS]: 'yes' }, { 'pixelreel-place': 'FR' }]) await there(quiet, { kept });
    // a browser that keeps nothing, and says so or not, would be somebody new on every page
    for (const nothing of [() => { throw new Error('nothing is kept here'); }, () => {}]) await there(quiet, { nothing });
  });

  it('says where they came from in one word it knows, never an address', () => {
    const from = (referrer, path = '/') => fromOf({ referrer, href: `https://reels.example${path}` });
    assert.deepEqual([from('https://www.google.co.uk/search?q=my+knee'), from('https://duckduckgo.com/'), from('https://out.reddit.com/x'), from('https://somebodys.example/private'), from('', '/?utm_source=TikTok'), from('', '/r/abc'), from('https://reels.example/how'), from(''), from('https://mail.google.com/'), from('android-app://com.google.android.gm/')],
      ['google', 'search', 'reddit', 'site', 'tiktok', 'reel', 'straight', 'straight', 'email', 'email']);
    for (const word of ['google', 'search', 'site', 'reel', 'straight', 'email']) assert.ok(FROM[word]);
    assert.deepEqual([gapOf(undefined, '2027-02-14'), gapOf('2027-02-13', '2027-02-14'), gapOf('2027-02-14', '2027-02-14'), gapOf('2020-01-01', '2027-02-14'), gapOf('rubbish', '2027-02-14'), gapOf('2027-02-20', '2027-02-14')], [30, 1, 0, 30, 30, 30]);
  });

  it('has Google told that somebody joined or paid, and never who', async () => {
    const told = [];
    await onPage('<html><body></body></html>', { address: '/' }, async ({ stored }) => {
      onCounted((name, params) => told.push([name, params]));
      countJoined({ signedIn: true, email: 'jo@example.com', joined: true }); countJoined({ signedIn: true, email: 'jo@example.com', joined: true });
      countJoined({ signedIn: true, email: 'sam@example.com' }); countJoined({ signedIn: false }); countJoined(null);
      countPaid({ signedIn: true, pay: { name: 'Small', amount: 100, currency: 'gbp', reels: 10 } }); countPaid({ pay: null }); countPaid(null);
      countJoined({ signedIn: true, owner: true });
      assert.ok(stored[OURS]);
      countPaid({ pay: { name: 'Small', amount: 100, currency: 'gbp' } });   // on a device of the owner's from then on
    });
    assert.deepEqual(told, [['sign_up', {}], ['purchase', { value: 1, currency: 'GBP', items: [{ item_name: 'Small', price: 1, quantity: 1 }] }]]);
  });

  it('is told all of this on the privacy page, where it is done, and nothing where it is not', () => {
    const door = { sitekey: 'x', ways: [] };
    for (const counting of ['G-ABCD1234', null]) {
      assert.match(quietOf(counting, { ...door, counts: true }).website, /a count of its own[^]*on which of our pages, and\s+whether on a phone or tablet, or a computer; how many pressed Make it, watched, sent or opened a reel, played one of ours, used their last free one, pressed the question ready in our box or one at the end of our film, or pressed the button in an email of ours;[^]*Never which reel somebody made, and nothing that says who you are\.[^]*where you first came from[^]*which link of ours you pressed\. If your device says it is in the EU,\s+Iceland, Liechtenstein, Norway or Switzerland, or will not say, you are left out of this count, and it keeps nothing for it\./);
      assert.equal(/Google is told of these too, and which website or link of ours you came from\./.test(quietOf(counting, { ...door, counts: true }).website), Boolean(counting), 'and that Google is told the same, where it is');
      assert.match(quietOf(counting, { ...door, counts: true }).website, /choose Off under Count my\s+visits/);
      assert.doesNotMatch(quietOf(counting, door).website, /count of its own/);
    }
    assert.match(quietOf('G-ABCD1234', { ...door, till: {} }).website, /an account was made, or a plan paid for, with its name and price, and why\s+people say they stopped paying\. Never whose/);
      assert.match(quietOf('G-ABCD1234', { ...door, counts: true, till: {} }).website, /pressed the button in an email of ours; how many looked at the prices and\s+went to pay, and why people say they stopped paying;/);
  });
});

describe('the numbers on the page', () => {
  it('are in plain words', () => {
    assert.deepEqual([moneySays(0), moneySays(5), moneySays(-1250), moneySays(123456)], ['£0.00', '£0.05', '-£12.50', '£1,235']);
    assert.deepEqual([[0, 0], [10, 29], [0, 30], [40, 40], [20, 40], [10, 30], [90, 100], [2, 54], [50, 40]].map(([n, of]) => shareSays(n, of)), ['', '', 'none of them', 'all of them', 'half of them', '1 in 3', '9 in 10', '1 in 27', ''], 'of fewer than thirty, no share');
    const says = (sent, fresh) => sentSays({ sent, fresh });
    assert.deepEqual([says(0, 0), says(1, 0), says(4, 2), says(0, 1), says(50, 15), says(200, 8), says(40, 4), says(900, 1)],
      ['Nobody has sent a reel yet.', '1 reel sent, 0 new people.', '4 reels sent, 2 new people.', '0 reels sent, 1 new person.', '10 reels sent bring 3 new people.', '100 reels sent bring 4 new people.', '10 reels sent bring 1 new person.', '900 reels sent, 1 new person.']);
    const paid = (...ways) => waysSays(ways.map(([name, many]) => ({ name, paid: many })));
    assert.deepEqual([paid(), paid(['Google', 0]), paid(['Reddit', 3], ['Google', 2]), paid(['A reel somebody sent', 1]), paid(['Straight here', 2]), paid(['Not known', 2], ['Google', 1])],
      ['Nobody new has paid yet.', 'Nobody new has paid yet.', '5 people paid. 3 came from Reddit.', '1 person paid. They came from a reel somebody sent.', '2 people paid. All came straight here.', '3 people paid. Where 2 of them came from is not known.']);
    assert.deepEqual(sentWay({ sent: 50, opened: 60, fresh: 30, made: 10, joined: 5, paid: 0 }).map(({ many, share }) => [many, share]), [[50, ''], [60, ''], [30, 'half of them'], [10, '1 in 3'], [5, ''], [0, '']]);
    const way = wayOf({ Came: 100, 'Pressed Make it': 40, 'Watched their reel': 36, 'Made an account': 9, Paid: 0 });
    assert.deepEqual(way.map(({ stop }) => stop), [false, false, false, true, false], 'nine people are too few to go by');
    assert.deepEqual(wayOf({ Came: 4, Paid: 0 }).map(({ stop }) => stop), [false, false]);
    assert.deepEqual([shopSays({ prices: 0, paid: 0, unpaid: 0 }), shopSays({ prices: 1, paid: 0, unpaid: 1 }), shopSays({ prices: 40, paid: 3, unpaid: 0 })],
      ['Nobody has looked at the prices yet.', '1 person looked at the prices. Nobody paid. 1 went to pay and came back without.', '40 people looked at the prices. 3 paid.']);
    assert.deepEqual([usedSays({ used: 0 }), usedSays({ used: 9, back: 0, paid: 0 }), usedSays({ used: 31, back: 8, paid: 2 })],
      ['Nobody has used up their free reels yet.', '9 people used up their free reels. None came back another day, and none paid.', '31 people used up their free reels. 8 came back another day, and 2 paid.']);
  });

  it('are put in for 7 days, then for any other pressed, and say so where they cannot come', async () => {
    const { numbers, device, on } = counted();
    on(9); device()('came'); await settle();
    on(0); const one = device(); for (const step of STEPS) one(step, { from: 'google' }); numbers.paid(300, 'gbp', true, { from: 'google' }); numbers.came({ step: 'link', link: 'reddit_post' }); numbers.failed('voice'); numbers.came({ step: 'waited', on: 'computer', secs: 9 }); numbers.came({ step: 'broke', on: 'phone', what: 'front__notes_1229' }); numbers.came({ step: 'reel', did: ['played', 'quarter'], topic: 'tech help', length: 'short', voice: 'peter' }); await settle();
    const shown = await numbers.show(), html = `<html><body>${rangeHtml()}${numbersHtml()}</body></html>`;
    await onPage(html, { address: '/owner' }, async ({ $, document }) => {
      const copied = [];
      let lost = false;
      globalThis.location.origin = 'https://reels.example';
      await startNumbers({ ask: async () => Response.json(shown), copy: async (text) => Boolean(copied.push(text)), make: async (link) => { if (lost) throw new TypeError('no internet'); await numbers.made(link); return Response.json(await numbers.show()); } });
      assert.deepEqual([$('numbers').hidden, $('n-came').textContent, $('n-taken').textContent, $('n-left').textContent, $('small-taken').textContent], [false, '1', '£3.00', '£3.00', '1 payment']);
      assert.match($('most-from').textContent, /Google1/);
      assert.match($('most-failed').textContent, /It could not be read aloud1/);
      assert.deepEqual(['owner-ways', 'owner-links'].map((id) => $(id).querySelector('tbody').textContent), ['Google101', 'Reddit post100']);
      assert.deepEqual([$('sent-says').textContent, $('owner-sent').children.length], ['0 reels sent, 0 new people.', 6].with(0, sentSays(shown.ranges[7].sent)));
      assert.deepEqual(['topic', 'length', 'voice'].map((by) => $(`owner-by-${by}`).querySelector('tbody').textContent), ['Tech help1000', 'Under 45 seconds1000', 'Peter1000']);
      assert.deepEqual([...$('owner-watched').children].map((row) => row.querySelector('b').textContent), ['1', '1', '0', '0', '0']);
      // a link made: there to copy at once, with its line as soon as the service has it, and there though it never answers
      const made = async (name) => { $('link-name').value = name; await $('link-make').tell('submit'); await settle(); return [$('link-made').hidden, $('link-is').textContent, $('link-says').textContent]; };
      assert.deepEqual(await made('  '), [true, '', 'Give it a name first.']);
      assert.deepEqual(await made('Reddit post, 28 December'), [false, 'https://reels.example/?utm_source=reddit&utm_campaign=reddit_post_28_december', 'It works. Its line is above.']);
      assert.match($('owner-links').querySelector('tbody').textContent, /Reddit post 28 december000/);
      await $('link-copy').tell('click');
      assert.deepEqual([copied, $('link-copy').textContent], [['https://reels.example/?utm_source=reddit&utm_campaign=reddit_post_28_december'], 'Copied']);
      assert.deepEqual([(await made('Reddit post'))[2], $('link-copy').textContent], ['You have used this name before. Its line is above: 1 person so far.', 'Copy']);
      lost = true;
      assert.deepEqual(await made('A leaflet'), [false, 'https://reels.example/?utm_campaign=a_leaflet', linkSays(undefined)]);
      assert.deepEqual([$('waits-says').textContent, $('owner-waits').querySelector('tbody').textContent], ['1 person waited, 9 seconds.', 'Computer19 seconds-']);
      assert.deepEqual([$('wrong-says').textContent, $('owner-wrong').querySelector('tbody').textContent], ['', 'The front page: notes.js, line 122910']);
      const month = [...document.querySelectorAll('input[name="range"]')].at(-1);
      for (const each of document.querySelectorAll('input[name="range"]')) each.checked = each === month;
      await month.tell('change');
      assert.equal($('n-came').textContent, '2');
      assert.match($('numbers-small').textContent, /are left out.*counted from 5 February/);
    });
    await onPage(html, { address: '/owner' }, async ({ $ }) => {
      await startNumbers({ ask: async () => { throw new TypeError('no internet'); } });
      assert.deepEqual([$('numbers').hidden, $('numbers-lost').textContent], [true, 'Your numbers did not come. Open this page again.']);
    });
  });
});
