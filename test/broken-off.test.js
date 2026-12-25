// What is paid for is counted, however a reel ends (launch day F1, 23 Dec 2026): with both writers breaking off part of the
// way, twelve reels were billed 21.5p and counted as 0.4p, so the day's safety stop could be passed without anybody seeing.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import Anthropic from '@anthropic-ai/sdk';
import { askWhole, brokenOffCents, centsOf, unansweredCents } from '../service/costs.mjs';
import { createFactCheck } from '../service/facts.mjs';
import { createLookup } from '../service/lookup.mjs';
import { Money, penceOf } from '../service/money.mjs';
import { openRouterClient } from '../service/openrouter.mjs';
import { recordWith, Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { createWriter } from '../service/writer.mjs';
import { speakSpeechify, SpeechifyError } from '../scripts/voices.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-broken-off-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const EMBER = 'meta/muse-ember-1.1', SONNET = 'claude-sonnet-5-5';
const scene = (title) => ({ title, caption: 'Boil it.', say: 'Boil the kettle, and pour it over the tea.', picture: { type: 'big', text: 'BOIL' } });
const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [scene('Kettle')] };
/** Four whole scenes of a reel, and part of a fifth: where its writer broke off. */
const FOUR = JSON.stringify({ ...tea, scenes: ['One', 'Two', 'Three', 'Four', 'Five'].map(scene) }).replace(/,"say":"Boil the kettle, and pour it over the tea.","picture":\{"type":"big","text":"BOIL"\}\}\]\}$/, ',"sa');
const OPENING = { input_tokens: 2000, cache_read_input_tokens: 16_000, cache_creation_input_tokens: 0, output_tokens: 1 };
const notes = (note) => ({ kind: 'notes', notes: [note], language: null, narrator: null, where: { place: null, zone: null } });

/** The Claude API, as far as the way it answers matters: `how` is what the next asks get. */
let how = 'quiet', asked = 0, server, baseURL;
before(async () => {
  server = createServer((req, res) => {
    asked++;
    req.resume();
    if (how === 'unanswered') return;
    if (how === 'refused') { res.writeHead(529, { 'content-type': 'application/json' }).end('{"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}'); return; }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    const send = (data) => res.write(`event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`);
    send({ type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: SONNET, content: [], stop_reason: null, stop_sequence: null, usage: OPENING } });
    let index = 0;
    if (how === 'searched') {
      send({ type: 'content_block_start', index, content_block: { type: 'server_tool_use', id: 'srvtoolu_1', name: 'web_search', input: {} } });
      send({ type: 'content_block_stop', index: index++ });
      send({ type: 'content_block_start', index, content_block: { type: 'web_search_tool_result', tool_use_id: 'srvtoolu_1', content: [{ type: 'web_search_result', url: 'https://example.org', title: 'Tea', encrypted_content: 'x'.repeat(5000), page_age: null }] } });
      send({ type: 'content_block_stop', index: index++ });
    }
    send({ type: 'content_block_start', index, content_block: { type: 'text', text: '' } });
    for (let at = 0; at < FOUR.length; at += 40) send({ type: 'content_block_delta', index, delta: { type: 'text_delta', text: FOUR.slice(at, at + 40) } });
    if (how === 'cut') setTimeout(() => res.destroy(), 30);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  baseURL = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); server.closeAllConnections(); });

const claude = (options = {}) => new Anthropic({ apiKey: 'none', baseURL, maxRetries: 0, ...options });
/** What a writer that broke off as `way` says was spent, in US cents, and what it threw. */
async function spentBy(way, options = {}) {
  how = way;
  const costs = [], searches = [];
  const write = createWriter({ client: claude(), model: SONNET, firstWithin: 2000, gapWithin: 150, ...options });
  const err = await write(notes('How do I make tea?'), { onCost: (cents) => costs.push(cents), onSearch: (so) => searches.push(so) }).catch((e) => e);
  return { cents: costs.reduce((sum, one) => sum + one, 0), err, searches };
}

describe('a reel its writer breaks off', () => {
  const read = centsOf({ ...OPENING, output_tokens: 0 }, SONNET), wrote = (tokens) => centsOf({ output_tokens: tokens }, SONNET);

  it('is counted as what Claude had read and written, whether it goes quiet or is cut off', async () => {
    for (const way of ['quiet', 'cut']) {
      const { cents, err } = await spentBy(way);
      assert.match(err.message, /Claude could not be reached/, way);
      assert.equal(err.ours, true, `${way}: and the visitor's go is given back`);
      // a token of a reel's JSON is about two and a half letters: 2.56, measured with Claude Sonnet on the guide's own reel
      assert.ok(cents >= read + wrote(FOUR.length / 2.7) && cents <= read + wrote(FOUR.length / 2.2), `${way}: ${cents} cents`);
    }
  });

  it('counts a search it had made, and what that gave it to read', async () => {
    const held = { take: (most) => most, spent: (...all) => { held.told = all; } };
    const { cents, searches } = await spentBy('searched', { searches: held });
    assert.deepEqual(searches, [{ searches: 1, spent: false }]);
    assert.equal(held.told[1], 1, 'one of the day\'s, too');
    assert.ok(cents > read + centsOf({ input_tokens: 1500 }, SONNET) + wrote(FOUR.length / 2.7), String(cents));
  });

  it('is nothing where Claude turned it away', async () => {
    assert.equal((await spentBy('refused')).cents, 0);
    assert.equal(brokenOffCents(undefined, SONNET), 0);
  });

  it('leaves the day\'s money above nought, so the safety stop sees it', async () => {
    how = 'quiet';
    const money = new Money({ stop: 5000 }), reels = new Reels({ store: new DiskStore(join(tmp, 'stop')), record: async () => {}, video: async () => {} });
    const service = createService({ reels, baseUrl: 'https://reels.example', money, writer: createWriter({ client: claude(), model: SONNET, firstWithin: 2000, gapWithin: 150 }) });
    await new Promise((ok) => service.listen(0, '127.0.0.1', ok));
    try {
      const res = await fetch(`http://127.0.0.1:${service.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'anywhere' }, body: JSON.stringify({ notes: ['How do I make tea for my gran?'] }) });
      const { id } = await res.json();
      await service.written();
      assert.equal((await reels.status(id)).state, 'failed');
      const { spent } = await money.sums();
      assert.ok(spent > penceOf(read), `${spent}p`);
    } finally { service.close(); service.closeAllConnections(); }
  });
});

describe('a reel Muse Ember breaks off', () => {
  const piece = (text) => `data: ${JSON.stringify({ provider: 'Google', choices: [{ delta: { content: text } }] })}\n\n`;
  const request = { model: EMBER, max_tokens: 100, system: 'x'.repeat(10_000), messages: [{ role: 'user', content: 'tea' }] };
  /** OpenRouter's answer in `pieces`, then whatever `end` does with the stream. */
  const answering = (pieces, end) => async (_url, { signal }) => new Response(new ReadableStream({
    start(to) {
      for (const one of pieces) to.enqueue(new TextEncoder().encode(one));
      signal.addEventListener('abort', () => { try { to.error(signal.reason); } catch { /* ended already */ } });
      end(to);
    }
  }));
  const asking = async (fetch, stop = null) => {
    const stream = openRouterClient({ key: 'none', fetch }).beta.messages.stream(request, { signal: stop });
    const reply = await stream.finalMessage().catch((err) => err);
    return { reply, cents: brokenOffCents(stream.currentMessage, EMBER) };
  };
  // Google goes on writing after we hang up, and OpenRouter bills the whole reply (openrouter.ai/docs, "Stream cancellation")
  const whole = centsOf({ input_tokens: 4000, output_tokens: 2000 }, EMBER);

  it('is counted as a whole one, as its host goes on writing it and bills it', async () => {
    const quiet = await asking(answering([piece('{"title"')], () => {}), AbortSignal.timeout(100));
    assert.ok(quiet.reply instanceof Error && quiet.cents >= whole * 0.9 && quiet.cents < whole * 1.5, `quiet: ${quiet.cents}`);
    const failed = await asking(answering([piece('{"title"'), 'data: {"error":{"code":502,"message":"no"}}\n\n'], (to) => to.close()));
    assert.ok(failed.reply instanceof Error && failed.cents >= whole * 0.9, `failed: ${failed.cents}`);
  });

  it('is counted where its bill never came, though the reply did', async () => {
    const { reply } = await asking(answering([piece('{}'), 'data: [DONE]\n\n'], (to) => to.close()));
    assert.ok(centsOf(reply.usage, EMBER) >= whole * 0.9);
  });

  it('is nothing where OpenRouter turned it away', async () => {
    assert.equal((await asking(async () => new Response('{}', { status: 402 }))).cents, 0);
  });

  it('counts a search that never answered, and none that was turned away', async () => {
    const cost = async (fetch) => {
      const told = [];
      await createLookup({ key: 'none', model: EMBER, fetch, searchMs: 50 })(['tea'], { onSearched: (...all) => told.push(all) }).catch(() => {});
      return told;
    };
    assert.deepEqual(await cost((_url, { signal }) => new Promise((_ok, fail) => signal.addEventListener('abort', () => fail(signal.reason)))), [[1, 1]]);
    assert.deepEqual(await cost(async () => new Response('{}', { status: 429 })), [[1, 0]]);
  });
});

const three = { ...tea, scenes: ['One', 'Two', 'Three'].map((title) => ({ ...scene(title), say: `Line ${title}.` })) };

describe('a reel whose voice breaks off', () => {
  /** What the voice of a reel recorded by `record` was counted as, in letters. */
  async function letters(record, more = {}) {
    const spent = [];
    const reels = new Reels({ store: new DiskStore(mkdtempSync(join(tmp, 'voice-'))), record, video: async () => {}, narrators: ['imogen'], usual: 'imogen', spend: (cents) => spent.push(cents), ...more });
    const { id } = await reels.create(three);
    await reels.idle();
    const one = centsPerLetter;
    return { letters: Math.round(spent.reduce((sum, cents) => sum + cents, 0) / one), times: spent.length, state: (await reels.status(id)).state };
  }
  let centsPerLetter;
  before(async () => { ({ SPEECHIFY_CENTS: centsPerLetter } = await import('../service/money.mjs')); });
  const kept = (dir, count) => {
    mkdirSync(join(dir, 'audio'), { recursive: true });
    const clips = three.scenes.slice(0, count).map((s, i) => ({ text: s.say, file: `${i}.mp3`, seconds: 2 }));
    clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ clips }));
    return clips;
  };

  it('is counted as the lines Speechify read, where the reel then fails', async () => {
    const failing = async (dir, _log, onLine) => {
      kept(dir, 2).forEach((clip, i) => onLine(i + 1, 3, clip, 100));
      throw new Error('the disk is full');
    };
    assert.deepEqual(await letters(failing), { letters: 200, times: 1, state: 'failed' });
  });

  it('and where Peter reads it instead, and once only where it was all read', async () => {
    const handed = async (dir, _log, onLine) => { kept(dir, 3).forEach((clip, i) => onLine(i + 1, 3, clip, i ? 0 : 100)); return { peter: true }; };
    assert.deepEqual(await letters(handed), { letters: 100, times: 1, state: 'ready' });
    const read = async (dir, _log, onLine) => { kept(dir, 3).forEach((clip, i) => onLine(i + 1, 3, clip, 100)); return { characters: 300 }; };
    assert.deepEqual(await letters(read), { letters: 300, times: 1, state: 'ready' });
  });

  it('is told each line\'s letters by the recorder the service uses', async (t) => {
    // the real recorder, its Speechify a stand-in that reads one line and then has no more letters to give
    const dir = mkdtempSync(join(tmp, 'reel-'));
    writeFileSync(join(dir, 'reel.json'), JSON.stringify(three));
    let calls = 0;
    const silence = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24 + 0, 0x7d, 0, 0]), Buffer.from('WAVEfmt '), Buffer.from([16, 0, 0, 0, 1, 0, 1, 0, 0x80, 0x3e, 0, 0, 0, 0x7d, 0, 0, 2, 0, 16, 0]), Buffer.from('data'), Buffer.from([0, 0x7d, 0, 0]), Buffer.alloc(32_000)]);
    const speechify = async () => (++calls === 1 ? Response.json({ audio_data: silence.toString('base64'), billable_characters_count: 42 }) : Response.json({ error: { code: 'insufficient_credits' } }, { status: 402 }));
    const speaker = async (lines, settings, _threads, onDone) => {
      if (settings.engine === 'speechify') return speakSpeechify(lines, settings, onDone, { key: 'none', fetch: speechify });
      for (const { wav } of lines) { writeFileSync(wav, silence); await onDone(wav, 1); }
    };
    const told = [];
    try {
      await recordWith(speaker)(dir, () => {}, (_done, _of, _clip, characters) => told.push(characters), { voice: { engine: 'speechify', voice: 'imogen_32' } });
    } catch (err) {
      if (/ffmpeg/i.test(err.message) && !(err instanceof SpeechifyError)) { t.skip('no ffmpeg here'); return; }
      throw err;
    }
    assert.equal(told[0], 42);
    assert.ok(told.slice(1).every((letters) => !letters), 'Peter\'s lines cost nothing');
  });
});

describe('a question nobody answered in time', () => {
  // the client's own time limit ends once an answer begins, and Node gives up on a connection that says nothing after five minutes: a reel waited that long (25 Dec 2026)
  it('is waited for no longer where the answer begins and stops, and is counted', async () => {
    const server = createServer((_req, res) => { res.writeHead(200, { 'content-type': 'application/json' }); res.write('{"id":'); });
    await new Promise((ok) => server.listen(0, ok));
    try {
      const client = new Anthropic({ apiKey: 'none', baseURL: `http://localhost:${server.address().port}`, timeout: 300, maxRetries: 0 }), spent = [], began = Date.now();
      const asked = { model: SONNET, max_tokens: 10, messages: [{ role: 'user', content: 'Which of these shows a kettle?' }] };
      await assert.rejects(askWhole(client, asked, (cents) => spent.push(cents)), Anthropic.APIConnectionTimeoutError);
      assert.ok(Date.now() - began < 5000);
      assert.equal(spent.length, 1);
    } finally {
      server.closeAllConnections();
      server.close();
    }
  });

  it('is counted as what was sent, for each time it was sent, and is nothing where it was turned away', async () => {
    const spent = [], check = (options) => createFactCheck({ client: claude(options), spend: (cents, about) => spent.push([cents, about]) })(three, { id: 'r1', asked: 'How do I make tea?' });
    how = 'unanswered'; asked = 0;
    assert.equal(await check({ timeout: 100, maxRetries: 1 }), null, 'the reel goes on as it was');
    assert.equal(asked, 2);
    assert.equal(spent.length, 1);
    assert.deepEqual(spent[0][1], { reel: 'r1' });
    assert.ok(spent[0][0] > 0.02 && spent[0][0] < 1, `${spent[0][0]} cents`);
    how = 'refused';
    assert.equal(await check(), null);
    assert.equal(spent.length, 1);
    assert.equal(unansweredCents(new Error('its reply could not be read'), { messages: [] }, SONNET), 0, 'an answer that came is counted by its usage');
  });
});
