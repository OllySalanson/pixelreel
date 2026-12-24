import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
/** The body of the first rule for exactly `selector`, at the start of a line. */
const rule = (selector) => css.split('\n').find((line) => line.startsWith(`${selector} {`)) ?? '';

describe('the words under a reel, on a narrow phone or in the biggest letters', () => {
  it('breaks an address too long for its line, rather than widen every line of the reel past the edge of the phone', () => {
    // every caption of a reel shares one cell, so all are as wide as the widest can be made: with "break-word" that is its longest
    // word, whole, and one email address to write to had every line of the reel run off the side (24 Dec 2026)
    assert.match(rule('.reel-words > p'), /overflow-wrap: anywhere;/);
  });
});
