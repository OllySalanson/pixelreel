// A request too big to read must not cost the next one down the same line its answer: a proxy keeps lines open and sends many people's
// requests down each.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { mkdtempSync, rmSync } from 'node:fs';
import { Agent, createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readBody, readBytes } from '../service/body.mjs';
import { createService } from '../service/server.mjs';
import { Reels } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';

const servers = [], folder = mkdtempSync(join(tmpdir(), 'pixelreel-body-'));
after(() => {
  for (const server of servers) { server.close(); server.closeAllConnections(); }
  rmSync(folder, { recursive: true, force: true });
});

/** Asks `server` for each of `asked`, [path, letters sent], one after another down one line kept open: the status of each, or 'no answer'. */
async function downOneLine(server, asked) {
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  servers.push(server);
  const agent = new Agent({ keepAlive: true, maxSockets: 1 }), got = [];
  for (const [path, letters] of asked) {
    got.push(await new Promise((ok) => {
      const late = setTimeout(ok, 3000, 'no answer'), say = (what) => { clearTimeout(late); ok(what); };
      const sent = request({ port: server.address().port, path, method: 'POST', agent, headers: { 'content-type': 'application/json', 'content-length': letters } }, (res) => { res.resume().on('end', () => say(res.statusCode)); });
      sent.on('error', (err) => say(err.code ?? err.message)).end('x'.repeat(letters));
    }));
  }
  agent.destroy();
  return got;
}

describe('a request too big to read', () => {
  it('is turned away, and the next down the same line is answered', async () => {
    const server = createServer(async (req, res) => { const body = await readBody(req, 1000); res.writeHead(body === null ? 413 : 200).end(); });
    assert.deepEqual(await downOneLine(server, [['/', 10], ['/', 1_100_000], ['/', 10], ['/', 6_000_000], ['/', 1000], ['/', 1001], ['/', 10]]), [200, 413, 200, 413, 200, 413, 200]);
  });

  it('is so for Claude\'s connector', async () => {
    const service = createService({ reels: new Reels({ store: new DiskStore(folder) }), baseUrl: 'https://reels.example', log: () => {} });
    assert.deepEqual(await downOneLine(service, [['/mcp', 1_100_000], ['/mcp', 10], ['/mcp', 1_100_000], ['/mcp', 10]]), [413, 400, 413, 400]);
  });

  it('is read whole where it is not too big', async () => {
    const read = (chunks, max) => readBytes(Readable.from(chunks.map((one) => Buffer.from(one))), max);
    assert.equal(String(await read(['ab', 'cd'], 4)), 'abcd');
    assert.equal(await read(['ab', 'cde'], 4), null);
  });
});
