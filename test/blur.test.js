// A photo of a page too blurred for its small print, measured as it goes in the box (site/js/blur.js).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BLURRED_FROM, spread } from '../site/js/blur.js';
import { printed } from './printed.js';

describe('a photo of a page, measured', () => {
  it('is blurred where its ink is spread over many pixels, and not where it is only dim, creased or grainy', () => {
    const sharp = spread(printed()), soft = spread(printed({ blur: 5 }));
    assert.ok(sharp > 1 && sharp < 3.5, `sharp print: ${sharp}`);
    assert.ok(soft >= BLURRED_FROM, `out of focus: ${soft}`);
    const dim = spread(printed({ light: 0.5, grain: 12 }));
    assert.ok(dim > 1 && dim < BLURRED_FROM, `dim and grainy: ${dim}`);
    assert.ok(spread(printed({ blur: 5, light: 0.5, grain: 6 })) >= BLURRED_FROM, 'dim and out of focus');
  });

  it('is blurred by a hand that shook, which spreads it one way only', () => {
    assert.ok(spread(printed({ across: 5 })) >= BLURRED_FROM);
    assert.ok(spread(printed({ down: 5 })) >= BLURRED_FROM);
  });

  it('is asked only of a page of print: a picture of something else has no figures in it to be misread', () => {
    assert.equal(spread(printed({ lines: 3, blur: 5 })), 0);
    assert.equal(spread(printed({ lines: 0 })), 0);
  });
});
