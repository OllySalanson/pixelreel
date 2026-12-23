import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { websiteHold } from '../service/money.mjs';
import { asks, fromOf } from '../service/writer.mjs';
import { endOf } from '../site/js/reels.js';

const SHOP = 'Spring service at Hollis Cycles: full service £45, basic service £25. Until 30 April. 12 Mill Lane, ring 01632 960123 to book.';
const ends = (...notes) => endOf({ taught: 'One thing.', from: fromOf({ kind: 'notes', notes }) }, true).label;

describe('"Your answer:" at the end of a reel', () => {
  it('is said to whoever asked something, and to nobody else', () => {
    // strangers F3, 23 Dec 2026: the first two both ended "Your answer:"
    for (const told of [SHOP, 'the water cycle, for year 4 (age 8 and 9)', 'photosynthesis', 'When you visit, bring your bike.', 'Need a new bike? Spring service is £45. Ring to book.', 'May offers: half price tyres', 'whale songs', 'Island life', 'Canada']) assert.equal(ends(told), '', told);
    for (const asked of ['why is tea brown', 'Why do cats knead blankets?', 'whats a black hole', "What's a black hole", 'How to read a gas meter', 'does the moon follow us', 'Tea or coffee?', 'My landlord says I must pay for the boiler. Is that right?', 'I am 8. Does the Moon follow us?', 'Please can you explain tax', 'Isn\u2019t the sea blue', '¿Por qué es azul el mar?', 'Why is the sky blue? Explain it for a five year old.']) assert.equal(ends(asked), 'Your answer:', asked);
    assert.equal(ends('photosynthesis', 'why are leaves green'), 'Your answer:', 'one note of two is a question');
  });

  it('changes nothing of what a reel holds, or is made from', () => {
    assert.deepEqual(fromOf({ kind: 'notes', notes: ['photosynthesis'] }), { what: 'question', asked: false });
    assert.deepEqual(fromOf({ kind: 'notes', notes: ['why are leaves green'] }), { what: 'question' });
    assert.equal(websiteHold({ what: 'question', asked: false }), websiteHold({ what: 'question' }));
    assert.deepEqual(fromOf({ kind: 'text', text: 'Dear Sam' }), { what: 'writing' });
    assert.equal(asks('  '), false);
  });
});
