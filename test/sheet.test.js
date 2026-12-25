// The comic under a reel as its page fills it in (site/js/sheet.js), on a page of stand-ins.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { wordsOf } from '../site/js/aloud.js';
import { fakeContext } from './fake-canvas.js';

const kept = ['document', 'matchMedia', 'addEventListener'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
let list, yours, page, care, urgent, moved, says;

/** A stand-in for one of the page's elements, with only what sheet.js asks of it. */
const made = (tag) => ({ tagName: tag.toUpperCase(), dataset: {}, children: [], heard: {}, setAttribute() {}, getContext: () => Object.assign(fakeContext(), { setTransform() {} }), addEventListener(what, how) { this.heard[what] = how; }, append(...of) { this.children.push(...of); } });

beforeEach(async () => {
  moved = 0; care = false; urgent = false;
  const link = made('a');
  yours = Object.assign(made('li'), { className: 'strip-yours', isConnected: true, link, querySelector: () => link, remove() { moved++; list.children = list.children.filter((one) => one !== yours); yours.isConnected = false; } });
  list = Object.assign(made('ol'), {
    children: [yours], querySelector: () => yours,
    prepend(...of) { for (const one of of) one.remove = () => { list.children = list.children.filter((other) => other !== one); }; this.children.unshift(...of); },
    append(one) { moved++; this.children.push(one); one.isConnected = true; }
  });
  const box = Object.assign(made('textarea'), { focus() { box.on = true; }, closest: () => ({ scrollIntoView() { box.seen = true; } }) });
  const parts = { sheet: made('section'), 'sheet-list': list, 'sheet-name': made('span'), 'mynotes-box': box, 'sheet-official': Object.assign(made('p'), { hidden: true, textContent: '' }) };
  says = { paper: parts['sheet-official'], official: null, unchecked: null };
  const scenes = ['One.', 'Two.', 'Three.'].map((say, i) => ({ title: `Scene ${i + 1}`, caption: say.toLowerCase(), say, draw() {} })), holder = { pixelreel: { show: { reel: { title: 'Tea', scenes }, durations: [1000, 1000, 1000] } } };
  page = { heard: {}, box, holder };
  globalThis.document = {
    documentElement: made('html'), createElement: made, getElementById: (id) => parts[id] ?? null, addEventListener: (what, how) => { page.heard[what] = how; },
    querySelector: (what) => (what === 'main .reel' ? holder : what.startsWith('#watch-official') ? says.official : what.startsWith('#watch-help') ? says.unchecked : what.includes('data-care') ? ((care && what.includes(`.watch-in:is([data-care], [data-unasked])`)) || (urgent && what.includes('#watch-urgent:not([hidden])')) ? {} : null) : null)
  };
  globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
  globalThis.addEventListener = (what, how) => { page.heard[what] = how; };
  const { startSheet } = await import('../site/js/sheet.js');
  startSheet();
});
afterEach(() => { for (const [name, was] of kept) if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; });

const again = () => page.heard.reelline();   // a line of it was changed, so every picture is drawn again
const shows = () => list.children.map((one) => (one === yours ? 'yours' : one.children.find((part) => part.className === 'on-screen').textContent));

describe('the comic under a reel, filled in', () => {
  it('draws its pictures again round the empty square, which never leaves the page: a hand may be typing in it', () => {
    assert.deepEqual(shows(), ['One.', 'Two.', 'Three.', 'yours']);
    again(); again();
    assert.deepEqual(shows(), ['One.', 'Two.', 'Three.', 'yours'], 'once each');
    assert.equal(moved, 0, 'taken out and put back, it shut a phone\'s keyboard in the middle of a word');
  });
  it('has no empty square under somebody\'s own trouble, under 999, nor for whoever made it, and has it again after', () => {
    for (const [on, off] of [[() => { care = true; }, () => { care = false; }], [() => { urgent = true; }, () => { urgent = false; }], [() => { globalThis.document.documentElement.dataset.made = ''; }, () => { delete globalThis.document.documentElement.dataset.made; }]]) {
      on(); again();
      assert.deepEqual(shows(), ['One.', 'Two.', 'Three.']);
      off(); again();
      assert.deepEqual(shows(), ['One.', 'Two.', 'Three.', 'yours']);
    }
  });
  it('shows the number to ring, and an address or a sum, where all that is said is that it is on the screen', async () => {
    const { onlyShown, plainWordsOf } = await import('../site/js/sheet.js'), { show } = page.holder.pixelreel, scene = show.reel.scenes[1];
    Object.assign(scene, { say: 'The number to ring is on the screen.', caption: 'To pay or challenge it: 01632 960123.' });
    again();
    const words = (one) => one.children.filter((part) => part.className?.split(' ').includes('on-screen')).map((part) => part.textContent);
    assert.deepEqual(words(list.children[1]), ['The number to ring is on the screen.', 'To pay or challenge it: 01632 960123.']);
    assert.deepEqual([words(list.children[0]), words(list.children[2])], [['One.'], ['Three.']], 'and nothing said twice where the line has it all');
    assert.match(plainWordsOf(show), /2\. Scene 2\nThe number to ring is on the screen\.\nTo pay or challenge it: 01632 960123\.\n/, 'copied, too');
    for (const [say, caption, has] of [['You owe forty pounds.', 'You owe £40.', true], ['You owe £40, by 3 May.', 'Pay £40 by 3 May!', false], ['The address is on the screen.', 'Go to example.org/pay', true], ['It is cold.', 'Brr.', false]]) assert.equal(Boolean(onlyShown({ say, caption })), has, say);
  });
  it('leads from the square to the box beside the reel, and not by the page\'s address', () => {
    // a link copied from the browser's bar after that opened at the box and not at the reel
    let stopped = 0;
    yours.link.heard.click({ preventDefault: () => { stopped++; } });
    assert.deepEqual([stopped, page.box.on, page.box.seen], [1, true, true]);
    yours.link.heard.click({ ctrlKey: true, preventDefault: () => { stopped++; } });
    assert.equal(stopped, 1, 'a new tab is the browser\'s own');
  });
  it('takes with it on paper the official page, written out, and that nobody has checked it', () => {
    // a reel about a medicine, printed for a fridge or for somebody else, said neither: all but its scenes is left off the paper (25 Dec 2026)
    page.heard.beforeprint();
    assert.deepEqual([says.paper.hidden, says.paper.textContent], [true, ''], 'nothing where there is nothing to say');
    says.official = { href: 'https://www.nhs.uk/medicines/ibuprofen-for-adults/', parentElement: { textContent: 'The official page: Ibuprofen, NHS.' } };
    says.unchecked = { textContent: 'Nobody has checked this reel yet.' };
    page.heard.beforeprint();
    assert.deepEqual([says.paper.hidden, says.paper.textContent], [false, 'Nobody has checked this reel yet. The official page: Ibuprofen, NHS. https://www.nhs.uk/medicines/ibuprofen-for-adults/']);
    says.unchecked = null;   // checked while the page was open
    page.heard.beforeprint();
    assert.equal(says.paper.textContent, 'The official page: Ibuprofen, NHS. https://www.nhs.uk/medicines/ibuprofen-for-adults/');
  });
  it('is read out as it stands: what only its paper says is not said', () => {
    const word = (data) => ({ nodeType: 3, data }), part = (tagName, childNodes, ...classes) => ({ nodeType: 1, tagName, childNodes, classList: { contains: (name) => classes.includes(name) } });
    globalThis.getComputedStyle = ({ classList }) => ({ display: classList.contains('on-paper') ? 'none' : 'inline' });   // as site.css has it on a screen
    try {
      assert.equal(wordsOf(part('H2', [part('SPAN', [word('Or read it.')], 'on-screen'), part('SPAN', [word('How a volcano works')], 'on-paper')])), 'Or read it.');
    } finally { delete globalThis.getComputedStyle; }
  });
});
