import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keeps } from '../scripts/once.mjs';

const GOOD = { 'cache-control': 'public, max-age=31536000, immutable', 'content-type': 'text/javascript', 'content-encoding': 'br', 'content-length': '9' };

/** A browser as Playwright's looks from outside, on a site that says `answers[path]` and counts what it is asked. */
function standIn(answers) {
  const reached = [], said = [], workers = [];
  const newContext = async () => {
    const told = {}, at = workers.push('comes') - 1; let route = null;
    return {
      route: async (which, hand) => { route = { which, hand }; },
      addInitScript: async (run) => { workers[at] = `${run}`.includes('serviceWorker.register = ') ? 'never comes' : 'comes'; },
      on: (what, fn) => { told[what] = fn; },
      /** Opens `path`, and gives back what its page got. */
      get: (path, method = 'GET', sent = {}) => new Promise((ok) => {
        const url = `https://site.test${path}`, request = { url: () => url, method: () => method, headers: () => sent };
        const come = (got) => { told.response?.({ url: () => url, request: () => request, status: () => got.status, headers: () => got.headers, body: async () => got.body }); ok(got); };
        const reach = async () => {
          reached.push(`${method} ${path}`);
          await new Promise((wake) => { setTimeout(wake, 5); });
          const got = answers[path];
          if (got) come(got); else { told.requestfailed?.(request); ok(null); }
        };
        if (route?.which(new URL(url))) route.hand({ request: () => request, continue: reach, fulfill: async (got) => come(got) }); else reach();
      })
    };
  };
  return { reached, said, workers, browser: keeps({ newContext, close: async () => 'shut' }, { out: (line) => said.push(line) }) };
}

test('a file a browser may keep is asked for once, by however many browsers, and comes as it did', async () => {
  const { reached, said, browser } = standIn({ '/v/a1/site/js/app.js': { status: 200, headers: GOOD, body: 'go()' } });
  const some = await Promise.all([1, 2, 3].map(() => browser.newContext()));
  const together = await Promise.all(some.map((one) => one.get('/v/a1/site/js/app.js')));
  const later = await (await browser.newContext()).get('/v/a1/site/js/app.js');
  assert.deepEqual(reached, ['GET /v/a1/site/js/app.js']);
  assert.deepEqual([...together, later].map(({ status, body }) => [status, body]), Array(4).fill([200, 'go()']));
  assert.equal(later.headers['content-type'], 'text/javascript');
  assert.equal(later.headers['content-encoding'], undefined, 'it is handed on unpacked, and must not say it is squeezed');
  assert.equal(later.headers['content-length'], undefined);
  assert.equal(await browser.close(), 'shut');
  assert.deepEqual(said, ['Asked once for 1 files, and handed them on 3 times.']);
});

test('a page, a reel, and a file that may change or did not come are asked for each time', async () => {
  const soon = { status: 200, headers: { 'cache-control': 'no-cache' }, body: 'x' };
  const { reached, said, browser } = standIn({ '/': soon, '/r/abc/play.json': soon, '/site/art/share.png': soon, '/site/art/hour.png': { status: 200, headers: { 'cache-control': 'public, max-age=3600' }, body: 'x' }, '/v/a1/site/js/lost.js': { status: 404, headers: GOOD, body: '' } });
  const paths = ['/', '/r/abc/play.json', '/site/art/share.png', '/site/art/hour.png', '/v/a1/site/js/lost.js', '/v/a1/site/js/cut-off.js'];
  for (let n = 0; n < 2; n += 1) { const one = await browser.newContext(); for (const path of paths) await one.get(path); }
  assert.deepEqual(reached, [...paths, ...paths].map((path) => `GET ${path}`));
  await browser.close();
  assert.deepEqual(said, []);
});

test('a picture the site lets a browser keep for a day is kept for the visit, however often it is shown', async () => {
  const { reached, browser } = standIn({ '/site/art/star.png': { status: 200, headers: { 'cache-control': 'public, max-age=86400' }, body: 'star' } });
  for (let n = 0; n < 2; n += 1) { const one = await browser.newContext(); for (let k = 0; k < 3; k += 1) assert.equal((await one.get('/site/art/star.png')).body, 'star'); }
  assert.deepEqual(reached, ['GET /site/art/star.png']);
});

test('what is sent is always sent, a part of a file is always asked for, and a browser given twice is counted once', async () => {
  const { reached, browser } = standIn({ '/v/a1/site/js/app.js': { status: 200, headers: GOOD, body: 'go()' } });
  assert.equal(keeps(browser), browser);
  const one = await browser.newContext();
  await one.get('/v/a1/site/js/app.js');
  await one.get('/v/a1/site/js/app.js', 'POST');
  await one.get('/v/a1/site/js/app.js', 'GET', { range: 'bytes=0-1' });   // a part of a file: a sound or a film is asked for so
  assert.deepEqual(reached, ['GET /v/a1/site/js/app.js', 'POST /v/a1/site/js/app.js', 'GET /v/a1/site/js/app.js']);
});

test('the first browser of a visit has the site\'s service worker, which fetches every file again, and later ones go without', async () => {
  const { workers, browser } = standIn({});
  for (let n = 0; n < 3; n += 1) await browser.newContext();
  assert.deepEqual(workers, ['comes', 'never comes', 'never comes']);
});
