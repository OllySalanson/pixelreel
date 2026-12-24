import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BLIND, look, LOOK_AGAIN, PAID, refusals, SAY_AGAIN, watch } from '../scripts/keys.mjs';

const NOW = Date.parse('2026-12-22T14:00:00Z'), HOUR = 3600_000, KEY = 'sk-not-a-real-key-0123456789';

/** Stand-ins for gcloud and the services: `status` by a service's name (200 unless said, or an Error), `log` the live log's lines, `body` what OpenRouter says of its key. */
function world({ status = {}, log = [], body = { data: { limit_remaining: 20 } }, secrets = true } = {}) {
  const asked = { gcloud: 0, urls: [] };
  return {
    asked,
    run: (args) => {
      asked.gcloud++;
      if (args[0] === 'secrets') { if (!secrets) throw new Error(`no way in with ${KEY}`); return `${KEY}\n`; }
      if (log instanceof Error) throw log;
      return JSON.stringify(log.map((textPayload, i) => ({ textPayload, timestamp: new Date(NOW - (i + 1) * 60_000).toISOString() })));
    },
    fetch: async (url) => {
      asked.urls.push(url);
      const paid = PAID.find((one) => one.url === url), so = status[paid.name] ?? 200;
      if (so instanceof Error) throw so;
      return new Response(JSON.stringify(so === 200 ? body : { error: `${KEY} is not a key` }), { status: so });
    }
  };
}
const since = new Date(NOW - HOUR).toISOString();

describe('npm run keys', () => {
  it('says each service that takes its key, and the one that refuses it, and never a key', async () => {
    const all = await look({ ...world({ status: { Claude: 401 } }), since, now: NOW });
    assert.deepEqual(all.map((one) => one.bad), [true, false, false]);
    assert.match(all[0].line, /^Claude REFUSES our key \(401\): .*It wants a new key$/);
    assert.equal(all[1].line, 'OpenRouter takes our key');
    assert.doesNotMatch(JSON.stringify(all), new RegExp(KEY));
  });

  it('finds in the live log what a good key can still be refused for: no credit, a spending limit', async () => {
    const log = ['critic: abc could not look: 400 Your credit balance is too low to access the Anthropic API', 'try: OpenRouter turned the key away (402), so Claude writes every reel for 15 minutes', 'try: OpenRouter turned the key away (402), so ...', 'try: abc handed from one to another'];
    const all = await look({ ...world({ log }), since, now: NOW });
    assert.match(all[0].line, /^Claude takes our key, and turned the live site away 1 time since 2026-12-22 13:00 UTC, the last at 2026-12-22 13:59: look at its credit/);
    assert.match(all[1].line, /^OpenRouter takes our key, and turned the live site away 2 times/);
    assert.equal(all[2].bad, false);
    assert.deepEqual(refusals({ since, run: () => JSON.stringify([{ textPayload: 'abc: Speechify could not read it (Speechify answered 402), so Peter reads it' }, { textPayload: 'abc: Speechify could not read it (no answer in 6 s), so Peter reads it' }]) }), { Speechify: { times: 1, last: null } }, 'a slow answer is no refusal');
  });

  it('asks Google\'s log with nothing it cannot read', () => {
    for (const paid of PAID) assert.doesNotMatch(paid.logged.source, /\\|"/, `${paid.name}: a backslash or a quote in the filter is refused`);
  });

  it('warns of a key that is nearly spent or near its last day', async () => {
    const line = async (data) => (await look({ ...world({ body: { data } }), since, now: NOW }))[1].line;
    assert.equal(await line({ limit_remaining: 1.2 }), 'OpenRouter takes our key, but has $1.20 left to spend');
    assert.equal(await line({ limit_remaining: null, expires_at: '2026-12-26T00:00:00Z' }), "OpenRouter takes our key, but its key's last day is 2026-12-26");
    assert.equal(await line({ limit_remaining: 9, expires_at: '2027-01-15T00:00:00Z' }), 'OpenRouter takes our key');
  });

  it('costs nothing: it asks each service once, for a list or for its own key', async () => {
    const w = world();
    await look({ ...w, since, now: NOW });
    assert.deepEqual(w.asked.urls, PAID.map((paid) => paid.url));
    for (const { url } of PAID) assert.match(url, /\/(models\?limit=1|key|voices\?limit=1)$/);
  });
});

describe('npm run keys -- --watch', () => {
  it('is silent while all is well, and asks nothing again within the hour, however often it is run', async () => {
    const w = world();
    const first = await watch(null, { ...w, now: NOW });
    assert.deepEqual(first.lines, []);
    const asked = w.asked.gcloud;
    for (let minute = 1; minute < 55; minute++) assert.deepEqual(await watch(first.kept, { ...w, now: NOW + minute * 60_000 }), { lines: [], kept: first.kept });
    assert.equal(w.asked.gcloud, asked, 'the brake holds');
    await watch(first.kept, { ...w, now: NOW + LOOK_AGAIN });
    assert.ok(w.asked.gcloud > asked);
  });

  it('says a refused key within the hour, though no visitor came and the log is empty; then every six hours, and once when it is put right', async () => {
    let { kept } = await watch(null, { ...world(), now: NOW });
    const bad = world({ status: { Claude: 401 } }), said = [];
    let at = NOW;
    for (let hour = 1; hour <= 13; hour++) {
      at += HOUR;
      const so = await watch(kept, { ...bad, now: at });
      kept = so.kept;
      if (so.lines.length) said.push([hour, so.lines[0].slice(0, 31)]);
    }
    assert.deepEqual(said, [[1, 'Claude REFUSES our key (401): r'], [7, 'Claude REFUSES our key (401): r'], [13, 'Claude REFUSES our key (401): r']]);
    const right = await watch(kept, { ...world(), now: at + HOUR });
    assert.deepEqual(right.lines, ['Claude takes our key again']);
    assert.deepEqual((await watch(right.kept, { ...world(), now: at + 2 * HOUR })).lines, []);
    assert.equal(SAY_AGAIN, 6 * HOUR);
  });

  it('never calls it put right that the live site has gone quiet, after a refusal only the log knew of', async () => {
    const spent = world({ log: ['critic: abc could not look: 400 Your credit balance is too low to access the Anthropic API'] });
    const first = await watch(null, { ...spent, now: NOW });
    let { kept } = first;
    assert.match(first.lines[0], /^Claude takes our key, and turned the live site away 1 time/);
    // nobody makes a reel for the next hours: the key is taken, the log is empty, and the credit is still spent
    for (let hour = 1; hour <= 7; hour++) {
      const so = await watch(kept, { ...world(), now: NOW + hour * HOUR });
      assert.deepEqual(so.lines, [], `hour ${hour}`);
      kept = so.kept;
    }
    assert.match((await watch(kept, { ...spent, now: NOW + 8 * HOUR })).lines[0], /turned the live site away/, 'and it is said again when it is seen again');
  });

  it('says nothing of an hour with no internet, nor calls a silence well, and speaks up once it has been blind for three', async () => {
    let { kept } = await watch(null, { ...world({ status: { Claude: 401 } }), now: NOW });
    const dark = world({ secrets: false, log: new Error('no internet') });
    const said = [];
    for (let hour = 1; hour <= 4; hour++) {
      const so = await watch(kept, { ...dark, now: NOW + hour * HOUR });
      kept = so.kept;
      said.push(so.lines.length);
      assert.doesNotMatch(so.lines.join(), new RegExp(`again|${KEY}`));
    }
    assert.deepEqual(said, [0, 0, 1, 0]);
    assert.equal(BLIND, 3 * HOUR);
  });

  it('looks back over the log to when it could last read it, so nothing falls between two looks', async () => {
    let filter;
    const w = world(), run = (args) => { if (args[0] === 'logging') filter = args[2]; return w.run(args); };
    await watch({ looked: NOW - HOUR, saw: NOW - 2 * HOUR, told: {} }, { ...w, run, now: NOW });
    assert.match(filter, /timestamp>="2026-12-22T11:55:00/);
    await watch({ looked: NOW - 90 * HOUR, told: {} }, { ...w, run, now: NOW });
    assert.match(filter, /timestamp>="2026-12-21T14:00:00/, 'a day at most');
  });
});
