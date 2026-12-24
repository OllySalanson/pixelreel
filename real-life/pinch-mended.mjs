// Ted again, with the mend in: two fingers on the film make it bigger, and one moves about in it. And the tests.
// sheet: 260 wide, 12 of them, /./
import { execSync } from 'node:child_process';
const sh = (c) => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 100000 }); } catch (e) { return `${e.stdout ?? ''}${e.stderr ?? ''}`; } };
console.log(`[pinch] the mend goes in: ${sh('git apply real-life/f85.patch && git status --short | grep -v real-life').trim().replace(/\n/g, ' ')}`);
console.log(`[pinch] tests: ${sh("node --test test/site.test.js test/player.test.js test/website.test.js 2>&1 | grep -E '^# (pass|fail)|^ *not ok|SyntaxError' | head -8").replace(/\n/g, ' ')}; lint ${sh('npx eslint site/js/player.js test/site.test.js 2>&1 | tail -4').trim() || 'clean'}`);
process.env.PINCH_TAG = 'mended';
await import('./pinch.mjs');
