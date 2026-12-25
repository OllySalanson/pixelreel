// The lines put right in reels kept ready (service/mends.mjs): each is one that can be said, and the drawing over it says it too.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { drawnAnswers } from '../service/answers.mjs';
import { LIMITS } from '../service/limits.mjs';
import { mends, MENDS } from '../service/mends.mjs';
import { countWords } from '../src/timing.js';

const drawn = Object.values(JSON.parse(readFileSync(new URL('../answers/index.json', import.meta.url), 'utf8'))).flatMap(({ says }) => says);
const reel = (...lines) => ({ format: 'pixelreel/1', title: 'A reel', scenes: lines.map(([say, caption = 'As it was.', picture = { type: 'big', text: 'ONE' }]) => ({ title: 'Its heading', caption, say, picture })) });
const some = mends([{ was: 'Fizzy drinks set it off.', caption: 'Fizz.' }, { was: 'Glass lets it through.', say: 'Glass keeps it in.', title: 'Kept in', caption: 'It stays in.' }, { was: 'It locks.', say: 'It rests.' }]);

describe('the lines put right in reels kept ready', () => {
  it('each says something else than it did, in as many words as a scene has room for', () => {
    assert.equal(new Set(MENDS.map(({ was }) => was)).size, MENDS.length, 'no line twice');
    for (const { was, say, title, caption } of MENDS) {
      assert.ok(say || title || caption, was);
      assert.ok(say !== was && !MENDS.some((other) => other.was === say), `${was}: never put right twice`);
      assert.ok(!say || countWords(say) <= LIMITS.sayWords, `${say}: ${countWords(say ?? '')} words`);
      assert.ok((caption ?? '').length <= 60 && (title ?? '').length <= 24, `${title} ${caption}: too long under a picture`);
      assert.doesNotMatch(`${say} ${title} ${caption}`, /[\u2013\u2014\u2018\u2019\u201c\u201d]/);
    }
  });

  it('each drawn one is drawn over the line as it is now (answers/draw), and one said as it was has that picture still', () => {
    const answers = drawnAnswers();
    for (const { was, say } of MENDS) {
      if (say === undefined) continue;
      assert.ok(drawn.includes(say) && !drawn.includes(was), `answers/draw still says: ${was}`);
      const [before, after] = [was, say].map((line) => answers.over(reel([line])).scenes[0].picture);
      assert.equal(before.type, 'drawn');
      assert.deepEqual(before, after);
    }
  });

  it('one put right twice is known by what it said in between too: a reel handed out in those days has its drawing still', () => {
    const answers = drawnAnswers(), twice = MENDS.filter(({ since }) => since);
    assert.ok(twice.length >= 13);
    for (const { was, since, say } of twice) {
      assert.ok(![was, say].includes(since) && !MENDS.some((other) => other.was === since || other.say === since), since);
      assert.deepEqual(answers.over(reel([since])).scenes[0].picture, answers.over(reel([say])).scenes[0].picture, since);
    }
  });

  it('puts words under a picture right in any reel, and leaves what is said until it is read afresh', () => {
    const was = reel(['Fizzy drinks set it off.', 'Fiz.'], ['Glass lets it through.'], ['Another line.']);
    assert.deepEqual(some.captioned(was).scenes.map(({ say, caption }) => [say, caption]), [['Fizzy drinks set it off.', 'Fizz.'], ['Glass lets it through.', 'As it was.'], ['Another line.', 'As it was.']]);
    assert.deepEqual(some.respoken(was).scenes.map(({ say, caption }) => [say, caption]), [['Fizzy drinks set it off.', 'Fiz.'], ['Glass keeps it in.', 'It stays in.'], ['Another line.', 'As it was.']]);
    assert.deepEqual(some.respoken(was).scenes.map(({ title }) => title), ['Its heading', 'Kept in', 'Its heading'], 'and its heading where that was wrong too');
    assert.equal(was.scenes[1].say, 'Glass lets it through.', 'what it was given is as it was');
    const other = reel(['Another line.']);
    assert.ok(some.captioned(other) === other && some.respoken(other) === other, 'a reel with nothing to put right is itself');
    assert.equal(some.respoken(reel(['It locks.'])).scenes[0].caption, 'As it was.', 'words under a picture stay where only the line was wrong');
    assert.deepEqual([some.captioned(null), some.captioned({}).scenes], [null, undefined]);
  });

  it('marks a reel by what its lines are now, so a line put right again is read again', () => {
    const lines = reel(['Glass lets it through.'], ['It locks.']), again = mends([{ was: 'Glass lets it through.', say: 'Glass holds it back.' }]);
    assert.match(some.mark(lines), /^-[0-9a-f]{8}$/);
    assert.notEqual(some.mark(lines), again.mark(lines));
    assert.deepEqual([some.mark(reel(['Fizzy drinks set it off.'])), some.mark(reel(['Another line.']))], ['', ''], 'none for one nobody has to read');
  });

  it('gives the microwave its sign as its page has it, not only its line', () => {
    // the page said "Hot food", and the player under it "1. Cool plate" (25 Dec 2026)
    const { scenes: [[title, , say]] } = Object.values(JSON.parse(readFileSync(new URL('../service/lasting.json', import.meta.url), 'utf8'))).find(({ question }) => question === "Why don't microwaves heat the plate?");
    assert.deepEqual(MENDS.filter((mend) => mend.say === say).map((mend) => mend.title), [title]);
  });

  it('forgets what a reel taught where that is what the line said before', () => {
    const was = reel(['Glass lets the charge through.']), it = mends([{ was: 'Glass lets the charge through.', say: 'Your finger pulls on it from outside.' }]);
    assert.equal(it.taught(was, 'Glass lets charge through'), null);
    assert.equal(it.taught(was, 'Screens feel fingers'), 'Screens feel fingers');
    assert.equal(it.taught(was, undefined), undefined);
  });
});
