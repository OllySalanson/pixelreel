// The test for one voice on a page, without the mend and with it.
import { execSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
const test = () => sh("node --test test/website.test.js test/site.test.js 2>&1 | grep -E '^# (pass|fail|duration)|^ *not ok|SyntaxError' | head -6").replace(/\n/g, ' ');
console.log(`[five] as it is: ${test()}`);
sh('git apply real-life/f83.patch');
console.log(`[five] with the mend and its test: ${test()}; lint ${sh('npx eslint test/website.test.js site/js/embed.js 2>&1 | tail -4').trim() || 'clean'}`);
sh('git checkout site/js/embed.js');
sh("sed -i 's/^import { embedState, takeTurns } from .*/import { embedState } from \"..\\/site\\/js\\/embed.js\"; const takeTurns = () => {};/' test/website.test.js");
console.log(`[five] the test, and no mend: ${test()}`);
process.exit(0);
