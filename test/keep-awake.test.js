// The service paid for only while a request is open (service/keep-awake.mjs), as Cloud Run may be: its processor stops between
// them. Here it really does. Each copy is a process of its own (stopped-copy.js, and main.mjs itself), behind a stand-in for
// the host that stops the process (SIGSTOP) as soon as no request to it is open, and lets it go on (SIGCONT) when one comes.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { setTimeout as wait } from 'node:timers/promises';
import { HELLO_PATH } from '../service/hello.mjs';
import { asItIs, AWAKE_PATH, KeepAwake } from '../service/keep-awake.mjs';
import { oneFree } from '../service/one-free.mjs';
import { TURNSTILE_TEST } from '../service/robot.mjs';
import { leaving } from '../service/leaving.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { Tally } from '../service/tally.mjs';
import { pretendStripe } from '../scripts/stripe-stand-in.mjs';
import { findFfmpeg } from '../scripts/voices.mjs';
import { freePort } from './free-port.js';
import { fakePicture, fakeRecord } from './ready-fakes.js';

let ffmpeg = null;
try { ffmpeg = findFfmpeg(); } catch { /* the one test that makes a video skips */ }

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-awake-')), ends = [];
after(async () => { for (const end of ends) await end(); rmSync(tmp, { recursive: true, force: true }); });
/** Resolves with what `look` gives, once it gives anything, looked at every 25 ms for at most `most`; else null. */
const within = async (most, look) => { for (const by = Date.now() + most; Date.now() < by; await wait(25)) { const seen = await look(); if (seen) return seen; } return null; };
/**
 * As `within`, for what should come: `most` is long enough on a computer with nothing else to do, and it is given five times as long, as real
 * processes run here, and one with much else to do failed two or three of them each time (24 Dec 2026). It is as quick as ever when it comes.
 */
const until = (look, most = 8000) => within(5 * most, look);

/**
 * Ends every copy started here however this file ends, a runner that is killed too: a copy whose processor is stopped cannot tell that nobody is there any more, and about a hundred
 * of them, each left by a run cut off, filled a computer's memory on 25 December 2026. It is told of each as it starts and as it goes, down a pipe that shuts with this process.
 */
const warden = spawn('sh', ['-c', 'all=" "; while read -r how pid; do case $how in on) all="$all$pid ";; off) all="${all%% $pid *} ${all#* $pid }";; esac; done; for pid in $all; do kill -9 "-$pid"; done 2>/dev/null'], { detached: true, stdio: ['pipe', 'ignore', 'ignore'] });
warden.stdin.on('error', () => {});
warden.unref();
warden.stdin.unref?.();

/** The host: one address, whichever copy has the traffic, and each copy's processor stopped `idle` ms after its last request ends. */
async function host({ idle = 40 } = {}) {
  const front = { copies: [], now: null, passed: [] };
  const server = createServer(async (req, res) => {
    if (front.slow?.(req)) await wait(front.slow(req));   // on its way for so many ms, as on a busy computer
    const copy = front.late?.(req) ?? front.now;   // a release does not move every door at once: one may still send somebody to the copy before
    front.passed.push({ path: req.url, copy, at: Date.now() });
    if (front.lost?.(req)) { res.writeHead(503).end(); return; }   // it never reaches a copy
    copy.open++;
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
  front.start = async (file, env, { answers = 'answering', args = [], release = front.copies.length + 1, traffic = true, always = false } = {}) => {
    const port = await freePort(), kept = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(PIXELREEL|ANTHROPIC|NODE_TEST)/.test(name)));
    const child = spawn(process.execPath, [...args, file], { cwd: new URL('..', import.meta.url), detached: true, env: { ...kept, ...env, COPY_PORT: String(port), PORT: String(port), COPY_URL: front.url, PIXELREEL_URL: front.url, K_REVISION: `copy-${String(release).padStart(5, '0')}-abc` } });
    warden.stdin.write(`on ${child.pid}\n`);
    const signal = (name) => { try { process.kill(-child.pid, name); } catch { /* gone */ } };   // its own children too, such as the voice
    const copy = {
      port, open: 0, stopped: false, over: false, said: [], stops: 0,
      goOn() { copy.stopped = false; signal('SIGCONT'); },
      rest() { if (!copy.open && !copy.ending && !always) copy.stopping = setTimeout(() => { copy.stopped = true; copy.stops++; signal('SIGSTOP'); copy.onStop?.(); }, idle); },
      // as it lies: let go on for a moment first, one with an email due sent it before it was gone, and the next copy had none to send (25 Dec 2026)
      kill() { clearTimeout(copy.stopping); copy.ending = true; signal('SIGKILL'); },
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
      heard: (what, most) => until(() => copy.said.join('').includes(what), most),
      /** Whether it has not said `what` in `ms`. */
      silent: async (what, ms) => !(await within(ms, () => copy.said.join('').includes(what)))
    };
    copy.gone = new Promise((ok) => { child.on('exit', () => { copy.over = true; warden.stdin.write(`off ${child.pid}\n`); ok(); }); });
    for (const out of [child.stdout, child.stderr]) out.on('data', (words) => copy.said.push(String(words)));
    front.copies.push(copy);
    front.now ??= copy;
    assert.ok(await copy.heard(answers, 60_000), `it starts: ${copy.said.join('')}`);
    if (!traffic) return copy;
    front.now = copy;
    assert.equal((await fetch(`${front.url}/health`, { headers: { connection: 'close' } })).status, 200);   // whoever it was started for, who has their answer and goes
    return copy;
  };
  front.store = join(tmp, `store-${front.url.split(':').pop()}`);
  front.copy = (env = {}, how = {}) => front.start('test/stopped-copy.js', { COPY_STORE: front.store, KEEP: '1', WRITES: '700', READS: '500', FILMS: '500', ...env }, how);
  /** Gives a reel already written, as somebody's own Claude does, and hangs up. */
  front.give = async () => {
    const scenes = ['Boil the kettle.', 'Pour it over the tea.'].map((say) => ({ title: 'Tea', caption: say, say, picture: { type: 'big', text: 'TEA' } }));
    const res = await fetch(`${front.url}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', connection: 'close' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'make_reel', arguments: { format: 'pixelreel/1', title: 'Tea', scenes } } }) });
    const said = await res.text();
    assert.match(said, /\/r\/[\w-]{22}/, said.slice(0, 900));
    return /\/r\/([\w-]{22})/.exec(said)[1];
  };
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

// each starts real copies, two or three at a time: all at once on GitHub's own machine, and two at once on anybody's
describe('a service whose processor stops between requests', { concurrency: process.env.CI ? true : 2 }, () => {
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

  // each request held came due while its one thread was busy, both ended in the same moment, and it was stopped before the next could be sent: one run in twenty on a full computer (25 Dec 2026)
  it('holds on to its last request though its processor was busy for longer than one is held', async () => {
    const front = await host({ idle: 0 }), copy = await front.copy({ RENEW: '400', BUSY: '1500' });
    await until(() => copy.stopped);
    front.slow = ({ url }) => (url === AWAKE_PATH ? 50 : 0);
    const id = await front.ask();
    assert.ok(await until(async () => (await front.status(id)).video === 'ready'), `filmed: ${JSON.stringify(await front.status(id))}`);
    assert.ok(await until(() => copy.stopped, 3000), 'and stopped once there is nothing left to do');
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
    assert.ok(await without.silent('the voice is loaded', 2500), 'as it was, the next to ask would wait for all of it');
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

  it('sends the email about a note, which waits until no more have come, though nobody else visits', async () => {
    /** Laura, on the list of a site whose notes are kept here: what leaves a note of hers, through her Claude. */
    const laura = async (front) => {
      const say = (path, body) => fetch(`${front.url}${path}`, {
        method: 'POST', body: JSON.stringify(body), headers: { authorization: 'Bearer reader-secret', 'content-type': 'application/json', accept: 'application/json, text/event-stream', connection: 'close' }
      }).then((res) => res.json());
      await say('/bottle/sites', { id: 'harbour', name: 'Harbour Bakery', origins: ['https://harbour.example'] });
      await say('/bottle/sites/harbour/people', { name: 'Laura', email: 'laura@example.org' });
      const { address } = await say('/bottle/sites/harbour/people/laura/claude', {});
      return async (change) => {
        const { result } = await say(new URL(address).pathname, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'suggest_change', arguments: { change } } });
        assert.match(result.content[0].text, /^Sent\./);
      };
    };
    const front = await host(), without = await front.copy({ KEEP: '0', QUIET: '700' });
    await (await laura(front))('The heading is too big on a phone.');
    assert.ok(await without.silent('emails: ', 2500), 'as it was, it waits for the next visitor');
    without.kill();
    const next = await front.copy({ QUIET: '700' });   // which finds it waiting still
    assert.ok(await next.heard('emails: ', 4000), next.said.join(''));
    assert.ok(await until(() => next.stopped, 4000), 'and then sleeps');
    const again = await host(), copy = await again.copy({ QUIET: '1200' }), leave = await laura(again);
    await until(() => copy.stopped);
    await leave('And too small here.');
    assert.ok(await copy.heard('emails: ', 5000), copy.said.join(''));
    assert.ok(await until(() => copy.stopped, 4000));
  });

  it('hands over at a release as before: the reel is made once, by the copy that takes over', async () => {
    const front = await host(), old = await front.copy({ WRITES: '20000', RENEW: '500', STOP_WRITING: '300' });
    const id = await front.ask();
    await old.heard('writes');
    const next = await front.copy({ WAKES: '4000' });   // it has the traffic now
    const gone = old.replaced(), began = Date.now();
    await gone;
    assert.ok(old.told - began < 2500, `the old one let go ${old.told - began} ms after it was replaced, so that it could be told to stop`);
    assert.ok(old.said.join('').includes('keep awake: a newer copy has taken over'), 'as its next request went to the other');
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), 'and the reel is made, though nobody is watching');
    assert.equal(next.said.join('').split('reads').length - 1, 1, 'read aloud once');
    assert.ok(await next.heard('left: {"queued":0,"failed":0}'), 'with nothing cut short');
    assert.ok(await until(() => next.stopped, 4000));
  });

  it('hands over by itself at a release where the host is minutes in telling it to stop', async () => {
    // 24 Dec 2026, on a throwaway copy at the host: of four busy copies replaced, two were told to stop within ten seconds and two after five
    // minutes. They had no processor meanwhile, so a reel being written would have been failed by the copy that took over
    const front = await host(), old = await front.copy({ WRITES: '20000', RENEW: '500', LONGEST: '3000', STOP_WRITING: '300' });
    const id = await front.ask();
    await old.heard('writes');
    const next = await front.copy({ WAKES: '4000' });
    assert.ok(await old.heard('keep awake: a newer copy has taken over', 3000), old.said.join(''));
    assert.ok(await old.silent('gone', 2500), 'and stays: the host still sends somebody to it, and would start another of the same release (24 Dec 2026)');
    assert.equal(old.over, false);
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `the reel is made: ${JSON.stringify(await front.status(id))}`);
    assert.equal(next.said.join('').split('reads').length - 1, 1, 'read aloud once');
    assert.ok(await next.heard('left: {"queued":0,"failed":0}'), 'with nothing cut short');
  });

  it('leaves all it has waiting to the copy that takes over in one request, not one for each', async () => {
    const front = await host(), old = await front.copy({ READS: '3000', RENEW: '500', LONGEST: '3000', STOP_WRITING: '300', STOP: '500' });
    const ids = [];
    for (let i = 0; i < 6; i++) ids.push(await front.give());
    await front.copy({ WAKES: '60000', READS: '50' });
    for (const id of ids) assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `${JSON.stringify(await front.status(id))}\n${old.said.join('')}`);
    const asked = front.passed.filter(({ path }) => path === '/handed-over').length;
    assert.ok(asked <= 3, `${asked} requests`);
  });

  it('hands over to a copy that has the setting off, whose processor never stops, as where it is put back as it was', async () => {
    const front = await host(), old = await front.copy({ WRITES: '20000', RENEW: '500', LONGEST: '3000', STOP_WRITING: '300' }), id = await front.ask();
    front.slow = (req) => (req.url === '/handed-over' ? 1500 : 0);   // on a slow computer it took longer than the second it had here, and the reel was failed (25 Dec 2026)
    await old.heard('writes');
    await front.copy({ KEEP: '0', WAKES: '60000' }, { always: true });
    assert.ok(await old.heard('keep awake: a newer copy has taken over', 3000), old.said.join(''));
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `the reel is made: ${JSON.stringify(await front.status(id))}`);
  });

  it('leaves what it is reading aloud to the copy that takes over, where that is not done in time', async () => {
    const front = await host(), old = await front.copy({ WRITES: '10', READS: '20000', RENEW: '500', LONGEST: '3000', STOP_WRITING: '300', STOP: '1500' });
    const id = await front.ask();
    await old.heard('reads');
    const next = await front.copy({ WAKES: '60000' });   // it never looks for what was left while this goes on, so it was told
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `and the reel is made: ${JSON.stringify(await front.status(id))}`);
    assert.equal(next.said.join('').split('reads').length - 1, 1, 'read aloud there, once');
    const made = JSON.stringify(await front.status(id));
    old.goOn();   // what it was reading is done at last
    await wait(1500);
    assert.equal(JSON.stringify(await front.status(id)), made, 'and nothing of it lands on the reel as the other made it');
  });

  it('answers whoever it is still answering before it goes', async () => {
    const front = await host(), old = await front.copy({ WRITES: '20000', RENEW: '500', LONGEST: '3000', STOP_WRITING: '300' });
    await front.ask();
    await old.heard('writes');
    // somebody on a slow line, half of whose question is here as the release comes
    let send;
    const slow = new Promise((ok, no) => {
      const words = JSON.stringify({ about: 'How do I make toast?' });
      const req = request(`${front.url}/try`, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': words.length, origin: front.url, 'x-reel-place': 'anywhere', connection: 'close' } }, (res) => { res.resume(); res.on('end', () => ok(res.statusCode)); });
      req.on('error', no);
      req.write(words.slice(0, 9));
      send = () => req.end(words.slice(9));
    });
    slow.catch(() => {});
    await until(() => front.passed.filter(({ path }) => path === '/try').length === 2);
    await front.copy({ WAKES: '4000' });
    assert.ok(await old.heard('stopping', 3000), old.said.join(''));
    await wait(1200);
    assert.equal(old.over, false, 'its own work is handed on, and it waits for them');
    send();
    assert.equal(await slow, 200, 'they have an answer');
  });

  it('hands over a reel begun just as the release came, before whoever asked for it is answered', async () => {
    const front = await host(), old = await front.copy({ WRITES: '20000', RENEW: '500', LONGEST: '3000', STOP_WRITING: '1500', STOP: '4000' });
    await until(() => old.stopped);
    await front.copy({ WAKES: '60000' });   // it never looks for what was left while this goes on, so it was told
    front.late = (req) => (['/try', '/mcp'].includes(req.url) ? old : null);   // nothing of its own is open there, and nothing of its own will reach it
    const id = await front.ask();
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `the reel is made: ${JSON.stringify(await front.status(id))}`);
    // and one after it, begun or given whole, for as long as the host sends anybody there
    for (const next of [await front.ask('How do I make toast?'), await front.give()]) assert.ok(await until(async () => (await front.status(next)).video === 'ready', 10_000), `${JSON.stringify(await front.status(next))}\n${old.said.join('')}`);
    const began = Date.now();
    await old.replaced();
    assert.ok(Date.now() - began < 3000, 'it goes soon once it is told to, as it has nothing in hand');
  });

  // On 24 December 2026 the host started a second copy of a release that had just been replaced, for somebody it still sent there. That one
  // began after the copy that took over, so it was told it was the newer, and the reel begun there was not finished
  it('hands over what is begun in a copy of the release before that was started after the one that takes over', async () => {
    const front = await host();
    await front.copy({ WAKES: '60000' }, { release: 2 });
    const late = await front.copy({ WRITES: '20000', WAKES: '60000' }, { release: 1, traffic: false });
    front.late = (req) => (['/try', '/mcp'].includes(req.url) ? late : null);
    for (const id of [await front.give(), await front.ask()]) assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `the reel is made: ${JSON.stringify(await front.status(id))}\n${late.said.join('')}`);
  });

  it('keeps what is begun in the copy of an earlier release that the traffic is sent back to', async () => {
    const front = await host(), bad = await front.copy({ RENEW: '500' }, { release: 2 });
    await wait(200);
    const back = await front.copy({ RENEW: '500', WAKES: '300' }, { release: 1 }), id = await front.ask();
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), JSON.stringify(await front.status(id)));
    assert.equal(bad.said.join('').includes('reads'), false, 'made there');
    assert.ok(back.said.join('').includes('reads'));
  });

  it('makes reels again where the traffic comes back to it before the host has stopped it', async () => {
    const front = await host(), first = await front.copy({ WRITES: '20000', RENEW: '500', LONGEST: '1500', STOP_WRITING: '300' });
    await front.ask();
    await front.copy({ WAKES: '60000' });
    assert.ok(await first.heard('replaced: handing on', 4000), first.said.join(''));
    assert.ok(await until(() => first.stopped, 6000));
    front.now = first;
    const id = await front.give();
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `${JSON.stringify(await front.status(id))}\n${first.said.join('')}`);
    assert.ok(first.said.join('').includes('replaced no longer') && first.said.join('').includes('reads'), 'made there');
  });

  it('goes on though one of its requests is lost on the way, as one was at the host on 24 December 2026 with no release near', async () => {
    const front = await host(), copy = await front.copy({ WRITES: '2500', RENEW: '500', LONGEST: '1700' }), slept = copy.stops, before = front.held();   // on a slow computer it has asked itself a few times as it starts
    let lost = 0;
    front.lost = (req) => req.url === AWAKE_PATH && front.held() === before + 3 && ++lost === 1;
    const id = await front.ask();
    assert.ok(await until(async () => (await front.status(id)).video === 'ready', 10_000), `the reel is made: ${JSON.stringify(await front.status(id))}`);
    assert.equal(lost, 1);
    assert.ok(copy.stops <= slept + 1, 'and its processor never stopped before it was');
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

describe('a reel left part read to the copy that takes over', () => {
  // the traffic is sent back to a copy, and brings it a reel before it can tell: it offers it to the site's own address, its own by then, and none takes it (25 Dec 2026)
  it('is made by the one that left it, where none took it and the traffic comes back, whether it was waiting or in hand', async () => {
    const scenes = ['Boil the kettle.', 'Pour it over the tea.'].map((say) => ({ title: 'Tea', caption: say, say, picture: { type: 'big', text: 'TEA' } })), said = [], offered = [];
    let goOn, hold = true;
    const held = new Promise((ok) => { goOn = ok; }), reading = [], store = new DiskStore(join(tmp, 'back-again'));
    const reels = new Reels({ store, picture: fakePicture, video: async (_dir, out) => writeFileSync(out, 'mp4'), log: () => {}, record: async (...given) => { reading.push(given); if (hold) await held; return fakeRecord(...given); } });
    const { replaced, restored } = leaving({ reels, log: (line) => said.push(line), exit: () => {}, tally: { flush: async () => {}, stop: async () => {} }, server: { finish: async () => 0, goOn: () => {}, close: () => {} },
      keepAwake: { open: new Set(), during: (_, work) => work, stop: () => {} }, handover: { give: async ({ left }) => { offered.push(...left); return false; } } });
    const give = () => reels.create({ format: 'pixelreel/1', title: 'Tea', scenes }), inHand = await give();
    assert.ok(await until(() => reading.length === 1));
    await replaced();
    const waiting = await give();
    await reels.passed();
    assert.deepEqual([...offered].sort(), [inHand.id, waiting.id].sort());
    assert.ok(await until(() => said.filter((line) => line.includes('none took it')).length === 2));
    hold = false;
    restored();
    goOn();
    for (const { id } of [waiting, inHand]) assert.ok(await until(async () => (await reels.status(id)).state === 'ready', 2000), JSON.stringify(await reels.status(id)));
  });

  it('is that one\'s alone: nothing the first still does with it, or fails at, touches the reel or its mark', async () => {
    const store = new DiskStore(join(tmp, 'left')), scenes = ['Boil the kettle.', 'Pour it over the tea.'].map((say) => ({ title: 'Tea', caption: say, say, picture: { type: 'big', text: 'TEA' } }));
    for (const ends of [fakeRecord, async () => { throw new Error('the voice was stopped'); }]) {
      /** A copy whose voice waits to be let go on, and then does `reads`. */
      const copy = (reads) => {
        const it = { kept: [] }, told = new Promise((ok) => { it.goOn = ok; });
        it.reading = new Promise((ok) => { it.reels = new Reels({ store: Object.assign(new DiskStore(join(tmp, 'left')), { put: (key, bytes) => { it.kept.push(key); return store.put(key, bytes); } }), picture: fakePicture, record: async (...given) => { ok(); await told; await reads(...given); }, video: async (_dir, out) => writeFileSync(out, 'an mp4') }); });
        return it;
      };
      const first = copy(ends), second = copy(fakeRecord), { id } = await first.reels.create({ format: 'pixelreel/1', title: 'Tea', scenes });
      await first.reading;
      first.reels.stop((left) => second.reels.pickUp(left));
      await first.reels.letGo();
      await first.reels.passed();
      await second.reading;
      const before = String(await store.get(`reels/${id}/status.json`));
      first.kept.length = 0;
      first.goOn();
      await first.reels.idle();
      assert.deepEqual(first.kept.filter((key) => key.includes(id)), [], 'not a line it had read');
      assert.equal(String(await store.get(`reels/${id}/status.json`)), before, 'as the second left it');
      assert.deepEqual(await store.list('making'), [`making/${id}`], 'and marked as being made still, so that it is found if the second is cut short');
      second.goOn();
      await second.reels.idle();
      assert.equal((await second.reels.status(id)).video, 'ready');
      assert.deepEqual(await store.list('making'), []);
    }
  });
});

describe('a reel whose voice is done as another copy takes over', () => {
  it('is left to that one once it is written down that its video is due, however slow that is', async () => {
    const store = new DiskStore(join(tmp, 'slow')), scenes = ['Boil the kettle.', 'Pour it over the tea.'].map((say) => ({ title: 'Tea', caption: say, say, picture: { type: 'big', text: 'TEA' } }));
    let read, reading;
    const told = new Promise((ok) => { read = ok; }), begun = new Promise((ok) => { reading = ok; });
    const slow = Object.assign(new DiskStore(join(tmp, 'slow')), { put: async (key, bytes) => { await wait(200); return store.put(key, bytes); } }), video = async (_dir, out) => writeFileSync(out, 'an mp4');
    const first = new Reels({ store: slow, picture: fakePicture, record: async (...given) => { reading(); await told; await fakeRecord(...given); }, video }), second = new Reels({ store, picture: fakePicture, record: fakeRecord, video });
    const { id } = await first.create({ format: 'pixelreel/1', title: 'Tea', scenes });
    await begun;
    const done = first.stop((left) => second.pickUp(left));
    read();
    await done;
    await first.passed();
    await second.idle();
    assert.equal((await second.status(id)).video, 'ready');
  });
});

describe('which copy has the place of which', () => {
  it('is said by when each began, and by its release where a late one of an earlier release asks', async () => {
    const at = 1_000_000_000, minute = 60_000;
    /** What the copy of release `mine`, begun at `at`, says to one of release `theirs`, begun `later` ms after it. */
    const says = async (mine, theirs, later) => {
      const awake = new KeepAwake({ url: 'http://127.0.0.1:1', now: () => at, revision: mine }), server = createServer((req, res) => awake.answer(req, res, () => {}));
      await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
      try {
        const res = await fetch(`http://127.0.0.1:${server.address().port}${AWAKE_PATH}`, { method: 'POST', headers: { 'x-reel-awake': 'another', 'x-reel-awake-copy': `${at + later} ${theirs}`, connection: 'close' } });
        return res.headers.get('x-reel-awake') === 'newer';
      } finally { server.close(); }
    };
    const [first, second] = ['pixelreel-00009-zzz', 'pixelreel-00010-aaa'];
    assert.equal(await says(second, first, -minute), true, 'the one before it');
    assert.equal(await says(second, first, 9000), true, 'the one before it, started late for somebody the host still sent there');
    assert.equal(await says(first, second, 9000), false, 'one about to take over');
    assert.equal(await says(first, second, -9000), true, 'one the traffic has been taken from, to go back to this');
    assert.equal(await says(second, first, 30 * minute), false, 'an earlier one about to be gone back to');
    assert.equal(await says(second, second, 9000), false, 'a helper beside it');
  });
});

describe('the service itself, started as it is', () => {
  it('loads its voice, and picks up what the copy before left, with nobody there, and then sleeps', async () => {
    const front = await host(), voice = join(tmp, 'voice.sh');
    writeFileSync(voice, `#!/bin/sh\nsleep 3\nexec "${process.execPath}" test/fake-voice.js "$@"\n`, { mode: 0o755 });
    // the half minute it leaves the copy before is made a second, so that the test is not half a minute long
    const hurry = 'const real = globalThis.setTimeout; globalThis.setTimeout = Object.assign((run, ms, ...rest) => real(run, ms === 30000 ? 1000 : ms, ...rest), real);';
    const start = (keep) => front.start('service/main.mjs', { PIXELREEL_DATA: front.store, PIXELREEL_PYTHON: voice, ...(keep ? { PIXELREEL_KEEP_AWAKE: '1' } : {}) }, { answers: '; answering ', args: ['--import', `data:text/javascript,${encodeURIComponent(hurry)}`] });
    const without = await start(false);   // the voice takes three seconds, so that on a busy computer it is not loaded before the processor stops
    assert.ok(await without.silent('is loaded and ready', 4500));
    assert.equal(front.held(), 0);
    const copy = await start(true);
    assert.ok(await copy.heard('is loaded and ready', 9000), copy.said.join(''));
    assert.ok(await copy.heard('after the copy before stopped', 6000), copy.said.join(''));
    assert.ok(await until(() => copy.stopped, 5000));
  });

  it('keeps its voice and its videos off one processor, which is left for visitors, and only where it keeps itself awake', { skip: (!oneFree().length && 'needs taskset') || (!ffmpeg && 'needs ffmpeg') }, async () => {
    const voice = join(tmp, 'quick-voice.sh');
    writeFileSync(voice, `#!/bin/sh\nexec "${process.execPath}" test/fake-voice.js "$@"\n`, { mode: 0o755 });
    // says what it starts, which begins as it would
    const tells = `data:text/javascript,${encodeURIComponent(`
      import child from 'node:child_process';
      import { syncBuiltinESMExports } from 'node:module';
      const { spawn, fork } = child;
      child.spawn = (program, args, ...rest) => { console.log('starts: ' + [program, ...args].join(' ')); return spawn(program, args, ...rest); };
      child.fork = (file, ...rest) => { console.log('starts: ' + file); return fork(file, ...rest); };
      syncBuiltinESMExports();`)}`;
    const started = async (keep) => {
      const front = await host(), copy = await front.start('service/main.mjs', { PIXELREEL_DATA: front.store, PIXELREEL_PYTHON: voice, FAKE_VOICE: 'silence', ...(keep ? { PIXELREEL_KEEP_AWAKE: '1' } : {}) }, { answers: '; answering ', args: ['--import', tells], always: true });
      await front.give();
      assert.ok(await until(() => /starts: .*video-worker/.test(copy.said.join(''))), copy.said.join(''));
      const all = copy.said.join('').split('\n').filter((line) => line.startsWith('starts: '));
      copy.kill();
      return ['--serve', 'video-worker'].map((what) => all.find((line) => line.includes(what)).startsWith(`starts: ${oneFree().join(' ')} `));
    };
    assert.deepEqual(await Promise.all([started(true), started(false)]), [[true, true], [false, false]]);
  });
});

/** What the service asks of others, kept here: Stripe (the pretend one), which takes `slow` ms to answer, and Resend, which takes 600, and keeps what is `received` there, by id. Its database, in memory, takes 100 a call. */
async function outside(slow) {
  const mails = [], received = new Map(), stripe = pretendStripe(), it = { mails, received, stripe, slow };
  const server = createServer(async (req, res) => {
    const [, to, rest] = /^\/(stripe|resend)(\/.*)$/.exec(req.url), body = await new Response(Readable.toWeb(req)).text();
    await wait(to === 'stripe' ? it.slow : 600);
    const [, asked] = /^\/emails\/receiving\/([\w-]+)/.exec(rest ?? '') ?? [];
    if (to === 'resend' && !asked) mails.push(JSON.parse(body));
    const answer = to === 'resend' ? Response.json(asked ? received.get(asked) : { id: 'm' }) : await stripe.fetch(`https://api.stripe.com${rest}`, { method: req.method, headers: req.headers, body });
    res.writeHead(answer.status, { 'content-type': 'application/json' }).end(await answer.text());
  });
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  ends.push(async () => { server.close(); server.closeAllConnections(); });
  it.sent = (to, most = 4000) => until(() => mails.find((mail) => mail.to[0] === to.address && to.about.test(mail.subject)), most);
  it.preload = `data:text/javascript,${encodeURIComponent(`
    import dns from 'node:dns/promises';
    import { syncBuiltinESMExports } from 'node:module';
    import { setTimeout as after } from 'node:timers/promises';
    import { MemoryDb } from '${new URL('../service/db.mjs', import.meta.url)}';
    dns.resolveMx = async () => [{ exchange: 'mail.example.org', priority: 1 }];
    syncBuiltinESMExports();
    for (const name of ['get', 'create', 'put', 'add', 'remove']) {
      const real = MemoryDb.prototype[name];
      MemoryDb.prototype[name] = async function (...given) { await after(50); const did = await real.apply(this, given); await after(50); return did; };
    }
    // the half minute it leaves the copy before is made a tenth of a second
    const timer = globalThis.setTimeout;
    globalThis.setTimeout = Object.assign((run, ms, ...rest) => timer(run, ms === 30000 ? 100 : ms, ...rest), timer);
    const real = globalThis.fetch;
    globalThis.fetch = (url, how) => {
      const [, to, rest] = /^https:\\/\\/(?:api\\.(stripe|resend)|challenges\\.cloudflare)\\.com(.*)$/.exec(String(url)) ?? [];
      if (to) return real('http://127.0.0.1:${server.address().port}/' + to + rest, how);
      return rest ? Promise.resolve(Response.json({ success: true, hostname: '127.0.0.1' })) : real(url, how);
    };`)}`;
  return it;
}

describe('what the service does once it has answered, with sign-in and payments on', { concurrency: true }, () => {
  /** The service itself (main.mjs) behind the host, and Jo, not signed in yet. */
  async function shop({ keep = true, slow = 80, more = {} } = {}) {
    const front = await host(), others = await outside(slow), jo = { address: 'jo@example.org' };
    const copy = await front.start('service/main.mjs', {
      PIXELREEL_DATA: front.store, PIXELREEL_WARM_VOICE: '0', PIXELREEL_TRY: '1', ANTHROPIC_API_KEY: 'none', ANTHROPIC_BASE_URL: 'http://127.0.0.1:9', ...(keep ? { PIXELREEL_KEEP_AWAKE: '1' } : {}),
      PIXELREEL_RESEND_KEY: 're_pretend', PIXELREEL_SIGN_IN_FROM: 'Pixel Reel <in@example.org>', PIXELREEL_BOTTLE_MAIL_FROM: 'Pixel Reel <notes@example.org>', PIXELREEL_BOTTLE_REPLY_TO: 'owner@example.org',
      PIXELREEL_DOOR: '1', PIXELREEL_DOOR_DB: 'memory', PIXELREEL_DOOR_SECRET: 's'.repeat(40), PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'the site\'s own',
      PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day', PIXELREEL_REELS_PLAN_FREE: '2/month', PIXELREEL_STOP: '50',
      PIXELREEL_TILL: '1', PIXELREEL_STRIPE_KEY: 'sk_test_pretend', PIXELREEL_STRIPE_HOOK: 'whsec_pretend', PIXELREEL_PLANS: 'small: Small, 3, £1, $2; big: Big, 9, £4, $6', PIXELREEL_SELLER: 'A Seller', PIXELREEL_SELLER_EMAIL: 'seller@example.org', ...more
    }, { answers: '; answering ', args: ['--import', others.preload] });
    const ask = (path, { body = null, headers = {} } = {}) => fetch(`${front.url}${path}`, {
      method: body === null ? 'GET' : 'POST', redirect: 'manual', ...(body === null ? {} : { body: typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body) }),
      headers: { origin: front.url, 'content-type': 'application/json', 'x-reel-place': 'GB', connection: 'close', ...(jo.cookie ? { cookie: jo.cookie } : {}), ...headers }
    });
    /** Stripe's messages come here, each noted with whether the account stood right by the time it was answered. */
    const heard = [];
    others.stripe.hook = async (raw, signature) => { const res = await ask('/account/stripe', { body: raw, headers: { 'stripe-signature': signature } }); heard.push({ status: res.status, said: copy.said.join('') }); };
    const signIn = async () => {
      assert.equal((await ask('/account/email', { body: { email: jo.address, check: 'a-check' } })).status, 200);
      const number = /\b\d{6}\b/.exec(others.mails.find((mail) => mail.to[0] === jo.address)?.text ?? '')?.[0];
      assert.ok(number, `its number has gone by the time the page is told so: ${copy.said.join('')}`);
      const res = await ask('/account/in', { body: { email: jo.address, number } });
      assert.equal(res.status, 200);
      jo.cookie = res.headers.getSetCookie().map((line) => line.split(';')[0]).join('; ');
    };
    /** Jo presses Pay for the small plan, and pays on Stripe's page: the subscription. */
    const pay = async () => {
      const { go } = await (await ask('/account/plan/start', { body: { plan: 'small', amount: 100, currency: 'gbp' } })).json();
      assert.ok(go, copy.said.join(''));
      return others.stripe.pay(go.split('/').at(-1));
    };
    return { front, copy, ...others, others, ask, heard, signIn, pay, email: (about, most) => others.sent({ address: jo.address, about }, most), owner: (about) => others.sent({ address: 'owner@example.org', about }), asleep: (most = 5000) => until(() => copy.stopped, most) };
  }

  it('leaves the welcome email unsent once they have their answer, as it was', async () => {
    const { signIn, mails } = await shop({ keep: false });
    await signIn();
    await wait(2500);
    assert.ok(!mails.some(({ subject }) => /^You're in/.test(subject)));
  });

  it('sends the number to sign in with before it says so, and the welcome after, and then sleeps', async () => {
    const { signIn, email, asleep } = await shop();
    await signIn();
    assert.ok(await email(/^You're in/));
    assert.ok(await asleep());
  });

  it('unlocks what somebody paid before it answers Stripe, and sends every email about their money, with nobody on the site', async () => {
    const { signIn, pay, email, owner, asleep, heard, stripe, ask, copy, mails } = await shop();
    await signIn();
    const sub = await pay();   // and they shut the page: Stripe's messages are all that comes
    assert.ok(await until(() => heard.length));
    assert.equal(heard[0].status, 200);
    assert.match(heard[0].said, /till: small is on/, 'theirs by the time Stripe has its answer');
    assert.ok(await email(/paid|receipt|yours/i), JSON.stringify(mails.map((mail) => mail.subject)));
    await stripe.telling;
    assert.ok(await asleep());
    const about = () => mails.filter((mail) => mail.to[0] === 'jo@example.org').length, before = about();
    // a card refused for the next month
    stripe.customers.get(sub.customer).card = 'refused';
    await stripe.monthEnds(sub);
    await stripe.monthPaid(sub);
    assert.ok(await until(() => about() === before + 1), copy.said.join(''));
    assert.match(copy.said.join(''), /small is late, and was on/);
    assert.ok(await asleep());
    // ended, as when its owner gives the money back at Stripe
    Object.assign(sub, { status: 'canceled', ended_at: Math.floor(Date.now() / 1000), cancellation_details: { reason: 'cancellation_requested' } });
    await stripe.tell('customer.subscription.deleted', sub);
    assert.match(heard.at(-1).said, /small is over, and was late/);
    assert.ok(await until(() => about() === before + 2), copy.said.join(''));
    assert.ok(await asleep());
    // and one paid for by an account that is not there: ended, and the owner told
    const stray = { ...structuredClone(sub), id: 'sub_stray', status: 'active', ended_at: null, metadata: { ...sub.metadata, account: 'A'.repeat(32) } };
    stripe.subs.set(stray.id, stray);
    await stripe.tell('customer.subscription.created', stray);
    assert.ok(await owner(/may want its money back/), copy.said.join(''));
    assert.ok(await asleep());
    // whoever answers one of them is heard: each says a reply goes to the address it gives for questions, and not to the one it is from
    const theirs = mails.filter((mail) => mail.to[0] === 'jo@example.org');
    assert.ok(theirs.length >= 4 && theirs.every(({ reply_to: reply }) => String(reply) === 'seller@example.org'), JSON.stringify(theirs.map(({ subject, from, reply_to: reply }) => [subject, from, reply])));
    assert.equal((await (await ask('/account')).json()).signedIn, true);
  });

  it('has somebody who answers the email that says they paid be heard: it is in the inbox that is read, and an answer to it goes to them', async () => {
    const hook = `whsec_${Buffer.from('a secret made up for these tests').toString('base64')}`;
    const { signIn, pay, email, mails, received, ask, copy } = await shop({ more: { PIXELREEL_HELLO_KEY: 're_reads', PIXELREEL_HELLO_HOOK: hook, PIXELREEL_HELLO_TO: 'keeper@inbox.example', PIXELREEL_SELLER_EMAIL: 'hello@127.0.0.1' } });
    await signIn();
    await pay();
    const theirs = await email(/You paid/);
    assert.deepEqual([theirs.from, theirs.reply_to], ['Pixel Reel <in@example.org>', ['hello@127.0.0.1']], copy.said.join(''));
    // as mail programs send it, to where it says a reply goes, or as one did that was sent before it said so, to whom it is from
    for (const to of [...theirs.reply_to, theirs.from]) {
      const id = `reply-${received.size}`, text = `I changed my mind. May I have it back? (${id})`, subject = `Re: ${theirs.subject}`, at = String(Math.floor(Date.now() / 1000));
      received.set(id, { id, from: 'jo@example.org', to: [to], subject, text, html: null, headers: { from: 'Jo <jo@example.org>', 'in-reply-to': '<theirs@example.org>' }, attachments: [] });
      const body = JSON.stringify({ type: 'email.received', data: { email_id: id, from: 'jo@example.org', to: [to], subject } });
      const signed = createHmac('sha256', Buffer.from(hook.slice(6), 'base64')).update(`${id}.${at}.${body}`).digest('base64');
      assert.equal((await ask(HELLO_PATH, { body, headers: { 'svix-id': id, 'svix-timestamp': at, 'svix-signature': `v1,${signed}` } })).status, 200);
      const read = await until(() => mails.find((mail) => mail.to[0] === 'keeper@inbox.example' && mail.text.includes(id)));
      assert.ok(read, `what was written to ${to} was read by nobody: ${copy.said.join('')}`);
      assert.deepEqual([read.subject, read.text, read.reply_to], [subject, text, ['jo@example.org']]);
    }
  });

  it('finishes asking Stripe what somebody paid though their page was answered first, as Stripe was slow', async () => {
    const paid = async (keep) => {
      const { signIn, pay, others, stripe, ask, copy, email, asleep } = await shop({ keep });
      await signIn();
      stripe.hook = null;   // no message ever comes
      await pay();
      others.slow = 1300;
      assert.equal((await ask('/account')).status, 200);
      assert.doesNotMatch(copy.said.join(''), /small is on/, 'they are answered before Stripe has said it all');
      return { on: keep ? await copy.heard('till: small is on', 5000) : !(await copy.silent('till: small is on', 5000)), email: keep && await email(/paid|receipt|yours/i), asleep: await asleep() };
    };
    const [without, held] = await Promise.all([paid(false), paid(true)]);
    assert.equal(without.on, false, 'as it was, what they paid for waits for the next visitor');
    assert.ok(held.on && held.email && held.asleep);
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

  it('asks again at once as somebody is answered, where its last request went to the copy before it', async () => {
    // a new copy's first request may come before the traffic does. Were it to wait its second out, whoever came meanwhile would be answered and gone, and its processor stopped
    let asked = 0, open = null;
    const { awake, url } = await site({ again: 5000, fetch: (to, how) => (++asked === 1 ? Promise.resolve(new Response('', { status: 404 })) : fetch(to, how)) });
    const work = awake.during('the voice loading', wait(1500));
    await until(() => asked === 1);
    await wait(50);
    const end = awake.answers.delete.bind(awake.answers);
    awake.answers.delete = (res) => { open ??= awake.open.size; return end(res); };
    const began = Date.now();
    assert.equal(await (await fetch(url)).text(), 'hello');
    assert.equal(open, 1, 'its own request is open before they have their answer');
    assert.ok(Date.now() - began < 700, 'which they hardly wait for');
    await work;
  });

  it('and where that has no answer yet, as the copy before is busy or has no processor: else it slept a second later, with a reel begun', async () => {
    let asked = 0, open = null;
    const { awake, url } = await site({ fetch: (to, how) => (++asked === 1 ? new Promise(() => {}) : fetch(to, how)) });
    const work = awake.during('the voice loading', wait(1500));
    await until(() => asked === 1);
    const end = awake.answers.delete.bind(awake.answers);
    awake.answers.delete = (res) => { open ??= awake.open.size; return end(res); };
    assert.equal(await (await fetch(url)).text(), 'hello');
    assert.equal(open, 1, 'its own request is open before they have their answer');
    assert.equal(asked, 2);
    await work;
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

  it('answers whatever is asked for as an address, and is there for whoever asks next', async () => {
    // asked as they are, by nothing that tidies them first, as fetch and a browser do
    const { url } = await site(), { port } = new URL(url);
    const ask = (method, path) => new Promise((ok, no) => {
      const req = request({ host: '127.0.0.1', port, method, path, timeout: 5000 }, (res) => { res.resume(); res.on('end', () => ok(res.statusCode)); });
      req.on('error', no).on('timeout', () => req.destroy(new Error(`no answer to ${path}`))).end();
    });
    for (const path of ['//', '///', '//?a=b', '//[', '/\\', '/%', '/%zz', '/r/%E0%A4%A', '/r/%', '/%00', '/?q=%']) {
      for (const method of ['GET', 'HEAD', 'POST']) { const said = await ask(method, path); assert.ok(said >= 200 && said < 500, `${method} ${path}: ${said}`); }
    }
    assert.equal(await ask('GET', '/healthz'), 200);
  });

  it('holds nothing for anybody else', async () => {
    const { awake, url } = await site();
    for (const headers of [{}, { 'x-reel-awake': 'a guess' }]) assert.equal((await fetch(url + AWAKE_PATH, { method: 'POST', headers })).status, 404);
    assert.equal(awake.open.size, 0);
  });

  it('holds nothing where the service is only asked whether it is up, and as ever for whoever comes next', async () => {
    const port = await freePort(), url = `http://127.0.0.1:${port}`;
    let asked = 0, looks = 0;
    const awake = new KeepAwake({ url, linger: 30, again: 40, fetch: (...how) => { asked++; return fetch(...how); } });
    const server = createService({ reels: new Reels({ store: new DiskStore(join(tmp, 'only-up')), record: fakeRecord }), baseUrl: url, keepAwake: awake, refresh: { look() { looks++; return wait(200); } } });
    await new Promise((ok) => { server.listen(port, '127.0.0.1', ok); });
    awake.start();
    ends.push(async () => { awake.stop(); server.close(); server.closeAllConnections(); });
    await wait(100);
    assert.ok(await until(() => !awake.holding && !awake.open.size && !awake.work.size), 'what it does as it starts is done');
    const began = asked;
    for (let n = 0; n < 3; n++) assert.equal(await (await fetch(`${url}/health`)).text(), 'ok');
    await wait(100);
    assert.deepEqual({ asked, looks, left: awake.work.size, holding: awake.holding }, { asked: began, looks: 0, left: 0, holding: null });
    await (await fetch(`${url}/no-such-page`)).text();
    assert.equal(looks, 1, 'the first of them sets going what waited');
    assert.ok(await until(() => asked > began), 'and it is held for');
    assert.ok(await until(() => !awake.holding && !awake.open.size));
    let done;
    awake.during('a reel', new Promise((ok) => { done = ok; }));
    assert.ok(await until(() => awake.open.size));
    assert.equal((await fetch(`${url}/health`)).status, 200);
    assert.ok(awake.holding && awake.open.size, 'nor does it let go of what is going on');
    done();
    assert.ok(await until(() => !awake.holding && !awake.open.size));
  });

  it('holds nothing through an hour after somebody left, with only a timer asking whether it is up, and soon says nothing of itself either', async () => {
    const port = await freePort(), url = `http://127.0.0.1:${port}`, clock = { at: Date.now() }, now = () => clock.at, writes = [], left = 20 * 60_000;
    let asked = 0;
    const awake = new KeepAwake({ url, now, linger: 30, again: 40, fetch: (...how) => { asked++; return fetch(...how); } });
    const store = new DiskStore(join(tmp, 'an-hour')), put = store.put.bind(store);
    store.put = (key, data) => { if (/^counts\/.*\.json$/.test(key)) writes.push(clock.at); return put(key, data); };
    const tally = new Tally({ store, now, during: awake.during, alone: () => awake.alone, lookMs: 5, writeMs: 1 });
    await tally.load();
    const server = createService({ reels: new Reels({ store, record: fakeRecord }), baseUrl: url, keepAwake: awake });
    await new Promise((ok) => { server.listen(port, '127.0.0.1', ok); });
    awake.start();
    ends.push(async () => { tally.close(); awake.stop(); server.close(); server.closeAllConnections(); });
    await (await fetch(`${url}/no-such-page`)).text();
    tally.counter('somebody').add();
    assert.ok(await until(() => writes.length && !awake.holding && !awake.open.size && !awake.work.size), 'what they did is kept');
    const from = clock.at, began = asked;
    for (let n = 0; n < 12; n++) {
      clock.at += 5 * 60_000 + 1000;
      assert.equal(await (await fetch(`${url}/health`)).text(), 'ok');
      await wait(60);
    }
    assert.equal(asked, began, 'not one request of its own, each of which is paid for');
    assert.ok(writes.some((at) => at > from), 'it says for a while that it is still running');
    assert.deepEqual(writes.filter((at) => at > from + left + 6 * 60_000).map((at) => Math.round((at - from) / 60_000)), [], 'and the timer does not keep that going, as it is nobody');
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

  it('takes a timer that only asks whether it is up for nobody', async () => {
    const { awake, asked, url } = await site({ most: 300 });
    assert.equal(awake.alone, false);
    for (let n = 0; n < 8; n++) { await (await fetch(`${url}/health`)).text(); await wait(60); }
    assert.equal(awake.alone, true, 'however often it asks');
    const before = asked.length;
    await awake.during('a look now and then', wait(60));
    assert.equal(asked.length, before, 'and nothing is held for');
    await (await fetch(url)).text();
    assert.equal(awake.alone, false, 'until somebody comes');
    await awake.during('work', wait(60));
    assert.ok(asked.length > before);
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
