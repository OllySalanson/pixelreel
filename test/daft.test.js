// The picture bank's cartoon machine: its lists (site/js/daft-list.js), the part of the page it is and the card a link to a
// cartoon shows (service/daft.mjs), and the service's answers for both.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { DAFT_FIRST, daftHtml, daftPictures, daftReel } from '../service/daft.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { readShelf } from '../service/shelf.mjs';
import { DiskStore } from '../service/store.mjs';
import { addressOf, another, daftFrom, DOES, HOW_MANY, PARTS, sentenceOf, WHAT, WHERE, WHO } from '../site/js/daft-list.js';
import { reelFromData } from '../src/format.js';

const shelf = readShelf();
/** What the player itself would say is wrong with a cartoon, or nothing. */
const wrongWith = (daft) => { try { reelFromData(daftReel(daft, shelf)); return null; } catch (err) { return `${sentenceOf(daft)} ${err.message.slice(0, 200)}`; } };

describe('the cartoon machine', () => {
  it('has a cartoon the player can draw for everybody, everything and everywhere on its lists, doing each thing', () => {
    const wrong = [];
    for (const { name: does } of DOES) {
      for (const { name: who } of WHO) wrong.push(wrongWith({ ...DAFT_FIRST, who, does }));
      for (const { name: what } of WHAT) wrong.push(wrongWith({ ...DAFT_FIRST, what, does }));
    }
    for (const { name: where } of WHERE) wrong.push(wrongWith({ ...DAFT_FIRST, where }));
    assert.deepEqual(wrong.filter(Boolean), []);
  });

  it('says each one as a sentence, one of a thing or many of it', () => {
    const said = (address) => sentenceOf(daftFrom(address));
    assert.equal(said('penguin.eats.double-decker-bus.mars-surface'), 'A penguin eats a double-decker bus on Mars.');
    assert.match(said('penguin.rains.double-decker-bus.mars-surface'), /^A penguin makes it rain double-decker buses on Mars\.$/);
    for (const list of [WHO, WHAT]) for (const { says } of list) assert.doesNotMatch(says, /^a [aeio]|^an [^aeiouh]|^an uni/i, says);
    for (const list of [WHO, DOES, WHAT, WHERE]) assert.equal(new Set(list.map(({ name }) => name)).size, list.length, 'each once');
  });

  it('has nothing on its lists that could be taken for an insult beside any of its people or places', () => {
    const what = WHAT.map(({ name }) => name);
    assert.deepEqual(['banana', 'watermelon', 'underpants'].filter((name) => what.includes(name)), []);
    assert.equal(daftFrom('superhero.eats.banana.jungle'), null);
  });

  it('knows a cartoon by its address, and nothing that is not on its lists', () => {
    assert.equal(addressOf(DAFT_FIRST), 'penguin.eats.double-decker-bus.mars-surface');
    assert.deepEqual(daftFrom(addressOf(DAFT_FIRST)), DAFT_FIRST);
    for (const address of [null, '', 'penguin', 'penguin.eats.double-decker-bus', 'penguin.eats.double-decker-bus.mars-surface.more', 'penguin.kills.double-decker-bus.mars-surface', '__proto__.eats.constructor.mars-surface', '<b>.eats.x.y']) assert.equal(daftFrom(address), null, String(address));
  });

  it('turns over only the part pressed, never to what it was, and never has anybody do anything to one of themselves', () => {
    for (let i = 0; i < 400; i++) {
      const part = PARTS[i % 4], next = another(DAFT_FIRST, part, () => (i % 97) / 97);
      for (const one of PARTS) assert.equal(next[one] === DAFT_FIRST[one], one !== part, one);
      const mixed = another(next, null, () => ((i * 31) % 101) / 101);
      for (const one of PARTS) assert.notEqual(mixed[one], next[one], one);
      assert.notEqual(mixed.who, mixed.what);
    }
    assert.ok(HOW_MANY > 5_000_000, 'and there are millions');
  });

  it('is on the page before any script is, each part of it saying what a press on it changes', () => {
    const html = daftHtml(DAFT_FIRST);
    assert.match(html, /data-part="who"><span class="daft-words">A penguin<\/span><span class="sr-only">\. Somebody else<\/span>/);
    assert.equal(html.match(/data-part=/g).length, 4);
    assert.match(html, /role="img" aria-label="A penguin eats a double-decker bus on Mars\."/);
  });
});

describe('a link to a cartoon', () => {
  let tmp, server, at, drawn = 0;
  before(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'pixelreel-daft-'));
    const reels = new Reels({ store: new DiskStore(tmp), record: async () => {}, video: async () => {}, picture: async () => { drawn++; return Buffer.from('a picture'); } });
    server = createService({ reels, baseUrl: 'https://reels.example' });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    at = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => { server.close(); server.closeAllConnections(); rmSync(tmp, { recursive: true, force: true }); });

  it('says the cartoon and shows it, and opens on it', async () => {
    const page = await (await fetch(`${at}/bank?cartoon=granny.fights.xylophone.courtroom`)).text();
    assert.match(page, /<title>A granny fights a xylophone in court\.<\/title>/);
    assert.match(page, /<meta property="og:image" content="https:\/\/reels\.example\/bank\/cartoon\/granny\.fights\.xylophone\.courtroom\.png">/);
    // an app that keeps one picture for each address took every cartoon for the same page, and a search still knows only the one
    assert.match(page, /<meta property="og:url" content="https:\/\/reels\.example\/bank\?cartoon=granny\.fights\.xylophone\.courtroom">/);
    assert.match(page, /<link rel="canonical" href="https:\/\/reels\.example\/bank">/);
    assert.match(page, /data-cartoon="granny\.fights\.xylophone\.courtroom"/);
    const plain = await (await fetch(`${at}/bank`)).text();
    assert.match(plain, /<title>Picture bank: mix up a silly cartoon - Pixel Reel<\/title>/, 'and the bank is as it was for whoever comes next');
    assert.match(plain, /data-cartoon="penguin\./);
  });

  it('opens the bank as usual where the address says nothing it knows, with none of it on the page', async () => {
    const page = await (await fetch(`${at}/bank?cartoon=${encodeURIComponent('<script>.eats.x.y')}`)).text();
    assert.match(page, /<title>Picture bank: mix up a silly cartoon - Pixel Reel<\/title>/);
    assert.ok(!page.includes('.eats.x.y'));
  });

  it('draws a cartoon\'s card once, no more than so many a minute, and never one that is not on the lists', async () => {
    const card = (address) => fetch(`${at}/bank/cartoon/${address}.png`, { redirect: 'manual' });
    const first = await card('granny.fights.xylophone.courtroom');
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('content-type'), 'image/png');
    await card('granny.fights.xylophone.courtroom');
    assert.equal(drawn, 1, 'kept');
    const other = await card('granny.fights.nobody.nowhere');
    assert.deepEqual([other.status, other.headers.get('location')], [302, '/site/art/share.png']);
    const many = await Promise.all(WHO.slice(0, 60).map(({ name }) => card(`${name}.eats.hot-dog.courtroom`)));
    assert.ok(many.some(({ status }) => status === 302), 'a crowd of them is sent another picture');
    assert.ok(drawn <= 80, `${drawn} drawn`);   // forty a minute, and the minute may turn as this runs
  });

  it('gives the cartoons\' pictures in one file', async () => {
    const { pictures } = await (await fetch(`${at}/bank/cartoon.json`)).json();
    assert.deepEqual(Object.keys(pictures).sort(), Object.keys(daftPictures(shelf).pictures).sort());
    assert.ok(pictures.penguin.rows.length);
  });
});
