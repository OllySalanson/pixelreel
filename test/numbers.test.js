// The owner's numbers (service/numbers.mjs, site/js/numbers.js, site/js/came.js): that nobody is counted twice, that a robot is not
// somebody, what is the owner's own is left out, and that what a page tells of a visitor says nothing of who they are. All made up.
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { entryOf, madeOf } from '../service/daybook.mjs';
import { MemoryDb } from '../service/db.mjs';
import { RateLimit } from '../service/limits.mjs';
import { FAILED, FROM, GAP_MOST, Numbers, STEPS, TOLD_DAY } from '../service/numbers.mjs';
import { numbersHtml, rangeHtml } from '../service/owner-page.mjs';
import { quietOf } from '../service/site.mjs';
import { CAME, fromOf, gapOf, startCame } from '../site/js/came.js';
import { countJoined, countPaid, OURS } from '../site/js/count.js';
import { moneySays, shareSays, startNumbers, wayOf } from '../site/js/numbers.js';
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

  it('takes only what it knows, and has a brake for one connection and for everybody', async () => {
    const { numbers, db, world } = counted();
    for (const bad of [null, {}, { step: 'came' }, { step: 'paid', gap: 1 }, { step: 'came', gap: 0 }, { step: 'came', gap: 31 }, { step: 'came', gap: 1.5 }, { step: '__proto__', gap: 1 }]) assert.equal(numbers.came(bad), false);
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
  async function there(work, { kept = {}, nothing = null } = {}) {
    const told = [], heard = new Map(), world = { now: NOON };
    kept['pixelreel-place'] ??= 'GB';   // wherever the tests are run
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      await onPage('<html data-came><body></body></html>', { address: '/', stored: kept }, async ({ document }) => {
        globalThis.location.href = 'https://reels.example/';
        Object.assign(document, { visibilityState: 'visible', removeEventListener() {} });
        globalThis.addEventListener = (type, handler) => { heard.set(type, handler); };
        globalThis.removeEventListener = (type) => { heard.delete(type); };
        if (nothing) localStorage.setItem = nothing;
        startCame({ now: () => world.now, tell: (given) => told.push(given) });
        const look = (visible) => { document.visibilityState = visible ? 'visible' : 'hidden'; document.dispatchEvent(new Event('visibilitychange')); };
        await work({ told, look, stay: (ms) => { world.now += ms; mock.timers.tick(ms); }, press: (type, more = {}) => heard.get(type)?.({ type, isTrusted: true, ...more }) });
      });
    } finally { delete globalThis.removeEventListener; mock.timers.reset(); }
  }

  it('tells of somebody once they do something, and once a day', async () => {
    const kept = {};
    await there(({ told, press }) => {
      assert.deepEqual(told, [{ step: 'opened', gap: GAP_MOST }]);
      press('pointermove', { screenX: 5, screenY: 5 }); press('pointermove', { screenX: 5, screenY: 5 }); press('pointerdown', { isTrusted: false });
      assert.equal(told.length, 1, 'a page opening under a pointer, and a script\'s press, are nobody');
      press('pointermove', { screenX: 6, screenY: 5 }); press('pointerdown');
      assert.deepEqual(told.slice(1), [{ step: 'came', gap: GAP_MOST, from: 'straight' }]);
    }, { kept });
    assert.deepEqual(JSON.parse(kept[CAME]), { opened: '2027-02-14', came: '2027-02-14' }, 'only the days are kept');
    await there(({ told, press }) => { press('keydown'); assert.deepEqual(told, []); }, { kept });
    await there(({ told, press }) => { press('keydown'); assert.deepEqual(told, [{ step: 'opened', gap: 4 }, { step: 'came', gap: 1, from: 'straight' }]); }, { kept: { [CAME]: JSON.stringify({ opened: '2027-02-10', came: '2027-02-13' }) } });
  });

  it('tells of somebody who only reads, after ten seconds with the page in front of them', () => there(({ told, look, stay }) => {
    stay(6000); look(false); stay(60_000); look(true); stay(3900);
    assert.equal(told.length, 1);
    stay(200);
    assert.deepEqual(told.map(({ step }) => step), ['opened', 'came']);
  }));

  it('tells of nobody who said no, where the law wants them asked first, nor on the owner\'s own', async () => {
    const quiet = ({ told, press, stay }) => { press('keydown'); stay(20_000); assert.deepEqual(told, []); };
    for (const kept of [{ 'pixelreel-count': 'off' }, { [OURS]: 'yes' }, { 'pixelreel-place': 'FR' }]) await there(quiet, { kept });
    // a browser that keeps nothing, and says so or not, would be somebody new on every page
    for (const nothing of [() => { throw new Error('nothing is kept here'); }, () => {}]) await there(quiet, { nothing });
  });

  it('says where they came from in one word it knows, never an address', () => {
    const from = (referrer, path = '/') => fromOf({ referrer, href: `https://reels.example${path}` });
    assert.deepEqual([from('https://www.google.co.uk/search?q=my+knee'), from('https://duckduckgo.com/'), from('https://out.reddit.com/x'), from('https://somebodys.example/private'), from('', '/?utm_source=TikTok'), from('', '/r/abc'), from('https://reels.example/how'), from('')],
      ['google', 'search', 'reddit', 'site', 'tiktok', 'reel', 'straight', 'straight']);
    for (const word of ['google', 'search', 'site', 'reel', 'straight']) assert.ok(FROM[word]);
    assert.deepEqual([gapOf(undefined, '2027-02-14'), gapOf('2027-02-13', '2027-02-14'), gapOf('2027-02-14', '2027-02-14'), gapOf('2020-01-01', '2027-02-14'), gapOf('rubbish', '2027-02-14'), gapOf('2027-02-20', '2027-02-14')], [30, 1, 0, 30, 30, 30]);
  });

  it('has Google told that somebody joined or paid, and never who', async () => {
    const told = [], heard = (e) => told.push([e.detail.name, e.detail.params]);
    await onPage('<html><body></body></html>', { address: '/' }, async ({ document, stored }) => {
      document.addEventListener('counted', heard);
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
      assert.match(quietOf(counting, { ...door, counts: true }).website, /a count of its own.*pressed Make it[^]*Nothing\s+says who you are[^]*Europe outside the UK/);
      assert.match(quietOf(counting, { ...door, counts: true }).website, /choose Off under Count my\s+visits/);
      assert.doesNotMatch(quietOf(counting, door).website, /count of its own/);
    }
    assert.match(quietOf('G-ABCD1234', { ...door, till: {} }).website, /an account was made, or a plan paid for, with its name and price\. Never whose/);
  });
});

describe('the numbers on the page', () => {
  it('are in plain words', () => {
    assert.deepEqual([moneySays(0), moneySays(5), moneySays(-1250), moneySays(123456)], ['£0.00', '£0.05', '-£12.50', '£1,235']);
    assert.deepEqual([shareSays(0, 0), shareSays(0, 4), shareSays(4, 4), shareSays(1, 2), shareSays(1, 3), shareSays(9, 10), shareSays(2, 27), shareSays(5, 4)], ['', 'none of them', 'all of them', 'half of them', '1 in 3', '9 in 10', '1 in 14', '']);
    const way = wayOf({ came: 100, pressed: 40, watched: 36, joined: 9, buyers: 0 });
    assert.deepEqual(way.map(({ stop }) => stop), [false, false, false, true, false], 'nine people are too few to go by');
    assert.deepEqual(wayOf({ came: 4, pressed: 0, watched: 0, joined: 0, buyers: 0 }).map(({ stop }) => stop), [false, false, false, false, false]);
  });

  it('are put in for 7 days, then for any other pressed, and say so where they cannot come', async () => {
    const { numbers, device, on } = counted();
    on(9); device()('came'); await settle();
    on(0); const one = device(); for (const step of STEPS) one(step, { from: 'google' }); numbers.paid(300, 'gbp', true); numbers.failed('voice'); await settle();
    const shown = await numbers.show(), html = `<html><body>${rangeHtml()}${numbersHtml()}</body></html>`;
    await onPage(html, { address: '/owner' }, async ({ $, document }) => {
      await startNumbers({ ask: async () => Response.json(shown) });
      assert.deepEqual([$('numbers').hidden, $('n-came').textContent, $('n-taken').textContent, $('n-left').textContent, $('small-taken').textContent], [false, '1', '£3.00', '£3.00', '1 payment']);
      assert.match($('most-from').textContent, /Google1/);
      assert.match($('most-failed').textContent, /It could not be read aloud1/);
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
