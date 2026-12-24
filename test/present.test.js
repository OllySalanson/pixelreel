import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fakeContext } from './fake-canvas.js';
import { castOf } from '../site/js/bow.js';
import { linkFor, NAME_MOST, nameFor, nameIn, paintShow } from '../site/js/present.js';
import { sendLinks, wordsTo } from '../site/js/sendit.js';
import { createKit } from '../src/kit.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const thing = (is) => ({ id: is, is, spot: 'left' });
const cast = castOf({ scenes: [{ title: 'One', caption: 'Here.', say: 'Here.', picture: { type: 'stage', place: 'outside', things: ['house', 'car', 'tree'].map(thing) } }] });
const drawn = (more) => { const g = fakeContext(); paintShow(createKit(g), { name: 'Sue', cast, still: true, ...more }); return g; };

describe('a reel sent to somebody by name', () => {
  it('has their name in its link alone, after the #, which no browser sends to a service', () => {
    const url = 'https://reels.example/r/abc';
    assert.equal(linkFor(url, 'Sue'), `${url}#for=Sue`);
    for (const name of ['Sue', 'Grandad Trevor', 'Mum & Dad', "Siân O'Neill", 'Zoë', 'সুমাইয়া', 'Year 6', 'Anne-Marie']) {
      const link = new URL(linkFor(url, name));
      assert.equal(`${link.origin}${link.pathname}${link.search}`, url, name);
      assert.equal(nameIn(link.hash), name);
      assert.doesNotMatch(link.href, /\s/, 'one word, so a message makes all of it a link');
    }
    for (const none of ['', '   ', '!!!', undefined, null]) assert.equal(linkFor(url, none), url, 'the reel\'s own link, with nobody named');
    assert.equal(nameIn('#key=abc'), '');
  });

  it('takes a name, and nothing that could be a message of its own', () => {
    assert.equal(nameFor('  Sue \n '), 'Sue');
    assert.equal(nameFor('<b>Sue</b>'), 'b Sue b');
    assert.equal(nameFor('win.example/free'), 'win example free', 'no address');
    assert.equal(nameFor('Call 0800 123 456'), 'Call', 'and no telephone number');
    assert.ok(nameFor('a'.repeat(200)).length <= NAME_MOST);
    assert.equal(nameIn(`#for=${'Sue+'.repeat(40)}`).length <= NAME_MOST, true, 'however the link was written');
    assert.equal(nameIn('#for=%E0%A4%A'), nameIn('#for=%E0%A4%A'), 'a link cut short is no fault');
  });

  it('says it is for them in a message, and leaves the words alone for nobody named', () => {
    assert.equal(wordsTo('Why boats float'), 'Why boats float, as a pixel reel. Press Play.');
    assert.equal(wordsTo('Why boats float', 'Sue'), 'Sue, this is for you. Why boats float, as a pixel reel. Press Play.');
    const { whatsapp, email } = sendLinks('Why boats float', 'https://reels.example/r/abc#for=Sue', 'Sue');
    assert.match(new URL(whatsapp).searchParams.get('text'), /^Sue, this is for you\. .* https:\/\/reels\.example\/r\/abc#for=Sue$/);
    assert.match(decodeURIComponent(email), /Sue, this is for you\..*\n\nhttps:\/\/reels\.example\/r\/abc#for=Sue$/s);
  });

  it('draws their name inside the lights, however long it is, and who is in it in front of the curtain', () => {
    for (const name of ['Jo', 'Grandad Trevor', 'W'.repeat(NAME_MOST)]) {
      const g = drawn({ name }), said = g.texts.find(({ str }) => str === name);
      assert.ok(said, name);
      const board = g.rects.filter((r) => r.y >= 18 && r.y < 90 && r.h > 40 && r.w < 320 && r.w > 60);
      assert.ok(board.length && board.every((r) => r.x >= 0 && r.x + r.w <= 320), 'the board is in the picture');
    }
    const standing = (g) => g.rects.filter((r) => r.w === 2 && r.h === 2 && r.y > 100).length;
    assert.ok(standing(drawn({})) > standing(drawn({ cast: [] })) + 50);
  });

  it('opens until nothing of it is left over the picture', () => {
    const over = (open) => drawn({ open }).rects.filter((r) => r.x < 320 && r.x + r.w > 0 && r.y < 180 && r.y + r.h > 0 && r.w * r.h > 0).length;
    assert.ok(over(0) > over(0.8), 'less and less of it');
    assert.equal(over(1), 0);
  });

  it('is offered, and shown, only where the reel may play: never over somebody\'s own trouble, nor before anybody has said that it is none', () => {
    const watch = read('site/js/watch.js'), sendit = read('site/js/sendit.js');
    assert.match(watch, /if \(forWhom && !maker && moment\.bows\) \{[^\n]*show\.before = /, 'no curtain for whoever made it, nor where nobody may bow');
    assert.match(watch, /if \(!moment\.bows\) player\.takeBefore\(\);/, 'and it goes at once where that is learnt late');
    assert.match(sendit, /const name = \(\) => \(lights && plays\(\) \? nameFor\(theirs\.value\) : ''\)/, 'nor does the link carry it');
    assert.match(sendit, /if \(lights\) lights\.hidden = !plays\(\);/);
  });
});
