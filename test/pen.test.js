// The black pen (site/js/pen.js): whatever is rubbed over on a photo of a letter goes black in the picture itself, before any of it is sent.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { partSays, partsOf, rubbed } from '../site/js/pen.js';
import { BLACKED_SAYS, blackedOut, sentFile } from '../site/js/notes.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('the black pen', () => {
  it('leaves no gap in a line, however fast the finger went', () => {
    const squares = new Set(rubbed([10, 20], [60, 24]).map(String));
    for (let x = 10; x <= 60; x++) assert.ok([20, 21, 22, 23, 24].some((y) => squares.has(`${x},${y}`)), `nothing at ${x}`);
    assert.equal(rubbed([5, 5], [5, 5]).length, 12, 'and a press alone is one dab of its tip, three squares by four');
  });

  it('takes a letter of several pages one at a time, and a long picture in parts that overlap, down to its last line', () => {
    assert.deepEqual(partsOf([{ width: 1000, height: 1400 }, { width: 1000, height: 1410 }]), [{ page: 0, top: 0, height: 1400 }, { page: 1, top: 0, height: 1410 }]);
    const parts = partsOf([{ width: 1000, height: 6000 }]);
    assert.ok(parts.length > 3);
    assert.equal(parts[0].top, 0);
    assert.equal(parts.at(-1).top + parts.at(-1).height, 6000);
    for (let i = 1; i < parts.length; i++) assert.ok(parts[i].top < parts[i - 1].top + parts[i - 1].height, 'a line cut in two by one part is whole in the next');
    assert.deepEqual([partSays(0, 1), partSays(1, 3)], ['', '2 of 3']);
  });

  it('can never send what was rubbed out: the photo it came from is not looked at again', async () => {
    const first = new File(['with a name on it'], 'letter.jpg', { type: 'image/jpeg' }), black = new File(['blacked out'], 'letter.jpg', { type: 'image/jpeg' });
    // as the box keeps a photo: what it was made from is read again as it is sent, and here it still can be
    const was = { file: first, from: first, whole: true, type: 'image/jpeg', name: 'letter.jpg', told: '' };
    assert.equal(await (await sentFile(was)).text(), 'with a name on it');
    const now = blackedOut(was, { photos: [black], file: black });
    assert.equal(await sentFile(now), black);
    assert.deepEqual(Object.values(now).filter((kept) => kept === first), []);
    assert.equal(now.told, BLACKED_SAYS);
  });

  it('keeps every page of a letter where it was, for another to be added', () => {
    const [one, two, both] = ['one', 'two', 'both'].map((words) => new File([words], 'photo.jpg'));
    const now = blackedOut({ file: both, pages: [two, two], photos: 2, name: '' }, { photos: [one, two], file: both });
    assert.deepEqual([now.pages, now.photos, now.file], [[one, two], 2, both]);
  });

  it('draws the black into the new picture itself, after the photo, and gives back the very file where nothing was rubbed out', () => {
    const code = read('site/js/pen.js');
    assert.match(code, /on\.drawImage\(photo, 0, 0\);\s*on\.fillStyle = BLACK;/);
    assert.match(code, /if \(!own\.length\) return file;/);
    assert.match(code, /await new Promise\(\(settle\) => \{ dialog\.addEventListener\('close', settle, \{ once: true \}\); \}\);/, 'however it is closed, what was rubbed out stays so: thrown away unsaid, the name would go after all');
    assert.doesNotMatch(code, /fetch\(|from '\.\/(?!maker\.js)/, 'it sends nothing, and knows nothing of the box');
  });
});
