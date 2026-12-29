// What the service squeezes to send, and when. In a file of its own, so that it is as new here as in a service that has just woken.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import zlib from 'node:zlib';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { sitePage } from '../service/site.mjs';
import { codeVersion, squeezed, squeezedIn, staticFile } from '../service/static.mjs';
import { DiskStore } from '../service/store.mjs';

const real = { br: zlib.brotliCompressSync, gzip: zlib.gzipSync }, how = zlib.constants.BROTLI_PARAM_QUALITY;
const ID = 'abcdefghijklmnopqrstuv';
/** Each time something was squeezed: how, and how hard. */
const done = [];

describe('what is squeezed to be sent', () => {
  let folder, server, at;
  before(async () => {
    zlib.brotliCompressSync = (bytes, options) => { done.push(['br', options?.params?.[how]]); return real.br(bytes, options); };
    zlib.gzipSync = (bytes, options) => { done.push(['gzip', options?.level]); return real.gzip(bytes, options); };
    syncBuiltinESMExports();
    folder = mkdtempSync(join(tmpdir(), 'pixelreel-squeezed-'));
    const store = new DiskStore(folder);
    await store.put(`reels/${ID}/status.json`, JSON.stringify({ state: 'ready', title: 'Why is the sky blue?', created: '2026-12-24T10:00:00.000Z', seconds: 30, scenes: 1 }));
    server = createService({ reels: new Reels({ store, record: async () => ({}), log: () => {} }), baseUrl: 'https://reels.example', log: () => {} });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    at = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => {
    Object.assign(zlib, { brotliCompressSync: real.br, gzipSync: real.gzip });
    syncBuiltinESMExports();
    server.close();
    server.closeAllConnections();
    rmSync(folder, { recursive: true, force: true });
  });
  /** What was squeezed as `work` went on. */
  const during = async (work) => { done.length = 0; await work(); return [...done]; };
  const get = (path, takes) => fetch(`${at}${path}`, { headers: { 'accept-encoding': takes } });

  it('is nothing for the version of the scripts and styles, or the first page anybody is given would wait for all of them', async () => {
    assert.deepEqual(await during(() => { codeVersion(); sitePage('home', 'https://reels.example'); }), []);
  });

  it('is a script as a browser first asks for it, the one way it takes, and kept', async () => {
    const path = `/v/${codeVersion()}/site/js/older.js`, words = String(staticFile('/site/js/older.js').bytes);
    assert.deepEqual(await during(async () => assert.equal(await (await get(path, 'gzip, br')).text(), words)), [['br', 8]]);
    assert.deepEqual(await during(() => get(path, 'gzip, br')), [], 'the next is sent the same');
    assert.deepEqual(await during(async () => assert.equal(await (await get(path, 'gzip')).text(), words)), [['gzip', 9]]);
    assert.deepEqual(await during(async () => {
      const plain = await get(path, 'identity');
      assert.deepEqual([plain.headers.get('content-encoding'), plain.headers.get('vary')], [null, 'accept-encoding'], 'and whatever keeps it knows that there are others');
    }), []);
  });

  it('is nothing of a script the image has squeezed already, as it was made with it, and one that it has not is squeezed here', async (t) => {
    const kept = join(folder, 'squeezed'), was = squeezedIn.folder;
    t.after(() => { squeezedIn.folder = was; });
    assert.match(String(execFileSync(process.execPath, ['scripts/squeeze.mjs', kept], { cwd: new URL('..', import.meta.url) })), /^\d{3,} scripts and styles squeezed/);
    squeezedIn.folder = kept;
    const says = async (path, takes) => { const res = await get(`/v/${codeVersion()}${path}`, takes); return [res.headers.get('content-encoding'), res.headers.get('vary'), await res.text() === String(staticFile(path).bytes)]; };
    assert.deepEqual(await during(async () => assert.deepEqual(await says('/site/css/site.css', 'gzip, br'), ['br', 'accept-encoding', true])), []);
    assert.deepEqual(await during(async () => assert.deepEqual(await says('/site/css/site.css', 'gzip'), ['gzip', 'accept-encoding', true])), []);
    // one that has changed since has another tag, so what is kept of it as it was is never sent
    const tag = staticFile('/src/stage.js').tag.replaceAll('"', ''), [old] = readdirSync(kept).filter((name) => name.startsWith(tag) && name.endsWith('.br'));
    writeFileSync(join(kept, old.replace(tag, 'another-tag-of-its-own')), 'as it was');
    rmSync(join(kept, old));
    assert.deepEqual(await during(async () => assert.deepEqual(await says('/src/stage.js', 'gzip, br'), ['br', 'accept-encoding', true])), [['br', 8]]);
  });

  it('is a page of the site once for all who open it, and one made for one visitor quickly, as everybody else waits on it', async () => {
    assert.deepEqual(await during(async () => { for (let i = 0; i < 3; i++) await get('/', 'br'); }), [['br', 8]]);
    for (const path of [`/r/${ID}`, `/r/${ID}/embed`]) assert.deepEqual(await during(async () => assert.match(await (await get(path, 'gzip, br')).text(), /Why is the sky blue\?/)), [['br', 4]], path);
  });

  it('is nothing that is tiny', () => {
    assert.deepEqual(Object.keys(squeezed('Hello')), ['bytes']);
  });
});
