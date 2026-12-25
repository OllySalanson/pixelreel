// Many people behind one internet address: a class, or everybody on a phone network (24 Dec 2026). The sixth stranger from one was told to sign in
// for "more" reels at the first press of their life, though the page had just said there was no need to. Here a class asks a real service, with
// the limits as live has them.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { EMAIL_SAYS, MailBudget, noMoreToday } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings, MADE_COOKIE } from '../service/door.mjs';
import { RateLimit } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { createRobotCheck } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { SIGN_UP_SAYS } from '../site/js/door.js';
import { HOUR_SAYS } from '../site/js/given.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-one-address-')), BASE = 'https://reels.example', SCHOOL = '203.0.113.7', BUTTON = 'abcdefghijklmnopabcdefghijklmnop';
after(() => rmSync(tmp, { recursive: true, force: true }));
const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] };

describe('many people behind one address', () => {
  const db = new MemoryDb(), mails = [];
  let local, server, solved = 0;
  before(async () => {
    // as many may wait to be read as live, where three are read at once (AT_ONCE, reels.mjs)
    const reels = new Reels({ store: new DiskStore(join(tmp, 'store')), record: async () => { throw new Error('not recorded here'); }, video: async () => {}, maxQueue: 60 });
    const settings = doorSettings({
      PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: 'k', PIXELREEL_TURNSTILE_SECRET: 's', PIXELREEL_DOOR_SECRET: 'a door secret of more than thirty-two letters', PIXELREEL_DOOR_DB: 'memory',
      PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '3/month'
    });
    const robot = createRobotCheck({ secret: 's', hostname: 'reels.example', fetch: async (url, { body }) => { const [good, action] = new URLSearchParams(body).get('response').split(':'); return Response.json({ success: good === 'good', hostname: 'reels.example', action }); } });
    const door = new Door({ settings, db, reels, baseUrl: BASE, mail: async (message) => { mails.push(message); return { id: 'm' }; }, budget: new MailBudget({ db }), robot, resolve: async () => [{ exchange: 'mx.example.org', priority: 10 }], log: () => {} });
    server = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 5, perDay: Infinity }) }, writer: async () => tea, trustProxy: true, extensions: [BUTTON], door, log: () => {} });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
    local = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => { await server.written(); server.close(); server.closeAllConnections(); });

  const post = (path, body, headers) => fetch(`${local}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-forwarded-for': SCHOOL, ...headers }, body: JSON.stringify(body) });
  const press = (headers = {}) => post('/try', { about: 'tea' }, { 'x-reel-place': 'GB', 'x-reel-check': `good:make:${++solved}`, ...headers });
  const cookie = (res) => res.headers.getSetCookie().find((line) => line.startsWith(`${MADE_COOKIE}=`))?.split(';')[0];

  it('gives each of a class of thirty their free reel in the same few minutes, and the forty-first is asked, in true words, to sign in to make one', async () => {
    const said = await Promise.all(Array.from({ length: 30 }, () => press()));
    assert.deepEqual(said.map(({ status }) => status), Array(30).fill(200));
    // one each: a second from the same device is asked to sign in for more
    const again = await press({ cookie: cookie(said[0]) });
    assert.deepEqual([again.status, await again.json()], [401, { error: SIGN_UP_SAYS.more, signup: true }]);
    assert.deepEqual((await Promise.all(Array.from({ length: 10 }, () => press()))).map(({ status }) => status), Array(10).fill(200));
    const last = await press();
    assert.deepEqual([last.status, await last.json()], [401, { error: SIGN_UP_SAYS.one, signup: true }]);
    assert.equal((await press({ 'x-forwarded-for': '198.51.100.1' })).status, 200, 'and nobody at another address is');
  });

  it('gives nobody a reel without the robot check, and the browser\'s button, which has none, five an hour from an address as before', async () => {
    assert.equal((await press({ 'x-forwarded-for': '198.51.100.2', 'x-reel-check': 'made up' })).status, 403);
    const said = [];
    for (let i = 0; i < 6; i++) said.push(await press({ 'x-forwarded-for': '198.51.100.3', origin: `chrome-extension://${BUTTON}` }));
    assert.deepEqual(said.map(({ status }) => status), [200, 200, 200, 200, 200, 429]);
    assert.ok((await said[5].json()).error.startsWith(HOUR_SAYS));
  });

  it('makes the reel of a child whose words show who to ring, however many were made from the school in that hour', async () => {
    // held to five an hour, which nobody else there is: "No more reels just now", to the one who most needed an answer (25 Dec 2026)
    const from = { 'x-forwarded-for': '198.51.100.9' };
    assert.deepEqual((await Promise.all(Array.from({ length: 6 }, () => press(from)))).map(({ status }) => status), Array(6).fill(200));
    const asked = await post('/try', { notes: ['my uncle keeps coming into my room at night'] }, { ...from, 'x-reel-place': 'GB', 'x-reel-check': `good:make:${++solved}`, 'x-reel-press': 'a1b2c3d4e5f6'.repeat(4) });
    assert.equal(asked.status, 200, JSON.stringify(await asked.clone().json()));
  });

  it('sends a class of thirty their numbers to sign in with, and never leaves the rest of the day without any', async () => {
    let people = 0;
    /** `many` people at `address` ask, one after another: how many were sent theirs before the first who was not, and what that one was told. */
    const ask = async (address, many) => {
      for (let i = 0; i < many; i++) {
        const res = await post('/account/email', { email: `kim${++people}@example.org`, check: `good:email:${++solved}` }, { 'x-forwarded-for': address });
        if (res.status !== 200) return [i, (await res.json()).error];
      }
      return [many, null];
    };
    const full = noMoreToday(EMAIL_SAYS.fromHere, '');
    assert.deepEqual(await ask('198.51.100.10', 30), [30, null]);
    assert.deepEqual(await ask('198.51.100.10', 30), [10, full], 'forty in all from one address');
    // sixty of the day's hundred gone: each other address still has twenty, and no more
    assert.deepEqual(await ask('198.51.100.11', 40), [20, full]);
    assert.deepEqual(await ask('198.51.100.12', 40), [20, full]);
    assert.equal(mails.length, 80);
  });
});
