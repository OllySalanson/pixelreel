// A letter that comes as a PDF (site/js/pages.js): its pages are drawn on the visitor's own device, by what the site itself serves, for the black pen to go over the name as on a photo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { describe, it } from 'node:test';
import { penFirst } from '../site/js/notes.js';
import { pagesOf, READER } from '../site/js/pages.js';
import { SITE_POLICY } from '../service/site.mjs';
import { sendReader } from '../service/static.mjs';

const letter = new File(['%PDF-1.7 a letter'], 'council.pdf', { type: 'application/pdf' });
/** A reader of PDFs of `pages` pages: what it drew, and whether it was put away. */
const reading = (pages, { wait = 0 } = {}) => {
  const said = { drew: [], gone: false, asked: null };
  const page = (n) => ({ getViewport: ({ scale }) => ({ width: 595 * scale, height: 842 * scale }), render: ({ viewport }) => { said.drew.push([n, Math.round(viewport.height)]); return { promise: Promise.resolve() }; } });
  said.open = async () => { if (wait) await new Promise((done) => { setTimeout(done, wait); }); return { getDocument: (how) => { said.asked = how; return { promise: Promise.resolve({ numPages: pages, getPage: async (n) => page(n) }), destroy: async () => { said.gone = true; } }; } }; };
  return said;
};
const canvas = () => ({ getContext: () => ({ scale() {}, fillRect() {}, drawImage() {} }), toBlob(done) { done(new Blob(['a page'], { type: 'image/jpeg' })); } });

describe('a letter as a PDF', () => {
  it('has each of its pages drawn, as big as a photo is sent, and puts the reader away', async (t) => {
    globalThis.document = { createElement: canvas };
    t.after(() => { delete globalThis.document; });
    const two = reading(2), pages = await pagesOf(letter, two);
    assert.deepEqual([pages.length, two.drew, two.gone], [2, [[1, 2000], [2, 2000]], true]);
    assert.equal(two.asked.enableXfa, false);
    assert.equal(await pagesOf(letter, reading(5)), null, 'more than a letter goes as it always did');
    assert.equal(await pagesOf(letter, { open: async () => { throw new Error('no line'); } }), null);
    const slow = reading(1, { wait: 60 });
    assert.equal(await pagesOf(letter, { ...slow, most: 10 }), null, 'nobody waits for ever');
  });

  it('goes as the black pages where the pen has been on it, by its own name still, and as the PDF itself where nothing was found or it was all taken back', async () => {
    const black = new File(['black'], 'black.jpg'), page = new File(['page'], 'page.jpg');
    const how = { drawn: async () => [page, page], look: async () => [{ page: 0, bars: [] }], thumb: async () => null, join: async () => black, open: async (files, { letGo, keep }) => { assert.deepEqual(files, [page, page]); letGo(); await keep(files); return true; } };
    const clip = () => ({ file: letter, from: letter, whole: true, type: 'application/pdf', name: 'council.pdf', told: '' });
    const gone = clip();
    assert.equal(await penFirst(gone, how), true);
    assert.deepEqual([gone.file, gone.type, gone.name, gone.pdf, gone.black, gone.photos, 'from' in gone, 'whole' in gone], [black, 'image/jpeg', 'council.pdf', true, true, 2, false, false], 'and there is no way back to the one with the name on it');
    for (const other of [{ ...how, look: async () => [] }, { ...how, drawn: async () => null }, { ...how, open: async () => false }]) {
      const same = clip();
      assert.equal(await penFirst(same, other), true);
      assert.deepEqual([same, same.file], [clip(), letter]);
    }
    const lost = clip();
    assert.equal(await penFirst(lost, { ...how, join: async () => null }), false, 'rubbed out, with nothing to show for it: it is never sent as it was');
    assert.equal(lost.file, null);
  });

  it('is drawn by what is installed here, which the site serves itself, and a page may run', async () => {
    const { version } = JSON.parse(readFileSync(new URL('../node_modules/pdfjs-dist/package.json', import.meta.url), 'utf8'));
    assert.equal(READER, `/site/pdf/${version}/`, 'the address says another version than is installed: change READER in site/js/pages.js');
    assert.match(SITE_POLICY, /script-src 'self'/);
    const server = createServer(async (req, res) => { if (!await sendReader(req, res, req.url)) res.writeHead(404).end(); });
    await new Promise((up) => { server.listen(0, '127.0.0.1', up); });
    try {
      const ask = (path) => fetch(`http://127.0.0.1:${server.address().port}${path}`);
      for (const name of ['pdf.min.mjs', 'pdf.worker.min.mjs']) {
        const got = await ask(READER + name), words = await got.text();
        assert.deepEqual([got.status, got.headers.get('content-type'), got.headers.get('cache-control')], [200, 'text/javascript; charset=utf-8', 'public, max-age=31536000, immutable']);
        assert.ok(got.headers.get('content-encoding') && words === readFileSync(new URL(`../node_modules/pdfjs-dist/legacy/build/${name}`, import.meta.url), 'utf8'), name);
      }
      for (const path of ['/site/pdf/1.0.0/pdf.min.mjs', `${READER}pdf.sandbox.min.mjs`, `${READER}../package.json`]) assert.equal((await ask(path)).status, 404, path);
    } finally { server.close(); }
  });
});
