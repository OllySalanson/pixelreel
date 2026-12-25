// Words, and the line round what the keyboard is on, can be seen on whatever they stand on: each paper, a wall of a page's own, a printed sheet, and a device's own high contrast.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = (name) => readFileSync(new URL(`../site/css/${name}.css`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const site = css('site'), ground = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
/** How much brighter one colour is than another, as the rules for readable text count it: 1 (the same) to 21. */
const contrast = (a, b) => { const [low, high] = [ground(a), ground(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };
/** All that is said between the braces of an `@media` of `query`, every one of them together. */
const inMedia = (sheet, query) => {
  let all = '';
  for (let at = sheet.indexOf(`@media ${query} {`); at >= 0; at = sheet.indexOf(`@media ${query} {`, at + 1)) {
    let deep = 0, end = sheet.indexOf('{', at);
    do { deep += { '{': 1, '}': -1 }[sheet[end]] ?? 0; end++; } while (deep);
    all += sheet.slice(sheet.indexOf('{', at) + 1, end - 1);
  }
  return all;
};

describe('what a page stands its words on', () => {
  it('has the narrators\' names on the paper\'s own card in How it works, so they can be read on Dark paper, which comes by itself', () => {
    const panel = /\n\.floor-voices \{([^}]*)\}/.exec(css('house'))[1];
    assert.match(panel, /background: var\(--card\); color: var\(--ink\); border: 3px solid var\(--line\);/, 'dark words on a dark card were 1.1 to 1');
    assert.match(panel, /--focus: var\(--ink\);/);
  });
  it('has the line round what the keyboard is on seen on every wall of a page\'s own', () => {
    const of = (name, rule) => new RegExp(`(?:^|\\n)[^\\n]*${rule}[^{\\n]*\\{[^}]*--focus: (#[0-9a-f]{6})`).exec(css(name))?.[1];
    for (const [name, rule, ...walls] of [
      ['delete', '\\.tip', '#ecc3ad'], ['delete', '\\.tip\\[data-gone\\]', '#141b2d'], ['lost', '\\.lost-top', '#8a5a33'], ['examples', '\\.asked', '#0b1322'], ['answer', '\\.strip > li', '#fffcf2'], ['crowd', '\\.crowd-stand', '#8fd3f7', '#6cbf5b'],
      ['pocket', '\\.fone-screen', '#d9e2ee', '#fffcf2'], ['pocket', '\\.home-app', '#24476b'], ['house', 'main', '#fffcf2', '#8fd0f5', '#e8b84a'], ['house', '\\.house-car', '#0b0f1c', '#6b4a34'], ['house', '\\.floor:is\\(\\.floor-check', '#26355c', '#4f2a4b', '#574f64']
    ]) for (const wall of walls) assert.ok(contrast(of(name, rule), wall) >= 3, `${name}.css ${rule} on ${wall}: ${contrast(of(name, rule), wall).toFixed(2)}`);
  });
  it('gives back the paper\'s own ring to the box in a comic\'s last square, which stands on the paper\'s card', () => {
    assert.match(css('answer'), /\.strip > \.strip-box \{ background: var\(--card\); color: var\(--ink\); --focus: inherit; \}/, 'its frame is drawn in it while somebody writes: dark on dark, it went');
  });
  it('has Your reels say its name before its list has come: cream only on the night it is empty on', () => {
    for (const [, rule] of site.matchAll(/\n {2}([^\n{]*\.mine-none:not\(\[hidden\]\)[^\n{]*)\{/g)) assert.match(rule, /^:root:not\(\[data-mine\]\) /, rule);
  });
  it('has Download video\'s picture in its words\' own colour, as it was the colour of the key on Dark paper', () => {
    assert.match(site, /\.menu-list \[data-send-by="video"\] \.px path \{ fill: currentColor; \}/);
  });
});

describe('a printed page', () => {
  it('has every pale word dark, as a printer leaves out what they stood on', () => {
    const print = inMedia(site, 'print');
    for (const one of ['.ask', '.ask-label', 'code.address', '.doc code.address', '.seat', '.poster', '.poster :is(.poster-title, .poster-meta, .poster-meta *, .poster-taught)', '.you-list > .you-top']) {
      assert.ok([...print.matchAll(/([^{}]+)\{([^}]*)\}/g)].some(([, rule, does]) => rule.split(/,(?![^(]*\))/).map((part) => part.trim()).includes(one) && /background: none; color: #000;/.test(does)), one);
    }
    assert.match(print, /\.sofa > canvas, \.sofa-screen \{ display: none !important; \}/, 'nor a block of dark ink');
    for (const [name, one] of [['house', '.house-board, .house, .floor { background: none; }'], ['claude', '.chat-you { background: none; color: #000; }'], ['crowd', '.real { background: none; color: #000; }']]) assert.ok(inMedia(css(name), 'print').includes(one), `${name}: with their grounds out too, for whoever prints those: ${one}`);
  });
  it('prints the gold under each scene\'s number, as it lies on the corner of its picture', () => {
    assert.match(inMedia(site, 'print'), /\.storyboard \.step-n \{[^}]*print-color-adjust: exact; print-color-adjust: exact; \}/);
  });
  it('has what a reel says of its facts beside its square, and an answer\'s sources written out', () => {
    const page = readFileSync(new URL('../site/pages/reel.html', import.meta.url), 'utf8');
    assert.match(page, /<p class="sheet-made">[^<]*<span class="sheet-official" id="sheet-official"><\/span><\/p>\s*<\/div>/);
    assert.match(inMedia(site, 'print'), /\.sheet-made \{ display: block;[^}]*\}\s*\.sheet-official > span \{ display: block;/);
    assert.match(css('answer'), /\.strip-from a::after \{ content: ' \(' attr\(href\) '\)'/);
  });
});

describe('a device\'s own high contrast', () => {
  it('has an edge round all that only a shadow drew, and a sign where gold was the only one', () => {
    const high = inMedia(site, '(forced-colors: active)');
    assert.match(high, /\.line-box, \.line-keys button, \.reel-stop, \.guess-key > span, \.starter, \.reel-turn > button \{ border: 2px solid ButtonText; \}/);
    assert.match(high, /\.line-box:focus \{ outline: 2px solid Highlight; \}/);
    assert.match(high, /\.reel-words span\.now \{ text-decoration: underline; \}/);
    assert.match(high, /:is\(\.place-list button, \.voicing-accents button, \.easier-one\)\[aria-pressed="true"\] \{ forced-color-adjust: none;/);
    assert.match(inMedia(css('bank'), '(forced-colors: active)'), /\.bank-slide::before \{ forced-color-adjust: none; background: ButtonText; \}/);
  });
});
