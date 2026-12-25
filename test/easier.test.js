// Easier reading in one press (site/js/easier.js): the same words in six looks, and a press on the easiest puts the whole site in it.
import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LOOKS, SAYS, startEasier } from '../site/js/easier.js';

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
  querySelector() { return this.looks; }
}

describe('Easier reading in one press', () => {
  const saved = Object.fromEntries(['document', 'addEventListener'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  let now, page, root;
  const usual = { font: 'lexend', size: '1', space: '1', paper: 'cream', motion: 'on' };
  before(() => {
    globalThis.document = { createElement: (name) => new Part(name) };
    globalThis.addEventListener = (kind, run) => { page[kind] = run; };
  });
  after(() => { for (const [key, was] of Object.entries(saved)) if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key]; });
  beforeEach(() => {
    now = { ...usual, motion: 'off' };
    page = {};
    root = Object.assign(new Part('div'), { looks: new Part('div') });
    startEasier(root, (key, value) => { now[key] = value; }, () => now);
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
    const order = ['data-easier hidden', 'Press the one that is easiest to read.', 'The whole site changes to match.', 'easier-looks', 'easier-done" value="close"', 'Or change one thing.', '<legend>Letters</legend>'].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.match(panel, /What you choose is remembered on this device only\./);
    assert.match(css, /\n\.easier-one \{[^}]*min-height: 4rem;/, 'big enough for a thumb');
  });

  it('does nothing on a page with no panel', () => { assert.doesNotThrow(() => startEasier(null)); });
});
