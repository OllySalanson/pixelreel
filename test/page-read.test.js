import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { readPage } from '../scripts/page-read.mjs';

const never = () => new Promise(() => {});

test('a page is read whole, with where it ended up', async (t) => {
  const server = createServer((req, res) => {
    if (req.url === '/old') return res.writeHead(302, { location: '/new' }).end();
    res.writeHead(req.url === '/new' ? 200 : 404).end(`<p>${req.headers['user-agent']}</p>`);
  });
  await new Promise((up) => server.listen(0, '127.0.0.1', up));
  t.after(() => server.close());
  const at = `http://127.0.0.1:${server.address().port}`, headers = { 'user-agent': 'a check' };
  assert.deepEqual(await readPage(`${at}/old`, { headers }), { status: 200, ok: true, url: `${at}/new`, words: '<p>a check</p>' });
  assert.equal((await readPage(`${at}/gone`, { headers })).ok, false);
});

test('a page that never answers, or stops half way, is given up on even where the request does not heed being stopped', async () => {
  const slow = { patience: 30 };
  await assert.rejects(readPage('https://example.com/', { ...slow, ask: never }), { name: 'TimeoutError' });
  await assert.rejects(readPage('https://example.com/', { ...slow, ask: async () => ({ status: 200, ok: true, text: never }) }), { name: 'TimeoutError' });
});

test('one given up on is told to stop, and its own failure later troubles nobody', async () => {
  let stopped;
  const ask = (_address, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => { stopped = signal.reason.name; setTimeout(reject, 5, new Error('late')); });
  });
  await assert.rejects(readPage('https://example.com/', { patience: 20, ask }), { name: 'TimeoutError' });
  await new Promise((later) => setTimeout(later, 20));
  assert.equal(stopped, 'TimeoutError');
});
