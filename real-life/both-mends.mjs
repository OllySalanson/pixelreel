// The quicker names and the two fingers, both in at once: do the tests pass, and does each bite with its mend taken out?
// sheet: 300 wide, 2 of them, /x-/
import { execSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 200000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
const say = (w) => console.log(`[both] ${w}`);
const tests = () => sh("node --test test/site.test.js test/player.test.js test/website.test.js 2>&1 | grep -E '^# (pass|fail)|^ *not ok|SyntaxError' | head -8").replace(/\n/g, ' ');
say(`as main is: ${tests()}`);
say(`both go in: ${sh('git apply real-life/f84.patch && git apply real-life/f85.patch && git status --short | grep -v real-life').trim().replace(/\n/g, ' ')}`);
say(`with both: ${tests()}; lint ${sh('npx eslint site/js/player.js test/site.test.js test/player.test.js 2>&1 | tail -4').trim() || 'clean'}`);
sh('git checkout -- site');
say(`the tests with neither mend: ${tests()}`);
say('== done');
