// The picture bank's page as its scripts make it (site/js/bank.js, daft.js), with a service that answers late, or not at first.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { startBank } from '../site/js/bank.js';
import { onPage, settle } from './small-page.js';

const NAMES = { groups: [{ group: 'animals', title: 'Animals', names: ['penguin', 'dog', 'hot-dog', 'snowman'] }] }, ROWS = { rows: ['kk', 'kk'] };
const PICTURES = { pictures: Object.fromEntries(['penguin', 'dog', 'hot-dog', 'snowman', 'zebra', 'granny'].map((name) => [name, ROWS])) };

/** The page open at `address`, `gone(path)` true for what does not come. */
async function onBank({ address = '/bank', gone = () => false, waits = () => null, online = true }, work) {
  const answer = async (path) => {
    if (gone(path)) throw new TypeError('Failed to fetch');
    await waits(path);
    return Response.json(path.endsWith('names.json') ? NAMES : path.endsWith('words.json') ? { words: { dog: 'a puppy' } } : PICTURES);
  };
  const frames = [], stands = {
    IntersectionObserver: class { constructor(heard) { this.heard = heard; } observe(target) { this.heard([{ isIntersecting: true, target }]); } unobserve() {} }, ResizeObserver: class { observe() {} },
    requestAnimationFrame: (then) => frames.push(then), cancelAnimationFrame() {}, ImageData: class {}, window: { devicePixelRatio: 1 }, innerHeight: 800, innerWidth: 400, scrollY: 0, scrollTo() {}
  };
  const were = Object.keys(stands).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const [name, value] of Object.entries(stands)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  try {
    await onPage(sitePage('bank', 'https://reels.example'), { address, answer, online }, async (page) => {
      page.document.addEventListener ??= () => {};
      startBank();
      await settle();
      const { $ } = page, find = async (words) => { $('bank-q').value = words; await $('bank-q').tell('input'); await settle(180); };
      const says = () => [...$('daft').querySelectorAll('.daft-words')].map((part) => part.textContent).join(' ');
      await work({ ...page, find, says, asks: (path) => page.asked.filter(([asked]) => asked.endsWith(path)).length });
    });
  } finally {
    for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
  }
}

describe('the picture bank\'s page', () => {
  it('shows the cartoon once a picture that a search found is put in it', async () => {
    // the search stands in the cartoon's place, so the press changed a cartoon that nobody could see (25 Dec 2026)
    await onBank({}, async ({ $, find, says }) => {
      await find('snowman');
      assert.deepEqual([$('bank-browse').hidden, $('bank-results').hidden], [true, false]);
      await $('bank-results').querySelector('[data-name="snowman"]').parent.parent.tell('click', { target: $('bank-results').querySelector('[data-name="snowman"]') });
      await settle();
      assert.equal($('bank-look-into').hidden, false);
      await $('bank-look-into').tell('click');
      assert.deepEqual([$('bank-look').open, $('bank-q').value, $('bank-browse').hidden, $('bank-results').hidden], [false, '', false, true]);
      assert.match(says(), /^A snowman eats/);
    });
  });

  it('asks again for the names when somebody types, or the internet comes back, and says why until they come', async () => {
    let off = true;
    await onBank({ gone: () => off, online: false }, async ({ $, find, tell, asks }) => {
      assert.match($('bank-loading').textContent, /^You are not online\./);
      await find('dog');
      assert.match($('bank-found').textContent, /^You are not online\./, 'under the box they are typing in');
      assert.equal(asks('names.json'), 1, 'and with no internet nothing is asked at each letter');
      off = false;
      tell('online');
      await settle();
      assert.equal($('bank-results').hidden, false);
      assert.match($('bank-found').textContent, /^\d+ pictures?$/);
      assert.equal($('bank-loading') ?? null, null, 'and the shelves stand where the line was');
    });
  });

  it('asks once more where the internet comes back while the first ask is still on the line that had gone', async () => {
    // "online" was heard while it was asking, and let go; then that ask failed, and nothing asked again until somebody typed (25 Dec 2026)
    const lost = [];
    await onBank({ waits: (path) => (lost.length < 2 && /names|cartoon/.test(path) ? new Promise((_, no) => { lost.push(() => no(new TypeError('Failed to fetch'))); }) : null) }, async ({ $, tell, asks }) => {
      assert.deepEqual([asks('names.json'), asks('cartoon.json'), lost.length], [1, 1, 2]);
      tell('online');
      await settle();
      assert.deepEqual([asks('names.json'), asks('cartoon.json')], [1, 1], 'it may still come');
      for (const no of lost) no();
      await settle();
      assert.deepEqual([asks('names.json'), asks('cartoon.json'), $('bank-loading') ?? null, $('daft').querySelector('.daft-says').textContent], [2, 2, null, '']);
    });
  });

  it('reads a word as another only with every word there to look in', async () => {
    // "puppy" was read as "poppy" where the other words could not be fetched: the dog is found by one of them (25 Dec 2026)
    await onBank({ gone: (path) => path.endsWith('words.json') }, async ({ $, find }) => {
      await find('dogg');
      assert.equal($('bank-results').hidden, true);
      assert.doesNotMatch($('bank-found').textContent, /Did you mean/);
    });
    await onBank({}, async ({ $, find }) => { await find('snowmann'); assert.equal($('bank-found').textContent, 'Did you mean snowman? 1 picture'); });
  });

  it('asks again for the cartoon\'s pictures at a press, and takes back that they could not be fetched', async () => {
    let off = true;
    await onBank({ gone: (path) => off && path.endsWith('cartoon.json') }, async ({ $, asks }) => {
      const line = () => $('daft').querySelector('.daft-says').textContent;
      assert.match(line(), /could not be fetched\. Press any line to try again\.$/);
      off = false;
      await $('daft').querySelector('[data-part="where"]').tell('click');
      await settle();
      assert.deepEqual([asks('cartoon.json'), line()], [2, '']);
    });
  });

  it('opens on the cartoon its address says, whichever the page kept for no internet had on it', async () => {
    await onBank({ address: '/bank?cartoon=zebra.fights.kettle.courtroom' }, async ({ says }) => { assert.equal(says(), 'A zebra fights a kettle in court'); });
    await onBank({ address: '/bank?cartoon=zebra.fights.nobody.nowhere' }, async ({ says }) => { assert.match(says(), /^A penguin eats a double-decker bus/); });
  });

  it('never has anybody do something to one of themselves, whichever part a picture is put in', async () => {
    await onBank({ address: '/bank?cartoon=zebra.eats.snowman.courtroom' }, async ({ $, find, says }) => {
      await find('snowman');
      await $('bank-results').querySelector('[data-name="snowman"]').parent.parent.tell('click', { target: $('bank-results').querySelector('[data-name="snowman"]') });
      await $('bank-look-into').tell('click');
      assert.match(says(), /^A snowman eats (?!a snowman)/);
    });
  });
});
