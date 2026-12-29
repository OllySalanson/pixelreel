import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CLAUDE_ADDRESSES, Sent, SENT_PER_DAY, SENT_TELLS } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { Tally } from '../service/tally.mjs';
import { refusalSays } from '../site/js/given.js';
import { FAILED_SAYS } from '../site/js/notes.js';

const GIB = 2 ** 30, MB = 1e6, DAY = 86_400_000, noon = Date.UTC(2026, 11, 25, 12);
const FILM = '/site/art/what-is-pixel-reel.mp4';

describe('what is sent to one internet connection in a day', () => {
  // a first visit is 1.2 MB, every file its page names among them, and the longest ready reel's sounds are 1.3 MB (25 Dec 2026)
  const VISIT = 2.5 * MB, PAGE = '/', SOUND = '/watch/honey/audio/1.mp3', NET = '203.0.113.7';

  it('is never too much for thousands of phones that share one address on a mobile network, or for a school', () => {
    const said = [], told = [], sent = new Sent({ now: () => noon, log: (line) => said.push(line), tell: (what) => told.push(what) });
    for (let phone = 0; phone < 8_000; phone++) {
      assert.ok(sent.room(NET, PAGE) && sent.room(NET, SOUND), `phone ${phone} may have the pages and a reel`);
      if (phone < 4_000) assert.ok(sent.room(NET, FILM), `phone ${phone} may have a film`);
      sent.sent(NET, PAGE, VISIT / 2);
      sent.sent(NET, SOUND, VISIT / 2);
    }
    assert.ok(said.length <= 1 && !told.length, 'and nothing but the films stops for any of them');
  });

  it('stops at half for the largest things, so that one phone after films all day leaves the pages and reels to everybody who shares its address', () => {
    const said = [], told = [], sent = new Sent({ now: () => noon, log: (line) => said.push(line), tell: (what) => told.push(what) });
    let films = 0;
    while (sent.room(NET, FILM)) { sent.sent(NET, FILM, 6 * MB); films++; }
    assert.ok(films * 6 * MB >= SENT_PER_DAY / 2 * GIB && (films - 1) * 6 * MB < SENT_PER_DAY / 2 * GIB, `${films} films`);
    for (const large of ['/press/pixel-reel-press-pack.zip', '/r/abc/video.mp4', '/site/pdf/6.5.438/pdf.worker.min.mjs']) assert.ok(!sent.room(NET, large), large);
    for (const path of ['/', '/examples', '/site/js/main.js', '/r/abc', '/r/abc/audio/1.mp3', '/try']) assert.ok(sent.room(NET, path), path);
    assert.ok(sent.room('203.0.113.8', FILM), 'and another address is not touched');
    assert.deepEqual(told, []);
    while (sent.room(NET, PAGE)) sent.sent(NET, PAGE, 100 * MB);
    assert.deepEqual(said, ['sent: one connection has been sent 10 GiB today, and is sent no more films until tomorrow', 'sent: one connection has been sent 20 GiB today, and is sent nothing more until tomorrow']);
    assert.deepEqual(told, [{ one: true }], 'its owner is told, as it may be that everybody seems to come from one address');
    while (sent.room('203.0.113.9', PAGE)) sent.sent('203.0.113.9', PAGE, 100 * MB);
    assert.equal(told.filter(({ one }) => one).length, 1, 'once a day');
  });

  it('counts what is sent and no more, whatever the size of each answer', () => {
    for (const size of [2 ** 21, 2 ** 28, 6 * MB, 1_234_567]) {
      const sent = new Sent({ now: () => noon });
      let bytes = 0;
      while (sent.room(NET, PAGE)) { sent.sent(NET, PAGE, size); bytes += size; }
      assert.ok(bytes >= SENT_PER_DAY * GIB && bytes < SENT_PER_DAY * GIB + size, `${size} at a time: ${bytes / GIB} GiB`);
    }
  });

  it('tells its owner where two copies fill a share between them', () => {
    const told = [], times = new Map(), shared = { counter: (name) => { if (!times.has(name)) { const all = []; times.set(name, { add: (key = '') => all.push([key, noon]), since: (from, key = '') => all.filter(([one, at]) => one === key && at > from).length }); } return times.get(name); } };
    const [one, other] = [0, 1].map(() => new Sent({ tally: shared, now: () => noon, tell: (what) => told.push(what) }));
    for (let i = 0; i < 11; i++) { one.sent(NET, PAGE, GIB); other.each.add(NET); other.each.add(NET); other.each.add(NET); other.each.add(NET); }
    assert.ok(!one.room(NET, PAGE) && !other.room(NET, PAGE));
    other.sent(NET, PAGE, 1000);
    assert.deepEqual(told, [{ one: true }]);
  });

  it('begins again at midnight, takes a home on IPv6 as one, and leaves out whoever asks through Claude', () => {
    let now = noon;
    const sent = new Sent({ now: () => now });
    sent.sent('2001:db8:5:1::7', PAGE, 21 * GIB);
    assert.ok(!sent.room('2001:0db8:0005:ffff::1', PAGE) && !sent.room('2001:db8:5::', PAGE), 'the same /48');
    assert.ok(sent.room('2001:db8:6:1::7', PAGE), 'and another');
    const [claude] = CLAUDE_ADDRESSES[0].split('/');
    sent.sent(claude, '/mcp', 500 * GIB);
    assert.ok(sent.room(claude, '/mcp') && sent.room(claude, FILM), 'what the connector sends is nobody\'s share');
    sent.sent(claude, FILM, 11 * GIB);
    assert.ok(sent.room(claude, '/mcp') && !sent.room(claude, FILM), 'but a film from there is as from anywhere');
    now += DAY;
    assert.ok(sent.room('2001:db8:5:1::7', FILM));
    const none = new Sent({ perDay: 0, now: () => now });
    none.sent(NET, FILM, 500 * GIB);
    assert.ok(none.room(NET, FILM), '0 is no limit');
  });

  it('refuses nobody where their address says nothing of who they are, as then it would be everybody', () => {
    const told = [], sent = new Sent({ now: () => noon, tell: (what) => told.push(what) });
    for (const nobody of ['', undefined, 'unknown', '127.0.0.1', '::1', '::ffff:10.0.0.4', '10.1.2.3', '169.254.8.1', '172.20.0.2', '192.168.1.5', '100.64.0.9', 'fd00::5', 'fe80::1']) {
      sent.sent(nobody, FILM, 21 * GIB);
      assert.ok(sent.room(nobody, FILM), String(nobody));
    }
    assert.equal(told.length, 1);
    assert.ok(told[0].many >= SENT_TELLS, 'though it is told of as sent to everybody');
  });

  it('is told of once a day, where everybody together was sent far more than on an ordinary day', () => {
    let now = noon;
    const told = [], sent = new Sent({ now: () => now, tell: (what) => told.push(what) });
    for (let i = 0; i < SENT_TELLS - 1; i++) sent.sent(`198.51.100.${i}`, PAGE, GIB);
    assert.deepEqual(told, []);
    for (let i = 0; i < 80; i++) sent.sent(`198.51.100.${i}`, PAGE, GIB);
    assert.deepEqual(told, [{ many: SENT_TELLS }]);
    now += DAY;
    for (let i = 0; i < 80; i++) sent.sent(`198.51.100.${i}`, PAGE, GIB);
    assert.deepEqual(told, [{ many: SENT_TELLS }, { many: SENT_TELLS }]);
  });

  it('is not forgotten where a release puts another copy in the place of this one, and writes nothing for ordinary visitors', async () => {
    const store = new DiskStore(mkdtempSync(join(tmpdir(), 'pixel-reel-sent-'))), told = [], tell = (what) => told.push(what), written = [];
    const copy = async () => { const tally = new Tally({ store, now: () => noon, writeMs: 1, during: (what, promise) => { written.push(what); return promise; } }); await tally.load(); return { tally, sent: new Sent({ tally, tell, now: () => noon }) }; };
    const first = await copy();
    for (let i = 0; i < 500; i++) first.sent.sent(`198.51.${i % 250}.7`, PAGE, VISIT);
    assert.equal(first.sent.each.mine.size, 0);
    while (first.sent.room(NET, PAGE)) first.sent.sent(NET, PAGE, 100 * MB);
    assert.deepEqual(told, [{ one: true }]);
    await first.tally.stop();
    const second = await copy();
    assert.ok(!second.sent.room(NET, PAGE) && second.sent.room('203.0.113.8', PAGE));
    second.sent.sent(NET, PAGE, GIB);
    assert.equal(told.length, 1, 'nor is its owner told again');
    await second.tally.stop();
    const raised = new Tally({ store, now: () => noon, writeMs: 1 });
    await raised.load();
    assert.ok(new Sent({ perDay: 200, tally: raised, now: () => noon }).room(NET, PAGE), 'and a bigger number, set in a hurry, holds at once');
    await raised.stop();
  });
});

describe('the service, and what it has sent', () => {
  it('counts every answer as it goes, and asks a connection that has had its share to come back tomorrow, whoever else asks', async (t) => {
    const film = statSync(new URL(`..${FILM}`, import.meta.url)).size, limits = { sent: new Sent({ perDay: 10 * film / GIB }) };   // five films, and ten films' worth of anything
    const store = new DiskStore(mkdtempSync(join(tmpdir(), 'pixel-reel-sent-')));
    const server = createService({ reels: new Reels({ store, record: async () => ({}), video: async () => ({}) }), baseUrl: 'https://reels.example', limits, trustProxy: 1, log: () => {} });
    await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
    t.after(() => { server.closeAllConnections(); server.close(); });
    const ask = async (path, from, headers = {}) => { const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { headers: { 'x-forwarded-for': from, 'x-forwarded-proto': 'https', host: 'reels.example', ...headers } }); return { status: res.status, bytes: (await res.arrayBuffer()).byteLength, again: res.headers.get('retry-after') }; };
    const settled = () => new Promise((done) => { setTimeout(done, 20); });   // an answer is counted as it closes
    let films = 0;
    for (; films < 20; films++) { const { status } = await ask(FILM, '203.0.113.7'); await settled(); if (status !== 200) { assert.equal(status, 429); break; } }
    assert.equal(films, 5);
    assert.ok(limits.sent.over > 5 * film && limits.sent.over < 5.1 * film, `${limits.sent.over} bytes counted`);
    assert.equal((await ask('/', '203.0.113.7')).status, 200, 'the pages still come');
    assert.equal((await ask(FILM, '203.0.113.8')).status, 200, 'and films to everybody else');
    limits.sent.sent('203.0.113.7', '/', 10 * film);
    const full = await ask('/', '203.0.113.7');
    assert.deepEqual([full.status, full.again], [429, '3600']);
    assert.ok(full.bytes < 2_000, `${full.bytes} bytes`);
    assert.equal((await ask('/health', '203.0.113.7')).status, 200, 'whether it is up is always said');
    assert.equal((await ask('/version', '203.0.113.7')).status, 200);
    assert.notEqual((await ask('/account', '203.0.113.7')).status, 429, 'and who is signed in, and what a payment service has to say of them');
    assert.equal((await ask('/account/delete', '203.0.113.7')).status, 429, 'but not a whole page');
    const made = await fetch(`http://127.0.0.1:${server.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.7', 'x-forwarded-proto': 'https' }, body: '{"notes":["why is the sky blue"]}' });
    assert.equal(made.status, 429);
    assert.match(refusalSays(await made.json(), FAILED_SAYS), /until tomorrow\.$/, 'the box says when, and not to try again in a minute');
    assert.equal((await ask('/', '203.0.113.8')).status, 200);
  });
});
