// The same presses, with the names tried on by their letters: how long now?
// sheet: 300 wide, 2 of them, /x-/
import { execSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 100000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
console.log(`[prof] the mend goes in: ${sh('git apply real-life/f84.patch && git status --short | grep -v real-life').trim()}`);
console.log(`[prof] tests: ${sh("node --test test/site.test.js test/player.test.js test/press.test.js 2>&1 | grep -E '^# (pass|fail)|^ *not ok' | head -8").replace(/\n/g, ' ')}; lint ${sh('npx eslint site/js/player.js 2>&1 | tail -4').trim() || 'clean'}`);
await import('./press-profile.mjs');
