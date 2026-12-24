import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), css = read('site/css/site.css');
/** Every rule for exactly `selector` at the start of a line, in `of`. */
const rules = (selector, of = css) => of.split('\n').filter((line) => line.startsWith(`${selector} {`)).join('\n');

describe('the words under a reel, on a narrow phone or in the biggest letters', () => {
  it('breaks an address too long for its line, rather than widen every line of the reel past the edge of the phone', () => {
    // every caption of a reel shares one cell, so all are as wide as the widest can be made: with "break-word" that is its longest
    // word, whole, and one email address to write to had every line of the reel run off the side (24 Dec 2026)
    assert.match(rules('.reel-words > p'), /overflow-wrap: anywhere;/);
  });

  it('and does so in the player a chat shows, and in a reel saved as a page of its own', () => {
    assert.match(rules('.caption', read('src/pixelreel.css')), /overflow-wrap: anywhere;/);
  });
});
