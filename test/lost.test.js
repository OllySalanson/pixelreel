import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HANDED_IN, lostHtml } from '../service/lost.mjs';
import { addressMeant, pagesAt, sitePage } from '../service/site.mjs';

const BASE = 'https://reels.example', door = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 2, period: 'month' } };
const till = { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1', '$2'], plans: [{ id: 'small', name: 'Small', most: 3, prices: ['£1', '$2'] }] };

describe('the page for an address with nothing at it', () => {
  const page = sitePage('not-found', BASE);

  it('has everything handed in on it already, the first on the counter and off its shelf, and runs its own script', () => {
    assert.equal((page.match(/class="lost-thing"/g) ?? []).length, HANDED_IN.length);
    assert.equal((page.match(/class="lost-thing"[^>]* hidden>/g) ?? []).length, HANDED_IN.length - 1);
    assert.match(page, /<strong class="lost-asks">Are these your teeth\?<\/strong> <span class="lost-label">Found in an apple\.<\/span>/);
    assert.equal((page.match(/<span class="is-out">/g) ?? []).length, 1);
    assert.match(page, /<script type="module" src="(?:\/v\/[\w-]+)?\/site\/js\/lost\.js"><\/script>/);
    assert.doesNotMatch(page, /\{\{/);
  });

  it('says there is no page here in its biggest words, and has the way back in gold', () => {
    // with the joke as its headline, all eight fresh readers said it was bigger than what had gone wrong (24 Dec 2026)
    assert.match(page, /<h1 id="lost-title">There is no page here\.<\/h1>/);
    assert.match(page, /<a class="btn btn-gold btn-big" href="\/">Back to the start<\/a>/);
  });

  it('has a drawing for each thing, and little enough to say of each to fit its label', () => {
    const draw = (rows) => { assert.ok(rows.length && rows.length <= 27, `${rows.length} high`); return '<svg></svg>'; };
    assert.doesNotThrow(() => lostHtml(draw, String, { rows: ['k'] }));
    for (const [name, asks, label] of HANDED_IN) {
      assert.match(asks, /^(Is this|Are these) your [a-z]{2,9}\?$/, name);
      assert.ok(label.length <= 36, `${label} is too long for its label`);
    }
  });
});

describe('an address somebody guessed', () => {
  const pageOf = (address, on) => { const [path, part] = address.split('#'); return { part, html: sitePage(pagesAt(on)[path], BASE, { door: on, values: { here: 'on' } }) }; };

  it('goes to the page that has what they are after, at the part that does', () => {
    const on = { ...door, till };
    for (const [typed, meant] of [['/faq', '/how#questions'], ['/help', '/how#questions'], ['/contact', '/how#ask'], ['/Pricing', '/plans'], ['/login/', '/you'], ['/tos', '/terms'], ['/press-kit', '/press'], ['/android', '/app'], ['/delete-account', '/account/delete'], ['/Example', '/examples'], ['/Examples/', '/examples'], ['/gallery', '/examples']]) {
      assert.equal(addressMeant(typed, () => false, on), meant, typed);
      const { part, html } = pageOf(meant, on);
      if (part) assert.ok(html.includes(`id="${part}"`), `${meant} is there`);
    }
    assert.match(pageOf('/how#ask', on).html, /id="ask"><dt>Who runs it\?<\/dt><dd>One person, in the UK[^@]*? Write to <a href="mailto:hello@pixelreel\.pro">/, 'and /contact says where to write');
  });

  it('goes nowhere there is no page: prices with no till, an account with no door', () => {
    for (const typed of ['/pricing', '/login', '/delete-account']) assert.equal(addressMeant(typed, () => false, null), null, typed);
    assert.equal(addressMeant('/pricing', () => false, door), null);
    assert.equal(addressMeant('/constructor', () => false, door), null, 'nor what every object has');
    assert.equal(addressMeant('/no-such-thing', () => false, door), null);
  });
});
