import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CLAUDE_ADDRESSES, Sent, SENT_PER_DAY, SENT_TELLS } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';

const GIB = 2 ** 30, MB = 1e6, DAY = 86_400_000, noon = Date.UTC(2026, 11, 25, 12);
const FILM = '/site/art/what-is-pixel-reel.mp4';

describe('what is sent to one internet connection in a day', () => {
  // a first visit is 1.2 MB, every file its page names among them, and the longest ready reel's sounds are 1.3 MB (25 Dec 2026)
  const VISIT = 2.5 * MB;

  it('is never too much for thousands of phones that share one address on a mobile network, or for a school', () => {
    const said = [], sent = new Sent({ now: () => noon, log: (line) => said.push(line) });
    for (let phone = 0; phone < 4_000; phone++) {
      assert.ok(sent.room('203.0.113.7', FILM), `phone ${phone} may have a film`);
      sent.sent('203.0.113.7', VISIT);
    }
    for (let phone = 4_000; phone < 8_000; phone++) {
      assert.ok(sent.room('203.0.113.7', '/') && sent.room('203.0.113.7', '/watch/honey/audio/1.mp3'), `phone ${phone} may have the pages and a reel`);
      sent.sent('203.0.113.7', VISIT);
    }
    assert.ok(said.length <= 1, 'and nothing but the films stops for any of them');
  });

  it('stops at half for the largest things, so that one phone after films all day leaves the pages and reels to everybody who shares its address', () => {
    const said = [], sent = new Sent({ now: () => noon, log: (line) => said.push(line) });
    let films = 0;
    while (sent.room('203.0.113.7', FILM)) { sent.sent('203.0.113.7', 6 * MB); films++; }
    assert.ok(films * 6 * MB >= SENT_PER_DAY / 2 * GIB && (films - 1) * 6 * MB < SENT_PER_DAY / 2 * GIB, `${films} films`);
    for (const large of ['/press/pixel-reel-press-pack.zip', '/r/abc/video.mp4', '/site/pdf/6.5.438/pdf.worker.min.mjs']) assert.ok(!sent.room('203.0.113.7', large), large);
    for (const path of ['/', '/examples', '/site/js/main.js', '/r/abc', '/r/abc/audio/1.mp3', '/try']) assert.ok(sent.room('203.0.113.7', path), path);
    assert.ok(sent.room('203.0.113.8', FILM), 'and another address is not touched');
    while (sent.room('203.0.113.7', '/')) sent.sent('203.0.113.7', 100 * MB);
    assert.deepEqual(said, ['sent: one connection has been sent 10 GiB today, and is sent no more films until tomorrow', 'sent: one connection has been sent 20 GiB today, and is sent nothing more until tomorrow']);
  });

  it('begins again at midnight, takes a home on IPv6 as one, and never counts whoever comes through Claude as one', () => {
    let now = noon;
    const sent = new Sent({ now: () => now });
    sent.sent('2001:db8:5:1::7', 21 * GIB);
    assert.ok(!sent.room('2001:0db8:0005:ffff::1', '/') && !sent.room('2001:db8:5::', '/'), 'the same /48');
    assert.ok(sent.room('2001:db8:6:1::7', '/'), 'and another');
    const [claude] = CLAUDE_ADDRESSES[0].split('/');
    sent.sent(claude, 500 * GIB);
    assert.ok(sent.room(claude, FILM));
    now += DAY;
    assert.ok(sent.room('2001:db8:5:1::7', FILM));
    const none = new Sent({ perDay: 0, now: () => now });
    none.sent('203.0.113.7', 500 * GIB);
    assert.ok(none.room('203.0.113.7', FILM), '0 is no limit');
  });

  it('is told of once a day, where everybody together was sent far more than on an ordinary day', () => {
    let now = noon;
    const told = [], sent = new Sent({ now: () => now, tell: (many) => told.push(many) });
    const day = () => { for (let i = 0; i < SENT_TELLS * 2 + 5; i++) sent.sent(`198.51.100.${i}`, GIB); };
    for (let i = 0; i < SENT_TELLS - 1; i++) sent.sent(`198.51.100.${i}`, GIB);
    assert.deepEqual(told, []);
    day();
    assert.deepEqual(told, [SENT_TELLS]);
    now += DAY;
    day();
    assert.deepEqual(told, [SENT_TELLS, SENT_TELLS]);
  });
});

describe('the service, and what it has sent', () => {
  it('counts every answer as it goes, and asks a connection that has had its share to come back tomorrow, whoever else asks', async (t) => {
    const film = 2_021_824, limits = { sent: new Sent({ perDay: 10 * film / GIB }) };   // five films, and ten films' worth of anything
    const store = new DiskStore(mkdtempSync(join(tmpdir(), 'pixel-reel-sent-')));
    const server = createService({ reels: new Reels({ store, record: async () => ({}), video: async () => ({}) }), baseUrl: 'https://reels.example', limits, trustProxy: 1, log: () => {} });
    await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
    t.after(() => { server.closeAllConnections(); server.close(); });
    const ask = async (path, from, headers = {}) => { const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { headers: { 'x-forwarded-for': from, 'x-forwarded-proto': 'https', host: 'reels.example', ...headers } }); return { status: res.status, bytes: (await res.arrayBuffer()).byteLength, again: res.headers.get('retry-after') }; };
    const settled = () => new Promise((done) => { setTimeout(done, 20); });   // an answer is counted as it closes
    let films = 0;
    for (; films < 20; films++) { const { status } = await ask(FILM, '203.0.113.7'); await settled(); if (status !== 200) { assert.equal(status, 429); break; } }
    assert.equal(films, 5);
    assert.ok(limits.sent.all > 5 * film && limits.sent.all < 5.1 * film, `${limits.sent.all} bytes counted`);
    assert.equal((await ask('/', '203.0.113.7')).status, 200, 'the pages still come');
    assert.equal((await ask(FILM, '203.0.113.8')).status, 200, 'and films to everybody else');
    limits.sent.sent('203.0.113.7', 10 * film);
    const full = await ask('/', '203.0.113.7');
    assert.deepEqual([full.status, full.again], [429, '3600']);
    assert.ok(full.bytes < 2_000, `${full.bytes} bytes`);
    assert.equal((await ask('/health', '203.0.113.7')).status, 200, 'whether it is up is always said');
    assert.equal((await ask('/', '203.0.113.8')).status, 200);
  });
});
