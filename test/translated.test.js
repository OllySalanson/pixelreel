// The site read through a browser that translates it, as Chrome offers to anybody whose own language is another: the words on the
// page change under its scripts, so nothing may be known by what it says. A ready question, pressed, put its translated words in
// the box and played nothing, and Make it then spent the one free reel; and Pause went blank as a reel played (24 Dec 2026).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { playerHtml, SITE_PAGES, sitePage } from '../service/site.mjs';
import { createAloud } from '../site/js/aloud.js';
import { startBank } from '../site/js/bank.js';
import { SIGN_UP_SAYS } from '../site/js/door.js';
import { NOTHING_SAYS, UNREAD_SAYS } from '../site/js/given.js';
import { startNotes } from '../site/js/notes.js';
import { ANYWHERE, namesIn, placeList, placesFound, startPlace } from '../site/js/place.js';
import { onPage, pageOf, settle } from './small-page.js';

const BASE = 'https://reels.example', ID = 'abcdefghijklmnopqrstuv';

describe('a page the browser has translated', () => {
  it('plays a ready question as soon as it is pressed, whatever its button says', async () => {
    const page = sitePage('home', BASE, { values: { here: 'on' } });
    const answer = async (path, body) => Response.json(path.startsWith('/try?ready') ? { ready: ['Why does popcorn pop?'] } : body ? { id: ID, key: 'k'.repeat(22), watch: `/r/${ID}` } : {});
    await onPage(page, { answer }, async ({ $, document, asked, went }) => {
      const were = ['MutationObserver', 'getComputedStyle'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
      Object.defineProperty(globalThis, 'MutationObserver', { value: class { observe() {} disconnect() {} }, configurable: true, writable: true });
      Object.defineProperty(globalThis, 'getComputedStyle', { value: () => ({ visibility: 'visible', getPropertyValue: () => '' }), configurable: true, writable: true });
      try {
        startNotes('make', { first: true }).ready();
        const one = [...document.querySelectorAll('.mynotes-try-one')].find((button) => button.textContent === 'Why does popcorn pop?');
        one.textContent = '¿Por qué explotan las palomitas?';
        Object.assign($('mynotes-make'), { focus() {}, scrollIntoView() {}, click() { return $('mynotes-add').tell('submit'); } });
        await one.tell('click');
        for (let i = 0; i < 200 && !went.length; i++) await settle(5);
        assert.deepEqual(asked.filter(([path, body]) => path === '/try' && body).map(([, body]) => body.notes), [['Why does popcorn pop?']], 'the question itself, as it is kept ready');
        assert.deepEqual(went, [`/r/${ID}`], 'and it goes to its reel');
        assert.equal(one.textContent, '¿Por qué explotan las palomitas?');
      } finally {
        for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
      }
    });
  });

  /** The home page with its box awake, and what a browser that translates pages does to a line of it: other words in the same places. */
  const atBox = (work, answer = async () => Response.json({})) => onPage(sitePage('home', BASE, { values: { here: 'on' } }), { answer }, async (page) => {
    const were = ['MutationObserver', 'getComputedStyle'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    Object.defineProperty(globalThis, 'MutationObserver', { value: class { observe() {} disconnect() {} }, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'getComputedStyle', { value: () => ({ visibility: 'visible', getPropertyValue: () => '' }), configurable: true, writable: true });
    try {
      startNotes('make', { first: true }).ready();
      Object.assign(page.$('mynotes-make'), { focus() {}, scrollIntoView() {} });
      const says = page.$('mynotes-says'), type = (words) => { page.$('mynotes-box').value = words; return page.$('mynotes-box').tell('input'); };
      const translate = (line = says) => { for (const [at, node] of line.nodes.entries()) if (typeof node === 'string') line.nodes[at] = `(traducido) ${node}`; else translate(node); };
      await work({ ...page, says, type, translate });
    } finally {
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('takes back what it said of a link it cannot read, once a question is typed in its place', () => atBox(async ({ says, type, translate, $ }) => {
    await type('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    assert.ok(UNREAD_SAYS.includes(says.textContent), says.textContent);
    translate();
    await type('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1');
    assert.match(says.textContent, /^\(traducido\)/, 'and is not said again for every letter');
    await type('Why do cats purr?');
    assert.equal(says.textContent, '');
    await type('???');
    await $('mynotes-add').tell('submit');
    assert.equal(says.textContent, NOTHING_SAYS);
    translate();
    await type('Why do cats purr?');
    assert.equal(says.textContent, '');
  }));

  it('takes back what it said of a link to a reel, and never what something else has said there since', () => atBox(async ({ says, type, translate, $ }) => {
    globalThis.location.host = 'reels.example';
    await type(`${BASE}/r/${ID}`);
    assert.equal(says.querySelector('a').getAttribute('href'), `/r/${ID}`);
    translate();
    await $('mynotes-list').querySelector('button').tell('click');
    await type('Why do cats purr?');
    assert.doesNotMatch(says.textContent, /reel already/);
    await type('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    says.textContent = 'letter.pdf added.';
    await type('Why do cats purr?');
    assert.equal(says.textContent, 'letter.pdf added.');
  }));

  it('is done with Sign in to make more once they have signed in', () => atBox(async ({ says, type, translate, $, tell }) => {
    await type('Why do cats purr?');
    await $('mynotes-add').tell('submit');
    for (let i = 0; i < 200 && says.textContent !== SIGN_UP_SAYS.more; i++) await settle(5);
    assert.equal(says.textContent, SIGN_UP_SAYS.more);
    translate();
    tell('pixelreel-account', { signedIn: true });
    assert.equal(says.textContent, '');
  }, async (path, body) => (body ? Response.json({ error: SIGN_UP_SAYS.more, signup: true }, { status: 401 }) : Response.json({}))));

  it('finds a country by the name the list shows, and by its name in the visitor\'s own language', async () => {
    await onPage(sitePage('how', BASE), { answer: async () => Response.json({}) }, async ({ $, document }) => {
      startPlace();
      const list = $('place').querySelector('.place-list'), find = $('place').querySelector('input'), seen = () => list.children.filter((li) => !li.hidden).map((li) => li.querySelector('button').dataset.pick);
      await document.querySelector('[data-open="place"]').tell('click');
      assert.equal(seen().length, placeList().length + 1);
      for (const button of list.querySelectorAll('button')) if (button.dataset.pick === 'DE') button.textContent = 'Alemania'; else if (button.dataset.pick === 'GR') button.textContent = 'اليونان'; else if (button.dataset.pick === ANYWHERE) button.textContent = 'En cualquier lugar';
      for (const [typed, place] of [['Alemania', 'DE'], ['alem', 'DE'], ['Germany', 'DE'], ['اليونان', 'GR'], ['cualquier', ANYWHERE]]) {
        find.value = typed;
        await find.tell('input');
        assert.deepEqual(seen(), [place], typed);
      }
    });
    const found = (typed, ...languages) => placesFound(placeList().map((one) => ({ ...one, own: namesIn(one.place, languages) })), typed).map((one) => one.place);
    assert.deepEqual(found('Deutschland', 'de-DE', 'en'), ['DE']);
    assert.deepEqual(found('Германия', 'ru'), ['DE']);
    assert.deepEqual(found('德国', 'zh-CN'), ['DE']);
    assert.deepEqual(found('Deutschland', 'en-GB'), [], 'nobody is asked to read a language they do not have');
    assert.deepEqual([namesIn('GB-SCT', ['de']), namesIn(ANYWHERE, ['de']), namesIn('DE', ['not a language', 'en-US'])], [[], [], []]);
    assert.equal(found('uk', 'de')[0], 'GB', 'and the best is still first');
  });

  it('reads a page aloud in the language it is in as it is pressed', () => {
    const said = [], page = { lang: 'en-GB' }, voices = [{ lang: 'en-GB', name: 'Daniel' }, { lang: 'es-ES', name: 'Monica' }];
    const speech = { getVoices: () => voices, speak: (u) => said.push(u), cancel() {} };
    const aloud = createAloud({ speech, Utterance: class { constructor(words) { this.text = words; } }, lang: () => page.lang, timer: { set() {}, clear() {} } });
    const last = () => { const { text, lang, voice } = said.at(-1); return [text, lang, voice?.name]; };
    aloud.say('How it works.', 1);
    assert.deepEqual(last(), ['How it works.', 'en-GB', 'Daniel']);
    page.lang = 'es';
    aloud.sayAll([{ words: 'Cómo funciona.', about: 2 }]);
    assert.deepEqual(last(), ['Cómo funciona.', 'es-ES', 'Monica']);
    aloud.say('On. Press a heading or a sentence to hear it.', 3, 'en-GB');
    assert.deepEqual(last(), ['Press a heading or a sentence to hear it.', 'en-GB', 'Daniel'], 'what the site says itself is in English');
    page.lang = 'pt';
    aloud.say('Como funciona.', 4);
    assert.deepEqual(last(), ['Como funciona.', 'pt', undefined], 'with no voice for it, the device is told the language and picks its own');
    const js = readFileSync(new URL('../site/js/aloud.js', import.meta.url), 'utf8');
    assert.match(js, /lang: \(\) => root\.lang \|\| 'en-GB'/);
    assert.match(js, /aloud\.say\('On\. Press a heading or a sentence to hear it\.', 'the choice', 'en-GB'\)/);
  });

  it('finds a picture in the bank by the name on the page, and says a word of another alphabet finds none', async () => {
    const names = { groups: [{ group: 'animals', title: 'Animals', names: ['dog', 'hot-dog', 'black-cat'] }] };
    await onPage(sitePage('bank', BASE), { answer: async (path) => Response.json(path.endsWith('names.json') ? names : path.endsWith('words.json') ? { words: { dog: 'puppy' } } : { pictures: {} }) }, async ({ $, document }) => {
      const stands = { IntersectionObserver: class { constructor(heard) { this.heard = heard; } observe(target) { this.heard([{ isIntersecting: true, target }]); } unobserve() {} }, ResizeObserver: class { observe() {} }, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, innerHeight: 800 };
      const were = Object.keys(stands).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
      for (const [name, value] of Object.entries(stands)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
      try {
        startBank();
        await settle();
        const find = async (words) => { $('bank-q').value = words; await $('bank-q').tell('input'); await settle(180); return $('bank-results').hidden ? $('bank-none-says').textContent : $('bank-results').querySelectorAll('.bank-tile').map((tile) => tile.dataset.name); };
        assert.deepEqual(await find('dog'), ['dog', 'hot-dog']);
        assert.equal(await find('perro'), 'Nobody has drawn "perro" yet.');
        assert.equal(await find('كلب'), 'Nobody has drawn "كلب" yet.', 'and never every picture there is');
        for (const [name, shown] of [['dog', 'Perro'], ['black-cat', 'قط أسود']]) document.querySelector(`#bank-album [data-name="${name}"] .bank-name`).textContent = shown;
        assert.deepEqual([await find('perro'), await find('قط'), await find('dog'), await find('puppy')], [['dog'], ['black-cat'], ['dog', 'hot-dog'], ['dog']]);
      } finally {
        for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
      }
    });
  });

  it('asks no line on the page what it says by the words in it', () => {
    for (const file of ['notes', 'watch', 'till', 'mine']) {
      const js = readFileSync(new URL(`../site/js/${file}.js`, import.meta.url), 'utf8');
      assert.doesNotMatch(js, /includes\((?:says|remakeSays)\.textContent\)|(?:says|remakeSays)\.textContent(?:\.startsWith| [!=]== (?!PAID_SAYS\.wait))|textContent === UNSUMMED|heading\.textContent [!=]== (?!WRITING_TITLE)/, file);
    }
  });

  it('never knows a question by the words on the page, which are the visitor\'s language there', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.doesNotMatch(notes, /\b(?:one|li)\.textContent/);
    for (const button of pageOf(sitePage('home', BASE, { values: { here: 'on' } })).querySelectorAll('[data-try-note]')) assert.equal(button.dataset.tryNote, button.textContent);
  });

  it('has the Aa of Easier reading left as it is, a picture of two letters and no word', () => {
    // in Spanish it became the Automobile Association, on every page, and in Arabic a sigh (24 Dec 2026)
    for (const [name, page] of [...Object.values(SITE_PAGES).map((one) => [one, sitePage(one, BASE)]), ['home, its box awake', sitePage('home', BASE, { values: { here: 'on' } })]]) {
      const all = [...page.matchAll(/<[^>]*>Aa(?=<)/g)].map(([tag]) => tag);
      assert.ok(all.length, name);
      for (const tag of all) assert.match(tag, / translate="no"/, name);
    }
  });

  it('shows Play, Pause and Again by their places in the key', () => {
    const [, key] = /class="reel-play"[^>]*>(.*?)<\/button>/.exec(playerHtml('gas-meter'));
    assert.deepEqual([...key.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map(([, says]) => says), ['Play', 'Pause', 'Again']);
    const player = readFileSync(new URL('../site/js/player.js', import.meta.url), 'utf8');
    assert.match(player, /const word = state\.playing \? 1 : state\.ended \? 2 : 0;\n\s+\[\.\.\.this\.playKey\.children\]\.forEach\(\(span, i\) => span\.classList\.toggle\('on', i === word\)\);/);
  });
});
