// Easier reading in one press (site/js/easier.js): the same words in six looks, and a press on the easiest puts the whole site in it.
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { HEARD, LOOKS, SAYS, startEasier } from '../site/js/easier.js';

const file = (path) => readFileSync(join(import.meta.dirname, '..', path), 'utf8');
const layout = file('site/layout.html'), css = file('site/css/site.css'), panel = /<dialog class="comfort"[\s\S]*?<\/dialog>/.exec(layout)[0];

/** A part of a page, as much of one as the panel asks for. */
class Part {
  constructor(name) { Object.assign(this, { name, dataset: {}, parts: [], attributes: {}, heard: {}, hidden: true, textContent: '' }); }
  append(...parts) { this.parts.push(...parts); }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  addEventListener(kind, run) { (this.heard[kind] ??= []).push(run); }
  press() { for (const run of this.heard.click ?? []) run({ type: 'click', preventDefault() {}, stopPropagation() {} }); }
  querySelector(which) { return which === '.easier-looks' ? this.looks : this.back; }
  focus() { this.focused = true; }
}

describe('Easier reading in one press', () => {
  const saved = Object.fromEntries(['document', 'addEventListener'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let now, page, root, pressed;
  const usual = { font: 'lexend', size: '1', space: '1', paper: 'cream', motion: 'on' };
  before(() => {
    globalThis.document = { createElement: (name) => new Part(name) };
    globalThis.addEventListener = (kind, run) => { page[kind] = run; };
  });
  after(() => { for (const [key, was] of Object.entries(saved)) if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key]; });
  beforeEach(() => {
    now = { ...usual, motion: 'off' };
    page = {};
    root = Object.assign(new Part('div'), { looks: new Part('div'), back: new Part('button') });
    pressed = [];
    startEasier(root, (held, look) => { pressed.push(held); Object.assign(now, look); page.comfort(); }, () => ({ ...now }));
  });
  const ticked = () => root.looks.parts.flatMap((card, i) => (card.getAttribute('aria-pressed') === 'true' ? [i] : []));

  it('shows six looks of the same sentence, how the site is now among them and ticked', () => {
    assert.equal(root.hidden, false, 'out of sight until there is something to press: with no scripts the panel\'s own choices are all there is');
    assert.equal(root.looks.parts.length, 6);
    for (const card of root.looks.parts) assert.deepEqual([card.name, card.type, card.textContent], ['button', 'button', SAYS], 'never a button that sends the panel\'s form, which shuts it');
    assert.deepEqual(ticked(), [0], 'the site as it comes');
    assert.equal(new Set(LOOKS.map((look) => JSON.stringify(look))).size, 6, 'no two the same');
  });

  it('puts the whole site in the one pressed, leaves every other choice alone, and moves the tick', () => {
    root.looks.parts[2].press();
    assert.deepEqual(now, { ...usual, ...LOOKS[2], motion: 'off' }, 'letters, size, room and paper in one press; pictures held still stay so');
    assert.deepEqual(ticked(), [2]);
    root.looks.parts[0].press();
    assert.deepEqual([now, ticked()], [{ ...usual, motion: 'off' }, [0]], 'and back by the first');
  });

  it('ticks none where one thing was changed by itself, here or in another tab', () => {
    now.size = '3';
    page.comfort();
    assert.deepEqual(ticked(), []);
    Object.assign(now, LOOKS[4]);
    page.comfort();
    assert.deepEqual(ticked(), [4]);
  });

  it('says to somebody who hears the page what each looks like, after the words they all share', () => {
    assert.deepEqual(root.looks.parts.map((card) => card.getAttribute('aria-label')), HEARD.map((one) => `${SAYS} ${one}`));
    assert.equal(new Set(HEARD).size, LOOKS.length);
    for (const [i, { font, paper }] of LOOKS.entries()) {
      assert.equal(/OpenDyslexic/.test(HEARD[i]), font === 'opendyslexic', 'its name is on its card, so it is heard too');
      assert.equal(/paper/.test(HEARD[i]), paper !== 'cream');
    }
    assert.match(panel, /id="easier-ask">Press the one[\s\S]*class="easier-looks" role="group" aria-labelledby="easier-ask"/);
  });

  it('has a way back to what somebody had chosen by themselves, once they press a look, and never else', () => {
    root.looks.parts[1].press();
    assert.equal(root.back.hidden, true, 'the site as it came is the first of the six');
    Object.assign(now, usual, { paper: 'rose', space: '3' });
    page.comfort();
    root.looks.parts[3].press();
    root.looks.parts[4].press();
    assert.equal(root.back.hidden, false);
    root.back.press();
    assert.deepEqual([now.paper, now.space, now.font, now.size, root.back.hidden], ['rose', '3', 'lexend', '1', true], 'as before the first look, not the last');
    assert.equal(root.looks.parts[0].focused, true, 'the keyboard is not left on a button that has gone');
    assert.deepEqual(pressed.at(-1), root.back);
  });

  it('is held where it is on the screen by the panel, as every choice under it is, and leaves Cream unchosen where it is cream already', () => {
    const js = file('site/js/comfort.js');
    assert.match(js, /if \(!held\.hidden\) dialog\.scrollTop \+= held\.getBoundingClientRect\(\)\.top - was;/);
    assert.match(js, /put\(card, paper === DEFAULTS\.paper && chosen\(\)\.paper === paper \? rest : look\);/, 'a phone that turns dark in the evening is still followed');
  });

  it('has edges in Windows high contrast, and breaks a long word on a phone zoomed in', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active) {\n  .btn'));
    assert.match(forced, /\.easier-one \{ border: 2px solid ButtonText; \}/);
    assert.match(forced, /\.easier-one\[aria-pressed="true"\] \{ forced-color-adjust: none; color: HighlightText;/);
    assert.match(css, /\n\.easier-one \{ position: relative; overflow-wrap: anywhere; \}/);
  });

  it('offers only looks the panel can be set to by hand, each drawn as it will be', () => {
    for (const look of LOOKS) {
      for (const [key, value] of Object.entries(look)) {
        assert.match(panel, new RegExp(`name="${key}" value="${value}"`), `${key} ${value} is a choice under it`);
        const usually = usual[key] === value;
        if (!usually) assert.match(css, new RegExp(`\\.easier-one\\[data-${key}="${value}"\\] \\{`), `the card shows ${key} ${value}`);
      }
    }
  });

  it('names OpenDyslexic on its card, which people come looking for, and puts it after the plainer ones', () => {
    const [named] = root.looks.parts.filter((card) => card.parts.length);
    assert.deepEqual([named.dataset.font, named.parts[0].textContent], ['opendyslexic', 'OpenDyslexic']);
    assert.ok(root.looks.parts.indexOf(named) > 2);
  });

  it('comes first in the panel, with a Done of its own right under it, then the choices one by one', () => {
    const at = (words) => { const i = panel.indexOf(words); assert.ok(i > 0, words); return i; };
    const order = ['data-easier hidden', 'Press the one that is easiest to read.', 'The words on every page change to match.', 'easier-looks', 'easier-done" value="close"', 'Or change one thing.', '<legend>Letters</legend>'].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.match(panel, /What you choose is remembered on this device only\./);
    assert.match(css, /\n\.easier-one \{[^}]*min-height: 4rem;/, 'big enough for a thumb');
  });

  it('does nothing on a page with no panel', () => { assert.doesNotThrow(() => startEasier(null)); });
});
