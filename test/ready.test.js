import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { reelMakers } from '../service/makers.mjs';
import { Reels } from '../service/reels.mjs';
import { keyOf } from '../service/saved.mjs';
import { createService, makerPrint } from '../service/server.mjs';
import { DiskStore, S3Store } from '../service/store.mjs';
import { CALL_MS, callOf, checkLogin, loginAsker, loginClient, loginPlan, loginSettings, newMeter, oneTurn, readCall, weeklyOf } from '../scripts/claude-login.mjs';
import { imageEnv, liveSide, main, parseArgs, SplitStore } from '../scripts/ready.mjs';
import { fakeS3 } from './fake-s3.js';
import { EIGHT, fakeClaude, fakeHome, fakePicture, fakeRecord, fakeVideo, TRY_MORE, TRY_ONE, written } from './ready-fakes.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-ready-test-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const home = (plan) => fakeHome(tmp, plan);

/** The service as it runs live, with its store in a bucket, and a writer that never asks Claude: it must never be asked. */
async function liveService(env = {}) {
  const bucket = await fakeS3();
  after(() => bucket.close());
  const live = new S3Store(bucket.options);
  const never = () => ({ messages: { create: () => { throw new Error('the service asked Claude') } }, beta: { messages: { create: () => { throw new Error('the service asked Claude') }, stream: () => { throw new Error('the service asked Claude') } } } });
  const { pictures, critic, facts, bank, swapper, matcher, picker, drawer, writer } = await reelMakers({ PIXELREEL_TRY: '1', ...env }, { store: live, client: never });
  const reels = new Reels({ store: live, record: fakeRecord, video: fakeVideo, picture: fakePicture, pictures, critic, facts, bank, swapper, matcher, picker, drawer });
  const server = createService({ reels, baseUrl: 'https://reels.example', writer, kept: { typed: true, examples: EIGHT } });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  after(() => { server.close(); server.closeAllConnections(); });
  return { bucket, live, reels, writer, server, site: `http://127.0.0.1:${server.address().port}` };
}

const run = (argv, { live, ...more }) => {
  const said = [];
  const done = main(argv, { out: (line) => said.push(line), side: () => ({ env: { PIXELREEL_TRY: '1' }, live }), voice: () => true, record: fakeRecord, video: fakeVideo, picture: fakePicture, wait: () => new Promise((ok) => { setTimeout(ok, 30); }), every: 2, patience: 20_000, examples: EIGHT, ...more });
  return { said, done };
};

describe('npm run ready', () => {
  it('makes the things to try on the login, and keeps each in the live store where the service looks', async () => {
    const { bucket, live, reels, writer, server, site } = await liveService();
    const print = server.saved.print;
    assert.equal(print, makerPrint(writer, reels), 'the print of the service\'s writer, drawer, critic, matcher and picker');
    const claude = fakeClaude();
    const { said, done } = run(['make', '--site', site, TRY_MORE[0], TRY_MORE[1]], { live, home: home(), run: claude.run });
    assert.equal(await done, 0, said.join('\n'));

    // the login was checked, and said so, before the first reel's call
    const check = said.findIndex((line) => line.startsWith('Claude: '));
    assert.equal(said[check], 'Claude: the login through claude -p, key source none, Max plan (default_claude_max), weekly use 30% (stops at 90%)');
    assert.ok(said.findIndex((line) => line.startsWith('making 2: ')) > check);
    assert.equal(claude.calls[0].system, 'Reply with the one word ok.');
    // every call was claude -p on the login's own folder, with no key, and the writer and the critic were each asked
    for (const call of claude.calls) {
      assert.equal(call.env.ANTHROPIC_API_KEY, undefined);
      assert.ok(call.env.CLAUDE_CONFIG_DIR.startsWith(tmpdir()));
      assert.deepEqual(call.args.slice(0, 2), ['-p', '--model']);
      assert.ok(call.args.includes('--strict-mcp-config') && call.args.includes('--no-session-persistence'));
    }
    assert.equal(claude.calls.filter((call) => call.system.startsWith('You write pixel reels')).length, 2);
    assert.equal(claude.calls.filter((call) => call.system.startsWith('You are the critic')).length, 2);
    assert.equal(claude.calls.filter((call) => call.system.startsWith('A short explainer video shows things on a little stage')).length, 2, 'Claude Haiku chose the pictures that fit each');
    assert.match(said.at(-2), /^made and kept 2 of 2, with 11 Claude calls, every one on the login \(key sources: none\); weekly use now 30%$/);

    // the live store has each under saved/, and nothing else of the making: no reel, no day book
    const keys = [...bucket.objects.keys()].sort();
    const day = new Date().toISOString().slice(0, 10);
    assert.deepEqual(keys.filter((key) => !key.startsWith('saved/')), []);
    assert.deepEqual(JSON.parse(bucket.objects.get(`saved/made/${day}.json`)), { made: 2 });
    for (const question of [TRY_MORE[0], TRY_MORE[1]]) {
      const entry = JSON.parse(bucket.objects.get(`saved/${keyOf(question)}/entry.json`));
      assert.deepEqual([entry.key, entry.print, entry.example, entry.question, entry.title, entry.scenes], [keyOf(question), print, true, question, question.replace(/\?$/, ''), 2]);
      assert.deepEqual(keys.filter((key) => key.startsWith(`saved/${entry.key}/${entry.at}/`)).map((key) => key.slice(`saved/${entry.key}/${entry.at}/`.length)),
        ['audio/clip0.mp3', 'audio/clip1.mp3', 'audio/manifest.json', 'link-2.png', 'reel.json', 'video.mp4']);
    }
    assert.match(said.at(-1), new RegExp(`^${site.replace(/[.]/g, '\\.')}/version: 2 of 8 kept ready$`));

    // and the service hands them out at the next press, ready at once, asking Claude nothing
    for (const question of [TRY_MORE[0], 'why is the sea salty']) {
      const res = await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [question] }) });
      assert.equal(res.status, 200);
      const play = await (await fetch(`${site}/r/${(await res.json()).id}/play.json`)).json();
      assert.deepEqual([play.state, play.title, play.clips.length], ['ready', 'Why is the sea salty', 2]);
    }
    // once all are made, another run asks Claude nothing at all
    const rest = fakeClaude();
    const second = run(['make', '--site', site], { live, home: home(), run: rest.run });
    assert.equal(await second.done, 0, second.said.join('\n'));
    assert.equal(rest.calls.filter((call) => call.system.startsWith('You write pixel reels')).length, 6);
    const third = fakeClaude();
    const last = run(['make', '--site', site], { live, home: home(), run: third.run });
    assert.equal(await last.done, 0);
    assert.equal(third.calls.length, 0);
    assert.equal(last.said.at(-1), 'nothing to make: each is kept ready by the reel maker as it is');
    assert.deepEqual((await (await fetch(`${site}/version`)).json()).kept, { ready: 8, of: 8, print });
  });

  it('says which are kept ready, asking Claude nothing', async () => {
    const { live, site, server } = await liveService();
    const claude = fakeClaude();
    await run(['make', '--site', site, TRY_ONE[0]], { live, home: home(), run: claude.run }).done;
    // and one kept only because somebody typed it, which npm run ready makes as a thing to try, at High
    await live.put(`saved/${keyOf(TRY_ONE[2])}/entry.json`, JSON.stringify({ key: keyOf(TRY_ONE[2]), at: '1', print: server.saved.print, made: '2026-12-14T10:00:00.000Z', question: 'why is yawning catching' }));
    const quiet = fakeClaude();
    const { said, done } = run(['--site', site], { live, home: home(), run: quiet.run });
    assert.equal(await done, 0);
    assert.equal(quiet.calls.length, 0);
    const at = said.findIndex((line) => line.startsWith(site));
    assert.deepEqual(said.slice(at, at + 5), [
      `${site} (commit unknown): 1 of 8 things to try kept ready by its reel maker, ${server.saved.print}`,
      `this checkout's reel maker: ${server.saved.print}, the same`,
      `  ready  ${TRY_ONE[0]}`,
      `  none   ${TRY_ONE[1]} (none kept: a press of it is written as anything typed is)`,
      `  none   ${TRY_ONE[2]} (kept only as a question typed 2026-12-14: it is given as one typed is)`
    ]);
    assert.equal(said.length, at + 10, 'and a line for each of the rest, and nothing more');
  });

  it('makes them on a day whose makings are past any cap: a remake never waits for tomorrow', async () => {
    const { bucket, live, site } = await liveService();
    const day = new Date().toISOString().slice(0, 10);
    await live.put(`saved/made/${day}.json`, JSON.stringify({ made: 16, typed: 3 }));
    const claude = fakeClaude();
    const { said, done } = run(['make', '--site', site, TRY_MORE[0]], { live, home: home(), run: claude.run });
    assert.equal(await done, 0, said.join('\n'));
    assert.ok(bucket.objects.has(`saved/${keyOf(TRY_MORE[0])}/entry.json`));
    assert.deepEqual(JSON.parse(bucket.objects.get(`saved/made/${day}.json`)), { made: 17, typed: 3 }, 'still counted, and the typed count left as it was');
  });

  it('makes nothing for a service whose reel maker is another, asking Claude nothing', async () => {
    const { bucket, live, site } = await liveService({ PIXELREEL_CRITIC_MODEL: 'claude-opus-5-5' });
    const claude = fakeClaude();
    const { said, done } = run(['make', '--site', site], { live, home: home(), run: claude.run });
    assert.equal(await done, 1);
    assert.match(said.at(-1), /^STOP: this checkout makes reels another way from .*'s, so any it made would count as made by the reel maker as it was/);
    assert.equal(claude.calls.length, 0);
    assert.equal(bucket.objects.size, 0);
  });

  it('makes nothing unless the login is on the Max plan, uses no key, and has the week\'s use to spare', async () => {
    const { bucket, live, site } = await liveService();
    for (const [why, options, says] of [
      ['another plan', { home: home('pro'), run: fakeClaude().run }, 'the login is on the pro plan, not Max'],
      ['a key', { home: home(), run: fakeClaude({ keySource: 'ANTHROPIC_API_KEY' }).run }, 'the check\'s call failed: a Claude call used an API key (key source ANTHROPIC_API_KEY), not the login: nothing more is asked'],
      ['the week nearly used', { home: home(), run: fakeClaude({ weekly: () => 0.91 }).run }, 'the login\'s weekly use is 91%, past 90%'],
      ['the week not known', { home: home(), run: fakeClaude({ weekly: () => null }).run }, 'the check\'s call did not say how much of the weekly use is used'],
      ['no login', { home: join(tmp, 'nobody'), run: fakeClaude().run }, `there is no Claude login on this machine (${join(tmp, 'nobody', '.credentials.json')}): sign in with claude first`]
    ]) {
      const { said, done } = run(['make', '--site', site], { live, ...options });
      assert.equal(await done, 1, why);
      assert.equal(said.at(-1), `STOP: ${says}`, why);
    }
    assert.equal(bucket.objects.size, 0);
  });

  it('stops when a call takes the week past 90%: the reel in hand is not kept, and the old one plays on', async () => {
    const { bucket, live, site } = await liveService();
    const claude = fakeClaude({ weekly: (n) => (n >= 3 ? 0.92 : 0.5) });   // the check, Claude Haiku's choice of pictures, then the first writer's call passes it
    const { said, done } = run(['make', '--site', site], { live, home: home(), run: claude.run });
    assert.equal(await done, 1);
    assert.ok(said.includes('stopped: the login\'s weekly use is 92%, past 90%: nothing more is asked'), said.join('\n'));
    assert.ok(said.some((line) => line.endsWith(`saved: "${TRY_ONE[0]}" could not be made ready: its facts could not be checked`)), said.join('\n'));
    assert.equal(claude.calls.length, 3, 'the critic was never asked, nor any other reel written');
    assert.deepEqual([...bucket.objects.keys()].filter((key) => key.endsWith('entry.json')), []);
  });

  it('goes on to the share of the week it is given', async () => {
    const { live, site } = await liveService();
    const { said, done } = run(['make', '--site', site, '--weekly', '0.99', TRY_ONE[0]], { live, home: home(), run: fakeClaude({ weekly: () => 0.95 }).run });
    assert.equal(await done, 0, said.join('\n'));
    assert.ok(said.some((line) => line.endsWith('weekly use 95% (stops at 99%)')), said.join('\n'));
  });

  it('stops before the next reel once a deploy has given the site another reel maker', async () => {
    // all of them take hours, long enough for a deploy to land part way: the rest would be out of date as they were kept
    const { bucket, live, site, server } = await liveService();
    let asked = 0;
    const deployed = async (url, options) => (++asked < 3 ? fetch(url, options) : { ok: true, json: async () => ({ commit: 'abc1234', kept: { ready: 0, of: 8, print: 'another' } }) });
    const claude = fakeClaude();
    const { said, done } = run(['make', '--site', site], { live, home: home(), run: claude.run, fetch: deployed });
    assert.equal(await done, 1);
    assert.ok(said.includes(`stopped: ${site} now has another reel maker (another): run this again from a checkout of the commit it serves`), said.join('\n'));
    assert.equal(claude.calls.filter((call) => call.system.startsWith('You write pixel reels')).length, 1);
    assert.equal((await server.saved.state()).ready, 1, 'the one made before it is kept');
    assert.equal([...bucket.objects.keys()].filter((key) => key.endsWith('entry.json')).length, 1);
  });

  it('stops by itself once its reels are made, whatever its waits still hold', async () => {
    // the drawings and the critic each race a wait ten times the service's (up to fifteen minutes): the first real run
    // made its reel, then sat there until they were up (15 Dec 2026)
    const dir = mkdtempSync(join(tmp, 'exits-'));
    const child = spawn(process.execPath, [fileURLToPath(new URL('./ready-exits.js', import.meta.url)), dir], { stdio: ['ignore', 'pipe', 'pipe'] });
    let said = '';
    child.stdout.on('data', (d) => { said += d; });
    child.stderr.on('data', (d) => { said += d; });
    const code = await new Promise((done) => {
      const late = setTimeout(() => { child.kill(); done('still running a minute on'); }, 60_000);
      child.on('close', (exit) => { clearTimeout(late); done(exit); });
    });
    assert.equal(code, 0, said);
    assert.match(said, /\nmade and kept 1 of 1, with 6 Claude calls, every one on the login \(key sources: none\); weekly use now 30%\n/);
    assert.ok(JSON.parse(readFileSync(join(dir, 'saved', keyOf(TRY_MORE[0]), 'entry.json'), 'utf8')).example);
  });

  it('says what is wrong with what it is asked', () => {
    assert.deepEqual(parseArgs([]), { command: 'status', only: [], site: 'https://pixelreel.pro', data: null, weekly: 0.9 });
    assert.deepEqual(parseArgs(['make', 'Why is the sea salty?', '--site', 'http://localhost:9/']), { command: 'make', only: ['Why is the sea salty?'], site: 'http://localhost:9', data: null, weekly: 0.9 });
    assert.equal(parseArgs(['make', '--weekly', '0.99']).weekly, 0.99);
    for (const odd of ['99', '1', '0', 'most']) assert.match(parseArgs(['make', '--weekly', odd]).problem, /^--weekly is a share of the week/, odd);
    assert.equal(parseArgs(['--data', '/x']).site, `http://localhost:${process.env.PORT || 8787}`);
    assert.deepEqual(parseArgs(['--nope']), { problem: 'there is no option --nope' });
    assert.deepEqual(parseArgs(['--site']), { problem: '--site needs a value' });
    assert.match(parseArgs(['Why?']).problem, /^questions are named only to make them/);
  });
});

describe('a split store', () => {
  it('keeps saved/ in the live store and everything else in the scratch folder', async () => {
    const local = new DiskStore(join(tmp, 'local')), live = new DiskStore(join(tmp, 'live'));
    const split = new SplitStore({ local, live });
    await split.put('saved/k/entry.json', '{}');
    await split.put('reels/abc/status.json', '{}');
    await split.put('savedish/x', 'not saved');
    assert.deepEqual(await live.list('saved'), ['saved/k/entry.json']);
    assert.deepEqual(await live.list('reels'), []);
    assert.deepEqual(await local.list('reels'), ['reels/abc/status.json']);
    assert.equal(String(await local.get('savedish/x')), 'not saved');
    assert.deepEqual(await split.folders('saved'), ['k']);
    await split.remove('saved/k');
    assert.deepEqual(await live.list('saved'), []);
    assert.throws(() => split.list(''), /never of the whole/);
  });
});

describe('Claude on the login', () => {
  it('runs claude -p with no key, in a folder holding only the login', () => {
    const dir = home();
    const settings = loginSettings(dir);
    assert.deepEqual(JSON.parse(readFileSync(join(settings.dir, '.credentials.json'), 'utf8')).claudeAiOauth.subscriptionType, 'max', 'a link to the login');
    const call = callOf({ model: 'claude-haiku-5-5', effort: 'low', messages: [{ role: 'user', content: 'hi' }] }, { settings: settings.dir, system: '/s.txt', env: { PATH: '/bin', ANTHROPIC_API_KEY: 'sk-the-website', ANTHROPIC_AUTH_TOKEN: 't', ANTHROPIC_BASE_URL: 'u' } });
    assert.deepEqual(call.env, { PATH: '/bin', CLAUDE_CONFIG_DIR: settings.dir });
    assert.deepEqual(call.args, ['-p', '--model', 'claude-haiku-5-5', '--system-prompt-file', '/s.txt', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--effort', 'low']);
    assert.deepEqual(JSON.parse(call.input), { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'hi' }] } });
    settings.remove();
    assert.deepEqual(loginPlan(dir), { plan: 'max', tier: 'default_claude_max' });
    assert.equal(loginPlan(join(tmp, 'nobody')), null);
  });

  it('reads what claude -p wrote, and the week\'s use from either way it is said', () => {
    assert.deepEqual(readCall(written('fine', { weekly: 0.21 }), 0).weekly, 0.21);
    assert.equal(readCall(written('fine'), 0).keySource, 'none');
    assert.match(readCall('', 1, 'not signed in').message, /^claude -p failed \(1\): not signed in$/);
    assert.equal(weeklyOf({ rate_limit_info: { rateLimitType: 'seven_day', utilization: 0.4 } }), 0.4);
    assert.equal(weeklyOf({ rate_limit_info: { rateLimitType: 'five_hour', utilization: 0.4 } }), null);
    assert.equal(weeklyOf(null), null);
  });

  it('gives a reply sent back to be mended as one turn, pictures and all', () => {
    const picture = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } };
    assert.deepEqual(oneTurn([{ role: 'user', content: [picture, { type: 'text', text: 'Draw a bee.' }] }, { role: 'assistant', content: 'rows' }, { role: 'user', content: 'Mend it.' }]),
      [picture, { type: 'text', text: 'Draw a bee.' }, { type: 'text', text: '\n\nYou replied:\nrows\n\n' }, { type: 'text', text: 'Mend it.' }]);
  });

  it('answers as the Anthropic client does, streamed or not, and refuses once a call used a key', async () => {
    const meter = newMeter(), claude = fakeClaude();
    const ask = loginAsker({ settings: tmp, meter, run: claude.run });
    const client = loginClient('writer', ask);
    const heard = [];
    const streamed = await client.beta.messages.stream({ model: 'claude-sonnet-5-5', system: [{ type: 'text', text: 'Be brief.' }], messages: [{ role: 'user', content: 'hi' }] }).on('text', (_more, text) => heard.push(text)).finalMessage();
    assert.deepEqual([streamed.content, streamed.usage.input_tokens, streamed.usage.output_tokens, heard], [[{ type: 'text', text: 'ok' }], 15, 20, ['ok']]);
    assert.equal(claude.calls[0].system, 'Be brief.');
    assert.equal((await client.messages.create({ model: 'claude-sonnet-5-5', messages: [{ role: 'user', content: 'hi' }] })).content[0].text, 'ok');
    await assert.rejects(client.messages.countTokens({}), /cannot count tokens/);
    assert.deepEqual([meter.calls, [...meter.keySources], meter.weekly, meter.stopped], [2, ['none'], 0.3, null]);
    ask.remove();

    const keyed = loginAsker({ settings: tmp, meter: newMeter(), run: fakeClaude({ keySource: 'ANTHROPIC_API_KEY' }).run });
    await assert.rejects(loginClient('critic', keyed).messages.create({ model: 'm', messages: [{ role: 'user', content: 'hi' }] }), /used an API key/);
    await assert.rejects(loginClient('critic', keyed).messages.create({ model: 'm', messages: [{ role: 'user', content: 'hi' }] }), /used an API key/);
    keyed.remove();
  });

  it('kills a call after the time it is given', async () => {
    const claude = fakeClaude(), given = [];
    const run = (call, options) => { given.push(options.timeout); return claude.run(call, options); };
    const asks = [loginAsker({ settings: tmp, run }), loginAsker({ settings: tmp, timeout: 40 * 60_000, run })];
    for (const ask of asks) await loginClient('drawer', ask).messages.create({ model: 'm', messages: [{ role: 'user', content: 'hi' }] });
    assert.deepEqual(given, [CALL_MS, 40 * 60_000]);
    assert.equal(CALL_MS, 15 * 60_000);
    for (const ask of asks) ask.remove();
  });

  it('checks the login with one small call', async () => {
    const meter = newMeter(), ask = loginAsker({ settings: tmp, meter, run: fakeClaude({ weekly: () => 0.21 }).run });
    assert.deepEqual(await checkLogin({ ask, home: home() }), { plan: 'max', tier: 'default_claude_max', keySource: 'none', weekly: 0.21, problems: [] });
    ask.remove();
  });
});

describe('the live service\'s settings', () => {
  it('are read with gcloud, its secrets left out, and its bucket reached with its own key', () => {
    const asked = [];
    const gcloud = (args) => {
      asked.push(args);
      if (args[0] === 'secrets') return 'the-secret\r\n';
      return JSON.stringify({ metadata: {}, spec: { template: { metadata: {}, spec: { containers: [{ env: [
        { name: 'PIXELREEL_TRY', value: '1' }, { name: 'PIXELREEL_CRITIC_MODEL', value: 'claude-haiku-5-5' },
        { name: 'PIXELREEL_S3_ENDPOINT', value: 'https://storage.googleapis.com' }, { name: 'PIXELREEL_S3_BUCKET', value: 'the-reels' }, { name: 'PIXELREEL_S3_KEY_ID', value: 'GOOG1' },
        { name: 'ANTHROPIC_API_KEY', valueFrom: { secretKeyRef: { name: 'pixelreel-claude-key', key: 'latest' } } },
        { name: 'PIXELREEL_S3_SECRET', valueFrom: { secretKeyRef: { name: 'pixelreel-s3-secret', key: 'latest' } } }
      ] }] } } } });
    };
    const { env, live } = liveSide({ gcloud, dockerfile: 'ENV PIXELREEL_READY=1 PIXELREEL_CRITIC_MODEL=claude-sonnet-5-5\n' });
    assert.deepEqual(env, { PIXELREEL_READY: '1', PIXELREEL_CRITIC_MODEL: 'claude-haiku-5-5', PIXELREEL_TRY: '1', PIXELREEL_S3_ENDPOINT: 'https://storage.googleapis.com', PIXELREEL_S3_BUCKET: 'the-reels', PIXELREEL_S3_KEY_ID: 'GOOG1' });
    assert.ok(live instanceof S3Store);
    assert.deepEqual([live.bucket, live.accessKey, live.secretKey], ['the-reels', 'GOOG1', 'the-secret']);
    assert.deepEqual(asked, [['run', 'services', 'describe', 'pixelreel', '--region=europe-west1', '--format=json'], ['secrets', 'versions', 'access', 'latest', '--secret=pixelreel-s3-secret']]);
  });

  it('take the image\'s, and the service\'s own over them', () => {
    assert.deepEqual(imageEnv('FROM x\nENV A=1 B_C=two\nRUN y\nENV PIXELREEL_READY=1\n'), { A: '1', B_C: 'two', PIXELREEL_READY: '1' });
    assert.equal(imageEnv(readFileSync(new URL('../Dockerfile', import.meta.url), 'utf8')).PIXELREEL_READY, '1');
  });
});
