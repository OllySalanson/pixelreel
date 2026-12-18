// Taking a new Message in a Bottle (scripts/bottle-update.mjs): the newest version is read from
// main's package.json, never from tags, which once stopped at v0.7.2 while main went on to 0.8.10.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { choose, compareVersions, newestRelease, newestTag, vendoredVersion } from '../scripts/bottle-update.mjs';

// main's commits that changed its package.json, newest first, as the bottle's repository had them on 18 Dec 2026
const HISTORY = [
  { commit: '36843fd5c2dc0e17b0ac9691e7e64e1d10af89cd', version: '0.8.10' },
  { commit: 'c785d9b0000000000000000000000000000000000', version: '0.8.9' },
  { commit: 'a6dfa280000000000000000000000000000000000', version: '0.7.2' }
];
const TAGS = ['v0.6.1', 'v0.6.2', 'v0.7.0', 'v0.7.1', 'v0.7.2'];

describe('bottle-update', () => {
  it('compares versions by their numbers, not as words', () => {
    assert.ok(compareVersions('0.8.10', '0.8.9') > 0);
    assert.ok(compareVersions('v0.7.2', '0.8.0') < 0);
    assert.equal(compareVersions('1.0.0', 'v1.0.0'), 0);
    assert.equal(newestTag([...TAGS, 'v0.10.0-beta', 'latest']), 'v0.7.2');
    assert.equal(newestTag([]), null);
  });

  it('takes main\'s newest version when its tags have stopped, and says the tags are behind', () => {
    const taken = choose({ history: HISTORY, tags: TAGS, here: '0.7.1' });
    assert.equal(taken.version, '0.8.10');
    assert.equal(taken.commit, HISTORY[0].commit);
    assert.deepEqual(taken.notes, ['its newest tag, v0.7.2, is older than main\'s 0.8.10: versions are read from main, not tags']);
  });

  it('takes the commit that made the version, not a later change to package.json, and says main has more', () => {
    const later = [{ commit: 'f00d', version: '0.8.10' }, { commit: 'beef', version: '0.8.10' }, ...HISTORY];
    assert.equal(newestRelease(later).commit, HISTORY[0].commit);
    const taken = choose({ history: later, tags: ['v0.8.10'], ahead: 3, here: '0.8.10' });
    assert.equal(taken.commit, HISTORY[0].commit);
    assert.deepEqual(taken.notes, ['main has 3 commits after 0.8.10, not in a version yet: they come with its next one, or name main to take them now']);
  });

  it('refuses rather than go back, or past a tag newer than main', () => {
    assert.throws(() => choose({ history: HISTORY, tags: TAGS, here: '0.9.0' }), /older than the 0\.9\.0 here: name it to go back/);
    assert.throws(() => choose({ history: HISTORY, tags: [...TAGS, 'v0.9.0'], here: '0.7.1' }), /newest tag, v0\.9\.0, is newer than main's 0\.8\.10/);
    assert.throws(() => choose({ history: [], tags: TAGS }), /no package\.json with a version/);
  });

  it('takes a tag, branch or commit named, an older one too, saying so', () => {
    const taken = choose({ named: 'v0.7.2', history: [], tags: [], here: '0.8.10', commit: 'efe8b5e', version: '0.7.2' });
    assert.deepEqual([taken.commit, taken.version], ['efe8b5e', '0.7.2']);
    assert.deepEqual(taken.notes, ['v0.7.2 is 0.7.2, older than the 0.8.10 here: taken, as it was named']);
    assert.throws(() => choose({ named: 'nowhere', history: [], tags: [], commit: 'abc', version: null }), /nowhere has no package\.json with a version/);
  });

  it('reads the version of the copy in vendor/ from package.json', () => {
    assert.equal(vendoredVersion({ dependencies: { 'message-in-a-bottle': 'file:vendor/message-in-a-bottle-0.7.1.tgz' } }), '0.7.1');
    assert.equal(vendoredVersion({ dependencies: {} }), null);
  });
});
