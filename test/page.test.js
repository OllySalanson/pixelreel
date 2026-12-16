import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { WORDS } from '../src/words.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('index.html');
const main = read('src/main.js');
describe('the player page', () => {
  // A button that changed its words used to change its width, so at the end of the example reel
  // "Play again" pushed the scene dots onto a second line and gave the page a scrollbar.
  for (const [id, variable] of [['play', 'playBtn'], ['mute', 'muteBtn']]) {
    it(`#${id} holds every label main.js shows on it, stacked so its width never changes`, () => {
      const button = new RegExp(`<button id="${id}"[^>]*class="[^"]*\\blabels\\b[^"]*"[^>]*>(.*?)</button>`).exec(html);
      assert.ok(button, `#${id} is a button with class "labels"`);
      // the Sound key's words each after a picture, all but the first in a part of their own
      const spans = [...button[1].matchAll(/<span( class="on")?>(?:<svg[^>]*>.*?<\/svg>)?([^<]+(?:<span>[^<]+<\/span>)?)<\/span>/g)].map(([whole, on, words]) => [whole, on, words.replace(/<\/?span>/g, '')]);
      assert.equal(spans.filter((m) => m[1]).length, 1, 'one label shows before the script runs');
      const call = new RegExp(`showLabel\\(${variable}, (.*)\\);`).exec(main);
      assert.ok(call, `main.js sets #${id} with showLabel`);
      // main.js shows the player's words by name (words.play), in the reel's language; the page itself holds the English
      const shown = [...call[1].matchAll(/words\.(\w+)/g)].map((m) => WORDS.english[m[1]]);
      assert.ok(shown.length >= 2 && shown.every(Boolean), 'every word it shows is one the player has');
      assert.deepEqual(spans.map((m) => m[2]).sort(), [...new Set(shown)].sort());
      for (const [language, words] of Object.entries(WORDS)) {
        assert.equal(new Set(shown.map((_, i) => words[[...call[1].matchAll(/words\.(\w+)/g)][i][1]])).size, new Set(shown).size, `${language} has a different word for each`);
      }
    });
  }
});

describe('a page with no recordings', () => {
  // A reel the Claude skill made plays in the device's own voice, which Olly found flat in a chat
  // (11 Dec 2026): under the player it says so, in the reel's language, with a link to Peter's.
  it('says, in every language, that it reads in the device\'s voice and where Peter\'s is', () => {
    for (const [language, words] of Object.entries(WORDS)) {
      assert.equal(words.device?.split('{link}').length, 2, `${language} has the words, with one {link} in them`);
    }
    assert.match(main, /dataset\.sound === 'off'/, 'main.js shows them only on a page with no recordings');
    assert.match(main, /'https:\/\/pixelreel\.pro\/claude'/, 'and links to the page that adds Pixel Reel to Claude');
  });
});

describe('the banner maker page', () => {
  const maker = read('export.html');

  // In a 170px column the Scene select cut "7. No recording? No problem" to "7. No recording",
  // and the Detail select cut "3x: sharpest text", even at 1280px wide.
  it('puts the Scene select in the wide Reel row, where long scene titles fit', () => {
    const row = /<div class="wide">((?:(?!<\/div>).)*)<\/div>/s.exec(maker);
    assert.ok(row && row[1].includes('id="reel"'), 'the first wide row holds the Reel box');
    assert.match(row[1], /<select id="scene">/);
  });

  it('keeps the other form columns wide enough for "3x: sharpest text"', () => {
    const min = /\.maker form \{[^}]*minmax\((\d+)px, 1fr\)/.exec(maker);
    assert.ok(min, 'the form is a grid of columns with a minimum width');
    // 18px Verdana: about 155px of text, plus 20px of padding, 6px of border and the select's arrow.
    assert.ok(Number(min[1]) >= 200, `columns are at least 200px, not ${min[1]}px`);
  });
});
