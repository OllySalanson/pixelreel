// Every visit leaves the seller's line out of what it saves and says (scripts/left-out.mjs), by the page's own mark.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { emptyIt, leaveOut, MARK, quietBrowser, quietFetch, RECEIPTS, SAYS, tidy } from '../scripts/left-out.mjs';
import { onPage } from './small-page.js';

const WHO = 'Jo Example, 1 Quiet Lane', HIDDEN = /Jo Example|Quiet Lane/;
const DOOR = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' }, till: { who: WHO, seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1'], plans: [{ id: 'small', name: 'Small', reels: 10, price: '£1', own: false }] } };
const TERMS = sitePage('terms', 'https://reels.example', { door: DOOR, values: { here: 'on' } });
/** A receipt as a page of ours would show it. */
const RECEIPT = `<!doctype html><h1>Receipt</h1><p>£1, paid.</p><address ${MARK}>${WHO}<br>\n<b>A town</b></address><p>Thank you.</p>`;

test('the words of the terms and of a receipt are kept without who sells, and all else as it was', () => {
  assert.match(TERMS, HIDDEN, 'it is there to be left out');
  for (const page of [TERMS, RECEIPT]) {
    const left = leaveOut(page);
    assert.doesNotMatch(left, HIDDEN);
    assert.ok(left.includes(SAYS));
    assert.equal(leaveOut(left), left);
    // inside something else that was saved, as a browser's own record of what it fetched is
    assert.doesNotMatch(leaveOut(JSON.stringify({ text: page }).replaceAll('</', '<\\/')), HIDDEN);
  }
  assert.equal(leaveOut(RECEIPT), `<!doctype html><h1>Receipt</h1><p>£1, paid.</p><address ${MARK}>${SAYS}</address><p>Thank you.</p>`);
  const other = sitePage('how', 'https://reels.example', { door: { ...DOOR, till: { ...DOOR.till, who: null } }, values: { here: 'on' } });
  assert.equal(leaveOut(other).replaceAll(SAYS, 'A Seller'), other);
});

test('a page empties it before it is drawn, whenever it comes, so no still or film has it', async () => {
  const { MutationObserver: was } = globalThis;
  let told = null, watched = null;
  globalThis.MutationObserver = class { constructor(run) { told = run; } observe(...what) { watched = what; } };
  try {
    for (const html of [TERMS, RECEIPT]) await onPage(html, { address: '/terms' }, async ({ document }) => {
      const marked = document.querySelectorAll(`[${MARK}]`), words = () => marked.map((one) => one.textContent).join(' ');
      assert.match(words(), HIDDEN);
      emptyIt([MARK, SAYS]);
      assert.doesNotMatch(words(), HIDDEN);
      assert.equal(watched[0], document);
      assert.deepEqual(watched[1], { childList: true, subtree: true, characterData: true });
      marked[0].textContent = WHO;   // written in later, as the plans page's is
      told();
      assert.doesNotMatch(words(), HIDDEN);
    });
  } finally {
    globalThis.MutationObserver = was;
  }
});

test('every browser a visit opens is told so before anything else, and what it fetches is read without it', async () => {
  class Response { constructor(type, page) { Object.assign(this, { type, page }); } headers() { return { 'content-type': this.type }; } async body() { return Buffer.from(this.page); } async text() { return (await this.body()).toString(); } }
  const did = [];
  const newContext = () => {
    const told = {};
    return {
      addInitScript: async (run, given) => did.push(['first', run, given]), once: (what, fn) => { told[what] = fn; }, told,
      route: async (which, hand) => did.push(['route', hand]),
      request: { fetch: async (address, { method } = {}) => { did.push([method ?? 'fetch', address]); return new Response('text/html; charset=utf-8', RECEIPT); } }
    };
  };
  const browser = () => ({ newContext: async () => newContext(), contexts: () => [context] }), context = newContext();
  const kind = quietBrowser({ launch: async () => browser(), connect: async () => browser(), connectOverCDP: async () => browser(), launchPersistentContext: async () => newContext() });
  for (const open of [async () => (await kind.launch()).newContext(), async () => (await kind.connect('ws://x')).newContext(), async () => (await kind.connectOverCDP('http://x')).contexts()[0], () => kind.launchPersistentContext('/tmp/x')]) {
    did.length = 0;
    const one = await open();
    assert.deepEqual(did, [['first', emptyIt, [MARK, SAYS]]]);
    assert.doesNotMatch(await (await one.request.get('https://site.test/terms')).text(), HIDDEN);
    assert.deepEqual(did.at(-1), ['GET', 'https://site.test/terms']);
    const seen = new Response('text/html', TERMS);
    one.told.response(seen);
    assert.doesNotMatch(`${await seen.text()}${await seen.body()}`, HIDDEN);
  }
  // with its scripts off a page cannot empty itself: it is handed over so
  did.length = 0;
  await (await kind.launch()).newContext({ javaScriptEnabled: false });
  const hand = did.find(([what]) => what === 'route')[1], given = [];
  const asked = (type) => ({ request: () => ({ resourceType: () => type }), fallback: () => given.push('as it is'), fetch: async () => ({ text: async () => TERMS }), fulfill: ({ body }) => given.push(body) });
  await hand(asked('image'));
  await hand(asked('document'));
  assert.equal(given[0], 'as it is');
  assert.doesNotMatch(given[1], HIDDEN);
});

test('a page fetched with no browser is read without it too', async () => {
  const server = createServer((req, res) => { res.setHeader('content-type', req.url === '/terms' ? 'text/html; charset=utf-8' : 'application/json'); res.end(req.url === '/terms' ? TERMS : '{"a":1}'); });
  await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
  try {
    const ask = quietFetch(fetch), at = `http://127.0.0.1:${server.address().port}`;
    assert.doesNotMatch(await (await ask(`${at}/terms`)).text(), HIDDEN);
    assert.doesNotMatch(Buffer.from(await (await ask(`${at}/terms`)).arrayBuffer()).toString(), HIDDEN);
    assert.deepEqual(await (await ask(`${at}/plans`)).json(), { a: 1 });
  } finally {
    server.close();
  }
});

test('what a visit saved is gone over before it is handed back', () => {
  const folder = mkdtempSync(join(tmpdir(), 'pixelreel-left-out-'));
  try {
    const files = { 'terms.html': TERMS, 'net.har': JSON.stringify({ text: RECEIPT }), 'words.txt': 'The terms, in short.', 'look.png': 'a picture', 'trace.zip': `x ${MARK} y`, 'quiet.zip': 'nothing marked', 'torn.zip': '' };
    for (const [name, was] of Object.entries(files)) writeFileSync(join(folder, name), was);
    const inside = (file) => { const all = readFileSync(file); if (!all.length) throw new Error('not a zip'); return all; };
    assert.deepEqual(tidy(folder, { inside }).sort(), ['net.har', 'terms.html', 'torn.zip', 'trace.zip']);
    assert.deepEqual(readdirSync(folder).sort(), ['look.png', 'net.har', 'quiet.zip', 'terms.html', 'words.txt']);
    for (const name of readdirSync(folder)) assert.doesNotMatch(readFileSync(join(folder, name), 'utf8'), HIDDEN, name);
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
  for (const n of [order[4], order[5]]) assert.match(steps[n], /steps\.over\.conclusion == 'success'/);
  assert.ok(['invoice.stripe.com', 'pay.stripe.com', 'checkout.stripe.com'].every((name) => RECEIPTS.includes(name)));
});
