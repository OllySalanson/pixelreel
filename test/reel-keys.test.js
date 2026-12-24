// The keys to the reels made on a device without an account, kept in the service's own cookie as Safari lets go of all that scripts
// keep once somebody has not come for a week: service/keys.mjs, and the page's half of it, site/js/keys.js.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cookiesOf } from '../service/accounts.mjs';
import { keepKeys as cookieFor, KEYS_COOKIE, keysOf } from '../service/keys.mjs';
import { bringBack, keepKeys, keysHere, KEYS_AGAIN_MS, KEYS_TOLD, MOST_KEYS } from '../site/js/keys.js';
import { awayMine, forgetMine, keepAway, madeHere, MINE_WITH, openedMine, putAway, readAway, readMine, rememberMine, updateMine, WRITING_TITLE } from '../site/js/mine.js';
import { watching } from './watched.js';

const DAY = 86_400_000, NOW = Date.parse('2026-12-24T12:00:00Z');
const idOf = (n) => String(n).padStart(22, 'r'), keyOf = (n) => String(n).padStart(32, 'k');
function store(kept = new Map()) {
  return { getItem: (name) => kept.get(name) ?? null, setItem: (name, value) => { kept.set(name, String(value)); }, removeItem: (name) => { kept.delete(name); }, clear: () => kept.clear() };
}

/** A browser: what its scripts keep (`device`), and the service's cookie, which only the service sets. `asked` is each thing the page told it. */
function browser() {
  const device = store(), asked = [];
  let jar = '';
  const req = () => ({ headers: { cookie: jar } });
  const ask = async (path, { body }) => {
    assert.equal(path, '/account/keys');
    const said = JSON.parse(body), { reels, cookie } = cookieFor(req(), said);
    asked.push(said);
    jar = /Max-Age=0\b/.test(cookie) ? '' : cookie.split(';')[0];
    return Response.json({ made: reels });
  };
  return { device, asked, cookie: () => jar, told: () => keysOf(req()), page: async (now = NOW) => { bringBack(device, keysOf(req())); await keepKeys(device, { ask, now }); }, ask };
}

describe('the keys to the reels made here', () => {
  it('come back to a browser that has let go of its list, each to be deleted again, and one on no list to none', async () => {
    const { device, page, told, asked } = browser();
    await page();
    assert.equal(asked.length, 0, 'somebody who has made nothing is asked nothing of');
    rememberMine(device, { id: idOf(1), title: 'My hospital letter', key: keyOf(1) }, NOW);
    rememberMine(device, { id: idOf(2), title: 'Why is the sky blue?', key: keyOf(2) }, NOW + 60_000);
    openedMine(device, { id: idOf(3), title: 'Sent by a friend' }, NOW + 90_000);
    awayMine(device, { id: idOf(4), title: 'x', key: keyOf(4) }, NOW + 120_000);
    await page();
    assert.deepEqual(told(), [{ id: idOf(4), key: keyOf(4), made: NOW + 120_000, away: true }, { id: idOf(2), key: keyOf(2), made: NOW + 60_000 }, { id: idOf(1), key: keyOf(1), made: NOW }]);

    device.clear();   // a week without a visit, in Safari
    openedMine(device, { id: idOf(1), title: 'My hospital letter' }, NOW + 8 * DAY);   // by its link, before the list is back
    await page(NOW + 8 * DAY);
    assert.deepEqual(readMine(device).map(({ id, key, title, made }) => [id, key, title, made]), [[idOf(1), keyOf(1), 'My hospital letter', NOW], [idOf(2), keyOf(2), WRITING_TITLE, NOW + 60_000]], 'titles come from the service (freshTitles)');
    assert.deepEqual(readAway(device).map(({ id, key }) => [id, key]), [[idOf(4), keyOf(4)]]);
    assert.equal(madeHere(device, idOf(4)).key, keyOf(4));
    assert.equal(told().length, 3);
  });

  it('are told as the list changes and not otherwise, and one taken off stays off', async () => {
    const { device, page, told, asked, cookie } = browser();
    rememberMine(device, { id: idOf(1), key: keyOf(1) }, NOW);
    rememberMine(device, { id: idOf(2), key: keyOf(2) }, NOW);
    await page();
    updateMine(device, idOf(1), { name: 'Mine' }, NOW);
    await page();
    await page(NOW + KEYS_AGAIN_MS - 1);
    assert.equal(asked.length, 1);
    await page(NOW + KEYS_AGAIN_MS);
    assert.equal(asked.length, 2, 'told again in time, so that it never runs out for somebody who comes');
    forgetMine(device, idOf(1), NOW);
    bringBack(device, told());
    assert.equal(madeHere(device, idOf(1)), null);
    await page();
    assert.deepEqual(told().map(({ id }) => id), [idOf(2)]);
    forgetMine(device, idOf(2), NOW);
    await page();
    assert.equal(cookie(), '', 'and the cookie goes with the last of them');
  });

  it('bring back one kept by Keep it as kept, and never one that was not', async () => {
    const { device, page, told, asked } = browser();
    for (const n of [1, 2]) awayMine(device, { id: idOf(n), title: 'x', key: keyOf(n) }, NOW);
    await page();
    assert.ok(keepAway(device, { id: idOf(1), title: 'What to do' }, NOW + 60_000));
    await page();
    assert.equal(asked.length, 2, 'told as Keep it is pressed');
    assert.deepEqual(told(), [{ id: idOf(1), key: keyOf(1), made: NOW + 60_000, kept: true }, { id: idOf(2), key: keyOf(2), made: NOW, away: true }]);

    device.clear();   // a week without a visit, in Safari
    await page(NOW + 8 * DAY);
    // and then its page, or the list, hears again what each is about (watch.js, freshTitles)
    for (const n of [1, 2]) assert.equal(putAway(device, idOf(n), NOW + 8 * DAY), n === 2);
    assert.deepEqual([readMine(device).map(({ id }) => id), readAway(device).map(({ id }) => id)], [[idOf(1)], [idOf(2)]]);
    await page(NOW + 8 * DAY);
    assert.deepEqual(told().map(({ id, kept, away }) => [id, kept, away]), [[idOf(1), true, undefined], [idOf(2), undefined, true]]);
  });

  it('tell of one kept before the cookie could say so, and take one said to be both for one on no list', async () => {
    const { device, page, told, ask } = browser();
    awayMine(device, { id: idOf(1), title: 'x', key: keyOf(1) }, NOW);
    keepAway(device, { id: idOf(1), title: 'What to do' }, NOW);
    device.setItem(KEYS_TOLD, JSON.stringify({ reels: idOf(1), at: NOW }));
    await page();
    assert.equal(told()[0].kept, true);
    await ask('/account/keys', { body: JSON.stringify({ reels: [{ id: idOf(1), key: keyOf(1), made: NOW, away: true, kept: true }] }) });
    assert.deepEqual(told(), [{ id: idOf(1), key: keyOf(1), made: NOW, away: true }]);
  });

  it('lose none to a reel made before a browser that forgot was told what it had', async () => {
    const { device, page, told, ask } = browser();
    rememberMine(device, { id: idOf(1), key: keyOf(1) }, NOW);
    await page();
    device.clear();
    rememberMine(device, { id: idOf(2), key: keyOf(2) }, NOW + 9 * DAY);
    await keepKeys(device, { ask, now: NOW + 9 * DAY });
    assert.deepEqual([told(), readMine(device)].map((all) => all.map(({ id }) => id)), [[idOf(2), idOf(1)], [idOf(2), idOf(1)]]);
  });

  it('are not those an account has, which are kept with it', async () => {
    const { device, page, told } = browser();
    rememberMine(device, { id: idOf(1), key: keyOf(1) }, NOW);
    await page();
    rememberMine(device, { id: idOf(2), key: keyOf(2) }, NOW);
    device.setItem(MINE_WITH, JSON.stringify({ of: 'a', ids: [idOf(1)], gone: [], at: NOW }));
    assert.deepEqual(keysHere(device).map(({ id }) => id), [idOf(2)]);
    await page();
    assert.deepEqual(told().map(({ id }) => id), [idOf(2)]);
  });

  it('are told on the next page where the service was not reached, and by nobody whose browser keeps nothing', async () => {
    const { device, page, told } = browser();
    rememberMine(device, { id: idOf(1), key: keyOf(1) }, NOW);
    for (const ask of [async () => { throw new TypeError('no internet'); }, async () => new Response('', { status: 503 })]) await keepKeys(device, { ask, now: NOW });
    assert.equal(device.getItem(KEYS_TOLD), null);
    await page();
    assert.equal(told().length, 1);
    await keepKeys(null);
    assert.equal(bringBack(null, told()), false);
  });

  it('go in one cookie, the newest of a great many, which no script can read and no page is sent with', () => {
    const many = Array.from({ length: 200 }, (_, n) => ({ id: idOf(n), key: 'k'.repeat(29) + String(n).padStart(3, '0'), made: NOW + n * 1000, away: true }));
    const { reels, cookie } = cookieFor({ headers: {} }, { reels: many });
    assert.deepEqual([reels.length, reels[0].id], [MOST_KEYS, idOf(199)]);
    assert.ok(cookie.length <= 4096, `${cookie.length} letters`);
    for (const said of ['Path=/account;', 'HttpOnly', 'SameSite=Lax', 'Secure', 'Max-Age=34560000']) assert.ok(cookie.includes(said), said);
    assert.deepEqual(keysOf({ headers: { cookie: cookie.split(';')[0] } }), reels);
  });

  it('are nothing that is not one, whatever the cookie or the page says', () => {
    const bad = [null, 7, {}, { id: 'x', key: keyOf(1) }, { id: idOf(1), key: 'short' }, { id: idOf(1), key: `${keyOf(1)}; Path=/` }, { id: `${idOf(1)}.`, key: keyOf(1) }];
    for (const reels of [bad, null, 'x', undefined]) assert.deepEqual(cookieFor({ headers: {} }, { reels }).reels, []);
    for (const cookie of ['', `${KEYS_COOKIE}=`, `${KEYS_COOKIE}=~~..~x.y.z`, `${KEYS_COOKIE}=%E0%A4%A`]) assert.deepEqual(keysOf({ headers: { cookie } }), [], cookie);
    assert.deepEqual(keysOf({ headers: { cookie: `${KEYS_COOKIE}=${idOf(1)}.${keyOf(1)}.nonsense!` } }), [{ id: idOf(1), key: keyOf(1), made: 0 }]);
    assert.equal(cookiesOf({ headers: {} })[KEYS_COOKIE], undefined);
  });
});

describe('a reel\'s own page, the first opened by a browser that has forgotten who made it', () => {
  const id = idOf(7), reel = { id, key: keyOf(7), made: NOW, away: true };
  const scenes = [{ title: 'Read', caption: 'Read the black numbers.', say: 'Read the black numbers.', picture: { type: 'big', text: 'READ' } }];   // ordinary words: only what was typed for it was not
  /** The page of a reel that showed who to ring, in a browser that keeps nothing of it, so the service, asked with no key, says nothing of that: { device, heard, loads }, `heard(kind)` an event on the window. */
  async function opened(work, navigation = 'navigate') {
    const device = store(), on = new Map(), loads = [];
    const heard = (kind) => { for (const each of on.get(kind) ?? []) each(new Event(kind)); };
    const browser = {
      localStorage: device, addEventListener: (kind, each) => on.set(kind, [...(on.get(kind) ?? []), each]), dispatchEvent: (event) => heard(event.type),
      performance: { now: () => Date.now(), getEntriesByType: () => [{ type: navigation }] },
      location: { pathname: `/r/${id}`, hash: '', search: '', href: `https://reels.example/r/${id}`, origin: 'https://reels.example', assign() {}, reload: () => loads.push('again') }
    };
    await watching({ id, state: 'ready', browser, answer: () => ({ state: 'ready', title: 'Your meter', reel: { format: 'pixelreel/1', title: 'Your meter', scenes }, clips: [] }) }, async ({ pass }) => {
      await pass(1000);
      await work({ device, heard, loads, pass, keep: () => !globalThis.document.getElementById('watch-away').hidden });
    });
  }

  it('opens once more as its maker\'s, as soon as it is told', () => opened(async ({ device, loads, keep }) => {
    assert.deepEqual([keep(), loads], [false, []], 'till then it is anybody\'s');
    assert.equal(bringBack(device, [reel]), true);
    assert.deepEqual(loads, ['again']);
    assert.deepEqual([readMine(device), readAway(device).map((one) => one.id)], [[], [id]], 'and is on no list, though it was opened before that');
  }));

  it('never goes from under somebody who has touched it: Keep it comes instead', () => opened(async ({ device, heard, loads, pass, keep }) => {
    await pass(500);
    heard('pointerdown');
    bringBack(device, [reel]);
    assert.deepEqual([keep(), loads], [true, []]);
  }));

  // the two were made apart: whoever learnt it late was shown Delete it, and a press of it did nothing
  it('has Delete it do as it says, and Keep it, for whoever learns it late', async () => {
    for (const [key, said] of [[1, 'Delete it for good?'], [0, 'It is in Your reels now.']]) {
      await opened(async ({ device, heard, pass }) => {
        const says = () => globalThis.document.getElementById('watch-away-says').textContent, keys = globalThis.document.getElementById('watch-away').querySelectorAll('button');
        await pass(500);
        heard('pointerdown');
        bringBack(device, [reel]);
        keys[key].press();
        await pass(10);
        assert.equal(says(), said);
        assert.deepEqual([readMine(device).map((one) => one.id), readAway(device).map((one) => one.id)], key ? [[], [id]] : [[id], []], 'once, and nothing is deleted till they say yes');
      });
    }
  });

  it('opens again no more than once', () => opened(async ({ device, loads, keep }) => {
    bringBack(device, [reel]);
    assert.deepEqual([keep(), loads], [true, []]);
  }, 'reload'));

  it('stays as it is for whoever was sent it, whatever else comes back', () => opened(async ({ device, loads, keep }) => {
    bringBack(device, [{ ...reel, id: idOf(8) }]);
    assert.deepEqual([keep(), loads], [false, []]);
  }));
});
