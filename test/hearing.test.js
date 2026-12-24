import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { HEAR_MAX_BYTES, HEAR_MOST_SECONDS, HearError, Hearing } from '../service/hear.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { canRecord, CUT_AFTER, downsample, FIRST, Listener, LONGEST, quietest, RATE, STEP, TICK } from '../site/js/hearing.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-hear-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

/** `seconds` of a steady sound (or of nothing, at 0). */
const sound = (seconds, loud = 8000) => Int16Array.from({ length: Math.round(seconds * RATE) }, (_, i) => (i % 2 ? loud : -loud));

describe('what the page records', () => {
  it('is made into 16-bit samples at 16,000 a second, from whatever the browser records at', () => {
    const at48k = Float32Array.from({ length: 4800 }, () => 0.5);
    const out = downsample(at48k, 48000);
    assert.equal(out.length, 1600);
    assert.ok(out.every((s) => s === 16384));
    assert.equal(downsample(Float32Array.from({ length: 441 }, () => 1), 44100).length, 160);
    assert.equal(downsample(Float32Array.from([2, -2]), 16000).join(), '32767,-32768', 'too loud is kept in range');
  });

  it('is cut at its quietest moment', () => {
    const pcm = new Int16Array(RATE * 2).fill(9000);
    pcm.fill(0, RATE, RATE + 1600);
    const cut = quietest(pcm, 0, pcm.length);
    assert.ok(cut >= RATE && cut <= RATE + 1600, `cut at ${cut}`);
  });

  it('is only recorded where the browser can', () => {
    assert.equal(canRecord({ navigator: {} }), false);
    assert.equal(canRecord({ navigator: { mediaDevices: { getUserMedia() {} } }, AudioWorkletNode() {}, AudioContext() {} }), true);
  });
});

describe('a note said aloud, written down by the service', () => {
  it('shows the words so far, put right as more is heard, and keeps the whole of it at the end', async () => {
    const sent = [], shown = [];
    const heard = ['why is', 'why is the sunset red', 'why is the sunset red and not blue'];
    const listener = new Listener({ send: async (pcm) => { sent.push(pcm.length); return heard[sent.length - 1]; }, onText: (t) => shown.push(t) });
    listener.add(sound(0.2));
    await listener.step();
    assert.equal(sent.length, 0, 'not enough to send yet');
    listener.add(sound(1));
    await listener.step();
    listener.add(sound(1));
    await listener.step();
    assert.deepEqual(shown, ['why is', 'why is the sunset red']);
    assert.deepEqual(sent, [1.2 * RATE, 2.2 * RATE], 'each time, all that is not yet written down for good');
    listener.add(sound(0.5));   // said after the words so far were heard: sent once more as it stops
    assert.equal(await listener.finish(), 'why is the sunset red and not blue');
  });

  it('sends the first piece as soon as there is a word or two to hear, and each next as soon as the last is back', async () => {
    // 16 Dec 2026, in Brave: the words came every 2.4 seconds, as a piece went only on a tick every 1.2 and
    // a tick while one was on its way was missed
    assert.ok(FIRST <= 1 && STEP <= 0.5 && TICK <= 100, 'quick enough to keep up with the speaker');
    const sent = [];
    let answer;
    const listener = new Listener({ send: (pcm) => { sent.push(pcm.length); return new Promise((ok) => { answer = ok; }); } });
    listener.add(sound(FIRST - 0.1));
    assert.equal(listener.step(), null, 'not a word to hear yet');
    listener.add(sound(0.1));
    const first = listener.step();
    assert.deepEqual(sent, [FIRST * RATE]);
    listener.add(sound(1));
    assert.equal(listener.step(), first, 'one piece at a time');
    answer('why');
    await first;
    listener.add(sound(STEP - 0.1));
    listener.step();
    assert.equal(sent.length, 2, 'the next goes once the last is back, with all that was said meanwhile');
    assert.equal(sent[1], Math.round((FIRST + 1 + STEP - 0.1) * RATE));
    assert.equal(listener.step(), listener.busy);
    answer('why is');
    await listener.busy;
    listener.add(sound(STEP - 0.1));
    assert.equal(listener.step(), null, 'and not again until there is more to hear');
  });

  it('keeps the words so far at once when nothing was said after they were heard', async () => {
    // a speaker stops talking, then presses Done: everything was sent again, and took another second and a half
    // to come back the same, while the key was drawn off
    let sent = 0;
    const listener = new Listener({ send: async () => { sent++; return 'why is the sky blue'; } });
    listener.add(sound(2));
    await listener.step();
    listener.add(sound(1.5, 0));   // a pause before the press
    assert.equal(await listener.finish(), 'why is the sky blue');
    assert.equal(sent, 1);
  });

  it('sends nothing while the speaker pauses, and lets a long pause go without sending it', async () => {
    const sent = [];
    const listener = new Listener({ send: async (pcm) => { sent.push(pcm.length); return sent.length === 1 ? 'why is the sky blue' : 'and not red'; } });
    listener.add(sound(2));
    await listener.step();
    for (let i = 0; i < 12; i++) {   // a pause of six seconds
      listener.add(sound(0.5, 0));
      await listener.step();
    }
    assert.equal(sent.length, 1, 'nothing sent while nothing is said');
    assert.equal(listener.text, 'why is the sky blue');
    listener.add(sound(1));
    await listener.step();
    assert.equal(sent.length, 2);
    assert.ok(sent[1] <= 2 * RATE, `only what was said after the pause, and at most a second of the quiet before it, is sent: ${sent[1] / RATE}s`);
    assert.equal(await listener.finish(), 'why is the sky blue and not red');
  });

  it('writes down a long note a piece at a time, cut at pauses, so no piece sent is long', async () => {
    const sent = [];
    const listener = new Listener({ send: async (pcm) => { sent.push(pcm.length); return `piece${sent.length}`; } });
    const long = sound(CUT_AFTER + 1);
    long.fill(0, (CUT_AFTER - 1) * RATE, (CUT_AFTER - 1) * RATE + 1600);   // a pause a second before the cut
    listener.add(long);
    await listener.step();
    assert.ok(Math.abs(sent[0] - ((CUT_AFTER - 1) * RATE + 800)) < 800, `cut at the pause, at ${sent[0] / RATE}s`);
    assert.equal(listener.text, 'piece1');
    listener.add(sound(1));
    assert.equal(await listener.finish(), 'piece1 piece2');
    assert.ok(sent[1] < 3 * RATE);
  });

  it('sends nothing for silence, and says so when a piece could not be heard', async () => {
    let sent = 0;
    const quiet = new Listener({ send: async () => { sent++; return 'x'; } });
    quiet.add(sound(2, 0));
    await quiet.step();
    assert.equal(await quiet.finish(), '');
    assert.equal(sent, 0);
    const failing = new Listener({ send: async () => { throw new Error('busy'); }, again: [1, 1] });
    failing.add(sound(1));
    await failing.step();
    await assert.rejects(failing.finish(), /busy/);
  });
});

// real life test, 24 Dec 2026: one piece turned away on a busy day, and no more was heard, though the key said it was listening
describe('a piece the service was too busy to hear', () => {
  it('is sent twice more, and nothing said meanwhile is lost', async () => {
    const sent = [], turns = ['busy', 'busy', 'my tomato plant has', 'gone yellow'];
    const listener = new Listener({ send: async (pcm) => { sent.push(pcm.length / RATE); const turn = turns.shift(); if (turn === 'busy') throw new Error(turn); return turn; }, again: [1, 1] });
    listener.add(sound(1));
    const first = listener.step();
    listener.add(sound(1));   // said while it waits its turn
    await first;
    assert.deepEqual([sent, listener.text, listener.failed], [[1, 1, 1], 'my tomato plant has', null]);
    turns.unshift('my tomato plant has gone');
    listener.step();
    assert.equal(sent[3], 2);
  });

  it('leaves none behind it too long for the service, however long it waited', async () => {
    const sent = [], listener = new Listener({ send: async (pcm) => { sent.push(pcm.length / RATE); return `piece${sent.length}`; } });
    listener.add(sound(26));
    await listener.step();
    assert.equal(await listener.finish(), Array.from(sent, (_, i) => `piece${i + 1}`).join(' '));
    assert.ok(sent.every((seconds) => seconds <= LONGEST), sent.join(', '));
    assert.ok(Math.abs(sent.reduce((a, b) => a + b) - 26) < 0.01, 'and all of it is heard');
    assert.ok(LONGEST < HEAR_MOST_SECONDS);
  });

  it('is given up on after that, and says so', async () => {
    let sent = 0;
    const listener = new Listener({ send: async () => { sent++; throw new Error('busy'); }, again: [1, 1] });
    listener.add(sound(1));
    await listener.step();
    assert.deepEqual([sent, listener.failed?.message], [3, 'busy']);
  });
});

describe('the Python that hears', () => {
  // stands in for scripts/hear.py --serve: says how many samples it was given
  const fake = join(tmp, 'fake-hear.mjs');
  writeFileSync(fake, `
import { createInterface } from 'node:readline';
if (process.argv.includes('broken')) process.exit(3);
console.log(JSON.stringify({ ready: true }));
createInterface({ input: process.stdin }).on('line', (line) => {
  const { id, pcm } = JSON.parse(line);
  const n = Buffer.from(pcm, 'base64').length / 2;
  if (n === 1) { console.log(JSON.stringify({ id, error: 'too short' })); return; }
  if (n === 2) return;   // stuck
  console.log(JSON.stringify({ id, text: n + ' samples' }));
});`);

  it('is started once, hears one piece at a time, and stops when asked', async () => {
    const said = [];
    const hearing = new Hearing({ command: [process.execPath, fake], log: (l) => said.push(l) });
    const [a, b] = await Promise.all([hearing.hear(new Int16Array(10)), hearing.hear(new Int16Array(20))]);
    assert.deepEqual([a, b], ['10 samples', '20 samples']);
    assert.match(said[0], /^hear: base\.en loaded in/);
    await assert.rejects(hearing.hear(new Int16Array(1)), (err) => err instanceof HearError && /too short/.test(err.message));
    assert.equal(await hearing.hear(new Int16Array(5)), '5 samples', 'a bad piece does not stop the next');
    hearing.stop();
    assert.equal(hearing.child, null);
  });

  it('makes ready to hear when a page that will record opens, and stops again if nobody speaks', async () => {
    const said = [];
    const hearing = new Hearing({ command: [process.execPath, fake], idle: 300, log: (l) => said.push(l) });
    hearing.warm();
    await hearing.ready;
    assert.match(said[0], /^hear: base\.en loaded in/);
    hearing.warm();   // a second page: the same one
    assert.equal(await hearing.hear(new Int16Array(7)), '7 samples');
    assert.equal(said.length, 1, 'loaded once');
    await new Promise((done) => setTimeout(done, 400));
    assert.equal(hearing.child, null, 'stopped after a while unused, to give back its memory');
    const broken = new Hearing({ command: [process.execPath, fake, 'broken'] });
    broken.warm();   // one that cannot start says so in the log, and the first piece tries again
    await assert.rejects(broken.hear(new Int16Array(3)), HearError);
    broken.stop();
  });

  it('gives up on a stuck piece, and on a Python that will not start, and turns pieces away when too many wait', async () => {
    const stuck = new Hearing({ command: [process.execPath, fake], patience: 200 });
    await assert.rejects(stuck.hear(new Int16Array(2)), /took too long/);
    assert.equal(await stuck.hear(new Int16Array(3)), '3 samples', 'and starts again for the next');
    stuck.stop();
    const broken = new Hearing({ command: [process.execPath, fake, 'broken'] });
    await assert.rejects(broken.hear(new Int16Array(3)), HearError);
    const crowded = new Hearing({ command: [process.execPath, fake], waiting: 1 });
    const first = crowded.hear(new Int16Array(4));
    await assert.rejects(crowded.hear(new Int16Array(4)), /busy/);
    assert.equal(await first, '4 samples');
    crowded.stop();
  });
});

describe('POST /hear', () => {
  const asked = [];
  const hearing = { hear: async (pcm) => { asked.push(pcm.length); if (pcm.length === 6) throw new HearError('busy'); return 'why is it red'; } };
  const reels = new Reels({ store: new DiskStore(join(tmp, 'store')), record: async () => {}, video: async () => {} });
  const server = createService({ reels, baseUrl: 'https://reels.example', hearing, writer: async () => ({}), hearFor: ['https://agency.example/'] });
  const off = createService({ reels, baseUrl: 'https://reels.example' });
  let local, localOff;
  before(async () => {
    // a site Message in a Bottle is on, kept as it keeps them (bottles/sites/<site>/site.json)
    await reels.store.put('bottles/sites/hoops/site.json', JSON.stringify({ id: 'hoops', name: 'Hoops', origins: ['https://hoops.example'], people: [] }));
    await Promise.all([server, off].map((s) => new Promise((ok) => s.listen(0, '127.0.0.1', ok))));
    local = `http://127.0.0.1:${server.address().port}`;
    localOff = `http://127.0.0.1:${off.address().port}`;
  });
  after(() => { for (const s of [server, off]) { s.close(); s.closeAllConnections(); } });
  const send = (body, origin = 'https://reels.example', base = local) => fetch(`${base}/hear`, { method: 'POST', headers: { 'content-type': 'application/octet-stream', ...(origin ? { origin } : {}) }, body });

  it('makes ready to hear when asked with nothing, for a page that will record, without hearing anything', async () => {
    let warmed = 0;
    hearing.warm = () => { warmed++; };
    const before = asked.length;
    const res = await send(new Uint8Array(0));
    assert.equal(res.status, 204);
    assert.equal(warmed, 1);
    assert.equal(asked.length, before, 'nothing heard');
    assert.equal((await fetch(`${localOff}/hear`, { method: 'POST', headers: { origin: 'https://reels.example' }, body: new Uint8Array(0) })).status, 404, 'and nothing where nothing hears');
  });

  it('writes down what was said, for the website\'s own page', async () => {
    const res = await send(new Uint8Array(3200));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { text: 'why is it red' });
    assert.equal(asked.at(-1), 3200);
    assert.equal(res.headers.get('access-control-allow-origin'), null);
  });

  it('and for a page of a site Message in a Bottle is on, from its own address', async () => {
    const pre = await fetch(`${local}/hear`, { method: 'OPTIONS', headers: { origin: 'https://hoops.example', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), 'https://hoops.example');
    assert.match(pre.headers.get('access-control-allow-headers'), /content-type/);
    const res = await send(new Uint8Array(100), 'https://hoops.example');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), 'https://hoops.example');
  });

  it('and for a page of a site it was told of (a Bottle service of its own\'s), however its address was written', async () => {
    const pre = await fetch(`${local}/hear`, { method: 'OPTIONS', headers: { origin: 'https://agency.example', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), 'https://agency.example');
    const res = await send(new Uint8Array(100), 'https://agency.example');
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), 'https://agency.example');
  });

  it('turns away other sites, too much, what is not sound, and says when it is busy', async () => {
    const before = asked.length;
    assert.equal((await send(new Uint8Array(100), 'https://elsewhere.example')).status, 403);
    assert.equal((await send(new Uint8Array(100), null)).status, 403);
    assert.equal((await send(new Uint8Array(HEAR_MAX_BYTES + 2))).status, 413);
    assert.equal((await send(new Uint8Array(101))).status, 400);
    assert.equal(asked.length, before, 'none of those is heard');
    const busy = await send(new Uint8Array(6));
    assert.deepEqual([busy.status, await busy.json()], [503, { error: 'busy' }]);
    assert.equal((await send(new Uint8Array(100), 'https://reels.example', localOff)).status, 404, 'and is not there at all without a Hearing');
  });

  it('tells the home page whether it hears, so that the box there has its microphone in Brave and Firefox', async () => {
    assert.match(await (await fetch(`${local}/`)).text(), /<div class="wrap hero-in" id="make" data-here="(on|off)" data-mic="on">/);
    assert.match(await (await fetch(`${localOff}/`)).text(), /<div class="wrap hero-in" id="make" data-here="(on|off)" data-mic="off">/);
  });

  it('tells a reel\'s page whether it hears', async () => {
    const made = await reels.create({ format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] });
    assert.match(await (await fetch(`${local}/r/${made.id}`)).text(), /data-here="on" data-mic="on"/);
    assert.match(await (await fetch(`${localOff}/r/${made.id}`)).text(), /data-here="off" data-mic="off"/);
    await reels.idle();
  });
});
