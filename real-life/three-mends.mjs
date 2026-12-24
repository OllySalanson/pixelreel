// The newest main as it is, then with the three mends in, then the new tests with no mend: every test there is, and lint.
// sheet: 300 wide, 2 of them, /x-/
import { execSync } from 'node:child_process';
const sh = (c, ms = 280000) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: ms }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
const say = (w) => console.log(`[three] ${w}`);
const FILES = 'test/early-press.test.js test/site.test.js test/player.test.js test/website.test.js test/unsent.test.js test/www.test.js test/service.test.js test/hygiene.test.js test/member.test.js';
const tests = () => { const t = sh(`node --test --test-reporter=tap ${FILES} 2>&1`); return `${(/# pass \d+/.exec(t) ?? [])[0]} ${(/# fail \d+/.exec(t) ?? [])[0]} ${[...t.matchAll(/^ *not ok \d+ - (.*)$/gm)].map((m) => m[1].slice(0, 110)).slice(0, 8).join(' | ')} ${[...t.matchAll(/^ *error: (.*)$/gm)].map((m) => m[1].slice(0, 200)).slice(0, 4).join(' | ')}`; };
say(`as main is: ${tests()}`);
say(`in go: ${sh('for f in f84 f85 f86 f87; do git apply real-life/$f.patch && echo $f; done; git status --short | grep -v real-life').trim().replace(/\n/g, ' ')}`);
say(`with the three: ${tests()}; lint ${sh('npx eslint site/js/player.js site/js/boot.js test/site.test.js test/player.test.js test/early-press.test.js 2>&1 | tail -4').trim() || 'clean'}`);
sh('git checkout -- site'); say(`the new tests and no mends: ${tests()}`); say('== done');
