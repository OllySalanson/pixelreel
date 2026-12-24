// A browser set to refuse cookies, which Chrome calls all site data: even naming localStorage throws there. One unguarded name, read
// as the page woke, stopped every part after it: Play said Starting for ever, and Make it and Sign in did nothing (24 Dec 2026).
// Here the page's own scripts wake, all of them, on the page as it is sent.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { COOKIES_SAYS } from '../site/js/door.js';
import { onPage, settle } from './small-page.js';

const BASE = 'https://reels.example', ID = 'abcdefghijklmnopqrstuv';
const DOOR = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' } };

/** What a page's scripts ask of a browser beyond what onPage gives, each doing nothing. */
const watcher = class { observe() {} unobserve() {} disconnect() {} };
const BROWSER = {
  matchMedia: () => ({ matches: false, addEventListener() {} }), innerWidth: 390, innerHeight: 844, scrollY: 0, IntersectionObserver: watcher, ResizeObserver: watcher, MutationObserver: watcher,
  Audio: class { addEventListener() {} pause() {} load() {} play() { return Promise.resolve(); } }, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  getComputedStyle: () => ({ visibility: 'visible', fontSize: '16px', getPropertyValue: () => '' }), scrollTo() {}, scrollBy() {}
};

/** What is asked for and never comes, so nothing of the page goes on once a test is over. */
const never = () => new Promise(() => {});

/** Opens `html` in a browser that refuses to keep anything, wakes the whole page, and runs `work` on it. */
let opened = 0;
const refusing = (html, answer, work) => onPage(html, { answer }, async (page) => {
  const given = { ...BROWSER, window: globalThis }, refused = ['localStorage', 'sessionStorage'];
  const were = [...Object.keys(given), ...refused].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  for (const name of refused) Object.defineProperty(globalThis, name, { get() { throw new DOMException('The operation is insecure.', 'SecurityError'); }, configurable: true });
  globalThis.navigator.cookieEnabled = true;   // as Chrome said with all of them refused
  try {
    await import(`../site/js/main.js?${++opened}`);   // a part that fails to wake throws, and fails the test by itself
    await settle();
    await work(page);
  } finally {
    for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
  }
});

describe('a browser that refuses cookies', () => {
  it('wakes the whole page, and Make it makes a reel', async () => {
    const answer = (path, body) => (path === '/try' && body ? Response.json({ id: ID, key: 'k'.repeat(22), watch: `/r/${ID}` }) : never());
    await refusing(sitePage('home', BASE, { values: { here: 'on' } }), answer, async ({ $, document, asked, went }) => {
      assert.equal(document.documentElement.dataset.ready, 'true', 'every part of it has had its turn');
      $('mynotes-box').value = 'How do kettles work?';
      await $('mynotes-box').tell('input');
      await $('mynotes-add').tell('submit');
      for (let i = 0; i < 200 && !went.length; i++) await settle(5);
      assert.deepEqual(asked.filter(([path, body]) => path === '/try' && body).map(([, body]) => body.notes), [['How do kettles work?']]);
      assert.deepEqual(went, [`/r/${ID}`]);
    });
  });

  it('says why signing in cannot work, with no way in to press', async () => {
    await refusing(sitePage('home', BASE, { door: DOOR, values: { here: 'on' } }), (path) => (path === '/account' ? Response.json({ signedIn: false }) : never()), async ({ $, document }) => {
      const panel = $('account');
      Object.assign(panel, { open: false, showModal() { this.open = true; }, close() { this.open = false; } });
      $('account-title').focus = () => {};
      await document.querySelector('.top-account').tell('click');
      await settle();   // asked whether they are signed in all the same
      assert.equal(panel.open, true);
      assert.equal($('account-says').textContent, COOKIES_SAYS);
      for (const id of ['account-companies', 'account-email', 'account-number', 'account-link', 'account-joining']) assert.equal($(id)?.hidden ?? true, true, id);
    });
  });

  it('is asked for what it keeps only where a refusal is caught', () => {
    const folder = new URL('../site/js/', import.meta.url), bare = [];
    for (const file of readdirSync(folder).filter((name) => name.endsWith('.js') && name !== 'stored.js')) {
      let depth = 0; const tries = [];
      for (const [i, line] of readFileSync(new URL(file, folder), 'utf8').split('\n').entries()) {
        const code = line.replace(/'(?:[^'\\]|\\.)*'|\/\*.*?\*\/|\/\/.*$|^\s*\*.*$/g, '');
        for (const [word] of code.matchAll(/\btry\s*\{|[{}]|\b(?:local|session)Storage\b/g)) {
          if (word.startsWith('try')) tries.push(depth++);
          else if (word === '{') depth++;
          else if (word === '}') { if (tries.at(-1) === --depth) tries.pop(); } else if (!tries.length) bare.push(`${file}:${i + 1}`);
        }
      }
    }
    assert.deepEqual(bare, [], 'deviceStorage() and tabStorage() (stored.js) are safe anywhere');
  });
});
