// npm run numbers hands over the site's own numbers, day by day, and only ever looks. Everybody here is made up.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { handed, inWords, main, NAMES, onlyReads } from '../scripts/numbers.mjs';
import { Accounts, emailOf } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Numbers, PAGES_DAY } from '../service/numbers.mjs';

const NOON = Date.parse('2027-02-14T12:00:00Z'), DAY = 24 * 3600_000, settle = () => new Promise((done) => setTimeout(done, 20));

/** A live service two days after people were first counted: a link that brought one who joined and paid, and a reel a day for four days. */
async function live() {
  const clock = { now: NOON - 2 * DAY }, db = new MemoryDb(), book = new Map(), numbers = new Numbers({ db, store: null, now: () => clock.now }), accounts = new Accounts({ db, now: () => clock.now });
  for (let ago = 3; ago >= 0; ago--) book.set(`daybook/${new Date(NOON - ago * DAY).toISOString().slice(0, 10)}/r${ago}.json`, JSON.stringify({ id: `r${ago}`, at: new Date(NOON - ago * DAY).toISOString(), way: 'website', notes: 'words of somebody' }));
  for (const gap of [30, 30, 1]) numbers.came({ step: 'came', gap, from: 'reddit' });
  numbers.came({ step: 'link', link: 'reddit_post_28_december' });
  const jo = await accounts.signIn(emailOf('jo@shop.example'), 'email');
  await accounts.cameBy(jo.id, { from: 'reddit', link: 'reddit_post_28_december' });
  numbers.paid(300, 'gbp', true, await accounts.find(jo.id));
  await settle();
  clock.now = NOON;
  numbers.came({ step: 'came', gap: 2 });
  await settle();
  const store = { list: async (at) => [...book.keys()].filter((key) => key.startsWith(at)), get: async (key) => book.get(key) };
  return { db, store, side: async () => ({ baseUrl: 'https://reels.example', db, store, ours: null }) };
}

describe('npm run numbers', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pixelreel-numbers-test-'));
  after(() => rmSync(folder, { recursive: true, force: true }));

  it('says each day by itself, what is not over and what was not counted yet, and what each link brought', async () => {
    const { side } = await live(), to = join(folder, 'numbers.json'), said = [];
    assert.equal(await main(['--days', '4', '--to', to], { side, now: NOON, out: (line) => said.push(line) }), 0);
    const all = JSON.parse(readFileSync(to, 'utf8')), none = { came: 0, pressed: 0, reels: 1, watched: 0, sent: 0, joined: 0, prices: 0, paid: 0 };
    assert.deepEqual([all.address, all.read_at, all.currency, all.names], ['https://reels.example/owner', '2027-02-14T12:00:00.000Z', 'GBP', NAMES]);
    assert.deepEqual(all.days, [
      { day: '2027-02-11', over: true, counts: { reels: 1, joined: 0 }, money: 0 },
      { day: '2027-02-12', over: true, counts: { ...none, came: 3, joined: 1, paid: 1 }, money: 300 },
      { day: '2027-02-13', over: true, counts: none, money: 0 },
      { day: '2027-02-14', over: false, counts: { ...none, came: 1 }, money: 0 }
    ]);
    assert.deepEqual(all.links, [{ day: '2027-02-12', link: 'reddit_post_28_december', counts: { came: 1, joined: 1, paid: 1 } }]);
    assert.deepEqual(said, [`4 days, to ${to}`]);
    assert.match(inWords(all), /^2027-02-14 \* +1 +- +- +- +0 +1 [^]*^2027-02-11 +- +- +- +- +- +1 +- +- +0 +- +-$[^]*28_december: 1 came, 1 joined, 1 paid$/m);
    assert.doesNotMatch(JSON.stringify(all), /jo@|shop\.example|words of somebody/, 'nobody, and nothing anybody wrote');
  });

  it('says how many pressed a question as the front page\'s film ended, from the day somebody first did', async () => {
    const { db, side } = await live(), clock = { now: NOON - DAY }, numbers = new Numbers({ db, store: null, now: () => clock.now }), said = [];
    for (const gap of [30, 30, 2]) assert.equal(numbers.came({ step: 'next', gap }), true);
    await settle();
    clock.now = NOON;
    numbers.came({ step: 'next', gap: 1 });
    for (const gap of [30, 30]) numbers.came({ step: 'idea', gap });
    await settle();
    const to = join(folder, 'next.json');
    assert.equal(await main(['--days', '3', '--to', to], { side, now: NOON, out: () => {} }), 0);
    assert.deepEqual(JSON.parse(readFileSync(to, 'utf8')).days.map(({ counts }) => counts.next), [undefined, 3, 1]);
    assert.deepEqual(JSON.parse(readFileSync(to, 'utf8')).days.map(({ counts }) => counts.idea), [undefined, undefined, 2], 'and the one ready in the box, by itself');
    assert.equal(await main(['--days', '3'], { side, now: NOON, out: (line) => said.push(line) }), 0);
    assert.match(said[0], /^day +came +ours +idea +next +pressed[^]*^2027-02-14 \* +1 +- +2 +1 +0 [^]*^2027-02-13 +0 +- +- +3 +0 [^]*^2027-02-12 +3 +- +- +- +0 /m);
  });

  it('says which page people came in on, on a phone or a computer, and how many played a reel of the site\'s own', async () => {
    const { db, side } = await live(), numbers = new Numbers({ db, store: null, now: () => NOON }), said = [], to = join(folder, 'pages.json');
    for (const [on, page] of [['phone', 'front'], ['phone', 'front'], ['computer', 'front'], ['phone', 'watch_why_does_popcorn_pop']]) assert.equal(numbers.came({ step: 'came', gap: 30, on, page }), true);
    // anybody can write to it: somebody came, but where is not counted
    for (const [on, page] of [['fridge', 'front'], ['phone', '<b>hello</b>'], ['phone', 'a'.repeat(41)], ['__proto__', 'front'], ['phone', null]]) assert.equal(numbers.came({ step: 'came', gap: 30, on, page }), true);
    numbers.came({ step: 'ours', gap: 30 });
    await settle();
    assert.equal(await main(['--days', '2', '--to', to], { side, now: NOON, out: () => {} }), 0);
    const all = JSON.parse(readFileSync(to, 'utf8'));
    assert.deepEqual(all.pages, [{ day: '2027-02-14', page: 'front', counts: { phone: 2, computer: 1 } }, { day: '2027-02-14', page: 'watch_why_does_popcorn_pop', counts: { phone: 1, computer: 0 } }]);
    assert.deepEqual(all.days.map(({ counts }) => [counts.came, counts.ours]), [[0, undefined], [10, 1]]);
    assert.equal(await main(['--days', '2'], { side, now: NOON, out: (line) => said.push(line) }), 0);
    assert.match(said[0], /^2027-02-14 {2}came in on front: 2 on a phone or tablet, 1 on a computer$/m);
    for (let i = 0; i < PAGES_DAY + 5; i++) numbers.came({ step: 'came', gap: 1, on: 'phone', page: `made_up_${i}` });
    await settle();
    assert.equal(Object.keys((await db.get('pages/2027-02-14')).data).filter((name) => name.startsWith('in_phone')).length, PAGES_DAY);
  });

  it('only looks: a day read for the first time is not even kept to save reading it again', async () => {
    const { db, store, side } = await live(), was = JSON.stringify(await db.having('numbers', 'reels', null)), asked = [];
    const watched = new Proxy(db, { get(of, name) { if (typeof of[name] === 'function') asked.push(name); return typeof of[name] === 'function' ? of[name].bind(of) : of[name]; } });
    assert.equal(await main([], { side: async () => ({ ...(await side()), db: watched, store }), now: NOON, out: () => {} }), 0);
    assert.deepEqual([...new Set(asked)].sort(), ['get', 'having']);
    assert.equal(JSON.stringify(await db.having('numbers', 'reels', null)), was);
    assert.deepEqual(Object.keys(onlyReads(db)).sort(), ['create', 'get', 'having']);
  });

  it('says so rather than hand over too low a number, or guess at what it was asked', async () => {
    const { db, store, side } = await live(), said = [], out = (line) => said.push(line);
    const broken = { list: async (at) => { if (at.endsWith('13')) throw new Error('the bucket did not answer'); return store.list(at); }, get: store.get };
    assert.equal(await main([], { side: async () => ({ ...(await side()), db, store: broken }), now: NOON, out }), 1);
    assert.equal(said.at(-1), 'The numbers were not read: the reels of 1 of the days could not be read, so the numbers would be too low');
    for (const wrong of [['--days', '0'], ['--days', '31'], ['--days'], ['--to'], ['week']]) assert.equal(await main(wrong, { side: () => { throw new Error('asked'); }, out }), 1);
    assert.match(said.at(-1), /^npm run numbers -- \[--days <1 to 30>\]/);
    await assert.rejects(handed({ daily: async () => ({ unread: 2, days: [] }) }, { baseUrl: '' }), /2 of the days/);
  });
});
