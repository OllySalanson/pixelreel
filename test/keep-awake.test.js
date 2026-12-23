// The service paid for only while a request is open (service/keep-awake.mjs), as Cloud Run may be: its processor stops between
// them. Here it really does. Each copy is a process of its own (stopped-copy.js, and main.mjs itself), behind a stand-in for
// the host that stops the process (SIGSTOP) as soon as no request to it is open, and lets it go on (SIGCONT) when one comes.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { asItIs, AWAKE_PATH, KeepAwake } from '../service/keep-awake.mjs';
import { DiskStore } from '../service/store.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-awake-')), ends = [];
after(async () => { for (const end of ends) await end(); rmSync(tmp, { recursive: true, force: true }); });
/** Resolves with what `look` gives, once it gives anything, looked at every 25 ms for at most `most`; else null. */
const until = async (look, most = 8000) => { for (const by = Date.now() + most; Date.now() < by; await wait(25)) { const seen = await look(); if (seen) return seen; } return null; };
const freePort = () => new Promise((ok) => { const spare = createServer(); spare.listen(0, '127.0.0.1', () => { const { port } = spare.address(); spare.close(() => ok(port)); }); });

/** The host: one address, whichever copy has the traffic, and each copy's processor stopped `idle` ms after its last request ends. */
async function host({ idle = 40 } = {}) {
  const front = { copies: [], now: null, passed: [] };
  const server = createServer((req, res) => {
    const copy = front.now;
    copy.open++;
    front.passed.push({ path: req.url, copy, at: Date.now() });
    clearTimeout(copy.stopping);
    copy.goOn();
    let over = false;
    const done = () => { if (over) return; over = true; copy.open--; copy.rest(); };
    const on = request({ host: '127.0.0.1', port: copy.port, method: req.method, path: req.url, headers: req.headers }, (from) => { res.writeHead(from.statusCode, from.headers); from.pipe(res); });
    on.on('error', () => res.destroy());
    req.pipe(on);
    res.on('close', () => { on.destroy(); done(); });
  });
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  front.url = `http://127.0.0.1:${server.address().port}`;
  ends.push(async () => { for (const copy of front.copies) copy.kill(); server.close(); server.closeAllConnections(); });

  /** Starts a copy, `file` with `env`, that has a processor until it `answers`, and has the traffic from then on. */
  front.start = async (file, env, { answers = 'answering', args = [] } = {}) => {
    const port = await freePort(), kept = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(PIXELREEL|ANTHROPIC|NODE_TEST)/.test(name)));
    const child = spawn(process.execPath, [...args, file], { cwd: new URL('..', import.meta.url), detached: true, env: { ...kept, ...env, COPY_PORT: String(port), PORT: String(port), COPY_URL: front.url, PIXELREEL_URL: front.url } });
    const signal = (name) => { try { process.kill(-child.pid, name); } catch { /* gone */ } };   // its own children too, such as the voice
    const copy = {
      port, open: 0, stopped: false, over: false, said: [], stops: 0,
      goOn() { copy.stopped = false; signal('SIGCONT'); },
      rest() { if (!copy.open && !copy.ending) copy.stopping = setTimeout(() => { copy.stopped = true; copy.stops++; signal('SIGSTOP'); copy.onStop?.(); }, idle); },
      kill() { clearTimeout(copy.stopping); copy.ending = true; signal('SIGCONT'); signal('SIGKILL'); },
      /** As a release does once another copy has the traffic: it is told to stop when its last request is over, and given a processor for ten seconds. */
      replaced: async () => {
        await until(() => !copy.open, 20_000);
        copy.ending = true;
        clearTimeout(copy.stopping);
        copy.told = Date.now();
        signal('SIGCONT');
        signal('SIGTERM');
        await Promise.race([copy.gone, wait(10_000)]);
        signal('SIGKILL');
        await copy.gone;
      },
      heard: (what, most) => until(() => copy.said.join('').includes(what), most)
    };
    copy.gone = new Promise((ok) => { child.on('exit', () => { copy.over = true; ok(); }); });
    for (const out of [child.stdout, child.stderr]) out.on('data', (words) => copy.said.push(String(words)));
    front.copies.push(copy);
    front.now ??= copy;
    assert.ok(await copy.heard(answers, 20_000), `it starts: ${copy.said.join('')}`);
    front.now = copy;
    assert.equal((await fetch(`${front.url}/health`, { headers: { connection: 'close' } })).status, 200);   // whoever it was started for, who has their answer and goes
    return copy;
  };
  front.store = join(tmp, `store-${front.url.split(':').pop()}`);
  front.copy = (env = {}) => front.start('test/stopped-copy.js', { COPY_STORE: front.store, KEEP: '1', WRITES: '700', READS: '500', FILMS: '500', ...env });
  /** Asks for a reel as the website does, and hangs up as soon as it is answered: its page is never opened. */
  front.ask = async (about = 'How do I make tea?') => {
    const res = await fetch(`${front.url}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: front.url, 'x-reel-place': 'anywhere', connection: 'close' }, body: JSON.stringify({ about }) });
    assert.equal(res.status, 200, 'it is begun');
    return (await res.json()).id;
  };
  const disk = new DiskStore(front.store);
  front.status = async (id) => JSON.parse(String(await disk.get(`reels/${id}/status.json`) ?? 'null'));
  front.files = (folder) => disk.list(folder);
  front.read = (key) => disk.get(key);
  /** Our own requests to ourselves, so far. */
  front.held = () => front.passed.filter(({ path }) => path === AWAKE_PATH).length;
  return front;
}

describe('a service whose processor stops between requests', { concurrency: true }, () => {
  it('leaves a reel half made when its page is shut, as it was', async () => {
    const front = await host(), copy = await front.copy({ KEEP: '0' });
    const id = await front.ask();
    await wait(4000);
    assert.equal(copy.stopped, true);
    assert.equal((await front.status(id)).state, 'writing', 'begun, and not a word of it kept four seconds on');
    assert.equal(front.held(), 0, 'without the setting it asks itself for nothing');
  });

  it('finishes it, its voice and its video too, and then lets the processor stop', async () => {
    const front = await host(), copy = await front.copy({ RENEW: '400' });
    await until(() => copy.stopped);   // nothing to do: it sleeps
    const id = await front.ask();
    const stops = copy.stops;
    assert.ok(await until(async () => (await front.status(id)).video === 'ready'), `filmed: ${JSON.stringify(await front.status(id))}`);
    assert.equal(copy.stops, stops, 'never stopped on the way');
    assert.ok(front.held() > 2, 'one request after another, as it takes longer than any one is held');
    assert.ok(await until(() => copy.stopped, 3000), 'and stopped once there is nothing left to do');
    const held = front.held();
    await wait(1200);
    assert.equal(front.held(), held, 'and nothing is asked after that');
  });

  it('finishes a video asked for of a reel made before', async () => {
    const front = await host(), copy = await front.copy({ FILMS: '1500' });
    const id = await front.ask();
    assert.ok(await copy.heard('films'));
    assert.equal((await front.status(id)).state, 'ready', 'it plays, and its video is still being made');
    assert.ok(await until(async () => (await front.status(id)).video === 'ready'));
  });

  it('finishes loading its voice though whoever woke it has gone', async () => {
    const front = await host();
    const without = await front.copy({ KEEP: '0', LOADS: '900' });
    assert.equal(await without.heard('the voice is loaded', 2500), null, 'as it was, the next to ask would wait for all of it');
    const copy = await front.copy({ LOADS: '900' });
    assert.ok(await copy.heard('the voice is loaded', 4000));
    assert.ok(await until(() => copy.stopped, 3000), 'and then it sleeps');
  });

  it('writes down what it counted before it sleeps', async () => {
    const front = await host(), copy = await front.copy({ WRITES: 'never', MOST: '1' });   // nothing but the counts to stay awake for
    await until(() => copy.stopped);
    const counted = async () => (await Promise.all((await front.files('counts')).filter((key) => key.endsWith('.json')).map(async (key) => JSON.parse(String(await front.read(key))).counts['tries-day'] ?? {}))).flatMap((names) => Object.values(names).flat()).length;
    const again = await front.copy({ WRITES: '0', READS: '0', FILMS: '0' });
    await until(() => again.stopped);
    await front.ask();
    await until(() => again.stopped, 6000);
    assert.equal(await counted(), 1);
  });

  it('hands over at a release as before: the reel is made once, by the copy that takes over', async () => {
    const front = await host(), old = await front.copy({ WRITES: '20000', RENEW: '500', STOP_WRITING: '300' });
    const id = await front.ask();
    await old.heard('writes');
    const next = await front.copy({ WAKES: '4000' });   // it has the traffic now
    const gone = old.replaced(), began = Date.now();
    await gone;
    assert.ok(old.told - began < 2500, `the old one let go ${old.told - began} ms after it was replaced, so that it could be told to stop`);
    assert.ok(old.said.join('').includes('keep awake: its request did not reach it'), 'as its next request went to the other');
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), 'and the reel is made, though nobody is watching');
    assert.equal(next.said.join('').split('reads').length - 1, 1, 'read aloud once');
    assert.ok(await next.heard('left: {"queued":0,"failed":0}'), 'with nothing cut short');
    assert.ok(await until(() => next.stopped, 4000));
  });

  it('lets go of work that hangs, and says so', async () => {
    const front = await host(), copy = await front.copy({ WRITES: 'never', MOST: '1500', RENEW: '300' });
    await front.ask();
    await copy.heard('writes');
    assert.ok(await until(() => copy.stopped, 6000), 'it sleeps with the writer still not back');
    const held = front.held();
    await wait(1500);
    assert.equal(front.held(), held);
    assert.equal((await fetch(`${front.url}/health`)).status, 200, 'and it answers whoever comes next');
    assert.match(copy.said.join(''), /keep awake: let go of a reel being written, still going after/);
  });
});

describe('the service itself, started as it is', () => {
  it('loads its voice, and picks up what the copy before left, with nobody there, and then sleeps', async () => {
    const front = await host(), voice = join(tmp, 'voice.sh');
    writeFileSync(voice, `#!/bin/sh\nsleep 1\nexec "${process.execPath}" test/fake-voice.js "$@"\n`, { mode: 0o755 });
    // the half minute it leaves the copy before is made a second, so that the test is not half a minute long
    const hurry = 'const real = globalThis.setTimeout; globalThis.setTimeout = Object.assign((run, ms, ...rest) => real(run, ms === 30000 ? 1000 : ms, ...rest), real);';
    const start = (keep) => front.start('service/main.mjs', { PIXELREEL_DATA: front.store, PIXELREEL_PYTHON: voice, ...(keep ? { PIXELREEL_KEEP_AWAKE: '1' } : {}) }, { answers: '; answering ', args: ['--import', `data:text/javascript,${encodeURIComponent(hurry)}`] });
    const without = await start(false);
    assert.equal(await without.heard('is loaded and ready', 2500), null);
    assert.equal(front.held(), 0);
    const copy = await start(true);
    assert.ok(await copy.heard('is loaded and ready', 6000), copy.said.join(''));
    assert.ok(await copy.heard('after the copy before stopped', 6000), copy.said.join(''));
    assert.ok(await until(() => copy.stopped, 5000));
  });
});

describe('KeepAwake', () => {
  /** A site of its own at an address of its own, whose page is answered by `page`. */
  async function site(options = {}, page = async (_req, res) => { res.end('hello'); }) {
    const log = [], asked = [], port = await freePort(), url = `http://127.0.0.1:${port}`;
    const awake = new KeepAwake({ url, linger: 30, again: 40, log: (line) => log.push(line), fetch: (to, how) => { asked.push(how.headers); return fetch(to, how); }, ...options });
    const server = createServer((req, res) => awake.answer(req, res, page));
    await new Promise((ok) => { server.listen(port, '127.0.0.1', ok); });
    awake.start();
    ends.push(async () => { awake.stop(); server.close(); server.closeAllConnections(); });
    return { awake, log, asked, url };
  }

  it('does nothing at all unless it is on', async () => {
    const { awake, asked } = await site({ on: false }), work = wait(50), store = { get: () => work };
    assert.equal(awake.during('work', work), work);
    assert.equal(awake.over('the store', store), store);
    await work;
    assert.equal(asked.length, 0);
    assert.equal(asItIs('work', work), work);
  });

  it('gives back the work it is told of, and what it fails with, to whoever began it', async () => {
    const { awake } = await site();
    assert.equal(await awake.during('work', Promise.resolve(7)), 7);
    await assert.rejects(awake.during('work', Promise.reject(new Error('no'))), /no/);
    assert.equal(awake.during('nothing', undefined), undefined);
    await until(() => !awake.holding);
    assert.equal(awake.work.size, 0, 'work that failed is over too');
  });

  it('asks nothing of itself for a page that leaves nothing behind it', async () => {
    const { asked, url } = await site();
    for (let i = 0; i < 5; i++) assert.equal(await (await fetch(url)).text(), 'hello');
    await wait(60);
    assert.equal(asked.length, 0);
  });

  it('sends the answer that leaves work behind it only once its own request is open', async () => {
    let open = null;
    const { awake, url } = await site({}, async (_req, res) => { awake.during('a reel', wait(200)); res.end('begun'); });
    const end = awake.answers.delete.bind(awake.answers);
    awake.answers.delete = (res) => { open ??= awake.open.size; return end(res); };
    assert.equal(await (await fetch(url)).text(), 'begun');
    assert.equal(open, 1);
    assert.ok(await until(() => !awake.holding && !awake.open.size));
  });

  it('and does not keep whoever asked waiting where it cannot be', async () => {
    const { awake, url } = await site({ fetch: () => new Promise(() => {}) }, async (_req, res) => { awake.during('a reel', wait(100)); res.end('begun'); });
    const at = Date.now();
    assert.equal(await (await fetch(url)).text(), 'begun');
    assert.ok(Date.now() - at < 1600);
  });

  it('finishes what somebody asked for and then hung up on', async () => {
    let done = false;
    const { awake, url, asked } = await site({}, async (_req, res) => { await wait(300); done = true; res.end('late'); });
    await assert.rejects(fetch(url, { signal: AbortSignal.timeout(60) }));
    assert.ok(await until(() => awake.open.size, 1000), 'held for it');
    assert.ok(await until(() => done, 1000));
    assert.ok(await until(() => !awake.holding, 2000));
    assert.equal(asked.length, 1);
  });

  it('counts a call to the store or the database as work, each as it was, and what it makes of itself', async () => {
    const { awake } = await site();
    class Shelf { #kept = new Map([['a', 1]]); async get(key) { await wait(30); return this.#kept.get(key); } toString() { return 'a shelf'; } size = 3; }
    const shelf = awake.over('something being kept', new Shelf());
    const got = shelf.get('a');
    assert.deepEqual([...awake.work.values()].map(({ what }) => what), ['something being kept']);
    assert.equal(await got, 1);
    assert.equal(`${shelf}`, 'a shelf');
    assert.equal(shelf.size, 3);
    assert.equal(shelf.get, shelf.get);
    const send = awake.over('an email being sent', async (to) => `sent to ${to}`);
    assert.equal(await send('hello'), 'sent to hello');
    assert.equal(awake.over('nothing', null), null);
  });

  it('holds nothing for anybody else', async () => {
    const { awake, url } = await site();
    for (const headers of [{}, { 'x-reel-awake': 'a guess' }]) assert.equal((await fetch(url + AWAKE_PATH, { method: 'POST', headers })).status, 404);
    assert.equal(awake.open.size, 0);
  });

  it('is not run off its feet by something else that answers at its address', async () => {
    let asked = 0;
    const { awake, log } = await site({ fetch: async () => { asked++; return new Response('welcome'); } });
    await awake.during('a reel', wait(300));
    assert.ok(asked < 12, `${asked} in 300 ms, 40 ms apart`);
    assert.equal(log.filter((line) => line.includes('did not reach it')).length, 1, 'said once');
  });

  it('lets go of everything once nobody has asked for anything for long enough, however much there is, until somebody does', async () => {
    const { awake, url } = await site({ most: 400, renew: 50, longest: 100 });
    let going = true;
    const more = (async () => { while (going) await awake.during('work that never ends', wait(60)); })();
    await wait(200);
    assert.ok(awake.holding);
    assert.ok(await until(() => !awake.holding && !awake.open.size, 1500), 'though each piece is new');
    await wait(150);
    assert.equal(awake.holding, null);
    await fetch(url);
    assert.ok(await until(() => Boolean(awake.holding), 1000), 'and goes on with it when they do');
    going = false;
    await more;
  });

  it('lets go at once as the service stops', async () => {
    const { awake } = await site();
    awake.during('a reel', new Promise(() => {}));
    await until(() => awake.open.size);
    awake.stop();
    assert.ok(await until(() => !awake.holding && !awake.open.size, 500));
    awake.during('another', new Promise(() => {}));
    assert.equal(awake.holding, null);
  });
});
