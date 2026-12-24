// What Claude is told, read again before the hour it is kept for is out (service/refresh.mjs).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import Anthropic from '@anthropic-ai/sdk';
import { reelMakers } from '../service/makers.mjs';
import { Reels } from '../service/reels.mjs';
import { createRefresh } from '../service/refresh.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { Tally } from '../service/tally.mjs';
import { writeChecked } from '../service/writer.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-refresh-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const MINUTE = 60_000, WORDS = 'You write pixel reels.', MODEL = 'claude-sonnet-5-6';
const FOUND = { input_tokens: 1, output_tokens: 0, cache_read_input_tokens: 28785, cache_creation_input_tokens: 0 };
const GONE = { input_tokens: 1, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 28785, cache_creation: { ephemeral_1h_input_tokens: 28785 } };
const TEA = JSON.stringify({ format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] });

/** A refresh on a clock of its own, answered with each of `answers` in turn (a usage or an Error), and FOUND after them. */
function set({ answers = [], ...more } = {}) {
  const asked = [], logged = [], spent = [], time = { at: Date.parse('2026-12-23T12:00:00Z') };
  const client = { messages: { create: async (request, options) => {
    asked.push({ request, options });
    const next = answers.shift() ?? FOUND;
    if (next instanceof Error) throw next;
    return { usage: next };
  } } };
  const refresh = createRefresh({ client, words: WORDS, model: MODEL, effort: 'low', spend: (cents) => spent.push(cents), log: (line) => logged.push(line), now: () => time.at, ...more });
  /** Looks every `every` minutes for `minutes`, as requests come: the minutes at which one was sent. */
  const pass = async (minutes, every = 1) => {
    const sent = [];
    for (let gone = every; gone <= minutes; gone += every) {
      time.at += every * MINUTE;
      const before = asked.length;
      await refresh.look();
      if (asked.length > before) sent.push(gone);
    }
    return sent;
  };
  return { refresh, asked, logged, spent, time, pass, client };
}

describe('what Claude is told, kept to hand through a quiet spell', () => {
  it('is read again 40 minutes after it was last read, for 4 hours after a reel and no longer', async () => {
    const { refresh, pass, asked, spent, logged } = set();
    assert.deepEqual(await pass(120), [], 'no reel, so nothing to keep');
    refresh.used(WORDS);
    assert.deepEqual(await pass(600), [40, 80, 120, 160, 200]);
    assert.ok(spent.every((cents) => cents < 0.3), 'each a fraction of the 11.5 US cents of keeping them anew');
    assert.match(logged[0], /^refresh: 28786 tokens in, 28785 of them read back and 0 newly kept to hand, so the next reel finds them \(claude-sonnet-5-6\)$/);
    const [{ request, options }] = asked;
    assert.deepEqual(request, {
      model: MODEL, max_tokens: 0, output_config: { effort: 'low' }, messages: [{ role: 'user', content: '.' }],
      system: [{ type: 'text', text: WORDS, cache_control: { type: 'ephemeral', ttl: '1h' } }]
    });
    assert.equal(options.maxRetries, 0);
  });

  it('starts the four hours again with each reel, and is not sent while reels come often', async () => {
    const { refresh, pass } = set();
    for (let reel = 0; reel < 10; reel++) {
      refresh.used(WORDS);
      assert.deepEqual(await pass(30), []);
    }
    assert.deepEqual(await pass(20), [10]);
  });

  it('is left alone once it may have lapsed, as reading it then would pay to keep it anew', async () => {
    const { refresh, pass } = set();
    refresh.used(WORDS);
    assert.deepEqual(await pass(300, 58), [], 'nobody asked the site for anything between 40 and 57 minutes');
    refresh.used(WORDS);
    assert.deepEqual(await pass(110, 55), [55, 110]);
  });

  it('is not sent for a reel told other words', async () => {
    const { refresh, pass } = set();
    refresh.used(`${WORDS} In Spanish.`);
    assert.deepEqual(await pass(120), []);
  });

  it('stops for a day when the words had gone after all, and says so', async () => {
    const { refresh, pass, logged, spent } = set({ answers: [GONE] });
    refresh.used(WORDS);
    assert.deepEqual(await pass(230), [40]);
    assert.match(logged[0], /28785 newly kept to hand for an hour; they had gone, so none is sent again for a day/);
    assert.ok(spent[0] > 11, 'and what it cost is counted');
    await pass(24 * 60);
    refresh.used(WORDS);
    assert.deepEqual(await pass(60), [40]);
  });

  it('costs nobody anything when it fails: it is tried again five minutes on, and never throws', async () => {
    const { refresh, pass, logged, spent } = set({ answers: [new Anthropic.APIConnectionError({ message: 'no route' }), new Anthropic.APIConnectionTimeoutError()] });
    refresh.used(WORDS);
    assert.deepEqual(await pass(60), [40, 45, 50]);
    assert.equal(logged.filter((line) => /could not be read again/.test(line)).length, 2);
    assert.equal(spent.length, 2, 'one given up on unanswered may have been paid for, so it is counted, and one that never got there is not');
  });

  it('is sent once at a time, and holds up nobody who asks meanwhile', async () => {
    let answer;
    const { refresh, time, asked } = set({ client: { messages: { create: (request) => { asked.push(request); return new Promise((ok) => { answer = () => ok({ usage: FOUND }); }); } } } });
    refresh.used(WORDS);
    time.at += 45 * MINUTE;
    const sent = refresh.look();
    assert.ok(sent instanceof Promise);
    time.at += 6 * MINUTE;
    assert.equal(refresh.look(), null);
    answer();
    await sent;
    assert.equal(asked.length, 1);
  });

  it('is known to a copy that has only just begun, by the service\'s own counts', async () => {
    const store = new DiskStore(join(tmp, 'counts')), time = { at: Date.parse('2026-12-23T12:00:00Z') }, now = () => time.at;
    const before = new Tally({ store, now });
    await before.load();
    set({ tally: before, now }).refresh.used(WORDS);
    await before.stop();
    time.at += 45 * MINUTE;
    const after = new Tally({ store, now });
    await after.load();
    const next = set({ tally: after, now });
    await next.refresh.look();
    assert.equal(next.asked.length, 1);
    await after.stop();
  });
});

describe('the service with what Claude is told kept', () => {
  const env = { PIXELREEL_TRY: '1', PIXELREEL_CRITIC: '0', PIXELREEL_MATCH: '0', PIXELREEL_SWAP: '0', PIXELREEL_FACTS: '0', PIXELREEL_LINES: '0', PIXELREEL_HINTS: 'lookup', PIXELREEL_WRITER: 'openrouter:meta/muse-ember-1.1', PIXELREEL_OPENROUTER_KEY: 'sk-or-v1-not-a-real-key-0123456789', PIXELREEL_FIRST: 'claude', PIXELREEL_TRY_MODEL: MODEL };
  /** The makers by `more` settings, asking one stand-in Claude that keeps what it is asked. */
  const made = async (more = {}) => {
    const asked = [], logged = [];
    const client = {
      messages: { create: async (request) => { asked.push(request); return { usage: FOUND }; }, countTokens: async () => ({ input_tokens: 1000 }) },
      beta: { messages: { stream: (request) => {
        asked.push(structuredClone(request));
        const heard = [], stream = { on(_event, hear) { heard.push(hear); return stream; }, async finalMessage() {
          for (const hear of heard) hear(TEA, TEA);
          return { model: MODEL, stop_reason: 'end_turn', content: [{ type: 'text', text: TEA }], usage: GONE };
        } };
        return stream;
      } } }
    };
    return { ...await reelMakers({ ...env, ...more }, { store: new DiskStore(join(tmp, 'made')), client: () => client, log: (line) => logged.push(line) }), asked, logged: logged.join('\n') };
  };

  it('is one setting: on for 4 hours where Claude writes first, off at 0, and nothing where it does not', async () => {
    const on = await made(), off = await made({ PIXELREEL_REFRESH_HOURS: '0' });
    assert.match(on.logged, /what Claude is told is kept to hand for 4 hours after a reel, while the site is in use/);
    assert.ok(on.refresh);
    assert.match((await made({ PIXELREEL_REFRESH_HOURS: '1' })).logged, /for 1 hour after a reel/);
    for (const none of [off, await made({ PIXELREEL_FIRST: '' }), await made({ PIXELREEL_WRITER: '' })]) {
      assert.equal(none.refresh, null);
      assert.doesNotMatch(none.logged, /while the site is in use/);
    }
    assert.deepEqual(off.writer.made, on.writer.made, 'and the reel maker\'s print is the same either way, so no reel kept ready is made again for it');
  });

  it('reads again exactly what a reel is told, whoever reads it aloud, at the same effort, as any other word would be kept beside it and not found', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-23T12:00:00Z') });
    const { writer, refresh, asked } = await made();
    await writeChecked(writer, { kind: 'notes', notes: ['How do I make tea?'], narrator: 'imogen', where: { place: null, zone: null } }, { check: async () => {} });
    assert.equal(refresh.look(), null);
    t.mock.timers.tick(45 * MINUTE);
    await refresh.look();
    const again = asked.pop();
    assert.equal(again.max_tokens, 0);
    assert.ok(asked.length, 'the reel, and the same asked for in more depth');
    for (const reel of asked) for (const part of ['model', 'system', 'output_config', 'tools', 'thinking']) assert.deepEqual(again[part], reel[part], part);
  });

  it('looks as anything at all is asked for, and answers without waiting for it', async () => {
    let looks = 0;
    const server = createService({ reels: new Reels({ store: new DiskStore(join(tmp, 'served')), record: async () => {} }), baseUrl: 'http://localhost', refresh: { look() { looks++; return new Promise(() => {}); } } });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
    const { port } = server.address();
    for (const path of ['/version', '/', '/no-such-page']) await (await fetch(`http://127.0.0.1:${port}${path}`)).text();
    assert.equal(looks, 3);
    assert.equal(await (await fetch(`http://127.0.0.1:${port}/health`)).text(), 'ok');
    assert.equal(looks, 3, 'nobody who only asks whether it is up sets it off');
    await new Promise((ok) => { server.close(ok); server.closeAllConnections(); });
  });
});
