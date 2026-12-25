// Resend tells of what became of each email, signed, and only how many is kept. Every address and secret here is made up.
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createMailed, MAILED_PATH } from '../service/mailed.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';

const KEY = randomBytes(24), NOW = Date.parse('2027-02-14T12:00:00Z');

describe('what became of an email', () => {
  const told = [];
  let server, local;
  before(() => new Promise((ok) => {
    const mailed = createMailed({ hook: `whsec_${KEY.toString('base64')}`, tell: (...what) => told.push(what), now: () => NOW });
    server = createService({ reels: new Reels({ store: new DiskStore(mkdtempSync(join(tmpdir(), 'pixelreel-mailed-'))) }), baseUrl: 'https://reels.example', mailed, log: () => {} });
    server.listen(0, '127.0.0.1', () => { local = `http://127.0.0.1:${server.address().port}`; ok(); });
  }));
  after(() => { server.close(); server.closeAllConnections(); });

  let ids = 0;
  /** Resend tells of `type`, of an email with `tags`, signed with `key` at `at`: the status it is answered with. */
  async function hears(type, { tags = { kind: 'signin' }, id = `msg_${++ids}`, key = KEY, at = NOW, body = JSON.stringify({ type, data: { email_id: 'e1', to: ['jo@shop.example'], subject: '123456 is your number', tags } }) } = {}) {
    const time = String(Math.floor(at / 1000)), signature = `v1,${createHmac('sha256', key).update(`${id}.${time}.${body}`).digest('base64')}`;
    return (await fetch(`${local}${MAILED_PATH}`, { method: 'POST', headers: { 'content-type': 'application/json', 'svix-id': id, 'svix-timestamp': time, 'svix-signature': signature }, body })).status;
  }

  it('is counted by its kind, once however often it is told of', async () => {
    for (const type of ['email.delivered', 'email.bounced', 'email.suppressed', 'email.complained']) assert.equal(await hears(type, { tags: { kind: 'welcome' } }), 200);
    for (let i = 0; i < 2; i++) assert.equal(await hears('email.delivered', { id: 'msg_again' }), 200);
    assert.deepEqual(told.splice(0), [['welcome', 'here'], ['welcome', 'back'], ['welcome', 'back'], ['welcome', 'spam'], ['signin', 'here']].map(([kind, became], n) => [kind, became, 'jo@shop.example', n === 2 || n === 3]));
  });

  it('says that every other is held back from then on only where Resend holds them back: a full inbox is not such a one', async () => {
    const data = { to: 'jo@shop.example', tags: { kind: 'signin' } };
    for (const bounce of [{ type: 'Permanent', subType: 'General' }, { type: 'Transient', subType: 'MailboxFull' }, { type: 'Undetermined' }, undefined]) await hears('', { body: JSON.stringify({ type: 'email.bounced', data: { ...data, bounce } }) });
    assert.deepEqual(told.splice(0).map(([, became, , held]) => [became, held]), [['back', true], ['back', false], ['back', false], ['back', false]]);
  });

  it('is nothing where it is of another kind, or of an email of another part of the site', async () => {
    assert.equal(await hears('email.opened'), 200);
    for (const tags of [undefined, null, {}, { kind: 'toString' }, { kind: 'notes' }]) assert.equal(await hears('email.delivered', { tags: tags ?? null }), 200);
    assert.equal(await hears('', { body: 'null' }), 200);
    assert.equal(await hears('', { body: 'not JSON' }), 200);
    assert.deepEqual(told, []);
  });

  it('is only ever what Resend signed, lately', async () => {
    assert.equal(await hears('email.delivered', { key: randomBytes(24) }), 400);
    assert.equal(await hears('email.delivered', { at: NOW - 10 * 60_000 }), 400);
    assert.deepEqual(told, []);
    assert.throws(() => createMailed({ hook: 'whsec_x', tell: () => {} }), /^Error: PIXELREEL_MAILED_HOOK is not a signing secret/);
  });
});
