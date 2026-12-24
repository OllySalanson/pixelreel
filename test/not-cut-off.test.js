import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawCaption, frameLayout } from '../scripts/video.mjs';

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

describe("a narrator's card on a phone, at the biggest letters spaced widest", () => {
  it('is no wider than its place, with the longest name whole in it', () => {
    const phone = css.slice(css.indexOf('  .voices-list { --gap: 0.5rem;'));
    assert.match(phone, /\n {2}\.voice \{ grid-template-columns: minmax\(0, 1fr\); \}\n {2}html\[data-space="3"\] \.voice-name \{ font-size: min\(1\.5rem, 6\.5vw\); \}/);
  });
});

describe('the words under a reel, in its video', () => {
  /** What is written in a video's caption band, each run of words with its room: letters are half as wide as they are tall. */
  const written = (scenes, index = 0) => {
    const texts = [], dots = [], g = {
      font: '', setTransform() {}, fillRect(x, y, w) { if (w < 100) dots.push(x); },
      measureText(str) { return { width: (str.length * Number(/(\d+)px/.exec(this.font)[1])) / 2 }; },
      fillText(str, x, y) { texts.push({ str, x, y, end: x + this.measureText(str).width, foot: y + Number(/(\d+)px/.exec(this.font)[1]) }); }
    };
    drawCaption(g, frameLayout(4), scenes, index, 1e6);
    return { texts, dots: Math.min(...dots) };
  };
  const scene = { title: 'Read it', caption: 'Look at the dials.' };

  it('keeps a long title clear of the dots, and a long address on the video', () => {
    const title = 'What happens if you do nothing at all about the letter they sent', address = 'https://www.example.gov.uk/government/publications/challenge-a-penalty-charge-notice';
    const { texts, dots } = written([{ title, caption: `Write to them, or go to ${address} today.` }, ...Array(7).fill(scene)]);
    const words = texts.map((one) => one.str).join('');
    assert.ok(texts.map((one) => one.str).join(' ').includes('they sent') && words.includes(address), 'every word is there');
    const heading = texts.filter((one) => title.includes(one.str.replace('1. ', '')));
    assert.ok(heading.length > 1 && heading.every((one) => one.end < dots), JSON.stringify({ heading, dots }));
    for (const one of texts) assert.ok(one.end <= 1280 - 40 && one.foot <= 1080, JSON.stringify(one));
    assert.ok(texts[heading.length].y >= heading.at(-1).foot, 'and the caption under all of the title');
  });

  it('leaves a title that fits as big as it was', () => {
    const { texts } = written([scene, scene]);
    assert.deepEqual([texts[0].str, texts[0].x, texts[0].y, texts[0].foot - texts[0].y], ['1. Read it', 40, 744, 64]);
  });
});
