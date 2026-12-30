// Search engines are told of the pages that changed, and of nothing else (scripts/tell-search.mjs).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { pagesIn, TOLD, toldLog, tellSearch, wordsOf } from '../scripts/tell-search.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';

const KEY = 'abcdef0123456789', SITE = 'https://reels.test';

describe('telling search engines what changed', () => {
  const folders = [], folder = () => { const at = mkdtempSync(join(tmpdir(), 'tell-search-')); folders.push(at); return at; };
  after(() => folders.forEach((at) => rmSync(at, { recursive: true, force: true })));

  /** A site of `pages` ({ path: html }), and IndexNow, which answers `status`: { run, asked, pages, store }. */
  const site = (pages, { status = 200, key = KEY } = {}) => {
    const store = new DiskStore(folder()), asked = [], said = [], at = { status };
    const fetch = async (to, given = {}) => {
      if (given.method === 'POST') { asked.push({ to, ...JSON.parse(given.body) }); return new Response('', { status: at.status }); }
      if (to === `${SITE}/sitemap.xml`) return new Response(`<urlset>${Object.keys(pages).map((path) => `<url><loc>${SITE}${path}</loc></url>`).join('')}</urlset>`);
      const html = pages[to.slice(SITE.length)];
      return new Response(html ?? '', { status: html === undefined ? 404 : html === null ? 500 : 200 });
    };
    return { asked, said, pages, store, at, run: (go = true) => tellSearch({ go, side: () => ({ site: SITE, key, store }), fetch, out: (line) => said.push(line) }) };
  };

  it('tells of every page once, then only of what is new, changed or gone', async () => {
    const one = site({ '/': '<title>Home</title><p>Ask</p>', '/how': '<p>How</p>', '/app': '<p>App</p>' });
    assert.equal(await one.run(), true);
    assert.deepEqual(one.asked, [{ to: 'https://api.indexnow.org/indexnow', host: 'reels.test', key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: [`${SITE}/`, `${SITE}/how`, `${SITE}/app`] }]);
    assert.equal(await one.run(), true);
    assert.equal(one.asked.length, 1, 'nothing changed, so nobody is asked');
    one.pages['/how'] = '<p>How it works</p>';
    one.pages['/new'] = '<p>New</p>';
    delete one.pages['/app'];
    await one.run();
    assert.deepEqual(one.asked[1].urlList, [`${SITE}/how`, `${SITE}/new`, `${SITE}/app`]);
  });

  it('takes a page for the same whose code alone changed', () => {
    const page = (n) => `<html data-code="${n}"><meta name="description" content="About"><script src="/v/${n}/a.js"></script><script>let a = ${n};</script><p class="c${n}">Same  words</p>`;
    assert.equal(wordsOf(page(1)), wordsOf(page(2)));
    assert.equal(wordsOf(page(1)), 'About Same words');
  });

  it('tells nobody unless it is asked to, nor keeps that it did', async () => {
    const one = site({ '/': '<p>Ask</p>' });
    assert.equal(await one.run(false), true);
    assert.equal(one.asked.length, 0);
    assert.match(one.said.join('\n'), /nobody was told/);
    assert.equal(await one.store.get(TOLD), null);
  });

  it('asks again where an ask does not get through, and says why it did not', async () => {
    const store = new DiskStore(folder()), said = [], times = {};
    const fetch = async (to) => {
      times[to] = (times[to] ?? 0) + 1;
      if (times[to] === 1) throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'UND_ERR_SOCKET' } });
      return new Response(to.endsWith('/sitemap.xml') ? `<loc>${SITE}/</loc>` : '<p>Ask</p>');
    };
    assert.equal(await tellSearch({ go: true, side: () => ({ site: SITE, key: KEY, store }), fetch, out: (line) => said.push(line), gap: 0 }), true);
    assert.equal(said.at(-1), 'Search engines were told: 200, received.');
    assert.match(said[0], /UND_ERR_SOCKET/);
    assert.deepEqual(Object.values(times), [2, 2, 2]);
  });

  it('keeps when they were told, of which pages, and what was answered, and says so', async () => {
    const one = site({ '/': '<p>Ask</p>', '/how': '<p>How</p>' }, { status: 202 }), log = async () => { const said = []; await toldLog({ side: () => ({ store: one.store }), out: (line) => said.push(line) }); return said; };
    assert.deepEqual(await log(), ['Search engines have not been told of anything yet.']);
    // as the store was before answers were kept (30 Dec 2026)
    await one.store.put(TOLD, Buffer.from(JSON.stringify({ at: '2026-12-30T14:40:42.000Z', pages: { [`${SITE}/`]: 'old' } })));
    assert.deepEqual(await log(), ['Last told on 2026-12-30T14:40:42.000Z. They know 1 pages.']);
    await one.run();
    assert.equal(one.said.at(-1), 'Search engines were told: 202, received, and the key is still to be looked at.');
    one.at.status = 200;
    one.pages['/how'] = '<p>How it works</p>';
    await one.run();
    const [first, newest, older] = await log();
    assert.match(first, /They know 2 pages\.$/);
    assert.match(newest, new RegExp(`200, received: 1 new, changed or gone\\n  ${SITE}/how$`));
    assert.match(older, new RegExp(`202, received, and the key is still to be looked at: 2 new, changed or gone\\n  ${SITE}/\\n  ${SITE}/how$`));
    one.at.status = 403;
    one.pages['/how'] = '<p>Changed again</p>';
    assert.equal(await one.run(), false);
    assert.equal((await log()).length, 3, 'one they did not take is not kept as told');
  });

  it('is off without a key', async () => {
    const one = site({ '/': '<p>Ask</p>' }, { key: null });
    assert.equal(await one.run(), true);
    assert.equal(one.asked.length, 0);
  });

  it('tells them again next time where they did not take it', async () => {
    const one = site({ '/': '<p>Ask</p>' }, { status: 429 });
    assert.equal(await one.run(), false);
    one.at.status = 202;
    assert.equal(await one.run(), true);
    assert.equal(one.asked.length, 2);
  });

  it('tells of nothing where a page could not be read, rather than say that it has gone', async () => {
    const one = site({ '/': '<p>Ask</p>', '/how': null });
    await assert.rejects(one.run(), /\/how answered 500/);
    assert.equal(one.asked.length, 0);
  });

  it('tells of no address but the site\'s own', () => {
    assert.deepEqual(pagesIn(`<loc>${SITE}</loc><loc>${SITE}/a</loc><loc>${SITE}.evil/b</loc><loc>https://else.test/c</loc>`, SITE), [SITE, `${SITE}/a`]);
  });

  it('shows the key at its own address only where the site is listed and has one', async () => {
    const shown = async (given) => {
      const server = createService({ reels: new Reels({ store: new DiskStore(folder()), baseUrl: SITE, folder: folder() }), baseUrl: SITE, ...given });
      await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
      try { const res = await fetch(`http://127.0.0.1:${server.address().port}/${KEY}.txt`); return [res.status, res.status === 200 ? await res.text() : null]; } finally { await new Promise((ok) => { server.close(ok); server.closeAllConnections(); }); }
    };
    assert.deepEqual(await shown({ listed: true, searchKey: KEY }), [200, KEY]);
    assert.equal((await shown({ searchKey: KEY }))[0], 404);
    assert.equal((await shown({ listed: true }))[0], 404);
  });
});
