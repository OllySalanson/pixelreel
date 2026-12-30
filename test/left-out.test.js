// Every visit leaves the seller's line out of what it saves and says (scripts/left-out.mjs), by the page's own mark.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { sitePage } from '../service/site.mjs';
import { OURS as OURS_THERE } from '../site/js/count.js';
import { emptyIt, leaveOut, linesOf, MARK, OURS, quietBrowser, quietFetch, RECEIPTS, SAYS, saysOurs, tidy, unsaid } from '../scripts/left-out.mjs';
import { onPage } from './small-page.js';

const WHO = 'Jo Example, 1 Quiet Lane', LINE = /Jo Example|Quiet Lane/;
const DOOR = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' }, till: { who: WHO, seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1'], plans: [{ id: 'small', name: 'Small', reels: 10, price: '£1', own: false }] } };
const TERMS = sitePage('terms', 'https://reels.example', { door: DOOR, values: { here: 'on' } });
/** A receipt as a page of ours would show it. */
const RECEIPT = `<!doctype html><h1>Receipt</h1><p>£1, paid.</p><address ${MARK}>${WHO}<br>\n<b>A town</b></address><p>Thank you.</p>`;

test('the words of the terms and of a receipt are kept without who sells, and all else as it was', () => {
  assert.match(TERMS, LINE, 'it is there to be left out');
  for (const page of [TERMS, RECEIPT]) {
    const left = leaveOut(page);
    assert.doesNotMatch(left, LINE);
    assert.ok(left.includes(SAYS));
    assert.equal(leaveOut(left), left);
    // inside something else that was saved, as a browser's own record of what it fetched is
    assert.doesNotMatch(leaveOut(JSON.stringify({ text: page }).replaceAll('</', '<\\/')), LINE);
  }
  assert.equal(leaveOut(RECEIPT), `<!doctype html><h1>Receipt</h1><p>£1, paid.</p><address ${MARK}>${SAYS}</address><p>Thank you.</p>`);
  const other = sitePage('how', 'https://reels.example', { door: { ...DOOR, till: { ...DOOR.till, who: null } }, values: { here: 'on' } });
  assert.equal(leaveOut(other).replaceAll(SAYS, 'A Seller'), other);
});

test('it is left out where no mark is left to know it by, and nothing the page says elsewhere goes with it', () => {
  const lines = linesOf(TERMS);
  assert.deepEqual(lines, ['Jo Example, 1 Quiet Lane', '1 Quiet Lane', 'Jo Example', 'Quiet Lane', 'A Seller']);
  for (const words of ['You buy from Jo Example, 1 Quiet Lane.', 'jo example\n1 quiet  lane', '&lt;span&gt;Jo Example&lt;/span&gt;', `<b ${MARK}>Jo Exam`.replace('Exam', 'Example')]) assert.doesNotMatch(leaveOut(words, lines), LINE, words);
  assert.equal(leaveOut('Jo made an example reel.', lines), 'Jo made an example reel.');
  assert.deepEqual(linesOf(`<p>Pixel Reel</p><i ${MARK}>Pixel Reel</i><i ${MARK}>Tom &amp; Ann&#39;s, Hex</i>`), ['Tom & Ann\'s, Hex', 'Tom & Ann\'s']);
  assert.doesNotMatch(leaveOut('<b>Tom &amp; Ann&#39;s</b> or Tom & Ann\'s', ['Tom & Ann\'s']), /Tom|Ann/);
  assert.deepEqual(unsaid(['Tom & Ann\'s']), ['::add-mask::Tom & Ann\'s', '::add-mask::Tom &amp; Ann\'s', '::add-mask::Tom &amp; Ann&#39;s']);
});

test('a page empties it before it is drawn, whenever it comes, so no still or film has it', async () => {
  const { MutationObserver: was } = globalThis;
  let told = null, watched = null;
  globalThis.MutationObserver = class { constructor(run) { told = run; } observe(...what) { watched = what; } };
  try {
    for (const html of [TERMS, RECEIPT]) await onPage(html, { address: '/terms' }, async ({ document }) => {
      const marked = document.querySelectorAll(`[${MARK}]`), words = () => marked.map((one) => one.textContent).join(' ');
      assert.match(words(), LINE);
      emptyIt([MARK, SAYS]);
      assert.doesNotMatch(words(), LINE);
      assert.equal(watched[0], document);
      assert.deepEqual(watched[1], { childList: true, subtree: true, characterData: true });
      marked[0].textContent = WHO;   // written in later, as the plans page's is
      told();
      assert.doesNotMatch(words(), LINE);
    });
  } finally {
    globalThis.MutationObserver = was;
  }
});

// one that hid that a program worked it put five people who were nobody in the live count (29 Dec 2026)
test('every browser of a visit says on the live site that it is ours, and so is never counted, but not on the stand', async () => {
  assert.equal(OURS, OURS_THERE);
  const was = globalThis.fetch;
  try {
    for (const [host, kept] of [['pixelreel.pro', 'yes'], ['www.pixelreel.pro', 'yes'], ['pixelreel-abc.a.run.app', 'yes'], ['localhost', null], ['127.0.0.1', null]]) {
      await onPage('<html></html>', { address: '/' }, async () => {
        const sent = [];
        Object.assign(globalThis.location, { hostname: host, href: `https://${host}/` });
        globalThis.fetch = async (to) => { sent.push(to.url ?? to); return new Response(''); };
        saysOurs(OURS);
        assert.equal(localStorage.getItem(OURS), kept, host);
        localStorage.clear?.();
        for (const to of ['/came', '/status?a=1', new Request('https://reels.example/came')]) await fetch(to, { method: 'POST' });
        assert.deepEqual(sent, kept ? ['/status?a=1'] : ['/came', '/status?a=1', 'https://reels.example/came'], 'nothing goes to the count, though what was kept is wiped');
        localStorage.setItem = () => { throw new Error('nothing may be kept here'); };
        saysOurs(OURS);
      });
    }
  } finally {
    globalThis.fetch = was;
  }
});

test('every browser a visit opens is told so before anything else, and what it fetches is read without it', async () => {
  class Response { constructor(type, page) { Object.assign(this, { type, page }); } headers() { return { 'content-type': this.type }; } async body() { return Buffer.from(this.page); } async text() { return (await this.body()).toString(); } }
  const did = [];
  const newContext = () => {
    const told = {};
    return {
      on: (what, fn) => { told[what] = fn; }, addInitScript: async (run, given) => did.push(['first', run, given]), once: (what, fn) => { told[what] = fn; }, told,
      route: async (which, hand) => did.push(['route', hand]),
      request: { fetch: async (address, { method } = {}) => { did.push([method ?? 'fetch', address]); return new Response('text/html; charset=utf-8', RECEIPT); } }
    };
  };
  const browser = () => ({ newContext: async () => newContext(), contexts: () => [context] }), context = newContext();
  const kind = quietBrowser({ launch: async () => browser(), connect: async () => browser(), connectOverCDP: async () => browser(), launchPersistentContext: async () => newContext() });
  for (const open of [async () => (await kind.launch()).newContext(), async () => (await kind.connect('ws://x')).newContext(), async () => (await kind.connectOverCDP('http://x')).contexts()[0], () => kind.launchPersistentContext('/tmp/x')]) {
    did.length = 0;
    const one = await open();
    assert.deepEqual(did, [['first', emptyIt, [MARK, SAYS]], ['first', saysOurs, OURS]]);
    assert.doesNotMatch(await (await one.request.get('https://site.test/terms')).text(), LINE);
    assert.deepEqual(did.at(-1), ['GET', 'https://site.test/terms']);
    const seen = new Response('text/html', TERMS);
    one.told.response(seen);
    assert.doesNotMatch(`${await seen.text()}${await seen.body()}`, LINE);
  }
  // with its scripts off a page cannot empty itself: it is handed over so
  did.length = 0;
  await (await kind.launch()).newContext({ javaScriptEnabled: false });
  const hand = did.find(([what]) => what === 'route')[1], given = [];
  const asked = (type) => ({ request: () => ({ resourceType: () => type }), fallback: () => given.push('as it is'), fetch: async () => ({ text: async () => TERMS }), fulfill: ({ body }) => given.push(body) });
  await hand(asked('image'));
  await hand(asked('document'));
  assert.equal(given[0], 'as it is');
  assert.doesNotMatch(given[1], LINE);
  const gone = [];
  await hand({ ...asked('document'), fetch: async () => { throw new Error('no such place'); }, abort: () => gone.push('gone') });
  assert.deepEqual(gone, ['gone'], 'one that cannot be reached ends that page and not the visit');
  // and whatever the visit does with a page by itself, as a context's route or a page's own
  const still = await (await kind.launch()).newContext({ javaScriptEnabled: false }), page = { route: async (which, run) => did.push(['page', run]) };
  still.told.page(page);
  for (const [on, name] of [[still, 'route'], [page, 'page']]) {
    did.length = given.length = 0;
    await on.route('**/*', (route) => route.continue());
    await did.find(([what]) => what === name)[1](asked('document'), asked('document').request());
    assert.deepEqual(given, ['as it is'], 'it goes on to the one that empties it');
    did.length = 0;
    await on.route('**/*', (route) => route.fulfill({ body: TERMS, status: 200 }));
    await did.find(([what]) => what === name)[1](asked('document'), asked('document').request());
    assert.doesNotMatch(given[1], LINE);
    assert.ok(given[1].includes('Who you buy from'));
  }
});

test('a page fetched with no browser is read without it too', async () => {
  const server = createServer((req, res) => { res.setHeader('content-type', req.url === '/terms' ? 'text/html; charset=utf-8' : 'application/json'); res.end(req.url === '/terms' ? TERMS : '{"a":1}'); });
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  try {
    const ask = quietFetch(fetch), at = `http://127.0.0.1:${server.address().port}`;
    assert.doesNotMatch(await (await ask(`${at}/terms`)).text(), LINE);
    assert.doesNotMatch(Buffer.from(await (await ask(`${at}/terms`)).arrayBuffer()).toString(), LINE);
    assert.deepEqual(await (await ask(`${at}/plans`)).json(), { a: 1 });
  } finally {
    server.close();
  }
});

test('what a visit saved is gone over before it is handed back', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pixelreel-left-out-'));
  try {
    const files = { 'terms.html': TERMS, 'net.har': JSON.stringify({ text: RECEIPT }), 'words.txt': 'The terms, in short.', 'look.png': 'a picture', 'trace.zip': `x ${MARK} y`, 'quiet.zip': 'nothing marked', 'torn.zip': '', 'told.jsonl': '{"who":"Jo Example"}\n{"a":1}', terms: 'You buy from Jo Example, 1 Quiet Lane.', 'net.gz': gzipSync('Jo Example'), 'fine.gz': gzipSync('nothing of it') };
    for (const [name, was] of Object.entries(files)) writeFileSync(join(folder, name), was);
    const inside = (file) => { const all = readFileSync(file); if (!all.length) throw new Error('not a zip'); return all; };
    assert.deepEqual(tidy(folder, { inside: (file) => (file.endsWith('.gz') ? gunzipSync(readFileSync(file)) : inside(file)), lines: linesOf(TERMS) }).sort(), ['net.gz', 'net.har', 'terms', 'terms.html', 'told.jsonl', 'torn.zip', 'trace.zip']);
    assert.deepEqual(readdirSync(folder).sort(), ['fine.gz', 'look.png', 'net.har', 'quiet.zip', 'terms', 'terms.html', 'told.jsonl', 'words.txt']);
    for (const name of readdirSync(folder)) assert.doesNotMatch(readFileSync(join(folder, name), 'utf8'), LINE, name);
    assert.equal(readFileSync(join(folder, 'look.png'), 'utf8'), 'a picture');
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test('a visit on GitHub goes with it, reaches none of Stripe\'s receipts, and hands nothing back that it has not gone over', () => {
  const steps = readFileSync(new URL('../.github/workflows/visit.yml', import.meta.url), 'utf8').split('\n      - ').slice(1), at = (name) => steps.findIndex((step) => step.startsWith(`name: ${name}\n`));
  const order = ['Fetch the browsers', 'Leave the seller\'s line out', 'Visit', 'Go over what it saved', 'Hand back the films and pictures', 'Make them small', 'Hand back the small ones'].map(at);
  assert.ok(order.every((n, i) => n >= 0 && (i === 0 || n > order[i - 1])), `${order}`);
  assert.match(steps[order[1]], /\$GITHUB_SHA\/scripts\/left-out\.mjs/);
  assert.match(steps[order[1]], /RECEIPTS.*\/etc\/hosts/);
  assert.match(steps[order[2]], /export NODE_OPTIONS="--import=file:\/\/\$\(realpath \.\.\/left-out\.mjs\)"/);
  assert.match(steps[order[1]], /left-out\.mjs from https:\/\/pixelreel\.pro\/terms/);
  assert.match(steps[order[3]], /left-out\.mjs over "\$RUNNER_TEMP\/visit"/);
  for (const n of order.slice(4)) assert.match(steps[n], /steps\.over\.conclusion == 'success'/);
  // the one every release ends with looks at the live site from a box of its own, and takes this in with it
  const own = (name) => readFileSync(new URL(`../scripts/visit-older-iphones.${name}`, import.meta.url), 'utf8');
  assert.match(own('sh'), /cp [^;]*scripts\/left-out\.mjs "\/tmp\/iphone/);
  assert.match(own('mjs'), /quietBrowser\(webkit\)\.launch\(\)/);
  assert.ok(['invoice.stripe.com', 'pay.stripe.com', 'checkout.stripe.com'].every((name) => RECEIPTS.includes(name)));
});
