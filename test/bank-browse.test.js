import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { PALETTE } from '../src/palette.js';
import { bankView, browse, browseServer } from '../scripts/bank-browse.mjs';
import { gaveUp, printOf, take } from '../scripts/bank.mjs';
import { readPictures } from '../service/bank.mjs';

// a small bank: a bee drawn, an ant nobody could draw to be known, a wasp taken once for a fly, a honey jar still to draw
const BEE = ['..ww....', '.wwwkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'];
const WASP = ['..ww....', '.wwwkk..', 'kokokok.', 'kokokokk', '.kkkkk..', '..k.k...'];

describe('the bank browser (npm run bank -- browse)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pixelreel-browse-')), lines = (list) => list.map((line) => `${JSON.stringify(line)}\n`).join('');
  mkdirSync(join(dir, 'names'));
  writeFileSync(join(dir, 'names', 'animals.jsonl'), lines([{ name: 'bee', says: 'a bee', words: ['honeybee'] }, { name: 'ant', says: 'an ant', words: [] }, { name: 'wasp', says: 'a wasp', words: [] }]));
  writeFileSync(join(dir, 'names', 'food.jsonl'), lines([{ name: 'honey-jar', says: 'a jar of honey', words: ['honey pot'] }]));
  writeFileSync(join(dir, 'tray.jsonl'), lines([{ name: 'bee', rows: BEE }, { name: 'wasp', rows: WASP }]));
  const tray = readFileSync(join(dir, 'tray.jsonl'), 'utf8').trim().split('\n').map((line, i) => ({ ...JSON.parse(line), n: i + 1, faults: [] }));
  take(tray, { dir, seen: { 1: 'a bee', 2: 'a fly' }, by: 'a test', day: '2026-12-15' });
  gaveUp(['ant', 'ant'], { dir });

  const server = browseServer({ dir });
  let port;
  before(() => new Promise((resolve) => server.listen(0, '127.0.0.1', () => { port = server.address().port; resolve(); })));
  after(() => { server.close(); rmSync(dir, { recursive: true, force: true }); });

  /** Asks the server as a browser on this computer would, unless told otherwise. */
  const ask = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path, method, headers: { host: `127.0.0.1:${port}`, ...headers } }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end(body);
  });
  const flagging = (body, headers = {}) => ask('/flag', { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://127.0.0.1:${port}`, ...headers }, body: JSON.stringify(body) });
  const beePrint = () => printOf(readPictures(dir).find((picture) => picture.name === 'bee'));

  it('serves the page, its script, its styles and its letters, and lets nothing else run in it', async () => {
    const page = await ask('/');
    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /^text\/html/);
    assert.match(page.text, /<script type="module" src="\/browse.js"><\/script>/);
    assert.match(page.headers['content-security-policy'], /default-src 'none'; script-src 'self'; style-src 'self'/);
    for (const [path, type] of [['/browse.js', /^text\/javascript/], ['/browse.css', /^text\/css/], ['/lexend.woff2', /^font\/woff2/]]) {
      const file = await ask(path);
      assert.deepEqual([file.status, type.test(file.headers['content-type'])], [200, true], path);
    }
    for (const path of ['/bank-browse.mjs', '/../bank/names/animals.jsonl', '/index.html', '/favicon.ico']) assert.equal((await ask(path)).status, 404, path);
  });

  it('hands the page the whole bank as it is now, each thing with what it needs to be drawn', async () => {
    const answer = await ask('/bank.json'), view = JSON.parse(answer.text);
    assert.equal(answer.status, 200);
    assert.deepEqual(view.palette, PALETTE);
    assert.deepEqual(view.size, { cols: 30, rows: 26 });
    assert.deepEqual(view.counts.all, { listed: 4, drawn: 1, left: 2, gaveUp: 1, flagged: 0 });
    assert.deepEqual(view.things.map((thing) => [thing.group, thing.name, thing.state]), [
      ['animals', 'bee', 'drawn'], ['animals', 'ant', 'gave-up'], ['animals', 'wasp', 'left'], ['food', 'honey-jar', 'left']
    ], 'every listed name, in the order of the lists');
    assert.deepEqual(view.things[0], {
      group: 'animals', name: 'bee', says: 'a bee', words: ['honeybee'], state: 'drawn', rows: BEE, by: 'a test', day: '2026-12-15', seen: 'a bee', drawing: beePrint()
    });
    assert.deepEqual(view.things[1].tries, ['not drawn: it could not be made to look like itself', 'not drawn: it could not be made to look like itself']);
    assert.deepEqual([view.things[2].tries, view.things[2].rows], [['a fly'], undefined], 'what a drawing nobody knew was taken for, and never the drawing');
    assert.equal(view.coverage, null);
  });

  it('sends nothing new while the bank stays the same, and the bank again once a file of it changes', async () => {
    const first = await ask('/bank.json');
    assert.ok(first.headers.etag);
    const same = await ask('/bank.json', { headers: { 'if-none-match': first.headers.etag } });
    assert.deepEqual([same.status, same.text], [304, '']);
    writeFileSync(join(dir, 'names', 'food.jsonl'), lines([{ name: 'honey-jar', says: 'a jar of honey', words: ['honey pot'] }, { name: 'toast', says: 'a slice of toast', words: [] }]));
    const changed = await ask('/bank.json', { headers: { 'if-none-match': first.headers.etag } });
    assert.equal(changed.status, 200);
    assert.notEqual(changed.headers.etag, first.headers.etag);
    assert.equal(JSON.parse(changed.text).counts.all.listed, 5, 'a name added to a list is there at once');
  });

  it('flags a picture to be drawn again, and takes the flag away, writing the bank\'s flags file', async () => {
    const flagged = await flagging({ name: 'bee', drawing: beePrint() });
    assert.equal(flagged.status, 200);
    const { flag } = JSON.parse(flagged.text);
    assert.deepEqual([flag.name, flag.drawing], ['bee', beePrint()]);
    assert.ok(!Number.isNaN(Date.parse(flag.at)));
    assert.equal(readFileSync(join(dir, 'flags.jsonl'), 'utf8'), `${JSON.stringify(flag)}\n`);
    const view = JSON.parse((await ask('/bank.json')).text);
    assert.equal(view.things.find((thing) => thing.name === 'bee').flagged, flag.at);
    assert.equal(view.counts.all.flagged, 1);
    const off = await flagging({ name: 'bee', drawing: beePrint(), on: false });
    assert.deepEqual([off.status, JSON.parse(off.text)], [200, { flag: null }]);
    assert.equal(existsSync(join(dir, 'flags.jsonl')), false);
  });

  it('flags only a picture the bank has as the page saw it, and only for the bank\'s own page', async () => {
    const answers = [
      [await flagging({ name: 'honey-jar' }), 404],
      [await flagging({ name: 'bee', drawing: '00000000' }), 409],
      [await flagging({ drawing: beePrint() }), 400],
      [await ask('/flag', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ name: 'bee' }) }), 415],
      [await flagging({ name: 'bee' }, { origin: 'http://somewhere.example' }), 403],
      [await flagging({ name: 'bee' }, { host: 'somewhere.example' }), 403],
      [await ask('/bank.json', { headers: { host: 'pixelreel.pro' } }), 403],
      [await ask('/bank.json', { method: 'DELETE' }), 405]
    ];
    assert.deepEqual(answers.map(([answer]) => answer.status), answers.map(([, status]) => status));
    assert.equal(existsSync(join(dir, 'flags.jsonl')), false, 'nothing was flagged');
    assert.equal((await flagging({ name: 'bee' }, { origin: `http://localhost:${port}` })).status, 200, 'the page at localhost is the page too');
    assert.equal((await flagging({ name: 'bee', on: false })).status, 200);
  });

  it('shows the coverage figures once there is a sound coverage file', () => {
    writeFileSync(join(dir, 'coverage.json'), JSON.stringify({ figures: [{ label: 'Everyday nouns', have: 3, of: 10 }] }));
    assert.deepEqual(bankView(dir).coverage, { figures: [{ label: 'Everyday nouns', have: 3, of: 10 }] });
    writeFileSync(join(dir, 'coverage.json'), JSON.stringify({ figures: [{ label: 'Everyday nouns', have: 30, of: 10 }] }));
    assert.equal(bankView(dir).coverage, null);
    rmSync(join(dir, 'coverage.json'));
  });

  it('marks a place, which the page shows as a whole scene, in tiles of its own size', () => {
    const own = mkdtempSync(join(tmpdir(), 'pixelreel-browse-places-'));
    try {
      mkdirSync(join(own, 'names'));
      writeFileSync(join(own, 'names', 'animals.jsonl'), lines([{ name: 'bee', says: 'a bee', words: [] }]));
      writeFileSync(join(own, 'names', 'places.jsonl'), lines([{ name: 'farmyard', says: 'a farm', words: [] }]));
      assert.deepEqual(bankView(own).things.map((thing) => [thing.name, thing.place]), [['bee', undefined], ['farmyard', true]]);
    } finally {
      rmSync(own, { recursive: true, force: true });
    }
  });

  it('listens on this computer only, on the next port when its own is taken', async () => {
    const taken = createServer();
    await new Promise((resolve) => taken.listen(0, '127.0.0.1', resolve));
    const busy = taken.address().port, said = [], log = console.log;
    console.log = (line) => said.push(line);
    let opened;
    try {
      opened = await browse({ dir, port: busy, open: false });
    } finally {
      console.log = log;
      taken.close();
    }
    const { address, port: at } = opened.address();
    opened.close();
    assert.equal(address, '127.0.0.1');
    assert.notEqual(at, busy);
    assert.deepEqual(said, [`The picture bank is at http://127.0.0.1:${at}/ (Ctrl+C stops it)`]);
    await assert.rejects(browse({ dir, port: 'eighty', open: false }), /"eighty" is not a port/);
  });
});
