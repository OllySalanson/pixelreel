// How a reel somebody was sent stands in its picture until Play (site/js/post.js): a letter, its first picture the stamp.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { asPost, GROWS, paintPost } from '../site/js/post.js';
import { createKit } from '../src/kit.js';
import { fakeContext } from './fake-canvas.js';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });   // nobody has asked for less motion
globalThis.document ??= { documentElement: { dataset: {} } };

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** What is drawn of the letter: the words, and where the stamp's picture goes. */
function posted(how) {
  const g = fakeContext(), px = createKit(g), at = [];
  paintPost(px, { says: ['A cartoon,', '42 seconds'], picture: (...box) => at.push(box), ...how });
  return { words: g.texts.map(({ str, y }) => ({ words: str, y })), at };
}

describe('a reel somebody was sent', () => {
  it('comes as a letter with its own name on it, what it is and how long, and its first picture as the stamp', () => {
    const { words, at } = posted({ name: 'Why the sky is blue' });
    assert.equal(words.map((one) => one.words).join(' '), 'A cartoon, 42 seconds Why the sky is blue');
    assert.deepEqual(at, [[198, 30, 90, 51]]);
  });

  it('keeps a long name inside the letter, whole', () => {
    const name = 'What the council wants you to do about the tree at the end of the garden before the spring', { words } = posted({ name });
    const said = words.slice(2);
    assert.equal(said.map((one) => one.words).join(' '), name);
    for (const { y } of said) assert.ok(y > 85 && y < 158, `${y} is on the letter`);
  });

  it('grows its stamp into the whole picture', () => {
    assert.deepEqual(posted({ name: 'One', grown: 1 }).at, [[0, 0, 320, 180]]);
    const [[x, , w]] = posted({ name: 'One', grown: 0.5 }).at;
    assert.ok(x > 0 && x < 198 && w > 90 && w < 320);
  });

  it('is gone once the stamp has grown, and at once where the reel is paused or another scene is asked for', () => {
    const g = fakeContext(), playing = { index: 0, playing: true }, player = { g, player: playing, canvas: { width: 960 }, sceneTime: () => 0 };
    const reel = { scenes: [{ draw() {} }, { draw() {} }] };
    const post = asPost({ player, show: { reel, durations: [2000, 2000], line: { total: 42_000 } }, name: 'One' });
    assert.equal(post.stands, true);
    playing.playing = false; assert.equal(post.stands, false, 'paused');
    Object.assign(playing, { playing: true, index: 1 }); assert.equal(post.stands, false, 'the next scene');
    playing.index = 0;
    const real = performance.now.bind(performance); let now = real();
    performance.now = () => now;
    try {
      post.draw(createKit(g), false); assert.equal(post.stands, true, 'as it grows');
      now += GROWS + 1; assert.equal(post.stands, false, 'grown');
    } finally { performance.now = real; }
  });

  it('is only for whoever was sent it, where its link may name it, and never over trouble, or what is told with care', () => {
    const watch = read('site/js/watch.js'), rule = /if \((!show\.before && [^\n]+)\) \{\n\s+const before = asPost\(/.exec(watch)?.[1] ?? '';
    for (const part of ['play.named === true', '!maker', '!coming', '!helped', '!pressed', '!player.pressed', '!moment.trouble', '!moment.urgent', "moment.told === 'plain'"]) assert.ok(rule.includes(part), part);
    assert.match(watch, /hush\(\) \{ if \(player\.show\.before === before\) \{ player\.show\.before = null;/, 'and it goes as the page comes to say who to ring');
  });

  it('never has Send it gold for them: it is not theirs to pass on while they are still watching', () => {
    const css = read('site/css/site.css');
    assert.match(css, /\nhtml:not\(\[data-made\]\) \.watch-foot :is\(\[data-send-it\], \[data-copy-link\]\) \{ --bg: #fffcf2;/);
  });
});
