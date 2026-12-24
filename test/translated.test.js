// The site read through a browser that translates it, as Chrome offers to anybody whose own language is another: the words on the
// page change under its scripts, so nothing may be known by what it says. A ready question, pressed, put its translated words in
// the box and played nothing, and Make it then spent the one free reel; and Pause went blank as a reel played (24 Dec 2026).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { playerHtml, sitePage } from '../service/site.mjs';
import { startNotes } from '../site/js/notes.js';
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

  it('never knows a question by the words on the page, which are the visitor\'s language there', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.doesNotMatch(notes, /\b(?:one|li)\.textContent/);
    for (const button of pageOf(sitePage('home', BASE, { values: { here: 'on' } })).querySelectorAll('.mynotes-try-one')) assert.equal(button.dataset.tryNote, button.textContent);
  });

  it('shows Play, Pause and Again by their places in the key', () => {
    const [, key] = /class="reel-play"[^>]*>(.*?)<\/button>/.exec(playerHtml('gas-meter'));
    assert.deepEqual([...key.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map(([, says]) => says), ['Play', 'Pause', 'Again']);
    const player = readFileSync(new URL('../site/js/player.js', import.meta.url), 'utf8');
    assert.match(player, /const word = state\.playing \? 1 : state\.ended \? 2 : 0;\n\s+\[\.\.\.this\.playKey\.children\]\.forEach\(\(span, i\) => span\.classList\.toggle\('on', i === word\)\);/);
  });
});
