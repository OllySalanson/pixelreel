// The two big libraries (service/libraries.mjs) are loaded as they are first used, and are then the very ones an import gives.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { describe, it } from 'node:test';
import { promisify } from 'node:util';
import { claudeClient } from '../service/libraries.mjs';

const root = new URL('..', import.meta.url), run = promisify(execFile);
/** What `lines` say, run in a program of their own, as nothing is loaded in a new one: what it loads itself, from the start, comes as `loaded()`. */
async function alone(lines) {
  const watch = `data:text/javascript,${encodeURIComponent(`
    import { register } from 'node:module';
    import { MessageChannel, receiveMessageOnPort } from 'node:worker_threads';
    const { port1, port2 } = new MessageChannel(), all = [];
    register('data:text/javascript,' + encodeURIComponent('let port; export const initialize = (given) => { port = given.port; }; export async function resolve(name, context, next) { const found = await next(name, context); port.postMessage(found.url); return found; }'), { data: { port: port2 }, transferList: [port2] });
    port2.unref?.(); port1.unref();
    globalThis.loaded = () => { for (let one = receiveMessageOnPort(port1); one; one = receiveMessageOnPort(port1)) all.push(one.message); return [...new Set(all)].filter((url) => /@anthropic-ai|@modelcontextprotocol/.test(url)).length; };`)}`;
  return (await run(process.execPath, ['--import', watch, '--input-type=module', '-e', lines], { cwd: root, timeout: 60_000 })).stdout.trim();
}

describe('the libraries the service uses', () => {
  it('are named nowhere in service/ but where they are loaded late', () => {
    const named = readdirSync(new URL('service/', root)).filter((name) => name.endsWith('.mjs') && /from '(?:@anthropic-ai|@modelcontextprotocol)\/|import\('(?:@anthropic-ai|@modelcontextprotocol)\//.test(readFileSync(new URL(`service/${name}`, root), 'utf8')));
    assert.deepEqual(named, []);
  });

  it('are not loaded with the service, nor as what asks Claude is made, but as it is first asked', async () => {
    const said = await alone(`
      process.env.ANTHROPIC_API_KEY = 'stand-in';
      await import('./service/server.mjs');
      const { createMoment } = await import('./service/moment.mjs'), { claudeClient } = await import('./service/libraries.mjs');
      createMoment();
      const client = claudeClient({ timeout: 6000, maxRetries: 0 }), before = globalThis.loaded();
      console.log(JSON.stringify([before, client.maxRetries, client.timeout, typeof client.messages.create, client.messages === client.messages, globalThis.loaded() > 0]));`);
    assert.equal(said, JSON.stringify([0, 0, 6000, 'function', true, true]));
  });

  it('ask as they always have: for an answer whole, and as it is written', async () => {
    const asked = [], usage = { input_tokens: 1, output_tokens: 1 }, message = { id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null, usage };
    const events = [{ type: 'message_start', message }, { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hello' } }, { type: 'content_block_stop', index: 0 }, { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage }, { type: 'message_stop' }];
    const api = createServer(async (req, res) => {
      const body = JSON.parse(await new Response(Readable.toWeb(req)).text());
      asked.push([req.url, req.headers.authorization, Boolean(body.stream)]);
      if (body.stream) res.writeHead(200, { 'content-type': 'text/event-stream' }).end(events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join(''));
      else res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ...message, content: [{ type: 'text', text: 'Hello' }], stop_reason: 'end_turn' }));
    });
    await new Promise((ok) => { api.listen(0, '127.0.0.1', ok); });
    try {
      const client = claudeClient({ apiKey: 'stand-in', baseURL: `http://127.0.0.1:${api.address().port}`, maxRetries: 0 }), request = { model: 'claude-haiku-5-5', max_tokens: 9, messages: [{ role: 'user', content: 'Hello?' }] };
      assert.equal((await client.messages.create(request)).content[0].text, 'Hello');
      assert.equal((await client.messages.stream(request).finalMessage()).content[0].text, 'Hello');
      assert.deepEqual(asked, [['/v1/messages', 'Bearer stand-in', false], ['/v1/messages', 'Bearer stand-in', true]]);
    } finally { api.closeAllConnections(); api.close(); }
  });

  it('are the very ones an import gives, whichever comes first, so an error is known by its class', async () => {
    const own = "(await import('./service/libraries.mjs'))", theirs = "(await import('@anthropic-ai/sdk')).default", server = "(await import('@modelcontextprotocol/sdk/server/index.js')).Server";
    const same = [`const a = ${own}.Anthropic(), b = ${theirs}, c = ${own}.connector().Server, d = ${server};`, `const b = ${theirs}, a = ${own}.Anthropic(), d = ${server}, c = ${own}.connector().Server;`];
    for (const said of await Promise.all(same.map((lines) => alone(`${lines} console.log(a === b, a.APIError === b.APIError, c === d);`)))) assert.equal(said, 'true true true');
  });
});
