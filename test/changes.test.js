// A file for each change to the website (scripts/changes.mjs, docs/site/changes/README.md), so that no two pull requests clash.
import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { all, begin, CHANGES, faultIn, files, NAMED, pageOf } from '../scripts/changes.mjs';

const HERE = fileURLToPath(new URL('..', import.meta.url)), LOG = 'docs/site/README.md', SCORES = '.claude/skills/best-of-year-flow/scorecard.md';
/** The last number the design log gave by hand, and how many rows the scorecard's history had, as both ended. */
const LAST = 447, ROWS = 287;

const made = [];
after(() => { for (const folder of made) rmSync(folder, { recursive: true, force: true }); });
/** A repository of its own, with a design log that ends at Version 2 and a scorecard, and `git` to work it. */
function repository() {
  const root = mkdtempSync(join(tmpdir(), 'pixelreel-changes-'));
  made.push(root);
  const git = (...asked) => execFileSync('git', ['-c', 'user.name=Somebody', '-c', 'user.email=somebody@example.org', '-c', 'commit.gpgsign=false', ...asked], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  for (const folder of ['docs/site/log', '.claude/skills/best-of-year-flow']) mkdirSync(join(root, folder), { recursive: true });
  writeFileSync(join(root, LOG), '# The website\n\n## Design log\n\n### Version 1\n\nA first page.\n\n### Version 2\n\nA second.\n');
  writeFileSync(join(root, SCORES), '# Scorecard\n\n| Date | Step |\n| --- | --- |\n| 6 Dec 2026 | First walk |\n');
  git('init', '-q', '-b', 'main');
  /** Everything there kept, as `says`. */
  const keep = (says) => { git('add', '-A'); git('commit', '-qm', says); };
  keep('as it was');
  /** On a branch from where `from` is, `work` done and kept. */
  const branch = (name, work, from = 'main') => { git('switch', '-q', '-c', name, from); const out = work(); keep(name); return out; };
  /** `name` joined to main, as a pull request is: true, or false where it clashes. */
  const merge = (name) => { git('switch', '-q', 'main'); try { git('merge', '-q', '--no-ff', '-m', `Merge ${name}`, name); return true; } catch { git('merge', '--abort'); return false; } };
  return { root, git, branch, merge };
}
/** What a worker writes in the file made for them. */
const write = (root, path, what) => { const file = join(root, path); writeFileSync(file, readFileSync(file, 'utf8').replace(/^- \*\*What changed[\s\S]*?\n\n\|[\s\S]*?\n\n/m, `- **${what}**\n\n`).replace('- **Who and where**:', '- **Who and where**: eight fresh readers, on a phone').replace('- **Before**:', '- **Before**: 3').replace('- **After**:', '- **After**: 5')); };

describe('a file for each change to the website', () => {
  it('joins two made on the same day under the same words with no clash, where the end of the log clashed, and numbers them as they reached main', () => {
    const { root, git, branch, merge } = repository(), now = new Date('2026-12-24T09:00:00Z'), first = git('rev-parse', 'main').trim();
    // as it was: both write Version 3 at the end of the log, and a row at the end of the scorecard
    for (const who of ['old-one', 'old-two']) branch(who, () => { appendFileSync(`${root}/${LOG}`, `\n### Version 3\n\nWhat ${who} did.\n`); appendFileSync(`${root}/${SCORES}`, `| 24 Dec 2026 | ${who} |\n`); }, first);
    assert.deepEqual([merge('old-one'), merge('old-two')], [true, false]);
    git('reset', '-q', '--hard', first);
    // as it is
    const [one, two] = ['one', 'two'].map((who) => branch(who, () => { const { path } = begin(root, 'The box is bigger', { now }); write(root, path, `What ${who} did.`); return path; }, first));
    assert.notEqual(one, two);
    for (const path of [one, two]) assert.match(path, /^docs\/site\/changes\/2026-12\/24-the-box-is-bigger-[0-9a-f]{4}\.md$/);
    assert.deepEqual([merge('two'), merge('one')], [true, true]);
    const numbered = () => all(root, { main: 'main' }).map(({ number, words }) => [number, /What \w+ did/.exec(words)[0]]);
    assert.deepEqual(numbered(), [[4, 'What one did'], [3, 'What two did']]);
    // a number never moves: not for a change of an earlier day that comes later, nor for one put right, nor for one taken out
    branch('late', () => { const { path } = begin(root, 'An older one', { now: new Date('2026-12-01T09:00:00Z') }); write(root, path, 'What late did.'); write(root, one, ''); appendFileSync(`${root}/${one}`, '\nPut right.\n'); });
    assert.deepEqual(numbered()[0], [null, 'What late did'], 'one that is not in main yet has none, and stands first');
    assert.equal(merge('late'), true);
    assert.deepEqual(numbered(), [[5, 'What late did'], [4, 'What one did'], [3, 'What two did']]);
    branch('out', () => rmSync(`${root}/${two}`));
    assert.equal(merge('out'), true);
    assert.deepEqual(numbered(), [[5, 'What late did'], [4, 'What one did']]);
    const page = pageOf(all(root, { main: 'main' }));
    assert.match(page, /\n## Version 5: An older one\n[\s\S]*\n## Version 4: The box is bigger\n\n\[2026-12\/24-the-box-is-bigger-[0-9a-f]{4}\.md\]\([^)]+\)\n\n- \*\*What one did\.\*\*\n\n### Walked\n\n- \*\*Step\*\*: 3\. Make\n/);
  });

  it('says what is wrong with one that is not finished', () => {
    const { root } = repository(), { path, picture } = begin(root, '  "Don\'t read it": the box, £3 & more  ', { now: new Date('2026-12-24T09:00:00Z'), tail: () => 'ab12' }), file = path.slice(CHANGES.length + 1), whole = join(root, path);
    assert.deepEqual([path, picture], [`${CHANGES}/2026-12/24-dont-read-it-the-box-3-more-ab12.md`, 'docs/site/log/2026-12-24-dont-read-it-the-box-3-more-ab12.jpg']);
    assert.throws(() => begin(root, '"Don\'t read it": the box, £3 & more', { now: new Date('2026-12-24T10:00:00Z'), tail: () => 'ab12' }), /EEXIST/, 'and never writes over one');
    assert.throws(() => begin(root, ' ... '), /needs a title in words/);
    assert.match(faultIn(root, file), /still to be written/);
    write(root, path, 'It is bigger.');
    assert.equal(faultIn(root, file), null);
    const good = readFileSync(whole, 'utf8'), with_ = (a, b) => { writeFileSync(whole, good.replace(a, b)); return faultIn(root, file); };
    assert.match(with_('- **After**: 5', '- **After**:'), /nothing under Walked for: After/);
    assert.equal(with_(/## Walked[\s\S]*/, ''), null, 'one that nobody walked has no Walked');
    assert.match(with_('- **It is bigger.**', ''), /nothing of what changed/);
    assert.match(with_('# ', '### Version 447\n\n# '), /no title/);
    assert.match(with_('## Walked', '### Version 447\n\n## Walked'), /has a number/);
    assert.match(with_('## Walked', '![The box](../../log/not-there.jpg)\n\n## Walked'), /not there: \.\.\/\.\.\/log\/not-there\.jpg/);
    assert.match(faultIn(root, '2026-12/v447.md'), /not named/);
  });

  it('has nothing wrong with any there is', () => {
    for (const file of files(HERE)) { const fault = faultIn(HERE, file); assert.equal(fault, null, `${CHANGES}/${file} ${fault}`); }
    assert.ok(files(HERE).every((file) => NAMED.test(file)));
  });

  it('has the log and the scorecard end where they did', () => {
    const last = Math.max(...[...readFileSync(join(HERE, LOG), 'utf8').matchAll(/^### Version (\d+)$/gm)].map(([, n]) => Number(n)));
    assert.ok(last <= LAST, `Version ${last} is at the end of ${LOG}. A change has a file of its own: npm run changes -- new "<what changed>" makes it, and it is given no number (${CHANGES}/README.md)`);
    const rows = readFileSync(join(HERE, SCORES), 'utf8').split('\n## History\n')[1].match(/^\| \d+ \w+ 2026 \|/gm).length;
    assert.ok(rows <= ROWS, `A row has been added at the end of ${SCORES}. How a change was walked goes under Walked in its own file (${CHANGES}/README.md)`);
  });
});
