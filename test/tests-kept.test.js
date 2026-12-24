// The check that no file of tests is replaced by another of the same name (scripts/tests-kept.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { lostTests, testsIn } from '../scripts/tests-kept.mjs';

const file = (...names) => names.map((name) => `  it('${name}', () => {});`).join('\n');
describe('a file of tests', () => {
  it('that another took the name of is told of, by the tests that went', () => {
    const lost = lostTests({ 'test/pages.test.js': file('one', 'two', 'three'), 'test/other.test.js': file('four') }, { 'test/pages.test.js': file('a letter', 'its pages'), 'test/other.test.js': file('four') });
    assert.deepEqual(lost, [{ file: 'test/pages.test.js', had: 3, gone: ['one', 'two', 'three'] }]);
  });

  it('is left alone where some of its tests are said another way, where they moved to another file, and where it was taken away', () => {
    const before = { 'test/a.test.js': file('one', 'two', 'three', 'four') };
    assert.deepEqual(lostTests(before, { 'test/a.test.js': file('one', 'two', 'three again', 'five') }), []);
    assert.deepEqual(lostTests(before, { 'test/a.test.js': file('new'), 'test/b.test.js': file('one', 'two', 'three') }), []);
    assert.deepEqual(lostTests(before, { 'test/b.test.js': file('new') }), []);
  });

  it('may say that its tests took the place of others, and each time it is so says it afresh', () => {
    const said = '// Took the place of the tests of the old chat, which has gone (24 Dec 2026)\n', before = file('one', 'two', 'three');
    assert.deepEqual(lostTests({ 'test/a.test.js': before }, { 'test/a.test.js': said + file('new') }), []);
    assert.deepEqual(lostTests({ 'test/a.test.js': said + before }, { 'test/a.test.js': said + file('new') }).map(({ gone }) => gone.length), [3], 'a line that was there already says nothing of these');
    assert.match(readFileSync(new URL('../scripts/tests-kept.mjs', import.meta.url), 'utf8'), /say so in a line of its own in that file: \/\/ Took the place of the tests of/, 'and whoever is stopped is told how');
  });

  it('is read however its tests are written', () => {
    assert.deepEqual(testsIn("test('it\\'s one', () => {});\n  it(`two ${n}`, async () => {});\n    for (const n of [1]) it(\"three\", () => {});\n  // it('four')\n"), ["it\\'s one", 'two ${n}', 'three']);
  });

  it('is looked at in every pull request, beside what it joins', () => {
    const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
    assert.match(ci, /fetch-depth: 2\b/, 'the commit before is there to be looked at');
    assert.match(ci, /run: node scripts\/tests-kept\.mjs HEAD\^1\n/);
  });
});
