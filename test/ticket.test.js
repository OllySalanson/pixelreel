// The ticket for what they are buying (site/js/ticket.js): torn out of the key they pressed, and at the head of whatever comes next.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createKit } from '../src/kit.js';
import { paper, taker, tearOff, ticketOf } from '../site/js/ticket.js';
import { fakeContext } from './fake-canvas.js';
import { onPage } from './small-page.js';

const PAGE = '<html><body><ul><li><p class="seat-many"><b>40</b> reels</p><p class="seat-price"><strong><span>£3</span></strong> a month</p></li></ul></body></html>';
/** What is painted by `draw`, by where: 'x,y' to a colour. */
const cells = (draw) => { const g = fakeContext(); draw(createKit(g)); const at = new Map(); for (const r of g.rects) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) at.set(`${x},${y}`, r.c.toLowerCase()); return at; };

describe('the ticket for what they are buying', () => {
  it('has the words of the seat they pressed', () => onPage(PAGE, {}, ({ document }) => {
    assert.deepEqual(ticketOf(document.querySelector('li')).querySelectorAll('p').map((p) => [p.textContent, p.querySelector('b').textContent]), [['40 reels', '40'], ['£3 a month', '£3']]);
  }));

  it('says the price once where a browser has put the page into a language that has it last', () => onPage(PAGE.replace('<strong><span>£3</span></strong> a month', 'ayda <strong><span>£3</span></strong>'), {}, ({ document }) => {
    assert.deepEqual(ticketOf(document.querySelector('li')).querySelectorAll('p').map((p) => p.textContent), ['40 reels', 'ayda £3']);
  }));

  it('is torn down its left edge, has ink all round it, and a gold end behind a row of holes', () => {
    const w = 114, h = 30, at = cells((px) => paper(px, w, h, 37)), left = Array.from({ length: h - 2 }, (_, y) => Array.from({ length: w }, (__, x) => x).find((x) => at.has(`${x},${y + 1}`)));
    assert.deepEqual([...new Set(left)].sort(), [0, 1, 2], 'teeth, and no straight cut');
    for (const [where, ink] of at) {
      const [x, y] = where.split(',').map(Number);
      assert.ok(x >= 0 && x < w && y >= 0 && y < h, `${where} is on the picture`);
      if (ink !== '#1a1a24') for (const near of [`${x - 1},${y}`, `${x + 1},${y}`, `${x},${y - 1}`, `${x},${y + 1}`]) assert.ok(at.has(near), `${where} has ink or paper on every side`);
    }
    assert.equal(at.get('20,15'), '#24705c'); assert.match(at.get('108,15'), /^#ffcc4d|#ffd873$/);
  });

  it('has Reelie on it, whose cap goes up with him as he hops', () => {
    const cap = (hop) => Math.min(...[...cells((px) => taker(px, 4, 40, 0, { still: true, hop }))].filter(([, ink]) => ink === '#d63a3a').map(([where]) => Number(where.split(',')[1])));
    assert.equal(cap(0) - cap(6), 6);
  });

  it('holds nothing up: with no movement wanted, in an old browser, or for somebody back from signing in, it is simply there', () => onPage(PAGE, {}, ({ document }) => {
    const seat = document.querySelector('li'), ticket = ticketOf(seat), body = document.querySelector('body'), key = { left: 10, top: 10, width: 100, height: 40 };
    body.append(ticket);
    for (const from of [null, undefined, key]) assert.doesNotThrow(() => tearOff(from, ticket, seat));
    assert.equal(document.querySelectorAll('.ticket').length, 1);
    ticket.getBoundingClientRect = () => ({ left: 0, top: 0, width: 300, height: 90 });
    tearOff(key, ticket, seat);
    assert.equal(document.querySelectorAll('.ticket').length, 1, 'an old browser has no way to lay it over everything');
  }));

  it('is said by the step\'s own heading too, which the ticket is drawn in place of', () => {
    const till = readFileSync(new URL('../site/js/till.js', import.meta.url), 'utf8');
    assert.ok(till.indexOf("$('till-title').focus(") < till.indexOf('if (at) tearOff('), 'the step is there, and has the keyboard, before anything flies');
  });
});
