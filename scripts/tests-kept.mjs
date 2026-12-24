// node scripts/tests-kept.mjs <commit>: names each file of tests that has lost most of its tests since <commit>, and then ends with 1. GitHub asks it of every pull request, beside what it
// joins (.github/workflows/ci.yml). A new file of tests given the name of one that was there took its place, and nothing said so: a run is as green without the tests that have
// gone. It happened three times on 24 Dec 2026, once to the tests of which addresses the service may open. A file that is meant to go is deleted, and its name left alone;
// and where what a file tests has gone from the site and new tests take their place in it, it says so in a line of its own: // Took the place of the tests of ...
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** How many tests a file must have had for most of them to say something. */
const FEW = 3;
/** What the tests in a file say they are, `script` its words. */
export const testsIn = (script) => [...script.matchAll(/^\s*(?:for \(.*\) )?(?:it|test)\((?:'((?:[^'\\\n]|\\.)+)'|"((?:[^"\\\n]|\\.)+)"|`((?:[^`\\]|\\.)+)`)/gm)].map(([, ...said]) => said.find(Boolean));

/** The lines of a file, `script` its words, that say its tests took the place of others on purpose. */
const meantIn = (script) => script.match(/^\/\/ Took the place of .+$/gm) ?? [];

/** Which files of tests lost more than half of theirs: `before` and `now` are { [file]: its words }. One that is not there now was taken away on purpose, a test that moved to another file is not lost, and a file that has just said it was meant (meantIn) is let be: said once, it does for that time only. */
export function lostTests(before, now) {
  const all = new Set(Object.values(now).flatMap(testsIn));
  return Object.entries(before).flatMap(([file, script]) => {
    const had = testsIn(script), gone = had.filter((one) => !all.has(one));
    return file in now && !meantIn(now[file]).some((line) => !meantIn(script).includes(line)) && had.length >= FEW && gone.length * 2 > had.length ? [{ file, had: had.length, gone }] : [];
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const since = process.argv[2] ?? 'origin/main', git = (...asked) => execFileSync('git', asked, { encoding: 'utf8', maxBuffer: 1 << 28 });
  // only the files that changed can have lost any; where a test went to is looked for in all of them
  const changed = git('diff', '--name-only', '--diff-filter=M', since, '--', 'test/*.test.js').split('\n').filter(Boolean);
  const lost = changed.length ? lostTests(Object.fromEntries(changed.map((file) => [file, git('show', `${since}:${file}`)])), Object.fromEntries(git('ls-files', 'test/*.test.js').split('\n').filter(Boolean).map((file) => [file, readFileSync(file, 'utf8')]))) : [];
  for (const { file, had, gone } of lost) console.error(`${file} has lost ${gone.length} of its ${had} tests. If a new file took its name, give that one a name of its own and put this one back. If they were meant to go, say so in a line of its own in that file: // Took the place of the tests of ...\n${gone.map((one) => `  - ${one}`).join('\n')}`);
  if (lost.length) process.exitCode = 1;
  else console.log(`No file of tests has lost most of its tests (${changed.length} changed).`);
}
