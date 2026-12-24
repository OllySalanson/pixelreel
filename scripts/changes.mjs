#!/usr/bin/env node
// What each change to the website did, a file each (docs/site/changes/README.md). Every one used to be added at the end of the same two files, under
// the next number, so nearly every pull request clashed with the one before it. A change has a file of its own now, and is never given a number:
// that is worked out from the order they reached main in, and so never moves.
//
//   npm run changes -- new "The microphone hears in Firefox again"    makes the file to write in
//   npm run changes                                                   says the newest ten, and makes the page of them all
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CHANGES = 'docs/site/changes';
/** The page of them all, made afresh each time and never committed (.gitignore). */
export const PAGE = `${CHANGES}/all.md`;
/** A change's file: its month, its day, its words, and four letters of its own, so that two made on one day under the same words are two files. */
export const NAMED = /^\d{4}-\d{2}\/\d{2}-[a-z0-9-]+-[0-9a-f]{4}\.md$/;
/** What is said of how it was walked, as the scorecard's rows were. */
export const WALKED = ['Step', 'Who and where', 'Before', 'After'];

const blank = (title, picture) => `# ${title}

- **What changed, in a line.** Then why: what somebody met before, and how it was seen.

| What the picture shows: before, then now |
| --- |
| ![What is in it, for somebody who cannot see it](../../log/${picture}.jpg) |

## Walked

- **Step**: 3. Make
- **Who and where**:
- **Before**:
- **After**:
`;

/** Makes the file for a change called `title`, and gives its path from `root` and what to call its picture. */
export function begin(root, title, { now = new Date(), tail = () => randomBytes(2).toString('hex') } = {}) {
  const [, month, day] = /^(\d{4}-\d{2})-(\d{2})/.exec(now.toISOString()), words = title.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).filter(Boolean).slice(0, 7).join('-');
  if (!words) throw new Error('A change needs a title in words: npm run changes -- new "The microphone hears in Firefox again"');
  const name = `${day}-${words}-${tail()}`, path = `${CHANGES}/${month}/${name}.md`, picture = `${month}-${name}`;
  mkdirSync(join(root, CHANGES, month), { recursive: true });
  writeFileSync(join(root, path), blank(title.trim(), picture), { flag: 'wx' });   // never over one that is there
  return { path, picture: `docs/site/log/${picture}.jpg` };
}

/** Every change's file, from CHANGES, by its name. */
export function files(root) {
  const months = existsSync(join(root, CHANGES)) ? readdirSync(join(root, CHANGES), { withFileTypes: true }).filter((one) => one.isDirectory()) : [];
  return months.flatMap(({ name }) => readdirSync(join(root, CHANGES, name)).map((file) => `${name}/${file}`)).sort();
}

/** What is wrong with how a change is written, in words, or null. */
export function faultIn(root, file) {
  if (!NAMED.test(file)) return 'is not named as npm run changes -- new names one';
  const words = readFileSync(join(root, CHANGES, file), 'utf8'), [head, walked = null] = words.split(/^## Walked$/m);
  if (!/^# \S.*\n/.test(words)) return 'has no title on its first line';
  if (/^#+ Version \d/m.test(words)) return 'has a number, which is worked out and never written';
  if (words.includes('What changed, in a line.') || words.includes('What the picture shows: before')) return 'has words still to be written';
  if (!head.replace(/^# .*$/m, '').trim()) return 'says nothing of what changed';
  for (const [, picture] of words.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) if (!picture.startsWith('../../log/') || !existsSync(join(root, 'docs/site/log', picture.slice(10)))) return `shows a picture that is not there: ${picture}`;
  const missing = walked === null ? [] : WALKED.filter((one) => !new RegExp(`^- \\*\\*${one}\\*\\*: *\\S`, 'm').test(walked));
  return missing.length ? `says nothing under Walked for: ${missing.join(', ')}` : null;
}

/**
 * Every change, the newest first: { file, title, words, number }. The numbers go on from the design log's last, in the order the changes reached
 * `main`; one that has not is null, and stands first.
 */
export function all(root, { main = 'origin/main' } = {}) {
  const git = (...asked) => execFileSync('git', asked, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const reached = [...new Set(git('log', '--first-parent', '-m', '--no-renames', '--diff-filter=A', '--reverse', '--name-only', '--format=', main, '--', CHANGES).split('\n').map((path) => path.slice(CHANGES.length + 1)))].filter((file) => NAMED.test(file));
  const last = Math.max(0, ...[...readFileSync(join(root, 'docs/site/README.md'), 'utf8').matchAll(/^### Version (\d+)$/gm)].map(([, n]) => Number(n)));
  return files(root).filter((file) => NAMED.test(file)).map((file) => {
    const words = readFileSync(join(root, CHANGES, file), 'utf8'), at = reached.indexOf(file);
    return { file, title: /^# (.*)/.exec(words)?.[1] ?? file, words, number: at < 0 ? null : last + 1 + at };
  }).sort((a, b) => (b.number ?? Infinity) - (a.number ?? Infinity) || (a.file < b.file ? 1 : -1));
}

/** How a change is called: "Version 447", or that it is not in main yet. */
const called = ({ number }) => (number ? `Version ${number}` : 'Not in main yet');

/** The page of them all, as Markdown, to be read from PAGE. */
export const pageOf = (changes) => `# What each change to the website did

The newest first. Made by \`npm run changes\`: nothing here is written by hand. What came before is in [the design log](../README.md#design-log)
and [the scorecard's history](../../../.claude/skills/best-of-year-flow/scorecard.md#history).

${changes.map((one) => `## ${called(one)}: ${one.title}\n\n[${one.file}](${one.file})\n${one.words.replace(/^# .*\n/, '').replace(/^## /gm, '### ').replaceAll('](../../log/', '](../log/')}`).join('\n')}`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url)), [what, ...title] = process.argv.slice(2);
  if (what === 'new') {
    const { path, picture } = begin(root, title.join(' '));
    console.log(`Write in ${path}\nIts picture, if it has one, is ${picture}`);
  } else {
    const changes = all(root);
    writeFileSync(join(root, PAGE), pageOf(changes));
    for (const one of changes.slice(0, 10)) console.log(`${called(one)}: ${one.title}\n  ${CHANGES}/${one.file}`);
    console.log(`${changes.length} in all: ${PAGE}`);
  }
}
