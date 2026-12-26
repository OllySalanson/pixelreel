// The owner's page and what it tells them (service/owner.mjs, service/owner-page.mjs, site/js/owner.js): who may open it, what is
// told, when, how it gathers itself, and that an alert never says anything of anybody. Every person and price is made up.
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createHmac, randomBytes } from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { emailOf, MailBudget } from '../service/accounts.mjs';
import { CHECK_TITLE, entryOf, isOurs, madeOf } from '../service/daybook.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings } from '../service/door.mjs';
import { createLetters, Post } from '../service/letters.mjs';
import { KINDS, lastMonday, Owner, quietUntil } from '../service/owner.mjs';
import { createService } from '../service/server.mjs';
import { pagesAt, sitemapXml, sitePage } from '../service/site.mjs';
import { TryError } from '../service/try.mjs';
import { PAUSED_SAYS } from '../site/js/given.js';
import { HERE_SAYS, OUT_SAYS, SLOW_SAYS, startOwner, TRIED_SAYS } from '../site/js/owner.js';
import { onPage, settle } from './small-page.js';

const BASE = 'https://reels.example', OWNER = 'the.owner@example.org', HOUR = 3600_000;
const at = (time, day = '2026-12-24') => Date.parse(`${day}T${time}:00Z`);   // winter, so London's clock too

/** A phone that said yes: `given` as its browser says it, and open(body), what was sent to it. */
function phone(name = 'one') {
  const pair = createECDH('prime256v1'), auth = randomBytes(16), hmac = (key, ...parts) => parts.reduce((h, part) => h.update(part), createHmac('sha256', key)).digest();
  pair.generateKeys();
  const open = (body) => {
    const theirs = body.subarray(21, 86), rest = body.subarray(86), last = Buffer.from([1]);
    const made = hmac(body.subarray(0, 16), hmac(hmac(auth, pair.computeSecret(theirs)), 'WebPush: info\0', pair.getPublicKey(), theirs, last));
    const opener = createDecipheriv('aes-128-gcm', hmac(made, 'Content-Encoding: aes128gcm\0', last).subarray(0, 16), hmac(made, 'Content-Encoding: nonce\0', last).subarray(0, 12));
    opener.setAuthTag(rest.subarray(-16));
    return JSON.parse(Buffer.concat([opener.update(rest.subarray(0, -16)), opener.final()]).subarray(0, -1));
  };
  return { open, given: { endpoint: `https://fcm.googleapis.com/send/${name}`, keys: { p256dh: pair.getPublicKey('base64url'), auth: auth.toString('base64url') } } };
}

/** The owner at `now`, with a phone that said yes (unless `joined` is false), and what came to it and by email: [title, body] each. */
async function owned({ now = at('12:00'), joined = true, db = new MemoryDb(), store = null } = {}) {
  const one = phone(), alerts = [], emails = [], world = { now, answers: 201, gone: 0 };
  const fetch = async (url, { body }) => { if (world.gone-- > 0) return new Response(null, { status: 410 }); if (world.answers < 300) { const { title, body: says } = one.open(body); alerts.push([title, says]); } return new Response(null, { status: world.answers }); };
  const owner = new Owner({ email: OWNER, db, store, baseUrl: BASE, fetch, now: () => world.now, wait: async (ms) => { world.now += ms; } });
  owner.post = new Post({ letters: createLetters({ baseUrl: BASE }), mail: async (message) => { emails.push(message); }, budget: { take: async () => true }, secret: 's'.repeat(40), owner });
  const door = { who: async () => ({ id: owner.id }), own: () => true, body: async (req) => req.given };
  const press = async (path, given) => { let answer; await owner.handle({ method: given ? 'POST' : 'GET', given }, {}, path, { door, page: () => { answer = 'page'; }, json: (res, status, value) => { answer = { status, ...value }; } }); return answer; };
  if (joined) await press('/owner/device', { device: one.given });
  const later = async (ms) => { world.now += ms; await owner.look(); };
  return { owner, one, alerts, emails, world, press, later, db };
}
const reel = (topic = 'cooking', more = {}) => entryOf({ title: 'Something somebody typed', scenes: [] }, { how: 'website', topic, made: { way: 'website', place: 'GB', ...more } });

describe('what the owner is told', () => {
  it('is what happened and the number it makes, each time, and never who, nor a word of what they wrote', async () => {
    const { owner, alerts, emails, db } = await owned();
    for (const [id, data] of Object.entries({ a: {}, b: {}, moved: { to: 'a' }, gone: { closed: 'x' }, [owner.id]: {} })) await db.create(`accounts/${id}`, { joined: '2026-12-24', ...data });
    await db.create('accounts/c', { joined: '2026-12-24', email: 'jo@example.com', pay: { state: 'on' } });
    await owner.post.welcome({ id: 'c', new: true, email: 'jo@example.com' });
    await owner.reel(reel());
    await owner.reel(reel('health'));
    await owner.reel(reel('other'));
    owner.post.money({ id: 'c', email: 'jo@example.com' }, 'paid', { plan: 'Small', taken: '£1', price: '£1', count: 10, next: null });
    await settle();
    await owner.paid({ id: 'c' }, 'failed', {});
    await owner.paid({ id: 'c' }, 'stopped', {});
    for (const id of ['c', owner.id]) owner.post.kept({ id, email: 'jo@example.com' }, { price: '£1', count: 10, next: Date.parse('2027-01-24T12:00:00Z') });
    owner.closed('c', { state: 'on' }); owner.closed('c', { state: 'ends' }); owner.closed('c', null); owner.closed(owner.id, { state: 'on' });
    await settle();
    const { data: { plan_failed: failed, plan_stopped: stopped, plan_kept: kept } } = await db.get(`numbers/${new Date(owner.numbers.now()).toISOString().slice(0, 10)}`);
    assert.deepEqual([failed, stopped, kept], [1, 2, 1], 'one who stopped, and one who closed their account while they paid');
    await owner.trouble('Pixel Reel: three quarters of the day\'s money is spent', '£3 of the day\'s £4 safety stop is spent.');
    assert.deepEqual(alerts, [
      ['A new account', 'That makes 3.'], ['A reel about cooking', '1 today.'], ['A reel about health', '2 today.'], ['A reel', '3 today.'], ['A payment: £1', '1 person pays now.'],
      ['A card was refused', '1 person pays now.'], ['Somebody stopped paying', '1 person pays now.'], ['Somebody who pays deleted their account', 'Nobody pays now.'],
      ['Three quarters of the day\'s money is spent', '£3 of the day\'s £4 safety stop is spent.']
    ]);
    // by email only what needs them, to begin with, but for the welcome and thanks that go to whoever they are for
    assert.deepEqual(emails.filter(({ to }) => to === OWNER).map(({ subject }) => subject), ['Three quarters of the day\'s money is spent']);
    assert.doesNotMatch(JSON.stringify(alerts), /jo@|Something|typed/);
  });

  it('is told as the day\'s emails run out, and by email too, though most emails have stopped', async () => {
    const { owner, alerts, emails, db } = await owned();
    const near = new MailBudget({ db, now: () => owner.numbers.now(), near: (many) => owner.mails(many) });
    owner.post.budget = near;
    for (let i = 0; i < 90; i++) await near.take('sign-in');
    await settle(); await settle();
    assert.deepEqual(alerts, [
      ['60 of today\'s 100 emails have gone', 'Once they all have, new people can only join with Google, until tomorrow.'],
      ['90 of today\'s 100 emails have gone', 'Soon new people can only join with Google, until tomorrow. If this comes often, it is time for the bigger email plan.']
    ]);
    assert.equal(emails.filter(({ to }) => to === OWNER).length, 2);
  });

  it('leaves out what is the site\'s own, and the owner\'s', async () => {
    const { owner, alerts } = await owned();
    for (const entry of [reel('cooking', { ours: true }), reel('cooking', { way: 'examples' }), reel('cooking', { way: 'saved' }), entryOf({ title: CHECK_TITLE, scenes: [] }, { made: { way: 'connector' } })]) {
      assert.ok(isOurs(entry));
      await owner.reel(entry);
    }
    await owner.joined({ id: owner.id });
    await owner.paid({ id: owner.id }, 'paid', { taken: '£1' });
    assert.deepEqual(alerts, []);
    assert.equal(isOurs(reel()), false);
    assert.deepEqual(madeOf({ way: 'website', place: 'GB' }), { way: 'website', place: 'GB' }, 'nobody else\'s says a word more');
  });

  it('gathers itself when reels come thick and fast, and goes back to each time when they slow', async () => {
    const { owner, alerts, later } = await owned();
    for (let i = 0; i < 17; i++) await owner.reel(reel(i % 3 ? 'health' : 'cooking'));
    assert.equal(alerts.length, KINDS.reels.few, 'the first few, one by one');
    await later(HOUR);
    assert.deepEqual(alerts.splice(0).at(-1), ['12 reels in the last hour', 'Reels about: health 8, cooking 4.']);
    await owner.reel(reel());
    assert.deepEqual(alerts, [], 'as busy as that, the next hour\'s are gathered too');
    await later(HOUR);
    assert.deepEqual(alerts.splice(0), [['A reel about cooking', '18 today.']], 'one alone is said as itself');
    await owner.reel(reel());
    assert.deepEqual(alerts, [['A reel about cooking', '19 today.']]);
  });

  it('waits in the quiet hours, and is one alert when they are over, though nobody came till later', async () => {
    const { owner, alerts, world, later } = await owned({ now: at('23:30') });
    await owner.reel(reel());
    await owner.reel(reel('health'));
    await owner.joined({ id: 'a' });
    await later(8 * HOUR);
    assert.deepEqual(alerts, [], 'half past seven');
    await later(HOUR + 60_000);
    assert.deepEqual(alerts, [['1 new account and 2 reels', 'In your quiet hours. Reels about: cooking 1, health 1.']]);
    assert.equal(quietUntil({ on: true, from: 22, to: 8 }, at('23:30')), at('08:00', '2026-12-25'));
    assert.equal(quietUntil({ on: true, from: 22, to: 8 }, at('07:10')), at('08:00'));
    assert.equal(quietUntil({ on: true, from: 13, to: 15 }, at('14:00')), at('15:00'));
    for (const quiet of [{ on: false, from: 22, to: 8 }, { on: true, from: 8, to: 8 }]) assert.equal(quietUntil(quiet, at('23:30')), 0);
    assert.equal(quietUntil({ on: true, from: 22, to: 8 }, Date.parse('2026-07-01T21:30:00Z')), Date.parse('2026-07-02T07:00:00Z'), 'by the clock on their wall, in summer too');
    world.now = 0;
  });

  // "2 things to look at. In your quiet hours.", and nothing anywhere said which two (25 Dec 2026)
  it('names each thing that needs them, though it waited', async () => {
    const { owner, alerts, emails, press, later } = await owned({ now: at('22:30') }), told = () => emails.filter(({ to }) => to === OWNER).map(({ subject, text }) => [subject, text]);
    await owner.trouble('Pixel Reel: three quarters of the day\'s money is spent', '£3 of the day\'s £4 safety stop is spent.');
    for (let i = 0; i < 2; i++) await owner.trouble('Pixel Reel: the day\'s safety stop is reached', '£4 is spent.');
    await owner.reel(reel());
    await later(10 * HOUR);
    assert.deepEqual(alerts, [['1 reel and 3 things to look at', 'In your quiet hours. Three quarters of the day\'s money is spent. The day\'s safety stop is reached. Reels about: cooking 1.']]);
    assert.deepEqual(told().map(([subject]) => subject), ['3 things to look at']);
    assert.match(told()[0][1], /The day's safety stop is reached\./);
    await press('/owner/alerts', { kinds: { trouble: { when: 'day', email: true } } });
    await owner.trouble('Emails about money wait', 'All of today\'s emails have gone.');
    await later(12 * HOUR);
    assert.deepEqual(alerts.at(-1), ['Your day: 1 thing to look at', 'Emails about money wait.']);
  });

  it('is told once that no reels can be made, however often it is tried and by however many copies of the service, and again once some were made', async () => {
    const { owner, alerts, later, world, db } = await owned({ now: at('10:00') }), other = new Owner({ email: OWNER, db, baseUrl: BASE, fetch: async () => new Response(null, { status: 201 }), now: () => world.now });
    for (const one of [owner, owner, other]) await one.stopped();
    const none = ['New reels could not be made', 'Claude turned the website away at 10 am. Its credit may have run out.'];
    assert.deepEqual(alerts.splice(0), [none]);
    await later(HOUR);
    await owner.reel({ ...reel(), how: 'a kept copy' });   // one kept ready, which the box offers then
    await owner.stopped();
    assert.deepEqual(alerts.splice(0), [['A reel about cooking', '1 today.']]);
    await owner.reel(reel());
    await later(5 * HOUR);
    await owner.stopped();
    assert.deepEqual(alerts.splice(0), [['A reel about cooking', '2 today.'], [none[0], none[1].replace('10 am', '4 pm')]], 'put right, and out again');
    // where another writer writes what it may, reels go on being made, which is no word that it is put right
    for (let i = 0; i < 2; i++) { await owner.stopped({ some: true }); await owner.reel(reel()); }
    assert.deepEqual(alerts.splice(0).map(([title]) => title), ['Some new reels could not be made', 'A reel about cooking', 'A reel about cooking']);
    await owner.reel({ ...reel(), writer: { model: 'claude-sonnet-5-5' } });
    await owner.stopped({ some: true });
    assert.deepEqual(alerts.splice(0).map(([title]) => title), ['A reel about cooking', 'Some new reels could not be made'], 'but one that Claude wrote is');
    // and one fault in the night is one thing, though the day changes in it
    world.now = at('23:10', '2026-12-26');
    await owner.stopped();
    world.now = at('00:20', '2026-12-27');
    await owner.stopped();
    await later(8 * HOUR);
    assert.deepEqual(alerts, [[none[0], `In your quiet hours. ${none[1].replace('10 am', '11:10 pm')}`]]);
  });

  // somebody who stopped and then bought the bigger plan was one more who left, and one who came back one more who was new (25 Dec 2026)
  it('counts whoever stopped and then bought a bigger plan as having stayed, and whoever comes back to paying as nobody new', async () => {
    const { owner, db } = await owned(), paid = { taken: '£1', amount: 100, currency: 'gbp' };
    await owner.paid({ id: 'a' }, 'paid', { ...paid, first: true });
    await owner.paid({ id: 'a' }, 'stopped', {});
    await owner.paid({ id: 'a' }, 'paid', { ...paid, resumes: true });
    await owner.paid({ id: 'b' }, 'paid', { ...paid, first: true, again: true });
    await owner.paid({ id: 'b' }, 'returned', { stops: true });
    await owner.paid({ id: 'b' }, 'returned', { stops: false });
    await settle();
    const { data } = await db.get(`numbers/${new Date(owner.numbers.now()).toISOString().slice(0, 10)}`);
    assert.deepEqual([data.payments, data.buyers, data.payers_back, data.plan_stopped, data.plan_kept], [3, 1, 1, 2, 1]);
  });

  it('can be once a day, in the evening, with the day book\'s summary by email, or not at all', async () => {
    const days = { '2026-12-24': [{ ...reel(), at: '2026-12-24T15:00:00Z' }, { ...reel('health', { ours: true }), at: '2026-12-24T15:10:00Z' }, { ...reel(), at: '2026-12-24T09:00:00Z' }] };
    const store = { list: async (folder) => (days[folder.split('/')[1]] ?? []).map((one, i) => `${folder}/${i}.json`), get: async (key) => JSON.stringify(days[key.split('/')[1]][Number(key.split('/')[2][0])]) };
    const { owner, alerts, emails, press, later } = await owned({ store });
    await press('/owner/alerts', { kinds: { reels: { when: 'day', email: true }, notes: { when: 'off' }, accounts: { when: 'day' } } });
    await owner.reel(reel());
    await owner.joined({ id: 'a' });
    const kept = owner.watching({ put: async () => {} }, 'me');
    await kept.put('bottles/n1/note.json', JSON.stringify({ at: new Date(at('12:00')).toISOString(), person: 'jo' }));
    await settle();
    assert.deepEqual(alerts, []);
    await later(7 * HOUR);
    assert.deepEqual(alerts, [['Your day: 1 new account and 1 reel', 'Reels about: cooking 1.']]);
    assert.equal(emails.length, 1);
    assert.deepEqual([emails[0].to, emails[0].subject], [OWNER, 'Your day: 1 reel']);
    assert.match(emails[0].text, /1 of 1 had the right drawings\./, 'of the reels since the evening before, and none of ours');
    assert.doesNotMatch(emails[0].text, /typed/);
    await later(24 * HOUR);
    assert.equal(alerts.length, 1, 'a day with nothing in it says nothing');
  });

  it('is their week in six lines on Monday at half past nine, by alert and by email, once whatever happens, or never', async () => {
    const store = { list: async () => [], get: async () => null }, { owner, alerts, emails, world, press, later, db, one } = await owned({ store });
    await owner.look();
    for (const step of ['came', 'came', 'pressed']) owner.numbers.came({ step, gap: 30 });
    await settle();
    const on = async (time, day) => { world.now = at(time, day); await later(0); return [alerts.length, emails.length]; };
    assert.deepEqual([await on('19:01'), await on('09:29', '2026-12-28')], [[0, 0], [0, 0]]);
    assert.deepEqual(await on('09:31', '2026-12-28'), [1, 1]);
    const [[title, body]] = alerts;
    assert.equal(title, 'Your week, 21 to 27\u00a0December');
    assert.deepEqual(body.split('\n'), ['Look at this: nothing stands out this week.', '2 people came, counted from 24\u00a0December.', 'No reels were made, the same as the week before.', 'No new accounts, the same as the week before.', 'No money came in. Reels cost £0.00.', 'Nobody pays now. None started, and none stopped.']);
    assert.deepEqual([emails[0].to, emails[0].subject], [OWNER, title]);
    for (const line of body.split('\n')) assert.ok(emails[0].text.includes(line));
    assert.match(emails[0].text, /All your numbers:\nhttps:\/\/reels\.example\/owner\n/);
    // told to nobody again: not later that week, nor by a copy of the service that wakes then
    assert.deepEqual([await on('09:45', '2026-12-28'), await on('12:00', '2026-12-31')], [[1, 1], [1, 1]]);
    const copy = new Owner({ email: OWNER, db, store, baseUrl: BASE, fetch: async () => { alerts.push('again'); return new Response(null, { status: 201 }); }, now: () => world.now });
    await copy.look();
    assert.equal(alerts.length, 1);
    // in quiet hours it waits for their end, and one who turns it off is told nothing, nor of the weeks gone by once it is on again
    await press('/owner/alerts', { quiet: { to: 10 }, kinds: { week: { when: 'day', email: false } } });
    assert.equal((await press('/owner/now')).kinds.at(-1).when, 'each', 'it has no once a day');
    assert.deepEqual([await on('09:31', '2027-01-04'), await on('10:01', '2027-01-04')], [[1, 1], [2, 1]]);
    assert.equal(alerts[1][0], 'Your week, 28\u00a0December to 3\u00a0January');
    await press('/owner/alerts', { kinds: { week: { when: 'off' } } });
    await on('11:00', '2027-01-11');
    await press('/owner/alerts', { kinds: { week: { when: 'each' } } });
    assert.deepEqual(await on('12:00', '2027-01-11'), [2, 1]);
    assert.deepEqual([(await press('/owner/device', { device: one.given, off: true })).devices, await on('11:00', '2027-01-18')], [[], [2, 1]], 'nor is anybody with no device and no email for it');
  });

  it('knows Monday, half past nine, by the clock on their wall, and through the clocks changing', () => {
    const last = (when) => new Date(lastMonday(Date.parse(when))).toISOString().slice(0, 16);
    assert.deepEqual(['2026-12-28T09:29Z', '2026-12-28T09:30Z', '2027-01-03T23:59Z', '2026-07-06T08:29Z', '2026-07-06T08:30Z'].map(last), ['2026-12-21T09:30', '2026-12-28T09:30', '2026-12-28T09:30', '2026-06-29T08:30', '2026-07-06T08:30']);
    // back an hour on 25 October 2026, and on an hour on 28 March 2027, both a Sunday
    assert.deepEqual(['2026-10-25T12:00Z', '2026-10-26T09:29Z', '2026-10-26T09:30Z', '2027-03-28T12:00Z', '2027-03-29T08:30Z'].map(last), ['2026-10-19T08:30', '2026-10-19T08:30', '2026-10-26T09:30', '2027-03-22T09:30', '2027-03-29T08:30']);
  });

  it('is told of a new note as it is kept, once, and of none of the owner\'s own', async () => {
    const { owner, alerts } = await owned(), files = [], kept = owner.watching({ put: async (file) => { files.push(file); }, get: async () => 'got' }, 'me');
    const note = (id, person) => kept.put(`bottles/${id}/note.json`, JSON.stringify({ id, person, at: new Date(at('12:00')).toISOString(), text: 'a secret' }));
    await note('n1', 'jo');
    await note('n1', 'jo');
    await note('n2', 'me');
    await kept.put('bottles/n3/note.json', JSON.stringify({ at: '2026-12-20T00:00:00Z', person: 'jo' }));   // an old one, changed
    await kept.put('bottles/n4/shot.jpg', 'picture');
    await settle();
    assert.deepEqual(alerts, [['A new note', '1 today.']]);
    assert.equal(files.length, 5);
    assert.equal(await kept.get(), 'got');
  });

  it('is kept for later by nobody who is told nothing, and says so by email when the last phone has gone', async () => {
    const nobody = await owned({ joined: false });
    await nobody.owner.reel(reel());
    await nobody.press('/owner/device', { device: nobody.one.given });
    await nobody.later(HOUR);
    assert.deepEqual(nobody.alerts, []);
    const { owner, world, emails, press } = await owned();
    world.now += HOUR;
    world.answers = 410;
    await owner.reel(reel());
    assert.deepEqual(emails.map(({ to, subject }) => [to, subject]), [[OWNER, 'Your alerts have stopped']]);
    assert.deepEqual((await press('/owner/now')).devices, []);
  });

  // a card refused as a push service stumbled was told of nowhere, and a phone that was told no more said nothing while a laptop still was (25 Dec 2026)
  it('is told by email of what matters where no device took it, and of a device that gets no more, though another does', async () => {
    const { owner, world, emails, press, alerts } = await owned(), told = () => emails.splice(0).map(({ to, subject, text }) => [to, subject, text]);
    world.answers = 500;
    await owner.reel(reel());
    assert.deepEqual(told(), [], 'a reel can wait for the page');
    await owner.paid({ id: 'c' }, 'failed', {});
    const refused = emails[0].once, [[to, subject]] = told();
    assert.deepEqual([to, subject], [OWNER, 'A card was refused']);
    // a second the same day is in the very words of the first, which Resend sends once: each has its own mark
    world.now += 60_000;
    await owner.paid({ id: 'c' }, 'failed', {});
    assert.deepEqual([emails.length, emails[0].once === refused], [1, false]);
    emails.length = 0;
    world.answers = 201;
    await owner.paid({ id: 'c' }, 'stopped', {});
    assert.deepEqual([told(), alerts.at(-1)[0]], [[], 'Somebody stopped paying'], 'and by alert alone where one took it');
    const two = phone('two');
    await press('/owner/device', { device: { ...two.given, endpoint: 'https://web.push.apple.com/two' } });
    world.now += HOUR; world.gone = 1;
    await owner.paid({ id: 'c' }, 'failed', {});
    const [[, title, text]] = told();
    assert.equal(title, 'One of your devices gets no more alerts');
    assert.match(text, /It was (?:Chrome, Brave or Edge|an iPhone, an iPad or a Mac)\. One other still gets them\. If you have not turned them on there again since, open this page on it to do so\./);
    assert.equal((await press('/owner/now')).devices.length, 1);
  });

  // the voice out, or a key refused: every reel failed, and nothing said so till Monday (25 Dec 2026)
  it('is told once as three reels in a row could not be read aloud, though each was written, or not be written, and again once some were made between', async () => {
    const { owner, alerts, emails, later } = await owned(), says = () => alerts.splice(0).map(([title]) => title).filter((title) => !title.startsWith('A reel'));
    const fail = async (why, more = {}) => { if (why === 'voice') await owner.reel(reel()); owner.lost(why, { title: 'Tea', made: { way: 'website' }, plain: true, ...more }); await settle(); };
    const VOICE = '3 reels in a row could not be read aloud', WRITING = '3 reels in a row could not be written';
    await fail('voice'); await fail('voice');
    owner.went('voice');
    // a link that would not open, or a robot, is no fault of the site's, nor a question that was turned down in its writer's own words
    for (const [why, more] of [['voice'], ['given'], ['robot'], ['writing', { plain: undefined }], ['voice'], ['writing'], ['writing', { plain: undefined }]]) await fail(why, more);
    assert.deepEqual(says(), [], 'one was made between, and there are two of neither');
    await fail('voice');
    assert.deepEqual(alerts.splice(0).at(-1), [VOICE, 'Make one yourself, to see whether it goes on.']);
    for (let i = 0; i < 4; i++) await fail('voice');
    assert.deepEqual(says(), [], 'told of already');
    // mended, and out again five hours later
    owner.went('voice'); await later(5 * HOUR); alerts.length = 0;
    for (let i = 0; i < 3; i++) await fail('voice');
    assert.deepEqual(says(), [VOICE]);
    const [first, second] = emails.filter(({ subject }) => subject === VOICE);
    assert.ok(first.once && second.once && first.once !== second.once, 'by email too: the second is in the very words of the first, which Resend sends once a day but for its own mark (26 Dec 2026)');
    for (let i = 0; i < 3; i++) await fail('writing');
    assert.deepEqual(says(), [WRITING]);
    // known already, as Claude turns the site away, or some of it
    for (const some of [false, true]) {
      await owner.reel(reel()); await owner.stopped({ some }); says();
      for (let i = 0; i < 4; i++) await fail('writing');
      assert.deepEqual(says(), []);
      await later(13 * HOUR); alerts.length = 0;
    }
  });

  // "14 today." was said at eight in the morning of a reel made the evening before, and "1 stopped or refused" of a payer who left and of a card to put right alike (25 Dec 2026)
  it('says in the morning what happened in the night, by name where somebody pays, and no count of a day that is over', async () => {
    const night = async (...what) => { const { owner, alerts, later } = await owned({ now: at('21:00') }); for (let i = 0; i < 3; i++) await owner.reel(reel()); alerts.length = 0; await later(2 * HOUR); for (const one of what) await one(owner); await later(10 * HOUR); return alerts; };
    assert.deepEqual(await night((owner) => owner.reel(reel('history'))), [['A reel about history', 'In your quiet hours.']]);
    assert.deepEqual(await night((owner) => owner.reel(reel('history')), (owner) => owner.paid({ id: 'c' }, 'failed', {}), (owner) => owner.paid({ id: 'd' }, 'stopped', {})), [['1 reel and 2 stopped or refused', 'In your quiet hours. A card was refused. Somebody stopped paying. Reels about: history 1.']]);
  });

  // Google's says a device that said yes a moment ago has gone, for up to 3 seconds, then takes what is sent to it: the first Try it failed, and
  // the phone was forgotten for good (measured in Chrome, 24 Dec 2026)
  it('waits for a push service to know a device that has only just said yes', async () => {
    const { alerts, world, emails, press, one } = await owned();
    world.gone = 4;
    assert.equal((await press('/owner/try', { device: one.given })).status, 200);
    assert.deepEqual([alerts, emails], [[['This is an alert', 'It works. This is how they look.']], []]);
    assert.equal((await press('/owner/now')).devices.length, 1);
    world.now += HOUR;
    world.gone = 1;
    const answer = await press('/owner/try', { device: one.given });
    assert.deepEqual([answer.status, answer.devices], [502, []], 'one that has had them for longer has gone, and the page is told so');
    assert.equal((await press('/owner/try', { device: one.given })).status, 502, 'nor is one sent to that is not among them');
    assert.equal(alerts.length, 1);
  });

  it('is told once, though a push service or the database stumbles', async () => {
    const { owner, alerts, world, db } = await owned();
    const { put } = db;
    let missed = 2;
    db.put = async (...given) => (missed-- > 0 ? false : put.apply(db, given));   // another copy of the service came between
    await owner.reel(reel());
    assert.deepEqual(alerts, [['A reel about cooking', '1 today.']]);
    world.answers = 500;
    await owner.reel(reel());
    world.answers = 201;
    await owner.reel(reel());
    assert.deepEqual(alerts.at(-1), ['A reel about cooking', '3 today.']);
  });
});

describe('the owner\'s page', () => {
  const settings = doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_DOOR_SECRET: 'x'.repeat(40), PIXELREEL_TURNSTILE_SITEKEY: 'k', PIXELREEL_TURNSTILE_SECRET: 's', PIXELREEL_DOOR_DB: 'memory' });
  const notes = [], reels = { store: { put: async (file) => { notes.push(file); }, get: async () => null, list: async () => [] }, languages: [], narrators: [], usual: 'peter' };
  const db = new MemoryDb(), owner = new Owner({ email: 'the.owner+site@example.org', db, baseUrl: BASE }), door = new Door({ settings, db, reels, baseUrl: BASE, mail: async () => {}, owner });
  const listening = async (given) => { const server = createService({ reels, baseUrl: BASE, writer: async () => ({}), ...given }); await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); }); return server; };
  const cookies = {};
  let servers = [];
  before(async () => {
    servers = [await listening({ door }), await listening({})];
    for (const who of ['the.owner@example.org', 'jo@example.com']) { const { id } = await door.accounts.signIn(emailOf(who), 'email'); cookies[who] = door.sessions.cookie(id, 0).split(';')[0]; }
  });
  after(() => { for (const server of servers) server.close(); });
  const ask = (path, who = null, { server = servers[0], ...more } = {}) => fetch(`http://127.0.0.1:${server.address().port}${path}`, { redirect: 'manual', ...more, headers: { ...(who ? { cookie: cookies[who] } : {}), ...more.headers } });

  it('is sent to their account alone: to anybody else there is nothing at its address, just as at any other', async () => {
    const mine = await ask('/owner', 'the.owner@example.org');
    assert.equal(mine.status, 200);
    assert.match(mine.headers.get('cache-control'), /no-store/, 'kept on no device');
    const html = await mine.text();
    assert.match(html, /<h1 id="owner-title">Your numbers<\/h1>[^]*Your alerts/);
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.doesNotMatch(html, /\{\{|data-count=|data-came/);
    for (const who of [null, 'jo@example.com']) {
      const nothing = await ask('/nothing-here', who), theirs = await ask('/owner', who), same = async (res) => [res.status, res.headers.get('cache-control'), res.headers.get('etag'), await res.text()];
      assert.deepEqual(await same(theirs), await same(nothing));
      assert.equal(theirs.status, 404);
      for (const path of ['/owner/now', '/owner/numbers', '/owner/alerts', '/owner/device', '/owner/link']) assert.equal((await ask(path, who, { method: /now|numbers/.test(path) ? 'GET' : 'POST', headers: { origin: BASE } })).status, 404);
    }
    assert.equal((await ask('/Owner', 'jo@example.com')).status, 404, 'nor does an address nearly right lead to it');
    assert.ok(!Object.values(pagesAt(door.page)).includes('owner') && !sitemapXml(BASE, door.page).includes('owner'), 'and it is in no list');
  });

  it('shows who came, as the site\'s own pages tell it', async () => {
    assert.match(await (await ask('/')).text(), /<html[^>]* data-came/);
    const came = (origin, given = { step: 'came', gap: 30, from: 'google' }) => ask('/came', null, { method: 'POST', headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}) }, body: JSON.stringify(given) });
    assert.deepEqual([(await came(BASE)).status, (await came(BASE, 'rubbish')).status, (await came('https://elsewhere.example')).status, (await came(null)).status], [204, 204, 403, 403]);
    await settle();
    const { ranges } = await (await ask('/owner/numbers', 'the.owner@example.org')).json();
    assert.deepEqual([ranges[1].came, ranges[1].from], [1, [{ name: 'Google', many: 1 }]]);
    // and as somebody makes an account, their device says what brought them, for the account of whoever is signed in to keep, once
    const { id } = await door.accounts.signIn(emailOf('lee@example.com'), 'email');
    cookies.lee = door.sessions.cookie(id, 0).split(';')[0];
    const joined = (who, given) => ask('/came', who, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE }, body: JSON.stringify({ step: 'joined', ...given }) });
    assert.deepEqual([(await joined(null, { from: 'google' })).status, (await joined('lee', { from: 'whatsapp', sent: true, link: 'a_post', email: 'x' })).status, (await joined('lee', { from: 'google' })).status], [204, 204, 204]);
    const kept = await door.accounts.find(id), then = (await (await ask('/owner/numbers', 'the.owner@example.org')).json()).ranges[1];
    assert.deepEqual([kept.from, kept.sent, kept.link, kept.email], ['whatsapp', true, 'a_post', 'lee@example.com']);
    assert.deepEqual([then.sent.joined, then.links], [1, [{ name: 'a post', came: 0, joined: 1, paid: 0 }]]);
    await door.accounts.close(id);
    assert.deepEqual(Object.keys((await door.accounts.db.get(`accounts/${id}`)).data).sort(), ['closed', 'made', 'outs'], 'and it goes with the account');
  });

  it('keeps a line for a link the owner makes, and for nothing that is not the name of one', async () => {
    const make = (link, origin = BASE) => ask('/owner/link', 'the.owner@example.org', { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify({ link }) });
    const made = await make('a_leaflet');
    assert.equal(made.status, 200);
    assert.deepEqual((await made.json()).ranges[1].links.filter(({ name }) => name === 'a leaflet'), [{ name: 'a leaflet', came: 0, joined: 0, paid: 0 }]);
    assert.deepEqual([(await make('A leaflet!')).status, (await make('a_leaflet', 'https://elsewhere.example')).status], [422, 403]);
  });

  it('counts a reel somebody makes with their account, by whether they pay, and not the owner\'s, nor one of somebody who is not to be counted', async () => {
    const [jo, theirs] = await Promise.all(['jo@example.com', 'the.owner@example.org'].map(async (who) => (await door.accounts.signIn(emailOf(who), 'email')).id));
    const post = door.post;
    door.post = { used() {} };   // what is said by email is its own test's
    try {
      const made = async (account, period, more) => { door.written({ account, taken: period && { most: 9, period } }, more); await settle(); };
      for (const given of [[jo, 'month'], [jo, 'month'], [jo, 'paid'], [theirs, 'month'], [null, 'month'], [jo, null]]) await made(...given);
      const { each, weeks } = await owner.numbers.show();
      assert.deepEqual([each, weeks.map(({ joined, after }) => [joined, after])], [{ free: { people: 1, reels: 2 }, payer: { people: 1, reels: 1 } }, [[1, ['later', 'later']]]]);
      await made(jo, 'month', { counted: false });
      const then = await owner.numbers.show();
      assert.deepEqual([then.each, then.weeks], [each, []], 'nor is one who says no from then on, nor their account');
    } finally { door.post = post; }
  });

  it('counts what kept somebody from a reel, and never the owner\'s own, nor an allowance used up', async () => {
    const wanted = (who = null) => ask('/try', who, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-check': 'token', 'x-reel-place': 'anywhere' }, body: JSON.stringify({ about: 'tea' }) });
    door.robot = async () => ({ ok: false, why: 'failed' });
    assert.equal((await wanted()).status, 403);
    door.robot = async () => ({ ok: true });
    door.money = { hold: async () => ({ refused: 'busy' }), spend() {} };
    try {
      assert.equal((await wanted('jo@example.com')).status, 503);
      assert.equal((await wanted('the.owner@example.org')).status, 503);
    } finally { door.money = null; }
    owner.lost('voice', { title: 'Tea', made: { way: 'website', ours: true } });
    owner.lost('writing', { title: 'Tea', made: { way: 'website' } });
    owner.lost(null);
    await settle();
    assert.deepEqual((await owner.numbers.show()).ranges[1].failed.map(({ name, many }) => [name, many]).sort(), [['The reel could not be written', 1], ['The robot check said no', 1], ['Too many at once', 1]]);
  });

  it('is told by the service itself as Claude turns it away, once', async () => {
    const told = [], { stopped } = owner, writer = Object.assign(async () => ({}), { fits: async () => { throw new TryError(PAUSED_SAYS, { free: true, paused: true }); } }), server = await listening({ door, writer });
    servers.push(server);
    owner.stopped = async (how) => { told.push(how); };
    door.robot = async () => ({ ok: true });
    try {
      const give = () => ask('/try', 'jo@example.com', { server, method: 'POST', headers: { 'content-type': 'application/pdf', origin: BASE, 'x-reel-check': 'token', 'x-reel-place': 'anywhere' }, body: '%PDF-1.7\n1 0 obj\n%%EOF' });
      assert.deepEqual([(await give()).status, (await give()).status, told], [503, 503, [undefined]], 'nobody can have one, said as the pause begins');
    } finally { owner.stopped = stopped; }
  });

  it('is not there without the front door, or with nobody named', async () => {
    assert.equal((await ask('/owner', 'the.owner@example.org', { server: servers[1] })).status, 404);
    assert.equal((await ask('/came', null, { server: servers[1], method: 'POST', headers: { origin: BASE }, body: '{}' })).status, 404);
    assert.doesNotMatch(await (await ask('/', null, { server: servers[1] })).text(), /data-came/);
  });

  it('keeps what they choose, from the site itself only', async () => {
    const who = 'the.owner@example.org', post = (path, body, origin = BASE) => ask(path, who, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const first = await (await ask('/owner/now', who)).json();
    assert.deepEqual(first.kinds.map(({ id, when, email }) => [id, when, email]), [['accounts', 'each', false], ['reels', 'each', false], ['payments', 'each', false], ['stops', 'each', false], ['notes', 'each', false], ['trouble', 'each', true], ['week', 'each', true]]);
    assert.equal((await post('/owner/alerts', { quiet: { on: false } }, 'https://elsewhere.example')).status, 403);
    const then = await (await post('/owner/alerts', { kinds: { reels: { when: 'day', email: true }, notes: { when: 'often' }, constructor: { when: 'off' } }, quiet: { from: 23, to: 99 } })).json();
    assert.deepEqual(then.kinds.slice(1, 2), [{ id: 'reels', name: 'Reels made', when: 'day', email: true }]);
    assert.deepEqual([then.kinds[4].when, then.quiet], ['each', { on: true, from: 23, to: 8 }]);
    assert.equal((await post('/owner/device', { device: { endpoint: 'https://127.0.0.1/', keys: phone().given.keys } })).status, 422);
    const { given } = phone('two');
    assert.deepEqual((await (await post('/owner/device', { device: given })).json()).devices, [given.endpoint]);
    assert.deepEqual((await (await post('/owner/device', { device: given, off: true })).json()).devices, []);
    assert.equal(first.key, (await (await ask('/owner/now', who)).json()).key, 'its key is made once');
    assert.equal((await (await ask('/account', who)).json()).owner, true);
    assert.equal('owner' in (await (await ask('/account', 'jo@example.com')).json()), false);
  });
});

describe('the owner\'s page on a phone', () => {
  const html = sitePage('owner', BASE, { door: { sitekey: 'k', ways: [], signUp: true, free: null }, values: { here: 'on' } });
  const kinds = Object.entries(KINDS).map(([id, { name }]) => ({ id, name, when: 'each', email: id === 'trouble' }));
  /** A service that keeps what it is told, and a browser that may be sent alerts (`allows`). */
  function world({ allows = true, permission = 'default', fails = false } = {}) {
    const now = { key: 'AAAA', email: OWNER, evening: 19, quiet: { on: true, from: 22, to: 8 }, kinds, devices: [] }, mine = { endpoint: 'https://fcm.googleapis.com/send/me', toJSON: () => ({ endpoint: mine.endpoint }), unsubscribe: async () => { had = null; } };
    let had = null;
    const notes = { permission, requestPermission: async () => { notes.permission = allows ? 'granted' : 'denied'; return notes.permission; } };
    const pushManager = { getSubscription: async () => had, subscribe: async (how) => { if (fails === 'never') return new Promise(() => {}); if (fails) throw new DOMException('Registration failed - push service error', 'AbortError'); assert.ok(how.userVisibleOnly && how.applicationServerKey.length === 3); had = mine; return mine; } };
    const answer = async (path, body) => {
      if (path === '/owner/device') now.devices = body.off ? [] : [body.device.endpoint];
      for (const [id, how] of Object.entries(body?.kinds ?? {})) now.kinds = now.kinds.map((one) => (one.id === id ? { ...one, ...how } : one));
      Object.assign(now.quiet, body?.quiet);
      return Response.json(now);
    };
    return { now, answer, browser: { notes, canPush: true, worker: { ready: Promise.resolve({ pushManager }) } } };
  }

  it('joins this device in one press, tries it, and lets it go', async () => {
    const { answer, browser } = world();
    await onPage(html, { address: '/owner', answer }, async ({ $, asked }) => {
      await startOwner(browser);
      assert.equal($('owner-here').textContent, HERE_SAYS.off('computer'));
      assert.deepEqual(['owner-on', 'owner-try', 'owner-off', 'owner-app'].map((id) => $(id).hidden), [false, true, true, true]);
      await $('owner-on').press();
      assert.equal($('owner-here').textContent, HERE_SAYS.on());
      assert.deepEqual(asked.at(-1), ['/owner/device', { device: { endpoint: 'https://fcm.googleapis.com/send/me' } }]);
      await $('owner-try').press();
      assert.equal($('owner-says').textContent, TRIED_SAYS);
      await $('owner-off').press();
      assert.equal($('owner-here').textContent, HERE_SAYS.off('computer'));
    });
  });

  it('says what to do where alerts cannot come', async () => {
    const no = world({ allows: false });
    await onPage(html, { address: '/owner', answer: no.answer }, async ({ $ }) => {
      await startOwner(no.browser);
      await $('owner-on').press();
      assert.equal($('owner-here').textContent, HERE_SAYS.blocked('computer'));
      assert.ok($('owner-on').hidden);
    });
    await onPage(html, { address: '/owner', answer: no.answer }, async ({ $ }) => {
      Object.assign(navigator, { userAgent: 'iPhone' });
      await startOwner({ ...no.browser, canPush: false, notes: undefined });
      assert.equal($('owner-here').textContent, HERE_SAYS.home());
      assert.equal($('owner-app').hidden, false);
    });
    const lost = world({ fails: true });   // as Brave does until its own setting lets alerts in (24 Dec 2026)
    for (const [brave, said] of [[true, HERE_SAYS.brave()], [false, 'That did not work. Try again. (AbortError)']]) {
      await onPage(html, { address: '/owner', answer: lost.answer }, async ({ $ }) => {
        await startOwner({ ...lost.browser, brave });
        await $('owner-on').press();
        assert.deepEqual([$('owner-says').textContent, $('owner-on').hidden, $('owner-on').disabled], [said, false, false]);
      });
    }
    const never = world({ fails: 'never' });   // as Chrome does now and then
    await onPage(html, { address: '/owner', answer: never.answer }, async ({ $ }) => {
      await startOwner({ ...never.browser, wait: 5 });
      await $('owner-on').press();
      assert.deepEqual([$('owner-says').textContent, $('owner-on').hidden, $('owner-on').disabled], [SLOW_SAYS, false, false]);
    });
    await onPage(html, { address: '/owner', answer: async () => new Response('nothing', { status: 404 }) }, async ({ $ }) => {
      await startOwner(no.browser);
      assert.deepEqual([$('owner-lost').textContent, $('owner-all').hidden], [OUT_SAYS, true]);
    });
  });

  it('keeps each choice as it is pressed, and puts it back where it could not', async () => {
    const { answer, browser } = world();
    let fails = false;
    await onPage(html, { address: '/owner', answer: async (...given) => { if (fails) throw new TypeError('no signal'); return answer(...given); } }, async ({ $, asked, document }) => {
      await startOwner(browser);
      const choice = (when) => document.querySelectorAll('input[name="when-reels"]').find(({ value }) => value === when);
      assert.ok(choice('each').checked);
      await choice('day').tell('change');
      assert.deepEqual(asked.at(-1), ['/owner/alerts', { kinds: { reels: { when: 'day' } } }]);
      assert.equal($('owner-kinds-says').textContent, 'Saved.');
      await $('email-reels').press();
      assert.deepEqual(asked.at(-1)[1], { kinds: { reels: { email: true } } });
      await choice('off').tell('change');
      assert.ok($('email-reels').disabled, 'off is off by email too');
      $('quiet-from').value = '21';
      await $('quiet-from').tell('change');
      assert.deepEqual(asked.at(-1)[1], { quiet: { from: 21 } });
      fails = true;
      await $('quiet-on').press();
      assert.ok($('quiet-on').checked, 'as it is kept');
      assert.notEqual($('owner-quiet-says').textContent, 'Saved.');
    });
  });
});
