// Miss Hughes' page again, with the mend in: the first film stops as the third begins. And its test, with and without it.
// sheet: 420 wide, 6 of them, /./
import { execSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 100000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
const test = () => sh("node --test test/website.test.js 2>&1 | grep -E '^# (pass|fail)|^ *not ok' | head -6").replace(/\n/g, ' ');
console.log(`[five] tests as it is, with the new test: ${sh('git apply --include=test/website.test.js real-life/f83.patch').trim()}${test()}`);
sh('git checkout test/website.test.js');
console.log(`[five] the mend goes in: ${sh('git apply real-life/f83.patch && git status --short | grep -v real-life').trim().replace(/\n/g, ' ')}`);
console.log(`[five] tests with it: ${test()}; lint ${sh('npx eslint test/website.test.js site/js/embed.js 2>&1 | tail -4').trim() || 'clean'}`);
await import('./five-films.mjs');
